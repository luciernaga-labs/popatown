import { abrirCalles, crearProyeccion, type Edificio, type Punto, type Via } from '@popatown/core';
import { ORIGEN } from '../origen.ts';

// Las calles 6 y 7, de la carrera 2 a la 11. En el mapa cada cuadra va centrada entre sus propias casas: la calle se
// corría hasta 4 m en los cruces y los andenes se cerraban. Aquí el eje es una sola línea y las casas se alinean a él.
//
// Los anchos salen de fotos de Mapillary de kaxtillo (2016 y 2020), augusto_ibarra (2016) y paolaguzman (2021), con
// ±15 %. OpenStreetMap dibuja los techos con su alero: por eso deja 5,3 m entre casas donde en las fotos hay unos 8,5.

const { aMetros, aCoordenada } = crearProyeccion(ORIGEN);

/** En metros. El andén es el de cada lado, del bordillo al muro. */
interface Cuadra {
  readonly calzada: number;
  readonly anden: number;
  /** Solo donde se vio en las fotos. */
  readonly gasto?: Via['gasto'];
}

export interface Calle {
  readonly nombre: string;
  /** Metros desde el parque. La cuadra `i` va de la esquina `i` a la que sigue. */
  readonly esquinas: readonly Punto[];
  readonly cuadras: readonly Cuadra[];
}

const puntos = (pares: readonly (readonly [x: number, z: number])[]): Punto[] =>
  pares.map(([x, z]) => ({ x, z }));
const cuadra = (calzada: number, anden: number, gasto?: Via['gasto']): Cuadra => ({
  calzada,
  anden,
  ...(gasto && { gasto }),
});

/** De oriente a occidente: carreras 2, 3, 4, 5, 6, 7, 8, 9, 10, 10A y 11. */
export const calle6: Calle = {
  nombre: 'Calle 6',
  esquinas: puntos([
    [369.5, 277.3],
    [291.4, 252.6],
    [192.8, 221.4],
    [91.8, 189.3],
    [-3.3, 159],
    [-102.8, 126.9],
    [-200.5, 94.8],
    [-296, 63],
    [-393.3, 30.3],
    [-495.3, -4.2],
    [-563.9, -27.4],
  ]),
  cuadras: [
    cuadra(5.2, 1.7), // Estimada: sigue igual que la de la carrera 3 a la 4.
    cuadra(5.2, 1.8),
    cuadra(5.2, 1.6),
    cuadra(5.4, 1.6), // Estimada.
    cuadra(5.8, 1.6), // Estimada: sigue igual que la de la carrera 7 a la 8.
    cuadra(5.8, 1.6),
    cuadra(5.4, 1.5), // Estimada: sigue igual que la de la carrera 9 a la 10.
    cuadra(5.4, 1.5),
    cuadra(5.4, 1.5), // Estimada.
    cuadra(5.4, 1.5), // Estimada.
  ],
};
export const calle7: Calle = {
  nombre: 'Calle 7',
  esquinas: puntos([
    [350, 390.6],
    [250.3, 358.3],
    [155.9, 321.3],
    [55.8, 281.9],
    [-35.8, 246.3],
    [-134.4, 210.6],
    [-231.4, 179],
    [-328.7, 145.7],
    [-425.1, 110.3],
    [-516, 77.6],
    [-578.1, 56],
  ]),
  cuadras: [
    cuadra(6.4, 1.4, 'gastado'), // Estimada.
    cuadra(7, 1.3, 'roto'),
    cuadra(7, 1.2, 'gastado'),
    cuadra(7, 1.2, 'gastado'),
    // Frente a San Agustín. El andén del sur mide 2 m en las fotos y el del norte, 1,2: aquí van iguales.
    cuadra(5.2, 1.6),
    cuadra(5, 1.7),
    cuadra(5, 1.7),
    cuadra(5.2, 1.8, 'gastado'),
    cuadra(5.4, 1.8), // Estimada: sigue igual que la de la carrera 9 a la 10.
    cuadra(5.4, 1.8), // Estimada.
  ],
};
const CALLES = [calle6, calle7] as const;

