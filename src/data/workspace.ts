import { defaultZone, isReading, isZone, maxRows, type Reading, type Zone } from '../domain/usage.ts';

export type Dataset = { name: string; readings: Reading[] };
export type Workspace = { version: 1; zone: Zone; active: 'sample' | 'import'; imported: Dataset | null; month: string | null };
export const initialWorkspace: Workspace = { version: 1, zone: defaultZone, active: 'sample', imported: null, month: null };

function parseDataset(value: unknown): Dataset | null {
  if (typeof value !== 'object' || value === null) return null;
  const data = value as Partial<Dataset>;
  if (typeof data.name !== 'string' || !data.name.trim() || data.name.length > 160 ||
      !Array.isArray(data.readings) || !data.readings.length || data.readings.length > maxRows ||
      !data.readings.every(isReading) || new Set(data.readings.map(({ start }) => start)).size !== data.readings.length) return null;
  return { name: data.name, readings: data.readings };
}

export function workspaceFrom(value: unknown): Workspace {
  if (typeof value !== 'object' || value === null) return initialWorkspace;
  const stored = value as Partial<Workspace>;
  if (stored.version !== 1) return initialWorkspace;
  const imported = parseDataset(stored.imported);
  const month = typeof stored.month === 'string' && /^\d{4}-(?:0[1-9]|1[0-2])$/.test(stored.month) ? stored.month : null;
  return {
    version: 1, zone: isZone(stored.zone) ? stored.zone : defaultZone,
    active: stored.active === 'import' && imported ? 'import' : 'sample',
    imported, month,
  };
}

const storeName = 'workspaces';
export function workspaceStore(factory: IDBFactory = globalThis.indexedDB, name = 'energy-bill-lab.v1') {
  function open() {
    return new Promise<IDBDatabase>((resolve, reject) => {
      if (!factory) { reject(new Error('IndexedDB unavailable')); return; }
      let blocked = false;
      const request = factory.open(name, 1);
      request.onupgradeneeded = () => request.result.createObjectStore(storeName);
      request.onblocked = () => { blocked = true; reject(new Error('IndexedDB upgrade blocked')); };
      request.onerror = () => reject(request.error ?? new Error('IndexedDB open failed'));
      request.onsuccess = () => {
        if (blocked) request.result.close();
        else {
          const db = request.result;
          db.onversionchange = () => db.close();
          resolve(db);
        }
      };
    });
  }

  async function run<T>(mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest<T>) {
    const db = await open();
    try {
      return await new Promise<T>((resolve, reject) => {
        const transaction = db.transaction(storeName, mode);
        const request = action(transaction.objectStore(storeName));
        transaction.oncomplete = () => resolve(request.result);
        transaction.onabort = () => reject(transaction.error ?? request.error ?? new Error('IndexedDB transaction aborted'));
      });
    } finally { db.close(); }
  }

  return {
    async load() { return workspaceFrom(await run<unknown>('readonly', (store) => store.get('current'))); },
    async save(value: Workspace) { await run('readwrite', (store) => store.put(value, 'current')); },
  };
}
