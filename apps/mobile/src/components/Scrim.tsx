import { StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

/** Fades a map into the colour behind the text that sits on it. */
export function Scrim({ color, height, from = 'top' }: { color: string; height: number; from?: 'top' | 'bottom' }) {
  const id = `scrim${from}${color.replace(/\W/g, '')}`;
  return (
    <View pointerEvents="none" style={[styles.box, { height }, from === 'top' ? { top: 0 } : { bottom: 0 }]}>
      <Svg width="100%" height="100%">
        <Defs>
          <LinearGradient id={id} x1="0" x2="0" y1={from === 'top' ? '0' : '1'} y2={from === 'top' ? '1' : '0'}>
            <Stop offset="0" stopColor={color} stopOpacity={0.96} />
            <Stop offset="0.55" stopColor={color} stopOpacity={0.72} />
            <Stop offset="1" stopColor={color} stopOpacity={0} />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({ box: { position: 'absolute', left: 0, right: 0 } });
