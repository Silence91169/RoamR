import * as SecureStore from 'expo-secure-store';

const PART = 1800;

/** Session storage in the phone's keychain, split up because one entry should stay under 2 KB. */
export const sessionStorage = {
  async getItem(key: string) {
    const parts = Number(await SecureStore.getItemAsync(`${key}.n`));
    if (!parts) return null;
    const all = await Promise.all(Array.from({ length: parts }, (_, i) => SecureStore.getItemAsync(`${key}.${i}`)));
    return all.includes(null) ? null : all.join('');
  },
  async setItem(key: string, value: string) {
    const parts = Math.ceil(value.length / PART);
    await Promise.all(Array.from({ length: parts }, (_, i) => SecureStore.setItemAsync(`${key}.${i}`, value.slice(i * PART, (i + 1) * PART))));
    await SecureStore.setItemAsync(`${key}.n`, String(parts));
  },
  async removeItem(key: string) {
    const parts = Number(await SecureStore.getItemAsync(`${key}.n`));
    await SecureStore.deleteItemAsync(`${key}.n`);
    await Promise.all(Array.from({ length: parts || 0 }, (_, i) => SecureStore.deleteItemAsync(`${key}.${i}`)));
  },
};
