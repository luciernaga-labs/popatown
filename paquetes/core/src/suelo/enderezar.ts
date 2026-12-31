import type { Coordenada, Edificio, Via } from '../ciudad/contrato.ts';
import { type Caja, cajaDe, seTocan } from '../malla/cajas.ts';
import { crearProyeccion, type Punto } from '../mapa/proyeccion.ts';
import { agrupar } from './agrupar.ts';

/** Metros. Dos puntas más cercanas son la misma esquina: en los datos casi nunca coinciden. */
const MISMA_ESQUINA = 4;
/** Metros. Un quiebre que se sale menos que esto de la línea recta es un error del mapa, no una curva. */
const CASI_RECTA = 2.5;
/** Metros. En una curva de verdad solo sobran los puntos que casi no la doblan. */
const DETALLE_DE_CURVA = 0.3;
/** Metros. Tan cerca de una esquina, un punto de la curva cae dentro del cruce y tuerce la entrada. */
const DENTRO_DEL_CRUCE = 10;
/** Metros. Lo que ya está pegado a algo que no se mueve, como una calle de piedra, tampoco se mueve. */
const PEGADA = 2;
/** Metros de andén que se le buscan a cada lado antes de angostar la calzada. */
const ANDEN_DESEADO = 1.2;
/** Metros de andén, con su bordillo, que quedan donde la calle es más angosta. */
const ANDEN_MINIMO = 0.7;
/** Metros. Por menos no pasa un carro: ahí es la casa la que muerde el andén. */
const CALZADA_MINIMA = 3.8;
/** Metros que puede cambiar la calzada de una cuadra a la siguiente. */
const CAMBIO_DE_ANCHO = 2;
/** Metros. Así dos cuadras parecidas quedan iguales y sus bordillos siguen derecho. */
const ESCALON_DE_ANCHO = 0.4;
/** Metros entre una medida y otra a lo largo de la cuadra. */
const PASO = 2;
/** Metros a cada lado en los que un muro cuenta. */
const ALCANCE = 9;
/** Parte de la cuadra en la que un muro salido no angosta toda la calzada. */
const SALIENTES = 0.08;
/** Cuánto pesa seguir derecho en la esquina frente a quedar centrada entre los muros, por metro de cuadra. */
const DERECHO = 0.1;
/** Cuántas veces más pesa que quepa lo mínimo. */
const APURO = 6;
/** Metros del eje a un muro para que un carro no lo roce, y cuántas veces más pesa. */
const SIN_ROZAR = 1.4;
const ROCE = 200;
/** Coseno del quiebre más grande que todavía se endereza. */
const CASI_DERECHO = Math.cos((12 * Math.PI) / 180);
/** Metros desde el cruce hasta la boca de la cuadra. De ahí para adentro la calle va recta. */
const BOCA = 5;
/** Metros. Correr una cuadra menos que esto no se nota, y más ya no parece la misma calle. */
const CORRIDA_MINIMA = 0.15;
const CORRIDA_MAXIMA = 2;
/** Medidas con el andén muy angosto desde las que vale la pena correr la cuadra. */
const APRETADAS = 2;
/** Metros. Una entrada que termina así de cerca del eje ya llega a su calle. */
const YA_LLEGA = 0.3;
const VUELTAS = 60;
/** Metros. Si en una vuelta ninguna esquina se mueve más, ya están en su sitio. */
const QUIETAS = 0.003;

interface Esquina extends Punto {
  readonly fija: boolean;
}

/** Un pedazo recto entre dos esquinas, con lo que hay libre a cada lado. */
interface Tramo {
  readonly a: number;
  readonly b: number;
  readonly rumbo: Punto;
  readonly normal: Punto;
  readonly largo: number;
  /** Metros hasta los muros, a la izquierda y a la derecha, cada `PASO`. */
  readonly libres: readonly (readonly [avance: number, izquierda: number, derecha: number])[];
}

interface Casa {
  readonly contorno: readonly Punto[];
  readonly centro: Punto;
  readonly caja: Caja;
}

