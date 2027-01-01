import {
  DEFAULT_PLAYER_SETTINGS,
  validateSettings,
  type PlayerSettings,
} from '../config/player-settings';

const KEY = 'puzzle-lets-puzzle.settings';
const VERSION = 1;
type SettingsStorage = Pick<Storage, 'getItem' | 'setItem'>;

function decode(text: string | null): PlayerSettings {
  // Only a successful read with no key is a first visit. Keep recovery defaults separate.
  if (text === null) return { ...DEFAULT_PLAYER_SETTINGS, difficulty: 'easy' };
  try {
    const record: unknown = JSON.parse(text);
    if (
      typeof record === 'object' &&
      record !== null &&
      'version' in record &&
      record.version === VERSION
    ) {
      return validateSettings(record);
    }
  } catch {
    // Leave corrupt data untouched until the player makes a choice.
  }
  return DEFAULT_PLAYER_SETTINGS;
}

/** Read once before boot. The localStorage getter itself can throw in restricted contexts. */
export function browserSettings(access: () => SettingsStorage = () => window.localStorage) {
  let current = DEFAULT_PLAYER_SETTINGS;
  let storage: SettingsStorage | undefined;
  try {
    storage = access();
    current = decode(storage.getItem(KEY));
  } catch {
    // If we could not read the original choices, never overwrite them with defaults.
    storage = undefined;
  }
  let temporary = !storage;
  let snapshot = JSON.stringify({ version: VERSION, ...current });
  return {
    get value() {
      return current;
    },
    get temporary() {
      return temporary;
    },
    // Patch only the field the player picked. Never serialize a live battle or bookmark.
    select<K extends keyof PlayerSettings>(key: K, value: PlayerSettings[K]) {
      const next = validateSettings({ ...current, [key]: value });
      const encoded = JSON.stringify({ version: VERSION, ...next });
      if (snapshot === encoded) return;
      current = next;
      snapshot = encoded;
      if (!storage) return;
      try {
        storage.setItem(KEY, encoded);
        temporary = false;
      } catch {
        temporary = true;
      }
    },
  };
}
