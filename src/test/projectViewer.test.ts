import { fireEvent, screen, within } from '@testing-library/dom';
import { projects } from '../data/projects';
import { screensOf } from '../lib/projectImage';
import { startProjectViewer } from '../scripts/projectViewer';
import ProjectsView from '../views/ProjectsView.astro';
import { htmlOf } from './render';

const travel = projects.find((p) => p.title === 'TravelApp')!;
const openers = () => Array.from(page.querySelectorAll<HTMLElement>('.pj__open'));
const dialog = () => within(screen.getByRole('dialog'));
const press = (name: string) => fireEvent.click(dialog().getByRole('button', { name }));
const title = () => dialog().getByRole('heading').textContent;
const image = () => screen.getByRole('dialog').querySelector('.viewer__image')!;
let page: HTMLElement;

describe('project viewer', () => {
  // One page for the whole file: the script listens on the document, like in the browser.
  beforeAll(async () => {
    // jsdom has the element but not its methods.
    HTMLDialogElement.prototype.showModal = function () {
      this.open = true;
    };
    // Like the browser, it tells about the closing a moment later.
    HTMLDialogElement.prototype.close = function () {
      this.open = false;
      queueMicrotask(() => this.dispatchEvent(new Event('close')));
    };
    page = document.createElement('div');
    page.innerHTML = await htmlOf(ProjectsView, { lang: 'es' });
    document.body.append(page);
    startProjectViewer(openers);
  });
  beforeEach(() => {
    document.body.append(page); // the shared setup empties the body after each test
    const opener = screen.getByRole('button', { name: 'TravelApp' });
    opener.focus();
    fireEvent.click(opener);
  });
  afterEach(() => {
    document.body.append(page);
    if (screen.queryByRole('dialog')) press('Cerrar proyecto');
  });

  it('opens the project, locks the page, and closing gives everything back', async () => {
    expect(title()).toBe('TravelApp');
    expect(document.body.style.overflow).toBe('hidden');
    press('Cerrar proyecto');
    await Promise.resolve();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.body.style.overflow).toBe('');
    expect(screen.getByRole('button', { name: 'TravelApp' })).toHaveFocus();
  });

  it('steps through the projects on the page, keeping it locked', async () => {
    const names = openers().map((el) => el.textContent!.trim());
    const at = names.indexOf('TravelApp');
    press('Proyecto siguiente');
    expect(title()).toBe(names[at + 1]);
    press('Proyecto anterior');
    press('Proyecto anterior');
    expect(title()).toBe(names[(at - 1 + names.length) % names.length]);
    await Promise.resolve();
    expect(document.body.style.overflow).toBe('hidden');
  });

  it('stays usable when a filter leaves only this project', async () => {
    const others = openers().filter((el) => el.textContent!.trim() !== 'TravelApp');
    others.forEach((el) => el.classList.remove('pj__open'));
    press('Proyecto siguiente');
    await Promise.resolve();
    others.forEach((el) => el.classList.add('pj__open'));
    expect(title()).toBe('TravelApp');
    expect(document.body.style.overflow).toBe('hidden');
    press('Cerrar proyecto');
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('shows every screen with its buttons, its thumbnails and the arrow keys', () => {
    const screens = screensOf(travel);
    expect(image()).toHaveAttribute('src', screens[0]);
    press('Pantalla siguiente');
    expect(image()).toHaveAttribute('src', screens[1]);
    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    expect(image()).toHaveAttribute('src', screens.at(-1));
    expect(image().getAttribute('alt')).toContain(`${screens.length}`);
    press('Cerrar proyecto');
    fireEvent.click(screen.getByRole('button', { name: 'TravelApp' }));
    expect(image()).toHaveAttribute('src', screens[0]);
  });

  it('downloads nothing before opening and never links to an empty address', () => {
    for (const el of page.querySelectorAll('dialog img')) expect(el).toHaveAttribute('loading', 'lazy');
    for (const el of page.querySelectorAll('dialog a')) expect(el.getAttribute('href')).toMatch(/^https:\/\/\S+$/);
  });
});
