import { avenida } from './avenida.ts';
import { biblioteca } from './biblioteca.ts';
import { calle1 } from './calle-1.ts';
import { calle2Oriente } from './calle-2-oriente.ts';
import { calle3 } from './calle-3.ts';
import { calle3Carrera2 } from './calle-3-carrera-2.ts';
import { calle3Carrera4 } from './calle-3-carrera-4.ts';
import { calle3Carrera5 } from './calle-3-carrera-5.ts';
import { calle3Carrera6 } from './calle-3-carrera-6.ts';
import { calle3Carrera8 } from './calle-3-carrera-8.ts';
import { calle4Carrera1 } from './calle-4-carrera-1.ts';
import { calle4Carrera2 } from './calle-4-carrera-2.ts';
import { calle4Carrera3 } from './calle-4-carrera-3.ts';
import { calle4Carrera4 } from './calle-4-carrera-4.ts';
import { calle4Carrera5 } from './calle-4-carrera-5.ts';
import { calle4Carrera6 } from './calle-4-carrera-6.ts';
import { calle4Carrera7 } from './calle-4-carrera-7.ts';
import { calle4Carrera8 } from './calle-4-carrera-8.ts';
import { calle4Carrera9 } from './calle-4-carrera-9.ts';
import { calle5Carrera3 } from './calle-5-carrera-3.ts';
import { calle5Carrera4 } from './calle-5-carrera-4.ts';
import { calle5Carrera5 } from './calle-5-carrera-5.ts';
import { calle5Carrera6 } from './calle-5-carrera-6.ts';
import { calle5Carrera7 } from './calle-5-carrera-7.ts';
import { calle5Carrera8 } from './calle-5-carrera-8.ts';
import { calle5Carrera9 } from './calle-5-carrera-9.ts';
import { calle5Carrera10 } from './calle-5-carrera-10.ts';
import { calle6Carrera3 } from './calle-6-carrera-3.ts';
import { calle6Carrera4 } from './calle-6-carrera-4.ts';
import { calle6Carrera5 } from './calle-6-carrera-5.ts';
import { calle6Carrera6 } from './calle-6-carrera-6.ts';
import { calle6Carrera7 } from './calle-6-carrera-7.ts';
import { calle6Carrera8 } from './calle-6-carrera-8.ts';
import { calle6Carrera9 } from './calle-6-carrera-9.ts';
import { calle6Carrera10A } from './calle-6-carrera-10a.ts';
import { calle7Carrera2 } from './calle-7-carrera-2.ts';
import { calle7Carrera3 } from './calle-7-carrera-3.ts';
import { calle7Carrera4 } from './calle-7-carrera-4.ts';
import { calle7Carrera5 } from './calle-7-carrera-5.ts';
import { calle7Carrera6 } from './calle-7-carrera-6.ts';
import { calle7Carrera7 } from './calle-7-carrera-7.ts';
import { calle7Carrera8 } from './calle-7-carrera-8.ts';
import { calle7Carrera9 } from './calle-7-carrera-9.ts';
import { calle7Carrera10 } from './calle-7-carrera-10.ts';
import { calle7Carrera10A } from './calle-7-carrera-10a.ts';
import { carrera2Norte } from './carrera-2-norte.ts';
import { carrera3 } from './carrera-3.ts';
import { carrera4 } from './carrera-4.ts';
import { carrera5 } from './carrera-5.ts';
import { carrera5Calle2 } from './carrera-5-calle-2.ts';
import { carrera6 } from './carrera-6.ts';
import { carrera6Sur } from './carrera-6-sur.ts';
import { carrera7 } from './carrera-7.ts';
import { carrera7Calle3 } from './carrera-7-calle-3.ts';
import { carrera8 } from './carrera-8.ts';
import { carrera8Calle2 } from './carrera-8-calle-2.ts';
import { carrera8Calle3 } from './carrera-8-calle-3.ts';
import { carrera8Calle4 } from './carrera-8-calle-4.ts';
import { carrera9Calle3 } from './carrera-9-calle-3.ts';
import { carrera9Calle4 } from './carrera-9-calle-4.ts';
import { carrera9Sur } from './carrera-9-sur.ts';
import { carrera11Calle2 } from './carrera-11-calle-2.ts';
import { carrera11Calle3 } from './carrera-11-calle-3.ts';
import { carrera11Calle4 } from './carrera-11-calle-4.ts';
import { carrera11Calle5 } from './carrera-11-calle-5.ts';
import { conventoDeSanFrancisco } from './convento-san-francisco.ts';
import { edificioNegret } from './edificio-negret.ts';
import { escuelaTaller } from './escuela-taller.ts';
import { glorieta } from './glorieta.ts';
import { herreria } from './herreria.ts';
import { loteria } from './loteria.ts';
import { museoValencia } from './museo-valencia.ts';
import { parqueCaldas } from './parque-caldas.ts';
import { recetasDeAntesDeLaReja } from './portada-del-convento.ts';
import type { Receta } from './receta.ts';
import { sanFrancisco } from './san-francisco.ts';
import { teatro } from './teatro.ts';
import { colegioUlloa } from './ulloa.ts';

