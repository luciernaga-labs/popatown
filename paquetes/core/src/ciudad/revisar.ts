import { AVISO, ENTRE_TODOS, PASO_AL_CRUZAR } from './cebras.ts';
import type {
  Acabado,
  Afluencia,
  Alumbrado,
  Ave,
  Ciudad,
  Coordenada,
  Cupula,
  Detalle,
  Dibujo,
  DibujoPuesto,
  Festivo,
  Foco,
  FuenteDeHumo,
  Gente,
  Hoja,
  Horario,
  HorasDeAves,
  Livianas,
  Luz,
  Modelo,
  ModeloDeVehiculo,
  Pelaje,
  Pieza,
  Rango,
  Suelo,
  Terreno,
  Viento,
} from './contrato.ts';
import { MAXIMO_DE_GRUPOS } from './limites.ts';
import { cabenOvalos } from './ovalos.ts';
import { esTela } from './tela.ts';

/** Aproximado: `ciudad` no conoce la proyección, y para avisar alcanza. */
const metrosEntre = ([x1, y1]: Coordenada, [x2, y2]: Coordenada) =>
  Math.hypot((x2 - x1) * Math.cos((y1 * Math.PI) / 180), y2 - y1) * 111_320;

function revisarLugares(
  { lugares = [], edificios, suelos = [], puentes = [] }: Ciudad,
  revisarMedida: ReturnType<typeof crearRevisor>,
  problemas: string[],
): void {
  const hay = new Set([...edificios, ...suelos, ...puentes].map(({ id }) => id));
  const nombres = new Set<string>();
  for (const { nombre, partes, alcance } of lugares) {
    if (nombre.trim() === '') problemas.push(`lugar de ${partes[0]}: no tiene nombre.`);
    if (nombres.has(nombre)) problemas.push(`${nombre}: el lugar está repetido.`);
    nombres.add(nombre);
    revisarMedida(nombre, 'alcance', alcance);
    for (const id of partes) {
      if (!hay.has(id)) problemas.push(`${nombre}: no existe ${id}.`);
    }
  }
}

