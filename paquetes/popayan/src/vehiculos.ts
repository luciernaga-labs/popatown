import type { Trafico, Vehiculo } from '@popatown/core';
import { modelosDeCarro, modelosDeServicio } from './vehiculos/carros.ts';
import { modelosDeMoto } from './vehiculos/motos.ts';

const MOTO = { largo: 2, ancho: 0.8, velocidad: 9, aceleracion: 3.6, frenado: 7.8 };
const CARRO = { velocidad: 8.3, aceleracion: 3.6, frenado: 7.8 };
const GRANDE = { velocidad: 7, aceleracion: 2.5, frenado: 7 };

/** Las que van de afán: pasan por la izquierda de la fila. */
const DE_AFAN = { ...MOTO, velocidad: 12.5, aceleracion: 4.5, adelanta: true } as const;

/**
 * Los pesos son un supuesto: motos 70 % y más de la mitad de afán; particulares 17 %, taxis 9 %,
 * busetas 2 % y carga 2 %. No hay un conteo del centro. Los modelos son genéricos: sin marcas,
 * letreros ni números de placa.
 */
export const vehiculos: Readonly<Record<string, Vehiculo>> = {
  moto: { ...MOTO, peso: 14, modelo: modelosDeMoto.moto },
  motoDeDos: { ...MOTO, peso: 8, modelo: modelosDeMoto.motoDeDos },
  automatica: { ...MOTO, peso: 10, modelo: modelosDeMoto.automatica },
  motoDeAfan: { ...DE_AFAN, peso: 18, modelo: modelosDeMoto.moto },
  automaticaDeAfan: { ...DE_AFAN, velocidad: 11, peso: 10, modelo: modelosDeMoto.automatica },
  domicilio: { ...DE_AFAN, velocidad: 13.5, peso: 10, modelo: modelosDeMoto.domicilio },
  compacto: {
    ...CARRO,
    largo: 3.7,
    ancho: 1.6,
    peso: 7,
    ventana: { derecha: 0.72, alto: 0.99, adelante: 0.12 },
    modelo: modelosDeCarro.compacto,
  },
  sedan: {
    ...CARRO,
    largo: 4.3,
    ancho: 1.7,
    peso: 5,
    ventana: { derecha: 0.75, alto: 0.98, adelante: 0.2 },
    modelo: modelosDeCarro.sedan,
  },
  camioneta: {
    ...CARRO,
    largo: 4.2,
    ancho: 1.8,
    peso: 5,
    ventana: { derecha: 0.79, alto: 1.07, adelante: 0.28 },
    modelo: modelosDeCarro.camioneta,
  },
  taxi: { ...CARRO, largo: 3.7, ancho: 1.6, peso: 9, modelo: modelosDeCarro.taxi },
  buseta: { ...GRANDE, largo: 7, ancho: 2.1, peso: 2, modelo: modelosDeServicio.buseta },
  furgon: { ...GRANDE, largo: 5.2, ancho: 2, peso: 2, modelo: modelosDeServicio.furgon },
};

/** Alrededor de quien juega. Cerca del centro da el tope de vehículos. */
export const trafico: Trafico = {
  densidad: 60,
  semilla: 1,
  // La ocupación es un supuesto. Solo caben donde sobra calzada al lado de los carriles.
  parqueados: { ocupacion: 0.6, vehiculos: ['compacto', 'sedan', 'camioneta'] },
};
