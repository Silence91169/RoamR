import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { Button } from '@/components/Button';
import { Overlay } from './Overlay';
import { tripDay, tripTime } from '@/lib/format';

/** `value` is a wall-clock time such as 2027-01-24T06:30, or null. */
export type WhenProps = { value: string | null; onChange: (v: string) => void };

const pad = (n: number) => String(n).padStart(2, '0');
const write = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
const start = () => { const d = new Date(Date.now() + 864e5); d.setHours(7, 0, 0, 0); return d; };

export function WhenField({ value, onChange }: WhenProps) {
  const [open, setOpen] = useState<'date' | 'time' | null>(null);
  const date = value ? new Date(value) : start();
  const pick = (mode: 'date' | 'time') => {
    if (Platform.OS === 'ios') return setOpen(mode);
    DateTimePickerAndroid.open({ value: date, mode, minimumDate: mode === 'date' ? new Date() : undefined, onChange: (e, d) => { if (e.type === 'set' && d) onChange(write(d)); } });
  };
  return (
    <>
      <View style={styles.row}>
        <Button kind="tonal" icon="calendar" label={value ? tripDay(value, true) : 'Choose a date'} onPress={() => pick('date')} style={styles.grow} />
        <Button kind="tonal" label={value ? tripTime(value) : 'Time'} onPress={() => pick('time')} />
      </View>
      <Overlay nested open={!!open} title={open === 'time' ? 'Departure time' : 'Departure date'} onClose={() => setOpen(null)} footer={<Button label="Done" onPress={() => { if (!value) onChange(write(date)); setOpen(null); }} />}>
        {open && <DateTimePicker value={date} mode={open} display={open === 'date' ? 'inline' : 'spinner'} minimumDate={open === 'date' ? new Date() : undefined} onChange={(_, d) => d && onChange(write(d))} />}
      </Overlay>
    </>
  );
}
const styles = StyleSheet.create({ row: { flexDirection: 'row', gap: 10 }, grow: { flex: 1 } });
