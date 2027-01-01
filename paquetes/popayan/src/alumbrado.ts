import type { Acabado, Alumbrado, Coordenada, Detalle, Edificio, FocoSuelto } from '@popatown/core';
import { faroles } from './fachadas/adornos.ts';

/** Reparte focos iguales en una línea, con uno en cada punta. */
function enFila(
  id: string,
  [desde, hasta]: readonly [Coordenada, Coordenada],
  cantidad: number,
  foco: Omit<FocoSuelto, 'id' | 'en'>,
): FocoSuelto[] {
  return Array.from({ length: cantidad }, (_, i) => {
    const parte = cantidad === 1 ? 0.5 : i / (cantidad - 1);
    const entre = (a: number, b: number) => a + (b - a) * parte;
    const en = [entre(desde[0], hasta[0]), entre(desde[1], hasta[1])] as const;
    return { ...foco, id: `${id}-${i + 1}`, en };
  });
}

/**
 * Todos los tonos, las horas y las fuerzas son estimados. Del parque no hay una foto nocturna
 * reciente: las de la ficha 09 son de 2009 a 2011.
 */
export const alumbrado: Alumbrado = {
  grupos: {
    // La luz amarilla: los globos del parque, como confirmó Alejandro el 29-dic-2026, y los faroles de pared,
    // como se ven en sus videos del 31-dic-2026, todos prendidos a las 18:07. El tono es estimado: el celular
    // ajusta el color. En el Humilladero, los puentes, la terraza y los hoteles es supuesto.
    parque: {
      color: 0xffc860,
      intensidad: 2.2,
      horario: { prende: 17.7, apaga: 5.7, demora: 0.35 },
      alturas: [-2, -1, 2.8, 8],
    },
    // Las farolas altas y los portales. LED blanco, como en fotos de 2025 de otra calle del centro.
    calle: {
      color: 0xeef2ff,
      intensidad: 1.6,
      horario: { prende: 18, apaga: 5.7, demora: 0.35 },
      alturas: [-2, -1, 4, 12],
    },
    // Ámbar con el brillo mayor arriba. Así se ve San Francisco en un video de Alejandro (31-12-2026), ya prendida
    // antes de las 6 p. m. y con el cielo claro. La Catedral se vio igual en fotos de 2011; su hora es estimada.
    iglesias: {
      color: 0xffa53a,
      intensidad: 1.7,
      horario: { prende: 17.75, apaga: 23, demora: 0.05 },
      alturas: [0.5, 10.5, 13, 22],
    },
    // Alejandro confirmó el 29-dic-2026 que es «como morada».
    cupula: {
      color: 0x6a6ee0,
      intensidad: 1.3,
      horario: { prende: 18.4, apaga: 23, demora: 0.05 },
      alturas: [14, 18, 22, 42],
    },
  },
  focos: [
    // Reflectores al pie de la fachada, a 1,2 m del muro.
    ...enFila(
      'reflector-catedral',
      [
        [-76.6064013, 2.4413225],
        [-76.6065893, 2.441384],
      ],
      6,
      { grupo: 'iglesias', radio: 7 },
    ),
    { id: 'reflector-cupula', grupo: 'cupula', en: [-76.6066238, 2.4410166], radio: 24, fuerza: 2 },
    // Por dentro de los dos portales del costado oriental.
    ...enFila(
      'portal-banco-occidente',
      [
        [-76.6058565, 2.4416052],
        [-76.6059127, 2.4414364],
      ],
      4,
      { grupo: 'calle', radio: 7, fuerza: 0.7 },
    ),
    ...enFila(
      'portal-bancolombia',
      [
        [-76.6057911, 2.4418155],
        [-76.6058479, 2.441645],
      ],
      4,
      { grupo: 'calle', radio: 7, fuerza: 0.7 },
    ),
  ],
  // Qué ventanas se prenden no sale de ninguna foto.
  ventanas: {
    color: 0xffc26b,
    parte: 0.22,
    horario: { prende: 18.1, apaga: 21.5, demora: 1.6 },
    edificios: [
      'conjunto-9820285', // Palacio
      'conjunto-7969079', // Alcaldía
      'conjunto-9900490', // esquina con la calle 4
      'conjunto-9900489', // casa de las flores
      'conjunto-9900488', // casa de dos balcones
      'conjunto-9900487', // esquina con la calle 5
      'edificio-712155047', // balcón de madera
      'edificio-712154931', // esquina noroccidental
      'conjunto-9900472', // Gobernación
      'conjunto-9900473', // Secretaría
      'edificio-556832996', // Lotería
      'conjunto-19746648', // Palacio de Justicia
      'conjunto-9900463', // Museo Valencia
      // Unas casas de cada calle, para que ninguna quede a oscuras.
      'conjunto-9900469', // calle 3
      'conjunto-9900481',
      'conjunto-10302743',
      'conjunto-9900464', // calle 4
      'conjunto-10302744',
      'estimada-calle-4-norte-k3-1',
      'edificio-558077068', // calle 5
      'conjunto-9900486',
      'edificio-746033736',
      'conjunto-9900483', // carrera 9
      'edificio-712154964',
      'edificio-750591170',
    ],
  },
};

/** El vidrio es lo que distingue a un farol de los demás adornos. */
const vidrioDe = (detalle: Detalle) => (detalle.tipo === 'adorno' ? detalle.piezas[1] : undefined);
const VIDRIO = vidrioDe(faroles([0], 0))?.color;

/** Prende los faroles de pared de toda la ciudad. Se reconocen por su vidrio para no tocar cada receta. */
export const conFocos = (edificios: readonly Edificio[]): Edificio[] =>
  edificios.map((edificio) => {
    const { fachada } = edificio;
    if (!fachada) return edificio;
    const cuerpos = fachada.cuerpos?.map(conFrentesPrendidos);
    return {
      ...edificio,
      fachada: { ...conFrentesPrendidos(fachada), ...(cuerpos ? { cuerpos } : {}) },
    };
  });

const conFrentesPrendidos = <T extends Acabado>(acabado: T): T => ({
  ...acabado,
  frentes: acabado.frentes.map((frente) => ({
    ...frente,
    ...(frente.detalles ? { detalles: frente.detalles.map(prender) } : {}),
  })),
});

function prender(detalle: Detalle): Detalle {
  if (detalle.tipo === 'vano' && detalle.dentro) {
    return { ...detalle, dentro: detalle.dentro.map(prender) };
  }
  const vidrio = vidrioDe(detalle);
  if (detalle.tipo !== 'adorno' || vidrio?.forma !== 'torno' || vidrio.color !== VIDRIO) {
    return detalle;
  }
  const alturas = vidrio.perfil.map(([, y]) => y);
  const [abajo, arriba] = [Math.min(...alturas), Math.max(...alturas)];
  const lampara = { altura: (abajo + arriba) / 2, radio: (arriba - abajo) / 2 };
  // El mapa de luz es visto desde arriba: uno alto, como el de la Torre, alumbraría el andén. Los del segundo
  // piso alumbran poco, para que donde hay muchos el muro blanco no quede amarillo del todo.
  const fuerza = detalle.base < 4.5 ? 0.45 : detalle.base < 8 ? 0.12 : 0;
  return { ...detalle, foco: { grupo: 'parque', radio: 6, fuerza, lampara } };
}
