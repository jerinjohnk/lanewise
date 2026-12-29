// Tokens and other secrets: Keychain / Keystore, this device only. Never MMKV, never the bundle.
import * as SecureStore from 'expo-secure-store';

const OPTIONS = { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY } as const;

const TOKEN_KEY = 'auth_token';

// Read once and kept in memory: a Keychain read on every request would cost a native
// round trip each time.
let token: string | null | undefined;

const getAuthToken = () => {
  if (token === undefined) {
    token = SecureStore.getItem(TOKEN_KEY, OPTIONS);
  }
  return token;
};

// Memory changes only after the Keychain write succeeded, so the two never disagree.
const setAuthToken = async (next: string | null) => {
  if (next === null) {
    await SecureStore.deleteItemAsync(TOKEN_KEY, OPTIONS);
  } else {
    await SecureStore.setItemAsync(TOKEN_KEY, next, OPTIONS);
  }
  token = next;
};

export { getAuthToken, setAuthToken };
