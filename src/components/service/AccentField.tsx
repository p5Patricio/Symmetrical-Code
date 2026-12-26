import type { CSSProperties, ReactNode } from 'react';

/** Column heights of the upper edge; the lower edge is the same list turned 180°. */
const STEPS = [1, 0.94, 0.84, 0.7, 0.55, 0.42, 0.31, 0.22, 0.15, 0.09, 0.05, 0.02];

const Edge = ({ side }: { side: 'top' | 'bottom' }) => {
  const steps = side === 'top' ? STEPS : [...STEPS].reverse();
  return (
    <div className={`field__edge field__edge--${side}`} aria-hidden="true">
      {steps.map((height, i) => (
        <span key={i} style={{ '--height': `${height * 100}%` } as CSSProperties} />
      ))}
    </div>
  );
};

/** Full-bleed block of the service's colour, cut in columns like the glass. */
export default function AccentField({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <section id={id} className="field">
      <Edge side="top" />
      <div className="field__body">{children}</div>
      <Edge side="bottom" />
    </section>
  );
}
