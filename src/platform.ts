import {
  createDefaultSave,
  DEFAULT_SETTINGS,
  hasProgressInSave,
  hydrateSaveData,
  parseAndVerifyEnvelope,
  serializeWithChecksum,
} from './gameRules';
import type { SaveData } from './types';

export { DEFAULT_SETTINGS };
export const DEFAULT_SAVE: SaveData = createDefaultSave(1);

const LEGACY_SAVE_KEY = 'pralaya_save_v1';
const ACTIVE_SLOT_KEY = 'pralaya_active_slot';
const memoryFallback = new Map<string, unknown>();

function slotKey(slotId: 1 | 2 | 3): string {
  return `pralaya_save_slot_${slotId}`;
}

function slotBackupKey(slotId: 1 | 2 | 3): string {
  return `pralaya_save_slot_${slotId}_bak`;
}

function getLocalStorageSafe(): Storage | null {
  try {
    const ls = window.localStorage;
    const testKey = '__pf_test__';
    ls.setItem(testKey, '1');
    ls.removeItem(testKey);
    return ls;
  } catch {
    return null;
  }
}

async function rawGet(key: string): Promise<string | null> {
  try {
    const pfStorage = window.pillowfort?.storage;
    if (pfStorage) {
      const val = await Promise.race([
        pfStorage.get<unknown>(key, undefined),
        new Promise<null>((resolve) => setTimeout(() => resolve(null), 600)),
      ]);
      if (val == null) return null;
      return typeof val === 'string' ? val : JSON.stringify(val);
    }
    const ls = getLocalStorageSafe();
    const str = ls ? ls.getItem(key) : (memoryFallback.get(key) as string | undefined);
    return typeof str === 'string' ? str : null;
  } catch {
    return null;
  }
}

async function rawSet(key: string, serialized: string): Promise<void> {
  try {
    const pfStorage = window.pillowfort?.storage;
    if (pfStorage) {
      await pfStorage.set(key, serialized);
    } else {
      const ls = getLocalStorageSafe();
      if (ls) {
        ls.setItem(key, serialized);
      } else {
        memoryFallback.set(key, serialized);
      }
    }
  } catch {
    // Ignore storage restrictions
  }
}

async function rawDelete(key: string): Promise<void> {
  try {
    const pfStorage = window.pillowfort?.storage;
    if (pfStorage) {
      await pfStorage.delete(key);
    } else {
      const ls = getLocalStorageSafe();
      if (ls) ls.removeItem(key);
      else memoryFallback.delete(key);
    }
  } catch {
    // Ignore
  }
}

export async function getActiveSlotId(): Promise<1 | 2 | 3> {
  const str = await rawGet(ACTIVE_SLOT_KEY);
  if (str === '2') return 2;
  if (str === '3') return 3;
  return 1;
}

export async function setActiveSlotId(slotId: 1 | 2 | 3): Promise<void> {
  await rawSet(ACTIVE_SLOT_KEY, String(slotId));
}

export async function loadSaveSlot(slotId: 1 | 2 | 3): Promise<{
  save: SaveData;
  hasExisting: boolean;
  recoveredFromBackup: boolean;
}> {
  const primaryRaw = await rawGet(slotKey(slotId));
  if (primaryRaw) {
    const verified = parseAndVerifyEnvelope(primaryRaw, slotId);
    if (verified) {
      return { save: verified, hasExisting: hasProgressInSave(verified), recoveredFromBackup: false };
    }
    // Primary corrupted -> try backup recovery!
    const backupRaw = await rawGet(slotBackupKey(slotId));
    if (backupRaw) {
      const recovered = parseAndVerifyEnvelope(backupRaw, slotId);
      if (recovered) {
        await rawSet(slotKey(slotId), serializeWithChecksum(recovered));
        return { save: recovered, hasExisting: hasProgressInSave(recovered), recoveredFromBackup: true };
      }
    }
  }

  // Legacy single-save migration into Slot 1
  if (slotId === 1) {
    const legacyRaw = await rawGet(LEGACY_SAVE_KEY);
    if (legacyRaw) {
      const migrated = parseAndVerifyEnvelope(legacyRaw, 1);
      if (migrated) {
        return { save: migrated, hasExisting: hasProgressInSave(migrated), recoveredFromBackup: false };
      }
    }
  }

  return { save: createDefaultSave(slotId), hasExisting: false, recoveredFromBackup: false };
}

export async function loadSaveData(): Promise<{
  save: SaveData;
  hasExisting: boolean;
  recoveredFromBackup: boolean;
}> {
  const activeSlot = await getActiveSlotId();
  return loadSaveSlot(activeSlot);
}

export interface SaveSlotSummary {
  slotId: 1 | 2 | 3;
  hasExisting: boolean;
  save: SaveData;
}

export async function listSaveSlots(): Promise<SaveSlotSummary[]> {
  const slots: (1 | 2 | 3)[] = [1, 2, 3];
  const results: SaveSlotSummary[] = [];
  for (const id of slots) {
    const res = await loadSaveSlot(id);
    results.push({ slotId: id, hasExisting: res.hasExisting, save: res.save });
  }
  return results;
}

export async function persistSaveData(save: SaveData): Promise<void> {
  const slotId = save.slotId === 2 || save.slotId === 3 ? save.slotId : 1;
  const toSave: SaveData = hydrateSaveData(
    {
      ...save,
      slotId,
      savedAt: new Date().toISOString(),
    },
    slotId
  );

  // Atomic two-step write: preserve previous verified primary into backup before overwriting primary
  const existingPrimary = await rawGet(slotKey(slotId));
  if (existingPrimary && parseAndVerifyEnvelope(existingPrimary, slotId)) {
    await rawSet(slotBackupKey(slotId), existingPrimary);
  }
  await rawSet(slotKey(slotId), serializeWithChecksum(toSave));
  await setActiveSlotId(slotId);
}

export async function deleteSaveSlot(slotId: 1 | 2 | 3): Promise<void> {
  await rawDelete(slotKey(slotId));
  await rawDelete(slotBackupKey(slotId));
  if (slotId === 1) await rawDelete(LEGACY_SAVE_KEY);
}

export function registerAutoSave(getter: () => SaveData): () => void {
  const pfStorage = window.pillowfort?.storage;
  if (pfStorage?.onAutoSave) {
    return pfStorage.onAutoSave(
      () => {
        const s = getter();
        return { [slotKey(s.slotId)]: serializeWithChecksum(s) };
      },
      { intervalMs: 12000 }
    );
  }
  return () => {};
}

export function setTouchGamepadMode(mode: 'menu' | 'play' | 'boat'): void {
  if (mode === 'menu') {
    window.pillowfort?.gamepad?.setControls(null);
  } else if (mode === 'boat') {
    window.pillowfort?.gamepad?.setControls({
      dpad: 'arrows',
      a: { label: 'Dock', key: 'E' },
      b: { label: 'Chart', key: 'M' },
    });
  } else {
    window.pillowfort?.gamepad?.setControls({
      dpad: 'arrows',
      a: { label: 'Jump', key: 'Space' },
      b: { label: 'Spear', key: 'J' },
      x: { label: 'Use', key: 'E' },
      y: { label: 'Shift', key: 'Q' },
    });
  }
}
