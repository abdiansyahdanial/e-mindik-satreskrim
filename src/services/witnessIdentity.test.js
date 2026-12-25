import test from 'node:test';
import assert from 'node:assert/strict';
import { createWitnessId, findVerifiedWitness, hasVerifiedWitnessId, verifyWitnessRoleArchive, verifyWitnessRoleArchiveCurrent } from './witnessIdentity.js';

test('new witness IDs survive editing, reordering and serialization', () => {
  const a = { id: createWitnessId(), nama: 'Saksi A' };
  const b = { id: createWitnessId(), nama: 'Saksi B' };
  assert.notEqual(a.id, b.id);
  const reopened = JSON.parse(JSON.stringify([b, { ...a, nama: 'Nama diperbarui' }]));
  assert.equal(findVerifiedWitness(reopened, a.id).nama, 'Nama diperbarui');
  assert.equal(findVerifiedWitness(reopened, b.id).nama, 'Saksi B');
});

test('positional, unknown and duplicate IDs cannot identify a witness', () => {
  assert.equal(hasVerifiedWitnessId({ id: 'saksi-1' }), false);
  assert.equal(hasVerifiedWitnessId({ id: 'saksi_1' }), false);
  assert.equal(hasVerifiedWitnessId({ id: 'saksi-1234567890-abcd' }), false);
  const id = createWitnessId();
  assert.equal(findVerifiedWitness([{ id }, { id }], id), null);
  assert.equal(findVerifiedWitness([{ id }], 'saksi-1'), null);
});

function mockServer(cases, documents, fail = false) {
  return { from(table) {
    const filters = [];
    const query = {
      select() { return query; },
      eq(key, value) { filters.push([key, value]); return query; },
      async maybeSingle() {
        if (fail) return { error: new Error('offline') };
        return { data: cases.find((row) => filters.every(([key, value]) => row[key] === value)) || null };
      },
      async limit() {
        if (fail) return { error: new Error('offline') };
        return { data: documents.filter((row) => filters.every(([key, value]) =>
          (key === 'meta_values->>target_subject_id' ? row.meta_values?.target_subject_id : row[key]) === value)) };
      }
    };
    return query;
  } };
}

test('server evidence belongs to the same stored case and witness after reorder', async () => {
  const a = { id: createWitnessId(), nama: 'A' };
  const b = { id: createWitnessId(), nama: 'B' };
  const cases = [{ id: 'case-1', references: { saksi_list: [b, a] } }];
  const docs = [{ id: 'doc-1', case_id: 'case-1', template_code: 'BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_SAKSI', meta_values: { target_subject_id: a.id } }];
  assert.equal((await verifyWitnessRoleArchive(mockServer(cases, docs), 'case-1', a.id)).ok, true);
  assert.equal((await verifyWitnessRoleArchive(mockServer(cases, docs), 'case-1', b.id)).ok, false);
  assert.equal((await verifyWitnessRoleArchive(mockServer(cases, docs), 'case-2', a.id)).ok, false);
  assert.equal((await verifyWitnessRoleArchive(mockServer(cases, []), 'case-1', a.id)).ok, false);
  assert.equal((await verifyWitnessRoleArchive(mockServer(cases, docs, true), 'case-1', a.id)).ok, false);
  assert.equal((await verifyWitnessRoleArchive(mockServer(cases, docs), 'case-1', 'saksi-1')).ok, false);
});

test('a target change during the server check rejects an otherwise valid result', async () => {
  const a = { id: createWitnessId(), nama: 'A' };
  const cases = [{ id: 'case-1', references: { saksi_list: [a] } }];
  const docs = [{ id: 'doc-1', case_id: 'case-1', template_code: 'BA_PEMBERITAHUAN_DAN_PEMBACAAN_HAK_SAKSI', meta_values: { target_subject_id: a.id } }];
  let current = true;
  const server = mockServer(cases, docs);
  const pending = verifyWitnessRoleArchiveCurrent(server, 'case-1', a.id, () => current);
  current = false;
  const result = await pending;
  assert.equal(result.ok, false);
  assert.match(result.reason, /berubah/);
});
