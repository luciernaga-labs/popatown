import { crearAzar } from '../azar/azar.ts';
import type {
  Acabado,
  Ciudad,
  Edificio,
  Fachada,
  Frente,
  ReglasDeFachada,
  Rumbo,
} from '../ciudad/contrato.ts';
import { apoyarCasas } from '../edificio/apoyo.ts';
import { estaDisenada, frentesDe, type Parte, partir, tramoDe } from '../edificio/partes.ts';
import { CAIDA_ALERO } from '../edificio/techo.ts';
import { type Rango, type Tramo, ubicar } from '../edificio/tramo.ts';
import type { Proyeccion, Punto } from '../mapa/proyeccion.ts';
import { PIE } from '../objetos/portes.ts';
import { solidosDe } from '../objetos/solidos.ts';
import { type HaciaLaCalle, mirarALaCalle } from './calle.ts';
import { componerFrente, escogerGusto, type Gusto } from './frente.ts';

const RUMBOS: readonly Rumbo[] = ['norte', 'sur', 'oriente', 'occidente'];
/** Metros. Lo que puede bajar la calle desde el piso de la casa hasta el pie de una puerta: una grada. */
const GRADA = 0.35;
/** Metros. El terreno puede quedar esto por encima del pie de la puerta sin que se note. */
const ENTERRADA = 0.03;
/** Metros libres delante de una puerta. */
const AL_SALIR = 2;
/** Metros. Cada cuánto se mira el terreno para saber a qué altura se para una casa. */
const CADA = 2;
/** Metros. Un muro más corto, en un lado que ya tiene receta, es un quiebre. */
const QUIEBRE = 4;
/** Triángulos de una puerta con lo que va encima, sin adornos y con todos. */
const VANO_SOLO = 5;
const VANO_CON_TODO = 57;

/** Un muro que nadie diseñó, con los pedazos suyos que dan a la calle. */
interface Vacio {
  /** Cuál de las partes del edificio: la primera es él mismo y siguen sus cuerpos. */
  readonly cual: number;
  readonly parte: Parte;
  readonly mira: Rumbo;
  readonly muro: number;
  readonly tramo: Tramo;
  readonly libres: readonly Rango[];
}

/** Devuelve la casa con sus muros vacíos llenos, o la misma si no le falta nada. */
export type Estimar = (edificio: Edificio) => Edificio;

/**
 * Les pone puertas y ventanas a los muros que dan a la calle y que nadie ha diseñado, según las reglas de la
 * ciudad. Todo lo que sale de aquí es una suposición: cada frente queda marcado como `estimado`, y desaparece
 * cuando ese lado tiene receta o se declara ciego. Lo diseñado no se toca. La misma ciudad da siempre las
 * mismas fachadas.
 *
 * Cada casa se estima la primera vez que alguien la pide: así quien entra no espera por las que no ve.
 */
