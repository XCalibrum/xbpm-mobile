import Svg, { Circle, Ellipse, G, Path } from "react-native-svg";
import { mascotFor, type Shape, type WorldId } from "../lib/mascots";
import type { Mood } from "./Octopus";

/** The mascot of the XBPM looks `volcano`, `space`, `dungeon`, `elves`, `cats` and `dogs`: the first character of the look. */
export function WorldMascot({ world, mood = "idle", size = 160 }: { world: WorldId; mood?: Mood; size?: number }) {
  const color = "#1e88e5";
  const m = mascotFor(world, color, 0);
  const paint = (value: string) => (value === "AGENT" ? color : value);
  const draw = (shapes: readonly Shape[]) =>
    shapes.map(([d, fill, stroke, width, opacity], i) => (
      <Path key={i} d={d} fill={fill ? paint(fill) : "none"} stroke={stroke ? paint(stroke) : "none"} strokeWidth={width || 0} opacity={opacity ?? 1} strokeLinecap="round" strokeLinejoin="round" />
    ));
  // the rocket's nose and the dinosaur's plates reach above the penguin's frame
  return (
    <Svg testID={`mascot-${world}`} viewBox="0 -22 160 202" width={(size * 160) / 202} height={size} accessible={false}>
      <Ellipse cx={80} cy={176} rx={48} ry={5} fill="#000000" opacity={0.2} />
      {draw(m.back)}
      {draw(m.body)}
      <G>{draw(m.armL)}</G>
      <G>{draw(m.armR)}</G>
      {draw(m.head)}
      {[67, 93].map((cx) => (
        <G key={cx}>
          <Circle cx={cx} cy={56} r={7.5} fill="#ffffff" stroke={m.eyeRim} strokeWidth={1.2} />
          <Circle cx={cx} cy={mood === "happy" ? 55 : 56.5} r={4.2} fill="#10131c" />
          <Circle cx={cx + 1.4} cy={54.5} r={1.4} fill="#ffffff" />
        </G>
      ))}
      {draw(m.brows)}
      {/* the dwarf's beard lies on the face, so the mouth goes over it */}
      {world === "dungeon" && draw(m.front)}
      {draw(mood === "happy" || mood === "oops" ? m.mouthOpen : m.mouth)}
      {world !== "dungeon" && draw(m.front)}
    </Svg>
  );
}
