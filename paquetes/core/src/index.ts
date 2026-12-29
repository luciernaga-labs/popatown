export { alturaDe } from './ciudad/altura.ts';
export type {
  Ambiente,
  Arbol,
  Ciudad,
  Coordenada,
  Credito,
  Cupula,
  Edificio,
  Especie,
  Estilo,
  Fachada,
  Frente,
  Gente,
  Luz,
  Personaje,
  Piso,
  Porte,
  Rumbo,
  Suelo,
  Superficie,
  Vano,
  Via,
} from './ciudad/contrato.ts';
export { revisarCiudad } from './ciudad/revisar.ts';
export { ponerEdificio } from './edificio/edificio.ts';
export { type Aspecto, vestir } from './gente/aspecto.ts';
export { dondeEsta, type Lugar, type Persona, poblar } from './gente/persona.ts';
export { type Ruta, trazarRutas } from './gente/rutas.ts';
export { Malla, type Vector } from './malla/malla.ts';
export { crearProyeccion, type Proyeccion, type Punto } from './mapa/proyeccion.ts';
export { type ParteDeSuelo, repartirSuelo } from './suelo/repartir.ts';
