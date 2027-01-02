import type { Ciudad } from '@popatown/core';
import { popayan as sinPiso } from '@popatown/popayan';

export { entradas } from '@popatown/popayan';

import { piso } from '@popatown/popayan/piso';

/** Con `pnpm dev` el piso se reparte al abrir: así quien cambia una calle la ve sin correr `pnpm piso`. */
export const popayan: Ciudad = import.meta.env.DEV ? sinPiso : { ...sinPiso, piso };
