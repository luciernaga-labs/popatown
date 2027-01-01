import { defineConfig } from 'vitest/config';

const EN_CLOUDFLARE = process.env['WORKERS_CI'] !== undefined;

export default defineConfig({
  test: {
    include: ['{apps,paquetes,herramientas}/**/*.test.ts'],
    // Las que simulan diez minutos de tránsito tardan hasta 8 s solas, y con el computador ocupado pasan de 60. En
    // Cloudflare la misma prueba puede tardar tres veces más de un día para otro: allá el plazo solo corta lo que se
    // quedó pegado.
    testTimeout: EN_CLOUDFLARE ? 600_000 : 120_000,
    // Vitest deja un procesador libre, y Cloudflare solo da dos: sin esto las pruebas irían de a una.
    ...(EN_CLOUDFLARE ? { maxWorkers: '100%' } : {}),
  },
});
