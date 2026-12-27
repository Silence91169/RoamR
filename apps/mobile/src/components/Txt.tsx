import { Text, type TextProps } from 'react-native';
import { useTheme } from '@/hooks/useTheme';

const variants = {
  title: { fontSize: 24, fontWeight: '700', letterSpacing: -0.4 },
  heading: { fontSize: 18, fontWeight: '600', letterSpacing: -0.2 },
  strong: { fontSize: 16, fontWeight: '600' },
  body: { fontSize: 16, lineHeight: 24 },
  small: { fontSize: 14, lineHeight: 20 },
  caption: { fontSize: 12.5, lineHeight: 17 },
} as const;

type Props = TextProps & { v?: keyof typeof variants; c?: 'text' | 'sub' | 'link' | 'action' | 'live' | (string & {}) };

export function Txt({ v = 'body', c = 'text', style, ...rest }: Props) {
  const theme = useTheme();
  const color = c in theme ? (theme[c as 'text'] as string) : c;
  return <Text {...rest} style={[variants[v], { color }, style]} />;
}
