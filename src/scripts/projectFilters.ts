/**
 * Leaves only the projects of the chosen type in each list. The rest leave the document
 * instead of hiding, because the grid lays its cards out by position.
 */
export function startProjectFilters(section: HTMLElement): void {
  const buttons = Array.from(section.querySelectorAll<HTMLButtonElement>('[data-filter]'));
  const lists = Array.from(section.querySelectorAll<HTMLElement>('[data-list]')).map((list) => ({
    list,
    block: list.closest<HTMLElement>('[data-block]')!,
    items: Array.from(list.children) as HTMLElement[],
  }));

  for (const button of buttons) {
    button.addEventListener('click', () => {
      const { filter } = button.dataset;
      for (const other of buttons) other.setAttribute('aria-pressed', String(other === button));
      for (const { list, block, items } of lists) {
        const shown = items.filter((item) => filter === 'all' || item.dataset.category === filter);
        list.replaceChildren(...shown);
        block.hidden = shown.length === 0;
      }
    });
  }
}
