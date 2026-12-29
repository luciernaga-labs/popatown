import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import lint from '@commitlint/lint';
import load from '@commitlint/load';
import { revisarDescripcion } from './pr.ts';

const numero = process.argv[2];
if (!numero || !/^\d+$/.test(numero)) {
  console.error('Uso: pnpm validar-pr <número del PR>');
  process.exit(2);
}

const respuesta = execFileSync('gh', ['pr', 'view', numero, '--json', 'title,body'], {
  encoding: 'utf8',
});
const pr = JSON.parse(respuesta) as { title: string; body: string };

const plantilla = readFileSync(
  new URL('../.github/pull_request_template.md', import.meta.url),
  'utf8',
);
const { rules, parserPreset } = await load();
const titulo = await lint(pr.title, rules, {
  parserOpts: (parserPreset?.parserOpts ?? {}) as Record<string, unknown>,
});

const problemas = [
  ...titulo.errors.map((error) => `Título: ${error.message}`),
  ...revisarDescripcion(pr.body, plantilla),
];

if (problemas.length > 0) {
  console.error(`PR ${numero} por corregir:\n${problemas.map((p) => `- ${p}`).join('\n')}`);
  process.exit(1);
}
console.log(`PR ${numero}: título y descripción correctos.`);
