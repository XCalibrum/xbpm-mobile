import Svg, { Circle, Ellipse, G, Path } from "react-native-svg";
import type { Mood } from "./Octopus";

/** The camel of the XBPM "egypt" look, the same drawing as in the XBPM portal and in XBPM Desktop. */
const HUMPS = "M 34 128 C 26 88, 46 76, 58 100 L 102 100 C 114 76, 134 88, 126 128 Z";
const BODY = "M 80 92 C 110 92, 128 110, 126 132 C 124 152, 106 160, 80 160 C 54 160, 36 152, 34 132 C 32 110, 50 92, 80 92 Z";
const NECK = "M 58 74 C 62 92, 60 108, 58 122 Q 80 134, 102 122 C 100 108, 98 92, 102 74 Z";
const HEAD = "M 80 20 C 102 20, 112 34, 111 52 C 110 66, 114 70, 112 82 C 110 97, 96 103, 80 103 C 64 103, 50 97, 48 82 C 46 70, 50 66, 49 52 C 48 34, 58 20, 80 20 Z";
const EAR_L = "M 54 36 C 42 34, 35 22, 39 16 C 47 15, 58 22, 62 30 Z";
const EAR_R = "M 106 36 C 118 34, 125 22, 121 16 C 113 15, 102 22, 98 30 Z";
const LEG_L = "M 45 108 C 30 116, 22 132, 22 146 C 24 154, 36 154, 38 147 C 38 136, 46 126, 54 120 Z";
const LEG_R = "M 115 108 C 130 116, 138 132, 138 146 C 136 154, 124 154, 122 147 C 122 136, 114 126, 106 120 Z";
const FUR = "#d9a86a";
const EDGE = "#9b6c38";
const LIGHT = "#f0d3a2";
const DARK = "#6b4522";
const GOLD = "#e0b04a";

const UP_L = "M 45 108 C 30 100, 18 84, 18 68 C 20 60, 32 60, 34 67 C 36 80, 46 92, 54 100 Z";
const UP_R = "M 115 108 C 130 100, 142 84, 142 68 C 140 60, 128 60, 126 67 C 124 80, 114 92, 106 100 Z";

export function Camel({ mood = "idle", size = 160 }: { mood?: Mood; size?: number }) {
  const up = mood === "happy" || mood === "busy";
  const color = "#1e88e5";
  return (
    <Svg testID="camel" viewBox="0 0 160 178" width={(size * 160) / 178} height={size} accessible={false}>
      <Ellipse cx={80} cy={173} rx={48} ry={5} fill="#5a3d14" opacity={0.2} />
        <Path d={HUMPS} fill="#c38f52" stroke={EDGE} strokeWidth={1.4} />
        <Path d="M 52 146 h 18 v 24 h -18 Z M 90 146 h 18 v 24 h -18 Z" fill={FUR} stroke={EDGE} strokeWidth={1.4} />
        <Path d="M 49 168 h 24 q 2 8 -12 8 q -14 0 -12 -8 Z M 87 168 h 24 q 2 8 -12 8 q -14 0 -12 -8 Z" fill={DARK} />
        <Path d={BODY} fill={FUR} stroke={EDGE} strokeWidth={1.4} />
        <Path d={NECK} fill={FUR} stroke={EDGE} strokeWidth={1.4} />
        {[[up ? UP_L : LEG_L, 30] as const, [up ? UP_R : LEG_R, 130] as const].map(([d, x]) => (
          <G key={x}>
            <Path d={d} fill={FUR} stroke={EDGE} strokeWidth={1.4} />
            <Ellipse cx={x} cy={up ? 63 : 149} rx={8.5} ry={5} fill={DARK} />
          </G>
        ))}
          <G fill={FUR} stroke={EDGE} strokeWidth={1.4}>
            <Path d={EAR_L} />
            <Path d={EAR_R} />
          </G>
          <Path d={HEAD} fill={FUR} stroke={EDGE} strokeWidth={1.4} />
          <Path d="M 68 24 C 66 14, 74 12, 76 18 C 78 9, 88 10, 87 18 C 93 14, 97 20, 92 25 C 84 21, 76 21, 68 24 Z" fill={EDGE} />
          {[67, 93].map((cx) => (
            <G key={cx}>
              <Circle cx={cx} cy={56} r={7.5} fill="#ffffff" stroke={EDGE} strokeWidth={1.2} />
              <Circle cx={cx} cy={mood === "happy" ? 55 : 56.5} r={4.2} fill="#10131c" />
              <Circle cx={cx + 1.4} cy={54.5} r={1.4} fill="#ffffff" />
            </G>
          ))}
          <Path d="M 60 50 l -7 -3 M 63 48 l -4 -6 M 100 50 l 7 -3 M 97 48 l 4 -6" stroke={DARK} strokeWidth={1.8} strokeLinecap="round" />
          <Path d="M 80 64 C 100 64, 110 72, 108 84 C 106 96, 94 100, 80 100 C 66 100, 54 96, 52 84 C 50 72, 60 64, 80 64 Z" fill={LIGHT} />
          <Path d="M 68 72 q 4 -3 7 1 M 92 72 q -4 -3 -7 1 M 80 79 v 7" fill="none" stroke={DARK} strokeWidth={2.2} strokeLinecap="round" />
          {mood === "happy" || mood === "oops" ? (
            <Path d="M 68 87 Q 80 102, 92 87 Q 80 90, 68 87 Z" fill="#7a3b2e" stroke={DARK} strokeWidth={1.6} strokeLinejoin="round" />
          ) : (
            <Path d="M 66 88 Q 73 94, 80 87 Q 87 94, 94 88" fill="none" stroke={DARK} strokeWidth={2} strokeLinecap="round" />
          )}
          <Path d="M 59 106 Q 80 116, 101 106 L 112 119 Q 80 140, 48 119 Z" fill={color} stroke={GOLD} strokeWidth={2} strokeLinejoin="round" />
          <Path d="M 55 113 Q 80 127, 105 113" fill="none" stroke={GOLD} strokeWidth={2} strokeDasharray="1.5 5" strokeLinecap="round" />
    </Svg>
  );
}
