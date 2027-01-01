import type { Edificio, Rumbo } from '@popatown/core';

const TODOS: readonly Rumbo[] = ['norte', 'sur', 'oriente', 'occidente'];

/**
 * Los lados que no llevan puertas ni ventanas estimadas. Son de dos clases: los que en las fotos no tienen, y
 * las iglesias, donde una casa inventada engañaría más que un muro liso. Un lado con receta no va aquí: la
 * receta ya manda.
 */
const CIEGOS: Readonly<Record<string, readonly Rumbo[]>> = {
  // --- Iglesias ---
  'edificio-197016003': TODOS, // Catedral
  'edificio-197016016': TODOS, // Torre del Reloj: muro liso, según las fotos
  'edificio-558019035': TODOS, // Santo Domingo
  'edificio-558082364': TODOS, // La Encarnación
  'edificio-238624950': TODOS, // San José
  'conjunto-10302741': ['oriente'], // El Carmen: el costado de la iglesia
  'edificio-94796859': TODOS, // La Ermita
  'edificio-558023042': TODOS, // San Agustín
  'edificio-95176831': TODOS, // Belén: falta su receta

  // --- Tapias y lotes ---
  'edificio-746033687': TODOS,
  'edificio-746033686': TODOS,
  'edificio-746033741': TODOS,
  'edificio-746033742': TODOS,
  'edificio-746033749': TODOS,
  // La tapia encalada sigue por la carrera 2.
  'estimada-calle-5-norte-k3-7': ['oriente'],
  'estimada-calle-5-sur-k3-4': ['oriente', 'sur', 'occidente'],

  // --- Costados que en las fotos no tienen ventanas ---
  'edificio-754717617': ['sur'], // Portal El Molino, fotos de 2016 y 2017

  // --- Costados sin foto que no se alcanzan a ver ---
  'edificio-558013790': ['sur', 'oriente'], // Museo de Historia Natural
  'edificio-754759981': ['norte', 'oriente'], // La casa blanca de al lado
};

/** Le dice a cada edificio qué lados tiene ciegos. Falla si alguno ya no está en el mapa. */
export function conCiegos(edificios: readonly Edificio[]): Edificio[] {
  const conocidos = new Set(edificios.map(({ id }) => id));
  const perdidos = Object.keys(CIEGOS).filter((id) => !conocidos.has(id));
  if (perdidos.length > 0) throw new Error(`Muros ciegos que no están: ${perdidos.join(', ')}`);
  return edificios.map((edificio) => {
    const ciegos = CIEGOS[edificio.id];
    if (!ciegos) return edificio;
    return { ...edificio, fachada: { techo: 'teja', frentes: [], ...edificio.fachada, ciegos } };
  });
}
