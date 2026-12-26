import { useCallback, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import Button from '../ui/Button';
import FluteCanvas, { type FluteTick } from '../flute/FluteCanvas';
import { flowerSrcSet, type Flower } from '../../data/flowers';
import { tonesOf } from '../../lib/flute/accent';
import { createFollower } from '../../lib/flute/follow';
import { BLOOM, IN_VIEW, bloomProfile, releaseBorders, smooth } from '../../lib/flute/profiles';
import type { FluteFrame } from '../../lib/flute/scene';

interface ServiceHeroProps {
  title: string;
  lead: string;
  statement: string;
  whatsapp: string;
  flower: Flower;
  flowerAlt: string;
  accent: string;
  accentDeep: string;
}

/**
 * The flower grows and pushes the glass aside as the page scrolls, and lends its colour
 * to the columns around it. The text scrolls over the pinned scene.
 */
export default function ServiceHero(props: ServiceHeroProps) {
  const { title, lead, statement, whatsapp, flower, flowerAlt, accent, accentDeep } = props;
  const { t } = useTranslation();
  const ref = useRef<HTMLElement>(null);
  const [follow] = useState(() => ({ open: createFollower(), below: createFollower() }));

  const progress = useCallback(() => {
    const hero = ref.current;
    const travel = hero ? hero.offsetHeight - window.innerHeight : 0;
    if (!hero || travel < 1) return 0;
    return Math.min(1, Math.max(0, -hero.getBoundingClientRect().top / travel));
  }, []);

  const driver = useCallback(
    (frame: FluteFrame, tick: FluteTick) => {
      const { width, height, dt, still } = tick;
      const under = window.innerHeight - (ref.current?.getBoundingClientRect().bottom ?? 0);
      const spot = width < BLOOM.breakpoint ? BLOOM.narrow : BLOOM.wide;
      bloomProfile(frame, {
        width,
        height,
        open: still ? 0.6 : smooth(0, 1, follow.open(progress(), dt)),
        enter: still ? 1 : Math.min(1, tick.age / 1.5),
      });
      releaseBorders(frame, {
        height,
        below: still ? IN_VIEW : follow.below(Math.max(0, under), dt),
        mirror: true,
      });
      frame.gain = 1;
      frame.accent = {
        ...tonesOf(accent, accentDeep),
        box: [width * spot.x, height * spot.y, Math.max(width * 0.3, height * 0.62)],
      };
    },
    [accent, accentDeep, follow, progress],
  );

  return (
    <header ref={ref} className="sv-hero">
      <div className="sv-hero__stage">
        <FluteCanvas driver={driver} />
        <img
          className="sv-hero__flower"
          src={`${flower.still}.webp`}
          srcSet={flowerSrcSet(flower)}
          sizes="(min-width: 1024px) min(44vw, 82vh), min(76vw, 44vh)"
          alt={flowerAlt}
          width={1024}
          height={1024}
          decoding="async"
          {...{ fetchpriority: 'high' }}
        />
      </div>
      <div className="sv-hero__text">
        <div className="sv-hero__intro">
          <h1 className="sv-hero__title">{title}</h1>
          <p className="sv-hero__lead">{lead}</p>
          <div className="sv-hero__actions">
            <Button variant="primary" size="lg" href={whatsapp} external>
              {t('serviceDetail.cta_whatsapp')}
            </Button>
            <Button variant="secondary" size="lg" href="#deliverables">
              {t('serviceDetail.cta_deliverables')}
            </Button>
          </div>
        </div>
        <p className="sv-hero__statement">{statement}</p>
      </div>
    </header>
  );
}