/**
 * Endereza las calles con nombre: cada una sigue recta de esquina a esquina, las que se cruzan
 * comparten el punto del cruce, y el eje se corre hasta quedar entre los muros. Donde las casas dan un
 * salto de una cuadra a la otra, cada cuadra va por su centro y la calle se corre dentro del cruce. La
 * calzada de cada cuadra tiene un solo ancho: el pedido o el que quepa. Las casas no se mueven.
 *
 * Donde cambia el ancho parte la vía: el primer pedazo conserva el `id` y los demás llevan `/2`, `/3`.
 */
export function enderezarCalles(
  vias: readonly Via[],
  edificios: readonly Pick<Edificio, 'contorno'>[],
  origen: Coordenada,
): Via[] {
  const { aMetros, aCoordenada } = crearProyeccion(origen);
  const esCalle = (via: Via) =>
    via.nombre !== undefined && (via.superficie ?? 'calzada') === 'calzada';
  const quietos = vias
    .filter((via) => (via.superficie ?? 'calzada') !== 'calzada')
    .flatMap(({ trazado }) => trazado.map(aMetros));
  const calles = vias.filter(esCalle);
  const { esquinas, caminos, sonCruce } = juntarEsquinas(
    calles.map((via) => ({ nombre: via.nombre ?? '', puntos: via.trazado.map(aMetros) })),
    quietos,
  );
  const casas = edificios.map(({ contorno }): Casa => {
    const puntos = contorno.map(aMetros);
    const caja = cajaDe(puntos);
    return {
      contorno: puntos,
      caja,
      centro: { x: (caja.x0 + caja.x1) / 2, z: (caja.z0 + caja.z1) / 2 },
    };
  });
  const tramos = caminos.map((camino) =>
    camino.slice(1).map((b, i) => medirTramo(camino[i] ?? b, b, esquinas, casas)),
  );
  const corridas = correrEsquinas(
    esquinas,
    calles.map(({ nombre = '', ancho }, i) => ({ nombre, ancho, tramos: tramos[i] ?? [] })),
  );
  const ejes = calles.map(({ ancho }, i) =>
    (tramos[i] ?? []).map((tramo) => {
      const conElPedido = centrarEnLaCuadra(tramo, corridas, sonCruce, ancho);
      // Si no cabe, se centra otra vez con el ancho que sí: así no pide campo para lo que no se va a dibujar.
      const cabe = anchoQueCabe(tramo, conElPedido, ancho);
      return cabe < ancho ? centrarEnLaCuadra(tramo, corridas, sonCruce, cabe) : conElPedido;
    }),
  );
  const anchosDe = emparejarAnchos(
    calles.map(({ nombre = '', ancho }, i) =>
      (tramos[i] ?? []).map((tramo, k) => ({
        nombre,
        tramo,
        ancho: anchoQueCabe(tramo, ejes[i]?.[k] ?? [], ancho),
      })),
    ),
  );
  const nuevas = new Map(
    calles.map((via, i) => {
      const suyos = tramos[i] ?? [];
      const anchos = anchosDe[i] ?? [];
      // Con el ancho ya decidido, una cuadra que casi deja sin andén a una acera le cede del que sobra al frente.
      const ejesFinales = suyos.map((tramo, k) => {
        const ancho = anchos[k] ?? via.ancho;
        const eje = ejes[i]?.[k] ?? [];
        return quedaDispareja(tramo, eje, ancho)
          ? centrarEnLaCuadra(tramo, corridas, sonCruce, ancho, ancho)
          : eje;
      });
      const enSuSitio = (esquina: number) => sumar(esquinas[esquina], corridas[esquina]);
      const pedazos: { ancho: number; puntos: Punto[] }[] = [];
      for (const [k, tramo] of suyos.entries()) {
        const ancho = anchos[k] ?? via.ancho;
        const [a, b] = [enSuSitio(tramo.a), enSuSitio(tramo.b)];
        const bocas = (ejesFinales[k] ?? []).slice(1, -1).map(({ avance, corrida }) => {
          const recto = sumar(esquinas[tramo.a], por(tramo.rumbo, avance));
          return sumar(recto, por(tramo.normal, corrida));
        });
        const anterior = pedazos.at(-1);
        if (anterior?.ancho === ancho) anterior.puntos.push(...bocas, b);
        else pedazos.push({ ancho, puntos: [a, ...bocas, b] });
      }
      return [
        via.id,
        pedazos.map(({ ancho, puntos }, k) => ({
          ...via,
          id: k === 0 ? via.id : `${via.id}/${k + 1}`,
          ancho,
          trazado: puntos.map(aCoordenada),
        })),
      ] as const;
    }),
  );
  const antes = calles.map(({ id, trazado }) => ({ id, eje: trazado.map(aMetros) }));
  /** Una entrada sin nombre sigue terminando en el eje de su calle: si no, le abre un hueco al andén de enfrente. */
  const seguir = (punta: Coordenada): Coordenada => {
    const p = aMetros(punta);
    const cerca = antes
      .map(({ id, eje }) => ({ id, metros: distancia(p, masCercano(eje, p)) }))
      .reduce((a, b) => (b.metros < a.metros ? b : a), { id: '', metros: MISMA_ESQUINA });
    const suyas = nuevas.get(cerca.id) ?? [];
    if (suyas.length === 0) return punta;
    const eje = suyas.flatMap(({ trazado }) => trazado.map(aMetros));
    const nueva = masCercano(eje, p);
    return distancia(p, nueva) < YA_LLEGA ? punta : aCoordenada(nueva);
  };
  const esEntrada = ({ nombre, superficie = 'calzada' }: Via) =>
    nombre === undefined && superficie === 'calzada';
  return vias.flatMap((via) => {
    if (esCalle(via)) return nuevas.get(via.id) ?? [via];
    if (!esEntrada(via)) return [via];
    const ultimo = via.trazado.length - 1;
    const trazado = via.trazado.map((p, i) => (i === 0 || i === ultimo ? seguir(p) : p));
    return [trazado.every((p, i) => p === via.trazado[i]) ? via : { ...via, trazado }];
  });
}

