import { type Ciudad, crearProyeccion, crearRelieve, type Punto } from '@popatown/core';

/** Lo que mide un lado de la calle parado a un metro del eje. Todo en metros. */
export interface Lado {
  /** Del bordillo al muro. Sin muro cerca, lo que haya de piso. */
  readonly anden: number;
  /** Del eje al borde de la calzada. */
  readonly borde: number;
  /** El edificio que cierra ese lado, si hay uno cerca. */
  readonly casa?: string;
}

export interface Parada {
  /** Metros desde el inicio de la cuadra. */
  readonly avance: number;
  readonly en: Punto;
  /** Mirando hacia el final de la cuadra. Falta donde llega otra calle. */
  readonly izquierda?: Lado;
  readonly derecha?: Lado;
}

interface Recta {
  readonly desde: Punto;
  /** Alejándose de la punta. */
  readonly rumbo: Punto;
}

export interface CuadraMedida {
  readonly id: string;
  readonly nombre: string;
  /** Entre qué calles queda. */
  readonly entre: readonly [desde: string, hasta: string];
  readonly a: Punto;
  readonly b: Punto;
  /** Lo recto de la cuadra que sale de cada punta, desde el punto más cercano a esa punta. */
  readonly rectas: readonly [Recta, Recta];
  readonly largo: number;
  /** El que se pide en los datos; el dibujado sale de las paradas. */
  readonly ancho: number;
  readonly paradas: readonly Parada[];
}

/** Donde una cuadra le sigue a otra de la misma calle. */
export interface Empalme {
  readonly nombre: string;
  readonly en: Punto;
  readonly cuadras: readonly [CuadraMedida, CuadraMedida];
  /** Metros que se corre hacia un lado, dentro del cruce. */
  readonly corrido: number;
  /** Grados que dobla una cuadra frente a la otra. */
  readonly giro: number;
  /** Cuánto cambia la calzada, en metros. */
  readonly ancho: number;
  /** El mayor cambio de pendiente cerca del cruce, en metros por metro. */
  readonly pendiente: number;
}

/** Metros a cada lado en los que se busca el muro. */
const ALCANCE = 9;
/** Dos puntas más cercanas son el mismo cruce. */
const MISMO_CRUCE = 3.5;
/** Metros. En un cruce las dos calles comparten el punto; la entrada al cruce queda más lejos. */
const COMPARTIDO = 1;
/** Metros a cada lado del cruce en los que se mira la pendiente, y entre una medida y otra. */
const JUNTO_AL_CRUCE = 12;
const PASO = 2;
/** Metros de más que ocupa la boca de otra calle, con su esquina redonda. */
const BOCA = 2.2;

const distancia = (a: Punto, b: Punto) => Math.hypot(b.x - a.x, b.z - a.z);
const avanzar = ({ x, z }: Punto, u: Punto, metros: number): Punto => ({
  x: x + u.x * metros,
  z: z + u.z * metros,
});
const rumboDe = (a: Punto, b: Punto): Punto => {
  const largo = distancia(a, b) || 1;
  return { x: (b.x - a.x) / largo, z: (b.z - a.z) / largo };
};

/** Las rayas, las cebras y las señales son calzada pintada encima de la calzada: su borde no es el bordillo. */
export const sinPintura = (ciudad: Ciudad): Ciudad => ({
  ...ciudad,
  suelos: (ciudad.suelos ?? []).filter(
    ({ superficie, dibujo, color }) => superficie !== 'calzada' || (!dibujo && color === undefined),
  ),
});

