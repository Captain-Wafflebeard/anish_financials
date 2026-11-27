import * as Crypto from 'expo-crypto';

export function hashPin(username: string, pin: string) {
  return Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, `anish-fin:${username.toLowerCase()}:${pin}`);
}

export const newId = () => Crypto.randomUUID();
