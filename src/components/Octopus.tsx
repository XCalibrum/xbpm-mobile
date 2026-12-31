import Svg, { Circle, Ellipse, G, Path } from "react-native-svg";
import { useEgypt, usePenguins, useWorld } from "../lib/look";
import { Camel } from "./Camel";
import { WorldMascot } from "./WorldMascot";
import { Penguin } from "./Penguin";

/**
 * The XBPM octopus (the flat cartoon one of the XBPM sea look). Moods: idle,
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

/** Calm colours of the sea look (the same as in the XBPM web app). */
const SKIN = "hsl(14, 30%, 55%)";
const ARM = "hsl(14, 30%, 46%)";
const EDGE = "#c3d2e4";
const SUCKER = "hsl(14, 26%, 84%)";
const INK = "#10131c";

type Props = { mood?: Mood; hue?: number; size?: number };

/** The mascot of the app: the octopus, a penguin in the XBPM "penguins" look, a camel in "egypt" or the character of a world look. */
export function Octopus(props: Props) {
  const penguins = usePenguins();
  const egypt = useEgypt();
  const world = useWorld();
  if (world) return <WorldMascot world={world} mood={props.mood} size={props.size} />;
  if (egypt) return <Camel mood={props.mood} size={props.size} />;
  return penguins ? <Penguin mood={props.mood} size={props.size} /> : <SeaOctopus {...props} />;
}

function SeaOctopus({ mood = "idle", size = 160 }: Props) {
  const limb = (d: string) => (
    <>
      <Path d={d} fill="none" stroke={EDGE} strokeOpacity={0.6} strokeWidth={12.6} strokeLinecap="round" />
      <Path d={d} fill="none" stroke={ARM} strokeWidth={10.4} strokeLinecap="round" />
      <G fill={SUCKER}>
        {suckersAlong(d).map((s, k) => (
          <Circle key={k} cx={s.x} cy={s.y} r={s.r * 0.8} />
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
        <Path d={HEAD} fill={SKIN} stroke={EDGE} strokeOpacity={0.6} strokeWidth={1.4} strokeLinejoin="round" />
        {[104, 136].map((cx) => (
          <G key={cx}>
            <Ellipse cx={cx} cy={64} rx={11} ry={12} fill="#fff" />
            <Circle cx={cx} cy={mood === "happy" ? 63 : 65} r={6} fill={INK} />
            <Circle cx={cx + 2.5} cy={mood === "happy" ? 60.5 : 62.5} r={2} fill="#fff" />
          </G>
        ))}
        {[92, 148].map((cx) => (
          <Ellipse key={cx} cx={cx} cy={80} rx={8} ry={4.5} fill="#ff8fa3" opacity={0.4} />
        ))}
        {mood === "happy" ? (
          <Path d="M 110 84 Q 120 96, 130 84 Z" fill={INK} stroke={INK} strokeWidth={2.6} strokeLinejoin="round" />
        ) : mood === "oops" ? (
          <Ellipse cx={120} cy={88} rx={4} ry={5} fill={INK} />
        ) : (
          <Path d="M 112 85 Q 120 92, 128 85" fill="none" stroke={INK} strokeWidth={2.6} strokeLinecap="round" />
        )}
        {limb(GRIP)}
        {limb(mirror(GRIP))}
      </G>
    </Svg>
  );
}
