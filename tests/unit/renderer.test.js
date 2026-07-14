import { beforeEach, describe, expect, it } from 'vitest';
import {
  createEmojiCard,
  renderCategories,
  renderEmojiBatch,
  updateCategorySelection,
} from '../../public/assets/js/renderer.js';

const emoji = {
  id: '1f44b',
  emoji: '👋',
  name: '<Waving & hand>',
  slug: 'waving-hand',
};

beforeEach(() => {
  document.head.innerHTML = '<meta name="site-base-path" content="/deck/">';
  document.body.innerHTML = '<div id="target"></div>';
});

describe('renderer', () => {
  it('creates separate, safely rendered link and copy actions', () => {
    const card = createEmojiCard(emoji);
    expect(card.querySelector('a').href.endsWith('/deck/waving-hand/')).toBe(true);
    expect(card.querySelector('button').getAttribute('aria-label')).toBe(
      'Copy <Waving & hand> emoji',
    );
    expect(card.querySelector('button a')).toBeNull();
    expect(card.textContent).toContain('<Waving & hand>');
    expect(card.innerHTML).not.toContain('<waving');
  });

  it('renders batches and reports remaining records', () => {
    const container = document.querySelector('#target');
    const result = renderEmojiBatch(container, [emoji, { ...emoji, id: 'two' }], { size: 1 });
    expect(result).toEqual({ rendered: 1, remaining: 1 });
    expect(container.children).toHaveLength(1);
  });

  it('renders and updates accessible category choices', () => {
    const container = document.querySelector('#target');
    renderCategories(container, [{ id: 'objects', label: 'Objects', order: 1 }], '');
    expect(container.querySelectorAll('button')).toHaveLength(2);
    updateCategorySelection(container, 'objects');
    expect(container.querySelector('[data-category="objects"]').getAttribute('aria-pressed')).toBe(
      'true',
    );
  });
});
