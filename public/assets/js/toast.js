let hideTimer;

export function showToast(element, message, { kind = 'success', duration = 2200 } = {}) {
  if (!element) return;
  clearTimeout(hideTimer);
  element.textContent = message;
  element.dataset.kind = kind;
  element.dataset.visible = 'true';
  hideTimer = setTimeout(() => {
    element.dataset.visible = 'false';
  }, duration);
}
