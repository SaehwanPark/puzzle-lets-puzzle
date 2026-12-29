import { describe, expect, it } from 'vitest';
import { getAttributeMultiplier, getAttributeRelation } from '../src/domain/attributes';
import { ATTRIBUTES, type AttributeMultipliers } from '../src/domain/types';

const MULT: AttributeMultipliers = {
  advantage: 2.0,
  disadvantage: 0.5,
  neutral: 1.0,
};

describe('attributes contract', () => {
  it('enforces fire > wood > water > fire cycle with symmetric disadvantage', () => {
    expect(getAttributeRelation('fire', 'wood')).toBe('advantage');
    expect(getAttributeRelation('wood', 'fire')).toBe('disadvantage');

    expect(getAttributeRelation('wood', 'water')).toBe('advantage');
    expect(getAttributeRelation('water', 'wood')).toBe('disadvantage');

    expect(getAttributeRelation('water', 'fire')).toBe('advantage');
    expect(getAttributeRelation('fire', 'water')).toBe('disadvantage');
  });

  it('enforces mutual light <-> dark advantage without disadvantage', () => {
    expect(getAttributeRelation('light', 'dark')).toBe('advantage');
    expect(getAttributeRelation('dark', 'light')).toBe('advantage');
    expect(getAttributeMultiplier('light', 'dark', MULT)).toBe(2.0);
    expect(getAttributeMultiplier('dark', 'light', MULT)).toBe(2.0);
  });

  it('returns neutral for same attribute and cross-group pairs', () => {
    for (const attr of ATTRIBUTES) {
      expect(getAttributeRelation(attr, attr)).toBe('neutral');
      expect(getAttributeMultiplier(attr, attr, MULT)).toBe(1.0);
    }

    for (const rgb of ['fire', 'water', 'wood'] as const) {
      for (const ld of ['light', 'dark'] as const) {
        expect(getAttributeRelation(rgb, ld)).toBe('neutral');
        expect(getAttributeRelation(ld, rgb)).toBe('neutral');
      }
    }
  });
});
