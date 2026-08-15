import { describe, it, expect } from 'vitest';
import {
  clampZoom,
  getScaleDetails,
  scaleTiers,
  tierForZoom,
  wrapZoom,
  ZOOM_MIN,
  ZOOM_MAX,
} from './scale';

describe('scaleTiers data integrity', () => {
  it('has contiguous, non-overlapping tiers covering the full range', () => {
    expect(scaleTiers[0].minZoom).toBe(ZOOM_MIN);
    expect(scaleTiers[scaleTiers.length - 1].maxZoom).toBe(ZOOM_MAX);
    for (let i = 1; i < scaleTiers.length; i++) {
      expect(scaleTiers[i].minZoom).toBe(scaleTiers[i - 1].maxZoom);
    }
  });

  it('has unique, sequential tier ids', () => {
    scaleTiers.forEach((tier, i) => expect(tier.id).toBe(i + 1));
  });
});

describe('clampZoom', () => {
  it('clamps below the minimum', () => {
    expect(clampZoom(-100)).toBe(ZOOM_MIN);
  });
  it('clamps above the maximum', () => {
    expect(clampZoom(100)).toBe(ZOOM_MAX);
  });
  it('leaves in-range values untouched', () => {
    expect(clampZoom(0)).toBe(0);
    expect(clampZoom(5.5)).toBe(5.5);
  });
});

describe('tierForZoom', () => {
  it('returns the Macro tier at human scale (zoom 0)', () => {
    expect(tierForZoom(0).name).toBe('Macro World');
  });
  it('returns the first tier at the minimum', () => {
    expect(tierForZoom(ZOOM_MIN).id).toBe(1);
  });
  it('returns the last tier at the maximum boundary', () => {
    // maxZoom is exclusive, so the very top maps to the final tier fallback.
    expect(tierForZoom(ZOOM_MAX).id).toBe(scaleTiers.length);
  });
  it('selects the correct tier inside a range', () => {
    expect(tierForZoom(-16).name).toBe('Quantum Subatomic');
    expect(tierForZoom(20).name).toBe('Galactic & Beyond');
  });
});

describe('wrapZoom', () => {
  it('wraps past the maximum back to the minimum', () => {
    expect(wrapZoom(ZOOM_MAX + 0.5)).toBe(ZOOM_MIN);
  });
  it('wraps below the minimum to the maximum', () => {
    expect(wrapZoom(ZOOM_MIN - 0.5)).toBe(ZOOM_MAX);
  });
  it('passes in-range values through unchanged', () => {
    expect(wrapZoom(3)).toBe(3);
  });
});

describe('getScaleDetails', () => {
  it('returns human-scale meters at zoom 0', () => {
    const details = getScaleDetails(0);
    expect(details.unit).toBe('Meters');
    expect(details.symbol).toBe('m');
  });

  it('returns attometers at the quantum floor', () => {
    expect(getScaleDetails(ZOOM_MIN).symbol).toBe('am');
  });

  it('returns the observable-universe limit at the top', () => {
    const details = getScaleDetails(ZOOM_MAX);
    expect(details.symbol).toBe('Gpc');
    expect(details.comparison).toMatch(/Observable Universe/i);
  });

  it('always returns a non-empty unit, symbol and comparison across the range', () => {
    for (let z = ZOOM_MIN; z <= ZOOM_MAX; z++) {
      const d = getScaleDetails(z);
      expect(d.unit.length).toBeGreaterThan(0);
      expect(d.symbol.length).toBeGreaterThan(0);
      expect(d.comparison.length).toBeGreaterThan(0);
    }
  });
});
