import type { Opcion, Vestuario } from '@popatown/core';

const opcion = <const Valor>(clave: string, nombre: string, valor: Valor): Opcion<Valor> => ({
  clave,
  nombre,
  valor,
});

/** Los mismos tonos de la gente de la calle. Nada tiene marca, y cualquiera puede combinarse con cualquiera. */
export const vestuario: Vestuario = {
  cuerpo: { altura: 1.68, curvas: 0.35, zapatos: 0xe9e6df, medias: 0xf0efea },
  piel: [
    opcion('canela', 'Canela', 0xb97f56),
    opcion('clara', 'Clara', 0xf0c9a4),
    opcion('triguena', 'Trigueña', 0xd9a47a),
    opcion('morena', 'Morena', 0x8f5a3a),
    opcion('negra', 'Negra', 0x5f3b28),
  ],
  peinado: [
    opcion('corto', 'Corto', 'corto'),
    opcion('copete', 'Copete', 'copete'),
    opcion('crespo', 'Crespo', 'crespo'),
    opcion('medio', 'Hasta los hombros', 'medio'),
    opcion('largo', 'Largo', 'largo'),
    opcion('cola', 'Cola', 'cola'),
    opcion('mono', 'Moño', 'mono'),
    opcion('trenzas', 'Trenzas', 'trenzas'),
    opcion('calvo', 'Sin pelo', 'calvo'),
  ],
  pelo: [
    opcion('negro', 'Negro', 0x17120f),
    opcion('castano', 'Castaño', 0x4a3324),
    opcion('claro', 'Claro', 0xa57a48),
    opcion('rojizo', 'Rojizo', 0x7d3a20),
    opcion('canoso', 'Canoso', 0xc9c6c1),
    opcion('azul', 'Azul', 0x2f5f9a),
  ],
  prenda: [
    opcion('camiseta', 'Camiseta', { ropa: 'camiseta', mangaLarga: false }),
    opcion('rayas', 'De rayas', { ropa: 'rayas', mangaLarga: false }),
    opcion('camisa', 'Camisa', { ropa: 'camisa', mangaLarga: true }),
    opcion('saco', 'Saco', { ropa: 'saco', mangaLarga: true }),
    opcion('chaqueta', 'Chaqueta', { ropa: 'chaqueta', mangaLarga: true }),
  ],
  arriba: [
    opcion('mostaza', 'Mostaza', 0xd9a13b),
    opcion('blanco', 'Blanco', 0xf0efea),
    opcion('azul', 'Azul', 0x4d6378),
    opcion('rojo', 'Rojo', 0xb8323a),
    opcion('verde', 'Verde', 0x5f8262),
    opcion('lila', 'Lila', 0xa884b8),
    opcion('negro', 'Negro', 0x23252a),
  ],
  piernas: [
    opcion('pantalon', 'Pantalón', 'pantalon'),
    opcion('pantaloneta', 'Pantaloneta', 'pantaloneta'),
    opcion('falda', 'Falda', 'falda'),
  ],
  abajo: [
    opcion('jean', 'Jean', 0x3e5f8a),
    opcion('negro', 'Negro', 0x23272e),
    opcion('gris', 'Gris', 0x6d7076),
    opcion('caqui', 'Caqui', 0x8e8468),
    opcion('vino', 'Vino', 0x7a2f38),
  ],
  casco: [
    opcion('rojo', 'Rojo', 0xa83a2c),
    opcion('negro', 'Negro', 0x1a1b1e),
    opcion('blanco', 'Blanco', 0xe4e2dc),
    opcion('azul', 'Azul', 0x2456a6),
    opcion('amarillo', 'Amarillo', 0xd9a92b),
  ],
};
