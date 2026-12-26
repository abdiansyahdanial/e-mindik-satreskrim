import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BA_HAK_TERSANGKA_CODE,
  S383_WITNESS_ROLE_CODE,
  BA_HAK_KORBAN_CODE,
  BA_HAK_DISABILITAS_CODE,
  S383_WOMEN_RIGHTS_CODE,
  BA_HAK_LANSIA_CODE,
  BA_PEMULIHAN_HAK_CODE,
  isBaHakNoNumberCode,
  getApplicableRightsDocsForSubject,
  createWitnessId,
  findVerifiedWitness,
  hasVerifiedWitnessId,
  getS383DraftStorageKey,
  readS383WitnessDraft,
  writeS383WitnessDraft,
  clearS383WitnessBiodataFields,
  buildS383WitnessFormState,
  buildBaHakSubjectFormState,
  buildS383IsolatedCaseForRender,
  verifyWitnessExistsOnServerCurrent,
  verifyWitnessRoleArchive,
  verifyWitnessRoleArchiveCurrent,
  verifyS383ActionGuard,
  verifyBaHakActionGuard
} from './witnessIdentity.js';

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem(k) { return store.has(k) ? store.get(k) : null; },
    setItem(k, v) { store.set(k, String(v)); },
    removeItem(k) { store.delete(k); },
    dump() { return Object.fromEntries(store.entries()); }
  };
}

function simpleBuildPerson11(person = {}, suffix = '') {
  const s = String(suffix || '').toUpperCase();
  return {
    [`NAMA_${s}`]: person.nama || '',
    [`NIK_${s}`]: person.nik || '',
    [`KEWARGANEGARAAN_${s}`]: person.kewarganegaraan || '',
    [`JENIS_KELAMIN_${s}`]: person.jenis_kelamin || '',
    [`TTL_${s}`]: person.ttl || '',
    [`UMUR_${s}`]: person.umur || '',
    [`PEKERJAAN_${s}`]: person.pekerjaan || '',
    [`PENDIDIKAN_${s}`]: person.pendidikan || '',
    [`AGAMA_${s}`]: person.agama || '',
    [`STATUS_KAWIN_${s}`]: person.status_kawin || '',
    [`ALAMAT_${s}`]: person.alamat || ''
  };
}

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
    const run = () => {
      if (fail) return { error: new Error('offline') };
      if (table === 'cases') {
        return { data: cases.filter((row) => filters.every(([key, value]) => row[key] === value)) };
      }
      if (table === 'documents') {
        return { data: documents.filter((row) => filters.every(([key, value]) =>
          (key === 'meta_values->>target_subject_id' ? row.meta_values?.target_subject_id : row[key]) === value)) };
      }
      return { data: [] };
    };
    const query = {
      select() { return query; },
      eq(key, value) { filters.push([key, value]); return query; },
      async maybeSingle() {
        const res = run();
        if (res.error) return res;
        return { data: res.data[0] || null };
      },
      async limit() {
        return run();
      },
      then(ok, rej) {
        return Promise.resolve(run()).then(ok, rej);
      }
    };
    return query;
  } };
}

test('server evidence belongs to the same stored case and witness after reorder', async () => {
  const a = { id: createWitnessId(), nama: 'A' };
  const b = { id: createWitnessId(), nama: 'B' };
  const cases = [{ id: 'case-1', references: { saksi_list: [b, a] } }];
  const docs = [{ id: 'doc-1', case_id: 'case-1', template_code: S383_WITNESS_ROLE_CODE, meta_values: { target_subject_id: a.id } }];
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
  const docs = [{ id: 'doc-1', case_id: 'case-1', template_code: S383_WITNESS_ROLE_CODE, meta_values: { target_subject_id: a.id } }];
  let current = true;
  const server = mockServer(cases, docs);
  const pending = verifyWitnessRoleArchiveCurrent(server, 'case-1', a.id, () => current);
  current = false;
  const result = await pending;
  assert.equal(result.ok, false);
  assert.match(result.reason, /berubah/);
});

