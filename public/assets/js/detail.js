import { copyText } from './clipboard.js';
import { showToast } from './toast.js';

const button = document.querySelector('[data-copy-value]');
const toast = document.querySelector('#copy-status');

button?.addEventListener('click', async () => {
  const value = button.dataset.copyValue;
  const label = button.querySelector('span');
  const original = label.textContent;
  const result = await copyText(value);
  if (result.ok) {
    label.textContent = `Copied ${value}`;
    showToast(toast, `Copied ${value}`);
    setTimeout(() => {
      label.textContent = original;
    }, 1800);
  } else {
    showToast(toast, 'Could not copy automatically. Select the emoji above to copy it.', {
      kind: 'error',
      duration: 4000,
    });
  }
});
