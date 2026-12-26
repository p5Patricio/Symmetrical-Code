/** Share of the remaining distance covered per second, as an exponential rate. */
const RATE = 10;

/**
 * Glides toward a moving target at the same speed on any refresh rate, so a scroll that
 * arrives in steps still reaches the glass as one continuous movement.
 */
export function createFollower(): (target: number, dt: number) => number {
  let value: number | undefined;
  return (target, dt) => {
    value ??= target;
    value += (target - value) * (1 - Math.exp(-dt * RATE));
    if (Math.abs(target - value) < 0.0005) value = target;
    return value;
  };
}
