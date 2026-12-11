import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  fetchDataVisMeta,
  postDataVisColumnStats,
  postDataVisOverview,
  postDataVisRowIds,
} from './api/conf_dataVisApi';
import DataVisFilterBar from './components/DataVisFilterBar';
import DataVisQuadLayout from './components/DataVisQuadLayout';
import './dataVisPanel.css';
import DataVisChartLabTab from './tabs/DataVisChartLabTab';
import DataVisCompareTab from './tabs/DataVisCompareTab';
import DataVisDictionaryTab from './tabs/DataVisDictionaryTab';
import DataVisDoeTab from './tabs/DataVisDoeTab';
import DataVisHeatmapTab from './tabs/DataVisHeatmapTab';
import DataVisHistogramTab from './tabs/DataVisHistogramTab';
import DataVisOverviewTab from './tabs/DataVisOverviewTab';
import DataVisParallelTab from './tabs/DataVisParallelTab';
import DataVisQualityTab from './tabs/DataVisQualityTab';
import DataVisTableTab from './tabs/DataVisTableTab';
import DataVisExploreWallQuadLayout from './components/DataVisExploreWallQuadLayout';
import DataVisQualityToggle from './components/DataVisQualityToggle';
import { generateMartinConfiguratorResult } from '../utils/conf_configuratorApi';
import { UI_MODES } from '../../configuratorData/conf_constants';
import {
  buildDataVisFilters,
  buildRangeFilters,
  buildSessionUniverseFilters,
  DATA_QUALITY_CLEAN,
  hasActiveViewFilters,
} from './utils/dataVisFilters';
import { connectClusterWebSocket, fetchMachineRole } from '../../utils/clusterPeer';
import {
  applyDataVisDatasetMode,
  persistDataQualityMode,
  readPersistedDataQualityMode,
  subscribeDataQualityMode,
  uiModeFromApiMode,
} from './utils/dataVisQualityMode';
import {
  resolveInitialTableColumns,
  tableDisplayColumns,
} from './utils/dataVisTableColumns';
import {
  clampFilterBinCount,
  FILTER_BINS_STORAGE_KEY,
  readStoredFilterBinCount,
} from './utils/dataVisHistogramBins';
import {
  CONFIGURATOR_EXPLORE_SYNC_EVENT,
  exploreSyncPayloadFromMessage,
  martinInputsFromExploreFilters,
  persistConfiguratorInputsForDataVis,
  persistConfiguratorRangesForDataVis,
  readPersistedConfiguratorInputs,
  readPersistedConfiguratorRanges,
  readInitialExploreSyncState,
  shouldSyncConfiguratorToDataVis,
  subscribeConfiguratorExploreSync,
} from './utils/dataVisConfiguratorSync';
import { fetchConfiguratorExploreSyncLatest } from '../utils/conf_configuratorCluster';
import { preloadWacoWithDatasetQuality } from '../utils/conf_wacoPreload';
import {
  applyWacoLoadTierHandoff,
  effectiveDataVisLoadMwTier,
  hydrateMartinStudyFromUrl,
  hydrateWacoLoadTierFromUrl,
  inputsWithEffectiveWacoLoadTier,
} from './api/dataVisLoadMw';
import { normalizeWacoLoadTier } from '../utils/conf_wacoLoadTier';
import {
  applyMartinStudyHandoff,
  effectiveMartinStudy,
  MARTIN_STUDY_GARVIN,
  normalizeMartinStudy,
  readPersistedMartinStudy,
  stateIdForMartinStudy,
} from '../utils/conf_martinStudy';
import { parallelDimensionsForExploreWall } from './utils/dataVisParallelDefaults';

/** First page load may carry ?martinStudy= / ?wacoLoadMW=. Later Ideum clicks remount this
 * panel without navigating, and those query params are stale. */
let didHydrateDatasetFromUrl = false;

function hydrateDatasetFromUrlOnce() {
  if (didHydrateDatasetFromUrl) return;
  didHydrateDatasetFromUrl = true;
  hydrateMartinStudyFromUrl();
  hydrateWacoLoadTierFromUrl();
}

const TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'doe', label: 'DOE Explorer' },
  { id: 'dictionary', label: 'Dictionary' },
  { id: 'chart', label: 'Chart Lab' },
  { id: 'heatmap', label: 'Heatmap' },
  { id: 'parallel', label: 'Parallel' },
  { id: 'histogram', label: 'Histogram' },
  { id: 'table', label: 'Table' },
  { id: 'compare', label: 'Compare' },
  { id: 'quality', label: 'Quality' },
];

