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
  /** Trail Orange as text. Orange means SOS or removal, never an ordinary action. */
  alert: string;
  /** Path Green as text, same treatment. */
  live: string;
  /** Dusk Purple as text, for groups and crew. */
  crew: string;
  asphalt: string;
  shadow: string;
};

export const darkTheme: Theme = {
  dark: true,
  bg: brand.deepNight,
  surface: '#1A2838',
  raised: '#26384C',
  text: '#FFFFFF',
  sub: '#A9B6C4',
  border: 'rgba(255,255,255,0.10)',
  link: brand.roamrBlue,
  alert: '#FF8A5E',
  live: '#3DD6A2',
  crew: '#B0A9FA',
  asphalt: '#2C3947',
  shadow: '0 6px 18px rgba(0,0,0,0.28)',
};

export const lightTheme: Theme = {
  dark: false,
  bg: brand.mistWhite,
  surface: '#FFFFFF',
  raised: '#E2EDF6',
  text: brand.deepNight,
  sub: '#4B5A68',
  border: 'rgba(15,25,35,0.12)',
  link: '#0A6E98',
  alert: '#B53D12',
  live: '#12694E',
  crew: brand.duskPurple,
  asphalt: '#46535F',
  shadow: '0 6px 18px rgba(15,25,35,0.10)',
};

/** Fills that carry white text or icons, all at 4.5:1 or better. */
export const fill = { sos: '#D14A1C', sign: '#0B6E4F', traveler: '#0A7CAB', crew: '#6457D6', offline: '#5F6B77', other: '#4C6072' } as const;

export const mapPalette = {
  dark: {
    land: '#16222F', water: '#0A1D2B', forest: '#17302F', minor: '#26374A', primary: '#33485D',
    highway: '#506A83', label: '#D6E0E9', halo: '#101A25', route: '#35D6A0', casing: '#0B131B',
  },
  light: {
    land: '#E9F1F6', water: '#B5D8EC', forest: '#D3E8DC', minor: '#FFFFFF', primary: '#FFFFFF',
    highway: '#FFFFFF', label: '#2C3B48', halo: '#F4F9FC', route: '#138A64', casing: '#FFFFFF',
  },
} as const;
