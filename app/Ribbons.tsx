// The home page's two light ribbons, in one drawing (docs/design/new-direction/DEPTH.md): each a wide blurred line for the glow, a
// narrower one, a thin bright core, and beside it a thin line along which light flows. The paths keep outside the headline and end
// under the navigation. The colours are the website's own (app/globals.css, ".site").

const RIBBONS = [
  {
    id: "ribbon-left",
    line: "M -60 760 C 100 700, 200 520, 262 390 S 380 150, 540 96",
    flow: "M -90 700 C 60 650, 160 500, 222 370 S 340 140, 480 92",
    gradient: { x1: 0, x2: 1 },
  },
  {
    id: "ribbon-right",
    line: "M 1500 760 C 1340 700, 1240 520, 1178 390 S 1060 150, 900 96",
    flow: "M 1530 700 C 1380 650, 1280 500, 1218 370 S 1100 140, 960 92",
    gradient: { x1: 1, x2: 0 },
  },
];

export function Ribbons() {
  return (
    <svg className="ribbons" aria-hidden="true" viewBox="0 0 1440 900">
      <defs>
        {RIBBONS.map(({ id, gradient }) => (
          <linearGradient key={id} id={id} x1={gradient.x1} x2={gradient.x2} y1={1} y2={0}>
            <stop offset="0" stopColor="var(--accent)" stopOpacity="0" />
            <stop offset="0.35" stopColor="var(--accent)" />
            <stop offset="0.6" stopColor="var(--ribbon-light)" />
            <stop offset="0.85" stopColor="var(--ribbon-second)" />
            <stop offset="1" stopColor="var(--ribbon-second)" stopOpacity="0" />
          </linearGradient>
        ))}
        <filter id="ribbon-wide" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="9" />
        </filter>
        <filter id="ribbon-soft" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="2.5" />
        </filter>
      </defs>
      <g fill="none" strokeLinecap="round">
        {RIBBONS.map(({ id, line, flow }) => (
          <g key={id}>
            <path d={line} stroke={`url(#${id})`} strokeWidth="22" opacity="0.5" filter="url(#ribbon-wide)" />
            <path d={line} stroke={`url(#${id})`} strokeWidth="3" filter="url(#ribbon-soft)" />
            <path d={line} stroke="var(--ribbon-core)" strokeWidth="1" opacity="0.5" />
            <path className="flow" d={flow} stroke={`url(#${id})`} strokeWidth="1.25" opacity="0.8" />
          </g>
        ))}
      </g>
    </svg>
  );
}
