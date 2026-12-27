// Values from Docs/brand-tokens.md.
export const brand = {
  deepNight: '#0F1923',
  roamrBlue: '#1DBEFC',
  trailOrange: '#FF6B35',
  pathGreen: '#1D9E75',
  mistWhite: '#F0F8FF',
  duskPurple: '#534AB7',
  smokeGray: '#888780',
} as const;

export type Theme = {
  dark: boolean;
  bg: string;
  surface: string;
  raised: string;
  text: string;
  sub: string;
  border: string;
  /** Roamr Blue as text: darkened on light backgrounds so it stays readable. */
  link: string;
  /** Trail Orange as text, same treatment. */
  action: string;
  /** Path Green as text, same treatment. */
  live: string;
  bubble: string;
};

export const darkTheme: Theme = {
  dark: true,
  bg: brand.deepNight,
  surface: '#1A2635',
  raised: '#243347',
  text: '#FFFFFF',
  sub: '#9AA3AD',
  border: 'rgba(255,255,255,0.08)',
  link: brand.roamrBlue,
  action: brand.trailOrange,
  live: '#35C795',
  bubble: '#1A2635',
};

export const lightTheme: Theme = {
  dark: false,
  bg: brand.mistWhite,
  surface: '#FFFFFF',
  raised: '#E4EEF6',
  text: brand.deepNight,
  sub: '#5F5E5A',
  border: 'rgba(15,25,35,0.10)',
  link: '#0A7CAB',
  action: '#C94A17',
  live: '#15795A',
  bubble: '#E3E8EC',
};

export const mapPalette = {
  dark: {
    land: '#15212E', water: '#0B131B', forest: '#172B30', minor: '#223141', primary: '#2B3C4F',
    highway: '#40566D', label: '#A9B7C4', halo: '#15212E',
  },
  light: {
    land: '#E9F1F6', water: '#C3DDEC', forest: '#D8E9E0', minor: '#FFFFFF', primary: '#FFFFFF',
    highway: '#FFFFFF', label: '#41525F', halo: '#E9F1F6',
  },
} as const;
