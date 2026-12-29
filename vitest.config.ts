import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: { include: ['{apps,paquetes,herramientas}/**/*.test.ts'] },
});
