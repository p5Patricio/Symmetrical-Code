const DISMISSED_KEY = 'whatsapp_tooltip_dismissed';
const HINT_DELAY_MS = 2000;

const wasDismissed = () => {
  try {
    return sessionStorage.getItem(DISMISSED_KEY) === 'true';
  } catch {
    return false;
  }
};

/** Floating WhatsApp button: hides over the footer and shows its hint once, away from heroes. */
export function startChatWidget(widget: HTMLElement): void {
  const link = widget.querySelector('a')!;
  let dismissed = wasDismissed();
  let hinted = false;
  let hovered = false;
  let waiting = !dismissed;

  const render = () => {
    widget.dataset.open = String(!dismissed && (hinted || hovered));
  };

  const update = () => {
    const footer = document.querySelector('footer');
    widget.dataset.hidden = String(Boolean(footer && footer.getBoundingClientRect().top < window.innerHeight));
    if (!waiting) return;
    // Heroes fill the screen and offer WhatsApp themselves; the hint waits until they leave.
    const hero = document.querySelector('.hero, .sv-hero');
    if (hero && hero.getBoundingClientRect().bottom > window.innerHeight * 0.3) return;
    waiting = false;
    window.setTimeout(() => {
      hinted = true;
      render();
    }, HINT_DELAY_MS);
  };

  widget.querySelector('button')!.addEventListener('click', () => {
    dismissed = true;
    render();
    try {
      sessionStorage.setItem(DISMISSED_KEY, 'true');
    } catch {
      // Storage unavailable: it stays closed on this page.
    }
  });
  link.addEventListener('mouseenter', () => {
    hovered = true;
    render();
  });
  link.addEventListener('mouseleave', () => {
    hovered = false;
    render();
  });
  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update, { passive: true });
  update();
}
