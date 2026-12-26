import type { CSSProperties, Ref } from 'react';
import { CODE, SYMMETRICAL, WORDMARK_CAP, WORDMARK_WIDTH, type WordmarkLetter } from '../../data/wordmark';

/** Round letters reach a little past the cap height and the baseline. */
const OVERSHOOT = 2;

const Row = ({ letters, side }: { letters: WordmarkLetter[]; side: 'top' | 'bottom' }) => (
  <svg
    className={`lockup__row lockup__row--${side}`}
    viewBox={`${-WORDMARK_WIDTH / 2} ${-OVERSHOOT} ${WORDMARK_WIDTH} ${WORDMARK_CAP + 2 * OVERSHOOT}`}
  >
    {letters.map(({ d, order, closed }, i) => (
      <path key={i} d={d} style={{ '--order': order, '--closed': closed } as CSSProperties} />
    ))}
  </svg>
);

/**
 * Logo and name on one axis: it runs through the T, the logo and the gap between O and D.
 * Both words measure the same, and both come out of the logo in opposite directions.
 */
export default function HeroLockup({ logo, markRef }: { logo: string; markRef: Ref<HTMLImageElement> }) {
  return (
    <div className="lockup" aria-hidden="true">
      <Row letters={SYMMETRICAL} side="top" />
      <img ref={markRef} className="hero__mark" src={logo} alt="" width={512} height={512} />
      <Row letters={CODE} side="bottom" />
    </div>
  );
}
