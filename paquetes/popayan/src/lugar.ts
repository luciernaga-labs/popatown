/** Dónde está la ciudad. Va aparte para leerlo sin cargar el resto. */
export const lugar = {
  /** Horas de diferencia con la hora universal. */
  utc: -5,
  /** De dónde es el clima de ahora. */
  clima: {
    /** Código internacional del aeropuerto Guillermo León Valencia. */
    estacion: 'SKPP',
    latitud: 2.4419,
    longitud: -76.6063,
  },
} as const;
