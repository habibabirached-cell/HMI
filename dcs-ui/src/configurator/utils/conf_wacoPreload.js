import { API_BASE_URL } from '../../apiConfig';
import { fetchMachineRole, resolveMaingearPeerPostBase } from '../../utils/clusterPeer';
import {
  effectiveDataVisLoadMwTier,
  notifyWacoLoadTierChanged,
  persistWacoLoadTierForDataVis,
} from '../dataVis/api/dataVisLoadMw';
import {
  effectiveMartinStudy,
  MARTIN_STUDY_GARVIN,
  notifyMartinStudyChanged,
  persistMartinStudyForDataVis,
  readMartinStudyEpoch,
  stateIdForMartinStudy,
  readPersistedMartinStudy,
} from './conf_martinStudy';
import { normalizeWacoLoadTier } from './conf_wacoLoadTier';
import {
  applyDataVisDatasetMode,
  readPersistedDataQualityMode,
} from '../dataVis/utils/dataVisQualityMode';

/** Same-origin in dev (CRA proxy); absolute when REACT_APP_API_BASE_URL is set. */
const CONFIGURATOR_API_ROOT = API_BASE_URL
  ? `${API_BASE_URL.replace(/\/$/, '')}/api/configurator`
  : '/api/configurator';

/** One backend preload at a time. A newer click skips the older run so it cannot
 *  overwrite the study or remount the chart after the click that should win. */
let preloadTail = Promise.resolve();
let preloadGeneration = 0;

function debugWacoPreload(label, detail) {
  try {
    if (typeof window !== 'undefined' && window.localStorage?.getItem('dcs.debug.wacoTier') === '1') {
      console.info(`[waco-preload] ${label}`, detail);
    }
  } catch {
    /* ignore */
  }
}

async function postWacoPreloadToUrl(url, loadMW, stateId) {
  const tier = normalizeWacoLoadTier(loadMW);
  if (tier == null) {
    throw new Error('loadMW must be 200 or 1000');
  }
  const martinStudy = effectiveMartinStudy(stateId);
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ loadMW: tier, martinStudy, stateId }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.detail || `Martin study preload failed (${res.status})`);
  }
  return data;
}

function wacoPreloadUrl(baseRoot, loadMW, stateId) {
  const study = effectiveMartinStudy(stateId);
  const tier = study === MARTIN_STUDY_GARVIN
    ? 200
    : (normalizeWacoLoadTier(loadMW) ?? effectiveDataVisLoadMwTier(stateId));
  const root = (baseRoot || CONFIGURATOR_API_ROOT).replace(/\/$/, '');
  const epoch = readMartinStudyEpoch();
  return `${root}/waco/preload?loadMW=${tier}&martinStudy=${encodeURIComponent(study)}&martinStudyEpoch=${encodeURIComponent(String(epoch))}`;
}

/** Same-origin backend reads the Martin study workbook into cache. */
export async function postConfiguratorWacoPreload(loadMW, stateId) {
  return postWacoPreloadToUrl(wacoPreloadUrl(CONFIGURATOR_API_ROOT, loadMW, stateId), loadMW, stateId);
}

/** Direct Ethernet POST to Maingear (Ideum touch table). */
export async function postConfiguratorWacoPreloadToPeer(peerBackendUrl, loadMW, stateId) {
  const base = (peerBackendUrl || '').replace(/\/$/, '');
  if (!base) {
    throw new Error('Maingear peerBackendUrl is not configured');
  }
  return postWacoPreloadToUrl(wacoPreloadUrl(`${base}/api/configurator`, loadMW, stateId), loadMW, stateId);
}

async function postPreloadForTier(tier, machineRole, stateId) {
  let role = machineRole;
  if (role === undefined) {
    role = await fetchMachineRole().catch(() => null);
  }
  const isIdeumTouch = Boolean(role?.isIdeum && !role?.combinedWallAndTouch);
  const peerBase = resolveMaingearPeerPostBase(role);

  if (isIdeumTouch && peerBase) {
    const [local, peer] = await Promise.allSettled([
      postConfiguratorWacoPreload(tier, stateId),
      postConfiguratorWacoPreloadToPeer(peerBase, tier, stateId),
    ]);
    if (local.status === 'rejected' && peer.status === 'rejected') {
      throw local.reason || peer.reason;
    }
    return local.status === 'fulfilled' ? local.value : peer.value;
  }

  return postConfiguratorWacoPreload(tier, stateId);
}

/**
 * Warm the Martin study this click asked for.
 * A newer click skips this run so an older request cannot change the chart.
 * @param machineRole pass `null` to skip machine-role fetch (load buttons).
 */
function resolvePreloadStateId(stateId) {
  if (stateId === 'wisconsin' || stateId === 'texas' || stateId === 'minnesota') return stateId;
  return stateIdForMartinStudy(readPersistedMartinStudy());
}

export function preloadWacoStudy(loadMW, machineRole = undefined, stateId) {
  if (normalizeWacoLoadTier(loadMW) == null && loadMW != null) {
    return Promise.resolve(null);
  }

  const generation = ++preloadGeneration;
  const requestedLoad = loadMW;
  const requestedStateId = stateId;

  const run = preloadTail.then(async () => {
    if (generation !== preloadGeneration) return null;
    const resolvedStateId = resolvePreloadStateId(requestedStateId);
    const martinStudy = effectiveMartinStudy(resolvedStateId);
    const requestedTier = normalizeWacoLoadTier(requestedLoad);
    const tier = martinStudy === MARTIN_STUDY_GARVIN
      ? 200
      : (requestedTier ?? effectiveDataVisLoadMwTier(resolvedStateId));
    persistMartinStudyForDataVis(martinStudy);
    persistWacoLoadTierForDataVis(tier);
    debugWacoPreload('POST', { tier, requested: requestedLoad, martinStudy, stateId: resolvedStateId });
    const result = await postPreloadForTier(tier, machineRole, resolvedStateId);
    debugWacoPreload('OK', result);
    if (generation !== preloadGeneration) return null;
    notifyWacoLoadTierChanged(tier);
    notifyMartinStudyChanged(martinStudy);
    return result;
  });

  preloadTail = run.catch((err) => {
    console.warn('[configurator] Martin study preload failed:', err?.message || err);
  });

  return run;
}

/** Fire-and-forget from touch load buttons. */
export function triggerWacoPreloadNow(loadMW, stateId) {
  void preloadWacoWithDatasetQuality(loadMW, null, stateId);
}

/** Load workbook for tier, then apply session clean/original mode on backend (and Maingear when Ideum). */
export const WACO_DATASET_READY_EVENT = 'dcs:waco-dataset-ready';

export async function preloadWacoWithDatasetQuality(loadMW, machineRole = undefined, stateId) {
  const resolvedStateId = resolvePreloadStateId(stateId);
  const preloaded = await preloadWacoStudy(loadMW, machineRole, resolvedStateId);
  if (preloaded == null) return null;
  let role = machineRole;
  if (role === undefined) {
    role = await fetchMachineRole().catch(() => null);
  }
  const uiMode = await applyDataVisDatasetMode(readPersistedDataQualityMode(), role);
  const martinStudy = effectiveMartinStudy(resolvedStateId);
  const tier = martinStudy === MARTIN_STUDY_GARVIN
    ? 200
    : (normalizeWacoLoadTier(loadMW) ?? effectiveDataVisLoadMwTier(resolvedStateId));
  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent(WACO_DATASET_READY_EVENT, {
        detail: {
          loadMW: tier,
          martinStudy,
          stateId: resolvedStateId,
        },
      }),
    );
  }
  return uiMode;
}