/** El punto de una línea que queda más cerca de otro. */
function masCercano(linea: readonly Punto[], p: Punto): Punto {
  const candidatos = linea.map((b, i) => {
    const a = linea[i - 1] ?? b;
    const { avance, largo } = situar(a, b, p);
    const t = Math.max(0, Math.min(1, avance / largo));
    return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t };
  });
  return candidatos.reduce((a, b) => (distancia(b, p) < distancia(a, p) ? b : a), {
    x: Number.POSITIVE_INFINITY,
    z: 0,
  });
}

const CERO: Punto = { x: 0, z: 0 };
const sumar = (a = CERO, b = CERO): Punto => ({ x: a.x + b.x, z: a.z + b.z });
const distancia = (a: Punto, b: Punto) => Math.hypot(b.x - a.x, b.z - a.z);
const punto = (a: Punto, b: Punto) => a.x * b.x + a.z * b.z;

interface Grupo {
  x: number;
  z: number;
  cuantos: number;
  readonly calles: Set<string>;
  /** Si ahí empieza o termina alguna calle. */
  punta: boolean;
}

/** Junta las puntas cercanas y deja en cada calle solo sus esquinas y sus curvas de verdad. */
function juntarEsquinas(
  calles: readonly { readonly nombre: string; readonly puntos: readonly Punto[] }[],
  quietos: readonly Punto[],
) {
  const grupos: Grupo[] = [];
  const juntar = (p: Punto) => {
    const cual = grupos.findIndex((grupo) => distancia(grupo, p) < MISMA_ESQUINA);
    return cual === -1
      ? grupos.push({ ...p, cuantos: 0, calles: new Set(), punta: false }) - 1
      : cual;
  };
  // Primero las puntas: un punto suelto al lado de una esquina no debe correrla ni volverse otra.
  for (const { puntos } of calles) {
    for (const p of [puntos[0], puntos.at(-1)]) {
      const grupo = p && grupos[juntar(p)];
      if (!p || !grupo) continue;
      grupo.x = (grupo.x * grupo.cuantos + p.x) / (grupo.cuantos + 1);
      grupo.z = (grupo.z * grupo.cuantos + p.z) / (grupo.cuantos + 1);
      grupo.cuantos++;
      grupo.punta = true;
    }
  }
  const caminos = calles.map(({ nombre, puntos }) => {
    const camino = puntos.map((p) => {
      const cual = juntar(p);
      grupos[cual]?.calles.add(nombre);
      return cual;
    });
    return camino.filter((cual, i) => cual !== camino[i - 1]);
  });
  const esquinas = grupos.map(({ x, z }): Esquina => {
    const quieto = quietos.find((otro) => distancia(otro, { x, z }) < PEGADA);
    return { x, z, fija: quieto !== undefined };
  });
  // Una calle que llega a la mitad de otra, donde esa otra no tiene ningún punto.
  const completos = caminos.map((camino, i) =>
    camino.flatMap((desde, k) => {
      const hasta = camino[k + 1];
      const [a, b] = [esquinas[desde], esquinas[hasta ?? desde]];
      if (hasta === undefined || !a || !b) return [desde];
      const enMedio = grupos.flatMap((grupo, cual) => {
        if (!grupo.punta || camino.includes(cual)) return [];
        const { avance, lado, largo } = situar(a, b, grupo);
        if (Math.abs(lado) > MISMA_ESQUINA || avance < 1 || avance > largo - 1) return [];
        grupo.calles.add(calles[i]?.nombre ?? '');
        return [{ cual, avance }];
      });
      return [desde, ...enMedio.sort((p, q) => p.avance - q.avance).map(({ cual }) => cual)];
    }),
  );
  const esEsquina = (cual: number) => {
    const grupo = grupos[cual];
    return grupo !== undefined && (grupo.punta || grupo.calles.size > 1);
  };
  return {
    esquinas,
    sonCruce: grupos.map(({ calles: suyas }) => suyas.size > 1),
    caminos: completos.map((camino) => quitarQuiebres(camino, esquinas, esEsquina)),
  };
}