export function crearEstimador(
  ciudad: Ciudad,
  proyeccion: Proyeccion,
  terrenoEn: (punto: Punto) => number,
): Estimar {
  const { fachadasEstimadas: reglas, estilo } = ciudad;
  if (!reglas) return (edificio) => edificio;
  const { semilla } = reglas;
  const haciaLaCalle = mirarALaCalle(ciudad, proyeccion, reglas.retiro);
  const apoyos = apoyarCasas(ciudad, proyeccion, terrenoEn);
  const estorbosAlFrente = buscarEstorbos(ciudad, proyeccion);
  const pisosDe = ({ altura }: Parte) => Math.max(1, Math.round(altura / estilo.alturaPiso));

  const estimar = (edificio: Edificio): Edificio => {
    const vacios = buscarVacios(
      edificio.fachada,
      partir(edificio, estilo, proyeccion),
      haciaLaCalle,
    );
    if (vacios.length === 0) return edificio;
    const { id, fachada } = edificio;
    const gusto = escogerGusto(reglas, crearAzar(semilla, 'casa', id));
    const { base, pie } = apoyos(id);
    // La calle queda al ras aunque el terreno diga otra cosa: puede ser una zona de altura fija.
    const pareja = base === pie;
    const piso =
      pareja || (fachada && estaDisenada(fachada)) ? base : puntoMasAlto(vacios, terrenoEn);
    const alRas = (tramo: Tramo, centro: number, ancho: number) =>
      pareja ||
      [-0.5, 0, 0.5].every((lado) => {
        const baja = piso - terrenoEn(enPlanta(tramo, centro + lado * ancho, 0));
        return baja <= GRADA && baja >= -ENTERRADA;
      });
    const cabePuerta = (tramo: Tramo) => {
      const tapada = estorbosAlFrente(tramo);
      return (centro: number, ancho: number) =>
        alRas(tramo, centro, ancho) && !tapada(centro, ancho);
    };
    const casas = vacios.map((vacio) => ({
      ...vacio,
      casas: vacio.libres.flatMap((libre) => enCasas(libre, reglas.porCasa)),
    }));
    const metros = casas.reduce(
      (suma, { parte, casas: suyas }) =>
        suma + pisosDe(parte) * suyas.reduce((total, [desde, hasta]) => total + hasta - desde, 0),
      0,
    );
    const { adornos, apretado } = repartirTriangulos(metros, reglas);
    const frentes = casas.flatMap(({ cual, parte, mira, muro, tramo, casas: suyas }) => {
      const { altura, acabado } = parte;
      const conAlero = acabado?.techo !== 'plano' && !acabado?.antepecho;
      const enElMuro = {
        largo: tramo.largo,
        tope: conAlero ? altura - CAIDA_ALERO : altura,
        altura,
        pisos: pisosDe(parte),
        conAlero,
        hierro: estilo.colores.hierro,
        cabePuerta: cabePuerta(tramo),
      };
      const detalles = suyas.flatMap((libre, i) => {
        // La primera es la de siempre: así los dos frentes de una esquina se parecen.
        const suyo =
          i === 0 ? gusto : escogerGusto(reglas, crearAzar(semilla, 'casa', `${id}-${mira}-${i}`));
        const azar = crearAzar(semilla, 'frente', [id, cual, mira, muro, i].join('-'));
        return componerFrente(
          { ...enElMuro, libre },
          { ...suyo, paso: suyo.paso * apretado },
          reglas,
          azar,
          adornos,
        );
      });
      const frente: Frente = { mira, muro, pisos: [], detalles, estimado: true };
      return detalles.length > 0 ? [{ cual, frente }] : [];
    });
    if (frentes.length === 0) return edificio;
    return { ...edificio, fachada: agregar(fachada, gusto, frentes) };
  };
  const listas = new Map<string, Edificio>();
  return (edificio) => {
    const lista = listas.get(edificio.id) ?? estimar(edificio);
    listas.set(edificio.id, lista);
    return lista;
  };
}

/** La ciudad entera, con todas sus casas estimadas de una vez. */
export function estimarFachadas(
  ciudad: Ciudad,
  proyeccion: Proyeccion,
  terrenoEn: (punto: Punto) => number,
): Ciudad {
  if (!ciudad.fachadasEstimadas) return ciudad;
  const estimar = crearEstimador(ciudad, proyeccion, terrenoEn);
  return { ...ciudad, edificios: ciudad.edificios.map(estimar) };
}

/** Un contorno del mapa puede juntar varias casas: un muro largo se reparte en frentes parecidos. */
function enCasas([desde, hasta]: Rango, porCasa: number): Rango[] {
  const cuantas = Math.max(1, Math.round((hasta - desde) / porCasa));
  const ancho = (hasta - desde) / cuantas;
  return Array.from({ length: cuantas }, (_, i) => [desde + i * ancho, desde + (i + 1) * ancho]);
}

/**
 * Lo que le cabe a un edificio en su tope. Primero se recortan los adornos, de 1 a 0; si ni los vanos solos
 * caben, se separan más.
 */
function repartirTriangulos(metros: number, { paso, triangulos }: ReglasDeFachada) {
  const porVano = triangulos / (metros / paso[0]);
  const adornos = Math.max(0, porVano - VANO_SOLO) / (VANO_CON_TODO - VANO_SOLO);
  return { adornos: Math.min(1, adornos), apretado: Math.max(1, VANO_SOLO / porVano) };
}

/**
 * Un muro con receta nunca se toca. Los demás muros de ese mismo lado, solo si son largos: uno corto es un
 * quiebre que la receta dejó liso a propósito.
 */