/**
 * Todas las cuadras con fachada. Una nueva se agrega aquí y en ningún otro sitio. Un edificio va en una sola:
 * si da a dos calles, la otra solo presta sus piezas.
 */
export const cuadras: readonly Readonly<Record<string, Receta>>[] = [
  parqueCaldas,
  calle2Oriente,
  calle3,
  calle3Carrera2,
  calle3Carrera4,
  calle3Carrera5,
  calle3Carrera6,
  calle3Carrera8,
  calle4Carrera1,
  calle4Carrera2,
  calle4Carrera3,
  calle4Carrera4,
  calle4Carrera5,
  calle4Carrera6,
  calle4Carrera7,
  calle4Carrera8,
  calle4Carrera9,
  calle5Carrera3,
  calle5Carrera4,
  calle5Carrera5,
  calle5Carrera6,
  calle5Carrera7,
  calle5Carrera8,
  calle5Carrera9,
  calle5Carrera10,
  calle6Carrera3,
  calle6Carrera4,
  calle6Carrera5,
  colegioUlloa,
  calle6Carrera6,
  calle6Carrera7,
  calle6Carrera8,
  calle6Carrera9,
  calle6Carrera10A,
  calle7Carrera2,
  calle7Carrera3,
  calle7Carrera7,
  calle7Carrera8,
  calle7Carrera10,
  calle7Carrera10A,
  carrera2Norte,
  carrera3,
  carrera4,
  carrera5,
  carrera5Calle2,
  carrera6,
  carrera7,
  carrera7Calle3,
  carrera8,
  carrera8Calle4,
  carrera8Calle3,
  carrera8Calle2,
  carrera9Calle3,
  carrera9Calle4,
  carrera9Sur,
  carrera11Calle5,
  carrera11Calle4,
  carrera11Calle3,
  carrera11Calle2,
  calle1,
  avenida,
  loteria,
  edificioNegret,
  herreria,
  glorieta,
  biblioteca,
  { 'edificio-556832992': escuelaTaller },
  { 'edificio-558017228': teatro, 'conjunto-9900463': museoValencia },
  { 'edificio-197022286': sanFrancisco, 'conjunto-9900484': conventoDeSanFrancisco },
  recetasDeAntesDeLaReja,
  calle7Carrera6,
  carrera6Sur,
  calle7Carrera4,
  calle7Carrera5,
  calle7Carrera9,
];

/** Triángulos que puede tener un edificio, para celular. */
export const TOPE = 1500;

