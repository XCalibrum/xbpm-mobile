import Svg, { Circle, Ellipse, G, Path } from "react-native-svg";
import type { Mood } from "./Octopus";

/** The sacred ibis of the XBPM "egypt" look, the same drawing as in the XBPM portal and in XBPM Desktop. */
const NECK = "M 60 66 C 66 84, 62 92, 52 104 L 108 104 C 98 92, 94 84, 100 66 Z";
const HEAD = "M 80 14 C 104 14, 116 34, 116 54 C 116 76, 100 88, 80 88 C 60 88, 44 76, 44 54 C 44 34, 56 14, 80 14 Z";
const BODY = "M 80 88 C 112 88, 132 108, 130 128 C 128 150, 106 160, 80 160 C 54 160, 32 150, 30 128 C 28 108, 48 88, 80 88 Z";
const PLUMES = "M 46 146 C 58 160, 102 160, 114 146 L 124 166 L 108 158 L 104 172 L 92 160 L 80 170 L 68 160 L 56 172 L 52 158 L 36 166 Z";
const BEAK = "M 70 65 C 72 59, 90 59, 92 66 C 94 96, 82 120, 52 134 C 70 114, 72 92, 70 65 Z";
const COLLAR = "M 57 84 Q 80 94, 103 84 L 116 101 Q 80 124, 44 101 Z";
const WINGS = [
  "M 40 100 C 22 108, 8 128, 8 144 C 10 152, 20 148, 28 140 C 38 130, 46 118, 48 106 Z",
  "M 120 100 C 138 108, 152 128, 152 144 C 150 152, 140 148, 132 140 C 122 130, 114 118, 112 106 Z",
];
const TIPS = [
  "M 17 128 C 11 135, 8 140, 8 144 C 10 152, 20 148, 28 140 C 31 137, 33 134, 35 131 Z",
  "M 143 128 C 149 135, 152 140, 152 144 C 150 152, 140 148, 132 140 C 129 137, 127 134, 125 131 Z",
];
const WINGS_UP = [
  "M 40 100 C 22 92, 8 72, 8 56 C 10 48, 20 52, 28 60 C 38 70, 46 82, 48 106 Z",
  "M 120 100 C 138 92, 152 72, 152 56 C 150 48, 140 52, 132 60 C 122 70, 114 82, 112 106 Z",
];
const TIPS_UP = [
  "M 17 72 C 11 65, 8 60, 8 56 C 10 48, 20 52, 28 60 C 31 63, 33 66, 35 69 Z",
  "M 143 72 C 149 65, 152 60, 152 56 C 150 48, 140 52, 132 60 C 129 63, 127 66, 125 69 Z",
];

export function Ibis({ mood = "idle", size = 160 }: { mood?: Mood; size?: number }) {
  const up = mood === "happy" || mood === "busy";
  return (
    <Svg testID="ibis" viewBox="0 0 160 178" width={(size * 160) / 178} height={size} accessible={false}>
      <Ellipse cx={80} cy={173} rx={46} ry={5} fill="#5a3d14" opacity={0.2} />
      <G fill="none" stroke="#8d7a6c" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round">
        <Path d="M 68 156 L 66 171 M 56 173 L 66 171 L 76 173" />
        <Path d="M 92 156 L 94 171 M 84 173 L 94 171 L 104 173" />
      </G>
      <Path d={PLUMES} fill="#1c1a22" />
      <Path d={BODY} fill="#fffaf0" stroke="#c9b791" strokeWidth={1.4} />
      <Path d={NECK} fill="#1c1a22" />
      {(up ? WINGS_UP : WINGS).map((d, i) => (
        <G key={d}>
          <Path d={d} fill="#f7f1e3" stroke="#c9b791" strokeWidth={1.3} />
          <Path d={(up ? TIPS_UP : TIPS)[i]!} fill="#1c1a22" />
        </G>
      ))}
      <Path d={HEAD} fill="#1c1a22" stroke="#8d7a5c" strokeWidth={1.4} />
      <Path d="M 59 57 L 49 62 M 101 57 L 111 62" stroke="#e0b04a" strokeWidth={2.4} strokeLinecap="round" />
      {[67, 93].map((cx) => (
        <G key={cx}>
          <Circle cx={cx} cy={56} r={7.5} fill="#ffffff" stroke="#e0b04a" strokeWidth={1.4} />
          <Circle cx={cx} cy={mood === "happy" ? 55 : 56.5} r={4.2} fill="#10131c" />
          <Circle cx={cx + 1.4} cy={54.5} r={1.4} fill="#ffffff" />
        </G>
      ))}
      <Path d={COLLAR} fill="#1e88e5" stroke="#e0b04a" strokeWidth={2} strokeLinejoin="round" />
      <Path d={BEAK} fill="#4a4550" stroke="#8d8796" strokeWidth={1.2} strokeLinejoin="round" />
      {(mood === "happy" || mood === "oops") && <Path d="M 74 70 C 84 92, 90 110, 82 132 C 82 110, 74 92, 70 72 Z" fill="#4a4550" stroke="#8d8796" />}
    </Svg>
  );
}
