// The hero's rings, reaching outward from one centre like a signal, some of them dotted, with a few glowing points on them
// (docs/design/own-look/pipefinch-site-own.html). Decoration only. They pulse slowly (app/globals.css, ".home-rings").

/** Radius, how strong the line is, and its dashes. */
const RINGS: [r: number, strength: number, dashes?: string][] = [
  [170, 0.32],
  [260, 0.24, "2 6"],
  [360, 0.2],
  [470, 0.16, "2 8"],
  [590, 0.13],
  [720, 0.1],
  [860, 0.08],
];

/** Points on the rings: how far from the centre, in the drawing's own measure. */
const DOTS: [x: number, y: number][] = [
  [-300, -170],
  [352, -80],
  [-455, 95],
  [470, -220],
];

const CENTRE = { x: 720, y: 640 };

export function Rings() {
  return (
    <svg aria-hidden="true" focusable="false" className="home-rings" viewBox="0 0 1440 1080" width="1440" height="1080">
      <g fill="none" stroke="currentColor" strokeWidth="1">
        {RINGS.map(([r, strength, dashes]) => (
          <circle key={r} cx={CENTRE.x} cy={CENTRE.y} r={r} strokeOpacity={strength} strokeDasharray={dashes} />
        ))}
      </g>
      {DOTS.map(([x, y]) => (
        <g key={`${x},${y}`} transform={`translate(${CENTRE.x + x} ${CENTRE.y + y})`} fill="currentColor">
          <circle r="11" fillOpacity="0.16" />
          <circle r="5" />
        </g>
      ))}
    </svg>
  );
}
