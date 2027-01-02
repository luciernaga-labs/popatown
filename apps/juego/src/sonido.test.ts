import { afterEach, expect, test, vi } from 'vitest';
import { ponerSonido } from './sonido.ts';

const audio = { encender: vi.fn(), apagar: vi.fn(), pitar: vi.fn(), latir: vi.fn() };
const crearAudio = vi.hoisted(() => vi.fn());
vi.mock('@popatown/core/audio', () => ({ crearAudio }));

afterEach(() => {
  vi.unstubAllGlobals();
});

test('si el sonido no alcanza a bajar, el próximo toque lo vuelve a intentar', async () => {
  const ventana = new EventTarget();
  const boton = () =>
    Object.assign(new EventTarget(), { hidden: true, title: '', ariaPressed: '' });
  vi.stubGlobal('addEventListener', ventana.addEventListener.bind(ventana));
  vi.stubGlobal('document', Object.assign(new EventTarget(), { hidden: false }));
  vi.stubGlobal('navigator', {});
  vi.stubGlobal('matchMedia', () => ({ matches: false }));
  vi.stubGlobal(
    'AudioContext',
    class {
      readonly state = 'running';
    },
  );
  crearAudio
    .mockImplementationOnce(() => {
      throw new TypeError('Se cayó la red');
    })
    .mockReturnValue(audio);

  const botones = { sonido: boton(), pito: boton() };
  ponerSonido(...([{}, {}, botones] as unknown as Parameters<typeof ponerSonido>));
  const tocar = () => ventana.dispatchEvent(new Event('click'));
  tocar();
  await vi.waitFor(() => expect(crearAudio).toHaveBeenCalledTimes(1));
  await new Promise((seguir) => setTimeout(seguir));
  expect(audio.encender).not.toHaveBeenCalled();
  tocar();
  await vi.waitFor(() => expect(audio.encender).toHaveBeenCalledTimes(1));
  tocar();
  await new Promise((seguir) => setTimeout(seguir));
  expect(crearAudio).toHaveBeenCalledTimes(2);
});
