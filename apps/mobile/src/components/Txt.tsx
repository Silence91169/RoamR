import { Text, type TextProps } from 'react-native';
import { useTheme } from '@/hooks/useTheme';

/** Overpass descends from highway sign lettering. It sets names, numbers and titles; everything you read stays in the system font. */
export const sign = { bold: 'Overpass-Bold', heavy: 'Overpass-ExtraBold' } as const;

const variants = {
  display: { fontFamily: sign.heavy, fontSize: 34, lineHeight: 40, letterSpacing: -0.5 },
  title: { fontFamily: sign.heavy, fontSize: 28, lineHeight: 34, letterSpacing: -0.3 },
  heading: { fontFamily: sign.bold, fontSize: 21, lineHeight: 27, letterSpacing: -0.1 },
  number: { fontFamily: sign.bold, fontSize: 18, lineHeight: 23, fontVariant: ['tabular-nums'] },
  strong: { fontSize: 17, lineHeight: 23, fontWeight: '600' },
  body: { fontSize: 16, lineHeight: 24 },
  small: { fontSize: 15, lineHeight: 21 },
  caption: { fontSize: 14, lineHeight: 19 },
} as const;

type Props = TextProps & { v?: keyof typeof variants; c?: 'text' | 'sub' | 'link' | 'alert' | 'live' | 'crew' | (string & {}) };

export function Txt({ v = 'body', c = 'text', style, ...rest }: Props) {
  const theme = useTheme();
  const color = c in theme ? (theme[c as 'text'] as string) : c;
  return <Text {...rest} style={[variants[v] as object, { color }, style]} />;
}
