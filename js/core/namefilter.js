import { NAME_WORDS } from '../namewords.js';

// Username word filter (Run M14): one list, read the same way by the browser and the Worker
const SWAPS = { 0: 'o', 2: 'z', 3: 'e', 4: 'a', 5: 's', 6: 'g', 7: 't', 8: 'b', 9: 'g', '!': 'i', $: 's', '+': 't' }; // digits and marks read as letters
const ONE_AS = ['i', 'l']; // 1 and | may stand for either
const BREAK = /[^a-z]+/; // anything else splits a name into parts

// Readings after common swaps: each typed part, and the parts run together (spaced out letters)
export function readings(name) {
  const lower = String(name).toLowerCase();
  const joined = new Set();
  const parts = new Set();
  for (const one of ONE_AS) {
    const swapped = lower.replace(/[0-9!$+|]/g, (mark) => (mark === '1' || mark === '|' ? one : SWAPS[mark]));
    const pieces = swapped.split(BREAK).filter(Boolean);
    joined.add(pieces.join(''));
    for (const piece of pieces) parts.add(piece);
  }
  return { joined: [...joined], parts: [...parts] };
}

// A word as a pattern that allows stretched letters: fuuuck reads as fuck, but bob never reads as boob
const stretchy = (word) => word.match(/(.)\1*/g).map((run) => (run.length > 1 ? `${run[0]}{${run.length},}` : `${run}+`)).join('');

// The list as patterns
export function compileWords(list = NAME_WORDS) {
  return {
    contains: list.contains.map((word) => new RegExp(stretchy(word))),
    whole: list.whole.map((word) => new RegExp(`^${stretchy(word)}$`)),
    allow: list.allow.map((word) => new RegExp(stretchy(word), 'g')),
    raw: list.raw,
  };
}

const COMPILED = compileWords();

// True when a username reads as a refused word
export function refusedName(name, words = COMPILED) {
  if (typeof name !== 'string') return false;
  const lower = name.toLowerCase();
  if (words.raw.some((word) => lower.includes(word))) return true;
  const { joined, parts } = readings(name);
  const texts = [...joined, ...parts];
  if (texts.some((text) => words.whole.some((pattern) => pattern.test(text)))) return true;
  // Ordinary words that hold a refused one are read past first
  const cleared = texts.map((text) => words.allow.reduce((rest, pattern) => rest.replace(pattern, '|'), text));
  return cleared.some((text) => words.contains.some((pattern) => pattern.test(text)));
}
