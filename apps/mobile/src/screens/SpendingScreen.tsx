import { useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { Animated, Platform, StyleSheet, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';
import { Button } from '@/components/Button';
import { Field } from '@/components/Field';
import { Press } from '@/components/Press';
import { Txt } from '@/components/Txt';
import { useTheme } from '@/hooks/useTheme';
import { rpc } from '@/lib/api';
import { useData } from '@/lib/data';
import { dayOf } from '@/lib/format';
import { newId } from '@/lib/id';
import { useTrip } from '@/lib/queries';
import { confirm } from '@/parts/Confirm';
import { Toggle } from '@/parts/Controls';
import { Overlay } from '@/parts/Overlay';
import { Empty, Header, Note, Screen, Section, Status, TextAction } from '@/parts/Screen';
import { attempt } from '@/parts/Toast';
import { useMe } from '@/store/session';

type Share = { name: string | null; paise: number; mine: boolean };
type Expense = { id: string; label: string; paise: number; paid_by: string | null; payer: string | null; at: string; shares: Share[] };
type Spending = { budget: number | null; total: number; expenses: Expense[] };

const money = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 0 });
const rupees = (paise: number) => money.format(paise / 100);
const figures = { fontVariant: ['tabular-nums'] } as const;
const parsed = (value: string) => {
  const decimal = value.trim();
  if (!/^\d{1,7}(\.\d{1,2})?$/.test(decimal)) return null;
  const [whole, fraction = ''] = decimal.split('.');
  const result = Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
  return result >= 1 && result <= 100_000_000 ? result : null;
};

export function SpendingScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const me = useMe();
  const trip = useTrip(id);
  const query = useData<Spending>(`spending:${id}`, () => rpc('trip_spending', { trip: id }), { volatile: true, id, topics: ['trip', 'removed'] });
  const [form, setForm] = useState<'expense' | 'budget' | null>(null);
  const [selected, setSelected] = useState<Expense | null>(null);
  const [amount, setAmount] = useState('');
  const [title, setTitle] = useState('');
  const [split, setSplit] = useState(true);
  const [busy, setBusy] = useState(false);
  const mutation = useRef('');
  const data = query.error ? undefined : query.data;
  const editable = !!trip.data && ['upcoming', 'active', 'completed'].includes(trip.data.status);
  const organizer = editable && trip.data?.organizer === me;

  const open = (kind: 'expense' | 'budget') => {
    mutation.current = newId();
    setAmount(kind === 'budget' && data?.budget ? (data.budget / 100).toFixed(2) : '');
    setTitle('');
    setSplit(true);
    setForm(kind);
  };

  const value = parsed(amount);
  const save = async (clear = false) => {
    if (busy || (value === null && !clear)) return;
    setBusy(true);
    const ok = await attempt(async () => {
      if (form === 'budget') await rpc('set_trip_budget', { trip: id, budget: clear ? null : value });
      if (form === 'expense') await rpc('add_trip_expense', { trip: id, expense: mutation.current, title, amount: value, split_crew: split });
      await query.refresh();
    }, form === 'budget' ? 'Budget updated.' : 'Expense added.');
    setBusy(false);
    if (ok) setForm(null);
  };

  const remove = (expense: Expense) => {
    setSelected(null);
    confirm({ title: 'Remove this expense?', body: 'Its crew shares will be removed from the totals.', yes: 'Remove expense', run: () => attempt(async () => {
      await rpc('remove_trip_expense', { trip: id, expense: expense.id });
      await query.refresh();
    }, 'Expense removed.') });
  };

  return (
    <Screen header={<Header back title="Trip spending" sub={trip.data?.title} />}
      footer={editable && data ? <Button icon="plus" label="Add expense" onPress={() => open('expense')} /> : undefined}>
      <Status of={{ ...query, data }} />
      {data && (
        <>
          <BudgetCard spending={data} me={me} />
          {organizer && <TextAction label={data.budget ? 'Edit trip budget' : 'Set trip budget'} onPress={() => open('budget')} />}
          <Section title="Expenses">
            {!data.expenses.length && <Empty title="No expenses yet" body="Log fuel, food or a stay. You can split each item evenly with the crew." />}
            {data.expenses.map((expense) => <ExpenseRow key={expense.id} expense={expense} onPress={() => setSelected(expense)} />)}
          </Section>
          <Note>All expenses are in INR. RoamR records the split for your crew.</Note>
        </>
      )}
      <Overlay open={!!form} title={form === 'budget' ? 'Trip budget' : 'Add expense'} onClose={() => { if (!busy) setForm(null); }}>
        {form === 'expense' && <Field label="What was it for?" value={title} onChangeText={setTitle} maxLength={80} placeholder="Fuel at Khopoli" />}
        <Field label={form === 'budget' ? 'Trip budget in rupees' : 'Amount in rupees'} value={amount} onChangeText={setAmount} inputMode="decimal" maxLength={10} placeholder="0.00" />
        {form === 'expense' && <Toggle label="Split evenly with the crew" sub="Includes people who are approved members today." value={split} onChange={setSplit} />}
        <Button label="Save" disabled={busy || value === null || (form === 'expense' && !title.trim())} onPress={() => save()} />
        {form === 'budget' && !!data?.budget && <TextAction label="Remove budget" tone="alert" disabled={busy} onPress={() => save(true)} />}
      </Overlay>
      <Overlay open={!!selected && !!data} title={selected?.label ?? 'Expense'} onClose={() => setSelected(null)}>
        {selected && (
          <>
            <Txt v="title" style={figures}>{rupees(selected.paise)}</Txt>
            <Txt c="sub">Paid by {selected.payer ?? 'a former member'}</Txt>
            <Section title="Split">
              {selected.shares.map((share, index) => <Txt key={index} style={figures}>{share.mine ? 'You' : share.name ?? 'Former member'} · {rupees(share.paise)}</Txt>)}
            </Section>
            {selected.paid_by === me && <TextAction label="Remove expense" tone="alert" onPress={() => remove(selected)} />}
          </>
        )}
      </Overlay>
    </Screen>
  );
}

