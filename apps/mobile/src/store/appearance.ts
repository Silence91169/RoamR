import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export type Appearance = 'auto' | 'light' | 'dark';

/** The theme choice stays on the device. It is shared by the app and the demo. */
export const useAppearance = create<{ appearance: Appearance; setAppearance: (a: Appearance) => void }>()(
  persist((set) => ({ appearance: 'auto', setAppearance: (appearance) => set({ appearance }) }), {
    name: 'roamr.appearance',
    storage: createJSONStorage(() => AsyncStorage),
  }),
);
