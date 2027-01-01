import { bindings, defineConfig } from 'cf/config';

/** El dominio y `workers.dev` no van aquí: así `cf` los trata igual que cuando el sitio era solo de archivos. */
export default defineConfig({
  worker: {
    // Cambiarlo crearía otro Worker, sin el dominio.
    name: 'popatown',
    compatibilityDate: '2026-12-17',
    entrypoint: './servidor/index.ts',
    assets: {
      // Sin las dos últimas, cada dirección que no existe gastaría una petición del plan: casi todas son de robots
      // que buscan archivos o carpetas.
      runWorkerFirst: ['/tiempo', '!/*.*', '!/*/*'],
    },
    env: { ARCHIVOS: bindings.assets() },
    // No se guarda nada de quien visita.
    observability: { enabled: false },
  },
});
