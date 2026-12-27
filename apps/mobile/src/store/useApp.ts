import { create } from 'zustand';
import type { RouteKey } from '@/lib/geo';

export type Group = { id: string; name: string; members: string[]; live: boolean; last: string; past?: boolean };

export type Message = { id: string; from: string; at: string } & (
  | { kind: 'text'; text: string }
  | { kind: 'system'; text: string }
  | { kind: 'location'; until: number }
  | { kind: 'route'; route: RouteKey }
  | { kind: 'sos'; resolved?: boolean }
);

export type SavedRoute = { id: string; route: RouteKey; name: string; tab: 'mine' | 'shared' | 'group'; people: string[]; group?: string };
type NewMessage = Message extends infer M ? (M extends Message ? Omit<M, 'id' | 'at'> : never) : never;
export type Appearance = 'auto' | 'light' | 'dark';
export type Toast = { id: number; text: string; action?: { label: string; href: string } };

export const LIVE_GROUP = 'lonavala';

let seq = 0;
const uid = () => `n${++seq}`;
const clock = () => new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });

const initial = () => ({
  /** Seconds the simulated trip has been running. */
  t: 0,
  tracking: false,
  appearance: 'auto' as Appearance,
  connected: [] as string[],
  groups: [
    { id: LIVE_GROUP, name: 'Lonavala Weekend', members: ['priya', 'leo', 'aman', 'mia'], live: true, last: 'Active now' },
    { id: 'goa', name: 'Goa Bikepackers', members: ['aanya', 'karan', 'mira', 'priya', 'dev'], live: false, last: 'Yesterday' },
    { id: 'himalaya', name: "Himalayan Trek '26", members: ['dev', 'sana', 'leo'], live: false, last: 'June', past: true },
    { id: 'hampi', name: 'Hampi Boulders', members: ['tara', 'neel'], live: false, last: 'October', past: true },
  ] as Group[],
  messages: {
    [LIVE_GROUP]: [
      { id: 'a1', from: 'me', at: '6:02 AM', kind: 'system', text: 'Group created by you' },
      { id: 'a2', from: 'priya', at: '6:10 AM', kind: 'text', text: 'Morning! Leaving Dadar now. Who is awake?' },
      { id: 'a3', from: 'leo', at: '6:11 AM', kind: 'text', text: 'Awake is a strong word' },
      { id: 'a4', from: 'me', at: '6:12 AM', kind: 'text', text: 'Fuelled up. Same route as last time?' },
      { id: 'a5', from: 'priya', at: '6:13 AM', kind: 'route', route: 'Mumbai-Lonavala' },
      { id: 'a6', from: 'aman', at: '6:20 AM', kind: 'text', text: 'Bit behind you all, tents are heavy. Tracking you on the map.' },
      { id: 'a7', from: 'leo', at: '7:31 AM', kind: 'location', until: 900 },
    ],
    goa: [
      { id: 'b1', from: 'karan', at: 'Yesterday', kind: 'system', text: 'Karan created the group' },
      { id: 'b2', from: 'aanya', at: 'Yesterday', kind: 'text', text: 'Second week of January works for me' },
      { id: 'b3', from: 'me', at: 'Yesterday', kind: 'text', text: 'Same. Let us lock it this weekend.' },
    ],
    himalaya: [{ id: 'c1', from: 'dev', at: '14 Jun', kind: 'text', text: 'Best sunrise of my life. Until next year.' }],
    hampi: [{ id: 'd1', from: 'tara', at: '19 Oct', kind: 'text', text: 'Photos are up in the shared album' }],
  } as Record<string, Message[]>,
  typing: {} as Record<string, string | undefined>,
  routes: [
    { id: 'r1', route: 'Mumbai-Lonavala', name: 'Lonavala by sunrise', tab: 'mine', people: ['priya', 'leo', 'aman', 'mia'] },
    { id: 'r2', route: 'Mumbai-Alibag', name: 'Alibag the long way', tab: 'mine', people: ['priya'] },
    { id: 'r3', route: 'Lonavala-Karjat', name: 'Down the ghat to Karjat', tab: 'shared', people: ['dev'] },
    { id: 'r4', route: 'Mumbai-Matheran', name: 'Matheran day trip', tab: 'shared', people: ['tara'] },
    { id: 'r5', route: 'Lonavala-Pune', name: 'Sunday run to Pune', tab: 'group', people: ['priya', 'leo'], group: 'Lonavala Weekend' },
  ] as SavedRoute[],
  contacts: [
    { id: 'k1', name: 'Maa' },
    { id: 'k2', name: 'Rohan' },
  ],
  settings: { sharing: true, visible: true, notifications: true },
  sos: false,
  /** Aman's scripted alert: waiting, showing its banner, or seen. */
  incoming: 'waiting' as 'waiting' | 'showing' | 'seen',
  toast: null as Toast | null,
  /** Whether the note about what the demo simulates is open. */
  about: false,
});

type State = ReturnType<typeof initial> & {
  start: () => void;
  tick: () => void;
  reset: () => void;
  setAppearance: (a: Appearance) => void;
  connect: (id: string) => void;
  send: (group: string, message: NewMessage) => void;
  createGroup: (name: string, invited: string[]) => string;
  saveRoute: (route: RouteKey, group?: string) => void;
  addContact: (name: string) => void;
  removeContact: (id: string) => void;
  toggle: (key: 'sharing' | 'visible' | 'notifications') => void;
  setSos: (on: boolean) => void;
  setAbout: (on: boolean) => void;
  dismissIncoming: () => void;
  say: (text: string, action?: Toast['action']) => void;
  clearToast: (id: number) => void;
};

