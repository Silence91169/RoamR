import { useTheme } from '@/hooks/useTheme';

export type WhenProps = { value: string | null; onChange: (v: string) => void };

/** Browsers have their own date and time pickers, which work with a keyboard and a screen reader. */
export function WhenField({ value, onChange }: WhenProps) {
  const theme = useTheme();
  const [date = '', time = ''] = (value ?? '').split('T');
  const look = { height: 54, boxSizing: 'border-box', border: 0, borderRadius: 14, padding: '0 14px', fontSize: 16, fontFamily: '-apple-system, system-ui, Roboto, sans-serif', color: theme.text, background: theme.raised, colorScheme: theme.dark ? 'dark' : 'light', minWidth: 0 } as const;
  const today = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  return (
    <div style={{ display: 'flex', gap: 10 }}>
      <input aria-label="Departure date" type="date" min={today} value={date} onChange={(e) => e.target.value && onChange(`${e.target.value}T${time.slice(0, 5) || '07:00'}`)} style={{ ...look, flex: 3 }} />
      <input aria-label="Departure time" type="time" value={time.slice(0, 5)} onChange={(e) => e.target.value && onChange(`${date || today}T${e.target.value}`)} style={{ ...look, flex: 2 }} />
    </div>
  );
}