test('S-38.3 drafts are strictly isolated by case_id, witness_id and template_code and exclude biodata', () => {
  const storage = createMemoryStorage();
  const aId = createWitnessId();
  const bId = createWitnessId();

  assert.equal(getS383DraftStorageKey('case-1', 'saksi-1', S383_WITNESS_ROLE_CODE), null);
  assert.equal(getS383DraftStorageKey('', aId, S383_WITNESS_ROLE_CODE), null);

  writeS383WitnessDraft(storage, 'case-1', aId, S383_WITNESS_ROLE_CODE, {
    URAIAN_PEMENUHAN_HAK: 'Draft 028 Saksi A',
    NAMA_SAKSI: 'Biodata Harus Dibuang',
    NAMA_PIHAK: 'Biodata Harus Dibuang'
  });
  writeS383WitnessDraft(storage, 'case-1', aId, S383_WOMEN_RIGHTS_CODE, {
    URAIAN_PEMENUHAN_HAK: 'Draft 031 Saksi A'
  });
  writeS383WitnessDraft(storage, 'case-1', bId, S383_WITNESS_ROLE_CODE, {
    URAIAN_PEMENUHAN_HAK: 'Draft 028 Saksi B'
  });

  const draftA028 = readS383WitnessDraft(storage, 'case-1', aId, S383_WITNESS_ROLE_CODE);
  const draftA031 = readS383WitnessDraft(storage, 'case-1', aId, S383_WOMEN_RIGHTS_CODE);
  const draftB028 = readS383WitnessDraft(storage, 'case-1', bId, S383_WITNESS_ROLE_CODE);

  assert.equal(draftA028.URAIAN_PEMENUHAN_HAK, 'Draft 028 Saksi A');
  assert.equal(draftA028.NAMA_SAKSI, undefined);
  assert.equal(draftA028.NAMA_PIHAK, undefined);
  assert.equal(draftA031.URAIAN_PEMENUHAN_HAK, 'Draft 031 Saksi A');
  assert.equal(draftB028.URAIAN_PEMENUHAN_HAK, 'Draft 028 Saksi B');
});

test('switching witnesses wipes old biodata even when the next witness has empty attributes', () => {
  const storage = createMemoryStorage();
  const a = { id: createWitnessId(), nama: 'Saksi A', nik: '7401001', pekerjaan: 'Guru', pendidikan: 'S1', alamat: 'Jl. A' };
  const b = { id: createWitnessId(), nama: 'Saksi B', nik: '7401002', pekerjaan: '', pendidikan: '', alamat: 'Jl. B' };

  const formA = buildS383WitnessFormState({
    previousValues: { NAMA_SAKSI: 'Lama', PEKERJAAN_PIHAK: 'Lama' },
    witness: a,
    caseId: 'case-1',
    templateCode: S383_WOMEN_RIGHTS_CODE,
    buildPerson11TagsFn: simpleBuildPerson11,
    storage
  });
  assert.equal(formA.NAMA_PIHAK, 'Saksi A');
  assert.equal(formA.PEKERJAAN_PIHAK, 'Guru');
  assert.equal(formA.STATUS_PIHAK_HAK, 'Saksi');
  assert.equal(formA.NOMOR_SURAT, '');

  const formB = buildS383WitnessFormState({
    previousValues: formA,
    witness: b,
    caseId: 'case-1',
    templateCode: S383_WOMEN_RIGHTS_CODE,
    buildPerson11TagsFn: simpleBuildPerson11,
    storage
  });
  assert.equal(formB.NAMA_PIHAK, 'Saksi B');
  assert.equal(formB.PEKERJAAN_PIHAK, '');
  assert.equal(formB.PENDIDIKAN_PIHAK, '');
  assert.equal(formB.__S383_WITNESS_ID__, b.id);

  const cleared = clearS383WitnessBiodataFields(formB);
  assert.equal(cleared.NAMA_SAKSI, '');
  assert.equal(cleared.NAMA_PIHAK, '');
  assert.equal(cleared.__S383_WITNESS_ID__, undefined);
});

test('isolated render clone strips shared Tahap 8 drafts, other witnesses and suspects without mutating case', () => {
  const original = {
    id: 'case-1',
    no_lp: 'LP/1/2026',
    saksi_list: [{ id: createWitnessId(), nama: 'Saksi B' }],
    tersangka_list: [{ id: 'tsk-1', nama: 'Tersangka Gamma' }],
    references: {
      tahap8Case: { NAMA_PIHAK: 'Biodata Lama' },
      saksi_list: [{ id: createWitnessId(), nama: 'Saksi B' }],
      no_sprin_sidik: 'SP.Sidik/1/2026'
    }
  };
  const isolated = buildS383IsolatedCaseForRender(original);
  assert.equal(isolated.id, 'case-1');
  assert.equal(isolated.references.no_sprin_sidik, 'SP.Sidik/1/2026');
  assert.equal(isolated.references.tahap8Case, undefined);
  assert.deepEqual(isolated.saksi_list, []);
  assert.deepEqual(isolated.tersangka_list, []);
  assert.equal(original.references.tahap8Case.NAMA_PIHAK, 'Biodata Lama');
});

