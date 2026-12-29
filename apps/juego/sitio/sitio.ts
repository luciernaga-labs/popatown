/** La dirección pública, sin barra al final. Es el único sitio donde se cambia. */
export const SITIO = 'https://popatown.com';

/** Plantillas de esta carpeta que se publican en la raíz. */
export const ARCHIVOS = ['robots.txt', 'sitemap.xml', 'llms.txt'] as const;

export const ponerSitio = (texto: string): string => texto.replaceAll('%SITIO%', SITIO);
