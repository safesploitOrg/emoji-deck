import { describe, expect, it, vi } from 'vitest';
import {
  readUrlState,
  serialiseUrlState,
  updateUrlState,
} from '../../public/assets/js/url-state.js';

describe('URL state', () => {
  it('reads and serialises query state', () => {
    expect(readUrlState({ search: '?q=wave&category=people-body' })).toEqual({
      query: 'wave',
      category: 'people-body',
    });
    expect(serialiseUrlState({ query: ' wave ', category: 'people-body' })).toBe(
      '?q=wave&category=people-body',
    );
    expect(serialiseUrlState({})).toBe('');
  });

  it('clamps overly long query parameters', () => {
    expect(readUrlState({ search: `?q=${'x'.repeat(150)}` }).query).toHaveLength(100);
  });

  it('replaces history without reloading', () => {
    const replaceState = vi.fn();
    updateUrlState({ query: 'wave', category: '' }, { historyObject: { replaceState } });
    expect(replaceState).toHaveBeenCalledWith({ query: 'wave', category: '' }, '', '?q=wave');
  });
});
