import Svg, { Circle, Ellipse, G, Path } from "react-native-svg";
import type { Mood } from "./Octopus";

/** The penguin of the XBPM "penguins" look, the same drawing as in the XBPM portal and in XBPM Desktop. */
const BODY = "M 80 8 C 108 8, 119 30, 119 56 C 119 72, 122 80, 130 96 C 138 112, 138 140, 126 156 C 114 171, 46 171, 34 156 C 22 140, 22 112, 30 96 C 38 80, 41 72, 41 56 C 41 30, 52 8, 80 8 Z";
const BELLY = "M 80 44 C 74 32, 52 34, 52 56 C 52 68, 56 76, 52 90 C 44 104, 40 120, 44 138 C 50 160, 110 160, 116 138 C 120 120, 116 104, 108 90 C 104 76, 108 68, 108 56 C 108 34, 86 32, 80 44 Z";
const FLIPPERS = [
  "M 36 90 C 20 100, 8 122, 10 138 C 11 146, 20 144, 26 136 C 34 126, 40 112, 42 98 Z",
  "M 124 90 C 140 100, 152 122, 150 138 C 149 146, 140 144, 134 136 C 126 126, 120 112, 118 98 Z",
];
const FLIPPERS_UP = [
  "M 36 90 C 20 84, 6 66, 8 52 C 10 44, 20 48, 26 58 C 34 70, 40 82, 42 98 Z",
  "M 124 90 C 140 84, 154 66, 152 52 C 150 44, 140 48, 134 58 C 126 70, 120 82, 118 98 Z",
];

export function Penguin({ mood = "idle", size = 160 }: { mood?: Mood; size?: number }) {
  const cheerful = mood === "happy" || mood === "oops";
  return (
    <Svg testID="penguin" viewBox="0 0 160 178" width={(size * 160) / 178} height={size} accessible={false}>
      <Ellipse cx={80} cy={170} rx={50} ry={6} fill="#0b2a45" opacity={0.18} />
      <G fill="#f59f1b" stroke="#b96d00" strokeWidth={1.4} strokeLinejoin="round">
        <Path d="M 62 160 C 48 160, 36 168, 40 172 C 46 176, 66 174, 72 168 C 72 162, 68 160, 62 160 Z" />
        <Path d="M 98 160 C 112 160, 124 168, 120 172 C 114 176, 94 174, 88 168 C 88 162, 92 160, 98 160 Z" />
      </G>
      <Path d={BODY} fill="#1f2a42" stroke="#8fa6c9" strokeOpacity={0.7} strokeWidth={1.6} />
      <Path d={BELLY} fill="#ffffff" />
      {(mood === "happy" || mood === "busy" ? FLIPPERS_UP : FLIPPERS).map((d) => (
        <Path key={d} d={d} fill="#1f2a42" stroke="#8fa6c9" strokeOpacity={0.7} />
      ))}
      {[67, 93].map((cx) => (
        <G key={cx}>
          <Circle cx={cx} cy={56} r={7.5} fill="#ffffff" stroke="#c3d2e4" />
          <Circle cx={cx} cy={mood === "happy" ? 55 : 56.5} r={4.2} fill="#10131c" />
          <Circle cx={cx + 1.4} cy={54.5} r={1.4} fill="#ffffff" />
        </G>
      ))}
      {cheerful ? (
        <G stroke="#b96d00" strokeWidth={1.3} strokeLinejoin="round">
          <Path d="M 68 68 Q 80 60, 92 68 L 80 72 Z" fill="#fbb03b" />
          <Path d="M 71 73 Q 80 86, 89 73 Q 80 75, 71 73 Z" fill="#e8860c" />
        </G>
      ) : (
        <Path d="M 68 69 Q 80 61, 92 69 Q 84 80, 80 81 Q 76 80, 68 69 Z" fill="#fbb03b" stroke="#b96d00" strokeWidth={1.3} strokeLinejoin="round" />
      )}
      <Path d="M 49 84 Q 80 98, 111 84 L 114 93 Q 80 110, 46 93 Z M 96 97 L 108 94 L 112 124 L 100 127 Z" fill="#1e88e5" />
    </Svg>
  );
}
