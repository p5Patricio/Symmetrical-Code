import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import '../i18n';
import ProjectsSection from '../components/sections/ProjectsSection';
import { FEATURED_PROJECTS } from '../data/featuredProjects';
import { projects } from '../data/projects';

beforeAll(() => {
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      observe() {}
      disconnect() {}
    },
  );
});

describe('ProjectsSection', () => {
  it('shows every featured project, so each title must exist in projects.ts', () => {
    render(<ProjectsSection />, { wrapper: MemoryRouter });
    expect(screen.getAllByRole('listitem')).toHaveLength(FEATURED_PROJECTS.length);
  });

  it('only uses images that belong to the project gallery', () => {
    for (const { title, image } of FEATURED_PROJECTS) {
      expect(projects.find((p) => p.title === title)?.galleryImages).toContain(image);
    }
  });
});
