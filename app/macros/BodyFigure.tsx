// Drawn body-type figures for the recomp path of the calculator. One drawing,
// shaped by a single "softness" number, so every body-fat level is consistent.
// No photos: these are simple illustrations in the site's blue style.

type Props = { sex: "male" | "female"; /** 0 = leanest picture, 1 = heaviest picture */ level: number; id: string };

const n = (v: number) => Math.round(v * 10) / 10;

export default function BodyFigure({ sex, level, id }: Props) {
  const t = Math.min(1, Math.max(0, level));
  const m = sex === "male";
  const cx = 60;

  // Half-widths of the body at each height.
  const neck = m ? 7 : 5.5;
  const shoulder = (m ? 31 : 24.5) + t * 2.5;
  const chest = (m ? 24.5 : 19.5) + t * 4.5;
  const waist = (m ? 17 : 13) + t * (m ? 14 : 13);
  const belly = waist + t * t * 5; // low belly pushes out as body fat goes up
  const hip = (m ? 19.5 : 22.5) + t * (m ? 9 : 10);
  const arm = (m ? 8.4 : 6) + t * 3.2; // arm thickness
  const lean = Math.pow(1 - t, 1.6); // how visible the muscle lines are

  // Right half of the torso outline (neck → shoulder → chest → waist → hip → shorts), mirrored for the left.
  const half = (s: 1 | -1) => {
    const x = (w: number) => n(cx + s * w);
    return [
      `L ${x(neck)} 38`,
      `C ${x(neck + 3)} 44, ${x(shoulder - 9)} 45, ${x(shoulder)} 50`,
      `C ${x(shoulder + 1.5)} 56, ${x(chest + 2)} 62, ${x(chest)} 70`,
      `C ${x(chest - 1)} 84, ${x(waist)} 92, ${x(waist)} 102`,
      `C ${x(waist)} 110, ${x(belly)} 112, ${x(Math.max(hip, belly))} 122`,
      `C ${x(hip + 1)} 132, ${x(hip + 1)} 146, ${x(hip - 1)} 162`,
      `L ${x(3)} 162`,
      `L ${x(1.5)} 136`,
    ];
  };
  // One closed path: across the neck, down the right side, then back up the left side.
  const torso =
    `M ${n(cx - neck)} 38 ` +
    half(1).join(" ") +
    ` L ${n(cx - 1.5)} 136 L ${n(cx - 3)} 162 ` +
    mirrorBack(cx, { neck, shoulder, chest, waist, belly, hip }) +
    " Z";

  const armPath = (s: 1 | -1) => {
    const sx = cx + s * (shoulder - arm * 0.35);
    return `M ${n(sx)} 55 C ${n(sx + s * 5)} 78, ${n(sx + s * 6)} 96, ${n(sx + s * 5)} 112 C ${n(sx + s * 6)} 126, ${n(sx + s * 5)} 138, ${n(sx + s * 3)} 148`;
  };

  const line = "#0d1826";
  const fill = `url(#${id}-g)`;

  return (
    <svg viewBox="0 0 120 170" role="img" aria-hidden className="body-fig">
      <defs>
        <linearGradient id={`${id}-g`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#a9cdea" />
          <stop offset="1" stopColor="#5f93bd" />
        </linearGradient>
        <clipPath id={`${id}-c`}>
          <path d={torso} />
        </clipPath>
      </defs>

      {/* arms (behind the torso) */}
      <path d={armPath(1)} stroke={fill} strokeWidth={n(arm * 2)} strokeLinecap="round" fill="none" />
      <path d={armPath(-1)} stroke={fill} strokeWidth={n(arm * 2)} strokeLinecap="round" fill="none" />
      {/* gap between arm and body */}
      <path d={`M ${n(cx + chest + 0.6)} 68 C ${n(cx + chest)} 84, ${n(cx + waist + 1)} 94, ${n(cx + waist + 0.8)} 106`} stroke={line} strokeOpacity="0.55" strokeWidth="1.3" fill="none" strokeLinecap="round" />
      <path d={`M ${n(cx - chest - 0.6)} 68 C ${n(cx - chest)} 84, ${n(cx - waist - 1)} 94, ${n(cx - waist - 0.8)} 106`} stroke={line} strokeOpacity="0.55" strokeWidth="1.3" fill="none" strokeLinecap="round" />

      {/* head + torso */}
      <ellipse cx={cx} cy="22" rx={m ? 10.5 : 9.8} ry="12.5" fill={fill} />
      <path d={torso} fill={fill} />

      <g clipPath={`url(#${id}-c)`}>
        {/* clothing */}
        {!m && <rect x="0" y="57" width="120" height={n(21 + t * 3)} fill="#16283b" />}
        <rect x="0" y={n(126 + t * 2)} width="120" height="60" fill="#16283b" />

        <g stroke={line} fill="none" strokeLinecap="round">
          {/* chest line (men) */}
          {m && (
            <>
              <path d={`M ${n(cx - chest + 4)} ${n(72 + t * 5)} Q ${n(cx - chest / 2)} ${n(78 + t * 7)} ${cx - 1.5} ${n(74 + t * 5)}`} strokeWidth="1.4" strokeOpacity={n(0.35 + lean * 0.5)} />
              <path d={`M ${n(cx + chest - 4)} ${n(72 + t * 5)} Q ${n(cx + chest / 2)} ${n(78 + t * 7)} ${cx + 1.5} ${n(74 + t * 5)}`} strokeWidth="1.4" strokeOpacity={n(0.35 + lean * 0.5)} />
              <path d={`M ${cx} 60 L ${cx} ${n(74 + t * 4)}`} strokeWidth="1.1" strokeOpacity={n(lean * 0.6)} />
            </>
          )}
          {/* abs: fade out as body fat goes up */}
          <g strokeOpacity={n(lean * (m ? 0.85 : 0.55))} strokeWidth="1.2">
            <path d={`M ${cx} ${m ? 80 : 82} L ${cx} 120`} />
            {(m ? [88, 97, 106] : [92, 102]).map((y) => (
              <path key={y} d={`M ${cx - (m ? 8.5 : 6)} ${y} Q ${cx} ${y + 1.6} ${cx + (m ? 8.5 : 6)} ${y}`} />
            ))}
            <path d={`M ${n(cx - waist + 2.5)} 94 Q ${n(cx - waist + 4)} 108 ${n(cx - 7)} 124`} />
            <path d={`M ${n(cx + waist - 2.5)} 94 Q ${n(cx + waist - 4)} 108 ${n(cx + 7)} 124`} />
          </g>
          {/* soft belly curve: shows up as body fat goes up */}
          <path
            d={`M ${n(cx - belly + 5)} ${n(110 + t * 4)} Q ${cx} ${n(122 + t * 9)} ${n(cx + belly - 5)} ${n(110 + t * 4)}`}
            strokeWidth="1.3"
            strokeOpacity={n(Math.max(0, t - 0.3) * 0.9)}
          />
          {/* waist fold on the sides */}
          <path d={`M ${n(cx - waist - 0.5)} 100 q 4 3 7 1`} strokeWidth="1.2" strokeOpacity={n(Math.max(0, t - 0.45) * 1.2)} />
          <path d={`M ${n(cx + waist + 0.5)} 100 q -4 3 -7 1`} strokeWidth="1.2" strokeOpacity={n(Math.max(0, t - 0.45) * 1.2)} />
        </g>
        {/* navel */}
        <ellipse cx={cx} cy={n(113 + t * 3)} rx="1.1" ry={n(1.6 + t)} fill={line} fillOpacity="0.6" />
      </g>
    </svg>
  );
}

/** Left side of the torso, drawn bottom to top so the outline closes cleanly. */
function mirrorBack(cx: number, w: { neck: number; shoulder: number; chest: number; waist: number; belly: number; hip: number }): string {
  const x = (v: number) => n(cx - v);
  const hipMax = Math.max(w.hip, w.belly);
  return [
    `L ${x(w.hip - 1)} 162`,
    `C ${x(w.hip + 1)} 146, ${x(w.hip + 1)} 132, ${x(hipMax)} 122`,
    `C ${x(w.belly)} 112, ${x(w.waist)} 110, ${x(w.waist)} 102`,
    `C ${x(w.waist)} 92, ${x(w.chest - 1)} 84, ${x(w.chest)} 70`,
    `C ${x(w.chest + 2)} 62, ${x(w.shoulder + 1.5)} 56, ${x(w.shoulder)} 50`,
    `C ${x(w.shoulder - 9)} 45, ${x(w.neck + 3)} 44, ${x(w.neck)} 38`,
  ].join(" ");
}
