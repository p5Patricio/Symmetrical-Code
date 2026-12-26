import { fireEvent, screen } from '@testing-library/dom';
import ProjectsSection from '../components/sections/ProjectsSection.astro';
import { FEATURED_PROJECTS } from '../data/featuredProjects';
import { projects } from '../data/projects';
import { startProjectFilters } from '../scripts/projectFilters';
import { startProjectsStage } from '../scripts/projectsStage';
import ProjectsView from '../views/ProjectsView.astro';
import { render } from './render';

const names = () => Array.from(document.querySelectorAll('.pj__open')).map((el) => el.textContent?.trim());

describe('projects page', () => {
  beforeEach(async () => {
    await render(ProjectsView, { lang: 'es' });
    startProjectFilters(document.querySelector<HTMLElement>('.pj')!);
  });

  it('shows every project', () => {
    expect(names().sort()).toEqual(projects.map((p) => p.title).sort());
  });

  it('percent-encodes srcset paths with spaces and loads only the first row eagerly', () => {
    const images = Array.from(document.querySelectorAll('.strips img'));
    expect(images.map((el) => el.getAttribute('loading')).slice(0, 3)).toEqual(['eager', 'eager', 'lazy']);
    for (const image of images) expect(image.getAttribute('srcset')).toMatch(/^\S+ 640w, \S+ 1600w$/);
  });

  it('filters by type, hides the empty list and brings everything back in order', () => {
    const all = names();
    for (const category of ['ai', 'mobile', 'game'] as const) {
      const button = document.querySelector<HTMLElement>(`[data-filter="${category}"]`)!;
      fireEvent.click(button);
      const expected = projects.filter((p) => p.category === category);
      expect(button).toHaveAttribute('aria-pressed', 'true');
      expect(names().sort()).toEqual(expected.map((p) => p.title).sort());
      const [covers, more] = document.querySelectorAll<HTMLElement>('[data-block]');
      expect(covers.hidden).toBe(!expected.some((p) => p.cover));
      expect(more.hidden).toBe(!expected.some((p) => !p.cover));
    }
    fireEvent.click(document.querySelector('[data-filter="all"]')!);
    expect(names()).toEqual(all);
  });
});

describe('landing projects', () => {
  it('shows every featured project and puts on stage the one in the middle of the screen', async () => {
    const report: ((entries: object[]) => void)[] = [];
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        constructor(callback: (entries: object[]) => void) {
          report.push(callback);
        }
        observe() {}
        disconnect() {}
      },
    );
    await render(ProjectsSection, { lang: 'es' });
    const items = screen.getAllByRole('listitem');
    expect(items).toHaveLength(FEATURED_PROJECTS.length);
    startProjectsStage(document.querySelector<HTMLElement>('.work')!);
    report[0]([{ isIntersecting: true, target: items[2] }]);
    expect(items.map((el) => el.dataset.active)).toEqual(items.map((_, i) => String(i === 2)));
    const [previous, next] = document.querySelectorAll('.work__strips');
    expect(previous.querySelector('img')).toHaveAttribute('src', FEATURED_PROJECTS[0].image);
    for (const image of next.querySelectorAll('img')) expect(image).toHaveAttribute('src', FEATURED_PROJECTS[2].image);
    vi.unstubAllGlobals();
  });

  it('only uses images that belong to the project gallery', () => {
    for (const { title, image } of FEATURED_PROJECTS) {
      expect(projects.find((p) => p.title === title)?.galleryImages).toContain(image);
    }
  });
});