const situar = (a: Punto, b: Punto, p: Punto) => {
  const largo = distancia(a, b) || 1;
  const [ux, uz] = [(b.x - a.x) / largo, (b.z - a.z) / largo];
  const [dx, dz] = [p.x - a.x, p.z - a.z];
  return { largo, avance: dx * ux + dz * uz, lado: dz * ux - dx * uz };
};

/** Entre dos esquinas, quita los puntos que casi no se salen de la recta. */
function quitarQuiebres(
  camino: readonly number[],
  esquinas: readonly Punto[],
  esEsquina: (cual: number) => boolean,
): number[] {
  const simplificar = (desde: number, hasta: number, tolerancia = CASI_RECTA): number[] => {
    const [a, b] = [esquinas[camino[desde] ?? -1], esquinas[camino[hasta] ?? -1]];
    if (!a || !b) return [];
    let [lejos, cual] = [tolerancia, -1];
    for (let i = desde + 1; i < hasta; i++) {
      const p = esquinas[camino[i] ?? -1];
      const lado = p ? Math.abs(situar(a, b, p).lado) : 0;
      if (lado > lejos) [lejos, cual] = [lado, i];
    }
    if (cual === -1) return [];
    return [
      ...simplificar(desde, cual, DETALLE_DE_CURVA),
      camino[cual] ?? 0,
      ...simplificar(cual, hasta, DETALLE_DE_CURVA),
    ];
  };
  const puestos = camino.flatMap((cual, i) =>
    i === 0 || i === camino.length - 1 || esEsquina(cual) ? [i] : [],
  );
  return puestos.flatMap((i, k) => {
    const desde = camino[i] ?? 0;
    const sigue = puestos[k + 1];
    if (sigue === undefined) return [desde];
    const puntas = [esquinas[desde] ?? CERO, esquinas[camino[sigue] ?? 0] ?? CERO];
    const lejosDelCruce = (cual: number) =>
      puntas.every((punta) => distancia(punta, esquinas[cual] ?? CERO) > DENTRO_DEL_CRUCE);
    return [desde, ...simplificar(i, sigue).filter(lejosDelCruce)];
  });
}