/** Busca datos que romperían el mundo. Devuelve los problemas encontrados. */
export function revisarCiudad(ciudad: Ciudad): string[] {
  const problemas: string[] = [];
  const ids = new Set<string>();

  const revisarId = (id: string) => {
    if (ids.has(id)) problemas.push(`${id}: el id está repetido.`);
    ids.add(id);
  };
  const revisarPuntos = (id: string, puntos: readonly Coordenada[], minimo: number) => {
    if (puntos.length < minimo) problemas.push(`${id}: necesita al menos ${minimo} puntos.`);
    if (!puntos.every(esCoordenada)) problemas.push(`${id}: tiene coordenadas inválidas.`);
  };
  const revisarMedida = crearRevisor(problemas);
  const revisarPelaje = (id: string, { talla, pelo, colores, arnes }: Pelaje) => {
    revisarMedida(id, 'talla', talla);
    if (!entre(pelo, 0, 1)) problemas.push(`${id}: el pelo debe estar entre 0 y 1.`);
    if ([...Object.values(colores), ...Object.values(arnes ?? {})].some(colorMalo)) {
      problemas.push(`${id}: sus colores deben estar entre 0 y 0xffffff.`);
    }
  };

  revisarPuntos('origen', [ciudad.origen], 1);
  if (ciudad.paseo) {
    const { desde, giro, inclinacion = 0, limite } = ciudad.paseo;
    revisarPuntos('paseo', [desde], 1);
    if (limite) revisarPuntos('paseo', limite, 3);
    if (!Number.isFinite(giro)) problemas.push('paseo: el giro debe ser un número.');
    if (!(Math.abs(inclinacion) <= 90)) problemas.push('paseo: la inclinación va de -90 a 90.');
  }
  revisarLugares(ciudad, revisarMedida, problemas);
  revisarMedida('estilo', 'pisosPorDefecto', ciudad.estilo.pisosPorDefecto);
  revisarMedida('estilo', 'alturaPiso', ciudad.estilo.alturaPiso);
  if (ciudad.terreno) {
    revisarPuntos('terreno', [ciudad.terreno.esquina], 1);
    revisarTerreno(ciudad.terreno, problemas);
  }
  const { desgaste, hojas = {} } = ciudad.estilo;
  if (!desgaste && Object.keys(hojas).length > 0) {
    problemas.push('estilo: las hojas necesitan desgaste.');
  }
  for (const [clave, hoja] of Object.entries(hojas)) revisarHoja(clave, hoja, problemas);
  if (desgaste) {
    const { color, alto, fuerza } = desgaste;
    if (!(Number.isInteger(color) && color >= 0 && color <= 0xffffff)) {
      problemas.push('estilo: el color del desgaste no es un color.');
    }
    revisarMedida('estilo', 'alto del desgaste', alto);
    if (!(fuerza >= 0 && fuerza <= 1)) {
      problemas.push('estilo: la fuerza del desgaste va de 0 a 1.');
    }
  }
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
  for (const { id, en, ciclo, verde, ambar, poste } of ciudad.semaforos ?? []) {
    revisarId(id);
    revisarPuntos(id, [en, poste.en], 1);
    revisarMedida(id, 'ciclo', ciclo);
    revisarMedida(id, 'verde', verde.dura);
    revisarMedida(id, 'ámbar', ambar);
    if (!(verde.desde >= 0 && verde.desde + verde.dura + ambar <= ciclo)) {
      problemas.push(`${id}: el verde y el ámbar no caben en el ciclo.`);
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
  const revisarDibujo = (id: string, { cual, eje }: DibujoPuesto) => {
    if (!Object.hasOwn(ciudad.dibujos ?? {}, cual)) {
      problemas.push(`${id}: el dibujo ${cual} no existe.`);
    }
    if (!eje) return;
    revisarPuntos(id, eje, 2);
    if (new Set(eje.map(String)).size < 2) problemas.push(`${id}: el eje no va a ninguna parte.`);
  };
  for (const [clave, dibujo] of Object.entries(ciudad.dibujos ?? {})) {
    revisarMedidasDeDibujo(clave, dibujo, problemas);
  }
  if (ciudad.edificios.length === 0) problemas.push('La ciudad no tiene edificios.');
  for (const { id, contorno, patios = [], altura, pisos, fachada } of ciudad.edificios) {
    revisarId(id);
    for (const anillo of [contorno, ...patios]) revisarPuntos(id, anillo, 3);
    revisarMedida(id, 'altura', altura);
    revisarMedida(id, 'pisos', pisos);
    if (!fachada) continue;
    const { cupula, cuerpos = [], desgaste: propio = 1 } = fachada;
    if (!(propio >= 0 && propio <= 2)) problemas.push(`${id}: el desgaste va de 0 a 2.`);
    if (cupula) {
      revisarPuntos(id, [cupula.centro], 1);
      revisarCupula(id, cupula, problemas);
    }
    revisarAcabado(id, fachada, problemas);
    for (const { hoja, color, abierto } of vanosConHoja([fachada, ...cuerpos])) {
      if (!Object.hasOwn(hojas, hoja)) problemas.push(`${id}: la hoja ${hoja} no existe.`);
      if (abierto) problemas.push(`${id}: un vano abierto no lleva hoja.`);
      if (color !== undefined && fachada.vidrios?.includes(color)) {
        problemas.push(`${id}: la hoja ${hoja} tiene el color de un vidrio.`);
      }
    }
    for (const [i, cuerpo] of cuerpos.entries()) {
      const nombre = `${id}, cuerpo ${i + 1}`;
      revisarPuntos(nombre, cuerpo.contorno, 3);
      revisarMedida(nombre, 'altura', cuerpo.altura);
      revisarMedida(nombre, 'desde', cuerpo.desde);
      if ((cuerpo.desde ?? 0) >= cuerpo.altura) {
        problemas.push(`${nombre}: empieza más arriba de donde termina.`);
      }
      revisarAcabado(nombre, cuerpo, problemas);
    }
  }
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
  const revisarCota = (id: string, cota: NonNullable<Suelo['cota']>) => {
    const puntas = typeof cota === 'number' ? [] : [cota.desde, cota.hasta];
    const alturas = typeof cota === 'number' ? [cota] : puntas.map(({ altura }) => altura);
    if (!alturas.every(Number.isFinite)) problemas.push(`${id}: la cota debe ser un número.`);
    if (typeof cota === 'number') return;
    revisarPuntos(
      id,
      puntas.map(({ en }) => en),
      2,
    );
    if (cota.desde.en.join() === cota.hasta.en.join()) {
      problemas.push(`${id}: las dos puntas de la rampa están en el mismo sitio.`);
    }
  };
  for (const { id, eje, ancho, apoyos = [], color, dibujo } of ciudad.puentes ?? []) {
    revisarId(id);
    revisarPuntos(
      id,
      eje.map(({ en }) => en),
      2,
    );
    if (eje.some(({ en }, i) => en.join() === eje[i - 1]?.en.join())) {
      problemas.push(`${id}: el eje repite un punto.`);
    }
    if (!eje.every(({ altura }) => Number.isFinite(altura))) {
      problemas.push(`${id}: la altura debe ser un número.`);
    }
    revisarMedida(id, 'ancho', ancho);
    for (const apoyo of apoyos) revisarPuntos(id, apoyo, 3);
    if (colorMalo(color)) problemas.push(`${id}: el color debe estar entre 0 y 0xffffff.`);
    if (dibujo !== undefined) revisarDibujo(id, { cual: dibujo });
  }
  for (const { id, filas, color, dibujo } of ciudad.revestimientos ?? []) {
    revisarId(id);
    const puntas = filas.flat();
    revisarPuntos(
      id,
      puntas.map(({ en }) => en),
      4,
    );
    if (filas.some(({ length }) => length !== filas[0]?.length)) {
      problemas.push(`${id}: todas las filas deben llevar las mismas puntas.`);
    }
    if (!puntas.every(({ altura, enDibujo }) => [altura, ...enDibujo].every(Number.isFinite))) {
      problemas.push(`${id}: las medidas de sus puntas deben ser números.`);
    }
    if (colorMalo(color)) problemas.push(`${id}: el color debe estar entre 0 y 0xffffff.`);
    revisarDibujo(id, { cual: dibujo });
  }
  for (const suelo of ciudad.suelos ?? []) {
    const { id, contorno, huecos = [], nivel = 0, cota, color = 0, dibujo } = suelo;
    revisarId(id);
    if (suelo.superficie === 'agua' && typeof cota !== 'number') {
      problemas.push(`${id}: el agua necesita una cota pareja.`);
    }
    if (cota !== undefined) {
      if (suelo.nivel !== undefined) problemas.push(`${id}: lleva cota o nivel, no los dos.`);
      revisarCota(id, cota);
    }
    for (const anillo of [contorno, ...huecos]) revisarPuntos(id, anillo, 3);
    if (!Number.isFinite(nivel)) problemas.push(`${id}: el nivel debe ser un número.`);
    if (colorMalo(color)) {
      problemas.push(`${id}: el color debe estar entre 0 y 0xffffff.`);
    }
    if (dibujo) revisarDibujo(id, dibujo);
  }
  if (ciudad.baldios) {
    const { superficie, color = 0, dibujo } = ciudad.baldios;
    if (superficie === 'agua') problemas.push('baldios: un lote no puede ser de agua.');
    if (colorMalo(color)) problemas.push('baldios: el color debe estar entre 0 y 0xffffff.');
    if (dibujo) revisarDibujo('baldios', dibujo);
  }
  for (const [clave, { colores, musgo = 0, densidad }] of Object.entries(ciudad.especies ?? {})) {
    if ([colores.tronco, ...colores.hojas, musgo].some(colorMalo)) {
      problemas.push(`${clave}: un color no está entre 0 y 0xffffff.`);
    }
    revisarMedida(clave, 'densidad', densidad);
  }
  for (const arbol of ciudad.arboles ?? []) {
    const { id, especie, en, altura, radioCopa, alturaLibre, radioTronco } = arbol;
    revisarId(id);
    revisarPuntos(id, [en], 1);
    if (!Object.hasOwn(ciudad.especies ?? {}, especie)) {
      problemas.push(`${id}: la especie ${especie} no existe.`);
    }
    revisarMedida(id, 'altura', altura);
    revisarMedida(id, 'radio de la copa', radioCopa);
    revisarMedida(id, 'altura libre', alturaLibre);
    revisarMedida(id, 'radio del tronco', radioTronco);
    if (alturaLibre >= altura) problemas.push(`${id}: la copa empieza más arriba que la punta.`);
  }
  for (const [clave, negocio] of Object.entries(ciudad.negocios ?? {})) {
    const suyas = [negocio, negocio.domingos || negocio];
    if (!suyas.every(({ abre, cierra }) => sonDosHoras(abre, cierra))) {
      problemas.push(`${clave}: abre y cierra deben ser dos horas distintas, entre 0 y 24.`);
    }
  }
  const revisarSuNegocio = (id: string, negocio: string | undefined) => {
    if (negocio !== undefined && !Object.hasOwn(ciudad.negocios ?? {}, negocio)) {
      problemas.push(`${id}: el negocio ${negocio} no existe.`);
    }
  };
  for (const [clave, modelo] of Object.entries(ciudad.modelos ?? {})) {
    revisarModelo(clave, modelo, problemas);
  }
  for (const { id, modelo, en, giro = 0, escala, negocio } of ciudad.objetos ?? []) {
    revisarId(id);
    revisarSuNegocio(id, negocio);
    if (negocio !== undefined && ciudad.modelos?.[modelo]?.focos?.length) {
      problemas.push(`${id}: lo que abre y cierra no puede llevar foco: alumbraría cerrado.`);
    }
    revisarPuntos(id, [en], 1);
    if (!Object.hasOwn(ciudad.modelos ?? {}, modelo)) {
      problemas.push(`${id}: el modelo ${modelo} no existe.`);
    }
    if (!Number.isFinite(giro)) problemas.push(`${id}: el giro debe ser un número.`);
    if (escala !== undefined) {
      if (!(Number.isFinite(escala) && escala > 0)) {
        problemas.push(`${id}: la escala debe ser mayor que cero.`);
      }
      const { solidos, focos } = ciudad.modelos?.[modelo] ?? {};
      if (solidos || focos) {
        problemas.push(
          `${id}: con escala no puede llevar sólidos ni foco: quedarían de otro tamaño.`,
        );
      }
    }
  }
  if (ciudad.luz) revisarLuz(ciudad.luz, problemas);
  for (const { id, en } of ciudad.luz?.alumbrado?.focos ?? []) {
    revisarId(id);
    revisarPuntos(id, [en], 1);
  }
  revisarAlumbrado(ciudad, problemas);
  if (ciudad.viento) revisarViento(ciudad.viento, problemas);
  for (const fuente of ciudad.humo ?? []) {
    revisarId(fuente.id);
    revisarPuntos(fuente.id, [fuente.en], 1);
    revisarSuNegocio(fuente.id, fuente.negocio);
    revisarHumo(fuente, problemas);
  }
  if (ciudad.livianas) {
    revisarLivianas(ciudad.livianas, problemas);
    for (const { id, en } of ciudad.livianas.regueros) {
      revisarId(id);
      revisarPuntos(id, [en], 1);
    }
  }
  if (ciudad.gente) {
    revisarGente(ciudad.gente, problemas);
    const conAndenes = ciudad.gente.andenes?.vias ?? [];
    if (new Set(conAndenes).size < conAndenes.length) {
      problemas.push('gente: hay calles repetidas en los andenes.');
    }
    for (const clave of new Set(conAndenes)) {
      if (!ciudad.vias.some(({ id }) => id === clave)) {
        problemas.push(`gente: la calle ${clave} no existe.`);
      }
    }
    for (const { id, en, negocio } of ciudad.gente.puestos ?? []) {
      revisarId(id);
      revisarSuNegocio(id, negocio);
      revisarPuntos(id, [en], 1);
    }
    for (const { id, en, negocio } of ciudad.gente.bailes ?? []) {
      revisarId(id);
      revisarSuNegocio(id, negocio);
      revisarPuntos(id, [en], 1);
    }
    for (const { id, modelo, desde, hasta, negocio } of ciudad.gente.ambulantes ?? []) {
      revisarId(id);
      revisarSuNegocio(id, negocio);
      revisarPuntos(id, [desde, hasta], 2);
      // Arrancar y frenar ocupan dos metros. Con las coordenadas malas ya hay otro aviso.
      if (metrosEntre(desde, hasta) < 2) {
        problemas.push(`${id}: su recorrido debe medir al menos 2 metros.`);
      }
      if (!Object.hasOwn(ciudad.modelos ?? {}, modelo)) {
        problemas.push(`${id}: el modelo ${modelo} no existe.`);
      }
    }
  }
  for (const { id, negocio, vende, vuelta, fila, clientes } of ciudad.gente?.ventas ?? []) {
    revisarId(id);
    revisarSuNegocio(id, negocio);
    revisarPuntos(id, vuelta, 3);
    for (const { descansa } of clientes) revisarPuntos(id, [descansa], 1);
    const venden = [...(ciudad.gente?.puestos ?? []), ...(ciudad.gente?.ambulantes ?? [])];
    if (!venden.some((uno) => uno.id === vende)) problemas.push(`${id}: no existe ${vende}.`);
    if (fila < 1) problemas.push(`${id}: en la fila debe caber alguien.`);
  }
  for (const [i, festivo] of (ciudad.festivos ?? []).entries()) {
    if (!existe(festivo)) problemas.push(`festivos: el ${i + 1} no existe.`);
  }
  if (ciudad.fecha !== undefined && !Number.isInteger(ciudad.fecha)) {
    problemas.push('fecha: debe ser un número entero de días.');
  }
  if (ciudad.afluencia)
    revisarAfluencia(ciudad.afluencia, ciudad.gente?.personajes ?? {}, problemas);
  for (const grupo of ciudad.animales ?? []) {
    const { id } = grupo;
    revisarId(id);
    if (grupo.horario) revisarHoras(id, grupo.horario, problemas);
    if (grupo.especie === 'perro') {
      revisarPuntos(id, [grupo.en], 1);
      revisarMedida(id, 'radio', grupo.radio);
      if (grupo.giro !== undefined && !Number.isFinite(grupo.giro)) {
        problemas.push(`${id}: el giro debe ser un número.`);
      }
      if (typeof grupo.pelaje !== 'number') revisarPelaje(id, grupo.pelaje);
      continue;
    }
    const { cantidad, enCelular, colores, sitio, cornisa } = grupo;
    for (const cuantas of [cantidad, enCelular]) {
      if (!(Number.isInteger(cuantas) && cuantas >= 0)) {
        problemas.push(`${id}: la cantidad debe ser un número entero.`);
      }
    }
    if (colores.length === 0) problemas.push(`${id}: no tiene colores.`);
    if (!sitio && !cornisa) problemas.push(`${id}: necesita un sitio o una cornisa.`);
    if (sitio) {
      revisarPuntos(id, [sitio.en], 1);
      revisarMedida(id, 'radio', sitio.radio);
    }
    if (cornisa) {
      revisarPuntos(id, [cornisa.desde, cornisa.hasta], 2);
      revisarMedida(id, 'altura', cornisa.altura);
      if (!Number.isFinite(cornisa.giro)) problemas.push(`${id}: el giro debe ser un número.`);
    }
  }
  if (ciudad.companero) {
    const { id, pelaje } = ciudad.companero;
    revisarId(id);
    revisarPelaje(id, pelaje);
  }
  for (const ave of ciudad.aves ?? []) {
    revisarId(ave.id);
    revisarAve(ave, problemas);
    const { rutina } = ave;
    const puntos =
      rutina.clase === 'cruza'
        ? rutina.sitios
        : rutina.paradas.flatMap(({ puestos }) => puestos.map(({ en }) => en));
    revisarPuntos(ave.id, puntos, 1);
  }
  if (ciudad.creditos.length === 0) problemas.push('Faltan los créditos de los datos.');
  return problemas;
}

function revisarTerreno({ paso, alturas }: Terreno, problemas: string[]): void {
  crearRevisor(problemas)('terreno', 'paso', paso);
  const [primera = []] = alturas;
  if (alturas.length < 2 || primera.length < 2) {
    problemas.push('terreno: necesita al menos dos filas de dos alturas.');
  }
  if (alturas.some((fila) => fila.length !== primera.length)) {
    problemas.push('terreno: las filas no tienen el mismo largo.');
  }
  if (!alturas.flat().every(Number.isFinite)) {
    problemas.push('terreno: tiene alturas que no son números.');
  }
  const borde = [primera, alturas.at(-1) ?? [], ...alturas.map((fila) => [fila[0], fila.at(-1)])];
  if (borde.flat().some((altura) => altura !== 0)) {
    problemas.push('terreno: el borde debe quedar en cero, o habría un salto con lo que sigue.');
  }
}

const colorMalo = (color: number) => !Number.isInteger(color) || color < 0 || color > 0xffffff;

function crearRevisor(problemas: string[]) {
  return (id: string, nombre: string, valor: number | undefined) => {
    if (valor !== undefined && !(Number.isFinite(valor) && valor > 0)) {
      problemas.push(`${id}: ${nombre} debe ser mayor que cero.`);
    }
  };
}

function revisarMedidasDeDibujo(clave: string, dibujo: Dibujo, problemas: string[]): void {
  const revisarMedida = crearRevisor(problemas);
  const revisarJunta = (junta: number, pieza: number) => {
    if (!(junta >= 0 && junta < pieza)) problemas.push(`${clave}: la junta no cabe en la pieza.`);
  };
  switch (dibujo.tipo) {
    case 'losas':
      if (dibujo.hiladas.length === 0) problemas.push(`${clave}: le faltan hiladas.`);
      for (const hilada of dibujo.hiladas) revisarMedida(clave, 'hilada', hilada);
      revisarMedida(clave, 'largo', dibujo.largo);
      revisarJunta(dibujo.junta, Math.min(dibujo.largo, ...dibujo.hiladas));
      return;
    case 'losetas': {
      const { franjas, cruzada, lado, cinta } = dibujo;
      if (franjas.length % 2 === 0) {
        problemas.push(`${clave}: las franjas deben empezar y terminar en cinta.`);
      }
      for (const franja of franjas) revisarMedida(clave, 'franja', franja);
      revisarMedida(clave, 'lado', lado);
      revisarMedida(clave, 'ancho de la cinta cruzada', cruzada.ancho);
      if (!(cruzada.cada > cruzada.ancho)) {
        problemas.push(`${clave}: entre dos cintas cruzadas no caben losetas.`);
      }
      if (colorMalo(cinta)) problemas.push(`${clave}: el color debe estar entre 0 y 0xffffff.`);
      return;
    }
    case 'baldosas':
      revisarMedida(clave, 'lado', dibujo.lado);
      revisarJunta(dibujo.junta, dibujo.lado);
      if (!((dibujo.partidas ?? 0) >= 0 && (dibujo.partidas ?? 0) <= 1)) {
        problemas.push(`${clave}: las partidas van de 0 a 1.`);
      }
      return;
    case 'rayas':
      revisarMedida(clave, 'ancho', dibujo.ancho);
      revisarMedida(clave, 'cada', dibujo.cada);
      for (const {
        entre: [desde, hasta],
        pinta,
      } of dibujo.rayas) {
        revisarMedida(clave, 'lo pintado', pinta);
        if (!(desde >= 0 && desde < hasta && hasta <= dibujo.ancho)) {
          problemas.push(`${clave}: una raya se sale del ancho.`);
        }
      }
      if (!(dibujo.gasto >= 0 && dibujo.gasto <= 1)) {
        problemas.push(`${clave}: el gasto va de 0 a 1.`);
      }
      if (colorMalo(dibujo.pintura)) {
        problemas.push(`${clave}: el color debe estar entre 0 y 0xffffff.`);
      }
      return;
    case 'ladrillos':
      revisarMedida(clave, 'ancho', dibujo.ancho);
      revisarMedida(clave, 'largo', dibujo.largo);
      revisarJunta(dibujo.junta, Math.min(dibujo.ancho, dibujo.largo));
      if (dibujo.viejos) {
        const { variacion, otro } = dibujo.viejos;
        if (!(variacion >= 0 && variacion <= 1)) {
          problemas.push(`${clave}: la variación va de 0 a 1.`);
        }
        if (colorMalo(otro)) problemas.push(`${clave}: el color debe estar entre 0 y 0xffffff.`);
      }
      return;
    case 'empedrado':
      revisarMedida(clave, 'ancho', dibujo.ancho);
      revisarMedida(clave, 'largo', dibujo.largo);
      revisarJunta(dibujo.junta, Math.min(dibujo.ancho, dibujo.largo));
      if (!(dibujo.variacion >= 0 && dibujo.variacion <= 1)) {
        problemas.push(`${clave}: la variación va de 0 a 1.`);
      }
      if (colorMalo(dibujo.mortero)) problemas.push(`${clave}: el color del mortero no sirve.`);
      return;
    case 'cesped':
      if (!(dibujo.calvas >= 0 && dibujo.calvas <= 1)) {
        problemas.push(`${clave}: las calvas van de 0 a 1.`);
      }
      if (colorMalo(dibujo.tierra)) {
        problemas.push(`${clave}: el color debe estar entre 0 y 0xffffff.`);
      }
      return;
    case 'moldura':
      revisarMedida(clave, 'alto', dibujo.alto);
      if (!(dibujo.tapa > 0 && dibujo.tapa < dibujo.alto)) {
        problemas.push(`${clave}: la tapa debe caber en el alto.`);
      }
      if (colorMalo(dibujo.color)) {
        problemas.push(`${clave}: el color debe estar entre 0 y 0xffffff.`);
      }
  }
}

function revisarCupula(id: string, cupula: Cupula, problemas: string[]): void {
  const { radio, arranque, tope = Number.POSITIVE_INFINITY, tambor, costillas, linterna } = cupula;
  const revisarMedida = crearRevisor(problemas);
  revisarMedida(id, 'radio de la cúpula', radio);
  revisarMedida(id, 'arranque de la cúpula', arranque);
  revisarMedida(id, 'radio del tambor', tambor?.radio);
  revisarMedida(id, 'cantidad de ventanas del tambor', tambor?.ventanas);
  revisarMedida(id, 'cantidad de costillas', costillas?.cantidad);
  revisarMedida(id, 'separación de las costillas', costillas?.par);
  revisarMedida(id, 'radio de la linterna', linterna?.radio);
  if ((linterna?.lados ?? 3) < 3) problemas.push(`${id}: la linterna necesita al menos 3 lados.`);
  const alturas = [tambor?.desde ?? 0, arranque, tope];
  if (linterna) alturas.push(linterna.hasta);
  if (alturas.some((altura, i) => i > 0 && !(altura > (alturas[i - 1] ?? 0)))) {
    const sinTope = linterna && cupula.tope === undefined;
    problemas.push(
      sinTope
        ? `${id}: una cúpula con linterna necesita su tope.`
        : `${id}: las alturas de la cúpula no van de abajo hacia arriba.`,
    );
  }
}

/** Los vanos con dibujo, también los que van dentro de otro. */
function vanosConHoja(acabados: readonly Acabado[]) {
  const buscar = (detalles: readonly Detalle[]): (VanoPuesto & { readonly hoja: string })[] =>
    detalles.flatMap((detalle) => {
      if (detalle.tipo !== 'vano') return [];
      const { hoja, dentro = [] } = detalle;
      return [...(hoja === undefined ? [] : [{ ...detalle, hoja }]), ...buscar(dentro)];
    });
  return acabados.flatMap(({ frentes }) =>
    frentes.flatMap(({ detalles = [] }) => buscar(detalles)),
  );
}

type VanoPuesto = Extract<Detalle, { readonly tipo: 'vano' }>;

function revisarHoja(clave: string, hoja: Hoja, problemas: string[]): void {
  const revisarMedida = crearRevisor(problemas);
  const { ancho, alto, otro, refleja = 0, piezas } = hoja;
  const nombre = `hoja ${clave}`;
  revisarMedida(nombre, 'ancho', ancho);
  revisarMedida(nombre, 'alto', alto);
  if (colorMalo(otro)) problemas.push(`${nombre}: su segundo color no está entre 0 y 0xffffff.`);
  if (!(refleja >= 0 && refleja <= 1)) problemas.push(`${nombre}: el reflejo va de 0 a 1.`);
  const holgura = 0.001;
  for (const { en } of piezas) {
    const [x, y, suAncho, suAlto] = en;
    const empieza = x >= -holgura && y >= -holgura && suAncho > 0 && suAlto > 0;
    const termina = x + suAncho <= ancho + holgura && y + suAlto <= alto + holgura;
    if (!(empieza && termina)) problemas.push(`${nombre}: una pieza en ${en} se sale de la hoja.`);
  }
}

function revisarAcabado(id: string, acabado: Acabado, problemas: string[]): void {
  const revisarMedida = crearRevisor(problemas);
  revisarMedida(id, 'antepecho', acabado.antepecho);
  for (const { mira, pisos, detalles = [] } of acabado.frentes) {
    const frente = `${id}, frente ${mira}`;
    if (pisos.length === 0 && detalles.length === 0) {
      problemas.push(`${frente}: no tiene pisos ni detalles.`);
    }
    for (const { cantidad } of pisos) revisarMedida(frente, 'cantidad de vanos', cantidad);
    revisarDetalles(frente, detalles, problemas);
    const abiertos = detalles.some((uno) => uno.tipo === 'vano' && uno.abierto);
    if (abiertos && acabado.antepecho) {
      problemas.push(`${frente}: un vano abierto no va en un muro con antepecho.`);
    }
  }
}

function revisarDetalles(id: string, detalles: readonly Detalle[], problemas: string[]): void {
  for (const detalle of detalles) revisarDetalle(id, detalle, problemas);
  for (const [uno, otro] of vanosEncimados(detalles)) {
    problemas.push(`${id}: los vanos en ${uno} y ${otro} se enciman.`);
  }
}

function revisarDetalle(id: string, detalle: Detalle, problemas: string[]): void {
  const revisarMedida = crearRevisor(problemas);
  const { tipo, en, base } = detalle;
  if (en?.length === 0) problemas.push(`${id}: ${tipo} no dice dónde va.`);
  if (!(en ?? []).every(Number.isFinite))
    problemas.push(`${id}: ${tipo} tiene un puesto inválido.`);
  if (!(base >= 0)) problemas.push(`${id}: ${tipo} empieza bajo el piso.`);
  if (tipo === 'reloj') {
    revisarMedida(id, 'radio del reloj', detalle.radio);
    return;
  }
  if (tipo === 'torneado') {
    const { perfil } = detalle;
    if (perfil.length < 2) problemas.push(`${id}: el torneado necesita al menos 2 puntos.`);
    if (!perfil.every(([radio]) => radio >= 0)) {
      problemas.push(`${id}: el torneado tiene un radio negativo.`);
    }
    return;
  }
  if (tipo === 'silueta') {
    const { vuelo, fondo = 0, soloCara = false } = detalle;
    const tieneCuerpo = fondo >= 0 && vuelo > -fondo;
    if (!(soloCara ? Number.isFinite(vuelo) : tieneCuerpo))
      problemas.push(`${id}: la silueta no tiene grosor.`);
    if (detalle.puntos.length < 3) problemas.push(`${id}: la silueta necesita al menos 3 puntos.`);
    return;
  }
  if (tipo === 'adorno') {
    if (!Number.isFinite(detalle.separacion ?? 0)) {
      problemas.push(`${id}: el adorno tiene una separación inválida.`);
    }
    if (detalle.piezas.length === 0) problemas.push(`${id}: el adorno no tiene piezas.`);
    for (const pieza of detalle.piezas) revisarPieza(`${id}, adorno`, pieza, problemas);
    return;
  }
  revisarMedida(id, `ancho de ${tipo}`, detalle.ancho);
  revisarMedida(id, `alto de ${tipo}`, detalle.alto);
  if (tipo === 'letrero') {
    if (detalle.texto.trim() === '') problemas.push(`${id}: el letrero no dice nada.`);
    const { separacion = 0 } = detalle;
    if (!Number.isFinite(separacion) || separacion < 0) {
      problemas.push(`${id}: la separación del letrero no puede ser negativa.`);
    }
    if (colorMalo(detalle.color)) {
      problemas.push(`${id}: el color del letrero no está entre 0 y 0xffffff.`);
    }
  }
  if (tipo === 'vano') {
    const { marco, fondo, abierto, dentro } = detalle;
    revisarMedida(id, 'ancho del marco', marco?.ancho);
    revisarMedida(id, 'fondo del vano', fondo);
    if (abierto && fondo !== undefined) problemas.push(`${id}: un vano abierto no lleva fondo.`);
    if (dentro && !abierto && fondo === undefined) {
      problemas.push(`${id}: un vano con algo dentro necesita fondo.`);
    }
    if (dentro?.some((uno) => uno.tipo === 'letrero')) {
      problemas.push(`${id}: un letrero va en el muro de la calle, no dentro de un vano.`);
    }
    revisarDetalles(`${id}, dentro del vano`, dentro ?? [], problemas);
    if (dentro?.some((uno) => uno.tipo === 'adorno' && uno.piezas.some(esTela))) {
      problemas.push(`${id}: dentro de un vano no puede haber telas al viento.`);
    }
  }
  if (tipo === 'baranda') {
    revisarMedida(id, 'cantidad de la baranda', detalle.cantidad);
    if (!(detalle.vuelo >= 0)) problemas.push(`${id}: el vuelo de la baranda es negativo.`);
    if (detalle.material === 'ovalos' && !cabenOvalos(detalle)) {
      problemas.push(`${id}: los óvalos de la baranda no caben.`);
    }
    if (detalle.material === 'rombos' && detalle.vuelo > 0) {
      problemas.push(`${id}: una reja de rombos no lleva vuelo.`);
    }
  }
  if (tipo === 'columna') {
    revisarMedida(id, 'pedestal', detalle.pedestal);
    if (detalle.forma !== 'cuadrada' && !(detalle.separacion >= 0))
      problemas.push(`${id}: la columna queda dentro del muro.`);
  }
  if (tipo === 'relieve') {
    revisarMedida(id, 'vuelo del relieve', detalle.vuelo);
    revisarMedida(id, 'borde del relieve', detalle.borde);
    if ((en === undefined) !== (detalle.ancho === undefined)) {
      problemas.push(`${id}: un relieve lleva puestos y ancho, o ninguno de los dos.`);
    }
  }
}

function vanosEncimados(detalles: readonly Detalle[]): (readonly [number, number])[] {
  const vanos = detalles.flatMap((detalle) =>
    detalle.tipo === 'vano' ? detalle.en.map((en) => ({ ...detalle, en })) : [],
  );
  return vanos.flatMap((uno, i) =>
    vanos
      .slice(i + 1)
      .filter(
        (otro) =>
          Math.abs(uno.en - otro.en) < (uno.ancho + otro.ancho) / 2 &&
          uno.base < otro.base + otro.alto &&
          otro.base < uno.base + uno.alto,
      )
      .map((otro) => [uno.en, otro.en] as const),
  );
}

function revisarGente(gente: Gente, problemas: string[]): void {
  const { personajes, densidad, alcance, puestos = [], ambulantes = [], ocupacion = 0 } = gente;
  const queCompran = (gente.ventas ?? []).flatMap(({ id, clientes }) =>
    clientes.map(({ personaje }) => ({ id, personaje })),
  );
  const { bailes = [] } = gente;
  const { andenes } = gente;
  const revisarMedida = crearRevisor(problemas);
  revisarMedida('gente', 'densidad', densidad);
  revisarMedida('gente', 'alcance', alcance);
  if (andenes) {
    revisarMedida('gente', 'densidad de los andenes', andenes.densidad);
    for (const { trazado, ancho } of andenes.senderos ?? []) {
      revisarMedida('gente', 'ancho de un sendero', ancho);
      if (trazado.length < 2) problemas.push('gente: un sendero necesita al menos dos puntos.');
    }
    if (!(andenes.alcance > alcance)) {
      problemas.push('gente: los andenes deben llegar más lejos que el alcance.');
    }
  }
  if (!(ocupacion >= 0 && ocupacion <= 1)) {
    problemas.push('gente: la ocupación debe estar entre 0 y 1.');
  }
  const todos = Object.entries(personajes);
  if (todos.length === 0) problemas.push('gente: no hay personajes.');
  else if (todos.every(([, { peso }]) => peso === 0)) {
    problemas.push('gente: algún personaje debe tener un peso mayor que cero.');
  }
  for (const [clave, personaje] of todos) {
    const { altura, peso, colores, gorra, morral, bolso, pantaloneta = 0 } = personaje;
    revisarMedida(clave, 'altura', altura);
    if (!(Number.isFinite(peso) && peso >= 0)) {
      problemas.push(`${clave}: el peso no puede ser negativo.`);
    }
    for (const [prenda, opciones] of Object.entries(colores)) {
      if (opciones.length === 0) problemas.push(`${clave}: no tiene colores de ${prenda}.`);
    }
    const esParte = (valor: number) => valor >= 0 && valor <= 1;
    for (const [nombre, prenda] of Object.entries({ gorra, morral, bolso })) {
      if (!prenda) continue;
      if (prenda.colores.length === 0) problemas.push(`${clave}: no tiene colores de ${nombre}.`);
      if (!esParte(prenda.parte)) {
        problemas.push(`${clave}: la parte con ${nombre} debe estar entre 0 y 1.`);
      }
    }
    if (gorra && personaje.sombrero !== undefined) {
      problemas.push(`${clave}: lleva gorra o sombrero, no los dos.`);
    }
    if (pantaloneta > 0 && personaje.falda) {
      problemas.push(`${clave}: lleva falda o pantaloneta, no las dos.`);
    }
    if (!esParte(pantaloneta)) {
      problemas.push(`${clave}: la parte con pantaloneta debe estar entre 0 y 1.`);
    }
  }
  for (const { id, personaje, giro, asiento, rutina } of puestos) {
    if (!Object.hasOwn(personajes, personaje)) {
      problemas.push(`${id}: el personaje ${personaje} no existe.`);
    }
    if (!Number.isFinite(giro)) problemas.push(`${id}: el giro debe ser un número.`);
    revisarMedida(id, 'asiento', asiento);
    if (rutina?.length === 0) problemas.push(`${id}: la rutina no tiene pasos.`);
    for (const { movimiento, segundos } of rutina ?? []) {
      revisarMedida(id, `el tiempo de ${movimiento}`, segundos);
    }
  }
  for (const { id, giro, pulso, figuras, bailarines } of bailes) {
    if (!Number.isFinite(giro)) problemas.push(`${id}: el giro debe ser un número.`);
    revisarMedida(id, 'pulso', pulso);
    if (figuras.length === 0) problemas.push(`${id}: el baile no tiene figuras.`);
    if (bailarines.length === 0) problemas.push(`${id}: no hay quien baile.`);
  }
  const queBailan = bailes.flatMap(({ id, bailarines }) =>
    bailarines.map(({ personaje }) => ({ id, personaje })),
  );
  for (const { id, personaje } of [...ambulantes, ...queBailan, ...queCompran]) {
    if (!Object.hasOwn(personajes, personaje)) {
      problemas.push(`${id}: el personaje ${personaje} no existe.`);
    }
  }
}

function revisarModelo(clave: string, modelo: Modelo, problemas: string[]): void {
  const { piezas, lejos = [], solidos = [], asientos = [], brillo = 0 } = modelo;
  const revisarMedida = crearRevisor(problemas);
  for (const [i, version] of [{ desde: 0, piezas }, ...lejos].entries()) {
    const nombre = i === 0 ? clave : `${clave}, versión ${i + 1}`;
    if (version.piezas.length === 0) problemas.push(`${nombre}: no tiene piezas.`);
    if (i > 0 && !(version.desde > (lejos[i - 2]?.desde ?? 0))) {
      problemas.push(`${nombre}: debe empezar más lejos que la anterior.`);
    }
    for (const [j, pieza] of version.piezas.entries()) {
      const id = `${nombre}, ${pieza.forma} ${j + 1}`;
      revisarPieza(id, pieza, problemas);
      if (esTela(pieza)) problemas.push(`${id}: al viento solo va en un adorno de fachada.`);
    }
  }
  if (!(brillo >= 0 && brillo <= 1)) problemas.push(`${clave}: el brillo va de 0 a 1.`);
  for (const { radio } of solidos) revisarMedida(clave, 'radio de un sólido', radio);
  for (const [, alto] of asientos) revisarMedida(clave, 'altura de un asiento', alto);
}

function revisarVehiculo(clave: string, modelo: ModeloDeVehiculo, problemas: string[]): void {
  const { cerca, lejos, pinturas } = modelo;
  if (pinturas.length === 0) problemas.push(`${clave}: necesita al menos una pintura.`);
  if (pinturas.some(colorMalo)) {
    problemas.push(`${clave}: una pintura no está entre 0 y 0xffffff.`);
  }
  const { rodaje, ...quietas } = cerca;
  const { radio = 1, brazos = 1, ruedas = [] } = rodaje ?? {};
  crearRevisor(problemas)(clave, 'radio de una rueda', radio);
  if (!(Number.isInteger(brazos) && brazos > 0)) {
    problemas.push(`${clave}: el rin necesita al menos un brazo.`);
  }
  if (rodaje && !(ruedas.length > 0 && ruedas.length <= 4)) {
    problemas.push(`${clave}: lleva de una a cuatro ruedas.`);
  }
  const deRueda = ruedas.map(({ piezas }, i) => [`rueda ${i + 1}`, piezas] as const);
  const deCerca = { ...quietas, ...Object.fromEntries(deRueda) };
  for (const [version, partes] of Object.entries({ cerca: deCerca, lejos })) {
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

function revisarPieza(id: string, pieza: Pieza, problemas: string[]): void {
  const tonos = 'tonos' in pieza && pieza.tonos ? [pieza.tonos.arriba, pieza.tonos.abajo] : [];
  if ([pieza.color, ...tonos].some(colorMalo)) {
    problemas.push(`${id}: un color no está entre 0 y 0xffffff.`);
  }
  if ('lados' in pieza && !(Number.isInteger(pieza.lados) && pieza.lados >= 3)) {
    problemas.push(`${id}: necesita al menos 3 lados.`);
  }
  if (!tieneForma(pieza)) problemas.push(`${id}: tiene una medida inválida o le faltan puntos.`);
}

function tieneForma(pieza: Pieza): boolean {
  const positivas = (medidas: readonly number[]) => medidas.every((medida) => medida > 0);
  switch (pieza.forma) {
    case 'caja':
      return positivas([...pieza.medidas, ...(pieza.tapa ?? [])]);
    case 'torno':
      return pieza.perfil.length > 1 && pieza.perfil.every(([radio]) => radio >= 0);
    case 'tubo':
      return pieza.puntos.length > 1 && positivas(pieza.puntos.map(([, radio]) => radio));
    case 'casco': {
      const [primero = []] = pieza.cortes;
      return (
        pieza.cortes.length > 1 &&
        primero.length > 2 &&
        pieza.cortes.every(({ length }) => length === primero.length)
      );
    }
    case 'lamina': {
      const [primera = []] = pieza.filas;
      return (
        pieza.filas.length > 1 &&
        primera.length > 1 &&
        pieza.filas.every(({ length }) => length === primera.length)
      );
    }
  }
}

const entre = (valor: number, minimo: number, maximo: number) => valor >= minimo && valor <= maximo;
const esHora = (valor: number) => valor >= 0 && valor < 24;
const vanEnOrden = (horas: readonly number[]) =>
  horas.every((hora, i) => i === 0 || hora > (horas[i - 1] ?? 0));

function revisarViento({ hacia, fuerzas }: Viento, problemas: string[]): void {
  if (!Number.isFinite(hacia)) problemas.push('viento: hacia debe ser un número.');
  const horas = fuerzas.map(({ hora }) => hora);
  if (!horas.every(esHora) || !vanEnOrden(horas)) {
    problemas.push('viento: las fuerzas deben ir en orden, con horas entre 0 y 24.');
  }
  if (!fuerzas.every(({ fuerza }) => entre(fuerza, 0, 1))) {
    problemas.push('viento: la fuerza debe estar entre 0 y 1.');
  }
}

function revisarHumo({ id, altura, radio }: FuenteDeHumo, problemas: string[]): void {
  if (!(altura >= 0)) problemas.push(`${id}: el humo no puede nacer bajo el piso.`);
  crearRevisor(problemas)(id, 'radio del humo', radio);
}

function revisarLivianas({ cosas, regueros }: Livianas, problemas: string[]): void {
  const revisarMedida = crearRevisor(problemas);
  const ids = cosas.map(({ id }) => id);
  if (new Set(ids).size < ids.length) problemas.push('livianas: hay cosas repetidas.');
  for (const { id, radio, vuela, colores, piezas } of cosas) {
    revisarMedida(id, 'radio', radio);
    if (!entre(vuela, 0, 1)) problemas.push(`${id}: vuela debe estar entre 0 y 1.`);
    if (colores.length === 0 || piezas.length === 0) {
      problemas.push(`${id}: necesita piezas y colores.`);
    }
  }
  for (const { id, radio, cuantas } of regueros) {
    revisarMedida(id, 'radio', radio);
    for (const [cual, cantidad] of Object.entries(cuantas)) {
      if (!ids.includes(cual)) problemas.push(`${id}: no existe ${cual}.`);
      if (!Number.isInteger(cantidad) || cantidad < 0) {
        problemas.push(`${id}: la cantidad de ${cual} debe ser un entero.`);
      }
    }
  }
}

function revisarLuz(luz: Luz, problemas: string[]): void {
  const { utc, diaDelAno, entrada, ritmo, nubes: viaje, ambientes } = luz;
  if (!entre(utc, -12, 14)) problemas.push('luz: utc debe estar entre -12 y 14.');
  if (!entre(diaDelAno, 1, 366)) problemas.push('luz: el día del año debe estar entre 1 y 366.');
  if (!esHora(entrada)) problemas.push('luz: la hora de entrada debe estar entre 0 y 24.');
  if (!ritmo.every(({ desde }) => esHora(desde)) || !vanEnOrden(ritmo.map(({ desde }) => desde))) {
    problemas.push('luz: el ritmo debe ir en orden, con horas entre 0 y 24.');
  }
  if (!ritmo.every(({ segundosPorHora }) => segundosPorHora > 0)) {
    problemas.push('luz: una hora debe durar más de cero segundos.');
  }
  if (!viaje.vueltas.every(Number.isInteger)) {
    problemas.push('luz: las nubes deben dar vueltas enteras.');
  }
  if (!vanEnOrden(ambientes.map(({ hora }) => hora))) {
    problemas.push('luz: los ambientes deben ir en orden de hora.');
  }
  for (const { hora, sol, relleno, rebote, nubes, exposicion } of ambientes) {
    const id = `luz de las ${hora}`;
    if (!esHora(hora)) problemas.push(`${id}: la hora debe estar entre 0 y 24.`);
    const intensidades = [sol.intensidad, relleno.intensidad, rebote?.intensidad ?? 0];
    if (!intensidades.every((valor) => valor >= 0)) {
      problemas.push(`${id}: una intensidad es negativa.`);
    }
    if (rebote && !(Math.hypot(...rebote.desde) > 0)) {
      problemas.push(`${id}: el rebote no tiene dirección.`);
    }
    if (!entre(nubes.cantidad, 0, 1)) {
      problemas.push(`${id}: la cantidad de nubes debe estar entre 0 y 1.`);
    }
    if (!(exposicion > 0)) {
      problemas.push(`${id}: la exposición debe ser mayor que cero.`);
    }
  }
}

function revisarAlumbrado(ciudad: Ciudad, problemas: string[]): void {
  const alumbrado = ciudad.luz?.alumbrado;
  const revisarMedida = crearRevisor(problemas);
  for (const [id, foco] of focosDe(ciudad)) {
    revisarMedida(id, 'radio del foco', foco.radio);
    if (!((foco.fuerza ?? 1) >= 0)) problemas.push(`${id}: la fuerza del foco es negativa.`);
    revisarMedida(id, 'altura de la lámpara', foco.lampara?.altura);
    revisarMedida(id, 'radio de la lámpara', foco.lampara?.radio);
    if (alumbrado && !Object.hasOwn(alumbrado.grupos, foco.grupo)) {
      problemas.push(`${id}: el grupo de focos ${foco.grupo} no existe.`);
    }
  }
  if (alumbrado) revisarGrupos(alumbrado, ciudad, problemas);
}

function revisarGrupos({ grupos, ventanas }: Alumbrado, ciudad: Ciudad, problemas: string[]): void {
  const revisarMedida = crearRevisor(problemas);
  if (Object.keys(grupos).length > MAXIMO_DE_GRUPOS) {
    problemas.push(`alumbrado: caben máximo ${MAXIMO_DE_GRUPOS} grupos.`);
  }
  for (const [clave, { color, intensidad, horario, alturas }] of Object.entries(grupos)) {
    if (colorMalo(color)) problemas.push(`${clave}: el color debe estar entre 0 y 0xffffff.`);
    revisarMedida(clave, 'intensidad', intensidad);
    revisarHorario(clave, horario, problemas);
    const [desde, lleno, baja, hasta] = alturas;
    if (!(desde < lleno && lleno <= baja && baja < hasta)) {
      problemas.push(`${clave}: las alturas de la luz no van de abajo hacia arriba.`);
    }
  }
  if (!ventanas) return;
  const { color, parte, horario, edificios } = ventanas;
  if (colorMalo(color)) problemas.push('ventanas: el color debe estar entre 0 y 0xffffff.');
  if (!(parte >= 0 && parte <= 1)) problemas.push('ventanas: la parte debe estar entre 0 y 1.');
  revisarHorario('ventanas', horario, problemas);
  const conocidos = new Set(ciudad.edificios.map(({ id }) => id));
  for (const id of edificios) {
    if (!conocidos.has(id)) problemas.push(`ventanas: el edificio ${id} no existe.`);
  }
}

/** El 29 de febrero vale: los años que no lo tienen pasan al otro día. */
function existe(festivo: Festivo): boolean {
  if ('trasPascua' in festivo) return Number.isInteger(festivo.trasPascua);
  const { mes, dia } = festivo;
  const bisiesto = new Date(Date.UTC(2024, mes - 1, dia));
  return bisiesto.getUTCMonth() === mes - 1 && bisiesto.getUTCDate() === dia;
}

const sonDosHoras = (una: number, otra: number) =>
  una !== otra && [una, otra].every((hora) => hora >= 0 && hora < 24);

function revisarHorario(id: string, { prende, apaga, demora }: Horario, problemas: string[]): void {
  if (!sonDosHoras(prende, apaga)) {
    problemas.push(`${id}: prende y apaga deben ser dos horas distintas, entre 0 y 24.`);
  }
  if (!(demora >= 0 && demora < (apaga - prende + 24) % 24)) {
    problemas.push(`${id}: la demora debe ser menor que lo que dura encendido.`);
  }
}

function revisarHoras(id: string, { desde, hasta }: HorasDeAves, problemas: string[]): void {
  if (!sonDosHoras(desde, hasta)) {
    problemas.push(`${id}: el horario necesita dos horas distintas, entre 0 y 24.`);
  }
}

function revisarAfluencia(
  { cambio, dias, mezcla }: Afluencia,
  personajes: Gente['personajes'],
  problemas: string[],
): void {
  if (!(cambio > 0)) problemas.push('afluencia: el cambio debe ser mayor que 0.');
  for (const [dia, franjas] of Object.entries(dias)) {
    if (franjas[0].desde !== 0) problemas.push(`afluencia: ${dia} debe empezar a las 0.`);
    franjas.forEach(({ desde, ...partes }, i) => {
      // Con un cambio más largo que la franja se saltaría de una cantidad a otra.
      if (!((franjas[i + 1]?.desde ?? 24) - desde >= cambio)) {
        problemas.push(`afluencia: ${dia} a las ${desde} dura menos que el cambio.`);
      }
      if (!Object.values(partes).every((parte) => entre(parte, 0, 1))) {
        problemas.push(`afluencia: ${dia} a las ${desde} tiene partes por fuera de 0 a 1.`);
      }
    });
  }
  for (const [dia, mezclas] of Object.entries(mezcla ?? {})) {
    const horas = mezclas.map(({ desde }) => desde);
    if (horas[0] !== 0 || horas.some((hora, i) => hora >= (horas[i + 1] ?? 24))) {
      problemas.push(`mezcla: ${dia} debe empezar a las 0 e ir en orden de hora.`);
    }
    for (const { desde, pesos, sentados = {} } of mezclas) {
      for (const [clave, peso] of [...Object.entries(pesos), ...Object.entries(sentados)]) {
        if (!Object.hasOwn(personajes, clave)) {
          problemas.push(`mezcla: el personaje ${clave} no existe.`);
        }
        if (!(peso >= 0 && Number.isFinite(peso))) {
          problemas.push(`mezcla: ${dia} a las ${desde}, el peso de ${clave} no es válido.`);
        }
      }
    }
  }
}

function revisarAve({ id, cuerpo, horario, rutina, ...ave }: Ave, problemas: string[]): void {
  const exigir = (bien: boolean, problema: string) => {
    if (!bien) problemas.push(`${id}: ${problema}`);
  };
  const vaDe = ([desde, hasta]: Rango, minimo: number) =>
    desde >= minimo && hasta >= desde && Number.isFinite(hasta);
  revisarHoras(id, horario, problemas);
  const { largo, envergadura, grueso, cabeza, pico, cola, ala, patas } = cuerpo;
  const medidas = [largo, envergadura, grueso, cabeza, pico.largo, pico.grueso, cola.largo];
  const todas = [...medidas, cola.ancho, ala.ancho, patas, ave.aumento, ave.velocidad];
  exigir(
    [...todas, ave.aleteo.tanda].every((medida) => medida > 0 && Number.isFinite(medida)),
    'las medidas deben ser mayores que cero.',
  );
  exigir(
    largo - pico.largo - cola.largo > cabeza * 2,
    'entre el pico y la cola no le cabe el cuerpo.',
  );
  exigir(vaDe(rutina.cada, 1), 'la pausa debe ir de menor a mayor, desde 1.');
  if (rutina.clase === 'cruza') {
    const { cantidad, altura, vueltas, radio, rumbo, desvio } = rutina;
    exigir(vaDe(cantidad, 1) && cantidad.every(Number.isInteger), 'la cantidad no es válida.');
    exigir(vaDe(vueltas, 0) && vueltas.every(Number.isInteger), 'las vueltas no son válidas.');
    exigir(vaDe(altura, 1) && vaDe(radio, 1), 'la altura o el radio no son válidos.');
    exigir(Number.isFinite(rumbo) && desvio >= 0, 'el rumbo o el desvío no son números.');
    return;
  }
  const { paradas, escondida, susto } = rutina;
  const puestos = paradas.flatMap((parada) => parada.puestos);
  const cuantas = paradas[0]?.puestos.length ?? 0;
  exigir(vaDe(escondida, 1), 'lo que pasa escondida debe ir de menor a mayor, desde 1.');
  exigir(susto >= 0, 'el susto debe ser cero o más.');
  exigir(paradas.length > 1 && cuantas > 0, 'necesita al menos dos paradas.');
  exigir(paradas[0]?.escondida === true, 'la primera parada debe ser escondida: ahí duerme.');
  exigir(
    paradas.every((parada) => parada.puestos.length === cuantas),
    'todas las paradas llevan los mismos puestos.',
  );
  exigir(
    puestos.every(({ altura, giro }) => altura >= 0 && Number.isFinite(giro)),
    'tiene un puesto con altura o giro inválidos.',
  );
}

function focosDe({ modelos = {}, edificios, luz }: Ciudad): (readonly [string, Foco])[] {
  const deDetalles = (id: string, detalles: readonly Detalle[]): (readonly [string, Foco])[] =>
    detalles.flatMap((detalle) => {
      if (detalle.tipo === 'vano') return deDetalles(id, detalle.dentro ?? []);
      return detalle.tipo === 'adorno' && detalle.foco ? [[id, detalle.foco] as const] : [];
    });
  return [
    ...Object.entries(modelos).flatMap(([clave, { focos = [] }]) =>
      focos.map((foco) => [clave, foco] as const),
    ),
    ...edificios.flatMap(({ id, fachada }) =>
      (fachada ? [fachada, ...(fachada.cuerpos ?? [])] : [])
        .flatMap(({ frentes }) => frentes)
        .flatMap(({ detalles = [] }) => deDetalles(id, detalles)),
    ),
    ...(luz?.alumbrado?.focos ?? []).map((foco) => [foco.id, foco] as const),
  ];
}

function esCoordenada([longitud, latitud]: Coordenada): boolean {
  return Math.abs(longitud) <= 180 && Math.abs(latitud) <= 90;
}
