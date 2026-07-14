import { sitePath } from './site-paths.js';

export function createEmojiCard(emoji, documentObject = document) {
  const article = documentObject.createElement('article');
  article.className = 'emoji-card';
  article.dataset.emojiId = emoji.id;

  const link = documentObject.createElement('a');
  link.className = 'emoji-card__details';
  link.href = sitePath(emoji.slug);
  link.setAttribute('aria-label', `View ${emoji.name} emoji details`);

  const glyph = documentObject.createElement('span');
  glyph.className = 'emoji-card__glyph';
  glyph.setAttribute('aria-hidden', 'true');
  glyph.textContent = emoji.emoji;

  const name = documentObject.createElement('span');
  name.className = 'emoji-card__name';
  name.textContent = emoji.name;
  name.title = emoji.name;
  link.append(glyph, name);

  const button = documentObject.createElement('button');
  button.className = 'emoji-card__copy';
  button.type = 'button';
  button.dataset.copyValue = emoji.emoji;
  button.dataset.copyName = emoji.name;
  button.setAttribute('aria-label', `Copy ${emoji.name} emoji`);
  const label = documentObject.createElement('span');
  label.textContent = `Copy ${emoji.emoji}`;
  button.append(label);
  article.append(link, button);
  return article;
}

export function renderEmojiBatch(container, emojis, { start = 0, size = 120 } = {}) {
  const fragment = container.ownerDocument.createDocumentFragment();
  const end = Math.min(start + size, emojis.length);
  for (const emoji of emojis.slice(start, end))
    fragment.append(createEmojiCard(emoji, container.ownerDocument));
  container.append(fragment);
  return { rendered: end, remaining: Math.max(0, emojis.length - end) };
}

export function renderCategories(container, categories, selected = '') {
  const documentObject = container.ownerDocument;
  const fragment = documentObject.createDocumentFragment();
  for (const category of [{ id: '', label: 'All emojis', order: -1 }, ...categories]) {
    const button = documentObject.createElement('button');
    button.className = 'category-button';
    button.type = 'button';
    button.dataset.category = category.id;
    button.setAttribute('aria-pressed', String(category.id === selected));
    button.textContent = category.label;
    fragment.append(button);
  }
  container.replaceChildren(fragment);
}

export function updateCategorySelection(container, selected) {
  for (const button of container.querySelectorAll('[data-category]')) {
    button.setAttribute('aria-pressed', String(button.dataset.category === selected));
  }
}
