import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import IconX from '~icons/lucide/x';
import IconLeft from '~icons/lucide/chevron-left';
import IconRight from '~icons/lucide/chevron-right';
import Button from '../ui/Button';
import type { Project } from '../../data/projects';
import { screensOf, srcSetOf, thumbOf } from '../../lib/projectImage';

interface ProjectViewerProps {
  project: Project;
  isEs: boolean;
  onStep: (direction: 1 | -1) => void;
  onClose: () => void;
}

/** Full-screen view of one project. The native dialog handles focus, Escape and the backdrop. */
export default function ProjectViewer({ project, isEs, onStep, onClose }: ProjectViewerProps) {
  const { t } = useTranslation();
  const ref = useRef<HTMLDialogElement>(null);
  const [screen, setScreen] = useState(0);
  const screens = screensOf(project);
  const { title } = project;

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    const opener = document.activeElement;
    dialog.showModal?.();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden'; // SmoothScroll pauses while the page is locked.
    return () => {
      document.body.style.overflow = overflow;
      dialog.close?.();
      if (opener instanceof HTMLElement) opener.focus({ preventScroll: true });
    };
  }, []);

  const move = useCallback(
    (by: 1 | -1) => setScreen((current) => (current + by + screens.length) % screens.length),
    [screens.length],
  );

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'ArrowRight') move(1);
      if (event.key === 'ArrowLeft') move(-1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [move]);

  const step = (direction: 1 | -1) => {
    setScreen(0);
    onStep(direction);
  };

  return (
    <dialog
      ref={ref}
      className="viewer"
      aria-labelledby="viewer-title"
      data-lenis-prevent
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <Button variant="icon" className="viewer__close" onClick={onClose} aria-label={t('projects.viewer_close')}>
        <IconX width={18} height={18} />
      </Button>

      <div className="viewer__stage">
        <img
          key={screens[screen]}
          className="viewer__image"
          src={screens[screen]}
          srcSet={srcSetOf(screens[screen])}
          sizes="(min-width: 1024px) 70vw, 100vw"
          alt={
            project.cover
              ? t('projects.screen_alt', { title, n: screen + 1, total: screens.length })
              : t('projects.art_alt', { title })
          }
          decoding="async"
        />
        {screens.length > 1 && (
          <div className="viewer__screens">
            <Button variant="icon" onClick={() => move(-1)} aria-label={t('projects.prev_screen')}>
              <IconLeft width={18} height={18} />
            </Button>
            <div className="viewer__thumbs">
              {screens.map((src, i) => (
                <button
                  key={src}
                  type="button"
                  className="viewer__thumb"
                  aria-label={t('projects.screen_alt', { title, n: i + 1, total: screens.length })}
                  aria-current={i === screen}
                  onClick={() => setScreen(i)}
                >
                  <img src={thumbOf(src)} alt="" loading="lazy" decoding="async" />
                </button>
              ))}
            </div>
            <Button variant="icon" onClick={() => move(1)} aria-label={t('projects.next_screen')}>
              <IconRight width={18} height={18} />
            </Button>
          </div>
        )}
      </div>

      <div className="viewer__info">
        <h2 id="viewer-title" className="viewer__title">
          {title}
        </h2>
        <p className="viewer__text">{isEs ? project.descriptionEs : project.descriptionEn}</p>
        <p className="viewer__tags">{project.tags.join(', ')}</p>
        <div className="viewer__links">
          {project.demoUrl && (
            <a className="lp-link" href={project.demoUrl} target="_blank" rel="noopener noreferrer">
              {t('projects.visit')}
            </a>
          )}
          {project.githubUrl && (
            <a className="lp-link" href={project.githubUrl} target="_blank" rel="noopener noreferrer">
              {t('projects.source')}
            </a>
          )}
          {project.backendUrl && (
            <a className="lp-link" href={project.backendUrl} target="_blank" rel="noopener noreferrer">
              {t('projects.source_backend')}
            </a>
          )}
        </div>
        <div className="viewer__step">
          <Button variant="secondary" size="sm" onClick={() => step(-1)}>
            {t('projects.prev_project')}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => step(1)}>
            {t('projects.next_project')}
          </Button>
        </div>
      </div>
    </dialog>
  );
}