function medirTramo(
  a: number,
  b: number,
  esquinas: readonly Punto[],
  casas: readonly Casa[],
): Tramo {
  const [desde, hasta] = [esquinas[a] ?? CERO, esquinas[b] ?? CERO];
  const largo = distancia(desde, hasta) || 1;
  const cuantos = Math.max(1, Math.round(largo / PASO));
  const libres = Array.from({ length: cuantos - 1 }, (_, i): [number, number, number] => [
    ((i + 1) * largo) / cuantos,
    ALCANCE,
    ALCANCE,
  ]);
  const franja = cajaDe([desde, hasta]);
  const cerca: Caja = {
    x0: franja.x0 - ALCANCE,
    x1: franja.x1 + ALCANCE,
    z0: franja.z0 - ALCANCE,
    z1: franja.z1 + ALCANCE,
  };
  for (const { contorno, centro, caja } of casas) {
    if (!seTocan(caja, cerca)) continue;
    // El lado sale de la casa entera: si el eje le pasa por encima, se sabe hacia dónde apartarse.
    const aLaDerecha = situar(desde, hasta, centro).lado > 0;
    const puntas = contorno.map((p) => situar(desde, hasta, p));
    for (const [i, q] of puntas.entries()) {
      const p = puntas.at(i - 1) ?? q;
      const [corta, larga] = p.avance < q.avance ? [p, q] : [q, p];
      if (larga.avance === corta.avance) continue;
      const primero = Math.max(0, Math.ceil((corta.avance / largo) * cuantos) - 1);
      const ultimo = Math.min(libres.length - 1, Math.floor((larga.avance / largo) * cuantos) - 1);
      for (let k = primero; k <= ultimo; k++) {
        const libre = libres[k];
        if (!libre) continue;
        const t = (libre[0] - corta.avance) / (larga.avance - corta.avance);
        const lado = corta.lado + (larga.lado - corta.lado) * t;
        if (aLaDerecha) libre[2] = Math.min(libre[2], lado);
        else libre[1] = Math.min(libre[1], -lado);
      }
    }
  }
  return {
    a,
    b,
    largo,
    rumbo: { x: (hasta.x - desde.x) / largo, z: (hasta.z - desde.z) / largo },
    normal: { x: -(hasta.z - desde.z) / largo, z: (hasta.x - desde.x) / largo },
    libres,
  };
}

/** La suma de rectas que se quieren cumplir: cada una pide que `hacia · corrida` valga `cuanto`. */
class Pedidos {
  private xx = 0;
  private xz = 0;
  private zz = 0;
  private x = 0;
  private z = 0;
  pedir(hacia: Punto, cuanto: number, peso: number) {
    this.xx += peso * hacia.x * hacia.x;
    this.xz += peso * hacia.x * hacia.z;
    this.zz += peso * hacia.z * hacia.z;
    this.x += peso * hacia.x * cuanto;
    this.z += peso * hacia.z * cuanto;
  }
  resolver(): Punto {
    const quieta = 0.5;
    const [xx, zz] = [this.xx + quieta, this.zz + quieta];
    const divisor = xx * zz - this.xz * this.xz;
    return {
      x: (this.x * zz - this.z * this.xz) / divisor,
      z: (this.z * xx - this.x * this.xz) / divisor,
    };
  }
}

/** Un muro que no deja correr la calle más de `tope` metros hacia ese lado. */
interface Limite {
  /** Entre 0 y 1, a lo largo de la cuadra. */
  readonly parte: number;
  readonly lado: 1 | -1;
  readonly tope: number;
  readonly peso: number;
}

