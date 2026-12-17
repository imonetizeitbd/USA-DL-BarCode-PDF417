export interface RandomSource {
  next: () => number;
  int: (min: number, max: number) => number;
  digits: (length: number) => string;
  letters: (length: number) => string;
  alphanumeric: (length: number) => string;
  pick: <T>(values: readonly T[]) => T;
}

function freshSeed(): string {
  if (typeof globalThis.crypto?.getRandomValues === "function") {
    const values = new Uint32Array(2);
    globalThis.crypto.getRandomValues(values);
    return `${values[0]}-${values[1]}`;
  }
  // This fallback is only reached from a user action or an API request.
  return `${Date.now()}-${Math.random()}`;
}

function hashSeed(seed: string): number {
  let hash = 2166136261;
  for (let index = 0; index < seed.length; index += 1) {
    hash ^= seed.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function createRandom(seed?: string): RandomSource {
  let state = hashSeed(seed ?? freshSeed());
  const next = () => {
    state += 0x6d2b79f5;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
  const int = (min: number, max: number) =>
    Math.floor(next() * (max - min + 1)) + min;
  const fromAlphabet = (alphabet: string, length: number) =>
    Array.from({ length }, () => alphabet[int(0, alphabet.length - 1)]).join("");

  return {
    next,
    int,
    digits: (length) => fromAlphabet("0123456789", length),
    letters: (length) => fromAlphabet("ABCDEFGHIJKLMNOPQRSTUVWXYZ", length),
    alphanumeric: (length) =>
      fromAlphabet("ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789", length),
    pick: <T,>(values: readonly T[]) => values[int(0, values.length - 1)],
  };
}
