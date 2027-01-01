import type { Ciudad, Dibujo, Suelo, Terreno } from '../contrato.ts';
import { colorMalo, crearRevisor, type Revision } from './revision.ts';

export function revisarTerreno({ paso, alturas }: Terreno, problemas: string[]): void {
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

export function revisarDibujos(ciudad: Ciudad, { problemas }: Revision): void {
  for (const [clave, dibujo] of Object.entries(ciudad.dibujos ?? {})) {
    revisarMedidasDeDibujo(clave, dibujo, problemas);
  }
}

export function revisarSuelos(
  ciudad: Ciudad,
  { problemas, revisarId, revisarPuntos, revisarMedida, revisarDibujo }: Revision,
): void {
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
      if (!((dibujo.rotas ?? 0) >= 0 && (dibujo.rotas ?? 0) <= 1)) {
        problemas.push(`${clave}: las rotas van de 0 a 1.`);
      }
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
