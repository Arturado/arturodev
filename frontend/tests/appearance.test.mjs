import assert from 'node:assert/strict';
import test from 'node:test';
import { readPalette, readTypography } from '../src/data/appearance.ts';

test('missing or invalid Config keeps the current editorial appearance', () => {
  for (const value of [undefined, null, '', 'custom', '<style>', '#315C50']) {
    assert.equal(readPalette(value), 'editorial');
    assert.equal(readTypography(value), 'current');
  }
});

test('all six closed combinations resolve without arbitrary values', () => {
  for (const palette of ['editorial', 'neutral', 'warm']) {
    for (const typography of ['current', 'alternative']) {
      assert.equal(readPalette(palette), palette);
      assert.equal(readTypography(typography), typography);
    }
  }
});
