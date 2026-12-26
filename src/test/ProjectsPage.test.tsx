import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { HelmetProvider } from 'react-helmet-async';
import { MemoryRouter } from 'react-router-dom';
import ProjectsPage from '../pages/ProjectsPage';
import { projects } from '../data/projects';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
    i18n: { language: 'es' },
  }),
}));

const show = () =>
  render(
    <HelmetProvider>
      <MemoryRouter>
        <ProjectsPage />
      </MemoryRouter>
    </HelmetProvider>,
  );

const nameButtons = (container: HTMLElement) =>
  Array.from(container.querySelectorAll('.pj__open')).map((el) => el.textContent);

describe('ProjectsPage', () => {
  beforeAll(() => {
    // jsdom has the element but not its methods.
    HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
      this.open = true;
    };
    HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
      this.open = false;
    };
  });
  afterEach(cleanup);

  it('is a real page: one h1, a main landmark and every project', () => {
    const { container } = show();
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getByRole('main')).toBeInTheDocument();
    expect(nameButtons(container).sort()).toEqual(projects.map((p) => p.title).sort());
  });

  it('percent-encodes srcset paths with spaces and loads only the first row eagerly', () => {
    const { container } = show();
    const images = Array.from(container.querySelectorAll('.strips img'));
    expect(images.map((el) => el.getAttribute('loading')).slice(0, 3)).toEqual(['eager', 'eager', 'lazy']);
    for (const image of images) expect(image.getAttribute('srcset')).toMatch(/^\S+ 640w, \S+ 1600w$/);
  });

  it('filters by category', () => {
    const { container } = show();
    const button = screen.getByRole('button', { name: /projects\.category\.ai/ });
    fireEvent.click(button);
    expect(button).toHaveAttribute('aria-pressed', 'true');
    expect(nameButtons(container).sort()).toEqual(
      projects
        .filter((p) => p.category === 'ai')
        .map((p) => p.title)
        .sort(),
    );
  });

  it('opens a project, steps to the next one, releases the page and closes', () => {
    show();
    const opener = screen.getByRole('button', { name: 'TravelApp' });
    opener.focus();
    fireEvent.click(opener);
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByRole('heading', { name: 'TravelApp' })).toBeInTheDocument();
    expect(document.body.style.overflow).toBe('hidden');

    fireEvent.click(within(dialog).getByRole('button', { name: 'projects.next_project' }));
    expect(within(screen.getByRole('dialog')).queryByRole('heading', { name: 'TravelApp' })).toBeNull();

    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'projects.viewer_close' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.body.style.overflow).toBe('');
    expect(opener).toHaveFocus();
  });

  it('never links to an empty address', () => {
    for (const project of projects) {
      expect(project.githubUrl, project.title).toMatch(/^$|^https:\/\/\S+$/);
      if (project.cover) expect(project.galleryImages, project.title).toContain(project.cover);
    }
  });
});
