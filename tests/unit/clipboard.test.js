import { beforeEach, describe, expect, it, vi } from 'vitest';
import { copyText } from '../../public/assets/js/clipboard.js';

describe('clipboard', () => {
  beforeEach(() => {
    document.body.innerHTML = '<button id="focus">Copy</button>';
  });

  it('uses the asynchronous Clipboard API when available', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    await expect(
      copyText('👋', { navigatorObject: { clipboard: { writeText } }, documentObject: document }),
    ).resolves.toEqual({ ok: true, value: '👋', method: 'clipboard-api' });
    expect(writeText).toHaveBeenCalledWith('👋');
  });

  it('uses the legacy fallback, removes its control, and restores focus', async () => {
    const button = document.querySelector('#focus');
    button.focus();
    document.execCommand = vi.fn().mockReturnValue(true);
    const result = await copyText('👋', { navigatorObject: {}, documentObject: document });
    expect(result.method).toBe('exec-command');
    expect(document.querySelector('textarea')).toBeNull();
    expect(document.activeElement).toBe(button);
  });

  it('reports failures honestly', async () => {
    const error = new Error('denied');
    const result = await copyText('👋', {
      navigatorObject: { clipboard: { writeText: vi.fn().mockRejectedValue(error) } },
      documentObject: document,
    });
    expect(result).toEqual({ ok: false, value: '👋', method: 'none', error });
    expect((await copyText('', { navigatorObject: {}, documentObject: document })).ok).toBe(false);
  });
});
