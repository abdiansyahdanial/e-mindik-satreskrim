import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  FileSignature,
  Lock,
  Unlock,
  Check,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Download,
  Save,
  RefreshCw,
  Calendar,
  Users,
  Search,
  Layers,
  Info,
  Eye,
  X,
  UserCheck,
  ChevronDown,
  Phone,
  Sparkles,
  Briefcase
} from 'lucide-react';
import { supabase } from '../../supabaseClient';
import OfficialDocPreview from '../../components/OfficialDocPreview';
import {
  BA_HAK_TERSANGKA_CODE,
  isBaHakNoNumberCode,
  isBaHakRoleCode,
  isBaHakAdditionalCode,
  isBaHakSubjectFlowCode,
  getDefaultRoleForBaHakCode,
  getApplicableRightsDocsForSubject,
  clearS383WitnessBiodataFields,
  readBaHakSubjectDraft,
  writeBaHakSubjectDraft,
  buildBaHakSubjectFormState,
  buildS383IsolatedCaseForRender,
  verifyBaHakActionGuard,
  verifySubjectRoleArchiveCurrent,
  findVerifiedWitness,
  findVerifiedBaHakSubject
} from '../../services/witnessIdentity';
import { checkPrerequisite } from './mindikPrerequisites';
import { missingKorwasSatker } from './spdpKorwasValidation';
import {
  generateAndDownloadDocx,
  formatTanggalIndonesia,
  formatPangkatSingkat,
  resolveJabatanPenyidikByPangkat,
  addDaysToIsoDate,
  parseDateParts,
  formatJamPolri,
  getDetentionStageConfig,
  resolveChainedDetentionDates,
  resolveFirstSummonsDocForSubject,
  assignFirstSummonsReferenceTags,
  isIndividualSuspectTemplate,
  isFamilyNotificationTemplate,
  getIssuedDocumentForSuspect,
  getSuspectTapStatus,
  ensurePermanentSuspectId,
  extractRawUuidFromSuspectId,
  hasExplicitTerlaporArray,
  hydrateCaseTerlaporList,
  checkMissingAtasanSigner,
  validateSuspectTapRules,
  COLLECTIVE_MULTI_SUSPECT_TEMPLATES,
  resolveMultiSuspectTemplateVariant,
  normalizeSubjectRecord,
  deduplicateSubjectRecords,
  populateSubjectPrefixVariables,
  populateIndexedSubjectGroup,
  resolveChainedMindikContext,
  mergeChainedWithForm,
  extractArchivedDocNumberAndDate,
  toIsoDateString,
  buildDynamicDocNumberPattern,
  hitungLamaHariInklusif,
  buildWaktuBATags,
  getPenggeledahanConfig,
  terbilangRupiah,
  formatNominalRibuan,
  getPenangguhanAlihConfig,
  resolvePenangguhanAlihTagValues,
  PENANGGUHAN_ALIH_TAG_KEYS,
  PENANGGUHAN_ALIH_PERSIST_KEYS,
  getPembantaranLanjutanConfig,
  resolvePembantaranLanjutanTagValues,
  PEMBANTARAN_LANJUTAN_PERSIST_KEYS,
  getPenghentianRjConfig,
  extractPelaporProfileFromCase,
  resolvePenghentianRjTagValues,
  PENGHENTIAN_RJ_PERSIST_KEYS,
  PASAL_24_ALASAN_PENGHENTIAN_OPTIONS,
  buildPerson11Tags,
  getTahap6Config,
  resolveTahap6TagValues,
  TAHAP_6_TAG_KEYS,
  TAHAP_6_PERSIST_KEYS,
  TAHAP_6_WAKTU_SUFFIXES,
  getTahap7Config,
  resolveTahap7TagValues,
  TAHAP_7_TAG_KEYS,
  TAHAP_7_PERSIST_KEYS,
  TAHAP_7_DPO_PERSIST_KEYS,
  TAHAP_7_DPB_PERSIST_KEYS,
  TAHAP_7_CASE_PERSIST_KEYS,
  getTahap8Config,
  resolveTahap8TagValues,
  TAHAP_8_TAG_KEYS,
  TAHAP_8_PERSIST_KEYS,
  TAHAP_8_SUSPECT_PERSIST_KEYS,
  TAHAP_8_CASE_PERSIST_KEYS,
  getSpdpVarianConfig,
  resolveSpdpVarianTagValues,
  SPDP_VARIAN_TAG_KEYS,
  SPDP_VARIAN_PERSIST_KEYS,
  getRjSp3BatchConfig,
  resolveRjSp3BatchTagValues,
  RJ_SP3_BATCH_TAG_KEYS,
  RJ_SP3_PERSIST_ONLY_KEYS,
  PENYITAAN_S17_TAG_KEYS,
  isPenyitaanNoNumberCode,
  getPenyitaanS17Config,
  buildPenyitaanArchiveMeta,
  extractCaseBaSitaList,
  stripLeadingEvidenceNumber,
  resolveSuspectTapTskInfo,
  buildCaseTapTskMap,
  applyTapTskAliasKeys,
  TAP_TSK_ROOT_ALIAS_KEYS,
  isTapTskReferencingTemplate
} from '../../services/mindikGenerator';
import { TwoWitnessBaCards } from '../../components/mindik/PersonIdentity11Form';
import Tahap6FormPanel from '../../components/mindik/Tahap6FormPanel';
import Tahap7FormPanel from '../../components/mindik/Tahap7FormPanel';
import Tahap8FormPanel from '../../components/mindik/Tahap8FormPanel';
import SpdpVarianFormPanel from '../../components/mindik/SpdpVarianFormPanel';
import RjSp3FormPanel from '../../components/mindik/RjSp3FormPanel';
import PenyitaanFormPanel from '../../components/mindik/PenyitaanFormPanel';
import {
  MINDIK_PRESETS,
  MINDIK_PRESET_TITLES,
  convertPresetToDynamicFields
} from '../../constants/mindikPresets';
import {
  toCanonicalMindikCode,
  isValidOfficialDocNumber,
  resolveLatestArchiveDoc,
  getSubjectModeForTemplate,
  isDocumentLinkedToCase
} from '../../constants/mindikChainRegistry';
import {
  DOCUMENTS_LOCAL_STORAGE_KEY,
  upsertDocumentToSupabaseSafe
} from '../../services/localDataSyncService';
import './MindikTree.css';
import MindikTreePanel, {
  MindikSuspectSwitcher,
  MindikInspectorContainer
} from '../../components/mindikTree/MindikTreePanel';
import {
  buildMindikTreeModel,
  PARENT_TO_AUTO_OPEN_BRANCH,
  triggerMtreeClickSpark
} from '../../components/mindikTree/mindikTreeConfig';
import { MindikDatePicker, MindikDateRangePicker } from '../../components/mindik/MindikDatePicker';
import { MindikTimePicker } from '../../components/mindik/MindikTimePicker';

const GELEDAH_DRAFT_STORAGE_PREFIX = 'emindik_geledah_draft_';
const GELEDAH_PERSIST_KEYS = [
  'TANGGAL_GELEDAH_DATE',
  'TANGGAL_GELEDAH_ISO',
  'JAM_GELEDAH_TIME',
  'JAM_GELEDAH',
  'LOKASI_GELEDAH',
  'URAIAN_HASIL_GELEDAH',
  'NO_SPRIN_GELEDAH',
  'TGL_SPRIN_GELEDAH',
  'TGL_BA_GELEDAH',
  'NO_SURAT_IZIN_GELEDAH',
  'TGL_SURAT_IZIN_GELEDAH',
  'NO_TAP_IZIN_GELEDAH',
  'TGL_TAP_IZIN_GELEDAH',
  'NAMA_PENGHUNI_GELEDAH',
  'NIK_PENGHUNI_GELEDAH',
  'TTL_PENGHUNI_GELEDAH',
  'PEKERJAAN_PENGHUNI_GELEDAH',
  'KEWARGANEGARAAN_PENGHUNI_GELEDAH',
  'AGAMA_PENGHUNI_GELEDAH',
  'ALAMAT_PENGHUNI_GELEDAH',
  'NAMA_SAKSI_1', 'NIK_SAKSI_1', 'TTL_SAKSI_1', 'PEKERJAAN_SAKSI_1', 'KEWARGANEGARAAN_SAKSI_1', 'AGAMA_SAKSI_1', 'ALAMAT_SAKSI_1', 'JABATAN_SAKSI_1',
  'NAMA_SAKSI_2', 'NIK_SAKSI_2', 'TTL_SAKSI_2', 'PEKERJAAN_SAKSI_2', 'KEWARGANEGARAAN_SAKSI_2', 'AGAMA_SAKSI_2', 'ALAMAT_SAKSI_2', 'JABATAN_SAKSI_2'
];

const readGeledahDraft = (caseId) => {
  if (!caseId) return {};
  try {
    const raw = window.localStorage.getItem(`${GELEDAH_DRAFT_STORAGE_PREFIX}${caseId}`);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
};

const writeGeledahDraft = (targetCase, valuesObj) => {
  if (!targetCase?.id || !valuesObj || typeof valuesObj !== 'object') return {};
  const existingCaseGeledah =
    targetCase.references?.geledah && typeof targetCase.references.geledah === 'object'
      ? targetCase.references.geledah
      : {};
  const merged = {
    ...existingCaseGeledah,
    ...readGeledahDraft(targetCase.id)
  };
  GELEDAH_PERSIST_KEYS.forEach((k) => {
    if (valuesObj[k] !== undefined) {
      merged[k] = String(valuesObj[k] ?? '');
    }
  });
  try {
    window.localStorage.setItem(`${GELEDAH_DRAFT_STORAGE_PREFIX}${targetCase.id}`, JSON.stringify(merged));
  } catch {
    // Abaikan jika storage quota penuh
  }
  targetCase.references = {
    ...(targetCase.references && typeof targetCase.references === 'object' ? targetCase.references : {}),
    geledah: merged
  };
  return merged;
};

const PENANGGUHAN_DRAFT_STORAGE_PREFIX = 'emindik_penangguhan_draft_';
const getPenangguhanSuspectStorageKey = (targetSuspect) => {
  if (!targetSuspect) return 'default';
  if (typeof targetSuspect === 'string') {
    return String(targetSuspect).trim().toLowerCase().replace(/\s+/g, '_') || 'default';
  }
  const idPart = String(targetSuspect.id || targetSuspect.suspect_id || '').trim();
  if (idPart) return `id_${idPart}`;
  const namePart = String(targetSuspect.nama || targetSuspect.nama_lengkap || targetSuspect.name || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '_');
  return namePart ? `name_${namePart}` : 'default';
};

const readPenangguhanDraft = (caseId, targetSuspect = null) => {
  if (!caseId) return {};
  const subjKey = getPenangguhanSuspectStorageKey(targetSuspect);
  try {
    const raw = window.localStorage.getItem(`${PENANGGUHAN_DRAFT_STORAGE_PREFIX}${caseId}::${subjKey}`);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
};

const writePenangguhanDraft = (targetCase, targetSuspect, valuesObj) => {
  if (!targetCase?.id || !valuesObj || typeof valuesObj !== 'object') return {};
  const subjKey = getPenangguhanSuspectStorageKey(targetSuspect);
  const rootRef =
    targetCase.references?.penangguhanAlih && typeof targetCase.references.penangguhanAlih === 'object'
      ? targetCase.references.penangguhanAlih
      : {};
  const existingScoped =
    rootRef[subjKey] && typeof rootRef[subjKey] === 'object' ? rootRef[subjKey] : {};
  const merged = {
    ...existingScoped,
    ...readPenangguhanDraft(targetCase.id, targetSuspect)
  };
  PENANGGUHAN_ALIH_PERSIST_KEYS.forEach((k) => {
    if (valuesObj[k] !== undefined) {
      merged[k] = String(valuesObj[k] ?? '');
    }
  });
  try {
    window.localStorage.setItem(`${PENANGGUHAN_DRAFT_STORAGE_PREFIX}${targetCase.id}::${subjKey}`, JSON.stringify(merged));
  } catch {
    // Abaikan jika storage quota penuh
  }
  targetCase.references = {
    ...(targetCase.references && typeof targetCase.references === 'object' ? targetCase.references : {}),
    penangguhanAlih: {
      ...rootRef,
      [subjKey]: merged
    }
  };
  return merged;
};

const PEMBANTARAN_DRAFT_STORAGE_PREFIX = 'emindik_pembantaran_draft_';
const readPembantaranDraft = (caseId, targetSuspect = null) => {
  if (!caseId) return {};
  const subjKey = getPenangguhanSuspectStorageKey(targetSuspect);
  try {
    const raw = window.localStorage.getItem(`${PEMBANTARAN_DRAFT_STORAGE_PREFIX}${caseId}::${subjKey}`);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
};

const writePembantaranDraft = (targetCase, targetSuspect, valuesObj) => {
  if (!targetCase?.id || !valuesObj || typeof valuesObj !== 'object') return {};
  const subjKey = getPenangguhanSuspectStorageKey(targetSuspect);
  const rootRef =
    targetCase.references?.pembantaranLanjutan && typeof targetCase.references.pembantaranLanjutan === 'object'
      ? targetCase.references.pembantaranLanjutan
      : {};
  const existingScoped =
    rootRef[subjKey] && typeof rootRef[subjKey] === 'object' ? rootRef[subjKey] : {};
  const merged = {
    ...existingScoped,
    ...readPembantaranDraft(targetCase.id, targetSuspect)
  };
  PEMBANTARAN_LANJUTAN_PERSIST_KEYS.forEach((k) => {
    if (valuesObj[k] !== undefined) {
      merged[k] = String(valuesObj[k] ?? '');
    }
  });
  try {
    window.localStorage.setItem(`${PEMBANTARAN_DRAFT_STORAGE_PREFIX}${targetCase.id}::${subjKey}`, JSON.stringify(merged));
  } catch {
    // Abaikan jika storage quota penuh
  }
  targetCase.references = {
    ...(targetCase.references && typeof targetCase.references === 'object' ? targetCase.references : {}),
    pembantaranLanjutan: {
      ...rootRef,
      [subjKey]: merged
    }
  };
  return merged;
};

const PENGHENTIAN_RJ_DRAFT_STORAGE_PREFIX = 'emindik_penghentian_rj_draft_';
const readPenghentianRjDraft = (caseId) => {
  if (!caseId) return {};
  try {
    const raw = window.localStorage.getItem(`${PENGHENTIAN_RJ_DRAFT_STORAGE_PREFIX}${caseId}`);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
};

const writePenghentianRjDraft = (targetCase, valuesObj) => {
  if (!targetCase?.id || !valuesObj || typeof valuesObj !== 'object') return {};
  const existingRef =
    targetCase.references?.penghentianRj && typeof targetCase.references.penghentianRj === 'object'
      ? targetCase.references.penghentianRj
      : {};
  const merged = {
    ...existingRef,
    ...readPenghentianRjDraft(targetCase.id)
  };
  PENGHENTIAN_RJ_PERSIST_KEYS.forEach((k) => {
    if (valuesObj[k] !== undefined) {
      merged[k] = String(valuesObj[k] ?? '');
    }
  });
  try {
    window.localStorage.setItem(`${PENGHENTIAN_RJ_DRAFT_STORAGE_PREFIX}${targetCase.id}`, JSON.stringify(merged));
  } catch {
    // Abaikan jika storage quota penuh
  }
  targetCase.references = {
    ...(targetCase.references && typeof targetCase.references === 'object' ? targetCase.references : {}),
    penghentianRj: merged
  };
  return merged;
};

const TAHAP_6_DRAFT_STORAGE_PREFIX = 'emindik_tahap6_draft_';
const readTahap6Draft = (caseId) => {
  if (!caseId) return {};
  try {
    const raw = window.localStorage.getItem(`${TAHAP_6_DRAFT_STORAGE_PREFIX}${caseId}`);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
};

const writeTahap6Draft = (targetCase, valuesObj) => {
  if (!targetCase?.id || !valuesObj || typeof valuesObj !== 'object') return {};
  const existingRef =
    targetCase.references?.tahap6 && typeof targetCase.references.tahap6 === 'object'
      ? targetCase.references.tahap6
      : {};
  const merged = {
    ...existingRef,
    ...readTahap6Draft(targetCase.id)
  };
  TAHAP_6_PERSIST_KEYS.forEach((k) => {
    if (valuesObj[k] !== undefined) {
      merged[k] = String(valuesObj[k] ?? '');
    }
  });
  try {
    window.localStorage.setItem(`${TAHAP_6_DRAFT_STORAGE_PREFIX}${targetCase.id}`, JSON.stringify(merged));
  } catch {
    // Abaikan jika storage quota penuh
  }
  targetCase.references = {
    ...(targetCase.references && typeof targetCase.references === 'object' ? targetCase.references : {}),
    tahap6: merged
  };
  return merged;
};

const DPO_DRAFT_STORAGE_PREFIX = 'emindik_dpo_draft_';
const readDpoDraft = (caseId, targetSuspect = null) => {
  if (!caseId) return {};
  const subjKey = getPenangguhanSuspectStorageKey(targetSuspect);
  try {
    const raw = window.localStorage.getItem(`${DPO_DRAFT_STORAGE_PREFIX}${caseId}::${subjKey}`);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
};

const writeDpoDraft = (targetCase, targetSuspect, valuesObj) => {
  if (!targetCase?.id || !valuesObj || typeof valuesObj !== 'object') return {};
  const subjKey = getPenangguhanSuspectStorageKey(targetSuspect);
  const rootRef =
    targetCase.references?.dpo && typeof targetCase.references.dpo === 'object'
      ? targetCase.references.dpo
      : {};
  const existingScoped =
    rootRef[subjKey] && typeof rootRef[subjKey] === 'object' ? rootRef[subjKey] : {};
  const merged = {
    ...existingScoped,
    ...readDpoDraft(targetCase.id, targetSuspect)
  };
  TAHAP_7_DPO_PERSIST_KEYS.forEach((k) => {
    if (valuesObj[k] !== undefined) {
      merged[k] = String(valuesObj[k] ?? '');
    }
  });
  try {
    window.localStorage.setItem(`${DPO_DRAFT_STORAGE_PREFIX}${targetCase.id}::${subjKey}`, JSON.stringify(merged));
  } catch {
    // Abaikan jika storage quota penuh
  }
  targetCase.references = {
    ...(targetCase.references && typeof targetCase.references === 'object' ? targetCase.references : {}),
    dpo: {
      ...rootRef,
      [subjKey]: merged
    }
  };
  return merged;
};

const DPB_DRAFT_STORAGE_PREFIX = 'emindik_dpb_draft_';
const readDpbDraft = (caseId) => {
  if (!caseId) return {};
  try {
    const raw = window.localStorage.getItem(`${DPB_DRAFT_STORAGE_PREFIX}${caseId}`);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
};

const writeDpbDraft = (targetCase, valuesObj) => {
  if (!targetCase?.id || !valuesObj || typeof valuesObj !== 'object') return {};
  const existingRef =
    targetCase.references?.dpb && typeof targetCase.references.dpb === 'object'
      ? targetCase.references.dpb
      : {};
  const merged = {
    ...existingRef,
    ...readDpbDraft(targetCase.id)
  };
  TAHAP_7_DPB_PERSIST_KEYS.forEach((k) => {
    if (valuesObj[k] !== undefined) {
      merged[k] = String(valuesObj[k] ?? '');
    }
  });
  try {
    window.localStorage.setItem(`${DPB_DRAFT_STORAGE_PREFIX}${targetCase.id}`, JSON.stringify(merged));
  } catch {
    // Abaikan jika storage quota penuh
  }
  targetCase.references = {
    ...(targetCase.references && typeof targetCase.references === 'object' ? targetCase.references : {}),
    dpb: merged
  };
  return merged;
};

const TAHAP_7_CASE_DRAFT_STORAGE_PREFIX = 'emindik_tahap7_case_draft_';
const readTahap7CaseDraft = (caseId) => {
  if (!caseId) return {};
  try {
    const raw = window.localStorage.getItem(`${TAHAP_7_CASE_DRAFT_STORAGE_PREFIX}${caseId}`);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
};

const writeTahap7CaseDraft = (targetCase, valuesObj) => {
  if (!targetCase?.id || !valuesObj || typeof valuesObj !== 'object') return {};
  const existingRef =
    targetCase.references?.tahap7Case && typeof targetCase.references.tahap7Case === 'object'
      ? targetCase.references.tahap7Case
      : {};
  const merged = {
    ...existingRef,
    ...readTahap7CaseDraft(targetCase.id)
  };
  TAHAP_7_CASE_PERSIST_KEYS.forEach((k) => {
    if (valuesObj[k] !== undefined) {
      merged[k] = String(valuesObj[k] ?? '');
    }
  });
  try {
    window.localStorage.setItem(`${TAHAP_7_CASE_DRAFT_STORAGE_PREFIX}${targetCase.id}`, JSON.stringify(merged));
  } catch {
    // Abaikan jika storage quota penuh
  }
  targetCase.references = {
    ...(targetCase.references && typeof targetCase.references === 'object' ? targetCase.references : {}),
    tahap7Case: merged
  };
  return merged;
};

const TAHAP_8_TSK_DRAFT_STORAGE_PREFIX = 'emindik_tahap8_tsk_draft_';
const readTahap8TskDraft = (caseId, suspectObj) => {
  if (!caseId) return {};
  const subjKey = getPenangguhanSuspectStorageKey(suspectObj);
  try {
    const raw = window.localStorage.getItem(`${TAHAP_8_TSK_DRAFT_STORAGE_PREFIX}${caseId}::${subjKey}`);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
};

const writeTahap8TskDraft = (targetCase, targetSuspect, valuesObj) => {
  if (!targetCase?.id || !valuesObj || typeof valuesObj !== 'object') return {};
  const subjKey = getPenangguhanSuspectStorageKey(targetSuspect);
  const rootRef =
    targetCase.references?.tahap8Suspect && typeof targetCase.references.tahap8Suspect === 'object'
      ? targetCase.references.tahap8Suspect
      : {};
  const existingScoped =
    rootRef[subjKey] && typeof rootRef[subjKey] === 'object' ? rootRef[subjKey] : {};
  const merged = {
    ...existingScoped,
    ...readTahap8TskDraft(targetCase.id, targetSuspect)
  };
  TAHAP_8_SUSPECT_PERSIST_KEYS.forEach((k) => {
    if (valuesObj[k] !== undefined) {
      merged[k] = String(valuesObj[k] ?? '');
    }
  });
  try {
    window.localStorage.setItem(`${TAHAP_8_TSK_DRAFT_STORAGE_PREFIX}${targetCase.id}::${subjKey}`, JSON.stringify(merged));
  } catch {
    // Abaikan jika storage quota penuh
  }
  targetCase.references = {
    ...(targetCase.references && typeof targetCase.references === 'object' ? targetCase.references : {}),
    tahap8Suspect: {
      ...rootRef,
      [subjKey]: merged
    }
  };
  return merged;
};

const TAHAP_8_CASE_DRAFT_STORAGE_PREFIX = 'emindik_tahap8_case_draft_';
const readTahap8CaseDraft = (caseId) => {
  if (!caseId) return {};
  try {
    const raw = window.localStorage.getItem(`${TAHAP_8_CASE_DRAFT_STORAGE_PREFIX}${caseId}`);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
};

const writeTahap8CaseDraft = (targetCase, valuesObj) => {
  if (!targetCase?.id || !valuesObj || typeof valuesObj !== 'object') return {};
  const existingRef =
    targetCase.references?.tahap8Case && typeof targetCase.references.tahap8Case === 'object'
      ? targetCase.references.tahap8Case
      : {};
  const merged = {
    ...existingRef,
    ...readTahap8CaseDraft(targetCase.id)
  };
  TAHAP_8_CASE_PERSIST_KEYS.forEach((k) => {
    if (valuesObj[k] !== undefined) {
      merged[k] = String(valuesObj[k] ?? '');
    }
  });
  try {
    window.localStorage.setItem(`${TAHAP_8_CASE_DRAFT_STORAGE_PREFIX}${targetCase.id}`, JSON.stringify(merged));
  } catch {
    // Abaikan jika storage quota penuh
  }
  targetCase.references = {
    ...(targetCase.references && typeof targetCase.references === 'object' ? targetCase.references : {}),
    tahap8Case: merged
  };
  return merged;
};

const SPDP_VARIAN_DRAFT_STORAGE_PREFIX = 'emindik_spdp_varian_draft_';
const readSpdpVarianDraft = (caseId) => {
  if (!caseId) return {};
  try {
    const raw = window.localStorage.getItem(`${SPDP_VARIAN_DRAFT_STORAGE_PREFIX}${caseId}`);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
};

const writeSpdpVarianDraft = (targetCase, valuesObj) => {
  if (!targetCase?.id || !valuesObj || typeof valuesObj !== 'object') return {};
  const existingRef =
    targetCase.references?.spdpVarian && typeof targetCase.references.spdpVarian === 'object'
      ? targetCase.references.spdpVarian
      : {};
  const merged = {
    ...existingRef,
    ...readSpdpVarianDraft(targetCase.id)
  };
  SPDP_VARIAN_PERSIST_KEYS.forEach((k) => {
    if (valuesObj[k] !== undefined) {
      merged[k] = String(valuesObj[k] ?? '');
    }
  });
  try {
    window.localStorage.setItem(`${SPDP_VARIAN_DRAFT_STORAGE_PREFIX}${targetCase.id}`, JSON.stringify(merged));
  } catch {
    // Abaikan jika storage quota penuh
  }
  targetCase.references = {
    ...(targetCase.references && typeof targetCase.references === 'object' ? targetCase.references : {}),
    spdpVarian: merged
  };
  return merged;
};

const RJ_SP3_BATCH_DRAFT_STORAGE_PREFIX = 'emindik_rj_sp3_batch_draft_';
const readRjSp3BatchDraft = (caseId) => {
  if (!caseId) return {};
  try {
    const raw = window.localStorage.getItem(`${RJ_SP3_BATCH_DRAFT_STORAGE_PREFIX}${caseId}`);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
};

const writeRjSp3BatchDraft = (targetCase, valuesObj) => {
  if (!targetCase?.id || !valuesObj || typeof valuesObj !== 'object') return {};
  const existingRef =
    targetCase.references?.rjSp3Batch && typeof targetCase.references.rjSp3Batch === 'object'
      ? targetCase.references.rjSp3Batch
      : {};
  const merged = {
    ...existingRef,
    ...readRjSp3BatchDraft(targetCase.id)
  };
  RJ_SP3_PERSIST_ONLY_KEYS.forEach((k) => {
    if (valuesObj[k] !== undefined) {
      merged[k] = String(valuesObj[k] ?? '');
    }
  });
  try {
    window.localStorage.setItem(`${RJ_SP3_BATCH_DRAFT_STORAGE_PREFIX}${targetCase.id}`, JSON.stringify(merged));
  } catch {
    // Abaikan jika storage quota penuh
  }
  targetCase.references = {
    ...(targetCase.references && typeof targetCase.references === 'object' ? targetCase.references : {}),
    rjSp3Batch: merged
  };
  return merged;
};

export default function MindikGeneratorView({
  cases = [],
  personnel = [],
  userRole = 'anggota',
  initialCase = null,
  initialTemplate = null,
  initialSuspectId = null,
  onSaveDocument,
  onOpenTemplateStudio,
  templates = []
}) {
  const isSuperAdmin = userRole === 'super_admin';

  // --- STATE PERKARA (KASUS BERBASIS LP) ---
  const [selectedCaseId, setSelectedCaseId] = useState(
    initialCase ? initialCase.id : (cases[0]?.id || '')
  );
  const [caseSearchQuery, setCaseSearchQuery] = useState('');
  const [activeCaseDocs, setActiveCaseDocs] = useState([]);
  const [caseSuspects, setCaseSuspects] = useState([]);
  const [selectedSuspectId, setSelectedSuspectId] = useState(initialSuspectId || '');
  const [selectedSubjectCategory, setSelectedSubjectCategory] = useState('ALL');
  const [selectedTargetSubjectKeys, setSelectedTargetSubjectKeys] = useState([]);
  const [s383StoredWitnesses, setS383StoredWitnesses] = useState([]);
  const [baHakStoredSuspects, setBaHakStoredSuspects] = useState([]);
  const [baHakStoredVictims, setBaHakStoredVictims] = useState([]);
  const [baHakSelectedRole, setBaHakSelectedRole] = useState('Saksi');
  const [s383WitnessId, setS383WitnessId] = useState('');
  const [s383WitnessCaseId, setS383WitnessCaseId] = useState('');
  const [s383RoleSavedWitnessId, setS383RoleSavedWitnessId] = useState('');
  const [s383AutoHandoffNotice, setS383AutoHandoffNotice] = useState('');
  const [isLoadingDocs, setIsLoadingDocs] = useState(false);

  // Ambil data perkara aktif
  const currentCase = useMemo(() => {
    return cases.find(c => c.id === selectedCaseId) || cases[0] || null;
  }, [cases, selectedCaseId]);
  const selectedCase = currentCase;

  // --- STATE TEMPLATE MINDIK ---
  const [allTemplates, setAllTemplates] = useState(Array.isArray(templates) && templates.length > 0 ? templates : []);
  const [isLoadingTemplates, setIsLoadingTemplates] = useState(false);
  const [selectedTemplateCode, setSelectedTemplateCode] = useState(
    initialTemplate ? (initialTemplate.code || initialTemplate.template_code) : 'SPRIN_SIDIK'
  );
  const [templateSearch, setTemplateSearch] = useState('');

  // --- STATE FORM GENERATOR & MODAL UI ---
  const [formValues, setFormValues] = useState({});
  const [noUrutInput, setNoUrutInput] = useState('');
  const [showOptionalSubjectPicker, setShowOptionalSubjectPicker] = useState(false);
  const [isCaseDetailModalOpen, setIsCaseDetailModalOpen] = useState(false);
  const [isTeamModalOpen, setIsTeamModalOpen] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [feedbackNotice, setFeedbackNotice] = useState(null);
  const [isPreviewModalOpen, setIsPreviewModalOpen] = useState(false);
  const [isPemanggilDropdownOpen, setIsPemanggilDropdownOpen] = useState(false);
  const [pemanggilSearchQuery, setPemanggilSearchQuery] = useState('');
  const [isEmergencySuspectUnlock, setIsEmergencySuspectUnlock] = useState(false);
  const pemanggilDropdownRef = useRef(null);

  // Direktori Penyidik Pemanggil (Gabungan Direktori Personel Supabase & Tim Penyidik Perkara Aktif)
  const directoryInvestigatorsList = useMemo(() => {
    const rawPool = [
      ...(Array.isArray(personnel) ? personnel : []),
      ...(Array.isArray(currentCase?.investigators) ? currentCase.investigators : []),
      ...(Array.isArray(currentCase?.references?.investigators) ? currentCase.references.investigators : [])
    ];
    if (currentCase?.penyidik_1_nama || currentCase?.penyidik_nama) {
      rawPool.push({
        id: 'case_penyidik_1',
        nama: currentCase.penyidik_1_nama || currentCase.penyidik_nama,
        pangkat: currentCase.penyidik_1_pangkat || currentCase.penyidik_pangkat || '',
        nrp: currentCase.penyidik_1_nrp || currentCase.penyidik_nrp || '',
        jabatan: currentCase.penyidik_1_jabatan || currentCase.penyidik_jabatan || 'Penyidik Pembantu',
        phone: currentCase.penyidik_1_hp || currentCase.penyidik_hp || currentCase.no_hp_penyidik || ''
      });
    }
    const seen = new Map();
    rawPool.forEach((raw, idx) => {
      if (!raw || typeof raw !== 'object') return;
      const rawName = String(raw.nama || raw.name || '').trim();
      if (!rawName || rawName === '-') return;
      const rawRank = String(raw.pangkat || raw.rank || '').trim();
      const pangkatSingkat = formatPangkatSingkat(rawRank);
      const cleanNama = pangkatSingkat && rawName.toUpperCase().startsWith(`${pangkatSingkat} `)
        ? rawName.slice(pangkatSingkat.length).trim()
        : rawName;
      const nrp = String(raw.nrp || '').trim();
      const rawJabatan = String(raw.jabatan || raw.role || 'Penyidik Pembantu').trim();
      const jabatan = resolveJabatanPenyidikByPangkat(pangkatSingkat || rawRank, rawJabatan);
      const phone = String(
        raw.phone || raw.no_hp || raw.no_telepon || raw.telepon || raw.whatsapp || raw.hp || ''
      ).trim();
      const dedupKey = (nrp && nrp !== '-') ? `nrp:${nrp.toLowerCase()}` : `name:${cleanNama.toLowerCase().replace(/\s+/g, ' ')}`;
      const fullLabel = [pangkatSingkat, cleanNama].filter(Boolean).join(' ').trim();
      const existing = seen.get(dedupKey);
      if (!existing) {
        seen.set(dedupKey, {
          id: String(raw.id || dedupKey || `inv_${idx}`),
          nama: cleanNama,
          pangkat: rawRank,
          pangkatSingkat,
          fullLabel,
          nrp,
          jabatan,
          phone: phone !== '-' ? phone : ''
        });
      } else {
        if (!existing.phone && phone && phone !== '-') existing.phone = phone;
        if ((!existing.nrp || existing.nrp === '-') && nrp && nrp !== '-') existing.nrp = nrp;
        if (!existing.pangkatSingkat && pangkatSingkat) {
          existing.pangkatSingkat = pangkatSingkat;
          existing.fullLabel = [pangkatSingkat, existing.nama].filter(Boolean).join(' ').trim();
        }
      }
    });
    return Array.from(seen.values());
  }, [personnel, currentCase]);

  useEffect(() => {
    if (!isPemanggilDropdownOpen) return undefined;
    const handleClickOutside = (ev) => {
      if (pemanggilDropdownRef.current && !pemanggilDropdownRef.current.contains(ev.target)) {
        setIsPemanggilDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isPemanggilDropdownOpen]);

  // Refs anti race-condition & deduplikasi pemanggilan buildUniversalCaseContext
  const caseFetchSeqRef = useRef(0);
  const docsLoadedCaseIdRef = useRef('');
  const lastTemplateKeyRef = useRef('');
  const prevAutoTemplateKeyRef = useRef('');
  const lastAutoSelectTplKeyRef = useRef('');
  const chainedContextCacheRef = useRef({ key: '', scalar: null });

  // 1. Muat Template dari Supabase `document_templates`
  const fetchTemplates = async () => {
    setIsLoadingTemplates(true);
    try {
      const { data, error } = await supabase
        .from('document_templates')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      if (data && data.length > 0) {
        setAllTemplates(data);
      } else if (Array.isArray(templates) && templates.length > 0) {
        setAllTemplates(templates);
      }
    } catch (err) {
      console.error('[MindikGeneratorView] Gagal mengambil template:', err);
      if (Array.isArray(templates) && templates.length > 0) {
        setAllTemplates(templates);
      }
    } finally {
      setIsLoadingTemplates(false);
    }
  };

  useEffect(() => {
    fetchTemplates();
  }, []);

  // 2. ISOLASI TOTAL BERBASIS LP:
  // Setiap selectedCaseId / currentCase berganti:
  // - Reset seluruh state terkait perkara sebelumnya secara sinkron (anti stale state)
  // - Batalkan hasil async perkara lama menggunakan caseFetchSeqRef
  // - Muat arsip dokumen perkara murni dari tabel resmi Supabase `public.documents`
  // - Muat tersangka perkara
  useEffect(() => {
    const fetchSeq = ++caseFetchSeqRef.current;
    docsLoadedCaseIdRef.current = '';
    lastAutoSelectTplKeyRef.current = '';
    prevAutoTemplateKeyRef.current = '';
    chainedContextCacheRef.current = { key: '', scalar: null };

    // Reset sinkron agar state perkara lama tidak pernah bocor ke perkara baru
    setActiveCaseDocs([]);
    setCaseSuspects([]);
    setSelectedSuspectId('');
    setSelectedTargetSubjectKeys([]);
    setIsSaved(false);
    setFeedbackNotice(null);

    if (!currentCase) {
      setFormValues({});
      return;
    }

    const todayStr = new Date().toISOString().split('T')[0];

    // Resolusi default Kasat Reskrim dari perkara, direktori personel, atau fallback resmi
    const kasatFromDirectory = (Array.isArray(personnel) ? personnel : []).find(
      (p) => p && (
        String(p.role || '').toUpperCase().includes('KASAT') ||
        String(p.jabatan || '').toUpperCase().includes('KASAT')
      )
    ) || null;
    const resolvedKasatNama = (
      currentCase.kasat_nama ||
      currentCase.atasan_nama ||
      currentCase.references?.kasat_nama ||
      currentCase.references?.atasan_nama ||
      kasatFromDirectory?.nama ||
      ''
    ).replace(/^(KOMISARIS\s+BESAR\s+POLISI|AJUN\s+KOMISARIS\s+BESAR\s+POLISI|KOMISARIS\s+POLISI|AJUN\s+KOMISARIS\s+POLISI|INSPEKTUR\s+POLISI\s+SATU|INSPEKTUR\s+POLISI\s+DUA|AJUN\s+INSPEKTUR\s+POLISI\s+SATU|AJUN\s+INSPEKTUR\s+POLISI\s+DUA|KOMBES\s*POL|AKBP|KOMPOL|AKP|IPTU|IPDA|AIPTU|AIPDA|BRIPKA|BRIGPOL|BRIGADIR|BRIPTU|BRIPDA)\.?\s+/i, '').trim();
    const resolvedKasatPangkat = formatPangkatSingkat(
      currentCase.kasat_pangkat ||
      currentCase.atasan_pangkat ||
      currentCase.references?.kasat_pangkat ||
      currentCase.references?.atasan_pangkat ||
      kasatFromDirectory?.pangkat ||
      ''
    ) || '';
    const resolvedKasatNrp = String(
      currentCase.kasat_nrp ||
      currentCase.atasan_nrp ||
      currentCase.references?.kasat_nrp ||
      currentCase.references?.atasan_nrp ||
      kasatFromDirectory?.nrp ||
      ''
    ).trim();
    const resolvedKasatJabatan = currentCase.kasat_jabatan || currentCase.atasan_jabatan || 'Kasat Reskrim';

    // Reset Form Values dengan tanggal ISO hari ini & nomor LP aktif
    setFormValues({
      TANGGAL_SURAT: todayStr,
      tanggal_surat: todayStr,
      DOC_DATE: todayStr,
      doc_date: todayStr,
      NOMOR_LP: currentCase.nomor_lp || currentCase.no_lp || '',
      nomor_lp: currentCase.nomor_lp || currentCase.no_lp || '',
      TANGGAL_LP: currentCase.tanggal_lp || currentCase.sprin_date || todayStr,
      tanggal_lp: currentCase.tanggal_lp || currentCase.sprin_date || todayStr,
      KASAT_NAMA: resolvedKasatNama,
      KASAT_PANGKAT: resolvedKasatPangkat,
      KASAT_NRP: resolvedKasatNrp,
      KASAT_JABATAN: resolvedKasatJabatan,
      ATASAN_NAMA: resolvedKasatNama,
      ATASAN_PANGKAT: resolvedKasatPangkat,
      ATASAN_NRP: resolvedKasatNrp,
      ATASAN_JABATAN: resolvedKasatJabatan,
      PENYIDIK_NAMA: currentCase.penyidik_1_nama || '',
      PENYIDIK_PANGKAT: formatPangkatSingkat(currentCase.penyidik_1_pangkat || ''),
      PENYIDIK_NRP: currentCase.penyidik_1_nrp || '',
      PENYIDIK_JABATAN: currentCase.penyidik_1_jabatan || '',
      NO_SPRIN_SIDIK: currentCase.no_sprin_sidik || '',
      TGL_SPRIN_SIDIK: currentCase.tgl_sprin_sidik || '',
      NO_SPRIN_GAS_SIDIK: currentCase.no_sp_gas_sidik || currentCase.no_sprin_gas_sidik || currentCase.references?.no_spgas_sidik || '',
      TGL_SPRIN_GAS_SIDIK: currentCase.tgl_sp_gas_sidik || currentCase.tgl_sprin_gas_sidik || currentCase.references?.tgl_spgas_sidik || '',
      MASA_BERLAKU: todayStr,
    });

    // Muat Arsip Dokumen murni dari tabel resmi public.documents (diurutkan created_at ASC)
    // Mencocokkan baik berdasarkan case_id (termasuk dumas_id / case-dumas-*) maupun normalisasi nomor_lp
    const fetchActiveCaseDocs = async (targetCase) => {
      const caseId = targetCase?.id;
      if (!caseId) {
        if (caseFetchSeqRef.current === fetchSeq) setActiveCaseDocs([]);
        return;
      }
      setIsLoadingDocs(true);
      try {
        const { data, error } = await supabase
          .from('documents')
          .select('*')
          .order('created_at', { ascending: true });

        if (error) throw error;
        if (caseFetchSeqRef.current !== fetchSeq) return;

        // Gabungkan hasil public.documents dengan cache lokal (jika ada dokumen offline yang belum tersinkron)
        let localCachedDocs = [];
        try {
          const parsedLocal = JSON.parse(localStorage.getItem(DOCUMENTS_LOCAL_STORAGE_KEY) || '[]');
          if (Array.isArray(parsedLocal)) localCachedDocs = parsedLocal;
        } catch { }

        const combinedById = new Map();
        [...(Array.isArray(data) ? data : []), ...localCachedDocs].forEach((doc) => {
          if (doc && doc.id && !combinedById.has(doc.id)) {
            combinedById.set(doc.id, doc);
          }
        });

        const matchedRows = Array.from(combinedById.values()).filter((doc) =>
          isDocumentLinkedToCase(doc, targetCase)
        );

        const normalizedDocs = matchedRows.map((doc) => {
          const rawCode = doc.template_code || doc.code || '';
          const rawTitle = doc.doc_title || doc.title || '';
          const canonicalCode = toCanonicalMindikCode(rawCode, rawTitle);
          const { docNo, rawDocDate, formattedDocDate } = extractArchivedDocNumberAndDate(doc);
          const isoTgl = toIsoDateString(rawDocDate) || rawDocDate || '';
          return {
            ...doc,
            template_code: canonicalCode,
            canonical_code: canonicalCode,
            original_template_code: rawCode,
            doc_number: docNo,
            tgl_surat: isoTgl || doc.created_at,
            formatted_date: formattedDocDate
          };
        });

        docsLoadedCaseIdRef.current = String(caseId).trim();
        setActiveCaseDocs(normalizedDocs);
      } catch (err) {
        if (caseFetchSeqRef.current === fetchSeq) {
          console.warn('[MindikGeneratorView] Gagal memuat arsip dokumen:', err?.message || err);
          docsLoadedCaseIdRef.current = String(caseId).trim();
          setActiveCaseDocs([]);
        }
      } finally {
        if (caseFetchSeqRef.current === fetchSeq) {
          setIsLoadingDocs(false);
        }
      }
    };

    fetchActiveCaseDocs(currentCase);

    // Muat Tersangka Perkara
    const loadCaseSuspects = async () => {
      try {
        if (!currentCase.id) return;
        const { data, error } = await supabase
          .from('case_suspects')
          .select('*')
          .eq('case_id', currentCase.id)
          .order('created_at', { ascending: true });

        if (error) throw error;
        if (caseFetchSeqRef.current !== fetchSeq) return;
        const list = data || [];
        setCaseSuspects(list);
        setSelectedSuspectId(list.length > 0 ? list[0].id : '');
      } catch (err) {
        if (caseFetchSeqRef.current === fetchSeq) {
          console.warn('[MindikGeneratorView] Gagal memuat daftar tersangka:', err);
        }
      }
    };

    loadCaseSuspects();
  }, [selectedCaseId, currentCase?.id]);

  // Suspect yang aktif dipilih
  const activeSuspect = useMemo(() => {
    return caseSuspects.find(s => s.id === selectedSuspectId) || caseSuspects[0] || null;
  }, [caseSuspects, selectedSuspectId]);

  // --- KATALOG SUBJEK HUKUM UNIVERSAL (4 KATEGORI: PELAPOR, SAKSI, TERLAPOR, TERSANGKA) ---
  const allCaseSubjects = useMemo(() => {
    if (!currentCase) {
      return { pelapor: [], saksi: [], terlapor: [], tersangka: [], all: [] };
    }
    const refs = currentCase.references || {};
    const normKey = (item) => {
      const nik = String(item?.nik || item?.no_identitas || '').trim();
      const name = String(item?.nama || item?.name || '').trim().toLowerCase().replace(/\s+/g, ' ');
      return {
        nik: nik && nik !== '-' ? nik.toLowerCase() : '',
        name
      };
    };

    const decorateCategory = (dedupedList, catKey, catLabel) =>
      dedupedList.map((norm, idx) => ({
        ...norm,
        _uid: `${catKey}:${norm.id || idx}:${norm.nama}`,
        _category: catKey,
        _categoryLabel: catLabel
      }));

    // 1. Pelapor / Korban
    const rawPelapor = [
      ...caseSuspects.filter(s => s && (s.status === 'pelapor' || s.status === 'korban')),
      ...(Array.isArray(currentCase.pelapor_list) ? currentCase.pelapor_list : []),
      ...(Array.isArray(refs.pelapor_list) ? refs.pelapor_list : []),
      ...(Array.isArray(currentCase.victims) ? currentCase.victims : []),
      ...(Array.isArray(refs.victims) ? refs.victims : [])
    ];
    if (currentCase.nama_pelapor || currentCase.pelapor_name || currentCase.pelapor) {
      rawPelapor.push({
        nama: currentCase.nama_pelapor || currentCase.pelapor_name || currentCase.pelapor,
        nik: currentCase.pelapor_nik || refs.pelapor_nik || '',
        kewarganegaraan: currentCase.pelapor_kewarganegaraan || refs.pelapor_kewarganegaraan || 'Indonesia',
        jenis_kelamin: currentCase.pelapor_jk || currentCase.pelapor_jenis_kelamin || refs.pelapor_jk || '',
        ttl: currentCase.pelapor_ttl || refs.pelapor_ttl || '',
        umur: currentCase.pelapor_umur || refs.pelapor_umur || '',
        pekerjaan: currentCase.pelapor_pekerjaan || refs.pelapor_pekerjaan || '',
        pendidikan: currentCase.pelapor_pendidikan || refs.pelapor_pendidikan || '',
        agama: currentCase.pelapor_agama || refs.pelapor_agama || 'Islam',
        status_kawin: currentCase.pelapor_status_kawin || currentCase.pelapor_status_pernikahan || refs.pelapor_status_kawin || '',
        alamat: currentCase.pelapor_alamat || refs.pelapor_alamat || currentCase.locus || ''
      });
    }

    // 2. Saksi
    const rawSaksi = [
      ...caseSuspects.filter(s => s && s.status === 'saksi'),
      ...(Array.isArray(currentCase.saksi_list) ? currentCase.saksi_list : []),
      ...(Array.isArray(refs.saksi_list) ? refs.saksi_list : []),
      ...(Array.isArray(currentCase.saksi) ? currentCase.saksi : [])
    ];

    // 3. Tersangka (prioritaskan record lengkap dari public.case_suspects + references.tersangka_list)
    const rawTersangka = [
      ...caseSuspects.filter(s => s && (s.status === 'tersangka' || !s.status)),
      ...(Array.isArray(currentCase.tersangka_list) ? currentCase.tersangka_list : []),
      ...(Array.isArray(refs.tersangka_list) ? refs.tersangka_list : [])
    ].map((item) => (item && typeof item === 'object' ? { ...item, id: ensurePermanentSuspectId(item.id) } : item));

    // 4. Terlapor (Calon Tersangka) — jika perkara sudah memiliki terlapor_list eksplisit (termasuk []),
    //    hormati ketat dan JANGAN bangkitkan kembali dari person / nama_terlapor / terlapor_name / case_suspects lama.
    const explicitTerlaporExists = hasExplicitTerlaporArray(currentCase);
    const rawTerlapor = explicitTerlaporExists
      ? hydrateCaseTerlaporList(currentCase, [])
      : [
          ...caseSuspects.filter(s => s && s.status === 'terlapor'),
          ...(Array.isArray(currentCase.terlapor_list) ? currentCase.terlapor_list : []),
          ...(Array.isArray(refs.terlapor_list) ? refs.terlapor_list : [])
        ];
    if (!explicitTerlaporExists && rawTersangka.length === 0 && rawTerlapor.length === 0) {
      if (
        currentCase.person &&
        currentCase.person.nama &&
        String(currentCase.person.nama).trim().toLowerCase() !== 'dalam penyelidikan' &&
        currentCase.person.status !== 'saksi' &&
        currentCase.person.status !== 'pelapor'
      ) {
        rawTerlapor.push(currentCase.person);
      }
      const terlaporSingleName = String(currentCase.nama_terlapor || currentCase.terlapor_name || currentCase.terlapor || '').trim();
      if (terlaporSingleName && terlaporSingleName !== '-' && terlaporSingleName.toLowerCase() !== 'dalam penyelidikan') {
        rawTerlapor.push({
          nama: terlaporSingleName,
          alamat: currentCase.locus || '',
          status: 'terlapor'
        });
      }
    }

    // Jika orang yang sama ada di terlapor dan sudah ditetapkan sebagai tersangka di case_suspects,
    // gabungkan data non-kosongnya ke record tersangka dan hapus duplikatnya dari daftar terlapor.
    const mergedTersangkaWithTerlapor = deduplicateSubjectRecords(
      [
        ...rawTersangka,
        ...rawTerlapor.filter((tl) => {
          const tk = normKey(tl);
          return rawTersangka.some((ts) => {
            const sk = normKey(ts);
            return (tk.nik && sk.nik && tk.nik === sk.nik) || (tk.name && sk.name && tk.name === sk.name);
          });
        })
      ],
      'Tersangka'
    );

    const tskKeys = mergedTersangkaWithTerlapor.map(normKey);
    const filteredRawTerlaporOnly = rawTerlapor.filter((tl) => {
      const tk = normKey(tl);
      return !tskKeys.some((sk) =>
        (tk.nik && sk.nik && tk.nik === sk.nik) || (tk.name && sk.name && tk.name === sk.name)
      );
    });

    const pelapor = decorateCategory(deduplicateSubjectRecords(rawPelapor, 'Pelapor / Korban'), 'PELAPOR', 'Pelapor / Korban');
    const saksi = decorateCategory(deduplicateSubjectRecords(rawSaksi, 'Saksi'), 'SAKSI', 'Saksi');
    const terlapor = decorateCategory(deduplicateSubjectRecords(filteredRawTerlaporOnly, 'Terlapor (Calon Tsk)'), 'TERLAPOR', 'Terlapor (Calon Tsk)');
    const tersangka = decorateCategory(mergedTersangkaWithTerlapor, 'TERSANGKA', 'Tersangka');

    return {
      pelapor,
      saksi,
      terlapor,
      tersangka,
      all: [...tersangka, ...terlapor, ...saksi, ...pelapor]
    };
  }, [currentCase, caseSuspects]);

  // Daftar subjek yang sedang dipilih pada Pemilih Subjek Universal
  const selectedTargetSubjects = useMemo(() => {
    if (selectedTargetSubjectKeys.length === 0) return [];
    return allCaseSubjects.all.filter(s => selectedTargetSubjectKeys.includes(s._uid));
  }, [allCaseSubjects, selectedTargetSubjectKeys]);

  // Fungsi injeksi penuh ketika subjek dipilih di Pemilih Subjek Universal
  const applyUniversalSelectedSubjects = (nextSubjects) => {
    const selectedList = Array.isArray(nextSubjects) ? nextSubjects : [];
    const pool = [
      ...(Array.isArray(caseSuspects) ? caseSuspects : []),
      ...(Array.isArray(currentCase?.terlapor_list) ? currentCase.terlapor_list : []),
      ...(Array.isArray(currentCase?.references?.terlapor_list) ? currentCase.references.terlapor_list : []),
      ...(Array.isArray(currentCase?.tersangka_list) ? currentCase.tersangka_list : []),
      ...(Array.isArray(currentCase?.references?.tersangka_list) ? currentCase.references.tersangka_list : []),
      ...(currentCase?.person ? [currentCase.person] : [])
    ];

    const enrichSubj = (item) => {
      if (!item || typeof item !== 'object') return item;
      const itemId = item.id ? String(item.id).trim() : '';
      const itemName = String(item.nama || item.name || '').trim().toLowerCase();
      const matched = pool.find((cand) => {
        if (!cand || typeof cand !== 'object') return false;
        if (itemId && cand.id && String(cand.id).trim() === itemId) return true;
        const cName = String(cand.nama || cand.name || '').trim().toLowerCase();
        return Boolean(itemName && cName && cName === itemName);
      });
      if (!matched) return item;
      const merged = { ...matched };
      Object.keys(item).forEach((k) => {
        const v = item[k];
        if (v !== undefined && v !== null && String(v).trim() !== '' && String(v).trim() !== '-') {
          merged[k] = v;
        }
      });
      return merged;
    };

    if (selectedList.length === 0) {
      setFormValues(prev => {
        const next = { ...prev };
        delete next.__SELECTED_SUBJECTS__;
        return next;
      });
      setIsSaved(false);
      return;
    }

    const enrichedRaw = selectedList.map(enrichSubj);
    const enrichedSubjects = deduplicateSubjectRecords(enrichedRaw, enrichedRaw[0]?._categoryLabel || 'Subjek')
      .map((norm, i) => ({
        ...enrichedRaw[i],
        ...norm
      }));
    if (enrichedSubjects.length === 0) return;
    const primary = enrichedSubjects[0];

    // Jika subjek punya id di caseSuspects, sinkronkan juga selectedSuspectId
    if (primary.id && caseSuspects.some(cs => String(cs.id) === String(primary.id))) {
      setSelectedSuspectId(primary.id);
    }

    const activeTplTitleUpper = String(currentTemplate?.title || currentTemplate?.name || '').toUpperCase();
    const isTerlaporTemplate = activeCanonicalCode.includes('TERLAPOR') || activeTplTitleUpper.includes('TERLAPOR');

    setFormValues(prev => {
      const next = { ...prev };
      next.__SELECTED_SUBJECTS__ = enrichedSubjects;

      // Isi penuh TERLAPOR_1..5_*, SUBJEK_1..5_*, dan array loop {#TERLAPOR} / {#SUBJEK}
      populateSubjectPrefixVariables(next, 'SUBJEK', enrichedSubjects, primary);
      populateSubjectPrefixVariables(next, primary._category || 'TERLAPOR', enrichedSubjects, primary);
      populateIndexedSubjectGroup(next, enrichedSubjects, ['TERLAPOR', 'SUBJEK'], pool);

      if (isTerlaporTemplate) {
        populateIndexedSubjectGroup(next, enrichedSubjects, ['TSK', 'TERSANGKA'], pool);
      }

      const rawCodeSubjNow = (currentTemplate?.code || currentTemplate?.template_code || '').toUpperCase().trim();
      const isSpglSubjTpl =
        activeCanonicalCode.startsWith('SPGL_') ||
        rawCodeSubjNow.startsWith('SPGL_') ||
        rawCodeSubjNow.includes('PANGGIL');
      const isSpglSaksiSubjTpl =
        activeCanonicalCode.startsWith('SPGL_SAKSI') ||
        rawCodeSubjNow.startsWith('SPGL_SAKSI') ||
        rawCodeSubjNow.includes('PANGGILAN_SAKSI') ||
        primary._category === 'SAKSI';

      if (isSpglSaksiSubjTpl) {
        const normSaksi = normalizeSubjectRecord(primary, 0, 'Saksi') || primary;
        populateSubjectPrefixVariables(next, 'SAKSI', enrichedSubjects, normSaksi);
        next.NAMA_SAKSI = normSaksi.nama || '';
        next.SAKSI_NAMA = normSaksi.nama || '';
        next.NAMA_DIPANGGIL = normSaksi.nama || '';
        next.KERJA_SAKSI = normSaksi.pekerjaan || '';
        next.PEKERJAAN_SAKSI = normSaksi.pekerjaan || '';
        next.ALAMAT_SAKSI = normSaksi.alamat || '';
        next.TTL_SAKSI = normSaksi.ttl || '';
        next.NIK_SAKSI = normSaksi.nik || '-';
        Object.assign(next, buildPerson11Tags(normSaksi, 'SAKSI'));
        const spglSaksi1Match = resolveFirstSummonsDocForSubject(activeCaseDocs, 'SAKSI', normSaksi);
        if (spglSaksi1Match.found && spglSaksi1Match.docNo) {
          assignFirstSummonsReferenceTags(
            next,
            'SAKSI',
            spglSaksi1Match.docNo,
            spglSaksi1Match.formattedDocDate,
            spglSaksi1Match.rawDocDate,
            true
          );
        }
      }

      // Untuk surat penetapan tersangka / upaya paksa / SPDP yang memakai tag datar TERSANGKA_* atau NAMA_TERSANGKA..ALAMAT:
      if (isTerlaporTemplate || primary._category === 'TERLAPOR' || primary._category === 'TERSANGKA' || activeCanonicalCode.startsWith('SPGL_TSK')) {
        const normPrimary = normalizeSubjectRecord(primary, 0, primary._category || 'Terlapor') || primary;
        populateSubjectPrefixVariables(next, 'TERSANGKA', enrichedSubjects, normPrimary);
        populateSubjectPrefixVariables(next, 'TERLAPOR', enrichedSubjects, normPrimary);
        next.NAMA_TERSANGKA = normPrimary.nama || '';
        next.nama_tersangka = normPrimary.nama || '';
        next.NAMA_TSK = normPrimary.nama || '';
        next.NAMA_DIPANGGIL = normPrimary.nama || '';
        next.KERJA_TSK = normPrimary.pekerjaan || '';
        next.PEKERJAAN_TSK = normPrimary.pekerjaan || '';
        next.ALAMAT_TSK = normPrimary.alamat || '';
        const spglTsk1Match = resolveFirstSummonsDocForSubject(activeCaseDocs, 'TSK', normPrimary);
        if (spglTsk1Match.found && spglTsk1Match.docNo) {
          assignFirstSummonsReferenceTags(
            next,
            'TSK',
            spglTsk1Match.docNo,
            spglTsk1Match.formattedDocDate,
            spglTsk1Match.rawDocDate,
            true
          );
        }
        next.NIK = normPrimary.nik || '-';
        next.nik = normPrimary.nik || '-';
        next.TEMPAT_LAHIR = normPrimary.tempat_lahir || '';
        next.tempat_lahir = normPrimary.tempat_lahir || '';
        next.TGL_LAHIR = normPrimary.tgl_lahir || '';
        next.tgl_lahir = normPrimary.tgl_lahir || '';
        next.TTL = normPrimary.ttl || '';
        next.ttl = normPrimary.ttl || '';
        next.UMUR = normPrimary.umur || '';
        next.umur = normPrimary.umur || '';
        next.JENIS_KELAMIN = normPrimary.jenis_kelamin || 'Laki-laki';
        next.jenis_kelamin = normPrimary.jenis_kelamin || 'Laki-laki';
        next.KEWARGANEGARAAN = normPrimary.kewarganegaraan || 'Indonesia';
        next.kewarganegaraan = normPrimary.kewarganegaraan || 'Indonesia';
        next.AGAMA = normPrimary.agama || 'Islam';
        next.agama = normPrimary.agama || 'Islam';
        next.PEKERJAAN = normPrimary.pekerjaan || '';
        next.pekerjaan = normPrimary.pekerjaan || '';
        next.PENDIDIKAN = normPrimary.pendidikan || '';
        next.pendidikan = normPrimary.pendidikan || '';
        next.STATUS_KAWIN = normPrimary.status_pernikahan || '';
        next.status_kawin = normPrimary.status_pernikahan || '';
        next.STATUS_NIKAH = normPrimary.status_pernikahan || '';
        next.status_nikah = normPrimary.status_pernikahan || '';
        next.STATUS_PERNIKAHAN = normPrimary.status_pernikahan || '';
        next.status_pernikahan = normPrimary.status_pernikahan || '';
        next.ALAMAT = normPrimary.alamat || '';
        next.alamat = normPrimary.alamat || '';
        if (!isSpglSubjTpl) {
          next.NO_HP = normPrimary.no_hp || '';
          next.no_hp = normPrimary.no_hp || '';
        }
        const resolvedSubjTap = resolveSuspectTapTskInfo(normPrimary, activeCaseDocs, currentCase, {}, {
          allCaseSuspects: allCaseSubjects.tersangka,
          allowFormFallback: false
        });
        const nextTapNoForSubj = resolvedSubjTap.duplicateTapConflict ? '' : (resolvedSubjTap.docNo || '');
        const nextTapDateForSubj = resolvedSubjTap.duplicateTapConflict ? '' : (resolvedSubjTap.formattedDate || '');
        applyTapTskAliasKeys(next, nextTapNoForSubj, nextTapDateForSubj, { preserveEmpty: true });

        const rawCodeSubj = (currentTemplate?.code || currentTemplate?.template_code || '').toUpperCase().trim();
        const titleSubj = currentTemplate?.title || currentTemplate?.name || '';
        if (primary._category === 'PELAPOR' || primary._category === 'KORBAN') {
          const normKorban = normalizeSubjectRecord(primary, 0, 'Korban') || primary;
          Object.assign(next, buildPerson11Tags(normKorban, 'KORBAN'));
        }
        if (isFamilyNotificationTemplate(rawCodeSubj || activeCanonicalCode, titleSubj)) {
          const curTujuanF = String(next.TUJUAN_SURAT || '').trim();
          if (!curTujuanF || /^(\.{2,}|\u2026+|-)$/.test(curTujuanF) || /^KELUARGA TERSANGKA/i.test(curTujuanF)) {
            const famTujuan = normPrimary.nama ? `KELUARGA TERSANGKA ${normPrimary.nama}` : 'KELUARGA TERSANGKA';
            next.TUJUAN_SURAT = famTujuan;
            next.tujuan_surat = famTujuan;
          }
          const curAlamatF = String(next.ALAMAT_TUJUAN || '').trim();
          if ((!curAlamatF || /^(\.{2,}|\u2026+|-|Tempat)$/i.test(curAlamatF)) && normPrimary.alamat) {
            next.ALAMAT_TUJUAN = normPrimary.alamat;
            next.alamat_tujuan = normPrimary.alamat;
          }
        } else {
          const t6SubjCfg = getTahap6Config(rawCodeSubj || activeCanonicalCode, titleSubj);
          if (t6SubjCfg.needsTapTskNotice === 'TSK') {
            const curTujuanTap = String(next.TUJUAN_SURAT || '').trim();
            if (!curTujuanTap || /^(\.{2,}|\u2026+|-)$/.test(curTujuanTap) || /^…+\.\s*\(SELAKU TERSANGKA\)$/i.test(curTujuanTap) || /Selaku Tersangka$/i.test(curTujuanTap)) {
              const tapTujuan = normPrimary.nama ? `${normPrimary.nama} Selaku Tersangka` : 'Selaku Tersangka';
              next.TUJUAN_SURAT = tapTujuan;
              next.tujuan_surat = tapTujuan;
            }
            const curAlamatTap = String(next.ALAMAT_TUJUAN || '').trim();
            if ((!curAlamatTap || /^(\.{2,}|\u2026+|-|Tempat)$/i.test(curAlamatTap)) && normPrimary.alamat) {
              next.ALAMAT_TUJUAN = normPrimary.alamat;
              next.alamat_tujuan = normPrimary.alamat;
            }
          }
        }
        const detCfgSubj = getDetentionStageConfig(rawCodeSubj || activeCanonicalCode, titleSubj);
        if (detCfgSubj.isDetentionDoc) {
          const detChainSubj = resolveChainedDetentionDates({
            templateCode: rawCodeSubj || activeCanonicalCode,
            templateTitle: titleSubj,
            tanggalSuratIso: next.TANGGAL_SURAT,
            archivedDocs: activeCaseDocs,
            targetSuspect: normPrimary
          });
          if (detChainSubj.mulaiIso) {
            next.MULAI_DITAHAN = detChainSubj.mulaiIso;
            next.TANGGAL_MULAI_HAN = detChainSubj.mulaiIso;
            next.TGL_MULAI_HAN = detChainSubj.mulaiIso;
            next.TANGGAL_PELAKSANAAN_HAN = detChainSubj.mulaiIso;
          }
          if (detChainSubj.akhirIso) {
            next.AKHIR_DITAHAN = detChainSubj.akhirIso;
            next.TANGGAL_AKHIR_HAN = detChainSubj.akhirIso;
            next.TGL_AKHIR_HAN = detChainSubj.akhirIso;
          }
        }
        const penCfgSubj = getPenangguhanAlihConfig(rawCodeSubj || activeCanonicalCode, titleSubj);
        if (penCfgSubj.isPenangguhanAlihDoc) {
          const penSubjTags = resolvePenangguhanAlihTagValues({
            cleanInput: {},
            archivedDocs: activeCaseDocs,
            activeCase: currentCase,
            targetSuspect: normPrimary,
            penangguhanCfg: penCfgSubj,
            activeRawDate: next.TANGGAL_SURAT,
            forFormUi: true
          });
          const penLocalDraft = readPenangguhanDraft(currentCase?.id, normPrimary);
          PENANGGUHAN_ALIH_PERSIST_KEYS.forEach((pk) => {
            const v = penLocalDraft[pk] !== undefined && String(penLocalDraft[pk]).trim() !== ''
              ? penLocalDraft[pk]
              : (penSubjTags[pk] ?? '');
            next[pk] = v;
          });
        }
        const pemCfgSubj = getPembantaranLanjutanConfig(rawCodeSubj || activeCanonicalCode, titleSubj);
        if (pemCfgSubj.isPembantaranLanjutanDoc) {
          const pemSubjTags = resolvePembantaranLanjutanTagValues({
            cleanInput: {},
            archivedDocs: activeCaseDocs,
            activeCase: currentCase,
            targetSuspect: normPrimary,
            pembantaranCfg: pemCfgSubj,
            activeRawDate: next.TANGGAL_SURAT,
            forFormUi: true
          });
          const pemLocalDraft = readPembantaranDraft(currentCase?.id, normPrimary);
          PEMBANTARAN_LANJUTAN_PERSIST_KEYS.forEach((pk) => {
            const v = pemLocalDraft[pk] !== undefined && String(pemLocalDraft[pk]).trim() !== ''
              ? pemLocalDraft[pk]
              : (pemSubjTags[pk] ?? '');
            next[pk] = v;
          });
        }
        const t7SubjCfg = getTahap7Config(rawCodeSubj || activeCanonicalCode, titleSubj);
        if (t7SubjCfg.isDpoGroup) {
          const dpoSubjTags = resolveTahap7TagValues({
            cleanInput: {},
            archivedDocs: activeCaseDocs,
            activeCase: currentCase,
            targetSuspect: normPrimary,
            tahap7Cfg: t7SubjCfg,
            activeRawDate: next.TANGGAL_SURAT,
            forFormUi: true
          });
          const dpoLocalDraft = readDpoDraft(currentCase?.id, normPrimary);
          TAHAP_7_DPO_PERSIST_KEYS.forEach((dk) => {
            const dv = dpoLocalDraft[dk] !== undefined && String(dpoLocalDraft[dk]).trim() !== ''
              ? dpoLocalDraft[dk]
              : (dpoSubjTags[dk] ?? '');
            next[dk] = dv;
          });
        }
        const t8SubjCfg = getTahap8Config(rawCodeSubj || activeCanonicalCode, titleSubj);
        if (t8SubjCfg.perSuspect) {
          const t8SubjTags = resolveTahap8TagValues({
            cleanInput: {},
            archivedDocs: activeCaseDocs,
            activeCase: currentCase,
            targetSuspect: normPrimary,
            tahap8Cfg: t8SubjCfg,
            activeRawDate: next.TANGGAL_SURAT,
            forFormUi: true
          });
          const t8LocalDraft = readTahap8TskDraft(currentCase?.id, normPrimary);
          TAHAP_8_SUSPECT_PERSIST_KEYS.forEach((tk) => {
            const tv = t8LocalDraft[tk] !== undefined && String(t8LocalDraft[tk]).trim() !== ''
              ? t8LocalDraft[tk]
              : (t8SubjTags[tk] ?? '');
            next[tk] = tv;
          });
        }
      }
      return next;
    });
    setIsSaved(false);
  };

  // Ringkasan Panel Status Rantai Mindik (Deteksi Dokumen Pendahulu Sah di Arsip + Tim Penyidik Terwarisi)
  const chainOverviewStatus = useMemo(() => {
    if (!currentCase) return { badges: [], teamCount: 0, customDocs: [] };

    const lpNo = currentCase.nomor_lp || currentCase.no_lp || '';
    const sprinLidikDoc = resolveLatestArchiveDoc(activeCaseDocs, ['SPRIN_LIDIK'], true);
    const spgasLidikDoc = resolveLatestArchiveDoc(activeCaseDocs, ['SPGAS_LIDIK'], true);
    const sprinSidikDoc = resolveLatestArchiveDoc(activeCaseDocs, ['SPRIN_SIDIK', 'SPRIN_SIDIK_MORE_5'], false)
      || resolveLatestArchiveDoc(activeCaseDocs, ['SPRIN_SIDIK', 'SPRIN_SIDIK_MORE_5'], true);
    const spgasSidikDoc = resolveLatestArchiveDoc(activeCaseDocs, ['SPGAS_SIDIK', 'SPGAS_SIDIK_MORE_5'], false)
      || resolveLatestArchiveDoc(activeCaseDocs, ['SPGAS_SIDIK', 'SPGAS_SIDIK_MORE_5'], true);
    const spdpDoc = resolveLatestArchiveDoc(activeCaseDocs, ['SPDP_TSK', 'SPDP_MORE_1_TSK', 'SPDP_TERLAPOR', 'SPDP_TANPA_TERSANGKA', 'SPDP_LIDIK_ANON', 'SPDP_KORPORASI', 'PENGIRIMAN_KEMBALI_SPDP_P20', 'SPDP_LANJUTAN_TSK', 'SPDP_LANJUTAN_KORPORASI'], false)
      || resolveLatestArchiveDoc(activeCaseDocs, ['SPDP_TSK', 'SPDP_MORE_1_TSK', 'SPDP_TERLAPOR', 'SPDP_TANPA_TERSANGKA', 'SPDP_LIDIK_ANON', 'SPDP_KORPORASI', 'PENGIRIMAN_KEMBALI_SPDP_P20', 'SPDP_LANJUTAN_TSK', 'SPDP_LANJUTAN_KORPORASI'], true);
    const tapTskDoc = resolveLatestArchiveDoc(activeCaseDocs, ['TAP_TSK'], false)
      || resolveLatestArchiveDoc(activeCaseDocs, ['TAP_TSK'], true);

    const noSprinSidik = sprinSidikDoc?.doc_number || currentCase.no_sprin_sidik || currentCase.references?.no_sprin_sidik || '';
    const noSpgasSidik = spgasSidikDoc?.doc_number || currentCase.no_sprin_gas_sidik || currentCase.references?.no_spgas_sidik || '';
    const noSpdp = spdpDoc?.doc_number || currentCase.no_spdp || currentCase.references?.no_spdp || '';
    const noTapTsk = tapTskDoc?.doc_number || caseSuspects.find(s => s.nomor_sp_tap)?.nomor_sp_tap || '';

    // Hitung jumlah personel penyidik terwarisi
    let teamCount = 0;
    for (let i = 1; i <= 10; i++) {
      if (currentCase[`penyidik_${i}_nama`]) teamCount++;
    }
    if (teamCount === 0 && Array.isArray(currentCase.investigators)) {
      teamCount = currentCase.investigators.filter(p => p && p.nama).length;
    }

    const badges = [
      { key: 'LP', label: 'LP Terdaftar', value: lpNo, ready: Boolean(lpNo), required: true },
      ...(sprinLidikDoc ? [{ key: 'SPRIN_LIDIK', label: 'SPRIN_LIDIK', value: sprinLidikDoc.doc_number, ready: isValidOfficialDocNumber(sprinLidikDoc.doc_number) }] : []),
      ...(spgasLidikDoc ? [{ key: 'SPGAS_LIDIK', label: 'SPGAS_LIDIK', value: spgasLidikDoc.doc_number, ready: isValidOfficialDocNumber(spgasLidikDoc.doc_number) }] : []),
      { key: 'SPRIN_SIDIK', label: 'SPRIN_SIDIK', value: noSprinSidik, ready: isValidOfficialDocNumber(noSprinSidik) },
      { key: 'SPGAS_SIDIK', label: 'SPGAS_SIDIK', value: noSpgasSidik, ready: isValidOfficialDocNumber(noSpgasSidik) },
      { key: 'SPDP', label: 'SPDP', value: noSpdp, ready: isValidOfficialDocNumber(noSpdp) },
      { key: 'TAP_TSK', label: 'TAP_TSK', value: noTapTsk, ready: isValidOfficialDocNumber(noTapTsk) },
    ];

    const coreKeys = new Set([
      'SPRIN_LIDIK', 'SPGAS_LIDIK',
      'SPRIN_SIDIK', 'SPRIN_SIDIK_MORE_5',
      'SPGAS_SIDIK', 'SPGAS_SIDIK_MORE_5',
      'SPDP_TSK', 'SPDP_MORE_1_TSK', 'SPDP_TERLAPOR', 'SPDP_TANPA_TERSANGKA', 'SPDP_LIDIK_ANON', 'SPDP_KORPORASI', 'PENGIRIMAN_KEMBALI_SPDP_P20', 'SPDP_LANJUTAN_TSK', 'SPDP_LANJUTAN_KORPORASI',
      'TAP_TSK'
    ]);
    const customDocsMap = new Map();
    activeCaseDocs.forEach((d) => {
      const cCode = toCanonicalMindikCode(d.template_code || d.code, d.doc_title);
      if (!coreKeys.has(cCode)) {
        customDocsMap.set(cCode, { ...d, template_code: cCode });
      }
    });

    return { badges, teamCount, customDocs: Array.from(customDocsMap.values()) };
  }, [currentCase, activeCaseDocs, caseSuspects]);

  // Daftar Tim Penyidik Terwarisi untuk Modal "Tim Penyidik (N)"
  const inheritedTeamMembers = useMemo(() => {
    if (!currentCase) return [];
    const list = [];
    for (let i = 1; i <= 10; i++) {
      const nama = currentCase[`penyidik_${i}_nama`];
      if (nama) {
        list.push({
          no: i,
          nama,
          pangkat: currentCase[`penyidik_${i}_pangkat`] || '',
          nrp: currentCase[`penyidik_${i}_nrp`] || '',
          jabatan: currentCase[`penyidik_${i}_jabatan`] || (i === 1 ? 'Kanit' : 'Penyidik Pembantu')
        });
      }
    }
    if (list.length === 0 && Array.isArray(currentCase.investigators)) {
      currentCase.investigators.forEach((inv, idx) => {
        if (inv && inv.nama) {
          list.push({
            no: idx + 1,
            nama: inv.nama,
            pangkat: inv.pangkat || '',
            nrp: inv.nrp || '',
            jabatan: inv.jabatan || (idx === 0 ? 'Kanit' : 'Penyidik Pembantu')
          });
        }
      });
    }
    return list;
  }, [currentCase]);

  // Jumlah dokumen sah (nomor surat resmi valid tanpa placeholder '....')
  const validDocsCount = useMemo(() => {
    return (activeCaseDocs || []).filter((d) => isValidOfficialDocNumber(d?.doc_number)).length;
  }, [activeCaseDocs]);

  // Daftar Perkara tersaring oleh pencarian cepat di Command Strip
  const filteredCases = useMemo(() => {
    const q = (caseSearchQuery || '').trim().toLowerCase();
    if (!q) return cases;
    const matched = cases.filter((c) => {
      const lp = String(c.nomor_lp || c.no_lp || '').toLowerCase();
      const pel = String(c.pelapor || c.nama_pelapor || c.pelapor_name || '').toLowerCase();
      const tsk = String(c.tindak_pidana || c.crime_category || c.kasus || '').toLowerCase();
      return lp.includes(q) || pel.includes(q) || tsk.includes(q);
    });
    if (currentCase && !matched.some(c => c.id === currentCase.id)) {
      return [currentCase, ...matched];
    }
    return matched;
  }, [cases, caseSearchQuery, currentCase]);

  // Update nilai profil tersangka ke formValues jika suspect berganti (kecuali bila sudah ada pilihan subjek aktif)
  useEffect(() => {
    if (!activeSuspect) return;
    if (selectedTargetSubjectKeys.some(k => k !== '__NONE__')) return;
    const resolvedActiveTap = resolveSuspectTapTskInfo(activeSuspect, activeCaseDocs, currentCase, {}, {
      allCaseSuspects: caseSuspects,
      allowFormFallback: false
    });
    const resolvedTapNo = resolvedActiveTap.duplicateTapConflict ? '' : (resolvedActiveTap.docNo || '');
    const resolvedTapDate = resolvedActiveTap.duplicateTapConflict ? '' : (resolvedActiveTap.formattedDate || '');
    setFormValues(prev => {
      const next = {
        ...prev,
        NAMA_TERSANGKA: activeSuspect.nama || '',
        nama_tersangka: activeSuspect.nama || '',
        NIK: activeSuspect.nik || '-',
        nik: activeSuspect.nik || '-',
        TEMPAT_LAHIR: activeSuspect.tempat_lahir || '',
        tempat_lahir: activeSuspect.tempat_lahir || '',
        TGL_LAHIR: activeSuspect.tgl_lahir ? formatTanggalIndonesia(activeSuspect.tgl_lahir) : '',
        tgl_lahir: activeSuspect.tgl_lahir ? formatTanggalIndonesia(activeSuspect.tgl_lahir) : '',
        UMUR: activeSuspect.umur ? `${activeSuspect.umur} Tahun` : '',
        umur: activeSuspect.umur ? `${activeSuspect.umur} Tahun` : '',
        JENIS_KELAMIN: activeSuspect.jenis_kelamin || 'Laki-laki',
        jenis_kelamin: activeSuspect.jenis_kelamin || 'Laki-laki',
        PEKERJAAN: activeSuspect.pekerjaan || '',
        pekerjaan: activeSuspect.pekerjaan || '',
        KERJA_TSK: activeSuspect.pekerjaan || '',
        kerja_tsk: activeSuspect.pekerjaan || '',
        AGAMA: activeSuspect.agama || '',
        agama: activeSuspect.agama || '',
        ALAMAT: activeSuspect.alamat || '',
        alamat: activeSuspect.alamat || '',
        ALAMAT_TSK: activeSuspect.alamat || '',
        alamat_tsk: activeSuspect.alamat || ''
      };
      applyTapTskAliasKeys(next, resolvedTapNo, resolvedTapDate, { preserveEmpty: true });
      return next;
    });
  }, [activeSuspect, activeCaseDocs, currentCase, caseSuspects]);

  // Template yang aktif dipilih saat ini (pencocokan persis lalu fallback kode kanonik,
  // serta fallback preset virtual otomatis untuk modul S-17 bila belum diunggah di Template Studio)
  const baseCurrentTemplate = useMemo(() => {
    if (!selectedTemplateCode) return null;
    const rawUpper = selectedTemplateCode.toUpperCase().trim();
    const targetCanonical = toCanonicalMindikCode(rawUpper);
    const exact = (allTemplates || []).find(t =>
      (t.code || t.template_code || '').toUpperCase().trim() === rawUpper
    );
    if (exact) return exact;
    const byCanon = (allTemplates || []).find(t =>
      toCanonicalMindikCode(t.code || t.template_code || '', t.title || t.name || '') === targetCanonical
    );
    if (byCanon) return byCanon;
    if (getPenyitaanS17Config(targetCanonical).isPenyitaanS17Doc) {
      const presetTitle = MINDIK_PRESET_TITLES[targetCanonical] || targetCanonical;
      return {
        id: `virtual_${targetCanonical}`,
        code: targetCanonical,
        template_code: targetCanonical,
        title: presetTitle,
        name: presetTitle,
        category: targetCanonical === 'PERMOHONAN_PERSETUJUAN_SITA' ? 'SURAT' : 'BERITA ACARA',
        file_path: null,
        file_url: null,
        isVirtualPreset: true,
        dynamic_fields: convertPresetToDynamicFields(MINDIK_PRESETS[targetCanonical] || [])
      };
    }
    return null;
  }, [selectedTemplateCode, allTemplates]);

  // Jumlah tersangka aktif/terpilih untuk Hybrid Auto-Routing varian 1_TSK s.d. 6_TSK
  const detectedSuspectCount = useMemo(() => {
    const selectedTsk = (Array.isArray(selectedTargetSubjects) ? selectedTargetSubjects : []).filter(
      (s) => s && (s._category === 'TERSANGKA' || s._category === 'TERLAPOR' || s.status === 'tersangka')
    );
    if (selectedTsk.length > 0) return selectedTsk.length;
    if (allCaseSubjects.tersangka.length > 0) return allCaseSubjects.tersangka.length;
    if (caseSuspects.length > 0) return caseSuspects.length;
    return allCaseSubjects.terlapor.length || 1;
  }, [selectedTargetSubjects, allCaseSubjects, caseSuspects]);

  const currentTemplate = useMemo(() => {
    if (!baseCurrentTemplate) return null;
    return resolveMultiSuspectTemplateVariant(baseCurrentTemplate, allTemplates, detectedSuspectCount);
  }, [baseCurrentTemplate, allTemplates, detectedSuspectCount]);

  // --- STATE & HANDLER POHON MINDIK AKORDEON PROGRESIF ---
  const [openStageId, setOpenStageId] = useState('STAGE_2_SIDIK_TSK');
  const [openBranchId, setOpenBranchId] = useState('');
  const [unlockAllPrerequisites, setUnlockAllPrerequisites] = useState(false);
  const [recentlyOpenedStageId, setRecentlyOpenedStageId] = useState('');
  const [recentlyOpenedBranchId, setRecentlyOpenedBranchId] = useState('');
  const [recentlyClickedDocCode, setRecentlyClickedDocCode] = useState('');
  const [recentlyDoneDocCode, setRecentlyDoneDocCode] = useState('');
  const [isMobileViewport, setIsMobileViewport] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 960 : false
  );
  const [isMobileSheetOpen, setIsMobileSheetOpen] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(max-width: 959px)');
    const syncViewport = () => setIsMobileViewport(mq.matches);
    syncViewport();
    if (mq.addEventListener) {
      mq.addEventListener('change', syncViewport);
      return () => mq.removeEventListener('change', syncViewport);
    }
    mq.addListener(syncViewport);
    return () => mq.removeListener(syncViewport);
  }, []);

  // Daftar template terdeduplikasi kanonik untuk Pohon Mindik (menghindari duplikat *_MORE_1_* / >1 Tsk)
  const treeDeduplicatedTemplates = useMemo(() => {
    const rawList = Array.isArray(allTemplates) ? allTemplates : [];
    const rawCodeSet = new Set(
      rawList.map((t) => String(t?.code || t?.template_code || '').toUpperCase().trim())
    );
    const seenCanonicalInList = new Set();
    return rawList.filter((template) => {
      const upperCode = String(template?.code || template?.template_code || template?.id || '').toUpperCase().trim();
      const rawTitleUpper = String(template?.title || template?.name || '').toUpperCase().trim();
      const canonical = toCanonicalMindikCode(upperCode, template?.title || template?.name || '');

      const isMultiSubjectDuplicateCode =
        /_(?:MORE|LEBIH|LEBIH_DARI)_1(?:_(?:TSK|TERSANGKA|TERLAPOR))?$/.test(upperCode) ||
        /_([1-6])_(?:TSK|TERSANGKA|TERLAPOR)$/.test(upperCode) ||
        /\b(?:LEBIH DARI 1|>\s*1)\s*(?:TERSANGKA|TERLAPOR|TSK)\b/.test(rawTitleUpper);

      if (isMultiSubjectDuplicateCode && (rawCodeSet.has(canonical) || seenCanonicalInList.has(canonical))) {
        return false;
      }
      if (seenCanonicalInList.has(canonical) && upperCode !== canonical) {
        return false;
      }
      seenCanonicalInList.add(canonical);
      return true;
    });
  }, [allTemplates]);

  const mindikTreeStages = useMemo(() => {
    return buildMindikTreeModel({
      templates: treeDeduplicatedTemplates,
      activeCaseDocs,
      currentCase,
      activeSuspect,
      searchQuery: templateSearch,
      unlockAllPrerequisites
    });
  }, [
    treeDeduplicatedTemplates,
    activeCaseDocs,
    currentCase,
    activeSuspect,
    templateSearch,
    unlockAllPrerequisites
  ]);

  const triggerStageSweep = (stageId) => {
    if (!stageId) return;
    setRecentlyOpenedStageId('');
    window.setTimeout(() => setRecentlyOpenedStageId(stageId), 10);
    window.setTimeout(() => setRecentlyOpenedStageId((cur) => (cur === stageId ? '' : cur)), 680);
  };

  const triggerBranchSweep = (branchId) => {
    if (!branchId) return;
    setRecentlyOpenedBranchId('');
    window.setTimeout(() => setRecentlyOpenedBranchId(branchId), 10);
    window.setTimeout(() => setRecentlyOpenedBranchId((cur) => (cur === branchId ? '' : cur)), 680);
  };

  const handleToggleStageAccordion = (stage) => {
    if (!stage) return;
    if (openStageId === stage.id) {
      setOpenStageId('');
      setOpenBranchId('');
      return;
    }
    setOpenStageId(stage.id);
    triggerStageSweep(stage.id);

    // Smart Auto-Open: bila Tahap tidak memiliki rootDocs, buka otomatis sub-cabang pertama yang sudah terbuka prasyaratnya
    const hasRootDocs = Array.isArray(stage.rootDocs) && stage.rootDocs.length > 0;
    const branchesList = Array.isArray(stage.branches) ? stage.branches : [];
    if (!hasRootDocs && branchesList.length > 0) {
      const autoBranch = branchesList.find((b) => b.isUnlocked) || branchesList[0];
      setOpenBranchId(autoBranch.id);
      triggerBranchSweep(autoBranch.id);
    } else {
      setOpenBranchId('');
    }
  };

  const handleToggleBranchAccordion = (branch, stage) => {
    if (!branch) return;
    if (stage && openStageId !== stage.id) {
      setOpenStageId(stage.id);
    }
    if (openBranchId === branch.id) {
      setOpenBranchId('');
      return;
    }
    setOpenBranchId(branch.id);
    triggerBranchSweep(branch.id);
  };

  const handleSelectTreeDoc = (docEntry) => {
    if (!docEntry) return;
    const targetCode = docEntry.selectCode || docEntry.code;
    const targetCanonical = docEntry.canonicalCode || toCanonicalMindikCode(targetCode, docEntry.title || '');

    // Pastikan objek template tersedia bila berupa preset virtual yang belum tersinkron Studio
    if (docEntry.templateObj?.isVirtualPreset) {
      setAllTemplates((prev) => {
        const list = Array.isArray(prev) ? prev : [];
        const exists = list.some(
          (t) => toCanonicalMindikCode(t?.code || t?.template_code, t?.title || t?.name || '') === targetCanonical
        );
        return exists ? list : [...list, docEntry.templateObj];
      });
    }

    setRecentlyClickedDocCode('');
    window.setTimeout(() => setRecentlyClickedDocCode(targetCanonical), 10);
    window.setTimeout(
      () => setRecentlyClickedDocCode((cur) => (cur === targetCanonical ? '' : cur)),
      620
    );

    setSelectedTemplateCode(targetCode);
    if (isMobileViewport) {
      setIsMobileSheetOpen(true);
    }
  };

  const handleSelectSuspectChip = (suspectObj) => {
    if (!suspectObj) return;
    if (suspectObj.id) {
      setSelectedSuspectId(suspectObj.id);
    }
    const normSubjList = Array.isArray(allCaseSubjects?.tersangka) && allCaseSubjects.tersangka.length > 0
      ? allCaseSubjects.tersangka
      : (Array.isArray(allCaseSubjects?.all) ? allCaseSubjects.all : []);
    const sId = suspectObj.id ? String(suspectObj.id).trim() : '';
    const sName = String(suspectObj.nama || suspectObj.nama_lengkap || suspectObj.name || '').trim().toLowerCase();

    const matched = normSubjList.find((cand) => {
      if (sId && cand.id && String(cand.id).trim() === sId) return true;
      const cName = String(cand.nama || cand.nama_lengkap || cand.name || '').trim().toLowerCase();
      return Boolean(sName && cName && cName === sName);
    }) || suspectObj;

    if (matched._uid) {
      setSelectedTargetSubjectKeys([matched._uid]);
    }
    applyUniversalSelectedSubjects([matched]);
  };

  const triggerDocGeneratedEffects = (codeStr) => {
    const canonical = toCanonicalMindikCode(codeStr || activeCanonicalCode, currentTemplate?.title || '');
    if (!canonical) return;

    // 4. Pijar Emerald ring saat dokumen baru saja dibuat
    setRecentlyDoneDocCode('');
    window.setTimeout(() => setRecentlyDoneDocCode(canonical), 15);
    window.setTimeout(() => setRecentlyDoneDocCode((cur) => (cur === canonical ? '' : cur)), 920);

    // Smart Auto-Open: otomatis buka sub-cabang turunan utama & beri toast notifikasi
    const autoOpenCfg = PARENT_TO_AUTO_OPEN_BRANCH[canonical];
    if (autoOpenCfg) {
      setOpenStageId(autoOpenCfg.stageId);
      setOpenBranchId(autoOpenCfg.branchId);
      triggerStageSweep(autoOpenCfg.stageId);
      triggerBranchSweep(autoOpenCfg.branchId);
      if (autoOpenCfg.message) {
        setFeedbackNotice({
          type: 'success',
          message: autoOpenCfg.message
        });
      }
    }
  };

  // Sidik jari deterministik arsip perkara aktif agar efek sinkronisasi tidak bergantung pada .length saja
  const activeCaseDocsSignature = useMemo(() => {
    return (activeCaseDocs || [])
      .map(d => `${d.id || ''}:${toCanonicalMindikCode(d.template_code || d.code, d.doc_title)}:${d.doc_number || ''}`)
      .join('|');
  }, [activeCaseDocs]);

  // Helper filter dokumen tersangka
  const requiresSuspectTarget = useMemo(() => {
    if (!currentTemplate) return false;
    const rawCode = (currentTemplate.code || currentTemplate.template_code || '').toUpperCase().trim();
    const code = toCanonicalMindikCode(rawCode, currentTemplate.title || currentTemplate.name || '');
    const title = (currentTemplate.title || currentTemplate.name || '').toUpperCase().trim();

    if (
      code.startsWith('SPRIN_SIDIK') ||
      code.startsWith('SPGAS_SIDIK') ||
      code.startsWith('SPRIN_LIDIK') ||
      code.startsWith('SPGAS_LIDIK') ||
      code === 'SPDP_TANPA_TERSANGKA' ||
      code === 'SPDP_LIDIK_ANON' ||
      code === 'SPDP_ANONIM' ||
      code === 'SPDP_KORPORASI' ||
      code === 'SPDP_LANJUTAN_KORPORASI' ||
      rawCode === 'SPDP_KORWAS_PPNS_TANPA_TSK' ||
      rawCode === 'SPDP_KORWAS_PPNS_TSK_KORPORASI'
    ) return false;
    if (
      title.includes('PERINTAH PENYIDIKAN') ||
      title.includes('TUGAS PENYIDIKAN') ||
      title.includes('PERINTAH PENYELIDIKAN') ||
      title.includes('TUGAS PENYELIDIKAN') ||
      title.includes('TANPA TERSANGKA')
    ) return false;

    return (
      code === 'TAP_TSK' ||
      code.includes('TAP_TSK') ||
      code.startsWith('SPDP') ||
      code.includes('KAP') ||
      code.includes('HAN') ||
      code.includes('TAHAP') ||
      code.includes('PANJANG') ||
      title.includes('TERSANGKA') ||
      title.includes('PENANGKAPAN') ||
      title.includes('PENAHANAN')
    );
  }, [currentTemplate]);

  // Sinkronisasi form saat currentTemplate, currentCase, atau activeCaseDocsSignature berganti
  // sekaligus menyuntikkan langsung hasil chainedContext ke state formValues UI dengan menjaga tanggal ISO
  useEffect(() => {
    if (!currentTemplate || !currentCase) return;

    const todayStr = new Date().toISOString().split('T')[0];
    const rawUpperCode = (currentTemplate.code || currentTemplate.template_code || '').toUpperCase().trim();
    const canonicalCode = toCanonicalMindikCode(
      rawUpperCode,
      currentTemplate.title || currentTemplate.name || ''
    );
    const tplCaseKey = `${currentCase.id}::${canonicalCode}::${currentTemplate.id || rawUpperCode}`;
    const isTplOrCaseChanged = lastTemplateKeyRef.current !== tplCaseKey;
    lastTemplateKeyRef.current = tplCaseKey;

    // Cari arsip sah terbaru untuk template tujuan di activeCaseDocs (berdasarkan toCanonicalMindikCode).
    // Untuk dokumen individual per-tersangka (INDIVIDUAL_SUSPECT_TEMPLATES), cari arsip milik tersangka terpilih saja
    // agar tersangka ke-2 yang belum diterbitkan suratnya tetap memakai pola default (bukan nomor arsip milik tersangka ke-1).
    const isIndividualTplInit = isIndividualSuspectTemplate(rawUpperCode || canonicalCode, currentTemplate.title || currentTemplate.name || '');
    const activeTargetSubjInit = selectedTargetSubjects[0] || null;
    const existingValidDoc = isIndividualTplInit
      ? (activeTargetSubjInit
        ? getIssuedDocumentForSuspect(activeCaseDocs, rawUpperCode || canonicalCode, activeTargetSubjInit, currentTemplate.title || currentTemplate.name || '')
        : null)
      : resolveLatestArchiveDoc(activeCaseDocs, [canonicalCode, rawUpperCode], false);
    const existingAnyDoc = isIndividualTplInit
      ? existingValidDoc
      : (existingValidDoc || resolveLatestArchiveDoc(activeCaseDocs, [canonicalCode, rawUpperCode], true));
    const preset = MINDIK_PRESETS[canonicalCode] || MINDIK_PRESETS[rawUpperCode] || [];
    const tplDynamicFields = Array.isArray(currentTemplate.dynamic_fields) ? currentTemplate.dynamic_fields : [];
    const rawPresetDefaultNo =
      preset.find(f => f.tag === 'NOMOR_SURAT')?.default ||
      tplDynamicFields.find(f => (f.field_key || f.key || '').toUpperCase() === 'NOMOR_SURAT')?.default_value ||
      '';
    const existingArchivedDateInit = existingAnyDoc ? toIsoDateString(existingAnyDoc.tgl_surat) : '';
    const presetDefaultNo = buildDynamicDocNumberPattern(
      rawPresetDefaultNo,
      existingArchivedDateInit || todayStr,
      currentCase,
      activeCaseDocs
    );

    const isBaHakNoNumInit = isBaHakNoNumberCode(canonicalCode);
    const isPenyitaanNoNumInit = isPenyitaanNoNumberCode(canonicalCode);
    const targetNumber = (isBaHakNoNumInit || isPenyitaanNoNumInit)
      ? ''
      : ((existingValidDoc && existingValidDoc.doc_number)
        ? existingValidDoc.doc_number
        : ((existingAnyDoc && existingAnyDoc.doc_number && isValidOfficialDocNumber(existingAnyDoc.doc_number))
          ? existingAnyDoc.doc_number
          : (presetDefaultNo || (existingAnyDoc?.doc_number || ''))));

    const cacheKey = `${currentCase.id}::${activeCaseDocsSignature}`;
    let isCancelled = false;

    const applyChainedToForm = (scalarChained) => {
      // Hapus key generik surat aktif & tag biodata subjek dari konteks rantai agar tidak membocorkan data lama antar-template
      const cleanScalarChained = { ...(scalarChained || {}) };
      delete cleanScalarChained.NOMOR_SURAT;
      delete cleanScalarChained.nomor_surat;
      delete cleanScalarChained.NO_SURAT;
      delete cleanScalarChained.no_surat;
      delete cleanScalarChained.DOC_NO;
      delete cleanScalarChained.doc_no;
      delete cleanScalarChained.NOMOR_SURAT_HEADER;
      delete cleanScalarChained.nomor_surat_header;
      const isCorpInitDoc =
        canonicalCode === 'SPDP_KORPORASI' ||
        canonicalCode === 'SPDP_LANJUTAN_KORPORASI' ||
        rawUpperCode === 'SPDP_KORWAS_PPNS_TSK_KORPORASI';
      if (!isCorpInitDoc) {
        TAP_TSK_ROOT_ALIAS_KEYS.forEach((tk) => {
          delete cleanScalarChained[tk];
        });
      }
      const isTahap8InitDoc = getTahap8Config(
        rawUpperCode || canonicalCode,
        currentTemplate?.title || currentTemplate?.name || ''
      ).isTahap8Doc;
      Object.keys(cleanScalarChained).forEach((ck) => {
        if (/^(TERLAPOR|TERSANGKA|TSK|SUBJEK)(_?\d+)?_|_(TERLAPOR|TERSANGKA|TSK|SUBJEK)(_?\d+)?$/i.test(ck)) {
          delete cleanScalarChained[ck];
        } else if (
          (isBaHakSubjectFlowCode(canonicalCode) || isTahap8InitDoc) &&
          /^(SAKSI|PIHAK|KORBAN)_|_(SAKSI|PIHAK|KORBAN)(_[12])?$|^(URAIAN_PEMENUHAN_HAK|STATUS_PIHAK_HAK|NAMA_DIPANGGIL)$/i.test(ck)
        ) {
          delete cleanScalarChained[ck];
        }
      });

      setFormValues(prev => {
        const isNewTplState = prev._activeTemplateKey !== tplCaseKey || isTplOrCaseChanged;
        const sanitizedPrev = { ...prev };
        if (isTahap8InitDoc && isNewTplState) {
          Object.keys(sanitizedPrev).forEach((pk) => {
            if (/^(?:(?:NAMA|NIK|TTL|PEKERJAAN|KERJA|KEWARGANEGARAAN|AGAMA|ALAMAT|JABATAN)_SAKSI_[12]|SAKSI_[12]_(?:NAMA|NIK|TTL|PEKERJAAN|KERJA|KEWARGANEGARAAN|AGAMA|ALAMAT|JABATAN)|SAKSI_(?:NAMA|NIK|TTL|PEKERJAAN|KERJA|KEWARGANEGARAAN|AGAMA|ALAMAT|JABATAN)_[12])$/i.test(pk)) {
              delete sanitizedPrev[pk];
            }
          });
        }
        // Gabungkan chainedCtx sebagai basis lalu pertahankan input non-empty dari prev
        // Tanpa mengonversi tanggal ISO menjadi teks Indonesia di state form UI
        const nextValues = mergeChainedWithForm(cleanScalarChained, sanitizedPrev, { formatDatesForDocx: false });
        nextValues._activeTemplateKey = tplCaseKey;
        if (isNewTplState && selectedTargetSubjectKeys.length === 0) {
          delete nextValues.__SELECTED_SUBJECTS__;
        }

        // Pastikan TANGGAL_SURAT selalu valid format ISO YYYY-MM-DD dan bersihkan stale header keys
        const existingArchivedDate = existingAnyDoc ? toIsoDateString(existingAnyDoc.tgl_surat) : '';
        const currentIsoDate = toIsoDateString(nextValues.TANGGAL_SURAT);
        const finalIsoDate = (isNewTplState && existingArchivedDate)
          ? existingArchivedDate
          : (currentIsoDate || existingArchivedDate || todayStr);

        nextValues.TANGGAL_SURAT = finalIsoDate;
        nextValues.tanggal_surat = finalIsoDate;
        nextValues.DOC_DATE = finalIsoDate;
        nextValues.doc_date = finalIsoDate;
        nextValues.TGL_SURAT = finalIsoDate;
        nextValues.tgl_surat = finalIsoDate;
        delete nextValues.TANGGAL_SURAT_HEADER;
        delete nextValues.tanggal_surat_header;
        delete nextValues.TANGGAL_NASKAH;
        delete nextValues.tanggal_naskah;
        delete nextValues.TANGGAL_DOKUMEN;
        delete nextValues.tanggal_dokumen;

        const isSprinKapTpl =
          canonicalCode === 'SPRIN_KAP' ||
          canonicalCode === 'SPRIN_KAP_DAN_BA' ||
          rawUpperCode === 'SPRIN_KAP' ||
          rawUpperCode === 'SPRIN_KAP_DAN_BA';
        const isBaKapTpl =
          isSprinKapTpl ||
          canonicalCode === 'BA_KAP' ||
          rawUpperCode === 'BA_KAP';

        if (isSprinKapTpl && finalIsoDate) {
          const autoMasaIso = addDaysToIsoDate(finalIsoDate, 1) || finalIsoDate;
          nextValues.MASA_BERLAKU = autoMasaIso;
          nextValues.masa_berlaku = autoMasaIso;
          nextValues.MASA_BERLAKU_KAP = autoMasaIso;
          nextValues.SPRIN_MASA_BERLAKU = autoMasaIso;
          nextValues.SPRIN_MASA_BERLAKU_KAP = autoMasaIso;
          nextValues.TANGGAL_BERLAKU = autoMasaIso;
        } else {
          // Untuk jenis Sprin lainnya (SPRIN_SIDIK, SPRIN_GAS_SIDIK, SPRIN_SIDIK_TAMBAHAN, SPRIN_SITA, dll.),
          // pulihkan Masa Berlaku dari arsip dokumen yang sedang dibuka (jika ada) atau pertahankan input pengguna
          const existingArchivedMetaForMasa = existingAnyDoc?.meta_values || existingAnyDoc?.metadata || existingAnyDoc?.form_values || {};
          const parsedArchivedMetaMasa = typeof existingArchivedMetaForMasa === 'string'
            ? (() => { try { return JSON.parse(existingArchivedMetaForMasa) || {}; } catch { return {}; } })()
            : (existingArchivedMetaForMasa || {});
          const archivedMasaIso = toIsoDateString(
            parsedArchivedMetaMasa.MASA_BERLAKU ||
            parsedArchivedMetaMasa.masa_berlaku ||
            parsedArchivedMetaMasa.TANGGAL_BERLAKU ||
            parsedArchivedMetaMasa.BERLAKU_SAMPAI ||
            parsedArchivedMetaMasa.MASA_BERLAKU_SPRIN ||
            parsedArchivedMetaMasa.SPRIN_MASA_BERLAKU
          );
          const currentMasaIso = toIsoDateString(
            nextValues.MASA_BERLAKU ||
            nextValues.TANGGAL_BERLAKU ||
            nextValues.BERLAKU_SAMPAI ||
            nextValues.MASA_BERLAKU_SPRIN ||
            nextValues.SPRIN_MASA_BERLAKU
          );
          const resolvedMasaIso = (isNewTplState && archivedMasaIso)
            ? archivedMasaIso
            : (currentMasaIso || archivedMasaIso || finalIsoDate);
          if (resolvedMasaIso) {
            nextValues.MASA_BERLAKU = resolvedMasaIso;
            nextValues.masa_berlaku = resolvedMasaIso;
            nextValues.TANGGAL_BERLAKU = resolvedMasaIso;
            nextValues.tanggal_berlaku = resolvedMasaIso;
            nextValues.BERLAKU_SAMPAI = resolvedMasaIso;
            nextValues.berlaku_sampai = resolvedMasaIso;
            nextValues.MASA_BERLAKU_SPRIN = resolvedMasaIso;
            nextValues.masa_berlaku_sprin = resolvedMasaIso;
            nextValues.MASA_BERLAKU_SURAT = resolvedMasaIso;
            nextValues.masa_berlaku_surat = resolvedMasaIso;
            nextValues.SPRIN_MASA_BERLAKU = resolvedMasaIso;
            nextValues.sprin_masa_berlaku = resolvedMasaIso;
          }
        }

        if (isBaKapTpl) {
          if (isNewTplState || !toIsoDateString(nextValues.TANGGAL_BA_KAP)) {
            nextValues.TANGGAL_BA_KAP = finalIsoDate;
          }
          if (isNewTplState || !nextValues.JAM_BA_KAP_TIME) {
            nextValues.JAM_BA_KAP_TIME = '09:00';
          }
          if (isNewTplState || !toIsoDateString(nextValues.TANGGAL_PENANGKAPAN)) {
            nextValues.TANGGAL_PENANGKAPAN = finalIsoDate;
          }
          if (isNewTplState || !nextValues.JAM_PENANGKAPAN_TIME) {
            nextValues.JAM_PENANGKAPAN_TIME = '08:00';
          }
          if (!nextValues.TEMPAT_KAP || /^(\.{2,}|\u2026+)$/.test(String(nextValues.TEMPAT_KAP).trim())) {
            nextValues.TEMPAT_KAP = currentCase?.locus || 'Kab. Kolaka Timur';
          }
        }

        const isLepasKapTplInit =
          canonicalCode === 'SPRIN_LEPAS_KAP_DAN_BA' ||
          rawUpperCode === '10.2_SPRIN_PELEPASAN_PENANGKAPAN_DAN_BA' ||
          rawUpperCode === 'SPRIN_LEPAS_KAP_DAN_BA' ||
          rawUpperCode === 'SPRIN_PELEPASAN_PENANGKAPAN_DAN_BA' ||
          rawUpperCode === 'SPRIN_LEPAS_KAP';
        if (isLepasKapTplInit) {
          if (isNewTplState || !toIsoDateString(nextValues.TANGGAL_LEPAS_KAP_DATE)) {
            nextValues.TANGGAL_LEPAS_KAP_DATE = toIsoDateString(nextValues.TANGGAL_LEPAS_KAP) || finalIsoDate;
          }
          if (isNewTplState || !nextValues.JAM_LEPAS_KAP_TIME) {
            nextValues.JAM_LEPAS_KAP_TIME = '10:00';
          }
          const waktuLepasInit = buildWaktuBATags(nextValues.TANGGAL_LEPAS_KAP_DATE, nextValues.JAM_LEPAS_KAP_TIME, 'LEPAS_KAP', finalIsoDate);
          Object.assign(nextValues, waktuLepasInit);
          [0, 1].forEach((sIdx) => {
            const num = sIdx + 1;
            const witnessRec = allCaseSubjects.saksi[sIdx];
            if (isNewTplState && witnessRec && !nextValues[`NAMA_SAKSI_${num}`]) {
              nextValues[`NAMA_SAKSI_${num}`] = witnessRec.nama || '';
              nextValues[`TTL_SAKSI_${num}`] = witnessRec.ttl || '';
              nextValues[`PEKERJAAN_SAKSI_${num}`] = witnessRec.pekerjaan || '';
              nextValues[`KEWARGANEGARAAN_SAKSI_${num}`] = witnessRec.kewarganegaraan || 'Indonesia';
              nextValues[`AGAMA_SAKSI_${num}`] = witnessRec.agama || 'Islam';
              nextValues[`ALAMAT_SAKSI_${num}`] = witnessRec.alamat || '';
            }
          });
        }

        if (isFamilyNotificationTemplate(rawUpperCode || canonicalCode, currentTemplate.title || currentTemplate.name || '')) {
          const targetFamInit =
            (Array.isArray(nextValues.__SELECTED_SUBJECTS__) && nextValues.__SELECTED_SUBJECTS__[0]) ||
            activeSuspect ||
            caseSuspects[0] ||
            allCaseSubjects.tersangka[0] ||
            null;
          const tNameInit = String(targetFamInit?.nama_lengkap || targetFamInit?.nama || nextValues.NAMA_TERSANGKA || '').trim();
          const tAddrInit = String(targetFamInit?.alamat || nextValues.ALAMAT || '').trim();
          const curTujInit = String(nextValues.TUJUAN_SURAT || '').trim();
          if (!curTujInit || /^(\.{2,}|\u2026+|-)$/.test(curTujInit) || /^KELUARGA TERSANGKA\s*\.+$/i.test(curTujInit)) {
            nextValues.TUJUAN_SURAT = tNameInit ? `KELUARGA TERSANGKA ${tNameInit}` : 'KELUARGA TERSANGKA';
            nextValues.tujuan_surat = nextValues.TUJUAN_SURAT;
          }
          const curAlInit = String(nextValues.ALAMAT_TUJUAN || '').trim();
          if ((!curAlInit || /^(\.{2,}|\u2026+|-|Tempat)$/i.test(curAlInit)) && tAddrInit) {
            nextValues.ALAMAT_TUJUAN = tAddrInit;
            nextValues.alamat_tujuan = tAddrInit;
          }
        }

        const geledahTplCfg = getPenggeledahanConfig(
          rawUpperCode || canonicalCode,
          currentTemplate.title || currentTemplate.name || ''
        );
        if (geledahTplCfg.isPenggeledahanDoc) {
          const savedGeledahState = {
            ...((currentCase?.references?.geledah && typeof currentCase.references.geledah === 'object')
              ? currentCase.references.geledah
              : {}),
            ...readGeledahDraft(currentCase?.id)
          };
          GELEDAH_PERSIST_KEYS.forEach((gk) => {
            const curGkVal = String(nextValues[gk] || '').trim();
            const isDotPlaceholder = /^(\.{2,}|\u2026+|-)$/.test(curGkVal);
            if ((!curGkVal || isDotPlaceholder) && savedGeledahState[gk] !== undefined && String(savedGeledahState[gk]).trim() !== '') {
              nextValues[gk] = String(savedGeledahState[gk]);
            }
          });
          if (geledahTplCfg.needsWaktuBA) {
            if (isNewTplState || !toIsoDateString(nextValues.TANGGAL_GELEDAH_DATE)) {
              nextValues.TANGGAL_GELEDAH_DATE = toIsoDateString(savedGeledahState.TANGGAL_GELEDAH_DATE) || finalIsoDate;
            }
            if (isNewTplState || !String(nextValues.JAM_GELEDAH_TIME || '').trim()) {
              nextValues.JAM_GELEDAH_TIME = String(savedGeledahState.JAM_GELEDAH_TIME || '').trim() || '10:00';
            }
            Object.assign(
              nextValues,
              buildWaktuBATags(nextValues.TANGGAL_GELEDAH_DATE, nextValues.JAM_GELEDAH_TIME, 'GELEDAH', finalIsoDate)
            );
          }
          if (geledahTplCfg.isKpnSurat) {
            const curTujKpn = String(nextValues.TUJUAN_SURAT || '').trim();
            if (!curTujKpn || /^(\.{2,}|\u2026+|-)$/.test(curTujKpn)) {
              nextValues.TUJUAN_SURAT = 'KETUA PENGADILAN NEGERI KOLAKA';
              nextValues.tujuan_surat = nextValues.TUJUAN_SURAT;
            }
            const curAlKpn = String(nextValues.ALAMAT_TUJUAN || '').trim();
            if (!curAlKpn || /^(\.{2,}|\u2026+|-|Tempat)$/i.test(curAlKpn)) {
              nextValues.ALAMAT_TUJUAN = 'Kolaka';
              nextValues.alamat_tujuan = 'Kolaka';
            }
          }
        }

        const penangguhanTplCfg = getPenangguhanAlihConfig(
          rawUpperCode || canonicalCode,
          currentTemplate.title || currentTemplate.name || ''
        );
        if (penangguhanTplCfg.isPenangguhanAlihDoc) {
          const targetSuspectPenInit =
            (Array.isArray(nextValues.__SELECTED_SUBJECTS__) && nextValues.__SELECTED_SUBJECTS__[0]) ||
            activeSuspect ||
            caseSuspects[0] ||
            null;
          const penSubjKey = getPenangguhanSuspectStorageKey(targetSuspectPenInit);
          const casePenRoot =
            currentCase?.references?.penangguhanAlih && typeof currentCase.references.penangguhanAlih === 'object'
              ? currentCase.references.penangguhanAlih
              : {};
          const savedPenState = {
            ...(casePenRoot[penSubjKey] && typeof casePenRoot[penSubjKey] === 'object' ? casePenRoot[penSubjKey] : {}),
            ...readPenangguhanDraft(currentCase?.id, targetSuspectPenInit)
          };
          PENANGGUHAN_ALIH_PERSIST_KEYS.forEach((pk) => {
            const curPkVal = String(nextValues[pk] || '').trim();
            const isDotPlaceholder = /^(\.{2,}|\u2026+|-)$/.test(curPkVal);
            if ((!curPkVal || isDotPlaceholder) && savedPenState[pk] !== undefined && String(savedPenState[pk]).trim() !== '') {
              nextValues[pk] = String(savedPenState[pk]);
            }
          });
          if (penangguhanTplCfg.needsPenjamin) {
            if (!String(nextValues.KEWARGANEGARAAN_PENJAMIN || '').trim()) {
              nextValues.KEWARGANEGARAAN_PENJAMIN = 'Indonesia';
            }
            if (!String(nextValues.AGAMA_PENJAMIN || '').trim()) {
              nextValues.AGAMA_PENJAMIN = 'Islam';
            }
          }
          if (penangguhanTplCfg.needsWajibLapor && !String(nextValues.HARI_WAJIB_LAPOR || '').trim()) {
            nextValues.HARI_WAJIB_LAPOR = 'Senin dan Kamis';
          }
          if (penangguhanTplCfg.needsAlihHan) {
            if (!String(nextValues.JENIS_HAN_ASAL || '').trim()) nextValues.JENIS_HAN_ASAL = 'Rutan';
            if (!String(nextValues.JENIS_HAN_TUJUAN || '').trim()) nextValues.JENIS_HAN_TUJUAN = 'Penahanan Rumah';
          }
          if (penangguhanTplCfg.needsUangJaminan && String(nextValues.NOMINAL_UANG_JAMINAN || '').trim()) {
            nextValues.TERBILANG_UANG_JAMINAN = terbilangRupiah(nextValues.NOMINAL_UANG_JAMINAN) || nextValues.TERBILANG_UANG_JAMINAN || '';
          }
          if (penangguhanTplCfg.needsUangTanggungan && String(nextValues.NOMINAL_UANG_TANGGUNGAN || '').trim()) {
            nextValues.TERBILANG_UANG_TANGGUNGAN = terbilangRupiah(nextValues.NOMINAL_UANG_TANGGUNGAN) || nextValues.TERBILANG_UANG_TANGGUNGAN || '';
          }
          if (penangguhanTplCfg.needsSisaMasaHan) {
            if (!toIsoDateString(nextValues.TGL_AKHIR_HAN_LANJUTAN)) {
              const detChainForSisa = resolveChainedDetentionDates({
                templateCode: 'SPRIN_KELUAR_HAN',
                templateTitle: '',
                tanggalSuratIso: finalIsoDate,
                archivedDocs: activeCaseDocs,
                targetSuspect: targetSuspectPenInit
              });
              if (detChainForSisa?.akhirIso) {
                nextValues.TGL_AKHIR_HAN_LANJUTAN = detChainForSisa.akhirIso;
              }
            }
            if (!String(nextValues.SISA_HARI_HAN || '').trim() && nextValues.TGL_MULAI_HAN_LANJUTAN && nextValues.TGL_AKHIR_HAN_LANJUTAN) {
              const calcSisa = hitungLamaHariInklusif(nextValues.TGL_MULAI_HAN_LANJUTAN, nextValues.TGL_AKHIR_HAN_LANJUTAN);
              if (calcSisa) nextValues.SISA_HARI_HAN = calcSisa;
            }
          }
          if (penangguhanTplCfg.needsAlihHan && !String(nextValues.LAMA_HARI_ALIH_HAN || '').trim() && nextValues.TGL_MULAI_ALIH_HAN && nextValues.TGL_AKHIR_ALIH_HAN) {
            const calcAlih = hitungLamaHariInklusif(nextValues.TGL_MULAI_ALIH_HAN, nextValues.TGL_AKHIR_ALIH_HAN);
            if (calcAlih) nextValues.LAMA_HARI_ALIH_HAN = calcAlih;
          }
          if (penangguhanTplCfg.needsWaktuBA && penangguhanTplCfg.baSuffix) {
            const suf = penangguhanTplCfg.baSuffix;
            const dateField = `TANGGAL_${suf}_DATE`;
            const timeField = `JAM_${suf}_TIME`;
            if (isNewTplState || !toIsoDateString(nextValues[dateField])) {
              nextValues[dateField] = toIsoDateString(savedPenState[dateField]) || finalIsoDate;
            }
            if (isNewTplState || !String(nextValues[timeField] || '').trim()) {
              nextValues[timeField] = String(savedPenState[timeField] || '').trim() || '10:00';
            }
            Object.assign(nextValues, buildWaktuBATags(nextValues[dateField], nextValues[timeField], suf, finalIsoDate));
          }
        }

        const pemTplCfg = getPembantaranLanjutanConfig(
          rawUpperCode || canonicalCode,
          currentTemplate.title || currentTemplate.name || ''
        );
        if (pemTplCfg.isPembantaranLanjutanDoc) {
          const targetSuspectPemInit =
            (Array.isArray(nextValues.__SELECTED_SUBJECTS__) && nextValues.__SELECTED_SUBJECTS__[0]) ||
            activeSuspect ||
            caseSuspects[0] ||
            null;
          const pemSubjKey = getPenangguhanSuspectStorageKey(targetSuspectPemInit);
          const casePemRoot =
            currentCase?.references?.pembantaranLanjutan && typeof currentCase.references.pembantaranLanjutan === 'object'
              ? currentCase.references.pembantaranLanjutan
              : {};
          const savedPemState = {
            ...(casePemRoot[pemSubjKey] && typeof casePemRoot[pemSubjKey] === 'object' ? casePemRoot[pemSubjKey] : {}),
            ...readPembantaranDraft(currentCase?.id, targetSuspectPemInit)
          };
          PEMBANTARAN_LANJUTAN_PERSIST_KEYS.forEach((pk) => {
            const curPkVal = String(nextValues[pk] || '').trim();
            const isDotPlaceholder = /^(\.{2,}|\u2026+|-)$/.test(curPkVal);
            if ((!curPkVal || isDotPlaceholder) && savedPemState[pk] !== undefined && String(savedPemState[pk]).trim() !== '') {
              nextValues[pk] = String(savedPemState[pk]);
            }
          });
          if (pemTplCfg.isHospitalSurat) {
            const curTujRs = String(nextValues.TUJUAN_SURAT || '').trim();
            if (!curTujRs || /^(\.{2,}|\u2026+|-)$/.test(curTujRs)) {
              nextValues.TUJUAN_SURAT = 'DIREKTUR/KEPALA RUMAH SAKIT ...';
              nextValues.tujuan_surat = 'DIREKTUR/KEPALA RUMAH SAKIT ...';
            }
          }
          if (pemTplCfg.needsHanLanjutan) {
            if (!toIsoDateString(nextValues.TGL_AKHIR_HAN_LANJUTAN)) {
              const detChainPem = resolveChainedDetentionDates({
                templateCode: 'SPRIN_KELUAR_HAN',
                templateTitle: '',
                tanggalSuratIso: finalIsoDate,
                archivedDocs: activeCaseDocs,
                targetSuspect: targetSuspectPemInit
              });
              if (detChainPem?.akhirIso) {
                nextValues.TGL_AKHIR_HAN_LANJUTAN = detChainPem.akhirIso;
              }
            }
            if (!String(nextValues.SISA_HARI_HAN || '').trim() && nextValues.TGL_MULAI_HAN_LANJUTAN && nextValues.TGL_AKHIR_HAN_LANJUTAN) {
              const calcPemSisa = hitungLamaHariInklusif(nextValues.TGL_MULAI_HAN_LANJUTAN, nextValues.TGL_AKHIR_HAN_LANJUTAN);
              if (calcPemSisa) nextValues.SISA_HARI_HAN = calcPemSisa;
            }
            if (!String(nextValues.ALASAN_HAN_LANJUTAN || '').trim()) {
              if (nextValues.NO_SPRIN_CABUT_BANTAR_HAN) nextValues.ALASAN_HAN_LANJUTAN = 'dibantarkan penahanannya';
              else if (nextValues.NO_SPRIN_CABUT_TANGGUH_HAN) nextValues.ALASAN_HAN_LANJUTAN = 'dicabut penangguhan penahanannya';
              else if (nextValues.NO_SPRIN_ALIH_HAN) nextValues.ALASAN_HAN_LANJUTAN = 'dialihkan jenis penahanannya';
              else if (nextValues.KRONOLOGIS_MELARIKAN_DIRI) nextValues.ALASAN_HAN_LANJUTAN = 'melarikan diri';
              else nextValues.ALASAN_HAN_LANJUTAN = 'dibantarkan penahanannya';
            }
          }
          if (pemTplCfg.needsWaktuBA && pemTplCfg.baSuffix) {
            const suf = pemTplCfg.baSuffix;
            const dateField = `TANGGAL_${suf}_DATE`;
            const timeField = `JAM_${suf}_TIME`;
            if (isNewTplState || !toIsoDateString(nextValues[dateField])) {
              nextValues[dateField] = toIsoDateString(savedPemState[dateField]) || finalIsoDate;
            }
            if (isNewTplState || !String(nextValues[timeField] || '').trim()) {
              nextValues[timeField] = String(savedPemState[timeField] || '').trim() || '10:00';
            }
            Object.assign(nextValues, buildWaktuBATags(nextValues[dateField], nextValues[timeField], suf, finalIsoDate));
          }
        }

        const penghentianTplCfg = getPenghentianRjConfig(
          rawUpperCode || canonicalCode,
          currentTemplate.title || currentTemplate.name || ''
        );
        if (penghentianTplCfg.isPenghentianRjDoc) {
          const savedPenghentianState = {
            ...(currentCase?.references?.penghentianRj && typeof currentCase.references.penghentianRj === 'object'
              ? currentCase.references.penghentianRj
              : {}),
            ...readPenghentianRjDraft(currentCase?.id)
          };
          const resolvedPenghentianInit = resolvePenghentianRjTagValues({
            cleanInput: { ...savedPenghentianState, ...nextValues },
            archivedDocs: activeCaseDocs,
            activeCase: currentCase,
            penghentianCfg: penghentianTplCfg,
            effectiveNomorSurat: nextValues.NOMOR_SURAT || '',
            effectiveTanggalSurat: finalIsoDate,
            fallbackRawGelarPerkara: nextValues.TANGGAL_GELAR_PERKARA || nextValues.TGL_GELAR_PERKARA || '',
            forFormUi: true
          });
          PENGHENTIAN_RJ_PERSIST_KEYS.forEach((pk) => {
            const curPkVal = String(nextValues[pk] || '').trim();
            const isDotPlaceholder = /^(\.{2,}|\u2026+|-)$/.test(curPkVal);
            const candidateVal = resolvedPenghentianInit[pk] ?? savedPenghentianState[pk];
            if ((!curPkVal || isDotPlaceholder) && candidateVal !== undefined && String(candidateVal).trim() !== '') {
              nextValues[pk] = String(candidateVal);
            }
          });
          if (penghentianTplCfg.isKejaksaanSurat) {
            const curTujPu = String(nextValues.TUJUAN_SURAT || '').trim();
            if (!curTujPu || /^(\.{2,}|\u2026+|-)$/.test(curTujPu)) {
              nextValues.TUJUAN_SURAT = 'KEPALA KEJAKSAAN NEGERI KOLAKA';
              nextValues.tujuan_surat = 'KEPALA KEJAKSAAN NEGERI KOLAKA';
            }
            const curAlPu = String(nextValues.ALAMAT_TUJUAN || '').trim();
            if (!curAlPu || /^(\.{2,}|\u2026+|-|tempat)$/i.test(curAlPu)) {
              nextValues.ALAMAT_TUJUAN = 'Kolaka';
              nextValues.alamat_tujuan = 'Kolaka';
            }
          }
        }

        const tahap6TplCfg = getTahap6Config(
          rawUpperCode || canonicalCode,
          currentTemplate.title || currentTemplate.name || ''
        );
        if (tahap6TplCfg.isTahap6Doc) {
          const savedT6State = {
            ...(currentCase?.references?.tahap6 && typeof currentCase.references.tahap6 === 'object'
              ? currentCase.references.tahap6
              : {}),
            ...readTahap6Draft(currentCase?.id)
          };
          const targetTskInit6 =
            (Array.isArray(nextValues.__SELECTED_SUBJECTS__) && nextValues.__SELECTED_SUBJECTS__[0]) ||
            activeSuspect ||
            caseSuspects[0] ||
            null;
          const resolvedT6Init = resolveTahap6TagValues({
            cleanInput: { ...savedT6State, ...nextValues },
            archivedDocs: activeCaseDocs,
            activeCase: currentCase,
            targetSuspect: targetTskInit6,
            allSubjects: {
              korban: allCaseSubjects.pelapor,
              pelapor: allCaseSubjects.pelapor,
              saksi: allCaseSubjects.saksi
            },
            tahap6Cfg: tahap6TplCfg,
            activeRawDate: finalIsoDate,
            forFormUi: true
          });
          TAHAP_6_PERSIST_KEYS.forEach((tk) => {
            const curVal = String(nextValues[tk] || '').trim();
            const isDotPh = /^(\.{2,}|\u2026+|-)$/.test(curVal);
            const cand = resolvedT6Init[tk] ?? savedT6State[tk];
            if ((!curVal || isDotPh) && cand !== undefined && String(cand).trim() !== '') {
              nextValues[tk] = String(cand);
            }
          });
          if (tahap6TplCfg.needsWaktuBA && tahap6TplCfg.baSuffix) {
            const suf = tahap6TplCfg.baSuffix;
            const dField = `TANGGAL_${suf}_DATE`;
            const tField = `JAM_${suf}_TIME`;
            if (isNewTplState || !toIsoDateString(nextValues[dField])) {
              nextValues[dField] = toIsoDateString(savedT6State[dField]) || finalIsoDate;
            }
            if (isNewTplState || !String(nextValues[tField] || '').trim()) {
              nextValues[tField] = String(savedT6State[tField] || '').trim() || '10:00';
            }
            Object.assign(nextValues, buildWaktuBATags(nextValues[dField], nextValues[tField], suf, finalIsoDate));
          }
          if (tahap6TplCfg.needsVisum) {
            ['LAPOR_VER', 'TEMU_VER'].forEach((evSuf) => {
              const evDateKey = `TANGGAL_${evSuf}_DATE`;
              const evTimeKey = `JAM_${evSuf}_TIME`;
              if (isNewTplState || !toIsoDateString(nextValues[evDateKey])) {
                nextValues[evDateKey] = toIsoDateString(savedT6State[evDateKey] || nextValues[`TANGGAL_${evSuf}`]) || '';
              }
              if (isNewTplState || !String(nextValues[evTimeKey] || '').trim()) {
                nextValues[evTimeKey] = String(savedT6State[evTimeKey] || nextValues[`JAM_${evSuf}`] || '').trim() || '';
              }
            });
            const curTujRs = String(nextValues.TUJUAN_SURAT || '').trim();
            if (!curTujRs || /^(\.{2,}|\u2026+|-)$/.test(curTujRs)) {
              const rsInit = String(nextValues.NAMA_RUMAH_SAKIT || savedT6State.NAMA_RUMAH_SAKIT || '').trim();
              const defRs = rsInit ? `DIREKTUR/KEPALA ${rsInit.toUpperCase()}` : 'DIREKTUR/KEPALA RUMAH SAKIT ...';
              nextValues.TUJUAN_SURAT = defRs;
              nextValues.tujuan_surat = defRs;
            }
          }
          if (tahap6TplCfg.needsTahap2BA) {
            const curTmpT2 = String(nextValues.TEMPAT_SURAT || '').trim();
            if (!curTmpT2 || curTmpT2 === 'Tirawuta') {
              nextValues.TEMPAT_SURAT = 'Kolaka';
              nextValues.tempat_surat = 'Kolaka';
            }
            if (!String(nextValues.TEMPAT_TAHAP_2 || '').trim()) {
              nextValues.TEMPAT_TAHAP_2 = 'Kolaka';
            }
          }
          if (tahap6TplCfg.isKejaksaanSurat) {
            const curTujK = String(nextValues.TUJUAN_SURAT || '').trim();
            if (!curTujK || /^(\.{2,}|\u2026+|-)$/.test(curTujK)) {
              nextValues.TUJUAN_SURAT = 'KEPALA KEJAKSAAN NEGERI KOLAKA';
              nextValues.tujuan_surat = 'KEPALA KEJAKSAAN NEGERI KOLAKA';
            }
            const curAlK = String(nextValues.ALAMAT_TUJUAN || '').trim();
            if (!curAlK || /^(\.{2,}|\u2026+|-|tempat)$/i.test(curAlK)) {
              nextValues.ALAMAT_TUJUAN = 'Kolaka';
              nextValues.alamat_tujuan = 'Kolaka';
            }
          }
        }

        const tahap7TplCfg = getTahap7Config(
          rawUpperCode || canonicalCode,
          currentTemplate.title || currentTemplate.name || ''
        );
        if (tahap7TplCfg.isTahap7Doc) {
          const targetTskInit7 =
            (Array.isArray(nextValues.__SELECTED_SUBJECTS__) && nextValues.__SELECTED_SUBJECTS__[0]) ||
            activeSuspect ||
            caseSuspects[0] ||
            null;
          const savedT7State = {
            ...(currentCase?.references?.tahap7Case && typeof currentCase.references.tahap7Case === 'object'
              ? currentCase.references.tahap7Case
              : {}),
            ...(currentCase?.references?.dpb && typeof currentCase.references.dpb === 'object'
              ? currentCase.references.dpb
              : {}),
            ...readTahap7CaseDraft(currentCase?.id),
            ...readDpbDraft(currentCase?.id),
            ...(tahap7TplCfg.isDpoGroup ? readDpoDraft(currentCase?.id, targetTskInit7) : {})
          };
          const resolvedT7Init = resolveTahap7TagValues({
            cleanInput: { ...savedT7State, ...nextValues },
            archivedDocs: activeCaseDocs,
            activeCase: currentCase,
            targetSuspect: targetTskInit7,
            tahap7Cfg: tahap7TplCfg,
            effectiveNomorSurat: nextValues.NOMOR_SURAT || '',
            effectiveTanggalSurat: finalIsoDate,
            activeRawDate: finalIsoDate,
            forFormUi: true
          });
          TAHAP_7_PERSIST_KEYS.forEach((tk) => {
            const curVal = String(nextValues[tk] || '').trim();
            const isDotPh = /^(\.{2,}|\u2026+|-)$/.test(curVal);
            const cand = resolvedT7Init[tk] ?? savedT7State[tk];
            if ((!curVal || isDotPh) && cand !== undefined && String(cand).trim() !== '') {
              nextValues[tk] = String(cand);
            }
          });
          if (tahap7TplCfg.needsKlarifikasi) {
            if (isNewTplState || !toIsoDateString(nextValues.TANGGAL_KLARIFIKASI_DATE)) {
              nextValues.TANGGAL_KLARIFIKASI_DATE = toIsoDateString(savedT7State.TANGGAL_KLARIFIKASI_DATE || nextValues.TANGGAL_KLARIFIKASI) || finalIsoDate;
            }
            if (isNewTplState || !String(nextValues.JAM_KLARIFIKASI_TIME || '').trim()) {
              nextValues.JAM_KLARIFIKASI_TIME = String(savedT7State.JAM_KLARIFIKASI_TIME || nextValues.JAM_KLARIFIKASI || '').trim() || '09:00';
            }
            const parsedKInit = parseDateParts(nextValues.TANGGAL_KLARIFIKASI_DATE);
            nextValues.HARI_KLARIFIKASI = parsedKInit.hari || nextValues.HARI_KLARIFIKASI || '';
            nextValues.TANGGAL_KLARIFIKASI = nextValues.TANGGAL_KLARIFIKASI_DATE;
            nextValues.JAM_KLARIFIKASI = formatJamPolri(nextValues.JAM_KLARIFIKASI_TIME) || '09.00';
          }
          if (tahap7TplCfg.needsWaktuBA && tahap7TplCfg.baSuffix) {
            const suf7 = tahap7TplCfg.baSuffix;
            const dField7 = `TANGGAL_${suf7}_DATE`;
            const tField7 = `JAM_${suf7}_TIME`;
            if (isNewTplState || !toIsoDateString(nextValues[dField7])) {
              nextValues[dField7] = toIsoDateString(savedT7State[dField7]) || finalIsoDate;
            }
            if (isNewTplState || !String(nextValues[tField7] || '').trim()) {
              nextValues[tField7] = String(savedT7State[tField7] || '').trim() || '10:00';
            }
            Object.assign(nextValues, buildWaktuBATags(nextValues[dField7], nextValues[tField7], suf7, finalIsoDate));
          }
          if (tahap7TplCfg.isPelaporSurat) {
            const curTujPel = String(nextValues.TUJUAN_SURAT || '').trim();
            const pelName7 = String(currentCase?.nama_pelapor || currentCase?.pelapor_name || nextValues.NAMA_PELAPOR || '').trim();
            const pelAddr7 = String(currentCase?.pelapor_alamat || currentCase?.references?.pelapor_alamat || nextValues.ALAMAT_PELAPOR || '').trim();
            if (!curTujPel || /^(\.{2,}|\u2026+|-)$/.test(curTujPel) || /\{NAMA_PELAPOR\}/i.test(curTujPel)) {
              const defTujPel = pelName7 ? `${pelName7} (Pelapor)` : 'Pelapor';
              nextValues.TUJUAN_SURAT = defTujPel;
              nextValues.tujuan_surat = defTujPel;
            }
            const curAlPel = String(nextValues.ALAMAT_TUJUAN || '').trim();
            if ((!curAlPel || /^(\.{2,}|\u2026+|-|tempat)$/i.test(curAlPel)) && pelAddr7) {
              nextValues.ALAMAT_TUJUAN = pelAddr7;
              nextValues.alamat_tujuan = pelAddr7;
            }
          } else if (tahap7TplCfg.isSatkerLainSurat) {
            const curTujSat = String(nextValues.TUJUAN_SURAT || '').trim();
            if (!curTujSat || /^(\.{2,}|\u2026+|-)$/.test(curTujSat)) {
              nextValues.TUJUAN_SURAT = 'PARA KAPOLDA / KAPOLRES JAJARAN';
              nextValues.tujuan_surat = 'PARA KAPOLDA / KAPOLRES JAJARAN';
            }
            const curAlSat = String(nextValues.ALAMAT_TUJUAN || '').trim();
            if ((!curAlSat || /^(\.{2,}|\u2026+|-)$/.test(curAlSat)) && curAlSat !== undefined) {
              nextValues.ALAMAT_TUJUAN = 'Tempat';
              nextValues.alamat_tujuan = 'Tempat';
            }
          }
        }

        const tahap8TplCfg = getTahap8Config(
          rawUpperCode || canonicalCode,
          currentTemplate.title || currentTemplate.name || ''
        );
        if (tahap8TplCfg.isTahap8Doc) {
          const isBaHakFlowInit = isBaHakSubjectFlowCode(canonicalCode);
          const defaultRoleInit = getDefaultRoleForBaHakCode(canonicalCode) || 'Saksi';
          const targetTskInit8 =
            (Array.isArray(nextValues.__SELECTED_SUBJECTS__) && nextValues.__SELECTED_SUBJECTS__[0]) ||
            activeSuspect ||
            caseSuspects[0] ||
            null;
          let savedT8State = {};
          if (isBaHakFlowInit) {
            if (isNewTplState) {
              Object.assign(nextValues, clearS383WitnessBiodataFields(nextValues));
              nextValues.URAIAN_PEMENUHAN_HAK = '';
              nextValues.STATUS_PIHAK_HAK = defaultRoleInit;
            }
            const boundSubjectId = nextValues.__BA_HAK_SUBJECT_ID__ || nextValues.__S383_WITNESS_ID__ || '';
            const boundRole = nextValues.__BA_HAK_SUBJECT_ROLE__ || defaultRoleInit;
            if (boundSubjectId && currentCase?.id) {
              savedT8State = readBaHakSubjectDraft(window.localStorage, currentCase.id, boundSubjectId, canonicalCode, boundRole);
            }
          } else {
            savedT8State = tahap8TplCfg.perSuspect
              ? {
                ...(currentCase?.references?.tahap8Suspect?.[getPenangguhanSuspectStorageKey(targetTskInit8)] || {}),
                ...readTahap8TskDraft(currentCase?.id, targetTskInit8)
              }
              : {
                ...(currentCase?.references?.tahap8Case && typeof currentCase.references.tahap8Case === 'object'
                  ? currentCase.references.tahap8Case
                  : {}),
                ...readTahap8CaseDraft(currentCase?.id)
              };
          }
          const resolvedT8Init = resolveTahap8TagValues({
            cleanInput: { ...savedT8State, ...nextValues },
            archivedDocs: activeCaseDocs,
            activeCase: isBaHakFlowInit ? buildS383IsolatedCaseForRender(currentCase) : currentCase,
            targetSuspect: isBaHakFlowInit ? null : targetTskInit8,
            tahap8Cfg: tahap8TplCfg,
            activeRawDate: finalIsoDate,
            forFormUi: true
          });
          TAHAP_8_PERSIST_KEYS.forEach((tk) => {
            if (isBaHakFlowInit && (tk.endsWith('_SAKSI') || tk.endsWith('_PIHAK') || tk.endsWith('_KORBAN'))) {
              return;
            }
            const curVal = String(nextValues[tk] || '').trim();
            const isDotPh = /^(\.{2,}|\u2026+|-)$/.test(curVal);
            const cand = resolvedT8Init[tk] ?? savedT8State[tk];
            if ((!curVal || isDotPh) && cand !== undefined && String(cand).trim() !== '') {
              nextValues[tk] = String(cand);
            }
          });
          if (isBaHakFlowInit) {
            nextValues.STATUS_PIHAK_HAK = nextValues.__BA_HAK_SUBJECT_ROLE__ || defaultRoleInit;
          } else if (tahap8TplCfg.defaultStatusPihak) {
            nextValues.STATUS_PIHAK_HAK = String(
              (isNewTplState ? tahap8TplCfg.defaultStatusPihak : nextValues.STATUS_PIHAK_HAK) ||
              tahap8TplCfg.defaultStatusPihak
            );
          }
          if (tahap8TplCfg.needs2Saksi) {
            [1, 2].forEach((slotNum) => {
              const tipeKey = `SAKSI_${slotNum}_TIPE`;
              const kerjaKey = `PEKERJAAN_SAKSI_${slotNum}`;
              const alamatKey = `ALAMAT_SAKSI_${slotNum}`;
              const curTipe = String(nextValues[tipeKey] || '').toLowerCase();
              if (!curTipe) {
                nextValues[tipeKey] = 'polri';
              }
              if (String(nextValues[tipeKey]).toLowerCase() === 'polri') {
                if (!String(nextValues[kerjaKey] || '').trim()) {
                  nextValues[kerjaKey] = 'Polri';
                }
                if (!String(nextValues[alamatKey] || '').trim()) {
                  nextValues[alamatKey] = 'Aspolres Kolaka Timur';
                }
              }
            });
          }
          if (tahap8TplCfg.needsWaktuBA) {
            const dField8 = 'TANGGAL_BA_HAK_DATE';
            const tField8 = 'JAM_BA_HAK_TIME';
            if (isNewTplState || !toIsoDateString(nextValues[dField8])) {
              nextValues[dField8] = toIsoDateString(savedT8State[dField8]) || finalIsoDate;
            }
            if (isNewTplState || !String(nextValues[tField8] || '').trim()) {
              nextValues[tField8] = String(savedT8State[tField8] || '').trim() || '10:00';
            }
            Object.assign(nextValues, buildWaktuBATags(nextValues[dField8], nextValues[tField8], 'BA_HAK', finalIsoDate));
          }
        }

        const spdpVarianTplCfg = getSpdpVarianConfig(
          rawUpperCode || canonicalCode,
          currentTemplate.title || currentTemplate.name || ''
        );
        if (spdpVarianTplCfg.isSpdpVarianDoc) {
          const savedSpdpVarianState = {
            ...(currentCase?.references?.spdpVarian && typeof currentCase.references.spdpVarian === 'object'
              ? currentCase.references.spdpVarian
              : {}),
            ...readSpdpVarianDraft(currentCase?.id)
          };
          const resolvedSpdpVarianInit = resolveSpdpVarianTagValues({
            templateCode: rawUpperCode || canonicalCode,
            templateTitle: currentTemplate.title || currentTemplate.name || '',
            activeCase: currentCase,
            cleanInput: { ...savedSpdpVarianState, ...nextValues },
            archivedDocs: activeCaseDocs,
            activeRawDate: finalIsoDate,
            forFormUi: true
          });
          SPDP_VARIAN_PERSIST_KEYS.forEach((sk) => {
            const curVal = String(nextValues[sk] || '').trim();
            const isDotPh = /^(\.{2,}|\u2026+|-)$/.test(curVal);
            const cand = resolvedSpdpVarianInit[sk] ?? savedSpdpVarianState[sk];
            const isFollowUpSpdpKey =
              (spdpVarianTplCfg.isP20 || spdpVarianTplCfg.isLanjutan) &&
              (sk === 'NO_SPDP' || sk === 'TGL_SPDP' || sk === 'HARI_SPDP_LAMA');
            if ((isFollowUpSpdpKey && isNewTplState && cand) || ((!curVal || isDotPh) && cand !== undefined && String(cand).trim() !== '')) {
              nextValues[sk] = String(cand);
            }
          });
        }

        const rjSp3TplCfg = getRjSp3BatchConfig(
          rawUpperCode || canonicalCode,
          currentTemplate.title || currentTemplate.name || ''
        );
        if (rjSp3TplCfg.isRjSp3Doc) {
          const savedRjSp3State = {
            ...(currentCase?.references?.rjSp3Batch && typeof currentCase.references.rjSp3Batch === 'object'
              ? currentCase.references.rjSp3Batch
              : {}),
            ...readRjSp3BatchDraft(currentCase?.id)
          };
          const resolvedRjSp3Init = resolveRjSp3BatchTagValues({
            templateCode: rawUpperCode || canonicalCode,
            templateTitle: currentTemplate.title || currentTemplate.name || '',
            activeCase: currentCase,
            cleanInput: { ...savedRjSp3State, ...nextValues },
            archivedDocs: activeCaseDocs,
            activeRawDate: finalIsoDate,
            effectiveNomorSurat: nextValues.NOMOR_SURAT || '',
            effectiveTanggalSurat: finalIsoDate,
            forFormUi: true
          });
          RJ_SP3_PERSIST_ONLY_KEYS.forEach((rk) => {
            const curVal = String(nextValues[rk] || '').trim();
            const isDotPh = /^(\.{2,}|\u2026+|-)$/.test(curVal);
            const cand = resolvedRjSp3Init[rk] ?? savedRjSp3State[rk];
            if ((!curVal || isDotPh) && cand !== undefined && String(cand).trim() !== '') {
              nextValues[rk] = String(cand);
            }
          });
          if (rjSp3TplCfg.isKejaksaanSurat) {
            const curTjRj = String(nextValues.TUJUAN_SURAT || '').trim();
            if (!curTjRj || /^(\.{2,}|\u2026+|-)$/.test(curTjRj)) {
              nextValues.TUJUAN_SURAT = 'KEPALA KEJAKSAAN NEGERI KOLAKA';
              nextValues.tujuan_surat = 'KEPALA KEJAKSAAN NEGERI KOLAKA';
            }
            const curAlRj = String(nextValues.ALAMAT_TUJUAN || '').trim();
            if (!curAlRj || /^(\.{2,}|\u2026+|-|tempat)$/i.test(curAlRj)) {
              nextValues.ALAMAT_TUJUAN = 'Kolaka';
              nextValues.alamat_tujuan = 'Kolaka';
            }
          }
        }

        const detStageTpl = getDetentionStageConfig(
          rawUpperCode || canonicalCode,
          currentTemplate.title || currentTemplate.name || ''
        );
        if (detStageTpl.isDetentionDoc) {
          const targetSuspectInit =
            (Array.isArray(nextValues.__SELECTED_SUBJECTS__) && nextValues.__SELECTED_SUBJECTS__[0]) ||
            activeSuspect ||
            caseSuspects[0] ||
            null;
          const existingArchivedMeta = existingAnyDoc?.meta_values || {};
          const archivedMulaiIso = toIsoDateString(
            existingArchivedMeta.MULAI_DITAHAN_ISO ||
            existingArchivedMeta.MULAI_DITAHAN ||
            existingArchivedMeta.TGL_MULAI_HAN
          );
          const archivedAkhirIso = toIsoDateString(
            existingArchivedMeta.AKHIR_DITAHAN_ISO ||
            existingArchivedMeta.AKHIR_DITAHAN ||
            existingArchivedMeta.TGL_AKHIR_HAN
          );

          const resolvedDetInit = resolveChainedDetentionDates({
            templateCode: rawUpperCode || canonicalCode,
            templateTitle: currentTemplate.title || currentTemplate.name || '',
            tanggalSuratIso: finalIsoDate,
            archivedDocs: activeCaseDocs,
            targetSuspect: targetSuspectInit,
            explicitStartIso: isNewTplState ? archivedMulaiIso : toIsoDateString(nextValues.MULAI_DITAHAN),
            explicitEndIso: isNewTplState ? archivedAkhirIso : toIsoDateString(nextValues.AKHIR_DITAHAN)
          });

          const mulaiHanIsoInit = resolvedDetInit.mulaiIso || finalIsoDate;
          const akhirHanIsoInit = resolvedDetInit.akhirIso || addDaysToIsoDate(mulaiHanIsoInit, detStageTpl.durationDays - 1);

          nextValues.MULAI_DITAHAN = mulaiHanIsoInit;
          nextValues.TANGGAL_MULAI_DITAHAN = mulaiHanIsoInit;
          nextValues.TANGGAL_MULAI_HAN = mulaiHanIsoInit;
          nextValues.TGL_MULAI_HAN = mulaiHanIsoInit;
          nextValues.AKHIR_DITAHAN = akhirHanIsoInit;
          nextValues.TANGGAL_AKHIR_DITAHAN = akhirHanIsoInit;
          nextValues.TANGGAL_AKHIR_HAN = akhirHanIsoInit;
          nextValues.TGL_AKHIR_HAN = akhirHanIsoInit;
          nextValues.LAMA_PENAHANAN = detStageTpl.lamaText;
          nextValues.MASA_PENAHANAN = detStageTpl.lamaText;

          const curTempatHan = String(nextValues.TEMPAT_PENAHANAN || nextValues.TEMPAT_HAN || '').trim();
          const isPlaceholderRutan = !curTempatHan || /^(\.{2,}|\u2026+|-)$/.test(curTempatHan) || /rumah tahanan Negara \.{2,}/i.test(curTempatHan);
          const finalTempatHan = isPlaceholderRutan ? 'Rumah Tahanan Negara Polres Kolaka Timur' : curTempatHan;
          nextValues.TEMPAT_PENAHANAN = finalTempatHan;
          nextValues.TEMPAT_HAN = finalTempatHan;

          if (isNewTplState || !toIsoDateString(nextValues.TANGGAL_BA_HAN_DATE)) {
            nextValues.TANGGAL_BA_HAN_DATE = finalIsoDate;
          }
          if (isNewTplState || !nextValues.JAM_BA_HAN_TIME) {
            nextValues.JAM_BA_HAN_TIME = '09:00';
          }
          if (isNewTplState || !toIsoDateString(nextValues.TANGGAL_PELAKSANAAN_HAN)) {
            nextValues.TANGGAL_PELAKSANAAN_HAN = mulaiHanIsoInit;
          }
          if (isNewTplState || !nextValues.JAM_PELAKSANAAN_HAN_TIME) {
            nextValues.JAM_PELAKSANAAN_HAN_TIME = '08:30';
          }
        }

        const isSpglTpl =
          canonicalCode.startsWith('SPGL_') ||
          rawUpperCode.startsWith('SPGL_') ||
          rawUpperCode.includes('PANGGIL');
        if (isSpglTpl) {
          const defaultTglPglIso = addDaysToIsoDate(finalIsoDate, 3) || finalIsoDate;
          if (isNewTplState || !toIsoDateString(nextValues.TANGGAL_PANGGILAN_ISO)) {
            nextValues.TANGGAL_PANGGILAN_ISO = defaultTglPglIso;
          }
          const activeTglPglIso = toIsoDateString(nextValues.TANGGAL_PANGGILAN_ISO) || defaultTglPglIso;
          const parsedPglInit = parseDateParts(activeTglPglIso);
          nextValues.HARI_PANGGILAN = parsedPglInit.hari || '';
          nextValues.TANGGAL_PANGGILAN = activeTglPglIso ? formatTanggalIndonesia(activeTglPglIso) : '';
          nextValues.TGL_PANGGILAN = nextValues.TANGGAL_PANGGILAN;

          if (isNewTplState || !nextValues.JAM_PANGGILAN_TIME) {
            nextValues.JAM_PANGGILAN_TIME = '09:00';
          }
          const formattedJamPglInit = formatJamPolri(nextValues.JAM_PANGGILAN_TIME || '09:00') || '09.00';
          nextValues.JAM_PANGGILAN = `${formattedJamPglInit} WITA`;

          const curTempatPgl = String(nextValues.TEMPAT_PANGGILAN || '').trim();
          const isOldOrPlaceholderTempatPgl =
            !curTempatPgl ||
            /^(\.{2,}|\u2026+|-)$/.test(curTempatPgl) ||
            curTempatPgl.toLowerCase() === 'ruang pemeriksaan sat reskrim polres kolaka timur';
          if (isOldOrPlaceholderTempatPgl) {
            nextValues.TEMPAT_PANGGILAN = 'Ruang Unit Idik Satreskrim';
          }

          if (isNewTplState || !nextValues.MENEMUI_SIAPA || /^(\.{2,}|\u2026+|-)$/.test(String(nextValues.MENEMUI_SIAPA).trim())) {
            const caseLeadName = String(currentCase?.penyidik_1_nama || currentCase?.penyidik_nama || '').trim().toLowerCase();
            const caseLeadNrp = String(currentCase?.penyidik_1_nrp || currentCase?.penyidik_nrp || '').trim();
            const defaultInv =
              directoryInvestigatorsList.find(inv => (caseLeadNrp && inv.nrp === caseLeadNrp) || (caseLeadName && inv.nama.toLowerCase() === caseLeadName)) ||
              directoryInvestigatorsList[0] ||
              null;
            if (defaultInv) {
              const autoJabPemanggil = resolveJabatanPenyidikByPangkat(defaultInv.pangkatSingkat || defaultInv.pangkat, defaultInv.jabatan);
              nextValues.SELECTED_PEMANGGIL_ID = defaultInv.id;
              nextValues.MENEMUI_SIAPA = defaultInv.fullLabel;
              nextValues.JABATAN_PEMANGGIL = autoJabPemanggil;
              nextValues.JABATAN_PEMANGGIL_UPPER = autoJabPemanggil.toUpperCase();
              nextValues.MENEMUI_JABATAN = autoJabPemanggil;
              nextValues.NO_HP = defaultInv.phone || '';
              nextValues.no_hp = defaultInv.phone || '';
              nextValues.NO_HP_PENYIDIK = defaultInv.phone || '';
              nextValues.HP_PENYIDIK = defaultInv.phone || '';
              nextValues.TELEPON_PENYIDIK = defaultInv.phone || '';
            }
          }

          // Resolusi otomatis rujukan Panggilan Ke-1 saat membuka template Surat Panggilan (khususnya SPGL_SAKSI_2 & SPGL_TSK_2)
          const isSpglSaksiInit = canonicalCode.startsWith('SPGL_SAKSI') || rawUpperCode.includes('SAKSI');
          const initTargetSubj =
            (Array.isArray(nextValues.__SELECTED_SUBJECTS__) && nextValues.__SELECTED_SUBJECTS__[0]) ||
            (isSpglSaksiInit ? allCaseSubjects.saksi[0] : (activeSuspect || caseSuspects[0] || allCaseSubjects.tersangka[0])) ||
            null;
          const resolvedCall1Init = resolveFirstSummonsDocForSubject(
            activeCaseDocs,
            isSpglSaksiInit ? 'SAKSI' : 'TSK',
            initTargetSubj
          );
          if (resolvedCall1Init.found && resolvedCall1Init.docNo) {
            assignFirstSummonsReferenceTags(
              nextValues,
              isSpglSaksiInit ? 'SAKSI' : 'TSK',
              resolvedCall1Init.docNo,
              resolvedCall1Init.formattedDocDate,
              resolvedCall1Init.rawDocDate,
              true
            );
          }
        }

        // Inisialisasi state bersih & bebas bocor untuk Modul Penyitaan S-17 (S-17.2, S-17.1, S-17.3)
        const penyitaanTplInitCfg = getPenyitaanS17Config(
          rawUpperCode || canonicalCode,
          currentTemplate.title || currentTemplate.name || ''
        );
        if (penyitaanTplInitCfg.isPenyitaanS17Doc) {
          const defaultOfficer =
            directoryInvestigatorsList.find(
              (inv) =>
                (currentCase?.penyidik_1_nrp && inv.nrp && String(inv.nrp) === String(currentCase.penyidik_1_nrp)) ||
                (currentCase?.penyidik_1_nama && inv.nama && inv.nama.toLowerCase() === String(currentCase.penyidik_1_nama).trim().toLowerCase())
            ) ||
            directoryInvestigatorsList[0] ||
            null;
          if (!String(nextValues.PENYIDIK_PENANGAN_NAMA || '').trim() && defaultOfficer?.nama) {
            nextValues.PENYIDIK_PENANGAN_ID = String(defaultOfficer.id || '');
            nextValues.PENYIDIK_PENANGAN_NAMA = defaultOfficer.nama;
            nextValues.PENYIDIK_PENANGAN_PANGKAT = defaultOfficer.pangkatSingkat || defaultOfficer.pangkat || '';
            nextValues.PENYIDIK_PENANGAN_NRP = defaultOfficer.nrp || '';
            nextValues.PENYIDIK_PENANGAN_JABATAN = resolveJabatanPenyidikByPangkat(
              defaultOfficer.pangkatSingkat || defaultOfficer.pangkat,
              defaultOfficer.jabatan
            );
          }
          if (!String(nextValues.PENYIDIK_PENANGAN_NO_HP || '').trim() && defaultOfficer?.phone) {
            nextValues.PENYIDIK_PENANGAN_NO_HP = defaultOfficer.phone;
          }
          if (penyitaanTplInitCfg.isBaPenyitaan && isNewTplState) {
            delete nextValues.SOURCE_BA_SITA_ID;
            delete nextValues.SELECTED_BA_SITA_IDS;
            nextValues.TANGGAL_SITA_ISO = finalIsoDate;
            nextValues.JAM_BA_SITA = nextValues.JAM_BA_SITA || '10.00';
            nextValues.TEMPAT_SURAT = currentCase?.sprin_loc || 'Tirawuta';
            nextValues.LOKASI_SITA = currentCase?.locus || '';
            nextValues.PERAN_PIHAK_SITA = 'Saksi';
            nextValues.NAMA_PIHAK_SITA = '';
            nextValues.NIK_PIHAK_SITA = '';
            nextValues.JK_PIHAK_SITA = 'Laki-laki';
            nextValues.TTL_PIHAK_SITA = '';
            nextValues.PEKERJAAN_PIHAK_SITA = '';
            nextValues.KEWARGANEGARAAN_PIHAK_SITA = 'Indonesia';
            nextValues.PENDIDIKAN_PIHAK_SITA = '';
            nextValues.AGAMA_PIHAK_SITA = 'Islam';
            nextValues.ALAMAT_PIHAK_SITA = '';
            nextValues.BARANG_BUKTI_SITA = [''];
            nextValues.SAKSI_1_TIPE = 'polri';
            nextValues.SAKSI_1_PERSONEL_ID = '';
            nextValues.NAMA_SAKSI_1 = '';
            nextValues.PEKERJAAN_SAKSI_1 = 'Polri';
            nextValues.ALAMAT_SAKSI_1 = 'Aspolres Kolaka Timur';
            nextValues.SAKSI_2_TIPE = 'polri';
            nextValues.SAKSI_2_PERSONEL_ID = '';
            nextValues.NAMA_SAKSI_2 = '';
            nextValues.PEKERJAAN_SAKSI_2 = 'Polri';
            nextValues.ALAMAT_SAKSI_2 = 'Aspolres Kolaka Timur';
          } else if (penyitaanTplInitCfg.isStp && isNewTplState) {
            delete nextValues.SELECTED_BA_SITA_IDS;
            delete nextValues.SOURCE_BA_SITA_ID;
            nextValues.TEMPAT_SURAT = nextValues.TEMPAT_SURAT || currentCase?.sprin_loc || 'Tirawuta';
          } else if (penyitaanTplInitCfg.isPersetujuanKpn && isNewTplState) {
            delete nextValues.SOURCE_BA_SITA_ID;
            delete nextValues.SELECTED_BA_SITA_IDS;
            nextValues.TANGGAL_RESUME = finalIsoDate;
            const curTjSitaKpn = String(nextValues.TUJUAN_SURAT || '').trim();
            if (!curTjSitaKpn || /^(\.{2,}|\u2026+|-)$/.test(curTjSitaKpn)) {
              nextValues.TUJUAN_SURAT = 'KETUA PENGADILAN NEGERI KOLAKA';
              nextValues.tujuan_surat = 'KETUA PENGADILAN NEGERI KOLAKA';
            }
            const curAlSitaKpn = String(nextValues.ALAMAT_TUJUAN || '').trim();
            if (!curAlSitaKpn || /^(\.{2,}|\u2026+|-|tempat)$/i.test(curAlSitaKpn)) {
              nextValues.ALAMAT_TUJUAN = 'Kolaka';
              nextValues.alamat_tujuan = 'Kolaka';
            }
          }
        }

        // Reset terkontrol NOMOR_SURAT saat template/perkara berganti,
        // atau perbarui jika arsip resmi baru dimuat & input saat ini masih kosong/placeholder.
        const isNoNumInit = isBaHakNoNumInit || isPenyitaanNoNumInit;
        if (
          isNoNumInit ||
          isNewTplState ||
          (!isValidOfficialDocNumber(prev.NOMOR_SURAT) && isValidOfficialDocNumber(targetNumber))
        ) {
          nextValues.NOMOR_SURAT = isNoNumInit ? '' : targetNumber;
          nextValues.nomor_surat = isNoNumInit ? '' : targetNumber;
          nextValues.DOC_NO = isNoNumInit ? '' : targetNumber;
          nextValues.doc_no = isNoNumInit ? '' : targetNumber;
          nextValues.NO_SURAT = isNoNumInit ? '' : targetNumber;
          nextValues.no_surat = isNoNumInit ? '' : targetNumber;
        }

        // Inisialisasi default field dinamis dari template jika belum terisi dari chainedCtx
        if (Array.isArray(currentTemplate.dynamic_fields)) {
          currentTemplate.dynamic_fields.forEach(f => {
            const k = f.field_key || f.key;
            if (k && !['NOMOR_SURAT', 'DOC_NO', 'NO_SURAT'].includes(k)) {
              if ((nextValues[k] === undefined || nextValues[k] === '') && f.default_value !== undefined && String(f.default_value).trim() !== '') {
                nextValues[k] = f.field_type === 'date' ? toIsoDateString(f.default_value) : f.default_value;
              } else if (f.field_type === 'date' && nextValues[k]) {
                const converted = toIsoDateString(nextValues[k]);
                if (converted) nextValues[k] = converted;
              }
            }
          });
        }

        return nextValues;
      });
    };

    // Tunggu arsip dokumen perkara aktif selesai dimuat sebelum memanggil buildUniversalCaseContext
    // agar tidak terjadi pemanggilan ganda saat inisialisasi awal.
    if (docsLoadedCaseIdRef.current !== String(currentCase.id).trim()) {
      applyChainedToForm({});
      return;
    }

    // Jika cache untuk (caseId + activeCaseDocsSignature) sudah tersedia, gunakan langsung tanpa query ulang
    if (chainedContextCacheRef.current.key === cacheKey && chainedContextCacheRef.current.scalar) {
      applyChainedToForm(chainedContextCacheRef.current.scalar);
      return;
    }

    resolveChainedMindikContext(currentCase, {}, {
      archivedDocs: activeCaseDocs,
      suspectsList: caseSuspects,
      personnelList: personnel,
      forFormUi: true
    }).then((chainedCtx) => {
      if (isCancelled) return;
      const scalarChained = {};
      Object.keys(chainedCtx || {}).forEach(k => {
        const val = chainedCtx[k];
        if (typeof val === 'string' || typeof val === 'number') {
          scalarChained[k] = val;
        }
      });
      chainedContextCacheRef.current = { key: cacheKey, scalar: scalarChained };
      applyChainedToForm(scalarChained);
    }).catch((err) => {
      console.warn('[MindikGeneratorView] Gagal menyuntikkan chainedContext saat ganti template:', err);
    });

    return () => {
      isCancelled = true;
    };
  }, [currentTemplate?.id, currentTemplate?.code, currentCase?.id, activeCaseDocsSignature]);

  // Sinkronisasi No. Urut & Subjek Hukum Kontekstual saat template aktif berubah
  const activeCanonicalCode = useMemo(() => {
    if (!currentTemplate) return toCanonicalMindikCode(selectedTemplateCode);
    return toCanonicalMindikCode(
      currentTemplate.code || currentTemplate.template_code || selectedTemplateCode,
      currentTemplate.title || currentTemplate.name || ''
    );
  }, [currentTemplate, selectedTemplateCode]);

  const s383ContextRef = useRef(null);
  const s383WitnessIdRef = useRef('');
  const s383RoleSavedWitnessIdRef = useRef('');
  const baHakRoleRef = useRef('Saksi');

  const baHakIsNoNumber = isBaHakNoNumberCode(activeCanonicalCode);
  const penyitaanIsNoNumber = isPenyitaanNoNumberCode(activeCanonicalCode);
  const isDocNoNumber = baHakIsNoNumber || penyitaanIsNoNumber;
  const activePenyitaanCfg = useMemo(
    () => getPenyitaanS17Config(currentTemplate?.code || currentTemplate?.template_code || activeCanonicalCode, currentTemplate?.title || currentTemplate?.name || ''),
    [currentTemplate, activeCanonicalCode]
  );
  const activeTahap8Cfg = useMemo(
    () => getTahap8Config(currentTemplate?.code || currentTemplate?.template_code || activeCanonicalCode, currentTemplate?.title || currentTemplate?.name || ''),
    [currentTemplate, activeCanonicalCode]
  );
  const penyitaanValidationMessage = useMemo(() => {
    if (!activePenyitaanCfg.isPenyitaanS17Doc) return '';
    if (activePenyitaanCfg.isBaPenyitaan) {
      if (!String(formValues.NAMA_PIHAK_SITA || '').trim()) {
        return 'Nama Pihak yang Menguasai belum diisi.';
      }
      const rawBb = formValues.BARANG_BUKTI_SITA;
      const items = Array.isArray(rawBb)
        ? rawBb.map((x) => stripLeadingEvidenceNumber(typeof x === 'object' ? (x?.URAIAN_BARANG || x?.uraian || '') : x)).filter(Boolean)
        : (typeof rawBb === 'string' ? rawBb.split(/\r?\n/).map(stripLeadingEvidenceNumber).filter(Boolean) : []);
      if (items.length === 0) {
        return 'Minimal 1 barang bukti harus diisi.';
      }
      if (!String(formValues.NAMA_SAKSI_1 || '').trim() || !String(formValues.NAMA_SAKSI_2 || '').trim()) {
        return 'Saksi 1 & Saksi 2 wajib diisi.';
      }
    }
    if (activePenyitaanCfg.isStp) {
      const baListNow = extractCaseBaSitaList(activeCaseDocs, currentCase);
      if (baListNow.length === 0) {
        return 'Buat dan simpan minimal 1 arsip BA Penyitaan (S-17.2) terlebih dahulu sebelum membuat STP (S-17.1).';
      }
    }
    if (activePenyitaanCfg.isPersetujuanKpn) {
      const selIds = Array.isArray(formValues.SELECTED_BA_SITA_IDS) ? formValues.SELECTED_BA_SITA_IDS : [];
      const baListNow = extractCaseBaSitaList(activeCaseDocs, currentCase);
      if (baListNow.length === 0) {
        return 'Belum ada arsip BA Penyitaan (S-17.2). Buat minimal 1 BA Penyitaan terlebih dahulu.';
      }
      const validMatched = baListNow.filter((b) => selIds.includes(b.ba_sita_id) || (b.doc_id && selIds.includes(b.doc_id)));
      if (validMatched.length === 0) {
        return 'Pilih minimal 1 arsip BA Penyitaan.';
      }
    }
    return '';
  }, [
    activePenyitaanCfg,
    formValues.NAMA_PIHAK_SITA,
    formValues.BARANG_BUKTI_SITA,
    formValues.NAMA_SAKSI_1,
    formValues.NAMA_SAKSI_2,
    formValues.SELECTED_BA_SITA_IDS,
    activeCaseDocs,
    currentCase
  ]);
  const s383IsWitnessFlow = isBaHakSubjectFlowCode(activeCanonicalCode);
  const s383IsWomen = isBaHakAdditionalCode(activeCanonicalCode);
  const baHakActiveRole = getDefaultRoleForBaHakCode(activeCanonicalCode) || baHakSelectedRole || 'Saksi';

  const baHakActivePool = useMemo(() => {
    if (baHakActiveRole === 'Saksi') {
      return s383StoredWitnesses.filter((w) => findVerifiedWitness(s383StoredWitnesses, w.id));
    }
    if (baHakActiveRole === 'Tersangka') {
      return baHakStoredSuspects;
    }
    return baHakStoredVictims;
  }, [baHakActiveRole, s383StoredWitnesses, baHakStoredSuspects, baHakStoredVictims]);

  const s383Witness = s383WitnessCaseId === currentCase?.id
    ? findVerifiedBaHakSubject(baHakActivePool, s383WitnessId, baHakActiveRole)
    : null;
  const baHakApplicableDocs = useMemo(
    () => (s383Witness ? getApplicableRightsDocsForSubject(s383Witness, baHakActiveRole) : []),
    [s383Witness, baHakActiveRole]
  );
  const s383CaseForRender = useMemo(
    () => (s383IsWitnessFlow
      ? buildS383IsolatedCaseForRender(currentCase, {
        keepSuspect: activeCanonicalCode === BA_HAK_TERSANGKA_CODE ? s383Witness : null
      })
      : currentCase),
    [s383IsWitnessFlow, currentCase, activeCanonicalCode, s383Witness]
  );

  s383WitnessIdRef.current = s383WitnessId;
  s383RoleSavedWitnessIdRef.current = s383RoleSavedWitnessId;
  baHakRoleRef.current = baHakActiveRole;
  s383ContextRef.current = {
    caseId: currentCase?.id || '',
    templateCode: activeCanonicalCode,
    role: baHakActiveRole,
    witnessId: s383Witness?.id || '',
    formWitnessId: formValues.__BA_HAK_SUBJECT_ID__ || formValues.__S383_WITNESS_ID__ || '',
    identitySignature: s383Witness ? JSON.stringify({
      role: baHakActiveRole,
      status: formValues.STATUS_PIHAK_HAK,
      values: Object.keys({
        ...buildPerson11Tags(s383Witness, 'SAKSI'),
        ...buildPerson11Tags(s383Witness, 'KORBAN'),
        ...buildPerson11Tags(s383Witness, 'PIHAK')
      }).map((key) => formValues[key] ?? '')
    }) : ''
  };

  useEffect(() => {
    let active = true;
    const caseId = currentCase?.id;
    setS383StoredWitnesses([]);
    setBaHakStoredSuspects([]);
    setBaHakStoredVictims([]);
    setS383WitnessId('');
    setS383WitnessCaseId('');
    setS383RoleSavedWitnessId('');
    setS383AutoHandoffNotice('');
    if (!caseId) return () => { active = false; };
    (async () => {
      try {
        const { data, error } = await supabase.from('cases').select('id,references').eq('id', caseId).maybeSingle();
        if (active && !error && data && String(data.id) === String(caseId)) {
          const refs = data.references && typeof data.references === 'object' ? data.references : {};
          setS383StoredWitnesses(Array.isArray(refs.saksi_list) ? refs.saksi_list : []);
          const victimsPool = Array.isArray(refs.victims) && refs.victims.length > 0
            ? refs.victims
            : (Array.isArray(refs.pelapor_list) ? refs.pelapor_list : []);
          setBaHakStoredVictims(victimsPool);
          let suspectsPool = Array.isArray(refs.tersangka_list) ? refs.tersangka_list : [];
          if (suspectsPool.length === 0) {
            const suspRes = await supabase.from('case_suspects').select('*').eq('case_id', caseId);
            if (!suspRes.error && Array.isArray(suspRes.data)) {
              suspectsPool = suspRes.data.filter((row) => !row.status || row.status === 'tersangka');
            }
          }
          if (active) {
            setBaHakStoredSuspects(suspectsPool);
            setS383WitnessCaseId(caseId);
          }
        }
      } catch { /* An empty selection keeps the action blocked. */ }
    })();
    return () => { active = false; };
  }, [currentCase?.id]);

  const applyS383WitnessToForm = (subject, targetCode, roleOverride = '') => {
    const effRole = roleOverride || getDefaultRoleForBaHakCode(targetCode) || baHakRoleRef.current || 'Saksi';
    setFormValues((previous) => {
      const next = buildBaHakSubjectFormState({
        previousValues: previous,
        subject,
        role: effRole,
        caseId: currentCase?.id || '',
        templateCode: targetCode,
        buildPerson11TagsFn: buildPerson11Tags,
        storage: typeof window !== 'undefined' ? window.localStorage : null
      });
      const fallbackDate = toIsoDateString(next.TANGGAL_SURAT || previous.TANGGAL_SURAT) || new Date().toISOString().split('T')[0];
      const effDate = toIsoDateString(next.TANGGAL_BA_HAK_DATE) || fallbackDate;
      const effTime = String(next.JAM_BA_HAK_TIME || '').trim() || '10:00';
      next.TANGGAL_BA_HAK_DATE = effDate;
      next.JAM_BA_HAK_TIME = effTime;
      Object.assign(next, buildWaktuBATags(effDate, effTime, 'BA_HAK', fallbackDate));
      return next;
    });
  };

  useEffect(() => {
    if (!s383IsWitnessFlow || !currentCase?.id || s383WitnessCaseId !== currentCase.id) return;
    let active = true;
    const caseId = currentCase.id;
    const targetCode = activeCanonicalCode;
    const forcedRole = getDefaultRoleForBaHakCode(targetCode);
    const effRole = forcedRole || baHakRoleRef.current || 'Saksi';
    if (forcedRole && baHakSelectedRole !== forcedRole) {
      setBaHakSelectedRole(forcedRole);
    }
    const rolePool = effRole === 'Saksi'
      ? s383StoredWitnesses.filter((w) => findVerifiedWitness(s383StoredWitnesses, w.id))
      : (effRole === 'Tersangka' ? baHakStoredSuspects : baHakStoredVictims);
    const candidateId = s383WitnessIdRef.current || s383RoleSavedWitnessIdRef.current;
    const candidate = findVerifiedBaHakSubject(rolePool, candidateId, effRole);

    if (!candidate) {
      setS383AutoHandoffNotice('');
      setS383WitnessId('');
      applyS383WitnessToForm(null, targetCode, effRole);
      return () => { active = false; };
    }

    if (isBaHakRoleCode(targetCode)) {
      setS383AutoHandoffNotice('');
      setS383WitnessId(String(candidate.id));
      applyS383WitnessToForm(candidate, targetCode, effRole);
      return () => { active = false; };
    }

    (async () => {
      const isCurrent = () => active
        && s383ContextRef.current?.caseId === caseId
        && s383ContextRef.current?.templateCode === targetCode
        && s383ContextRef.current?.role === effRole;
      const verified = await verifySubjectRoleArchiveCurrent(supabase, caseId, candidate.id, effRole, isCurrent);
      if (!isCurrent()) return;
      const verifiedSubject = verified.subject || verified.witness;
      if (verified.ok && verifiedSubject) {
        setS383AutoHandoffNotice('');
        setS383WitnessId(String(verifiedSubject.id));
        applyS383WitnessToForm(verifiedSubject, targetCode, effRole);
      } else {
        setS383WitnessId('');
        setS383AutoHandoffNotice(verified.reason || `Buat dan simpan BA Hak ${effRole} terlebih dahulu.`);
        applyS383WitnessToForm(null, targetCode, effRole);
      }
    })();

    return () => { active = false; };
  }, [currentCase?.id, activeCanonicalCode, s383WitnessCaseId, s383StoredWitnesses, baHakStoredSuspects, baHakStoredVictims, s383IsWitnessFlow]);

  const selectS383Witness = (id, explicitRole = '') => {
    const effRole = explicitRole || baHakActiveRole || 'Saksi';
    const pool = effRole === 'Saksi'
      ? s383StoredWitnesses.filter((w) => findVerifiedWitness(s383StoredWitnesses, w.id))
      : (effRole === 'Tersangka' ? baHakStoredSuspects : baHakStoredVictims);
    const subject = findVerifiedBaHakSubject(pool, id, effRole);
    const nextId = subject?.id ? String(subject.id) : '';
    s383WitnessIdRef.current = nextId;
    setS383WitnessId(nextId);
    setS383AutoHandoffNotice('');
    setIsSaved(false);
    if (subject) {
      const targetCat = effRole === 'Saksi' ? 'SAKSI' : (effRole === 'Korban' ? 'PELAPOR' : 'TERSANGKA');
      const matchedSubj = allCaseSubjects.all.find((s) =>
        s && (
          (subject.id && s.id && String(s.id) === String(subject.id)) ||
          (s._category === targetCat && s.nama && subject.nama && s.nama.trim().toLowerCase() === subject.nama.trim().toLowerCase())
        )
      );
      if (matchedSubj?._uid) {
        setSelectedTargetSubjectKeys([matchedSubj._uid]);
      }
      if (effRole === 'Tersangka' && subject.id) {
        setSelectedSuspectId(String(subject.id));
      }
    }
    applyS383WitnessToForm(subject, activeCanonicalCode, effRole);
  };

  const handleBaHakRoleSwitch = (nextRole) => {
    if (nextRole === baHakActiveRole) return;
    baHakRoleRef.current = nextRole;
    setBaHakSelectedRole(nextRole);
    s383WitnessIdRef.current = '';
    setS383WitnessId('');
    setS383AutoHandoffNotice('');
    setIsSaved(false);
    applyS383WitnessToForm(null, activeCanonicalCode, nextRole);
  };

  const verifyS383FinalActionDetailed = async () => {
    const context = { ...s383ContextRef.current };
    const tapCheckNow = validateSuspectTapRules({
      template: currentTemplate,
      activeCase: currentCase,
      archivedDocs: activeCaseDocs,
      targetSuspects: targetSuspectsForTapGuard,
      enforceMissingTap: !unlockAllPrerequisites
    });
    if (tapCheckNow.blocked) {
      setFeedbackNotice({ type: 'error', message: tapCheckNow.message });
      return { ok: false, reason: tapCheckNow.message };
    }
    if (!isBaHakSubjectFlowCode(context.templateCode)) return { ok: true, reason: '' };
    const isCurrent = () => {
      const now = s383ContextRef.current;
      return now.caseId === context.caseId && now.templateCode === context.templateCode &&
        now.role === context.role &&
        now.witnessId === context.witnessId && now.formWitnessId === context.formWitnessId &&
        now.identitySignature === context.identitySignature;
    };
    const result = await verifyBaHakActionGuard({
      client: supabase,
      caseId: context.caseId,
      templateCode: context.templateCode,
      subjectId: context.witnessId,
      role: context.role,
      formValues,
      buildPerson11TagsFn: buildPerson11Tags,
      isCurrent
    });
    if (!result.ok) {
      setFeedbackNotice({ type: 'warning', message: result.reason });
    }
    return { ok: Boolean(result.ok), reason: result.reason || '' };
  };

  const verifyS383FinalAction = async () => {
    const res = await verifyS383FinalActionDetailed();
    return res.ok;
  };

  const currentSubjectMode = useMemo(() => {
    return getSubjectModeForTemplate(activeCanonicalCode, currentTemplate?.title || currentTemplate?.name || '');
  }, [activeCanonicalCode, currentTemplate]);

  const isTerlaporTemplateActive = useMemo(() => {
    const rawCode = String(currentTemplate?.code || currentTemplate?.template_code || selectedTemplateCode || '').toUpperCase();
    const rawTitle = String(currentTemplate?.title || currentTemplate?.name || '').toUpperCase();
    return (
      currentSubjectMode === 'terlapor' ||
      activeCanonicalCode === 'SPDP_TERLAPOR' ||
      rawCode.includes('TERLAPOR') ||
      rawTitle.includes('TERLAPOR')
    );
  }, [currentSubjectMode, activeCanonicalCode, currentTemplate, selectedTemplateCode]);

  const activeAutoSelectKey = `${currentCase?.id || ''}::${currentTemplate?.id || currentTemplate?.code || activeCanonicalCode}`;

  const isIndividualSuspectTemplateActive = useMemo(() => {
    const rawCode = String(currentTemplate?.code || currentTemplate?.template_code || selectedTemplateCode || '').toUpperCase().trim();
    const rawTitle = currentTemplate?.title || currentTemplate?.name || '';
    return isIndividualSuspectTemplate(rawCode || activeCanonicalCode, rawTitle);
  }, [currentTemplate, selectedTemplateCode, activeCanonicalCode]);

  const isCollectiveMultiSuspectTemplateActive = useMemo(() => {
    const rawCode = String(currentTemplate?.code || currentTemplate?.template_code || selectedTemplateCode || '').toUpperCase().trim();
    return (
      COLLECTIVE_MULTI_SUSPECT_TEMPLATES.has(activeCanonicalCode) ||
      COLLECTIVE_MULTI_SUSPECT_TEMPLATES.has(rawCode)
    );
  }, [currentTemplate, selectedTemplateCode, activeCanonicalCode]);

  const ROMAN_MONTH_PATTERN = /^(.*\/)([^/]+)(\/(?:XII|XI|IX|X|VIII|VII|VI|IV|V|III|II|I)(?:\/|$).*)$/i;

  const extractNoUrutFromDocNo = (docNo) => {
    const str = String(docNo || '').trim();
    if (!str) return '';
    const romanMatch = str.match(ROMAN_MONTH_PATTERN);
    if (romanMatch) {
      const seg = romanMatch[2].trim();
      if (/^(\.{3,}|\u2026+|\s*)$/.test(seg)) return '';
      if (/^\d+[A-Za-z0-9.-]*$/.test(seg)) return seg;
    }
    const shortSegMatch = str.match(/^(.*?\/)(\d{1,3}[A-Za-z]?)(\/.*)$/);
    if (shortSegMatch) {
      return shortSegMatch[2];
    }
    return '';
  };

  const replaceNoUrutInDocNo = (baseStr, nextSeq) => {
    const str = String(baseStr || '').trim();
    const seq = String(nextSeq || '').trim();
    if (!str) return seq;

    if (/\.{3,}|\u2026+/.test(str)) {
      return seq ? str.replace(/\.{3,}|\u2026+/, seq) : str;
    }
    if (/\/\s+\//.test(str)) {
      return seq ? str.replace(/\/\s+\//, `/${seq}/`) : str;
    }
    const romanMatch = str.match(ROMAN_MONTH_PATTERN);
    if (romanMatch) {
      return `${romanMatch[1]}${seq || '....'}${romanMatch[3]}`;
    }
    const shortSegMatch = str.match(/^(.*?\/)(\d{1,3}[A-Za-z]?)(\/.*)$/);
    if (shortSegMatch) {
      return `${shortSegMatch[1]}${seq || '....'}${shortSegMatch[3]}`;
    }
    return str;
  };

  // Pola default Nomor Surat untuk Smart Input "No. Urut"
  const activeNumberPattern = useMemo(() => {
    const preset = MINDIK_PRESETS[activeCanonicalCode] || [];
    const tplFields = Array.isArray(currentTemplate?.dynamic_fields) ? currentTemplate.dynamic_fields : [];
    const rawDefault =
      preset.find(f => f.tag === 'NOMOR_SURAT')?.default ||
      tplFields.find(f => (f.field_key || f.key || '').toUpperCase() === 'NOMOR_SURAT')?.default_value ||
      '';
    return buildDynamicDocNumberPattern(
      rawDefault,
      formValues.TANGGAL_SURAT,
      currentCase,
      activeCaseDocs
    );
  }, [activeCanonicalCode, currentTemplate, formValues.TANGGAL_SURAT, currentCase, activeCaseDocs]);

  const supportsNoUrutHelper = useMemo(() => {
    if (isDocNoNumber) return false;
    const currentNo = String(formValues.NOMOR_SURAT || '');
    return (
      /(\.{3,}|\u2026+|\/\s+\/)/.test(activeNumberPattern) ||
      /(\.{3,}|\u2026+|\/\s+\/)/.test(currentNo) ||
      ROMAN_MONTH_PATTERN.test(currentNo) ||
      /^(.*?\/)\d{1,3}[A-Za-z]?\/.*$/.test(currentNo)
    );
  }, [isDocNoNumber, activeNumberPattern, formValues.NOMOR_SURAT]);

  // Reset & sinkronkan No. Urut + filter kategori + auto-select subjek relevan saat template/perkara aktif berubah
  useEffect(() => {
    const isTplOrCaseChanged = prevAutoTemplateKeyRef.current !== activeAutoSelectKey;
    if (isTplOrCaseChanged) {
      prevAutoTemplateKeyRef.current = activeAutoSelectKey;
      lastAutoSelectTplKeyRef.current = '';
      setNoUrutInput(extractNoUrutFromDocNo(formValues.NOMOR_SURAT));
      setShowOptionalSubjectPicker(false);
      setIsEmergencySuspectUnlock(false);
      if (isTerlaporTemplateActive || currentSubjectMode === 'terlapor_to_tersangka') {
        setSelectedSubjectCategory('TERLAPOR');
      } else if (currentSubjectMode === 'tersangka') {
        setSelectedSubjectCategory('TERSANGKA');
      } else if (currentSubjectMode === 'saksi') {
        setSelectedSubjectCategory('SAKSI');
      } else if (currentSubjectMode === 'pelapor_korban') {
        setSelectedSubjectCategory('PELAPOR');
      } else {
        setSelectedSubjectCategory('ALL');
      }
    }

    if (!currentCase || !currentTemplate) return;
    if (s383IsWitnessFlow) return;

    const rawTplCodeForLock = String(currentTemplate?.code || currentTemplate?.template_code || activeCanonicalCode || '').toUpperCase().trim();
    const rawTplTitleForLock = currentTemplate?.title || currentTemplate?.name || '';

    // Cek apakah subjek yang sedang terpilih baru saja terkunci (mis. setelah Simpan ke Arsip)
    const currentlySelectedSubjs = allCaseSubjects.all.filter(s => selectedTargetSubjectKeys.includes(s._uid));
    const isCurrentSelectionLocked =
      isIndividualSuspectTemplateActive &&
      !isEmergencySuspectUnlock &&
      currentlySelectedSubjs.length > 0 &&
      currentlySelectedSubjs.every((subj) =>
        Boolean(getIssuedDocumentForSuspect(activeCaseDocs, rawTplCodeForLock || activeCanonicalCode, subj, rawTplTitleForLock, currentCase))
      );

    const shouldAutoSelect =
      isCurrentSelectionLocked ||
      (lastAutoSelectTplKeyRef.current !== activeAutoSelectKey &&
        (isTplOrCaseChanged || selectedTargetSubjectKeys.length === 0));

    if (!shouldAutoSelect) return;

    let poolTargets = [];
    if (isTerlaporTemplateActive || currentSubjectMode === 'terlapor') {
      poolTargets = allCaseSubjects.terlapor.length > 0 ? allCaseSubjects.terlapor : allCaseSubjects.tersangka;
    } else if (currentSubjectMode === 'terlapor_to_tersangka') {
      // Untuk TAP_TSK, utamakan Terlapor yang belum ditetapkan, lalu Tersangka yang belum punya arsip TAP_TSK
      poolTargets = [...allCaseSubjects.terlapor, ...allCaseSubjects.tersangka];
    } else if (currentSubjectMode === 'tersangka') {
      poolTargets = allCaseSubjects.tersangka.length > 0 ? allCaseSubjects.tersangka : allCaseSubjects.terlapor;
    } else if (currentSubjectMode === 'saksi') {
      poolTargets = allCaseSubjects.saksi;
    } else if (currentSubjectMode === 'pelapor_korban') {
      poolTargets = allCaseSubjects.pelapor;
    }

    if (poolTargets.length > 0) {
      const tplText = `${currentTemplate?.code || currentTemplate?.template_code || ''} ${currentTemplate?.title || currentTemplate?.name || ''}`;
      const isMultiSubjectTpl =
        isCollectiveMultiSuspectTemplateActive ||
        /MORE_1|LEBIH_1|LEBIH_DARI_1|KOLEKTIF/i.test(tplText);

      let chosenTargets = [];
      if (isIndividualSuspectTemplateActive && !isEmergencySuspectUnlock) {
        const unlockedPool = poolTargets.filter(
          (subj) => !getIssuedDocumentForSuspect(activeCaseDocs, rawTplCodeForLock || activeCanonicalCode, subj, rawTplTitleForLock, currentCase)
        );
        chosenTargets = unlockedPool.slice(0, 1);
      } else {
        chosenTargets = isMultiSubjectTpl ? poolTargets : poolTargets.slice(0, 1);
      }

      lastAutoSelectTplKeyRef.current = activeAutoSelectKey;
      if (chosenTargets.length > 0) {
        setSelectedTargetSubjectKeys(chosenTargets.map(s => s._uid));
        applyUniversalSelectedSubjects(chosenTargets);
        const defaultNoPatternRaw =
          (MINDIK_PRESETS[activeCanonicalCode] || []).find(f => f.tag === 'NOMOR_SURAT')?.default ||
          '';
        const defaultNoPattern = buildDynamicDocNumberPattern(
          defaultNoPatternRaw,
          formValues.TANGGAL_SURAT,
          currentCase,
          activeCaseDocs
        );
        if (isCurrentSelectionLocked && defaultNoPattern) {
          handleInputChange('NOMOR_SURAT', defaultNoPattern);
        }
      } else {
        setSelectedTargetSubjectKeys(['__NONE__']);
        applyUniversalSelectedSubjects([]);
      }
    } else if (isTplOrCaseChanged && selectedTargetSubjectKeys.length > 0) {
      setSelectedTargetSubjectKeys([]);
      applyUniversalSelectedSubjects([]);
    }
  }, [
    activeAutoSelectKey,
    currentCase,
    currentTemplate,
    currentSubjectMode,
    isTerlaporTemplateActive,
    isIndividualSuspectTemplateActive,
    isCollectiveMultiSuspectTemplateActive,
    isEmergencySuspectUnlock,
    allCaseSubjects,
    activeCaseDocs,
    selectedTargetSubjectKeys.length
  ]);

  // Sinkronkan No. Urut saat NOMOR_SURAT berubah dari load arsip / ganti template
  useEffect(() => {
    const extracted = extractNoUrutFromDocNo(formValues.NOMOR_SURAT);
    setNoUrutInput((prev) => (prev === extracted ? prev : extracted));
  }, [formValues.NOMOR_SURAT]);

  // Sisipkan No. Urut secara real-time menggantikan placeholder '....' atau segmen nomor urut eksisting di Nomor Surat
  const handleNoUrutChange = (rawSeq) => {
    setNoUrutInput(rawSeq);
    const currentNo = String(formValues.NOMOR_SURAT || '').trim();
    const baseStr = currentNo || activeNumberPattern;
    if (!baseStr) return;

    const cleanTrimmed = String(rawSeq || '').trim();
    if (!cleanTrimmed && /(\.{3,}|\u2026+|\/\s+\/)/.test(activeNumberPattern) && currentNo === replaceNoUrutInDocNo(activeNumberPattern, noUrutInput)) {
      handleInputChange('NOMOR_SURAT', activeNumberPattern, { skipNoUrutSync: true });
      return;
    }

    const updated = replaceNoUrutInDocNo(baseStr, cleanTrimmed);
    handleInputChange('NOMOR_SURAT', updated, { skipNoUrutSync: true });
  };

  // Listener tombol Esc untuk menutup modal preview & modal info
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (isPreviewModalOpen) setIsPreviewModalOpen(false);
        if (isCaseDetailModalOpen) setIsCaseDetailModalOpen(false);
        if (isTeamModalOpen) setIsTeamModalOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isPreviewModalOpen, isCaseDetailModalOpen, isTeamModalOpen]);

  // Subjek target efektif untuk evaluasi guard TAP_TSK per-tersangka
  const targetSuspectsForTapGuard = useMemo(() => {
    if (s383IsWitnessFlow) {
      return baHakActiveRole === 'Tersangka' && s383Witness ? [s383Witness] : [];
    }
    if (selectedTargetSubjects.length > 0) {
      return selectedTargetSubjects;
    }
    if (activeSuspect) {
      return [activeSuspect];
    }
    if (isIndividualSuspectTemplateActive) {
      return [];
    }
    return allCaseSubjects.tersangka.length > 0 ? allCaseSubjects.tersangka : (caseSuspects || []);
  }, [
    s383IsWitnessFlow,
    baHakActiveRole,
    s383Witness,
    selectedTargetSubjects,
    activeSuspect,
    isIndividualSuspectTemplateActive,
    allCaseSubjects.tersangka,
    caseSuspects
  ]);

  // Evaluasi Rantai Formil KUHAP untuk Template Aktif (termasuk kepemilikan TAP_TSK per-tersangka)
  const activeChainStatus = useMemo(() => {
    if (!currentTemplate || !currentCase) {
      return { allowed: false, unlocked: false, reason: 'Pilih template dokumen terlebih dahulu.', isLocked: true };
    }
    const tplCode = currentTemplate.code || currentTemplate.template_code || '';
    const res = checkPrerequisite(tplCode, selectedCase, activeCaseDocs);
    const sanitizedReason = String(res?.reason || '')
      .replace(/nomor surat sah/gi, 'nomor surat resmi')
      .replace(/menerbitkan/gi, 'membuat');
    if (unlockAllPrerequisites) {
      return {
        ...res,
        reason: sanitizedReason,
        allowed: true,
        unlocked: true,
        isLocked: false
      };
    }
    if (res?.allowed && targetSuspectsForTapGuard.length > 0) {
      const perSuspectTapGate = validateSuspectTapRules({
        template: currentTemplate,
        activeCase: currentCase,
        archivedDocs: activeCaseDocs,
        targetSuspects: targetSuspectsForTapGuard,
        enforceMissingTap: true
      });
      if (perSuspectTapGate.blocked && perSuspectTapGate.reasonCode === 'MISSING_SUSPECT_TAP_TSK') {
        return {
          ...res,
          allowed: false,
          unlocked: false,
          isLocked: true,
          badge: 'Menunggu S.Tap.Tsk',
          reason: perSuspectTapGate.message
        };
      }
    }
    return {
      ...res,
      reason: sanitizedReason
    };
  }, [currentTemplate, currentCase, selectedCase, activeCaseDocs, unlockAllPrerequisites, targetSuspectsForTapGuard]);

  // Handle Input Perubahan Field Form
  const handleInputChange = (key, value, opts = {}) => {
    setFormValues(prev => {
      const next = {
        ...prev,
        [key]: value
      };
      if (key === 'NOMOR_SURAT') {
        next.nomor_surat = value;
        next.DOC_NO = value;
        next.doc_no = value;
        next.NO_SURAT = value;
        next.no_surat = value;
      }
      if (['TANGGAL_SURAT', 'DOC_DATE', 'TGL_SURAT', 'tanggal_surat', 'doc_date', 'tgl_surat'].includes(key)) {
        const syncedDate = toIsoDateString(value) || value || '';
        const prevDate = prev.TANGGAL_SURAT;
        next.TANGGAL_SURAT = syncedDate;
        next.tanggal_surat = syncedDate;
        next.DOC_DATE = syncedDate;
        next.doc_date = syncedDate;
        next.TGL_SURAT = syncedDate;
        next.tgl_surat = syncedDate;
        delete next.TANGGAL_SURAT_HEADER;
        delete next.tanggal_surat_header;
        delete next.TANGGAL_NASKAH;
        delete next.tanggal_naskah;
        delete next.TANGGAL_DOKUMEN;
        delete next.tanggal_dokumen;

        const rawCodeNow = (currentTemplate?.code || currentTemplate?.template_code || '').toUpperCase().trim();
        const isSprinKapNow =
          activeCanonicalCode === 'SPRIN_KAP' ||
          activeCanonicalCode === 'SPRIN_KAP_DAN_BA' ||
          rawCodeNow === 'SPRIN_KAP' ||
          rawCodeNow === 'SPRIN_KAP_DAN_BA';
        const isBaKapNow = isSprinKapNow || activeCanonicalCode === 'BA_KAP' || rawCodeNow === 'BA_KAP';

        if (isSprinKapNow && syncedDate) {
          const autoMasaIso = addDaysToIsoDate(syncedDate, 1) || syncedDate;
          next.MASA_BERLAKU = autoMasaIso;
          next.masa_berlaku = autoMasaIso;
          next.MASA_BERLAKU_KAP = autoMasaIso;
          next.SPRIN_MASA_BERLAKU = autoMasaIso;
          next.SPRIN_MASA_BERLAKU_KAP = autoMasaIso;
          next.TANGGAL_BERLAKU = autoMasaIso;
        }
        if (isBaKapNow && syncedDate) {
          if (!next.TANGGAL_BA_KAP || next.TANGGAL_BA_KAP === prevDate) {
            next.TANGGAL_BA_KAP = syncedDate;
          }
          if (!next.TANGGAL_PENANGKAPAN || next.TANGGAL_PENANGKAPAN === prevDate) {
            next.TANGGAL_PENANGKAPAN = syncedDate;
          }
        }

        const detStageNow = getDetentionStageConfig(
          rawCodeNow || activeCanonicalCode,
          currentTemplate?.title || currentTemplate?.name || ''
        );
        if (detStageNow.isDetentionDoc && syncedDate) {
          if (!next.TANGGAL_BA_HAN_DATE || next.TANGGAL_BA_HAN_DATE === prevDate) {
            next.TANGGAL_BA_HAN_DATE = syncedDate;
          }
          // Untuk SP.Han (Tahap 1), jika Mulai Ditahan masih mengikuti Tanggal Surat sebelumnya, geser otomatis bersama Akhir Ditahan (20 hari inklusif)
          if (detStageNow.stage === 'SP_HAN' && (!next.MULAI_DITAHAN || next.MULAI_DITAHAN === prevDate)) {
            const nextAkhir = addDaysToIsoDate(syncedDate, detStageNow.durationDays - 1) || syncedDate;
            next.MULAI_DITAHAN = syncedDate;
            next.TANGGAL_MULAI_DITAHAN = syncedDate;
            next.TANGGAL_MULAI_HAN = syncedDate;
            next.TGL_MULAI_HAN = syncedDate;
            next.AKHIR_DITAHAN = nextAkhir;
            next.TANGGAL_AKHIR_DITAHAN = nextAkhir;
            next.TANGGAL_AKHIR_HAN = nextAkhir;
            next.TGL_AKHIR_HAN = nextAkhir;
            if (!next.TANGGAL_PELAKSANAAN_HAN || next.TANGGAL_PELAKSANAAN_HAN === prevDate) {
              next.TANGGAL_PELAKSANAAN_HAN = syncedDate;
            }
          }
        }

        if (detStageNow.isKeluarHanDoc && syncedDate) {
          if (!next.TANGGAL_KELUAR_HAN_DATE || next.TANGGAL_KELUAR_HAN_DATE === prevDate) {
            next.TANGGAL_KELUAR_HAN_DATE = syncedDate;
          }
        }
        const isLepasKapNow =
          activeCanonicalCode === 'SPRIN_LEPAS_KAP_DAN_BA' ||
          rawCodeNow === '10.2_SPRIN_PELEPASAN_PENANGKAPAN_DAN_BA' ||
          rawCodeNow === 'SPRIN_LEPAS_KAP_DAN_BA' ||
          rawCodeNow === 'SPRIN_PELEPASAN_PENANGKAPAN_DAN_BA' ||
          rawCodeNow === 'SPRIN_LEPAS_KAP';
        if (isLepasKapNow && syncedDate) {
          if (!next.TANGGAL_LEPAS_KAP_DATE || next.TANGGAL_LEPAS_KAP_DATE === prevDate) {
            next.TANGGAL_LEPAS_KAP_DATE = syncedDate;
            Object.assign(next, buildWaktuBATags(syncedDate, next.JAM_LEPAS_KAP_TIME || '10:00', 'LEPAS_KAP', syncedDate));
          }
        }
        const geledahCfgNow = getPenggeledahanConfig(
          rawCodeNow || activeCanonicalCode,
          currentTemplate?.title || currentTemplate?.name || ''
        );
        if (geledahCfgNow.isPenggeledahanDoc && geledahCfgNow.needsWaktuBA && syncedDate) {
          if (!next.TANGGAL_GELEDAH_DATE || next.TANGGAL_GELEDAH_DATE === prevDate) {
            next.TANGGAL_GELEDAH_DATE = syncedDate;
            Object.assign(next, buildWaktuBATags(syncedDate, next.JAM_GELEDAH_TIME || '10:00', 'GELEDAH', syncedDate));
          }
        }
        const penCfgNow = getPenangguhanAlihConfig(
          rawCodeNow || activeCanonicalCode,
          currentTemplate?.title || currentTemplate?.name || ''
        );
        if (penCfgNow.isPenangguhanAlihDoc && penCfgNow.needsWaktuBA && penCfgNow.baSuffix && syncedDate) {
          const suf = penCfgNow.baSuffix;
          const dKey = `TANGGAL_${suf}_DATE`;
          const tKey = `JAM_${suf}_TIME`;
          if (!next[dKey] || next[dKey] === prevDate) {
            next[dKey] = syncedDate;
            Object.assign(next, buildWaktuBATags(syncedDate, next[tKey] || '10:00', suf, syncedDate));
          }
        }
        const pemCfgNow = getPembantaranLanjutanConfig(
          rawCodeNow || activeCanonicalCode,
          currentTemplate?.title || currentTemplate?.name || ''
        );
        if (pemCfgNow.isPembantaranLanjutanDoc && pemCfgNow.needsWaktuBA && pemCfgNow.baSuffix && syncedDate) {
          const suf = pemCfgNow.baSuffix;
          const dKey = `TANGGAL_${suf}_DATE`;
          const tKey = `JAM_${suf}_TIME`;
          if (!next[dKey] || next[dKey] === prevDate) {
            next[dKey] = syncedDate;
            Object.assign(next, buildWaktuBATags(syncedDate, next[tKey] || '10:00', suf, syncedDate));
          }
        }
        const t6CfgNow = getTahap6Config(
          rawCodeNow || activeCanonicalCode,
          currentTemplate?.title || currentTemplate?.name || ''
        );
        if (t6CfgNow.isTahap6Doc && t6CfgNow.needsWaktuBA && t6CfgNow.baSuffix && syncedDate) {
          const suf = t6CfgNow.baSuffix;
          const dKey = `TANGGAL_${suf}_DATE`;
          const tKey = `JAM_${suf}_TIME`;
          if (!next[dKey] || next[dKey] === prevDate) {
            next[dKey] = syncedDate;
            Object.assign(next, buildWaktuBATags(syncedDate, next[tKey] || '10:00', suf, syncedDate));
          }
        }
        const t8CfgNow = getTahap8Config(
          rawCodeNow || activeCanonicalCode,
          currentTemplate?.title || currentTemplate?.name || ''
        );
        if (t8CfgNow.isTahap8Doc && t8CfgNow.needsWaktuBA && syncedDate) {
          const dKey8 = 'TANGGAL_BA_HAK_DATE';
          const tKey8 = 'JAM_BA_HAK_TIME';
          if (!next[dKey8] || next[dKey8] === prevDate) {
            next[dKey8] = syncedDate;
            Object.assign(next, buildWaktuBATags(syncedDate, next[tKey8] || '10:00', 'BA_HAK', syncedDate));
          }
        }

        if (next.NOMOR_SURAT && syncedDate && !isValidOfficialDocNumber(next.NOMOR_SURAT)) {
          next.NOMOR_SURAT = buildDynamicDocNumberPattern(next.NOMOR_SURAT, syncedDate, currentCase, activeCaseDocs);
        }

        const isSpglNow =
          activeCanonicalCode.startsWith('SPGL_') ||
          rawCodeNow.startsWith('SPGL_') ||
          rawCodeNow.includes('PANGGIL');
        if (isSpglNow && syncedDate) {
          const prevDefaultPgl = prevDate ? addDaysToIsoDate(prevDate, 3) : '';
          if (!next.TANGGAL_PANGGILAN_ISO || next.TANGGAL_PANGGILAN_ISO === prevDefaultPgl) {
            const nextPglIso = addDaysToIsoDate(syncedDate, 3) || syncedDate;
            const parsedNextPgl = parseDateParts(nextPglIso);
            next.TANGGAL_PANGGILAN_ISO = nextPglIso;
            next.HARI_PANGGILAN = parsedNextPgl.hari || '';
            next.TANGGAL_PANGGILAN = formatTanggalIndonesia(nextPglIso);
            next.TGL_PANGGILAN = next.TANGGAL_PANGGILAN;
          }
        }
      }

      if (key === 'TANGGAL_PANGGILAN_ISO') {
        const syncedPglIso = toIsoDateString(value) || value || '';
        const parsedPgl = parseDateParts(syncedPglIso);
        next.TANGGAL_PANGGILAN_ISO = syncedPglIso;
        next.HARI_PANGGILAN = parsedPgl.hari || '';
        next.TANGGAL_PANGGILAN = syncedPglIso ? formatTanggalIndonesia(syncedPglIso) : '';
        next.TGL_PANGGILAN = next.TANGGAL_PANGGILAN;
      }

      if (key === 'JAM_PANGGILAN_TIME') {
        const rawTime = String(value || '09:00').trim();
        const formattedJam = formatJamPolri(rawTime) || '09.00';
        next.JAM_PANGGILAN_TIME = rawTime;
        next.JAM_PANGGILAN = `${formattedJam} WITA`;
      }

      if (key === 'TANGGAL_LEPAS_KAP_DATE') {
        const syncedLepasIso = toIsoDateString(value) || value || '';
        next.TANGGAL_LEPAS_KAP_DATE = syncedLepasIso;
        next.TANGGAL_LEPAS_KAP_ISO = syncedLepasIso;
        Object.assign(next, buildWaktuBATags(syncedLepasIso, next.JAM_LEPAS_KAP_TIME || '10:00', 'LEPAS_KAP', next.TANGGAL_SURAT));
      }

      if (key === 'JAM_LEPAS_KAP_TIME') {
        const rawTimeLepas = String(value || '10:00').trim();
        next.JAM_LEPAS_KAP_TIME = rawTimeLepas;
        next.JAM_LEPAS_KAP = formatJamPolri(rawTimeLepas) || '10.00';
      }

      if (key === 'TANGGAL_GELEDAH_DATE') {
        const syncedGeledahIso = toIsoDateString(value) || value || '';
        next.TANGGAL_GELEDAH_DATE = syncedGeledahIso;
        next.TANGGAL_GELEDAH_ISO = syncedGeledahIso;
        Object.assign(next, buildWaktuBATags(syncedGeledahIso, next.JAM_GELEDAH_TIME || '10:00', 'GELEDAH', next.TANGGAL_SURAT));
        if (syncedGeledahIso) {
          next.TGL_BA_GELEDAH = syncedGeledahIso;
        }
      }

      if (key === 'JAM_GELEDAH_TIME') {
        const rawTimeGeledah = String(value || '10:00').trim();
        next.JAM_GELEDAH_TIME = rawTimeGeledah;
        next.JAM_GELEDAH = formatJamPolri(rawTimeGeledah) || '10.00';
      }

      if (key === 'NOMINAL_UANG_JAMINAN') {
        next.TERBILANG_UANG_JAMINAN = terbilangRupiah(value);
      }

      if (key === 'NOMINAL_UANG_TANGGUNGAN') {
        next.TERBILANG_UANG_TANGGUNGAN = terbilangRupiah(value);
      }

      if (key === 'TGL_MULAI_HAN_LANJUTAN' || key === 'TGL_AKHIR_HAN_LANJUTAN') {
        const syncedLanjIso = toIsoDateString(value) || value || '';
        next[key] = syncedLanjIso;
        const calcSisa = hitungLamaHariInklusif(next.TGL_MULAI_HAN_LANJUTAN, next.TGL_AKHIR_HAN_LANJUTAN);
        if (calcSisa) next.SISA_HARI_HAN = calcSisa;
      }

      if (key === 'TGL_MULAI_ALIH_HAN' || key === 'TGL_AKHIR_ALIH_HAN') {
        const syncedAlihSpanIso = toIsoDateString(value) || value || '';
        next[key] = syncedAlihSpanIso;
        const calcAlihDays = hitungLamaHariInklusif(next.TGL_MULAI_ALIH_HAN, next.TGL_AKHIR_ALIH_HAN);
        if (calcAlihDays) next.LAMA_HARI_ALIH_HAN = calcAlihDays;
      }

      for (const penBaSuffix of ['TANGGUH_HAN', 'CABUT_TANGGUH', 'ALIH_HAN', 'BANTAR_HAN', 'CABUT_BANTAR', 'HAN_LANJUTAN', 'KABUR', ...TAHAP_6_WAKTU_SUFFIXES]) {
        if (key === `TANGGAL_${penBaSuffix}_DATE`) {
          const syncedBaIso = toIsoDateString(value) || value || '';
          next[key] = syncedBaIso;
          next[`TANGGAL_${penBaSuffix}_ISO`] = syncedBaIso;
          Object.assign(next, buildWaktuBATags(syncedBaIso, next[`JAM_${penBaSuffix}_TIME`] || '10:00', penBaSuffix, next.TANGGAL_SURAT));
        }
        if (key === `JAM_${penBaSuffix}_TIME`) {
          const rawPenTime = String(value || '10:00').trim();
          next[key] = rawPenTime;
          next[`JAM_${penBaSuffix}`] = formatJamPolri(rawPenTime) || '10.00';
        }
      }

      for (const verEv of ['LAPOR_VER', 'TEMU_VER']) {
        if (key === `TANGGAL_${verEv}_DATE`) {
          const syncedVerIso = toIsoDateString(value) || value || '';
          next[key] = syncedVerIso;
          const parsedVer = syncedVerIso ? parseDateParts(syncedVerIso) : { hari: '', tanggalLengkap: '' };
          next[`HARI_${verEv}`] = parsedVer.hari || '';
          next[`TANGGAL_${verEv}`] = syncedVerIso ? (formatTanggalIndonesia(syncedVerIso) || parsedVer.tanggalLengkap) : '';
        }
        if (key === `JAM_${verEv}_TIME`) {
          const rawVerTime = String(value || '').trim();
          next[key] = rawVerTime;
          next[`JAM_${verEv}`] = rawVerTime ? (formatJamPolri(rawVerTime) || rawVerTime) : '';
        }
      }

      if (key === 'NAMA_RUMAH_SAKIT') {
        const curT6 = getTahap6Config(
          (currentTemplate?.code || currentTemplate?.template_code || activeCanonicalCode || '').toUpperCase().trim(),
          currentTemplate?.title || currentTemplate?.name || ''
        );
        if (curT6.needsVisum) {
          const curTuj = String(next.TUJUAN_SURAT || '').trim();
          if (!curTuj || /^DIREKTUR\/KEPALA RUMAH SAKIT/i.test(curTuj) || /^(\.{2,}|\u2026+|-)$/.test(curTuj)) {
            const rsTxt = String(value || '').trim();
            const autoTuj = rsTxt ? `DIREKTUR/KEPALA ${rsTxt.toUpperCase()}` : 'DIREKTUR/KEPALA RUMAH SAKIT ...';
            next.TUJUAN_SURAT = autoTuj;
            next.tujuan_surat = autoTuj;
          }
        }
      }

      if (key === 'NO_HP' || key === 'NO_HP_PENYIDIK' || key === 'HP_PENYIDIK') {
        const hpVal = String(value ?? '');
        next.NO_HP = hpVal;
        next.no_hp = hpVal;
        next.NO_HP_PENYIDIK = hpVal;
        next.HP_PENYIDIK = hpVal;
        next.TELEPON_PENYIDIK = hpVal;
      }

      if (key === 'MULAI_DITAHAN' || key === 'TGL_MULAI_HAN' || key === 'TANGGAL_MULAI_HAN') {
        const syncedMulai = toIsoDateString(value) || value || '';
        const prevMulai = prev.MULAI_DITAHAN;
        const rawCodeNow = (currentTemplate?.code || currentTemplate?.template_code || '').toUpperCase().trim();
        const detStageNow = getDetentionStageConfig(
          rawCodeNow || activeCanonicalCode,
          currentTemplate?.title || currentTemplate?.name || ''
        );
        const autoAkhir = (detStageNow.isDetentionDoc && detStageNow.durationDays > 0 && syncedMulai)
          ? addDaysToIsoDate(syncedMulai, detStageNow.durationDays - 1)
          : '';
        next.MULAI_DITAHAN = syncedMulai;
        next.TANGGAL_MULAI_DITAHAN = syncedMulai;
        next.TANGGAL_MULAI_HAN = syncedMulai;
        next.TGL_MULAI_HAN = syncedMulai;
        if (autoAkhir) {
          next.AKHIR_DITAHAN = autoAkhir;
          next.TANGGAL_AKHIR_DITAHAN = autoAkhir;
          next.TANGGAL_AKHIR_HAN = autoAkhir;
          next.TGL_AKHIR_HAN = autoAkhir;
        }
        const computedLama = hitungLamaHariInklusif(syncedMulai, next.TANGGAL_AKHIR_HAN || next.AKHIR_DITAHAN);
        if (computedLama) next.LAMA_HARI_HAN = computedLama;
        if (!next.TANGGAL_PELAKSANAAN_HAN || next.TANGGAL_PELAKSANAAN_HAN === prevMulai) {
          next.TANGGAL_PELAKSANAAN_HAN = syncedMulai;
        }
      }

      if (key === 'AKHIR_DITAHAN' || key === 'TGL_AKHIR_HAN' || key === 'TANGGAL_AKHIR_HAN') {
        const syncedAkhir = toIsoDateString(value) || value || '';
        next.AKHIR_DITAHAN = syncedAkhir;
        next.TANGGAL_AKHIR_DITAHAN = syncedAkhir;
        next.TANGGAL_AKHIR_HAN = syncedAkhir;
        next.TGL_AKHIR_HAN = syncedAkhir;
        const computedLama = hitungLamaHariInklusif(next.TANGGAL_MULAI_HAN || next.MULAI_DITAHAN, syncedAkhir);
        if (computedLama) next.LAMA_HARI_HAN = computedLama;
      }

      if (key === 'TANGGAL_RESUME' || key === 'TGL_RESUME') {
        next.TANGGAL_RESUME = value;
        next.TGL_RESUME = value;
      }
      if (key === 'TANGGAL_GELAR_PERKARA' || key === 'TGL_GELAR_PERKARA') {
        next.TANGGAL_GELAR_PERKARA = value;
        next.TGL_GELAR_PERKARA = value;
      }

      if ([
        'MASA_BERLAKU', 'masa_berlaku',
        'MASA_BERLAKU_SURAT', 'masa_berlaku_surat',
        'MASA_BERLAKU_SPRIN', 'masa_berlaku_sprin',
        'MASA_BERLAKU_SIDIK', 'masa_berlaku_sidik',
        'MASA_BERLAKU_SITA', 'masa_berlaku_sita',
        'MASA_BERLAKU_KAP', 'masa_berlaku_kap',
        'SPRIN_MASA_BERLAKU', 'sprin_masa_berlaku',
        'SPRIN_MASA_BERLAKU_KAP', 'sprin_masa_berlaku_kap',
        'TANGGAL_BERLAKU', 'tanggal_berlaku',
        'TGL_BERLAKU', 'tgl_berlaku',
        'TANGGAL_MASA_BERLAKU', 'tanggal_masa_berlaku',
        'TGL_MASA_BERLAKU', 'tgl_masa_berlaku',
        'BERLAKU_SAMPAI', 'berlaku_sampai',
        'BERLAKU_SD', 'berlaku_sd',
        'DOC_VALIDITY', 'doc_validity'
      ].includes(key)) {
        const syncedMasa = toIsoDateString(value) || value || '';
        [
          'MASA_BERLAKU',
          'MASA_BERLAKU_SURAT',
          'MASA_BERLAKU_SPRIN',
          'MASA_BERLAKU_SIDIK',
          'MASA_BERLAKU_SITA',
          'MASA_BERLAKU_KAP',
          'SPRIN_MASA_BERLAKU',
          'SPRIN_MASA_BERLAKU_KAP',
          'TANGGAL_BERLAKU',
          'TGL_BERLAKU',
          'TANGGAL_MASA_BERLAKU',
          'TGL_MASA_BERLAKU',
          'BERLAKU_SAMPAI',
          'BERLAKU_SD',
          'DOC_VALIDITY'
        ].forEach((mk) => {
          next[mk] = syncedMasa;
          next[mk.toLowerCase()] = syncedMasa;
        });
      }

      if (key === 'TEMPAT_PENAHANAN' || key === 'TEMPAT_HAN') {
        next.TEMPAT_PENAHANAN = value;
        next.TEMPAT_HAN = value;
      }
      const geledahDraftCfg = getPenggeledahanConfig(
        (currentTemplate?.code || currentTemplate?.template_code || activeCanonicalCode || '').toUpperCase().trim(),
        currentTemplate?.title || currentTemplate?.name || ''
      );
      if (geledahDraftCfg.isPenggeledahanDoc && currentCase?.id && (GELEDAH_PERSIST_KEYS.includes(key) || key === 'TANGGAL_SURAT')) {
        writeGeledahDraft(currentCase, next);
      }
      const penangguhanDraftCfg = getPenangguhanAlihConfig(
        (currentTemplate?.code || currentTemplate?.template_code || activeCanonicalCode || '').toUpperCase().trim(),
        currentTemplate?.title || currentTemplate?.name || ''
      );
      if (penangguhanDraftCfg.isPenangguhanAlihDoc && currentCase?.id && (PENANGGUHAN_ALIH_PERSIST_KEYS.includes(key) || key === 'TANGGAL_SURAT')) {
        const targetSubjDraft = selectedTargetSubjects[0] || activeSuspect || caseSuspects[0] || null;
        writePenangguhanDraft(currentCase, targetSubjDraft, next);
      }
      const pembantaranDraftCfg = getPembantaranLanjutanConfig(
        (currentTemplate?.code || currentTemplate?.template_code || activeCanonicalCode || '').toUpperCase().trim(),
        currentTemplate?.title || currentTemplate?.name || ''
      );
      if (pembantaranDraftCfg.isPembantaranLanjutanDoc && currentCase?.id && (PEMBANTARAN_LANJUTAN_PERSIST_KEYS.includes(key) || key === 'TANGGAL_SURAT')) {
        const targetSubjPemDraft = selectedTargetSubjects[0] || activeSuspect || caseSuspects[0] || null;
        writePembantaranDraft(currentCase, targetSubjPemDraft, next);
      }
      const penghentianDraftCfg = getPenghentianRjConfig(
        (currentTemplate?.code || currentTemplate?.template_code || activeCanonicalCode || '').toUpperCase().trim(),
        currentTemplate?.title || currentTemplate?.name || ''
      );
      if (penghentianDraftCfg.isPenghentianRjDoc && currentCase?.id && PENGHENTIAN_RJ_PERSIST_KEYS.includes(key)) {
        writePenghentianRjDraft(currentCase, next);
      }
      const tahap6DraftCfg = getTahap6Config(
        (currentTemplate?.code || currentTemplate?.template_code || activeCanonicalCode || '').toUpperCase().trim(),
        currentTemplate?.title || currentTemplate?.name || ''
      );
      if (tahap6DraftCfg.isTahap6Doc && currentCase?.id && (TAHAP_6_PERSIST_KEYS.includes(key) || key === 'TANGGAL_SURAT')) {
        writeTahap6Draft(currentCase, next);
      }
      const tahap7DraftCfg = getTahap7Config(
        (currentTemplate?.code || currentTemplate?.template_code || activeCanonicalCode || '').toUpperCase().trim(),
        currentTemplate?.title || currentTemplate?.name || ''
      );
      if (tahap7DraftCfg.isTahap7Doc) {
        if (key === 'TANGGAL_KLARIFIKASI_DATE' || key === 'JAM_KLARIFIKASI_TIME') {
          const effDateK = toIsoDateString(next.TANGGAL_KLARIFIKASI_DATE) || '';
          const effTimeK = next.JAM_KLARIFIKASI_TIME || '09:00';
          const pK = parseDateParts(effDateK);
          next.HARI_KLARIFIKASI = pK.hari || '';
          next.TANGGAL_KLARIFIKASI = effDateK ? formatTanggalIndonesia(effDateK) : '';
          next.JAM_KLARIFIKASI = formatJamPolri(effTimeK) || '09.00';
        }
        if (currentCase?.id && (TAHAP_7_PERSIST_KEYS.includes(key) || key === 'TANGGAL_SURAT')) {
          if (tahap7DraftCfg.isDpoGroup) {
            const targetSubjDpoDraft = selectedTargetSubjects[0] || activeSuspect || caseSuspects[0] || null;
            writeDpoDraft(currentCase, targetSubjDpoDraft, next);
          } else if (tahap7DraftCfg.isDpbGroup) {
            writeDpbDraft(currentCase, next);
          } else {
            writeTahap7CaseDraft(currentCase, next);
          }
        }
      }
      const tahap8DraftCfg = getTahap8Config(
        (currentTemplate?.code || currentTemplate?.template_code || activeCanonicalCode || '').toUpperCase().trim(),
        currentTemplate?.title || currentTemplate?.name || ''
      );
      if (tahap8DraftCfg.isTahap8Doc) {
        if (/^(NAMA|PEKERJAAN|ALAMAT)_SAKSI_[12]$/.test(key)) {
          next[key.toLowerCase()] = value;
          const slotMatch = key.match(/_([12])$/);
          if (slotMatch) {
            const slotN = slotMatch[1];
            if (key.startsWith('NAMA_SAKSI_')) {
              next[`SAKSI_${slotN}_NAMA`] = value;
              next[`saksi_${slotN}_nama`] = value;
            } else if (key.startsWith('PEKERJAAN_SAKSI_')) {
              next[`KERJA_SAKSI_${slotN}`] = value;
              next[`kerja_saksi_${slotN}`] = value;
              next[`SAKSI_${slotN}_PEKERJAAN`] = value;
              next[`saksi_${slotN}_pekerjaan`] = value;
            } else if (key.startsWith('ALAMAT_SAKSI_')) {
              next[`SAKSI_${slotN}_ALAMAT`] = value;
              next[`saksi_${slotN}_alamat`] = value;
            }
          }
        }
        if (key === 'TANGGAL_BA_HAK_DATE' || key === 'JAM_BA_HAK_TIME') {
          if (key === 'TANGGAL_BA_HAK_DATE' && value) {
            const isoHak = toIsoDateString(value) || value;
            next.TANGGAL_SURAT = isoHak;
            next.tanggal_surat = isoHak;
            next.DOC_DATE = isoHak;
            next.doc_date = isoHak;
            next.TGL_SURAT = isoHak;
            next.tgl_surat = isoHak;
          }
          Object.assign(
            next,
            buildWaktuBATags(next.TANGGAL_BA_HAK_DATE, next.JAM_BA_HAK_TIME || '10:00', 'BA_HAK', next.TANGGAL_SURAT)
          );
        }
        if (currentCase?.id && (TAHAP_8_PERSIST_KEYS.includes(key) || key === 'TANGGAL_SURAT')) {
          if (s383IsWitnessFlow) {
            writeBaHakSubjectDraft(window.localStorage, currentCase.id, s383Witness?.id, activeCanonicalCode, next, baHakActiveRole);
          } else if (tahap8DraftCfg.perSuspect) {
            const targetSubjT8Draft = selectedTargetSubjects[0] || activeSuspect || caseSuspects[0] || null;
            writeTahap8TskDraft(currentCase, targetSubjT8Draft, next);
          } else {
            writeTahap8CaseDraft(currentCase, next);
          }
        }
      }
      const spdpVarianDraftCfg = getSpdpVarianConfig(
        (currentTemplate?.code || currentTemplate?.template_code || activeCanonicalCode || '').toUpperCase().trim(),
        currentTemplate?.title || currentTemplate?.name || ''
      );
      if (spdpVarianDraftCfg.isSpdpVarianDoc && currentCase?.id && SPDP_VARIAN_PERSIST_KEYS.includes(key)) {
        writeSpdpVarianDraft(currentCase, next);
      }
      const rjSp3DraftCfg = getRjSp3BatchConfig(
        (currentTemplate?.code || currentTemplate?.template_code || activeCanonicalCode || '').toUpperCase().trim(),
        currentTemplate?.title || currentTemplate?.name || ''
      );
      if (rjSp3DraftCfg.isRjSp3Doc && currentCase?.id && (RJ_SP3_PERSIST_ONLY_KEYS.includes(key) || key === 'TANGGAL_SURAT')) {
        writeRjSp3BatchDraft(currentCase, next);
      }
      return next;
    });
    if (key === 'NOMOR_SURAT' && !opts?.skipNoUrutSync) {
      setNoUrutInput(extractNoUrutFromDocNo(value));
    }
    setIsSaved(false);
  };

  const handleBatchInputChange = (updatesObj) => {
    if (!updatesObj || typeof updatesObj !== 'object') return;
    setFormValues((prev) => {
      const next = { ...prev, ...updatesObj };
      const t6BatchCfg = getTahap6Config(
        (currentTemplate?.code || currentTemplate?.template_code || activeCanonicalCode || '').toUpperCase().trim(),
        currentTemplate?.title || currentTemplate?.name || ''
      );
      if (t6BatchCfg.isTahap6Doc && currentCase?.id) {
        writeTahap6Draft(currentCase, next);
      }
      const t7BatchCfg = getTahap7Config(
        (currentTemplate?.code || currentTemplate?.template_code || activeCanonicalCode || '').toUpperCase().trim(),
        currentTemplate?.title || currentTemplate?.name || ''
      );
      if (t7BatchCfg.isTahap7Doc && currentCase?.id) {
        if (t7BatchCfg.isDpoGroup) {
          const targetSubjDpoBatch = selectedTargetSubjects[0] || activeSuspect || caseSuspects[0] || null;
          writeDpoDraft(currentCase, targetSubjDpoBatch, next);
        } else if (t7BatchCfg.isDpbGroup) {
          writeDpbDraft(currentCase, next);
        } else {
          writeTahap7CaseDraft(currentCase, next);
        }
      }
      const t8BatchCfg = getTahap8Config(
        (currentTemplate?.code || currentTemplate?.template_code || activeCanonicalCode || '').toUpperCase().trim(),
        currentTemplate?.title || currentTemplate?.name || ''
      );
      if (t8BatchCfg.isTahap8Doc && currentCase?.id) {
        if (s383IsWitnessFlow) {
          writeBaHakSubjectDraft(window.localStorage, currentCase.id, s383Witness?.id, activeCanonicalCode, next, baHakActiveRole);
        } else if (t8BatchCfg.perSuspect) {
          const targetSubjT8Batch = selectedTargetSubjects[0] || activeSuspect || caseSuspects[0] || null;
          writeTahap8TskDraft(currentCase, targetSubjT8Batch, next);
        } else {
          writeTahap8CaseDraft(currentCase, next);
        }
      }
      const spdpVarianBatchCfg = getSpdpVarianConfig(
        (currentTemplate?.code || currentTemplate?.template_code || activeCanonicalCode || '').toUpperCase().trim(),
        currentTemplate?.title || currentTemplate?.name || ''
      );
      if (spdpVarianBatchCfg.isSpdpVarianDoc && currentCase?.id) {
        writeSpdpVarianDraft(currentCase, next);
      }
      const rjSp3BatchUiCfg = getRjSp3BatchConfig(
        (currentTemplate?.code || currentTemplate?.template_code || activeCanonicalCode || '').toUpperCase().trim(),
        currentTemplate?.title || currentTemplate?.name || ''
      );
      if (rjSp3BatchUiCfg.isRjSp3Doc && currentCase?.id) {
        writeRjSp3BatchDraft(currentCase, next);
      }
      return next;
    });
    setIsSaved(false);
  };

  // Simpan Arsip Dokumen ke Supabase `documents`
  const handleSaveArchive = async () => {
    if (!currentCase || !currentTemplate) return false;
    if (missingKorwasSatker(currentTemplate, formValues)) {
      setFeedbackNotice({ type: 'warning', message: 'Lengkapi Satker PPNS sebelum menyimpan atau mengunduh dokumen.' });
      return false;
    }
    const atasanGuardSave = checkMissingAtasanSigner({
      template: currentTemplate,
      formValues,
      activeCase: currentCase,
      personnelList: personnel,
      archivedDocs: activeCaseDocs
    });
    if (atasanGuardSave.missing) {
      setFeedbackNotice({ type: 'error', message: atasanGuardSave.message });
      return false;
    }
    const tapGuardSave = validateSuspectTapRules({
      template: currentTemplate,
      activeCase: currentCase,
      archivedDocs: activeCaseDocs,
      targetSuspects: targetSuspectsForTapGuard,
      enforceMissingTap: !unlockAllPrerequisites
    });
    if (tapGuardSave.blocked) {
      setFeedbackNotice({ type: 'error', message: tapGuardSave.message });
      return false;
    }
    const s383SaveContext = { ...s383ContextRef.current };
    if (!await verifyS383FinalAction()) return false;
    if (penyitaanValidationMessage) {
      setFeedbackNotice({ type: 'warning', message: penyitaanValidationMessage });
      return false;
    }
    const docNoCandidate = isDocNoNumber ? '' : (formValues.NOMOR_SURAT || formValues.doc_no || formValues.NO_SURAT || '');
    if (!isDocNoNumber && !isValidOfficialDocNumber(docNoCandidate)) {
      setFeedbackNotice({
        type: 'warning',
        message: 'Nomor Surat Resmi belum valid atau masih mengandung placeholder "....". Isi No. Urut / Nomor Surat sebelum menyimpan ke arsip.'
      });
      return false;
    }

    setIsSaving(true);
    setFeedbackNotice(null);

    try {
      const docNo = docNoCandidate;
      const rawDocDate = formValues.TANGGAL_SURAT || formValues.doc_date || new Date().toISOString().split('T')[0];
      const docDate = toIsoDateString(rawDocDate) || new Date().toISOString().split('T')[0];
      const tplCode = currentTemplate.code || currentTemplate.template_code || 'MINDIK';
      const tplTitle = currentTemplate.title || currentTemplate.name || 'Dokumen Mindik';
      const canonicalCode = toCanonicalMindikCode(tplCode, tplTitle);

      // =========================================================
      // AUTO-PROMOTE & RESOLUSI SUBJEK TARGET PER-DOKUMEN (INDIVIDUAL)
      // =========================================================
      const isTapTsk = canonicalCode === 'TAP_TSK';
      const isSprinKapDoc = canonicalCode === 'SPRIN_KAP_DAN_BA' || canonicalCode === 'SPRIN_KAP' || canonicalCode === 'SP_KAP';
      const isSprinHanDoc = canonicalCode === 'SPRIN_HAN_DAN_BA' || canonicalCode === 'SPRIN_HAN' || canonicalCode === 'SP_HAN';
      const isSpglSaksiDocSave = canonicalCode.startsWith('SPGL_SAKSI') || tplCode.toUpperCase().includes('PANGGILAN_SAKSI');
      const isSpglTskDocSave = canonicalCode.startsWith('SPGL_TSK') || tplCode.toUpperCase().includes('PANGGILAN_TERSANGKA');
      const isIndividualWitnessDoc =
        isSpglSaksiDocSave ||
        canonicalCode.includes('SAKSI') ||
        currentSubjectMode === 'saksi';
      const isIndividualSuspectDoc =
        isIndividualSuspectTemplate(tplCode || canonicalCode, tplTitle) ||
        isTapTsk ||
        isSprinKapDoc ||
        isSprinHanDoc ||
        canonicalCode.startsWith('PEMBERITAHUAN_TAP_TSK') ||
        isSpglTskDocSave ||
        canonicalCode.includes('KAP') ||
        canonicalCode.includes('HAN') ||
        canonicalCode.includes('BAWA_TSK') ||
        requiresSuspectTarget;

      const selectedTargetsForDoc = s383IsWitnessFlow && s383Witness ? [s383Witness] : selectedTargetSubjects.length > 0
        ? selectedTargetSubjects
        : (activeSuspect ? [activeSuspect] : []);

      const resolvedTargetSuspectIds = [];
      const resolvedTargetSuspectNames = [];
      let promotedOrUpdatedTargets = [];

      if (isTapTsk) {
        try {
          const cleanDate = docDate;
          // 1 arsip TAP_TSK wajib terikat tegas ke 1 tersangka aktif saja
          const targetSubjectsToPromote = selectedTargetsForDoc.slice(0, 1);

          for (const subj of targetSubjectsToPromote) {
            if (!subj || !subj.nama) continue;
            const permanentSubjId = ensurePermanentSuspectId(subj.id);
            const rawUuidForDb = extractRawUuidFromSuspectId(permanentSubjId);

            // 1. Cek apakah sudah ada baris di tabel case_suspects
            const existingRow = caseSuspects.find(
              (cs) => (permanentSubjId && String(cs.id) === String(permanentSubjId)) ||
                (rawUuidForDb && String(cs.id).toLowerCase() === rawUuidForDb) ||
                (cs.nama && cs.nama.trim().toLowerCase() === subj.nama.trim().toLowerCase())
            );

            if (existingRow?.id) {
              await supabase
                .from('case_suspects')
                .update({
                  status: 'tersangka',
                  nomor_sp_tap: docNo !== '-' ? docNo : null,
                  no_sp_tap_tsk: docNo !== '-' ? docNo : null,
                  tanggal_sp_tap: cleanDate,
                  tgl_sp_tap_tsk: cleanDate
                })
                .eq('id', existingRow.id);
              const boundId = existingRow.id || permanentSubjId;
              resolvedTargetSuspectIds.push(boundId);
              resolvedTargetSuspectNames.push(existingRow.nama || subj.nama);
              promotedOrUpdatedTargets.push({ ...subj, ...existingRow, id: boundId, nama: existingRow.nama || subj.nama });
            } else {
              // Promosikan Terlapor (Calon Tersangka) baru ke tabel case_suspects dengan UUID permanen
              const { data: insertedRows } = await supabase.from('case_suspects').insert([{
                ...(rawUuidForDb ? { id: rawUuidForDb } : {}),
                case_id: currentCase.id,
                nama: subj.nama,
                nik: subj.nik || '-',
                jenis_kelamin: subj.jenis_kelamin || 'Laki-laki',
                tempat_lahir: subj.tempat_lahir || 'Kolaka Timur',
                tgl_lahir: subj.tanggal_lahir || subj.tgl_lahir || null,
                umur: subj.umur_angka || subj.umur || null,
                agama: subj.agama || 'Islam',
                pekerjaan: subj.pekerjaan || 'Wiraswasta',
                kewarganegaraan: subj.kewarganegaraan || 'Indonesia',
                pendidikan: subj.pendidikan || 'SMA',
                alamat: subj.alamat || currentCase.locus || '',
                status: 'tersangka',
                nomor_sp_tap: docNo !== '-' ? docNo : null,
                no_sp_tap_tsk: docNo !== '-' ? docNo : null,
                tanggal_sp_tap: cleanDate,
                tgl_sp_tap_tsk: cleanDate,
                created_at: new Date().toISOString()
              }]).select();
              const inserted = Array.isArray(insertedRows) && insertedRows[0] ? insertedRows[0] : { ...subj, id: permanentSubjId };
              const boundId = inserted?.id || permanentSubjId;
              resolvedTargetSuspectIds.push(boundId);
              resolvedTargetSuspectNames.push(inserted?.nama || subj.nama);
              promotedOrUpdatedTargets.push({ ...subj, ...inserted, id: boundId });
            }
          }

          // Muat ulang case_suspects agar status Tersangka langsung aktif di UI
          const { data: refreshedSuspects } = await supabase
            .from('case_suspects')
            .select('*')
            .eq('case_id', currentCase.id)
            .order('created_at', { ascending: true });
          if (Array.isArray(refreshedSuspects)) {
            setCaseSuspects(refreshedSuspects);
          }

          // Sinkronkan tersangka yang dipromosikan di currentCase.references.tersangka_list
          // dan hapus 100% dari terlapor_list agar tidak tercampur di dua daftar.
          const prevTskList = Array.isArray(currentCase.references?.tersangka_list)
            ? [...currentCase.references.tersangka_list]
            : (Array.isArray(currentCase.tersangka_list) ? [...currentCase.tersangka_list] : []);
          let nextTerlaporListAfterTap = hasExplicitTerlaporArray(currentCase)
            ? hydrateCaseTerlaporList(currentCase, [])
            : [];

          promotedOrUpdatedTargets.forEach((subj) => {
            if (!subj || !subj.nama) return;
            const normSubjName = subj.nama.trim().toLowerCase();
            const permanentId = ensurePermanentSuspectId(subj.id);
            const idx = prevTskList.findIndex(
              (t) =>
                (t.id && String(t.id) === String(permanentId)) ||
                t.nama?.trim().toLowerCase() === normSubjName
            );
            const promotedEntry = {
              ...subj,
              id: idx >= 0 ? ensurePermanentSuspectId(prevTskList[idx].id || permanentId) : permanentId,
              status: 'tersangka',
              nomor_sp_tap: docNo !== '-' ? docNo : null,
              no_sp_tap_tsk: docNo !== '-' ? docNo : null,
              tanggal_sp_tap: cleanDate,
              tgl_sp_tap_tsk: cleanDate
            };
            if (idx >= 0) prevTskList[idx] = promotedEntry;
            else prevTskList.push(promotedEntry);

            if (nextTerlaporListAfterTap.length > 0) {
              nextTerlaporListAfterTap = nextTerlaporListAfterTap.filter(
                (tl) => tl && String(tl.nama || '').trim().toLowerCase() !== normSubjName
              );
            }
          });
          currentCase.tersangka_list = prevTskList;
          if (hasExplicitTerlaporArray(currentCase)) {
            currentCase.terlapor_list = nextTerlaporListAfterTap;
            const joinedRemaining = nextTerlaporListAfterTap.map((t) => t.nama).filter(Boolean).join(', ');
            currentCase.nama_terlapor = joinedRemaining;
            currentCase.terlapor_name = joinedRemaining;
          }
          currentCase.references = {
            ...(currentCase.references || {}),
            tersangka_list: prevTskList,
            ...(hasExplicitTerlaporArray(currentCase) ? { terlapor_list: nextTerlaporListAfterTap } : {}),
            no_sp_tap_tsk: docNo !== '-' ? docNo : (currentCase.references?.no_sp_tap_tsk || null),
            tanggal_sp_tap: cleanDate
          };
        } catch (err) {
          console.error('[Auto-Promote Tersangka Error]', err);
        }
      } else if (isIndividualSuspectDoc) {
        // Sinkronisasi kolom per-tersangka (HANYA baris tersangka terpilih pada surat upaya paksa / panggilan)
        for (const subj of selectedTargetsForDoc) {
          if (!subj || !subj.nama) continue;
          const existingRow = caseSuspects.find(
            (cs) => (subj.id && String(cs.id) === String(subj.id)) ||
              (cs.nama && cs.nama.trim().toLowerCase() === subj.nama.trim().toLowerCase())
          );
          if (existingRow?.id) {
            resolvedTargetSuspectIds.push(existingRow.id);
            resolvedTargetSuspectNames.push(existingRow.nama || subj.nama);
            promotedOrUpdatedTargets.push({ ...existingRow, nama: existingRow.nama || subj.nama });
            if (isSprinKapDoc && docNo !== '-') {
              await supabase
                .from('case_suspects')
                .update({ no_sprin_kap: docNo })
                .eq('id', existingRow.id);
            } else if (isSprinHanDoc && docNo !== '-') {
              await supabase
                .from('case_suspects')
                .update({ no_sprin_han: docNo })
                .eq('id', existingRow.id);
            }
          } else {
            if (subj.id) resolvedTargetSuspectIds.push(subj.id);
            resolvedTargetSuspectNames.push(subj.nama);
            promotedOrUpdatedTargets.push(subj);
          }
        }
        if ((isSprinKapDoc || isSprinHanDoc) && resolvedTargetSuspectIds.length > 0) {
          const { data: refreshedSuspects } = await supabase
            .from('case_suspects')
            .select('*')
            .eq('case_id', currentCase.id)
            .order('created_at', { ascending: true });
          if (Array.isArray(refreshedSuspects)) {
            setCaseSuspects(refreshedSuspects);
          }
        }
      }
      // =========================================================

      const chainSnapshot = {};
      (chainOverviewStatus?.badges || []).forEach((b) => {
        if (b.ready && b.value) {
          chainSnapshot[b.key] = b.value;
        }
      });

      const primaryTargetObj = s383IsWitnessFlow ? s383Witness : (promotedOrUpdatedTargets[0] || selectedTargetsForDoc[0] || activeSuspect || null);
      const targetSuspectIdFinal = resolvedTargetSuspectIds[0] || primaryTargetObj?.id || null;
      const targetSuspectNameFinal =
        resolvedTargetSuspectNames[0] ||
        primaryTargetObj?.nama ||
        (isIndividualWitnessDoc
          ? (formValues.NAMA_SAKSI || formValues.SAKSI_NAMA || formValues.NAMA_DIPANGGIL || '')
          : (formValues.TERSANGKA_NAMA || formValues.SUBJEK_NAMA || formValues.NAMA_TERSANGKA || formValues.NAMA_TSK || formValues.NAMA_DIPANGGIL || ''));
      const targetSuspectIdsFinal = resolvedTargetSuspectIds.length > 0
        ? resolvedTargetSuspectIds
        : (targetSuspectIdFinal ? [targetSuspectIdFinal] : []);
      const targetSubjectNameFinal =
        primaryTargetObj?.nama ||
        targetSuspectNameFinal ||
        formValues.NAMA_SAKSI ||
        formValues.NAMA_TERSANGKA ||
        formValues.NAMA_TSK ||
        formValues.NAMA_DIPANGGIL ||
        '';
      const targetSubjectIdFinal = primaryTargetObj?.id || targetSuspectIdFinal || null;

      const suspectSnapshot = isIndividualSuspectDoc
        ? (promotedOrUpdatedTargets.length > 0 ? promotedOrUpdatedTargets : (primaryTargetObj ? [primaryTargetObj] : null))
        : ((caseSuspects && caseSuspects.length > 0)
          ? caseSuspects
          : (activeSuspect ? [activeSuspect] : null));

      const {
        _activeTemplateKey: _omitTplKey,
        __SELECTED_SUBJECTS__: _omitSelSubj,
        TANGGAL_SURAT_HEADER: _omitHdr1,
        tanggal_surat_header: _omitHdr2,
        ...cleanFormValuesForMeta
      } = formValues;

      const detStageForSave = getDetentionStageConfig(tplCode || canonicalCode, tplTitle);
      const savedDetentionMeta = {};
      if (detStageForSave.isDetentionDoc) {
        const resolvedForSave = resolveChainedDetentionDates({
          templateCode: tplCode || canonicalCode,
          templateTitle: tplTitle,
          tanggalSuratIso: docDate,
          archivedDocs: activeCaseDocs,
          targetSuspect: primaryTargetObj,
          explicitStartIso: formValues.MULAI_DITAHAN || formValues.TGL_MULAI_HAN || formValues.TANGGAL_MULAI_HAN,
          explicitEndIso: formValues.AKHIR_DITAHAN || formValues.TGL_AKHIR_HAN || formValues.TANGGAL_AKHIR_HAN
        });
        const mulaiIsoSave = resolvedForSave.mulaiIso || docDate;
        const akhirIsoSave = resolvedForSave.akhirIso || addDaysToIsoDate(mulaiIsoSave, detStageForSave.durationDays - 1);
        const mulaiTextSave = formatTanggalIndonesia(mulaiIsoSave);
        const akhirTextSave = formatTanggalIndonesia(akhirIsoSave);
        const tempatHanSave = formValues.TEMPAT_PENAHANAN || formValues.TEMPAT_HAN || 'Rumah Tahanan Negara Polres Kolaka Timur';

        savedDetentionMeta.MULAI_DITAHAN_ISO = mulaiIsoSave;
        savedDetentionMeta.AKHIR_DITAHAN_ISO = akhirIsoSave;
        savedDetentionMeta.MULAI_DITAHAN = mulaiTextSave;
        savedDetentionMeta.TANGGAL_MULAI_DITAHAN = mulaiTextSave;
        savedDetentionMeta.TANGGAL_MULAI_HAN = mulaiTextSave;
        savedDetentionMeta.TGL_MULAI_HAN = mulaiTextSave;
        savedDetentionMeta.AKHIR_DITAHAN = akhirTextSave;
        savedDetentionMeta.TANGGAL_AKHIR_DITAHAN = akhirTextSave;
        savedDetentionMeta.TANGGAL_AKHIR_HAN = akhirTextSave;
        savedDetentionMeta.TGL_AKHIR_HAN = akhirTextSave;
        savedDetentionMeta.LAMA_PENAHANAN = detStageForSave.lamaText;
        savedDetentionMeta.MASA_PENAHANAN = detStageForSave.lamaText;
        savedDetentionMeta.TEMPAT_PENAHANAN = tempatHanSave;
        savedDetentionMeta.TEMPAT_HAN = tempatHanSave;
      }

      const newDocId = crypto.randomUUID();
      const penyitaanSaveCfg = getPenyitaanS17Config(tplCode || canonicalCode, tplTitle);
      const penyitaanMetaForSave = penyitaanSaveCfg.isPenyitaanS17Doc
        ? buildPenyitaanArchiveMeta({
            canonicalCode,
            docId: newDocId,
            formValues,
            activeCaseDocs,
            activeCase: currentCase
          })
        : null;

      const dbDocumentPayload = {
        id: newDocId,
        case_id: String(currentCase.id),
        template_id: currentTemplate.id ? String(currentTemplate.id) : null,
        template_code: canonicalCode,
        doc_title: tplTitle,
        doc_number: docNo,
        meta_values: {
          ...cleanFormValuesForMeta,
          ...savedDetentionMeta,
          ...(penyitaanMetaForSave ? {
            penyitaan_meta: penyitaanMetaForSave,
            ...(penyitaanSaveCfg.isBaPenyitaan ? {
              TANGGAL_SITA_ISO: penyitaanMetaForSave.tanggal_sita_iso,
              TANGGAL_SITA_LENGKAP: penyitaanMetaForSave.tanggal_sita_lengkap,
              BARANG_BUKTI_SITA: penyitaanMetaForSave.barang_bukti_sita
            } : {}),
            ...(penyitaanSaveCfg.isStp ? {
              source_ba_sita_id: penyitaanMetaForSave.source_ba_sita_id
            } : {}),
            ...(penyitaanSaveCfg.isPersetujuanKpn ? {
              selected_ba_sita_ids: penyitaanMetaForSave.selected_ba_sita_ids
            } : {})
          } : {}),
          NOMOR_SURAT: docNo,
          TANGGAL_SURAT: docDate,
          tanggal_surat: docDate,
          DOC_DATE: docDate,
          doc_date: docDate,
          TGL_SURAT: docDate,
          tgl_surat: docDate,
          nomor_lp: currentCase.nomor_lp || currentCase.no_lp || '',
          canonical_code: canonicalCode,
          original_template_code: tplCode,
          ...(isIndividualSuspectDoc ? {
            target_suspect_id: targetSuspectIdFinal,
            target_suspect_name: targetSuspectNameFinal,
            target_suspect_ids: isTapTsk
              ? (targetSuspectIdFinal ? [targetSuspectIdFinal] : [])
              : targetSuspectIdsFinal
          } : {}),
          ...((s383IsWitnessFlow || isIndividualSuspectDoc || isIndividualWitnessDoc || targetSubjectNameFinal) ? {
            target_subject: targetSubjectNameFinal,
            target_subject_id: targetSubjectIdFinal,
            target_subject_name: targetSubjectNameFinal,
            ...(s383IsWitnessFlow && s383Witness ? {
              STATUS_PIHAK_HAK: baHakActiveRole,
              target_subject_role: baHakActiveRole,
              ...(baHakActiveRole === 'Saksi' ? buildPerson11Tags({ ...s383Witness, _category: 'SAKSI' }, 'SAKSI') : {}),
              ...(baHakActiveRole === 'Korban' ? buildPerson11Tags({ ...s383Witness, _category: 'PELAPOR' }, 'KORBAN') : {}),
              ...buildPerson11Tags({ ...s383Witness, _category: baHakActiveRole.toUpperCase() }, 'PIHAK')
            } : {}),
            ...(isSpglSaksiDocSave || isIndividualWitnessDoc ? {
              NAMA_SAKSI: targetSubjectNameFinal || formValues.NAMA_SAKSI || '',
              SAKSI_NAMA: targetSubjectNameFinal || formValues.SAKSI_NAMA || '',
              NAMA_DIPANGGIL: targetSubjectNameFinal || formValues.NAMA_DIPANGGIL || ''
            } : {}),
            ...(isSpglTskDocSave || isIndividualSuspectDoc ? {
              NAMA_TERSANGKA: targetSuspectNameFinal || formValues.NAMA_TERSANGKA || '',
              nama_tersangka: targetSuspectNameFinal || formValues.nama_tersangka || '',
              TERSANGKA_NAMA: targetSuspectNameFinal || formValues.TERSANGKA_NAMA || '',
              tersangka_nama: targetSuspectNameFinal || formValues.tersangka_nama || '',
              NAMA_TSK: targetSuspectNameFinal || formValues.NAMA_TSK || '',
              nama_tsk: targetSuspectNameFinal || formValues.nama_tsk || '',
              SUBJEK_NAMA: targetSuspectNameFinal || formValues.SUBJEK_NAMA || '',
              subjek_nama: targetSuspectNameFinal || formValues.subjek_nama || '',
              NAMA_DIPANGGIL: targetSuspectNameFinal || formValues.NAMA_DIPANGGIL || ''
            } : {})
          } : {}),
          chain_snapshot: chainSnapshot,
          suspect_data: suspectSnapshot
        },
        file_url: null,
        storage_path: null,
        created_at: new Date().toISOString()
      };

      const hydratedDocForUi = {
        ...dbDocumentPayload,
        tgl_surat: docDate,
        nomor_lp: currentCase.nomor_lp || currentCase.no_lp || ''
      };

      let savedDoc = null;
      let dbSaveError = null;
      try {
        if (s383IsWitnessFlow && JSON.stringify(s383ContextRef.current) !== JSON.stringify(s383SaveContext)) {
          setFeedbackNotice({ type: 'warning', message: 'Perkara, saksi, atau identitas berubah; simpan dibatalkan.' });
          return false;
        }
        const upsertRes = await upsertDocumentToSupabaseSafe(dbDocumentPayload, currentCase, { requireCaseId: s383IsWitnessFlow });
        if (!upsertRes.success && upsertRes.error) {
          dbSaveError = upsertRes.error;
          console.warn('[MindikGeneratorView] Gagal simpan ke documents:', upsertRes.error.message || upsertRes.error);
        } else if (upsertRes.data) {
          savedDoc = upsertRes.data;
          setActiveCaseDocs(prev => [...prev, savedDoc]);
        }
      } catch (errCaseDoc) {
        dbSaveError = errCaseDoc;
        console.warn('[MindikGeneratorView] Exception saat simpan ke documents:', errCaseDoc?.message || errCaseDoc);
      }

      // An S-38.3 / BA Hak document that failed to persist must not become an
      // apparently issued record in UI state or enable the subsequent action.
      if (isBaHakSubjectFlowCode(canonicalCode) && !savedDoc) {
        setIsSaved(false);
        if (isBaHakRoleCode(canonicalCode)) {
          setS383RoleSavedWitnessId('');
        }
        setFeedbackNotice({
          type: 'error',
          message: `BA Hak belum tersimpan di server: ${dbSaveError?.message || 'server tidak mengembalikan arsip tersimpan.'}`
        });
        return false;
      }
      if (isBaHakRoleCode(canonicalCode) && savedDoc && s383Witness?.id) {
        setS383RoleSavedWitnessId(String(s383Witness.id));
      }

      // Fallback UI state jika insert Supabase mengalami kendala koneksi
      if (!savedDoc) {
        setActiveCaseDocs(prev => [...prev, hydratedDocForUi]);
      }

      // Update Rujukan di kolom JSONB `references` & kolom resmi DDL `public.cases`
      const existingRefs = (currentCase.references && typeof currentCase.references === 'object') ? currentCase.references : {};
      const updatedRefs = {
        ...existingRefs,
        [`no_${canonicalCode.toLowerCase()}`]: docNo,
        [`tgl_${canonicalCode.toLowerCase()}`]: docDate
      };

      if (canonicalCode === 'SPRIN_SIDIK' || canonicalCode === 'SPRIN_SIDIK_MORE_5') {
        updatedRefs.no_sprin_sidik = docNo;
        updatedRefs.tgl_sprin_sidik = docDate;
      } else if (canonicalCode === 'SPGAS_SIDIK' || canonicalCode === 'SPGAS_SIDIK_MORE_5') {
        updatedRefs.spgas_sidik = docNo;
        updatedRefs.no_spgas_sidik = docNo;
        updatedRefs.no_sp_gas_sidik = docNo;
        updatedRefs.no_sprin_gas_sidik = docNo;
        updatedRefs.tgl_sprin_gas_sidik = docDate;
      } else if (canonicalCode === 'TAP_TSK') {
        updatedRefs.tap_tsk = docNo;
        updatedRefs.no_sp_tap_tsk = docNo;
        updatedRefs.tanggal_sp_tap = docDate;
      } else if (canonicalCode.startsWith('SPDP')) {
        updatedRefs.no_spdp = docNo;
        updatedRefs.tgl_spdp = docDate;
      } else if (canonicalCode === 'SPRIN_KAP_DAN_BA') {
        updatedRefs.sprin_kap = docNo;
        updatedRefs.no_sprin_kap = docNo;
      } else if (canonicalCode === 'SPRIN_HAN_DAN_BA') {
        updatedRefs.sprin_han = docNo;
        updatedRefs.no_sprin_han = docNo;
      }

      const geledahSaveCfg = getPenggeledahanConfig(tplCode || canonicalCode, tplTitle);
      if (geledahSaveCfg.isPenggeledahanDoc) {
        const geledahRefSave = writeGeledahDraft(currentCase, {
          ...(existingRefs.geledah && typeof existingRefs.geledah === 'object' ? existingRefs.geledah : {}),
          ...formValues
        });
        if (geledahSaveCfg.subtype === '02_RUMAH_MENDESAK' || geledahSaveCfg.subtype === '05_RUMAH_IZIN_PN') {
          geledahRefSave.NO_SPRIN_GELEDAH = docNo;
          geledahRefSave.TGL_SPRIN_GELEDAH = docDate;
          geledahRefSave.TGL_BA_GELEDAH = toIsoDateString(formValues.TANGGAL_GELEDAH_DATE || formValues.TANGGAL_GELEDAH) || docDate;
          writeGeledahDraft(currentCase, geledahRefSave);
        } else if (geledahSaveCfg.subtype === '04_IZIN_KPN') {
          geledahRefSave.NO_SURAT_IZIN_GELEDAH = docNo;
          geledahRefSave.TGL_SURAT_IZIN_GELEDAH = docDate;
          writeGeledahDraft(currentCase, geledahRefSave);
        }
        updatedRefs.geledah = geledahRefSave;
      }

      const penSaveCfg = getPenangguhanAlihConfig(tplCode || canonicalCode, tplTitle);
      if (penSaveCfg.isPenangguhanAlihDoc) {
        const penSubjKeySave = getPenangguhanSuspectStorageKey(primaryTargetObj);
        const existingPenRoot =
          existingRefs.penangguhanAlih && typeof existingRefs.penangguhanAlih === 'object'
            ? existingRefs.penangguhanAlih
            : {};
        const penSavePayload = {
          ...(existingPenRoot[penSubjKeySave] && typeof existingPenRoot[penSubjKeySave] === 'object' ? existingPenRoot[penSubjKeySave] : {}),
          ...formValues
        };
        if (penSaveCfg.subtype === '06_TAP_JAMINAN' || penSaveCfg.subtype === '07_TAP_TANGGUNGAN') {
          penSavePayload.NO_TAP_JAMINAN_HAN = docNo;
          penSavePayload.TGL_TAP_JAMINAN_HAN = docDate;
        } else if (penSaveCfg.subtype === '08_SPRIN_BA_TANGGUH') {
          penSavePayload.NO_SPRIN_TANGGUH_HAN = docNo;
          penSavePayload.TGL_SPRIN_TANGGUH_HAN = docDate;
        } else if (penSaveCfg.subtype === '10_SPRIN_BA_CABUT') {
          penSavePayload.NO_SPRIN_CABUT_TANGGUH_HAN = docNo;
          penSavePayload.TGL_SPRIN_CABUT_TANGGUH_HAN = docDate;
        } else if (penSaveCfg.subtype === '12_SPRIN_BA_ALIH') {
          penSavePayload.NO_SPRIN_ALIH_HAN = docNo;
          penSavePayload.TGL_SPRIN_ALIH_HAN = docDate;
        }
        const mergedPenScoped = writePenangguhanDraft(currentCase, primaryTargetObj, penSavePayload);
        updatedRefs.penangguhanAlih = {
          ...existingPenRoot,
          [penSubjKeySave]: mergedPenScoped
        };
      }

      const pemSaveCfg = getPembantaranLanjutanConfig(tplCode || canonicalCode, tplTitle);
      if (pemSaveCfg.isPembantaranLanjutanDoc) {
        const pemSubjKeySave = getPenangguhanSuspectStorageKey(primaryTargetObj);
        const existingPemRoot =
          existingRefs.pembantaranLanjutan && typeof existingRefs.pembantaranLanjutan === 'object'
            ? existingRefs.pembantaranLanjutan
            : {};
        const pemSavePayload = {
          ...(existingPemRoot[pemSubjKeySave] && typeof existingPemRoot[pemSubjKeySave] === 'object' ? existingPemRoot[pemSubjKeySave] : {}),
          ...formValues
        };
        if (pemSaveCfg.subtype === '14_MOHON_RAWAT_INAP') {
          pemSavePayload.NO_SURAT_RAWAT_INAP = docNo;
          pemSavePayload.TGL_SURAT_RAWAT_INAP = docDate;
        } else if (pemSaveCfg.subtype === '15_SPRIN_BA_BANTAR') {
          pemSavePayload.NO_SPRIN_BANTAR_HAN = docNo;
          pemSavePayload.TGL_SPRIN_BANTAR_HAN = docDate;
        } else if (pemSaveCfg.subtype === '18_SPRIN_BA_CABUT_BANTAR') {
          pemSavePayload.NO_SPRIN_CABUT_BANTAR_HAN = docNo;
          pemSavePayload.TGL_SPRIN_CABUT_BANTAR_HAN = docDate;
        } else if (pemSaveCfg.subtype === '20_SPRIN_BA_LANJUTAN') {
          pemSavePayload.NO_SPRIN_HAN_LANJUTAN = docNo;
          pemSavePayload.TGL_SPRIN_HAN_LANJUTAN = docDate;
        }
        const mergedPemScoped = writePembantaranDraft(currentCase, primaryTargetObj, pemSavePayload);
        updatedRefs.pembantaranLanjutan = {
          ...existingPemRoot,
          [pemSubjKeySave]: mergedPemScoped
        };
      }

      const pengSaveCfg = getPenghentianRjConfig(tplCode || canonicalCode, tplTitle);
      if (pengSaveCfg.isPenghentianRjDoc || canonicalCode === 'SPRIN_SIDIK_LANJUTAN') {
        const existingPengRoot =
          existingRefs.penghentianRj && typeof existingRefs.penghentianRj === 'object'
            ? existingRefs.penghentianRj
            : {};
        const pengSavePayload = {
          ...existingPengRoot,
          ...formValues
        };
        if (['23_SPRIN_HENTI', '28_SPRIN_HENTI_GELAR', '33_SPRIN_HENTI_SIDIK_RJ', 'SP_HENTI_SIDIK'].includes(pengSaveCfg.subtype)) {
          pengSavePayload.NO_SP_HENTI_SIDIK = docNo;
          pengSavePayload.TGL_SP_HENTI_SIDIK = docDate;
        } else if (['24_TAP_HENTI', '29_TAP_HENTI_GELAR', '34_TAP_HENTI_SIDIK_RJ', 'TAP_HENTI_SIDIK'].includes(pengSaveCfg.subtype)) {
          pengSavePayload.NO_TAP_HENTI_SIDIK = docNo;
          pengSavePayload.TGL_TAP_HENTI_SIDIK = docDate;
        } else if (pengSaveCfg.subtype === '27_TAP_CABUT_HENTI') {
          pengSavePayload.NO_TAP_CABUT_HENTI_SIDIK = docNo;
          pengSavePayload.TGL_TAP_CABUT_HENTI_SIDIK = docDate;
        } else if (pengSaveCfg.subtype === '32_TAP_HENTI_LIDIK_RJ') {
          pengSavePayload.NO_TAP_HENTI_LIDIK = docNo;
          pengSavePayload.TGL_TAP_HENTI_LIDIK = docDate;
        }
        updatedRefs.penghentianRj = writePenghentianRjDraft(currentCase, pengSavePayload);
      }

      const t6SaveCfg = getTahap6Config(tplCode || canonicalCode, tplTitle);
      if (t6SaveCfg.isTahap6Doc) {
        const existingT6Root =
          existingRefs.tahap6 && typeof existingRefs.tahap6 === 'object'
            ? existingRefs.tahap6
            : {};
        const t6SavePayload = {
          ...existingT6Root,
          ...formValues
        };
        if (t6SaveCfg.subtype === '05_BAWA_SAKSI') {
          t6SavePayload.NO_SPRIN_BAWA_SAKSI = docNo;
          t6SavePayload.TGL_SPRIN_BAWA_SAKSI = docDate;
        }
        updatedRefs.tahap6 = writeTahap6Draft(currentCase, t6SavePayload);
      }

      const t7SaveCfg = getTahap7Config(tplCode || canonicalCode, tplTitle);
      if (t7SaveCfg.isTahap7Doc) {
        if (t7SaveCfg.isDpoGroup) {
          const existingDpoRoot =
            existingRefs.dpo && typeof existingRefs.dpo === 'object'
              ? existingRefs.dpo
              : {};
          const dpoSubjKeySave = getPenangguhanSuspectStorageKey(primaryTargetObj);
          const existingDpoScoped =
            existingDpoRoot[dpoSubjKeySave] && typeof existingDpoRoot[dpoSubjKeySave] === 'object'
              ? existingDpoRoot[dpoSubjKeySave]
              : {};
          const dpoSavePayload = {
            ...existingDpoScoped,
            ...formValues
          };
          if (t7SaveCfg.subtype === '04_DPO') {
            dpoSavePayload.NO_DPO = docNo;
            dpoSavePayload.TGL_DPO = docDate;
          } else if (t7SaveCfg.subtype === '05_BANTUAN_DPO') {
            dpoSavePayload.NO_SURAT_BANTUAN_DPO = docNo;
            dpoSavePayload.TGL_SURAT_BANTUAN_DPO = docDate;
          } else if (t7SaveCfg.subtype === '08_CABUT_DPO') {
            dpoSavePayload.NO_CABUT_DPO = docNo;
            dpoSavePayload.TGL_CABUT_DPO = docDate;
          }
          const mergedDpoScoped = writeDpoDraft(currentCase, primaryTargetObj, dpoSavePayload);
          updatedRefs.dpo = {
            ...existingDpoRoot,
            [dpoSubjKeySave]: mergedDpoScoped
          };
          if (primaryTargetObj && typeof primaryTargetObj === 'object') {
            primaryTargetObj.dpo_data = { ...(primaryTargetObj.dpo_data || {}), ...mergedDpoScoped };
          }
        } else if (t7SaveCfg.isDpbGroup) {
          const existingDpbRoot =
            existingRefs.dpb && typeof existingRefs.dpb === 'object'
              ? existingRefs.dpb
              : {};
          const dpbSavePayload = {
            ...existingDpbRoot,
            ...formValues
          };
          if (t7SaveCfg.subtype === '10_DPB') {
            dpbSavePayload.NO_DPB = docNo;
            dpbSavePayload.TGL_DPB = docDate;
          } else if (t7SaveCfg.subtype === '11_BANTUAN_DPB') {
            dpbSavePayload.NO_SURAT_BANTUAN_DPB = docNo;
            dpbSavePayload.TGL_SURAT_BANTUAN_DPB = docDate;
          } else if (t7SaveCfg.subtype === '14_CABUT_DPB') {
            dpbSavePayload.NO_CABUT_DPB = docNo;
            dpbSavePayload.TGL_CABUT_DPB = docDate;
          }
          updatedRefs.dpb = writeDpbDraft(currentCase, dpbSavePayload);
        } else {
          const existingT7CaseRoot =
            existingRefs.tahap7Case && typeof existingRefs.tahap7Case === 'object'
              ? existingRefs.tahap7Case
              : {};
          updatedRefs.tahap7Case = writeTahap7CaseDraft(currentCase, {
            ...existingT7CaseRoot,
            ...formValues
          });
        }
      }

      const t8SaveCfg = getTahap8Config(tplCode || canonicalCode, tplTitle);
      if (t8SaveCfg.isTahap8Doc) {
        if (isBaHakSubjectFlowCode(canonicalCode)) {
          writeBaHakSubjectDraft(window.localStorage, currentCase.id, s383Witness?.id, canonicalCode, formValues, baHakActiveRole);
        } else if (t8SaveCfg.perSuspect) {
          const existingT8Root =
            existingRefs.tahap8Suspect && typeof existingRefs.tahap8Suspect === 'object'
              ? existingRefs.tahap8Suspect
              : {};
          const t8SubjKeySave = getPenangguhanSuspectStorageKey(primaryTargetObj);
          const existingT8Scoped =
            existingT8Root[t8SubjKeySave] && typeof existingT8Root[t8SubjKeySave] === 'object'
              ? existingT8Root[t8SubjKeySave]
              : {};
          const mergedT8Scoped = writeTahap8TskDraft(currentCase, primaryTargetObj, {
            ...existingT8Scoped,
            ...formValues
          });
          updatedRefs.tahap8Suspect = {
            ...existingT8Root,
            [t8SubjKeySave]: mergedT8Scoped
          };
          if (t8SaveCfg.needsPemulihanHak && (formValues.NO_PUTUSAN_PRAPID || formValues.TGL_PUTUSAN_PRAPID)) {
            const existingPrRoot =
              existingRefs.penghentianRj && typeof existingRefs.penghentianRj === 'object'
                ? existingRefs.penghentianRj
                : {};
            updatedRefs.penghentianRj = writePenghentianRjDraft(currentCase, {
              ...existingPrRoot,
              ...(formValues.NO_PUTUSAN_PRAPID ? { NO_PUTUSAN_PRAPID: formValues.NO_PUTUSAN_PRAPID } : {}),
              ...(formValues.TGL_PUTUSAN_PRAPID ? { TGL_PUTUSAN_PRAPID: formValues.TGL_PUTUSAN_PRAPID } : {})
            });
          }
        } else {
          const existingT8CaseRoot =
            existingRefs.tahap8Case && typeof existingRefs.tahap8Case === 'object'
              ? existingRefs.tahap8Case
              : {};
          updatedRefs.tahap8Case = writeTahap8CaseDraft(currentCase, {
            ...existingT8CaseRoot,
            ...formValues
          });
        }
      }

      const spdpVarianSaveCfg = getSpdpVarianConfig(
        (currentTemplate?.code || currentTemplate?.template_code || canonicalCode || '').toUpperCase().trim(),
        currentTemplate?.title || currentTemplate?.name || ''
      );
      if (spdpVarianSaveCfg.isSpdpVarianDoc && currentCase?.id) {
        const existingSpdpVarianRoot =
          existingRefs.spdpVarian && typeof existingRefs.spdpVarian === 'object'
            ? existingRefs.spdpVarian
            : {};
        updatedRefs.spdpVarian = writeSpdpVarianDraft(currentCase, {
          ...existingSpdpVarianRoot,
          ...formValues
        });
      }

      const rjSp3SaveCfg = getRjSp3BatchConfig(
        (currentTemplate?.code || currentTemplate?.template_code || canonicalCode || '').toUpperCase().trim(),
        currentTemplate?.title || currentTemplate?.name || ''
      );
      if (rjSp3SaveCfg.isRjSp3Doc && currentCase?.id) {
        const existingRjSp3Root =
          existingRefs.rjSp3Batch && typeof existingRefs.rjSp3Batch === 'object'
            ? existingRefs.rjSp3Batch
            : {};
        const rjSavePayload = {
          ...existingRjSp3Root,
          ...formValues
        };
        if (rjSp3SaveCfg.subtype === '03_ND_PERSETUJUAN_GELAR_RJ') {
          rjSavePayload.NO_ND_PERSETUJUAN_GELAR = docNo;
          rjSavePayload.TGL_ND_PERSETUJUAN_GELAR = docDate;
        } else if (rjSp3SaveCfg.subtype === '04_ND_UNDANGAN_GELAR_RJ') {
          rjSavePayload.NO_ND_UNDANGAN_GELAR = docNo;
          rjSavePayload.TGL_ND_UNDANGAN_GELAR = docDate;
        } else if (rjSp3SaveCfg.subtype === '06_LHGP_KHUSUS_RJ') {
          rjSavePayload.NO_LHGP_RJ = docNo;
          rjSavePayload.TGL_LHGP_RJ = docDate;
        } else if (rjSp3SaveCfg.subtype === '07_DISPOSISI_KAPOLRES_RJ') {
          rjSavePayload.TGL_DISPOSISI_KAPOLRES = docDate;
        } else if (rjSp3SaveCfg.subtype === '09_CABUT_LP_KORBAN') {
          rjSavePayload.TGL_PERMOHONAN_KORBAN = docDate;
        } else if (rjSp3SaveCfg.subtype === '10_MOHON_HENTI_TSK') {
          rjSavePayload.TGL_PERMOHONAN_TERSANGKA = docDate;
        } else if (rjSp3SaveCfg.subtype === '11_KESEPAKATAN_DAMAI') {
          rjSavePayload.TGL_KESEPAKATAN_DAMAI = docDate;
        } else if (rjSp3SaveCfg.subtype === '12_KESEPAKATAN_RJ') {
          rjSavePayload.TGL_KESEPAKATAN_RJ = docDate;
        }
        updatedRefs.rjSp3Batch = writeRjSp3BatchDraft(currentCase, rjSavePayload);
      }

      // Kirim HANYA kolom asli sesuai DDL tabel public.cases
      const caseUpdatePayload = {
        references: updatedRefs,
        updated_at: new Date().toISOString()
      };
      if (isTapTsk && hasExplicitTerlaporArray(currentCase)) {
        caseUpdatePayload.nama_terlapor = currentCase.nama_terlapor || '';
        caseUpdatePayload.terlapor_name = currentCase.terlapor_name || '';
      }
      if (canonicalCode === 'SPRIN_SIDIK' || canonicalCode === 'SPRIN_SIDIK_MORE_5') {
        caseUpdatePayload.no_sprin_sidik = docNo;
      } else if (
        canonicalCode === 'SPDP_TSK' ||
        canonicalCode === 'SPDP_TERLAPOR' ||
        canonicalCode === 'SPDP_TANPA_TERSANGKA' ||
        canonicalCode === 'SPDP_LIDIK_ANON' ||
        canonicalCode === 'SPDP_KORPORASI' ||
        canonicalCode === 'SPDP'
      ) {
        caseUpdatePayload.no_spdp = docNo;
      } else if (canonicalCode === 'P21_KN') {
        caseUpdatePayload.no_p21_kn = docNo;
      }

      const { error: caseErr } = await supabase
        .from('cases')
        .update(caseUpdatePayload)
        .eq('id', currentCase.id);

      if (caseErr) {
        console.error('[Mindik] Gagal update cases:', caseErr.message);
      }

      // Perbarui state lokal currentCase
      if (currentCase) {
        if (caseUpdatePayload.no_sprin_sidik) currentCase.no_sprin_sidik = caseUpdatePayload.no_sprin_sidik;
        if (caseUpdatePayload.no_spdp) currentCase.no_spdp = caseUpdatePayload.no_spdp;
        if (caseUpdatePayload.no_p21_kn) currentCase.no_p21_kn = caseUpdatePayload.no_p21_kn;
        if (canonicalCode === 'SPGAS_SIDIK' || canonicalCode === 'SPGAS_SIDIK_MORE_5') {
          currentCase.no_sprin_gas_sidik = docNo;
        }
        currentCase.references = updatedRefs;
      }

      setIsSaved(true);
      triggerDocGeneratedEffects(canonicalCode);
      if (dbSaveError) {
        setFeedbackNotice({
          type: 'warning',
          message: `Dokumen disimpan ke arsip lokal, namun Supabase menolak penyimpanan server: ${dbSaveError.message || JSON.stringify(dbSaveError)}`
        });
      } else {
        setFeedbackNotice({
          type: 'success',
          message: `Arsip '${tplTitle}' berhasil disimpan ke database Supabase & riwayat perkara.`
        });
      }

      if (onSaveDocument) {
        onSaveDocument(savedDoc ? { ...savedDoc, _skipDbUpsert: true } : { ...hydratedDocForUi, _skipDbUpsert: true });
      }
      return true;
    } catch (err) {
      console.error('[MindikGeneratorView] Gagal menyimpan arsip:', err);
      setFeedbackNotice({
        type: 'error',
        message: `Gagal menyimpan dokumen: ${err.message || 'Terjadi kesalahan sistem.'}`
      });
      return false;
    } finally {
      setIsSaving(false);
    }
  };

  // Unduh Berkas Fisik .docx ke Komputer Pengguna
  const handleDownloadDocx = async () => {
    if (!currentCase || !currentTemplate) return;
    if (s383IsWitnessFlow) return;
    if (missingKorwasSatker(currentTemplate, formValues)) {
      setFeedbackNotice({ type: 'warning', message: 'Lengkapi Satker PPNS sebelum menyimpan atau mengunduh dokumen.' });
      return;
    }
    const atasanGuardDl = checkMissingAtasanSigner({
      template: currentTemplate,
      formValues,
      activeCase: currentCase,
      personnelList: personnel,
      archivedDocs: activeCaseDocs
    });
    if (atasanGuardDl.missing) {
      setFeedbackNotice({ type: 'error', message: atasanGuardDl.message });
      return;
    }
    const tapGuardDl = validateSuspectTapRules({
      template: currentTemplate,
      activeCase: currentCase,
      archivedDocs: activeCaseDocs,
      targetSuspects: targetSuspectsForTapGuard,
      enforceMissingTap: !unlockAllPrerequisites
    });
    if (tapGuardDl.blocked) {
      setFeedbackNotice({ type: 'error', message: tapGuardDl.message });
      return;
    }
    const s383DownloadContext = { ...s383ContextRef.current };
    if (!await verifyS383FinalAction()) return;
    const isAllowedNow = unlockAllPrerequisites || activeChainStatus.allowed;
    if (!isAllowedNow) {
      setFeedbackNotice({
        type: 'warning',
        message: `Dokumen terkunci: ${activeChainStatus.reason}`
      });
      return;
    }
    if (penyitaanValidationMessage) {
      setFeedbackNotice({ type: 'warning', message: penyitaanValidationMessage });
      return;
    }
    if ((!isDocNoNumber && !isValidOfficialDocNumber(formValues.NOMOR_SURAT)) || !formValues.TANGGAL_SURAT) {
      setFeedbackNotice({
        type: 'warning',
        message: isDocNoNumber
          ? 'Lengkapi Tanggal Surat terlebih dahulu sebelum menyimpan atau mengunduh .docx.'
          : 'Lengkapi Nomor Surat resmi (tanpa placeholder "....") dan Tanggal Surat sebelum menyimpan atau mengunduh .docx.'
      });
      return;
    }

    const canonicalTemplateCode = toCanonicalMindikCode(
      currentTemplate.code || currentTemplate.template_code || selectedTemplateCode,
      currentTemplate.title || currentTemplate.name || ''
    );
    const templateUsesBaSignerJabatan = (Array.isArray(currentTemplate.dynamic_fields) ? currentTemplate.dynamic_fields : [])
      .some((field) => String(field?.field_key || field?.key || '').toUpperCase() === 'PENANDATANGAN_BA_JABATAN');
    if (templateUsesBaSignerJabatan && !String(formValues.PENYIDIK_JABATAN || currentCase?.penyidik_1_jabatan || '').trim()) {
      setFeedbackNotice({
        type: 'warning',
        message: 'Lengkapi jabatan personel penandatangan BA sebelum mengunduh .docx.'
      });
      return;
    }
    if (canonicalTemplateCode === 'SPRIN_BAWA_LEWAT_KAP') {
      const tempat = String(formValues.TEMPAT_BAWA_HADAP || '').trim();
      const tanggal = toIsoDateString(formValues.TANGGAL_PELAKSANAAN_BAWA_HADAP_DATE || '');
      const jam = String(formValues.WAKTU_BAWA_HADAP_TIME || '').trim();
      if (!tempat || !tanggal || !/^([01]\d|2[0-3]):[0-5]\d$/.test(jam)) {
        setFeedbackNotice({
          type: 'warning',
          message: 'Lengkapi tempat, tanggal pelaksanaan, dan jam pelaksanaan (WITA) untuk Sprin Membawa/Menghadapkan Tersangka sebelum mengunduh .docx.'
        });
        return;
      }
    }

    setIsGenerating(true);
    setFeedbackNotice(null);

    try {
      // 1. Pastikan arsip tersimpan bila belum disimpan (tidak pernah menimpa arsip dengan nomor '....')
      if (!isSaved) {
        const savedOk = await handleSaveArchive();
        if (!savedOk) return;
      }

      if (s383IsWitnessFlow && JSON.stringify(s383ContextRef.current) !== JSON.stringify(s383DownloadContext)) {
        setFeedbackNotice({ type: 'warning', message: 'Perkara, saksi, atau identitas berubah; unduhan dibatalkan.' });
        return;
      }

      // 2. Generate dan Unduh (kirim docDate eksplisit dari formValues.TANGGAL_SURAT terbaru)
      const activeDocDate = toIsoDateString(formValues.TANGGAL_SURAT || formValues.DOC_DATE || formValues.TGL_SURAT)
        || formValues.TANGGAL_SURAT
        || '';
      const s383LockedFields = s383IsWitnessFlow && s383Witness
        ? {
            ...(baHakActiveRole === 'Saksi' ? buildPerson11Tags({ ...s383Witness, _category: 'SAKSI' }, 'SAKSI') : {}),
            ...(baHakActiveRole === 'Korban' ? buildPerson11Tags({ ...s383Witness, _category: 'PELAPOR' }, 'KORBAN') : {}),
            ...buildPerson11Tags({ ...s383Witness, _category: baHakActiveRole.toUpperCase() }, 'PIHAK'),
            __SELECTED_SUBJECTS__: [{ ...s383Witness, _category: baHakActiveRole.toUpperCase() }],
            __BA_HAK_SUBJECT_ID__: String(s383Witness.id),
            __BA_HAK_SUBJECT_ROLE__: baHakActiveRole,
            ...(baHakActiveRole === 'Saksi' ? { __S383_WITNESS_ID__: String(s383Witness.id) } : {}),
            STATUS_PIHAK_HAK: baHakActiveRole,
            NOMOR_SURAT: '',
            nomor_surat: '',
            DOC_NO: '',
            doc_no: ''
          }
        : (isDocNoNumber ? { NOMOR_SURAT: '', nomor_surat: '', DOC_NO: '', doc_no: '' } : {});
      const dlRes = await generateAndDownloadDocx({
        template: currentTemplate,
        activeCase: s383CaseForRender,
        activeSuspect: s383IsWitnessFlow
          ? (activeCanonicalCode === BA_HAK_TERSANGKA_CODE ? s383Witness : null)
          : activeSuspect,
        suspectsList: s383IsWitnessFlow
          ? (activeCanonicalCode === BA_HAK_TERSANGKA_CODE && s383Witness ? [s383Witness] : [])
          : caseSuspects,
        formValues: {
          ...formValues,
          ...s383LockedFields,
          TANGGAL_SURAT: activeDocDate,
          tanggal_surat: activeDocDate,
          DOC_DATE: activeDocDate,
          doc_date: activeDocDate,
          TGL_SURAT: activeDocDate,
          tgl_surat: activeDocDate
        },
        docDate: activeDocDate,
        personnelList: personnel,
        archivedDocs: activeCaseDocs
      });

      const canonicalNow = toCanonicalMindikCode(
        currentTemplate?.code || currentTemplate?.template_code || selectedTemplateCode,
        currentTemplate?.title || currentTemplate?.name || ''
      );
      triggerDocGeneratedEffects(canonicalNow);
      const autoCfg = PARENT_TO_AUTO_OPEN_BRANCH[canonicalNow];
      const downloadedLabel = dlRes?.filename ? `'${dlRes.filename}'` : '.docx';
      setFeedbackNotice({
        type: 'success',
        message: autoCfg?.message
          ? `Arsip tersimpan & berkas ${downloadedLabel} terunduh. ${autoCfg.message}`
          : `Arsip berhasil disimpan & berkas ${downloadedLabel} terunduh.`
      });
    } catch (err) {
      console.error('[MindikGeneratorView] Gagal membuat file docx:', err);
      setFeedbackNotice({
        type: 'error',
        message: `Gagal men-generate file: ${err.message || 'Periksa kelengkapan template fisik di Template Studio.'}`
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const atasanSignerCheck = checkMissingAtasanSigner({
    template: currentTemplate,
    formValues,
    activeCase: currentCase,
    personnelList: personnel,
    archivedDocs: activeCaseDocs
  });
  const tapRuleCheck = validateSuspectTapRules({
    template: currentTemplate,
    activeCase: currentCase,
    archivedDocs: activeCaseDocs,
    targetSuspects: targetSuspectsForTapGuard,
    enforceMissingTap: !unlockAllPrerequisites
  });

  const hasValidDocNo = isDocNoNumber ? true : isValidOfficialDocNumber(formValues.NOMOR_SURAT);
  const hasValidDocDate = Boolean(formValues.TANGGAL_SURAT);
  const effectiveChainAllowed = unlockAllPrerequisites || activeChainStatus.allowed;
  const sanitizedChainReason = activeChainStatus.reason || 'Syarat formil KUHAP belum terpenuhi.';
  const hasPhysicalTemplateFile = Boolean(currentTemplate?.file_path || currentTemplate?.file_url);
  const missingPhysicalTemplateMessage =
    activePenyitaanCfg.isPenyitaanS17Doc && !hasPhysicalTemplateFile
      ? `Template .docx ${activeCanonicalCode || 'S-17'} belum diunggah di Template Studio.`
      : '';
  const canSaveOrDownload = Boolean(
    effectiveChainAllowed &&
    hasValidDocNo &&
    hasValidDocDate &&
    !atasanSignerCheck.missing &&
    !tapRuleCheck.blocked &&
    !penyitaanValidationMessage
  );
  const canDownloadDocxAction = Boolean(canSaveOrDownload && (!activePenyitaanCfg.isPenyitaanS17Doc || hasPhysicalTemplateFile));
  const actionDisabledTooltip = tapRuleCheck.blocked
    ? tapRuleCheck.message
    : atasanSignerCheck.missing
      ? atasanSignerCheck.message
      : penyitaanValidationMessage
        ? penyitaanValidationMessage
        : !effectiveChainAllowed
          ? sanitizedChainReason
          : !hasValidDocNo
            ? 'Lengkapi Nomor Surat resmi (tidak boleh mengandung ....).'
            : !hasValidDocDate
              ? 'Pilih Tanggal Surat terlebih dahulu.'
              : missingPhysicalTemplateMessage;
  const penyitaanBlockingReasons = useMemo(() => {
    if (!activePenyitaanCfg.isPenyitaanS17Doc) return [];
    const reasons = [];
    if (!effectiveChainAllowed) reasons.push(sanitizedChainReason);
    if (missingPhysicalTemplateMessage) reasons.push(missingPhysicalTemplateMessage);
    if (penyitaanValidationMessage) reasons.push(penyitaanValidationMessage);
    if (!hasValidDocNo) reasons.push('Lengkapi Nomor Surat resmi (tanpa placeholder "....").');
    if (!hasValidDocDate) reasons.push('Pilih Tanggal Surat terlebih dahulu.');
    if (atasanSignerCheck.missing) reasons.push(atasanSignerCheck.message);
    if (tapRuleCheck.blocked) reasons.push(tapRuleCheck.message);
    return reasons;
  }, [
    activePenyitaanCfg.isPenyitaanS17Doc,
    effectiveChainAllowed,
    sanitizedChainReason,
    missingPhysicalTemplateMessage,
    penyitaanValidationMessage,
    hasValidDocNo,
    hasValidDocDate,
    atasanSignerCheck.missing,
    atasanSignerCheck.message,
    tapRuleCheck.blocked,
    tapRuleCheck.message
  ]);

  return (
    <div
      className="mindik-generator-view"
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '14px',
        minHeight: '100%',
        padding: '18px 22px 28px',
        background: '#0B0E14',
        color: '#FFFFFF'
      }}
    >
      {/* --- HEADER KOMPAK & AKSES ADMIN --- */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '12px',
        padding: '12px 16px',
        background: 'linear-gradient(135deg, #161D2A 0%, #11161F 100%)',
        borderRadius: '12px',
        border: '1px solid rgba(148, 163, 184, 0.16)',
        borderLeft: '3px solid #FF2A2A'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
          <div style={{
            width: '38px',
            height: '38px',
            borderRadius: '9px',
            background: '#FF2A2A',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 4px 16px rgba(255, 42, 42, 0.35)',
            flexShrink: 0
          }}>
            <FileSignature size={20} color="#FFFFFF" />
          </div>
          <div style={{ minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <h2 className="heading-font" style={{ fontSize: '15.5px', fontWeight: 800, margin: 0, color: '#FFFFFF', letterSpacing: '0.04em' }}>
                GENERATOR MINDIK PRO-JUSTITIA
              </h2>
              <span style={{
                background: 'rgba(255, 42, 42, 0.14)',
                color: '#FF3B3B',
                border: '1px solid rgba(255, 42, 42, 0.45)',
                padding: '1px 8px',
                borderRadius: '6px',
                fontSize: '10px',
                fontWeight: 800,
                letterSpacing: '0.05em'
              }}>
                ISOLASI LP AKTIF
              </span>
            </div>
            <p style={{ margin: '2px 0 0', fontSize: '11.5px', color: '#94A3B8' }}>
              Administrasi Penyidikan terisolasi per Laporan Polisi dengan mesin rantai formil KUHAP.
            </p>
          </div>
        </div>

        {isSuperAdmin && onOpenTemplateStudio && (
          <button
            type="button"
            onClick={onOpenTemplateStudio}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '7px',
              padding: '7px 12px',
              borderRadius: '8px',
              background: '#11161F',
              border: '1px solid rgba(148, 163, 184, 0.25)',
              color: '#FFFFFF',
              fontSize: '12px',
              fontWeight: 700,
              cursor: 'pointer'
            }}
          >
            <Layers size={14} color="#FF2A2A" />
            <span>Kelola Template Studio</span>
          </button>
        )}
      </div>

      {/* --- FEEDBACK NOTICE BANNER --- */}
      {feedbackNotice && (
        <div style={{
          padding: '10px 14px',
          borderRadius: '9px',
          fontSize: '12.5px',
          fontWeight: 600,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '10px',
          background: feedbackNotice.type === 'success'
            ? 'rgba(16, 185, 129, 0.12)'
            : (feedbackNotice.type === 'warning' ? 'rgba(245, 158, 11, 0.12)' : 'rgba(255, 42, 42, 0.16)'),
          border: `1px solid ${feedbackNotice.type === 'success'
            ? 'rgba(16, 185, 129, 0.45)'
            : (feedbackNotice.type === 'warning' ? 'rgba(245, 158, 11, 0.45)' : '#FF2A2A')}`,
          color: feedbackNotice.type === 'success'
            ? '#FFFFFF'
            : (feedbackNotice.type === 'warning' ? '#FDE68A' : '#FCA5A5')
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            {feedbackNotice.type === 'success' && <CheckCircle2 size={16} color="#10B981" />}
            {feedbackNotice.type === 'warning' && <AlertTriangle size={16} color="#F59E0B" />}
            {feedbackNotice.type === 'error' && <AlertCircle size={16} color="#FF2A2A" />}
            <span>{feedbackNotice.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedbackNotice(null)}
            style={{ background: 'transparent', border: 'none', color: '#94A3B8', cursor: 'pointer', padding: '2px' }}
            aria-label="Tutup notifikasi"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* --- 1. COMMAND STRIP BARIS ATAS (1 BARIS PADAT) --- */}
      <div style={{
        background: '#11161F',
        borderRadius: '11px',
        border: '1px solid rgba(148, 163, 184, 0.16)',
        padding: '10px 14px',
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '12px'
      }}>
        {/* Kiri: Quick Search + Dropdown Pilih LP */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: '1 1 360px', minWidth: 0 }}>
          <div style={{ position: 'relative', width: '165px', flexShrink: 0 }}>
            <Search size={13} color="#94A3B8" style={{ position: 'absolute', left: '9px', top: '50%', transform: 'translateY(-50%)' }} />
            <input
              type="text"
              placeholder="Cari LP / Pelapor..."
              value={caseSearchQuery ?? ''}
              onChange={(e) => setCaseSearchQuery(e.target.value)}
              className="form-input"
              style={{
                width: '100%',
                height: '34px',
                paddingLeft: '28px',
                paddingRight: '8px',
                fontSize: '12px',
                background: '#0B0E14',
                borderColor: 'rgba(148, 163, 184, 0.22)',
                color: '#FFFFFF'
              }}
            />
          </div>

          <select
            value={selectedCaseId ?? ''}
            onChange={(e) => setSelectedCaseId(e.target.value)}
            className="form-select"
            style={{
              flex: 1,
              minWidth: '200px',
              height: '34px',
              background: '#0B0E14',
              borderColor: 'rgba(148, 163, 184, 0.24)',
              color: '#FFFFFF',
              fontWeight: 700,
              fontSize: '12.5px',
              padding: '0 10px'
            }}
          >
            {filteredCases.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nomor_lp || c.no_lp || `Perkara #${String(c.id).substring(0, 8)}`} — {c.crime_category || c.kasus || 'Tindak Pidana'}
              </option>
            ))}
          </select>
        </div>

        {/* Tengah: Ringkasan 1 Baris */}
        {currentCase && (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '14px',
            flexWrap: 'wrap',
            fontSize: '11.5px',
            color: '#CBD5E1',
            padding: '5px 12px',
            borderRadius: '8px',
            background: '#0B0E14',
            border: '1px solid rgba(148, 163, 184, 0.14)'
          }}>
            <span>
              <strong style={{ color: '#94A3B8', fontWeight: 600 }}>Pelapor:</strong>{' '}
              <span style={{ color: '#FFFFFF', fontWeight: 700 }}>
                {currentCase.pelapor || currentCase.nama_pelapor || currentCase.pelapor_name || '-'}
              </span>
            </span>
            <span style={{ color: 'rgba(148, 163, 184, 0.3)' }}>|</span>
            <span>
              <strong style={{ color: '#94A3B8', fontWeight: 600 }}>Tgl LP:</strong>{' '}
              <span style={{ color: '#FFFFFF', fontWeight: 700 }}>
                {formatTanggalIndonesia(currentCase.tanggal_lp || currentCase.sprin_date) || '-'}
              </span>
            </span>
            <span style={{ color: 'rgba(148, 163, 184, 0.3)' }}>|</span>
            <span style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              color: validDocsCount > 0 ? '#10B981' : '#94A3B8',
              fontWeight: 700
            }}>
              <CheckCircle2 size={13} color={validDocsCount > 0 ? '#10B981' : '#64748B'} />
              {isLoadingDocs ? 'Memuat...' : `${validDocsCount} Dokumen Dibuat`}
            </span>
          </div>
        )}

        {/* Kanan: 2 Tombol Popup Detail Perkara & Tim Penyidik */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
          <button
            type="button"
            onClick={() => setIsCaseDetailModalOpen(true)}
            disabled={!currentCase}
            style={{
              height: '34px',
              padding: '0 11px',
              borderRadius: '8px',
              background: '#161D2A',
              border: '1px solid rgba(148, 163, 184, 0.25)',
              color: '#FFFFFF',
              fontSize: '11.5px',
              fontWeight: 700,
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              cursor: currentCase ? 'pointer' : 'not-allowed'
            }}
          >
            <Briefcase size={13} color="#FF2A2A" />
            <span>Detail Perkara</span>
          </button>

          <button
            type="button"
            onClick={() => setIsTeamModalOpen(true)}
            disabled={!currentCase}
            style={{
              height: '34px',
              padding: '0 11px',
              borderRadius: '8px',
              background: '#161D2A',
              border: '1px solid rgba(148, 163, 184, 0.25)',
              color: '#FFFFFF',
              fontSize: '11.5px',
              fontWeight: 700,
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              cursor: currentCase ? 'pointer' : 'not-allowed'
            }}
          >
            <Users size={13} color="#FF2A2A" />
            <span>Tim Penyidik ({inheritedTeamMembers.length})</span>
          </button>
        </div>
      </div>

      {/* --- 2. WORKSPACE 2 KOLOM: POHON MINDIK AKORDEON PROGRESIF & INSPECTOR FORM --- */}
      <div className="mtree-root">
        <MindikSuspectSwitcher
          suspects={allCaseSubjects.tersangka.length > 0 ? allCaseSubjects.tersangka : caseSuspects}
          selectedSuspectId={selectedSuspectId}
          activeCaseDocs={activeCaseDocs}
          onSelectSuspect={handleSelectSuspectChip}
        />

        <div className="mtree-workspace">
          <MindikTreePanel
            stages={mindikTreeStages}
            selectedTemplateCode={selectedTemplateCode}
            activeCanonicalCode={activeCanonicalCode}
            openStageId={openStageId}
            openBranchId={openBranchId}
            onToggleStage={handleToggleStageAccordion}
            onToggleBranch={handleToggleBranchAccordion}
            onSelectDoc={handleSelectTreeDoc}
            searchQuery={templateSearch}
            onSearchChange={setTemplateSearch}
            unlockAllPrerequisites={unlockAllPrerequisites}
            onToggleUnlockAll={() => setUnlockAllPrerequisites((prev) => !prev)}
            recentlyOpenedStageId={recentlyOpenedStageId}
            recentlyOpenedBranchId={recentlyOpenedBranchId}
            recentlyClickedDocCode={recentlyClickedDocCode}
            recentlyDoneDocCode={recentlyDoneDocCode}
            isLoadingTemplates={isLoadingTemplates}
          />

          <MindikInspectorContainer
            isMobile={isMobileViewport}
            isOpen={isMobileSheetOpen}
            pauseDialog={isPreviewModalOpen || isCaseDetailModalOpen || isTeamModalOpen}
            title={currentTemplate?.title || currentTemplate?.name || 'Form Dokumen Mindik'}
            onClose={() => setIsMobileSheetOpen(false)}
          >
            {/* KOLOM KANAN: FORM AKTIF DOKUMEN MINDIK */}
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '14px'
              }}
            >
              <div style={{
                background: '#11161F',
                borderRadius: '12px',
                border: '1px solid rgba(148, 163, 184, 0.16)',
                padding: '18px 20px',
                display: 'flex',
                flexDirection: 'column',
                gap: '16px'
              }}>
                {/* Header Form Dokumen Terpilih */}
                <div style={{
                  borderBottom: '1px solid rgba(148, 163, 184, 0.14)',
                  paddingBottom: '12px',
                  display: 'flex',
                  alignItems: 'flex-start',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '10px'
                }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <span style={{ fontSize: '10.5px', fontWeight: 800, color: '#94A3B8', letterSpacing: '0.06em' }}>
                        FORMULIR PENERBITAN NASKAH DINAS
                      </span>
                      {activeCanonicalCode && (
                        <span className="mono" style={{
                          fontSize: '10.5px',
                          fontWeight: 700,
                          padding: '1px 7px',
                          borderRadius: '5px',
                          background: '#161D2A',
                          color: '#CBD5E1',
                          border: '1px solid rgba(148, 163, 184, 0.2)'
                        }}>
                          {activeCanonicalCode}
                        </span>
                      )}
                      {(isCollectiveMultiSuspectTemplateActive || detectedSuspectCount > 1) && (
                        <span style={{
                          fontSize: '10.5px',
                          fontWeight: 800,
                          padding: '1.5px 9px',
                          borderRadius: '999px',
                          background: 'rgba(16, 185, 129, 0.14)',
                          border: '1px solid rgba(16, 185, 129, 0.42)',
                          color: '#6EE7B7',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '5px'
                        }}>
                          <Users size={11} color="#10B981" />
                          <span>
                            Mode Otomatis: {detectedSuspectCount} Tersangka Terdeteksi
                            {currentTemplate?._routedVariantCode ? ` (${currentTemplate._routedVariantCode})` : ''}
                          </span>
                        </span>
                      )}
                    </div>
                    <h3 className="heading-font" style={{ fontSize: '17px', fontWeight: 800, color: '#FFFFFF', margin: '4px 0 0' }}>
                      {currentTemplate?.title || currentTemplate?.name || selectedTemplateCode || 'Pilih Format Dokumen'}
                    </h3>
                  </div>

                  <span style={{
                    fontSize: '11px',
                    fontWeight: 800,
                    padding: '4px 11px',
                    borderRadius: '999px',
                    background: activeChainStatus.allowed ? 'rgba(16, 185, 129, 0.14)' : 'rgba(255, 42, 42, 0.16)',
                    border: activeChainStatus.allowed ? '1px solid rgba(16, 185, 129, 0.45)' : '1px solid rgba(255, 42, 42, 0.5)',
                    color: activeChainStatus.allowed ? '#10B981' : '#FF3B3B',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '5px'
                  }}>
                    {activeChainStatus.allowed ? <CheckCircle2 size={13} /> : <Lock size={13} />}
                    <span>{activeChainStatus.allowed ? 'Rantai Formil Terpenuhi' : 'Terkunci (Syarat Belum Lengkap)'}</span>
                  </span>
                </div>

                {/* Banner Prasyarat Terkunci / Info Rantai Formil KUHAP / Peringatan Syarat >= 9 Tahun PN 1 & PN 2 */}
                {(() => {
                  const rawCodeBanner = (currentTemplate?.code || currentTemplate?.template_code || '').toUpperCase().trim();
                  const titleBanner = currentTemplate?.title || currentTemplate?.name || '';
                  const detStageBanner = getDetentionStageConfig(rawCodeBanner || activeCanonicalCode, titleBanner);
                  const isSpHanBanner = detStageBanner.stage === 'SP_HAN';
                  const isPnBanner =
                    detStageBanner.isPnStage ||
                    /\b(PN_?1|PN_?2|KPN_?1|KPN_?2)\b/i.test(`${rawCodeBanner} ${activeCanonicalCode} ${titleBanner}`);

                  const targetSubjBanner = selectedTargetSubjects[0] || activeSuspect || caseSuspects[0] || null;
                  const targetIdBanner = targetSubjBanner?.id ? String(targetSubjBanner.id).trim() : '';
                  const targetNameBanner = String(targetSubjBanner?.nama || targetSubjBanner?.nama_lengkap || '').trim().toLowerCase();

                  const findMatchingSuspectArchiveDoc = (codesList = []) => {
                    const codeSet = new Set(codesList.map(c => toCanonicalMindikCode(c)));
                    const matching = (Array.isArray(activeCaseDocs) ? activeCaseDocs : [])
                      .filter((d) => {
                        if (!d) return false;
                        const c = toCanonicalMindikCode(d.template_code || d.code, d.doc_title || d.title);
                        const raw = String(d.template_code || d.code || '').toUpperCase().trim();
                        return codeSet.has(c) || codesList.includes(raw);
                      })
                      .filter((d) => isValidOfficialDocNumber(d.doc_number))
                      .sort((a, b) => new Date(a.created_at || 0).getTime() - new Date(b.created_at || 0).getTime());

                    if (matching.length === 0) return null;
                    for (let i = matching.length - 1; i >= 0; i--) {
                      const mv = matching[i].meta_values || {};
                      const mId = mv.target_suspect_id ? String(mv.target_suspect_id).trim() : '';
                      const mIds = Array.isArray(mv.target_suspect_ids) ? mv.target_suspect_ids.map(String) : [];
                      const mName = String(mv.target_suspect_name || mv.TERSANGKA_NAMA || mv.NAMA_TERSANGKA || '').trim().toLowerCase();
                      if (targetIdBanner && (mId === targetIdBanner || mIds.includes(targetIdBanner))) {
                        return matching[i];
                      }
                      if (targetNameBanner && mName && mName === targetNameBanner) {
                        return matching[i];
                      }
                    }
                    return matching[matching.length - 1];
                  };

                  let spHanFormalNotice = null;
                  if (activeChainStatus.allowed && isSpHanBanner) {
                    const spKapDocFound = findMatchingSuspectArchiveDoc(['SPRIN_KAP_DAN_BA', 'SPRIN_KAP', 'SP_KAP']);
                    if (!spKapDocFound) {
                      const spglTskDocFound = findMatchingSuspectArchiveDoc(['SPGL_TSK_1', 'SPGL_TSK_2', 'SPGL_TSK', 'SPRIN_BAWA_TSK_DAN_BA']);
                      if (spglTskDocFound) {
                        const spglDateStr = spglTskDocFound.formatted_date || (spglTskDocFound.tgl_surat ? formatTanggalIndonesia(spglTskDocFound.tgl_surat) : '');
                        spHanFormalNotice = {
                          type: 'success',
                          text: `Dasar formil kehadiran tersangka terpenuhi melalui Surat Panggilan Tersangka Nomor: ${spglTskDocFound.doc_number}${spglDateStr ? `, tanggal ${spglDateStr}` : ''} (SP.Kap tidak diperlukan karena tersangka hadir menghadap penyidik berdasarkan Surat Panggilan Tersangka).`
                        };
                      } else {
                        spHanFormalNotice = {
                          type: 'warning',
                          text: 'Perhatian Formil KUHAP: SP.Kap belum diterbitkan. Apabila tersangka tidak ditangkap, wajib diterbitkan Surat Panggilan Tersangka terlebih dahulu karena tersangka yang hadir menghadap penyidik harus berdasarkan Surat Perintah Penangkapan atau Surat Panggilan Tersangka.'
                        };
                      }
                    }
                  }

                  const isSpglSaksi2Banner =
                    activeCanonicalCode === 'SPGL_SAKSI_2' ||
                    rawCodeBanner === 'SPGL_SAKSI_2' ||
                    (rawCodeBanner.includes('SAKSI') && /(?:^|_)2$/.test(rawCodeBanner));
                  const isSpglTsk2Banner =
                    activeCanonicalCode === 'SPGL_TSK_2' ||
                    rawCodeBanner === 'SPGL_TSK_2' ||
                    ((rawCodeBanner.includes('TSK') || rawCodeBanner.includes('TERSANGKA')) && /(?:^|_)2$/.test(rawCodeBanner));

                  let spgl2ChainNotice = null;
                  if (activeChainStatus.allowed && (isSpglSaksi2Banner || isSpglTsk2Banner)) {
                    const targetForSpgl2 = isSpglSaksi2Banner
                      ? (selectedTargetSubjects[0] || allCaseSubjects.saksi[0] || (formValues.NAMA_SAKSI ? { nama: formValues.NAMA_SAKSI } : null))
                      : (selectedTargetSubjects[0] || activeSuspect || caseSuspects[0] || allCaseSubjects.tersangka[0] || (formValues.NAMA_TERSANGKA ? { nama: formValues.NAMA_TERSANGKA } : null));
                    const targetDisplayName = String(
                      targetForSpgl2?.nama ||
                      (isSpglSaksi2Banner ? formValues.NAMA_SAKSI : (formValues.NAMA_TERSANGKA || formValues.NAMA_TSK)) ||
                      ''
                    ).trim();
                    const resolvedCall1Banner = resolveFirstSummonsDocForSubject(
                      activeCaseDocs,
                      isSpglSaksi2Banner ? 'SAKSI' : 'TSK',
                      targetForSpgl2
                    );
                    const hasSpecificMatch = targetDisplayName
                      ? (resolvedCall1Banner.found && resolvedCall1Banner.matchedBySubject)
                      : resolvedCall1Banner.found;

                    if (hasSpecificMatch && resolvedCall1Banner.docNo) {
                      const subjLabel = resolvedCall1Banner.subjectName || targetDisplayName || (isSpglSaksi2Banner ? 'Saksi Terpilih' : 'Tersangka Terpilih');
                      spgl2ChainNotice = {
                        type: 'success',
                        text: `Rujukan Panggilan Ke-1 terhubung otomatis: Nomor ${resolvedCall1Banner.docNo}, tanggal ${resolvedCall1Banner.formattedDocDate || '-'} (a.n. ${subjLabel}).`
                      };
                    } else {
                      const roleLabel = isSpglSaksi2Banner ? 'Surat Panggilan Saksi Ke-1' : 'Surat Panggilan Tersangka Ke-1';
                      spgl2ChainNotice = {
                        type: 'warning',
                        text: targetDisplayName
                          ? `${roleLabel} atas nama ${targetDisplayName} belum ditemukan di arsip perkara ini. Silakan terbitkan Panggilan Ke-1 terlebih dahulu agar Nomor & Tanggal rujukan Panggilan Ke-1 terisi otomatis.`
                          : `${roleLabel} belum ditemukan di arsip perkara ini. Pilih subjek hukum atau terbitkan Panggilan Ke-1 terlebih dahulu.`
                      };
                    }
                  }

                  const activeTopNotice = spHanFormalNotice || spgl2ChainNotice;

                  return (
                    <>
                      {!activeChainStatus.allowed ? (
                        <div style={{
                          padding: '11px 14px',
                          borderRadius: '9px',
                          background: 'rgba(255, 42, 42, 0.12)',
                          border: '1px solid rgba(255, 42, 42, 0.42)',
                          display: 'flex',
                          alignItems: 'flex-start',
                          gap: '10px',
                          fontSize: '12px',
                          color: '#CBD5E1'
                        }}>
                          <AlertCircle size={16} color="#FF2A2A" style={{ flexShrink: 0, marginTop: '2px' }} />
                          <div>
                            <strong style={{ color: '#FFFFFF' }}>Akses Penerbitan Terkunci:</strong>
                            <div style={{ marginTop: '2px', lineHeight: 1.45 }}>{activeChainStatus.reason}</div>
                          </div>
                        </div>
                      ) : activeTopNotice ? (
                        <div style={{
                          padding: '10px 13px',
                          borderRadius: '9px',
                          background: activeTopNotice.type === 'success' ? 'rgba(16, 185, 129, 0.10)' : 'rgba(245, 158, 11, 0.10)',
                          border: activeTopNotice.type === 'success' ? '1px solid rgba(16, 185, 129, 0.38)' : '1px solid rgba(245, 158, 11, 0.38)',
                          display: 'flex',
                          alignItems: 'flex-start',
                          gap: '9px',
                          fontSize: '11.5px',
                          color: activeTopNotice.type === 'success' ? '#A7F3D0' : '#FDE68A',
                          lineHeight: 1.45
                        }}>
                          {activeTopNotice.type === 'success'
                            ? <CheckCircle2 size={15} color="#10B981" style={{ flexShrink: 0, marginTop: '1px' }} />
                            : <AlertTriangle size={15} color="#F59E0B" style={{ flexShrink: 0, marginTop: '1px' }} />}
                          <span>{activeTopNotice.text}</span>
                        </div>
                      ) : activeChainStatus.infoNotice ? (
                        <div style={{
                          padding: '9px 12px',
                          borderRadius: '8px',
                          background: 'rgba(245, 158, 11, 0.08)',
                          border: '1px solid rgba(245, 158, 11, 0.32)',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '8px',
                          fontSize: '11.5px',
                          color: '#FDE68A'
                        }}>
                          <Info size={15} color="#F59E0B" style={{ flexShrink: 0 }} />
                          <span>{activeChainStatus.infoNotice}</span>
                        </div>
                      ) : null}

                      {isPnBanner && (
                        <div style={{
                          padding: '11px 14px',
                          borderRadius: '9px',
                          background: 'linear-gradient(135deg, rgba(255, 42, 42, 0.14) 0%, rgba(245, 158, 11, 0.10) 100%)',
                          border: '1px solid rgba(255, 42, 42, 0.48)',
                          display: 'flex',
                          alignItems: 'flex-start',
                          gap: '10px',
                          fontSize: '11.5px',
                          color: '#FDE68A',
                          lineHeight: 1.48
                        }}>
                          <AlertTriangle size={16} color="#FF2A2A" style={{ flexShrink: 0, marginTop: '2px' }} />
                          <div>
                            <strong style={{ color: '#FFFFFF' }}>PERINGATAN SYARAT FORMIL PN 1 &amp; PN 2:</strong>{' '}
                            Perpanjangan penahanan oleh Ketua Pengadilan Negeri (PN Tahap 1 dan PN Tahap 2) HANYA dapat diajukan/diberikan terhadap tersangka yang disangka melakukan tindak pidana yang diancam dengan pidana penjara 9 (sembilan) tahun atau lebih (atau tindak pidana khusus yang dikecualikan undang-undang). Pastikan pasal yang disangkakan memenuhi syarat ancaman pidana ≥ 9 tahun sebelum menerbitkan administrasi ini.
                          </div>
                        </div>
                      )}
                    </>
                  );
                })()}

                {/* Input Utama: Smart Nomor Surat (No. Urut + Full Number) & Tanggal Surat */}
                <div className="grid grid-cols-1 md:grid-cols-12 gap-4" style={{
                  padding: '14px',
                  borderRadius: '10px',
                  background: '#161D2A',
                  border: '1px solid rgba(148, 163, 184, 0.16)'
                }}>
                  {isDocNoNumber ? (
                    <div className="md:col-span-7" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: '4px' }}>
                      <div style={{ fontSize: '11px', fontWeight: 700, color: '#6EE7B7', textTransform: 'uppercase', letterSpacing: '0.03em' }}>
                        Dokumen Tanpa Nomor Surat
                      </div>
                      <div style={{ fontSize: '12px', color: '#CBD5E1', lineHeight: 1.45 }}>
                        {baHakIsNoNumber
                          ? 'Berita Acara Hak tidak memakai nomor surat. Cukup pilih subjek, lengkapi Tanggal Surat, dan isi uraian BA.'
                          : 'Dokumen penyitaan (BA Penyitaan S-17.2 / STP S-17.1) tidak memakai nomor surat. Lengkapi panel penyitaan di bawah dan simpan langsung ke arsip.'}
                      </div>
                    </div>
                  ) : (
                    <div className="md:col-span-7" style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                      <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-end' }}>
                        {supportsNoUrutHelper && (
                          <div style={{ width: '105px', flexShrink: 0 }}>
                            <label className="form-label" style={{ fontSize: '11px', fontWeight: 700, color: '#CBD5E1', marginBottom: '4px', display: 'block' }}>
                              No. Urut:
                            </label>
                            <input
                              type="text"
                              placeholder="01"
                              value={noUrutInput ?? ''}
                              onChange={(e) => handleNoUrutChange(e.target.value)}
                              className="form-input mono"
                              style={{
                                width: '100%',
                                fontSize: '13px',
                                fontWeight: 700,
                                background: '#0B0E14',
                                borderColor: 'rgba(255, 42, 42, 0.45)',
                                color: '#FFFFFF',
                                textAlign: 'center'
                              }}
                            />
                          </div>
                        )}

                        <div style={{ flex: 1, minWidth: 0 }}>
                          <label className="form-label" style={{ fontSize: '11px', fontWeight: 700, color: '#CBD5E1', marginBottom: '4px', display: 'block' }}>
                            Nomor Surat Resmi:
                          </label>
                          <input
                            type="text"
                            placeholder="SP.Sidik/01/XI/RES.1.24/2026"
                            value={formValues.NOMOR_SURAT ?? ''}
                            onChange={(e) => handleInputChange('NOMOR_SURAT', e.target.value)}
                            className="form-input mono"
                            style={{
                              width: '100%',
                              fontSize: '12.5px',
                              fontWeight: 700,
                              background: '#0B0E14',
                              borderColor: hasValidDocNo ? 'rgba(16, 185, 129, 0.45)' : 'rgba(245, 158, 11, 0.55)',
                              color: '#FFFFFF'
                            }}
                          />
                        </div>
                      </div>

                      {!hasValidDocNo && (
                        <div style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                          fontSize: '11px',
                          color: '#F59E0B',
                          marginTop: '2px'
                        }}>
                          <AlertTriangle size={13} color="#F59E0B" style={{ flexShrink: 0 }} />
                          <span>
                            Nomor surat masih mengandung placeholder (<span className="mono">....</span>) atau kosong. Isi <strong>No. Urut</strong> atau lengkapi Nomor Surat sebelum menyimpan arsip.
                          </span>
                        </div>
                      )}
                    </div>
                  )}

                  <div className="md:col-span-5" style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    {(() => {
                      const rawCodeNow = (currentTemplate?.code || currentTemplate?.template_code || '').toUpperCase().trim();
                      const isSprinKapActive =
                        activeCanonicalCode === 'SPRIN_KAP' ||
                        activeCanonicalCode === 'SPRIN_KAP_DAN_BA' ||
                        rawCodeNow === 'SPRIN_KAP' ||
                        rawCodeNow === 'SPRIN_KAP_DAN_BA';
                      const masaIso = formValues.MASA_BERLAKU || (formValues.TANGGAL_SURAT ? addDaysToIsoDate(formValues.TANGGAL_SURAT, 1) : '');
                      const masaText = masaIso ? formatTanggalIndonesia(masaIso) : '-';
                      return (
                        <>
                          <label className="form-label" style={{ fontSize: '11px', fontWeight: 700, color: '#CBD5E1', marginBottom: '0', display: 'flex', alignItems: 'center', gap: '5px' }}>
                            <Calendar size={12} color="#FF2A2A" />
                            <span>{isSprinKapActive ? 'Tanggal Surat & Masa Berlaku (1×24 Jam):' : 'Tanggal Surat:'}</span>
                          </label>
                          {isSprinKapActive ? (
                            <MindikDateRangePicker
                              preset="tangkap"
                              startValue={formValues.TANGGAL_SURAT ?? ''}
                              endValue={masaIso}
                              startLabel="Tgl Surat"
                              endLabel="Berakhir 1×24 Jam"
                              onRangeChange={(s, e) => {
                                handleInputChange('TANGGAL_SURAT', s);
                                if (e) handleInputChange('MASA_BERLAKU', e);
                              }}
                            />
                          ) : (
                            <MindikDatePicker
                              value={formValues.TANGGAL_SURAT ?? ''}
                              onChange={(iso) => handleInputChange('TANGGAL_SURAT', iso)}
                              invalid={!hasValidDocDate}
                            />
                          )}
                          <div style={{ fontSize: '11px', color: '#94A3B8', marginTop: '2px' }}>
                            Tercetak di surat:{' '}
                            <strong style={{ color: '#FFFFFF' }}>
                              {formValues.TANGGAL_SURAT ? formatTanggalIndonesia(formValues.TANGGAL_SURAT) : '-'}
                            </strong>
                          </div>
                          {isSprinKapActive && (
                            <div style={{
                              marginTop: '3px',
                              padding: '4px 8px',
                              borderRadius: '6px',
                              background: 'rgba(16, 185, 129, 0.12)',
                              border: '1px solid rgba(16, 185, 129, 0.35)',
                              fontSize: '10.5px',
                              color: '#6EE7B7',
                              fontWeight: 600
                            }}>
                              Masa berlaku 1x24 jam otomatis s.d. <strong style={{ color: '#FFFFFF' }}>{masaText}</strong>
                            </div>
                          )}
                        </>
                      );
                    })()}
                  </div>
                </div>

                {/* Pemilih Subjek Hukum Kontekstual (disembunyikan pada Penyitaan S-17 dan seluruh BA Hak S-38.3 agar hanya 1 pemilih subjek tunggal) */}
                {!activePenyitaanCfg.isPenyitaanS17Doc && !activeTahap8Cfg.isTahap8Doc && (currentSubjectMode === 'none' && !showOptionalSubjectPicker ? (
                  <div style={{
                    padding: '9px 13px',
                    borderRadius: '9px',
                    background: '#0B0E14',
                    border: '1px solid rgba(148, 163, 184, 0.14)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '8px'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '7px', fontSize: '11.5px', color: '#94A3B8' }}>
                      <UserCheck size={14} color="#94A3B8" />
                      <span>Format ini otomatis mewarisi data perkara &amp; tim penyidik (pemilih subjek opsional).</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowOptionalSubjectPicker(true)}
                      style={{
                        padding: '4px 10px',
                        borderRadius: '7px',
                        background: '#161D2A',
                        border: '1px solid rgba(148, 163, 184, 0.26)',
                        color: '#CBD5E1',
                        fontSize: '11px',
                        fontWeight: 700,
                        cursor: 'pointer'
                      }}
                    >
                      Tampilkan Pemilih Subjek
                    </button>
                  </div>
                ) : (
                  <div style={{
                    padding: '12px 14px',
                    borderRadius: '10px',
                    background: '#161D2A',
                    border: '1px solid rgba(255, 42, 42, 0.30)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '10px'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
                        <Users size={14} color="#FF2A2A" />
                        <span style={{ fontSize: '11.5px', fontWeight: 800, color: '#FFFFFF', letterSpacing: '0.03em' }}>
                          PEMILIH SUBJEK HUKUM TARGET SURAT
                        </span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span style={{ fontSize: '10.5px', color: '#94A3B8' }}>
                          Otomatis mengisi biodata KUHAP pada dokumen
                        </span>
                        {currentSubjectMode === 'none' && (
                          <button
                            type="button"
                            onClick={() => setShowOptionalSubjectPicker(false)}
                            style={{
                              padding: '2px 8px',
                              borderRadius: '6px',
                              background: '#0B0E14',
                              border: '1px solid rgba(148, 163, 184, 0.24)',
                              color: '#CBD5E1',
                              fontSize: '10.5px',
                              fontWeight: 700,
                              cursor: 'pointer'
                            }}
                          >
                            Sembunyikan
                          </button>
                        )}
                      </div>
                    </div>

                    {currentSubjectMode === 'terlapor_to_tersangka' && (
                      <div style={{
                        padding: '7px 10px',
                        borderRadius: '7px',
                        background: 'rgba(255, 42, 42, 0.12)',
                        border: '1px solid rgba(255, 42, 42, 0.35)',
                        fontSize: '11px',
                        color: '#FCA5A5',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '7px'
                      }}>
                        <Sparkles size={13} color="#FF2A2A" style={{ flexShrink: 0 }} />
                        <span>
                          <strong>Mode Penetapan Tersangka:</strong> Subjek terlapor yang dipilih akan otomatis ditetapkan sebagai <strong>Tersangka</strong> pada berkas perkara saat arsip disimpan.
                        </span>
                      </div>
                    )}

                    {/* Filter Kategori Subjek */}
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                      {[
                        { id: 'ALL', label: `Semua (${allCaseSubjects.all.length})` },
                        { id: 'PELAPOR', label: `Pelapor/Korban (${allCaseSubjects.pelapor.length})` },
                        { id: 'SAKSI', label: `Saksi (${allCaseSubjects.saksi.length})` },
                        { id: 'TERLAPOR', label: `Terlapor/Calon Tsk (${allCaseSubjects.terlapor.length})` },
                        { id: 'TERSANGKA', label: `Tersangka (${allCaseSubjects.tersangka.length})` },
                      ].map((cat) => {
                        const isCatActive = selectedSubjectCategory === cat.id;
                        return (
                          <button
                            key={cat.id}
                            type="button"
                            onClick={() => setSelectedSubjectCategory(cat.id)}
                            style={{
                              padding: '4px 10px',
                              borderRadius: '999px',
                              fontSize: '10.5px',
                              fontWeight: 700,
                              cursor: 'pointer',
                              background: isCatActive ? '#FF2A2A' : '#0B0E14',
                              color: isCatActive ? '#FFFFFF' : '#CBD5E1',
                              border: isCatActive ? '1px solid #FF2A2A' : '1px solid rgba(148, 163, 184, 0.2)'
                            }}
                          >
                            {cat.label}
                          </button>
                        );
                      })}
                    </div>

                    {/* Daftar Chip / Checkbox Subjek Hukum dengan Per-Suspect Lock Otomatis */}
                    {(() => {
                      const rawCodeSubjLock = String(currentTemplate?.code || currentTemplate?.template_code || activeCanonicalCode || '').toUpperCase().trim();
                      const titleSubjLock = currentTemplate?.title || currentTemplate?.name || activeCanonicalCode;
                      const visibleSubjects = selectedSubjectCategory === 'ALL'
                        ? (isIndividualSuspectTemplateActive && currentSubjectMode === 'terlapor_to_tersangka'
                          ? [...allCaseSubjects.terlapor, ...allCaseSubjects.tersangka]
                          : allCaseSubjects.all)
                        : (selectedSubjectCategory === 'TERLAPOR' && (isTerlaporTemplateActive || currentSubjectMode === 'terlapor_to_tersangka') && allCaseSubjects.terlapor.length === 0 && allCaseSubjects.tersangka.length > 0
                          ? allCaseSubjects.tersangka
                          : (selectedSubjectCategory === 'TERLAPOR' && currentSubjectMode === 'terlapor_to_tersangka'
                            ? [...allCaseSubjects.terlapor, ...allCaseSubjects.tersangka]
                            : allCaseSubjects.all.filter(s => s._category === selectedSubjectCategory)));

                      if (visibleSubjects.length === 0) {
                        return (
                          <div style={{ fontSize: '11.5px', color: '#94A3B8', padding: '4px 2px' }}>
                            Belum ada subjek pada kategori ini di Berkas Perkara.
                          </div>
                        );
                      }

                      const suspectCandidatesForLock = visibleSubjects.filter(
                        (s) => s._category === 'TERSANGKA' || s._category === 'TERLAPOR'
                      );
                      const issuedMapByUid = new Map();
                      if (isIndividualSuspectTemplateActive) {
                        visibleSubjects.forEach((subj) => {
                          if (subj._category === 'TERSANGKA' || subj._category === 'TERLAPOR') {
                            const issuedDoc = getIssuedDocumentForSuspect(
                              activeCaseDocs,
                              rawCodeSubjLock || activeCanonicalCode,
                              subj,
                              titleSubjLock,
                              currentCase
                            );
                            if (issuedDoc) {
                              issuedMapByUid.set(subj._uid, issuedDoc);
                            }
                          }
                        });
                      }

                      const lockedCount = issuedMapByUid.size;
                      const allCandidateSuspectsLocked =
                        isIndividualSuspectTemplateActive &&
                        suspectCandidatesForLock.length > 0 &&
                        lockedCount >= suspectCandidatesForLock.length;

                      return (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                          {isIndividualSuspectTemplateActive && lockedCount > 0 && (
                            <div style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              flexWrap: 'wrap',
                              gap: '8px',
                              padding: '6px 10px',
                              borderRadius: '8px',
                              background: '#0B0E14',
                              border: '1px solid rgba(148, 163, 184, 0.20)'
                            }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', color: '#CBD5E1' }}>
                                <Lock size={12} color={isEmergencySuspectUnlock ? '#F59E0B' : '#10B981'} />
                                <span>
                                  Penguncian Per-Tersangka Aktif: <strong>{lockedCount}</strong> dari <strong>{suspectCandidatesForLock.length}</strong> subjek sudah memiliki arsip <strong>{titleSubjLock}</strong>.
                                </span>
                              </div>
                              <button
                                type="button"
                                onClick={() => setIsEmergencySuspectUnlock((prev) => !prev)}
                                style={{
                                  padding: '3px 9px',
                                  borderRadius: '6px',
                                  fontSize: '10.5px',
                                  fontWeight: 800,
                                  cursor: 'pointer',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '5px',
                                  background: isEmergencySuspectUnlock ? 'rgba(245, 158, 11, 0.18)' : 'rgba(255, 42, 42, 0.14)',
                                  border: isEmergencySuspectUnlock ? '1px solid rgba(245, 158, 11, 0.55)' : '1px solid rgba(255, 42, 42, 0.45)',
                                  color: isEmergencySuspectUnlock ? '#FDE68A' : '#FCA5A5'
                                }}
                              >
                                {isEmergencySuspectUnlock ? <Unlock size={11} /> : <Lock size={11} />}
                                <span>{isEmergencySuspectUnlock ? 'Kunci Kembali Subjek Terbit' : 'Buka Kunci Darurat'}</span>
                              </button>
                            </div>
                          )}

                          {allCandidateSuspectsLocked && (
                            <div style={{
                              padding: '9px 12px',
                              borderRadius: '8px',
                              background: 'rgba(245, 158, 11, 0.12)',
                              border: '1px solid rgba(245, 158, 11, 0.42)',
                              display: 'flex',
                              alignItems: 'flex-start',
                              gap: '8px',
                              fontSize: '11.5px',
                              color: '#FDE68A',
                              lineHeight: 1.45
                            }}>
                              <AlertTriangle size={15} color="#F59E0B" style={{ flexShrink: 0, marginTop: '1px' }} />
                              <span>
                                Seluruh tersangka pada perkara ini sudah memiliki arsip <strong>{titleSubjLock}</strong>. Hapus arsip terkait jika ingin menerbitkan ulang, atau gunakan <strong>Buka Kunci Darurat</strong> untuk revisi.
                              </span>
                            </div>
                          )}

                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '7px', maxHeight: '160px', overflowY: 'auto' }}>
                            {visibleSubjects.map((subj) => {
                              const issuedDocForSubj = issuedMapByUid.get(subj._uid) || null;
                              const isLockedForSubj = Boolean(
                                isIndividualSuspectTemplateActive &&
                                issuedDocForSubj &&
                                !isEmergencySuspectUnlock
                              );
                              const isChecked = !isLockedForSubj && Boolean(
                                selectedTargetSubjectKeys.includes(subj._uid) ||
                                (selectedTargetSubjectKeys.length === 0 && activeSuspect && subj.nama === activeSuspect.nama)
                              );
                              const issuedNoLabel = issuedDocForSubj?.doc_number || issuedDocForSubj?.nomor_surat || '';

                              return (
                                <label
                                  key={subj._uid}
                                  style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '7px',
                                    padding: '5px 10px',
                                    borderRadius: '8px',
                                    cursor: isLockedForSubj ? 'not-allowed' : 'pointer',
                                    fontSize: '11.5px',
                                    background: isLockedForSubj
                                      ? 'rgba(15, 23, 42, 0.65)'
                                      : (isChecked ? 'rgba(255, 42, 42, 0.18)' : '#0B0E14'),
                                    border: isLockedForSubj
                                      ? '1px solid rgba(16, 185, 129, 0.35)'
                                      : (isChecked ? '1px solid #FF2A2A' : '1px solid rgba(148, 163, 184, 0.2)'),
                                    color: isLockedForSubj ? '#94A3B8' : '#FFFFFF',
                                    opacity: isLockedForSubj ? 0.78 : 1,
                                    userSelect: 'none'
                                  }}
                                >
                                  <input
                                    type="checkbox"
                                    checked={isChecked}
                                    disabled={isLockedForSubj}
                                    onChange={(e) => {
                                      if (isLockedForSubj) return;
                                      let nextKeys;
                                      if (isIndividualSuspectTemplateActive) {
                                        // Untuk surat individual per-tersangka, memilih satu tersangka langsung memfokuskan surat pada tersangka tersebut
                                        nextKeys = e.target.checked ? [subj._uid] : [];
                                      } else {
                                        const effectiveBaseKeys = selectedTargetSubjectKeys.length > 0
                                          ? selectedTargetSubjectKeys.filter(k => k !== '__NONE__')
                                          : allCaseSubjects.all
                                            .filter(s => activeSuspect && s.nama === activeSuspect.nama)
                                            .map(s => s._uid);
                                        if (e.target.checked) {
                                          nextKeys = [...new Set([...effectiveBaseKeys, subj._uid])];
                                        } else {
                                          nextKeys = effectiveBaseKeys.filter(k => k !== subj._uid);
                                        }
                                      }
                                      setSelectedTargetSubjectKeys(nextKeys.length > 0 ? nextKeys : ['__NONE__']);
                                      const nextSelectedObjs = allCaseSubjects.all.filter(s => nextKeys.includes(s._uid));
                                      applyUniversalSelectedSubjects(nextSelectedObjs);
                                    }}
                                    style={{ accentColor: '#FF2A2A', cursor: isLockedForSubj ? 'not-allowed' : 'pointer' }}
                                  />
                                  {issuedDocForSubj && (
                                    <Lock size={12} color={isLockedForSubj ? '#10B981' : '#F59E0B'} style={{ flexShrink: 0 }} />
                                  )}
                                  <span style={{ fontWeight: 700 }}>{subj.nama_lengkap || subj.nama}</span>
                                  {issuedDocForSubj ? (
                                    <span
                                      className="mono"
                                      style={{
                                        fontSize: '9.5px',
                                        fontWeight: 700,
                                        padding: '1px 7px',
                                        borderRadius: '999px',
                                        background: isLockedForSubj ? 'rgba(16, 185, 129, 0.15)' : 'rgba(245, 158, 11, 0.18)',
                                        border: isLockedForSubj ? '1px solid rgba(16, 185, 129, 0.4)' : '1px solid rgba(245, 158, 11, 0.45)',
                                        color: isLockedForSubj ? '#6EE7B7' : '#FDE68A'
                                      }}
                                    >
                                      Terkunci • Sudah Terbit ({issuedNoLabel})
                                    </span>
                                  ) : subj._category === 'TERSANGKA' ? (() => {
                                    const chipTapStatus = getSuspectTapStatus(subj, activeCaseDocs, currentCase);
                                    const chipEst = chipTapStatus.hasActiveTap;
                                    const chipConflict = chipTapStatus.duplicateTapConflict;
                                    return (
                                      <span
                                        style={{
                                          fontSize: '9.5px',
                                          fontWeight: 700,
                                          padding: '1px 7px',
                                          borderRadius: '999px',
                                          background: chipConflict
                                            ? 'rgba(239, 68, 68, 0.18)'
                                            : (chipEst ? 'rgba(16, 185, 129, 0.15)' : 'rgba(245, 158, 11, 0.16)'),
                                          border: chipConflict
                                            ? '1px solid rgba(239, 68, 68, 0.45)'
                                            : (chipEst ? '1px solid rgba(16, 185, 129, 0.42)' : '1px solid rgba(245, 158, 11, 0.42)'),
                                          color: chipConflict ? '#FCA5A5' : (chipEst ? '#6EE7B7' : '#FDE68A')
                                        }}
                                        title={chipEst ? `${chipTapStatus.tapDocNo}${chipTapStatus.tapDocDate ? ` (${chipTapStatus.tapDocDate})` : ''}` : chipTapStatus.message}
                                      >
                                        {chipTapStatus.badgeLabel}
                                        {chipEst && chipTapStatus.tapDocNo ? ` • ${chipTapStatus.tapDocNo}` : ''}
                                      </span>
                                    );
                                  })() : (
                                    <span style={{
                                      fontSize: '9.5px',
                                      padding: '1px 6px',
                                      borderRadius: '999px',
                                      background: 'rgba(255, 255, 255, 0.08)',
                                      color: '#CBD5E1'
                                    }}>
                                      {subj._categoryLabel}
                                    </span>
                                  )}
                                </label>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                ))}

                {/* Ringkasan Transparansi Status Rujukan S.Tap.Tsk Otomatis Per Tersangka */}
                {(() => {
                  const rawCodeTapUi = (currentTemplate?.code || currentTemplate?.template_code || '').toUpperCase().trim();
                  const titleTapUi = currentTemplate?.title || currentTemplate?.name || '';
                  if (!isTapTskReferencingTemplate(rawCodeTapUi || activeCanonicalCode, titleTapUi)) return null;
                  const isIndividualTapUi =
                    isIndividualSuspectTemplate(rawCodeTapUi || activeCanonicalCode, titleTapUi) ||
                    rawCodeTapUi === 'SPDP_KORWAS_PPNS_TSK_ORANG';
                  const selectedTskUi = selectedTargetSubjects.filter(
                    (s) => s && (s._category === 'TERSANGKA' || s.status === 'tersangka')
                  );
                  const suspectsForTapSummary = isIndividualTapUi
                    ? (selectedTskUi.length > 0
                      ? [selectedTskUi[0]]
                      : (activeSuspect ? [activeSuspect] : allCaseSubjects.tersangka.slice(0, 1)))
                    : (selectedTskUi.length > 0
                      ? selectedTskUi
                      : (allCaseSubjects.tersangka.length > 0 ? allCaseSubjects.tersangka : caseSuspects));
                  if (!Array.isArray(suspectsForTapSummary) || suspectsForTapSummary.length === 0) return null;
                  const tapSummaryMap = buildCaseTapTskMap(suspectsForTapSummary, activeCaseDocs, currentCase, {}, {
                    allCaseSuspects: allCaseSubjects.tersangka.length > 0 ? allCaseSubjects.tersangka : caseSuspects,
                    allowFormFallback: false
                  });
                  return (
                    <div style={{
                      marginBottom: '12px',
                      padding: '10px 12px',
                      borderRadius: '10px',
                      background: 'rgba(15, 23, 42, 0.72)',
                      border: tapSummaryMap.conflictCount > 0
                        ? '1px solid rgba(255, 42, 42, 0.45)'
                        : (tapSummaryMap.missingCount > 0
                          ? '1px solid rgba(245, 158, 11, 0.35)'
                          : '1px solid rgba(16, 185, 129, 0.32)')
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', marginBottom: '6px', flexWrap: 'wrap' }}>
                        <span style={{ fontSize: '11px', fontWeight: 800, color: '#E2E8F0', display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <FileSignature size={13} color={tapSummaryMap.missingCount > 0 ? '#F59E0B' : '#10B981'} />
                          Rujukan S.Tap.Tsk Otomatis ({tapSummaryMap.resolvedCount}/{tapSummaryMap.list.length} Tersangka)
                        </span>
                        <span style={{
                          fontSize: '10px',
                          fontWeight: 700,
                          padding: '2px 8px',
                          borderRadius: '999px',
                          background: tapSummaryMap.conflictCount > 0
                            ? 'rgba(255, 42, 42, 0.16)'
                            : (tapSummaryMap.missingCount > 0 ? 'rgba(245, 158, 11, 0.16)' : 'rgba(16, 185, 129, 0.16)'),
                          color: tapSummaryMap.conflictCount > 0
                            ? '#FCA5A5'
                            : (tapSummaryMap.missingCount > 0 ? '#FDE68A' : '#6EE7B7')
                        }}>
                          {tapSummaryMap.conflictCount > 0
                            ? 'Perlu Cek Arsip Duplikat'
                            : (tapSummaryMap.missingCount > 0 ? 'Sebagian Belum Ada Arsip' : 'Sinkron Otomatis')}
                        </span>
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                        {tapSummaryMap.list.map((entry, idx) => (
                          <div
                            key={`${entry.suspectId || entry.suspectName || idx}`}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              flexWrap: 'wrap',
                              gap: '6px',
                              padding: '5px 8px',
                              borderRadius: '7px',
                              background: 'rgba(255, 255, 255, 0.03)',
                              border: '1px solid rgba(148, 163, 184, 0.14)',
                              fontSize: '11px'
                            }}
                          >
                            <span style={{ fontWeight: 700, color: '#F8FAFC' }}>
                              {tapSummaryMap.list.length > 1 ? `${idx + 1}. ` : ''}{entry.suspectName}
                            </span>
                            {entry.duplicateTapConflict ? (
                              <span style={{ color: '#FCA5A5', fontWeight: 600 }}>
                                Konflik duplikat arsip S.Tap.Tsk
                              </span>
                            ) : entry.found && entry.docNo ? (
                              <span style={{ color: '#6EE7B7', fontWeight: 600 }}>
                                No: {entry.docNo}{entry.formattedDate ? ` • Tgl: ${entry.formattedDate}` : ''}
                              </span>
                            ) : (
                              <span style={{ color: '#FDE68A', fontWeight: 600 }}>
                                Arsip S.Tap.Tsk belum dibuat
                              </span>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })()}

                {/* Dynamic Fields dari Template Studio (Grid 2 Kolom, variabel rujukan otomatis tetap disembunyikan) */}
                {(() => {
                  const rawCodeNow = (currentTemplate?.code || currentTemplate?.template_code || '').toUpperCase().trim();
                  const titleNow = currentTemplate?.title || currentTemplate?.name || '';
                  const isSprinKapActive =
                    activeCanonicalCode === 'SPRIN_KAP' ||
                    activeCanonicalCode === 'SPRIN_KAP_DAN_BA' ||
                    rawCodeNow === 'SPRIN_KAP' ||
                    rawCodeNow === 'SPRIN_KAP_DAN_BA';
                  const isBaKapActive =
                    activeCanonicalCode === 'SPRIN_KAP_DAN_BA' ||
                    activeCanonicalCode === 'BA_KAP' ||
                    rawCodeNow === 'SPRIN_KAP_DAN_BA' ||
                    rawCodeNow === 'BA_KAP';
                  const isLepasKapActive =
                    activeCanonicalCode === 'SPRIN_LEPAS_KAP_DAN_BA' ||
                    rawCodeNow === '10.2_SPRIN_PELEPASAN_PENANGKAPAN_DAN_BA' ||
                    rawCodeNow === 'SPRIN_LEPAS_KAP_DAN_BA' ||
                    rawCodeNow === 'SPRIN_PELEPASAN_PENANGKAPAN_DAN_BA' ||
                    rawCodeNow === 'SPRIN_LEPAS_KAP';
                  const penggeledahanUiCfg = getPenggeledahanConfig(rawCodeNow || activeCanonicalCode, titleNow);
                  const penangguhanAlihUiCfg = getPenangguhanAlihConfig(rawCodeNow || activeCanonicalCode, titleNow);
                  const pembantaranLanjutanUiCfg = getPembantaranLanjutanConfig(rawCodeNow || activeCanonicalCode, titleNow);
                  const penghentianRjUiCfg = getPenghentianRjConfig(rawCodeNow || activeCanonicalCode, titleNow);
                  const tahap6UiCfg = getTahap6Config(rawCodeNow || activeCanonicalCode, titleNow);
                  const tahap7UiCfg = getTahap7Config(rawCodeNow || activeCanonicalCode, titleNow);
                  const tahap8UiCfg = getTahap8Config(rawCodeNow || activeCanonicalCode, titleNow);
                  const spdpVarianUiCfg = getSpdpVarianConfig(rawCodeNow || activeCanonicalCode, titleNow);
                  const rjSp3UiCfg = getRjSp3BatchConfig(rawCodeNow || activeCanonicalCode, titleNow);
                  const penyitaanUiCfg = getPenyitaanS17Config(rawCodeNow || activeCanonicalCode, titleNow);
                  const activeSuspectForShortcut =
                    selectedTargetSubjects.find(s => s && (s._category === 'TERSANGKA' || s._category === 'TERLAPOR')) ||
                    activeSuspect ||
                    allCaseSubjects.tersangka[0] ||
                    allCaseSubjects.terlapor[0] ||
                    null;
                  const detentionStageUi = getDetentionStageConfig(rawCodeNow || activeCanonicalCode, titleNow);
                  const isDetentionActive = detentionStageUi.isDetentionDoc;
                  const isKeluarHanActive =
                    Boolean(detentionStageUi.isKeluarHanDoc) ||
                    activeCanonicalCode === 'SPRIN_KELUAR_HAN' ||
                    rawCodeNow.includes('KELUAR_HAN');
                  const isBaHanActive = isDetentionActive && detentionStageUi.hasBa;
                  const isSpglActive =
                    activeCanonicalCode.startsWith('SPGL_') ||
                    rawCodeNow.startsWith('SPGL_') ||
                    rawCodeNow.includes('PANGGIL');

                  // Filter keluar seluruh variabel rujukan dokumen pendahulu & arsip yang sudah terinjeksi otomatis di latar belakang
                  const isAutoChainedReferenceField = (rawKey) => {
                    const k = String(rawKey || '').toUpperCase().trim();
                    if (!k) return true;
                    // 1. Field Nomor & Tanggal Surat utama yang sudah punya input khusus di atas, termasuk TANGGAL_SURAT_HARI/BULAN/TAHUN, BULAN_SURAT, TAHUN_SURAT, Jabatan Penyidik, No. HP Penyidik Penanganan, & Alias Rujukan Penahanan/Dkk otomatis
                    if ([
                      'NOMOR_SURAT', 'NO_SURAT', 'DOC_NO', 'TANGGAL_SURAT', 'DOC_DATE', 'TGL_SURAT',
                      'NOMOR_SURAT_HEADER', 'TANGGAL_SURAT_HEADER',
                      'HARI_SURAT', 'TANGGAL_ANGKA_SURAT', 'TGL_ANGKA_SURAT',
                      'TANGGAL_SURAT_HARI', 'TGL_SURAT_HARI',
                      'TANGGAL_SURAT_BULAN', 'TANGGAL_SURAT_BULAN_UPPER', 'TGL_SURAT_BULAN',
                      'TANGGAL_SURAT_TAHUN', 'TGL_SURAT_TAHUN',
                      'BULAN_SURAT', 'BULAN_SURAT_UPPER', 'TAHUN_SURAT',
                      'HARI_DOC', 'TANGGAL_ANGKA_DOC', 'TGL_ANGKA_DOC',
                      'TANGGAL_DOC_HARI', 'TGL_DOC_HARI',
                      'TANGGAL_DOC_BULAN', 'TANGGAL_DOC_BULAN_UPPER', 'TGL_DOC_BULAN',
                      'TANGGAL_DOC_TAHUN', 'TGL_DOC_TAHUN',
                      'BULAN_DOC', 'BULAN_DOC_UPPER', 'TAHUN_DOC',
                      'PENYIDIK_PENANGAN_NO_HP', 'NO_HP_PENYIDIK_PENANGAN', 'PENYIDIK_PENANGAN_HP',
                      'PENYIDIK_PENANGAN_JABATAN', 'PENYIDIK_PENANGAN_JABATAN_UPPER',
                      'PENYIDIK_JABATAN', 'PENYIDIK_JABATAN_UPPER',
                      'JABATAN_PEMANGGIL', 'JABATAN_PEMANGGIL_UPPER', 'MENEMUI_JABATAN',
                      'IS_SINGLE_TSK', 'IS_MULTI_TSK', 'IS_SINGLE_TERLAPOR', 'IS_MULTI_TERLAPOR',
                      'JUMLAH_TERSANGKA_TERBILANG', 'JUMLAH_TERLAPOR_TERBILANG',
                      'BARANG_BUKTI', 'NAMA_BARANG_BUKTI',
                      'NOMOR_PENGANTAR_KEMBALI_P19', 'TANGGAL_PENGANTAR_KEMBALI_P19',
                      'NO_PENGANTAR_KEMBALI_P19', 'TGL_PENGANTAR_KEMBALI_P19',
                      'NOMOR_PENGANTAR_TAHAP_1_P19', 'TANGGAL_PENGANTAR_TAHAP_1_P19',
                      'NO_PENGANTAR_TAHAP_1_P19', 'TGL_PENGANTAR_TAHAP_1_P19',
                      'NAMA_TERSANGKA_DKK', 'NAMA_TERSANGKA_PERIHAL',
                      'TEMPAT_HAN', 'TEMPAT_PENAHANAN', 'TEMPAT_RUTAN_HAN',
                      'TANGGAL_AKHIR_HAN_PENYIDIK', 'TGL_AKHIR_HAN_PENYIDIK',
                      'NO_SPRIN_HAN_KN', 'TGL_SPRIN_HAN_KN', 'TANGGAL_SPRIN_HAN_KN',
                      'NO_PANJANG_HAN_KN', 'TGL_PANJANG_HAN_KN', 'PANJANG_HAN_KN',
                      'NO_TAP_HAN_PN_1', 'TGL_TAP_HAN_PN_1', 'TAP_HAN_PN_1',
                      'NO_TAP_HAN_PN_2', 'TGL_TAP_HAN_PN_2', 'TAP_HAN_PN_2',
                      'NO_SPRIN_LIDIK', 'TGL_SPRIN_LIDIK', 'TANGGAL_SPRIN_LIDIK',
                      'NO_SPRIN_GAS_LIDIK', 'TGL_SPRIN_GAS_LIDIK', 'TANGGAL_SPGAS_LIDIK', 'NOMOR_SPGAS_LIDIK',
                      'NOMOR_LI', 'NO_LI', 'TANGGAL_LI', 'TGL_LI',
                      'NO_SPRIN_SIDIK_LANJUTAN', 'TGL_SPRIN_SIDIK_LANJUTAN', 'TANGGAL_SPRIN_SIDIK_LANJUTAN',
                      'NO_SPRIN_GAS_SIDIK_LANJUTAN', 'TGL_SPRIN_GAS_SIDIK_LANJUTAN',
                      'NO_SP_HENTI_SIDIK', 'TGL_SP_HENTI_SIDIK', 'TANGGAL_SP_HENTI_SIDIK',
                      'NO_TAP_HENTI_SIDIK', 'TGL_TAP_HENTI_SIDIK', 'TANGGAL_TAP_HENTI_SIDIK',
                      'NO_PENGANTAR_TAHAP_2', 'NOMOR_PENGANTAR_TAHAP_2', 'TANGGAL_PENGANTAR_TAHAP_2', 'TGL_PENGANTAR_TAHAP_2',
                      'NO_SPRIN_LEPAS_KAP', 'NOMOR_SPRIN_LEPAS_KAP', 'TGL_SPRIN_LEPAS_KAP', 'TANGGAL_SPRIN_LEPAS_KAP',
                      'HARI_LEPAS_KAP', 'TANGGAL_LEPAS_KAP', 'TGL_LEPAS_KAP', 'BULAN_LEPAS_KAP', 'TAHUN_LEPAS_KAP', 'TERBILANG_TAHUN_LEPAS_KAP', 'JAM_LEPAS_KAP',
                      'HARI_HAN_PU', 'TANGGAL_HAN_PU', 'BULAN_HAN_PU', 'TAHUN_HAN_PU', 'TERBILANG_TAHUN_HAN_PU', 'JAM_HAN_PU',
                      'HARI_HAN_PN1', 'TANGGAL_HAN_PN1', 'BULAN_HAN_PN1', 'TAHUN_HAN_PN1', 'TERBILANG_TAHUN_HAN_PN1', 'JAM_HAN_PN1', 'TEMPAT_HAN_PN1',
                      'HARI_HAN_PN2', 'TANGGAL_HAN_PN2', 'BULAN_HAN_PN2', 'TAHUN_HAN_PN2', 'TERBILANG_TAHUN_HAN_PN2', 'JAM_HAN_PN2', 'TEMPAT_HAN_PN2',
                      'LAMA_HARI_HAN', 'HARI_KELUAR_HAN', 'TANGGAL_KELUAR_HAN', 'TGL_KELUAR_HAN',
                      'BULAN_KELUAR_HAN', 'TAHUN_KELUAR_HAN', 'TERBILANG_TAHUN_KELUAR_HAN',
                      'TANGGAL_LENGKAP_KELUAR_HAN', 'TGL_RESUME'
                    ].includes(k)) {
                      return true;
                    }
                    if (isLepasKapActive && [
                      'TANGGAL_LEPAS_KAP_DATE', 'TANGGAL_LEPAS_KAP_ISO', 'JAM_LEPAS_KAP_TIME',
                      'NAMA_SAKSI_1', 'TTL_SAKSI_1', 'PEKERJAAN_SAKSI_1', 'KEWARGANEGARAAN_SAKSI_1', 'AGAMA_SAKSI_1', 'ALAMAT_SAKSI_1',
                      'NAMA_SAKSI_2', 'TTL_SAKSI_2', 'PEKERJAAN_SAKSI_2', 'KEWARGANEGARAAN_SAKSI_2', 'AGAMA_SAKSI_2', 'ALAMAT_SAKSI_2'
                    ].includes(k)) {
                      return true;
                    }
                    if ([
                      'HARI_GELEDAH', 'TANGGAL_GELEDAH', 'TGL_GELEDAH', 'BULAN_GELEDAH', 'TAHUN_GELEDAH', 'TERBILANG_TAHUN_GELEDAH', 'JAM_GELEDAH',
                      'TANGGAL_GELEDAH_DATE', 'TANGGAL_GELEDAH_ISO', 'JAM_GELEDAH_TIME',
                      'NO_SPRIN_GELEDAH', 'TGL_SPRIN_GELEDAH', 'TGL_BA_GELEDAH',
                      'NO_SURAT_IZIN_GELEDAH', 'TGL_SURAT_IZIN_GELEDAH'
                    ].includes(k)) {
                      return true;
                    }
                    if (penggeledahanUiCfg.isPenggeledahanDoc && [
                      'LOKASI_GELEDAH', 'URAIAN_HASIL_GELEDAH',
                      'NO_TAP_IZIN_GELEDAH', 'TGL_TAP_IZIN_GELEDAH',
                      'NAMA_PENGHUNI_GELEDAH', 'NIK_PENGHUNI_GELEDAH', 'TTL_PENGHUNI_GELEDAH',
                      'PEKERJAAN_PENGHUNI_GELEDAH', 'KEWARGANEGARAAN_PENGHUNI_GELEDAH',
                      'AGAMA_PENGHUNI_GELEDAH', 'ALAMAT_PENGHUNI_GELEDAH',
                      'NAMA_SAKSI_1', 'NIK_SAKSI_1', 'TTL_SAKSI_1', 'PEKERJAAN_SAKSI_1', 'KEWARGANEGARAAN_SAKSI_1', 'AGAMA_SAKSI_1', 'ALAMAT_SAKSI_1', 'JABATAN_SAKSI_1',
                      'NAMA_SAKSI_2', 'NIK_SAKSI_2', 'TTL_SAKSI_2', 'PEKERJAAN_SAKSI_2', 'KEWARGANEGARAAN_SAKSI_2', 'AGAMA_SAKSI_2', 'ALAMAT_SAKSI_2', 'JABATAN_SAKSI_2'
                    ].includes(k)) {
                      return true;
                    }
                    if ([
                      'TERBILANG_UANG_JAMINAN', 'TERBILANG_UANG_TANGGUNGAN',
                      'NO_TAP_JAMINAN_HAN', 'TGL_TAP_JAMINAN_HAN',
                      'NO_SPRIN_TANGGUH_HAN', 'TGL_SPRIN_TANGGUH_HAN',
                      'NO_SPRIN_CABUT_TANGGUH_HAN', 'TGL_SPRIN_CABUT_TANGGUH_HAN',
                      'NO_SPRIN_ALIH_HAN', 'TGL_SPRIN_ALIH_HAN',
                      'HARI_TANGGUH_HAN', 'TANGGAL_TANGGUH_HAN', 'BULAN_TANGGUH_HAN', 'TAHUN_TANGGUH_HAN', 'TERBILANG_TAHUN_TANGGUH_HAN', 'JAM_TANGGUH_HAN',
                      'TANGGAL_TANGGUH_HAN_DATE', 'TANGGAL_TANGGUH_HAN_ISO', 'JAM_TANGGUH_HAN_TIME',
                      'HARI_CABUT_TANGGUH', 'TANGGAL_CABUT_TANGGUH', 'BULAN_CABUT_TANGGUH', 'TAHUN_CABUT_TANGGUH', 'TERBILANG_TAHUN_CABUT_TANGGUH', 'JAM_CABUT_TANGGUH',
                      'TANGGAL_CABUT_TANGGUH_DATE', 'TANGGAL_CABUT_TANGGUH_ISO', 'JAM_CABUT_TANGGUH_TIME',
                      'HARI_ALIH_HAN', 'TANGGAL_ALIH_HAN', 'BULAN_ALIH_HAN', 'TAHUN_ALIH_HAN', 'TERBILANG_TAHUN_ALIH_HAN', 'JAM_ALIH_HAN',
                      'TANGGAL_ALIH_HAN_DATE', 'TANGGAL_ALIH_HAN_ISO', 'JAM_ALIH_HAN_TIME'
                    ].includes(k)) {
                      return true;
                    }
                    if (penangguhanAlihUiCfg.isPenangguhanAlihDoc && PENANGGUHAN_ALIH_TAG_KEYS.includes(k)) {
                      return true;
                    }
                    if ([
                      'NO_SPRIN_KELUAR_HAN', 'TGL_SPRIN_KELUAR_HAN',
                      'NO_SURAT_RAWAT_INAP', 'TGL_SURAT_RAWAT_INAP',
                      'NO_SPRIN_BANTAR_HAN', 'TGL_SPRIN_BANTAR_HAN',
                      'NO_SPRIN_CABUT_BANTAR_HAN', 'TGL_SPRIN_CABUT_BANTAR_HAN',
                      'NO_SPRIN_HAN_LANJUTAN', 'TGL_SPRIN_HAN_LANJUTAN',
                      'HARI_BANTAR_HAN', 'TANGGAL_BANTAR_HAN', 'BULAN_BANTAR_HAN', 'TAHUN_BANTAR_HAN', 'TERBILANG_TAHUN_BANTAR_HAN', 'JAM_BANTAR_HAN',
                      'TANGGAL_BANTAR_HAN_DATE', 'TANGGAL_BANTAR_HAN_ISO', 'JAM_BANTAR_HAN_TIME',
                      'HARI_CABUT_BANTAR', 'TANGGAL_CABUT_BANTAR', 'BULAN_CABUT_BANTAR', 'TAHUN_CABUT_BANTAR', 'TERBILANG_TAHUN_CABUT_BANTAR', 'JAM_CABUT_BANTAR',
                      'TANGGAL_CABUT_BANTAR_DATE', 'TANGGAL_CABUT_BANTAR_ISO', 'JAM_CABUT_BANTAR_TIME',
                      'HARI_HAN_LANJUTAN', 'TANGGAL_HAN_LANJUTAN', 'BULAN_HAN_LANJUTAN', 'TAHUN_HAN_LANJUTAN', 'TERBILANG_TAHUN_HAN_LANJUTAN', 'JAM_HAN_LANJUTAN',
                      'TANGGAL_HAN_LANJUTAN_DATE', 'TANGGAL_HAN_LANJUTAN_ISO', 'JAM_HAN_LANJUTAN_TIME',
                      'HARI_KABUR', 'TANGGAL_KABUR', 'BULAN_KABUR', 'TAHUN_KABUR', 'TERBILANG_TAHUN_KABUR', 'JAM_KABUR',
                      'TANGGAL_KABUR_DATE', 'TANGGAL_KABUR_ISO', 'JAM_KABUR_TIME'
                    ].includes(k)) {
                      return true;
                    }
                    if (pembantaranLanjutanUiCfg.isPembantaranLanjutanDoc && PEMBANTARAN_LANJUTAN_PERSIST_KEYS.includes(k)) {
                      return true;
                    }
                    if ([
                      'NO_TAP_HENTI_LIDIK', 'TGL_TAP_HENTI_LIDIK',
                      'NO_TAP_CABUT_HENTI_SIDIK', 'TGL_TAP_CABUT_HENTI_SIDIK'
                    ].includes(k)) {
                      return true;
                    }
                    if (penghentianRjUiCfg.isPenghentianRjDoc && PENGHENTIAN_RJ_PERSIST_KEYS.includes(k)) {
                      return true;
                    }
                    if ([
                      'NIK_SAKSI_1', 'NIK_SAKSI_2',
                      'NO_SPRIN_BAWA_SAKSI', 'TGL_SPRIN_BAWA_SAKSI',
                      'NO_SPGIL_SAKSI_2', 'TGL_SPGIL_SAKSI_2',
                      'NO_SPGIL_TSK_2', 'TGL_SPGIL_TSK_2',
                      'NO_SPRIN_SITA', 'TGL_SPRIN_SITA',
                      'TGL_P21_KN',
                      ...TAHAP_6_WAKTU_SUFFIXES.flatMap((suf) => [
                        `HARI_${suf}`, `TANGGAL_${suf}`, `BULAN_${suf}`, `TAHUN_${suf}`, `TERBILANG_TAHUN_${suf}`, `JAM_${suf}`,
                        `TANGGAL_${suf}_DATE`, `TANGGAL_${suf}_ISO`, `JAM_${suf}_TIME`
                      ])
                    ].includes(k)) {
                      return true;
                    }
                    if (tahap6UiCfg.isTahap6Doc && !tahap6UiCfg.needsTapTskNotice && (TAHAP_6_TAG_KEYS.includes(k) || TAHAP_6_PERSIST_KEYS.includes(k) || [
                      'HARI_BA', 'TANGGAL_BA', 'BULAN_BA', 'TAHUN_BA', 'JAM_BA',
                      'HARI_BA_BAWA', 'TANGGAL_BA_BAWA', 'BULAN_BA_BAWA', 'TAHUN_BA_BAWA', 'JAM_BA_BAWA'
                    ].includes(k))) {
                      return true;
                    }
                    if (tahap7UiCfg.isTahap7Doc && (TAHAP_7_TAG_KEYS.includes(k) || TAHAP_7_PERSIST_KEYS.includes(k))) {
                      return true;
                    }
                    if (TAHAP_8_TAG_KEYS.includes(k)) {
                      return true;
                    }
                    if (tahap8UiCfg.isTahap8Doc && (TAHAP_8_PERSIST_KEYS.includes(k) || [
                      'TEMPAT_SURAT', 'NO_PUTUSAN_PRAPID', 'TGL_PUTUSAN_PRAPID', 'NO_SPRIN_PULIH_HAK', 'TGL_SPRIN_PULIH_HAK',
                      'HARI_BA', 'TANGGAL_BA', 'BULAN_BA', 'TAHUN_BA', 'JAM_BA'
                    ].includes(k))) {
                      return true;
                    }
                    if (spdpVarianUiCfg.isSpdpVarianDoc && (SPDP_VARIAN_TAG_KEYS.includes(k) || SPDP_VARIAN_PERSIST_KEYS.includes(k))) {
                      return true;
                    }
                    if (rjSp3UiCfg.isRjSp3Doc && (RJ_SP3_BATCH_TAG_KEYS.includes(k) || RJ_SP3_PERSIST_ONLY_KEYS.includes(k))) {
                      return true;
                    }
                    if (
                      penyitaanUiCfg.isPenyitaanS17Doc &&
                      (PENYITAAN_S17_TAG_KEYS.includes(k) || [
                        'BARANG_BUKTI_SITA', 'DAFTAR_BA_SITA', 'SOURCE_BA_SITA_ID',
                        'SELECTED_BA_SITA_IDS', 'TANGGAL_SITA_ISO', 'TANGGAL_RESUME',
                        'SAKSI_1_TIPE', 'SAKSI_2_TIPE', 'SAKSI_1_PERSONEL_ID', 'SAKSI_2_PERSONEL_ID',
                        'PENYIDIK_PENANGAN_ID', 'PENYIDIK_PENANGAN_NAMA', 'PENYIDIK_PENANGAN_PANGKAT',
                        'PENYIDIK_PENANGAN_NRP', 'PENYIDIK_PENANGAN_JABATAN', 'PENYIDIK_PENANGAN_NO_HP'
                      ].includes(k))
                    ) {
                      return true;
                    }
                    if (
                      k.startsWith('TGL_MULAI_JANG_HAN_') ||
                      k.startsWith('TANGGAL_MULAI_JANG_HAN_') ||
                      k.startsWith('TGL_AKHIR_JANG_HAN_') ||
                      k.startsWith('TANGGAL_AKHIR_JANG_HAN_') ||
                      k.startsWith('TGL_AKHIR_HAN_') ||
                      k.startsWith('TANGGAL_AKHIR_HAN_') ||
                      k.startsWith('NO_SPRIN_HAN_PN_') ||
                      k.startsWith('NO_SPRIN_HAN_PN') ||
                      k.startsWith('TGL_SPRIN_HAN_PN_') ||
                      k.startsWith('TGL_SPRIN_HAN_PN') ||
                      k.startsWith('TANGGAL_SPRIN_HAN_PN_') ||
                      k.startsWith('TANGGAL_SPRIN_HAN_PN')
                    ) {
                      return true;
                    }
                    // 1a. Sembunyikan seluruh field terpecah Surat Panggilan & rujukan Panggilan Ke-1 saat SPGL_TSK_* / SPGL_SAKSI_* aktif
                    if (
                      k.startsWith('NO_SPGIL_') ||
                      k.startsWith('TGL_SPGIL_') ||
                      k.startsWith('NOMOR_SPGIL_') ||
                      k.startsWith('TANGGAL_SPGIL_') ||
                      k.startsWith('NO_SPGL_') ||
                      k.startsWith('TGL_SPGL_') ||
                      k.startsWith('NOMOR_SPGL_') ||
                      k.startsWith('TANGGAL_SPGL_') ||
                      k.startsWith('NOMOR_PANGGILAN_') ||
                      k.startsWith('TANGGAL_PANGGILAN_SAKSI_') ||
                      k.startsWith('TANGGAL_PANGGILAN_TSK_') ||
                      k.startsWith('TANGGAL_PANGGILAN_TERSANGKA_')
                    ) {
                      return true;
                    }
                    if (isSpglActive && [
                      'HARI_PANGGILAN', 'TANGGAL_PANGGILAN', 'TGL_PANGGILAN', 'TANGGAL_PANGGILAN_ISO',
                      'JAM_PANGGILAN', 'JAM_PANGGILAN_TIME', 'TEMPAT_PANGGILAN',
                      'MENEMUI_SIAPA', 'NO_HP', 'NO_HP_PENYIDIK', 'HP_PENYIDIK', 'TELEPON_PENYIDIK', 'SELECTED_PEMANGGIL_ID',
                      'BULAN_SURAT', 'TAHUN_SURAT',
                      'NAMA_SAKSI', 'SAKSI_NAMA', 'KERJA_SAKSI', 'PEKERJAAN_SAKSI', 'ALAMAT_SAKSI', 'TTL_SAKSI', 'NIK_SAKSI',
                      'NAMA_TSK', 'KERJA_TSK', 'PEKERJAAN_TSK', 'ALAMAT_TSK', 'NAMA_DIPANGGIL',
                      'NO_SPGIL_SAKSI_1', 'TGL_SPGIL_SAKSI_1', 'NO_SPGL_SAKSI_1', 'TGL_SPGL_SAKSI_1',
                      'NOMOR_SPGIL_SAKSI_1', 'TANGGAL_SPGIL_SAKSI_1', 'NOMOR_PANGGILAN_SAKSI_1', 'TANGGAL_PANGGILAN_SAKSI_1',
                      'NO_SPGIL_TSK_1', 'TGL_SPGIL_TSK_1', 'NO_SPGL_TSK_1', 'TGL_SPGL_TSK_1',
                      'NOMOR_SPGIL_TSK_1', 'TANGGAL_SPGIL_TSK_1', 'NOMOR_PANGGILAN_TSK_1', 'TANGGAL_PANGGILAN_TSK_1'
                    ].includes(k)) {
                      return true;
                    }
                    // 1b. Sembunyikan MASA_BERLAKU / SPRIN_MASA_BERLAKU_KAP saat SPRIN_KAP / SPRIN_KAP_DAN_BA aktif (dihitung otomatis H+1)
                    if (isSprinKapActive && ['MASA_BERLAKU', 'MASA_BERLAKU_KAP', 'SPRIN_MASA_BERLAKU', 'SPRIN_MASA_BERLAKU_KAP', 'TANGGAL_BERLAKU'].includes(k)) {
                      return true;
                    }
                    // 1c. Sembunyikan seluruh input terpecah BA KAP dari Field Tambahan umum karena dirakit melalui 2 Sub-Blok khusus di bawah
                    if (isBaKapActive && [
                      'HARI_KAP', 'TANGGAL_KAP', 'TGL_KAP', 'BULAN_KAP', 'TAHUN_KAP',
                      'TERBILANG_TAHUN_KAP', 'TERBILANG_TAHUN_BA_KAP', 'TAHUN_KAP_TERBILANG',
                      'JAM_KAP', 'WAKTU_KAP', 'TEMPAT_KAP',
                      'TANGGAL_BA_KAP', 'JAM_BA_KAP_TIME', 'TANGGAL_PENANGKAPAN', 'JAM_PENANGKAPAN_TIME'
                    ].includes(k)) {
                      return true;
                    }
                    // 1c-2. Sembunyikan seluruh field pecahan Masa Penahanan & BA Penahanan saat template penahanan/perpanjangan aktif (ditampilkan pada Blok A/B/C)
                    if (isDetentionActive && [
                      'MULAI_DITAHAN', 'TANGGAL_MULAI_DITAHAN', 'TGL_MULAI_HAN', 'TANGGAL_MULAI_HAN', 'SPRIN_MULAI_DITAHAN', 'MULAI_PERPANJANGAN',
                      'AKHIR_DITAHAN', 'TANGGAL_AKHIR_DITAHAN', 'TGL_AKHIR_HAN', 'TANGGAL_AKHIR_HAN', 'SPRIN_AKHIR_DITAHAN', 'AKHIR_PERPANJANGAN',
                      'TGL_AKHIR_HAN_PENYIDIK', 'TGL_MULAI_JANG_HAN_PU', 'TGL_AKHIR_HAN_PU',
                      'TGL_MULAI_JANG_HAN_PN1', 'TGL_AKHIR_HAN_PN1', 'TGL_MULAI_JANG_HAN_PN2', 'TGL_AKHIR_HAN_PN2',
                      'LAMA_PENAHANAN', 'MASA_PENAHANAN',
                      'TEMPAT_PENAHANAN', 'TEMPAT_HAN', 'TEMPAT_RUTAN_HAN',
                      'HARI_BA_HAN', 'TANGGAL_BA_HAN', 'BULAN_BA_HAN', 'TAHUN_BA_HAN', 'TERBILANG_TAHUN_BA_HAN', 'JAM_BA_HAN',
                      'HARI_HAN', 'TANGGAL_HAN', 'TGL_HAN', 'BULAN_HAN', 'TAHUN_HAN', 'TERBILANG_TAHUN_HAN', 'JAM_HAN',
                      'WAKTU_HAN', 'WAKTU_PENAHANAN',
                      'TANGGAL_BA_HAN_DATE', 'JAM_BA_HAN_TIME', 'TANGGAL_PELAKSANAAN_HAN', 'JAM_PELAKSANAAN_HAN_TIME'
                    ].includes(k)) {
                      return true;
                    }
                    if (isKeluarHanActive && [
                      'TEMPAT_KELUAR_HAN', 'TANGGAL_KELUAR_HAN_DATE',
                      'MULAI_DITAHAN', 'TANGGAL_MULAI_DITAHAN', 'TGL_MULAI_HAN', 'TANGGAL_MULAI_HAN',
                      'AKHIR_DITAHAN', 'TANGGAL_AKHIR_DITAHAN', 'TGL_AKHIR_HAN', 'TANGGAL_AKHIR_HAN'
                    ].includes(k)) {
                      return true;
                    }
                    // 1d. Sembunyikan seluruh TERBILANG_TAHUN_* dari input manual
                    if (k === 'TERBILANG_TAHUN' || k.startsWith('TERBILANG_TAHUN_') || k.endsWith('_TERBILANG')) {
                      return true;
                    }
                    // 2. Field yang tetap BOLEH diinput operator pada template tertentu (Masa Berlaku Surat pada Sprin selain Sprin Kap, tanggal jadwal gelar perkara, BA lainnya)
                    const allowedOperatorInputKeys = new Set([
                      'MASA_BERLAKU',
                      'MASA_BERLAKU_SURAT',
                      'MASA_BERLAKU_SPRIN',
                      'MASA_BERLAKU_SIDIK',
                      'MASA_BERLAKU_SITA',
                      'SPRIN_MASA_BERLAKU',
                      'TANGGAL_BERLAKU',
                      'TGL_BERLAKU',
                      'TANGGAL_MASA_BERLAKU',
                      'TGL_MASA_BERLAKU',
                      'BERLAKU_SAMPAI',
                      'BERLAKU_SD',
                      'DOC_VALIDITY',
                      'TANGGAL_GELAR_PERKARA',
                      'TANGGAL_RESUME',
                      'TANGGAL_BA',
                      'TANGGAL_BA_BAWA'
                    ]);
                    if (allowedOperatorInputKeys.has(k)) {
                      return false;
                    }
                    // 3. Seluruh pola rujukan dokumen arsip pendahulu, tanggal terurai rantai, & data induk LP
                    if (
                      k.startsWith('NOMOR_') ||
                      k.startsWith('NO_') ||
                      k.startsWith('TANGGAL_') ||
                      k.startsWith('TGL_') ||
                      k.startsWith('DASAR_') ||
                      k.startsWith('TGL_ANGKA_') ||
                      k.startsWith('TANGGAL_ANGKA_') ||
                      k.startsWith('TERBILANG_TAHUN_') ||
                      k.startsWith('TANGGAL_TERURAI_') ||
                      k.endsWith('_NOMOR') ||
                      k.endsWith('_NO') ||
                      k.endsWith('_TANGGAL') ||
                      k.endsWith('_TGL')
                    ) {
                      return true;
                    }
                    // 3b. Tanggal terurai (HARI_*, BULAN_*, TAHUN_*) milik surat aktif & rantai arsip KUHAP
                    const archivedCodes = activeCaseDocs.map(d => (d.template_code || '').toUpperCase().trim()).filter(Boolean);
                    const chainDatePrefixes = new Set([
                      'SURAT', 'DOC', 'LP',
                      'SPRIN_SIDIK', 'SP_SIDIK', 'SIDIK', 'SURAT_PERINTAH_PENYIDIKAN',
                      'SPGAS_SIDIK', 'SPRIN_GAS_SIDIK', 'SP_GAS_SIDIK', 'GAS_SIDIK',
                      'SPDP', 'SPDP_TSK', 'SPDP_TERLAPOR',
                      'TAP_TSK', 'SP_TAP_TSK', 'SP_TAP', 'S_TAP_TSK', 'PENETAPAN_TERSANGKA',
                      'SPRIN_KAP', 'SP_KAP', 'SPRIN_KAP_DAN_BA',
                      'SPRIN_HAN', 'SP_HAN', 'SPRIN_HAN_DAN_BA',
                      'SPRIN_LIDIK', 'SP_LIDIK', 'SPGAS_LIDIK', 'LHP', 'LI',
                      ...archivedCodes
                    ]);
                    for (const prefixMatch of ['HARI_', 'BULAN_', 'TAHUN_']) {
                      if (k.startsWith(prefixMatch)) {
                        const suffix = k.slice(prefixMatch.length);
                        if (chainDatePrefixes.has(suffix)) return true;
                      }
                    }
                    // 4. Kunci kode arsip dinamis yang sudah tersimpan di activeCaseDocs
                    for (const code of archivedCodes) {
                      if (
                        k === code ||
                        k === `NOMOR_${code}` ||
                        k === `NO_${code}` ||
                        k === `TANGGAL_${code}` ||
                        k === `TGL_${code}` ||
                        k === `DASAR_${code}`
                      ) {
                        return true;
                      }
                    }
                    return false;
                  };

                  const rawTplDynamicFields = Array.isArray(currentTemplate?.dynamic_fields) ? [...currentTemplate.dynamic_fields] : [];
                  const presetForActiveTpl = MINDIK_PRESETS[activeCanonicalCode] || MINDIK_PRESETS[rawCodeNow] || [];
                  const presetHasMasaBerlaku = presetForActiveTpl.some(f => String(f.tag || '').toUpperCase() === 'MASA_BERLAKU');
                  const isSprinRequiringMasaBerlaku =
                    !isSprinKapActive &&
                    !isDetentionActive &&
                    (
                      presetHasMasaBerlaku ||
                      activeCanonicalCode.startsWith('SPRIN_SIDIK') ||
                      activeCanonicalCode.startsWith('SPGAS_SIDIK') ||
                      activeCanonicalCode.startsWith('SPRIN_GAS_SIDIK') ||
                      activeCanonicalCode.startsWith('SPRIN_SITA') ||
                      activeCanonicalCode === 'SPRIN_BUNGKUS_SEGEL' ||
                      activeCanonicalCode === 'SPRIN_TITIP_RAWAT_BB' ||
                      activeCanonicalCode === 'SPRIN_LIDIK' ||
                      activeCanonicalCode === 'SPGAS_LIDIK'
                    );
                  const MASA_BERLAKU_FIELD_KEY_SET = new Set([
                    'MASA_BERLAKU', 'MASA_BERLAKU_SURAT', 'MASA_BERLAKU_SPRIN',
                    'MASA_BERLAKU_SIDIK', 'MASA_BERLAKU_SITA', 'SPRIN_MASA_BERLAKU',
                    'TANGGAL_BERLAKU', 'TGL_BERLAKU', 'TANGGAL_MASA_BERLAKU',
                    'TGL_MASA_BERLAKU', 'BERLAKU_SAMPAI', 'BERLAKU_SD', 'DOC_VALIDITY'
                  ]);
                  const hasMasaBerlakuInTplFields = rawTplDynamicFields.some(f =>
                    MASA_BERLAKU_FIELD_KEY_SET.has(String(f.field_key || f.key || '').toUpperCase().trim())
                  );
                  if (isSprinRequiringMasaBerlaku && !hasMasaBerlakuInTplFields) {
                    rawTplDynamicFields.push({
                      field_key: 'MASA_BERLAKU',
                      key: 'MASA_BERLAKU',
                      label: 'Masa Berlaku Surat',
                      field_type: 'date'
                    });
                  }

                  const operatorDynamicFields = rawTplDynamicFields
                    .filter(f => !isAutoChainedReferenceField(f.field_key || f.key));

                  const effectiveTglBaKap = toIsoDateString(formValues.TANGGAL_BA_KAP) || toIsoDateString(formValues.TANGGAL_SURAT) || '';
                  const effectiveJamBaKap = formValues.JAM_BA_KAP_TIME || '09:00';
                  const effectiveTglPenangkapan = toIsoDateString(formValues.TANGGAL_PENANGKAPAN) || toIsoDateString(formValues.TANGGAL_SURAT) || '';
                  const effectiveJamPenangkapan = formValues.JAM_PENANGKAPAN_TIME || '08:00';
                  const parsedPenangkapanPreview = parseDateParts(effectiveTglPenangkapan);
                  const hariPenangkapanPreview = parsedPenangkapanPreview.hari || '-';
                  const tglPenangkapanPreview = effectiveTglPenangkapan ? formatTanggalIndonesia(effectiveTglPenangkapan) : '-';
                  const jamPenangkapanPreview = formatJamPolri(effectiveJamPenangkapan) || '08.00';

                  const effectiveTglLepasKap = toIsoDateString(formValues.TANGGAL_LEPAS_KAP_DATE) || toIsoDateString(formValues.TANGGAL_LEPAS_KAP) || toIsoDateString(formValues.TANGGAL_SURAT) || '';
                  const effectiveJamLepasKap = formValues.JAM_LEPAS_KAP_TIME || '10:00';
                  const previewLepasKapTags = buildWaktuBATags(effectiveTglLepasKap, effectiveJamLepasKap, 'LEPAS_KAP', formValues.TANGGAL_SURAT);
                  const effectiveTglGeledah = toIsoDateString(formValues.TANGGAL_GELEDAH_DATE) || toIsoDateString(formValues.TANGGAL_GELEDAH) || toIsoDateString(formValues.TANGGAL_SURAT) || '';
                  const effectiveJamGeledah = formValues.JAM_GELEDAH_TIME || '10:00';
                  const previewGeledahTags = buildWaktuBATags(effectiveTglGeledah, effectiveJamGeledah, 'GELEDAH', formValues.TANGGAL_SURAT);
                  const handleSelectSaksiBa = (slotNum, uid) => {
                    const chosen = allCaseSubjects.saksi.find(s => String(s._uid) === String(uid));
                    setFormValues((prev) => {
                      const next = { ...prev };
                      if (chosen) {
                        const normS = normalizeSubjectRecord(chosen, slotNum - 1, 'Saksi') || chosen;
                        next[`NAMA_SAKSI_${slotNum}`] = normS.nama || '';
                        next[`NIK_SAKSI_${slotNum}`] = normS.nik || '';
                        next[`TTL_SAKSI_${slotNum}`] = normS.ttl || '';
                        next[`PEKERJAAN_SAKSI_${slotNum}`] = normS.pekerjaan || '';
                        next[`KEWARGANEGARAAN_SAKSI_${slotNum}`] = normS.kewarganegaraan || 'Indonesia';
                        next[`AGAMA_SAKSI_${slotNum}`] = normS.agama || 'Islam';
                        next[`ALAMAT_SAKSI_${slotNum}`] = normS.alamat || '';
                      }
                      if (penggeledahanUiCfg.isPenggeledahanDoc && currentCase?.id) {
                        writeGeledahDraft(currentCase, next);
                      }
                      if (tahap6UiCfg.isTahap6Doc && currentCase?.id) {
                        writeTahap6Draft(currentCase, next);
                      }
                      if (tahap7UiCfg.isTahap7Doc && currentCase?.id) {
                        if (tahap7UiCfg.isDpoGroup) {
                          const targetSubjDpoSaksi = selectedTargetSubjects[0] || activeSuspect || caseSuspects[0] || null;
                          writeDpoDraft(currentCase, targetSubjDpoSaksi, next);
                        } else if (tahap7UiCfg.isDpbGroup) {
                          writeDpbDraft(currentCase, next);
                        } else {
                          writeTahap7CaseDraft(currentCase, next);
                        }
                      }
                      if (tahap8UiCfg.isTahap8Doc && currentCase?.id) {
                        if (s383IsWitnessFlow) {
                          writeBaHakSubjectDraft(window.localStorage, currentCase.id, s383Witness?.id, activeCanonicalCode, next, baHakActiveRole);
                        } else if (tahap8UiCfg.perSuspect) {
                          const targetSubjT8Saksi = selectedTargetSubjects[0] || activeSuspect || caseSuspects[0] || null;
                          writeTahap8TskDraft(currentCase, targetSubjT8Saksi, next);
                        } else {
                          writeTahap8CaseDraft(currentCase, next);
                        }
                      }
                      return next;
                    });
                    setIsSaved(false);
                  };
                  const handleCopyPenghuniFromSuspect = (uid = '') => {
                    const poolSuspects = selectedTargetSubjects.length > 0
                      ? selectedTargetSubjects
                      : (allCaseSubjects.tersangka.length > 0 ? allCaseSubjects.tersangka : caseSuspects);
                    const chosen = uid
                      ? (poolSuspects.find(s => String(s._uid || s.id || '') === String(uid)) || poolSuspects[0])
                      : (activeSuspect || poolSuspects[0]);
                    if (!chosen) return;
                    const normSubj = normalizeSubjectRecord(chosen, 0, 'Tersangka') || chosen;
                    setFormValues((prev) => {
                      const next = {
                        ...prev,
                        NAMA_PENGHUNI_GELEDAH: normSubj.nama || '',
                        NIK_PENGHUNI_GELEDAH: normSubj.nik || '',
                        TTL_PENGHUNI_GELEDAH: normSubj.ttl || '',
                        PEKERJAAN_PENGHUNI_GELEDAH: normSubj.pekerjaan || '',
                        KEWARGANEGARAAN_PENGHUNI_GELEDAH: normSubj.kewarganegaraan || 'Indonesia',
                        AGAMA_PENGHUNI_GELEDAH: normSubj.agama || 'Islam',
                        ALAMAT_PENGHUNI_GELEDAH: normSubj.alamat || ''
                      };
                      if (currentCase?.id) {
                        writeGeledahDraft(currentCase, next);
                      }
                      return next;
                    });
                    setIsSaved(false);
                  };

                  const targetSubjDetUi = selectedTargetSubjects[0] || activeSuspect || caseSuspects[0] || null;
                  const resolvedDetUi = (isDetentionActive || isKeluarHanActive)
                    ? resolveChainedDetentionDates({
                      templateCode: rawCodeNow || activeCanonicalCode,
                      templateTitle: titleNow,
                      tanggalSuratIso: formValues.TANGGAL_SURAT,
                      archivedDocs: activeCaseDocs,
                      targetSuspect: targetSubjDetUi,
                      explicitStartIso: toIsoDateString(formValues.MULAI_DITAHAN || formValues.TGL_MULAI_HAN || formValues.TANGGAL_MULAI_HAN),
                      explicitEndIso: toIsoDateString(formValues.AKHIR_DITAHAN || formValues.TGL_AKHIR_HAN || formValues.TANGGAL_AKHIR_HAN)
                    })
                    : null;
                  const effectiveMulaiHanIso = resolvedDetUi?.mulaiIso || toIsoDateString(formValues.TANGGAL_SURAT) || '';
                  const effectiveAkhirHanIso = resolvedDetUi?.akhirIso || (effectiveMulaiHanIso ? addDaysToIsoDate(effectiveMulaiHanIso, (detentionStageUi.durationDays || 20) - 1) : '');
                  const lamaHariHanPreview = hitungLamaHariInklusif(effectiveMulaiHanIso, effectiveAkhirHanIso);
                  const effectiveTglKeluarHan = toIsoDateString(formValues.TANGGAL_KELUAR_HAN_DATE) || toIsoDateString(formValues.TANGGAL_SURAT) || '';
                  const parsedKeluarHanPreview = parseDateParts(effectiveTglKeluarHan);
                  const effectiveTempatKeluarHan = formValues.TEMPAT_KELUAR_HAN || formValues.TEMPAT_SURAT || 'Tirawuta';
                  const effectiveTempatHan = formValues.TEMPAT_PENAHANAN ?? formValues.TEMPAT_HAN ?? 'Rumah Tahanan Negara Polres Kolaka Timur';
                  const effectiveTglBaHan = toIsoDateString(formValues.TANGGAL_BA_HAN_DATE) || toIsoDateString(formValues.TANGGAL_SURAT) || '';
                  const effectiveJamBaHan = formValues.JAM_BA_HAN_TIME || '09:00';
                  const effectiveTglPelaksanaanHan = toIsoDateString(formValues.TANGGAL_PELAKSANAAN_HAN) || effectiveMulaiHanIso || '';
                  const effectiveJamPelaksanaanHan = formValues.JAM_PELAKSANAAN_HAN_TIME || '08:30';
                  const parsedPelaksanaanHanPreview = parseDateParts(effectiveTglPelaksanaanHan);
                  const hariPelaksanaanHanPreview = parsedPelaksanaanHanPreview.hari || '-';
                  const tglPelaksanaanHanPreview = effectiveTglPelaksanaanHan ? formatTanggalIndonesia(effectiveTglPelaksanaanHan) : '-';
                  const jamPelaksanaanHanPreview = formatJamPolri(effectiveJamPelaksanaanHan) || '08.30';

                  const defaultSpglDateIso = formValues.TANGGAL_SURAT ? (addDaysToIsoDate(formValues.TANGGAL_SURAT, 3) || toIsoDateString(formValues.TANGGAL_SURAT)) : '';
                  const effectiveTglPanggilanIso = toIsoDateString(formValues.TANGGAL_PANGGILAN_ISO) || defaultSpglDateIso || '';
                  const effectiveJamPanggilanTime = formValues.JAM_PANGGILAN_TIME || '09:00';
                  const effectiveTempatPanggilan =
                    (formValues.TEMPAT_PANGGILAN && !/^(\.{2,}|\u2026+|-)$/.test(String(formValues.TEMPAT_PANGGILAN).trim()))
                      ? formValues.TEMPAT_PANGGILAN
                      : 'Ruang Unit Idik Satreskrim';
                  const parsedPanggilanPreview = parseDateParts(effectiveTglPanggilanIso);
                  const hariPanggilanPreview = parsedPanggilanPreview.hari || '-';
                  const tglPanggilanPreview = effectiveTglPanggilanIso ? formatTanggalIndonesia(effectiveTglPanggilanIso) : '-';
                  const jamPanggilanPreview = formatJamPolri(effectiveJamPanggilanTime) || '09.00';

                  const selectedPemanggilOfficer =
                    directoryInvestigatorsList.find(inv => String(inv.id) === String(formValues.SELECTED_PEMANGGIL_ID)) ||
                    directoryInvestigatorsList.find(inv => inv.fullLabel === String(formValues.MENEMUI_SIAPA || '').trim()) ||
                    directoryInvestigatorsList[0] ||
                    null;
                  const effectiveMenemuiSiapa =
                    formValues.MENEMUI_SIAPA ||
                    selectedPemanggilOfficer?.fullLabel ||
                    '';
                  const effectiveNoHpPemanggil =
                    formValues.NO_HP ??
                    formValues.NO_HP_PENYIDIK ??
                    formValues.HP_PENYIDIK ??
                    selectedPemanggilOfficer?.phone ??
                    '';
                  const filteredDirectoryInvestigators = directoryInvestigatorsList.filter((inv) => {
                    const q = pemanggilSearchQuery.trim().toLowerCase();
                    if (!q) return true;
                    return (
                      inv.fullLabel.toLowerCase().includes(q) ||
                      inv.nrp.toLowerCase().includes(q) ||
                      inv.jabatan.toLowerCase().includes(q) ||
                      inv.phone.toLowerCase().includes(q)
                    );
                  });

                  const handleSelectPemanggilOfficer = (inv) => {
                    if (!inv) return;
                    const autoJabPemanggil = resolveJabatanPenyidikByPangkat(inv.pangkatSingkat || inv.pangkat, inv.jabatan);
                    setFormValues((prev) => ({
                      ...prev,
                      SELECTED_PEMANGGIL_ID: inv.id,
                      MENEMUI_SIAPA: inv.fullLabel,
                      JABATAN_PEMANGGIL: autoJabPemanggil,
                      JABATAN_PEMANGGIL_UPPER: autoJabPemanggil.toUpperCase(),
                      MENEMUI_JABATAN: autoJabPemanggil,
                      NO_HP: inv.phone || '',
                      no_hp: inv.phone || '',
                      NO_HP_PENYIDIK: inv.phone || '',
                      HP_PENYIDIK: inv.phone || '',
                      TELEPON_PENYIDIK: inv.phone || ''
                    }));
                    setIsPemanggilDropdownOpen(false);
                    setPemanggilSearchQuery('');
                    setIsSaved(false);
                  };

                  if (
                    !isBaKapActive &&
                    !isLepasKapActive &&
                    !isDetentionActive &&
                    !isKeluarHanActive &&
                    !isSpglActive &&
                    !penggeledahanUiCfg.isPenggeledahanDoc &&
                    !penangguhanAlihUiCfg.isPenangguhanAlihDoc &&
                    !pembantaranLanjutanUiCfg.isPembantaranLanjutanDoc &&
                    !penghentianRjUiCfg.isPenghentianRjDoc &&
                    !tahap6UiCfg.isTahap6Doc &&
                    !tahap7UiCfg.isTahap7Doc &&
                    !tahap8UiCfg.isTahap8Doc &&
                    !spdpVarianUiCfg.isSpdpVarianDoc &&
                    !rjSp3UiCfg.isRjSp3Doc &&
                    !penyitaanUiCfg.isPenyitaanS17Doc &&
                    operatorDynamicFields.length === 0
                  ) return null;

                  return (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                      {isSpglActive && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          {/* Blok A — 1. Jadwal & Tempat Menghadap */}
                          <div style={{
                            padding: '12px 14px',
                            borderRadius: '10px',
                            background: '#161D2A',
                            border: '1px solid rgba(255, 42, 42, 0.30)',
                            display: 'flex',
                            flexDirection: 'column',
                            justifyContent: 'space-between',
                            gap: '10px'
                          }}>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px', flexWrap: 'wrap' }}>
                                <div style={{ fontSize: '11px', fontWeight: 800, color: '#FFFFFF', letterSpacing: '0.03em', textTransform: 'uppercase' }}>
                                  1. Jadwal &amp; Tempat Menghadap
                                </div>
                                <span style={{
                                  fontSize: '10px',
                                  fontWeight: 700,
                                  padding: '2px 8px',
                                  borderRadius: '999px',
                                  background: 'rgba(16, 185, 129, 0.14)',
                                  border: '1px solid rgba(16, 185, 129, 0.38)',
                                  color: '#6EE7B7'
                                }}>
                                  Otomatis Hari &amp; Format WITA
                                </span>
                              </div>

                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                <div>
                                  <label className="form-label" style={{ fontSize: '11px', fontWeight: 600, color: '#CBD5E1', marginBottom: '4px', display: 'block' }}>
                                    Tanggal Menghadap
                                  </label>
                                  <MindikDatePicker
                                    compact
                                    value={effectiveTglPanggilanIso ?? ''}
                                    onChange={(iso) => handleInputChange('TANGGAL_PANGGILAN_ISO', iso)}
                                  />
                                </div>
                                <div>
                                  <label className="form-label" style={{ fontSize: '11px', fontWeight: 600, color: '#CBD5E1', marginBottom: '4px', display: 'block' }}>
                                    Jam Menghadap (WITA)
                                  </label>
                                  <MindikTimePicker
                                    value={effectiveJamPanggilanTime ?? '09:00'}
                                    onChange={(t) => handleInputChange('JAM_PANGGILAN_TIME', t)}
                                  />
                                </div>
                                <div className="sm:col-span-2">
                                  <label className="form-label" style={{ fontSize: '11px', fontWeight: 600, color: '#CBD5E1', marginBottom: '4px', display: 'block' }}>
                                    Tempat Menghadap
                                  </label>
                                  <input
                                    type="text"
                                    value={effectiveTempatPanggilan ?? ''}
                                    onChange={(e) => handleInputChange('TEMPAT_PANGGILAN', e.target.value)}
                                    placeholder="Ruang Unit Idik Satreskrim"
                                    className="form-input"
                                    style={{
                                      width: '100%',
                                      fontSize: '12px',
                                      background: '#0B0E14',
                                      borderColor: 'rgba(148, 163, 184, 0.24)',
                                      color: '#FFFFFF'
                                    }}
                                  />
                                </div>
                              </div>
                            </div>

                            <div style={{
                              padding: '8px 10px',
                              borderRadius: '8px',
                              background: '#0B0E14',
                              border: '1px solid rgba(16, 185, 129, 0.28)',
                              fontSize: '11px',
                              color: '#94A3B8',
                              lineHeight: 1.45
                            }}>
                              Tercetak di surat:{' '}
                              <strong style={{ color: '#FFFFFF' }}>
                                pada hari {hariPanggilanPreview} tanggal {tglPanggilanPreview}, pukul {jamPanggilanPreview} WITA
                              </strong>
                            </div>
                          </div>

                          {/* Blok B — 2. Penyidik Pemanggil & Kontak Koordinasi ({MENEMUI_SIAPA} & {NO_HP}) */}
                          <div
                            ref={pemanggilDropdownRef}
                            style={{
                              padding: '12px 14px',
                              borderRadius: '10px',
                              background: '#161D2A',
                              border: '1px solid rgba(255, 42, 42, 0.30)',
                              display: 'flex',
                              flexDirection: 'column',
                              justifyContent: 'space-between',
                              gap: '10px',
                              position: 'relative'
                            }}
                          >
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px', flexWrap: 'wrap' }}>
                                <div style={{ fontSize: '11px', fontWeight: 800, color: '#FFFFFF', letterSpacing: '0.03em', textTransform: 'uppercase' }}>
                                  2. Penyidik Pemanggil &amp; Kontak Koordinasi
                                </div>
                                <span style={{
                                  fontSize: '10px',
                                  fontWeight: 700,
                                  padding: '2px 8px',
                                  borderRadius: '999px',
                                  background: 'rgba(255, 42, 42, 0.14)',
                                  border: '1px solid rgba(255, 42, 42, 0.40)',
                                  color: '#FCA5A5'
                                }}>
                                  Direktori Personel ({directoryInvestigatorsList.length})
                                </span>
                              </div>

                              {/* Custom Tactical Dropdown Midnight Crimson */}
                              <div style={{ position: 'relative' }}>
                                <label className="form-label" style={{ fontSize: '11px', fontWeight: 600, color: '#CBD5E1', marginBottom: '4px', display: 'block' }}>
                                  Pilih Penyidik Pemanggil (Otomatis Pangkat Singkat &amp; No. HP)
                                </label>
                                <button
                                  type="button"
                                  onClick={() => setIsPemanggilDropdownOpen(prev => !prev)}
                                  style={{
                                    width: '100%',
                                    padding: '8px 11px',
                                    borderRadius: '8px',
                                    background: '#0B0E14',
                                    border: isPemanggilDropdownOpen
                                      ? '1px solid #FF2A2A'
                                      : '1px solid rgba(255, 42, 42, 0.35)',
                                    boxShadow: isPemanggilDropdownOpen ? '0 0 0 2px rgba(255, 42, 42, 0.18)' : 'none',
                                    color: '#FFFFFF',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'space-between',
                                    gap: '8px',
                                    cursor: 'pointer',
                                    textAlign: 'left'
                                  }}
                                >
                                  <div style={{ minWidth: 0, flex: 1 }}>
                                    <div style={{ fontSize: '12px', fontWeight: 700, color: '#FFFFFF', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                      {effectiveMenemuiSiapa || 'Pilih Penyidik dari Direktori Personel...'}
                                    </div>
                                    <div className="mono" style={{ fontSize: '10.5px', color: '#94A3B8', marginTop: '1px', display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                                      <span>NRP: {selectedPemanggilOfficer?.nrp || '-'}</span>
                                      <span>•</span>
                                      <span style={{ color: effectiveNoHpPemanggil ? '#6EE7B7' : '#F59E0B' }}>
                                        HP: {effectiveNoHpPemanggil || 'Belum ada No. HP'}
                                      </span>
                                    </div>
                                  </div>
                                  <ChevronDown
                                    size={15}
                                    color="#FF2A2A"
                                    style={{
                                      flexShrink: 0,
                                      transform: isPemanggilDropdownOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                                      transition: 'transform 0.15s ease'
                                    }}
                                  />
                                </button>

                                {isPemanggilDropdownOpen && (
                                  <div style={{
                                    position: 'absolute',
                                    top: 'calc(100% + 6px)',
                                    left: 0,
                                    right: 0,
                                    zIndex: 70,
                                    background: '#11161F',
                                    borderRadius: '10px',
                                    border: '1px solid rgba(255, 42, 42, 0.45)',
                                    boxShadow: '0 16px 36px rgba(0, 0, 0, 0.78)',
                                    padding: '8px',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    gap: '6px'
                                  }}>
                                    <div style={{ position: 'relative' }}>
                                      <Search size={13} color="#94A3B8" style={{ position: 'absolute', left: '9px', top: '50%', transform: 'translateY(-50%)' }} />
                                      <input
                                        type="text"
                                        value={pemanggilSearchQuery}
                                        onChange={(e) => setPemanggilSearchQuery(e.target.value)}
                                        placeholder="Cari nama penyidik, pangkat, NRP, atau No. HP..."
                                        className="form-input"
                                        style={{
                                          width: '100%',
                                          paddingLeft: '28px',
                                          fontSize: '11.5px',
                                          background: '#0B0E14',
                                          borderColor: 'rgba(148, 163, 184, 0.24)',
                                          color: '#FFFFFF'
                                        }}
                                      />
                                    </div>

                                    <div style={{ maxHeight: '210px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                      {filteredDirectoryInvestigators.length === 0 ? (
                                        <div style={{ padding: '10px', fontSize: '11px', color: '#94A3B8', textAlign: 'center' }}>
                                          Tidak ada personel yang cocok.
                                        </div>
                                      ) : (
                                        filteredDirectoryInvestigators.map((inv) => {
                                          const isSelectedInv =
                                            String(inv.id) === String(formValues.SELECTED_PEMANGGIL_ID) ||
                                            inv.fullLabel === effectiveMenemuiSiapa;
                                          return (
                                            <button
                                              key={inv.id}
                                              type="button"
                                              onClick={() => handleSelectPemanggilOfficer(inv)}
                                              style={{
                                                width: '100%',
                                                padding: '7px 9px',
                                                borderRadius: '7px',
                                                background: isSelectedInv ? 'rgba(255, 42, 42, 0.16)' : '#0B0E14',
                                                border: isSelectedInv
                                                  ? '1px solid rgba(255, 42, 42, 0.55)'
                                                  : '1px solid rgba(148, 163, 184, 0.14)',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'space-between',
                                                gap: '8px',
                                                cursor: 'pointer',
                                                textAlign: 'left'
                                              }}
                                            >
                                              <div style={{ minWidth: 0, flex: 1 }}>
                                                <div style={{ fontSize: '11.5px', fontWeight: 700, color: '#FFFFFF', display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                                                  <span>{inv.fullLabel}</span>
                                                  {inv.nrp && (
                                                    <span className="mono" style={{
                                                      fontSize: '10px',
                                                      padding: '1px 6px',
                                                      borderRadius: '4px',
                                                      background: 'rgba(148, 163, 184, 0.14)',
                                                      color: '#CBD5E1'
                                                    }}>
                                                      NRP {inv.nrp}
                                                    </span>
                                                  )}
                                                </div>
                                                <div className="mono" style={{ fontSize: '10.5px', marginTop: '2px', color: inv.phone ? '#6EE7B7' : '#F59E0B' }}>
                                                  {inv.phone ? `HP: ${inv.phone}` : 'Belum ada No. HP di Direktori'}
                                                </div>
                                              </div>
                                              {isSelectedInv && <Check size={14} color="#FF2A2A" style={{ flexShrink: 0 }} />}
                                            </button>
                                          );
                                        })
                                      )}
                                    </div>
                                  </div>
                                )}
                              </div>

                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                <div>
                                  <label className="form-label" style={{ fontSize: '11px', fontWeight: 600, color: '#CBD5E1', marginBottom: '4px', display: 'block' }}>
                                    Menemui Penyidik ({'{MENEMUI_SIAPA}'})
                                  </label>
                                  <input
                                    type="text"
                                    value={effectiveMenemuiSiapa ?? ''}
                                    onChange={(e) => handleInputChange('MENEMUI_SIAPA', e.target.value)}
                                    placeholder="Contoh: BRIPKA MUH. ABDIANSYAH DANIAL, S.H."
                                    className="form-input"
                                    style={{
                                      width: '100%',
                                      fontSize: '12px',
                                      background: '#0B0E14',
                                      borderColor: 'rgba(148, 163, 184, 0.24)',
                                      color: '#FFFFFF'
                                    }}
                                  />
                                </div>
                                <div>
                                  <label className="form-label" style={{ fontSize: '11px', fontWeight: 600, color: '#CBD5E1', marginBottom: '4px', display: 'block' }}>
                                    Nomor HP Koordinasi ({'{NO_HP}'})
                                  </label>
                                  <div style={{ position: 'relative' }}>
                                    <Phone size={12} color="#6EE7B7" style={{ position: 'absolute', left: '9px', top: '50%', transform: 'translateY(-50%)' }} />
                                    <input
                                      type="text"
                                      value={effectiveNoHpPemanggil ?? ''}
                                      onChange={(e) => handleInputChange('NO_HP', e.target.value)}
                                      placeholder="0812-xxxx-xxxx"
                                      className="form-input mono"
                                      style={{
                                        width: '100%',
                                        paddingLeft: '27px',
                                        fontSize: '12px',
                                        background: '#0B0E14',
                                        borderColor: 'rgba(16, 185, 129, 0.35)',
                                        color: '#FFFFFF'
                                      }}
                                    />
                                  </div>
                                </div>
                              </div>
                            </div>

                            <div style={{
                              padding: '8px 10px',
                              borderRadius: '8px',
                              background: '#0B0E14',
                              border: '1px solid rgba(148, 163, 184, 0.18)',
                              fontSize: '11px',
                              color: '#94A3B8',
                              lineHeight: 1.45
                            }}>
                              Tercetak di surat:{' '}
                              <strong style={{ color: '#FFFFFF' }}>
                                Menemui {effectiveMenemuiSiapa || '...'} ({effectiveNoHpPemanggil || 'No. HP belum diisi'})
                              </strong>
                            </div>
                          </div>
                        </div>
                      )}

                      {isDetentionActive && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                          {/* Blok A: Masa & Tempat Penahanan (Otomatis Inklusif) */}
                          <div style={{
                            padding: '12px 14px',
                            borderRadius: '10px',
                            background: '#161D2A',
                            border: '1px solid rgba(255, 42, 42, 0.30)',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '10px'
                          }}>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px' }}>
                              <div style={{ fontSize: '11px', fontWeight: 800, color: '#FFFFFF', letterSpacing: '0.03em', textTransform: 'uppercase' }}>
                                Masa &amp; Tempat Penahanan (Otomatis {detentionStageUi.durationDays} Hari Inklusif)
                              </div>
                              <span style={{
                                fontSize: '10px',
                                fontWeight: 700,
                                padding: '2px 8px',
                                borderRadius: '999px',
                                background: 'rgba(16, 185, 129, 0.14)',
                                border: '1px solid rgba(16, 185, 129, 0.38)',
                                color: '#6EE7B7'
                              }}>
                                {detentionStageUi.stage === 'SP_HAN'
                                  ? 'Tahap 1: SP.Han Penyidik (20 Hari)'
                                  : detentionStageUi.stage === 'PU'
                                    ? 'Tahap 2: Perpanjangan PU / Kejari (40 Hari — H+1 SP.Han)'
                                    : detentionStageUi.stage === 'PN1'
                                      ? 'Tahap 3: Perpanjangan Ketua PN 1 (30 Hari — H+1 PU)'
                                      : 'Tahap 4: Perpanjangan Ketua PN 2 (30 Hari — H+1 PN 1)'}
                              </span>
                            </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                <div className="md:col-span-7">
                  <label className="form-label" style={{ fontSize: '11px', fontWeight: 600, color: '#CBD5E1', marginBottom: '4px', display: 'block' }}>
                    Rentang Penahanan (Otomatis {detentionStageUi.durationDays} Hari Inklusif)
                  </label>
                  <MindikDateRangePicker
                    preset={
                      detentionStageUi.stage === 'SP_HAN'
                        ? 'tahan20'
                        : detentionStageUi.stage === 'PU'
                          ? 'pu40'
                          : 'pn30'
                    }
                    startValue={effectiveMulaiHanIso ?? ''}
                    endValue={effectiveAkhirHanIso ?? ''}
                    startLabel="Mulai Ditahan"
                    endLabel={`Akhir (${detentionStageUi.durationDays} Hr)`}
                    onRangeChange={(s, e) => {
                      handleInputChange('MULAI_DITAHAN', s);
                      if (e) handleInputChange('AKHIR_DITAHAN', e);
                    }}
                  />
                </div>
                <div className="md:col-span-5">
                  <label className="form-label" style={{ fontSize: '11px', fontWeight: 600, color: '#CBD5E1', marginBottom: '4px', display: 'block' }}>
                    Tempat Penahanan
                  </label>
                  <input
                    type="text"
                    value={effectiveTempatHan ?? ''}
                    onChange={(e) => handleInputChange('TEMPAT_PENAHANAN', e.target.value)}
                    placeholder="Rumah Tahanan Negara Polres Kolaka Timur"
                    className="form-input"
                    style={{
                      width: '100%',
                      fontSize: '12px',
                      background: '#0B0E14',
                      borderColor: 'rgba(148, 163, 184, 0.24)',
                      color: '#FFFFFF'
                    }}
                  />
                </div>
              </div>

              <div style={{
                padding: '7px 10px',
                borderRadius: '7px',
                background: '#0B0E14',
                border: '1px solid rgba(16, 185, 129, 0.28)',
                fontSize: '11px',
                color: '#6EE7B7'
              }}>
                Perhitungan inklusif (tanggal mulai dihitung hari ke-1):{' '}
                <strong style={{ color: '#FFFFFF' }}>
                  {effectiveMulaiHanIso ? formatTanggalIndonesia(effectiveMulaiHanIso) : '-'} s.d. {effectiveAkhirHanIso ? formatTanggalIndonesia(effectiveAkhirHanIso) : '-'} ({detentionStageUi.durationDays} hari)
                </strong>
              </div>
            </div>

            {/* Blok B & Blok C: Waktu BA Penahanan & Waktu Pelaksanaan Penahanan */}
            {isBaHanActive && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {/* Blok B — 1. Waktu BA Penahanan */}
                <div style={{
                  padding: '12px 14px',
                  borderRadius: '10px',
                  background: '#161D2A',
                  border: '1px solid rgba(255, 42, 42, 0.30)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px'
                }}>
                  <div style={{ fontSize: '11px', fontWeight: 800, color: '#FFFFFF', letterSpacing: '0.03em', textTransform: 'uppercase' }}>
                    1. Waktu BA Penahanan
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="form-label" style={{ fontSize: '11px', fontWeight: 600, color: '#CBD5E1', marginBottom: '4px', display: 'block' }}>
                        Tanggal BA HAN
                      </label>
                      <MindikDatePicker
                        compact
                        value={effectiveTglBaHan ?? ''}
                        onChange={(iso) => handleInputChange('TANGGAL_BA_HAN_DATE', iso)}
                      />
                    </div>
                    <div>
                      <label className="form-label" style={{ fontSize: '11px', fontWeight: 600, color: '#CBD5E1', marginBottom: '4px', display: 'block' }}>
                        Jam BA HAN (WITA)
                      </label>
                      <MindikTimePicker
                        value={effectiveJamBaHan ?? '09:00'}
                        onChange={(t) => handleInputChange('JAM_BA_HAN_TIME', t)}
                      />
                    </div>
                  </div>
                </div>

                {/* Blok C — 2. Waktu Pelaksanaan Penahanan */}
                <div style={{
                  padding: '12px 14px',
                  borderRadius: '10px',
                  background: '#161D2A',
                  border: '1px solid rgba(255, 42, 42, 0.30)',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '10px'
                }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    <div style={{ fontSize: '11px', fontWeight: 800, color: '#FFFFFF', letterSpacing: '0.03em', textTransform: 'uppercase' }}>
                      2. Waktu Pelaksanaan Penahanan
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className="form-label" style={{ fontSize: '11px', fontWeight: 600, color: '#CBD5E1', marginBottom: '4px', display: 'block' }}>
                          Tanggal Pelaksanaan Penahanan
                        </label>
                        <MindikDatePicker
                          compact
                          value={effectiveTglPelaksanaanHan ?? ''}
                          onChange={(iso) => handleInputChange('TANGGAL_PELAKSANAAN_HAN', iso)}
                        />
                      </div>
                      <div>
                        <label className="form-label" style={{ fontSize: '11px', fontWeight: 600, color: '#CBD5E1', marginBottom: '4px', display: 'block' }}>
                          Jam Penahanan (WITA)
                        </label>
                        <MindikTimePicker
                          value={effectiveJamPelaksanaanHan ?? '08:30'}
                          onChange={(t) => handleInputChange('JAM_PELAKSANAAN_HAN_TIME', t)}
                        />
                      </div>
                    </div>
                  </div>

                  <div style={{
                    padding: '8px 10px',
                    borderRadius: '8px',
                    background: '#0B0E14',
                    border: '1px solid rgba(148, 163, 184, 0.18)',
                    fontSize: '11px',
                    color: '#94A3B8',
                    lineHeight: 1.45
                  }}>
                    Tercetak di BA:{' '}
                    <strong style={{ color: '#FFFFFF' }}>
                      Hari {hariPelaksanaanHanPreview} tanggal {tglPelaksanaanHanPreview}, sekitar Pukul {jamPelaksanaanHanPreview} WITA
                    </strong>
                  </div>
                </div>
              </div>
            )}
        </div>
                      )}
        {isKeluarHanActive && (
          <div style={{
            padding: '12px 14px',
            borderRadius: '10px',
            background: '#161D2A',
            border: '1px solid rgba(56, 189, 248, 0.30)',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
              <div style={{ fontSize: '11px', fontWeight: 800, color: '#FFFFFF', letterSpacing: '0.03em', textTransform: 'uppercase' }}>
                Masa Penahanan &amp; Pelaksanaan Pengeluaran Tahanan
              </div>
              <span style={{
                fontSize: '10px',
                fontWeight: 700,
                padding: '2px 8px',
                borderRadius: '999px',
                background: 'rgba(56, 189, 248, 0.14)',
                border: '1px solid rgba(56, 189, 248, 0.35)',
                color: '#38BDF8'
              }}>
                {lamaHariHanPreview ? `${lamaHariHanPreview} Hari Inklusif` : 'Hitung Otomatis'}
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
              <div className="md:col-span-6">
                <label className="form-label" style={{ fontSize: '11px', fontWeight: 600, color: '#CBD5E1', marginBottom: '4px', display: 'block' }}>
                  Rentang Masa Tahanan (Mulai s.d. Akhir)
                </label>
                <MindikDateRangePicker
                  preset="custom"
                  startValue={effectiveMulaiHanIso ?? ''}
                  endValue={effectiveAkhirHanIso ?? ''}
                  startLabel="Tgl Mulai Ditahan"
                  endLabel="Tgl Akhir Ditahan"
                  onRangeChange={(s, e) => {
                    handleInputChange('TANGGAL_MULAI_HAN', s);
                    if (e) handleInputChange('TANGGAL_AKHIR_HAN', e);
                  }}
                />
              </div>
              <div className="md:col-span-3">
                <label className="form-label" style={{ fontSize: '11px', fontWeight: 600, color: '#CBD5E1', marginBottom: '4px', display: 'block' }}>
                  Tanggal Pengeluaran
                </label>
                <MindikDatePicker
                  compact
                  value={effectiveTglKeluarHan ?? ''}
                  onChange={(iso) => handleInputChange('TANGGAL_KELUAR_HAN_DATE', iso)}
                />
              </div>
              <div className="md:col-span-3">
                <label className="form-label" style={{ fontSize: '11px', fontWeight: 600, color: '#CBD5E1', marginBottom: '4px', display: 'block' }}>
                  Tempat Pengeluaran
                </label>
                <input
                  type="text"
                  value={effectiveTempatKeluarHan ?? 'Tirawuta'}
                  onChange={(e) => handleInputChange('TEMPAT_KELUAR_HAN', e.target.value)}
                  className="form-input"
                  style={{ width: '100%', fontSize: '12px', background: '#0B0E14', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }}
                />
              </div>
            </div>
            <div style={{
              padding: '8px 10px',
              borderRadius: '8px',
              background: '#0B0E14',
              border: '1px solid rgba(148, 163, 184, 0.18)',
              fontSize: '11px',
              color: '#94A3B8',
              lineHeight: 1.45
            }}>
              Terurai di BA Keluar:{' '}
              <strong style={{ color: '#FFFFFF' }}>
                Hari {parsedKeluarHanPreview.hari || '-'} tanggal {parsedKeluarHanPreview.tanggal || '-'} bulan {parsedKeluarHanPreview.bulan || '-'} tahun {parsedKeluarHanPreview.tahun || '-'} ({parsedKeluarHanPreview.terbilangTahun || '-'}) — {effectiveTempatKeluarHan}
              </strong>
            </div>
          </div>
        )}
        {isBaKapActive && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {/* Sub-Blok 1: Waktu BA Penangkapan */}
            <div style={{
              padding: '12px 14px',
              borderRadius: '10px',
              background: '#161D2A',
              border: '1px solid rgba(255, 42, 42, 0.30)',
              display: 'flex',
              flexDirection: 'column',
              gap: '10px'
            }}>
              <div style={{ fontSize: '11px', fontWeight: 800, color: '#FFFFFF', letterSpacing: '0.03em', textTransform: 'uppercase' }}>
                1. Waktu BA Penangkapan
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="form-label" style={{ fontSize: '11px', fontWeight: 600, color: '#CBD5E1', marginBottom: '4px', display: 'block' }}>
                    Tanggal BA KAP
                  </label>
                  <MindikDatePicker
                    compact
                    value={effectiveTglBaKap ?? ''}
                    onChange={(iso) => handleInputChange('TANGGAL_BA_KAP', iso)}
                  />
                </div>
                <div>
                  <label className="form-label" style={{ fontSize: '11px', fontWeight: 600, color: '#CBD5E1', marginBottom: '4px', display: 'block' }}>
                    Jam BA KAP (WITA)
                  </label>
                  <MindikTimePicker
                    value={effectiveJamBaKap ?? '09:00'}
                    onChange={(t) => handleInputChange('JAM_BA_KAP_TIME', t)}
                  />
                </div>
              </div>
            </div>

            {/* Sub-Blok 2: Waktu & Tempat Penangkapan (Saat Tersangka Ditangkap) */}
            <div style={{
              padding: '12px 14px',
              borderRadius: '10px',
              background: '#161D2A',
              border: '1px solid rgba(255, 42, 42, 0.30)',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: '10px'
            }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <div style={{ fontSize: '11px', fontWeight: 800, color: '#FFFFFF', letterSpacing: '0.03em', textTransform: 'uppercase' }}>
                  2. Waktu &amp; Tempat Penangkapan (Saat Tersangka Ditangkap)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="form-label" style={{ fontSize: '11px', fontWeight: 600, color: '#CBD5E1', marginBottom: '4px', display: 'block' }}>
                      Tanggal Penangkapan
                    </label>
                    <MindikDatePicker
                      compact
                      value={effectiveTglPenangkapan ?? ''}
                      onChange={(iso) => handleInputChange('TANGGAL_PENANGKAPAN', iso)}
                    />
                  </div>
                  <div>
                    <label className="form-label" style={{ fontSize: '11px', fontWeight: 600, color: '#CBD5E1', marginBottom: '4px', display: 'block' }}>
                      Jam Penangkapan (WITA)
                    </label>
                    <MindikTimePicker
                      value={effectiveJamPenangkapan ?? '08:00'}
                      onChange={(t) => handleInputChange('JAM_PENANGKAPAN_TIME', t)}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="form-label" style={{ fontSize: '11px', fontWeight: 600, color: '#CBD5E1', marginBottom: '4px', display: 'block' }}>
                      Tempat Penangkapan
                    </label>
                    <input
                      type="text"
                      value={formValues.TEMPAT_KAP ?? ''}
                      onChange={(e) => handleInputChange('TEMPAT_KAP', e.target.value)}
                      placeholder="Contoh: Desa Tirawuta, Kec. Tirawuta, Kab. Kolaka Timur"
                      className="form-input"
                      style={{
                        width: '100%',
                        fontSize: '12px',
                        background: '#0B0E14',
                        borderColor: 'rgba(148, 163, 184, 0.24)',
                        color: '#FFFFFF'
                      }}
                    />
                  </div>
                </div>
              </div>

              <div style={{
                padding: '8px 10px',
                borderRadius: '8px',
                background: '#0B0E14',
                border: '1px solid rgba(148, 163, 184, 0.18)',
                fontSize: '11px',
                color: '#94A3B8',
                lineHeight: 1.45
              }}>
                Tercetak di BA:{' '}
                <strong style={{ color: '#FFFFFF' }}>
                  bertempat di {formValues.TEMPAT_KAP || '...'}, Pada Hari {hariPenangkapanPreview} tanggal {tglPenangkapanPreview}, sekitar Pukul {jamPenangkapanPreview} WITA
                </strong>
              </div>
            </div>
          </div>
        )}

{
  isLepasKapActive && (
    <div style={{
      padding: '14px',
      borderRadius: '10px',
      background: '#161D2A',
      border: '1px solid rgba(56, 189, 248, 0.35)',
      display: 'flex',
      flexDirection: 'column',
      gap: '12px'
    }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
        <span style={{ fontSize: '11.5px', fontWeight: 800, color: '#FFFFFF', letterSpacing: '0.03em', textTransform: 'uppercase' }}>
          Waktu BA Pelepasan Penangkapan &amp; Identitas 2 Saksi (10.2)
        </span>
        <span className="mono" style={{
          fontSize: '10px',
          fontWeight: 700,
          padding: '2px 8px',
          borderRadius: '999px',
          background: 'rgba(56, 189, 248, 0.14)',
          border: '1px solid rgba(56, 189, 248, 0.35)',
          color: '#38BDF8'
        }}>
          S-6.12 &amp; S-6.13
        </span>
      </div>

      {/* Tanggal & Jam Pelepasan Penangkapan */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <div>
          <label className="form-label" style={{ fontSize: '11px', fontWeight: 600, color: '#CBD5E1', marginBottom: '4px', display: 'block' }}>
            Tanggal Pelepasan Penangkapan
          </label>
          <MindikDatePicker
            compact
            value={effectiveTglLepasKap ?? ''}
            onChange={(iso) => handleInputChange('TANGGAL_LEPAS_KAP_DATE', iso)}
          />
        </div>
        <div>
          <label className="form-label" style={{ fontSize: '11px', fontWeight: 600, color: '#CBD5E1', marginBottom: '4px', display: 'block' }}>
            Jam Pelepasan (WITA)
          </label>
          <MindikTimePicker
            value={effectiveJamLepasKap ?? '10:00'}
            onChange={(t) => handleInputChange('JAM_LEPAS_KAP_TIME', t)}
          />
        </div>
      </div>
      <div style={{
        padding: '8px 10px',
        borderRadius: '8px',
        background: '#0B0E14',
        border: '1px solid rgba(148, 163, 184, 0.18)',
        fontSize: '11px',
        color: '#94A3B8',
        lineHeight: 1.45
      }}>
        Terurai di BA Pelepasan:{' '}
        <strong style={{ color: '#FFFFFF' }}>
          Hari {previewLepasKapTags.HARI_LEPAS_KAP || '-'} tanggal {previewLepasKapTags.TANGGAL_LEPAS_KAP || '-'} bulan {previewLepasKapTags.BULAN_LEPAS_KAP || '-'} tahun {previewLepasKapTags.TAHUN_LEPAS_KAP || '-'} ({previewLepasKapTags.TERBILANG_TAHUN_LEPAS_KAP || '-'}), Pukul {previewLepasKapTags.JAM_LEPAS_KAP || '10.00'} WITA
        </strong>
      </div>

      {/* Input / Pilih 2 Saksi BA */}
      <TwoWitnessBaCards
        formValues={formValues}
        onChangeField={handleInputChange}
        onSelectCaseWitness={handleSelectSaksiBa}
        saksiPool={allCaseSubjects.saksi}
        includeJabatan={false}
        cardTitlePrefix="Saksi"
      />
    </div>
  )
}

                      {
    penggeledahanUiCfg.isPenggeledahanDoc && (() => {
      const badgeMap = {
        '01_BADAN': 'S-6.6 & S-6.7',
        '02_RUMAH_MENDESAK': 'S-15 & S-15.2',
        '03_PERSETUJUAN_KPN': 'S-15.3',
        '04_IZIN_KPN': 'S-15.5',
        '05_RUMAH_IZIN_PN': 'S-15.7 & S-15.2'
      };
      const geledahBadge = badgeMap[penggeledahanUiCfg.subtype] || 'GELEDAH';
      const suspectCopyPool = allCaseSubjects.tersangka.length > 0 ? allCaseSubjects.tersangka : caseSuspects;
      return (
        <div style={{
          padding: '14px',
          borderRadius: '10px',
          background: '#161D2A',
          border: '1px solid rgba(251, 191, 36, 0.35)',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
            <span style={{ fontSize: '11.5px', fontWeight: 800, color: '#FFFFFF', letterSpacing: '0.03em', textTransform: 'uppercase' }}>
              Data Penggeledahan &amp; Berita Acara ({penggeledahanUiCfg.subtype.replace('_', ' ')})
            </span>
            <span className="mono" style={{
              fontSize: '10px',
              fontWeight: 700,
              padding: '2px 8px',
              borderRadius: '999px',
              background: 'rgba(251, 191, 36, 0.14)',
              border: '1px solid rgba(251, 191, 36, 0.35)',
              color: '#FBBF24'
            }}>
              {geledahBadge}
            </span>
          </div>

          {penggeledahanUiCfg.needsSprinRef && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5" style={{ padding: '10px', borderRadius: '8px', background: '#0B0E14', border: '1px solid rgba(148, 163, 184, 0.2)' }}>
              <div>
                <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '3px', display: 'block' }}>
                  No. Sprin Geledah (Rujukan 02)
                </label>
                <input
                  type="text"
                  value={formValues.NO_SPRIN_GELEDAH ?? ''}
                  onChange={(e) => handleInputChange('NO_SPRIN_GELEDAH', e.target.value)}
                  placeholder="Otomatis dari arsip 02 atau isi manual"
                  className="form-input mono"
                  style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }}
                />
              </div>
              <div>
                <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '3px', display: 'block' }}>
                  Tgl. Sprin Geledah
                </label>
                <MindikDatePicker
                  compact
                  value={toIsoDateString(formValues.TGL_SPRIN_GELEDAH) || ''}
                  onChange={(iso) => handleInputChange('TGL_SPRIN_GELEDAH', iso)}
                />
              </div>
              <div>
                <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '3px', display: 'block' }}>
                  Tgl. BA Geledah (Pelaksanaan)
                </label>
                <MindikDatePicker
                  compact
                  value={toIsoDateString(formValues.TGL_BA_GELEDAH) || ''}
                  onChange={(iso) => handleInputChange('TGL_BA_GELEDAH', iso)}
                />
              </div>
            </div>
          )}

          {penggeledahanUiCfg.needsIzinRef && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5" style={{ padding: '10px', borderRadius: '8px', background: '#0B0E14', border: '1px solid rgba(148, 163, 184, 0.2)' }}>
              <div>
                <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '3px', display: 'block' }}>
                  No. Surat Permintaan Izin KPN (Rujukan 04)
                </label>
                <input
                  type="text"
                  value={formValues.NO_SURAT_IZIN_GELEDAH ?? ''}
                  onChange={(e) => handleInputChange('NO_SURAT_IZIN_GELEDAH', e.target.value)}
                  placeholder="Otomatis dari arsip 04 atau isi manual"
                  className="form-input mono"
                  style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }}
                />
              </div>
              <div>
                <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '3px', display: 'block' }}>
                  Tgl. Surat Permintaan Izin KPN
                </label>
                <MindikDatePicker
                  compact
                  value={toIsoDateString(formValues.TGL_SURAT_IZIN_GELEDAH) || ''}
                  onChange={(iso) => handleInputChange('TGL_SURAT_IZIN_GELEDAH', iso)}
                />
              </div>
              <div>
                <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#FDE68A', marginBottom: '3px', display: 'block' }}>
                  No. Penetapan Izin Ketua PN
                </label>
                <input
                  type="text"
                  value={formValues.NO_TAP_IZIN_GELEDAH ?? ''}
                  onChange={(e) => handleInputChange('NO_TAP_IZIN_GELEDAH', e.target.value)}
                  placeholder="Contoh: .../Pen.Pid.B-Gld/2026/PN Kka"
                  className="form-input mono"
                  style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(251, 191, 36, 0.35)', color: '#FFFFFF' }}
                />
              </div>
              <div>
                <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#FDE68A', marginBottom: '3px', display: 'block' }}>
                  Tgl. Penetapan Izin Ketua PN
                </label>
                <MindikDatePicker
                  compact
                  value={toIsoDateString(formValues.TGL_TAP_IZIN_GELEDAH) || ''}
                  onChange={(iso) => handleInputChange('TGL_TAP_IZIN_GELEDAH', iso)}
                />
              </div>
            </div>
          )}

          {penggeledahanUiCfg.needsWaktuBA && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="form-label" style={{ fontSize: '11px', fontWeight: 600, color: '#CBD5E1', marginBottom: '4px', display: 'block' }}>
                    Tanggal BA Penggeledahan
                  </label>
                  <MindikDatePicker
                    compact
                    value={effectiveTglGeledah ?? ''}
                    onChange={(iso) => handleInputChange('TANGGAL_GELEDAH_DATE', iso)}
                  />
                </div>
                <div>
                  <label className="form-label" style={{ fontSize: '11px', fontWeight: 600, color: '#CBD5E1', marginBottom: '4px', display: 'block' }}>
                    Jam Pelaksanaan Geledah (WITA)
                  </label>
                  <MindikTimePicker
                    value={effectiveJamGeledah ?? '10:00'}
                    onChange={(t) => handleInputChange('JAM_GELEDAH_TIME', t)}
                  />
                </div>
              </div>
              <div style={{
                padding: '8px 10px',
                borderRadius: '8px',
                background: '#0B0E14',
                border: '1px solid rgba(148, 163, 184, 0.18)',
                fontSize: '11px',
                color: '#94A3B8',
                lineHeight: 1.45
              }}>
                Terurai di BA Geledah:{' '}
                <strong style={{ color: '#FFFFFF' }}>
                  Hari {previewGeledahTags.HARI_GELEDAH || '-'} tanggal {previewGeledahTags.TANGGAL_GELEDAH || '-'} bulan {previewGeledahTags.BULAN_GELEDAH || '-'} tahun {previewGeledahTags.TAHUN_GELEDAH || '-'} ({previewGeledahTags.TERBILANG_TAHUN_GELEDAH || '-'}), Pukul {previewGeledahTags.JAM_GELEDAH || '10.00'} WITA
                </strong>
              </div>
            </>
          )}

          {penggeledahanUiCfg.needsLokasi && (
            <div>
              <label className="form-label" style={{ fontSize: '11px', fontWeight: 600, color: '#CBD5E1', marginBottom: '4px', display: 'block' }}>
                Lokasi / Tempat Penggeledahan
              </label>
              <input
                type="text"
                value={formValues.LOKASI_GELEDAH ?? ''}
                onChange={(e) => handleInputChange('LOKASI_GELEDAH', e.target.value)}
                placeholder="Contoh: Rumah tinggal / pekarangan di Desa..., Kec..., Kab. Kolaka Timur"
                className="form-input"
                style={{ width: '100%', fontSize: '12px', background: '#0B0E14', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }}
              />
            </div>
          )}

          {penggeledahanUiCfg.needsPenghuni && (
            <div style={{
              padding: '12px',
              borderRadius: '8px',
              background: '#0B0E14',
              border: '1px solid rgba(148, 163, 184, 0.22)',
              display: 'flex',
              flexDirection: 'column',
              gap: '8px'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                <span style={{ fontSize: '11px', fontWeight: 800, color: '#E2E8F0', textTransform: 'uppercase' }}>
                  Identitas Penghuni / Pemilik Rumah
                </span>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                  {suspectCopyPool.length > 1 && (
                    <select
                      defaultValue=""
                      onChange={(e) => {
                        if (e.target.value) handleCopyPenghuniFromSuspect(e.target.value);
                      }}
                      className="form-select"
                      style={{ fontSize: '11px', padding: '3px 8px', background: '#161D2A', borderColor: 'rgba(148, 163, 184, 0.3)', color: '#E2E8F0' }}
                    >
                      <option value="">-- Salin dari Tersangka... --</option>
                      {suspectCopyPool.map((ts) => (
                        <option key={ts._uid || ts.id} value={ts._uid || ts.id}>
                          {ts.nama_lengkap || ts.nama}
                        </option>
                      ))}
                    </select>
                  )}
                  <button
                    type="button"
                    onClick={() => handleCopyPenghuniFromSuspect('')}
                    disabled={suspectCopyPool.length === 0}
                    style={{
                      fontSize: '11px',
                      fontWeight: 700,
                      padding: '4px 10px',
                      borderRadius: '6px',
                      background: 'rgba(251, 191, 36, 0.16)',
                      border: '1px solid rgba(251, 191, 36, 0.45)',
                      color: '#FDE68A',
                      cursor: suspectCopyPool.length === 0 ? 'not-allowed' : 'pointer',
                      opacity: suspectCopyPool.length === 0 ? 0.5 : 1
                    }}
                  >
                    Salin dari Tersangka
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {[
                  { key: 'NAMA_PENGHUNI_GELEDAH', label: 'Nama Penghuni / Pemilik', ph: 'Nama lengkap penghuni rumah' },
                  { key: 'NIK_PENGHUNI_GELEDAH', label: 'NIK Penghuni', ph: '16 digit NIK' },
                  { key: 'TTL_PENGHUNI_GELEDAH', label: 'Tempat / Tanggal Lahir', ph: 'Contoh: Kolaka, 10 Mei 1990' },
                  { key: 'PEKERJAAN_PENGHUNI_GELEDAH', label: 'Pekerjaan', ph: 'Contoh: Petani / Wiraswasta' },
                  { key: 'KEWARGANEGARAAN_PENGHUNI_GELEDAH', label: 'Kewarganegaraan', ph: 'Indonesia' },
                  { key: 'AGAMA_PENGHUNI_GELEDAH', label: 'Agama', ph: 'Islam' },
                  { key: 'ALAMAT_PENGHUNI_GELEDAH', label: 'Alamat Penghuni', ph: 'Alamat lengkap sesuai KTP / domisili', fullWidth: true }
                ].map((pf) => (
                  <div key={pf.key} className={pf.fullWidth ? 'md:col-span-2' : ''}>
                    <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#94A3B8', marginBottom: '2px', display: 'block' }}>
                      {pf.label}
                    </label>
                    <input
                      type="text"
                      value={formValues[pf.key] ?? ''}
                      onChange={(e) => handleInputChange(pf.key, e.target.value)}
                      placeholder={pf.ph}
                      className="form-input"
                      style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }}
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

                            {penggeledahanUiCfg.needsSaksi && (
                              <TwoWitnessBaCards
                                formValues={formValues}
                                onChangeField={handleInputChange}
                                onSelectCaseWitness={handleSelectSaksiBa}
                                saksiPool={allCaseSubjects.saksi}
                                includeJabatan={penggeledahanUiCfg.needsJabatanSaksi}
                                cardTitlePrefix="Saksi"
                              />
                            )}

          {penggeledahanUiCfg.needsHasil && (
            <div>
              <label className="form-label" style={{ fontSize: '11px', fontWeight: 600, color: '#CBD5E1', marginBottom: '4px', display: 'block' }}>
                Uraian Hasil Penggeledahan / Objek Barang yang Dicari atau Ditemukan
              </label>
              <textarea
                rows={3}
                value={formValues.URAIAN_HASIL_GELEDAH ?? ''}
                onChange={(e) => handleInputChange('URAIAN_HASIL_GELEDAH', e.target.value)}
                placeholder="Tuliskan hasil penggeledahan atau rincian barang yang ditemukan/dicari..."
                className="form-input"
                style={{ width: '100%', fontSize: '12px', background: '#0B0E14', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF', resize: 'vertical' }}
              />
            </div>
          )}
        </div>
      );
    })()
  }

  {
    penangguhanAlihUiCfg.isPenangguhanAlihDoc && (() => {
      const penBadgeMap = {
        '06_TAP_JAMINAN': 'S-9',
        '07_TAP_TANGGUNGAN': 'S-9.1',
        '08_SPRIN_BA_TANGGUH': 'S-9.2 & S-9.3',
        '09_SURAT_KELUARGA_TANGGUH': 'S-9.4',
        '10_SPRIN_BA_CABUT': 'S-9.5 & S-9.6',
        '11_SURAT_KELUARGA_CABUT': 'S-9.7',
        '12_SPRIN_BA_ALIH': 'S-10 & S-10.1',
        '13_SURAT_KELUARGA_ALIH': 'S-10.2'
      };
      const penBadge = penBadgeMap[penangguhanAlihUiCfg.subtype] || 'HAN';
      const penBaSuffix = penangguhanAlihUiCfg.baSuffix;
      const effTglPenBa = penBaSuffix
        ? (toIsoDateString(formValues[`TANGGAL_${penBaSuffix}_DATE`]) || toIsoDateString(formValues[`TANGGAL_${penBaSuffix}`]) || toIsoDateString(formValues.TANGGAL_SURAT) || '')
        : '';
      const effJamPenBa = penBaSuffix ? (formValues[`JAM_${penBaSuffix}_TIME`] || '10:00') : '10:00';
      const previewPenBaTags = penBaSuffix
        ? buildWaktuBATags(effTglPenBa, effJamPenBa, penBaSuffix, formValues.TANGGAL_SURAT)
        : {};
      const terbilangJaminanPreview = formValues.NOMINAL_UANG_JAMINAN
        ? terbilangRupiah(formValues.NOMINAL_UANG_JAMINAN)
        : (formValues.TERBILANG_UANG_JAMINAN || '');
      const terbilangTanggunganPreview = formValues.NOMINAL_UANG_TANGGUNGAN
        ? terbilangRupiah(formValues.NOMINAL_UANG_TANGGUNGAN)
        : (formValues.TERBILANG_UANG_TANGGUNGAN || '');
      const formattedJaminanLive = formatNominalRibuan(formValues.NOMINAL_UANG_JAMINAN);
      const formattedTanggunganLive = formatNominalRibuan(formValues.NOMINAL_UANG_TANGGUNGAN);
      const computedSisaPreview =
        String(formValues.SISA_HARI_HAN || '').trim() ||
        hitungLamaHariInklusif(formValues.TGL_MULAI_HAN_LANJUTAN, formValues.TGL_AKHIR_HAN_LANJUTAN);
      const computedAlihHariPreview =
        String(formValues.LAMA_HARI_ALIH_HAN || '').trim() ||
        hitungLamaHariInklusif(formValues.TGL_MULAI_ALIH_HAN, formValues.TGL_AKHIR_ALIH_HAN);

      return (
        <div style={{
          padding: '14px',
          borderRadius: '10px',
          background: '#161D2A',
          border: '1px solid rgba(16, 185, 129, 0.35)',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
            <span style={{ fontSize: '11.5px', fontWeight: 800, color: '#FFFFFF', letterSpacing: '0.03em', textTransform: 'uppercase' }}>
              Data Penangguhan / Pencabutan / Pengalihan Jenis Penahanan
            </span>
            <span className="mono" style={{
              fontSize: '10px',
              fontWeight: 700,
              padding: '2px 8px',
              borderRadius: '999px',
              background: 'rgba(16, 185, 129, 0.14)',
              border: '1px solid rgba(16, 185, 129, 0.35)',
              color: '#34D399'
            }}>
              {penBadge}
            </span>
          </div>

          {(penangguhanAlihUiCfg.needsUangJaminan || penangguhanAlihUiCfg.needsUangTanggungan) && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3" style={{ padding: '10px', borderRadius: '8px', background: '#0B0E14', border: '1px solid rgba(148, 163, 184, 0.2)' }}>
              {penangguhanAlihUiCfg.needsUangJaminan && (
                <div className={penangguhanAlihUiCfg.needsUangTanggungan ? '' : 'md:col-span-2'}>
                  <label className="form-label" style={{ fontSize: '11px', fontWeight: 600, color: '#CBD5E1', marginBottom: '3px', display: 'block' }}>
                    Nominal Uang Jaminan (Rp)
                  </label>
                  <input
                    type="text"
                    value={formValues.NOMINAL_UANG_JAMINAN ?? ''}
                    onChange={(e) => handleInputChange('NOMINAL_UANG_JAMINAN', e.target.value)}
                    placeholder="Contoh: 10000000 atau 10.000.000"
                    className="form-input mono"
                    style={{ width: '100%', fontSize: '12px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }}
                  />
                  {(formattedJaminanLive || terbilangJaminanPreview) && (
                    <div style={{ marginTop: '5px', padding: '6px 8px', borderRadius: '6px', background: 'rgba(16, 185, 129, 0.10)', border: '1px solid rgba(16, 185, 129, 0.28)', fontSize: '11px', color: '#A7F3D0' }}>
                      <div>Format cetak: <strong>Rp {formattedJaminanLive || formValues.NOMINAL_UANG_JAMINAN}</strong></div>
                      <div>Terbilang: <strong style={{ textTransform: 'capitalize' }}>{terbilangJaminanPreview || '-'}</strong></div>
                    </div>
                  )}
                </div>
              )}
              {penangguhanAlihUiCfg.needsUangTanggungan && (
                <div className={penangguhanAlihUiCfg.needsUangJaminan ? '' : 'md:col-span-2'}>
                  <label className="form-label" style={{ fontSize: '11px', fontWeight: 600, color: '#CBD5E1', marginBottom: '3px', display: 'block' }}>
                    Nominal Uang Tanggungan Penjamin (Rp)
                  </label>
                  <input
                    type="text"
                    value={formValues.NOMINAL_UANG_TANGGUNGAN ?? ''}
                    onChange={(e) => handleInputChange('NOMINAL_UANG_TANGGUNGAN', e.target.value)}
                    placeholder="Contoh: 15000000 atau 15.000.000"
                    className="form-input mono"
                    style={{ width: '100%', fontSize: '12px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }}
                  />
                  {(formattedTanggunganLive || terbilangTanggunganPreview) && (
                    <div style={{ marginTop: '5px', padding: '6px 8px', borderRadius: '6px', background: 'rgba(16, 185, 129, 0.10)', border: '1px solid rgba(16, 185, 129, 0.28)', fontSize: '11px', color: '#A7F3D0' }}>
                      <div>Format cetak: <strong>Rp {formattedTanggunganLive || formValues.NOMINAL_UANG_TANGGUNGAN}</strong></div>
                      <div>Terbilang: <strong style={{ textTransform: 'capitalize' }}>{terbilangTanggunganPreview || '-'}</strong></div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {penangguhanAlihUiCfg.needsPenjamin && (
            <div style={{ padding: '12px', borderRadius: '8px', background: '#0B0E14', border: '1px solid rgba(148, 163, 184, 0.22)', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px' }}>
                <span style={{ fontSize: '11px', fontWeight: 800, color: '#E2E8F0', textTransform: 'uppercase' }}>
                  Identitas Penjamin ({penangguhanAlihUiCfg.needsPenjaminWajib ? 'Wajib S-9.1' : 'Opsional / Sesuai Permohonan'})
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                <div>
                  <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#94A3B8', marginBottom: '2px', display: 'block' }}>Nama Penjamin</label>
                  <input type="text" value={formValues.NAMA_PENJAMIN ?? ''} onChange={(e) => handleInputChange('NAMA_PENJAMIN', e.target.value)} placeholder="Nama lengkap penjamin" className="form-input" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
                </div>
                <div>
                  <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#94A3B8', marginBottom: '2px', display: 'block' }}>NIK Penjamin</label>
                  <input type="text" value={formValues.NIK_PENJAMIN ?? ''} onChange={(e) => handleInputChange('NIK_PENJAMIN', e.target.value)} placeholder="16 digit NIK" className="form-input mono" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
                </div>
                <div>
                  <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#94A3B8', marginBottom: '2px', display: 'block' }}>Jenis Kelamin Penjamin</label>
                  <select value={formValues.JENIS_KELAMIN_PENJAMIN ?? ''} onChange={(e) => handleInputChange('JENIS_KELAMIN_PENJAMIN', e.target.value)} className="form-select" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }}>
                    <option value="">-- Pilih --</option>
                    <option value="Laki-laki">Laki-laki</option>
                    <option value="Perempuan">Perempuan</option>
                  </select>
                </div>
                <div>
                  <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#94A3B8', marginBottom: '2px', display: 'block' }}>Tempat / Tanggal Lahir</label>
                  <input type="text" value={formValues.TTL_PENJAMIN ?? ''} onChange={(e) => handleInputChange('TTL_PENJAMIN', e.target.value)} placeholder="Contoh: Kolaka, 10 Mei 1978" className="form-input" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
                </div>
                <div>
                  <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#94A3B8', marginBottom: '2px', display: 'block' }}>Pekerjaan</label>
                  <input type="text" value={formValues.PEKERJAAN_PENJAMIN ?? ''} onChange={(e) => handleInputChange('PEKERJAAN_PENJAMIN', e.target.value)} placeholder="Contoh: Wiraswasta / PNS" className="form-input" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
                </div>
                <div>
                  <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#94A3B8', marginBottom: '2px', display: 'block' }}>Kewarganegaraan</label>
                  <input type="text" value={formValues.KEWARGANEGARAAN_PENJAMIN ?? ''} onChange={(e) => handleInputChange('KEWARGANEGARAAN_PENJAMIN', e.target.value)} placeholder="Indonesia" className="form-input" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
                </div>
                <div>
                  <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#94A3B8', marginBottom: '2px', display: 'block' }}>Agama</label>
                  <input type="text" value={formValues.AGAMA_PENJAMIN ?? ''} onChange={(e) => handleInputChange('AGAMA_PENJAMIN', e.target.value)} placeholder="Islam" className="form-input" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
                </div>
                <div>
                  <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#94A3B8', marginBottom: '2px', display: 'block' }}>Hubungan dengan Tersangka</label>
                  <input type="text" value={formValues.HUBUNGAN_PENJAMIN ?? ''} onChange={(e) => handleInputChange('HUBUNGAN_PENJAMIN', e.target.value)} placeholder="Contoh: Istri / Orang Tua / Penasihat Hukum" className="form-input" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
                </div>
                <div className="md:col-span-3">
                  <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#94A3B8', marginBottom: '2px', display: 'block' }}>Alamat Penjamin</label>
                  <input type="text" value={formValues.ALAMAT_PENJAMIN ?? ''} onChange={(e) => handleInputChange('ALAMAT_PENJAMIN', e.target.value)} placeholder="Alamat lengkap domisili penjamin" className="form-input" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
                </div>
              </div>
            </div>
          )}

          {(penangguhanAlihUiCfg.needsMohonTangguh || penangguhanAlihUiCfg.needsWajibLapor || penangguhanAlihUiCfg.needsTapJaminanRef || penangguhanAlihUiCfg.needsSprinTangguhRef || penangguhanAlihUiCfg.needsSprinCabutRef || penangguhanAlihUiCfg.needsKetJaminan) && (
            <div style={{ padding: '10px', borderRadius: '8px', background: '#0B0E14', border: '1px solid rgba(148, 163, 184, 0.2)', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <span style={{ fontSize: '11px', fontWeight: 800, color: '#E2E8F0', textTransform: 'uppercase' }}>
                Rujukan &amp; Ketentuan Penangguhan / Pencabutan
              </span>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {penangguhanAlihUiCfg.needsMohonTangguh && (
                  <div>
                    <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>Tanggal Permohonan Penangguhan</label>
                    <MindikDatePicker
                      compact
                      value={toIsoDateString(formValues.TGL_MOHON_TANGGUH_HAN) || ''}
                      onChange={(iso) => handleInputChange('TGL_MOHON_TANGGUH_HAN', iso)}
                    />
                  </div>
                )}
                {penangguhanAlihUiCfg.needsWajibLapor && (
                  <div>
                    <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>Hari Wajib Lapor</label>
                    <input type="text" value={formValues.HARI_WAJIB_LAPOR ?? ''} onChange={(e) => handleInputChange('HARI_WAJIB_LAPOR', e.target.value)} placeholder="Contoh: Senin dan Kamis" className="form-input" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
                  </div>
                )}
                {penangguhanAlihUiCfg.needsTapJaminanRef && (
                  <>
                    <div>
                      <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>No. Ketetapan Jaminan/Tanggungan (06/07)</label>
                      <input type="text" value={formValues.NO_TAP_JAMINAN_HAN ?? ''} onChange={(e) => handleInputChange('NO_TAP_JAMINAN_HAN', e.target.value)} placeholder="Otomatis dari arsip 06/07 atau manual" className="form-input mono" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
                    </div>
                    <div>
                      <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>Tgl. Ketetapan Jaminan/Tanggungan</label>
                      <MindikDatePicker
                        compact
                        value={toIsoDateString(formValues.TGL_TAP_JAMINAN_HAN) || ''}
                        onChange={(iso) => handleInputChange('TGL_TAP_JAMINAN_HAN', iso)}
                      />
                    </div>
                  </>
                )}
                {penangguhanAlihUiCfg.needsSprinTangguhRef && (
                  <>
                    <div>
                      <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>No. Sprin Penangguhan Penahanan (08)</label>
                      <input type="text" value={formValues.NO_SPRIN_TANGGUH_HAN ?? ''} onChange={(e) => handleInputChange('NO_SPRIN_TANGGUH_HAN', e.target.value)} placeholder="Otomatis dari arsip 08 atau manual" className="form-input mono" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
                    </div>
                    <div>
                      <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>Tgl. Sprin Penangguhan Penahanan</label>
                      <MindikDatePicker
                        compact
                        value={toIsoDateString(formValues.TGL_SPRIN_TANGGUH_HAN) || ''}
                        onChange={(iso) => handleInputChange('TGL_SPRIN_TANGGUH_HAN', iso)}
                      />
                    </div>
                  </>
                )}
                {penangguhanAlihUiCfg.needsSprinCabutRef && (
                  <>
                    <div>
                      <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>No. Sprin Pencabutan Penangguhan (10)</label>
                      <input type="text" value={formValues.NO_SPRIN_CABUT_TANGGUH_HAN ?? ''} onChange={(e) => handleInputChange('NO_SPRIN_CABUT_TANGGUH_HAN', e.target.value)} placeholder="Otomatis dari arsip 10 atau manual" className="form-input mono" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
                    </div>
                    <div>
                      <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>Tgl. Sprin Pencabutan Penangguhan</label>
                      <MindikDatePicker
                        compact
                        value={toIsoDateString(formValues.TGL_SPRIN_CABUT_TANGGUH_HAN) || ''}
                        onChange={(iso) => handleInputChange('TGL_SPRIN_CABUT_TANGGUH_HAN', iso)}
                      />
                    </div>
                  </>
                )}
                {penangguhanAlihUiCfg.needsKetJaminan && (
                  <div className="md:col-span-2">
                    <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>Keterangan Uang Jaminan / Uang Tanggungan</label>
                    <textarea rows={2} value={formValues.KET_JAMINAN_CABUT_TANGGUH ?? ''} onChange={(e) => handleInputChange('KET_JAMINAN_CABUT_TANGGUH', e.target.value)} placeholder="Uraikan status uang jaminan/tanggungan (mis. dikembalikan / disetorkan ke kas negara karena melanggar syarat)..." className="form-input" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF', resize: 'vertical' }} />
                  </div>
                )}
              </div>
            </div>
          )}

          {penangguhanAlihUiCfg.needsSisaMasaHan && (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5" style={{ padding: '10px', borderRadius: '8px', background: '#0B0E14', border: '1px solid rgba(148, 163, 184, 0.2)' }}>
              <div className="md:col-span-8">
                <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '3px', display: 'block' }}>Rentang Penahanan Lanjutan (Mulai s.d. Akhir)</label>
                <MindikDateRangePicker
                  preset="custom"
                  startValue={toIsoDateString(formValues.TGL_MULAI_HAN_LANJUTAN) || ''}
                  endValue={toIsoDateString(formValues.TGL_AKHIR_HAN_LANJUTAN) || ''}
                  startLabel="Mulai Han Lanjutan"
                  endLabel="Akhir Han Lanjutan"
                  onRangeChange={(s, e) => {
                    handleInputChange('TGL_MULAI_HAN_LANJUTAN', s);
                    handleInputChange('TGL_AKHIR_HAN_LANJUTAN', e || '');
                  }}
                />
              </div>
              <div className="md:col-span-4">
                <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#34D399', marginBottom: '3px', display: 'block' }}>Sisa Masa Penahanan (Hari)</label>
                <input type="text" value={formValues.SISA_HARI_HAN ?? computedSisaPreview ?? ''} onChange={(e) => handleInputChange('SISA_HARI_HAN', e.target.value)} placeholder="Otomatis dari selisih hari" className="form-input mono" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(16, 185, 129, 0.35)', color: '#FFFFFF' }} />
              </div>
            </div>
          )}

          {penangguhanAlihUiCfg.needsAlihHan && (
            <div style={{ padding: '12px', borderRadius: '8px', background: '#0B0E14', border: '1px solid rgba(148, 163, 184, 0.2)', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <span style={{ fontSize: '11px', fontWeight: 800, color: '#E2E8F0', textTransform: 'uppercase' }}>
                Pengalihan Jenis Penahanan ({penangguhanAlihUiCfg.subtype === '13_SURAT_KELUARGA_ALIH' ? 'Rujukan S-10 & Periode' : 'Asal, Tujuan & Periode'})
              </span>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                {penangguhanAlihUiCfg.needsSprinAlihRef && (
                  <>
                    <div>
                      <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>No. Sprin Pengalihan (12)</label>
                      <input type="text" value={formValues.NO_SPRIN_ALIH_HAN ?? ''} onChange={(e) => handleInputChange('NO_SPRIN_ALIH_HAN', e.target.value)} placeholder="Otomatis dari arsip 12 atau manual" className="form-input mono" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
                    </div>
                    <div>
                      <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>Tgl. Sprin Pengalihan</label>
                      <MindikDatePicker
                        compact
                        value={toIsoDateString(formValues.TGL_SPRIN_ALIH_HAN) || ''}
                        onChange={(iso) => handleInputChange('TGL_SPRIN_ALIH_HAN', iso)}
                      />
                    </div>
                  </>
                )}
                <div>
                  <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>Tanggal Permohonan Pengalihan</label>
                  <MindikDatePicker
                    compact
                    value={toIsoDateString(formValues.TGL_MOHON_ALIH_HAN) || ''}
                    onChange={(iso) => handleInputChange('TGL_MOHON_ALIH_HAN', iso)}
                  />
                </div>
                <div>
                  <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>Jenis Penahanan Asal</label>
                  <select value={formValues.JENIS_HAN_ASAL ?? 'Rutan'} onChange={(e) => handleInputChange('JENIS_HAN_ASAL', e.target.value)} className="form-select" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }}>
                    <option value="Rutan">Rutan</option>
                    <option value="Penahanan Rumah">Penahanan Rumah</option>
                    <option value="Penahanan Kota">Penahanan Kota</option>
                  </select>
                </div>
                <div>
                  <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>Jenis Penahanan Tujuan</label>
                  <select value={formValues.JENIS_HAN_TUJUAN ?? 'Penahanan Rumah'} onChange={(e) => handleInputChange('JENIS_HAN_TUJUAN', e.target.value)} className="form-select" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }}>
                    <option value="Rutan">Rutan</option>
                    <option value="Penahanan Rumah">Penahanan Rumah</option>
                    <option value="Penahanan Kota">Penahanan Kota</option>
                  </select>
                </div>
                <div className="md:col-span-3">
                  <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>Tempat / Alamat Penahanan Tujuan</label>
                  <input type="text" value={formValues.TEMPAT_HAN_TUJUAN ?? ''} onChange={(e) => handleInputChange('TEMPAT_HAN_TUJUAN', e.target.value)} placeholder="Contoh: Rumah tinggal tersangka di Desa..., Kec..., Kab. Kolaka Timur" className="form-input" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
                </div>
                <div className="md:col-span-2">
                  <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>Periode Pengalihan Penahanan (Mulai s.d. Akhir)</label>
                  <MindikDateRangePicker
                    preset="custom"
                    startValue={toIsoDateString(formValues.TGL_MULAI_ALIH_HAN) || ''}
                    endValue={toIsoDateString(formValues.TGL_AKHIR_ALIH_HAN) || ''}
                    startLabel="Mulai Pengalihan"
                    endLabel="Akhir Pengalihan"
                    onRangeChange={(s, e) => {
                      handleInputChange('TGL_MULAI_ALIH_HAN', s);
                      handleInputChange('TGL_AKHIR_ALIH_HAN', e || '');
                    }}
                  />
                </div>
                <div>
                  <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#34D399', marginBottom: '2px', display: 'block' }}>Lama Pengalihan (Hari)</label>
                  <input type="text" value={formValues.LAMA_HARI_ALIH_HAN ?? computedAlihHariPreview ?? ''} onChange={(e) => handleInputChange('LAMA_HARI_ALIH_HAN', e.target.value)} placeholder="Otomatis dari selisih hari" className="form-input mono" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(16, 185, 129, 0.35)', color: '#FFFFFF' }} />
                </div>
              </div>
            </div>
          )}

          {penangguhanAlihUiCfg.needsWaktuBA && penBaSuffix && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="form-label" style={{ fontSize: '11px', fontWeight: 600, color: '#CBD5E1', marginBottom: '4px', display: 'block' }}>
                    Tanggal Berita Acara
                  </label>
                  <MindikDatePicker
                    compact
                    value={effTglPenBa ?? ''}
                    onChange={(iso) => handleInputChange(`TANGGAL_${penBaSuffix}_DATE`, iso)}
                  />
                </div>
                <div>
                  <label className="form-label" style={{ fontSize: '11px', fontWeight: 600, color: '#CBD5E1', marginBottom: '4px', display: 'block' }}>
                    Jam Pelaksanaan BA (WITA)
                  </label>
                  <MindikTimePicker
                    value={effJamPenBa ?? '10:00'}
                    onChange={(t) => handleInputChange(`JAM_${penBaSuffix}_TIME`, t)}
                  />
                </div>
              </div>
              <div style={{
                padding: '8px 10px',
                borderRadius: '8px',
                background: '#0B0E14',
                border: '1px solid rgba(148, 163, 184, 0.18)',
                fontSize: '11px',
                color: '#94A3B8',
                lineHeight: 1.45
              }}>
                Terurai di Berita Acara:{' '}
                <strong style={{ color: '#FFFFFF' }}>
                  Hari {previewPenBaTags[`HARI_${penBaSuffix}`] || '-'} tanggal {previewPenBaTags[`TANGGAL_${penBaSuffix}`] || '-'} bulan {previewPenBaTags[`BULAN_${penBaSuffix}`] || '-'} tahun {previewPenBaTags[`TAHUN_${penBaSuffix}`] || '-'} ({previewPenBaTags[`TERBILANG_TAHUN_${penBaSuffix}`] || '-'}), Pukul {previewPenBaTags[`JAM_${penBaSuffix}`] || '10.00'} WITA
                </strong>
              </div>
            </>
          )}
        </div>
      );
    })()
  }

  {
    pembantaranLanjutanUiCfg.isPembantaranLanjutanDoc && (() => {
      const pemBadgeMap = {
        '14_MOHON_RAWAT_INAP': 'S-12',
        '15_SPRIN_BA_BANTAR': 'S-12.1 & S-12.2',
        '16_SURAT_KELUARGA_BANTAR': 'S-12.3',
        '17_SURAT_AMBIL_RS': 'S-12.4',
        '18_SPRIN_BA_CABUT_BANTAR': 'S-12.5 & S-12.6',
        '19_SURAT_KELUARGA_CABUT_BANTAR': 'S-12.7',
        '20_SPRIN_BA_LANJUTAN': 'S-13 & S-13.1',
        '21_SURAT_KELUARGA_LANJUTAN': 'S-13.2',
        '22_BA_KABUR': 'S-7.1'
      };
      const pemBadge = pemBadgeMap[pembantaranLanjutanUiCfg.subtype] || 'BANTAR';
      const pemBaSuffix = pembantaranLanjutanUiCfg.baSuffix;
      const effTglPemBa = pemBaSuffix
        ? (toIsoDateString(formValues[`TANGGAL_${pemBaSuffix}_DATE`]) || toIsoDateString(formValues[`TANGGAL_${pemBaSuffix}`]) || toIsoDateString(formValues.TANGGAL_SURAT) || '')
        : '';
      const effJamPemBa = pemBaSuffix ? (formValues[`JAM_${pemBaSuffix}_TIME`] || '10:00') : '10:00';
      const previewPemBaTags = pemBaSuffix
        ? buildWaktuBATags(effTglPemBa, effJamPemBa, pemBaSuffix, formValues.TANGGAL_SURAT)
        : {};
      const targetSubjPemUi = selectedTargetSubjects[0] || activeSuspect || caseSuspects[0] || null;
      const archCabutBantarUi = resolveLatestArchiveDoc(activeCaseDocs, ['SPRIN_DAN_BA_PENCABUTAN_PEMBANTARAN_PENAHANAN', '18_SPRIN_DAN_BA_PENCABUTAN_PEMBANTARAN_PENAHANAN']);
      const archCabutTangguhUi = resolveLatestArchiveDoc(activeCaseDocs, ['SPRIN_DAN_BA_PENCABUTAN_PENANGGUHAN_PENAHANAN', '10_SPRIN_DAN_BA_PENCABUTAN_PENANGGUHAN_PENAHANAN']);
      const archKaburUi = resolveLatestArchiveDoc(activeCaseDocs, ['BERITA_ACARA_TERSANGKA_MELARIKAN_DIRI', '22_BERITA_ACARA_TERSANGKA_MELARIKAN_DIRI']);
      const quickDasarOptions = [
        archCabutBantarUi ? { label: 'Dari Pencabutan Pembantaran (18)', text: `Surat Perintah Pencabutan Pembantaran Penahanan Nomor: ${getArchiveRowDocNumber(archCabutBantarUi)}${archCabutBantarUi.tgl_surat ? `, tanggal ${formatTanggalIndonesia(archCabutBantarUi.tgl_surat)}` : ''}`, alasan: 'dibantarkan penahanannya' } : null,
        archCabutTangguhUi ? { label: 'Dari Pencabutan Penangguhan (10)', text: `Surat Perintah Pencabutan Penangguhan Penahanan Nomor: ${getArchiveRowDocNumber(archCabutTangguhUi)}${archCabutTangguhUi.tgl_surat ? `, tanggal ${formatTanggalIndonesia(archCabutTangguhUi.tgl_surat)}` : ''}`, alasan: 'dicabut penangguhan penahanannya' } : null,
        archKaburUi ? { label: 'Dari BA Melarikan Diri (22)', text: `Berita Acara Tersangka Melarikan Diri Nomor: ${getArchiveRowDocNumber(archKaburUi)}${archKaburUi.tgl_surat ? `, tanggal ${formatTanggalIndonesia(archKaburUi.tgl_surat)}` : ''}`, alasan: 'melarikan diri' } : null
      ].filter(Boolean);
      const computedPemSisaPreview =
        String(formValues.SISA_HARI_HAN || '').trim() ||
        hitungLamaHariInklusif(formValues.TGL_MULAI_HAN_LANJUTAN, formValues.TGL_AKHIR_HAN_LANJUTAN);
      const ALASAN_LANJUTAN_PRESETS = [
        'dibantarkan penahanannya',
        'dicabut penangguhan penahanannya',
        'dipindahkan tempat penahanannya',
        'dialihkan jenis penahanannya',
        'melarikan diri'
      ];
      const currentAlasanPem = String(formValues.ALASAN_HAN_LANJUTAN || 'dibantarkan penahanannya');

      return (
        <div style={{
          padding: '14px',
          borderRadius: '10px',
          background: '#161D2A',
          border: '1px solid rgba(168, 85, 247, 0.35)',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
            <span style={{ fontSize: '11.5px', fontWeight: 800, color: '#FFFFFF', letterSpacing: '0.03em', textTransform: 'uppercase' }}>
              Data Rawat Inap / Pembantaran / Penahanan Lanjutan / Melarikan Diri
              {targetSubjPemUi ? ` • ${targetSubjPemUi.nama_lengkap || targetSubjPemUi.nama}` : ''}
            </span>
            <span className="mono" style={{
              fontSize: '10px',
              fontWeight: 700,
              padding: '2px 8px',
              borderRadius: '999px',
              background: 'rgba(168, 85, 247, 0.16)',
              border: '1px solid rgba(168, 85, 247, 0.4)',
              color: '#D8B4FE'
            }}>
              {pemBadge}
            </span>
          </div>

          {pembantaranLanjutanUiCfg.needsMedisRS && (
            <div style={{ padding: '12px', borderRadius: '8px', background: '#0B0E14', border: '1px solid rgba(148, 163, 184, 0.22)', display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px' }}>
                <span style={{ fontSize: '11px', fontWeight: 800, color: '#E2E8F0', textTransform: 'uppercase' }}>
                  Data Medis &amp; Rumah Sakit (Tersimpan Otomatis Antardokumen 14–19)
                </span>
                {pembantaranLanjutanUiCfg.isHospitalSurat && formValues.NAMA_RUMAH_SAKIT && (
                  <button
                    type="button"
                    onClick={() => {
                      handleInputChange('TUJUAN_SURAT', `DIREKTUR/KEPALA ${formValues.NAMA_RUMAH_SAKIT}`);
                      if (formValues.ALAMAT_RUMAH_SAKIT) {
                        handleInputChange('ALAMAT_TUJUAN', formValues.ALAMAT_RUMAH_SAKIT);
                      }
                    }}
                    style={{
                      fontSize: '10.5px',
                      fontWeight: 700,
                      padding: '3px 9px',
                      borderRadius: '6px',
                      background: 'rgba(168, 85, 247, 0.16)',
                      border: '1px solid rgba(168, 85, 247, 0.45)',
                      color: '#E9D5FF',
                      cursor: 'pointer'
                    }}
                  >
                    Gunakan Nama RS ke Tujuan Surat
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                <div>
                  <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>Nama Rumah Sakit</label>
                  <input type="text" value={formValues.NAMA_RUMAH_SAKIT ?? ''} onChange={(e) => handleInputChange('NAMA_RUMAH_SAKIT', e.target.value)} placeholder="Contoh: RSUD Kab. Kolaka Timur" className="form-input" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
                </div>
                <div>
                  <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>Nama Dokter Pemeriksa</label>
                  <input type="text" value={formValues.NAMA_DOKTER ?? ''} onChange={(e) => handleInputChange('NAMA_DOKTER', e.target.value)} placeholder="Contoh: dr. Andi Wijaya, Sp.PD" className="form-input" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
                </div>
                <div className="md:col-span-2">
                  <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>Alamat Rumah Sakit</label>
                  <input type="text" value={formValues.ALAMAT_RUMAH_SAKIT ?? ''} onChange={(e) => handleInputChange('ALAMAT_RUMAH_SAKIT', e.target.value)} placeholder="Alamat lengkap Rumah Sakit" className="form-input" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
                </div>

                {pembantaranLanjutanUiCfg.needsDiagnosaAwal && (
                  <>
                    <div>
                      <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>No. Surat Keterangan Dokter</label>
                      <input type="text" value={formValues.NO_SURAT_DOKTER ?? ''} onChange={(e) => handleInputChange('NO_SURAT_DOKTER', e.target.value)} placeholder="Nomor surat keterangan sakit / dokter" className="form-input mono" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
                    </div>
                    <div>
                      <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>Tgl. Surat Keterangan Dokter</label>
                      <MindikDatePicker
                        compact
                        value={toIsoDateString(formValues.TGL_SURAT_DOKTER) || ''}
                        onChange={(iso) => handleInputChange('TGL_SURAT_DOKTER', iso)}
                      />
                    </div>
                    <div>
                      <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>Tanggal Mulai Rawat Inap</label>
                      <MindikDatePicker
                        compact
                        value={toIsoDateString(formValues.TGL_MULAI_RAWAT_INAP) || ''}
                        onChange={(iso) => handleInputChange('TGL_MULAI_RAWAT_INAP', iso)}
                      />
                    </div>
                    <div>
                      <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>Hasil Diagnosa Dokter</label>
                      <input type="text" value={formValues.HASIL_DIAGNOSA_DOKTER ?? ''} onChange={(e) => handleInputChange('HASIL_DIAGNOSA_DOKTER', e.target.value)} placeholder="Contoh: Perlu rawat inap observasi medis" className="form-input" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
                    </div>
                  </>
                )}

                {pembantaranLanjutanUiCfg.needsSuratSehat && (
                  <>
                    <div>
                      <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>No. Surat Ket. Sehat / Selesai Rawat Dokter</label>
                      <input type="text" value={formValues.NO_SURAT_DOKTER_SEHAT ?? ''} onChange={(e) => handleInputChange('NO_SURAT_DOKTER_SEHAT', e.target.value)} placeholder="Nomor surat sehat dokter" className="form-input mono" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
                    </div>
                    <div>
                      <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>Tgl. Surat Ket. Sehat Dokter</label>
                      <MindikDatePicker
                        compact
                        value={toIsoDateString(formValues.TGL_SURAT_DOKTER_SEHAT) || ''}
                        onChange={(iso) => handleInputChange('TGL_SURAT_DOKTER_SEHAT', iso)}
                      />
                    </div>
                    <div>
                      <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>Tanggal Selesai Rawat Inap</label>
                      <MindikDatePicker
                        compact
                        value={toIsoDateString(formValues.TGL_SELESAI_RAWAT_INAP) || ''}
                        onChange={(iso) => handleInputChange('TGL_SELESAI_RAWAT_INAP', iso)}
                      />
                    </div>
                  </>
                )}

                {pembantaranLanjutanUiCfg.needsRawatInapRef && (
                  <>
                    <div>
                      <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>No. Surat Permohonan Rawat Inap (14)</label>
                      <input type="text" value={formValues.NO_SURAT_RAWAT_INAP ?? ''} onChange={(e) => handleInputChange('NO_SURAT_RAWAT_INAP', e.target.value)} placeholder="Otomatis dari arsip 14 atau manual" className="form-input mono" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
                    </div>
                    <div>
                      <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>Tgl. Surat Permohonan Rawat Inap</label>
                      <MindikDatePicker
                        compact
                        value={toIsoDateString(formValues.TGL_SURAT_RAWAT_INAP) || ''}
                        onChange={(iso) => handleInputChange('TGL_SURAT_RAWAT_INAP', iso)}
                      />
                    </div>
                  </>
                )}

                {pembantaranLanjutanUiCfg.needsBantarRef && (
                  <>
                    <div>
                      <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>No. Sprin Pembantaran (15)</label>
                      <input type="text" value={formValues.NO_SPRIN_BANTAR_HAN ?? ''} onChange={(e) => handleInputChange('NO_SPRIN_BANTAR_HAN', e.target.value)} placeholder="Otomatis dari arsip 15 atau manual" className="form-input mono" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
                    </div>
                    <div>
                      <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>Tgl. Sprin Pembantaran</label>
                      <MindikDatePicker
                        compact
                        value={toIsoDateString(formValues.TGL_SPRIN_BANTAR_HAN) || ''}
                        onChange={(iso) => handleInputChange('TGL_SPRIN_BANTAR_HAN', iso)}
                      />
                    </div>
                  </>
                )}

                {pembantaranLanjutanUiCfg.needsCabutBantarRef && (
                  <>
                    <div>
                      <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>No. Sprin Pencabutan Pembantaran (18)</label>
                      <input type="text" value={formValues.NO_SPRIN_CABUT_BANTAR_HAN ?? ''} onChange={(e) => handleInputChange('NO_SPRIN_CABUT_BANTAR_HAN', e.target.value)} placeholder="Otomatis dari arsip 18 atau manual" className="form-input mono" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
                    </div>
                    <div>
                      <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>Tgl. Sprin Pencabutan Pembantaran</label>
                      <MindikDatePicker
                        compact
                        value={toIsoDateString(formValues.TGL_SPRIN_CABUT_BANTAR_HAN) || ''}
                        onChange={(iso) => handleInputChange('TGL_SPRIN_CABUT_BANTAR_HAN', iso)}
                      />
                    </div>
                  </>
                )}

                {(pembantaranLanjutanUiCfg.needsUraianBantar || pembantaranLanjutanUiCfg.needsBantarRef) && (
                  <>
                    <div>
                      <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>No. Sprin Pengeluaran Tahanan (17.)</label>
                      <input type="text" value={formValues.NO_SPRIN_KELUAR_HAN ?? ''} onChange={(e) => handleInputChange('NO_SPRIN_KELUAR_HAN', e.target.value)} placeholder="Otomatis dari arsip SP.Keluar.Han atau manual" className="form-input mono" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
                    </div>
                    <div>
                      <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>Tgl. Sprin Pengeluaran Tahanan</label>
                      <MindikDatePicker
                        compact
                        value={toIsoDateString(formValues.TGL_SPRIN_KELUAR_HAN) || ''}
                        onChange={(iso) => handleInputChange('TGL_SPRIN_KELUAR_HAN', iso)}
                      />
                    </div>
                  </>
                )}

                {pembantaranLanjutanUiCfg.needsUraianBantar && (
                  <div className="md:col-span-2">
                    <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>Uraian Pembantaran Penahanan</label>
                    <textarea rows={2} value={formValues.URAIAN_BANTAR_HAN ?? ''} onChange={(e) => handleInputChange('URAIAN_BANTAR_HAN', e.target.value)} placeholder="Uraikan pelaksanaan pembantaran & pengawalan selama dirawat di Rumah Sakit..." className="form-input" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF', resize: 'vertical' }} />
                  </div>
                )}

                {pembantaranLanjutanUiCfg.needsUraianCabutBantar && (
                  <div className="md:col-span-2">
                    <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>Uraian Pencabutan Pembantaran</label>
                    <textarea rows={2} value={formValues.URAIAN_CABUT_BANTAR ?? ''} onChange={(e) => handleInputChange('URAIAN_CABUT_BANTAR', e.target.value)} placeholder="Uraikan kondisi kesehatan tersangka & pencabutan pembantaran penahanan..." className="form-input" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF', resize: 'vertical' }} />
                  </div>
                )}
              </div>
            </div>
          )}

          {pembantaranLanjutanUiCfg.needsHanLanjutan && (
            <div style={{ padding: '12px', borderRadius: '8px', background: '#0B0E14', border: '1px solid rgba(148, 163, 184, 0.22)', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px' }}>
                <span style={{ fontSize: '11px', fontWeight: 800, color: '#E2E8F0', textTransform: 'uppercase' }}>
                  Dasar, Alasan &amp; Sisa Masa Penahanan Lanjutan
                </span>
                {quickDasarOptions.length > 0 && (
                  <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                    {quickDasarOptions.map((opt) => (
                      <button
                        key={opt.label}
                        type="button"
                        onClick={() => {
                          handleInputChange('DASAR_HAN_LANJUTAN', opt.text);
                          handleInputChange('ALASAN_HAN_LANJUTAN', opt.alasan);
                        }}
                        style={{
                          fontSize: '10px',
                          fontWeight: 700,
                          padding: '2px 7px',
                          borderRadius: '5px',
                          background: 'rgba(168, 85, 247, 0.16)',
                          border: '1px solid rgba(168, 85, 247, 0.4)',
                          color: '#E9D5FF',
                          cursor: 'pointer'
                        }}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {pembantaranLanjutanUiCfg.needsSprinHanLanjutanRef && (
                  <>
                    <div>
                      <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>No. Sprin Penahanan Lanjutan (20)</label>
                      <input type="text" value={formValues.NO_SPRIN_HAN_LANJUTAN ?? ''} onChange={(e) => handleInputChange('NO_SPRIN_HAN_LANJUTAN', e.target.value)} placeholder="Otomatis dari arsip 20 atau manual" className="form-input mono" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
                    </div>
                    <div>
                      <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>Tgl. Sprin Penahanan Lanjutan</label>
                      <MindikDatePicker
                        compact
                        value={toIsoDateString(formValues.TGL_SPRIN_HAN_LANJUTAN) || ''}
                        onChange={(iso) => handleInputChange('TGL_SPRIN_HAN_LANJUTAN', iso)}
                      />
                    </div>
                  </>
                )}
                <div>
                  <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>Alasan Penahanan Lanjutan</label>
                  <select
                    value={ALASAN_LANJUTAN_PRESETS.includes(currentAlasanPem) ? currentAlasanPem : '__CUSTOM__'}
                    onChange={(e) => {
                      if (e.target.value !== '__CUSTOM__') {
                        handleInputChange('ALASAN_HAN_LANJUTAN', e.target.value);
                      }
                    }}
                    className="form-select"
                    style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }}
                  >
                    {ALASAN_LANJUTAN_PRESETS.map((al) => (
                      <option key={al} value={al}>{al}</option>
                    ))}
                    <option value="__CUSTOM__">-- Kustom / Ketik Sendiri --</option>
                  </select>
                </div>
                <div>
                  <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>Detail Alasan (dapat disesuaikan)</label>
                  <input type="text" value={formValues.ALASAN_HAN_LANJUTAN ?? ''} onChange={(e) => handleInputChange('ALASAN_HAN_LANJUTAN', e.target.value)} placeholder="dibantarkan penahanannya" className="form-input" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
                </div>
                <div className="md:col-span-2">
                  <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>Dasar Penahanan Lanjutan (Nomor &amp; Tanggal Surat/BA Pencabutan/Kabur)</label>
                  <input type="text" value={formValues.DASAR_HAN_LANJUTAN ?? ''} onChange={(e) => handleInputChange('DASAR_HAN_LANJUTAN', e.target.value)} placeholder="Contoh: Surat Perintah Pencabutan Pembantaran Penahanan Nomor..., tanggal..." className="form-input" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
                <div className="md:col-span-8">
                  <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '3px', display: 'block' }}>Rentang Penahanan Lanjutan (Mulai s.d. Akhir)</label>
                  <MindikDateRangePicker
                    preset="custom"
                    startValue={toIsoDateString(formValues.TGL_MULAI_HAN_LANJUTAN) || ''}
                    endValue={toIsoDateString(formValues.TGL_AKHIR_HAN_LANJUTAN) || ''}
                    startLabel="Mulai Han Lanjutan"
                    endLabel="Akhir Han Lanjutan"
                    onRangeChange={(s, e) => {
                      handleInputChange('TGL_MULAI_HAN_LANJUTAN', s);
                      handleInputChange('TGL_AKHIR_HAN_LANJUTAN', e || '');
                    }}
                  />
                </div>
                <div className="md:col-span-4">
                  <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#D8B4FE', marginBottom: '3px', display: 'block' }}>Sisa Masa Penahanan (Hari)</label>
                  <input type="text" value={formValues.SISA_HARI_HAN ?? computedPemSisaPreview ?? ''} onChange={(e) => handleInputChange('SISA_HARI_HAN', e.target.value)} placeholder="Otomatis dari selisih hari" className="form-input mono" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(168, 85, 247, 0.4)', color: '#FFFFFF' }} />
                </div>
              </div>
            </div>
          )}

          {pembantaranLanjutanUiCfg.needsKabur && (
            <div style={{ padding: '12px', borderRadius: '8px', background: '#0B0E14', border: '1px solid rgba(148, 163, 184, 0.22)' }}>
              <label className="form-label" style={{ fontSize: '11px', fontWeight: 700, color: '#CBD5E1', marginBottom: '4px', display: 'block' }}>
                Kronologis Singkat Tersangka Melarikan Diri
              </label>
              <textarea
                rows={3}
                value={formValues.KRONOLOGIS_MELARIKAN_DIRI ?? ''}
                onChange={(e) => handleInputChange('KRONOLOGIS_MELARIKAN_DIRI', e.target.value)}
                placeholder="Uraikan kronologis kejadian tersangka melarikan diri dari tahanan / pengawalan..."
                className="form-input"
                style={{ width: '100%', fontSize: '12px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF', resize: 'vertical' }}
              />
            </div>
          )}

          {pembantaranLanjutanUiCfg.needsWaktuBA && pemBaSuffix && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="form-label" style={{ fontSize: '11px', fontWeight: 600, color: '#CBD5E1', marginBottom: '4px', display: 'block' }}>
                    {pembantaranLanjutanUiCfg.needsKabur ? 'Tanggal Kejadian / BA Melarikan Diri' : 'Tanggal Berita Acara'}
                  </label>
                  <MindikDatePicker
                    compact
                    value={effTglPemBa ?? ''}
                    onChange={(iso) => handleInputChange(`TANGGAL_${pemBaSuffix}_DATE`, iso)}
                  />
                </div>
                <div>
                  <label className="form-label" style={{ fontSize: '11px', fontWeight: 600, color: '#CBD5E1', marginBottom: '4px', display: 'block' }}>
                    {pembantaranLanjutanUiCfg.needsKabur ? 'Jam Kejadian (WITA)' : 'Jam Pelaksanaan BA (WITA)'}
                  </label>
                  <MindikTimePicker
                    value={effJamPemBa ?? '10:00'}
                    onChange={(t) => handleInputChange(`JAM_${pemBaSuffix}_TIME`, t)}
                  />
                </div>
              </div>
              <div style={{
                padding: '8px 10px',
                borderRadius: '8px',
                background: '#0B0E14',
                border: '1px solid rgba(148, 163, 184, 0.18)',
                fontSize: '11px',
                color: '#94A3B8',
                lineHeight: 1.45
              }}>
                Terurai di Berita Acara:{' '}
                <strong style={{ color: '#FFFFFF' }}>
                  Hari {previewPemBaTags[`HARI_${pemBaSuffix}`] || '-'} tanggal {previewPemBaTags[`TANGGAL_${pemBaSuffix}`] || '-'} bulan {previewPemBaTags[`BULAN_${pemBaSuffix}`] || '-'} tahun {previewPemBaTags[`TAHUN_${pemBaSuffix}`] || '-'} ({previewPemBaTags[`TERBILANG_TAHUN_${pemBaSuffix}`] || '-'}), Pukul {previewPemBaTags[`JAM_${pemBaSuffix}`] || '10.00'} WITA
                </strong>
              </div>
            </>
          )}
        </div>
      );
    })()
  }

  {
    penghentianRjUiCfg.isPenghentianRjDoc && (() => {
      const pengBadgeMap = {
        '23_SPRIN_HENTI': 'SP3 · UMUM',
        '24_TAP_HENTI': 'S.TAP SP3 · UMUM',
        '25_SURAT_PU_HENTI': 'PEMBERITAHUAN PU',
        '26_SPRIN_CABUT_HENTI': 'CABUT SP3',
        '27_TAP_CABUT_HENTI': 'S.TAP CABUT SP3',
        '28_SPRIN_HENTI_GELAR': 'GELAR PU · KUHAP 2025',
        '29_TAP_HENTI_GELAR': 'S.TAP GELAR PU',
        '30_SURAT_PU_HENTI_GELAR': 'SURAT GELAR PU',
        '31_SPRIN_HENTI_LIDIK_RJ': 'RJ LIDIK · A.15',
        '32_TAP_HENTI_LIDIK_RJ': 'S.TAP RJ LIDIK · A.15.1',
        '33_SPRIN_HENTI_SIDIK_RJ': 'RJ SIDIK · A.16',
        '34_TAP_HENTI_SIDIK_RJ': 'S.TAP RJ SIDIK · A.16.1',
        'SP_HENTI_SIDIK': 'SP3',
        'TAP_HENTI_SIDIK': 'S.TAP SP3'
      };
      const pengBadge = pengBadgeMap[penghentianRjUiCfg.subtype] || 'PENGHENTIAN';
      const pelaporProfUi = extractPelaporProfileFromCase(currentCase);
      const curAlasanVal = String(formValues.ALASAN_PENGHENTIAN_SIDIK || '');
      const isKnownPasal24Option = PASAL_24_ALASAN_PENGHENTIAN_OPTIONS.includes(curAlasanVal);
      const dropdownAlasanVal = curAlasanVal === '' ? '' : (isKnownPasal24Option ? curAlasanVal : '__MANUAL__');

      return (
        <div style={{
          padding: '14px',
          borderRadius: '10px',
          background: '#161D2A',
          border: '1px solid rgba(56, 189, 248, 0.35)',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
            <div style={{ fontSize: '11.5px', fontWeight: 800, color: '#FFFFFF', letterSpacing: '0.03em', textTransform: 'uppercase' }}>
              Penghentian Penyelidikan / Penyidikan &amp; Keadilan Restoratif (RJ)
            </div>
            <span style={{
              fontSize: '10px',
              fontWeight: 700,
              padding: '2px 8px',
              borderRadius: '999px',
              background: 'rgba(56, 189, 248, 0.16)',
              color: '#7DD3FC',
              border: '1px solid rgba(56, 189, 248, 0.35)'
            }}>
              {pengBadge}
            </span>
          </div>

          {penghentianRjUiCfg.needsAlasanPenghentian && (
            <div style={{ padding: '12px', borderRadius: '8px', background: '#0B0E14', border: '1px solid rgba(148, 163, 184, 0.22)', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div style={{ fontSize: '11px', fontWeight: 800, color: '#7DD3FC' }}>
                Alasan Penghentian Penyidikan — Pasal 24 KUHAP 2025
              </div>
              <select
                value={dropdownAlasanVal}
                onChange={(e) => {
                  const v = e.target.value;
                  if (v === '__MANUAL__') {
                    if (isKnownPasal24Option) handleInputChange('ALASAN_PENGHENTIAN_SIDIK', '');
                  } else {
                    handleInputChange('ALASAN_PENGHENTIAN_SIDIK', v);
                  }
                }}
                className="form-input"
                style={{ width: '100%', fontSize: '12px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }}
              >
                <option value="">-- Pilih 10 Alasan Resmi Pasal 24 KUHAP 2025 --</option>
                {PASAL_24_ALASAN_PENGHENTIAN_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>{opt}</option>
                ))}
                <option value="__MANUAL__">Ketik Alasan Manual...</option>
              </select>
              <textarea
                rows={2}
                value={formValues.ALASAN_PENGHENTIAN_SIDIK ?? ''}
                onChange={(e) => handleInputChange('ALASAN_PENGHENTIAN_SIDIK', e.target.value)}
                placeholder="Pilih dari dropdown Pasal 24 KUHAP 2025 atau ketik manual alasan penghentian penyidikan..."
                className="form-input"
                style={{ width: '100%', fontSize: '11.5px', padding: '6px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF', resize: 'vertical' }}
              />
            </div>
          )}

          {penghentianRjUiCfg.needsTglGelarBersamaPu && (
            <div style={{ padding: '12px', borderRadius: '8px', background: '#0B0E14', border: '1px solid rgba(148, 163, 184, 0.22)', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div style={{ fontSize: '11px', fontWeight: 800, color: '#7DD3FC' }}>
                Jadwal Gelar Perkara Bersama Penuntut Umum (Pasal 62 ayat (2) &amp; (3) KUHAP 2025)
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>
                    Tanggal Gelar Perkara Bersama PU
                  </label>
                  <MindikDatePicker
                    compact
                    value={toIsoDateString(formValues.TGL_GELAR_BERSAMA_PU) || ''}
                    onChange={(iso) => handleInputChange('TGL_GELAR_BERSAMA_PU', iso)}
                  />
                </div>
                <div style={{ display: 'flex', alignItems: 'center', fontSize: '11px', color: '#94A3B8', paddingTop: '14px' }}>
                  {formValues.TGL_GELAR_BERSAMA_PU
                    ? <>Terformat: <strong style={{ color: '#FFFFFF', marginLeft: '4px' }}>{formatTanggalIndonesia(formValues.TGL_GELAR_BERSAMA_PU)}</strong></>
                    : <>Fallback otomatis ke <strong style={{ color: '#FFFFFF', marginLeft: '4px' }}>TANGGAL_GELAR_PERKARA</strong> ({formValues.TANGGAL_GELAR_PERKARA ? formatTanggalIndonesia(formValues.TANGGAL_GELAR_PERKARA) : '-'})</>}
                </div>
              </div>
            </div>
          )}

          {penghentianRjUiCfg.needsPrapidPencabutan && (
            <div style={{ padding: '12px', borderRadius: '8px', background: '#0B0E14', border: '1px solid rgba(148, 163, 184, 0.22)', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div style={{ fontSize: '11px', fontWeight: 800, color: '#FDE68A' }}>
                Rujukan Penghentian Penyidikan &amp; Putusan Praperadilan
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>Nomor Putusan Praperadilan</label>
                  <input type="text" value={formValues.NO_PUTUSAN_PRAPID ?? ''} onChange={(e) => handleInputChange('NO_PUTUSAN_PRAPID', e.target.value)} placeholder="Nomor Putusan PN Praperadilan / dasar baru" className="form-input" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
                </div>
                <div>
                  <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>Tanggal Putusan Praperadilan</label>
                  <MindikDatePicker
                    compact
                    value={toIsoDateString(formValues.TGL_PUTUSAN_PRAPID) || ''}
                    onChange={(iso) => handleInputChange('TGL_PUTUSAN_PRAPID', iso)}
                  />
                </div>
                <div>
                  <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>No. SP Penghentian Penyidikan (23/28/33)</label>
                  <input type="text" value={formValues.NO_SP_HENTI_SIDIK ?? ''} onChange={(e) => handleInputChange('NO_SP_HENTI_SIDIK', e.target.value)} placeholder="Terisi otomatis dari arsip" className="form-input" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
                </div>
                <div>
                  <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>Tgl. SP Penghentian Penyidikan</label>
                  <MindikDatePicker
                    compact
                    value={toIsoDateString(formValues.TGL_SP_HENTI_SIDIK) || ''}
                    onChange={(iso) => handleInputChange('TGL_SP_HENTI_SIDIK', iso)}
                  />
                </div>
                <div>
                  <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>No. S.Tap Penghentian Penyidikan (24/29/34)</label>
                  <input type="text" value={formValues.NO_TAP_HENTI_SIDIK ?? ''} onChange={(e) => handleInputChange('NO_TAP_HENTI_SIDIK', e.target.value)} placeholder="Terisi otomatis dari arsip" className="form-input" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
                </div>
                <div>
                  <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>Tgl. S.Tap Penghentian Penyidikan</label>
                  <MindikDatePicker
                    compact
                    value={toIsoDateString(formValues.TGL_TAP_HENTI_SIDIK) || ''}
                    onChange={(iso) => handleInputChange('TGL_TAP_HENTI_SIDIK', iso)}
                  />
                </div>
              </div>
            </div>
          )}

          {penghentianRjUiCfg.needsTapHentiLidikRef && (
            <div style={{ padding: '10px 12px', borderRadius: '8px', background: '#0B0E14', border: '1px solid rgba(148, 163, 184, 0.22)', fontSize: '11px', color: '#94A3B8', display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <div>
                Rujukan S.Tap Penghentian Penyelidikan RJ (A.15.1):{' '}
                <strong style={{ color: '#FFFFFF' }}>
                  {formValues.NO_TAP_HENTI_LIDIK || '(belum diterbitkan)'}
                  {formValues.TGL_TAP_HENTI_LIDIK ? ` · ${formatTanggalIndonesia(formValues.TGL_TAP_HENTI_LIDIK)}` : ''}
                </strong>
              </div>
              {penghentianRjUiCfg.group === 'RESTORATIF_SIDIK' && (
                <div>
                  Rujukan SP Penghentian Penyidikan (A.16):{' '}
                  <strong style={{ color: '#FFFFFF' }}>
                    {formValues.NO_SP_HENTI_SIDIK || '(otomatis saat terbit)'}
                    {formValues.TGL_SP_HENTI_SIDIK ? ` · ${formatTanggalIndonesia(formValues.TGL_SP_HENTI_SIDIK)}` : ''}
                  </strong>
                </div>
              )}
            </div>
          )}

          {penghentianRjUiCfg.needsPelaporIdentity && (
            pelaporProfUi.isIncomplete ? (
              <div style={{ padding: '12px', borderRadius: '8px', background: '#0B0E14', border: '1px solid rgba(251, 191, 36, 0.35)', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px' }}>
                  <div style={{ fontSize: '11px', fontWeight: 800, color: '#FDE68A' }}>
                    Lengkapi Identitas Pelapor ({pelaporProfUi.nama || 'Pelapor Perkara'})
                  </div>
                  <span style={{ fontSize: '10px', color: '#94A3B8' }}>
                    Profil pelapor perkara belum lengkap — isi untuk S.Tap RJ
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>Jenis Kelamin Pelapor</label>
                    <select
                      value={formValues.JENIS_KELAMIN_PELAPOR ?? ''}
                      onChange={(e) => handleInputChange('JENIS_KELAMIN_PELAPOR', e.target.value)}
                      className="form-input"
                      style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }}
                    >
                      <option value="">-- Pilih Jenis Kelamin --</option>
                      <option value="Laki-laki">Laki-laki</option>
                      <option value="Perempuan">Perempuan</option>
                    </select>
                  </div>
                  <div>
                    <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>Tempat, Tanggal Lahir Pelapor</label>
                    <input type="text" value={formValues.TTL_PELAPOR ?? ''} onChange={(e) => handleInputChange('TTL_PELAPOR', e.target.value)} placeholder="Contoh: Kolaka, 12 Maret 1988" className="form-input" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
                  </div>
                  <div>
                    <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>Pekerjaan Pelapor</label>
                    <input type="text" value={formValues.PEKERJAAN_PELAPOR ?? ''} onChange={(e) => handleInputChange('PEKERJAAN_PELAPOR', e.target.value)} placeholder="Contoh: Petani / Wiraswasta / PNS" className="form-input" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
                  </div>
                  <div>
                    <label className="form-label" style={{ fontSize: '10.5px', fontWeight: 600, color: '#CBD5E1', marginBottom: '2px', display: 'block' }}>Alamat Lengkap Pelapor</label>
                    <input type="text" value={formValues.ALAMAT_PELAPOR ?? ''} onChange={(e) => handleInputChange('ALAMAT_PELAPOR', e.target.value)} placeholder="Desa/Kelurahan, Kecamatan, Kabupaten" className="form-input" style={{ width: '100%', fontSize: '11.5px', padding: '5px 8px', background: '#11161F', borderColor: 'rgba(148, 163, 184, 0.24)', color: '#FFFFFF' }} />
                  </div>
                </div>
              </div>
            ) : (
              <div style={{ padding: '10px 12px', borderRadius: '8px', background: '#0B0E14', border: '1px solid rgba(52, 211, 153, 0.30)', fontSize: '11px', color: '#A7F3D0' }}>
                Identitas Pelapor terisi otomatis dari profil perkara: <strong>{pelaporProfUi.nama || '-'}</strong> ({pelaporProfUi.jenis_kelamin}, {pelaporProfUi.ttl}, {pelaporProfUi.pekerjaan}, {pelaporProfUi.alamat})
              </div>
            )
          )}
        </div>
      );
    })()
  }

  {/* PANEL KONDISIONAL KELOMPOK TAHAP 6 (01 BA TAHAP II, 02-03 VISUM, 04-07 SAKSI/TSK, 10 SPDP P-20, 11 BUNGKUS SEGEL) */}
  <Tahap6FormPanel
    tahap6UiCfg={tahap6UiCfg}
    currentTemplate={currentTemplate}
    formValues={formValues}
    handleInputChange={handleInputChange}
    handleBatchInputChange={handleBatchInputChange}
    handleSelectSaksiBa={handleSelectSaksiBa}
    allCaseSubjects={allCaseSubjects}
    activeSuspect={activeSuspectForShortcut}
    currentCase={currentCase}
  />
  {/* PANEL KONDISIONAL KELOMPOK TAHAP 7 (KLARIFIKASI, SP2HP, DPO & DPB) */}
  <Tahap7FormPanel
    tahap7UiCfg={tahap7UiCfg}
    currentTemplate={currentTemplate}
    formValues={formValues}
    handleInputChange={handleInputChange}
    handleBatchInputChange={handleBatchInputChange}
    handleSelectSaksiBa={handleSelectSaksiBa}
    allCaseSubjects={allCaseSubjects}
    activeSuspect={activeSuspectForShortcut}
    currentCase={currentCase}
  />
  {/* PANEL KONDISIONAL KELOMPOK TAHAP 8 (7 BERITA ACARA HAK S-38.3 — 1 PEMILIH SUBJEK TUNGGAL + 3 BLOK RINGKAS) */}
  <Tahap8FormPanel
    tahap8UiCfg={tahap8UiCfg}
    currentTemplate={currentTemplate}
    formValues={formValues}
    handleInputChange={handleInputChange}
    handleBatchInputChange={handleBatchInputChange}
    handleSelectSaksiBa={handleSelectSaksiBa}
    allCaseSubjects={allCaseSubjects}
    directoryInvestigatorsList={directoryInvestigatorsList}
    activeSuspect={activeSuspectForShortcut}
    currentCase={currentCase}
    lockedStatusPihak={s383IsWitnessFlow && s383Witness ? baHakActiveRole : ''}
    isSubjectFlow={s383IsWitnessFlow}
    isAdditionalRightsDoc={s383IsWomen}
    activeRole={baHakActiveRole}
    onRoleSwitch={handleBaHakRoleSwitch}
    subjectPool={baHakActivePool}
    selectedSubject={s383Witness}
    onSelectSubject={(val) => {
      if (s383IsWitnessFlow) {
        selectS383Witness(val, baHakActiveRole);
        return;
      }
      const fallbackPool = allCaseSubjects.tersangka.length > 0 ? allCaseSubjects.tersangka : allCaseSubjects.all;
      const chosen = fallbackPool.find((item, idx) => String(item._uid || item.id || idx) === String(val));
      if (!chosen) return;
      if (chosen._uid) setSelectedTargetSubjectKeys([chosen._uid]);
      if (chosen.id) setSelectedSuspectId(String(chosen.id));
      applyUniversalSelectedSubjects([chosen]);
    }}
    applicableDocs={baHakApplicableDocs}
    activeCanonicalCode={activeCanonicalCode}
    activeCaseDocs={activeCaseDocs}
    onSelectTemplateCode={setSelectedTemplateCode}
    autoHandoffNotice={s383AutoHandoffNotice}
  />
  {/* PANEL KONDISIONAL SPDP KORWAS PPNS (121, 122, 123) */}
  {spdpVarianUiCfg.isKorwas && (
    <div style={{
      padding: '14px',
      borderRadius: '12px',
      background: '#161D2A',
      border: '1px solid rgba(255, 42, 42, 0.35)',
      display: 'flex',
      flexDirection: 'column',
      gap: '10px'
    }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
        <div style={{ fontSize: '12px', fontWeight: 800, color: '#FFFFFF' }}>
          Data Khusus SPDP Korwas PPNS
        </div>
        <span style={{
          fontSize: '10px',
          fontWeight: 800,
          padding: '3px 9px',
          borderRadius: '999px',
          background: 'rgba(255, 42, 42, 0.16)',
          border: '1px solid rgba(255, 42, 42, 0.4)',
          color: '#FDA4AF'
        }}>
          {spdpVarianUiCfg.subtype}
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="form-group" style={{ marginBottom: 0 }}>
          <label className="form-label" style={{ fontSize: '11px', fontWeight: 600, color: '#CBD5E1', marginBottom: '4px', display: 'block' }}>
            Satker PPNS <span style={{ color: '#FF2A2A' }}>*</span>
          </label>
          <input
            type="text"
            className="form-input"
            value={formValues.SATKER_PPNS ?? ''}
            onChange={(e) => handleInputChange('SATKER_PPNS', e.target.value)}
            placeholder="Contoh: PPNS Dinas Kehutanan / PPNS Imigrasi"
            style={{ width: '100%', fontSize: '12px', padding: '7px 10px', background: '#0B0E14', borderColor: !String(formValues.SATKER_PPNS || '').trim() ? 'rgba(245, 158, 11, 0.65)' : 'rgba(148, 163, 184, 0.25)', color: '#FFFFFF' }}
          />
        </div>

        {spdpVarianUiCfg.isTanpaTersangka && (
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label" style={{ fontSize: '11px', fontWeight: 600, color: '#CBD5E1', marginBottom: '4px', display: 'block' }}>
              Nama Terlapor (Otomatis dari Perkara / Opsional)
            </label>
            <input
              type="text"
              className="form-input"
              value={formValues.NAMA_TERLAPOR ?? currentCase?.terlapor_name ?? allCaseSubjects.terlapor?.[0]?.nama ?? ''}
              onChange={(e) => handleInputChange('NAMA_TERLAPOR', e.target.value)}
              placeholder="Otomatis dari data terlapor perkara"
              style={{ width: '100%', fontSize: '12px', padding: '7px 10px', background: '#0B0E14', borderColor: 'rgba(148, 163, 184, 0.25)', color: '#FFFFFF' }}
            />
          </div>
        )}

        {spdpVarianUiCfg.needsSplitAktaKorporasi && (
          <>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label" style={{ fontSize: '11px', fontWeight: 600, color: '#CBD5E1', marginBottom: '4px', display: 'block' }}>
                Nomor Akta Pendirian Korporasi
              </label>
              <input
                type="text"
                className="form-input"
                value={formValues.NO_AKTA_PENDIRIAN_KORPORASI ?? ''}
                onChange={(e) => handleInputChange('NO_AKTA_PENDIRIAN_KORPORASI', e.target.value)}
                placeholder="Contoh: Akta Notaris No. 14"
                style={{ width: '100%', fontSize: '12px', padding: '7px 10px', background: '#0B0E14', borderColor: 'rgba(148, 163, 184, 0.25)', color: '#FFFFFF' }}
              />
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label" style={{ fontSize: '11px', fontWeight: 600, color: '#CBD5E1', marginBottom: '4px', display: 'block' }}>
                Tempat dan Tanggal Pendirian Korporasi
              </label>
              <input
                type="text"
                className="form-input"
                value={formValues.TEMPAT_TGL_PENDIRIAN_KORPORASI ?? ''}
                onChange={(e) => handleInputChange('TEMPAT_TGL_PENDIRIAN_KORPORASI', e.target.value)}
                placeholder="Contoh: Kendari, 12 Mei 2020"
                style={{ width: '100%', fontSize: '12px', padding: '7px 10px', background: '#0B0E14', borderColor: 'rgba(148, 163, 184, 0.25)', color: '#FFFFFF' }}
              />
            </div>
          </>
        )}
      </div>
    </div>
  )}
  {/* PANEL KONDISIONAL 5 VARIAN SPDP (KORPORASI, TANPA TSK, P-20, LANJUTAN TSK & KORP) */}
  {(!spdpVarianUiCfg.isKorwas || spdpVarianUiCfg.needsKorporasi || spdpVarianUiCfg.isTanpaTersangka) && (
    <SpdpVarianFormPanel
      spdpVarianUiCfg={spdpVarianUiCfg}
      formValues={formValues}
      handleInputChange={handleInputChange}
      currentCase={currentCase}
    />
  )}
  {/* PANEL KONDISIONAL PAKET 12 DOKUMEN RJ & SP3 TERVERIFIKASI */}
  <RjSp3FormPanel
    rjSp3UiCfg={rjSp3UiCfg}
    formValues={formValues}
    handleInputChange={handleInputChange}
    currentCase={currentCase}
  />
  {/* PANEL KONDISIONAL MODUL PENYITAAN S-17 (S-17.2 BA PENYITAAN, S-17.1 STP, S-17.3 PERSETUJUAN KPN) */}
  <PenyitaanFormPanel
    penyitaanUiCfg={penyitaanUiCfg}
    currentTemplate={currentTemplate}
    currentCase={currentCase}
    activeCaseDocs={activeCaseDocs}
    allCaseSubjects={allCaseSubjects}
    directoryInvestigatorsList={directoryInvestigatorsList}
    formValues={formValues}
    handleInputChange={handleInputChange}
    handleBatchInputChange={handleBatchInputChange}
  />

                  {operatorDynamicFields.length > 0 && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <span style={{ fontSize: '11px', fontWeight: 800, color: '#CBD5E1', letterSpacing: '0.04em' }}>
                          FIELD TAMBAHAN FORMAT INI ({operatorDynamicFields.length})
                        </span>
                        <span style={{ fontSize: '10.5px', color: '#94A3B8' }}>
                          Rujukan dokumen pendahulu disuntikkan otomatis
                        </span>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {operatorDynamicFields.map((f, idx) => {
                          const key = f.field_key || f.key || `field_${idx}`;
                          const upperKey = String(key).toUpperCase().trim();
                          const label = f.label || f.field_label || key;
                          const isMasaBerlakuKey = MASA_BERLAKU_FIELD_KEY_SET.has(upperKey);
                          const isDateField = f.field_type === 'date' || isMasaBerlakuKey;
                          const isTimeField = f.field_type === 'time' || /^JAM_/i.test(upperKey) || upperKey.endsWith('_JAM');
                          const rawFieldVal = isMasaBerlakuKey
                            ? (formValues[key] || formValues.MASA_BERLAKU || formValues.TANGGAL_BERLAKU || formValues.BERLAKU_SAMPAI || '')
                            : (formValues[key] ?? '');
                          const inputValue = isDateField ? (toIsoDateString(rawFieldVal) || '') : rawFieldVal;

                          return (
                            <div key={key} className="form-group" style={{ marginBottom: 0 }}>
                              <label className="form-label" style={{ fontSize: '11px', fontWeight: 600, color: '#CBD5E1', marginBottom: '4px', display: 'block' }}>
                                {label}
                              </label>
                              {isDateField ? (
                                <MindikDatePicker
                                  compact
                                  value={inputValue ?? ''}
                                  onChange={(iso) => handleInputChange(key, iso)}
                                  placeholder={f.placeholder || 'Pilih tanggal...'}
                                />
                              ) : isTimeField ? (
                                <MindikTimePicker
                                  value={inputValue ?? ''}
                                  onChange={(t) => handleInputChange(key, t)}
                                />
                              ) : (
                                <input
                                  type="text"
                                  value={inputValue ?? ''}
                                  onChange={(e) => handleInputChange(key, e.target.value)}
                                  className="form-input"
                                  placeholder={f.placeholder || ''}
                                  style={{
                                    width: '100%',
                                    fontSize: '12px',
                                    background: '#0B0E14',
                                    borderColor: 'rgba(148, 163, 184, 0.22)',
                                    color: '#FFFFFF'
                                  }}
                                />
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              );
            })()}
          </div>

          {/* STICKY ACTION FOOTER BERURUTAN (1. Pratinjau -> 2. Simpan ke Arsip -> 3. Unduh .docx) */}
          {tapRuleCheck.blocked && (
            <div
              role="alert"
              style={{
                color: '#FECACA',
                padding: '10px 14px',
                background: 'rgba(185, 28, 28, 0.28)',
                border: '1px solid rgba(239, 68, 68, 0.65)',
                borderRadius: '8px',
                fontSize: '12px',
                fontWeight: 600,
                lineHeight: 1.5
              }}
            >
              {tapRuleCheck.message}
            </div>
          )}
          {atasanSignerCheck.missing && (
            <div
              role="alert"
              style={{
                color: '#FDE68A',
                padding: '10px 14px',
                background: 'rgba(146, 64, 14, 0.35)',
                border: '1px solid rgba(245, 158, 11, 0.6)',
                borderRadius: '8px',
                fontSize: '12px',
                fontWeight: 600,
                lineHeight: 1.5
              }}
            >
              {atasanSignerCheck.message}
            </div>
          )}
          {s383IsWitnessFlow && !s383Witness && (
            <div
              role="alert"
              style={{
                color: '#FDE68A',
                padding: '10px 14px',
                background: 'rgba(146, 64, 14, 0.32)',
                border: '1px solid rgba(245, 158, 11, 0.55)',
                borderRadius: '8px',
                fontSize: '12px',
                fontWeight: 600,
                lineHeight: 1.5
              }}
            >
              Pilih {baHakActiveRole.toLowerCase()} terverifikasi pada panel BA Hak di atas terlebih dahulu agar dokumen dapat disimpan dan diunduh.
            </div>
          )}
          {feedbackNotice && (
            <div
              role="alert"
              style={{
                padding: '10px 14px',
                borderRadius: '8px',
                fontSize: '12px',
                fontWeight: 600,
                lineHeight: 1.5,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '10px',
                background: feedbackNotice.type === 'success'
                  ? 'rgba(16, 185, 129, 0.16)'
                  : (feedbackNotice.type === 'warning' ? 'rgba(146, 64, 14, 0.35)' : 'rgba(185, 28, 28, 0.28)'),
                border: `1px solid ${feedbackNotice.type === 'success'
                  ? 'rgba(16, 185, 129, 0.5)'
                  : (feedbackNotice.type === 'warning' ? 'rgba(245, 158, 11, 0.6)' : 'rgba(239, 68, 68, 0.65)')}`,
                color: feedbackNotice.type === 'success'
                  ? '#D1FAE5'
                  : (feedbackNotice.type === 'warning' ? '#FDE68A' : '#FECACA')
              }}
            >
              <span>{feedbackNotice.message}</span>
              <button
                type="button"
                onClick={() => setFeedbackNotice(null)}
                style={{ background: 'transparent', border: 'none', color: 'inherit', cursor: 'pointer', padding: '2px', flexShrink: 0 }}
                aria-label="Tutup pesan status"
              >
                <X size={14} />
              </button>
            </div>
          )}
          {activePenyitaanCfg.isPenyitaanS17Doc && penyitaanBlockingReasons.length > 0 && (
            <div
              style={{
                padding: '10px 14px',
                borderRadius: '10px',
                background: 'rgba(245, 158, 11, 0.14)',
                border: '1px solid rgba(245, 158, 11, 0.48)',
                color: '#FDE68A',
                fontSize: '11.5px',
                display: 'flex',
                alignItems: 'flex-start',
                gap: '9px',
                lineHeight: 1.45
              }}
            >
              <AlertTriangle size={16} color="#F59E0B" style={{ flexShrink: 0, marginTop: '1px' }} />
              <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                <strong style={{ color: '#FFFFFF' }}>
                  Kelengkapan Penyitaan S-17 Belum Terpenuhi:
                </strong>
                {penyitaanBlockingReasons.map((reason, idx) => (
                  <div key={idx}>• {reason}</div>
                ))}
              </div>
            </div>
          )}
          <div style={{
            position: 'sticky',
            bottom: '12px',
            zIndex: 20,
            background: 'rgba(17, 22, 31, 0.96)',
            backdropFilter: 'blur(8px)',
            borderRadius: '12px',
            border: '1px solid rgba(148, 163, 184, 0.22)',
            boxShadow: '0 10px 28px rgba(0, 0, 0, 0.55)',
            padding: '12px 16px',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px'
          }}>
            <div style={{ minWidth: '180px', flex: '1 1 200px' }}>
              <div style={{ fontSize: '10.5px', fontWeight: 700, color: '#94A3B8', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                Ringkasan Siap Terbit
              </div>
              <div className="mono" style={{ fontSize: '12px', fontWeight: 700, color: hasValidDocNo ? '#FFFFFF' : '#F59E0B', marginTop: '2px' }}>
                {isDocNoNumber ? (baHakIsNoNumber ? 'Tanpa Nomor Surat (BA Hak)' : 'Tanpa Nomor Surat (Penyitaan S-17)') : (formValues.NOMOR_SURAT || 'Nomor belum diisi')}
                <span style={{ color: '#94A3B8', fontWeight: 500 }}>
                  {' '}• {formValues.TANGGAL_SURAT ? formatTanggalIndonesia(formValues.TANGGAL_SURAT) : 'Tanggal belum dipilih'}
                </span>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={(e) => {
                  triggerMtreeClickSpark(e);
                  setIsPreviewModalOpen(true);
                }}
                disabled={!effectiveChainAllowed || Boolean(missingPhysicalTemplateMessage)}
                title={
                  missingPhysicalTemplateMessage ||
                  (!effectiveChainAllowed ? sanitizedChainReason : 'Pratinjau naskah dinas melalui Microsoft Office Online Viewer')
                }
                    style={{
                      position: 'relative',
                      padding: '9px 14px',
                      borderRadius: '8px',
                      background: '#161D2A',
                      border: '1px solid rgba(148, 163, 184, 0.30)',
                      color: (effectiveChainAllowed && !missingPhysicalTemplateMessage) ? '#FFFFFF' : '#64748B',
                      fontSize: '12px',
                      fontWeight: 700,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '7px',
                      cursor: (effectiveChainAllowed && !missingPhysicalTemplateMessage) ? 'pointer' : 'not-allowed',
                      opacity: (effectiveChainAllowed && !missingPhysicalTemplateMessage) ? 1 : 0.55
                    }}
                  >
                    <span className="mtree-spark-clip" aria-hidden="true" />
                    <Eye size={14} />
                    <span>1. Pratinjau Dokumen</span>
                  </button>

                  <button
                    type="button"
                    disabled={isSaving || !canSaveOrDownload}
                    onClick={(e) => {
                      triggerMtreeClickSpark(e);
                      handleSaveArchive();
                    }}
                    title={actionDisabledTooltip || 'Simpan metadata & nomor resmi dokumen ke Arsip Perkara'}
                    style={{
                      position: 'relative',
                      padding: '9px 14px',
                      borderRadius: '8px',
                      background: isSaved ? 'rgba(16, 185, 129, 0.16)' : '#161D2A',
                      border: isSaved ? '1px solid #10B981' : '1px solid rgba(255, 42, 42, 0.55)',
                      color: !canSaveOrDownload ? '#64748B' : (isSaved ? '#10B981' : '#FFFFFF'),
                      fontSize: '12px',
                      fontWeight: 700,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '7px',
                      cursor: !isSaving && canSaveOrDownload ? 'pointer' : 'not-allowed',
                      opacity: canSaveOrDownload ? 1 : 0.55
                    }}
                  >
                    <span className="mtree-spark-clip" aria-hidden="true" />
                    {isSaving ? <RefreshCw size={14} className="animate-spin" /> : (isSaved ? <CheckCircle2 size={14} /> : <Save size={14} />)}
                    <span>{isSaving ? 'Menyimpan...' : (isSaved ? '2. Tersimpan di Arsip' : '2. Simpan ke Arsip')}</span>
                  </button>

                  <button
                    type="button"
                    onClick={(e) => {
                      triggerMtreeClickSpark(e);
                      handleDownloadDocx();
                    }}
                    disabled={isGenerating || !canDownloadDocxAction}
                    title={actionDisabledTooltip || 'Unduh dokumen .docx resmi (otomatis menyimpan arsip jika belum tersimpan)'}
                    style={{
                      position: 'relative',
                      padding: '9px 16px',
                      borderRadius: '8px',
                      background: canDownloadDocxAction ? '#FF2A2A' : '#161D2A',
                      border: canDownloadDocxAction ? '1px solid #FF2A2A' : '1px solid rgba(148, 163, 184, 0.2)',
                      color: canDownloadDocxAction ? '#FFFFFF' : '#64748B',
                      fontSize: '12px',
                      fontWeight: 800,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '7px',
                      cursor: !isGenerating && canDownloadDocxAction ? 'pointer' : 'not-allowed',
                      boxShadow: canDownloadDocxAction ? '0 4px 16px rgba(255, 42, 42, 0.35)' : 'none',
                      opacity: canDownloadDocxAction ? 1 : 0.55
                    }}
                  >
                    <span className="mtree-spark-clip" aria-hidden="true" />
                    {isGenerating ? <RefreshCw size={14} className="animate-spin" /> : <Download size={14} />}
                    <span>{isGenerating ? 'Memproses...' : '3. Unduh .docx'}</span>
                  </button>
                </div>
              </div >
            </div >
          </MindikInspectorContainer >
        </div >
      </div >

  {/* --- MODAL DETAIL PERKARA --- */ }
{
  isCaseDetailModalOpen && currentCase && (
    <div
      onClick={() => setIsCaseDetailModalOpen(false)}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0, 0, 0, 0.78)',
        backdropFilter: 'blur(4px)',
        zIndex: 9998,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px'
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: '720px',
          maxHeight: '85vh',
          background: '#11161F',
          borderRadius: '14px',
          border: '1px solid rgba(148, 163, 184, 0.22)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          boxShadow: '0 24px 64px rgba(0, 0, 0, 0.85)'
        }}
      >
        <div style={{
          padding: '14px 18px',
          borderBottom: '1px solid rgba(148, 163, 184, 0.16)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          background: '#161D2A'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '9px' }}>
            <Briefcase size={16} color="#FF2A2A" />
            <span className="heading-font" style={{ fontSize: '14px', fontWeight: 800, color: '#FFFFFF' }}>
              Detail Perkara: {currentCase.nomor_lp || currentCase.no_lp || '-'}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setIsCaseDetailModalOpen(false)}
            style={{
              padding: '5px 10px',
              borderRadius: '7px',
              background: '#0B0E14',
              border: '1px solid rgba(148, 163, 184, 0.25)',
              color: '#CBD5E1',
              fontSize: '11.5px',
              fontWeight: 700,
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              cursor: 'pointer'
            }}
          >
            <X size={14} />
            <span>Tutup</span>
          </button>
        </div>

        <div style={{ padding: '18px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3" style={{
            padding: '12px',
            borderRadius: '10px',
            background: '#0B0E14',
            border: '1px solid rgba(148, 163, 184, 0.14)'
          }}>
            <div>
              <div style={{ fontSize: '10.5px', color: '#94A3B8' }}>Nomor LP</div>
              <div className="mono" style={{ fontSize: '12.5px', fontWeight: 700, color: '#FFFFFF' }}>
                {currentCase.nomor_lp || currentCase.no_lp || '-'}
              </div>
            </div>
            <div>
              <div style={{ fontSize: '10.5px', color: '#94A3B8' }}>Tanggal LP</div>
              <div style={{ fontSize: '12.5px', fontWeight: 700, color: '#FFFFFF' }}>
                {formatTanggalIndonesia(currentCase.tanggal_lp || currentCase.sprin_date) || '-'}
              </div>
            </div>
            <div>
              <div style={{ fontSize: '10.5px', color: '#94A3B8' }}>Tindak Pidana / Perkara</div>
              <div style={{ fontSize: '12.5px', fontWeight: 700, color: '#FFFFFF' }}>
                {currentCase.tindak_pidana || currentCase.crime_category || currentCase.kasus || '-'}
              </div>
            </div>
            <div>
              <div style={{ fontSize: '10.5px', color: '#94A3B8' }}>Pasal Disangkakan</div>
              <div style={{ fontSize: '12.5px', fontWeight: 700, color: '#CBD5E1' }}>
                {currentCase.pasal_uu || currentCase.pasal || '-'}
              </div>
            </div>
            <div>
              <div style={{ fontSize: '10.5px', color: '#94A3B8' }}>Locus Delicti</div>
              <div style={{ fontSize: '12px', color: '#CBD5E1' }}>{currentCase.locus || currentCase.tkp || '-'}</div>
            </div>
            <div>
              <div style={{ fontSize: '10.5px', color: '#94A3B8' }}>Tempus Delicti</div>
              <div style={{ fontSize: '12px', color: '#CBD5E1' }}>{currentCase.tempus || currentCase.waktu_kejadian || '-'}</div>
            </div>
          </div>

          {[
            { label: 'Pelapor / Korban', items: allCaseSubjects.pelapor, isTskGroup: false },
            { label: 'Terlapor (Calon Tersangka)', items: allCaseSubjects.terlapor, isTskGroup: false },
            { label: 'Daftar Tersangka', items: allCaseSubjects.tersangka, isTskGroup: true },
            { label: 'Saksi-saksi', items: allCaseSubjects.saksi, isTskGroup: false }
          ].map((grp) => (
            <div key={grp.label} style={{
              padding: '10px 12px',
              borderRadius: '9px',
              background: '#0B0E14',
              border: '1px solid rgba(148, 163, 184, 0.14)'
            }}>
              <div style={{ fontSize: '11px', fontWeight: 800, color: '#CBD5E1', marginBottom: '6px' }}>
                {grp.label} ({grp.items.length})
              </div>
              {grp.items.length === 0 ? (
                <div style={{ fontSize: '11.5px', color: '#64748B' }}>Belum tercatat pada berkas perkara.</div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                  {grp.items.map((item, idx) => {
                    const rowTapStatus = grp.isTskGroup ? getSuspectTapStatus(item, activeCaseDocs, currentCase) : null;
                    return (
                      <div key={item._uid || idx} style={{ fontSize: '12px', color: '#FFFFFF', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                        <span style={{ fontWeight: 700 }}>{idx + 1}. {item.nama_lengkap || item.nama}</span>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          {rowTapStatus && (
                            <span style={{
                              fontSize: '10px',
                              fontWeight: 700,
                              padding: '1px 7px',
                              borderRadius: '999px',
                              background: rowTapStatus.duplicateTapConflict
                                ? 'rgba(239, 68, 68, 0.18)'
                                : (rowTapStatus.hasActiveTap ? 'rgba(16, 185, 129, 0.16)' : 'rgba(245, 158, 11, 0.16)'),
                              border: rowTapStatus.duplicateTapConflict
                                ? '1px solid rgba(239, 68, 68, 0.45)'
                                : (rowTapStatus.hasActiveTap ? '1px solid rgba(16, 185, 129, 0.42)' : '1px solid rgba(245, 158, 11, 0.42)'),
                              color: rowTapStatus.duplicateTapConflict ? '#FCA5A5' : (rowTapStatus.hasActiveTap ? '#6EE7B7' : '#FDE68A')
                            }}>
                              {rowTapStatus.badgeLabel}
                              {rowTapStatus.hasActiveTap && rowTapStatus.tapDocNo ? ` • ${rowTapStatus.tapDocNo}` : ''}
                            </span>
                          )}
                          <span style={{ fontSize: '11px', color: '#94A3B8' }}>{item.nik ? `NIK: ${item.nik}` : (item.pekerjaan || '-')}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

{/* --- MODAL TIM PENYIDIK TERWARISI --- */ }
{
  isTeamModalOpen && currentCase && (
    <div
      onClick={() => setIsTeamModalOpen(false)}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0, 0, 0, 0.78)',
        backdropFilter: 'blur(4px)',
        zIndex: 9998,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px'
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: '640px',
          maxHeight: '80vh',
          background: '#11161F',
          borderRadius: '14px',
          border: '1px solid rgba(148, 163, 184, 0.22)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          boxShadow: '0 24px 64px rgba(0, 0, 0, 0.85)'
        }}
      >
        <div style={{
          padding: '14px 18px',
          borderBottom: '1px solid rgba(148, 163, 184, 0.16)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          background: '#161D2A'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '9px' }}>
            <Users size={16} color="#FF2A2A" />
            <span className="heading-font" style={{ fontSize: '14px', fontWeight: 800, color: '#FFFFFF' }}>
              Tim Penyidik Terwarisi ({inheritedTeamMembers.length} Personel)
            </span>
          </div>
          <button
            type="button"
            onClick={() => setIsTeamModalOpen(false)}
            style={{
              padding: '5px 10px',
              borderRadius: '7px',
              background: '#0B0E14',
              border: '1px solid rgba(148, 163, 184, 0.25)',
              color: '#CBD5E1',
              fontSize: '11.5px',
              fontWeight: 700,
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              cursor: 'pointer'
            }}
          >
            <X size={14} />
            <span>Tutup</span>
          </button>
        </div>

        <div style={{ padding: '16px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {inheritedTeamMembers.length === 0 ? (
            <div style={{ padding: '20px', textAlign: 'center', color: '#94A3B8', fontSize: '12px' }}>
              Belum ada personel penyidik tercantum pada berkas perkara ini.
            </div>
          ) : (
            inheritedTeamMembers.map((member) => (
              <div
                key={`${member.no}_${member.nama}`}
                style={{
                  padding: '10px 12px',
                  borderRadius: '9px',
                  background: '#0B0E14',
                  border: '1px solid rgba(148, 163, 184, 0.16)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '10px'
                }}
              >
                <div>
                  <div style={{ fontSize: '12.5px', fontWeight: 700, color: '#FFFFFF' }}>
                    {member.no}. {member.pangkat ? `${member.pangkat} ` : ''}{member.nama}
                  </div>
                  <div className="mono" style={{ fontSize: '11px', color: '#94A3B8', marginTop: '2px' }}>
                    NRP: {member.nrp || '-'}
                  </div>
                </div>
                <span style={{
                  fontSize: '10.5px',
                  fontWeight: 700,
                  padding: '3px 9px',
                  borderRadius: '6px',
                  background: 'rgba(255, 42, 42, 0.14)',
                  border: '1px solid rgba(255, 42, 42, 0.35)',
                  color: '#CBD5E1'
                }}>
                  {member.jabatan}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}

{/* MODAL POP-UP PRATINJAU DOKUMEN (OFFICIAL DOC PREVIEW ISOLASI) */ }
{
  isPreviewModalOpen && (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      background: 'rgba(0, 0, 0, 0.82)',
      backdropFilter: 'blur(5px)',
      zIndex: 9999,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '24px'
    }}>
      <div style={{
        width: '95vw',
        maxWidth: '1200px',
        height: '90vh',
        background: '#0B0E14',
        borderRadius: '18px',
        border: '1px solid rgba(148, 163, 184, 0.18)',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        boxShadow: '0 24px 64px rgba(0, 0, 0, 0.85)'
      }}>
        <div style={{
          padding: '14px 20px',
          borderBottom: '1px solid rgba(148, 163, 184, 0.14)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          background: '#11161F'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Eye color="#FF2A2A" size={18} />
            <span className="heading-font" style={{ fontWeight: 800, fontSize: '14px', color: '#FFFFFF' }}>
              Pratinjau Resmi: {currentTemplate?.title || currentTemplate?.name || selectedTemplateCode}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setIsPreviewModalOpen(false)}
            className="btn btn-secondary btn-sm"
            style={{ padding: '6px 12px', display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 600 }}
          >
            <X size={15} />
            <span>Tutup (Esc)</span>
          </button>
        </div>

        <div style={{ flex: 1, overflow: 'auto', padding: '16px' }}>
          <OfficialDocPreview
            key={`${currentCase?.id || 'case'}_${currentTemplate?.id || currentTemplate?.code || 'tpl'}_${s383IsWitnessFlow ? `${baHakActiveRole}_${s383Witness?.id || 'no-subject'}` : (selectedSuspectId || 'none')}`}
            selectedCase={s383CaseForRender}
            caseData={s383CaseForRender}
            template={currentTemplate}
            formValues={formValues}
            docDate={formValues.TANGGAL_SURAT || formValues.DOC_DATE || ''}
            personnel={personnel}
            personnelList={personnel}
            activeSuspect={
              s383IsWitnessFlow
                ? (activeCanonicalCode === BA_HAK_TERSANGKA_CODE ? s383Witness : null)
                : (requiresSuspectTarget
                  ? (caseSuspects.find(s => String(s.id) === String(selectedSuspectId)) || caseSuspects[0] || null)
                  : null)
            }
            suspectsList={
              s383IsWitnessFlow
                ? (activeCanonicalCode === BA_HAK_TERSANGKA_CODE && s383Witness ? [s383Witness] : [])
                : (caseSuspects || [])
            }
            archivedDocs={activeCaseDocs}
            onSaveArchive={handleSaveArchive}
            onBeforeFinalOutput={verifyS383FinalActionDetailed}
            isSaved={isSaved}
          />
        </div>
      </div>
    </div>
  )
}
    </div >
  );
}
