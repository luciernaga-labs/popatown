import type { Edificio } from '@popatown/core';

/**
 * De qué color son los vidrios de cada edificio, para que reflejen el cielo. Solo va lo que su receta llama vidrio o
 * vitrina: las hojas de madera, los portales oscuros y los faroles se quedan mates.
 */
const VIDRIOS: Readonly<Record<string, readonly number[]>> = {
  // Lotería: el fondo, los paños que pintan cielo y árboles, las ventanitas abiertas y la entrada.
  'edificio-556832996': [
    0x4b5863, 0x74828d, 0x64727e, 0x596772, 0x55636e, 0x39443f, 0x424e50, 0x8d979d, 0x3c4847,
    0x2b343a, 0x4d5a64,
  ],
  'edificio-556832998': [0x3b444b], // Edgar Negret
  'edificio-556833001': [0x39474a], // Bicentenario
  'edificio-556809931': [0x39424a], // Casa de la Moneda
  'edificio-556832992': [0x59605f], // Escuela Taller
  'edificio-558017228': [0x4a5354], // Teatro Municipal
  'edificio-197022286': [0x3d444c], // San Francisco
  'edificio-238624950': [0x4a5157], // San José
  'edificio-712154870': [0x2c3335], // La Herrería
  'conjunto-10303003': [0x4d5654], // Ulloa
  // Calle 1 y glorieta.
  'edificio-95173185': [0x3f474d], // CAI
  'edificio-1088251082': [0x3f474d], // gasolinera
  'edificio-754728383': [0x3f474d],
  'edificio-754728385': [0x3f474d],
  'edificio-754728388': [0x3f474d],
  'edificio-754728391': [0x3f474d],
  'edificio-754728393': [0x3f474d],
  'edificio-754728408': [0x3f474d],
  'edificio-754728410': [0x3f474d],
  // Calle 2.
  'conjunto-10302436': [0x2a2725],
  'conjunto-10302437': [0x2a2725],
  // Vitrinas y ventanales de la calle 6.
  'calle-6-centro-comercial': [0x4a4f50],
  'edificio-706175530': [0x46525a],
  'edificio-706175533': [0x46525a],
  'edificio-750591210': [0x4d5a60],
  'edificio-750591211': [0x4d5a60],
  'edificio-754717502': [0x4d5a60, 0x59605f],
  'edificio-754717576': [0x7fae9d],
  // Carrera 6, al sur.
  'edificio-706175550': [0x46525a],
  'edificio-706175551': [0x46525a],
  'edificio-706175552': [0x46525a],
  'edificio-750591219': [0x46525a],
  'carrera-6-edificio-comercial': [0x46525a],
  'carrera-6-edificio-comercial-sur': [0x46525a],
  // Calle 7, de la carrera 6 a la 5.
  'calle-7-sur-k5-1': [0x46525a],
  'calle-7-sur-k5-6': [0x46525a],
  // Carrera 11.
  'conjunto-10400558': [0x39393a],
  'edificio-681691518': [0x39393a], // Hogar Madre de Dios
  'edificio-754705548': [0x39393a],
  'edificio-754705549': [0x39393a],
  'edificio-754705550': [0x39393a],
  'edificio-754705553': [0x39393a],
  'edificio-754705556': [0x39393a],
  'conjunto-10400734': [0x3c4850],
  'edificio-545124355': [0x3c4850],
  'edificio-754705547': [0x3c4850],
  'edificio-754717518': [0x3c4850],
  'edificio-754717536': [0x3c4850],
  'edificio-754717538': [0x3c4850],
  'edificio-754717539': [0x3c4850],
  'edificio-1001267752': [0x3c4850],
};

export const conVidrios = (edificios: readonly Edificio[]): Edificio[] =>
  edificios.map((edificio) => {
    const vidrios = VIDRIOS[edificio.id];
    if (!vidrios || !edificio.fachada) return edificio;
    return { ...edificio, fachada: { ...edificio.fachada, vidrios } };
  });
