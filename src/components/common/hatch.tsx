import { memo } from 'react';
import { StyleSheet, type StyleProp, View, type ViewStyle } from 'react-native';

import { Border, Size } from '@/constants/theme';
import { getHatchGeometry } from '@/lib/hatch';

interface Props {
  width: number;
  height: number;
  color: string;
  style?: StyleProp<ViewStyle>;
}

/** Diagonal hairline hatch ("////") from plain Views, so no SVG dependency is needed. */
export const Hatch = memo(function Hatch({ width, height, color, style }: Props) {
  const g = getHatchGeometry(width, height, Size.hatchGap);
  return (
    <View pointerEvents="none" style={[{ width, height }, styles.clip, style]}>
      <View
        style={{
          position: 'absolute',
          left: g.left,
          top: g.top,
          width: g.side,
          height: g.side,
          transform: [{ rotate: '45deg' }],
        }}>
        {g.lines.map((x) => (
          <View key={x} style={[styles.line, { left: x, backgroundColor: color }]} />
        ))}
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  clip: { overflow: 'hidden' },
  line: { position: 'absolute', top: 0, bottom: 0, width: Border.width },
});