const esquina = (calle: Calle, i: number): Punto => {
  const punto = calle.esquinas[i];
  if (!punto) throw new Error(`${calle.nombre} no tiene la esquina ${i}`);
  return punto;
};
const distancia = (a: Punto, b: Punto) => Math.hypot(b.x - a.x, b.z - a.z);

/** Una recta con su medida a lo largo y a lo ancho. A la derecha de quien va de `a` a `b`, `lado` es positivo. */
function recta(a: Punto, b: Punto) {
  const largo = distancia(a, b);
  const [ux, uz] = [(b.x - a.x) / largo, (b.z - a.z) / largo];
  return {
    largo,
    medir: ({ x, z }: Punto) => ({
      avance: (x - a.x) * ux + (z - a.z) * uz,
      lado: (z - a.z) * ux - (x - a.x) * uz,
    }),
    poner: (avance: number, lado: number): Punto => ({
      x: a.x + ux * avance - uz * lado,
      z: a.z + uz * avance + ux * lado,
    }),
  };
}
type Recta = ReturnType<typeof recta>;

/** Un punto de una cuadra: metros desde su esquina oriental y metros a su derecha, que aquí es el norte. */
export const enLaCuadra = (calle: Calle, i: number, avance: number, lado: number): Punto =>
  recta(esquina(calle, i), esquina(calle, i + 1)).poner(avance, lado);

/** Metros del eje al muro. */
export const alMuro = (calle: Calle, i: number): number => {
  const { calzada, anden } = calle.cuadras[i] ?? cuadra(0, 0);
  return calzada / 2 + anden;
};

// --- Las casas ---

/** Metros que un muro puede estar por fuera de la línea. Más atrás ya no es un frente corrido: es un retiro de verdad. */
const CORRIDO = 4.2;
/** Metros que se pasa de la esquina: los chaflanes quedan por fuera de la cuadra. */
const PASADA = 1;
/** Metros a lo ancho por cada metro a lo largo. Un muro más atravesado no es un frente. */
const ATRAVESADO = 0.4;
/** Metros. Un muro que va así de atrás del frente de su propia casa es un recodo: no se adelanta. */
const RECODO = 0.9;
/** Metros. Más cerca, dos puntas son la misma. */
const JUNTAS = 0.05;

/** Van retiradas de verdad, detrás de una plazuela, un jardín o una reja. */
const RETIRADAS = new Set([
  'edificio-558023042',
  'calle-6-centro-comercial',
  'carrera-6-e-comercial-sur',
  'ulloa-reja',
  // Estas quedan detrás de otra casa.
  'edificio-754717495',
  'edificio-754717575',
  'edificio-754717583',
]);

interface Linea {
  readonly eje: Recta;
  readonly lado: 1 | -1;
  readonly muro: number;
}

/** La carrera 9 entre las dos calles: una casa se salía 1,3 m y dejaba sin andén la cuadra. El ancho es estimado. */
const CARRERA_9 = cuadra(5.8, 1.3);
const EN_LA_3 = 1;
const EN_LA_9 = 7;
const EN_LA_10 = 8;

const LINEAS: readonly Linea[] = [
  ...CALLES.flatMap((calle) =>
    calle.cuadras.map((_, i) => ({
      eje: recta(esquina(calle, i), esquina(calle, i + 1)),
      muro: alMuro(calle, i),
    })),
  ),
  {
    eje: recta(esquina(calle6, EN_LA_9), esquina(calle7, EN_LA_9)),
    muro: CARRERA_9.calzada / 2 + CARRERA_9.anden,
  },
  // Frente a la carrera 10A, que llega solo del sur, hay una casa que da a las dos cuadras.
  {
    eje: recta(esquina(calle6, EN_LA_10), esquina(calle6, EN_LA_10 + 2)),
    muro: alMuro(calle6, EN_LA_10),
  },
].flatMap((linea) => ([1, -1] as const).map((lado) => ({ ...linea, lado })));

/** Las cuadras de muro a muro. */
export const franjasRectas = CALLES.flatMap((calle) =>
  calle.cuadras.map((_, i) => ({
    trazado: [esquina(calle, i), esquina(calle, i + 1)].map(aCoordenada),
    ancho: alMuro(calle, i) * 2,
  })),
);

type Frente = readonly [desde: number, hasta: number, antes: number, despues: number];

