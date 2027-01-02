import { leerPresentacion, type Presentacion } from '../servidor/apodo.ts';
import { campo, lista } from '../servidor/campo.ts';
import { guardar, leerGuardado } from './recuerdo.ts';

/** A cuántos se recuerda ocultar. Después, se olvida al más viejo. */
const OCULTOS = 100;

/** Cómo se presenta quien juega y a quién no quiere ver. Queda solo en su navegador. */
export function crearPerfil() {
  const guardado = leerGuardado('otros');
  let presentacion = leerPresentacion(guardado);
  let solo = campo(guardado, 'solo') === true;
  let ocultos = lista(campo(guardado, 'ocultos')).flatMap((dato) => leerPresentacion(dato) ?? []);

  const anotar = () => guardar('otros', { ...presentacion, solo, ocultos });
  return {
    get presentacion() {
      return presentacion;
    },
    /** Si prefirió no ver a nadie. */
    get solo() {
      return solo;
    },
    get ocultos(): readonly Presentacion[] {
      return ocultos;
    },
    entrar(nueva: Presentacion): void {
      presentacion = nueva;
      solo = false;
      anotar();
    },
    irSolo(): void {
      solo = true;
      anotar();
    },
    oculta: (quien: Presentacion): boolean => ocultos.some((otro) => esElMismo(otro, quien)),
    ocultar({ apodo, instagram }: Presentacion): void {
      const nuevo = { apodo, ...(instagram && { instagram }) };
      ocultos = [...ocultos.filter((otro) => !esElMismo(otro, nuevo)), nuevo].slice(-OCULTOS);
      anotar();
    },
    mostrar(quien: Presentacion): void {
      ocultos = ocultos.filter((otro) => !esElMismo(otro, quien));
      anotar();
    },
    borrar(): void {
      presentacion = undefined;
      solo = false;
      ocultos = [];
      guardar('otros');
    },
  };
}

export type Perfil = ReturnType<typeof crearPerfil>;

/** El id cambia en cada visita: lo único que se sabe de alguien es cómo se presenta. */
const esElMismo = (uno: Presentacion, otro: Presentacion) =>
  uno.apodo.toLowerCase() === otro.apodo.toLowerCase() && uno.instagram === otro.instagram;
