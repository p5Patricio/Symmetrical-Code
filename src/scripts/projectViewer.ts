/**
 * Opens each project in its own dialog. `openers` returns the buttons of the projects on
 * the page right now, so previous and next follow the active filter.
 */
export function startProjectViewer(openers: () => HTMLElement[]): void {
  let open: HTMLDialogElement | null = null;
  let returnTo: HTMLElement | null = null;

  const thumbsOf = (dialog: HTMLElement) => Array.from(dialog.querySelectorAll<HTMLElement>('.viewer__thumb'));

  const showScreen = (dialog: HTMLElement, index: number) => {
    const thumbs = thumbsOf(dialog);
    const thumb = thumbs[index];
    if (!thumb || thumb.getAttribute('aria-current') === 'true') return;
    thumbs.forEach((el) => el.setAttribute('aria-current', String(el === thumb)));
    // A new element, so the entrance runs again and the previous picture never lingers.
    const previous = dialog.querySelector<HTMLImageElement>('.viewer__image')!;
    const image = previous.cloneNode() as HTMLImageElement;
    image.srcset = thumb.dataset.srcset ?? '';
    image.src = thumb.dataset.src ?? '';
    image.alt = thumb.getAttribute('aria-label') ?? '';
    previous.replaceWith(image);
  };

  const move = (dialog: HTMLElement, by: number) => {
    const thumbs = thumbsOf(dialog);
    const current = thumbs.findIndex((el) => el.getAttribute('aria-current') === 'true');
    if (thumbs.length > 1) showScreen(dialog, (current + by + thumbs.length) % thumbs.length);
  };

  const show = (id: string) => {
    const dialog = document.getElementById(id) as HTMLDialogElement;
    const previous = open;
    open = dialog;
    previous?.close();
    showScreen(dialog, 0);
    dialog.showModal();
    dialog.scrollTop = 0;
    document.body.style.overflow = 'hidden'; // Smooth scrolling pauses while the page is locked.
  };

  const step = (by: number) => {
    const ids = openers().map((el) => el.dataset.open!);
    const next = ids[(ids.indexOf(open!.id) + by + ids.length) % ids.length];
    if (next !== open!.id) show(next); // A filter can leave a single project.
  };

  document.addEventListener('click', (event) => {
    const button = (event.target as Element).closest<HTMLElement>('button');
    if (!button) return;
    if (button.dataset.open?.startsWith('project-')) {
      returnTo = button;
      show(button.dataset.open);
      return;
    }
    if (!open?.contains(button)) return;
    if (button.dataset.close !== undefined) open.close();
    else if (button.dataset.move) move(open, Number(button.dataset.move));
    else if (button.dataset.step) step(Number(button.dataset.step));
    else if (button.matches('.viewer__thumb')) showScreen(open, thumbsOf(open).indexOf(button));
  });

  for (const dialog of document.querySelectorAll<HTMLDialogElement>('.viewer')) {
    // Also covers Escape. Moving to another project closes this one after `open` has changed.
    dialog.addEventListener('close', () => {
      if (dialog !== open) return;
      open = null;
      document.body.style.overflow = '';
      returnTo?.focus({ preventScroll: true });
    });
  }

  window.addEventListener('keydown', (event) => {
    if (!open) return;
    if (event.key === 'ArrowRight') move(open, 1);
    if (event.key === 'ArrowLeft') move(open, -1);
  });
}
