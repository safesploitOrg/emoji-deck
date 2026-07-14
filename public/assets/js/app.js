import { loadCatalogue } from './catalogue.js';
import { copyText } from './clipboard.js';
import { renderCategories, renderEmojiBatch, updateCategorySelection } from './renderer.js';
import { createSearchIndex, search } from './search.js';
import { showToast } from './toast.js';
import { readUrlState, updateUrlState } from './url-state.js';

const BATCH_SIZE = 120;
const elements = {
  categoryNav: document.querySelector('#category-nav'),
  dataVersion: document.querySelector('#data-version'),
  emptyMessage: document.querySelector('#empty-message'),
  emptyState: document.querySelector('#empty-state'),
  errorState: document.querySelector('#error-state'),
  grid: document.querySelector('#emoji-grid'),
  retry: document.querySelector('#retry-button'),
  search: document.querySelector('#emoji-search'),
  searchForm: document.querySelector('#search-form'),
  showMore: document.querySelector('#show-more'),
  summary: document.querySelector('#result-summary'),
  toast: document.querySelector('#copy-status'),
};

let catalogue;
let index;
let matches = [];
let rendered = 0;
let state = readUrlState();
let debounceTimer;

function resultDescription() {
  const noun = matches.length === 1 ? 'emoji' : 'emojis';
  return state.query
    ? `${matches.length} ${noun} for “${state.query}”`
    : `${matches.length} ${noun}`;
}

function showNextBatch() {
  const result = renderEmojiBatch(elements.grid, matches, { start: rendered, size: BATCH_SIZE });
  rendered = result.rendered;
  elements.showMore.hidden = result.remaining === 0;
  if (result.remaining) elements.showMore.textContent = `Show more (${result.remaining} remaining)`;
}

function renderResults({ updateUrl = true } = {}) {
  matches = search(index, state.query, state.category);
  rendered = 0;
  elements.grid.replaceChildren();
  elements.emptyState.hidden = matches.length > 0;
  elements.grid.hidden = matches.length === 0;
  elements.summary.textContent = resultDescription();
  elements.emptyMessage.textContent = `No emojis matched “${state.query || 'this filter'}”. Try a shorter name or another keyword.`;
  updateCategorySelection(elements.categoryNav, state.category);
  if (matches.length) showNextBatch();
  else elements.showMore.hidden = true;
  if (updateUrl) updateUrlState(state);
}

async function handleCopy(button) {
  const result = await copyText(button.dataset.copyValue);
  const label = button.querySelector('span');
  if (result.ok) {
    button.dataset.copied = 'true';
    label.textContent = `Copied ${result.value}`;
    showToast(elements.toast, `Copied ${result.value}`);
    setTimeout(() => {
      button.dataset.copied = 'false';
      label.textContent = `Copy ${result.value}`;
    }, 1800);
  } else {
    showToast(elements.toast, `Could not copy ${result.value} automatically`, { kind: 'error' });
  }
}

function attachEvents() {
  elements.searchForm.addEventListener('submit', (event) => {
    event.preventDefault();
    clearTimeout(debounceTimer);
    state.query = elements.search.value.slice(0, 100);
    renderResults();
  });
  elements.search.addEventListener('input', () => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      state.query = elements.search.value.slice(0, 100);
      renderResults();
    }, 70);
  });
  elements.categoryNav.addEventListener('click', (event) => {
    const button = event.target.closest('[data-category]');
    if (!button) return;
    state.category = button.dataset.category;
    renderResults();
  });
  elements.grid.addEventListener('click', (event) => {
    const button = event.target.closest('[data-copy-value]');
    if (button) handleCopy(button);
  });
  elements.showMore.addEventListener('click', showNextBatch);
  elements.retry.addEventListener('click', () => initialise({ force: true }));
  window.addEventListener('popstate', () => {
    state = readUrlState();
    elements.search.value = state.query;
    renderResults({ updateUrl: false });
  });
  document.addEventListener('keydown', (event) => {
    const isTyping = ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName);
    if (event.key === '/' && !isTyping) {
      event.preventDefault();
      elements.search.focus();
    }
    if (event.key === 'Escape' && (state.query || state.category)) {
      state = { query: '', category: '' };
      elements.search.value = '';
      renderResults();
      elements.search.focus();
    }
  });
}

async function initialise({ force = false } = {}) {
  elements.errorState.hidden = true;
  elements.grid.hidden = false;
  elements.grid.setAttribute('aria-busy', 'true');
  elements.summary.textContent = 'Loading emojis…';
  try {
    catalogue = await loadCatalogue({ force });
    const validCategories = new Set(catalogue.categories.map((category) => category.id));
    if (state.category && !validCategories.has(state.category)) state.category = '';
    index = createSearchIndex(catalogue.emojis);
    renderCategories(elements.categoryNav, catalogue.categories, state.category);
    elements.search.value = state.query;
    elements.dataVersion.textContent = `Unicode Emoji ${catalogue.unicodeVersion} · ${catalogue.emojis.length} entries`;
    renderResults({ updateUrl: false });
  } catch (error) {
    console.error('Emoji catalogue initialisation failed', error);
    elements.grid.hidden = true;
    elements.emptyState.hidden = true;
    elements.showMore.hidden = true;
    elements.errorState.hidden = false;
    elements.summary.textContent = 'Catalogue unavailable';
  } finally {
    elements.grid.setAttribute('aria-busy', 'false');
  }
}

attachEvents();
initialise();