test('verifyS383ActionGuard enforces server witness existence for 028 and role archive + identity match for 031', async () => {
  const a = { id: createWitnessId(), nama: 'Saksi A', nik: '7401001', alamat: 'Jl. A' };
  const b = { id: createWitnessId(), nama: 'Saksi B', nik: '7401002', alamat: 'Jl. B' };
  const cases = [{ id: 'case-1', references: { saksi_list: [a, b] } }];
  const docs = [{ id: 'doc-1', case_id: 'case-1', template_code: S383_WITNESS_ROLE_CODE, meta_values: { target_subject_id: a.id } }];
  const server = mockServer(cases, docs);

  const formA = buildS383WitnessFormState({
    previousValues: {},
    witness: a,
    caseId: 'case-1',
    templateCode: S383_WOMEN_RIGHTS_CODE,
    buildPerson11TagsFn: simpleBuildPerson11
  });
  const formB = buildS383WitnessFormState({
    previousValues: {},
    witness: b,
    caseId: 'case-1',
    templateCode: S383_WOMEN_RIGHTS_CODE,
    buildPerson11TagsFn: simpleBuildPerson11
  });

  assert.equal((await verifyWitnessExistsOnServerCurrent(server, 'case-1', b.id, () => true)).ok, true);
  assert.equal((await verifyS383ActionGuard({
    client: server, caseId: 'case-1', templateCode: S383_WITNESS_ROLE_CODE, witnessId: b.id,
    formValues: formB, buildPerson11TagsFn: simpleBuildPerson11, isCurrent: () => true
  })).ok, true);

  assert.equal((await verifyS383ActionGuard({
    client: server, caseId: 'case-1', templateCode: S383_WOMEN_RIGHTS_CODE, witnessId: a.id,
    formValues: formA, buildPerson11TagsFn: simpleBuildPerson11, isCurrent: () => true
  })).ok, true);
  assert.equal((await verifyS383ActionGuard({
    client: server, caseId: 'case-1', templateCode: S383_WOMEN_RIGHTS_CODE, witnessId: b.id,
    formValues: formB, buildPerson11TagsFn: simpleBuildPerson11, isCurrent: () => true
  })).ok, false);

  assert.equal((await verifyS383ActionGuard({
    client: server, caseId: 'case-1', templateCode: S383_WOMEN_RIGHTS_CODE, witnessId: a.id,
    formValues: { ...formA, STATUS_PIHAK_HAK: 'Korban' }, buildPerson11TagsFn: simpleBuildPerson11, isCurrent: () => true
  })).ok, false);
  assert.equal((await verifyS383ActionGuard({
    client: server, caseId: 'case-1', templateCode: S383_WOMEN_RIGHTS_CODE, witnessId: a.id,
    formValues: { ...formA, NAMA_PIHAK: 'Nama Diubah Manual' }, buildPerson11TagsFn: simpleBuildPerson11, isCurrent: () => true
  })).ok, false);

  assert.equal((await verifyS383ActionGuard({
    client: server, caseId: '', templateCode: S383_WOMEN_RIGHTS_CODE, witnessId: a.id,
    formValues: formA, buildPerson11TagsFn: simpleBuildPerson11, isCurrent: () => true
  })).ok, false);
});

test('all 7 BA Hak codes (027-033) are exempt from NOMOR_SURAT requirement', () => {
  for (const code of [
    BA_HAK_TERSANGKA_CODE,
    S383_WITNESS_ROLE_CODE,
    BA_HAK_KORBAN_CODE,
    BA_HAK_DISABILITAS_CODE,
    S383_WOMEN_RIGHTS_CODE,
    BA_HAK_LANSIA_CODE,
    BA_PEMULIHAN_HAK_CODE
  ]) {
    assert.equal(isBaHakNoNumberCode(code), true, `${code} harus bebas nomor surat`);
  }
  assert.equal(isBaHakNoNumberCode('SPRIN_SIDIK'), false);
  assert.equal(isBaHakNoNumberCode('SPDP_TSK'), false);
});

