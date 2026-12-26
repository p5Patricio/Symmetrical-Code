import { useCallback, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import Button from '../ui/Button';
import FluteCanvas, { type FluteTick } from '../flute/FluteCanvas';
import { createFollower } from '../../lib/flute/follow';
import { IN_VIEW, channelProfile, ramp, releaseBorders, smooth } from '../../lib/flute/profiles';
import type { FluteFrame } from '../../lib/flute/scene';
import { setVar } from '../../lib/flute/setVar';
import { CONTACT_EMAIL, WHATSAPP_URL } from '../../data/contact';
import './ClosingSection.css';

/** The hero played backwards and mirrored: closed glass opens to leave room for the visitor. */
export default function ClosingSection({ whatsapp = WHATSAPP_URL }: { whatsapp?: string }) {
  const { t } = useTranslation();
  const ref = useRef<HTMLElement>(null);

  const [follow] = useState(() => ({ arrived: createFollower(), above: createFollower(), below: createFollower() }));

  const driver = useCallback(
    (frame: FluteFrame, { width, height, dt, still }: FluteTick) => {
      const box = ref.current?.getBoundingClientRect();
      if (!box) return;
      const view = window.innerHeight;
      const arrived = still ? 1 : follow.arrived(ramp(0.75, 0.05, box.top / view), dt);
      channelProfile(frame, { width, height, close: 1 - arrived, mirror: true });
      releaseBorders(frame, {
        height,
        above: still ? IN_VIEW : follow.above(Math.max(0, box.top), dt),
        below: still ? IN_VIEW : follow.below(Math.max(0, view - box.bottom), dt),
        mirror: true,
      });
      frame.gain = 1;
      frame.markBox = [0, 0, 1];
      setVar(ref.current, '--in', smooth(0.45, 0.95, arrived));
    },
    [follow],
  );

  return (
    <section id="contact" ref={ref} className="end">
      <FluteCanvas driver={driver} />
      <h2 className="end__title">
        <span className="end__half end__half--in">{t('closing.line_in')}</span>{' '}
        <span className="end__half end__half--out">{t('closing.line_out')}</span>
      </h2>
      <div className="end__actions">
        <Button variant="primary" size="lg" href={whatsapp} external>
          {t('closing.cta')}
        </Button>
        <p>
          {t('closing.email')}{' '}
          <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
        </p>
      </div>
    </section>
  );
}
