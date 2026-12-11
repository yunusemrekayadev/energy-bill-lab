import assert from 'node:assert/strict';
import { test } from 'node:test';
import { IDBFactory } from 'fake-indexeddb';
import { initialWorkspace, workspaceFrom, workspaceStore, type Workspace } from '../src/data/workspace.ts';

const value: Workspace = {
  version: 1, active: 'import', zone: 'Europe/London', month: '2026-06',
  imported: { name: 'meters.csv', readings: [{ start: Date.parse('2026-06-01T00:00:00Z'), wattHours: 550 }] },
};

test('saves a workspace in IndexedDB and restores the latest completed transaction', async () => {
  const storage = new IDBFactory();
  const repo = workspaceStore(storage);
  assert.deepEqual(await repo.load(), initialWorkspace);
  await repo.save(value);
  assert.deepEqual(await workspaceStore(storage).load(), value);
  await repo.save({ ...value, active: 'sample' });
  assert.deepEqual(await repo.load(), { ...value, active: 'sample' });
});

test('validates stored data and falls back if a saved record is malformed', async () => {
  assert.deepEqual(workspaceFrom(value), value);
  assert.deepEqual(workspaceFrom({ version: 2 }), initialWorkspace);
  assert.deepEqual(workspaceFrom(null), initialWorkspace);
  assert.deepEqual(workspaceFrom({ version: 1, zone: 'unknown', month: 'bad', active: 'import', imported: {} }), initialWorkspace);
  const reading = value.imported!.readings[0];
  assert.equal(workspaceFrom({ ...value, imported: { name: 'duplicate.csv', readings: [reading, reading] } }).active, 'sample');
  await assert.rejects(workspaceStore().load(), /unavailable/);
});
