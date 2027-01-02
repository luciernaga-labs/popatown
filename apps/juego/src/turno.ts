import { type DeLaSala, ENTRE_RECADOS, type Paso, type Persona } from '../servidor/recado.ts';

/** Grados que se voltea antes de contarlo: mirar alrededor no debe gastar recados. */
const VOLTEA = 10;
/** Milisegundos antes de volver a conectarse, la primera vez y a lo sumo. */
const PRIMERA_ESPERA = 1000;
/** Larga: con la sala llena o sin cupo en el plan, quienes esperan no deben gastar lo que queda del día. */
const ESPERA_MAXIMA = 10 * 60_000;
/** Milisegundos. Si duró menos, no sirve de prueba de que la sala ya está bien. */
const DURO_BIEN = 30_000;

/** Lo que hay que hacer con alguien en la ciudad: ponerlo o moverlo, quitarlo, o que salude. */
export type Cambio =
  | { readonly tipo: 'va'; readonly persona: Persona; readonly paso: Paso }
  | { readonly tipo: 'sale' | 'saluda'; readonly id: string };

interface Estado {
  readonly persona: Persona;
  /** Falta si va en algo, o si todavía no ha dicho dónde está. */
  paso: Paso | null;
}

/** Lleva la cuenta de quiénes están y decide cuándo vale la pena contarles por dónde va uno. */
export function crearTurno(oculta: (persona: Persona) => boolean = () => false) {
  const otros = new Map<string, Estado>();
  /** Lo último que se mandó, mientras alguien lo haya podido oír. */
  let mandado: { readonly paso: Paso | null } | undefined;
  let cuando = Number.NEGATIVE_INFINITY;
  const anotar = (persona: Persona) => otros.set(persona.id, { persona, paso: null });
  const poner = ({ persona, paso }: Estado): Cambio =>
    paso && !oculta(persona) ? { tipo: 'va', persona, paso } : { tipo: 'sale', id: persona.id };
  return {
    get haySala() {
      return otros.size > 0;
    },
    /** Las demás personas en la sala, sin contar a quien juega. */
    get cuantos() {
      return otros.size;
    },
    quienEs: (id: string) => otros.get(id)?.persona,
    /** Qué cambia en la ciudad con lo que dijo la sala. */
    oir(recado: DeLaSala): readonly Cambio[] {
      switch (recado.tipo) {
        case 'estan':
          otros.clear();
          for (const persona of recado.personas) anotar(persona);
          return [];
        case 'llega':
          anotar(recado.persona);
          // No sabe nada de uno: hay que contarle aunque uno esté quieto.
          mandado = undefined;
          return [];
        case 'sale':
          return otros.delete(recado.id) ? [recado] : [];
        case 'saluda': {
          const suyo = otros.get(recado.id);
          return suyo && !oculta(suyo.persona) ? [recado] : [];
        }
        case 'va': {
          const suyo = otros.get(recado.id);
          if (!suyo) return [];
          suyo.paso = recado.paso;
          return [poner(suyo)];
        }
      }
    },
    /** Cómo debe quedar cada quien después de ocultar o mostrar a alguien. */
    repasar: (): readonly Cambio[] => [...otros.values()].map(poner),
    /** Lo que hay que mandar en ese momento, en milisegundos, si hay algo. Sin paso, va en carro, moto o monopatín. */
    decir(paso: Paso | null, ahora: number): string | undefined {
      if (otros.size === 0 || ahora - cuando < ENTRE_RECADOS) return undefined;
      if (mandado && !cambio(mandado.paso, paso)) return undefined;
      mandado = { paso };
      cuando = ahora;
      return JSON.stringify(mandado);
    },
    /** Se cayó la conexión: se van todos. */
    soltar(): readonly Cambio[] {
      const seVan = [...otros.keys()].map((id) => ({ tipo: 'sale', id }) as const);
      otros.clear();
      mandado = undefined;
      return seVan;
    },
  };
}

/** Siete decimales son un centímetro: no hace falta más. */
export function crearPaso(
  [longitud, latitud]: Paso['desde'],
  giro: number,
  arriba?: boolean,
): Paso {
  const corto = (grados: number) => Number(grados.toFixed(7));
  return {
    desde: [corto(longitud), corto(latitud)],
    giro: ((Math.round(giro) % 360) + 360) % 360,
    ...(arriba && { arriba }),
  };
}

function cambio(antes: Paso | null, ahora: Paso | null): boolean {
  if (!antes || !ahora) return antes !== ahora;
  const giro = Math.abs(antes.giro - ahora.giro);
  return (
    antes.desde.some((grados, i) => grados !== ahora.desde[i]) ||
    antes.arriba !== ahora.arriba ||
    Math.min(giro, 360 - giro) >= VOLTEA
  );
}

/** Milisegundos antes del próximo intento: cada vez más, y a cada quien le toca distinto para no volver todos juntos. */
export function crearEspera(azar: () => number = Math.random) {
  let fallas = 0;
  return (duro: number): number => {
    fallas = duro > DURO_BIEN ? 1 : fallas + 1;
    const tope = Math.min(PRIMERA_ESPERA * 2 ** (fallas - 1), ESPERA_MAXIMA);
    return tope * (0.5 + azar() / 2);
  };
}