function ExpenseRow({ expense, onPress }: { expense: Expense; onPress: () => void }) {
  const theme = useTheme();
  return (
    <Press accessibilityLabel={`${expense.label}, ${rupees(expense.paise)}. View split`} onPress={onPress} style={[styles.expense, { backgroundColor: theme.surface, borderColor: theme.border }]}>
      <View style={styles.grow}>
        <Txt v="strong">{expense.label}</Txt>
        <Txt v="small" c="sub">{dayOf(expense.at)} · {expense.payer ?? 'Former member'}</Txt>
      </View>
      <Txt v="strong" style={figures}>{rupees(expense.paise)}</Txt>
    </Press>
  );
}

function BudgetCard({ spending, me }: { spending: Spending; me: string }) {
  const theme = useTheme();
  const reduce = useReducedMotion();
  const flip = useRef(new Animated.Value(0)).current;
  const [back, setBack] = useState(false);
  const boundary = 2 * Math.PI * 33;
  const percent = spending.budget ? Math.round(spending.total * 100 / spending.budget) : 0;
  const color = percent >= 100 ? (theme.dark ? '#FFC800' : '#825600') : (theme.dark ? '#58CC02' : '#25721A');
  const paid = spending.expenses.reduce((sum, e) => sum + (e.paid_by === me ? e.paise : 0), 0);
  const share = spending.expenses.reduce((sum, e) => sum + e.shares.reduce((amount, part) => amount + (part.mine ? part.paise : 0), 0), 0);
  const turnCard = () => {
    if (reduce) { setBack(!back); return; }
    const useNativeDriver = Platform.OS !== 'web';
    Animated.timing(flip, { toValue: 1, duration: 130, useNativeDriver }).start(({ finished }) => {
      if (!finished) return;
      setBack(!back);
      Animated.timing(flip, { toValue: 0, duration: 170, useNativeDriver }).start();
    });
  };

  return (
    <Animated.View style={{ transform: [{ perspective: 800 }, { rotateY: flip.interpolate({ inputRange: [0, 1], outputRange: ['0deg', back ? '90deg' : '-90deg'] }) }] }}>
      <Press onPress={turnCard} accessibilityLabel={back ? 'Show trip budget' : 'Show your share'}
        style={[styles.card, { borderColor: theme.border, backgroundColor: theme.surface }]}>
        <View style={styles.grow}>
          <Txt v="small" c="sub">{back ? 'Your share' : 'Trip spending'}</Txt>
          <Txt v="display" style={figures}>{rupees(back ? share : spending.total)}</Txt>
          <Txt v="small" c="sub">{back
            ? `You paid ${rupees(paid)} · ${paid >= share ? 'Paid ahead' : 'Still owed'} ${rupees(Math.abs(paid - share))}`
            : spending.budget ? `of ${rupees(spending.budget)} budget` : 'Set a budget to track how much is left'}</Txt>
          <Txt v="small" c="link">{back ? 'Show budget' : 'Show my share'}</Txt>
        </View>
        {!back && !!spending.budget && <View style={styles.ring}>
          <Svg width={78} height={78} accessibilityElementsHidden>
            <Circle cx={39} cy={39} r={33} stroke={theme.raised} strokeWidth={6} fill="none" />
            <Circle cx={39} cy={39} r={33} stroke={color} strokeWidth={6} fill="none" strokeDasharray={`${boundary * Math.min(percent, 100) / 100} ${boundary}`} transform="rotate(-90 39 39)" />
          </Svg>
          <Txt v="caption" c={color} style={[styles.percent, figures]}>{percent}%</Txt>
        </View>}
      </Press>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  grow: { flex: 1, minWidth: 0 },
  card: { borderRadius: 18, borderWidth: 1, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 12 },
  expense: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 12, borderWidth: 1, padding: 12 },
  ring: { width: 78, height: 78, alignItems: 'center', justifyContent: 'center' },
  percent: { position: 'absolute' },
});
