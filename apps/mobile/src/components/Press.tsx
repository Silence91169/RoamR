import { useState } from 'react';
import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { cubicBezier } from 'react-native-reanimated';

const APressable = Animated.createAnimatedComponent(Pressable);
const EASE = cubicBezier(0.23, 1, 0.32, 1);

type Props = Omit<PressableProps, 'style'> & { style?: StyleProp<ViewStyle>; scale?: number };

/** Pressable that gives feedback the moment a finger lands. */
export function Press({ style, scale = 0.97, onPressIn, onPressOut, ...rest }: Props) {
  const [down, setDown] = useState(false);
  return (
    <APressable
      accessibilityRole="button"
      {...rest}
      onPressIn={(e) => {
        setDown(true);
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        setDown(false);
        onPressOut?.(e);
      }}
      style={[
        style,
        {
          transform: [{ scale: down ? scale : 1 }],
          transitionProperty: 'transform',
          transitionDuration: 130,
          transitionTimingFunction: EASE,
        },
      ]}
    />
  );
}
