import assert from 'node:assert/strict';
import {missingKorwasSatker} from '../src/views/mindik/spdpKorwasValidation.js';

const template = {code:'SPDP_KORWAS_PPNS_TSK_ORANG',dynamic_fields:[{field_key:'SATKER_PPNS',is_required:true}]};
assert.equal(missingKorwasSatker(template, {}), true);
assert.equal(missingKorwasSatker(template, {SATKER_PPNS:'  '}), true);
assert.equal(missingKorwasSatker(template, {SATKER_PPNS:'Satker Uji'}), false);
assert.equal(missingKorwasSatker({...template, code:'SPDP_TSK'}, {}), false);
assert.equal(missingKorwasSatker({...template, dynamic_fields:[{field_key:'SATKER_PPNS',is_required:false}]}, {}), false);
console.log('Validasi Satker PPNS: 5 pemeriksaan lulus.');
