/**
 * The design file's own line icons (24px grid, 1.5 stroke, square caps), drawn with
 * react-native-svg. Paths mirror the `Icons` frame in Figma; add new icons here and there.
 */
import Svg, { Path } from 'react-native-svg';

import { Size } from '@/constants/theme';

const PATHS = {
  /** A checkbox with a plus: add a habit. */
  'add-habit': 'M5 5H19V19H5Z M12 8.5V15.5 M8.5 12H15.5',
  /** List lines with up / down arrows: change the order. */
  reorder: 'M4 7H12 M4 12H12 M4 17H12 M17 5V19 M14.5 7.5L17 5L19.5 7.5 M14.5 16.5L17 19L19.5 16.5',
  /** Drag handle: hold and move a row. */
  drag: 'M5 9H19 M5 15H19',
} as const;

export type AppIconName = keyof typeof PATHS;

export function AppIcon({ name, color, size = Size.tabIcon }: { name: AppIconName; color: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d={PATHS[name]} stroke={color} strokeWidth={1.5} strokeLinecap="square" strokeLinejoin="miter" fill="none" />
    </Svg>
  );
}

/** For Paper's `icon` prop (IconButton, Button). */
export function appIcon(name: AppIconName) {
  return function PaperIcon({ size, color }: { size: number; color: string }) {
    return <AppIcon name={name} size={size} color={color} />;
  };
}
