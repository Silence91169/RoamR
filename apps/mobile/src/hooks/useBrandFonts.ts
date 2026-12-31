import { useFonts } from 'expo-font';

export const brandFonts = {
  body: 'AnekLatin-Regular',
  strong: 'AnekLatin-Semibold',
  display: 'AnekLatin-CondensedBold',
} as const;

export function useBrandFonts() {
  return useFonts({
    [brandFonts.body]: require('../../assets/fonts/AnekLatin-Regular.ttf'),
    [brandFonts.strong]: require('../../assets/fonts/AnekLatin-Semibold.ttf'),
    [brandFonts.display]: require('../../assets/fonts/AnekLatin-CondensedBold.ttf'),
  });
}
