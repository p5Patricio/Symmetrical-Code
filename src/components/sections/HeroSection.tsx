import { useCallback, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import Button from '../ui/Button';
import FluteCanvas, { type FluteTick } from '../flute/FluteCanvas';
import HeroLockup from './HeroLockup';
import { createFollower } from '../../lib/flute/follow';
import { IN_VIEW, channelProfile, ramp, releaseBorders, smooth } from '../../lib/flute/profiles';
import type { FluteFrame } from '../../lib/flute/scene';
import { setVar } from '../../lib/flute/setVar';
import { WHATSAPP_URL } from '../../data/contact';
import './HeroSection.css';

/** Same file as brand/logo-mark.svg. */
const LOGO_SVG = '/favicon.svg';

/**
 * The studio's name taken literally: the whole composition is identical after a 180°
 * turn. Glass hangs on one side and rises on the other; the two halves of the headline
 * sit in the space left between them. Scrolling closes the glass, the light behind it
 * resolves into the logo, and the logo lets out the name: CODE opens until it measures
 * exactly the same as SYMMETRICAL.
 */
export default function HeroSection() {
  const { t } = useTranslation();
  const sectionRef = useRef<HTMLElement>(null);
  const markRef = useRef<HTMLImageElement>(null);
  const [follow] = useState(createFollower);

  const driver = useCallback(
    (frame: FluteFrame, tick: FluteTick) => {
      const section = sectionRef.current;
      const mark = markRef.current;
      if (!section || !mark) return;
      const { width, height, still } = tick;
      const travel = section.offsetHeight - height;
      const scrolled = still || travel < 1 ? 0 : ramp(0, travel, -section.getBoundingClientRect().top);
      const progress = still ? 0 : follow(scrolled, tick.dt);

      channelProfile(frame, {
        width,
        height,
        close: ramp(0.04, 0.42, progress),
        enter: still ? 1 : Math.min(1, tick.age / 1.5),
      });
      releaseBorders(frame, { height, below: still ? IN_VIEW : 0 });
      frame.mark = smooth(0.34, 0.62, progress);
      frame.flat = smooth(0.42, 0.66, progress);
      frame.gain = 1;
      // The light forms the logo exactly where the page will lay the real SVG.
      frame.markBox = [
        mark.offsetLeft + mark.offsetWidth / 2,
        mark.offsetTop + mark.offsetHeight / 2,
        Math.min(mark.offsetWidth, mark.offsetHeight),
      ];
      setVar(section, '--out', smooth(0.02, 0.19, progress));
      setVar(section, '--mark', smooth(0.645, 0.665, progress));
      setVar(section, '--name', ramp(0.6, 0.8, progress));
      setVar(section, '--open', smooth(0.7, 0.92, progress));
    },
    [follow],
  );

  return (
    <section id="home" ref={sectionRef} className="hero">
      <div className="hero__stage">
        <FluteCanvas driver={driver} markSrc={LOGO_SVG} />

        <h1 className="hero__title">
          <span className="hero__half hero__half--in">{t('hero.line_in')}</span>{' '}
          <span className="hero__half hero__half--out">{t('hero.line_out')}</span>
        </h1>

        <p className="hero__lead">{t('hero.lead')}</p>

        <div className="hero__actions">
          <Button variant="primary" size="lg" href={WHATSAPP_URL} external>
            {t('hero.cta_primary')}
          </Button>
          <Button
            variant="secondary"
            size="lg"
            onClick={() => document.getElementById('projects')?.scrollIntoView({ behavior: 'smooth' })}
          >
            {t('hero.cta_projects')}
          </Button>
        </div>

        <HeroLockup logo={LOGO_SVG} markRef={markRef} />
      </div>
    </section>
  );
}
