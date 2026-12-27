import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';
import { brand } from '@/constants/colors';

export type Mood = 'normal' | 'happy' | 'group' | 'offline' | 'sos' | 'sad' | 'proud';

const stroke = { fill: 'none', stroke: '#fff', strokeWidth: 2.5, strokeLinecap: 'round' } as const;

function Eyes({ look = 1 }: { look?: number }) {
  return (
    <>
      <Circle cx={41} cy={40} r={5} fill="#fff" />
      <Circle cx={59} cy={40} r={5} fill="#fff" />
      <Circle cx={42} cy={40 + look} r={2.5} fill={brand.deepNight} />
      <Circle cx={60} cy={40 + look} r={2.5} fill={brand.deepNight} />
    </>
  );
}

const Cheeks = () => (
  <>
    <Ellipse cx={33} cy={53} rx={6} ry={3.6} fill={brand.trailOrange} opacity={0.45} />
    <Ellipse cx={67} cy={53} rx={6} ry={3.6} fill={brand.trailOrange} opacity={0.45} />
  </>
);

/** Roamy, drawn from the geometry in Logo/Moods. Sad and proud follow Docs/roamy-moods.md. */
export function Roamy({ mood = 'normal', size = 120 }: { mood?: Mood; size?: number }) {
  const body = mood === 'offline' ? '#8A8A8A' : mood === 'sos' ? brand.trailOrange : brand.roamrBlue;
  return (
    <Svg width={size} height={size * 0.96} viewBox={mood === 'group' ? '4 4 108 100' : '0 4 100 100'}>
      <Circle cx={50} cy={48} r={40} fill={body} />
      <Path d="M50 100 35 72h30z" fill={body} />
      <Circle cx={50} cy={44} r={27} fill={mood === 'offline' ? '#3A3A3A' : brand.deepNight} />
      {(mood === 'normal' || mood === 'group') && (
        <>
          <Eyes />
          <Path d="M40 52Q50 61 60 52" {...stroke} />
        </>
      )}
      {mood === 'happy' && (
        <>
          <Path d="M37 39Q41 34 45 39M55 39Q59 34 63 39M38 52Q50 65 62 52" {...stroke} />
          <Cheeks />
        </>
      )}
      {mood === 'proud' && (
        <>
          <Path d="M41 33l2 4.5 5 .5-3.7 3.3 1.1 4.9-4.4-2.6-4.4 2.6 1.1-4.9L34 38l5-.5zM59 33l2 4.5 5 .5-3.7 3.3 1.1 4.9-4.4-2.6-4.4 2.6 1.1-4.9L52 38l5-.5z" fill="#fff" />
          <Path d="M39 51h22q-2 12-11 12T39 51" fill="#fff" />
          <Cheeks />
        </>
      )}
      {mood === 'sad' && (
        <>
          <Eyes look={2} />
          <Path d="M35 33l9-2M65 33l-9-2M42 57Q50 50 58 57" {...stroke} />
          <Path d="M36 48q-3.5 5 0 6.5 3.5-1.5 0-6.5" fill={brand.roamrBlue} />
        </>
      )}
      {mood === 'offline' && (
        <G>
          <Ellipse cx={41} cy={41} rx={5} ry={3} fill="#fff" />
          <Ellipse cx={59} cy={41} rx={5} ry={3} fill="#fff" />
          <Circle cx={42} cy={41} r={2} fill="#3A3A3A" />
          <Circle cx={60} cy={41} r={2} fill="#3A3A3A" />
          <Path d="M41 53Q50 56 59 53" {...stroke} strokeWidth={2} />
        </G>
      )}
      {mood === 'sos' && (
        <>
          <Rect x={47} y={30} width={6} height={18} rx={3} fill={brand.trailOrange} />
          <Circle cx={50} cy={55} r={3.5} fill={brand.trailOrange} />
        </>
      )}
      {mood === 'group' && (
        <>
          <Circle cx={92} cy={26} r={16} fill={brand.trailOrange} />
          <Circle cx={92} cy={26} r={10} fill={brand.deepNight} />
          <Circle cx={92} cy={26} r={4} fill={brand.trailOrange} />
        </>
      )}
    </Svg>
  );
}