function limitesDe({ libres, largo }: Tramo, ancho: number): Limite[] {
  const medidas = [
    { cabe: ancho / 2 + ANDEN_DESEADO, peso: PASO },
    { cabe: CALZADA_MINIMA / 2 + ANDEN_MINIMO, peso: PASO * APURO },
    { cabe: SIN_ROZAR, peso: PASO * ROCE },
  ];
  return libres.flatMap(([avance, izquierda, derecha]) =>
    medidas.flatMap(({ cabe, peso }) => {
      const parte = avance / largo;
      return [
        ...(izquierda < ALCANCE
          ? [{ parte, lado: -1 as const, tope: izquierda - cabe, peso }]
          : []),
        ...(derecha < ALCANCE ? [{ parte, lado: 1 as const, tope: derecha - cabe, peso }] : []),
      ];
    }),
  );
}

/**
 * Cuánto se corre cada esquina para que la calle quede entre los muros y siga derecho en la cuadra que
 * viene. Mueve una a la vez, con las demás quietas, hasta que casi no cambian.
 */
function correrEsquinas(
  esquinas: readonly Esquina[],
  calles: readonly {
    readonly nombre: string;
    readonly ancho: number;
    readonly tramos: readonly Tramo[];
  }[],
): Punto[] {
  const corridas: Punto[] = esquinas.map(() => CERO);
  const todos = calles.flatMap(({ nombre, ancho, tramos }) =>
    tramos.map((tramo) => ({ nombre, tramo, limites: limitesDe(tramo, ancho) })),
  );
  const deEsquina = esquinas.map((_, i) =>
    todos.filter(({ tramo: { a, b } }) => a === i || b === i),
  );
  /** Las dos vecinas de cada esquina por la misma calle. */
  const ternas = esquinas.flatMap((medio, i) => {
    const vecinas = agrupar(deEsquina[i] ?? [], ({ nombre }) => nombre);
    return [...vecinas.values()].flatMap((suyos) => {
      const [a, b, sobra] = suyos.map(({ tramo }) => (tramo.a === i ? tramo.b : tramo.a));
      const [antes, despues] = [esquinas[a ?? -1], esquinas[b ?? -1]];
      if (a === undefined || b === undefined || sobra !== undefined || !antes || !despues)
        return [];
      const [ida, sigue] = [
        { x: medio.x - antes.x, z: medio.z - antes.z },
        { x: despues.x - medio.x, z: despues.z - medio.z },
      ];
      const [corto, otro] = [distancia(CERO, ida), distancia(CERO, sigue)];
      if (punto(ida, sigue) / (corto * otro) < CASI_DERECHO) return [];
      const largo = distancia(antes, despues);
      const normal = {
        x: -(despues.z - antes.z) / largo,
        z: (despues.x - antes.x) / largo,
      };
      const parte = corto / (corto + otro);
      return [
        {
          a,
          medio: i,
          b,
          normal,
          parte,
          salida: punto(ida, normal),
          peso: (DERECHO * (corto + otro)) / 2,
        },
      ];
    });
  });
  const ternasDe = esquinas.map((_, i) =>
    ternas.filter(({ a, medio, b }) => a === i || medio === i || b === i),
  );
  let mayor = Number.POSITIVE_INFINITY;
  for (let vuelta = 0; vuelta < VUELTAS && mayor > QUIETAS; vuelta++) {
    mayor = 0;
    for (const [i, { fija }] of esquinas.entries()) {
      if (fija) continue;
      const pedidos = new Pedidos();
      for (const { tramo, limites } of deEsquina[i] ?? []) {
        const soyA = tramo.a === i;
        const otra = punto(corridas[soyA ? tramo.b : tramo.a] ?? CERO, tramo.normal);
        const mia = punto(corridas[i] ?? CERO, tramo.normal);
        let [suma, peso] = [0, 0];
        for (const limite of limites) {
          const t = soyA ? 1 - limite.parte : limite.parte;
          const deLaOtra = otra * (1 - t);
          if ((mia * t + deLaOtra) * limite.lado <= limite.tope) continue;
          suma += limite.peso * t * (limite.tope * limite.lado - deLaOtra);
          peso += limite.peso * t * t;
        }
        if (peso > 0) pedidos.pedir(tramo.normal, suma / peso, peso);
      }
      for (const { a, medio, b, normal, parte, salida, peso } of ternasDe[i] ?? []) {
        const de = (cual: number) => punto(corridas[cual] ?? CERO, normal);
        const pesos = new Map([
          [a, parte - 1],
          [medio, 1],
          [b, -parte],
        ]);
        const mio = pesos.get(i) ?? 0;
        let falta = -salida;
        for (const [cual, cuanto] of pesos) if (cual !== i) falta -= cuanto * de(cual);
        pedidos.pedir(por(normal, mio), falta, peso);
      }
      const nueva = pedidos.resolver();
      mayor = Math.max(mayor, distancia(corridas[i] ?? CERO, nueva));
      corridas[i] = nueva;
    }
  }
  return corridas;
}

