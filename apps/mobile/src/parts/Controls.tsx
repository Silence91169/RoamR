import { type ReactNode } from 'react';
import { StyleSheet, Switch, View } from 'react-native';
import { Icon, type IconName } from '@/components/Icon';
import { Press } from '@/components/Press';
import { Txt } from '@/components/Txt';
import { useTheme } from '@/hooks/useTheme';
import { modes } from '@/lib/format';
import type { Mode } from '@/lib/types';

/** One line in a list. */
export function Row({ title, sub, left, right, onPress, tone, icon, label }: { title: string; sub?: string; left?: ReactNode; right?: ReactNode; icon?: IconName; onPress?: () => void; tone?: string; label?: string }) {
  const theme = useTheme();
  const inside = (
    <>
      {left ?? (icon && <Icon name={icon} color={tone ? theme[tone as 'alert'] as string : theme.sub} />)}
      <View style={styles.grow}>
        <Txt v="strong" c={tone} numberOfLines={2}>{title}</Txt>
        {sub && <Txt v="small" c="sub">{sub}</Txt>}
      </View>
      {right ?? (onPress && !tone && <Icon name="right" size={18} color={theme.sub} />)}
    </>
  );
  return onPress ? <Press onPress={onPress} scale={0.985} accessibilityLabel={label} style={styles.row}>{inside}</Press> : <View style={styles.row}>{inside}</View>;
}

export function Toggle({ label, sub, value, onChange, disabled }: { label: string; sub?: string; value: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  const theme = useTheme();
  return (
    <View style={styles.row}>
      <View style={styles.grow}>
        <Txt v="strong">{label}</Txt>
        {sub && <Txt v="small" c="sub">{sub}</Txt>}
      </View>
      <Switch
        accessibilityLabel={label}
        value={value}
        onValueChange={onChange}
        disabled={disabled}
        trackColor={{ false: theme.dark ? '#4A5B6C' : '#8A99A6', true: theme.dark ? '#1786B4' : theme.link }}
        thumbColor="#fff"
        {...{ activeThumbColor: '#fff' }}
      />
    </View>
  );
}

/** Pick one. */
export function Choice<T extends string>({ label, options, value, onChange }: { label: string; options: { value: T; label: string; sub?: string; icon?: IconName }[]; value: T | null; onChange: (v: T) => void }) {
  const theme = useTheme();
  const wide = options.some((o) => o.sub);
  return (
    <View role="radiogroup" aria-label={label} style={wide ? styles.stack : styles.wrap}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Press key={o.value} role="radio" aria-checked={on} onPress={() => onChange(o.value)} style={[wide ? styles.wide : styles.chip, { borderColor: on ? theme.link : theme.border, backgroundColor: on ? theme.raised : 'transparent' }]}>
            {o.icon && <Icon name={o.icon} size={20} color={on ? theme.link : theme.sub} />}
            <View style={wide && styles.grow}>
              <Txt v="small" style={styles.bold}>{o.label}</Txt>
              {o.sub && <Txt v="small" c="sub">{o.sub}</Txt>}
            </View>
            {wide && <View style={[styles.dot, { borderColor: on ? theme.link : theme.sub }]}>{on && <View style={[styles.dotOn, { backgroundColor: theme.link }]} />}</View>}
          </Press>
        );
      })}
    </View>
  );
}

const all = Object.entries(modes).map(([value, m]) => ({ value: value as Mode, label: m.label, icon: value as Mode }));
export const ModeChoice = ({ value, onChange }: { value: Mode | null; onChange: (m: Mode) => void }) => <Choice label="How you travel" options={all} value={value} onChange={onChange} />;

/** Pick any number. */
export function ModeChecks({ value, onChange }: { value: Mode[]; onChange: (m: Mode[]) => void }) {
  const theme = useTheme();
  return (
    <View style={styles.wrap}>
      {all.map((o) => {
        const on = value.includes(o.value);
        return (
          <Press key={o.value} role="checkbox" aria-checked={on} onPress={() => onChange(on ? value.filter((m) => m !== o.value) : [...value, o.value])} style={[styles.chip, { borderColor: on ? theme.link : theme.border, backgroundColor: on ? theme.raised : 'transparent' }]}>
            <Icon name={on ? 'check' : o.icon} size={20} color={on ? theme.link : theme.sub} />
            <Txt v="small" style={styles.bold}>{o.label}</Txt>
          </Press>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  grow: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 56, paddingVertical: 8 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  stack: { gap: 8 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 7, minHeight: 44, borderWidth: 1.5, borderRadius: 100, paddingHorizontal: 14 },
  wide: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, borderWidth: 1.5, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 10 },
  bold: { fontWeight: '600' },
  dot: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  dotOn: { width: 12, height: 12, borderRadius: 6 },
});
