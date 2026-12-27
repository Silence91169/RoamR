import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { brand, fill } from '@/constants/colors';
import type { Person } from '@/demo/data/people';
import { Icon } from '@/components/Icon';
import { Press } from '@/components/Press';
import { Pulse } from '@/components/Pulse';
import { sign, Txt } from '@/components/Txt';

/** You: a round dot, so it never reads as one of the pins. Hollow while your location is hidden. */
export function MeDot({ sos, hidden, size = 28 }: { sos?: boolean; hidden?: boolean; size?: number }) {
  const color = sos ? fill.sos : hidden ? brand.deepNight : brand.roamrBlue;
  return (
    <View pointerEvents="none" style={styles.center}>
      {!hidden && !sos && <Pulse size={92} color={color} />}
      <View style={[styles.me, { width: size, height: size, borderRadius: size, backgroundColor: color, borderStyle: hidden ? 'dashed' : 'solid' }]}>
        {hidden && <Icon name="hidden" size={14} color="#fff" weight={2.4} />}
      </View>
    </View>
  );
}

/** SOS rings, kept apart from the dot so they can sit under the pins around it. */
export const SosRings = () => <View pointerEvents="none" style={styles.center}><Pulse size={230} color={brand.trailOrange} rings={3} /></View>;

const PIN = 38;
const TAIL = 9;

/** Map pin for a person. The tip marks the spot: purple for crew, blue for travelers, grey offline, orange for an SOS. */
export function PersonDot({ who, crew, selected, sos, bare, small, onPress }: { who: Person; crew?: boolean; /** No name tag. */ bare?: boolean; /** A plain dot, for when the map is zoomed out. */ small?: boolean; selected?: boolean; sos?: boolean; onPress?: () => void }) {
  const color = sos ? fill.sos : who.offline ? fill.offline : crew ? fill.crew : fill.traveler;
  if (small && !selected && !sos) {
    return (
      <Press onPress={onPress} disabled={!onPress} accessibilityLabel={who.name} scale={0.9} style={styles.center}>
        <TinyDot size={17} color={color} />
      </Press>
    );
  }
  const d = selected || sos ? PIN + 10 : PIN;
  const h = d + TAIL;
  const label = sos ? `${who.name} needs help` : (crew && !bare) || selected ? `${who.name}${who.offline ? ', offline' : ''}` : undefined;
  return (
    <View pointerEvents="box-none" style={styles.anchor}>
      {sos && <Pulse size={130} color={brand.trailOrange} rings={2} />}
      <Press onPress={onPress} disabled={!onPress} accessibilityLabel={who.name} scale={0.92} style={[styles.pin, { width: d + 6, height: h + 3, left: -(d + 6) / 2 }]}>
        <Svg width={20} height={TAIL + 5} viewBox="0 0 20 14" style={styles.tail}>
          <Path d="M1 0h18l-9 14z" fill="#fff" />
        </Svg>
        <View style={[styles.head, { width: d, height: d, borderRadius: d, backgroundColor: color }]}>
          <Txt c="#fff" style={{ fontFamily: sign.bold, fontSize: d * 0.45, lineHeight: d * 0.6 }}>{who.name[0]}</Txt>
        </View>
      </Press>
      {label && (
        <View pointerEvents="none" style={styles.tagHost}>
          <View style={[styles.tag, sos && { backgroundColor: fill.sos }]}>
            <Txt v="caption" c="#fff" numberOfLines={1} style={styles.tagText}>{label}</Txt>
          </View>
        </View>
      )}
    </View>
  );
}

/** Small static dot for map previews. */
export function TinyDot({ color = brand.roamrBlue, size = 11 }: { color?: string; size?: number }) {
  return <View style={[styles.dot, { width: size, height: size, backgroundColor: color }]} />;
}

const styles = StyleSheet.create({
  center: { width: 44, height: 44, flexShrink: 0, alignItems: 'center', justifyContent: 'center' },
  me: { borderWidth: 4, borderColor: '#fff', alignItems: 'center', justifyContent: 'center', boxShadow: '0 2px 6px rgba(0,0,0,0.35)' },
  anchor: { width: 0, height: 0, alignItems: 'center', justifyContent: 'center' },
  pin: { position: 'absolute', bottom: 0, alignItems: 'center' },
  head: { borderWidth: 3, borderColor: '#fff', alignItems: 'center', justifyContent: 'center', boxShadow: '0 2px 6px rgba(0,0,0,0.35)' },
  tail: { position: 'absolute', bottom: 0 },
  tagHost: { position: 'absolute', top: 5, width: 200, left: -100, alignItems: 'center' },
  tag: { paddingHorizontal: 9, paddingVertical: 2, borderRadius: 7, backgroundColor: 'rgba(11,19,27,0.88)' },
  tagText: { fontWeight: '700' },
  dot: { borderRadius: 20, borderWidth: 2.5, borderColor: '#fff', flexShrink: 0 },
});
