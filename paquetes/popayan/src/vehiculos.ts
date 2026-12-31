import type { Trafico, Vehiculo } from '@popatown/core';
import { modelosDeCarro } from './vehiculos/carros.ts';
import { modelosDeMoto } from './vehiculos/motos.ts';
import { modelosDeServicio } from './vehiculos/servicio.ts';

const MOTO = { largo: 2, ancho: 0.8, velocidad: 9, aceleracion: 3.6, frenado: 7.8 };
const CARRO = { velocidad: 8.3, aceleracion: 3.6, frenado: 7.8 };
const GRANDE = { velocidad: 7, aceleracion: 2.5, frenado: 7 };
const BUSETA = { ...GRANDE, largo: 7, ancho: 2.1 };

/** Las que van de afán: pasan por la izquierda de la fila. */
const DE_AFAN = { ...MOTO, velocidad: 12.5, aceleracion: 4.5, adelanta: true } as const;

/**
 * Los pesos son un supuesto: motos 70 % y más de la mitad de afán; particulares 17 %, taxis 9 %,
 * busetas 2 % y carga 2 %. No hay un conteo del centro. Entre las busetas van más de las azules y
 * amarillas porque su empresa tiene la mitad de las rutas. Los modelos son genéricos: sin marcas,
 * letreros ni números de placa.
 */
export const vehiculos: Readonly<Record<string, Vehiculo>> = {
  moto: { ...MOTO, peso: 14, modelo: modelosDeMoto.moto },
  motoDeDos: { ...MOTO, peso: 8, modelo: modelosDeMoto.motoDeDos },
  automatica: { ...MOTO, peso: 10, modelo: modelosDeMoto.automatica },
  motoDeAfan: { ...DE_AFAN, peso: 9, modelo: modelosDeMoto.moto },
  deportiva: { ...DE_AFAN, peso: 9, modelo: modelosDeMoto.deportiva },
  automaticaDeAfan: { ...DE_AFAN, velocidad: 11, peso: 10, modelo: modelosDeMoto.automatica },
  domicilio: { ...DE_AFAN, velocidad: 13.5, peso: 10, modelo: modelosDeMoto.domicilio },
  compacto: {
    ...CARRO,
    largo: 3.7,
    ancho: 1.6,
    peso: 7,
    ventana: { derecha: 0.74, alto: 0.96, adelante: 0.2 },
    modelo: modelosDeCarro.compacto,
  },
  sedan: {
    ...CARRO,
    largo: 4.4,
    ancho: 1.7,
    peso: 5,
    ventana: { derecha: 0.77, alto: 0.95, adelante: 0.16 },
    modelo: modelosDeCarro.sedan,
  },
  camioneta: {
    ...CARRO,
    largo: 4.3,
    ancho: 1.8,
    peso: 4,
    ventana: { derecha: 0.84, alto: 1.12, adelante: 0.26 },
    modelo: modelosDeCarro.camioneta,
  },
  campero: {
    ...CARRO,
    largo: 3.8,
    ancho: 1.65,
    peso: 1,
    ventana: { derecha: 0.78, alto: 1.14, adelante: 0.2 },
    modelo: modelosDeCarro.campero,
  },
  taxi: { ...CARRO, largo: 3.5, ancho: 1.6, peso: 9, modelo: modelosDeCarro.taxi },
  buseta: { ...BUSETA, peso: 1, modelo: modelosDeServicio.busetaAzul },
  busetaRoja: { ...BUSETA, peso: 0.5, modelo: modelosDeServicio.busetaRoja },
  busetaVerde: { ...BUSETA, peso: 0.5, modelo: modelosDeServicio.busetaVerde },
  furgon: { ...GRANDE, largo: 5.2, ancho: 2, peso: 2, modelo: modelosDeServicio.furgon },
};

/** Alrededor de quien juega. Cerca del centro da el tope de vehículos. */
export const trafico: Trafico = {
  densidad: 60,
  semilla: 1,
  // La ocupación es un supuesto. Solo caben donde sobra calzada al lado de los carriles.
  parqueados: { ocupacion: 0.6, vehiculos: ['compacto', 'sedan', 'camioneta', 'campero'] },
};
