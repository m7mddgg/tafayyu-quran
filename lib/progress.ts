const keys = [
  'readPages', 'hifzPages', 'khatmahGoal', 'hifzGoal', 'khatmahStartDate',
  'hifzStartDate', 'quran_saved_page', 'reading_history'
] as const;

export type Progress = Partial<Record<typeof keys[number], string>>;
export type Backup = {format:'tafayyu-1'; savedAt:string; progress:Progress};

function validPage(value: unknown) {
  return typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 604;
}

function validDate(date: unknown) {
  return typeof date === 'string' && Number.isFinite(Date.parse(date));
}

function validValue(key: keyof Progress, value: string) {
  switch (key) {
    case 'readPages':
    case 'hifzPages': {
      const pages: unknown = JSON.parse(value);
      return Array.isArray(pages) && pages.length <= 604 && pages.every(validPage)
        && new Set(pages).size === pages.length;
    }
    case 'quran_saved_page': return validPage(Number(value)) && String(Number(value)) === value;
    case 'hifzStartDate':
    case 'khatmahStartDate': return validDate(value);
    case 'hifzGoal':
    case 'khatmahGoal': return /^[1-9][0-9]{0,3}$/.test(value);
    case 'reading_history': {
      const history = JSON.parse(value);
      return history && typeof history === 'object' && !Array.isArray(history) &&
        Object.entries(history).every(([date, count]) =>
          /^\d{4}-\d{2}-\d{2}$/.test(date) && validDate(date) &&
          typeof count === 'number' && Number.isSafeInteger(count) && count >= 0);
    }
  }
}

export function validateBackup(input: unknown): Backup {
  const backup = input as Backup;
  if (backup?.format !== 'tafayyu-1' || !validDate(backup.savedAt) ||
      !backup.progress || typeof backup.progress !== 'object' || Array.isArray(backup.progress)) {
    throw new Error('Invalid backup');
  }
  for (const [key, value] of Object.entries(backup.progress)) {
    const field = keys.find(k => k === key);
    if (!field || typeof value !== 'string' || !validValue(field, value)) {
      throw new Error('Invalid progress');
    }
  }
  return backup;
}

export function snapshot(storage: Storage): Backup {
  const progress: Progress = {};
  for (const key of keys) {
    const value = storage.getItem(key);
    if (value !== null) progress[key] = value;
  }
  return validateBackup({ format: 'tafayyu-1', savedAt: new Date().toISOString(), progress });
}

function write(storage: Storage, progress: Progress) {
  for (const key of keys) {
    const value = progress[key];
    if (value === undefined) storage.removeItem(key);
    else storage.setItem(key, value);
  }
}

export function restore(storage: Storage, input: unknown) {
  const next = validateBackup(input);
  const current = snapshot(storage);
  storage.setItem('tafayyu_before_restore', JSON.stringify(current));
  try {
    write(storage, next.progress);
    storage.removeItem('khatmah_pages');
  } catch (error) {
    write(storage, current.progress);
    throw error;
  }
}
