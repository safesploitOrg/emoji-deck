export function readUrlState(locationObject = window.location) {
  const parameters = new URLSearchParams(locationObject.search);
  return {
    query: (parameters.get('q') || '').slice(0, 100),
    category: parameters.get('category') || '',
  };
}

export function serialiseUrlState({ query = '', category = '' }) {
  const parameters = new URLSearchParams();
  if (query.trim()) parameters.set('q', query.trim().slice(0, 100));
  if (category) parameters.set('category', category);
  const result = parameters.toString();
  return result ? `?${result}` : '';
}

export function updateUrlState(state, { historyObject = window.history } = {}) {
  historyObject.replaceState(state, '', serialiseUrlState(state) || window.location.pathname);
}
