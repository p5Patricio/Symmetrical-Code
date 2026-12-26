import type { CSSProperties } from 'react';
import { projects } from '../../data/projects';
import { thumbOf } from '../../lib/projectImage';

/** Height of the column that hangs from the top; the ones below are this list turned 180°. */
const TOP = [0, 0, 0, 0, 0.1, 0.2, 0.3, 0.38, 0.44, 0.48, 0.5, 0.51];
/** Narrow screens: one diagonal band, also equal to itself turned 180°. */
const BAND = [0.52, 0.5, 0.47, 0.43, 0.37, 0.33];

interface Cell {
  column: number;
  top: number;
  height: number;
  from: string;
}

const wide: Cell[] = [
  ...TOP.map((height, column) => ({ column, top: 0, height, from: '-101%' })),
  ...[...TOP].reverse().map((height, column) => ({ column, top: 1 - height, height, from: '101%' })),
].filter((cell) => cell.height > 0);

const narrow: Cell[] = BAND.map((top, column) => ({
  column,
  top,
  height: 1 - BAND[BAND.length - 1 - column] - top,
  from: column % 2 ? '60%' : '-60%',
}));

function Cells({ cells, columns, className }: { cells: Cell[]; columns: number; className: string }) {
  return (
    <div className={`wall ${className}`} style={{ '--columns': columns } as CSSProperties}>
      {cells.map((cell, i) => (
        <div
          key={i}
          className="wall__cell"
          style={
            {
              '--column': cell.column,
              '--top': `${cell.top * 100}%`,
              '--height': `${cell.height * 100}%`,
              '--from': cell.from,
              '--side': cell.top === 0 ? -1 : 1,
            } as CSSProperties
          }
        >
          <img src={thumbOf(projects[i % projects.length].ogImageUrl)} alt="" loading="lazy" decoding="async" />
        </div>
      ))}
    </div>
  );
}

/** The landing hero's glass composition, built from slices of the projects themselves. */
export default function ProjectWall() {
  return (
    <div aria-hidden="true">
      <Cells cells={wide} columns={TOP.length} className="wall--wide" />
      <Cells cells={narrow} columns={BAND.length} className="wall--narrow" />
    </div>
  );
}
