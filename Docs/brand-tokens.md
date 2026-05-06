# Roamr — Brand Tokens (NativeWind / React Native ready)

## Colors
```ts
// constants/colors.ts
export const colors = {
  // Core
  deepNight:   '#0F1923',
  roamrBlue:   '#1DBEFC',
  trailOrange: '#FF6B35',
  pathGreen:   '#1D9E75',
  mistWhite:   '#F0F8FF',
  duskPurple:  '#534AB7',
  smokeGray:   '#888780',

  // Semantic
  background: {
    dark:  '#0F1923',
    light: '#F0F8FF',
  },
  surface: {
    dark:  '#1A2635',
    light: '#FFFFFF',
  },
  text: {
    primary:   { dark: '#FFFFFF',  light: '#0F1923' },
    secondary: { dark: '#888780',  light: '#5F5E5A' },
    accent:    '#1DBEFC',
  },
  border: {
    dark:  'rgba(255,255,255,0.08)',
    light: 'rgba(15,25,35,0.10)',
  },
  sos:     '#FF6B35',
  online:  '#1D9E75',
  offline: '#888780',
}
```

## Typography
```ts
// constants/typography.ts
export const typography = {
  display:  { fontSize: 36, fontWeight: '700', letterSpacing: -1 },
  heading1: { fontSize: 22, fontWeight: '500' },
  heading2: { fontSize: 18, fontWeight: '500' },
  body:     { fontSize: 16, fontWeight: '400', lineHeight: 27.2 },
  label:    { fontSize: 12, fontWeight: '400', letterSpacing: 1.5 },
  caption:  { fontSize: 11, fontWeight: '400' },
}
```

## Spacing
```ts
// constants/spacing.ts
export const spacing = {
  screenPadding: 20,
  cardRadius:    12,
  buttonRadius:  100,
  tabBarHeight:  64,
  touchTarget:   44,
  xs: 4,  sm: 8,  md: 16,  lg: 24,  xl: 32,  xxl: 48,
}
```

## NativeWind class map
```
bg-[#0F1923]   → Deep Night background
bg-[#F0F8FF]   → Mist White background
bg-[#1DBEFC]   → Roamr Blue accent
bg-[#FF6B35]   → Trail Orange CTA / SOS
bg-[#1D9E75]   → Path Green success
bg-[#534AB7]   → Dusk Purple groups
text-[#1DBEFC] → accent text
rounded-full   → pill buttons
rounded-xl     → cards (12px)
px-5           → screen horizontal padding (20px)
h-16           → tab bar (64px)
```
