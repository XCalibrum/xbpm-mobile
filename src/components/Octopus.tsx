import Svg, { Circle, Ellipse, G, Path, Rect } from "react-native-svg";
import { usePenguins } from "../lib/look";
import { Penguin } from "./Penguin";

/**
 * The XBPM octopus (the realistic one from the XBPM sign in screen, taken from XBPM Desktop). Moods: idle,
 * busy, happy (a run is done) and oops (a run failed).
 */
export type Mood = "idle" | "busy" | "happy" | "oops";

const mirror = (d: string) => d.replace(/(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g, (_, x, y) => `${240 - Number(x)} ${y}`);

const SIDE_ARMS = [
  "M 82 78 C 60 70, 38 56, 22 66 C 10 74, 16 90, 30 84",
  "M 84 90 C 64 98, 44 92, 34 106 C 26 118, 38 128, 48 120",
  "M 90 98 C 80 114, 62 124, 42 128 C 28 131, 20 126, 24 118",
];
const GRIP = "M 98 100 C 92 112, 86 122, 88 132 C 90 142, 100 142, 101 135";
const ARMS = [...SIDE_ARMS, ...SIDE_ARMS.map(mirror)];
const HEAD = "M 120 8 C 162 8, 172 48, 166 74 C 162 92, 148 104, 120 104 C 92 104, 78 92, 74 74 C 68 48, 78 8, 120 8 Z";

/** Mottled skin: x, y, radius, light patch. */
const MOTTLES = [
  [96, 24, 7, false], [118, 18, 5, true], [138, 26, 8, false], [152, 46, 6, true], [90, 44, 6, true], [104, 38, 4, false],
  [128, 40, 5, false], [146, 66, 5, false], [86, 66, 4, false], [116, 30, 3, true], [160, 62, 3, true], [80, 54, 3, false],
] as const;

/** Suckers along an arm made of two cubic Bézier segments, smaller towards the tip. */
export function suckersAlong(d: string) {
  const n = (d.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number);
  const at = (i: number) => [n[i * 2] ?? 0, n[i * 2 + 1] ?? 0] as const;
  const count = 9;
  return Array.from({ length: count }, (_, k) => {
    const u = 0.35 + (k / (count - 1)) * 1.6;
    const seg = u < 1 ? 0 : 1;
    const t = u - seg;
    const p = [0, 1, 2, 3].map((j) => at(seg * 3 + j));
    const w = [(1 - t) ** 3, 3 * (1 - t) ** 2 * t, 3 * (1 - t) * t ** 2, t ** 3];
    const point = (axis: 0 | 1) => Math.round(p.reduce((sum, q, j) => sum + q[axis] * (w[j] ?? 0), 0) * 10) / 10;
    return { x: point(0), y: point(1), r: Math.round((2.7 - (k / count) * 1.5) * 10) / 10 };
  });
}

/** Pencil drawing: a black graphite line on a paper sticker, no colour fills (the XBPM sea look). */
const INK = "#2a2a30";
const PAPER = "#fbf8f0";

type Props = { mood?: Mood; hue?: number; size?: number };

/** The mascot of the app: the octopus, or a penguin in the XBPM "penguins" look. */
export function Octopus(props: Props) {
  return usePenguins() ? <Penguin mood={props.mood} size={props.size} /> : <SeaOctopus {...props} />;
}

function SeaOctopus({ mood = "idle", size = 160 }: Props) {
  const lid = mood === "happy" ? 6 : mood === "oops" ? -2 : 0;
  const eyeY = mood === "happy" ? -0.6 : 0;
  const limb = (d: string) => (
    <>
      <Path d={d} fill="none" stroke={INK} strokeOpacity={0.8} strokeWidth={12} strokeLinecap="round" />
      <Path d={d} fill="none" stroke={PAPER} strokeWidth={9.6} strokeLinecap="round" />
      <G fill="none" stroke={INK} strokeOpacity={0.6} strokeWidth={0.9}>
        {suckersAlong(d).map((s, k) => (
          <Circle key={k} cx={s.x} cy={s.y} r={s.r * 0.9} />
        ))}
      </G>
    </>
  );
  return (
    <Svg viewBox="0 0 240 150" width={size} height={(size * 150) / 240} accessible={false}>
      <G>
        {ARMS.map((d, i) => (
          <G key={i}>{limb(d)}</G>
        ))}
        <G>
          <Path d={HEAD} fill={PAPER} stroke={INK} strokeOpacity={0.8} strokeWidth={1.8} strokeLinejoin="round" />
          {MOTTLES.map(([x, y, r, light]) => (
            <Ellipse
              key={`${x}-${y}`}
              cx={x}
              cy={y}
              rx={r * 1.25}
              ry={r * 0.8}
              transform={`rotate(${((x * 7) % 60) - 30} ${x} ${y})`}
              fill="none"
              stroke={INK}
              strokeWidth={0.8}
              opacity={light ? 0.25 : 0.4}
            />
          ))}
          <G>
            {[104, 136].map((cx) => (
              <G key={cx}>
                <Ellipse cx={cx} cy={64} rx={11.5} ry={10.5} fill={PAPER} stroke={INK} strokeOpacity={0.8} strokeWidth={1.4} />
                <G transform={`translate(0 ${eyeY})`}>
                  <Rect x={cx - 8.5} y={61.4} width={17} height={5.2} rx={2.6} fill="none" stroke={INK} strokeWidth={1.3} />
                  <Circle cx={cx + 1} cy={64} r={2.2} fill={INK} opacity={0.85} />
                </G>
                <Path
                  d={`M ${cx - 13.5} 64 C ${cx - 11} ${47.5 + lid}, ${cx + 11} ${47.5 + lid}, ${cx + 13.5} 64 L ${cx + 13.5} 50 L ${cx - 13.5} 50 Z`}
                  fill={PAPER}
                />
                <Path
                  d={`M ${cx - 12} ${64 - (11 - lid) * 0.6} C ${cx - 8} ${49 + lid}, ${cx + 8} ${49 + lid}, ${cx + 12} ${64 - (11 - lid) * 0.6}`}
                  fill="none"
                  stroke={INK}
                  strokeOpacity={0.7}
                  strokeWidth={1.3}
                />
              </G>
            ))}
          </G>
        </G>
        {limb(GRIP)}
        {limb(mirror(GRIP))}
      </G>
    </Svg>
  );
}
