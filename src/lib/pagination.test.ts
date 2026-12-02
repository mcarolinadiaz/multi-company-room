import { describe, expect, test } from 'vitest';
import { pageHref, pageRange, parsePage } from './pagination';

describe('parsePage', () => {
  test('lee la página de la URL', () => {
    expect(parsePage({ pagina: '3' })).toBe(3);
  });

  test('un valor ausente o inválido vuelve a la página 1', () => {
    for (const pagina of [undefined, 'abc', '0', '-2', '1.5', ['2', '3']]) {
      expect(parsePage({ pagina })).toBe(1);
    }
  });
});

describe('pageHref', () => {
  test('la página 1 queda sin parámetro; las demás lo llevan', () => {
    expect(pageHref('/reservas', 1)).toBe('/reservas');
    expect(pageHref('/reservas', 2)).toBe('/reservas?pagina=2');
  });
});

describe('pageRange', () => {
  test('primera y última fila de cada página de 50', () => {
    expect(pageRange(1)).toEqual([0, 49]);
    expect(pageRange(3)).toEqual([100, 149]);
  });
});