/** El contorno visto desde una línea: a lo largo, y a lo hondo desde el eje hacia la casa. */
const desde = ({ eje, lado }: Linea, contorno: readonly Punto[]) =>
  contorno.map((punto) => {
    const medida = eje.medir(punto);
    return { avance: medida.avance, hondo: medida.lado * lado };
  });
type Visto = ReturnType<typeof desde>[number];

/** Qué puntas de la casa son de un muro que da a esa acera. */
function puntasDelFrente({ eje, muro }: Linea, vistos: readonly Visto[]): Set<number> {
  const muros: { readonly i: number; readonly j: number; readonly alto: number }[] = [];
  const medio = vistos.reduce((suma, { hondo }) => suma + hondo, 0) / vistos.length;
  const puntas = new Set<number>();
  if (medio < muro) return puntas;
  for (const [i, a] of vistos.entries()) {
    const j = (i + 1) % vistos.length;
    const b = vistos[j] ?? a;
    const [corto, largo] = [Math.min(a.avance, b.avance), Math.max(a.avance, b.avance)];
    const adentro = corto > -PASADA && largo < eje.largo + PASADA;
    const cerca = [a, b].every(({ hondo }) => Math.abs(hondo - muro) < CORRIDO);
    const derecho = Math.abs(a.hondo - b.hondo) < ATRAVESADO * (largo - corto);
    // Por delante no puede tener otro pedazo suyo: sería el muro de un patio o el del fondo.
    const mitad = (corto + largo) / 2;
    const alto = (a.hondo + b.hondo) / 2;
    const tapado = vistos.some((p, k) => {
      const q = vistos[(k + 1) % vistos.length] ?? p;
      if (k === i || (p.avance - mitad) * (q.avance - mitad) >= 0) return false;
      const t = (mitad - p.avance) / (q.avance - p.avance);
      return p.hondo + (q.hondo - p.hondo) * t < alto - JUNTAS;
    });
    if (adentro && cerca && derecho && !tapado) muros.push({ i, j, alto });
  }
  const primero = Math.min(...muros.map(({ alto }) => alto));
  for (const { i, j, alto } of muros) if (alto < primero + RECODO) puntas.add(i).add(j);
  return puntas;
}

/** Lleva el frente a la línea de la cuadra, siguiendo los muros de los lados para no montarse en la casa vecina. */
function alinear(linea: Linea, contorno: readonly Punto[]): { nuevo: Punto[]; frentes: Frente[] } {
  const vistos = desde(linea, contorno);
  const puntas = puntasDelFrente(linea, vistos);
  if (puntas.size === 0) return { nuevo: [...contorno], frentes: [] };
  const total = vistos.length;
  const nuevo = contorno.flatMap((punto, i) => {
    const visto = vistos[i];
    if (!visto || !puntas.has(i)) return [punto];
    const vecino = [vistos[(i + 1) % total], vistos[(i - 1 + total) % total]].find(
      (otro, k) => otro && !puntas.has((i + (k === 0 ? 1 : -1) + total) % total),
    );
    const sube = vecino ? vecino.hondo - visto.hondo : 0;
    const corre =
      vecino && sube > 1 && Math.abs(vecino.avance - visto.avance) < sube * ATRAVESADO
        ? ((vecino.avance - visto.avance) / sube) * (linea.muro - visto.hondo)
        : 0;
    return [linea.eje.poner(visto.avance + corre, linea.muro * linea.lado)];
  });
  const frentes = vistos.flatMap((a, i): Frente[] => {
    const j = (i + 1) % total;
    const b = vistos[j];
    return b && puntas.has(i) && puntas.has(j) ? [[a.avance, b.avance, a.hondo, b.hondo]] : [];
  });
  return {
    nuevo: nuevo.filter((p, i) => distancia(p, nuevo.at(i - 1) ?? p) > JUNTAS),
    frentes,
  };
}