const LAYOUT_STORAGE_KEY = 'dcs-dataVis-layout-mode';

function readLayoutMode() {
  try {
    const v = localStorage.getItem(LAYOUT_STORAGE_KEY);
    if (v === 'quad' || v === 'single') return v;
  } catch (_) {
    /* ignore */
  }
  return 'single';
}

export default function DataVisPanel({
  showQualityToggle = true,
  variant = 'default',
  chartNonce = 0,
  pinnedStateId = null,
  pinnedLoadMW = null,
}) {
  const isExploreWall = variant === 'exploreWall';
  const initialExploreSync = useMemo(
    () => readInitialExploreSyncState(isExploreWall),
    [isExploreWall],
  );
  const [meta, setMeta] = useState(null);
  const [error, setError] = useState(null);
  const [tab, setTab] = useState('overview');
  const [layoutMode, setLayoutMode] = useState(() => (isExploreWall ? 'quad' : readLayoutMode()));
  const [wallResult, setWallResult] = useState(null);
  const [wallInputs, setWallInputs] = useState(null);
  /** Corridor inputs from Ideum explore-sync (stable base for filter → Martin updates). */
  const [ideumWallInputs, setIdeumWallInputs] = useState(() => initialExploreSync.ideumWallInputs);
  const [capexKey, setCapexKey] = useState(() => JSON.stringify(
    initialExploreSync.ideumWallInputs?.technologyCapex
    ?? readPersistedConfiguratorInputs()?.inputs?.technologyCapex
    ?? null,
  ));
  const [wallUiMode, setWallUiMode] = useState(
    () => initialExploreSync.wallUiMode ?? UI_MODES.BASIC,
  );
  const [wallGenerating, setWallGenerating] = useState(false);
  const [wallStatusMessage, setWallStatusMessage] = useState('');
  const wallMartinSeqRef = useRef(0);
  const [ranges, setRanges] = useState(() => initialExploreSync.ranges);
  const [filteredCount, setFilteredCount] = useState(null);
  const [compareIds, setCompareIds] = useState([]);
  const [parcoordsRanges, setParcoordsRanges] = useState({});
  const [parallelDimensions, setParallelDimensions] = useState(null);
  const [scatterRowIds, setScatterRowIds] = useState(null);
  const [highlightRowIds, setHighlightRowIds] = useState(null);
  const highlightFetchSeqRef = useRef(0);
  /** Session-only row erasures (not persisted to workbook). */
  const [excludedRowIds, setExcludedRowIds] = useState([]);
  const [sessionColumnStats, setSessionColumnStats] = useState(null);
  const [sessionRowCount, setSessionRowCount] = useState(null);
  const [sessionStatsStudy, setSessionStatsStudy] = useState(null);
  const [sessionStatsLoad, setSessionStatsLoad] = useState(null);
  const [tableVisibleColumns, setTableVisibleColumns] = useState([]);
  const [tableColumnsCustomized, setTableColumnsCustomized] = useState(false);
  const [configuratorSyncActive, setConfiguratorSyncActive] = useState(false);
  const [binCount, setBinCountState] = useState(readStoredFilterBinCount);
  const [dataQualityMode, setDataQualityMode] = useState(() => readPersistedDataQualityMode());
  const [datasetModeBusy, setDatasetModeBusy] = useState(false);

  const setBinCount = (next) => {
    setBinCountState((prev) => {
      const value =
        typeof next === 'function' ? clampFilterBinCount(next(prev)) : clampFilterBinCount(next);
      try {
        localStorage.setItem(FILTER_BINS_STORAGE_KEY, String(value));
      } catch {
        /* ignore */
      }
      return value;
    });
  };

  useEffect(() => {
    try {
      localStorage.setItem(LAYOUT_STORAGE_KEY, layoutMode);
    } catch (_) {
      /* ignore */
    }
  }, [layoutMode]);

  useEffect(() => {
    if (!meta?.defaults?.parallel_dimensions?.length) return;
    setParallelDimensions(
      isExploreWall
        ? parallelDimensionsForExploreWall(meta.defaults)
        : meta.defaults.parallel_dimensions,
    );
  }, [isExploreWall, meta?.defaults?.parallel_dimensions]);

  useEffect(() => {
    if (!meta || tableColumnsCustomized) return;
    setTableVisibleColumns(resolveInitialTableColumns(meta.defaults, parallelDimensions));
  }, [meta, parallelDimensions, tableColumnsCustomized]);

  const scatterHoverColumns = useMemo(
    () => tableDisplayColumns(tableVisibleColumns),
    [tableVisibleColumns],
  );

  const resetExplorationClientState = useCallback(() => {
    setRanges({});
    setParcoordsRanges({});
    setScatterRowIds(null);
    setHighlightRowIds(null);
    setExcludedRowIds([]);
    setCompareIds([]);
    setSessionColumnStats(null);
    setSessionRowCount(null);
    setSessionStatsStudy(null);
    setSessionStatsLoad(null);
  }, []);

  const syncAfterDatasetModeChange = useCallback(
    (uiMode) => {
      setDataQualityMode(uiMode);
      persistDataQualityMode(uiMode);
      resetExplorationClientState();
      const shown = metaRef.current;
      if (!shown?.martin_study) return;
      const stateId = stateIdForMartinStudy(shown.martin_study);
      fetchDataVisMeta(shown.load_mw, stateId)
        .then((res) => {
          if (res?.martin_study !== shown.martin_study) return;
          if (Number(res?.load_mw) !== Number(shown.load_mw)) return;
          setMeta(res);
        })
        .catch(() => {});
    },
    [resetExplorationClientState],
  );

  const reloadSeqRef = useRef(0);
  const metaRef = useRef(null);
  metaRef.current = meta;

  const reloadWacoDatasetForTier = useCallback(
    async (tierOverride, stateIdOverride) => {
      const storedInputs = readPersistedConfiguratorInputs()?.inputs;
      const studyFromSession = readPersistedMartinStudy();
      const stateId = stateIdOverride
        ?? (studyFromSession ? stateIdForMartinStudy(studyFromSession) : null)
        ?? storedInputs?.stateId
        ?? 'texas';
      const expectedStudy = effectiveMartinStudy(stateId);
      const tier = expectedStudy === MARTIN_STUDY_GARVIN
        ? 200
        : (normalizeWacoLoadTier(tierOverride) ?? effectiveDataVisLoadMwTier(stateId));
      const seq = reloadSeqRef.current + 1;
      reloadSeqRef.current = seq;
      const run = (async () => {
        try {
          const preloaded = await preloadWacoWithDatasetQuality(tier, null, stateId);
          if (seq !== reloadSeqRef.current || preloaded == null) return;
          resetExplorationClientState();
          let res = await fetchDataVisMeta(tier, stateId);
          let metaTier = normalizeWacoLoadTier(res?.load_mw);
          let metaStudy = res?.martin_study ?? res?.dataset_source?.martin_study;
          if (metaTier !== tier || metaStudy !== expectedStudy) {
            await preloadWacoWithDatasetQuality(tier, null, stateId);
            res = await fetchDataVisMeta(tier, stateId);
            metaTier = normalizeWacoLoadTier(res?.load_mw);
            metaStudy = res?.martin_study ?? res?.dataset_source?.martin_study;
          }
          if (seq !== reloadSeqRef.current) return;
          if (metaTier !== tier || metaStudy !== expectedStudy) {
            setError(
              `Martin dataset mismatch: expected ${expectedStudy} ${tier} MW but meta returned ${metaStudy ?? '?'} ${res?.load_mw ?? '?'} MW (${res?.workbook ?? 'unknown'}). Press ${tier}MW again.`,
            );
            return;
          }
          setMeta(res);
          if (res?.dataset_mode) {
            const ui = uiModeFromApiMode(res.dataset_mode);
            persistDataQualityMode(ui);
            setDataQualityMode(ui);
          }
          setError(null);
        } catch (err) {
          if (seq !== reloadSeqRef.current) return;
          setError(err?.message || 'Failed to load Waco dataset.');
        }
      })();
      return run;
    },
    [resetExplorationClientState],
  );

  useEffect(() => {
    let cancelled = false;
    const bootstrap = async () => {
      try {
        hydrateDatasetFromUrlOnce();
        await reloadWacoDatasetForTier(pinnedLoadMW, pinnedStateId);
      } catch (err) {
        if (!cancelled) setError(err.message);
      }
    };
    void bootstrap();
    return () => {
      cancelled = true;
    };
  }, [pinnedLoadMW, pinnedStateId, reloadWacoDatasetForTier]);

  const rangeFilters = useMemo(() => buildRangeFilters(ranges), [ranges]);
  const sessionUniverseFilters = useMemo(
    () => buildSessionUniverseFilters(excludedRowIds, dataQualityMode),
    [dataQualityMode, excludedRowIds],
  );
  /** Scatter data + box select pool: histogram + parcoords (never scatter row ids — those refine via highlight). */
  const plotContextFilters = useMemo(
    () => buildDataVisFilters(ranges, parcoordsRanges, null, excludedRowIds, dataQualityMode),
    [dataQualityMode, excludedRowIds, ranges, parcoordsRanges],
  );
  const filters = useMemo(
    () => buildDataVisFilters(ranges, parcoordsRanges, scatterRowIds, excludedRowIds, dataQualityMode),
    [dataQualityMode, excludedRowIds, ranges, parcoordsRanges, scatterRowIds],
  );

  const sessionStatsMatchMeta = Boolean(
    sessionColumnStats
    && meta
    && sessionStatsStudy === meta.martin_study
    && Number(sessionStatsLoad) === Number(meta.load_mw),
  );
  const columnStatsForViews = sessionStatsMatchMeta ? sessionColumnStats : meta?.column_stats;
  const datasetRowCount = sessionStatsMatchMeta ? sessionRowCount : meta?.row_count;

  const wantsCapexStats = Boolean(capexKey && capexKey !== 'null');
  const needsSessionColumnStats =
    (dataQualityMode === DATA_QUALITY_CLEAN && excludedRowIds.length > 0)
    || wantsCapexStats;

  useEffect(() => {
    if (!meta) return undefined;
    if (!needsSessionColumnStats) {
      setSessionColumnStats(null);
      setSessionRowCount(null);
      setSessionStatsStudy(null);
      setSessionStatsLoad(null);
      return undefined;
    }
    const requestedStudy = meta.martin_study;
    const requestedLoad = meta.load_mw;
    let cancelled = false;
    postDataVisColumnStats(buildSessionUniverseFilters(excludedRowIds, dataQualityMode), {
      martinStudy: requestedStudy,
      loadMW: requestedLoad,
    })
      .then((res) => {
        if (cancelled) return;
        if (res?.martin_study !== requestedStudy || Number(res?.load_mw) !== Number(requestedLoad)) {
          return;
        }
        setSessionColumnStats(res.column_stats);
        setSessionRowCount(res.row_count);
        setSessionStatsStudy(res.martin_study);
        setSessionStatsLoad(res.load_mw);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [capexKey, dataQualityMode, excludedRowIds, meta, needsSessionColumnStats]);

  useEffect(() => subscribeDataQualityMode(syncAfterDatasetModeChange), [syncAfterDatasetModeChange]);

  useEffect(
    () =>
      connectClusterWebSocket((msg) => {
        if (msg?.type !== 'datavis_dataset_mode' || !msg.mode) return;
        syncAfterDatasetModeChange(uiModeFromApiMode(msg.mode));
      }),
    [syncAfterDatasetModeChange],
  );

  const handleDataQualityModeChange = useCallback(
    async (mode) => {
      if (datasetModeBusy || mode === dataQualityMode) return;
      setDatasetModeBusy(true);
      try {
        const role = await fetchMachineRole().catch(() => null);
        const next = await applyDataVisDatasetMode(mode, role);
        syncAfterDatasetModeChange(next);
      } catch (err) {
        setError(err?.message || 'Failed to change dataset mode');
      } finally {
        setDatasetModeBusy(false);
      }
    },
    [dataQualityMode, datasetModeBusy, syncAfterDatasetModeChange],
  );

  const eraseRow = useCallback((rowId) => {
    const id = Number(rowId);
    if (!Number.isFinite(id)) return;
    setExcludedRowIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
    setScatterRowIds((prev) => {
      if (prev == null) return null;
      const next = prev.filter((r) => r !== id);
      return next.length ? next : null;
    });
    setCompareIds((prev) => prev.filter((r) => r !== id));
  }, []);

  const parcoordsActive = Object.keys(parcoordsRanges).length > 0;
  const scatterActive = scatterRowIds != null;
  const viewSelectionActive = useMemo(
    () => hasActiveViewFilters(ranges, parcoordsRanges, scatterRowIds),
    [ranges, parcoordsRanges, scatterRowIds],
  );

  const runMartinFromInputs = useCallback(async (inputs, uiMode, dataVisFilters) => {
    if (!inputs) return;
    const seq = ++wallMartinSeqRef.current;
    setWallGenerating(true);
    setWallStatusMessage('Updating optimized configuration…');
    try {
      const next = await generateMartinConfiguratorResult({
        ...inputs,
        uiMode: uiMode || UI_MODES.BASIC,
        ...(Array.isArray(dataVisFilters) ? { dataVisFilters } : {}),
      });
      if (seq !== wallMartinSeqRef.current) return;
      setWallResult(next);
      setWallInputs(inputs);
      setWallUiMode(uiMode || UI_MODES.BASIC);
    } finally {
      if (seq === wallMartinSeqRef.current) {
        setWallGenerating(false);
        setWallStatusMessage('');
      }
    }
  }, []);

  const applyConfiguratorExploreSync = useCallback(
    (payload) => {
      if (payload?.ranges) {
        setRanges(payload.ranges);
        setScatterRowIds(null);
        setParcoordsRanges({});
      }
      if (payload?.inputs && isExploreWall) {
        setIdeumWallInputs(payload.inputs);
        if (payload.uiMode) setWallUiMode(payload.uiMode);
      }
    },
    [isExploreWall],
  );

  const clearAllFilters = () => {
    if (isExploreWall) {
      setParcoordsRanges({});
      setScatterRowIds(null);
      return;
    }
    setRanges({});
    setParcoordsRanges({});
    setScatterRowIds(null);
  };

  const handleScatterRowIdsChange = useCallback((ids) => {
    const next = ids?.length ? ids : null;
    setScatterRowIds(next);
    if (next?.length) {
      setHighlightRowIds(next);
    }
  }, []);

  const applyConfiguratorSyncRanges = useCallback((syncRanges) => {
    setRanges(syncRanges || {});
    setScatterRowIds(null);
    setParcoordsRanges({});
  }, []);

  const handleExploreSyncPayload = useCallback(
    (payload) => {
      if (!payload) return;
      if (payload.inputs) {
        if (payload.inputs.technologyCapex) {
          setCapexKey(JSON.stringify(payload.inputs.technologyCapex));
        }
        const incomingStudy = normalizeMartinStudy(payload.inputs.martinStudy)
          ?? effectiveMartinStudy(payload.inputs.stateId);
        const stateId = payload.inputs.stateId || stateIdForMartinStudy(incomingStudy);
        applyMartinStudyHandoff(payload.inputs);
        applyWacoLoadTierHandoff(payload.inputs);
        if (payload.at && typeof window !== 'undefined') {
          const tier = normalizeWacoLoadTier(payload.inputs.loadMW ?? payload.inputs.wacoLoadMW);
          window.dispatchEvent(new CustomEvent('dcs:explore-chart-redraw', {
            detail: { at: payload.at, stateId, loadMW: tier, martinStudy: incomingStudy },
          }));
        }
      } else if (payload.at && typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('dcs:explore-chart-redraw', {
          detail: { at: payload.at },
        }));
      }
      if (isExploreWall) {
        applyConfiguratorExploreSync(payload);
        return;
      }
      if (payload.ranges) applyConfiguratorSyncRanges(payload.ranges);
    },
    [applyConfiguratorExploreSync, applyConfiguratorSyncRanges, isExploreWall],
  );

  const handleExploreSyncPayloadRef = useRef(handleExploreSyncPayload);
  handleExploreSyncPayloadRef.current = handleExploreSyncPayload;
  const lastExploreSyncAtRef = useRef(0);
  const deliverExploreSync = useCallback((payload) => {
    if (payload?.at && payload.at === lastExploreSyncAtRef.current) return;
    if (payload?.at) lastExploreSyncAtRef.current = payload.at;
    handleExploreSyncPayloadRef.current(payload);
  }, []);

  useEffect(() => {
    const onSamePageSync = (event) => {
      if (event?.detail) deliverExploreSync(event.detail);
    };
    window.addEventListener(CONFIGURATOR_EXPLORE_SYNC_EVENT, onSamePageSync);
    return () => window.removeEventListener(CONFIGURATOR_EXPLORE_SYNC_EVENT, onSamePageSync);
  }, [deliverExploreSync]);

  useEffect(() => {
    let cancelled = false;
    let unsubscribeChannel = () => {};
    const unsubscribeCluster = connectClusterWebSocket((msg) => {
      const payload = exploreSyncPayloadFromMessage(msg);
      if (!payload) return;
      try {
        if (typeof window !== 'undefined' && window.localStorage.getItem('dcs.debug.exploreSync') === '1') {
          console.info('[explore-sync] maingear-ws', msg);
        }
      } catch {
        /* ignore */
      }
      if (payload.ranges) persistConfiguratorRangesForDataVis(payload.ranges);
      if (payload.inputs) persistConfiguratorInputsForDataVis(payload.inputs, payload.uiMode);
      handleExploreSyncPayloadRef.current(payload);
    });

    const bootstrapLocal = () => {
      const storedRanges = readPersistedConfiguratorRanges();
      if (storedRanges) applyConfiguratorSyncRanges(storedRanges);
      if (isExploreWall) {
        const storedInputs = readPersistedConfiguratorInputs();
        if (storedInputs?.inputs) {
          setIdeumWallInputs(storedInputs.inputs);
          if (storedInputs.uiMode) setWallUiMode(storedInputs.uiMode);
        }
      }
    };

    bootstrapLocal();
    setConfiguratorSyncActive(true);

    fetchConfiguratorExploreSyncLatest()
      .then((res) => {
        if (cancelled) return;
        const payload = exploreSyncPayloadFromMessage(res?.sync);
        if (payload) handleExploreSyncPayloadRef.current(payload);
      })
      .catch(() => {});

    shouldSyncConfiguratorToDataVis().then((useBroadcast) => {
      if (cancelled || !useBroadcast) return;
      unsubscribeChannel = subscribeConfiguratorExploreSync((payload) => {
        deliverExploreSync(payload);
      });
    });

    return () => {
      cancelled = true;
      unsubscribeChannel();
      unsubscribeCluster();
    };
  }, [applyConfiguratorSyncRanges, isExploreWall]);

  useEffect(() => {
    if (!isExploreWall || !ideumWallInputs) return undefined;
    const timer = window.setTimeout(() => {
      const filtered = martinInputsFromExploreFilters(ideumWallInputs, ranges, parcoordsRanges);
      const dataVisFilters = buildDataVisFilters(
        ranges,
        parcoordsRanges,
        null,
        excludedRowIds,
        dataQualityMode,
      );
      void runMartinFromInputs(
        inputsWithEffectiveWacoLoadTier(filtered),
        wallUiMode,
        dataVisFilters,
      );
    }, 450);
    return () => window.clearTimeout(timer);
  }, [
    dataQualityMode,
    excludedRowIds,
    isExploreWall,
    ideumWallInputs,
    wallUiMode,
    ranges,
    parcoordsRanges,
    runMartinFromInputs,
  ]);

  useEffect(() => {
    if (!meta) return undefined;
    if (!viewSelectionActive) {
      setHighlightRowIds(null);
      return undefined;
    }
    const seq = ++highlightFetchSeqRef.current;
    postDataVisRowIds(filters)
      .then((res) => {
        if (seq !== highlightFetchSeqRef.current) return;
        setHighlightRowIds(res.row_ids ?? []);
      })
      .catch(() => {
        if (seq !== highlightFetchSeqRef.current) return;
        /* null = no selection restriction; [] only when API confirms zero rows */
        setHighlightRowIds(null);
      });
    return undefined;
  }, [filters, meta, viewSelectionActive]);

  useEffect(() => {
    if (!meta) return undefined;
    let cancelled = false;
    postDataVisOverview(filters)
      .then((res) => {
        if (!cancelled) setFilteredCount(res.filtered_count);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [filters, meta]);

  const handleSelectRow = (ids) => {
    setCompareIds(ids);
    setLayoutMode('single');
    setTab('compare');
  };

  if (error) {
    return (
      <div className="conf-results-panel conf-results-panel--filled dataVis-root" data-screen-region="data-exploration">
        <p className="dataVis-error">Data exploration unavailable: {error}</p>
      </div>
    );
  }

  if (!meta) {
    return (
      <div className="conf-results-panel conf-results-panel--filled dataVis-root" data-screen-region="data-exploration">
        <p className="dataVis-muted">Loading Waco study dataset…</p>
      </div>
    );
  }

  let mainPanelContent;
  if (isExploreWall) {
    mainPanelContent = (
      <DataVisExploreWallQuadLayout
        filters={filters}
        meta={meta}
        columnStats={columnStatsForViews}
        onClearAll={clearAllFilters}
        parcoordsRanges={parcoordsRanges}
        onParcoordsRangesChange={setParcoordsRanges}
        onParallelDimensionsChange={setParallelDimensions}
        parcoordsActive={parcoordsActive}
        wallResult={wallResult}
        wallInputs={wallInputs}
        wallGenerating={wallGenerating}
        wallStatusMessage={wallStatusMessage}
        capexKey={capexKey}
        chartNonce={chartNonce}
      />
    );
  } else if (layoutMode === 'quad') {
    mainPanelContent = (
      <DataVisQuadLayout
        filters={filters}
        chartFilters={plotContextFilters}
        ranges={ranges}
        onRangesChange={setRanges}
        onClearAll={clearAllFilters}
        parcoordsRanges={parcoordsRanges}
        meta={meta}
        onSelectRowIds={handleSelectRow}
        onParcoordsRangesChange={setParcoordsRanges}
        onParallelDimensionsChange={setParallelDimensions}
        parallelDimensions={parallelDimensions}
        parcoordsActive={parcoordsActive}
        scatterActive={scatterActive}
        plotContextFilters={plotContextFilters}
        highlightRowIds={highlightRowIds}
        onScatterRowIdsChange={handleScatterRowIdsChange}
        filteredCount={filteredCount ?? datasetRowCount ?? meta.row_count}
        totalCount={datasetRowCount ?? meta.row_count}
        columnStats={columnStatsForViews}
        onEraseRow={eraseRow}
        scatterHoverColumns={scatterHoverColumns}
        tableVisibleColumns={tableVisibleColumns}
        onTableVisibleColumnsChange={setTableVisibleColumns}
        tableColumnsCustomized={tableColumnsCustomized}
        onTableColumnsCustomizedChange={setTableColumnsCustomized}
        sessionUniverseFilters={sessionUniverseFilters}
        binCount={binCount}
        onBinCountChange={setBinCount}
        capexKey={capexKey}
        chartNonce={chartNonce}
      />
    );
  } else {
    mainPanelContent = (
      <>
        {tab === 'overview' && (
          <DataVisOverviewTab
            filters={filters}
            scenario={meta.scenario}
            onFilteredCount={setFilteredCount}
          />
        )}
        {tab === 'doe' && <DataVisDoeTab filters={filters} />}
        {tab === 'dictionary' && <DataVisDictionaryTab columns={meta.columns} />}
        {tab === 'chart' && (
          <DataVisChartLabTab
            plotContextFilters={plotContextFilters}
            highlightRowIds={highlightRowIds}
            onScatterRowIdsChange={handleScatterRowIdsChange}
            defaults={meta.defaults}
            columnStats={columnStatsForViews}
            hoverColumns={scatterHoverColumns}
          />
        )}
        {tab === 'heatmap' && (
          <DataVisHeatmapTab
            filters={filters}
            defaults={meta.defaults}
            columnStats={columnStatsForViews}
          />
        )}
        {tab === 'parallel' && (
          <DataVisParallelTab
            filters={filters}
            defaults={meta.defaults}
            columnStats={columnStatsForViews}
            onParcoordsRangesChange={setParcoordsRanges}
            onDimensionsChange={setParallelDimensions}
            parcoordsActive={parcoordsActive}
            parcoordsRanges={parcoordsRanges}
            onClearAll={clearAllFilters}
            capexKey={capexKey}
            datasetKey={`${meta.martin_study}:${meta.load_mw}:${chartNonce || 0}`}
          />
        )}
        {tab === 'histogram' && (
          <DataVisHistogramTab
            filters={filters}
            ranges={ranges}
            columnStats={columnStatsForViews}
            parcoordsRanges={parcoordsRanges}
            binCount={binCount}
            onBinCountChange={setBinCount}
            sessionUniverseFilters={sessionUniverseFilters}
          />
        )}
        {tab === 'table' && (
          <DataVisTableTab
            filters={filters}
            columnStats={columnStatsForViews}
            defaults={meta.defaults}
            parallelDimensions={parallelDimensions}
            onSelectRowIds={handleSelectRow}
            onEraseRow={eraseRow}
            visibleColumns={tableVisibleColumns}
            onVisibleColumnsChange={setTableVisibleColumns}
            columnsCustomized={tableColumnsCustomized}
            onColumnsCustomizedChange={setTableColumnsCustomized}
          />
        )}
        {tab === 'compare' && (
          <DataVisCompareTab selectedRowIds={compareIds} onSelectedRowIds={setCompareIds} />
        )}
        {tab === 'quality' && <DataVisQualityTab filters={filters} />}
      </>
    );
  }

  return (
    <div
      className={`conf-results-panel conf-results-panel--filled dataVis-root${layoutMode === 'quad' || isExploreWall ? ' dataVis-root--quad' : ''}${isExploreWall ? ' dataVis-root--exploreWall' : ''}`}
      data-screen-region={isExploreWall ? 'explore-data' : 'data-exploration'}
      aria-label={isExploreWall ? 'Explore Data' : 'Data exploration'}
    >
      <header className="dataVis-header">
        <div className="dataVis-header__row">
          <div className="dataVis-headerLine">
            <h2 className="dataVis-headerLine__title">{isExploreWall ? 'Explore Data' : 'Data Exploration'}</h2>
            <span className="dataVis-headerLine__sep" aria-hidden>
              ·
            </span>
            <span className="dataVis-headerLine__meta">
              {meta.scenario?.location}
              {meta.workbook ? ` · ${meta.workbook}` : ''}
              {meta.load_mw ? ` · ${meta.load_mw} MW` : ''}
              {' · '}
              {datasetRowCount ?? meta.row_count} scenarios
              {dataQualityMode === DATA_QUALITY_CLEAN ? ' · Clean (>=97% load compliance)' : ''}
              {excludedRowIds.length ? ` · ${excludedRowIds.length} erased` : ''}
              {configuratorSyncActive ? ' · Linked to configurator Inputs' : ''}
              {isExploreWall ? '' : ' · Plotly views'}
            </span>
          </div>
          <div className="dataVis-header__actions">
          {!isExploreWall && (
          <>
          {showQualityToggle && (
            <DataVisQualityToggle
              mode={dataQualityMode}
              onChange={handleDataQualityModeChange}
              disabled={datasetModeBusy}
            />
          )}
          <div className="dataVis-layoutToggle" role="group" aria-label="Layout mode">
            <button
              type="button"
              className={`dataVis-layoutToggle__btn${layoutMode === 'single' ? ' dataVis-layoutToggle__btn--active' : ''}`}
              aria-pressed={layoutMode === 'single'}
              onClick={() => setLayoutMode('single')}
            >
              Single
            </button>
            <button
              type="button"
              className={`dataVis-layoutToggle__btn${layoutMode === 'quad' ? ' dataVis-layoutToggle__btn--active' : ''}`}
              aria-pressed={layoutMode === 'quad'}
              onClick={() => setLayoutMode('quad')}
            >
              4-up
            </button>
          </div>
          </>
          )}
          </div>
        </div>
        {!isExploreWall && layoutMode === 'single' && (
          <nav className="dataVis-tabs" aria-label="Exploration sections">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                className={`dataVis-tab ${tab === t.id ? 'dataVis-tab--active' : ''}`}
                onClick={() => setTab(t.id)}
              >
                {t.label}
              </button>
            ))}
          </nav>
        )}
      </header>

      {!isExploreWall && layoutMode !== 'quad' && (
        <DataVisFilterBar
          columnStats={columnStatsForViews}
          ranges={ranges}
          onChange={setRanges}
          onClearAll={clearAllFilters}
          parcoordsActive={parcoordsActive}
          parcoordsRanges={parcoordsRanges}
          filteredCount={filteredCount ?? datasetRowCount ?? meta.row_count}
          totalCount={datasetRowCount ?? meta.row_count}
          binCount={binCount}
          onBinCountChange={setBinCount}
          excludedRowIds={excludedRowIds}
          dataQualityMode={dataQualityMode}
        />
      )}

      <main className={`dataVis-main${layoutMode === 'quad' || isExploreWall ? ' dataVis-main--quad' : ''}`}>
        {mainPanelContent}
      </main>
    </div>
  );
}