/** Los que se acordaron con Rendimiento por encima de `TOPE`. Solo los usa la prueba: no viajan en el juego. */
export const topes: Readonly<Record<string, number>> = {
  // --- carrera 8, hacia el río ---
  // Dan también a la calle 4 y a la calle 3.
  'conjunto-9900474': 1900,
  // La esquina de ladrillo: 30 m por la calle 4 y 25 por la carrera 8, con quince balcones.
  'conjunto-9900479': 2050,
  // Un portal de trece arcos y tres pisos de ventanas, en 51 m de frente.
  'edificio-745996527': 2500,

  // --- herreria ---
  // Cinco techos, un torreón, dos frentes con piedra y la rejita que va sobre 20 m de muro.
  'edificio-712154870': 3000,

  // --- edificioNegret ---
  // Unas 390 ventanas hondas, que se ven por los cuatro costados, y la escultura.
  'edificio-556832998': 3500,

  // --- escuela-taller ---
  // Frente de yeso con siete ejes, frontones, balaustres y dos portones de hierro, y 54 m sobre la carrera 9. Propuesto.
  'edificio-556832992': 2900,
  // --- calle3Carrera8 ---
  // Tres casas en un contorno, con 52 m de frente y once rejas de hierro. Propuesto, falta acordarlo.
  'conjunto-9900481': 3200,
  // Dos casas: una de cinco balcones y otra de doce rejas, con dos frentes. Propuesto, falta acordarlo.
  'conjunto-9900482': 3250,

  // --- calle5Carrera9 ---
  // Dos frentes de balcones, sobre la carrera 9 y sobre la calle 5. Propuesto, falta acordarlo.
  'conjunto-10348851': 1900,

  // --- parqueCaldas ---
  // La Catedral: es lo primero que se ve al entrar. Propuesto, falta acordarlo.
  'edificio-197016003': 5200,
  'edificio-197016016': 2000,
  'conjunto-9820285': 3000,
  // La Alcaldía, con sus dos frentes, y la casa larga que la sigue, que dobla 47 m por la carrera 5. Propuesto.
  'conjunto-7969079': 7700,
  'conjunto-9900490': 2000,
  // Cuatro pisos y dos frentes.
  'edificio-712154931': 2400,
  // La Gobernación y la Secretaría, con su frente de la carrera 6.
  'conjunto-9900472': 5200,
  'conjunto-9900473': 2200,

  // --- calle7Carrera6 ---
  // San Agustín: dos torres, dos naves y la portada de columnas. Acordado: 4.000.
  'edificio-558023042': 2800,
  // El claustro: 67 m sobre la calle 7, con dos portadas y doce balcones, y 42 sobre la carrera 7. Propuesto.
  'conjunto-9820288': 2400,

  // --- calle3 ---
  // Cada uno junta una casa de dos pisos y una de uno. Artes da además a la carrera 6; la otra, a la 7.
  'conjunto-10302438': 2500,
  'conjunto-7969311': 2800,

  // --- calle3Carrera4 ---
  // El Palacio Nacional: 58 m de frente, torre y tres costados a la vista. Tiene 50 arcos en la galería, 23 balcones con
  // ventana de reja y 57 copas. Propuesto, falta acordarlo.
  'conjunto-19746648': 12300,

  // --- calle3Carrera5 ---
  // El Acueducto: 34 m por la calle 3 y 44 por la carrera 4, con ocho ventanas de barriga. Propuesto.
  'conjunto-10302743': 2000,

  // --- calle3Carrera6 ---
  'conjunto-9900462': 3000,

  // --- calle4Carrera4 ---
  // Monasterio e iglesia: 92 m de frente.
  'conjunto-10302741': 6000,
  'conjunto-10303018': 4500,

  // --- calle4Carrera5 ---
  // Tres casas en un contorno.
  'conjunto-10302745': 3000,
  // Santo Domingo: portada labrada con cuatro columnas, torre de dos cuerpos y 52 m de costado. Propuesto, falta
  // acordarlo.
  'edificio-558019035': 5200,

  // --- calle4Carrera6 ---
  'conjunto-9900464': 2000,

  // --- calle4Carrera8 ---
  // San Francisco: frente tallado, torre de tres cuerpos con doce columnas, 56 m sobre la calle 4 y el ábside. Propuesto.
  'edificio-197022286': 15200,
  // El antiguo convento: 39 m de corredor, terraza y ventanas en dos planos, y el claustro. El claustro va en objetos.
  'conjunto-9900484': 3300,

  // --- calle4Carrera7 ---
  // La Cosecha: esquina muy visible desde el parque, con siete puertas-balcón y balcón corrido en el chaflán.
  'conjunto-9900492': 2200,

  // --- calle4Carrera8 ---
  // Diez balcones y siete puertas o ventanas en 42 m.
  'conjunto-9900483': 2150,
  // La portada de piedra de la Registraduría, con su balcón redondo, y 29 m sobre la carrera 9. Propuesto.
  'edificio-712154964': 3000,

  // --- calle5Carrera3 ---
  'edificio-94796859': 3000,

  // --- calle5Carrera4 ---
  // Dan a dos calles.
  'edificio-94796882': 2000,
  'edificio-746033736': 2600,

  // --- calle5Carrera5 ---
  // El Paraninfo y sus dos alas en la calle 5, 94 m, 61 m sobre la carrera 4, 73 sobre la carrera 5, 14 en la
  // plazoleta y la casa de la calle 4. Propuesto.
  'conjunto-7969080': 7000,

  // --- calle5Carrera6 ---
  // Da a dos calles: 74 y 44 m de balcones con ménsula. Propuesto.
  'edificio-558077068': 3700,
  'edificio-558082364': 3000,

  // --- calle5Carrera7 ---
  // Da a dos calles.
  'conjunto-9900486': 2000,

  // --- calle5Carrera8 ---
  // El claustro: 72 m de frente con diecisiete vanos de marco de ladrillo y nueve balcones, y 82 m sobre la carrera 9
  // con otros seis. Propuesto.
  'conjunto-9900485': 2950,
  // Dos casas gemelas en un solo contorno: ocho balcones y dos portadas en 47 m.
  'conjunto-9900495': 1700,

  // --- colegioUlloa ---
  // El colegio: 117 m de frente en dos calles, con dos pisos de ventanales. Propuesto, falta acordarlo.
  'conjunto-10303003': 2900,

  // --- carrera7 ---
  // La casa de balcones y la Plaza Colonial.
  'conjunto-9900478': 2200,

  // --- carrera8 ---
  // La casa larga: 60 m por la calle 4 y 46 por la carrera 8.
  'edificio-712154973': 2150,
  // San José: dos torres abiertas, con cornisa en ondas, y la portada dentro de un nicho hondo. Propuesto.
  'edificio-238624950': 6400,

  // --- carrera 7, de la calle 3 al río ---
  // Tres frentes a la vista: la calle, el Reloj de Sol y el jardín. Propuesto.
  bicentenario: 1700,

  // --- biblioteca ---
  // 28 columnas.
  'edificio-558017227': 3000,

  // --- Teatro y museo ---
  // Dos frentes de 75 m en total, 20 rejas, 23 ventanas, unos cien balaustres y ocho musas, cada una con su postura.
  // Propuesto, falta acordarlo.
  'edificio-558017228': 15500,
  // Dos frentes largos y, por detrás, dos galerías de arcos en dos pisos. Propuesto, falta acordarlo.
  'conjunto-9900463': 7200,
};
