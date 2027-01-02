import { aFecha, type Calendario, DIAS, diaDeLaSemana, type Fecha } from '@popatown/core';

/** Lee una hora escrita como `17:30` o `17`. Si no se entiende, no hay hora. */
export function leerHora(texto: string | null): number | undefined {
  const partes = texto?.match(/^(\d{1,2})(?::([0-5]\d))?$/);
  if (!partes) return undefined;
  const hora = Number(partes[1]) + Number(partes[2] ?? 0) / 60;
  return hora < 24 ? hora : undefined;
}

/** La hora que es ahora donde el reloj va así de corrido de la hora universal. */
export function horaLocal(ahora: Date, utc: number): number {
  const universal = ahora.getUTCHours() + ahora.getUTCMinutes() / 60;
  return (universal + utc + 24) % 24;
}

/** La dice como se dice en voz alta: `las 6:15 de la tarde`. */
export function decirHora(hora: number): string {
  const minutos = Math.floor(hora * 60 + 0.001) % 1440;
  const enPunto = Math.floor(minutos / 60);
  const doce = enPunto % 12 || 12;
  const parte = enPunto < 1 || enPunto >= 19 ? 'noche' : enPunto < 12 ? 'mañana' : 'tarde';
  const reloj = `${doce}:${String(minutos % 60).padStart(2, '0')}`;
  return `${doce === 1 ? 'la' : 'las'} ${reloj} de la ${parte}`;
}

/** La fecha que es ahora donde el reloj va así de corrido de la hora universal. */
export const fechaLocal = (ahora: Date, utc: number): Fecha =>
  Math.floor((ahora.getTime() / 3_600_000 + utc) / 24);

/** Más lejos que esto siempre hubo ya un festivo y un día hábil de cada uno. */
const BUSCAR_HASTA = 366;

/**
 * Lee `2027-03-25`, `Sábado` o `festivo`. Un día de la semana es el próximo que no sea festivo, y `festivo`, el
 * próximo que no caiga domingo; los dos cuentan desde hoy. Si no se entiende, no hay fecha.
 */
export function leerFecha(
  texto: string | null,
  hoy: Fecha,
  calendario: Calendario,
): Fecha | undefined {
  const limpio = texto?.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  const partes = limpio?.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (partes) {
    const fecha = aFecha(Number(partes[1]), Number(partes[2]), Number(partes[3]));
    // Un 31 de febrero pasaría por el 3 de marzo.
    return new Date(fecha * 86_400_000).toISOString().startsWith(partes[0]) ? fecha : undefined;
  }
  const pedido = limpio === 'festivo' ? limpio : DIAS.find((dia) => dia === limpio);
  if (!pedido) return undefined;
  for (let fecha = hoy; fecha < hoy + BUSCAR_HASTA; fecha++) {
    const cae = diaDeLaSemana(fecha);
    const descansa = calendario(fecha) !== cae;
    if (pedido === 'festivo' ? descansa : cae === pedido && !descansa) return fecha;
  }
  return undefined;
}
