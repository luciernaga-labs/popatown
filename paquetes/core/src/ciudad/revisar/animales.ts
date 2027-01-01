import type { Ave, Ciudad, HorasDeAves, Pelaje, Rango } from '../contrato.ts';
import { colorMalo, entre, type Revision, sonDosHoras } from './revision.ts';

export function revisarFauna(ciudad: Ciudad, revision: Revision): void {
  const { problemas, revisarId, revisarPuntos, revisarMedida } = revision;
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
      if (typeof grupo.pelaje !== 'number') revisarPelaje(id, grupo.pelaje, revision);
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
    revisarPelaje(id, pelaje, revision);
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
}

function revisarPelaje(
  id: string,
  { talla, pelo, colores, arnes }: Pelaje,
  { problemas, revisarMedida }: Revision,
): void {
  revisarMedida(id, 'talla', talla);
  if (!entre(pelo, 0, 1)) problemas.push(`${id}: el pelo debe estar entre 0 y 1.`);
  if ([...Object.values(colores), ...Object.values(arnes ?? {})].some(colorMalo)) {
    problemas.push(`${id}: sus colores deben estar entre 0 y 0xffffff.`);
  }
}

function revisarHoras(id: string, { desde, hasta }: HorasDeAves, problemas: string[]): void {
  if (!sonDosHoras(desde, hasta)) {
    problemas.push(`${id}: el horario necesita dos horas distintas, entre 0 y 24.`);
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
