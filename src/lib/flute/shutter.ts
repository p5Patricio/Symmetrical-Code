/** What the glass does in one frame while one picture takes the place of another. */
export interface ShutterState {
  /** Picture on show, and the one that takes its place. The same number at rest. */
  from: number;
  to: number;
  /** 0 = only `from`, 1 = only `to`. Moves only behind closed glass. */
  mix: number;
  /** 0 = open, 1 = closed. */
  shut: number;
  /** -1..1: how far each picture has turned away from its rest. */
  turnFrom: number;
  turnTo: number;
}

/** Speed of the glass, as exponential rates per second. It shuts faster than it opens. */
const SHUT_RATE = 12.5;
const OPEN_RATE = 8.5;
const SWAP_SECONDS = 0.16;
/** From here on no column leaves a gap. */
const CLOSED = 0.95;
const OPEN = 0.02;

/**
 * Closes over the current picture, changes it and opens on the next one. The scroll only
 * says which picture is wanted: once started, the movement always finishes, so the glass
 * never stays shut because someone stopped halfway. Several requests in a row share one
 * closing. The speed never changes suddenly, not even when it turns back.
 */
export function createShutter(): (target: number, dt: number) => ShutterState {
  let shown: number | undefined;
  let next = 0;
  let mix = 0;
  let shut = 0;
  let speed = 0;
  /** Direction in which the picture on show turns. */
  let side = 1;

  return (target, dt) => {
    shown ??= target;
    if (mix === 0) next = target;
    const heading = Math.sign(next - shown);
    const goal = heading === 0 ? 0 : 1;
    if (goal && shut < OPEN) side = heading;

    // Critically damped spring, solved exactly: same path at any refresh rate.
    const rate = goal ? SHUT_RATE : OPEN_RATE;
    const gap = shut - goal;
    const pull = speed + rate * gap;
    const fade = Math.exp(-rate * dt);
    shut = Math.min(1, Math.max(0, goal + (gap + pull * dt) * fade));
    speed = (speed - rate * pull * dt) * fade;
    if (Math.abs(shut - goal) < 0.0005 && Math.abs(speed) < 0.01) {
      shut = goal;
      speed = 0;
    }

    if (goal && (mix > 0 || shut > CLOSED)) {
      mix = Math.min(1, mix + dt / SWAP_SECONDS);
      if (mix === 1) {
        shown = next;
        mix = 0;
        side = -heading;
      }
    }
    return { from: shown, to: next, mix, shut, turnFrom: side * shut, turnTo: -heading * shut };
  };
}
