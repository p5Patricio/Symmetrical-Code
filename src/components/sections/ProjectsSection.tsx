import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import Button from '../ui/Button';
import { projects } from '../../data/projects';
import { FEATURED_PROJECTS } from '../../data/featuredProjects';
import { srcSetOf } from '../../lib/projectImage';
import './ProjectsSection.css';

const STRIPS = 8;
const SIZES = '(min-width: 1024px) 58vw, 100vw';

/** Order in which strips move: from the centre outwards, both halves in step. */
const delayOf = (strip: number) => Math.abs(strip - (STRIPS - 1) / 2) - 0.5;

function Strips({ image, moving }: { image: string; moving: boolean }) {
  return (
    <div className="work__strips" data-moving={moving}>
      {Array.from({ length: STRIPS }, (_, i) => (
        <div key={i} className="work__strip">
          <img
            src={image}
            srcSet={srcSetOf(image)}
            sizes={SIZES}
            alt=""
            loading="lazy"
            decoding="async"
            style={
              {
                '--i': i,
                '--from': i < STRIPS / 2 ? '100%' : '-100%',
                '--delay': `${delayOf(i) * 55}ms`,
              } as CSSProperties
            }
          />
        </div>
      ))}
    </div>
  );
}

export default function ProjectsSection() {
  const { t, i18n } = useTranslation();
  const isEs = (i18n?.resolvedLanguage || i18n?.language || 'es').startsWith('es');
  const [shown, setShown] = useState({ current: 0, previous: 0 });
  const listRef = useRef<HTMLOListElement>(null);

  const featured = FEATURED_PROJECTS.flatMap((item) => {
    const project = projects.find((p) => p.title === item.title);
    return project ? [{ ...item, project }] : [];
  });

  // The entry crossing the middle of the screen is the one on stage.
  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const io = new IntersectionObserver(
      (entries) => {
        const hit = entries.find((entry) => entry.isIntersecting);
        if (!hit) return;
        const index = Number((hit.target as HTMLElement).dataset.index);
        setShown((state) => (state.current === index ? state : { current: index, previous: state.current }));
      },
      { rootMargin: '-55% 0px -45% 0px' },
    );
    Array.from(list.children).forEach((child) => io.observe(child));
    return () => io.disconnect();
  }, []);

  // Decode the other screenshots ahead of time so the first swap does not stutter.
  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        io.disconnect();
        FEATURED_PROJECTS.forEach(({ image }) => {
          const preload = new Image();
          preload.sizes = SIZES;
          preload.srcset = srcSetOf(image);
          preload.decode?.().catch(() => {});
        });
      },
      { rootMargin: '100% 0px' },
    );
    io.observe(list);
    return () => io.disconnect();
  }, []);

  const current = featured[shown.current];
  const previous = featured[shown.previous];

  return (
    <section id="projects" className="work">
      <div className="lp-head">
        <h2 className="lp-title">{t('projects.landing_title')}</h2>
        <p className="lp-sub">{t('projects.landing_subtitle')}</p>
      </div>

      <div className="work__grid">
        <div className="work__stage" aria-hidden="true">
          {previous && <Strips key={`p-${shown.previous}`} image={previous.image} moving={false} />}
          {current && (
            <Strips key={`c-${shown.current}`} image={current.image} moving={shown.current !== shown.previous} />
          )}
        </div>

        <ol ref={listRef} className="work__list">
          {featured.map(({ project }, i) => (
            <li key={project.title} data-index={i} className="work__item" data-active={i === shown.current}>
              <h3 className="work__name">{isEs ? project.titleEs : project.titleEn}</h3>
              <p className="work__desc">{isEs ? project.summaryEs : project.summaryEn}</p>
              <p className="work__tags">{project.tags.slice(0, 4).join(', ')}</p>
              <div className="work__links">
                {project.demoUrl && (
                  <a className="lp-link" href={project.demoUrl} target="_blank" rel="noopener noreferrer">
                    {t('projects.visit')}
                    <span className="sr-only">: {isEs ? project.titleEs : project.titleEn}</span>
                  </a>
                )}
                {project.githubUrl.trim() && (
                  <a className="lp-link" href={project.githubUrl} target="_blank" rel="noopener noreferrer">
                    {t('projects.source')}
                    <span className="sr-only">: {isEs ? project.titleEs : project.titleEn}</span>
                  </a>
                )}
              </div>
            </li>
          ))}
        </ol>
      </div>

      <div className="work__more">
        <Button variant="secondary" size="lg" to="/proyectos">
          {t('projects.view_all_count', { count: projects.length })}
        </Button>
      </div>
    </section>
  );
}
