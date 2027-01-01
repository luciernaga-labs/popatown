import type { Detalle, Edificio, Frente } from '@popatown/core';

// Los detalles se miden desde el centro de su muro. Al alinear las calles 6 y 7, el muro de la otra calle se acortó o se
// alargó en la esquina: aquí vuelven al sitio de la casa donde estaban.

interface Centrado {
  readonly mira: Frente['mira'];
  /** Metros a la derecha de quien mira el muro. */
  readonly corre: number;
  /** Lo que mide el muro hoy. */
  readonly largo: number;
}

const centrados: Readonly<Record<string, Centrado>> = {
  'conjunto-9820288': { mira: 'occidente', corre: 1, largo: 38.1 },
  'edificio-95170712': { mira: 'occidente', corre: 0.61, largo: 12.85 },
  'edificio-706175556': { mira: 'oriente', corre: 1.16, largo: 8.17 },
  'edificio-712155007': { mira: 'occidente', corre: -0.7, largo: 13.58 },
  'edificio-746033618': { mira: 'norte', corre: 1.85, largo: 13.91 },
  'edificio-746033650': { mira: 'oriente', corre: 0.93, largo: 32.3 },
  'edificio-746033707': { mira: 'oriente', corre: 0, largo: 12.62 },
  'edificio-750591151': { mira: 'norte', corre: 0, largo: 8.82 },
  'edificio-750591210': { mira: 'norte', corre: 0.55, largo: 23.14 },
  'edificio-750591213': { mira: 'oriente', corre: 0.61, largo: 48.56 },
  'edificio-754717554': { mira: 'oriente', corre: 0.84, largo: 13.91 },
  'edificio-754717572': { mira: 'oriente', corre: 0.95, largo: 26.2 },
  'edificio-754728461': { mira: 'occidente', corre: 0.41, largo: 14.32 },
  'edificio-1594305956': { mira: 'norte', corre: -5.18, largo: 33.96 },
};
/** La ventana de la esquina sigue en el muro de la esquina, que ya no es el más largo. */
const enOtroMuro: Readonly<
  Record<string, { readonly mira: Frente['mira']; readonly muro: number }>
> = {
  'edificio-1594305956': { mira: 'occidente', muro: 3 },
};

/** Lo que va de lado a lado, como la canal del techo, no se corre: se ajusta al muro. */
const DE_LADO_A_LADO = 0.85;

function correr(detalle: Detalle, { corre, largo }: Centrado): Detalle {
  if (detalle.tipo === 'adorno') {
    const [pieza] = detalle.piezas;
    if (pieza?.forma === 'caja' && pieza.medidas[0] > largo * DE_LADO_A_LADO) {
      const [, alto, hondo] = pieza.medidas;
      return { ...detalle, piezas: [{ ...pieza, medidas: [largo, alto, hondo] }] };
    }
  }
  return detalle.en ? { ...detalle, en: detalle.en.map((metros) => metros + corre) } : detalle;
}

export function recentrar(edificio: Edificio): Edificio {
  const { id, fachada } = edificio;
  const [centrado, otro] = [centrados[id], enOtroMuro[id]];
  if (!fachada || !centrado) return edificio;
  return {
    ...edificio,
    fachada: {
      ...fachada,
      frentes: fachada.frentes.map((frente) => {
        if (frente.mira === centrado.mira) {
          return {
            ...frente,
            detalles: (frente.detalles ?? []).map((detalle) => correr(detalle, centrado)),
          };
        }
        return frente.mira === otro?.mira ? { ...frente, muro: otro.muro } : frente;
      }),
    },
  };
}
