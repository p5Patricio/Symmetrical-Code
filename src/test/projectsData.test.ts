import { describe, expect, it } from 'vitest';
import { FEATURED_PROJECTS } from '../data/featuredProjects';
import { projects } from '../data/projects';

// Lazy glob: only the file names are used, nothing is loaded.
const files = new Set(Object.keys(import.meta.glob('/public/proyectos/**/*.webp', { query: '?url' })));
const inPublic = (path: string) => files.has(`/public${path}`);

describe('project data', () => {
  it.each(projects.map((project) => [project.title, project] as const))(
    '%s only references images that exist, with their 640px version',
    (_title, project) => {
      const images = [project.ogImageUrl, project.cover, ...(project.galleryImages ?? [])].filter(
        (path): path is string => Boolean(path),
      );
      const missing = images
        .flatMap((path) => [path, path.replace(/\.webp$/, '-640w.webp')])
        .filter((path) => !inPublic(path));
      expect(missing).toEqual([]);
    },
  );

  it('features only listed projects', () => {
    const titles = projects.map((project) => project.title);
    for (const featured of FEATURED_PROJECTS) {
      expect(titles).toContain(featured.title);
      expect(inPublic(featured.image)).toBe(true);
    }
  });
});
