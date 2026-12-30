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
