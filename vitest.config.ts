import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['{apps,paquetes,herramientas}/**/*.test.ts'],
    // Con el computador ocupado, las que arman toda la ciudad pasan de los 5 s que vienen por defecto.
    testTimeout: 20_000,
  },
});
