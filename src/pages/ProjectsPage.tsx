import { useEffect, useRef, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { useTranslation } from 'react-i18next';
import Navbar from '../components/layout/Navbar';
import Footer from '../components/layout/Footer';
import ClosingSection from '../components/sections/ClosingSection';
import ProjectWall from '../components/projects/ProjectWall';
import ProjectViewer from '../components/projects/ProjectViewer';
import StripImage from '../components/projects/StripImage';
import { projects, type Project, type ProjectCategory } from '../data/projects';
import { routeSeo } from '../data/seo';
import { setVar } from '../lib/flute/setVar';
import { screensOf, thumbOf } from '../lib/projectImage';
import './ProjectsPage.css';

type Filter = 'all' | ProjectCategory;
const FILTERS: Filter[] = ['all', 'web', 'mobile', 'system', 'ai', 'game'];
const seo = routeSeo['/proyectos'];

export default function ProjectsPage() {
  const { t, i18n } = useTranslation();
  const isEs = (i18n?.resolvedLanguage || i18n?.language || 'es').startsWith('es');
  const [filter, setFilter] = useState<Filter>('all');
  const [open, setOpen] = useState<string | null>(null);
  const heroRef = useRef<HTMLElement>(null);

  const matching = projects.filter((p) => filter === 'all' || p.category === filter);
  const withScreens = matching.filter((p) => p.cover);
  const illustrated = matching.filter((p) => !p.cover);
  const ordered = [...withScreens, ...illustrated];
  const openProject = ordered.find((p) => p.title === open);

  const step = (direction: 1 | -1) => {
    const index = ordered.findIndex((p) => p.title === open);
    setOpen(ordered[(index + direction + ordered.length) % ordered.length].title);
  };

  // The columns slide back into their edges while the hero leaves the screen.
  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      setVar(heroRef.current, '--out', Math.min(1, window.scrollY / window.innerHeight));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);

  const summaryOf = (project: Project) => (isEs ? project.summaryEs : project.summaryEn);

  return (
    <>
      <Helmet>
        <title>{seo.title}</title>
        <meta name="description" content={seo.description} />
        <link rel="canonical" href={seo.canonical} />
      </Helmet>
      <a href="#main" className="skip-link">
        {t('a11y.skip')}
      </a>
      <Navbar />

      <main id="main" tabIndex={-1}>
        <header ref={heroRef} className="pj-hero">
          <ProjectWall />
          <h1 className="pj-hero__title">
            <span className="pj-hero__half pj-hero__half--in">{t('projects.page_line_in')}</span>{' '}
            <span className="pj-hero__half pj-hero__half--out">{t('projects.page_line_out')}</span>
          </h1>
          <p className="pj-hero__lead">{t('projects.page_lead', { count: projects.length })}</p>
        </header>

        <section className="pj">
          <div className="pj__filters" role="group" aria-label={t('projects.filter_aria')}>
            {FILTERS.map((key) => (
              <button
                key={key}
                type="button"
                className="pj__filter"
                aria-pressed={filter === key}
                onClick={() => setFilter(key)}
              >
                {t(`projects.category.${key}`)}{' '}
                <span className="pj__count">
                  {key === 'all' ? projects.length : projects.filter((p) => p.category === key).length}
                </span>
              </button>
            ))}
          </div>

          {withScreens.length > 0 && (
            <ul className="pj__grid">
              {withScreens.map((project, i) => (
                <li key={project.title} className="pj-card">
                  <StripImage
                    src={project.cover!}
                    alt=""
                    sizes="(min-width: 900px) 56vw, 100vw"
                    eager={i < 2}
                  />
                  <h2 className="pj-card__name">
                    <button type="button" className="pj__open" onClick={() => setOpen(project.title)}>
                      {project.title}
                    </button>
                  </h2>
                  <p className="pj-card__text">{summaryOf(project)}</p>
                  <p className="pj-card__meta">
                    {project.tags.slice(0, 3).join(', ')}
                    <span>{t('projects.screens', { count: screensOf(project).length })}</span>
                  </p>
                </li>
              ))}
            </ul>
          )}

          {illustrated.length > 0 && (
            <div className="pj-more">
              <div className="pj-more__head">
                <h2 className="lp-title">{t('projects.more_title')}</h2>
                <p className="lp-sub">{t('projects.more_note')}</p>
              </div>
              <ul>
                {illustrated.map((project) => (
                  <li key={project.title} className="pj-row">
                    <img
                      src={thumbOf(project.ogImageUrl)}
                      alt=""
                      width={640}
                      height={366}
                      loading="lazy"
                      decoding="async"
                    />
                    <h3 className="pj-row__name">
                      <button type="button" className="pj__open" onClick={() => setOpen(project.title)}>
                        {project.title}
                      </button>
                    </h3>
                    <p className="pj-row__text">{summaryOf(project)}</p>
                    <p className="pj-row__tags">{project.tags.slice(0, 3).join(', ')}</p>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>

        <ClosingSection />
      </main>
      <Footer />

      {openProject && (
        <ProjectViewer project={openProject} isEs={isEs} onStep={step} onClose={() => setOpen(null)} />
      )}
    </>
  );
}
