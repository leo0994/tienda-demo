import { describe, expect, it } from 'vitest';
import { temaPorFecha } from '../src/lib/temas';

describe('temas de temporada', () => {
  it('elige el tema según la fecha', () => {
    expect(temaPorFecha(new Date(2026, 11, 26))).toBe('navidad');
    expect(temaPorFecha(new Date(2027, 0, 3))).toBe('navidad'); // cruza el año
    expect(temaPorFecha(new Date(2026, 9, 31))).toBe('halloween');
    expect(temaPorFecha(new Date(2026, 8, 15))).toBe('patrias');
    expect(temaPorFecha(new Date(2027, 1, 14))).toBe('amor');
    expect(temaPorFecha(new Date(2026, 7, 15))).toBe('madre');
    expect(temaPorFecha(new Date(2026, 5, 21))).toBe('padre');
    expect(temaPorFecha(new Date(2026, 6, 1))).toBe('clasico');
  });
});
