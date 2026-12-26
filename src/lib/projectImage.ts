import type { Project } from '../data/projects';

/** scripts/optimize-images.mjs writes a `-640w.webp` next to every project image. */
export const thumbOf = (src: string) => src.replace(/\.webp$/i, '-640w.webp');

/** srcset is split on spaces, so paths like "Rey Asesino" must be percent-encoded. */
export const srcSetOf = (src: string) =>
  /\.webp$/i.test(src) ? `${encodeURI(thumbOf(src))} 640w, ${encodeURI(src)} 1600w` : undefined;

/** Real screenshots with the cover first; the illustrated banner when there are none. */
export const screensOf = (project: Project): string[] => {
  if (!project.cover) return [project.ogImageUrl];
  const rest = (project.galleryImages ?? []).filter((src) => src !== project.ogImageUrl && src !== project.cover);
  return [project.cover, ...rest];
};
