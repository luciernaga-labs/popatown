import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['{apps,paquetes,herramientas}/**/*.test.ts'],
    // Las que simulan diez minutos de tránsito tardan hasta 8 s solas, y con el computador ocupado pasan de 20.
    testTimeout: 60_000,
  },
});