function buscarVacios(
  fachada: Fachada | undefined,
  partes: readonly Parte[],
  haciaLaCalle: HaciaLaCalle,
): Vacio[] {
  const ciegos = new Set(fachada?.ciegos);
  const frentes = partes.flatMap((parte) =>
    (parte.acabado?.frentes ?? []).map((frente) => ({ parte, frente })),
  );
  const conReceta = new Set(frentes.map(({ frente }) => frente.mira));
  /** Empieza con los diseñados. Un muro en diagonal mira a dos rumbos: va en el primero. */
  const listos = new Set(
    frentes
      .flatMap(({ parte, frente }) => {
        const { mira, pisos } = frente;
        return pisos.length > 0 ? frentesDe(parte, mira) : (tramoDe(parte, frente) ?? []);
      })
      .map(claveDe),
  );
  return partes.flatMap((parte, cual) =>
    RUMBOS.flatMap((mira) => {
      if (parte.desde > 0 || ciegos.has(mira)) return [];
      return frentesDe(parte, mira).flatMap((tramo, muro): Vacio[] => {
        const clave = claveDe(tramo);
        if (listos.has(clave) || (conReceta.has(mira) && tramo.largo < QUIEBRE)) return [];
        listos.add(clave);
        const libres = haciaLaCalle(tramo);
        return libres.length > 0 ? [{ cual, parte, mira, muro, tramo, libres }] : [];
      });
    }),
  );
}

const claveDe = ({ origen: { x, z } }: Tramo) => `${x},${z}`;

/** Suma los frentes a su parte. Una casa sin receta toma además los colores de su gusto. */
function agregar(
  fachada: Fachada | undefined,
  { muro, carpinteria }: Gusto,
  nuevos: readonly { readonly cual: number; readonly frente: Frente }[],
): Fachada {
  const sumar = <T extends Acabado>(acabado: T, cual: number): T => {
    const suyos = nuevos.filter((nuevo) => nuevo.cual === cual).map(({ frente }) => frente);
    return suyos.length > 0 ? { ...acabado, frentes: [...acabado.frentes, ...suyos] } : acabado;
  };
  if (!fachada) return sumar({ techo: 'teja', colores: { muro, carpinteria }, frentes: [] }, 0);
  const { cuerpos } = fachada;
  return {
    ...sumar(fachada, 0),
    ...(cuerpos && { cuerpos: cuerpos.map((cuerpo, i) => sumar(cuerpo, i + 1)) }),
  };
}

function puntoMasAlto(vacios: readonly Vacio[], terrenoEn: (punto: Punto) => number): number {
  const alturas = vacios.flatMap(({ tramo, libres }) =>
    libres.flatMap(([desde, hasta]) => {
      const cuantos = Math.ceil((hasta - desde) / CADA);
      return Array.from({ length: cuantos + 1 }, (_, i) =>
        terrenoEn(enPlanta(tramo, desde + ((hasta - desde) * i) / cuantos, 0)),
      );
    }),
  );
  return Math.max(...alturas);
}

/** Dice si un árbol, un poste o un puesto quedaría delante de una puerta. */
function buscarEstorbos(ciudad: Ciudad, proyeccion: Proyeccion) {
  const estorbos = [
    ...solidosDe(ciudad, proyeccion),
    ...(ciudad.arboles ?? []).map(({ en, radioTronco }) => ({
      centro: proyeccion.aMetros(en),
      radio: radioTronco * PIE,
    })),
  ];
  return ({ origen, u, n, largo }: Tramo) => {
    const alFrente = estorbos.flatMap(({ centro: { x, z }, radio }) => {
      const [dx, dz] = [x - origen.x, z - origen.z];
      const fuera = dx * n.x + dz * n.z;
      const en = dx * u.x + dz * u.z;
      const estorba =
        fuera >= -radio && fuera <= AL_SALIR + radio && en > -radio && en < largo + radio;
      return estorba ? [{ en, radio }] : [];
    });
    return (centro: number, ancho: number) =>
      alFrente.some(({ en, radio }) => Math.abs(en - centro) < ancho / 2 + radio);
  };
}

function enPlanta(tramo: Tramo, largo: number, fuera: number): Punto {
  const [x, , z] = ubicar(tramo, largo, 0, fuera);
  return { x, z };
}