/** Recorre todas las calles con nombre, cuadra por cuadra y metro a metro, sobre el piso que se dibuja. */
export function medirCalles(ciudad: Ciudad) {
  const proyeccion = crearProyeccion(ciudad.origen);
  const { partes, terrenoEn } = crearRelieve(sinPintura(ciudad), proyeccion);
  const anillosDe = (superficies: readonly string[]) =>
    partes.filter(({ superficie }) => superficies.includes(superficie)).flatMap((p) => p.anillos);
  const calzada = crearBordes(anillosDe(['calzada']).map((anillo) => ({ anillo })));
  const base = crearBordes(anillosDe(['base']).map((anillo) => ({ anillo })));
  const muros = crearBordes(
    ciudad.edificios.map(({ id, contorno }) => ({ id, anillo: contorno.map(proyeccion.aMetros) })),
  );

  const vias = ciudad.vias
    .filter(({ superficie = 'calzada' }) => superficie === 'calzada')
    .map(({ id, nombre, ancho, trazado }) => ({
      id,
      nombre,
      ancho,
      eje: trazado.map(proyeccion.aMetros),
    }));
  const enLaVia = (eje: readonly Punto[], p: Punto) =>
    Math.min(...eje.slice(1).map((b, i) => alSegmento(eje[i] ?? b, b, p)));
  /** Las otras calles que pasan por un punto: las peatonales también son una esquina. */
  const cruzan = (nombre: string, p: Punto) => [
    ...new Set(
      ciudad.vias.flatMap((via) =>
        via.nombre &&
        via.nombre !== nombre &&
        enLaVia(via.trazado.map(proyeccion.aMetros), p) < COMPARTIDO
          ? [via.nombre]
          : [],
      ),
    ),
  ];

  const cuadras = vias.flatMap(({ id, nombre, ancho, eje }): CuadraMedida[] => {
    if (!nombre) return [];
    const nombres = eje.map((p) => cruzan(nombre, p));
    const cortes = eje.flatMap((_, i) =>
      i === 0 || i === eje.length - 1 || (nombres[i]?.length ?? 0) > 0 ? [i] : [],
    );
    return cortes.slice(1).map((hasta, k) => {
      const desde = cortes[k] ?? 0;
      const puntos = eje.slice(desde, hasta + 1);
      const largo = puntos.slice(1).reduce((s, b, i) => s + distancia(puntos[i] ?? b, b), 0);
      const [a, b] = [puntos[0] ?? { x: 0, z: 0 }, puntos.at(-1) ?? { x: 0, z: 0 }];
      const deCruce = (i: number) => nombres[i]?.join(' y ') || 'sin cruce';
      return {
        id,
        nombre,
        entre: [deCruce(desde), deCruce(hasta)],
        a,
        b,
        rectas: [rectaDesde(puntos), rectaDesde(puntos.toReversed())],
        largo,
        ancho,
        paradas: caminar(puntos).map(({ avance, en, u }): Parada => {
          const lado = (hacia: 1 | -1): Lado | undefined => {
            const v = { x: -u.z * hacia, z: u.x * hacia };
            const borde = calzada.primero(en, v, ALCANCE)?.metros;
            // Sin borde cerca no hay andén que medir: ahí la calle se abre a otra.
            if (borde === undefined) return undefined;
            const enElBorde = avanzar(en, v, Math.min(borde, ancho / 2 + 1));
            const boca = vias.some(
              (otra) =>
                otra.id !== id &&
                otra.nombre !== nombre &&
                enLaVia(otra.eje, enElBorde) < otra.ancho / 2 + BOCA,
            );
            if (boca) return undefined;
            const muro = muros.primero(en, v, ALCANCE);
            const fin = muro?.metros ?? base.primero(en, v, ALCANCE)?.metros ?? ALCANCE;
            return { borde, anden: fin - borde, ...(muro?.id ? { casa: muro.id } : {}) };
          };
          const [izquierda, derecha] = [lado(-1), lado(1)];
          return { avance, en, ...(izquierda && { izquierda }), ...(derecha && { derecha }) };
        }),
      };
    });
  });

  const empalmes = cuadras.flatMap((una, i) =>
    cuadras.slice(i + 1).flatMap((otra): Empalme[] => {
      if (una.nombre !== otra.nombre) return [];
      const pares = [una.a, una.b].flatMap((p, k) =>
        [otra.a, otra.b].flatMap((q, m) =>
          distancia(p, q) < MISMO_CRUCE
            ? [{ en: p, llega: una.rectas[k], sale: otra.rectas[m] }]
            : [],
        ),
      );
      return pares.flatMap(({ en, llega, sale }) => {
        if (!llega || !sale) return [];
        const ida = { x: -llega.rumbo.x, z: -llega.rumbo.z };
        const coseno = ida.x * sale.rumbo.x + ida.z * sale.rumbo.z;
        const lado = (recta: Recta) => {
          const { desde, rumbo } = recta;
          return (en.z - desde.z) * rumbo.x - (en.x - desde.x) * rumbo.z;
        };
        return [
          {
            nombre: una.nombre,
            en,
            cuadras: [una, otra] as const,
            // Van en sentidos contrarios: los lados se suman.
            corrido: Math.abs(lado(llega) + lado(sale)),
            giro: (Math.acos(Math.min(1, Math.max(-1, coseno))) * 180) / Math.PI,
            ancho: Math.abs(una.ancho - otra.ancho),
            pendiente: quiebreDe((metros) =>
              terrenoEn(avanzar(en, metros < 0 ? llega.rumbo : sale.rumbo, Math.abs(metros))),
            ),
          },
        ];
      });
    }),
  );
  return { cuadras, empalmes };
}

