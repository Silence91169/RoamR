import { createContext, createElement, use, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';
import { darkTheme, lightTheme } from '@/constants/colors';
import { useApp } from '@/store/useApp';

const AlwaysDark = createContext(false);

/** Map and SOS screens stay dark whatever the app theme is. */
export function ForceDark({ children }: { children: ReactNode }) {
  return createElement(AlwaysDark.Provider, { value: true }, children);
}

export function useTheme() {
  const system = useColorScheme();
  const mode = useApp((s) => s.appearance);
  const dark = use(AlwaysDark) || (mode === 'auto' ? system !== 'light' : mode === 'dark');
  return dark ? darkTheme : lightTheme;
}
