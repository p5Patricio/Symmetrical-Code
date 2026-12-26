/**
 * The project crossing the middle of the screen is the one on stage: its picture slides in,
 * cut in strips, over the previous one.
 */
export function startProjectsStage(section: HTMLElement): void {
  const stage = section.querySelector<HTMLElement>('.work__stage')!;
  const list = section.querySelector<HTMLElement>('.work__list')!;
  const items = Array.from(list.children) as HTMLElement[];
  let shown = 0;

  const show = (index: number) => {
    if (index === shown) return;
    shown = index;
    items.forEach((item, i) => {
      item.dataset.active = String(i === index);
    });
    const previous = stage.lastElementChild as HTMLElement;
    const next = previous.cloneNode(true) as HTMLElement;
    for (const image of next.querySelectorAll('img')) {
      image.srcset = items[index].dataset.srcset ?? '';
      image.src = items[index].dataset.image ?? '';
    }
    previous.dataset.moving = 'false';
    next.dataset.moving = 'true';
    stage.replaceChildren(previous, next);
  };

  const middle = new IntersectionObserver(
    (entries) => {
      const hit = entries.find((entry) => entry.isIntersecting);
      if (hit) show(items.indexOf(hit.target as HTMLElement));
    },
    { rootMargin: '-55% 0px -45% 0px' },
  );
  items.forEach((item) => middle.observe(item));

  // Decode the other screenshots ahead of time so the first change does not stutter.
  const near = new IntersectionObserver(
    (entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      near.disconnect();
      const { sizes } = stage.querySelector('img')!;
      for (const { dataset } of items) {
        const preload = new Image();
        preload.sizes = sizes;
        preload.srcset = dataset.srcset ?? '';
        preload.decode?.().catch(() => {});
      }
    },
    { rootMargin: '100% 0px' },
  );
  near.observe(list);
}
