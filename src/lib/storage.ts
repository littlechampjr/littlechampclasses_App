import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

/**
 * Small key–value store: the phone's secure storage, or localStorage in a browser (expo-secure-store has no web
 * version, so without this the web build could never stay signed in).
 */
const web = Platform.OS === "web";

export async function getItemAsync(key: string): Promise<string | null> {
  if (web) return globalThis.localStorage?.getItem(key) ?? null;
  return SecureStore.getItemAsync(key);
}

export async function setItemAsync(key: string, value: string): Promise<void> {
  if (web) return void globalThis.localStorage?.setItem(key, value);
  return SecureStore.setItemAsync(key, value);
}

export async function deleteItemAsync(key: string): Promise<void> {
  if (web) return void globalThis.localStorage?.removeItem(key);
  return SecureStore.deleteItemAsync(key);
}