const REPLIES: Record<string, [string, string][]> = {
  [LIVE_GROUP]: [
    ['priya', 'Tea at Khopoli before the climb?'],
    ['leo', 'Right behind you'],
    ['aman', 'Give me ten minutes, almost there'],
    ['priya', 'Fog on the ghat, go slow'],
  ],
};
const REPLY_FALLBACK = ['Sounds good to me', 'Count me in', 'On it'];

export const useApp = create<State>()((set, get) => {
  const later = (ms: number, run: () => void) => {
    const era = resets;
    setTimeout(() => era === resets && run(), ms);
  };
  let resets = 0;

  const push = (group: string, message: NewMessage) =>
    set((s) => ({
      messages: { ...s.messages, [group]: [...(s.messages[group] ?? []), { ...message, id: uid(), at: clock() } as Message] },
      groups: s.groups.map((g) => (g.id === group ? { ...g, last: 'Active now' } : g)),
    }));

  const reply = (group: string, from: string, text: string, delay = 900) => {
    later(delay, () => set((s) => ({ typing: { ...s.typing, [group]: from } })));
    later(delay + 1500, () => {
      set((s) => ({ typing: { ...s.typing, [group]: undefined } }));
      push(group, { kind: 'text', from, text });
    });
  };
  const replied: Record<string, number> = {};

  return {
    ...initial(),
    start: () => set({ tracking: true }),
    tick: () => {
      const { t, tracking, incoming, sos } = get();
      if (!tracking) return;
      set({ t: t + 1 });
      if (t > 45 && incoming === 'waiting' && !sos) {
        push(LIVE_GROUP, { kind: 'sos', from: 'aman' });
        set({ incoming: 'showing' });
      }
    },
    reset: () => {
      resets++;
      Object.keys(replied).forEach((k) => delete replied[k]);
      set((s) => ({ ...initial(), appearance: s.appearance }));
    },
    setAppearance: (appearance) => set({ appearance }),
    connect: (id) => set((s) => ({ connected: s.connected.includes(id) ? s.connected.filter((c) => c !== id) : [...s.connected, id] })),
    send: (group, message) => {
      const pendingSos = get().messages[group]?.some((m) => m.kind === 'sos' && !m.resolved);
      push(group, message);
      const members = get().groups.find((g) => g.id === group)?.members ?? [];
      if (!members.length) return;
      if (pendingSos) {
        reply(group, 'aman', 'Flat tyre, but I am safe. Marking the alert as resolved.');
        later(2500, () =>
          set((s) => ({ messages: { ...s.messages, [group]: s.messages[group].map((m) => (m.kind === 'sos' ? { ...m, resolved: true } : m)) } })),
        );
        return;
      }
      const n = (replied[group] = (replied[group] ?? -1) + 1);
      const script = REPLIES[group];
      if (script) reply(group, ...script[n % script.length]);
      else reply(group, members[n % members.length], REPLY_FALLBACK[n % REPLY_FALLBACK.length]);
    },
    createGroup: (name, invited) => {
      const id = uid();
      set((s) => ({
        groups: [{ id, name, members: [], live: true, last: 'Active now' }, ...s.groups],
        messages: { ...s.messages, [id]: [{ id: uid(), from: 'me', at: clock(), kind: 'system', text: 'Group created by you' }] },
      }));
      invited.forEach((who, i) =>
        later(1800 + i * 1400, () => {
          set((s) => ({ groups: s.groups.map((g) => (g.id === id ? { ...g, members: [...g.members, who] } : g)) }));
          push(id, { kind: 'system', from: who, text: `${who[0].toUpperCase()}${who.slice(1)} joined the group` });
        }),
      );
      return id;
    },
    saveRoute: (route, groupId) => {
      const group = get().groups.find((g) => g.id === groupId);
      const [from, to] = route.split('-');
      set((s) => ({
        routes: [{ id: uid(), route, name: `${from} to ${to}`, tab: 'mine', people: group?.members ?? [] }, ...s.routes],
      }));
      if (group) push(group.id, { kind: 'route', from: 'me', route });
      get().say(group ? `Shared with ${group.name}` : 'Route saved', group && { label: 'Open chat', href: `/chat/${group.id}` });
    },
    addContact: (name) => set((s) => ({ contacts: [...s.contacts, { id: uid(), name }] })),
    removeContact: (id) => set((s) => ({ contacts: s.contacts.filter((c) => c.id !== id) })),
    toggle: (key) => set((s) => ({ settings: { ...s.settings, [key]: !s.settings[key] } })),
    setSos: (sos) => set({ sos }),
    setAbout: (about) => set({ about }),
    dismissIncoming: () => set({ incoming: 'seen' }),
    say: (text, action) => {
      const id = ++seq;
      set({ toast: { id, text, action } });
      setTimeout(() => get().clearToast(id), 3500);
    },
    clearToast: (id) => set((s) => (s.toast?.id === id ? { toast: null } : s)),
  };
});
