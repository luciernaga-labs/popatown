import { bindings, defineConfig, exports } from 'cf/config';

/**
 * El interruptor de «ver a otras personas», para la sala y para el juego. Apagado, `/sala` y `/cuantos` no existen y el juego no trae
 * ese código. Cambiarlo pide compilar y publicar.
 */
export const HAY_OTROS = true;

/** El dominio y `workers.dev` no van aquí: así `cf` los trata igual que cuando el sitio era solo de archivos. */
export default defineConfig({
  worker: {
    // Cambiarlo crearía otro Worker, sin el dominio.
    name: 'popatown',
    compatibilityDate: '2026-12-17',
    entrypoint: './servidor/entrada.ts',
    assets: {
      // Sin las dos últimas, cada dirección que no existe gastaría una petición del plan: casi todas son de robots
      // que buscan archivos o carpetas.
      runWorkerFirst: ['/tiempo', '/sala', '/cuantos', '!/*.*', '!/*/*'],
    },
    env: { ARCHIVOS: bindings.assets(), OTROS: bindings.json(HAY_OTROS) },
    // Cloudflare pide decir dónde guardaría, aunque la sala no guarda nada.
    exports: { Sala: exports.durableObject({ storage: 'sqlite' }) },
    // No se guarda nada de quien visita.
    observability: { enabled: false },
  },
});
