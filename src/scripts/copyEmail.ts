const RESET_MS = 2000;

/** Copies the address in `data-copy` and says so for a moment. */
export function startCopyButton(button: HTMLButtonElement, status: HTMLElement): void {
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(button.dataset.copy ?? '');
    } catch {
      return; // Clipboard unavailable: the address stays visible and selectable.
    }
    button.classList.add('is-copied');
    status.textContent = status.dataset.message ?? '';
    window.setTimeout(() => {
      button.classList.remove('is-copied');
      status.textContent = '';
    }, RESET_MS);
  });
}