/** El mayor cambio de pendiente a los dos lados de un cruce, con la altura a esos metros de su centro. */
function quiebreDe(alto: (metros: number) => number): number {
  let mayor = 0;
  for (let m = -JUNTO_AL_CRUCE; m <= JUNTO_AL_CRUCE; m += PASO) {
    mayor = Math.max(mayor, Math.abs(alto(m + PASO) - 2 * alto(m) + alto(m - PASO)) / PASO);
  }
  return mayor;
}

/** El primer pedazo largo: lo de antes es la entrada al cruce. */
function rectaDesde(eje: readonly Punto[]): Recta {
  const ENTRADA = 6;
  const k = eje.findIndex((p, i) => distancia(p, eje[i + 1] ?? p) > ENTRADA);
  const [desde, hasta] = [eje[Math.max(0, k)], eje[Math.max(0, k) + 1]];
  if (!desde || !hasta) return { desde: { x: 0, z: 0 }, rumbo: { x: 1, z: 0 } };
  return { desde, rumbo: rumboDe(desde, hasta) };
}

/** Un punto cada metro, con el rumbo que lleva la calle ahí. */
function caminar(eje: readonly Punto[]) {
  let antes = 0;
  return eje.slice(1).flatMap((b, i) => {
    const a = eje[i] ?? b;
    const desde = antes;
    const largo = distancia(a, b);
    antes += largo;
    const u = rumboDe(a, b);
    return Array.from({ length: Math.max(0, Math.ceil(largo) - 1) }, (_, k) => ({
      avance: desde + k + 1,
      en: avanzar(a, u, k + 1),
      u,
    }));
  });
}

function alSegmento(a: Punto, b: Punto, p: Punto): number {
  const [dx, dz] = [b.x - a.x, b.z - a.z];
  const t = ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz || 1);
  return distancia(avanzar(a, { x: dx, z: dz }, Math.max(0, Math.min(1, t))), p);
}

/** Todos los lados de unos contornos, por cuadros: buscar el primero que toca una línea no los mira todos. */
function crearBordes(
  contornos: readonly { readonly id?: string; readonly anillo: readonly Punto[] }[],
) {
  const CUADRO = 12;
  const lados = new Map<string, { a: Punto; b: Punto; id: string | undefined }[]>();
  const celda = (metros: number) => Math.floor(metros / CUADRO);
  const cubrir = (a: Punto, b: Punto, hacer: (clave: string) => void) => {
    for (let x = celda(Math.min(a.x, b.x)); x <= celda(Math.max(a.x, b.x)); x++) {
      for (let z = celda(Math.min(a.z, b.z)); z <= celda(Math.max(a.z, b.z)); z++)
        hacer(`${x},${z}`);
    }
  };
  for (const { id, anillo } of contornos) {
    for (const [i, a] of anillo.entries()) {
      const b = anillo[(i + 1) % anillo.length] ?? a;
      cubrir(a, b, (clave) => {
        const suyos = lados.get(clave);
        if (suyos) suyos.push({ a, b, id });
        else lados.set(clave, [{ a, b, id }]);
      });
    }
  }
  return {
    /** El primer borde que toca una línea recta desde un punto. */
    primero(desde: Punto, u: Punto, alcance: number) {
      let mejor: { metros: number; id: string | undefined } | undefined;
      cubrir(desde, avanzar(desde, u, alcance), (clave) => {
        for (const { a, b, id } of lados.get(clave) ?? []) {
          const [ex, ez] = [b.x - a.x, b.z - a.z];
          const cruz = u.x * ez - u.z * ex;
          if (cruz === 0) continue;
          const [dx, dz] = [a.x - desde.x, a.z - desde.z];
          const metros = (dx * ez - dz * ex) / cruz;
          const t = (dx * u.z - dz * u.x) / cruz;
          if (metros < 0 || metros > (mejor?.metros ?? alcance) || t < 0 || t > 1) continue;
          mejor = { metros, id };
        }
      });
      return mejor;
    },
  };
}
