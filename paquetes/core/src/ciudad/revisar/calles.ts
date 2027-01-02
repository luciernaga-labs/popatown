import { AVISO, ENTRE_TODOS, PASO_AL_CRUZAR } from '../cebras.ts';
import type { Ciudad, Jinete, ModeloDeVehiculo, Pieza } from '../contrato.ts';
import { esTela } from '../tela.ts';
import { revisarPieza } from './objetos.ts';
import { colorMalo, crearRevisor, metrosEntre, type Revision } from './revision.ts';

export function revisarTrafico(
  ciudad: Ciudad,
  { problemas, revisarId, revisarPuntos, revisarMedida }: Revision,
): void {
  for (const [clave, vehiculo] of Object.entries(ciudad.vehiculos ?? {})) {
    const { modelo, adelanta: _, clase: __, ventana, peso, ...medidas } = vehiculo;
    for (const [nombre, medida] of Object.entries(medidas)) revisarMedida(clave, nombre, medida);
    if (ventana && !Object.values(ventana).every(Number.isFinite)) {
      problemas.push(`${clave}: su ventana necesita tres medidas.`);
    }
    if (!(Number.isFinite(peso) && peso >= 0)) {
      problemas.push(`${clave}: el peso no puede ser negativo.`);
    }
    revisarVehiculo(clave, modelo, problemas);
  }
  if (ciudad.trafico) {
    revisarMedida('trafico', 'densidad', ciudad.trafico.densidad);
    if (Object.keys(ciudad.vehiculos ?? {}).length === 0) {
      problemas.push('trafico: no hay vehículos.');
    } else if (Object.values(ciudad.vehiculos ?? {}).every(({ peso }) => peso === 0)) {
      problemas.push('trafico: algún vehículo debe tener un peso mayor que cero.');
    }
    const { parqueados = [], aLaMano = [] } = ciudad.trafico;
    const quietos = [
      ...parqueados.flatMap((grupo) => grupo.vehiculos),
      ...aLaMano.map(({ vehiculo }) => vehiculo),
    ];
    for (const clave of new Set(quietos)) {
      if (!ciudad.vehiculos?.[clave]) problemas.push(`trafico: no existe el vehículo ${clave}.`);
    }
    revisarPuntos(
      'trafico',
      aLaMano.map(({ en }) => en),
      0,
    );
  }
  for (const { id, en, ciclo, verde, ambar, rojoConAmbar = 0, poste } of ciudad.semaforos ?? []) {
    revisarId(id);
    revisarPuntos(id, [en, poste.en], 1);
    revisarMedida(id, 'ciclo', ciclo);
    revisarMedida(id, 'verde', verde.dura);
    revisarMedida(id, 'ámbar', ambar);
    if (!(verde.desde >= 0 && verde.desde + verde.dura + ambar <= ciclo)) {
      problemas.push(`${id}: el verde y el ámbar no caben en el ciclo.`);
    }
    if (!(rojoConAmbar >= 0 && verde.dura + ambar + rojoConAmbar <= ciclo)) {
      problemas.push(`${id}: el rojo con ámbar no cabe en lo que dura el rojo.`);
    }
  }
  for (const { id, desde, hasta, ancho, turno, gente } of ciudad.cebras ?? []) {
    revisarId(id);
    revisarPuntos(id, [desde, hasta], 2);
    revisarMedida(id, 'ancho', ancho);
    revisarMedida(id, 'ciclo', turno.ciclo);
    if (!(turno.desde >= 0 && turno.desde < turno.ciclo)) {
      problemas.push(`${id}: el turno empieza por fuera del ciclo.`);
    }
    if (metrosEntre(desde, hasta) / PASO_AL_CRUZAR + ENTRE_TODOS + AVISO > turno.ciclo) {
      problemas.push(`${id}: no alcanzan a cruzar antes del turno que sigue.`);
    }
    if (!(Number.isInteger(gente) && gente >= 0)) {
      problemas.push(`${id}: la gente debe ser un número entero.`);
    }
  }
}

export function revisarVias(
  ciudad: Ciudad,
  { problemas, revisarId, revisarPuntos, revisarMedida }: Revision,
): void {
  for (const { id, trazado, ancho, superficie = 'calzada', transito } of ciudad.vias) {
    revisarId(id);
    revisarPuntos(id, trazado, 2);
    revisarMedida(id, 'ancho', ancho);
    revisarMedida(id, 'velocidad', transito?.velocidad);
    if (transito?.filas && transito.sentido === 'ambos') {
      problemas.push(`${id}: las filas son para una calle de un solo sentido.`);
    }
    if (transito && superficie !== 'calzada') {
      problemas.push(`${id}: solo pasan carros por una calzada.`);
    }
  }
}

function revisarVehiculo(clave: string, modelo: ModeloDeVehiculo, problemas: string[]): void {
  const { cerca, lejos, pinturas, conductor } = modelo;
  if (pinturas.length === 0) problemas.push(`${clave}: necesita al menos una pintura.`);
  if (pinturas.some(colorMalo)) {
    problemas.push(`${clave}: una pintura no está entre 0 y 0xffffff.`);
  }
  const { rodaje, manubrio, jinete, direccionales, ...quietas } = cerca;
  const { radio = 1, brazos = 1, ruedas = [] } = rodaje ?? {};
  crearRevisor(problemas)(clave, 'radio de una rueda', radio);
  if (!(Number.isInteger(brazos) && brazos > 0)) {
    problemas.push(`${clave}: el rin necesita al menos un brazo.`);
  }
  if (rodaje && !(ruedas.length > 0 && ruedas.length <= 4)) {
    problemas.push(`${clave}: lleva de una a cuatro ruedas.`);
  }
  const deRueda = ruedas.map(({ piezas }, i) => [`rueda ${i + 1}`, piezas] as const);
  const deQuien = (quien: Jinete | undefined) =>
    (quien?.partes ?? []).map(
      ({ va, cual = 0, tinte = 'sin tinte', piezas }) =>
        [`${va} ${cual + 1} (${tinte})`, piezas] as const,
    );
  const { fijas, pintadas, luces } = manubrio ?? {};
  const deCerca = {
    ...quietas,
    // Las de una moto pueden ir todas en el manubrio.
    ...(luces && quietas.luces.length === 0 && { luces }),
    ...Object.fromEntries([
      ...deRueda,
      ...deQuien(jinete),
      ...(direccionales ?? []).map((piezas, i) => [`direccional ${i + 1}`, piezas] as const),
      ...Object.entries({ fijas, pintadas, luces }).flatMap(([parte, piezas]) =>
        piezas ? [[`${parte} del manubrio`, piezas] as const] : [],
      ),
    ]),
  };
  const suyas = conductor && Object.fromEntries(deQuien(conductor));
  const versiones = { cerca: deCerca, lejos, ...(suyas && { conductor: suyas }) };
  for (const [version, partes] of Object.entries(versiones)) {
    for (const [parte, piezas] of Object.entries<readonly Pieza[]>({ ...partes })) {
      const nombre = `${clave}, ${parte} de ${version}`;
      if (piezas.length === 0) problemas.push(`${nombre}: no tiene piezas.`);
      for (const [j, pieza] of piezas.entries()) {
        revisarPieza(`${nombre}, ${pieza.forma} ${j + 1}`, pieza, problemas);
        if (esTela(pieza)) problemas.push(`${nombre}: al viento solo va en un adorno de fachada.`);
      }
    }
  }
}
