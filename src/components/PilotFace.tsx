import { StyleSheet, Text, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import type { T } from "../lib/i18n";
import { caption } from "../lib/pilot";
import type { PilotElement } from "../lib/types";

/** Line icons (24 x 24) of arrows and of the icons a custom button may carry in the add-on. */
const FACES: Record<string, string> = {
  up: "M12 19V5M5 12l7-7 7 7",
  down: "M12 5v14M5 12l7 7 7-7",
  left: "M19 12H5M12 5l-7 7 7 7",
  right: "M5 12h14M12 5l7 7-7 7",
  play: "M8 5l11 7-11 7z",
  pause: "M8 5v14M16 5v14",
  stop: "M7 7h10v10H7z",
  power: "M12 3v9M6.5 7a8 8 0 1 0 11 0",
  home: "M4 11l8-7 8 7M6 10v10h12V10",
  back: "M9 8L4 12l5 4M4 12h10a5 5 0 0 1 0 10",
  refresh: "M20 12a8 8 0 1 1-2.5-5.8M20 4v4h-4",
  search: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14ZM16 16l5 5",
  mail: "M4 6h16v12H4zM4 7l8 6 8-6",
  bell: "M6 16v-5a6 6 0 0 1 12 0v5l2 2H4zM10 21h4",
  star: "M12 3.5l2.6 5.3 5.9.9-4.2 4.1 1 5.8L12 16.9l-5.3 2.7 1-5.8-4.2-4.1 5.9-.9z",
  heart: "M12 20s-8-5-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 9c0 6-8 11-8 11Z",
  check: "M5 12.5l4.5 4.5L19 7.5",
  close: "M6 6l12 12M18 6L6 18",
  plus: "M12 5v14M5 12h14",
  minus: "M5 12h14",
  upload: "M12 16V4M7 9l5-5 5 5M4 20h16",
  download: "M12 4v12M7 11l5 5 5-5M4 20h16",
  printer: "M7 9V4h10v5M7 17H4V9h16v8h-3M7 14h10v6H7z",
  light: "M9 17h6M10 21h4M12 3a6 6 0 0 0-3 11v1h6v-1a6 6 0 0 0-3-11Z",
  lock: "M6 11h12v9H6zM9 11V8a3 3 0 0 1 6 0v3",
  volume: "M4 9h4l5-4v14l-5-4H4zM16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11",
  mic: "M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3ZM6 11a6 6 0 0 0 12 0M12 17v4",
  camera: "M4 8h4l2-3h4l2 3h4v11H4zM12 16.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z",
};

/** What a key of a remote shows. */
export function PilotFace({ element, color, t }: { element: PilotElement; color: string; t: T }) {
  const text = caption(element, t);
  if (text !== null) {
    const big = element.type === "letter" || element.type === "digit";
    return (
      <Text style={[big ? styles.big : styles.caption, { color }]} numberOfLines={1} adjustsFontSizeToFit>
        {text}
      </Text>
    );
  }
  const path = FACES[(element.type === "arrow" ? element.value : element.icon) ?? ""];
  return (
    <View style={styles.face}>
      {path ? (
        <Svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
          <Path d={path} />
        </Svg>
      ) : null}
      {element.label ? (
        <Text style={[styles.caption, { color }]} numberOfLines={2}>
          {element.label}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  face: { alignItems: "center", gap: 2 },
  big: { fontSize: 20, fontWeight: "700" },
  caption: { fontSize: 13, fontWeight: "600", textAlign: "center" },
});
