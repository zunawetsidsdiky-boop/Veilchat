import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { generateIdentity, type Identity } from '@/p2p/identity';

const SECRET_KEY = 'echat.identity.secret';

async function saveSecret(value: string) {
  if (Platform.OS === 'web') await AsyncStorage.setItem(SECRET_KEY, value);
  else await SecureStore.setItemAsync(SECRET_KEY, value);
}

export async function loadSecret(): Promise<string | null> {
  if (Platform.OS === 'web') return AsyncStorage.getItem(SECRET_KEY);
  return SecureStore.getItemAsync(SECRET_KEY);
}

type IdentityState = {
  identity: Identity | null;
  create: (displayName: string, email: string, emailVerified: boolean) => Promise<Identity>;
  /** backup restore: adopt a saved identity and its secret key */
  restore: (identity: Identity, secret: string) => Promise<void>;
  update: (patch: Partial<Pick<Identity, 'displayName' | 'emailVerified' | 'phone' | 'gender' | 'birthday' | 'avatar'>>) => void;
  reset: () => void;
};

export const useIdentity = create<IdentityState>()(
  persist(
    (set) => ({
      identity: null,
      create: async (displayName, email, emailVerified) => {
        const { identity, secret } = generateIdentity(displayName, email, emailVerified);
        await saveSecret(secret.secretKey);
        set({ identity });
        return identity;
      },
      restore: async (identity, secret) => {
        await saveSecret(secret);
        set({ identity });
      },
      update: (patch) => set((s) => (s.identity ? { identity: { ...s.identity, ...patch } } : s)),
      reset: () => set({ identity: null }),
    }),
    { name: 'echat.identity', storage: createJSONStorage(() => AsyncStorage) },
  ),
);
