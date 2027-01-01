/** Lee un campo de una respuesta ajena, que puede traer cualquier cosa. */
export const campo = (de: unknown, nombre: string): unknown =>
  typeof de === 'object' && de !== null ? Reflect.get(de, nombre) : undefined;

export const numero = (valor: unknown): number | undefined =>
  typeof valor === 'number' && Number.isFinite(valor) ? valor : undefined;

export const lista = (valor: unknown): readonly unknown[] => (Array.isArray(valor) ? valor : []);
