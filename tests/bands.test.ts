import { describe, expect, it } from 'vitest';
import { readingBand } from '../src/lib/bands.ts';

describe('faixas de leitura', () => {
  it.each([
    [0, 'low'],
    [9.9, 'low'],
    [9.94, 'low'],
    [9.96, 'intermediate'],
    [10.0, 'intermediate'],
    [24.9, 'intermediate'],
    [24.96, 'high'],
    [25.0, 'high'],
    [49.9, 'high'],
    [50.0, 'veryHigh'],
    [100, 'veryHigh'],
  ] as const)('%s%% -> %s', (percent, band) => {
    expect(readingBand(percent)).toBe(band);
  });
});
