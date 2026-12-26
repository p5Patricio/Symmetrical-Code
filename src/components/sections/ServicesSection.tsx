import { useCallback, useMemo, useRef, useState, type CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import FluteCanvas, { type FluteTick } from '../flute/FluteCanvas';
import { getLenis } from '../layout/SmoothScroll';
import { getServiceFlower } from '../../data/flowers';
import { servicesData } from '../../data/services';
import { blendTones, tonesOf } from '../../lib/flute/accent';
import { createFollower } from '../../lib/flute/follow';
import { IN_VIEW, ramp, releaseBorders, shutterProfile, smooth } from '../../lib/flute/profiles';
import type { FluteFrame } from '../../lib/flute/scene';
import { createShutter } from '../../lib/flute/shutter';
import { useMediaQuery } from '../../lib/useMediaQuery';
import './ServicesSection.css';

interface ServiceItem {
  slug?: string;
  short?: string;
  title: string;
  description: string;
}

/** The stylesheet pins the stage with this same query and widens it at this same width. */
const PINNED = '(scripting: enabled) and (prefers-reduced-motion: no-preference) and (min-height: 500px)';
const WIDE = 900;
/** Share of a service the scroll has to go past its border before the stage changes. */
const SLACK = 0.04;
/** How far the glass leans in when the scroll gets near the next service. */
const LEAN = 0.3;

/**
 * A pinned stage with one flower per service. All six names stay in sight; the scroll
 * chooses one, and the glass closes over its flower and opens on the next. The flower
 * stands on the axis of the glass, so the picture looks the same turned 180° around it.
 * With reduced motion, or on very short screens, the same list is shown unpinned.
 */
export default function ServicesSection() {
  const { t } = useTranslation();
  const raw = t('services.items', { returnObjects: true });
  const services = (Array.isArray(raw) ? (raw as ServiceItem[]) : []).flatMap((item, i) => {
    const data = servicesData.find((entry) => entry.slug === (item.slug ?? servicesData[i]?.slug));
    return data ? [{ ...item, data, flower: getServiceFlower(data.slug) }] : [];
  });
  const count = services.length;
  const pinned = useMediaQuery(PINNED);

  const trackRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const activeRef = useRef(0);
  const [active, setActive] = useState(0);
  const [motion] = useState(() => ({ shutter: createShutter(), above: createFollower(), below: createFollower() }));
  const tones = useMemo(() => servicesData.map((entry) => tonesOf(entry.accentColor, entry.accentColorLight)), []);

  const driver = useCallback(
    (frame: FluteFrame, { width, height, dt }: FluteTick) => {
      const track = trackRef.current;
      const flower = track?.querySelector<HTMLElement>('.svc__flower');
      if (!track || !flower) return;
      const box = track.getBoundingClientRect();
      const view = window.innerHeight;
      const wide = window.innerWidth >= WIDE;

      const at = ramp(0, box.height - view, -box.top) * count;
      if (at > activeRef.current + 1 + SLACK || at < activeRef.current - SLACK) {
        activeRef.current = Math.min(count - 1, Math.floor(at));
        setActive(activeRef.current);
      }

      const inside = at - activeRef.current;
      const hasNeighbour = inside < 0.5 ? activeRef.current > 0 : activeRef.current < count - 1;
      const lean = hasNeighbour ? LEAN * smooth(0.15, 0.5, Math.abs(inside - 0.5)) : 0;
      const { from, to, mix, shut, turnFrom, turnTo } = motion.shutter(activeRef.current, dt);

      const size = flower.offsetWidth;
      const x = flower.offsetLeft + size / 2;
      const y = flower.offsetTop + size / 2;
      const columns = wide ? 12 : 6;
      shutterProfile(frame, {
        width,
        height,
        columns,
        first: wide ? 5 : 0,
        x,
        y,
        size,
        shut: shut + (1 - shut) * lean,
        enter: smooth(0, 1, ramp(view * 0.9, view * 0.05, box.top)),
      });
      releaseBorders(frame, {
        height,
        above: motion.above(Math.max(0, box.top), dt),
        below: wide ? motion.below(Math.max(0, view - box.bottom), dt) : IN_VIEW,
        mirror: true,
      });

      const picture = (index: number, turn: number, opacity: number) => ({
        index,
        x,
        y,
        size: size * (1 - 0.14 * shut),
        turn: turn * 0.5 + (inside - 0.5) * 0.12,
        opacity,
      });
      frame.gain = 1;
      frame.pictures = [picture(from, turnFrom, 1 - mix), picture(to, turnTo, mix)];
      // The outermost columns keep the blue of the brand on both sides of the flower.
      frame.accent = {
        ...blendTones(tones[from], tones[to], mix),
        box: [x, y, size * 0.95],
        reach: (width / columns) * (wide ? 2.6 : 3),
      };
    },
    [count, motion, tones],
  );

  const show = (index: number, instant = false) => {
    const box = trackRef.current?.getBoundingClientRect();
    if (!box) return;
    const top = box.top + window.scrollY + ((index + 0.5) / count) * (box.height - window.innerHeight);
    const lenis = getLenis();
    if (lenis) lenis.scrollTo(top, { immediate: instant });
    else window.scrollTo({ top, behavior: instant ? 'instant' : 'smooth' });
  };

  return (
    <section id="services" className="svc">
      <div className="svc__head">
        <h2 className="lp-title">{t('services.title')}</h2>
        <p className="lp-sub">{t('services.subtitle')}</p>
      </div>

      <div ref={trackRef} className="svc__track">
        <div className="svc__stage">
          {pinned && <FluteCanvas driver={driver} pictures={listRef} className="svc__glass" />}
          <ul ref={listRef} className="svc__list">
            {services.map(({ data, flower, ...item }, i) => {
              const name = item.short ?? item.title;
              const style = { '--i': i, '--a-dark': data.accentColor, '--a-light': data.accentColorLight };
              return (
                <li
                  key={data.slug}
                  className="svc__item"
                  data-active={i === active || undefined}
                  style={style as CSSProperties}
                >
                  {flower && (
                    <img
                      className="svc__flower"
                      src={`${flower.still}.webp`}
                      srcSet={`${flower.still}-640w.webp 640w, ${flower.still}.webp 900w`}
                      sizes="(min-width: 900px) 40vw, 50vw"
                      width={900}
                      height={900}
                      alt=""
                      loading="lazy"
                      decoding="async"
                    />
                  )}
                  <h3 className="svc__name">
                    {pinned ? (
                      <button type="button" className="svc__pick" aria-current={i === active} onClick={() => show(i)}>
                        {name}
                      </button>
                    ) : (
                      name
                    )}
                  </h3>
                  <div className="svc__text">
                    <p className="svc__desc">{item.description}</p>
                    <Link
                      className="lp-link svc__link"
                      to={`/servicios/${data.slug}`}
                      onFocus={() => pinned && i !== active && show(i, true)}
                    >
                      {t('services.view_detail')}
                      <span className="sr-only">: {item.title}</span>
                    </Link>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}