const por = ({ x, z }: Punto, cuanto: number): Punto => ({ x: x * cuanto, z: z * cuanto });

/** Un punto del eje de una cuadra: metros desde su inicio y metros que se corre hacia su `normal`. */
interface Corrida {
  readonly avance: number;
  readonly corrida: number;
}

const corridaEn = (eje: readonly Corrida[], avance: number): number => {
  const k = eje.findIndex((punto, i) => i > 0 && punto.avance >= avance);
  const [antes, despues] = [eje.at(k === -1 ? -2 : k - 1), eje.at(k)];
  if (!antes || !despues) return 0;
  const t = (avance - antes.avance) / (despues.avance - antes.avance);
  return antes.corrida + (despues.corrida - antes.corrida) * t;
};

/**
 * El eje de una cuadra. Va recto de cruce a cruce, menos donde así le quitaría el andén a un lado: entonces
 * se corre, y la diferencia con la cuadra que sigue queda entre las dos bocas del cruce, donde no hay andén.
 */
function centrarEnLaCuadra(
  tramo: Tramo,
  corridas: readonly Punto[],
  sonCruce: readonly boolean[],
  ancho: number,
  calzada = CALZADA_MINIMA,
): Corrida[] {
  const { a, b, rumbo, normal, largo, libres } = tramo;
  const [corridaA, corridaB] = [corridas[a] ?? CERO, corridas[b] ?? CERO];
  // La esquina también se corre a lo largo de la cuadra: la boca se mide desde donde quedó.
  const [inicio, fin] = [punto(corridaA, rumbo), largo + punto(corridaB, rumbo)];
  const recto = [
    { avance: inicio, corrida: punto(corridaA, normal) },
    { avance: fin, corrida: punto(corridaB, normal) },
  ];
  const adentro = fin - inicio - BOCA * 2;
  const minimo = calzada / 2 + ANDEN_MINIMO;
  const apretadas = libres.filter(([avance, izquierda, derecha]) => {
    const corrida = corridaEn(recto, avance);
    return Math.min(izquierda + corrida, derecha - corrida) < minimo - 0.05;
  });
  if (adentro < BOCA * 2 || apretadas.length < APRETADAS) return recto;
  const limites = limitesDe(tramo, ancho).flatMap((limite) => {
    const avance = limite.parte * largo;
    const t = (avance - inicio - BOCA) / adentro;
    return t < 0 || t > 1 ? [] : [{ ...limite, t, antes: corridaEn(recto, avance) }];
  });
  // En `x` va lo que se corre al inicio y en `z` lo del final.
  let mejor = CERO;
  for (let vuelta = 0; vuelta < VUELTAS; vuelta++) {
    const pedidos = new Pedidos();
    for (const { t, antes, lado, tope, peso } of limites) {
      const corrida = antes + mejor.x * (1 - t) + mejor.z * t;
      if (corrida * lado > tope) pedidos.pedir({ x: 1 - t, z: t }, tope * lado - antes, peso);
    }
    const nueva = pedidos.resolver();
    // A medio camino: un paso entero salta de un muro al del frente sin quedarse en el centro.
    mejor = { x: (mejor.x + nueva.x) / 2, z: (mejor.z + nueva.z) / 2 };
  }
  if (Math.max(Math.abs(mejor.x), Math.abs(mejor.z)) < CORRIDA_MINIMA) return recto;
  const bocas = [
    { avance: inicio + BOCA, cuanto: mejor.x, cruce: sonCruce[a] },
    { avance: fin - BOCA, cuanto: mejor.z, cruce: sonCruce[b] },
  ].flatMap(({ avance, cuanto, cruce }) => {
    if (!cruce) return [];
    const corto = Math.max(-CORRIDA_MAXIMA, Math.min(CORRIDA_MAXIMA, cuanto));
    return [{ avance, corrida: corridaEn(recto, avance) + corto }];
  });
  return [...recto.slice(0, 1), ...bocas, ...recto.slice(1)];
}

