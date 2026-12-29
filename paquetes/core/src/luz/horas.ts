interface Momento {
  readonly hora: number;
}

/** El momento anterior y el siguiente a una hora, y qué parte del camino va entre los dos, de 0 a 1. */
export function entreHoras<Uno extends Momento>(
  momentos: readonly [Uno, ...Uno[]],
  hora: number,
): { readonly antes: Uno; readonly despues: Uno; readonly parte: number } {
  const ultimo = momentos.at(-1) ?? momentos[0];
  const siguiente = momentos.findIndex((uno) => uno.hora > hora);
  const antes = siguiente === -1 ? ultimo : (momentos[siguiente - 1] ?? ultimo);
  const despues = momentos[siguiente] ?? momentos[0];
  // La noche cruza las 24.
  const tramo = (despues.hora - antes.hora + 24) % 24;
  const parte = tramo === 0 ? 0 : ((hora - antes.hora + 24) % 24) / tramo;
  return { antes, despues, parte };
}