/** Un cuerpo del edificio se corre lo mismo que el muro que tiene delante. */
function seguir(linea: Linea, frentes: readonly Frente[], contorno: readonly Punto[]): Punto[] {
  return desde(linea, contorno).map(({ avance, hondo }, i) => {
    const frente = frentes.find(
      ([a, b]) => avance > Math.min(a, b) - JUNTAS && avance < Math.max(a, b) + JUNTAS,
    );
    const quieto = contorno[i] ?? linea.eje.poner(avance, hondo * linea.lado);
    if (!frente) return quieto;
    const [a, b, antes, despues] = frente;
    const muro = antes + ((avance - a) / (b - a)) * (despues - antes);
    // Lo que va más atrás que el muro, como el fondo de la casa, no se mueve.
    if (Math.abs(hondo - muro) > 1) return quieto;
    return linea.eje.poner(avance, (hondo + linea.muro - muro) * linea.lado);
  });
}

/**
 * Lleva a una sola línea los frentes de las calles 6 y 7, y los de la carrera 9 entre las dos. El número de muros no
 * cambia, así que cada receta sigue en el suyo.
 */
export function alinearCasas(edificios: readonly Edificio[]): Edificio[] {
  // Lo que todavía se asoma, como el chaflán de una esquina, se recorta.
  return abrirCalles(edificios.map(alinearCasa), franjasRectas, ORIGEN, RETIRADAS);
}

function alinearCasa(edificio: Edificio): Edificio {
  if (RETIRADAS.has(edificio.id)) return edificio;
  let contorno = edificio.contorno.map(aMetros);
  let cuerpos = edificio.fachada?.cuerpos?.map((cuerpo) => cuerpo.contorno.map(aMetros));
  let movida = false;
  for (const linea of LINEAS) {
    const { nuevo, frentes } = alinear(linea, contorno);
    if (frentes.length === 0) continue;
    contorno = nuevo;
    cuerpos = cuerpos?.map((cuerpo) => seguir(linea, frentes, cuerpo));
    movida = true;
  }
  if (!movida) return edificio;
  return {
    ...edificio,
    contorno: contorno.map(aCoordenada),
    ...(edificio.fachada && {
      fachada: {
        ...edificio.fachada,
        ...(edificio.fachada.cuerpos && {
          cuerpos: edificio.fachada.cuerpos.map((cuerpo, i) => ({
            ...cuerpo,
            contorno: (cuerpos?.[i] ?? []).map(aCoordenada),
          })),
        }),
      },
    }),
  };
}

// --- Los ejes ---

/** Metros. Lo que llega así de cerca de una esquina es de esa esquina. */
const EN_LA_ESQUINA = 7;
/** Metros. De ahí en adelante se mira para dónde va una calle: más cerca está la boca del cruce. */
const RUMBO = 15;

const conNombre = ({ nombre, superficie = 'calzada' }: Via) =>
  nombre !== undefined && superficie === 'calzada';
/** Quita el número que le pone `enderezarCalles` a cada pedazo. */
const raiz = (id: string) => id.replace(/\/\d+$/, '');

/** Las carreras 3 y 9 son angostas: si el cruce se corre medio metro, una de sus aceras se queda sin andén. */
const QUIETAS = new Set([
  esquina(calle6, EN_LA_3),
  esquina(calle6, EN_LA_9),
  esquina(calle7, EN_LA_9),
]);

/** Donde la carrera corta la línea de la calle: así la carrera no se tuerce. */
function esquinaEnLaCarrera(calle: Calle, i: number, vias: readonly Via[]): Punto {
  const puesta = esquina(calle, i);
  if (QUIETAS.has(puesta)) return puesta;
  const eje = recta(
    calle.esquinas[i - 1] ?? puesta,
    calle.esquinas[i - 1] ? puesta : esquina(calle, i + 1),
  );
  for (const via of vias) {
    if (!conNombre(via) || via.nombre === calle.nombre) continue;
    const trazado = via.trazado.map(aMetros);
    const cruce = trazado.find((punto) => distancia(punto, puesta) < EN_LA_ESQUINA);
    const lejos = cruce && trazado.find((punto) => distancia(punto, cruce) > RUMBO);
    if (!cruce || !lejos) continue;
    const [a, b] = [eje.medir(cruce), eje.medir(lejos)];
    const t = a.lado / (a.lado - b.lado);
    return eje.poner(a.avance + (b.avance - a.avance) * t, 0);
  }
  return puesta;
}

