/** Pone código después de las partes de Three.js. Si una ya no existe, falla: el efecto se perdería sin avisar. */
export function agregar(programa: string, partes: Readonly<Record<string, string>>): string {
  return Object.entries(partes).reduce((junto, [parte, codigo]) => {
    const marca = `#include <${parte}>`;
    if (!junto.includes(marca)) throw new Error(`Three.js ya no trae ${marca} en su material.`);
    return junto.replace(marca, [marca, codigo].join('\n'));
  }, programa);
}