/** Si a una acera casi no le queda andén y a la del frente le sobra en ese mismo sitio. */
function quedaDispareja({ libres }: Tramo, eje: readonly Corrida[], ancho: number): boolean {
  const disparejas = libres.filter(([avance, izquierda, derecha]) => {
    const corrida = corridaEn(eje, avance);
    const [uno = 0, otro = 0] = [izquierda + corrida, derecha - corrida]
      .map((lado) => lado - ancho / 2)
      .sort((a, b) => a - b);
    return uno < ANDEN_MINIMO - 0.05 && otro > ANDEN_DESEADO;
  });
  return disparejas.length >= APRETADAS;
}

/** Un solo ancho para toda la cuadra: el pedido o el que deja andén a los dos lados. */
function anchoQueCabe({ libres }: Tramo, eje: readonly Corrida[], pedido: number): number {
  const lados = libres
    .map(([avance, izquierda, derecha]) => {
      const corrida = corridaEn(eje, avance);
      return Math.min(izquierda + corrida, derecha - corrida);
    })
    .sort((uno, otro) => uno - otro);
  const cabe = ((lados[Math.floor(lados.length * SALIENTES)] ?? ALCANCE) - ANDEN_MINIMO) * 2;
  if (cabe >= pedido) return pedido;
  const escalones = Math.floor(cabe / ESCALON_DE_ANCHO + 1e-6) * ESCALON_DE_ANCHO;
  return Math.min(pedido, Math.max(CALZADA_MINIMA, Math.round(escalones * 10) / 10));
}

/** Baja los anchos que cambian de golpe: una calle no pasa de angosta a muy ancha en una esquina. */
function emparejarAnchos(
  calles: readonly (readonly { nombre: string; tramo: Tramo; ancho: number }[])[],
): number[][] {
  const anchos = calles.map((cuadras) => cuadras.map(({ ancho }) => ancho));
  const lados = calles.flatMap((cuadras, i) =>
    cuadras.flatMap(({ nombre, tramo }, k) =>
      [tramo.a, tramo.b].map((esquina) => ({ lugar: `${nombre} ${esquina}`, i, k })),
    ),
  );
  const seguidas = [...agrupar(lados, ({ lugar }) => lugar).values()];
  for (let cambia = true; cambia; ) {
    cambia = false;
    for (const juntas of seguidas) {
      const tope = Math.min(...juntas.map(({ i, k }) => anchos[i]?.[k] ?? 0)) + CAMBIO_DE_ANCHO;
      for (const { i, k } of juntas) {
        const suyos = anchos[i];
        if (!suyos || (suyos[k] ?? 0) <= tope + 1e-6) continue;
        suyos[k] = Math.round(tope * 10) / 10;
        cambia = true;
      }
    }
  }
  return anchos;
}
