import type { FluteAccent, Rgb } from './scene';

export type Tones = Pick<FluteAccent, 'vivid' | 'deep'>;

const rgb = (hex: string) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255) as Rgb;
const blend = (a: Rgb, b: Rgb, amount: number) => a.map((v, i) => v + (b[i] - v) * amount) as Rgb;

/** Tint of the glass for a service: its colour, and a darker one for the light theme. */
export const tonesOf = (accent: string, accentDeep: string): Tones => ({
  vivid: rgb(accent),
  deep: blend(rgb(accent), rgb(accentDeep), 0.5),
});

export const blendTones = (a: Tones, b: Tones, amount: number): Tones => ({
  vivid: blend(a.vivid, b.vivid, amount),
  deep: blend(a.deep, b.deep, amount),
});