test('getApplicableRightsDocsForSubject resolves primary + additional rights across Saksi, Tersangka and Korban', () => {
  // 1. Saksi Laki-laki tanpa kerentanan -> hanya BA Hak Saksi (028)
  assert.deepEqual(
    getApplicableRightsDocsForSubject({ jenis_kelamin: 'Laki-laki', is_lansia: false, is_disabilitas: false }, 'Saksi').map((d) => d.code),
    [S383_WITNESS_ROLE_CODE]
  );

  // 2. Saksi Perempuan -> 028 + 031
  assert.deepEqual(
    getApplicableRightsDocsForSubject({ jenis_kelamin: 'Perempuan', is_lansia: false, is_disabilitas: false }, 'Saksi').map((d) => d.code),
    [S383_WITNESS_ROLE_CODE, S383_WOMEN_RIGHTS_CODE]
  );

  // 3. Saksi Laki-laki Lansia + Disabilitas -> 028 + 032 + 030
  assert.deepEqual(
    getApplicableRightsDocsForSubject({ jenis_kelamin: 'Laki-laki', is_lansia: true, is_disabilitas: true }, 'Saksi').map((d) => d.code),
    [S383_WITNESS_ROLE_CODE, BA_HAK_LANSIA_CODE, BA_HAK_DISABILITAS_CODE]
  );

  // 4. Tersangka Perempuan + Lansia -> 027 + 031 + 032
  assert.deepEqual(
    getApplicableRightsDocsForSubject({ jenis_kelamin: 'Perempuan', is_lansia: true, is_disabilitas: false }, 'Tersangka').map((d) => d.code),
    [BA_HAK_TERSANGKA_CODE, S383_WOMEN_RIGHTS_CODE, BA_HAK_LANSIA_CODE]
  );

  // 5. Korban Perempuan + Lansia + Disabilitas -> 029 + 031 + 032 + 030 (4 dokumen berurutan)
  assert.deepEqual(
    getApplicableRightsDocsForSubject({ jenis_kelamin: 'Perempuan', is_lansia: true, is_disabilitas: true }, 'Korban').map((d) => d.code),
    [BA_HAK_KORBAN_CODE, S383_WOMEN_RIGHTS_CODE, BA_HAK_LANSIA_CODE, BA_HAK_DISABILITAS_CODE]
  );

  // 6. Legacy subject without is_lansia / is_disabilitas defaults safely to false
  assert.deepEqual(
    getApplicableRightsDocsForSubject({ jenis_kelamin: 'Laki-laki' }, 'Tersangka').map((d) => d.code),
    [BA_HAK_TERSANGKA_CODE]
  );
});

test('verifyBaHakActionGuard enforces role archive before additional BA Hak for Tersangka and Korban too', async () => {
  const tskD = { id: 'tsk-d-female', nama: 'Tersangka Delta Perempuan', jenis_kelamin: 'Perempuan', nik: '74088801', alamat: 'Jl. D' };
  const korbE = { id: 'vic-e-disab', nama: 'Korban Epsilon Disabilitas', jenis_kelamin: 'Perempuan', is_disabilitas: true, nik: '74088802', alamat: 'Jl. E' };
  const cases = [{ id: 'case-1', references: { tersangka_list: [tskD], victims: [korbE] } }];
  const docs = [{
    id: 'doc-027-d',
    case_id: 'case-1',
    template_code: BA_HAK_TERSANGKA_CODE,
    meta_values: { target_subject_id: tskD.id }
  }];
  const server = mockServer(cases, docs);

  const formTsk031 = buildBaHakSubjectFormState({
    previousValues: {},
    subject: tskD,
    role: 'Tersangka',
    caseId: 'case-1',
    templateCode: S383_WOMEN_RIGHTS_CODE,
    buildPerson11TagsFn: simpleBuildPerson11
  });
  assert.equal(formTsk031.STATUS_PIHAK_HAK, 'Tersangka');
  assert.equal(formTsk031.NOMOR_SURAT, '');

  const formKorb030 = buildBaHakSubjectFormState({
    previousValues: {},
    subject: korbE,
    role: 'Korban',
    caseId: 'case-1',
    templateCode: BA_HAK_DISABILITAS_CODE,
    buildPerson11TagsFn: simpleBuildPerson11
  });
  assert.equal(formKorb030.STATUS_PIHAK_HAK, 'Korban');

  // Tersangka D has 027 saved -> 031 allowed
  assert.equal((await verifyBaHakActionGuard({
    client: server, caseId: 'case-1', templateCode: S383_WOMEN_RIGHTS_CODE,
    subjectId: tskD.id, role: 'Tersangka', formValues: formTsk031,
    buildPerson11TagsFn: simpleBuildPerson11, isCurrent: () => true
  })).ok, true);

  // Korban E has NO 029 saved -> 030 blocked
  assert.equal((await verifyBaHakActionGuard({
    client: server, caseId: 'case-1', templateCode: BA_HAK_DISABILITAS_CODE,
    subjectId: korbE.id, role: 'Korban', formValues: formKorb030,
    buildPerson11TagsFn: simpleBuildPerson11, isCurrent: () => true
  })).ok, false);
});