/** Deja las calles 6 y 7 en su línea, con el ancho de cada cuadra, y lleva hasta ella lo que les llega. */
export function fijarEjes(vias: readonly Via[]): Via[] {
  const fijas = CALLES.map((calle) => ({
    ...calle,
    esquinas: calle.esquinas.map((_, i) => esquinaEnLaCarrera(calle, i, vias)),
  }));
  const todas = fijas.flatMap(({ esquinas }) => esquinas);
  const suya = ({ nombre }: Via) => fijas.find((calle) => calle.nombre === nombre);
  const hechas = new Set<string>();
  return vias.flatMap((via) => {
    const calle = suya(via);
    if (calle) {
      const id = raiz(via.id);
      if (hechas.has(id)) return [];
      hechas.add(id);
      return porCuadras(
        calle,
        vias.filter((otra) => raiz(otra.id) === id),
      );
    }
    if ((via.superficie ?? 'calzada') !== 'calzada') return [via];
    const ultimo = via.trazado.length - 1;
    const trazado = via.trazado.map((punta, i) => {
      const punto = aMetros(punta);
      if (via.nombre) {
        const cruce = todas.find((otra) => distancia(otra, punto) < EN_LA_ESQUINA - 2);
        // Las bocas de un cruce corrido estorban: el cruce ya no se corre.
        return cruce ? aCoordenada(cruce) : punta;
      }
      const llega = i === 0 || i === ultimo ? llegarAlEje(fijas, punto) : undefined;
      return llega ? aCoordenada(llega) : punta;
    });
    return [
      { ...via, trazado: trazado.filter((punta, i) => String(punta) !== String(trazado[i - 1])) },
    ];
  });
}

/** Una entrada sin nombre termina en el eje de la calle. */
function llegarAlEje(calles: readonly Calle[], punto: Punto): Punto | undefined {
  for (const calle of calles) {
    for (const i of calle.cuadras.keys()) {
      const eje = recta(esquina(calle, i), esquina(calle, i + 1));
      const { avance, lado } = eje.medir(punto);
      if (Math.abs(lado) < 4 && avance > 0 && avance < eje.largo) return eje.poner(avance, 0);
    }
  }
  return undefined;
}

/** Parte una vía en cuadras, cada una con su ancho. Lo que se sale de la carrera 2 o de la 11 queda como estaba. */
function porCuadras(calle: Calle, pedazos: readonly Via[]): Via[] {
  const [primera] = pedazos;
  if (!primera) return [];
  const trazado = pedazos.flatMap((via) => via.trazado.map(aMetros));
  const puestas = trazado.map((punto) =>
    calle.esquinas.findIndex((otra) => distancia(otra, punto) < EN_LA_ESQUINA),
  );
  const cruces = puestas.filter((cual, i) => cual !== -1 && puestas.indexOf(cual) === i);
  const [desde, hasta] = [cruces[0], cruces.at(-1)];
  if (desde === undefined || hasta === undefined) return [...pedazos];
  const antes = trazado.slice(0, puestas.indexOf(desde));
  const despues = trazado.slice(puestas.lastIndexOf(hasta) + 1);
  const paso = desde < hasta ? 1 : -1;
  const partes = Array.from({ length: Math.abs(hasta - desde) }, (_, k) => {
    const [a, b] = [desde + k * paso, desde + (k + 1) * paso];
    const { calzada = primera.ancho, gasto } = calle.cuadras[Math.min(a, b)] ?? {};
    return {
      ancho: calzada,
      ...(gasto && { gasto }),
      puntos: [esquina(calle, a), esquina(calle, b)],
    };
  });
  const enteras: readonly (Pick<Via, 'ancho' | 'gasto'> & { readonly puntos: Punto[] })[] = [
    ...(antes.length > 0
      ? [{ ancho: primera.ancho, puntos: [...antes, esquina(calle, desde)] }]
      : []),
    ...partes,
    ...(despues.length > 0
      ? [{ ancho: pedazos.at(-1)?.ancho ?? 0, puntos: [esquina(calle, hasta), ...despues] }]
      : []),
  ];
  return enteras.map(({ puntos: suyos, ...lado }, k) => ({
    ...primera,
    id: k === 0 ? primera.id : `${primera.id}/${k + 1}`,
    ...lado,
    trazado: suyos.map(aCoordenada),
  }));
}
