import type { Trafico, Vehiculo } from '@popatown/core';
import { modelosDeCarro, modelosDeServicio } from './vehiculos/carros.ts';
import { modelosDeMoto } from './vehiculos/motos.ts';

const MOTO = { largo: 2, ancho: 0.8, velocidad: 9, aceleracion: 3.6, frenado: 7.8 };
const CARRO = { velocidad: 8.3, aceleracion: 3.6, frenado: 7.8 };
const GRANDE = { velocidad: 7, aceleracion: 2.5, frenado: 7 };

/**
 * Los pesos son un supuesto: motos 50 %, particulares 28 %, taxis 14 %, busetas 4 % y carga 4 %. No
 * hay un conteo del centro. Los modelos son genéricos: sin marcas, letreros ni números de placa.
 */
export const vehiculos: Readonly<Record<string, Vehiculo>> = {
  moto: { ...MOTO, peso: 24, modelo: modelosDeMoto.moto },
  motoDeDos: { ...MOTO, peso: 9, modelo: modelosDeMoto.motoDeDos },
  domicilio: { ...MOTO, peso: 6, modelo: modelosDeMoto.domicilio },
  automatica: { ...MOTO, peso: 11, modelo: modelosDeMoto.automatica },
  compacto: { ...CARRO, largo: 3.7, ancho: 1.6, peso: 11, modelo: modelosDeCarro.compacto },
  sedan: { ...CARRO, largo: 4.3, ancho: 1.7, peso: 9, modelo: modelosDeCarro.sedan },
  camioneta: { ...CARRO, largo: 4.2, ancho: 1.8, peso: 8, modelo: modelosDeCarro.camioneta },
  taxi: { ...CARRO, largo: 3.7, ancho: 1.6, peso: 14, modelo: modelosDeCarro.taxi },
  buseta: { ...GRANDE, largo: 7, ancho: 2.1, peso: 4, modelo: modelosDeServicio.buseta },
  furgon: { ...GRANDE, largo: 5.2, ancho: 2, peso: 4, modelo: modelosDeServicio.furgon },
};

/** Unos 124 en todo el mapa. */
export const trafico: Trafico = { densidad: 6.7, semilla: 1 };
