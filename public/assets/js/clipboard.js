function legacyCopy(value, documentObject) {
  const activeElement = documentObject.activeElement;
  const control = documentObject.createElement('textarea');
  control.value = value;
  control.readOnly = true;
  control.setAttribute('aria-hidden', 'true');
  control.style.position = 'fixed';
  control.style.inset = '-1000px auto auto -1000px';
  documentObject.body.append(control);
  control.select();
  let copied = false;
  try {
    copied = documentObject.execCommand('copy');
  } finally {
    control.remove();
    activeElement?.focus?.();
  }
  if (!copied) throw new Error('Legacy copy command failed');
  return { ok: true, value, method: 'exec-command' };
}

export async function copyText(
  value,
  { navigatorObject = navigator, documentObject = document } = {},
) {
  if (typeof value !== 'string' || !value) {
    return { ok: false, value, method: 'none', error: new TypeError('Nothing to copy') };
  }
  try {
    if (navigatorObject.clipboard?.writeText) {
      await navigatorObject.clipboard.writeText(value);
      return { ok: true, value, method: 'clipboard-api' };
    }
    return legacyCopy(value, documentObject);
  } catch (error) {
    return { ok: false, value, method: 'none', error };
  }
}
