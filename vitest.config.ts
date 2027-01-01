import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['{apps,paquetes,herramientas}/**/*.test.ts'],
    // Las que simulan diez minutos de tránsito tardan hasta 8 s solas, y con el computador ocupado pasan de 20.
    testTimeout: 60_000,
    // Vitest deja un procesador libre, y Cloudflare solo da dos: sin esto las pruebas irían de a una. Allá se corta a
    // los 20 minutos.
    ...(process.env['WORKERS_CI'] ? { maxWorkers: '100%' } : {}),
  },
});
