import React, { useState, useRef, useCallback, useMemo, useEffect, useLayoutEffect, startTransition } from 'react';
import ComponentLibrary from './components/ComponentLibrary';
import IdeumRemoteControlOverlay from './components/IdeumKiosk/IdeumRemoteControlOverlay';
import IdeumKioskNavShell from './components/IdeumKiosk/IdeumKioskNavShell';
import Canvas from './components/Canvas';
import PropertyPanel from './components/PropertyPanel';
import SimulationControls from './components/SimulationControls';
import Toolbar from './components/Toolbar';
import SimulationFetchStatusBar from './components/SimulationFetchStatusBar/SimulationFetchStatusBar';
import SaveLoadDialog from './components/SaveLoadDialog';
import ChartPanel from './components/ChartPanel/ChartPanel';
import ColumnPickerDialog from './components/ColumnPickerDialog/ColumnPickerDialog';
import ConnectionReadoutDialog from './components/ConnectionReadoutDialog/ConnectionReadoutDialog';
import ViewDataModal from './components/ViewDataModal/ViewDataModal';
import EnsembleMemberEditorDialog from './components/EnsembleMemberEditorDialog/EnsembleMemberEditorDialog';
import SaveSimulationConfigDialog from './components/SaveSimulationConfigDialog/SaveSimulationConfigDialog';
import SaveScenarioAsDialog from './components/SaveScenarioAsDialog/SaveScenarioAsDialog';
import { normalizeBusTransferSegments } from './utils/busTransferSegments';
import {
  normalizeQuickScenarioButtons,
  ensureMvupsUndampedQuickScenarioButton,
  isMvupsQuickScenarioShortcut,
  normalizeMvupsDampingMode,
  normalizeHiddenDefaultQuickScenarios,
  normalizeHiddenChartPanelNamedConfigs,
  isQuickScenarioPlaceholderPreset,
  isQuickScenarioDesignFirstPreset,
  isQuickScenarioResetPreset,
  resolveDesignEnsemble,
  resolveMvupsPresetForMode,
} from './data/quickScenarioUi';
import * as Scenarios from './scenarios/quickScenarios';
import {
  DEFAULT_DESIGN_SECTION_VISIBILITY,
  normalizeDesignSectionVisibility,
  resolveQuickScenarioDesignVisibility,
} from './utils/designSectionVisibility';
import {
  applyLoadedDesignExpansionToComponents,
  applyMvupsFlatUnifiedCollapseToComponents,
  applyQuickScenarioBranchCollapseToComponents,
  getMvupsFlatCollapseRepairCollapsed,
  normalizeQuickScenarioBranchCollapsed,
} from './utils/designCollapseState';
import {
  inferP2R18DesignPresetFromVisibility,
  isP2R18QuickScenarioPreset,
} from './utils/p2r18QuickScenario';
import {
  fitWindOctSplitPanes,
  getWindOctPlantOwner,
  withWindOctExplodedCopyOnLowerPane,
} from './utils/windOctPlant';
import {
  QUAD_BOTTOM_ROW_SHARE_DEFAULT,
  clampQuadBottomRowShare,
} from './utils/chartPanelQuadGrid';
import {
  CANVAS_PANE_LOWER,
  CANVAS_PANE_UPPER,
  assignDesignSectionCanvasPanes,
  designHasStackedSections,
  normalizeLoadedCanvasComponents,
  resolveComponentCanvasPane,
} from './utils/canvasConf3Split';
import {
  designUsesSplitPaneTitles,
  resolveH2ActivePresetName,
  resolveH2SplitPaneTitles,
} from './utils/h2SplitCanvasTitles';
import {
  applyDesignExpansionToComponents,
  applyBreakersExpansionToComponents,
  applyBreakersExpansionForPane,
  applyPeripheralsExpansionToComponents,
  DEFAULT_DESIGN_EXPANSION,
  designHasStackedBreakerExpansion,
  designSupportsExpansionPanel,
  normalizeDesignExpansion,
} from './utils/designExpansion';
import {
  uiDrawerFieldsFromChartDef,
  getChartUiDrawer,
  sanitizeStacksForDrawers,
  normalizeChartUiDrawer,
  CHART_DRAWER_KEYS,
} from './utils/chartPanelDrawerBuckets';
import {
  broadcastClusterMessage,
  connectClusterWebSocket,
  connectPeerClusterWebSocket,
  fetchMachineRole,
  resolveMaingearPeerPostBase,
  sendRemoteCommandToMaingear,
} from './utils/clusterPeer';
import { installIdeumClickSound } from './utils/ideumClickSound';
import {
  isDirectKioskFocusCommand,
  KIOSK_FOCUS_BY_COMMAND,
  sendKioskFocusDirect,
  shouldIdeumSkipDirectKioskFocusHttp,
} from './utils/ideumRemoteFocus';
import { IdeumRemoteMouseClient, resolveMaingearMouseWebSocketUrl } from './utils/ideumRemoteMouse';
import { getIdeumComponents, isIdeumDesignName } from './utils/ideumComponent';
import {
  IDEUM05_CATALOG,
  IDEUM06_CATALOG,
  isIdeum06DesignName,
  isIdeumTrackpadOnlyConfig,
} from './utils/ideum06Design';
import {
  DATA_CENTER_CATALOG,
  isDataCenterCatalogRef,
  isDataCenterDesignName,
  isIdeumDataCenterOnlyConfig,
} from './utils/ideumDataCenterDesign';
import {
  DATA_CONFIGURATOR_CATALOG,
  isDataConfiguratorCatalogRef,
  isDataConfiguratorDesignName,
  isIdeumConfiguratorOnlyConfig,
  isIdeumHdAeroShellOnlyConfig,
  isIdeumRef200MwOnlyConfig,
  isRef200MwCatalogRef,
  isRef200MwDesignName,
} from './utils/ideumShellDesign';
import IdeumKioskControlsShell from './components/IdeumKiosk/IdeumKioskControlsShell';
import IdeumHdAeroKioskShell from './components/IdeumKiosk/IdeumHdAeroKioskShell';
import IdeumKioskConfiguratorShell from './components/IdeumKiosk/IdeumKioskConfiguratorShell';
import {
  getIdeum05NavDrillTarget,
  getIdeum05NavScreen,
  getIdeum05ControlsClusterCommand,
  getIdeum05NavClusterCommand,
  getIdeum05NavLoadDesignCatalog,
  getIdeum05OverlayClusterCommand,
  getIdeum05OverlayDesignDir,
  getIdeum05OverlaySaveTarget,
  isIdeum05ConfiguratorScreen,
  isIdeum05ControlsScreen,
  isIdeum05DesignName,
  isIdeum05DesignScreen,
  isIdeum05OverlayScreen,
  normalizeIdeum05NavViewports,
  IDEUM05_HD_AERO_IDEUM_CATALOG,
  IDEUM05_HD_AERO_MAINGEAR_CATALOG,
  IDEUM05_P2R18_MAINGEAR_CATALOG,
  IDEUM05_P2R_CHIL_MAINGEAR_CATALOG,
  IDEUM05_WIND02_MAINGEAR_CATALOG,
  IDEUM05_NAV_ROOT,
} from './utils/ideum05Navigation';
import {
  getIdeum07NavDrillTarget,
  getIdeum07NavScreen,
  getIdeum07ControlsClusterCommand,
  getIdeum07NavClusterCommand,
  getIdeum07NavLoadDesignCatalog,
  getIdeum07OverlayClusterCommand,
  getIdeum07OverlaySaveTarget,
  isIdeum07DesignName,
  isIdeum07KioskCatalog,
  ideumKioskCatalogForDesignName,
  isIdeum07DesignScreen,
  isIdeum07OverlayScreen,
  normalizeIdeum07NavViewports,
  IDEUM07_CATALOG,
  IDEUM08_CATALOG,
  DEFAULT_IDEUM_KIOSK_CATALOG,
  IDEUM07_DATA_CENTERS_HUB,
  IDEUM07_NAV_ROOT,
  IDEUM07_ADVANCED_ANALYSIS,
  IDEUM07_REFERENCE_ARCHITECTURES,
} from './utils/ideum07Navigation';
import {
  getIdeum08NavDrillTarget,
  getIdeum08NavScreen,
  getIdeum08ControlsClusterCommand,
  getIdeum08NavClusterCommand,
  getIdeum08NavLoadDesignCatalog,
  getIdeum08OverlayClusterCommand,
  getIdeum08OverlaySaveTarget,
  isIdeum08DesignName,
  isIdeum08DesignScreen,
  isIdeum08OverlayScreen,
  normalizeIdeum08NavViewports,
  IDEUM08_DATA_CENTERS_HUB,
  IDEUM08_NAV_ROOT,
  IDEUM08_ADVANCED_ANALYSIS,
  IDEUM08_REFERENCE_ARCHITECTURES,
} from './utils/ideum08Navigation';
import { INTERACTIVE_STUB_BREAKER_TYPE } from './utils/openBreakerConnections';
import { horizontalLinesFromChartDef } from './utils/chartHorizontalGuideLines';
import {
  HD_AERO_CB_A_ID,
  HD_AERO_CB_B_ID,
  HD_AERO_DEFAULT_PRESET,
  HD_AERO_ENSEMBLE_ID,
  hdAeroBreakersOpenUpdate,
  isHdAeroBreakerClosing,
  resolveHdAeroPresetFromBreakers,
} from './utils/hdAeroBreakerPresets';
import { labelForHdAeroCbEvent } from './utils/chartHdAeroCbEvents';
import { BREAKER_TYPES, getComponentVisualConfig } from './data/componentVisuals';
import {
  API_BASE_URL,
  useLazySimulationData,
  SIMULATION_CACHE_FULL_PAYLOAD,
  SIMULATION_LAZY_ALSO_CACHE_FULL_PAYLOAD,
  SIMULATION_LAZY_PAGE_SIZE,
} from './apiConfig';
import {
  pickTimeColumn,
  collectColumnsFromChartsToDisplay,
  columnsNeededForDerived,
  mergeSimulationDataByRowIndex,
  fetchSimulationMetadata,
  fetchSimulationDataSubset,
  qualifyEnsembleColumn,
  parseEnsembleQualifiedColumn,
  singleMemberFromQualifiedSelections,
  parseEnsembleColumnSelections,
  isEnsembleCrossMemberSelection,
  groupColumnsByEnsembleMember,
  ENSEMBLE_COLUMN_SEP,
} from './utils/simulationLazyApi';
import {
  remapCanvasComponentsForSimRename,
  remapEnsembleColumnGroups,
  remapEnsembleMemberData,
  remapOpenChartForSimRename,
  remapSimulationMetadataForSimRename,
  remapVariableDrivenPresenceRules,
} from './utils/ensembleSimRename';
import { isFormulaParquetScenarioId } from './utils/formulaParquetUi';
import { FORMULA_PARQUET_DISPLAY_NAME } from './utils/formulaParquetUi';
import {
  CHART_PANEL_MIN_HEIGHT,
  getChartPanelMaxHeightPx,
  chartDockPxForPreset,
  fractionForChartDockPx,
  sanitizeChartDockFractions,
  clampChartPanelOpacity,
  CHART_PANEL_OPACITY_DEFAULT,
} from './utils/chartPanelLimits';
import {
  applyDesignToUrl,
  buildSimulationDeepLinkQuery,
  designCatalogPathFromConfig,
  lastScenarioSessionStorageKey,
  parseDesignOnlyDeepLink,
  parseSimulationDeepLink,
  stripSimulationParamsFromUrl,
} from './utils/simDeepLink';
import {
  getMaltaViewFromUrl,
  isClusterTouchCommandSource,
  isClusterWallCommandTarget,
  isMaltaTouchClient,
} from './utils/maltaClusterView';
import {
  DISPATCHABLE_WIND_BASELINE_IDEUM_COMMAND,
  SHOW_WIND02_PLOTS_IDEUM_COMMAND,
  IDEUM_DEV_WALL_OPEN_TAB_COMMANDS,
  IDEUM_DEV_WALL_RELAY_COMMANDS,
  IDEUM_DEV_WALL_REMOTE_COMMANDS,
  openDevMaingearWallTab,
  openDevMaingearWind02WallTab,
  installDevWallRemoteCommandListener,
  installDevWallExpansionAckListener,
  installDevWallSimulationAckListener,
  postDevWallExpansionApplied,
  postDevWallSimulationState,
  parseIdeumRemoteDeepLink,
  relayDevWallRemoteCommand,
  stripIdeumRemoteFromUrl,
} from './utils/ideumDevMaingearTab';
import {
  computePlaybackClockOriginSeconds,
} from './utils/playbackClockOrigin';
import { normalizeSimulationSpeed, readSimulationSpeedFromConfig } from './utils/simulationSpeed';
import {
  DEFAULT_PLAYBACK_TIME_RANGE,
  normalizePlaybackTimeRange,
  resolvePlaybackLoopBounds,
} from './utils/playbackTimeRange';
import { applyPlaybackRangeToCharts, applyDataBoundsToCharts, isTimeBasedChart } from './utils/publishPlaybackTimeRange';
import {
  appendLiveRtdsPoint,
  buildLiveRtdsOpenCharts,
  emptyLiveRtdsSeries,
  LIVE_RTDS_COLOR,
  LIVE_RTDS_PRESET,
} from './utils/liveRtdsCharts';
import {
  appendRscadWallSample,
  buildRscadWallOpenCharts,
  emptyRscadWallSeries,
  isRscadWallChart,
  RSCAD_CHARTS_OPEN_COMMAND,
  RSCAD_METER_SAMPLE_COMMAND,
} from './utils/rscadWallCharts';
import {
  augmentEnsemblePrimaryWithCrossMemberDerived,
  augmentRowsWithDerived,
} from './utils/formulaEvaluator';
import { connectLiveRtds, stopLiveRtdsApi } from './utils/rtdsLiveClient';
import { showRtdsLiveError } from './utils/rtdsLiveErrors';
import DataCenterConfigurator from './configurator/DataCenterConfigurator';
import UsStateHeatmap from './usHeatmap/UsStateHeatmap';
import { applyWacoLoadTierHandoff } from './configurator/dataVis/api/dataVisLoadMw';
import { applyMartinStudyHandoff } from './configurator/utils/conf_martinStudy';
import { applyExploreSyncHandoff } from './configurator/dataVis/utils/dataVisConfiguratorSync';
import {
  closeConfiguratorWallOnMaingear,
  isLocalClusterDev,
} from './configurator/utils/conf_configuratorCluster';
import { resolveChartDataTimeBounds } from './utils/chartSimulationTimeBounds';
import { resolveLoopPlaybackGlobalStart } from './utils/simulationLoopPlayback';
import {
  buildLoopConfigSwitchPlan,
  buildRunningPresetSwitchPlan,
} from './utils/simulationLoopConfigSwitch';
import {
  normalizeVariableStylesFromDef,
  normalizeLegendPositionFromDef,
  compactLegendPositionForSave,
  resolveEffectiveSimulationStart,
} from './utils/chartVariableStyles';
import { downsampleRowsForSparklines, arrayFiniteMinMax } from './utils/simulationSparklineData';
import { copyTextToClipboard } from './utils/clipboard';
import {
  buildCanvasClipboardPayload,
  expandSelectionWithTieGroups,
  computePasteOffsetForPayload,
  materializeCanvasPaste,
  scrubTieGroupReferencesAfterDelete,
} from './utils/canvasDesignClipboard';
import {
  getGasTurbineBankCollapseSurfaceMemberIds,
  isGasTurbineBank,
  isGasTurbineBankCollapsed,
  scrubGasTurbineGroupReferencesAfterDelete,
} from './utils/gasTurbineBank';
import {
  getCachedSimulationPayload,
  setCachedSimulationPayload,
  deleteCachedSimulationPayload,
  mergeCachedSimulationAfterActivate,
  simulationPayloadStoreKey,
} from './utils/simulationDataCache';
import {
  isPerfDebugEnabled,
  logPerfLayout,
  logPerfAfterPaint,
  logPerfBootOnce,
  logPerfNote,
} from './utils/perfDebug';
import { usePresenceForcedOfflineIds } from './hooks/usePresenceForcedOfflineIds';
import VariablePresenceRuleDialog from './components/VariablePresenceRuleDialog/VariablePresenceRuleDialog';
import {
  FontScaleProvider,
  readStoredUiCanvasFontPxShifts,
  clampFontPxShift,
} from './contexts/FontScaleContext';
import './styles/App.css';

function resolveConfiguratorFromUrl() {
  if (typeof window === 'undefined') return { open: false, mode: 'full' };
  const view = new URLSearchParams(window.location.search).get('view');
  if (view === 'configurator-ideum') return { open: true, mode: 'ideum' };
  if (view === 'configurator-martin-preview') return { open: true, mode: 'martin-dev-tab' };
  if (view === 'configurator-wall') return { open: true, mode: 'wall' };
  if (view === 'configurator') return { open: true, mode: 'full' };
  return { open: false, mode: 'full' };
}

/** Drop ?view=configurator* from the URL so Load Design returns to the main app on refresh. */
function clearConfiguratorViewFromUrl() {
  if (typeof window === 'undefined') return;
  const params = new URLSearchParams(window.location.search);
  const view = params.get('view');
  if (
    view !== 'configurator-wall'
    && view !== 'configurator-ideum'
    && view !== 'configurator-martin-preview'
    && view !== 'configurator'
  ) {
    return;
  }
  params.delete('view');
  params.delete('ideumTab');
  const qs = params.toString();
  const next = `${window.location.pathname}${qs ? `?${qs}` : ''}${window.location.hash || ''}`;
  window.history.replaceState(null, '', next);
}


function isP2R18Design(loadedConfig) {
  const name = String(loadedConfig?.name || '').toLowerCase();
  const rel = String(loadedConfig?.csv_status?.design_catalog_rel || '').toLowerCase();
  return name === 'p2r_18' || rel === 'p2r_18' || rel.endsWith('/p2r_18');
}

function isP2RChilDesign(loadedConfig) {
  const name = String(loadedConfig?.name || '').toLowerCase();
  const rel = String(
    loadedConfig?.design_catalog_rel
      || loadedConfig?.csv_status?.design_catalog_rel
      || '',
  ).toLowerCase();
  return name === 'p2r_chil' || rel === 'p2r_chil' || rel.endsWith('/p2r_chil');
}

function isWind02Design(loadedConfig) {
  const name = String(loadedConfig?.name || '').toLowerCase();
  const rel = String(
    loadedConfig?.design_catalog_rel
      || loadedConfig?.csv_status?.design_catalog_rel
      || '',
  ).toLowerCase();
  return name === 'wind02' || rel === 'wind02' || rel.endsWith('/wind02');
}

/** P2R_18 and HD_Aero share ensemble id `all` on the Maingear wall. */
const P2R18_ENSEMBLE_ID = 'all';
const P2R18_DEFAULT_PRESET = 'noBessNoStatcom';

function isHDAeroDesign(loadedConfig) {
  const name = String(loadedConfig?.name || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '_');
  const rel = String(
    loadedConfig?.csv_status?.design_catalog_rel ||
      loadedConfig?.design_catalog_rel ||
      '',
  )
    .trim()
    .toLowerCase();
  return (
    name === 'hd_aero' ||
    rel === 'hd_aero' ||
    rel.endsWith('/hd_aero')
  );
}

/** Ideum touch-table HD_Aero overlay (pairs with Maingear hd_aero via cluster). */
function isHDAeroIdeumDesign(loadedConfig) {
  const name = String(loadedConfig?.name || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '_');
  const rel = String(
    loadedConfig?.csv_status?.design_catalog_rel ||
      loadedConfig?.design_catalog_rel ||
      '',
  )
    .trim()
    .toLowerCase();
  return (
    name === 'hd_aero_ideum' ||
    rel === 'hd_aero_ideum' ||
    rel.endsWith('/hd_aero_ideum')
  );
}

/** Ideum touch-table Reference 200 overlay (pairs with Maingear p2r_18 via cluster). */
function isP2R18IdeumDesign(loadedConfig) {
  const name = String(loadedConfig?.name || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '_');
  const rel = String(
    loadedConfig?.csv_status?.design_catalog_rel ||
      loadedConfig?.design_catalog_rel ||
      '',
  )
    .trim()
    .toLowerCase();
  return (
    name === 'reference_200' ||
    name === 'p2r_18_ideum' ||
    rel === 'p2r_18_ideum' ||
    rel.endsWith('/p2r_18_ideum')
  );
}

function isSavedViewportPoint(point) {
  return (
    point &&
    typeof point.x === 'number' &&
    typeof point.y === 'number' &&
    Number.isFinite(point.x) &&
    Number.isFinite(point.y)
  );
}

/** Canvas `zoom` scale: 1 = 100%. Toolbar / keyboard zoom is clamped to this range. */
const CANVAS_ZOOM_MIN = 0.1;
const CANVAS_ZOOM_MAX = 10;
const CANVAS_ZOOM_STEP = 0.01;

/** Verbose trace for deep links / session restore / copy-link debugging — filter console by `[DCS:` */
function dcsSimDbg(phase, payload) {
  console.log(`[DCS:sim] ${phase}`, payload ?? '');
}

/**
 * One line in the saved chart list can carry chart_card_width = “how wide only THIS box is.”
 * When the file leaves it out, that chart follows the big default width (the top toolbar).
 */
function chartCardWidthFromDef(chartDef) {
  if (!chartDef || chartDef.chart_card_width == null) return undefined;
  const n = Number(chartDef.chart_card_width);
  if (!Number.isFinite(n)) return undefined;
  return Math.min(4000, Math.max(200, Math.round(n)));
}

/** Global / per-chart sample stride from .sim.json, ensemble chart_panel, or design .conf.json. */
function normalizeSampleStep(raw, fallback = 128) {
  if (typeof raw === 'number' && Number.isFinite(raw) && raw >= 1) {
    return Math.min(65536, Math.max(1, Math.round(raw)));
  }
  return fallback;
}

/**
 * Build openCharts + per-chart sample map from backend charts_to_display (green scenario or ensemble).
 * resolveCsvName(chartDef) returns the tray csvName e.g. "LM2500_1.data.csv".
 */
function buildOpenChartsFromChartsToDisplay(chartsToDisplay, canvasComponents, resolveCsvName) {
  const initialPerChart = {};
  const newCharts = (chartsToDisplay || []).map((chartDef, index) => {
    const chartId = `sim-chart-${Date.now()}-${index}`;
    if (chartDef.sample_step != null) {
      initialPerChart[chartId] = normalizeSampleStep(chartDef.sample_step);
    }
    const csvName = resolveCsvName(chartDef);
    if (chartDef.type === 'multi') {
      const multi = {
        id: chartId,
        type: 'multi-component',
        chartType: chartDef.chart_type || 'multi-bar-chart',
        title: chartDef.title || 'Multi-Component Chart',
        csvName,
        timeColumn: chartDef.x_column,
        components: chartDef.components || [],
        isMultiComponent: true,
        ...(chartDef.ensemble_sim_id && !chartDef.ensemble_cross_member && { ensembleSimId: chartDef.ensemble_sim_id }),
        ...(chartDef.ensemble_cross_member && { ensembleCrossMember: true }),
        ...(chartDef.legend_labels != null && typeof chartDef.legend_labels === 'object' && { legendLabels: chartDef.legend_labels }),
        ...(chartDef.legend_title != null && String(chartDef.legend_title).trim() && {
          legendTitle: String(chartDef.legend_title).trim(),
        }),
        ...(Number(chartDef.legend_scale) > 0 && { legendScale: Number(chartDef.legend_scale) }),
        ...(() => {
          const lp = normalizeLegendPositionFromDef(chartDef);
          return lp ? { legendPosition: lp } : {};
        })(),
      };
      const pcw = chartCardWidthFromDef(chartDef);
      const drawer = uiDrawerFieldsFromChartDef(chartDef);
      const multiBase = pcw != null ? { ...multi, chartCardWidth: pcw } : multi;
      return { ...multiBase, ...drawer, presetSlotIndex: index };
    }
    const component = canvasComponents.find((c) => c.id === chartDef.component_id);
    if (!component) return null;
    const isNd = chartDef.chart_type === 'nd' && chartDef.y_columns?.length;
    const isPie = chartDef.chart_type === 'pie' && chartDef.y_columns?.length;
    const isStackedNd = chartDef.chart_type === 'stacked-nd' && chartDef.y_columns?.length;
    const single = {
      id: chartId,
      componentId: component.id,
      componentName: component.name,
      chartType: chartDef.chart_type || '2d',
      csvName,
      xColumn: chartDef.x_column,
      ...(isNd || isPie ? { yColumns: chartDef.y_columns } : isStackedNd ? {} : { yColumn: chartDef.y_column }),
      ...(isStackedNd
        ? {
            yColumns: chartDef.y_columns,
            splitBy: chartDef.split_by || 'phase',
            ...(chartDef.split_by === 'manual' &&
              chartDef.manual_group_breaks?.length && { manualGroupBreaks: chartDef.manual_group_breaks }),
          }
        : {}),
      title:
        chartDef.title ||
        (isNd
          ? `${component.name} - nD`
          : isPie
            ? `${component.name} - Pie`
            : isStackedNd
              ? `${component.name} - Stacked nD`
              : `${component.name} - ${chartDef.y_column}`),
      ...(chartDef.x_label != null && { xLabel: chartDef.x_label }),
      ...(chartDef.y_label != null && { yLabel: chartDef.y_label }),
      ...(() => {
        const guides = horizontalLinesFromChartDef(chartDef);
        return guides ? { horizontalLines: guides } : {};
      })(),
      ...(chartDef.stacked_y_labels != null
        && typeof chartDef.stacked_y_labels === 'object'
        && { stackedYLabels: chartDef.stacked_y_labels }),
      ...(chartDef.legend_labels != null && typeof chartDef.legend_labels === 'object' && { legendLabels: chartDef.legend_labels }),
      ...(chartDef.legend_title != null && String(chartDef.legend_title).trim() && {
        legendTitle: String(chartDef.legend_title).trim(),
      }),
      ...(Number(chartDef.legend_scale) > 0 && { legendScale: Number(chartDef.legend_scale) }),
      ...(() => {
        const lp = normalizeLegendPositionFromDef(chartDef);
        return lp ? { legendPosition: lp } : {};
      })(),
      ...(() => {
        const vs = normalizeVariableStylesFromDef(chartDef.variable_styles);
        return vs ? { variableStyles: vs } : {};
      })(),
      ...(chartDef.axis_range != null
        ? (() => {
            const a = chartDef.axis_range;
            const xL = a.x_locked ?? false;
            const yL = a.y_locked ?? false;
            return {
              axisRange: {
                xLocked: xL,
                yLocked: yL,
                ...(a.x_threshold != null && Number.isFinite(Number(a.x_threshold))
                  ? { xThreshold: Number(a.x_threshold) }
                  : {}),
                ...(a.danger_y_threshold != null &&
                Number.isFinite(Number(a.danger_y_threshold))
                  ? { dangerYThreshold: Number(a.danger_y_threshold) }
                  : {}),
                ...(a.simulation_start_at != null &&
                Number.isFinite(Number(a.simulation_start_at))
                  ? { simulationStartAt: Number(a.simulation_start_at) }
                  : {}),
                ...(a.simulation_end_at != null &&
                Number.isFinite(Number(a.simulation_end_at))
                  ? { simulationEndAt: Number(a.simulation_end_at) }
                  : {}),
                ...(a.t_loop != null && Number.isFinite(Number(a.t_loop)) && Number(a.t_loop) > 0
                  ? { tLoop: Number(a.t_loop) }
                  : {}),
                ...(a.x_reference != null && Number.isFinite(Number(a.x_reference))
                  ? { xReference: Number(a.x_reference) }
                  : {}),
                ...(xL
                  ? {
                      ...(a.x_min != null && { xMin: a.x_min }),
                      ...(a.x_max != null && { xMax: a.x_max }),
                    }
                  : {}),
                ...(yL
                  ? {
                      ...(a.y_min != null && { yMin: a.y_min }),
                      ...(a.y_max != null && { yMax: a.y_max }),
                    }
                  : {}),
                ...(a.stacked_y_ranges != null && typeof a.stacked_y_ranges === 'object'
                  ? {
                      stackedYRanges: Object.fromEntries(
                        Object.entries(a.stacked_y_ranges).map(([key, row]) => {
                          const yLocked = row?.y_locked ?? false;
                          return [
                            key,
                            {
                              yLocked,
                              ...(yLocked
                                ? {
                                    ...(row?.y_min != null && { yMin: row.y_min }),
                                    ...(row?.y_max != null && { yMax: row.y_max }),
                                  }
                                : {}),
                            },
                          ];
                        }),
                      ),
                    }
                  : {}),
              },
            };
          })()
        : {}),
      ...(chartDef.ensemble_sim_id && !chartDef.ensemble_cross_member && { ensembleSimId: chartDef.ensemble_sim_id }),
      ...(chartDef.ensemble_cross_member && { ensembleCrossMember: true }),
    };
    const pcw = chartCardWidthFromDef(chartDef);
    const drawer = uiDrawerFieldsFromChartDef(chartDef);
    const singleBase = pcw != null ? { ...single, chartCardWidth: pcw } : single;
    return { ...singleBase, ...drawer, presetSlotIndex: index };
  }).filter(Boolean);
  return { newCharts, initialPerChart };
}

function App() {
  // Application mode: 'design' or 'simulation'
  const [mode, setMode] = useState('design');
  
  // View mode: 'designer' or 'customer'
  const [viewMode, setViewMode] = useState('customer');

  /** Match ComponentLibrary.css width so the bottom chart strip does not sit under the library. */
  const COMPONENT_LIBRARY_WIDTH_PX = 300;
  /** Property + simulation columns: one edge control collapses the whole right rail. */
  const [rightRailCollapsed, setRightRailCollapsed] = useState(() => {
    try {
      return window.localStorage?.getItem('dcsRightRailCollapsed') === '1';
    } catch {
      return false;
    }
  });
  const rightRailRef = useRef(null);
  const [rightRailWidthPx, setRightRailWidthPx] = useState(640);
  const toggleRightRail = useCallback(() => {
    setRightRailCollapsed((c) => {
      const next = !c;
      try {
        window.localStorage.setItem('dcsRightRailCollapsed', next ? '1' : '0');
      } catch {
        /* ignore */
      }
      return next;
    });
  }, []);
  /** Fade property + simulation panels to show canvas grid; scenario/speed strips stay visible. */
  const [rightRailGridPeek, setRightRailGridPeek] = useState(false);
  const toggleRightRailGridPeek = useCallback(() => {
    setRightRailGridPeek((p) => !p);
  }, []);
  /** Pixel position below the app header bar — chart panel fixed positioning for top / side docks. */
  const appHeaderRef = useRef(null);
  const [headerBottomPx, setHeaderBottomPx] = useState(72);
  useLayoutEffect(() => {
    const el = appHeaderRef.current;
    if (!el) return undefined;
    const sync = () => setHeaderBottomPx(el.getBoundingClientRect().bottom);
    sync();
    const ro = new ResizeObserver(sync);
    ro.observe(el);
    window.addEventListener('resize', sync);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', sync);
    };
  }, [viewMode]);
  /** Toolbar: conf1 = charts bottom + Controls right; conf2 = charts right + Controls bottom-left; conf3 = 2×2 chart grid in right drawer + Controls bottom-left; conf4 = like conf2 but chart2 under chart1; conf5 = one right column, charts split the height equally. */
  const [workspaceLayoutPreset, setWorkspaceLayoutPreset] = useState(() => {
    try {
      const v = window.localStorage?.getItem('dcsWorkspaceLayoutPreset');
      if (v === 'conf2' || v === 'conf3' || v === 'conf4' || v === 'conf5') return v;
    } catch {
      /* ignore */
    }
    return 'conf1';
  });
  useEffect(() => {
    try {
      window.localStorage.setItem('dcsWorkspaceLayoutPreset', workspaceLayoutPreset);
    } catch {
      /* ignore */
    }
  }, [workspaceLayoutPreset]);
  const [chartDockFractions, setChartDockFractions] = useState(() => {
    try {
      return sanitizeChartDockFractions(
        JSON.parse(window.localStorage?.getItem('dcsChartSideDockFractions') || '{}'),
      );
    } catch {
      return {};
    }
  });
  const chartSideDockWidth = chartDockPxForPreset(chartDockFractions, workspaceLayoutPreset);
  useEffect(() => {
    try {
      window.localStorage.setItem('dcsChartSideDockFractions', JSON.stringify(chartDockFractions));
    } catch {
      /* ignore */
    }
  }, [chartDockFractions]);
  const chartPanelLayoutMode = useMemo(() => {
    if (
      workspaceLayoutPreset === 'conf2' ||
      workspaceLayoutPreset === 'conf3' ||
      workspaceLayoutPreset === 'conf4' ||
      workspaceLayoutPreset === 'conf5'
    ) {
      return 'sideRight';
    }
    return 'bottom';
  }, [workspaceLayoutPreset]);
  /** conf1, conf2 & conf4: split chart tray into chart1 / chart2 drawers */
  const dualWorkspaceDrawers =
    workspaceLayoutPreset === 'conf1' ||
    workspaceLayoutPreset === 'conf2' ||
    workspaceLayoutPreset === 'conf4';
  /** conf4: same side dock as conf2, but chart2 stacks under chart1 instead of beside it. */
  const dualChartDrawersStacked = workspaceLayoutPreset === 'conf4';
  /** conf3: four equal quadrants (chart1–chart4) in a 2×2 grid in the right-side drawer. */
  const quadChartDrawers = workspaceLayoutPreset === 'conf3';
  /** conf5: every open chart stacks in one right-hand column and shares the height equally. */
  const equalVerticalChartColumn = workspaceLayoutPreset === 'conf5';
  /** conf1: Controls full-height on the right; conf2/conf3/conf4/conf5: full-height strip on the left (below toolbar). */
  const controlsDockRight = workspaceLayoutPreset === 'conf1';
  const controlsDockLeftBottom =
    workspaceLayoutPreset === 'conf2' ||
    workspaceLayoutPreset === 'conf3' ||
    workspaceLayoutPreset === 'conf4' ||
    workspaceLayoutPreset === 'conf5';
  const controlsLeftInsetPx = viewMode === 'designer' ? COMPONENT_LIBRARY_WIDTH_PX : 0;
  const [chartDrawerExpandRequest, setChartDrawerExpandRequest] = useState(0);
  const handleWorkspaceLayoutPresetChange = useCallback((preset) => {
    if (preset === 'conf1' || preset === 'conf2' || preset === 'conf3' || preset === 'conf4' || preset === 'conf5') {
      if (preset === 'conf3') {
        setCanvasComponents((prev) => {
          if (!designHasStackedSections(prev) || prev.some(
            (c) => c.canvasPane === CANVAS_PANE_UPPER || c.canvasPane === CANVAS_PANE_LOWER,
          )) {
            return prev;
          }
          return assignDesignSectionCanvasPanes(prev);
        });
      }
      setWorkspaceLayoutPreset(preset);
      try {
        window.localStorage.setItem('dcsChartPanelCollapsed', '0');
      } catch {
        /* ignore */
      }
      setChartDrawerExpandRequest((n) => n + 1);
    }
  }, []);
  const handleChartSideDockWidthChange = useCallback((w) => {
    const fraction = fractionForChartDockPx(w);
    setChartDockFractions((prev) => ({ ...prev, [workspaceLayoutPreset]: fraction }));
  }, [workspaceLayoutPreset]);
  /** conf2: fixed gap between Controls rail and the right-hand chart strip (not a second margin on the chart). */
  const CONTROLS_CHART_GAP_PX = 10;
  /** Chart strip insets: component library on the left; conf1 reserves the right Controls rail. */
  const chartPanelLeftInset = viewMode === 'designer' ? COMPONENT_LIBRARY_WIDTH_PX : 0;
  const chartPanelRightInset = controlsDockRight ? rightRailWidthPx : 0;
  useLayoutEffect(() => {
    const el = rightRailRef.current;
    if (!el) return undefined;
    const ro = new ResizeObserver(() => {
      setRightRailWidthPx(el.offsetWidth);
    });
    ro.observe(el);
    setRightRailWidthPx(el.offsetWidth);
    return () => ro.disconnect();
  }, [rightRailCollapsed, viewMode, workspaceLayoutPreset]);

  // Canvas state
  const [canvasComponents, setCanvasComponents] = useState([]);
  /**
   * Design-only: multiply width×height for all blocks of a given `component.type`.
   * Persists with design save; font sizes stay fixed (more internal padding when > 1).
   */
  const [canvasBlockTypeScale, setCanvasBlockTypeScale] = useState({});
  /** Always use for chart-to-component resolution inside async loaders (state can lag one beat behind Load Design). */
  const canvasComponentsRef = useRef([]);
  useLayoutEffect(() => {
    canvasComponentsRef.current = canvasComponents;
  }, [canvasComponents]);

  /** Latest reset logic for playback loop + Start simulation — avoids stale interval closures. */
  const resetPlaybackVisualsRef = useRef(() => {});
  resetPlaybackVisualsRef.current = () => {
    const prev = canvasComponentsRef.current;
    const initialState = {};
    const next = prev.map((comp) => {
      let startStatus = 'online';
      if (comp.initialSimStatus === 'open') {
        startStatus = BREAKER_TYPES.has(comp.type) ? 'open' : 'offline';
      }
      initialState[comp.id] = {
        ...comp.state,
        status: startStatus,
      };
      return { ...comp, status: startStatus, isTripped: false };
    });
    setCanvasComponents(next);
    setSystemState(initialState);
  };

  const [connections, setConnections] = useState([]);
  /** Design-time rules: CSV variable + component set → forced offline / de-energized branch during playback. */
  const [variableDrivenPresence, setVariableDrivenPresence] = useState([]);
  /** Conditional animated segments along a bus between named tap points (design config). */
  const [busTransferSegments, setBusTransferSegments] = useState([]);
  /** Multi-select context menu → column picker for variable-driven offline */
  const [variablePresencePicker, setVariablePresencePicker] = useState(null);
  const [selectedComponent, setSelectedComponent] = useState(null);
  const [selectedConnection, setSelectedConnection] = useState(null);
  
  // Multi-selection state
  const [selectedComponents, setSelectedComponents] = useState([]); // Array of component IDs for multi-select
  const [selectedConnections, setSelectedConnections] = useState([]); // connection ids — shift+click lines
  
  // Canvas viewport
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  /** conf3: independent pan per split canvas half (shared zoom). */
  const [panTop, setPanTop] = useState({ x: 0, y: 0 });
  const [panBottom, setPanBottom] = useState({ x: 0, y: 0 });
  const zoomRef = useRef(1);
  const panRef = useRef({ x: 0, y: 0 });
  const panTopRef = useRef({ x: 0, y: 0 });
  const panBottomRef = useRef({ x: 0, y: 0 });
  useEffect(() => {
    zoomRef.current = zoom;
  }, [zoom]);
  useEffect(() => {
    panRef.current = pan;
  }, [pan]);
  useEffect(() => {
    panTopRef.current = panTop;
  }, [panTop]);
  useEffect(() => {
    panBottomRef.current = panBottom;
  }, [panBottom]);
  /** One-shot: center UpperCanvas after loading stacked H-family designs in conf3. */
  const [autoFitUpperPane, setAutoFitUpperPane] = useState(false);
  const [quadBottomRowShare, setQuadBottomRowShare] = useState(() => {
    try {
      const n = Number(window.localStorage?.getItem('dcsQuadBottomRowShare'));
      if (Number.isFinite(n)) return clampQuadBottomRowShare(n);
    } catch {
      /* ignore */
    }
    return QUAD_BOTTOM_ROW_SHARE_DEFAULT;
  });
  useEffect(() => {
    try {
      window.localStorage.setItem('dcsQuadBottomRowShare', String(quadBottomRowShare));
    } catch {
      /* ignore */
    }
  }, [quadBottomRowShare]);

  /** Pixel pan + pinch-zoom updates (same limits as toolbar zoom). */
  const applyCanvasViewport = useCallback((nextZoom, nextPan, paneKey = null) => {
    setZoom(Math.min(CANVAS_ZOOM_MAX, Math.max(CANVAS_ZOOM_MIN, nextZoom)));
    if (quadChartDrawers && paneKey === 'bottom') {
      setPanBottom(nextPan);
      return;
    }
    if (quadChartDrawers && paneKey === 'top') {
      setPanTop(nextPan);
      return;
    }
    setPan(nextPan);
  }, [quadChartDrawers]);

  /** UI chrome (panels/dialogs/charts); diagram uses `canvasFontPxShift` via context. Persisted + saved with design `systemState`. */
  const [uiFontPxShift, setUiFontPxShift] = useState(() => readStoredUiCanvasFontPxShifts().ui);
  const [canvasFontPxShift, setCanvasFontPxShift] = useState(
    () => readStoredUiCanvasFontPxShifts().canvas,
  );
  const [collapsedComponentFontPxShift, setCollapsedComponentFontPxShift] = useState(
    () => readStoredUiCanvasFontPxShifts().collapsedComponent,
  );

  // Simulation state
  const [simulationRunning, setSimulationRunning] = useState(false);
  const [systemState, setSystemState] = useState({});
  const [simulationTime, setSimulationTime] = useState(0); // Current simulation time in seconds
  /** Vertical timeline markers when HD_Aero stub CBs close during playback. */
  const [hdAeroChartEvents, setHdAeroChartEvents] = useState([]);
  const [simulationSpeed, setSimulationSpeed] = useState(1); // Speed multiplier: 0.1× … 20×
  const simulationSpeedRef = useRef(1);
  const [playbackTimeRange, setPlaybackTimeRange] = useState(() => ({
    ...DEFAULT_PLAYBACK_TIME_RANGE,
  }));
  const playbackTimeRangeRef = useRef({ ...DEFAULT_PLAYBACK_TIME_RANGE });
  /** True while playback uses open-ended loop cloning (loop play button). */
  const simulationLoopModeRef = useRef(false);
  const [simulationLoopMode, setSimulationLoopMode] = useState(false);
  /** Per-chart frozen history + display origin when switching presets during loop play. */
  const loopChartPlaybackStateRef = useRef({});
  const onEnsureEnsembleChartColumnsRef = useRef(async () => {});
  const simulationTimeRef = useRef(0);
  const simulationRunningRef = useRef(false);
  useLayoutEffect(() => {
    simulationTimeRef.current = simulationTime;
  }, [simulationTime]);
  useLayoutEffect(() => {
    simulationRunningRef.current = simulationRunning;
  }, [simulationRunning]);
  useLayoutEffect(() => {
    simulationSpeedRef.current = simulationSpeed;
  }, [simulationSpeed]);
  useLayoutEffect(() => {
    playbackTimeRangeRef.current = playbackTimeRange;
  }, [playbackTimeRange]);

  useEffect(() => {
    if (!simulationRunning) {
      setActiveQuickScenarioPlaying((cur) =>
        cur?.presetName === LIVE_RTDS_PRESET ? cur : null,
      );
    }
  }, [simulationRunning]);

  const [liveRtdsSeries, setLiveRtdsSeries] = useState(emptyLiveRtdsSeries);
  const pendingRscadWallRef = useRef(false);
  const rscadChilLoadRef = useRef(false);
  const rscadWallShownRef = useRef(false);
  const rscadPendingSamplesRef = useRef([]);
  const stopLiveRtdsRef = useRef(null);

  /** Last simulation time (seconds) from metadata / loaded CSV — drives playback loop when reached. */
  const playbackMaxTimeRef = useRef(null);
  /** First CSV time axis sample (seconds) — playback resets here and idle scrub starts aligned with data. */
  const playbackMinTimeRef = useRef(0);

  const simulationIntervalRef = useRef(null); // Interval for advancing simulation time
  
  // Save/Load dialog state
  const [showDialog, setShowDialog] = useState(false);
  const [dialogMode, setDialogMode] = useState(null); // 'save' or 'load'
  
  // Save state
  const [currentConfigName, setCurrentConfigName] = useState(null); // Track current config name for "Save"
  const [isSaving, setIsSaving] = useState(false); // Saving spinner state
  const [isUploading, setIsUploading] = useState(false); // Upload spinner state
  /** Full-screen wait while a formula is written to Parquet; dismisses when materialization finishes. */
  const [derivedVariableCommitOverlay, setDerivedVariableCommitOverlay] = useState(null);
  const [csvStatus, setCsvStatus] = useState(null); // CSV status for current configuration
  const [availableSimulations, setAvailableSimulations] = useState([]); // Unique simulations from CSV
  const [simConfig, setSimConfig] = useState(null); // Simulation configuration JSON (from backend)
  /*
   * designEnsembles holds what the backend returned from GET …/ensembles (after you load a design that
   * has a {folder}.ensemble.json file). Each item is one “ensemble tab”: a display name plus the list of
   * ordinary scenario ids that belong to that group. Nothing here is a real .sim.json on disk by itself.
   */
  const [designEnsembles, setDesignEnsembles] = useState([]);
  /*
   * When the user picks an ensemble, we fetch metadata (column headers) for every member scenario and
   * store the per-scenario column lists here so SimulationControls can show the “Variables (ensemble)”
   * pane beside the scenario buttons without loading full CSV data yet.
   */
  const [ensembleColumnGroups, setEnsembleColumnGroups] = useState([]);
  /*
   * Phase 2 ensemble playback: after you pick a purple ensemble tab, we download each member’s CSV and keep
   * the augmented row arrays here (keyed by real scenario id). Charts and sparklines read the member they
   * need via ensembleSimId; the shared playhead (simulationTime) still filters by each trace’s X column.
   */
  const [ensembleMemberSimulationData, setEnsembleMemberSimulationData] = useState(null);
  const [simulationData, setSimulationData] = useState([]); // Filtered CSV data for current simulation
  const [simulationMetadata, setSimulationMetadata] = useState(null); // Metadata about current simulation
  const simulationMetadataRef = useRef(null);
  const simulationDataRef = useRef([]);
  useLayoutEffect(() => {
    simulationMetadataRef.current = simulationMetadata;
  }, [simulationMetadata]);
  useLayoutEffect(() => {
    simulationDataRef.current = simulationData;
  }, [simulationData]);

  /** Green scenario + lazy mode: column list for `GET …/data?columns=…` paging (append rows / extra columns). */
  const lazyColumnNeedRef = useRef(null);
  const lazyPageLoadLockRef = useRef(false);

  const ensembleColumnGroupsRef = useRef([]);
  useLayoutEffect(() => {
    ensembleColumnGroupsRef.current = ensembleColumnGroups;
  }, [ensembleColumnGroups]);

  /** sim_config.derived_variables per member, filled when an ensemble tab is selected (metadata pass). */
  const ensembleMemberDerivedBySimIdRef = useRef({});

  /**
   * Full metadata response keyed by simId, cached when an ensemble is loaded (Promise.all metadata
   * pass). Re-used by handleRunSimulation to skip the redundant first network round-trip when the
   * user clicks a scenario that was just an ensemble member.
   */
  const ensembleMemberMetaCacheRef = useRef({});

  const ensembleMemberSimulationDataRef = useRef(null);
  useLayoutEffect(() => {
    ensembleMemberSimulationDataRef.current = ensembleMemberSimulationData;
  }, [ensembleMemberSimulationData]);

  /** Playback span end time (seconds) — when reached, loops back to CSV time-origin. */
  useEffect(() => {
    const meta = simulationMetadata;
    const trMax = meta?.timeRange?.max;
    if (Number.isFinite(trMax) && trMax > 0) {
      playbackMaxTimeRef.current = trMax;
      return;
    }
    const rows = simulationDataRef.current?.length ? simulationDataRef.current : simulationData;
    if (rows?.length) {
      const tc = pickTimeColumn(Object.keys(rows[0]));
      if (tc) {
        const v = parseFloat(rows[rows.length - 1][tc]);
        if (Number.isFinite(v) && v > 0) {
          playbackMaxTimeRef.current = v;
          return;
        }
      }
    }
    if (meta?.isEnsemble) {
      const ens = ensembleMemberSimulationDataRef.current;
      const members = meta.memberSimulations || [];
      let maxLast = -Infinity;
      for (const id of members) {
        const mrows = ens?.[id];
        if (!mrows?.length) continue;
        const tc = pickTimeColumn(Object.keys(mrows[0]));
        if (!tc) continue;
        const nv = parseFloat(mrows[mrows.length - 1][tc]);
        if (Number.isFinite(nv)) maxLast = Math.max(maxLast, nv);
      }
      if (Number.isFinite(maxLast) && maxLast >= 0) {
        playbackMaxTimeRef.current = maxLast;
        return;
      }
    }
    playbackMaxTimeRef.current = null;
  }, [
    simulationMetadata?.timeRange?.max,
    simulationMetadata?.id,
    simulationMetadata?.isEnsemble,
    simulationMetadata?.memberSimulations,
    simulationData,
    ensembleMemberSimulationData,
  ]);

  /** CSV time-axis origin (seconds) — also kept in sync for sliders / tooling that read refs. */
  useEffect(() => {
    playbackMinTimeRef.current = computePlaybackClockOriginSeconds(
      simulationMetadata,
      simulationData,
      ensembleMemberSimulationData,
    );
  }, [
    simulationMetadata,
    simulationData,
    ensembleMemberSimulationData,
  ]);

  /** Serialize per-member lazy merges so concurrent subset fetches do not clobber each other. */
  const ensembleLoadChainsRef = useRef({});

  /** Assigned after `ensureEnsemblePlaybackPrimed` is defined (see useLayoutEffect below). */
  const ensureEnsemblePlaybackPrimedRef = useRef(() => Promise.resolve());

  // While a scenario is loading (network + parsing + derived columns + charts), we show a linear progress bar
  // in Simulation Controls. This state holds the percent (0–100), a short status line, and which sim id
  // is loading so the UI can highlight the right row.
  const [simulationLoadProgress, setSimulationLoadProgress] = useState(null);
  // Bump this counter each time the user starts a new scenario load. Older in-flight requests use it to
  // stop updating the bar (avoids a slow response from overwriting UI after you already picked another scenario).
  const simulationLoadGenRef = useRef(0);
  // The browser cannot always report true download % for fetch(), so we use a gentle timer that nudges the
  // bar forward until the server responds; we clear this interval whenever the real steps advance or finish.
  const simulationLoadFakeIntervalRef = useRef(null);

  // Chart Panel state
  const [openCharts, setOpenCharts] = useState([]); // Charts currently displayed in bottom panel
  const openChartsRef = useRef([]);
  useEffect(() => {
    openChartsRef.current = openCharts;
  }, [openCharts]);
  const [chartStacks, setChartStacks] = useState([]); // Array of stacks; each stack = array of chart indices
  // Step 2: named UI presets live as extra keys inside each scenario’s *.sim.json (parallel to current_configuration).
  const [namedSimulationConfigs, setNamedSimulationConfigs] = useState([]);
  const [activeNamedSimulationConfig, setActiveNamedSimulationConfig] = useState(null);
  const activeNamedSimulationConfigRef = useRef(null);
  /** Last preset the user chose (for draft styling when disk draft diverges after edits). */
  const [lastNamedPresetForUi, setLastNamedPresetForUi] = useState(null);
  /** Named presets hidden from the CHARTS bar only (still on disk; quick scenarios / deep links unchanged). */
  const [hiddenChartPanelNamedConfigs, setHiddenChartPanelNamedConfigs] = useState([]);
  /** Raw API `data` rows from the last successful load (before derived columns); same-scenario preset switches reuse this to avoid clearing the chart panel. */
  const simulationRawRowsRef = useRef(null);
  const simulationRawRowsSimIdRef = useRef(null);
  /** Deep link calls the same loader as the dialog but must not also run localStorage session-restore for the same navigation. */
  const loadSkipSessionRestoreRef = useRef(false);
  const pendingHdAeroInitRef = useRef(false);
  const pendingP2R18InitRef = useRef(false);
  /** Dev wall ?ideumRemote=… — skip noBessNoStatcom default until preset follow-up finishes. */
  const suppressP2R18DefaultInitRef = useRef(false);
  /**
   * After Load Design, re-select the ensemble (and reload charts from its chart_panel) if the user
   * had that ensemble active when they saved — see `designUiSession` in getCurrentConfiguration.
   */
  const pendingDesignUiRestoreRef = useRef(null);
  /** Ideum dispatchable-wind: addBessOnly may arrive before loadWind02 finishes on Maingear. */
  const pendingWind02AddBessRef = useRef(false);
  const pendingWind02PlotsRef = useRef(false);
  /** While true, ensemble chart apply must not open the wind plots. */
  const windPlotsHeldRef = useRef(false);
  /** Set when GET /ensembles finishes for `designApiPath` so post-load restore can distinguish “still fetching” from “empty list”. */
  const ensemblesHydratedForPathRef = useRef(null);
  /** designApiPath for the loaded simulation/ensemble — both HD_Aero and P2R_18 reuse ensemble id `all`. */
  const simulationDesignPathRef = useRef(null);
  const [saveSimConfigDialogOpen, setSaveSimConfigDialogOpen] = useState(false);
  const [saveScenarioAsDialogOpen, setSaveScenarioAsDialogOpen] = useState(false);
  const [saveScenarioAsReplaceTarget, setSaveScenarioAsReplaceTarget] = useState(null);
  /** User shortcuts in Quick Scenarios → named chart presets (persisted in design .conf.json). */
  const [quickScenarioButtons, setQuickScenarioButtons] = useState([]);
  useEffect(() => {
    if (!namedSimulationConfigs.includes('mvups_undamped')) return;
    setQuickScenarioButtons((prev) => {
      const next = ensureMvupsUndampedQuickScenarioButton(prev, namedSimulationConfigs);
      if (
        next.length === prev.length
        && next.every((btn, i) => btn.id === prev[i]?.id && btn.presetName === prev[i]?.presetName)
      ) {
        return prev;
      }
      return next;
    });
  }, [namedSimulationConfigs]);
  /** Full-screen Ideum kiosk (ideum05): hide menus, 3D canvas buttons only. */
  const [ideumKioskMode, setIdeumKioskMode] = useState(false);
  /** Ideum touch-table remote control buttons (legacy sidebar; unused in kiosk mode). */
  const [ideumControlButtons, setIdeumControlButtons] = useState([]);
  /** Maps Ideum remote commands → quick-scenario presets on Maingear (statcom05 and save-as copies). */
  const [remoteControlProfile, setRemoteControlProfile] = useState(null);
  /** Ideum designs: Maingear target for remote commands (habib / habib2). */
  const [remoteControlTarget, setRemoteControlTarget] = useState(null);
  const [machineRole, setMachineRole] = useState(null);
  const machineRoleRef = useRef(null);
  /** Default quick-scenario ids hidden for this design until reload without saved design. */
  const [hiddenDefaultQuickScenarios, setHiddenDefaultQuickScenarios] = useState([]);
  /** Custom quick-scenario shortcut currently driving playback (cleared when simulation stops). */
  const [activeQuickScenarioPlaying, setActiveQuickScenarioPlaying] = useState(null);
  /** Preset awaiting a second click to load charts + simulation (design-first quick scenarios). */
  const [quickScenarioDesignPrimedPreset, setQuickScenarioDesignPrimedPreset] = useState(null);
  /** P2R_18: canvas-only preset (quick scenarios never auto-open plots). */
  const [p2r18CanvasPreset, setP2r18CanvasPreset] = useState(null);
  const p2r18CanvasPresetRef = useRef(null);
  const applyP2r18DesignOnlyPresetRef = useRef(async () => false);
  const handleShowPlotsForCurrentP2R18DesignRef = useRef(async () => false);
  /** Upper / lower stacked canvas sections — collapse state stays in components; this only hides rendering. */
  const [designSectionVisibility, setDesignSectionVisibility] = useState(
    () => ({ ...DEFAULT_DESIGN_SECTION_VISIBILITY }),
  );
  /** Per quick-scenario preset: true = compact branches, false = expanded SLD. */
  const [quickScenarioBranchCollapsed, setQuickScenarioBranchCollapsed] = useState(
    () => normalizeQuickScenarioBranchCollapsed(null),
  );
  /** P2R_18 MVUPS quick scenario: undamped (default) vs damped named preset. */
  const [mvupsDampingMode, setMvupsDampingMode] = useState('undamped');
  const [designExpansion, setDesignExpansion] = useState(() => ({
    ...DEFAULT_DESIGN_EXPANSION,
  }));
  const [ideumExpansionMirror, setIdeumExpansionMirror] = useState(() => ({
    ...DEFAULT_DESIGN_EXPANSION,
  }));
  /** Touch toggle stays put until the wall reports the expand/collapse finished. */
  const expansionBusyRef = useRef(false);
  const expansionRequestRef = useRef(0);
  const expansionBusyTimerRef = useRef(null);
  /** Baseline switch defaults to Simulation on (thumb left) before Maingear playback starts. */
  const [ideumSimulationMirror, setIdeumSimulationMirror] = useState(true);
  const [ideumSimulationBusy, setIdeumSimulationBusy] = useState(false);
  const simulationBusyRef = useRef(false);
  const simulationExpectRunningRef = useRef(null);
  const simulationBusyTimerRef = useRef(null);
  const confirmedSimulationRunningRef = useRef(true);
  const releaseIdeumSimulationBusyRef = useRef(() => {});
  const beginIdeumSimulationRequestRef = useRef(() => {});
  const revertIdeumSimulationRequestRef = useRef(() => {});
  const [ideumSimulateMirror, setIdeumSimulateMirror] = useState(false);
  const [ideumSimulateLoopMirror, setIdeumSimulateLoopMirror] = useState(false);
  const [ideumSimulationSpeedMirror, setIdeumSimulationSpeedMirror] = useState(1);
  const [ideum05NavStack, setIdeum05NavStack] = useState([IDEUM05_NAV_ROOT]);
  const [ideum07NavStack, setIdeum07NavStack] = useState([IDEUM07_NAV_ROOT]);
  /** Persistent Ideum→Maingear mouse WebSocket (stay connected across overlay mount/unmount). */
  const ideumMouseClientRef = useRef(null);
  const fireKioskFocusFastRef = useRef(() => {});
  /** Per-screen zoom/pan for Ideum05 nav drill stack (root, data-centers, ref-500-mw, …). */
  const ideum05NavViewportsRef = useRef({});
  const ideum05PrevNavScreenRef = useRef(null);
  const ideum05SkipViewportApplyRef = useRef(false);
  /** Saved Ideum05 canvas while HD_Aero overlay is active (Reference 500 MW). */
  const ideum05BaseSnapshotRef = useRef(null);
  /** Static fields from the loaded Ideum overlay conf (remoteControlProfile, etc.). */
  const ideum05OverlayLoadedMetaRef = useRef(null);
  const ideum05OverlayLoadGenRef = useRef(0);
  const maltaIdeum05BootRef = useRef(false);
  /** After loadDesignFromCatalog(ideum05), restore this nav stack (e.g. from DataCenter drill). */
  const pendingIdeum05NavStackRef = useRef(null);
  const pendingIdeum07NavStackRef = useRef(null);
  const ideumKioskHomeCatalogRef = useRef(DEFAULT_IDEUM_KIOSK_CATALOG);
  const ideumTableBootRef = useRef(false);
  /** Isolated Ideum kiosk shells: trackpad (ideum06) or data-centers menu only. */
  const [ideumShellMode, setIdeumShellMode] = useState(null);
  const initialConfigurator = resolveConfiguratorFromUrl();
  const [configuratorOpen, setConfiguratorOpen] = useState(initialConfigurator.open);
  const [configuratorMode, setConfiguratorMode] = useState(initialConfigurator.mode);
  const [usHeatmapOpen, setUsHeatmapOpen] = useState(false);
  /** Bumped on Ideum submit so wall display remounts and refetches cluster session. */
  const [configuratorWallMountKey, setConfiguratorWallMountKey] = useState(0);
  // After ?design=&sim= opens the catalog design, we run the scenario (and optional named preset) in a second effect.
  const [simDeepLinkFollowup, setSimDeepLinkFollowup] = useState(null);
  /** Dev wall tab: ?design=p2r_18&maltaView=wall&ideumRemote=addBessOnly after catalog load. */
  const [ideumRemoteFollowup, setIdeumRemoteFollowup] = useState(null);
  /** Incremented on this effect’s cleanup so in-flight async from a Strict Mode “aborted” run does not clear follow-up or apply stale results. */
  const deepLinkFollowupEpochRef = useRef(0);
  // Bumped when Load Design finishes so we can read localStorage and queue the same follow-up as a URL deep link.
  const [sessionRestoreTrigger, setSessionRestoreTrigger] = useState(0);
  const [chartPanelHeight, setChartPanelHeight] = useState(300);
  const [chartPanelOpacity, setChartPanelOpacity] = useState(CHART_PANEL_OPACITY_DEFAULT);
  const [chartCardWidth, setChartCardWidth] = useState(500);
  const persistChartCardWidthRef = useRef(null);
  const persistPerChartCardWidthRef = useRef(null);
  const [globalSampleStep, setGlobalSampleStep] = useState(128); // Chart sampling: 1=every row, 2=every 2nd, etc.
  const [perChartSampleStep, setPerChartSampleStep] = useState({}); // Per-chart override: { chartId: step }
  const [selectedRowIndices, setSelectedRowIndices] = useState(null); // Set<number> for cross-chart selection, null = none

  // STEP 4: Column picker – when user picks a chart type, we show this dialog to choose X/Y columns
  const [columnPickerContext, setColumnPickerContext] = useState(null); // { component, chartType } | null
  const [connectionReadoutContext, setConnectionReadoutContext] = useState(null); // component | null

  // View data modal – show first 200 rows of simulation CSV
  const [viewModal, setViewModal] = useState(null); // { simName, displayName, data } | null
  const [ensembleMemberEditor, setEnsembleMemberEditor] = useState(null); // { simId, columns }
  
  // Panel focus for z-index (click-to-bring-forward)
  const [focusedPanel, setFocusedPanel] = useState(null); // 'canvas' | 'property' | 'simulation' | 'charts' | null
  
  // Design view: canvas (interactive), image (PNG only), split (both side by side)
  const [designViewMode, setDesignViewMode] = useState('canvas'); // 'canvas' | 'image' | 'split'
  
  const canvasRef = useRef(null);

  useLayoutEffect(() => {
    if (!isPerfDebugEnabled()) return;
    logPerfLayout('App', {
      selectedComponentId: selectedComponent?.id ?? null,
      canvasBlocks: canvasComponents.length,
      isEnsemble: simulationMetadata?.isEnsemble ?? false,
      qualifiedColumnCount: simulationMetadata?.columns?.length ?? 0,
      openCharts: openCharts.length,
    });
    logPerfAfterPaint('App');
  }, [selectedComponent?.id, canvasComponents.length, simulationMetadata?.isEnsemble, simulationMetadata?.columns?.length, openCharts.length]);

  useEffect(() => {
    logPerfBootOnce();
  }, []);

  /** URL path segment for /api/designs/... when using on-disk layouts (includes archive/foo when archived). */
  const designApiPath = useMemo(() => {
    if (!currentConfigName) return null;
    if (csvStatus?.use_design_dir) {
      return csvStatus.design_catalog_rel || currentConfigName;
    }
    return currentConfigName;
  }, [currentConfigName, csvStatus?.use_design_dir, csvStatus?.design_catalog_rel]);

  const windExplodedFitRef = useRef(false);
  /** wind02: compact plant stays upstairs; the exploded one-line is the lower pane. */
  const windCanvasSplit = useMemo(() => {
    if (!isWind02Design({
      name: currentConfigName,
      csv_status: { design_catalog_rel: designApiPath },
    })) return false;
    if (designSectionVisibility?.showLower === false) return false;
    return canvasComponents.some(
      (c) => resolveComponentCanvasPane(c) === CANVAS_PANE_LOWER,
    );
  }, [currentConfigName, designApiPath, designSectionVisibility, canvasComponents]);

  const windWallBlankRef = useRef(false);

  useEffect(() => {
    const onWind = isWind02Design({
      name: currentConfigName,
      csv_status: { design_catalog_rel: designApiPath },
    });
    if (!onWind) {
      windExplodedFitRef.current = false;
      return;
    }
    if (windWallBlankRef.current) return;
    const placed = withWindOctExplodedCopyOnLowerPane(canvasComponents);
    if (placed !== canvasComponents) {
      setCanvasComponents(placed);
      return;
    }
    const owner = getWindOctPlantOwner(canvasComponents);
    const memberIds = new Set((owner?.properties?.tieGroup?.memberIds || []).map(String));
    if (!memberIds.size) return;
    setDesignSectionVisibility((prev) => (
      prev?.showLower === false
        ? { ...prev, showUpper: true, showLower: true }
        : prev
    ));
    const svg = typeof document !== 'undefined' ? document.querySelector('.canvas-svg') : null;
    const canvasH = svg?.clientHeight || Math.max(560, window.innerHeight - 88);
    const topPx = canvasH * 0.5;
    // panBottom is in full-canvas coordinates. A small y draws the one-line in the
    // upper clip, so the lower pane stays black.
    if (windExplodedFitRef.current && panBottom.y >= topPx * 0.75) return;
    const lower = canvasComponents.filter((c) => memberIds.has(String(c.id)));
    const upper = canvasComponents.filter(
      (c) => c.id !== owner.id && !memberIds.has(String(c.id)),
    );
    const viewW = svg?.clientWidth || Math.max(480, Math.floor(window.innerWidth * 0.46));
    const paneH = Math.max(220, canvasH * 0.5);
    const fit = fitWindOctSplitPanes(upper, lower, viewW, paneH, (c) => {
      const vis = getComponentVisualConfig(c.type);
      return {
        width: c.visualOverrides?.width ?? vis?.width ?? 80,
        height: c.visualOverrides?.height ?? vis?.height ?? 60,
      };
    });
    if (!fit) return;
    windExplodedFitRef.current = true;
    setQuadBottomRowShare(50);
    setZoom(fit.zoom);
    setPanTop(fit.panTop);
    setPanBottom({ x: fit.panBottom.x, y: fit.panBottom.y + topPx });
  }, [currentConfigName, designApiPath, canvasComponents, panBottom.y]);

  const ideum05NavScreen = getIdeum05NavScreen(ideum05NavStack);
  const isIdeum05 = isIdeum05DesignName(currentConfigName);
  const isIdeum07 = isIdeum07DesignName(currentConfigName);
  const isIdeum08 = isIdeum08DesignName(currentConfigName);
  const isIdeumKiosk = isIdeum07 || isIdeum08;
  const ideumKioskNav = useMemo(() => {
    if (isIdeum08) {
      return {
        NAV_ROOT: IDEUM08_NAV_ROOT,
        DATA_CENTERS_HUB: IDEUM08_DATA_CENTERS_HUB,
        ADVANCED_ANALYSIS: IDEUM08_ADVANCED_ANALYSIS,
        REFERENCE_ARCHITECTURES: IDEUM08_REFERENCE_ARCHITECTURES,
        getNavScreen: getIdeum08NavScreen,
        getNavLoadDesignCatalog: getIdeum08NavLoadDesignCatalog,
        getNavClusterCommand: getIdeum08NavClusterCommand,
        getNavDrillTarget: getIdeum08NavDrillTarget,
        getOverlayClusterCommand: getIdeum08OverlayClusterCommand,
        getControlsClusterCommand: getIdeum08ControlsClusterCommand,
        getOverlaySaveTarget: getIdeum08OverlaySaveTarget,
        isDesignScreen: isIdeum08DesignScreen,
        isOverlayScreen: isIdeum08OverlayScreen,
        normalizeNavViewports: normalizeIdeum08NavViewports,
      };
    }
    return {
      NAV_ROOT: IDEUM07_NAV_ROOT,
      DATA_CENTERS_HUB: IDEUM07_DATA_CENTERS_HUB,
      ADVANCED_ANALYSIS: IDEUM07_ADVANCED_ANALYSIS,
      REFERENCE_ARCHITECTURES: IDEUM07_REFERENCE_ARCHITECTURES,
      getNavScreen: getIdeum07NavScreen,
      getNavLoadDesignCatalog: getIdeum07NavLoadDesignCatalog,
      getNavClusterCommand: getIdeum07NavClusterCommand,
      getNavDrillTarget: getIdeum07NavDrillTarget,
      getOverlayClusterCommand: getIdeum07OverlayClusterCommand,
      getControlsClusterCommand: getIdeum07ControlsClusterCommand,
      getOverlaySaveTarget: getIdeum07OverlaySaveTarget,
      isDesignScreen: isIdeum07DesignScreen,
      isOverlayScreen: isIdeum07OverlayScreen,
      normalizeNavViewports: normalizeIdeum07NavViewports,
    };
  }, [isIdeum08]);
  const ideum07NavScreen = isIdeumKiosk
    ? ideumKioskNav.getNavScreen(ideum07NavStack)
    : getIdeum07NavScreen(ideum07NavStack);
  const isIdeum06 = ideumShellMode === 'trackpad';
  const isDataCenter = ideumShellMode === 'dataCenter';
  const isRef200MwShell = ideumShellMode === 'ref200Mw';
  const isConfiguratorShell = ideumShellMode === 'configurator';
  const isHdAeroShell = ideumShellMode === 'hdAero';
  const ideum05OverlayMode = isIdeum05 && isIdeum05OverlayScreen(ideum05NavScreen);
  const ideum07OverlayMode = isIdeumKiosk && ideumKioskNav.isOverlayScreen(ideum07NavScreen);
  const isHdAeroIdeumLoaded = isHDAeroIdeumDesign({
    name: currentConfigName,
    csv_status: { design_catalog_rel: designApiPath },
  });
  const isP2R18IdeumLoaded = isP2R18IdeumDesign({
    name: currentConfigName,
    csv_status: { design_catalog_rel: designApiPath },
  });
  /** Forward CB clicks from Ideum overlay designs to Maingear wall display. */
  const mirrorHdAeroBreakersToMaingear =
    ideum05OverlayMode || ideum07OverlayMode || isHdAeroIdeumLoaded || isP2R18IdeumLoaded;
  const ideum05OverlaySaveTarget = isIdeum05
    ? getIdeum05OverlaySaveTarget(ideum05NavScreen)
    : null;
  const ideum07OverlaySaveTarget = isIdeumKiosk
    ? ideumKioskNav.getOverlaySaveTarget(ideum07NavScreen)
    : null;
  const canSaveToIdeum = Boolean(ideum05OverlaySaveTarget || ideum07OverlaySaveTarget);
  const ideum05ShowControls = !isIdeum05 || isIdeum05DesignScreen(ideum05NavScreen);
  const ideum07ShowControls = !isIdeumKiosk || ideumKioskNav.isDesignScreen(ideum07NavScreen);
  const showConfigurator =
    configuratorOpen
    || (isIdeum05 && isIdeum05ConfiguratorScreen(ideum05NavScreen))
    || (isIdeumKiosk && isConfiguratorShell);
  const effectiveConfiguratorMode =
    (isIdeum05 && isIdeum05ConfiguratorScreen(ideum05NavScreen) && configuratorMode === 'full')
    || (isIdeumKiosk && isConfiguratorShell)
      ? 'ideum'
      : configuratorMode;

  const isConfiguratorIdeum = showConfigurator && effectiveConfiguratorMode === 'ideum';
  const isConfiguratorWall = showConfigurator && effectiveConfiguratorMode === 'wall';
  const isConfiguratorMartinDevTab = showConfigurator && effectiveConfiguratorMode === 'martin-dev-tab';
  const hideAppHeader = isConfiguratorIdeum || isConfiguratorWall || isConfiguratorMartinDevTab;

  const maltaView = getMaltaViewFromUrl();

  const isIdeumTouchUi =
    isMaltaTouchClient(machineRole, maltaView) ||
    Boolean(machineRole?.isIdeum && !machineRole?.isMalta) ||
    ideumKioskMode ||
    isConfiguratorIdeum;

  useEffect(() => {
    if (!isIdeumTouchUi) return undefined;
    return installIdeumClickSound();
  }, [isIdeumTouchUi]);

  const splitPaneTitles = useMemo(() => {
    if (!quadChartDrawers || !designUsesSplitPaneTitles(canvasComponents)) {
      return null;
    }
    if (
      designSectionVisibility?.showUpper === false &&
      designSectionVisibility?.showLower === false
    ) {
      return null;
    }
    const preset = resolveH2ActivePresetName({
      activeQuickScenarioPreset: activeQuickScenarioPlaying?.presetName,
      activeNamedSimulationConfig,
      designSectionVisibility,
    });
    const titles = resolveH2SplitPaneTitles(preset);
    if (designSectionVisibility?.showLower === false) {
      return { upper: titles.upper, lower: null };
    }
    return titles;
  }, [
    quadChartDrawers,
    canvasComponents,
    activeQuickScenarioPlaying?.presetName,
    activeNamedSimulationConfig,
    designSectionVisibility,
  ]);

  const designImageUrl = currentConfigName && csvStatus?.use_design_dir && designApiPath
    ? `${API_BASE_URL}/api/designs/${encodeURIComponent(designApiPath)}/image`
    : null;

  /*
   * Whenever the active design path is known and we are using on-disk layouts, ask the server for
   * {design}.ensemble.json. If the file is missing, the API returns an empty list; Simulation Controls
   * still offers “Add ensemble” to create the sidecar file. We clear ensemble-related state when switching
   * designs so you never see stale groups from a previous project.
   */
  useEffect(() => {
    let cancelled = false;
    ensemblesHydratedForPathRef.current = null;
    (async () => {
      if (!designApiPath || !csvStatus?.use_design_dir) {
        if (!cancelled) {
          setDesignEnsembles([]);
          setEnsembleColumnGroups([]);
          setEnsembleMemberSimulationData(null);
        }
        return;
      }
      try {
        const r = await fetch(
          `${API_BASE_URL}/api/designs/${encodeURIComponent(designApiPath)}/ensembles`,
        );
        if (!r.ok) throw new Error(String(r.status));
        const data = await r.json();
        if (!cancelled) {
          setDesignEnsembles(Array.isArray(data.ensembles) ? data.ensembles : []);
          ensemblesHydratedForPathRef.current = designApiPath;
        }
      } catch {
        if (!cancelled) {
          setDesignEnsembles([]);
          ensemblesHydratedForPathRef.current = designApiPath;
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [designApiPath, csvStatus?.use_design_dir]);

  /** Fewer rows on Canvas limits work when ~200 blocks re-render; charts still use full simulationData. */
  const simulationDataForCanvas = useMemo(
    () => downsampleRowsForSparklines(simulationData),
    [simulationData],
  );

  const { presenceForcedOfflineIds, presenceForcedOfflineConnectionIds } = usePresenceForcedOfflineIds({
    variableDrivenPresence,
    simulationDataForCanvas,
    simulationData,
    ensembleMemberSimulationData,
    simulationTime,
    canvasComponents,
  });

  /*
   * Canvas “add chart” actions need metadata (and for non-ensemble lazy mode, rowCount) so pickers work.
   * Ensemble purple tab loads only metadata first; per-member CSV rows load on demand (charts, Play, etc.).
   */
  const simulationReadyForCharts = useMemo(() => {
    if (!simulationMetadata) return false;
    if (simulationMetadata.isEnsemble) {
      const members = simulationMetadata.memberSimulations || [];
      return members.length > 0 && (simulationMetadata.rowCount ?? 0) > 0;
    }
    return (
      (simulationData?.length ?? 0) > 0 ||
      (useLazySimulationData && (simulationMetadata.rowCount ?? 0) > 0)
    );
  }, [simulationMetadata, simulationData, useLazySimulationData]);

  const handlePanelFocus = (panel, e) => {
    if (e.target.closest('button, select, input, a, [role="button"]')) return;
    setFocusedPanel(panel);
  };

  // Add component to canvas
  const handleAddComponent = useCallback((componentDef, position, canvasPane) => {
    const newComponent = {
      ...componentDef,
      id: `${componentDef.id}-${Date.now()}`,
      type: componentDef.id,
      position: position || { x: 100, y: 100 },
      status: 'idle', // Start components as idle (gray) until simulation starts
      state: {
        power: 0,
        voltage: componentDef.properties?.voltage || 0,
        current: 0,
        frequency: 60
      },
      ...(workspaceLayoutPreset === 'conf3'
        ? { canvasPane: canvasPane || CANVAS_PANE_UPPER }
        : {}),
    };
    
    setCanvasComponents(prev => [...prev, newComponent]);
  }, [workspaceLayoutPreset]);

  /** When dragging a collapsed bank preview tile, keep collapseColumnLeft in sync so horizontal drag sticks. */
  const applyCollapsedBankColumnLeftForDrag = useCallback((components, movedId, newPosition) => {
    for (const bank of components) {
      if (!isGasTurbineBank(bank) || !isGasTurbineBankCollapsed(bank)) continue;
      const g = bank.properties?.gasTurbineGroup;
      if (!getGasTurbineBankCollapseSurfaceMemberIds(g).includes(movedId)) continue;
      return {
        bankId: bank.id,
        colLeft: newPosition.x,
      };
    }
    return null;
  }, []);

  // Update component position
  const handleMoveComponent = useCallback((componentId, newPosition) => {
    setCanvasComponents((prev) => {
      const bankDrag = applyCollapsedBankColumnLeftForDrag(prev, componentId, newPosition);
      return prev.map((comp) => {
        if (comp.id === componentId) {
          return { ...comp, position: newPosition };
        }
        if (bankDrag && comp.id === bankDrag.bankId) {
          const g = comp.properties?.gasTurbineGroup;
          return {
            ...comp,
            properties: {
              ...comp.properties,
              gasTurbineGroup: {
                ...g,
                collapseColumnLeft: bankDrag.colLeft,
              },
            },
          };
        }
        return comp;
      });
    });
  }, [applyCollapsedBankColumnLeftForDrag]);

  /** Move many components in one update (group drag). */
  const handleMoveComponents = useCallback((updates) => {
    if (!updates?.length) return;
    const posById = new Map(updates.map((u) => [u.id, u.position]));
    setCanvasComponents((prev) => {
      let bankDrag = null;
      for (const u of updates) {
        bankDrag = applyCollapsedBankColumnLeftForDrag(prev, u.id, u.position);
        if (bankDrag) break;
      }
      return prev.map((comp) => {
        if (posById.has(comp.id)) {
          return { ...comp, position: posById.get(comp.id) };
        }
        if (bankDrag && comp.id === bankDrag.bankId) {
          const g = comp.properties?.gasTurbineGroup;
          return {
            ...comp,
            properties: {
              ...comp.properties,
              gasTurbineGroup: {
                ...g,
                collapseColumnLeft: bankDrag.colLeft,
              },
            },
          };
        }
        return comp;
      });
    });
  }, [applyCollapsedBankColumnLeftForDrag]);

  const canvasDesignClipboardRef = useRef(null);
  const canvasPasteGenerationRef = useRef(0);

  const handleCopyCanvasSelection = useCallback(() => {
    if (mode !== 'design') return;
    let componentIds = [...selectedComponents];
    if (componentIds.length === 0 && selectedComponent?.id) {
      componentIds = [selectedComponent.id];
    }
    let connectionIds = [...selectedConnections];
    if (connectionIds.length === 0 && selectedConnection?.id) {
      connectionIds = [selectedConnection.id];
    }
    for (const connId of connectionIds) {
      const conn = connections.find((c) => c.id === connId);
      if (conn) {
        componentIds.push(conn.from, conn.to);
      }
    }
    componentIds = expandSelectionWithTieGroups(canvasComponents, componentIds);
    const payload = buildCanvasClipboardPayload(
      canvasComponents,
      connections,
      componentIds,
      connectionIds,
    );
    if (payload) {
      canvasDesignClipboardRef.current = payload;
      canvasPasteGenerationRef.current = 0;
    }
  }, [
    mode,
    selectedComponents,
    selectedComponent,
    selectedConnections,
    selectedConnection,
    canvasComponents,
    connections,
  ]);

  const handlePasteCanvasSelection = useCallback((targetCanvasPane = CANVAS_PANE_UPPER) => {
    if (mode !== 'design') return;
    const payload = canvasDesignClipboardRef.current;
    if (!payload) return;
    canvasPasteGenerationRef.current += 1;
    const gen = canvasPasteGenerationRef.current;
    const base = computePasteOffsetForPayload(payload, canvasBlockTypeScale);
    const materialized = materializeCanvasPaste(payload, {
      x: base.x * gen,
      y: base.y * gen,
    });
    if (!materialized) return;
    const pane =
      workspaceLayoutPreset === 'conf3' ? targetCanvasPane || CANVAS_PANE_UPPER : undefined;
    const pastedComponents = materialized.components.map((comp) =>
      pane ? { ...comp, canvasPane: pane } : comp,
    );
    setCanvasComponents((prev) => [...prev, ...pastedComponents]);
    setConnections((prev) => [...prev, ...materialized.connections]);
    setSelectedComponents(materialized.componentIds);
    setSelectedConnections(materialized.connectionIds);
    setSelectedComponent(pastedComponents[0] ?? null);
    setSelectedConnection(null);
  }, [mode, canvasBlockTypeScale, workspaceLayoutPreset]);

  const handleMarqueeCanvasSelect = useCallback(({ componentIds, connectionIds }) => {
    setSelectedComponents(componentIds || []);
    setSelectedConnections(connectionIds || []);
    setSelectedComponent(null);
    setSelectedConnection(null);
  }, []);

  // Update component properties
  const handleUpdateComponent = useCallback((componentId, updates) => {
    setCanvasComponents(prev =>
      prev.map(comp =>
        comp.id === componentId ? { ...comp, ...updates } : comp
      )
    );
    setSelectedComponent(prev =>
      prev?.id === componentId ? { ...prev, ...updates } : prev
    );
  }, []);

  const handleNudgeCanvasBlockTypeScale = useCallback((componentType, factor) => {
    if (componentType == null || !Number.isFinite(factor) || factor <= 0) return;
    setCanvasBlockTypeScale((prev) => {
      const cur = prev[componentType] ?? 1;
      let next = cur * factor;
      next = Math.round(next * 10000) / 10000;
      const clamped = Math.min(4, Math.max(0.25, next));
      if (Math.abs(clamped - 1) < 0.0005) {
        const { [componentType]: _removed, ...rest } = prev;
        return rest;
      }
      return { ...prev, [componentType]: clamped };
    });
  }, []);

  const deleteCanvasEntities = useCallback((componentIds, connectionIds = []) => {
    const idsToDelete = new Set(
      expandSelectionWithTieGroups(canvasComponents, componentIds || []),
    );
    const connIdsToDelete = new Set(connectionIds || []);

    if (idsToDelete.size === 0 && connIdsToDelete.size === 0) return;

    setCanvasComponents((prev) => {
      const remaining = prev.filter((comp) => !idsToDelete.has(comp.id));
      return scrubGasTurbineGroupReferencesAfterDelete(
        scrubTieGroupReferencesAfterDelete(remaining, idsToDelete),
        idsToDelete,
      );
    });
    setConnections((prev) =>
      prev.filter(
        (conn) =>
          !connIdsToDelete.has(conn.id) &&
          !idsToDelete.has(conn.from) &&
          !idsToDelete.has(conn.to),
      ),
    );
    setSelectedComponents((prev) => prev.filter((id) => !idsToDelete.has(id)));
    setSelectedConnections((prev) =>
      prev.filter((id) => !connIdsToDelete.has(id)),
    );
    if (selectedComponent?.id && idsToDelete.has(selectedComponent.id)) {
      setSelectedComponent(null);
    }
    if (
      selectedConnection?.id &&
      (connIdsToDelete.has(selectedConnection.id) ||
        idsToDelete.has(selectedConnection.from) ||
        idsToDelete.has(selectedConnection.to))
    ) {
      setSelectedConnection(null);
    }
  }, [canvasComponents, selectedComponent, selectedConnection]);

  const handleDeleteCanvasSelection = useCallback(() => {
    if (mode !== 'design') return;

    const componentIds =
      selectedComponents.length > 0
        ? selectedComponents
        : selectedComponent?.id
          ? [selectedComponent.id]
          : [];

    const connectionIds = [...selectedConnections];
    if (selectedConnection?.id && !connectionIds.includes(selectedConnection.id)) {
      connectionIds.push(selectedConnection.id);
    }

    deleteCanvasEntities(componentIds, connectionIds);
  }, [
    mode,
    selectedComponents,
    selectedComponent,
    selectedConnections,
    selectedConnection,
    deleteCanvasEntities,
  ]);

  const handleDeleteComponent = useCallback(
    (componentId) => {
      deleteCanvasEntities([componentId], []);
    },
    [deleteCanvasEntities],
  );

  // Add connection
  const handleAddConnection = useCallback((fromId, toId) => {
    const newConnection = {
      id: `conn-${Date.now()}`,
      from: fromId,
      to: toId,
      voltage: 0,
      type: 'AC',
      status: 'normal',
      style: { useAuto: true }
    };
    setConnections(prev => [...prev, newConnection]);
  }, []);

  const handleUpdateConnection = useCallback((connectionId, patch) => {
    const mergeStyle = (prev, stylePatch) => {
      if (stylePatch == null) return prev;
      const base = { ...(prev || {}) };
      const next = { ...base, ...stylePatch };
      if (stylePatch.shadow != null) {
        next.shadow = {
          blur: 4,
          offsetX: 2,
          offsetY: 2,
          opacity: 0.35,
          color: '#000000',
          ...(base.shadow || {}),
          ...stylePatch.shadow
        };
      }
      return next;
    };
    setConnections(prev => {
      const mapped = prev.map(c => {
        if (c.id !== connectionId) return c;
        const next = { ...c, ...patch };
        if (patch.style != null) {
          next.style = mergeStyle(c.style, patch.style);
        }
        return next;
      });
      return mapped;
    });
    setSelectedConnection(prev => {
      if (!prev || prev.id !== connectionId) return prev;
      const next = { ...prev, ...patch };
      if (patch.style != null) {
        next.style = mergeStyle(prev.style, patch.style);
      }
      return next;
    });
  }, []);

  // Delete connection
  const handleDeleteConnection = useCallback(
    (connectionId) => {
      deleteCanvasEntities([], [connectionId]);
    },
    [deleteCanvasEntities],
  );

  // ============================================================================
  // MULTI-SELECTION HANDLERS
  // ============================================================================
  
  /**
   * Toggle a component in multi-selection
   * @param {string} componentId - ID of component to toggle
   * @param {boolean} shiftKey - Whether Shift key is pressed
   */
  const handleMultiSelect = useCallback((componentId, shiftKey) => {
    if (!shiftKey) {
      setSelectedComponents([]);
      return;
    }

    setSelectedConnections([]);

    setSelectedComponents(prev => {
      if (prev.includes(componentId)) {
        return prev.filter(id => id !== componentId);
      } else {
        return [...prev, componentId];
      }
    });

    setSelectedComponent(null);
  }, []);

  const handleClearMultiSelection = useCallback(() => {
    setSelectedComponents([]);
  }, []);

  /**
   * Shift-selected schematic lines — cleared when changing component selection flows.
   */
  const handleClearConnectionMultiSelection = useCallback(() => {
    setSelectedConnections([]);
  }, []);

  const handleSelectConnection = useCallback((conn, mouseEventLike = {}) => {
    if (!conn?.id) {
      setSelectedConnection(null);
      setSelectedConnections([]);
      return;
    }
    if (mouseEventLike.shiftKey) {
      setSelectedComponent(null);
      setSelectedComponents([]);
      setSelectedConnection(null);
      setSelectedConnections((prev) =>
        prev.includes(conn.id) ? prev.filter((id) => id !== conn.id) : [...prev, conn.id],
      );
      return;
    }
    setSelectedConnections([]);
    setSelectedConnection(conn);
  }, []);
  
  /**
   * Check if a component is multi-selected
   * @param {string} componentId
   * @returns {boolean}
   */
  const isComponentMultiSelected = useCallback((componentId) => {
    return selectedComponents.includes(componentId);
  }, [selectedComponents]);

  // Toggle mode
  const handleToggleMode = () => {
    if (mode === 'design') {
      // Validate before entering simulation
      if (canvasComponents.length === 0) {
        alert('Add components to the canvas before starting simulation');
        return;
      }
      setMode('simulation');
    } else {
      setMode('design');
      setSimulationRunning(false);
    }
  };

  /** Effective loop start/end (seconds) from user t1/t2 clamped to loaded data. */
  const getPlaybackLoopBounds = useCallback(() => {
    return resolvePlaybackLoopBounds(
      playbackTimeRangeRef.current,
      playbackMinTimeRef.current,
      playbackMaxTimeRef.current,
    );
  }, []);

  // Wind charts hide the first 15 s. Publish locks the playback window so Play
  // draws those traces; do that lock here so Play does not need a Publish click.
  const applyWindPlaybackRangeBeforePlay = () => {
    const onWind = isWind02Design({
      name: currentConfigName,
      design_catalog_rel: designApiPath,
      csv_status: { design_catalog_rel: designApiPath },
    });
    if (!onWind || !openChartsRef.current?.length) return;
    const { range, charts } = applyPlaybackRangeToCharts(
      openChartsRef.current,
      playbackTimeRangeRef.current,
    );
    openChartsRef.current = charts;
    playbackTimeRangeRef.current = range;
    setPlaybackTimeRange(range);
    setOpenCharts(charts);
  };

  // Start simulation (plain play — wraps at playback t2)
  const handleStartSimulation = () => {
    if (simulationIntervalRef.current) {
      stopSimulationClock();
    }
    simulationLoopModeRef.current = false;
    setSimulationLoopMode(false);
    const start = () => {
      applyWindPlaybackRangeBeforePlay();
      const { loopStart, loopEnd } = getPlaybackLoopBounds();
      const loopStartTime = resolveEffectiveSimulationStart(
        openChartsRef.current,
        loopStart,
        loopEnd,
      );
      setSimulationRunning(true);
      setSimulationTime(loopStartTime);

      resetPlaybackVisualsRef.current();

      startSimulationClock();
      releaseIdeumSimulationBusyRef.current(true, false);
      postDevWallSimulationState(true, false);
      if (machineRoleRef.current?.isMaingear) {
        void broadcastClusterMessage({ type: 'simulation_state', running: true, loop: false }).catch((e) =>
          console.warn('cluster simulation_state broadcast', e),
        );
      }
    };

    /*
     * Ensemble lazy mode: metadata-only until Play — then fetch each member’s time column (small request)
     * so the shared playhead can align with loaded traces.
     */
    if (simulationMetadata?.isEnsemble) {
      void (async () => {
        try {
          await ensureEnsemblePlaybackPrimedRef.current?.();
          const members = simulationMetadata.memberSimulations || [];
          const ok =
            members.length > 0 &&
            members.every((id) => (ensembleMemberSimulationDataRef.current?.[id]?.length ?? 0) > 0);
          if (!ok) {
            alert(
              'Could not load ensemble time columns for playback.\n\nCheck the network connection and try Play again.',
            );
            return;
          }
          start();
        } catch (e) {
          console.warn('ensemble playback prime failed', e);
          alert(`Could not start ensemble playback:\n\n${e.message || e}`);
        }
      })();
      return;
    }

    start();
  };

  /** Loop play: global clock runs past data end; charts clone last t_loop seconds. */
  const handleStartSimulationWithLoop = () => {
    if (simulationIntervalRef.current) {
      stopSimulationClock();
    }
    simulationLoopModeRef.current = true;
    setSimulationLoopMode(true);
    const resolveBounds = (chart) =>
      resolveChartDataTimeBounds(chart, {
        simulationMetadata: simulationMetadataRef.current,
        simulationData: simulationDataRef.current,
        ensembleMemberSimulationData: ensembleMemberSimulationDataRef.current,
      });

    const start = () => {
      applyWindPlaybackRangeBeforePlay();
      loopChartPlaybackStateRef.current = {};
      const loopStartTime = resolveLoopPlaybackGlobalStart(
        openChartsRef.current,
        resolveBounds,
      );
      setSimulationRunning(true);
      setSimulationTime(loopStartTime);
      resetPlaybackVisualsRef.current();
      startSimulationClock();
      releaseIdeumSimulationBusyRef.current(true, true);
      postDevWallSimulationState(true, true);
      if (machineRoleRef.current?.isMaingear) {
        void broadcastClusterMessage({ type: 'simulation_state', running: true, loop: true }).catch((e) =>
          console.warn('cluster simulation_state broadcast', e),
        );
      }
    };

    if (simulationMetadata?.isEnsemble) {
      void (async () => {
        try {
          await ensureEnsemblePlaybackPrimedRef.current?.();
          const members = simulationMetadata.memberSimulations || [];
          const ok =
            members.length > 0 &&
            members.every((id) => (ensembleMemberSimulationDataRef.current?.[id]?.length ?? 0) > 0);
          if (!ok) {
            alert(
              'Could not load ensemble time columns for playback.\n\nCheck the network connection and try Play again.',
            );
            simulationLoopModeRef.current = false;
            setSimulationLoopMode(false);
            return;
          }
          start();
        } catch (e) {
          console.warn('ensemble playback prime failed', e);
          alert(`Could not start ensemble playback:\n\n${e.message || e}`);
          simulationLoopModeRef.current = false;
          setSimulationLoopMode(false);
        }
      })();
      return;
    }

    start();
  };

  const handleStartSimulationRef = useRef(handleStartSimulation);
  handleStartSimulationRef.current = handleStartSimulation;

  const handleStartSimulationWithLoopRef = useRef(handleStartSimulationWithLoop);
  handleStartSimulationWithLoopRef.current = handleStartSimulationWithLoop;

  // Stop simulation
  const handleStopSimulation = () => {
    simulationLoopModeRef.current = false;
    setSimulationLoopMode(false);
    loopChartPlaybackStateRef.current = {};
    setHdAeroChartEvents([]);
    setSimulationRunning(false);
    stopSimulationClock();
    releaseIdeumSimulationBusyRef.current(false, false);
    postDevWallSimulationState(false, false);
    if (machineRoleRef.current?.isMaingear) {
      void broadcastClusterMessage({ type: 'simulation_state', running: false, loop: false }).catch((e) =>
        console.warn('cluster simulation_state broadcast', e),
      );
    }
  };

  /** Clear simulation/ensemble state when switching designs (shared ensemble ids like `all`). */
  const resetSimulationStateForDesignLoad = () => {
    handleStopSimulation();
    setSimulationTime(0);
    simulationMetadataRef.current = null;
    setSimulationMetadata(null);
    simulationDesignPathRef.current = null;
    simulationRawRowsRef.current = null;
    simulationRawRowsSimIdRef.current = null;
    setSimulationData([]);
    setEnsembleMemberSimulationData(null);
    ensembleMemberSimulationDataRef.current = {};
    ensembleMemberDerivedBySimIdRef.current = {};
    ensembleMemberMetaCacheRef.current = {};
    ensembleLoadChainsRef.current = {};
    setEnsembleColumnGroups([]);
    setActiveNamedSimulationConfig(null);
    activeNamedSimulationConfigRef.current = null;
    setNamedSimulationConfigs([]);
    setLastNamedPresetForUi(null);
    setActiveQuickScenarioPlaying(null);
    setQuickScenarioDesignPrimedPreset(null);
    setSimulationLoadProgress(null);
    ensemblesHydratedForPathRef.current = null;
    pendingHdAeroInitRef.current = false;
    setOpenCharts([]);
    setChartStacks([]);
    setPerChartSampleStep({});
  };

  /*
   * Apply chart_panel blob from an ensemble entry (select or named-preset activate).
   */
  const applyEnsembleChartPanelCp = useCallback((cp, primaryMemberId) => {
    if (windPlotsHeldRef.current) {
      setChartStacks([]);
      setOpenCharts([]);
      setPerChartSampleStep({});
      return;
    }
    if (!cp || typeof cp !== 'object') {
      setChartStacks([]);
      setOpenCharts([]);
      setPerChartSampleStep({});
      return;
    }
    setChartStacks(Array.isArray(cp.chart_stacks) ? cp.chart_stacks : []);
    setGlobalSampleStep(normalizeSampleStep(cp.chart_sample_default));
    const panelMax = getChartPanelMaxHeightPx();
    if (cp.chart_panel_height != null && cp.chart_panel_height >= CHART_PANEL_MIN_HEIGHT) {
      setChartPanelHeight(Math.min(cp.chart_panel_height, panelMax));
    }
    if (cp.chart_panel_opacity != null) {
      setChartPanelOpacity(clampChartPanelOpacity(cp.chart_panel_opacity));
    } else {
      setChartPanelOpacity(CHART_PANEL_OPACITY_DEFAULT);
    }
    const wRaw = cp.chart_card_width;
    if (wRaw != null && Number.isFinite(Number(wRaw))) {
      setChartCardWidth(Math.min(4000, Math.max(200, Math.round(Number(wRaw)))));
    } else {
      setChartCardWidth(500);
    }
    if (cp.view_mode === 'designer' || cp.view_mode === 'customer') {
      setViewMode(cp.view_mode);
    }
    const savedSpeed = readSimulationSpeedFromConfig(cp);
    if (savedSpeed != null) {
      simulationSpeedRef.current = savedSpeed;
      setSimulationSpeed(savedSpeed);
    }
    const chartsToDisplay = cp.charts_to_display || [];
    const canvas = canvasComponentsRef.current;
    const { newCharts, initialPerChart } = buildOpenChartsFromChartsToDisplay(
      chartsToDisplay,
      canvas,
      (def) =>
        def.ensemble_sim_id ? `${def.ensemble_sim_id}.data.csv` : `${primaryMemberId}.data.csv`,
    );
    setOpenCharts(newCharts);
    setPerChartSampleStep(initialPerChart);
  }, []);

  /*
   * Purple ensemble tab: clear charts/clock, fetch metadata only for every member (headers + row counts).
   * Per-member CSV rows load lazily when you add charts, sparks, or press Play (time column priming).
   */
  const handleSelectEnsemble = useCallback(
    async (ensemble) => {
      if (!ensemble?.id || !designApiPath) return;
      logPerfNote('ensemble button → handleSelectEnsemble start', {
        ensembleId: ensemble.id,
        members: (ensemble.member_simulations || []).length,
      });
      stopSimulationClock();
      setSimulationRunning(false);
      setSimulationTime(0);
      setOpenCharts([]);
      setChartStacks([]);
      setPerChartSampleStep({});
      setActiveNamedSimulationConfig(null);
      activeNamedSimulationConfigRef.current = null;
      setLastNamedPresetForUi(null);
      simulationRawRowsRef.current = null;
      simulationRawRowsSimIdRef.current = null;
      setSelectedComponent(null);
      setSelectedConnection(null);
      setEnsembleMemberSimulationData(null);
      setSimulationData([]);

      const members = ensemble.member_simulations || [];
      if (!members.length) {
        alert('This ensemble has no member scenarios.');
        return;
      }

      const progressId = `__ensemble:${ensemble.id}`;
      const loadGen = ++simulationLoadGenRef.current;
      const isStale = () => simulationLoadGenRef.current !== loadGen;

      try {
        setSimulationLoadProgress({
          simulationId: progressId,
          percent: 8,
          status: 'Loading ensemble metadata…',
          loadSource: 'server',
        });

        const metas = await Promise.all(
          members.map((simId) => fetchSimulationMetadata(designApiPath, simId)),
        );
        if (isStale()) return;

        ensembleMemberDerivedBySimIdRef.current = Object.fromEntries(
          members.map((sid, i) => [sid, metas[i]?.sim_config?.derived_variables || []]),
        );

        // Cache each member's full metadata so handleRunSimulation can skip the redundant
        // re-fetch when the user clicks a scenario that was just an ensemble member.
        ensembleMemberMetaCacheRef.current = Object.fromEntries(
          members.map((sid, i) => [sid, metas[i]]),
        );

        const ensDerived = Array.isArray(ensemble.chart_panel?.derived_variables)
          ? ensemble.chart_panel.derived_variables
          : [];
        const columnsOrdered = [];
        for (let i = 0; i < members.length; i++) {
          const sid = members[i];
          for (const c of metas[i]?.columns || []) {
            columnsOrdered.push(qualifyEnsembleColumn(sid, c));
          }
        }
        const primarySid = members[0];
        for (const d of ensDerived) {
          const q = qualifyEnsembleColumn(primarySid, d.name);
          if (!columnsOrdered.includes(q)) columnsOrdered.push(q);
        }
        const groups = members.map((simId, i) => ({
          simId,
          columns: metas[i]?.columns || [],
        }));
        let formulaMeta = null;
        if (!members.includes('formula')) {
          try {
            formulaMeta = await fetchSimulationMetadata(designApiPath, 'formula');
            if (isStale()) return;
            if (formulaMeta?.columns?.length) {
              groups.push({ simId: 'formula', columns: formulaMeta.columns });
              for (const c of formulaMeta.columns) {
                const q = qualifyEnsembleColumn('formula', c);
                if (!columnsOrdered.includes(q)) columnsOrdered.push(q);
              }
            }
          } catch (e) {
            /* optional formula.data.csv; ignore */
          }
        }
        setEnsembleColumnGroups(groups);

        let maxRows = 0;
        for (const m of metas) {
          maxRows = Math.max(maxRows, m?.row_count ?? 0);
        }

        ensembleMemberSimulationDataRef.current = {};
        ensembleLoadChainsRef.current = {};
        setEnsembleMemberSimulationData({});

        const ensembleMetadata = {
          id: `__ensemble:${ensemble.id}`,
          displayName: ensemble.display_name || ensemble.id,
          description: '',
          rowCount: maxRows,
          timeRange: { min: 0, max: 0 },
          columns: columnsOrdered,
          derivedVariables: ensDerived,
          isEnsemble: true,
          ensembleId: ensemble.id,
          memberSimulations: [...members],
        };
        simulationMetadataRef.current = ensembleMetadata;
        setSimulationMetadata(ensembleMetadata);
        simulationDesignPathRef.current = designApiPath;

        const cp = ensemble.chart_panel;
        const primary = members[0];
        applyEnsembleChartPanelCp(cp, primary);
        await preloadEnsembleChartPanelColumnsRef.current?.(cp, primary);
        await prefetchConnectionReadoutColumnsRef.current?.();
        setNamedSimulationConfigs(ensemble.named_configuration_keys || []);

        setSimulationLoadProgress({
          simulationId: progressId,
          percent: 100,
          status: 'Ensemble ready (metadata)',
          loadSource: 'server',
        });
        logPerfNote('ensemble metadata ready (rows load on demand)', {
          ensembleId: ensemble.id,
          members: members.length,
          rowCount: maxRows,
        });
        setTimeout(() => {
          if (simulationLoadGenRef.current === loadGen) {
            setSimulationLoadProgress(null);
          }
        }, 400);
      } catch (e) {
        console.warn('handleSelectEnsemble failed', e);
        ensembleMemberDerivedBySimIdRef.current = {};
        ensembleMemberMetaCacheRef.current = {};
        setEnsembleColumnGroups([]);
        setEnsembleMemberSimulationData(null);
        setSimulationData([]);
        setSimulationLoadProgress(null);
        alert(`Could not load ensemble:\n\n${e.message || e}`);
      }
    },
    [designApiPath, applyEnsembleChartPanelCp],
  );

  const handleDeleteEnsemble = useCallback(
    async (ensemble) => {
      if (!ensemble?.id || !designApiPath) return;
      const label = ensemble.display_name || ensemble.id;
      if (
        !window.confirm(
          `Delete ensemble "${label}"?\n\nThis removes its entry from the design’s .ensemble.json file. Scenario files (.sim.json / .data.csv) are not deleted.`,
        )
      ) {
        return;
      }
      try {
        const r = await fetch(
          `${API_BASE_URL}/api/designs/${encodeURIComponent(designApiPath)}/ensembles/${encodeURIComponent(ensemble.id)}`,
          { method: 'DELETE' },
        );
        if (!r.ok) {
          const t = await r.text();
          throw new Error(t || r.statusText);
        }
        const listRes = await fetch(
          `${API_BASE_URL}/api/designs/${encodeURIComponent(designApiPath)}/ensembles`,
        );
        if (listRes.ok) {
          const data = await listRes.json();
          setDesignEnsembles(Array.isArray(data.ensembles) ? data.ensembles : []);
        }
        const wasActive =
          simulationMetadata?.isEnsemble &&
          simulationMetadata?.ensembleId === ensemble.id;
        if (wasActive) {
          stopSimulationClock();
          setSimulationRunning(false);
          setSimulationTime(0);
          setOpenCharts([]);
          setChartStacks([]);
          setPerChartSampleStep({});
          setActiveNamedSimulationConfig(null);
          setLastNamedPresetForUi(null);
          simulationRawRowsRef.current = null;
          simulationRawRowsSimIdRef.current = null;
          setSimulationMetadata(null);
          setSimulationData([]);
          setEnsembleColumnGroups([]);
          ensembleMemberDerivedBySimIdRef.current = {};
          ensembleMemberMetaCacheRef.current = {};
          ensembleMemberSimulationDataRef.current = {};
          setEnsembleMemberSimulationData(null);
          setSimulationLoadProgress(null);
        }
      } catch (e) {
        alert(`Could not delete ensemble:\n\n${e?.message || e}`);
      }
    },
    [designApiPath, simulationMetadata?.isEnsemble, simulationMetadata?.ensembleId],
  );

  /** Refetch ensemble definitions after create/edit in SimulationControls (writes {leaf}.ensemble.json). */
  const refreshDesignEnsembles = useCallback(async () => {
    if (!designApiPath || !csvStatus?.use_design_dir) return;
    try {
      const r = await fetch(
        `${API_BASE_URL}/api/designs/${encodeURIComponent(designApiPath)}/ensembles`,
      );
      if (!r.ok) return;
      const data = await r.json();
      setDesignEnsembles(Array.isArray(data.ensembles) ? data.ensembles : []);
    } catch {
      /* ignore */
    }
  }, [designApiPath, csvStatus?.use_design_dir]);

  // Simulation clock advancement — loops to CSV origin when playback reaches max time.
  const startSimulationClock = (speed) => {
    if (speed !== undefined) {
      simulationSpeedRef.current = speed;
    }

    if (simulationIntervalRef.current) {
      clearInterval(simulationIntervalRef.current);
    }

    simulationIntervalRef.current = setInterval(() => {
      setSimulationTime((prev) => {
        const spd = simulationSpeedRef.current;
        const dt = 0.1 * spd;
        const next = prev + dt;

        if (simulationLoopModeRef.current) {
          const effectiveStart = resolveLoopPlaybackGlobalStart(
            openChartsRef.current,
            (chart) =>
              resolveChartDataTimeBounds(chart, {
                simulationMetadata: simulationMetadataRef.current,
                simulationData: simulationDataRef.current,
                ensembleMemberSimulationData: ensembleMemberSimulationDataRef.current,
              }),
          );
          if (Number.isFinite(effectiveStart) && next < effectiveStart) {
            return effectiveStart;
          }
          return next;
        }

        const { loopStart, loopEnd } = getPlaybackLoopBounds();
        const effectiveStart = resolveEffectiveSimulationStart(
          openChartsRef.current,
          loopStart,
          loopEnd,
        );
        if (Number.isFinite(loopEnd) && loopEnd > effectiveStart && next >= loopEnd) {
          queueMicrotask(() => resetPlaybackVisualsRef.current());
          return effectiveStart;
        }
        if (Number.isFinite(effectiveStart) && next < effectiveStart) {
          return effectiveStart;
        }
        return next;
      });
    }, 100);
  };
  
  const stopSimulationClock = () => {
    if (simulationIntervalRef.current) {
      clearInterval(simulationIntervalRef.current);
      simulationIntervalRef.current = null;
    }
  };

  /** Stop playback, rewind to loop start (t1), reset canvas visuals, then press Play. */
  const restartSimulationPlaybackFromStart = async () => {
    stopSimulationClock();
    setSimulationRunning(false);

    const { loopStart, loopEnd } = getPlaybackLoopBounds();
    const loopStartTime = resolveEffectiveSimulationStart(
      openChartsRef.current,
      loopStart,
      loopEnd,
    );
    setSimulationTime(loopStartTime);
    resetPlaybackVisualsRef.current();

    await new Promise((resolve) => {
      requestAnimationFrame(() => {
        requestAnimationFrame(resolve);
      });
    });

    handleStartSimulationRef.current();
  };
  
  const restartSimulationPlaybackFromStartRef = useRef(restartSimulationPlaybackFromStart);
  restartSimulationPlaybackFromStartRef.current = restartSimulationPlaybackFromStart;

  // Update simulation speed
  const handleSetSimulationSpeed = (speed) => {
    setSimulationSpeed(speed);
    simulationSpeedRef.current = speed;
    if (simulationRunning) {
      startSimulationClock(speed);
    }
  };

  const handleSetSimulationSpeedRef = useRef(handleSetSimulationSpeed);
  handleSetSimulationSpeedRef.current = handleSetSimulationSpeed;

  const handleSetPlaybackTimeRange = useCallback((patch) => {
    setPlaybackTimeRange((prev) => {
      const next = normalizePlaybackTimeRange({ ...prev, ...patch });
      setSimulationTime((cur) => {
        const { loopStart, loopEnd } = resolvePlaybackLoopBounds(
          next,
          playbackMinTimeRef.current,
          playbackMaxTimeRef.current,
        );
        if (!Number.isFinite(cur)) return loopStart;
        if (cur < loopStart || cur > loopEnd) return loopStart;
        return cur;
      });
      return next;
    });
  }, []);
  
  // Clean up interval on unmount
  React.useEffect(() => {
    return () => {
      if (simulationIntervalRef.current) {
        clearInterval(simulationIntervalRef.current);
      }
    };
  }, []);

  // ========================================================================
  // FUNCTION: handleTripComponent
  // ========================================================================
  // This function makes a component "trip" or "fail" - like when a turbine
  // breaks down or goes offline.
  //
  // HOW IT WORKS (Step by step):
  // 1. Find the component with the matching ID
  // 2. Change its status from 'normal' to 'offline'
  // 3. Set its power output to 0 (because it's not working anymore)
  //
  // REACT CONCEPT - useCallback:
  // We wrap this function in useCallback() which tells React:
  // "Don't recreate this function every time the component re-renders,
  //  keep using the same function." This makes the app faster.
  //
  // REACT CONCEPT - setCanvasComponents:
  // This is a "state setter" function from useState(). When we call it,
  // React updates the state AND automatically re-renders the screen.
  //
  // REACT CONCEPT - Immutability:
  // We don't change the existing array directly (that would be mutation).
  // Instead, we create a NEW array with .map() where one component is changed.
  // This is how React knows something changed and needs to update the screen.
  const handleTripComponent = useCallback((componentId) => {
    // DEBUG: Log to console so we can see this function was called
    console.log('🔴 handleTripComponent called with ID:', componentId);
    
    // Update the canvasComponents state
    setCanvasComponents(prev => {
      // DEBUG: Log the current components before the change
      console.log('📋 Current components:', prev);
      
      // 'prev' is the current state (the old array of components)
      // We use .map() to create a new array with one component modified
      const updated = prev.map(comp => {
        // Check: Is this the component we want to trip?
        if (comp.id === componentId) {
          // DEBUG: Found the component we're tripping
          console.log('✅ Found component to trip:', comp.name, comp.id);
          
          return { 
            // YES - This is the one! Create a new object with changes
            ...comp,                          // Copy all existing properties
            status: 'offline',                // Change status to offline
            state: { 
              ...comp.state,                  // Copy existing state properties
              power: 0                        // Set power to zero (not producing)
            }
          };
        }
        return comp;  // NO - Not this one, keep it unchanged
      });
      
      // DEBUG: Log the updated components after the change
      console.log('📋 Updated components:', updated);
      
      return updated;
    });
  }, []); // Empty array means: never recreate this function

  // ========================================================================
  // FUNCTION: handleRestartComponent
  // ========================================================================
  // This function brings a component back online after it was tripped/failed.
  //
  // HOW IT WORKS (Step by step):
  // 1. Find the component with the matching ID
  // 2. Change its status from 'offline' back to 'normal'
  // 3. Restore its power output (for generators, use their rating)
  //
  // This is essentially the OPPOSITE of handleTripComponent.
  //
  // REACT CONCEPT - Same patterns as handleTripComponent:
  // - useCallback for performance
  // - Immutability (create new array with .map())
  // - State setter triggers re-render
  const handleRestartComponent = useCallback((componentId) => {
    // DEBUG: Log to console so we can see this function was called
    console.log('🟢 handleRestartComponent called with ID:', componentId);
    
    // Update the canvasComponents state
    setCanvasComponents(prev => {
      // DEBUG: Log the current components before the change
      console.log('📋 Current components:', prev);
      
      const updated = prev.map(comp => {
        // Check: Is this the component we want to restart?
        if (comp.id === componentId) {
          // DEBUG: Found the component we're restarting
          console.log('✅ Found component to restart:', comp.name, comp.id);
          
          // For generators/turbines, restore power to their rating
          // For other components, just set to 0 (they don't generate power)
          const restoredPower = comp.rating && comp.type.includes('turbine') 
            ? comp.rating 
            : 0;
          
          return { 
            ...comp,                          // Copy all existing properties
            status: 'normal',                 // Change status back to normal
            state: { 
              ...comp.state,                  // Copy existing state properties
              power: restoredPower            // Restore power output
            }
          };
        }
        return comp;  // Not this one, keep unchanged
      });
      
      // DEBUG: Log the updated components after the change
      console.log('📋 Updated components:', updated);
      
      return updated;
    });
  }, []);

  // ========================================================================
  // FUNCTION: handleOpenBreaker
  // ========================================================================
  // This opens a breaker, which disconnects the electrical circuit.
  // Think of it like flipping a light switch to OFF - no power flows through.
  //
  // This is a NORMAL operation (not a failure), so we use status 'open'
  // instead of 'offline'. Operators manually open breakers to isolate
  // sections of the power system for maintenance or reconfiguration.
  const handleOpenBreaker = useCallback((componentId) => {
    console.log('🟠 handleOpenBreaker called with ID:', componentId);
    
    setCanvasComponents(prev => {
      const updated = prev.map(comp => {
        if (comp.id === componentId) {
          console.log('✅ Opening breaker:', comp.name, comp.id);
          return { 
            ...comp,
            status: 'open',              // Status: open (manually opened)
            state: { 
              ...comp.state,
              current: 0                 // No current flows through open breaker
            }
          };
        }
        return comp;
      });
      return updated;
    });
  }, []);

  // ========================================================================
  // FUNCTION: handleCloseBreaker
  // ========================================================================
  // This closes a breaker, which reconnects the electrical circuit.
  // Think of it like flipping a light switch to ON - power can flow through.
  //
  // This restores normal operation after a breaker was manually opened.
  const handleCloseBreaker = useCallback((componentId) => {
    console.log('🟢 handleCloseBreaker called with ID:', componentId);
    
    setCanvasComponents(prev => {
      const updated = prev.map(comp => {
        if (comp.id === componentId) {
          console.log('✅ Closing breaker:', comp.name, comp.id);
          return { 
            ...comp,
            status: 'normal',            // Status: normal (closed and operational)
            state: { 
              ...comp.state,
              // Current will be determined by power flow calculation later
            }
          };
        }
        return comp;
      });
      return updated;
    });
  }, []);

  // ========================================================================
  // FUNCTION: handleTripBreaker
  // ========================================================================
  // This trips a breaker due to a protection fault (overcurrent, short circuit, etc.)
  // This is DIFFERENT from manually opening - it's an automatic safety response.
  //
  // When a breaker trips, it's like a circuit breaker in your home tripping
  // due to overload. It needs to be reset/closed before it can work again.
  const handleTripBreaker = useCallback((componentId) => {
    console.log('🔴 handleTripBreaker called with ID:', componentId);
    
    setCanvasComponents(prev => {
      const updated = prev.map(comp => {
        if (comp.id === componentId) {
          console.log('✅ Tripping breaker:', comp.name, comp.id);
          return { 
            ...comp,
            status: 'tripped',           // Status: tripped (fault condition)
            state: { 
              ...comp.state,
              current: 0                 // No current flows through tripped breaker
            }
          };
        }
        return comp;
      });
      return updated;
    });
  }, []);

  // ========================================================================
  // QUICK SCENARIO WRAPPER FUNCTIONS
  // ========================================================================
  // These functions wrap the scenario module functions, providing them
  // with the current canvas state and handler functions they need.
  // 
  // ARCHITECTURE NOTE:
  // The actual scenario logic lives in ./scenarios/quickScenarios.js
  // These wrapper functions just connect the scenarios to our App state.
  // This keeps the code organized and modular!
  // ========================================================================

  const handleTripRandomTurbine = useCallback(() => {
    const result = Scenarios.tripRandomTurbine(canvasComponents, {
      handleTripComponent
    });
    
    if (result.success && result.selectedComponent) {
      setSelectedComponent(result.selectedComponent);
    } else if (!result.success) {
      alert(result.message);
    }
  }, [canvasComponents, handleTripComponent]);

  const handleTripAllTurbines = useCallback(() => {
    const result = Scenarios.tripAllTurbines(canvasComponents, {
      handleTripComponent
    });
    
    if (!result.success) {
      alert(result.message);
    }
  }, [canvasComponents, handleTripComponent]);

  const handleGridLoss = useCallback(() => {
    const result = Scenarios.gridLoss(canvasComponents, {
      handleTripComponent
    });
    
    if (!result.success) {
      alert(result.message);
    }
  }, [canvasComponents, handleTripComponent]);

  const handleOpenAllBreakers = useCallback(() => {
    const result = Scenarios.openAllBreakers(canvasComponents, {
      handleOpenBreaker
    });
    
    if (!result.success) {
      alert(result.message);
    }
  }, [canvasComponents, handleOpenBreaker]);

  // ========================================================================
  // FUNCTION: handleResetSystem
  // ========================================================================
  // This function resets the entire simulation back to the initial state.
  // All components are returned to 'normal' status, clearing any failures,
  // trips, or manual operations.
  //
  // WHAT IT DOES:
  // 1. Loops through every component on the canvas
  // 2. Changes status to 'normal' (operational)
  // 3. Restores default power outputs for generators
  // 4. Essentially a "start over" button
  //
  // USE CASE:
  // After running several failure scenarios, you want to return to a
  // clean slate without having to manually restart each component.
  const handleResetSystem = useCallback(() => {
    console.log('🔄 Reset System triggered');
    
    // Count how many components are currently not normal
    const abnormalComponents = canvasComponents.filter(comp => 
      comp.status !== 'normal'
    );
    
    if (abnormalComponents.length === 0) {
      console.log('✅ System already in normal state');
      alert('System is already in normal state - nothing to reset!');
      return;
    }
    
    // Ask for confirmation before resetting
    const confirmed = window.confirm(
      `Reset ${abnormalComponents.length} component(s) back to normal state?\n\n` +
      'This will clear all failures, trips, and open breakers.'
    );
    
    if (!confirmed) {
      console.log('❌ Reset cancelled by user');
      return;
    }
    
    console.log(`🔄 Resetting ${abnormalComponents.length} components to normal`);
    
    // Reset all components to normal state
    setCanvasComponents(prev => 
      prev.map(comp => {
        // Only change components that aren't already normal
        if (comp.status !== 'normal') {
          console.log('  ↻ Resetting:', comp.name, comp.id, 'from', comp.status, 'to normal');
          
          // For generators/turbines, restore power to their rating
          const restoredPower = comp.rating && comp.type.includes('turbine') 
            ? comp.rating 
            : 0;
          
          return {
            ...comp,
            status: 'normal',
            state: {
              ...comp.state,
              power: restoredPower
            }
          };
        }
        return comp;
      })
    );
    
    console.log('✅ System reset complete');
  }, [canvasComponents]);

  /**
   * Handle simulation scenario button click
   * This will be expanded in later steps to:
   * 1. Clear existing charts
   * 2. Load charts for this simulation (from JSON config)
   * 3. Filter CSV data to only this simulation
   * 4. Start playback
   */
  /**
   * @param {string} simulationId
   * @param {{ presetResult?: object, cachePresetName?: string } | undefined} options
   *        presetResult — full API-shaped payload (used by deep links when a preset slot is already in IndexedDB).
   *        cachePresetName — after a successful load, duplicate `result` under design::sim#preset for future links.
   */
  const handleRunSimulation = async (simulationId, options = {}) => {
    const perfT0 = performance.now();
    const perfMark = (label, extra = undefined) => {
      const ms = (performance.now() - perfT0).toFixed(1);
      if (extra !== undefined) {
        console.log(`[DCS:perf] handleRunSimulation +${ms}ms`, label, extra);
      } else {
        console.log(`[DCS:perf] handleRunSimulation +${ms}ms`, label);
      }
    };
    console.log('🎬 Run simulation clicked:', simulationId);
    console.log('📊 Current configuration:', currentConfigName);
    console.log('📊 CSV status:', csvStatus);
    dcsSimDbg('handleRunSimulation ▶ start', {
      simulationId,
      optionsKeys: options ? Object.keys(options) : [],
      options,
      currentConfigName,
      designApiPath,
      canvasLen_state: canvasComponents.length,
      canvasLen_ref: canvasComponentsRef.current.length,
      canvasIds_sample: canvasComponentsRef.current.slice(0, 8).map((c) => c.id),
      availableSimulationsCount: availableSimulations.length,
      loadGen: simulationLoadGenRef.current,
    });

    if (!currentConfigName) {
      alert('⚠️ No configuration loaded. Please load a design first.');
      return;
    }
    
    if (!availableSimulations.includes(simulationId)) {
      alert(`⚠️ Simulation "${simulationId}" not found.`);
      return;
    }
    
    if (!csvStatus?.use_design_dir) {
      alert('⚠️ No design directory for this configuration.');
      return;
    }
    if (!designApiPath) {
      alert('⚠️ Design path not available. Try reloading the configuration.');
      return;
    }

    perfMark('passed guards, showing progress bar', {
      simulationId,
      optionsKeys: Object.keys(options || {}),
    });

    // --- Scenario load progress (linear bar in Simulation Controls) -----------------------------
    // From here until the fetch completes, the user sees “Loading data” plus a moving %.
    // loadGen ties all async steps to this click so overlapping runs cannot corrupt the bar.
    const loadGen = ++simulationLoadGenRef.current;
    const isStale = () => simulationLoadGenRef.current !== loadGen;
    const setLoad = (patch) => {
      if (isStale()) return;
      setSimulationLoadProgress((prev) => (prev ? { ...prev, ...patch } : prev));
    };
    const stopFakeProgress = () => {
      if (simulationLoadFakeIntervalRef.current != null) {
        clearInterval(simulationLoadFakeIntervalRef.current);
        simulationLoadFakeIntervalRef.current = null;
      }
    };

    setSimulationLoadProgress({
      simulationId,
      percent: 4,
      status: 'Checking for saved copy in this browser…',
      loadSource: 'pending',
    });

    console.log('🧹 Clearing existing charts...');
    /*
     * Leaving ensemble mode: user chose a real scenario tab, so discard the grouped column snapshot used
     * only for the ensemble variables pane. The next successful load will be a normal simulation again.
     */
    setEnsembleColumnGroups([]);
    setEnsembleMemberSimulationData(null);
    // Switching to a different scenario’s CSV clears which preset button should look “active”; same scenario reload (e.g. activate preset) keeps the highlight until we replace it.
    if (simulationMetadata?.id !== simulationId) {
      setActiveNamedSimulationConfig(null);
      setLastNamedPresetForUi(null);
      simulationRawRowsRef.current = null;
      simulationRawRowsSimIdRef.current = null;
    }
    setOpenCharts([]);
    setSelectedComponent(null);
    setSelectedConnection(null);
    stopSimulationClock();
    setSimulationRunning(false);
    setSimulationTime(0);

    stopFakeProgress();

    try {
      lazyColumnNeedRef.current = null;
      let filteredRows;
      let scenarioConfig;
      let csvNameForCharts;
      let result;

      const presetResult = options.presetResult;
      const canUsePresetFull =
        presetResult &&
        Array.isArray(presetResult.data) &&
        presetResult.data.length > 0;

      if (useLazySimulationData && !canUsePresetFull) {
        dcsSimDbg('handleRunSimulation ◆ data source = LAZY (metadata + column subset)', {
          simulationId,
        });

        // Check if we have a fresh metadata response cached from the ensemble load.
        // This avoids a redundant round-trip when the user clicks an ensemble member scenario.
        const cachedMeta = ensembleMemberMetaCacheRef.current?.[simulationId];
        if (!cachedMeta) {
          setLoad({
            percent: 8,
            status: 'Loading simulation metadata…',
            loadSource: 'server',
          });
          simulationLoadFakeIntervalRef.current = setInterval(() => {
            setSimulationLoadProgress((prev) => {
              if (!prev || prev.simulationId !== simulationId || isStale()) return prev;
              if (prev.loadSource !== 'server') return prev;
              if (prev.percent >= 78) return prev;
              return { ...prev, percent: Math.min(78, prev.percent + 1.4) };
            });
          }, 90);
        } else {
          setLoad({
            percent: 40,
            status: 'Loading column data…',
            loadSource: 'server',
          });
        }

        const meta = cachedMeta ?? await fetchSimulationMetadata(designApiPath, simulationId);
        // Once we consume the cached metadata, evict it so a forced reload gets a fresh copy.
        if (cachedMeta) {
          delete ensembleMemberMetaCacheRef.current[simulationId];
        }
        perfMark('lazy metadata received', {
          columns: meta?.columns?.length,
          rows: meta?.row_count,
          fromCache: !!cachedMeta,
        });
        if (isStale()) {
          stopFakeProgress();
          return;
        }

        const rowCount = meta.row_count ?? 0;
        if (rowCount === 0) {
          stopFakeProgress();
          setSimulationLoadProgress(null);
          alert(`⚠️ No data found for simulation "${simulationId}".`);
          return;
        }

        const csvCols = meta.columns || [];
        const scenarioEarly = meta.sim_config || {};
        const timeCol = pickTimeColumn(csvCols);
        const chartCols = collectColumnsFromChartsToDisplay(
          scenarioEarly.charts_to_display || [],
        );
        const derivedDeps = columnsNeededForDerived(
          scenarioEarly.derived_variables || [],
          csvCols,
        );
        const need = [...new Set([timeCol, ...chartCols, ...derivedDeps].filter(Boolean))];
        lazyColumnNeedRef.current = need;

        stopFakeProgress();
        setLoad({ percent: 48, status: 'Loading column data…', loadSource: 'server' });
        simulationLoadFakeIntervalRef.current = setInterval(() => {
          setSimulationLoadProgress((prev) => {
            if (!prev || prev.simulationId !== simulationId || isStale()) return prev;
            if (prev.loadSource !== 'server') return prev;
            if (prev.percent >= 82) return prev;
            return { ...prev, percent: Math.min(82, prev.percent + 2) };
          });
        }, 90);

        const dataPayload = await fetchSimulationDataSubset(
          designApiPath,
          simulationId,
          need,
          { offset: 0, limit: SIMULATION_LAZY_PAGE_SIZE },
        );
        perfMark('lazy column data received', { rows: dataPayload?.data?.length });
        if (isStale()) {
          stopFakeProgress();
          return;
        }
        stopFakeProgress();

        const subsetRows = dataPayload.data || [];
        if (!subsetRows.length) {
          setSimulationLoadProgress(null);
          alert(`⚠️ No data rows returned for simulation "${simulationId}".`);
          return;
        }

        result = {
          design_name: meta.design_name,
          sim_name: meta.sim_name,
          sim_config: meta.sim_config,
          data: subsetRows,
          row_count: subsetRows.length,
          named_configuration_keys: meta.named_configuration_keys || [],
          /** Full CSV header order for the columns pane; row objects only hold a subset until lazy fetch. */
          csv_columns: Array.isArray(meta.columns) ? meta.columns : [],
          row_count_total: meta.row_count,
          time_column_min: meta.time_column_min,
          time_column_max: meta.time_column_max,
        };

        if (SIMULATION_LAZY_ALSO_CACHE_FULL_PAYLOAD && !isStale()) {
          const fullUrl = `${API_BASE_URL}/api/designs/${encodeURIComponent(designApiPath)}/simulations/${encodeURIComponent(simulationId)}`;
          fetch(fullUrl)
            .then((r) => (r.ok ? r.json() : null))
            .then((payload) => {
              if (payload && designApiPath && simulationId) {
                setCachedSimulationPayload(designApiPath, simulationId, payload, null).catch(
                  () => {},
                );
              }
            })
            .catch(() => {});
        }
        perfMark('lazy path assembled result', { dataRows: result.data?.length });
      } else if (canUsePresetFull) {
        dcsSimDbg('handleRunSimulation ◆ data source = presetResult (IndexedDB preset slot)', {
          dataRows: presetResult.data.length,
          hasSimConfig: !!presetResult.sim_config,
          chartsToDisplayPreset: presetResult.sim_config?.charts_to_display?.length ?? 0,
        });
        stopFakeProgress();
        setLoad({
          percent: 35,
          status: 'Loading data from cache…',
          loadSource: 'cache',
        });
        result = presetResult;
        perfMark('using presetResult (IndexedDB)', { rows: presetResult.data?.length });
      } else {
        const defaultKey = simulationPayloadStoreKey(designApiPath, simulationId, null);
        const cached = await getCachedSimulationPayload(designApiPath, simulationId, null);
        perfMark('IndexedDB default slot read complete', {
          hit: !!(cached?.data?.length),
          rows: cached?.data?.length ?? 0,
        });
        if (isStale()) {
          stopFakeProgress();
          dcsSimDbg('handleRunSimulation ✖ stale after default IDB read', { simulationId });
          return;
        }

        if (cached && Array.isArray(cached.data) && cached.data.length > 0) {
          dcsSimDbg('handleRunSimulation ◆ data source = default IDB cache', {
            key: defaultKey,
            dataRows: cached.data.length,
            chartsToDisplayCached: cached.sim_config?.charts_to_display?.length ?? 0,
          });
          stopFakeProgress();
          setLoad({
            percent: 35,
            status: 'Loading data from cache…',
            loadSource: 'cache',
          });
          result = cached;
          perfMark('using default IDB cache');
        } else {
          dcsSimDbg('handleRunSimulation ◆ data source = SERVER (no default cache hit)', {
            keyChecked: defaultKey,
            cachedWasNull: cached == null,
            cachedDataLen: cached?.data?.length ?? 0,
            fetchUrl: `${API_BASE_URL}/api/designs/${encodeURIComponent(designApiPath)}/simulations/${encodeURIComponent(simulationId)}`,
          });
          setLoad({
            percent: 8,
            status: 'Loading data from server…',
            loadSource: 'server',
          });
          // Creep the bar while we wait on the network (server loads only).
          simulationLoadFakeIntervalRef.current = setInterval(() => {
            setSimulationLoadProgress((prev) => {
              if (!prev || prev.simulationId !== simulationId || isStale()) return prev;
              if (prev.loadSource !== 'server') return prev;
              if (prev.percent >= 82) return prev;
              return { ...prev, percent: Math.min(82, prev.percent + 1.4) };
            });
          }, 90);

          const response = await fetch(
            `${API_BASE_URL}/api/designs/${encodeURIComponent(designApiPath)}/simulations/${encodeURIComponent(simulationId)}`
          );
          perfMark('GET simulation HTTP response received', { ok: response.ok, status: response.status });
          if (isStale()) {
            stopFakeProgress();
            return;
          }
          stopFakeProgress();
          setLoad({ percent: 62, status: 'Downloading simulation data…' });

          if (!response.ok) throw new Error(`Failed to load simulation: ${response.statusText}`);
          setLoad({ percent: 74, status: 'Reading response…' });
          result = await response.json();
          perfMark('response.json() parsed', { dataRows: result?.data?.length });
          if (isStale()) {
            stopFakeProgress();
            return;
          }
          try {
            if (SIMULATION_CACHE_FULL_PAYLOAD) {
              await setCachedSimulationPayload(designApiPath, simulationId, result, null);
            }
          } catch (_) {
            /* ignore IDB write errors */
          }
        }
      }

      filteredRows = result.data || [];
      scenarioConfig = result.sim_config || {};
      csvNameForCharts = `${simulationId}.data.csv`;

      const chartsToDisplay = scenarioConfig.charts_to_display || [];
      dcsSimDbg('handleRunSimulation ◈ after result parse', {
        filteredRows: filteredRows.length,
        chartsToDisplayCount: chartsToDisplay.length,
        chartStacksCount: (scenarioConfig.chart_stacks || []).length,
        chartDefSample: chartsToDisplay.slice(0, 3),
        canvasRefLen: canvasComponentsRef.current.length,
        canvasRefIds: canvasComponentsRef.current.slice(0, 12).map((c) => c.id),
      });

      if (!filteredRows || filteredRows.length === 0) {
        stopFakeProgress();
        setSimulationLoadProgress(null);
        alert(`⚠️ No data found for simulation "${simulationId}".`);
        return;
      }

      simulationRawRowsRef.current = filteredRows;
      simulationRawRowsSimIdRef.current = simulationId;

      setLoad({ percent: 82, status: 'Processing rows…' });
      const derivedVariables = scenarioConfig.derived_variables || [];
      perfMark('before augmentRowsWithDerived', {
        rows: filteredRows.length,
        derivedVars: derivedVariables.length,
      });
      const augmentedRows = augmentRowsWithDerived(filteredRows, derivedVariables);
      perfMark('after augmentRowsWithDerived', { rows: augmentedRows.length });
      if (isStale()) {
        stopFakeProgress();
        return;
      }
      setLoad({ percent: 90, status: 'Applying chart layout…' });

      // Do not change designer/customer toggle when switching green tabs — that comes from each
      // scenario’s .sim.json current_configuration and surprises users. View mode stays as-is until
      // they use the header toggle (still persisted per scenario when they toggle).
      const cc = scenarioConfig.current_configuration;
      const savedSpeed = readSimulationSpeedFromConfig(scenarioConfig);
      if (savedSpeed != null) {
        simulationSpeedRef.current = savedSpeed;
      }

      const timeFromRowKeys = (r) => {
        if (!r || typeof r !== 'object') return NaN;
        const tc = pickTimeColumn(Object.keys(r));
        return tc != null ? Number(r[tc]) : NaN;
      };
      const timeValues = augmentedRows.map((r) => timeFromRowKeys(r));
      const rowTimeBounds = arrayFiniteMinMax(timeValues);
      const tMetaMin = result?.time_column_min;
      const tMetaMax = result?.time_column_max;
      const tMin =
        Number.isFinite(tMetaMin) && Number.isFinite(tMetaMax) ? tMetaMin : rowTimeBounds.min;
      const tMax =
        Number.isFinite(tMetaMin) && Number.isFinite(tMetaMax) ? tMetaMax : rowTimeBounds.max;
      const row0Keys = Object.keys(augmentedRows[0] || {});
      let columnsForUi;
      if (Array.isArray(result.csv_columns) && result.csv_columns.length > 0) {
        columnsForUi = [...result.csv_columns];
        const colSet = new Set(columnsForUi);
        for (const { name } of derivedVariables || []) {
          if (name && !colSet.has(name)) {
            columnsForUi.push(name);
            colSet.add(name);
          }
        }
      } else {
        columnsForUi = row0Keys;
      }
      const fullRowCount =
        result?.row_count_total != null ? result.row_count_total : augmentedRows.length;
      const simulationMetadata = {
        id: simulationId,
        displayName: scenarioConfig.display_name || simConfig?.simulations?.[simulationId]?.display_name || simulationId,
        description: scenarioConfig.description || '',
        rowCount: fullRowCount,
        ...(useLazySimulationData &&
          fullRowCount > augmentedRows.length && { loadedRowCount: augmentedRows.length }),
        timeRange: { min: tMin, max: tMax },
        columns: columnsForUi,
        derivedVariables,
      };

      simulationDesignPathRef.current = designApiPath;

      startTransition(() => {
        if (savedSpeed != null) {
          setSimulationSpeed(savedSpeed);
        }
        setSimulationData(augmentedRows);
        setSimulationMetadata(simulationMetadata);

        setSimConfig(prev => {
          const sims = prev?.simulations ? { ...prev.simulations } : {};
          const existing = sims[simulationId] || {};
          sims[simulationId] = {
            ...existing,
            display_name: scenarioConfig.display_name ?? existing.display_name,
            description: scenarioConfig.description ?? existing.description,
            has_data: true,
            event_markers: scenarioConfig.event_markers
          };
          return { simulations: sims };
        });

        setChartStacks(scenarioConfig.chart_stacks || []);
        setGlobalSampleStep(
          normalizeSampleStep(scenarioConfig.chart_sample_default ?? cc?.chart_sample_default),
        );
        const panelMax = getChartPanelMaxHeightPx();
        if (
          scenarioConfig.chart_panel_height != null &&
          scenarioConfig.chart_panel_height >= CHART_PANEL_MIN_HEIGHT
        ) {
          setChartPanelHeight(Math.min(scenarioConfig.chart_panel_height, panelMax));
        }
        if (scenarioConfig.chart_panel_opacity != null) {
          setChartPanelOpacity(clampChartPanelOpacity(scenarioConfig.chart_panel_opacity));
        } else {
          setChartPanelOpacity(CHART_PANEL_OPACITY_DEFAULT);
        }
        {
          const wRaw = scenarioConfig.chart_card_width ?? cc?.chart_card_width;
          if (wRaw != null && Number.isFinite(Number(wRaw))) {
            setChartCardWidth(Math.min(4000, Math.max(200, Math.round(Number(wRaw)))));
          } else {
            setChartCardWidth(500);
          }
        }
        const initialPerChart = {};
        let nextOpenCharts = [];
        if (chartsToDisplay.length > 0) {
          const { newCharts, initialPerChart: ipc } = buildOpenChartsFromChartsToDisplay(
            chartsToDisplay,
            canvasComponentsRef.current,
            () => csvNameForCharts,
          );
          nextOpenCharts = newCharts;
          Object.assign(initialPerChart, ipc);
          dcsSimDbg('handleRunSimulation ◈ openCharts build', {
            requestedCharts: chartsToDisplay.length,
            builtCharts: newCharts.length,
            dropped: chartsToDisplay.length - newCharts.length,
          });
          if (chartsToDisplay.length > 0 && newCharts.length === 0) {
            dcsSimDbg('handleRunSimulation ⚠⚠ ALL charts dropped — check component_id vs canvas ids', {
              chartComponentIds: chartsToDisplay.map((d) => d.component_id).filter(Boolean),
              canvasIds: canvasComponentsRef.current.map((c) => c.id),
            });
          }
          setOpenCharts(newCharts);
          setPerChartSampleStep(initialPerChart);
        } else {
          dcsSimDbg('handleRunSimulation ◈ no charts_to_display in sim_config — chart panel stays empty', {
            simKeys: Object.keys(scenarioConfig),
          });
          setChartStacks([]);
          setPerChartSampleStep({});
        }

        const { loopStart, loopEnd } = resolvePlaybackLoopBounds(
          playbackTimeRangeRef.current,
          tMin,
          tMax,
        );
        const initialTime = nextOpenCharts.length
          ? resolveEffectiveSimulationStart(nextOpenCharts, loopStart, loopEnd)
          : (Number.isFinite(tMin) ? tMin : 0);
        setSimulationTime(initialTime);

        setNamedSimulationConfigs(result.named_configuration_keys || []);
      });

      if (isStale()) {
        stopFakeProgress();
        return;
      }
      stopFakeProgress();
      const cachePresetName = options.cachePresetName;
      if (cachePresetName && result && !useLazySimulationData && SIMULATION_CACHE_FULL_PAYLOAD) {
        try {
          await setCachedSimulationPayload(designApiPath, simulationId, result, cachePresetName);
        } catch (_) {
          /* ignore IDB write errors */
        }
      }
      try {
        if (csvStatus?.use_design_dir && designApiPath) {
          localStorage.setItem(
            lastScenarioSessionStorageKey(designApiPath),
            JSON.stringify({
              simId: simulationId,
              namedConfig: activeNamedSimulationConfigRef.current || null,
            }),
          );
        }
      } catch (_) {
        /* ignore quota / private mode */
      }
      setLoad({ percent: 100, status: 'Complete' });
      perfMark('✓ complete (progress bar will hide in 450ms)', {
        simulationId,
        charts: chartsToDisplay.length,
        totalMs: Math.round(performance.now() - perfT0),
      });
      dcsSimDbg('handleRunSimulation ✓ complete', {
        simulationId,
        chartsToDisplayFromConfig: chartsToDisplay.length,
        cachePresetWritten: !!options.cachePresetName,
        cachePresetName: options.cachePresetName ?? null,
      });
      // Brief moment at 100% so the user sees completion; then hide the meter entirely.
      setTimeout(() => {
        if (simulationLoadGenRef.current === loadGen) {
          setSimulationLoadProgress(null);
        }
      }, 450);
    } catch (error) {
      stopFakeProgress();
      if (simulationLoadGenRef.current === loadGen) {
        setSimulationLoadProgress(null);
      }
      console.log('[DCS:perf] handleRunSimulation FAILED', {
        ms: Math.round(performance.now() - perfT0),
        message: error?.message,
      });
      console.error('❌ Error loading simulation:', error);
      dcsSimDbg('handleRunSimulation ✖ ERROR', { message: error?.message, stack: error?.stack });
      alert(`❌ Failed to load simulation:\n\n${error.message}`);
    }
  };

  /**
   * Apply activate-preset API response in-place: same CSV rows (from simulationRawRowsRef), new sim_config.
   * Avoids setOpenCharts([]) + full reload so the chart panel stays mounted and updates smoothly.
   * @returns {Promise<boolean>} true if applied, false if raw rows are missing (caller should full load).
   */
  const applyActivatedNamedPresetInPlace = useCallback(async (simulationId, activated) => {
    const t0 = performance.now();
    const scenarioConfig = activated.sim_config || {};
    const raw = simulationRawRowsRef.current;
    const rawFor = simulationRawRowsSimIdRef.current;
    if (!raw?.length || rawFor !== simulationId) {
      console.log('[DCS:perf] applyActivatedNamedPresetInPlace ⏭ skip', {
        ms: Math.round(performance.now() - t0),
        rawLen: raw?.length ?? 0,
        rawFor,
        simulationId,
      });
      return false;
    }

    const derivedVariables = scenarioConfig.derived_variables || [];
    console.log('[DCS:perf] applyActivatedNamedPresetInPlace ▶ augmentRows', {
      rows: raw.length,
      derivedVars: derivedVariables.length,
    });
    const augmentedRows = augmentRowsWithDerived(raw, derivedVariables);
    console.log('[DCS:perf] applyActivatedNamedPresetInPlace after augmentRows', {
      augmentMs: Math.round(performance.now() - t0),
      outRows: augmentedRows.length,
    });

    const cc = scenarioConfig.current_configuration;
    const savedSpeed = readSimulationSpeedFromConfig(scenarioConfig);
    if (savedSpeed != null) {
      simulationSpeedRef.current = savedSpeed;
    }

    const timeValues = augmentedRows.map((r) => Number(r['Time (s)'] ?? r.time_sec) ?? 0);
    const { min: tMin, max: tMax } = arrayFiniteMinMax(timeValues);
    startTransition(() => {
      if (savedSpeed != null) {
        setSimulationSpeed(savedSpeed);
      }
      setSimulationData(augmentedRows);
      setSimulationMetadata((prev) => {
        const row0Keys = Object.keys(augmentedRows[0] || {});
        const base =
          useLazySimulationData && Array.isArray(prev?.columns) && prev.columns.length
            ? [...prev.columns]
            : [...row0Keys];
        const colSet = new Set(base);
        for (const k of row0Keys) {
          if (!colSet.has(k)) {
            base.push(k);
            colSet.add(k);
          }
        }
        for (const { name } of derivedVariables || []) {
          if (name && !colSet.has(name)) {
            base.push(name);
            colSet.add(name);
          }
        }
        return {
          id: simulationId,
          displayName:
            scenarioConfig.display_name ||
            simConfig?.simulations?.[simulationId]?.display_name ||
            simulationId,
          description: scenarioConfig.description || '',
          rowCount: prev?.rowCount ?? augmentedRows.length,
          ...(typeof prev?.loadedRowCount === 'number' ? { loadedRowCount: prev.loadedRowCount } : {}),
          timeRange: { min: tMin, max: tMax },
          columns: base,
          derivedVariables,
        };
      });

      setSimConfig((prev) => {
        const sims = prev?.simulations ? { ...prev.simulations } : {};
        const existing = sims[simulationId] || {};
        sims[simulationId] = {
          ...existing,
          display_name: scenarioConfig.display_name ?? existing.display_name,
          description: scenarioConfig.description ?? existing.description,
          has_data: true,
          event_markers: scenarioConfig.event_markers,
        };
        return { simulations: sims };
      });

      const chartsToDisplay = scenarioConfig.charts_to_display || [];
      const csvNameForCharts = `${simulationId}.data.csv`;
      setChartStacks(scenarioConfig.chart_stacks || []);
      setGlobalSampleStep(
        normalizeSampleStep(scenarioConfig.chart_sample_default ?? cc?.chart_sample_default),
      );
      const panelMax = getChartPanelMaxHeightPx();
      if (
        scenarioConfig.chart_panel_height != null &&
        scenarioConfig.chart_panel_height >= CHART_PANEL_MIN_HEIGHT
      ) {
        setChartPanelHeight(Math.min(scenarioConfig.chart_panel_height, panelMax));
      }
      if (scenarioConfig.chart_panel_opacity != null) {
        setChartPanelOpacity(clampChartPanelOpacity(scenarioConfig.chart_panel_opacity));
      } else {
        setChartPanelOpacity(CHART_PANEL_OPACITY_DEFAULT);
      }
      {
        const wRaw = scenarioConfig.chart_card_width ?? cc?.chart_card_width;
        if (wRaw != null && Number.isFinite(Number(wRaw))) {
          setChartCardWidth(Math.min(4000, Math.max(200, Math.round(Number(wRaw)))));
        } else {
          setChartCardWidth(500);
        }
      }

      const initialPerChart = {};
      if (chartsToDisplay.length > 0) {
        const { newCharts, initialPerChart: ipc } = buildOpenChartsFromChartsToDisplay(
          chartsToDisplay,
          canvasComponentsRef.current,
          () => csvNameForCharts,
        );
        Object.assign(initialPerChart, ipc);
        setOpenCharts(newCharts);
        setPerChartSampleStep(initialPerChart);
      } else {
        setOpenCharts([]);
        setChartStacks([]);
        setPerChartSampleStep({});
      }

      setNamedSimulationConfigs(activated.named_configuration_keys || []);
    });
    console.log('[DCS:perf] applyActivatedNamedPresetInPlace ✓ done', {
      totalMs: Math.round(performance.now() - t0),
    });
    return true;
  }, [simConfig, useLazySimulationData]);

  /**
   * Copies a named snapshot onto disk, then updates the UI from the response when possible
   * (no chart-panel teardown); otherwise falls back to a full scenario load.
   */
  const handleActivateNamedSimulationConfig = async (presetName) => {
    const meta = simulationMetadataRef.current;
    if (!meta?.id || !designApiPath) return false;
    const isEnsembleTab = Boolean(meta.isEnsemble && meta.ensembleId);
    const t0 = performance.now();
    console.log('[DCS:perf] activateNamedPreset ▶ START', {
      presetName,
      simId: meta.id,
      isEnsembleTab,
      note: 'Progress bar is NOT shown for in-place preset apply — only handleRunSimulation sets simulationLoadProgress',
    });
    try {
      const activateUrl = isEnsembleTab
        ? `${API_BASE_URL}/api/designs/${encodeURIComponent(designApiPath)}/ensembles/${encodeURIComponent(meta.ensembleId)}/named-configurations/${encodeURIComponent(presetName)}/activate`
        : `${API_BASE_URL}/api/designs/${encodeURIComponent(designApiPath)}/simulations/${encodeURIComponent(meta.id)}/named-configurations/${encodeURIComponent(presetName)}/activate`;
      const res = await fetch(activateUrl, { method: 'POST' });
      console.log('[DCS:perf] activateNamedPreset POST /activate done', {
        ms: Math.round(performance.now() - t0),
        ok: res.ok,
      });
      if (!res.ok) {
        const msg = await res.text();
        alert(msg || `Failed to activate preset (${res.status})`);
        return false;
      }
      const activated = await res.json();
      if (isEnsembleTab) {
        const cp = activated.chart_panel;
        const primary = meta.memberSimulations?.[0];

        if (simulationRunningRef.current && openChartsRef.current?.length) {
          let updatedCharts;
          let sampleStepPatch = {};

          if (simulationLoopModeRef.current) {
            const tArrived = simulationTimeRef.current;
            const resolveBounds = (chart) =>
              resolveChartDataTimeBounds(chart, {
                simulationMetadata: simulationMetadataRef.current,
                simulationData: simulationDataRef.current,
                ensembleMemberSimulationData: ensembleMemberSimulationDataRef.current,
              });
            const resolveIndexed = (chart) => {
              const rows = chart.ensembleSimId
                ? ensembleMemberSimulationDataRef.current?.[chart.ensembleSimId]
                : simulationDataRef.current;
              return (rows || []).map((row, i) => ({ row, i }));
            };

            const plan = buildLoopConfigSwitchPlan({
              openCharts: openChartsRef.current,
              presetCharts: cp?.charts_to_display || [],
              primaryMemberId: primary,
              tArrived,
              resolveIndexed,
              resolveBounds,
              prevPlaybackState: loopChartPlaybackStateRef.current,
            });
            updatedCharts = plan.updatedCharts;
            sampleStepPatch = plan.sampleStepPatch;
            loopChartPlaybackStateRef.current = {
              ...loopChartPlaybackStateRef.current,
              ...plan.playbackState,
            };
          } else {
            const plan = buildRunningPresetSwitchPlan({
              openCharts: openChartsRef.current,
              presetCharts: cp?.charts_to_display || [],
              primaryMemberId: primary,
            });
            updatedCharts = plan.updatedCharts;
            sampleStepPatch = plan.sampleStepPatch;
          }

          if (windPlotsHeldRef.current) {
            setOpenCharts([]);
            setChartStacks([]);
            setPerChartSampleStep({});
            return true;
          }
          setOpenCharts(updatedCharts);
          if (Object.keys(sampleStepPatch).length) {
            setPerChartSampleStep((prev) => {
              const next = { ...prev };
              for (const [chartId, step] of Object.entries(sampleStepPatch)) {
                next[chartId] = normalizeSampleStep(step);
              }
              return next;
            });
          }

          await Promise.all(
            updatedCharts.filter(Boolean).map((chart) =>
              onEnsureEnsembleChartColumnsRef.current?.(chart),
            ),
          );

          setNamedSimulationConfigs(activated.named_configuration_keys || []);
          setDesignEnsembles((prev) =>
            prev.map((ent) =>
              ent.id === meta.ensembleId
                ? {
                    ...ent,
                    chart_panel: cp,
                    named_configuration_keys: activated.named_configuration_keys || [],
                  }
                : ent,
            ),
          );
          setActiveNamedSimulationConfig(presetName);
          activeNamedSimulationConfigRef.current = presetName;
          setLastNamedPresetForUi(presetName);
          return true;
        }

        if (primary) {
          applyEnsembleChartPanelCp(cp, primary);
          await preloadEnsembleChartPanelColumnsRef.current?.(cp, primary);
        }
        setNamedSimulationConfigs(activated.named_configuration_keys || []);
        setDesignEnsembles((prev) =>
          prev.map((ent) =>
            ent.id === meta.ensembleId
              ? {
                  ...ent,
                  chart_panel: cp,
                  named_configuration_keys: activated.named_configuration_keys || [],
                }
              : ent,
          ),
        );
        setActiveNamedSimulationConfig(presetName);
        activeNamedSimulationConfigRef.current = presetName;
        setLastNamedPresetForUi(presetName);
        return true;
      }
      await mergeCachedSimulationAfterActivate(designApiPath, meta.id, activated);
      console.log('[DCS:perf] activateNamedPreset after mergeCachedSimulationAfterActivate', {
        ms: Math.round(performance.now() - t0),
      });
      const tApply = performance.now();
      const applied = await applyActivatedNamedPresetInPlace(meta.id, activated);
      console.log('[DCS:perf] activateNamedPreset applyActivatedNamedPresetInPlace', {
        applied,
        applyMs: Math.round(performance.now() - tApply),
        totalMs: Math.round(performance.now() - t0),
      });
      if (applied) {
        const snap = simulationRawRowsRef.current;
        if (snap?.length && !useLazySimulationData && SIMULATION_CACHE_FULL_PAYLOAD) {
          try {
            await setCachedSimulationPayload(
              designApiPath,
              meta.id,
              {
                data: snap,
                sim_config: activated.sim_config,
                named_configuration_keys: activated.named_configuration_keys || [],
                design_name: activated.design_name,
                sim_name: activated.sim_name,
                row_count: snap.length,
              },
              presetName,
            );
          } catch (_) {
            /* ignore IDB */
          }
        }
        console.log('[DCS:perf] activateNamedPreset ✓ in-place path (no full handleRunSimulation)', {
          totalMs: Math.round(performance.now() - t0),
        });
      } else {
        console.log('[DCS:perf] activateNamedPreset → fallback handleRunSimulation (no raw rows for in-place)', {
          ms: Math.round(performance.now() - t0),
        });
        await handleRunSimulation(meta.id, { cachePresetName: presetName });
        console.log('[DCS:perf] activateNamedPreset ✓ after fallback handleRunSimulation', {
          totalMs: Math.round(performance.now() - t0),
        });
      }
      setActiveNamedSimulationConfig(presetName);
      activeNamedSimulationConfigRef.current = presetName;
      setLastNamedPresetForUi(presetName);
      try {
        if (designApiPath) {
          localStorage.setItem(
            lastScenarioSessionStorageKey(designApiPath),
            JSON.stringify({ simId: meta.id, namedConfig: presetName }),
          );
        }
      } catch (_) {
        /* ignore */
      }
      return true;
    } catch (e) {
      console.warn(e);
      alert('Failed to activate preset');
      return false;
    }
  };

  /**
   * Flush chart draft and store a named preset on the active scenario or ensemble (shared by both save dialogs).
   */
  const saveNamedSimulationPreset = async ({ name, overwrite }) => {
    if (!simulationMetadata?.id || !designApiPath) {
      throw new Error('No active scenario or design folder');
    }
    const isEnsembleTab = Boolean(
      simulationMetadata?.isEnsemble && simulationMetadata?.ensembleId,
    );
    if (persistChartCardWidthRef.current) {
      clearTimeout(persistChartCardWidthRef.current);
      persistChartCardWidthRef.current = null;
    }
    if (persistPerChartCardWidthRef.current) {
      clearTimeout(persistPerChartCardWidthRef.current);
      persistPerChartCardWidthRef.current = null;
    }
    await persistChartsToSimJson(openCharts, {
      chart_card_width: chartCardWidth,
      chart_sample_default: globalSampleStep,
      perChartSampleStep,
      simulation_speed: simulationSpeed,
    });
    const saveUrl = isEnsembleTab
      ? `${API_BASE_URL}/api/designs/${encodeURIComponent(designApiPath)}/ensembles/${encodeURIComponent(simulationMetadata.ensembleId)}/named-configurations`
      : `${API_BASE_URL}/api/designs/${encodeURIComponent(designApiPath)}/simulations/${encodeURIComponent(simulationMetadata.id)}/named-configurations`;
    const res = await fetch(saveUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, overwrite }),
    });
    if (!res.ok) {
      const msg = await res.text();
      throw new Error(msg || `Save failed (${res.status})`);
    }
    const data = await res.json();
    setNamedSimulationConfigs(data.named_configuration_keys || []);
    if (isEnsembleTab) {
      setDesignEnsembles((prev) =>
        prev.map((ent) =>
          ent.id === simulationMetadata.ensembleId
            ? {
                ...ent,
                named_configuration_keys: data.named_configuration_keys || [],
              }
            : ent,
        ),
      );
    }
    setActiveNamedSimulationConfig(name);
    setLastNamedPresetForUi(name);
    return data;
  };

  const persistQuickScenarioUiToDesign = useCallback(
    async (buttons, hiddenDefaults, uiOverrides = {}) => {
      if (!currentConfigName) return false;
      const sessionMvupsMode = normalizeMvupsDampingMode(
        uiOverrides.mvupsDampingMode ?? mvupsDampingMode,
      );
      try {
        const res = await fetch(`${API_BASE_URL}/api/save`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: currentConfigName,
            data: {
              canvasComponents,
              connections,
              variableDrivenPresence,
              canvasBlockTypeScale,
              globalSampleStep,
              perChartSampleStep,
              playbackTimeRange,
              quickScenarioButtons: buttons,
              hiddenDefaultQuickScenarios: hiddenDefaults,
              designUiSession: {
                ensembleId:
                  simulationMetadata?.isEnsemble && simulationMetadata?.ensembleId
                    ? simulationMetadata.ensembleId
                    : null,
                designSectionVisibility,
                quickScenarioBranchCollapsed,
                designExpansion,
                hiddenChartPanelNamedConfigs,
                mvupsDampingMode: sessionMvupsMode,
              },
              systemState: {
                simulationRunning,
                zoom,
                pan,
                panTop,
                panBottom,
                quadBottomRowShare,
                mode,
                uiFontPxShift,
                canvasFontPxShift,
                collapsedComponentFontPxShift,
                splitPaneTitles,
                designViewMode,
                workspaceLayoutPreset,
                chartSideDockFractions: chartDockFractions,
              },
            },
          }),
        });
        if (!res.ok) {
          console.warn('persistQuickScenarioUiToDesign failed', await res.text());
          return false;
        }
        return true;
      } catch (e) {
        console.warn('persistQuickScenarioUiToDesign error', e);
        return false;
      }
    },
    [
      currentConfigName,
      canvasComponents,
      connections,
      variableDrivenPresence,
      canvasBlockTypeScale,
      globalSampleStep,
      perChartSampleStep,
      playbackTimeRange,
      simulationMetadata?.isEnsemble,
      simulationMetadata?.ensembleId,
      simulationRunning,
      zoom,
      pan,
      panTop,
      panBottom,
      quadBottomRowShare,
      mode,
      uiFontPxShift,
      canvasFontPxShift,
      collapsedComponentFontPxShift,
      designSectionVisibility,
      quickScenarioBranchCollapsed,
      hiddenChartPanelNamedConfigs,
      mvupsDampingMode,
      splitPaneTitles,
      designViewMode,
      workspaceLayoutPreset,
      chartDockFractions,
    ],
  );

  const handleMvupsDampingModeChange = useCallback(
    (mode) => {
      const next = normalizeMvupsDampingMode(mode);
      setMvupsDampingMode(next);
      persistQuickScenarioUiToDesign(quickScenarioButtons, hiddenDefaultQuickScenarios, {
        mvupsDampingMode: next,
      });
    },
    [
      persistQuickScenarioUiToDesign,
      quickScenarioButtons,
      hiddenDefaultQuickScenarios,
    ],
  );

  const handleConfirmSaveSimulationConfig = async ({ name, overwrite }) => {
    try {
      await saveNamedSimulationPreset({ name, overwrite });
      setSaveSimConfigDialogOpen(false);
    } catch (e) {
      console.warn(e);
      alert(e.message || 'Failed to save named configuration');
    }
  };

  const handleConfirmSaveScenarioAs = async ({ label, presetName, overwrite, color, icon }) => {
    if (!simulationMetadata?.id || !designApiPath) return;
    const isEnsembleTab = Boolean(
      simulationMetadata?.isEnsemble && simulationMetadata?.ensembleId,
    );
    const replaceTarget = saveScenarioAsReplaceTarget;
    try {
      await saveNamedSimulationPreset({ name: presetName, overwrite });
      const shortcut = {
        id:
          replaceTarget?.id ??
          `qs-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        label,
        icon,
        color,
        presetName,
        targetType: isEnsembleTab ? 'ensemble' : 'simulation',
        ...(isEnsembleTab
          ? { ensembleId: simulationMetadata.ensembleId }
          : { simulationId: simulationMetadata.id }),
      };
      const matchesShortcutTarget = (b) =>
        b.presetName === presetName &&
        b.targetType === shortcut.targetType &&
        (isEnsembleTab
          ? b.ensembleId === shortcut.ensembleId
          : b.simulationId === shortcut.simulationId);

      let nextButtons;
      if (replaceTarget?.id) {
        nextButtons = quickScenarioButtons
          .map((b) => (b.id === replaceTarget.id ? shortcut : b))
          .filter((b) => b.id === shortcut.id || !matchesShortcutTarget(b));
      } else {
        nextButtons = [
          ...quickScenarioButtons.filter((b) => !matchesShortcutTarget(b)),
          shortcut,
        ];
      }
      setQuickScenarioButtons(nextButtons);
      if (currentConfigName) {
        const ok = await persistQuickScenarioUiToDesign(
          nextButtons,
          hiddenDefaultQuickScenarios,
        );
        if (!ok) {
          alert('Preset saved, but Quick Scenario button could not be written to the design file.');
        }
      }
      setSaveScenarioAsReplaceTarget(null);
      setSaveScenarioAsDialogOpen(false);
    } catch (e) {
      console.warn(e);
      alert(e.message || 'Failed to save scenario');
    }
  };

  const handleOpenSaveScenarioAs = useCallback((replaceTarget = null) => {
    setSaveScenarioAsReplaceTarget(replaceTarget);
    setSaveScenarioAsDialogOpen(true);
  }, []);

  const handleCloseSaveScenarioAsDialog = useCallback(() => {
    setSaveScenarioAsDialogOpen(false);
    setSaveScenarioAsReplaceTarget(null);
  }, []);

  const handleIdeumControlButtonClick = async (button) => {
    const command =
      button?.command ||
      button?.properties?.ideumCommand;
    if (!command) return;
    const maingearCatalog =
      button?.maingearCatalog === IDEUM05_P2R_CHIL_MAINGEAR_CATALOG
        ? IDEUM05_P2R_CHIL_MAINGEAR_CATALOG
        : IDEUM05_P2R18_MAINGEAR_CATALOG;
    if (
      (command === 'resetHdAero' || command === 'loadHdAero')
      && (isHdAeroShell || isHdAeroIdeumLoaded)
    ) {
      setCanvasComponents((prev) => hdAeroBreakersOpenUpdate(prev));
    }
    let role;
    try {
      role = await fetchMachineRole();
      setMachineRole(role);
    } catch (e) {
      alert(e.message || 'Could not determine machine role.');
      return;
    }
    if (!isClusterTouchCommandSource(role, maltaView)) {
      if (command === 'showPlotsForCurrentDesign') {
        beginIdeumSimulationRequestRef.current(true);
        const onWall = getMaltaViewFromUrl() === 'wall' || isClusterWallCommandTarget(role, maltaView);
        if (onWall && isActiveP2R18Design()) {
          const ok = await handleShowPlotsForCurrentP2R18DesignRef.current?.();
          if (!ok) revertIdeumSimulationRequestRef.current();
          return;
        }
        if (isLocalClusterDev() && relayDevWallRemoteCommand(command)) return;
        revertIdeumSimulationRequestRef.current();
        alert(
          'Remote touch controls are not enabled in this browser tab. Open the Malta touch screen tab (?maltaView=touch) or configure this PC as Ideum.',
        );
        return;
      }
      if (command === DISPATCHABLE_WIND_BASELINE_IDEUM_COMMAND) {
        openDevMaingearWind02WallTab('addBessOnly');
        return;
      }
      if (command === SHOW_WIND02_PLOTS_IDEUM_COMMAND) {
        if (relayDevWallRemoteCommand(SHOW_WIND02_PLOTS_IDEUM_COMMAND)) return;
        openDevMaingearWind02WallTab(SHOW_WIND02_PLOTS_IDEUM_COMMAND);
        return;
      }
      if (isLocalClusterDev()) {
        if (IDEUM_DEV_WALL_OPEN_TAB_COMMANDS.has(command)) {
          openDevMaingearWallTab(maingearCatalog, command);
          return;
        }
        if (IDEUM_DEV_WALL_RELAY_COMMANDS.has(command)) {
          if (relayDevWallRemoteCommand(command)) return;
          openDevMaingearWallTab(maingearCatalog, command);
          return;
        }
      }
      alert(
        'Remote touch controls are not enabled in this browser tab. Open the Malta touch screen tab (?maltaView=touch) or configure this PC as Ideum.',
      );
      return;
    }
    try {
      if (command === DISPATCHABLE_WIND_BASELINE_IDEUM_COMMAND) {
        await sendRemoteCommandToMaingear(role, 'loadWind02');
        const windResult = await sendRemoteCommandToMaingear(role, 'addBessOnly', {
          targetDesign: 'wind02',
        });
        if (!windResult.deliveredToClients) {
          alert(
            'Command reached the backend, but no wall browser is listening. On Malta: keep the 85" tab open (?maltaView=wall). On CXC: open Maingear DCS and leave it running.',
          );
        }
        return;
      }
      if (command === SHOW_WIND02_PLOTS_IDEUM_COMMAND) {
        await sendRemoteCommandToMaingear(role, 'loadWind02');
        const plotResult = await sendRemoteCommandToMaingear(role, SHOW_WIND02_PLOTS_IDEUM_COMMAND);
        if (!plotResult.deliveredToClients) {
          alert(
            'Command reached the backend, but no wall browser is listening. On Malta: keep the 85" tab open (?maltaView=wall). On CXC: open Maingear DCS and leave it running.',
          );
        }
        return;
      }
      if (maingearCatalog === IDEUM05_P2R_CHIL_MAINGEAR_CATALOG) {
        await sendRemoteCommandToMaingear(role, 'loadP2RChil');
      } else if (command === 'add8Turbines') {
        await sendRemoteCommandToMaingear(role, 'loadP2R18');
      }
      if (command === 'showPlotsForCurrentDesign') {
        beginIdeumSimulationRequestRef.current(true);
      }
      const result = await sendRemoteCommandToMaingear(role, command);
      if (command === 'showPlotsForCurrentDesign' && !result?.deliveredToClients) {
        revertIdeumSimulationRequestRef.current();
      }
      if (!result.deliveredToClients) {
        alert(
          'Command reached the backend, but no wall browser is listening. On Malta: keep the 85" tab open (?maltaView=wall). On CXC: open Maingear DCS and leave it running.',
        );
      }
    } catch (e) {
      if (command === 'showPlotsForCurrentDesign') revertIdeumSimulationRequestRef.current();
      console.warn(e);
      alert(e.message || 'Failed to send command to Maingear.');
    }
  };

  const releaseIdeumExpansionBusy = useCallback((msg) => {
    if (msg?.type !== 'expansion_applied') return;
    const pending = expansionRequestRef.current;
    if (pending !== 0 && msg.requestId !== pending) return;
    expansionRequestRef.current = 0;
    if (expansionBusyTimerRef.current) {
      clearTimeout(expansionBusyTimerRef.current);
      expansionBusyTimerRef.current = null;
    }
    expansionBusyRef.current = false;
    setIdeumExpansionMirror((prev) => ({
      ...prev,
      breakersCompact: typeof msg.breakersCompact === 'boolean' ? msg.breakersCompact : prev.breakersCompact,
      peripheralsCompact: typeof msg.peripheralsCompact === 'boolean' ? msg.peripheralsCompact : prev.peripheralsCompact,
      busy: false,
    }));
  }, []);

  const handleIdeumExpansionRemoteToggle = async (expansionKey) => {
    if (expansionBusyRef.current) return;
    const command =
      expansionKey === 'breakers' ? 'toggleBreakersExpansion' : 'togglePeripheralsExpansion';
    const currentlyCompact = expansionKey === 'breakers'
      ? ideumExpansionMirror.breakersCompact !== false
      : ideumExpansionMirror.peripheralsCompact !== false;
    const nextCompact = !currentlyCompact;
    const requestId = expansionRequestRef.current + 1;
    expansionRequestRef.current = requestId;
    expansionBusyRef.current = true;
    if (expansionBusyTimerRef.current) clearTimeout(expansionBusyTimerRef.current);
    expansionBusyTimerRef.current = setTimeout(() => {
      expansionBusyRef.current = false;
      expansionBusyTimerRef.current = null;
      setIdeumExpansionMirror((prev) => ({ ...prev, busy: false }));
    }, 20000);
    setIdeumExpansionMirror((prev) => ({
      ...prev,
      busy: true,
      ...(expansionKey === 'breakers'
        ? { breakersCompact: nextCompact }
        : { peripheralsCompact: nextCompact }),
    }));
    const payload = { compact: nextCompact, requestId };
    const revertBusy = () => {
      if (expansionBusyTimerRef.current) {
        clearTimeout(expansionBusyTimerRef.current);
        expansionBusyTimerRef.current = null;
      }
      expansionBusyRef.current = false;
      setIdeumExpansionMirror((prev) => ({
        ...prev,
        busy: false,
        ...(expansionKey === 'breakers'
          ? { breakersCompact: currentlyCompact }
          : { peripheralsCompact: currentlyCompact }),
      }));
    };
    let role;
    try {
      role = await fetchMachineRole();
      setMachineRole(role);
    } catch (e) {
      revertBusy();
      alert(e.message || 'Could not determine machine role.');
      return;
    }
    if (!isClusterTouchCommandSource(role, maltaView)) {
      if (isLocalClusterDev() && relayDevWallRemoteCommand(command, payload)) {
        return;
      }
      revertBusy();
      alert(
        'Remote touch controls are not enabled in this browser tab. Use the Malta touch tab (?maltaView=touch) or configure this PC as Ideum.',
      );
      return;
    }
    try {
      const result = await sendRemoteCommandToMaingear(role, command, payload);
      if (!result.deliveredToClients) {
        if (isLocalClusterDev() && relayDevWallRemoteCommand(command, payload)) {
          return;
        }
        revertBusy();
        alert(
          'Command reached the backend, but no wall browser is listening. On Malta: keep the 85" tab open (?maltaView=wall). On CXC: open Maingear DCS.',
        );
      }
    } catch (e) {
      revertBusy();
      console.warn(e);
      alert(e.message || 'Failed to send expansion command to Maingear.');
    }
  };

  const handleIdeumHdAeroViewToggle = async () => {
    setIdeumExpansionMirror((prev) => ({
      ...prev,
      peripheralsCompact: !prev.peripheralsCompact,
    }));
    setDesignExpansion((prev) => {
      const next = normalizeDesignExpansion({
        ...prev,
        peripheralsCompact: !prev.peripheralsCompact,
      });
      setCanvasComponents((comps) => applyDesignExpansionToComponents(comps, next));
      return next;
    });
    let role;
    try {
      role = await fetchMachineRole();
      setMachineRole(role);
    } catch (e) {
      alert(e.message || 'Could not determine machine role.');
      return;
    }
    if (!isClusterTouchCommandSource(role, maltaView)) {
      alert(
        'Remote touch controls are not enabled in this browser tab. Use the Malta touch tab (?maltaView=touch).',
      );
      return;
    }
    try {
      const result = await sendRemoteCommandToMaingear(role, 'togglePeripheralsExpansion');
      if (!result.deliveredToClients) {
        alert(
          'Command reached the Maingear PC, but no browser is listening. On Maingear: open HD_Aero, wait a few seconds, then try again (the page must stay open).',
        );
      }
    } catch (e) {
      console.warn(e);
      alert(e.message || 'Failed to send view command to Maingear.');
    }
  };

  const handleIdeumSimulationRemoteClick = async () => {
    const command = ideumSimulationMirror ? 'stopSimulation' : 'startSimulation';
    let role;
    try {
      role = await fetchMachineRole();
      setMachineRole(role);
    } catch (e) {
      alert(e.message || 'Could not determine machine role.');
      return;
    }
    if (!isClusterTouchCommandSource(role, maltaView)) {
      alert(
        'Remote touch controls are not enabled in this browser tab. Use the Malta touch tab (?maltaView=touch).',
      );
      return;
    }
    try {
      const result = await sendRemoteCommandToMaingear(role, command);
      if (result?.ok) {
        const starting = command === 'startSimulation';
        setIdeumSimulationMirror(starting);
        if (starting) {
          setIdeumSimulateMirror(false);
          setIdeumSimulateLoopMirror(false);
        } else {
          setIdeumSimulateMirror(false);
          setIdeumSimulateLoopMirror(false);
        }
      }
      if (!result.deliveredToClients) {
        alert(
          'Command reached the Maingear PC, but no browser is listening. On Maingear: open the target design, wait a few seconds, then try again (the page must stay open).',
        );
      }
    } catch (e) {
      console.warn(e);
      alert(e.message || 'Failed to send simulation command to Maingear.');
    }
  };

  const sendIdeumMaingearSimulationCommand = async (command, payload) => {
    let role;
    try {
      role = await fetchMachineRole();
      setMachineRole(role);
    } catch (e) {
      alert(e.message || 'Could not determine machine role.');
      return null;
    }
    if (!isClusterTouchCommandSource(role, maltaView)) {
      alert(
        'Remote touch controls are not enabled in this browser tab. Use the Malta touch tab (?maltaView=touch).',
      );
      return null;
    }
    try {
      return await sendRemoteCommandToMaingear(role, command, payload);
    } catch (e) {
      console.warn(e);
      alert(e.message || 'Failed to send simulation command to Maingear.');
      return null;
    }
  };

  const handleIdeumSimulateRemoteClick = async () => {
    const stopping = ideumSimulateMirror;
    const command = stopping ? 'stopSimulation' : 'startSimulation';
    const result = await sendIdeumMaingearSimulationCommand(command);
    if (!result?.ok) return;
    if (!result.deliveredToClients) {
      alert(
        'Command reached the Maingear PC, but no browser is listening. On Maingear: open HD_Aero, wait a few seconds, then try again (the page must stay open).',
      );
    }
  };

  const handleIdeumSimulateLoopRemoteClick = async () => {
    const stopping = ideumSimulateLoopMirror;
    const command = stopping ? 'stopSimulation' : 'startSimulationLoop';
    const result = await sendIdeumMaingearSimulationCommand(command);
    if (!result?.ok) return;
    if (!result.deliveredToClients) {
      alert(
        'Command reached the Maingear PC, but no browser is listening. On Maingear: open HD_Aero, wait a few seconds, then try again (the page must stay open).',
      );
    }
  };

  const handleIdeumSimulationSpeedRemoteClick = async (speed) => {
    const normalized = normalizeSimulationSpeed(speed, 1);
    const result = await sendIdeumMaingearSimulationCommand('setSimulationSpeed', {
      speed: normalized,
    });
    if (!result?.ok) return;
    setIdeumSimulationSpeedMirror(normalized);
    if (!result.deliveredToClients) {
      alert(
        'Command reached the Maingear PC, but no browser is listening. On Maingear: open HD_Aero, wait a few seconds, then try again (the page must stay open).',
      );
    }
  };

  /** Grid Connected / nav — WS :8767 focus; optional :8766 only when not on physical Ideum. */
  const fireKioskFocusFast = useCallback((command) => {
    const target = KIOSK_FOCUS_BY_COMMAND[command];
    if (!target) return;

    const useDirectHttp = !shouldIdeumSkipDirectKioskFocusHttp(machineRole);

    let client = ideumMouseClientRef.current;
    if (!client) {
      const url = resolveMaingearMouseWebSocketUrl(machineRole);
      client = new IdeumRemoteMouseClient(url);
      ideumMouseClientRef.current = client;
    }

    void client.sendFocusAsync(target).then((ok) => {
      if (ok) return;
      console.warn('[cluster] ws focus failed or timed out', command);
      if (useDirectHttp) {
        void sendKioskFocusDirect(machineRole, target).catch((e) => {
          console.warn('[cluster] http focus retry failed', command, e);
        });
      }
    });

    if (useDirectHttp) {
      void sendKioskFocusDirect(machineRole, target).catch((e) => {
        console.warn('[cluster] direct http focus failed', command, e);
      });
    }
  }, [machineRole]);
  fireKioskFocusFastRef.current = fireKioskFocusFast;

  const sendIdeumClusterCommand = useCallback(async (command, payload) => {
    let role = machineRole;
    try {
      if (!role?.role) {
        role = await fetchMachineRole();
        setMachineRole(role);
      }
    } catch (e) {
      console.warn('[cluster] machine role fetch failed', e);
      alert(e.message || 'Could not read cluster role. Run set-ideum-ethernet-ip.bat on this PC.');
      return null;
    }
    if (!isClusterTouchCommandSource(role, maltaView)) {
      const msg = `This tab is not the Ideum touch client (role=${role.role || 'unknown'}, maltaView=${maltaView || 'n/a'}).`;
      console.warn('[cluster]', msg);
      alert(msg);
      return null;
    }

    if (isDirectKioskFocusCommand(command)) {
      fireKioskFocusFast(command);
      return { ok: true, command, focus: true };
    }

    if (
      command === 'loadP2R18'
      || command === 'loadP2RChil'
      || command === 'loadWind02'
      || command === 'loadHdAero'
    ) {
      fireKioskFocusFast('showDcs');
    }

    try {
      return await sendRemoteCommandToMaingear(role, command, payload);
    } catch (e) {
      console.warn('[cluster] remote command failed', command, e);
      alert(e.message || `Failed to send "${command}" to Maingear.`);
      return null;
    }
  }, [machineRole, maltaView, fireKioskFocusFast]);

  const sendIdeumCloseConfiguratorWall = useCallback(async () => {
    let role = machineRole;
    try {
      if (!role?.role) {
        role = await fetchMachineRole();
        setMachineRole(role);
      }
    } catch (e) {
      console.warn('[cluster] machine role fetch failed (configurator close)', e);
      return;
    }
    if (!isClusterTouchCommandSource(role, maltaView)) return;
    try {
      await closeConfiguratorWallOnMaingear(resolveMaingearPeerPostBase(role));
    } catch (e) {
      console.warn('[cluster] configurator close failed', e);
    }
  }, [machineRole, maltaView]);

  const clampCanvasZoom = useCallback((value) => {
    const z = Number(value);
    return Number.isFinite(z)
      ? Math.min(CANVAS_ZOOM_MAX, Math.max(CANVAS_ZOOM_MIN, z))
      : 1;
  }, []);

  const readIdeum05ViewportFromState = useCallback(() => ({
    zoom: zoomRef.current,
    pan: { ...panRef.current },
    panTop: { ...panTopRef.current },
    panBottom: { ...panBottomRef.current },
  }), []);

  const captureIdeum05ViewportForScreen = useCallback((screenId) => {
    if (!screenId) return;
    ideum05NavViewportsRef.current = {
      ...ideum05NavViewportsRef.current,
      [screenId]: readIdeum05ViewportFromState(),
    };
  }, [readIdeum05ViewportFromState]);

  const applyIdeum05ViewportForScreen = useCallback((screenId, viewportOverride = null) => {
    const viewport = viewportOverride ?? ideum05NavViewportsRef.current[screenId];
    if (!viewport) return false;
    if (viewport.zoom != null) {
      setZoom(clampCanvasZoom(viewport.zoom));
    }
    if (isSavedViewportPoint(viewport.pan)) {
      setPan({ ...viewport.pan });
    }
    if (isSavedViewportPoint(viewport.panTop)) {
      setPanTop({ ...viewport.panTop });
    } else if (isSavedViewportPoint(viewport.pan)) {
      setPanTop({ ...viewport.pan });
    }
    if (isSavedViewportPoint(viewport.panBottom)) {
      setPanBottom({ ...viewport.panBottom });
    } else {
      setPanBottom({ x: 0, y: 0 });
    }
    setAutoFitUpperPane(false);
    return true;
  }, [clampCanvasZoom]);

  const loadDesignFromCatalog = useCallback(async (catalogDir) => {
    try {
      const res = await fetch(
        `${API_BASE_URL}/api/designs/catalog/${encodeURIComponent(catalogDir)}/load`,
      );
      if (!res.ok) {
        console.warn('[ideum] catalog load failed', catalogDir, res.status);
        alert(`Could not load design "${catalogDir}".`);
        return;
      }
      const loadedConfig = await res.json();
      setShowDialog(false);
      setDialogMode(null);
      handleConfigurationLoadedRef.current?.(loadedConfig);
    } catch (e) {
      console.warn('[ideum] catalog load error', catalogDir, e);
      alert(e.message || `Failed to load "${catalogDir}".`);
    }
  }, []);

  useEffect(() => {
    const mv = getMaltaViewFromUrl();
    const isTouchTable =
      isMaltaTouchClient(machineRole, mv)
      || Boolean(machineRole?.isIdeum && !machineRole?.isMalta);
    if (!isTouchTable) return;
    if (ideumTableBootRef.current || isIdeum05 || isIdeumKiosk) return;
    ideumTableBootRef.current = true;
    void loadDesignFromCatalog(DEFAULT_IDEUM_KIOSK_CATALOG);
  }, [machineRole, isIdeum05, isIdeumKiosk, loadDesignFromCatalog]);

  /** Ideum06 Back — focus DCS wall and reload Ideum07 (or Ideum05) root menu. */
  const handleIdeum06Back = useCallback(() => {
    fireKioskFocusFast('showDcs');
    const home = ideumKioskHomeCatalogRef.current || DEFAULT_IDEUM_KIOSK_CATALOG;
    if (isIdeum07KioskCatalog(home)) {
      setIdeum07NavStack([ideumKioskNav.NAV_ROOT]);
      void loadDesignFromCatalog(home);
      return;
    }
    setIdeum05NavStack([IDEUM05_NAV_ROOT]);
    void loadDesignFromCatalog(IDEUM05_CATALOG);
  }, [fireKioskFocusFast, ideumKioskNav.NAV_ROOT, loadDesignFromCatalog]);

  /** Kiosk home (⌂) — root menu for Ideum07 or Ideum08 catalog. */
  const handleIdeumKioskHome = useCallback(() => {
    void sendIdeumCloseConfiguratorWall();
    const catalog =
      ideumKioskHomeCatalogRef.current
      || (isIdeum08 ? IDEUM08_CATALOG : isIdeum07 ? IDEUM07_CATALOG : DEFAULT_IDEUM_KIOSK_CATALOG);
    setIdeum07NavStack([
      catalog === IDEUM08_CATALOG ? IDEUM08_NAV_ROOT : IDEUM07_NAV_ROOT,
    ]);
    void loadDesignFromCatalog(catalog);
    if (typeof window !== 'undefined') {
      const design = catalog === IDEUM08_CATALOG ? 'ideum08' : 'ideum07';
      const path = window.location.pathname || '/';
      window.history.replaceState(null, '', `${path}?design=${design}`);
    }
  }, [
    isIdeum08,
    loadDesignFromCatalog,
    sendIdeumCloseConfiguratorWall,
  ]);

  /** DataCenter Back — return to Ideum05 root landing. */
  const handleDataCenterBack = useCallback(() => {
    void loadDesignFromCatalog(IDEUM05_CATALOG);
  }, [loadDesignFromCatalog]);

  const handleIdeum07RefArchChildBack = useCallback(() => {
    void sendIdeumCloseConfiguratorWall();
    const menuStack = ideum07NavStack.filter(Boolean);
    pendingIdeum07NavStackRef.current =
      menuStack.length > 1
        ? [...menuStack]
        : [
            ideumKioskNav.NAV_ROOT,
            ideumKioskNav.DATA_CENTERS_HUB,
            ideumKioskNav.ADVANCED_ANALYSIS,
            ideumKioskNav.REFERENCE_ARCHITECTURES,
          ];
    void loadDesignFromCatalog(ideumKioskHomeCatalogRef.current || DEFAULT_IDEUM_KIOSK_CATALOG);
  }, [ideum07NavStack, ideumKioskNav, loadDesignFromCatalog, sendIdeumCloseConfiguratorWall]);

  /** Child shells (200 MW / Configurator / 500 MW) Back — return to prior Ideum menu. */
  const handleDataCenterChildBack = useCallback(() => {
    if (isIdeum07KioskCatalog(ideumKioskHomeCatalogRef.current)) {
      if (isConfiguratorShell) {
        void sendIdeumCloseConfiguratorWall();
        pendingIdeum07NavStackRef.current = [
          ideumKioskNav.NAV_ROOT,
          ideumKioskNav.DATA_CENTERS_HUB,
        ];
        void loadDesignFromCatalog(ideumKioskHomeCatalogRef.current || DEFAULT_IDEUM_KIOSK_CATALOG);
        return;
      }
      handleIdeum07RefArchChildBack();
      return;
    }
    void sendIdeumCloseConfiguratorWall();
    void loadDesignFromCatalog(DATA_CENTER_CATALOG);
  }, [
    ideumKioskNav,
    isConfiguratorShell,
    loadDesignFromCatalog,
    sendIdeumCloseConfiguratorWall,
    handleIdeum07RefArchChildBack,
  ]);

  /** Configurator ✕ — exit Data Centers flow (unload configurator + DataCenter menu). */
  const handleConfiguratorShellClose = useCallback(() => {
    void sendIdeumCloseConfiguratorWall();
    if (isIdeum07KioskCatalog(ideumKioskHomeCatalogRef.current)) {
      pendingIdeum07NavStackRef.current = [
        ideumKioskNav.NAV_ROOT,
        ideumKioskNav.DATA_CENTERS_HUB,
      ];
      void loadDesignFromCatalog(ideumKioskHomeCatalogRef.current || DEFAULT_IDEUM_KIOSK_CATALOG);
      return;
    }
    void loadDesignFromCatalog(IDEUM05_CATALOG);
  }, [ideumKioskNav, loadDesignFromCatalog, sendIdeumCloseConfiguratorWall]);

  const handleConfiguratorWallClose = useCallback(() => {
    setConfiguratorOpen(false);
    clearConfiguratorViewFromUrl();
  }, []);

  /** DataCenter card tap — load isolated shell design per card. */
  const handleDataCenterNavSelect = useCallback((cardId) => {
    const loadCatalog = getIdeum05NavLoadDesignCatalog('data-centers', cardId);
    if (!loadCatalog) return;
    void sendIdeumCloseConfiguratorWall();
    void loadDesignFromCatalog(loadCatalog);
  }, [loadDesignFromCatalog, sendIdeumCloseConfiguratorWall]);

  const handleIdeum05NavSelect = useCallback((cardId) => {
    const screenId = getIdeum05NavScreen(ideum05NavStack);
    const loadCatalog = getIdeum05NavLoadDesignCatalog(screenId, cardId);
    if (loadCatalog) {
      if (loadCatalog === IDEUM06_CATALOG) {
        fireKioskFocusFast('showVernova');
      } else if (loadCatalog === DATA_CENTER_CATALOG) {
        pendingIdeum05NavStackRef.current = null;
      }
      void loadDesignFromCatalog(loadCatalog);
      return;
    }
    const navClusterCmd = getIdeum05NavClusterCommand(screenId, cardId);
    if (navClusterCmd) {
      if (isDirectKioskFocusCommand(navClusterCmd)) {
        fireKioskFocusFast(navClusterCmd);
      } else {
        void sendIdeumClusterCommand(navClusterCmd);
      }
    }
    const drillTarget = getIdeum05NavDrillTarget(screenId, cardId);
    if (drillTarget) {
      if (isIdeum05) {
        captureIdeum05ViewportForScreen(screenId);
      }
      const overlayCmd = getIdeum05OverlayClusterCommand(drillTarget);
      const controlsCmd = getIdeum05ControlsClusterCommand(drillTarget);
      if (overlayCmd) {
        void sendIdeumClusterCommand(overlayCmd);
      } else if (controlsCmd) {
        void sendIdeumClusterCommand(controlsCmd);
      }
      setIdeum05NavStack((prev) => [...prev, drillTarget]);
    }
  }, [
    ideum05NavStack,
    isIdeum05,
    captureIdeum05ViewportForScreen,
    fireKioskFocusFast,
    loadDesignFromCatalog,
    sendIdeumClusterCommand,
  ]);

  const handleIdeum05NavBack = useCallback(() => {
    if (isIdeum05) {
      captureIdeum05ViewportForScreen(getIdeum05NavScreen(ideum05NavStack));
    }
    setIdeum05NavStack((prev) => (prev.length > 1 ? prev.slice(0, -1) : prev));
  }, [isIdeum05, ideum05NavStack, captureIdeum05ViewportForScreen]);

  const handleIdeum07HubOpenConfigurator = useCallback(() => {
    pendingIdeum07NavStackRef.current = [
      ideumKioskNav.NAV_ROOT,
      ideumKioskNav.DATA_CENTERS_HUB,
    ];
    void loadDesignFromCatalog(DATA_CONFIGURATOR_CATALOG);
  }, [ideumKioskNav, loadDesignFromCatalog]);

  const handleIdeum07HubOpenReferenceArchitectures = useCallback(() => {
    setIdeum07NavStack([
      ideumKioskNav.NAV_ROOT,
      ideumKioskNav.DATA_CENTERS_HUB,
      ideumKioskNav.ADVANCED_ANALYSIS,
    ]);
  }, [ideumKioskNav]);

  /** 200 MW submenu — same Maingear relay as ref200Mw “Add 8 turbine” (loadP2R18 then preset). */
  const handleIdeum07Ref200MwCommand = useCallback(
    (command) => {
      void handleIdeumControlButtonClick({ command });
    },
    [handleIdeumControlButtonClick],
  );

  /** HIL Test Reference Architecture — Maingear wall uses p2r_chil catalog. */
  const handleIdeumTestRefArchCommand = useCallback(
    (command) => handleIdeumControlButtonClick({
      command,
      maingearCatalog: IDEUM05_P2R_CHIL_MAINGEAR_CATALOG,
    }),
    [handleIdeumControlButtonClick],
  );

  const releaseIdeumSimulationBusy = useCallback((running, loop = false) => {
    if (!simulationBusyRef.current) return;
    if (simulationExpectRunningRef.current !== running) return;
    simulationBusyRef.current = false;
    simulationExpectRunningRef.current = null;
    if (simulationBusyTimerRef.current) {
      clearTimeout(simulationBusyTimerRef.current);
      simulationBusyTimerRef.current = null;
    }
    confirmedSimulationRunningRef.current = running;
    setIdeumSimulationBusy(false);
    setIdeumSimulationMirror(running);
    if (running) {
      setIdeumSimulateLoopMirror(!!loop);
      setIdeumSimulateMirror(!loop);
    } else {
      setIdeumSimulateMirror(false);
      setIdeumSimulateLoopMirror(false);
    }
  }, []);
  releaseIdeumSimulationBusyRef.current = releaseIdeumSimulationBusy;

  const revertIdeumSimulationRequest = useCallback(() => {
    simulationBusyRef.current = false;
    simulationExpectRunningRef.current = null;
    if (simulationBusyTimerRef.current) {
      clearTimeout(simulationBusyTimerRef.current);
      simulationBusyTimerRef.current = null;
    }
    setIdeumSimulationBusy(false);
    setIdeumSimulationMirror(confirmedSimulationRunningRef.current);
  }, []);
  revertIdeumSimulationRequestRef.current = revertIdeumSimulationRequest;

  const beginIdeumSimulationRequest = useCallback((nextRunning) => {
    simulationBusyRef.current = true;
    simulationExpectRunningRef.current = nextRunning;
    if (simulationBusyTimerRef.current) clearTimeout(simulationBusyTimerRef.current);
    simulationBusyTimerRef.current = setTimeout(() => {
      simulationBusyTimerRef.current = null;
      revertIdeumSimulationRequestRef.current();
    }, 20000);
    setIdeumSimulationBusy(true);
    setIdeumSimulationMirror(nextRunning);
  }, []);
  beginIdeumSimulationRequestRef.current = beginIdeumSimulationRequest;

  const handleIdeumToggleSimulation = useCallback(() => {
    if (simulationBusyRef.current) return;
    const nextRunning = !ideumSimulationMirror;
    beginIdeumSimulationRequestRef.current(nextRunning);
    const command = nextRunning ? 'startSimulation' : 'stopSimulation';
    void (async () => {
      let role = machineRole;
      try {
        if (!role?.role) {
          role = await fetchMachineRole();
          setMachineRole(role);
        }
      } catch (e) {
        revertIdeumSimulationRequestRef.current();
        alert(e.message || 'Could not determine machine role.');
        return;
      }
      const onWall = getMaltaViewFromUrl() === 'wall' || isClusterWallCommandTarget(role, maltaView);
      if (!isClusterTouchCommandSource(role, maltaView)) {
        if (onWall) {
          try {
            if (nextRunning) await restartSimulationPlaybackFromStartRef.current?.();
            else handleStopSimulation();
          } catch (e) {
            revertIdeumSimulationRequestRef.current();
            console.warn(e);
            alert(e.message || 'Failed to change simulation.');
          }
          return;
        }
        if (isLocalClusterDev() && relayDevWallRemoteCommand(command)) return;
        revertIdeumSimulationRequestRef.current();
        alert(
          'Remote touch controls are not enabled in this browser tab. Use the Malta touch tab (?maltaView=touch) or configure this PC as Ideum.',
        );
        return;
      }
      try {
        const result = await sendRemoteCommandToMaingear(role, command);
        if (!result?.deliveredToClients) {
          if (isLocalClusterDev() && relayDevWallRemoteCommand(command)) return;
          revertIdeumSimulationRequestRef.current();
          alert(
            'Command reached the backend, but no wall browser is listening. On Malta: keep the 85" tab open (?maltaView=wall). On CXC: open Maingear DCS and leave it running.',
          );
        }
      } catch (e) {
        revertIdeumSimulationRequestRef.current();
        console.warn(e);
        alert(e.message || 'Failed to send simulation command to Maingear.');
      }
    })();
  }, [ideumSimulationMirror, machineRole, maltaView, handleStopSimulation]);

  const handleIdeum07NavSelect = useCallback((cardId) => {
    const screenId = ideumKioskNav.getNavScreen(ideum07NavStack);
    const loadCatalog = ideumKioskNav.getNavLoadDesignCatalog(screenId, cardId);
    if (loadCatalog) {
      if (loadCatalog === IDEUM06_CATALOG) {
        fireKioskFocusFast('showVernova');
      } else if (loadCatalog === 'ref200Mw') {
        pendingIdeum07NavStackRef.current = [
          ideumKioskNav.NAV_ROOT,
          ideumKioskNav.DATA_CENTERS_HUB,
          ideumKioskNav.ADVANCED_ANALYSIS,
          ideumKioskNav.REFERENCE_ARCHITECTURES,
        ];
      } else if (loadCatalog === 'hd_aero_ideum') {
        pendingIdeum07NavStackRef.current =
          ideum07NavStack.length > 0
            ? [...ideum07NavStack]
            : [
                ideumKioskNav.NAV_ROOT,
                ideumKioskNav.DATA_CENTERS_HUB,
                ideumKioskNav.ADVANCED_ANALYSIS,
                ideumKioskNav.REFERENCE_ARCHITECTURES,
              ];
      }
      void loadDesignFromCatalog(loadCatalog);
      return;
    }
    const navClusterCmd = ideumKioskNav.getNavClusterCommand(screenId, cardId);
    if (navClusterCmd) {
      if (isDirectKioskFocusCommand(navClusterCmd)) {
        fireKioskFocusFast(navClusterCmd);
      } else {
        void sendIdeumClusterCommand(navClusterCmd);
      }
    }
    const drillTarget = ideumKioskNav.getNavDrillTarget(screenId, cardId);
    if (drillTarget) {
      if (isIdeumKiosk) {
        captureIdeum05ViewportForScreen(screenId);
      }
      const overlayCmd = ideumKioskNav.getOverlayClusterCommand(drillTarget);
      const controlsCmd = ideumKioskNav.getControlsClusterCommand(drillTarget);
      if (overlayCmd) {
        void sendIdeumClusterCommand(overlayCmd);
      } else if (controlsCmd) {
        void sendIdeumClusterCommand(controlsCmd);
      }
      setIdeum07NavStack((prev) => [...prev, drillTarget]);
    }
  }, [
    ideum07NavStack,
    ideumKioskNav,
    isIdeumKiosk,
    captureIdeum05ViewportForScreen,
    fireKioskFocusFast,
    loadDesignFromCatalog,
    sendIdeumClusterCommand,
  ]);

  const handleIdeum07NavBack = useCallback(() => {
    if (isIdeumKiosk) {
      captureIdeum05ViewportForScreen(ideumKioskNav.getNavScreen(ideum07NavStack));
    }
    setIdeum07NavStack((prev) => (prev.length > 1 ? prev.slice(0, -1) : prev));
  }, [isIdeumKiosk, ideum07NavStack, ideumKioskNav, captureIdeum05ViewportForScreen]);

  const applyIdeum05DesignOverlay = useCallback((loadedConfig, overlayScreenId) => {
    const { data } = loadedConfig || {};
    if (!data || !overlayScreenId) return;
    ideum05OverlayLoadedMetaRef.current = {
      remoteControlProfile: data.remoteControlProfile,
      remoteControlTarget: data.remoteControlTarget,
      globalSampleStep: data.globalSampleStep,
      perChartSampleStep: data.perChartSampleStep,
      playbackTimeRange: data.playbackTimeRange,
      quickScenarioButtons: data.quickScenarioButtons,
      hiddenDefaultQuickScenarios: data.hiddenDefaultQuickScenarios,
    };
    const dus = data.designUiSession;
    const loadedExpansion = normalizeDesignExpansion(dus?.designExpansion);
    if (data.canvasComponents) {
      const componentsWithStatus = data.canvasComponents.map((comp) => ({
        ...comp,
        status: comp.status === 'open' ? 'open' : 'idle',
        isTripped: false,
      }));
      setCanvasComponents(
        applyLoadedDesignExpansionToComponents(
          normalizeLoadedCanvasComponents(componentsWithStatus),
          loadedExpansion,
          dus?.designSectionVisibility,
        ),
      );
    }
    if (data.connections) {
      setConnections(data.connections);
    }
    setBusTransferSegments(normalizeBusTransferSegments(data.busTransferSegments));
    if (dus?.designSectionVisibility) {
      setDesignSectionVisibility(normalizeDesignSectionVisibility(dus.designSectionVisibility));
    }
    setDesignExpansion(loadedExpansion);
    setIdeumExpansionMirror({ ...loadedExpansion });
    const ss = data.systemState || {};
    if (ss.zoom != null) {
      const z = Number(ss.zoom);
      setZoom(
        Number.isFinite(z)
          ? Math.min(CANVAS_ZOOM_MAX, Math.max(CANVAS_ZOOM_MIN, z))
          : 1,
      );
    }
    if (isSavedViewportPoint(ss.pan)) setPan(ss.pan);
    if (isSavedViewportPoint(ss.panTop)) setPanTop(ss.panTop);
    if (isSavedViewportPoint(ss.panBottom)) setPanBottom(ss.panBottom);
    if (
      ss.zoom != null ||
      isSavedViewportPoint(ss.pan) ||
      isSavedViewportPoint(ss.panTop) ||
      isSavedViewportPoint(ss.panBottom)
    ) {
      setAutoFitUpperPane(false);
      ideum05NavViewportsRef.current = {
        ...ideum05NavViewportsRef.current,
        [overlayScreenId]: {
          zoom: ss.zoom != null ? clampCanvasZoom(ss.zoom) : zoomRef.current,
          pan: isSavedViewportPoint(ss.pan) ? { ...ss.pan } : { ...panRef.current },
          panTop: isSavedViewportPoint(ss.panTop)
            ? { ...ss.panTop }
            : { ...panTopRef.current },
          panBottom: isSavedViewportPoint(ss.panBottom)
            ? { ...ss.panBottom }
            : { ...panBottomRef.current },
        },
      };
    }
    if (
      data.canvasBlockTypeScale != null &&
      typeof data.canvasBlockTypeScale === 'object' &&
      !Array.isArray(data.canvasBlockTypeScale)
    ) {
      setCanvasBlockTypeScale(data.canvasBlockTypeScale);
    }
  }, [clampCanvasZoom]);

  const restoreIdeum05BaseSnapshot = useCallback(() => {
    const snap = ideum05BaseSnapshotRef.current;
    if (!snap) return;
    setCanvasComponents(snap.canvasComponents);
    setConnections(snap.connections);
    setDesignExpansion(snap.designExpansion);
    setDesignSectionVisibility(snap.designSectionVisibility);
    setIdeumExpansionMirror({ ...snap.designExpansion });
    setCanvasBlockTypeScale(snap.canvasBlockTypeScale);
    ideum05BaseSnapshotRef.current = null;
    ideum05OverlayLoadedMetaRef.current = null;
  }, []);

  useEffect(() => {
    if (!isIdeum05) return undefined;
    const overlayDir = getIdeum05OverlayDesignDir(ideum05NavScreen);
    const loadGen = ++ideum05OverlayLoadGenRef.current;

    if (overlayDir) {
      const clusterCmd = getIdeum05OverlayClusterCommand(ideum05NavScreen);
      if (clusterCmd) {
        void sendIdeumClusterCommand(clusterCmd);
      }
      if (!ideum05BaseSnapshotRef.current) {
        ideum05BaseSnapshotRef.current = {
          canvasComponents: canvasComponentsRef.current,
          connections,
          designExpansion,
          designSectionVisibility,
          canvasBlockTypeScale,
        };
      }
      (async () => {
        try {
          const res = await fetch(
            `${API_BASE_URL}/api/designs/catalog/${encodeURIComponent(overlayDir)}/load`,
          );
          if (!res.ok || loadGen !== ideum05OverlayLoadGenRef.current) return;
          const loadedConfig = await res.json();
          if (loadGen !== ideum05OverlayLoadGenRef.current) return;
          applyIdeum05DesignOverlay(loadedConfig, ideum05NavScreen);
        } catch (e) {
          console.warn('Ideum05 design overlay load failed', e);
        }
      })();
      return undefined;
    }

    if (ideum05BaseSnapshotRef.current) {
      restoreIdeum05BaseSnapshot();
    }
    return undefined;
    // Only react to nav screen changes — snapshot uses refs for latest canvas state.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isIdeum05, ideum05NavScreen]);

  useEffect(() => {
    if (!isIdeum05) {
      ideum05PrevNavScreenRef.current = null;
      return;
    }
    const screen = ideum05NavScreen;
    if (ideum05SkipViewportApplyRef.current) {
      ideum05SkipViewportApplyRef.current = false;
      ideum05PrevNavScreenRef.current = screen;
      return;
    }
    const prev = ideum05PrevNavScreenRef.current;
    if (prev !== null && prev !== screen) {
      applyIdeum05ViewportForScreen(screen);
    }
    ideum05PrevNavScreenRef.current = screen;
  }, [isIdeum05, ideum05NavScreen, applyIdeum05ViewportForScreen]);

  useEffect(() => {
    if (!isIdeumKiosk) {
      return;
    }
    const screen = ideum07NavScreen;
    if (ideum05SkipViewportApplyRef.current) {
      ideum05SkipViewportApplyRef.current = false;
      ideum05PrevNavScreenRef.current = screen;
      return;
    }
    const prev = ideum05PrevNavScreenRef.current;
    if (prev !== null && prev !== screen) {
      applyIdeum05ViewportForScreen(screen);
    }
    ideum05PrevNavScreenRef.current = screen;
  }, [isIdeumKiosk, ideum07NavScreen, applyIdeum05ViewportForScreen]);

  useEffect(() => {
    if (!isHdAeroIdeumLoaded || isIdeum05) return;
    void sendIdeumClusterCommand('loadHdAero');
  }, [isHdAeroIdeumLoaded, isIdeum05, sendIdeumClusterCommand]);

  useEffect(() => {
    if (!isRef200MwShell) return;
    void sendIdeumClusterCommand('loadP2R18');
  }, [isRef200MwShell, currentConfigName, sendIdeumClusterCommand]);

  useEffect(() => {
    if (!isIdeum05 || !isIdeum05ControlsScreen(ideum05NavScreen)) return;
    void sendIdeumClusterCommand('loadP2R18');
  }, [isIdeum05, ideum05NavScreen, sendIdeumClusterCommand]);

  useEffect(() => {
    if (!isP2R18IdeumLoaded) return;
    void sendIdeumClusterCommand('loadP2R18');
  }, [isP2R18IdeumLoaded, sendIdeumClusterCommand]);

  const applyHdAeroBreakerPreset = useCallback(
    async (presetName) => {
      if (!presetName || !designApiPath) return;
      if (!isHDAeroDesign({ name: currentConfigName, csv_status: { design_catalog_rel: designApiPath } })) {
        return;
      }
      const ens =
        designEnsembles.find((e) => e.id === HD_AERO_ENSEMBLE_ID) ||
        null;
      if (!ens) {
        console.warn('HD_Aero preset skipped — ensemble "all" not found');
        return;
      }

      setRightRailCollapsed(false);
      setRightRailGridPeek(true);

      const sameDesignEnsemble =
        simulationMetadataRef.current?.ensembleId === HD_AERO_ENSEMBLE_ID
        && simulationDesignPathRef.current === designApiPath;
      if (!sameDesignEnsemble) {
        await handleSelectEnsemble(ens);
      }
      await handleActivateNamedSimulationConfig(presetName);
    },
    [
      designApiPath,
      currentConfigName,
      designEnsembles,
      handleSelectEnsemble,
    ],
  );

  /** Open both stub CBs, stop playback, and activate the HD ensemble preset. */
  const applyHdAeroDefaultState = useCallback(async () => {
    if (!designApiPath) return false;
    if (!isHDAeroDesign({ name: currentConfigName, csv_status: { design_catalog_rel: designApiPath } })) {
      return false;
    }

    handleStopSimulation();
    setHdAeroChartEvents([]);
    setCanvasComponents((prev) => hdAeroBreakersOpenUpdate(prev));
    setRightRailCollapsed(false);
    setRightRailGridPeek(true);

    if (ensemblesHydratedForPathRef.current !== designApiPath || !designEnsembles.length) {
      pendingHdAeroInitRef.current = true;
      return false;
    }

    const ens = designEnsembles.find((e) => e.id === HD_AERO_ENSEMBLE_ID);
    if (!ens) {
      pendingHdAeroInitRef.current = true;
      return false;
    }

    pendingHdAeroInitRef.current = false;
    const sameDesignEnsemble =
      simulationMetadataRef.current?.ensembleId === HD_AERO_ENSEMBLE_ID
      && simulationDesignPathRef.current === designApiPath;
    if (!sameDesignEnsemble) {
      await handleSelectEnsemble(ens);
    }
    await handleActivateNamedSimulationConfig(HD_AERO_DEFAULT_PRESET);
    return true;
  }, [
    designApiPath,
    currentConfigName,
    designEnsembles,
    handleSelectEnsemble,
    handleStopSimulation,
  ]);

  const maybeApplyHdAeroBreakerPreset = useCallback(
    (componentId, updates) => {
      if (!isHDAeroDesign({ name: currentConfigName, csv_status: { design_catalog_rel: designApiPath } })) {
        return;
      }
      if (updates?.status == null && updates?.initialSimStatus === undefined) return;

      const comp = canvasComponentsRef.current.find((c) => c.id === componentId);
      if (comp?.type !== INTERACTIVE_STUB_BREAKER_TYPE) return;
      if (componentId !== HD_AERO_CB_A_ID && componentId !== HD_AERO_CB_B_ID) return;

      if (isHdAeroBreakerClosing(comp, updates)) {
        setHdAeroChartEvents((prev) => [
          ...prev,
          {
            id: `${componentId}-${simulationTimeRef.current}-${prev.length}`,
            cbId: componentId,
            time: simulationTimeRef.current,
            label: labelForHdAeroCbEvent(componentId),
          },
        ]);
      }

      const nextComponents = canvasComponentsRef.current.map((c) =>
        c.id === componentId ? { ...c, ...updates } : c,
      );
      const preset = resolveHdAeroPresetFromBreakers(nextComponents, componentId);
      if (preset) {
        void applyHdAeroBreakerPreset(preset);
      }
    },
    [applyHdAeroBreakerPreset, currentConfigName, designApiPath],
  );

  useEffect(() => {
    if (!pendingHdAeroInitRef.current) return;
    if (!designApiPath || !csvStatus?.use_design_dir) return;
    if (!isHDAeroDesign({ name: currentConfigName, csv_status: { design_catalog_rel: designApiPath } })) {
      return;
    }
    if (ensemblesHydratedForPathRef.current !== designApiPath) return;
    if (!designEnsembles.length) return;

    const ens = designEnsembles.find((e) => e.id === HD_AERO_ENSEMBLE_ID);
    if (!ens) return;

    void applyHdAeroDefaultState();
  }, [
    designApiPath,
    csvStatus?.use_design_dir,
    currentConfigName,
    designEnsembles,
    applyHdAeroDefaultState,
  ]);

  const handleCanvasUpdateComponent = useCallback((componentId, updates) => {
    handleUpdateComponent(componentId, updates);
    maybeApplyHdAeroBreakerPreset(componentId, updates);
    if (!mirrorHdAeroBreakersToMaingear || updates?.status == null) return;
    const comp = canvasComponentsRef.current.find((c) => c.id === componentId);
    if (comp?.type !== INTERACTIVE_STUB_BREAKER_TYPE) return;
    void sendIdeumClusterCommand('toggleInteractiveBreaker', {
      componentId,
      status: updates.status,
    });
  }, [handleUpdateComponent, maybeApplyHdAeroBreakerPreset, mirrorHdAeroBreakersToMaingear, sendIdeumClusterCommand]);

  const handleMvupsFlatUnifiedCollapse = useCallback((collapsed) => {
    setCanvasComponents((prev) => applyMvupsFlatUnifiedCollapseToComponents(prev, collapsed));
    setDesignExpansion((prev) => ({
      ...prev,
      breakersCompact: !!collapsed,
      peripheralsCompact: !!collapsed,
    }));
  }, []);

  const publishExpansionApplied = useCallback((expansion, expansionKey, requestId) => {
    const message = {
      type: 'expansion_applied',
      expansionKey,
      requestId: requestId ?? null,
      breakersCompact: expansion.breakersCompact !== false,
      peripheralsCompact: expansion.peripheralsCompact !== false,
    };
    postDevWallExpansionApplied(message);
    void broadcastClusterMessage(message).catch(() => {});
  }, []);

  const settleExpansionAfterPaint = useCallback((expansion, expansionKey, requestId) => {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        publishExpansionApplied(expansion, expansionKey, requestId);
      });
    });
  }, [publishExpansionApplied]);

  const handleDesignExpansionChange = useCallback((key, expanded, pane) => {
    setDesignExpansion((prev) => {
      const stackedBreakers =
        key === 'breakers' && pane && designHasStackedBreakerExpansion(canvasComponentsRef.current);
      const next = normalizeDesignExpansion(
        stackedBreakers
          ? {
              ...prev,
              ...(pane === 'lower'
                ? { breakersCompactLower: !expanded }
                : { breakersCompactUpper: !expanded }),
            }
          : {
              ...prev,
              ...(key === 'breakers'
                ? { breakersCompact: !expanded, breakersCompactUpper: !expanded, breakersCompactLower: !expanded }
                : { peripheralsCompact: !expanded }),
            },
      );
      setCanvasComponents((comps) => {
        if (key === 'peripherals') {
          return applyPeripheralsExpansionToComponents(comps, next.peripheralsCompact);
        }
        if (stackedBreakers) {
          return applyBreakersExpansionForPane(comps, next, pane);
        }
        return applyBreakersExpansionToComponents(comps, next);
      });
      settleExpansionAfterPaint(next, key, null);
      return next;
    });
  }, [settleExpansionAfterPaint]);

  const handleRemoteExpansionToggle = useCallback((expansionKey, absoluteCompact, requestId) => {
    setDesignExpansion((prev) => {
      const toggledCompact = typeof absoluteCompact === 'boolean'
        ? absoluteCompact
        : (expansionKey === 'breakers' ? !prev.breakersCompact : !prev.peripheralsCompact);
      const next = normalizeDesignExpansion(
        expansionKey === 'breakers'
          ? {
              ...prev,
              breakersCompact: toggledCompact,
              breakersCompactUpper: toggledCompact,
              breakersCompactLower: toggledCompact,
            }
          : {
              ...prev,
              peripheralsCompact: toggledCompact,
            },
      );
      setCanvasComponents((comps) => (
        expansionKey === 'breakers'
          ? applyBreakersExpansionToComponents(comps, next)
          : applyPeripheralsExpansionToComponents(comps, next.peripheralsCompact)
      ));
      settleExpansionAfterPaint(next, expansionKey, requestId ?? null);
      return next;
    });
  }, [settleExpansionAfterPaint]);

  useEffect(() => {
    if (!normalizeDesignSectionVisibility(designSectionVisibility).showMvupsFlatSchematic) return;
    const repairCollapsed = getMvupsFlatCollapseRepairCollapsed(canvasComponents);
    if (repairCollapsed === null) return;
    setCanvasComponents((prev) => applyMvupsFlatUnifiedCollapseToComponents(prev, repairCollapsed));
    setDesignExpansion((prev) => ({
      ...prev,
      breakersCompact: !!repairCollapsed,
      peripheralsCompact: !!repairCollapsed,
    }));
  }, [canvasComponents, designSectionVisibility]);

  const stopLiveRtdsStream = useCallback(() => {
    stopLiveRtdsRef.current?.();
    stopLiveRtdsRef.current = null;
    setLiveRtdsSeries(emptyLiveRtdsSeries());
    void stopLiveRtdsApi().catch(() => {});
  }, []);

  const applyNoBessNoStatcomCanvas = useCallback(() => {
    const presetName = 'noBessNoStatcom';
    const sectionVisibility = resolveQuickScenarioDesignVisibility(presetName);
    if (sectionVisibility) {
      setDesignSectionVisibility(sectionVisibility);
    }
    const branchCollapsed = quickScenarioBranchCollapsed[presetName] ?? true;
    const visibilityForCollapse = sectionVisibility ?? designSectionVisibility;
    setCanvasComponents((prev) =>
      applyQuickScenarioBranchCollapseToComponents(
        prev,
        visibilityForCollapse,
        branchCollapsed,
        presetName,
        designExpansion,
      ),
    );
  }, [
    quickScenarioBranchCollapsed,
    designSectionVisibility,
    designExpansion,
  ]);

  /** Default P2R_18 wall state: conf3 layout, baseline canvas only (no plots, simulation off). */
  const applyP2R18DefaultState = useCallback(async () => {
    if (suppressP2R18DefaultInitRef.current) return false;
    if (!designApiPath) return false;
    if (!isP2R18Design({ name: currentConfigName, csv_status: { design_catalog_rel: designApiPath } })) {
      return false;
    }

    if (ensemblesHydratedForPathRef.current !== designApiPath || !designEnsembles.length) {
      pendingP2R18InitRef.current = true;
      return false;
    }

    const ensemble = resolveDesignEnsemble(designEnsembles, P2R18_ENSEMBLE_ID);
    if (!ensemble) {
      pendingP2R18InitRef.current = true;
      return false;
    }

    pendingP2R18InitRef.current = false;

    const sameDesignEnsemble =
      simulationMetadataRef.current?.ensembleId === ensemble.id
      && simulationDesignPathRef.current === designApiPath;
    if (!sameDesignEnsemble) {
      await handleSelectEnsemble(ensemble);
    }

    const shortcut = quickScenarioButtons.find((b) => b.presetName === P2R18_DEFAULT_PRESET);
    await applyP2r18DesignOnlyPresetRef.current(P2R18_DEFAULT_PRESET, shortcut ?? null);

    setQuickScenarioDesignPrimedPreset(null);
    setRightRailGridPeek(true);
    return true;
  }, [
    designApiPath,
    currentConfigName,
    designEnsembles,
    quickScenarioButtons,
    handleSelectEnsemble,
  ]);

  useEffect(() => {
    if (suppressP2R18DefaultInitRef.current) return;
    if (!pendingP2R18InitRef.current) return;
    if (!designApiPath || !csvStatus?.use_design_dir) return;
    if (!isP2R18Design({ name: currentConfigName, csv_status: { design_catalog_rel: designApiPath } })) {
      return;
    }
    if (ensemblesHydratedForPathRef.current !== designApiPath) return;
    if (!designEnsembles.length) return;

    const ensemble = resolveDesignEnsemble(designEnsembles, P2R18_ENSEMBLE_ID);
    if (!ensemble) return;

    void applyP2R18DefaultState();
  }, [
    designApiPath,
    csvStatus?.use_design_dir,
    currentConfigName,
    designEnsembles,
    applyP2R18DefaultState,
  ]);

  const handleLiveRtds = useCallback(async () => {
    if (!designApiPath) {
      alert('Load a design first.');
      return;
    }

    stopLiveRtdsStream();
    handleStopSimulation();

    applyNoBessNoStatcomCanvas();

    const noBessShortcut = quickScenarioButtons.find((b) => b.presetName === 'noBessNoStatcom');
    if (noBessShortcut?.targetType === 'ensemble' && noBessShortcut.ensembleId) {
      const ensemble = resolveDesignEnsemble(designEnsembles, noBessShortcut.ensembleId);
      if (ensemble && simulationMetadata?.ensembleId !== ensemble.id) {
        await handleSelectEnsemble(ensemble);
      }
    }

    handleWorkspaceLayoutPresetChange('conf4');

    setOpenCharts([]);
    setChartStacks([]);
    setPerChartSampleStep({});
    setActiveNamedSimulationConfig(null);
    setQuickScenarioDesignPrimedPreset(null);

    setOpenCharts(buildLiveRtdsOpenCharts());
    setLiveRtdsSeries({ active: true, W: [], Tm: [], Te: [] });

    const liveShortcut =
      quickScenarioButtons.find((b) => b.presetName === LIVE_RTDS_PRESET) ?? {
        id: 'live-rtds',
        label: 'Live RTDS',
        icon: '📡',
        color: LIVE_RTDS_COLOR,
        presetName: LIVE_RTDS_PRESET,
        targetType: 'ensemble',
        ensembleId: 'all',
      };
    setActiveQuickScenarioPlaying(liveShortcut);

    stopLiveRtdsRef.current = connectLiveRtds(
      (sample) => {
        setLiveRtdsSeries((prev) => ({
          ...prev,
          active: true,
          W: appendLiveRtdsPoint(prev.W, sample.t, sample.W),
          Tm: appendLiveRtdsPoint(prev.Tm, sample.t, sample.Tm),
          Te: appendLiveRtdsPoint(prev.Te, sample.t, sample.Te),
        }));
      },
      (message, debug) => {
        showRtdsLiveError(message, debug);
      },
    );
  }, [
    designApiPath,
    stopLiveRtdsStream,
    applyNoBessNoStatcomCanvas,
    quickScenarioButtons,
    designEnsembles,
    simulationMetadata?.ensembleId,
    handleSelectEnsemble,
    handleWorkspaceLayoutPresetChange,
  ]);

  useEffect(() => () => stopLiveRtdsStream(), [stopLiveRtdsStream]);

  useEffect(() => {
    p2r18CanvasPresetRef.current = p2r18CanvasPreset;
  }, [p2r18CanvasPreset]);

  const isActiveP2R18Design = useCallback(
    () =>
      isP2R18Design({
        name: currentConfigName,
        csv_status: { design_catalog_rel: designApiPath },
      }),
    [currentConfigName, designApiPath],
  );

  const isActiveP2RChilDesign = useCallback(
    () =>
      isP2RChilDesign({
        name: currentConfigName,
        csv_status: { design_catalog_rel: designApiPath },
      }),
    [currentConfigName, designApiPath],
  );

  useEffect(() => {
    if (!openCharts.some(isRscadWallChart)) return;
    if (workspaceLayoutPreset !== 'conf3') {
      handleWorkspaceLayoutPresetChange('conf3');
    }
  }, [openCharts, workspaceLayoutPreset, handleWorkspaceLayoutPresetChange]);

  useEffect(() => {
    if (!pendingRscadWallRef.current) return;
    if (!isActiveP2RChilDesign()) return;
    pendingRscadWallRef.current = false;
    rscadWallShownRef.current = true;
    handleWorkspaceLayoutPresetChange('conf3');
    setChartStacks([]);
    setPerChartSampleStep({});
    setOpenCharts(buildRscadWallOpenCharts());
    const queued = rscadPendingSamplesRef.current.splice(0);
    setLiveRtdsSeries((prev) => {
      const start = prev?.loadDemand ? { ...prev, active: true } : emptyRscadWallSeries();
      return queued.reduce((series, sample) => appendRscadWallSample(series, sample), start);
    });
  }, [currentConfigName, designApiPath, isActiveP2RChilDesign, handleWorkspaceLayoutPresetChange]);

  const applyP2r18DesignOnlyPreset = useCallback(
    async (presetName, effectiveShortcut) => {
      const keepRscadWall = openChartsRef.current.some(isRscadWallChart);
      if (!keepRscadWall) {
        stopLiveRtdsStream();
        handleStopSimulation();
        setOpenCharts([]);
        setChartStacks([]);
        setPerChartSampleStep({});
        setActiveNamedSimulationConfig(null);
        activeNamedSimulationConfigRef.current = null;
        setLastNamedPresetForUi(null);
        setQuickScenarioDesignPrimedPreset(null);
      }
      handleWorkspaceLayoutPresetChange('conf3');
      setP2r18CanvasPreset(presetName);
      p2r18CanvasPresetRef.current = presetName;

      const sectionVisibility = resolveQuickScenarioDesignVisibility(presetName);
      const visibilityForCollapse = sectionVisibility ?? designSectionVisibility;
      if (sectionVisibility) {
        setDesignSectionVisibility(sectionVisibility);
      }
      const branchCollapsed = quickScenarioBranchCollapsed[presetName] ?? true;
      setCanvasComponents((prev) =>
        applyQuickScenarioBranchCollapseToComponents(
          prev,
          visibilityForCollapse,
          branchCollapsed,
          presetName,
          designExpansion,
        ),
      );
      if (
        sectionVisibility?.showMvupsFlatSchematic
        || visibilityForCollapse?.showMvupsFlatSchematic
      ) {
        setDesignExpansion((prev) => ({
          ...prev,
          breakersCompact: branchCollapsed,
          peripheralsCompact: branchCollapsed,
        }));
      }

      if (effectiveShortcut) {
        setActiveQuickScenarioPlaying(effectiveShortcut);
      }
      setRightRailCollapsed(true);
    },
    [
      stopLiveRtdsStream,
      handleStopSimulation,
      handleWorkspaceLayoutPresetChange,
      designSectionVisibility,
      quickScenarioBranchCollapsed,
      designExpansion,
    ],
  );

  const applyP2r18PlotsForPreset = useCallback(
    async (presetName, effectiveShortcut) => {
      if (!presetName || !designApiPath) return false;
      stopLiveRtdsStream();
      handleStopSimulation();
      handleWorkspaceLayoutPresetChange('conf3');
      setP2r18CanvasPreset(presetName);
      p2r18CanvasPresetRef.current = presetName;

      const ensemble =
        resolveDesignEnsemble(designEnsembles, P2R18_ENSEMBLE_ID)
        || resolveDesignEnsemble(designEnsembles, 'all')
        || resolveDesignEnsemble(designEnsembles, 'all_');
      if (!ensemble) {
        alert('P2R_18 ensemble not found.');
        return false;
      }
      const sameDesignEnsemble =
        simulationMetadataRef.current?.ensembleId === ensemble.id
        && simulationDesignPathRef.current === designApiPath;
      if (!sameDesignEnsemble) {
        await handleSelectEnsemble(ensemble);
      }
      const presetOk = await handleActivateNamedSimulationConfig(presetName);
      if (!presetOk) return false;
      if (effectiveShortcut) {
        setActiveQuickScenarioPlaying(effectiveShortcut);
      }
      setRightRailCollapsed(false);
      await restartSimulationPlaybackFromStartRef.current?.();
      return true;
    },
    [
      designApiPath,
      designEnsembles,
      stopLiveRtdsStream,
      handleStopSimulation,
      handleWorkspaceLayoutPresetChange,
      handleSelectEnsemble,
      handleActivateNamedSimulationConfig,
    ],
  );

  const handleShowPlotsForCurrentP2R18Design = useCallback(async () => {
    if (!isActiveP2R18Design()) return false;
    const preset =
      p2r18CanvasPresetRef.current
      || inferP2R18DesignPresetFromVisibility(
        designSectionVisibility,
        mvupsDampingMode,
        namedSimulationConfigs,
      );
    const shortcut =
      quickScenarioButtons.find((b) => b.presetName === preset)
      || quickScenarioButtons.find((b) => {
        if (!isMvupsQuickScenarioShortcut(b)) return false;
        return resolveMvupsPresetForMode(mvupsDampingMode, namedSimulationConfigs) === preset;
      })
      || {
        id: `plots-${preset}`,
        label: preset,
        presetName: preset,
        targetType: 'ensemble',
        ensembleId: P2R18_ENSEMBLE_ID,
      };
    return applyP2r18PlotsForPreset(preset, shortcut);
  }, [
    isActiveP2R18Design,
    designSectionVisibility,
    mvupsDampingMode,
    namedSimulationConfigs,
    quickScenarioButtons,
    applyP2r18PlotsForPreset,
  ]);

  const handleQuickScenarioPlotsClick = useCallback(async () => {
    await handleShowPlotsForCurrentP2R18Design();
  }, [handleShowPlotsForCurrentP2R18Design]);

  useEffect(() => {
    applyP2r18DesignOnlyPresetRef.current = applyP2r18DesignOnlyPreset;
    handleShowPlotsForCurrentP2R18DesignRef.current = handleShowPlotsForCurrentP2R18Design;
  }, [applyP2r18DesignOnlyPreset, handleShowPlotsForCurrentP2R18Design]);

  const handleQuickScenarioShortcutClick = async (shortcut) => {
    if (!shortcut?.presetName || !designApiPath) return;
    if (shortcut.presetName === LIVE_RTDS_PRESET) {
      await handleLiveRtds();
      return;
    }

    const presetName = isMvupsQuickScenarioShortcut(shortcut)
      ? resolveMvupsPresetForMode(mvupsDampingMode, namedSimulationConfigs)
      : shortcut.presetName;
    const effectiveShortcut =
      presetName === shortcut.presetName ? shortcut : { ...shortcut, presetName };

    if (
      (isActiveP2R18Design() || isActiveP2RChilDesign())
      && isP2R18QuickScenarioPreset(presetName)
      && !isQuickScenarioResetPreset(presetName)
    ) {
      await applyP2r18DesignOnlyPreset(presetName, effectiveShortcut);
      setRightRailCollapsed(false);
      setRightRailGridPeek(true);
      return;
    }

    stopLiveRtdsStream();
    handleWorkspaceLayoutPresetChange('conf3');

    const isPlaceholder =
      isQuickScenarioPlaceholderPreset(presetName) &&
      !namedSimulationConfigs.includes(presetName);
    const isDesignFirst = isQuickScenarioDesignFirstPreset(presetName);
    const isSecondDesignFirstClick =
      isDesignFirst && quickScenarioDesignPrimedPreset === presetName;

    if (
      quickScenarioDesignPrimedPreset &&
      quickScenarioDesignPrimedPreset !== presetName
    ) {
      setQuickScenarioDesignPrimedPreset(null);
    }

    const sectionVisibility = resolveQuickScenarioDesignVisibility(presetName);
    const visibilityForCollapse = sectionVisibility ?? designSectionVisibility;
    if (sectionVisibility) {
      setDesignSectionVisibility(sectionVisibility);
    }
    const branchCollapsed = quickScenarioBranchCollapsed[presetName] ?? true;
    setCanvasComponents((prev) =>
      applyQuickScenarioBranchCollapseToComponents(
        prev,
        visibilityForCollapse,
        branchCollapsed,
        presetName,
        designExpansion,
      ),
    );
    if (
      sectionVisibility?.showMvupsFlatSchematic ||
      visibilityForCollapse?.showMvupsFlatSchematic
    ) {
      setDesignExpansion((prev) => ({
        ...prev,
        breakersCompact: branchCollapsed,
        peripheralsCompact: branchCollapsed,
      }));
    }

    if (isQuickScenarioResetPreset(presetName)) {
      handleStopSimulation();
      setOpenCharts([]);
      setChartStacks([]);
      setPerChartSampleStep({});
      setActiveNamedSimulationConfig(null);
      setQuickScenarioDesignPrimedPreset(null);
      setActiveQuickScenarioPlaying(effectiveShortcut);
      return;
    }

    // "No Bess No Statcom" needs two clicks (design, then charts) — local and Ideum remote alike.
    if (isDesignFirst && !isSecondDesignFirstClick) {
      handleStopSimulation();
      setOpenCharts([]);
      setChartStacks([]);
      setPerChartSampleStep({});
      setActiveNamedSimulationConfig(null);
      setQuickScenarioDesignPrimedPreset(presetName);
      setActiveQuickScenarioPlaying(effectiveShortcut);
      return;
    }

    if (isSecondDesignFirstClick) {
      setQuickScenarioDesignPrimedPreset(null);
    }

    if (!isPlaceholder && !isDesignFirst) {
      handleStopSimulation();
    }
    if (isPlaceholder) {
      setActiveQuickScenarioPlaying(effectiveShortcut);
      return;
    }
    try {
      if (effectiveShortcut.targetType === 'ensemble' && effectiveShortcut.ensembleId) {
        const ensemble = resolveDesignEnsemble(designEnsembles, effectiveShortcut.ensembleId);
        if (!ensemble) {
          alert('This ensemble no longer exists in the design.');
          return;
        }
        const sameDesignEnsemble =
          simulationMetadata?.ensembleId === ensemble.id
          && simulationDesignPathRef.current === designApiPath;
        if (!sameDesignEnsemble) {
          await handleSelectEnsemble(ensemble);
        }
        const ensembleOk = await handleActivateNamedSimulationConfig(presetName);
        if (ensembleOk) {
          await restartSimulationPlaybackFromStart();
          setActiveQuickScenarioPlaying(effectiveShortcut);
        }
        return;
      }
      const simId = effectiveShortcut.simulationId;
      if (!simId) return;
      const onThisSim =
        !simulationMetadata?.isEnsemble && simulationMetadata?.id === simId;
      if (!onThisSim) {
        await handleRunSimulation(simId);
      }
      const presetOk = await handleActivateNamedSimulationConfig(presetName);
      if (presetOk) {
        await restartSimulationPlaybackFromStart();
        setActiveQuickScenarioPlaying(effectiveShortcut);
      }
    } catch (e) {
      console.warn(e);
      alert(e.message || 'Failed to load scenario shortcut');
    }
  };

  const handleIdeum05Reset = useCallback(async () => {
    await handleIdeumControlButtonClick({ command: 'reset' });
  }, [handleIdeumControlButtonClick]);

  const handleIdeum05LiveRtds = useCallback(async () => {
    await handleIdeumControlButtonClick({ command: 'liveRtds' });
  }, [handleIdeumControlButtonClick]);

  const showWind02Canvas = useCallback(() => {
    windWallBlankRef.current = false;
    handleWorkspaceLayoutPresetChange('conf5');
    setDesignSectionVisibility(normalizeDesignSectionVisibility({
      showUpper: true,
      showLower: true,
      hideBranches: [],
      canvasExternalPrimaryLabels: true,
    }));
    setViewMode('customer');
  }, [handleWorkspaceLayoutPresetChange]);

  const clearWind02Plots = useCallback(() => {
    windPlotsHeldRef.current = true;
    handleStopSimulation();
    setOpenCharts([]);
    setChartStacks([]);
    setPerChartSampleStep({});
  }, [handleStopSimulation]);

  /** Baseline tile: wind drawing on the wall, charts closed. */
  const applyWind02RemoteAddBessOnly = useCallback(async () => {
    const loadedSnap = {
      name: currentConfigName,
      design_catalog_rel: designApiPath,
      csv_status: { design_catalog_rel: designApiPath },
    };
    if (!designApiPath || !isWind02Design(loadedSnap)) {
      return false;
    }
    showWind02Canvas();
    clearWind02Plots();
    return true;
  }, [
    clearWind02Plots,
    currentConfigName,
    designApiPath,
    showWind02Canvas,
  ]);

  /** FPO tile: open the wind ensemble plots on the drawing. */
  const applyWind02ShowPlots = useCallback(async () => {
    const loadedSnap = {
      name: currentConfigName,
      design_catalog_rel: designApiPath,
      csv_status: { design_catalog_rel: designApiPath },
    };
    if (!designApiPath || !isWind02Design(loadedSnap)) {
      return false;
    }

    windPlotsHeldRef.current = false;
    showWind02Canvas();
    setRightRailCollapsed(false);
    setRightRailGridPeek(true);

    const ensemble = resolveDesignEnsemble(designEnsembles, 's14_');
    if (!ensemble) {
      console.warn('[wind02] show plots: ensemble s14_ not found');
      return false;
    }
    const sameEnsemble =
      simulationMetadata?.ensembleId === ensemble.id
      && simulationDesignPathRef.current === designApiPath;
    if (!sameEnsemble) {
      await handleSelectEnsemble(ensemble);
    }

    const presetOk = await handleActivateNamedSimulationConfig('all');
    if (presetOk) {
      handleStopSimulation();
    }
    return presetOk;
  }, [
    currentConfigName,
    designApiPath,
    designEnsembles,
    handleActivateNamedSimulationConfig,
    handleSelectEnsemble,
    handleStopSimulation,
    showWind02Canvas,
    simulationMetadata?.ensembleId,
  ]);

  const applyWind02RemoteAddBessOnlyRef = useRef(applyWind02RemoteAddBessOnly);
  const applyWind02ShowPlotsRef = useRef(applyWind02ShowPlots);
  useEffect(() => {
    applyWind02RemoteAddBessOnlyRef.current = applyWind02RemoteAddBessOnly;
  }, [applyWind02RemoteAddBessOnly]);
  useEffect(() => {
    applyWind02ShowPlotsRef.current = applyWind02ShowPlots;
  }, [applyWind02ShowPlots]);

  const blankWind02Wall = useCallback(() => {
    windWallBlankRef.current = true;
    clearWind02Plots();
    setDesignSectionVisibility(normalizeDesignSectionVisibility({
      showUpper: false,
      showLower: false,
      hideBranches: [],
      canvasExternalPrimaryLabels: true,
    }));
  }, [clearWind02Plots]);

  const handleRemoteClusterCommand = async (command, payload) => {
    if (!command) return;

    // Transport commands — work on any Maingear design with a loaded simulation;
    // do not require remoteControlProfile.commands entries (unlike scenario presets).
    if (command === 'startSimulation') {
      await restartSimulationPlaybackFromStart();
      return;
    }
    if (command === 'startSimulationLoop') {
      handleStartSimulationWithLoopRef.current();
      return;
    }
    if (command === 'stopSimulation') {
      handleStopSimulation();
      return;
    }
    if (command === 'setSimulationSpeed') {
      const speed = normalizeSimulationSpeed(payload?.speed, 1);
      handleSetSimulationSpeedRef.current(speed);
      return;
    }
    if (command === 'reset') {
      const onWind = isWind02Design({
        name: currentConfigName,
        design_catalog_rel: designApiPath,
        csv_status: { design_catalog_rel: designApiPath },
      });
      if (onWind) {
        blankWind02Wall();
        return;
      }
      const resetShortcut =
        quickScenarioButtons.find((b) => isQuickScenarioResetPreset(b.presetName)) ?? {
          id: 'remote-reset',
          label: 'Reset',
          icon: '↺',
          color: '#47413e',
          presetName: 'Reset',
          targetType: 'ensemble',
          ensembleId: 'all_',
        };
      await handleQuickScenarioShortcutClick(resetShortcut);
      return;
    }
    if (command === 'liveRtds') {
      await handleLiveRtds();
      return;
    }
    if (command === RSCAD_CHARTS_OPEN_COMMAND || command === RSCAD_METER_SAMPLE_COMMAND) {
      const onChil = isP2RChilDesign({
        name: currentConfigName,
        design_catalog_rel: designApiPath,
        csv_status: { design_catalog_rel: designApiPath },
      });
      const showRscadWall = (resetSeries) => {
        handleWorkspaceLayoutPresetChange('conf3');
        setChartStacks([]);
        setPerChartSampleStep({});
        setOpenCharts(buildRscadWallOpenCharts());
        if (resetSeries) {
          rscadPendingSamplesRef.current = [];
          setLiveRtdsSeries(emptyRscadWallSeries());
        } else {
          setLiveRtdsSeries((prev) => (prev?.loadDemand ? { ...prev, active: true } : emptyRscadWallSeries()));
        }
      };
      if (!onChil) {
        pendingRscadWallRef.current = true;
        if (command === RSCAD_METER_SAMPLE_COMMAND && payload) {
          const queued = rscadPendingSamplesRef.current;
          if (queued.length < 400) queued.push(payload);
        }
        if (!rscadChilLoadRef.current) {
          rscadChilLoadRef.current = true;
          try {
            const res = await fetch(
              `${API_BASE_URL}/api/designs/catalog/${encodeURIComponent(IDEUM05_P2R_CHIL_MAINGEAR_CATALOG)}/load`,
            );
            if (res.ok) {
              const loadedConfig = await res.json();
              loadSkipSessionRestoreRef.current = true;
              handleConfigurationLoadedRef.current?.(loadedConfig);
            }
          } catch (e) {
            console.warn('rscad wall: p2r_chil load failed', e);
          } finally {
            rscadChilLoadRef.current = false;
          }
        }
        return;
      }
      if (command === RSCAD_CHARTS_OPEN_COMMAND) {
        rscadWallShownRef.current = true;
        showRscadWall(true);
        return;
      }
      if (!rscadWallShownRef.current) {
        rscadWallShownRef.current = true;
        showRscadWall(false);
      }
      if (payload) {
        setLiveRtdsSeries((prev) => appendRscadWallSample(prev, payload));
      }
      return;
    }
    if (command === 'showPlotsForCurrentDesign') {
      await handleShowPlotsForCurrentP2R18DesignRef.current();
      return;
    }
    if (command === SHOW_WIND02_PLOTS_IDEUM_COMMAND) {
      const loadedSnap = {
        name: currentConfigName,
        design_catalog_rel: designApiPath,
        csv_status: { design_catalog_rel: designApiPath },
      };
      windPlotsHeldRef.current = false;
      windWallBlankRef.current = false;
      pendingWind02AddBessRef.current = false;
      if (!isWind02Design(loadedSnap)) {
        pendingWind02PlotsRef.current = true;
        await handleRemoteClusterCommand('loadWind02');
        return;
      }
      pendingWind02PlotsRef.current = false;
      await applyWind02ShowPlotsRef.current();
      return;
    }
    if (command === 'toggleSimulation') {
      if (simulationRunningRef.current) {
        handleStopSimulation();
      } else {
        await restartSimulationPlaybackFromStart();
      }
      return;
    }
    if (command === 'resetHdAero') {
      if (
        isHDAeroDesign({
          name: currentConfigName,
          design_catalog_rel: designApiPath,
          csv_status: { design_catalog_rel: designApiPath },
        })
      ) {
        await applyHdAeroDefaultState();
      }
      return;
    }
    if (command === 'openDataExploration') {
      fireKioskFocusFast('showDcs');
      if (typeof window !== 'undefined') {
        applyMartinStudyHandoff(payload);
        applyWacoLoadTierHandoff(payload);
        applyExploreSyncHandoff(payload?.exploreSync);
        try {
          window.sessionStorage.setItem('dcs.configurator.pendingIdeumTab', 'data-exploration');
        } catch (_) {
          /* ignore */
        }
        handleOpenConfiguratorRef.current('ideum');
        window.dispatchEvent(
          new CustomEvent('dcs:configurator-ideum-tab', {
            detail: { tab: 'data-exploration' },
          }),
        );
      } else {
        handleOpenConfiguratorRef.current('ideum');
      }
      return;
    }
    if (command === 'openExploreData') {
      fireKioskFocusFast('showDcs');
      if (typeof window !== 'undefined') {
        applyMartinStudyHandoff(payload);
        applyWacoLoadTierHandoff(payload);
        applyExploreSyncHandoff(payload?.exploreSync);
        try {
          window.sessionStorage.setItem('dcs.configurator.pendingIdeumTab', 'explore-data');
        } catch (_) {
          /* ignore */
        }
        handleOpenConfiguratorRef.current('ideum');
        window.dispatchEvent(
          new CustomEvent('dcs:configurator-ideum-tab', {
            detail: { tab: 'explore-data' },
          }),
        );
      } else {
        handleOpenConfiguratorRef.current('ideum');
      }
      return;
    }
    if (command === 'loadHdAero') {
      if (
        isHDAeroDesign({
          name: currentConfigName,
          design_catalog_rel: designApiPath,
          csv_status: { design_catalog_rel: designApiPath },
        })
      ) {
        return;
      }
      try {
        const res = await fetch(
          `${API_BASE_URL}/api/designs/catalog/${encodeURIComponent(IDEUM05_HD_AERO_MAINGEAR_CATALOG)}/load`,
        );
        if (!res.ok) return;
        const loadedConfig = await res.json();
        loadSkipSessionRestoreRef.current = true;
        handleConfigurationLoadedRef.current?.(loadedConfig);
      } catch (e) {
        console.warn('loadHdAero remote command failed', e);
      }
      return;
    }
    if (command === 'loadP2R18') {
      if (
        isP2R18Design({
          name: currentConfigName,
          design_catalog_rel: designApiPath,
          csv_status: { design_catalog_rel: designApiPath },
        })
      ) {
        await applyP2R18DefaultState();
        return;
      }
      try {
        const res = await fetch(
          `${API_BASE_URL}/api/designs/catalog/${encodeURIComponent(IDEUM05_P2R18_MAINGEAR_CATALOG)}/load`,
        );
        if (!res.ok) return;
        const loadedConfig = await res.json();
        loadSkipSessionRestoreRef.current = true;
        handleConfigurationLoadedRef.current?.(loadedConfig);
      } catch (e) {
        console.warn('loadP2R18 remote command failed', e);
      }
      return;
    }
    if (command === 'loadP2RChil') {
      if (
        isP2RChilDesign({
          name: currentConfigName,
          design_catalog_rel: designApiPath,
          csv_status: { design_catalog_rel: designApiPath },
        })
      ) {
        return;
      }
      try {
        const res = await fetch(
          `${API_BASE_URL}/api/designs/catalog/${encodeURIComponent(IDEUM05_P2R_CHIL_MAINGEAR_CATALOG)}/load`,
        );
        if (!res.ok) return;
        const loadedConfig = await res.json();
        loadSkipSessionRestoreRef.current = true;
        handleConfigurationLoadedRef.current?.(loadedConfig);
      } catch (e) {
        console.warn('loadP2RChil remote command failed', e);
      }
      return;
    }
    if (command === 'loadWind02') {
      if (
        isWind02Design({
          name: currentConfigName,
          design_catalog_rel: designApiPath,
          csv_status: { design_catalog_rel: designApiPath },
        })
      ) {
        return;
      }
      try {
        const res = await fetch(
          `${API_BASE_URL}/api/designs/catalog/${encodeURIComponent(IDEUM05_WIND02_MAINGEAR_CATALOG)}/load`,
        );
        if (!res.ok) return;
        const loadedConfig = await res.json();
        loadSkipSessionRestoreRef.current = true;
        handleConfigurationLoadedRef.current?.(loadedConfig);
      } catch (e) {
        console.warn('loadWind02 remote command failed', e);
      }
      return;
    }
    if (command === 'toggleInteractiveBreaker') {
      const componentId = payload?.componentId;
      const status = payload?.status;
      if (!componentId || !status) return;
      if (!isHDAeroDesign({ name: currentConfigName, csv_status: { design_catalog_rel: designApiPath } })) {
        console.warn('toggleInteractiveBreaker ignored — HD_Aero not loaded on Maingear');
        return;
      }
      const updates = {
        status,
        initialSimStatus: status === 'open' ? 'open' : null,
      };
      handleUpdateComponent(componentId, updates);
      maybeApplyHdAeroBreakerPreset(componentId, updates);
      const breakerSpec = remoteControlProfile?.interactiveBreakers?.[componentId];
      if (breakerSpec?.revealCharts) {
        setRightRailCollapsed(false);
        setRightRailGridPeek(true);
      }
      return;
    }

    if (command === 'addBessOnly') {
      const loadedSnap = {
        name: currentConfigName,
        design_catalog_rel: designApiPath,
        csv_status: { design_catalog_rel: designApiPath },
      };
      const wantsWind02 =
        payload?.targetDesign === 'wind02' || pendingWind02AddBessRef.current;
      if (wantsWind02) {
        windPlotsHeldRef.current = true;
        windWallBlankRef.current = false;
        pendingWind02PlotsRef.current = false;
        if (!isWind02Design(loadedSnap)) {
          pendingWind02AddBessRef.current = true;
          await handleRemoteClusterCommand('loadWind02');
          return;
        }
        pendingWind02AddBessRef.current = false;
        await applyWind02RemoteAddBessOnly();
        return;
      }
    }

    if (!remoteControlProfile?.enabled) return;
    const spec = remoteControlProfile.commands?.[command];
    if (!spec) {
      console.warn('Remote command ignored — no remoteControlProfile mapping:', command);
      return;
    }
    if (spec.action === 'toggleExpansion' && spec.expansionKey) {
      if (!designSupportsExpansionPanel(designApiPath, currentConfigName)) {
        console.warn('Remote expansion ignored — design does not support expansion panel');
        return;
      }
      const absoluteCompact = typeof payload?.compact === 'boolean' ? payload.compact : undefined;
      handleRemoteExpansionToggle(spec.expansionKey, absoluteCompact, payload?.requestId);
      return;
    }
    if (!spec?.presetName || !designApiPath) {
      console.warn('Remote command ignored — no presetName mapping:', command);
      return;
    }
    const shortcut = {
      id: `remote-${command}`,
      label: spec.label || command,
      icon: spec.icon || '📡',
      color: spec.color || '#1565c0',
      presetName: spec.presetName,
      targetType: spec.targetType || 'ensemble',
      ensembleId: spec.ensembleId,
      simulationId: spec.simulationId,
      fromRemote: true,
    };
    await handleQuickScenarioShortcutClick(shortcut);
  };

  const handleSaveQuickScenarioPreset = async (shortcut) => {
    if (!shortcut?.presetName || !designApiPath) return;
    if (shortcut.targetType === 'ensemble' && shortcut.ensembleId) {
      if (simulationMetadata?.ensembleId !== shortcut.ensembleId) {
        alert('Load this quick scenario first, then save its configuration.');
        return;
      }
    } else if (shortcut.simulationId) {
      if (
        simulationMetadata?.isEnsemble ||
        simulationMetadata?.id !== shortcut.simulationId
      ) {
        alert('Load this quick scenario first, then save its configuration.');
        return;
      }
    }
    try {
      await saveNamedSimulationPreset({ name: shortcut.presetName, overwrite: true });
    } catch (e) {
      console.warn(e);
      alert(e.message || 'Failed to save quick scenario configuration');
    }
  };

  const handleSaveNamedSimulationConfig = async (presetName) => {
    if (!presetName || !designApiPath || !simulationMetadata?.id) return;
    try {
      await saveNamedSimulationPreset({ name: presetName, overwrite: true });
    } catch (e) {
      console.warn(e);
      alert(e.message || 'Failed to save named configuration');
    }
  };

  const handleQuickScenarioCollapseChange = useCallback((shortcut, collapsed) => {
    if (!shortcut?.presetName) return;
    setQuickScenarioBranchCollapsed((prev) => ({
      ...prev,
      [shortcut.presetName]: collapsed,
    }));
    const sectionVisibility = resolveQuickScenarioDesignVisibility(shortcut.presetName);
    const visibilityForCollapse = sectionVisibility ?? designSectionVisibility;
    if (sectionVisibility) {
      setDesignSectionVisibility(sectionVisibility);
    }
    setCanvasComponents((prev) =>
      applyQuickScenarioBranchCollapseToComponents(
        prev,
        visibilityForCollapse,
        collapsed,
        shortcut.presetName,
        designExpansion,
      ),
    );
    if (
      sectionVisibility?.showMvupsFlatSchematic ||
      visibilityForCollapse?.showMvupsFlatSchematic
    ) {
      setDesignExpansion((prev) => ({
        ...prev,
        breakersCompact: collapsed,
        peripheralsCompact: collapsed,
      }));
    }
  }, [designSectionVisibility, designExpansion]);

  const handleDeleteQuickScenarioButton = async (buttonId) => {
    const nextButtons = quickScenarioButtons.filter((b) => b.id !== buttonId);
    setQuickScenarioButtons(nextButtons);
    if (currentConfigName) {
      await persistQuickScenarioUiToDesign(nextButtons, hiddenDefaultQuickScenarios);
    }
  };

  const handleHideDefaultQuickScenario = async (defaultId) => {
    const nextHidden = normalizeHiddenDefaultQuickScenarios([
      ...hiddenDefaultQuickScenarios,
      defaultId,
    ]);
    setHiddenDefaultQuickScenarios(nextHidden);
    if (currentConfigName) {
      await persistQuickScenarioUiToDesign(quickScenarioButtons, nextHidden);
    }
  };

  /**
   * Refresh simulations list from backend (after add or upload)
   */
  const refreshSimulationsList = useCallback(async () => {
    if (!currentConfigName || !designApiPath) return;
    try {
      const listRes = await fetch(`${API_BASE_URL}/api/designs/${encodeURIComponent(designApiPath)}/simulations`);
      if (listRes.ok) {
        const list = await listRes.json();
        const sims = list.simulations || [];
        setAvailableSimulations(sims.map(s => s.id));
        const simMap = {};
        sims.forEach(s => {
          simMap[s.id] = {
            display_name: s.display_name,
            description: s.description || '',
            has_data: !!s.has_data,
            ...(s.data_row_count != null && s.data_column_count != null
              ? { data_row_count: s.data_row_count, data_column_count: s.data_column_count }
              : {}),
          };
        });
        setSimConfig(sims.length > 0 ? { simulations: simMap } : null);
      }
    } catch (e) {
      console.error('Failed to refresh simulations:', e);
    }
  }, [currentConfigName, designApiPath]);

  /**
   * Add a new simulation scenario (creates .sim.json, then user can upload CSV)
   */
  const handleAddSimulation = async (simName) => {
    if (!currentConfigName || !designApiPath || !simName?.trim()) return;
    try {
      const response = await fetch(`${API_BASE_URL}/api/designs/${encodeURIComponent(designApiPath)}/simulations`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: simName.trim() })
      });
      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.detail || response.statusText || `HTTP ${response.status}`);
      }
      const result = await response.json();
      await refreshSimulationsList();
      // Activate the new scenario so it's highlighted; upload button next to it targets this sim
      const newSimId = result.sim_name;
      const displayName = (result.sim_name || '').replace(/_/g, ' ').replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
      setSimulationMetadata({
        id: newSimId,
        displayName: displayName || newSimId,
        description: '',
        rowCount: 0,
        columns: [],
        timeRange: { min: 0, max: 0 }
      });
      setSimulationData([]);
      setOpenCharts([]);
    } catch (e) {
      alert(`❌ Failed to add simulation: ${e.message}`);
    }
  };

  /**
   * Upload CSV data for a simulation (design dir flow only)
   */
  const handleUploadSimData = async (simId, file) => {
    if (!currentConfigName || !designApiPath || !file) return;
    setIsUploading(true);
    const uploadStartTime = Date.now();
    try {
      const formData = new FormData();
      formData.append('file', file);
      const response = await fetch(
        `${API_BASE_URL}/api/designs/${encodeURIComponent(designApiPath)}/simulations/${encodeURIComponent(simId)}/data`,
        { method: 'POST', body: formData }
      );
      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.detail || response.statusText || `HTTP ${response.status}`);
      }
      await response.json().catch(() => ({}));
      await refreshSimulationsList();
      await deleteCachedSimulationPayload(designApiPath, simId);
      // Minimum 2 seconds spinner display
      const elapsed = Date.now() - uploadStartTime;
      const remainingTime = Math.max(0, 2000 - elapsed);
      await new Promise((resolve) => setTimeout(resolve, remainingTime));
      // Virtually "run" the simulation so user can create charts without clicking the button
      await handleRunSimulation(simId);
    } catch (e) {
      alert(`❌ Upload failed: ${e.message}`);
    } finally {
      setIsUploading(false);
    }
  };

  /**
   * Add simulation scenarios from an xlsx file. Each sheet becomes a simulation:
   * - Sheet name → button name and {SheetName}.data.csv
   * - Sheet data → CSV content saved to design dir (handled by backend)
   */
  const handleAddSimulationsFromXlsx = async (file, sampleStep = 1) => {
    if (!currentConfigName || !designApiPath || !file) return;
    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      if (sampleStep > 1) formData.append('sample_step', String(sampleStep));
      const response = await fetch(
        `${API_BASE_URL}/api/designs/${encodeURIComponent(designApiPath)}/simulations/from-xlsx`,
        { method: 'POST', body: formData }
      );
      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.detail || response.statusText || `HTTP ${response.status}`);
      }
      const result = await response.json();
      await refreshSimulationsList();
      const count = result.created?.length ?? 0;
      alert(`✅ Created ${count} simulation scenario(s) from xlsx.`);
    } catch (e) {
      alert(`❌ Failed to load xlsx: ${e.message}`);
    } finally {
      setIsUploading(false);
    }
  };

  /**
   * Add simulation scenarios from a pandas pickle (.pkl). MultiIndex level-1 groups become
   * separate scenarios (same idea as xlsx sheets); backend writes .data.csv + .sim.json.
   */
  const handleAddSimulationsFromPkl = async (file, prefix = '', sampleStep = 1) => {
    if (!currentConfigName || !designApiPath || !file) return;
    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      if (prefix) formData.append('prefix', prefix);
      if (sampleStep > 1) formData.append('sample_step', String(sampleStep));
      const response = await fetch(
        `${API_BASE_URL}/api/designs/${encodeURIComponent(designApiPath)}/simulations/from-pkl`,
        { method: 'POST', body: formData }
      );
      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.detail || response.statusText || `HTTP ${response.status}`);
      }
      const result = await response.json();
      await refreshSimulationsList();
      const count = result.created?.length ?? 0;
      alert(`✅ Created ${count} simulation scenario(s) from pkl.`);
    } catch (e) {
      alert(`❌ Failed to load pkl: ${e.message}`);
    } finally {
      setIsUploading(false);
    }
  };

  /**
   * Import a single simulation from a PKL2 file (dict-of-Series format).
   * Prompts for a simulation name, then posts to the from-pkl2 endpoint.
   */
  const handleAddSimulationFromPkl2 = async (file, simName = '', sampleStep = 1) => {
    if (!currentConfigName || !designApiPath || !file) return;
    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      if (simName) formData.append('sim_name', simName);
      if (sampleStep > 1) formData.append('sample_step', String(sampleStep));
      const response = await fetch(
        `${API_BASE_URL}/api/designs/${encodeURIComponent(designApiPath)}/simulations/from-pkl2`,
        { method: 'POST', body: formData }
      );
      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.detail || response.statusText || `HTTP ${response.status}`);
      }
      const result = await response.json();
      await refreshSimulationsList();
      const created = result.created?.[0];
      alert(`✅ Created simulation "${created?.name}" (${created?.rows} rows, ${created?.columns?.length} columns) from pkl2.`);
    } catch (e) {
      alert(`❌ Failed to load pkl2: ${e.message}`);
    } finally {
      setIsUploading(false);
    }
  };

  /**
   * Add simulation scenario(s) from CSV file(s). One file → one scenario (optional name);
   * multiple files → one scenario per file with optional name prefix.
   */
  const handleAddSimulationsFromCsv = async (files, simName = '', prefix = '', sampleStep = 1) => {
    if (!currentConfigName || !designApiPath || !files?.length) return;
    setIsUploading(true);
    try {
      const formData = new FormData();
      files.forEach((file) => formData.append('files', file));
      if (simName) formData.append('sim_name', simName);
      if (prefix) formData.append('prefix', prefix);
      if (sampleStep > 1) formData.append('sample_step', String(sampleStep));
      const response = await fetch(
        `${API_BASE_URL}/api/designs/${encodeURIComponent(designApiPath)}/simulations/from-csv`,
        { method: 'POST', body: formData }
      );
      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.detail || response.statusText || `HTTP ${response.status}`);
      }
      const result = await response.json();
      await refreshSimulationsList();
      const count = result.created?.length ?? 0;
      alert(`✅ Created ${count} simulation scenario(s) from csv.`);
    } catch (e) {
      alert(`❌ Failed to load csv: ${e.message}`);
    } finally {
      setIsUploading(false);
    }
  };

  /**
   * Delete a simulation (removes .sim.json and .data.csv)
   */
  const handleDeleteSimulation = async (simId) => {
    if (!currentConfigName || !designApiPath || !simId) return;
    if (!window.confirm(`Delete simulation "${simId}" and its data? This cannot be undone.`)) return;
    try {
      const response = await fetch(
        `${API_BASE_URL}/api/designs/${encodeURIComponent(designApiPath)}/simulations/${encodeURIComponent(simId)}`,
        { method: 'DELETE' }
      );
      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.detail || response.statusText || `HTTP ${response.status}`);
      }
      await refreshSimulationsList();
      if (csvStatus?.use_design_dir) await refreshDesignEnsembles();
      await deleteCachedSimulationPayload(designApiPath, simId);
      if (simulationMetadata?.id === simId) {
        simulationRawRowsRef.current = null;
        simulationRawRowsSimIdRef.current = null;
        setLastNamedPresetForUi(null);
        setSimulationMetadata(null);
        setSimulationData([]);
        setOpenCharts([]);
      }
    } catch (e) {
      alert(`❌ Delete failed: ${e.message}`);
    }
  };

  /**
   * Remove every scenario in the current design in one pass (each DELETE like single-scenario).
   */
  const handleDeleteAllSimulations = async () => {
    if (!currentConfigName || !designApiPath) return;
    const ids = [...availableSimulations];
    if (ids.length === 0) return;
    if (
      !window.confirm(
        `Delete all ${ids.length} simulation scenario(s) and their data? This cannot be undone.`,
      )
    )
      return;
    try {
      for (const simId of ids) {
        const response = await fetch(
          `${API_BASE_URL}/api/designs/${encodeURIComponent(designApiPath)}/simulations/${encodeURIComponent(simId)}`,
          { method: 'DELETE' },
        );
        if (!response.ok) {
          const errData = await response.json().catch(() => ({}));
          throw new Error(
            errData.detail || response.statusText || `HTTP ${response.status} (${simId})`,
          );
        }
      }
      for (const simId of ids) {
        await deleteCachedSimulationPayload(designApiPath, simId);
      }
      await refreshSimulationsList();
      if (csvStatus?.use_design_dir) await refreshDesignEnsembles();
      const meta = simulationMetadata;
      if (
        meta &&
        (meta.isEnsemble || (meta.id && ids.includes(meta.id)))
      ) {
        simulationRawRowsRef.current = null;
        simulationRawRowsSimIdRef.current = null;
        setLastNamedPresetForUi(null);
        setSimulationMetadata(null);
        setSimulationData([]);
        setOpenCharts([]);
      }
    } catch (e) {
      alert(`❌ Delete all failed: ${e.message}`);
      await refreshSimulationsList();
      if (csvStatus?.use_design_dir) await refreshDesignEnsembles();
    }
  };

  /**
   * Clear IndexedDB cache for one scenario’s load-simulation payload (this browser only).
   * The next open of that scenario downloads from the server again.
   */
  const handleClearSimulationCache = async (simId) => {
    if (!designApiPath || !simId) return;
    try {
      await deleteCachedSimulationPayload(designApiPath, simId);
      alert(
        `Cache cleared for “${simId}”. The next time you open this scenario, data will be loaded from the server again.`,
      );
    } catch (e) {
      console.warn(e);
      alert('Could not clear simulation cache.');
    }
  };

  /**
   * View simulation data (first 200 rows in popup)
   */
  const handleViewSimData = async (simId) => {
    if (!currentConfigName || !designApiPath || !simId) return;
    const displayName = simConfig?.simulations?.[simId]?.display_name || simId;
    setViewModal({ simName: simId, displayName, data: null, loading: true });
    try {
      const response = await fetch(
        `${API_BASE_URL}/api/designs/${encodeURIComponent(designApiPath)}/simulations/${encodeURIComponent(simId)}`
      );
      if (!response.ok) throw new Error('Failed to load simulation data');
      const result = await response.json();
      setViewModal({ simName: simId, displayName, data: result.data || [], loading: false });
    } catch (e) {
      setViewModal(null);
      alert(`❌ Failed to load data: ${e.message}`);
    }
  };

  /**
   * Toggle view mode (designer vs customer)
   */
  const handleToggleViewMode = () => {
    const newViewMode = viewMode === 'designer' ? 'customer' : 'designer';
    setViewMode(newViewMode);

    // When switching to designer view, stop simulation
    if (newViewMode === 'designer') {
      setSimulationRunning(false);
    }

    // Persist view_mode into .sim.current_configuration alongside charts so reload restores the same mode for this CSV tab.
    if (simulationMetadata?.id && currentConfigName && designApiPath) {
      persistChartsToSimJson(openCharts, { view_mode: newViewMode });
    }
  };

  // ============================================================================
  // SAVE/LOAD CONFIGURATION HANDLERS
  // ============================================================================
  
  /**
   * Open Save Dialog (Save As - always ask for name)
   */
  const handleOpenSaveDialog = () => {
    setDialogMode('save');
    setShowDialog(true);
  };

  /**
   * Quick Save (if config name exists, save without dialog)
   */
  const handleQuickSave = async () => {
    if (!currentConfigName) {
      // No config name, open Save As dialog
      handleOpenSaveDialog();
      return;
    }

    const SAVE_SPINNER_MIN_MS = 1000;
    setIsSaving(true);
    const saveStartTime = Date.now();

    try {
      const configData = {
        name: currentConfigName,
        description: null, // Keep existing description
        data: getCurrentConfiguration()
      };

      console.log('💾 Quick saving configuration:', currentConfigName);

      const response = await fetch(`${API_BASE_URL}/api/save`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(configData)
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || `HTTP ${response.status}`);
      }

      const savedConfig = await response.json();

      console.log(`✅ Configuration saved: ${savedConfig.name}`);

      // Persist current simulation's charts + sample rates to .sim.json
      if (simulationMetadata?.id && openCharts.length >= 0) {
        persistChartsToSimJson(openCharts);
      }
    } catch (error) {
      console.error('❌ Error saving configuration:', error);
      alert(`❌ Failed to save: ${error.message}`);
    } finally {
      const elapsed = Date.now() - saveStartTime;
      const remaining = Math.max(0, SAVE_SPINNER_MIN_MS - elapsed);
      if (remaining > 0) {
        await new Promise((resolve) => setTimeout(resolve, remaining));
      }
      setIsSaving(false);
    }
  };

  /** Save the active Ideum overlay (e.g. HD_Aero Ideum on Reference 500 MW) — not Ideum05 itself. */
  const getIdeumOverlayConfiguration = useCallback(() => {
    const meta = ideum05OverlayLoadedMetaRef.current;
    const componentsForSave =
      quadChartDrawers && designHasStackedSections(canvasComponents)
        ? canvasComponents.map((c) => ({
            ...c,
            canvasPane: resolveComponentCanvasPane(c),
          }))
        : canvasComponents;

    return {
      canvasComponents: componentsForSave,
      connections,
      variableDrivenPresence,
      canvasBlockTypeScale,
      globalSampleStep: meta?.globalSampleStep ?? globalSampleStep,
      perChartSampleStep: meta?.perChartSampleStep ?? perChartSampleStep,
      playbackTimeRange: meta?.playbackTimeRange ?? playbackTimeRange,
      designUiSession: {
        ensembleId:
          simulationMetadata?.isEnsemble && simulationMetadata?.ensembleId
            ? simulationMetadata.ensembleId
            : null,
        designSectionVisibility,
        quickScenarioBranchCollapsed,
        designExpansion,
        hiddenChartPanelNamedConfigs,
        mvupsDampingMode,
      },
      quickScenarioButtons: meta?.quickScenarioButtons ?? quickScenarioButtons,
      hiddenDefaultQuickScenarios:
        meta?.hiddenDefaultQuickScenarios ?? hiddenDefaultQuickScenarios,
      ideumKioskMode: false,
      ideumControlButtons: [],
      remoteControlProfile: meta?.remoteControlProfile ?? remoteControlProfile,
      remoteControlTarget: meta?.remoteControlTarget ?? remoteControlTarget,
      systemState: {
        simulationRunning,
        zoom,
        pan,
        panTop,
        panBottom,
        quadBottomRowShare,
        mode,
        uiFontPxShift,
        canvasFontPxShift,
        collapsedComponentFontPxShift,
        splitPaneTitles,
        designViewMode,
        workspaceLayoutPreset,
        chartSideDockFractions: chartDockFractions,
      },
    };
  }, [
    canvasComponents,
    connections,
    variableDrivenPresence,
    canvasBlockTypeScale,
    globalSampleStep,
    perChartSampleStep,
    playbackTimeRange,
    simulationMetadata,
    designSectionVisibility,
    quickScenarioBranchCollapsed,
    designExpansion,
    hiddenChartPanelNamedConfigs,
    quickScenarioButtons,
    hiddenDefaultQuickScenarios,
    remoteControlProfile,
    remoteControlTarget,
    simulationRunning,
    zoom,
    pan,
    panTop,
    panBottom,
    quadBottomRowShare,
    mode,
    uiFontPxShift,
    canvasFontPxShift,
    collapsedComponentFontPxShift,
    splitPaneTitles,
    designViewMode,
    workspaceLayoutPreset,
    chartDockFractions,
    quadChartDrawers,
  ]);

  const handleSaveToIdeum = async () => {
    const target = getIdeum05OverlaySaveTarget(ideum05NavScreen);
    if (!target) {
      alert('Open an Ideum reference screen (e.g. Reference 500 MW) before Save to Ideum.');
      return;
    }

    const SAVE_SPINNER_MIN_MS = 1000;
    setIsSaving(true);
    const saveStartTime = Date.now();

    try {
      const configData = {
        name: target.saveName,
        description: null,
        data: getIdeumOverlayConfiguration(),
      };

      const response = await fetch(`${API_BASE_URL}/api/save`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(configData),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || `HTTP ${response.status}`);
      }

      console.log(`✅ Ideum overlay saved: ${target.saveName} → ${target.catalogDir}`);
    } catch (error) {
      console.error('❌ Error saving Ideum overlay:', error);
      alert(`❌ Failed to save to Ideum: ${error.message}`);
    } finally {
      const elapsed = Date.now() - saveStartTime;
      const remaining = Math.max(0, SAVE_SPINNER_MIN_MS - elapsed);
      if (remaining > 0) {
        await new Promise((resolve) => setTimeout(resolve, remaining));
      }
      setIsSaving(false);
    }
  };

  /**
   * Open Load Dialog
   */
  const handleOpenLoadDialog = () => {
    setDialogMode('load');
    setShowDialog(true);
  };

  const handleOpenConfigurator = useCallback((mode = 'full') => {
    setShowDialog(false);
    setDialogMode(null);
    setConfiguratorMode(mode);
    setConfiguratorOpen(true);
  }, []);

  const handleOpenUsHeatmap = useCallback(() => {
    setShowDialog(false);
    setDialogMode(null);
    setUsHeatmapOpen(true);
  }, []);

  const handleOpenCloneGraphsDialog = () => {
    if (!designApiPath || !csvStatus?.use_design_dir) {
      alert('Load a design from disk first.');
      return;
    }
    setDialogMode('cloneGraphs');
    setShowDialog(true);
  };

  const handleCloneGraphsFromDesign = useCallback(
    async (sourceDesignDir) => {
      if (!designApiPath) {
        throw new Error('No design loaded.');
      }
      if (sourceDesignDir === designApiPath) {
        throw new Error('Choose a different design than the one you are editing.');
      }
      const ensembleId =
        simulationMetadata?.isEnsemble && simulationMetadata?.ensembleId
          ? simulationMetadata.ensembleId
          : 'all_';
      setIsSaving(true);
      try {
        const res = await fetch(
          `${API_BASE_URL}/api/designs/${encodeURIComponent(designApiPath)}/clone-graph-presets-from`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              source_design: sourceDesignDir,
              ensemble_id: ensembleId,
            }),
          },
        );
        if (!res.ok) {
          throw new Error((await res.text()) || `Clone failed (${res.status})`);
        }
        const result = await res.json();
        setShowDialog(false);
        setDialogMode(null);
        const activePreset = activeNamedSimulationConfigRef.current;
        if (simulationMetadata?.isEnsemble && activePreset) {
          await handleActivateNamedSimulationConfig(activePreset);
        }
        const parts = [];
        if (result.cloned?.length) {
          parts.push(`Cloned presets: ${result.cloned.join(', ')}`);
        }
        if (result.skipped?.length) {
          parts.push(`Skipped (missing in source): ${result.skipped.join(', ')}`);
        }
        alert(parts.join('\n') || 'Nothing was cloned.');
      } finally {
        setIsSaving(false);
      }
    },
    [
      designApiPath,
      simulationMetadata?.isEnsemble,
      simulationMetadata?.ensembleId,
      handleActivateNamedSimulationConfig,
    ],
  );

  /**
   * Close Dialog
   */
  const handleCloseDialog = () => {
    setShowDialog(false);
    setDialogMode(null);
  };

  /**
   * STEP 3: Persist chart tray — *.sim.json for a green scenario, or {leaf}.ensemble.json chart_panel for purple.
   */
  const persistChartsToSimJson = useCallback(async (charts, overrides = {}) => {
    if (!simulationMetadata?.id || !currentConfigName || !designApiPath) return;
    const effectiveGlobal = overrides.chart_sample_default ?? globalSampleStep;
    const effectivePerChart = overrides.perChartSampleStep ?? perChartSampleStep;
    const effectiveHeight = overrides.chart_panel_height ?? chartPanelHeight;
    const effectiveOpacity = overrides.chart_panel_opacity ?? chartPanelOpacity;
    const effectiveCardWidth = overrides.chart_card_width ?? chartCardWidth;
    const effectiveStacks = overrides.chart_stacks ?? chartStacks;
    const effectiveDerived = overrides.derived_variables ?? simulationMetadata?.derivedVariables;
    const effectiveViewMode = overrides.view_mode ?? viewMode;
    const effectiveSpeed = overrides.simulation_speed ?? simulationSpeed;
    const isEnsembleTab = Boolean(
      simulationMetadata?.isEnsemble && simulationMetadata?.ensembleId,
    );
    try {
      const charts_to_display = charts.map((c) => {
        let base;
        if (c.isMultiComponent) {
          base = {
            type: 'multi',
            chart_type: c.chartType,
            x_column: c.timeColumn,
            components: c.components || [],
            title: c.title || '',
            ...(c.ensembleSimId && !c.ensembleCrossMember && { ensemble_sim_id: c.ensembleSimId }),
            ...(c.ensembleCrossMember && { ensemble_cross_member: true }),
          };
        } else if ((c.chartType === 'nd' || c.chartType === 'pie') && c.yColumns?.length) {
          base = {
            type: 'single',
            component_id: c.componentId,
            chart_type: c.chartType,
            x_column: c.xColumn,
            y_columns: c.yColumns,
            title:
              c.title ||
              (c.chartType === 'pie' ? `${c.componentName || ''} - Pie` : `${c.componentName || ''} - nD`),
            ...(c.ensembleSimId && !c.ensembleCrossMember && { ensemble_sim_id: c.ensembleSimId }),
            ...(c.ensembleCrossMember && { ensemble_cross_member: true }),
          };
        } else if (c.chartType === 'stacked-nd' && c.yColumns?.length) {
          base = {
            type: 'single',
            component_id: c.componentId,
            chart_type: 'stacked-nd',
            x_column: c.xColumn,
            y_columns: c.yColumns,
            split_by: c.splitBy || 'phase',
            ...(c.splitBy === 'manual' && c.manualGroupBreaks?.length && { manual_group_breaks: c.manualGroupBreaks }),
            title: c.title || `${c.componentName || ''} - Stacked nD`,
            ...(c.ensembleSimId && !c.ensembleCrossMember && { ensemble_sim_id: c.ensembleSimId }),
            ...(c.ensembleCrossMember && { ensemble_cross_member: true }),
          };
        } else {
          base = {
            type: 'single',
            component_id: c.componentId,
            chart_type: c.chartType || '2d',
            x_column: c.xColumn,
            y_column: c.yColumn,
            title: c.title || `${c.componentName || ''} - ${c.yColumn || 'chart'}`,
            ...(c.ensembleSimId && !c.ensembleCrossMember && { ensemble_sim_id: c.ensembleSimId }),
            ...(c.ensembleCrossMember && { ensemble_cross_member: true }),
          };
        }
        if (effectivePerChart[c.id] != null) {
          base.sample_step = normalizeSampleStep(effectivePerChart[c.id]);
        } else {
          base.sample_step = normalizeSampleStep(effectiveGlobal);
        }
        if (c.chartCardWidth != null && Number.isFinite(Number(c.chartCardWidth))) {
          base.chart_card_width = Math.min(4000, Math.max(200, Math.round(Number(c.chartCardWidth))));
        }
        if (c.xLabel != null) base.x_label = c.xLabel;
        if (c.yLabel != null) base.y_label = c.yLabel;
        if (Array.isArray(c.horizontalLines) && c.horizontalLines.length) {
          base.horizontal_lines = c.horizontalLines
            .filter((line) => Number.isFinite(Number(line?.y)))
            .map((line) => ({
              y: Number(line.y),
              ...(line.label ? { label: String(line.label) } : {}),
            }));
        }
        if (
          c.stackedYLabels != null
          && typeof c.stackedYLabels === 'object'
          && Object.keys(c.stackedYLabels).length
        ) {
          base.stacked_y_labels = c.stackedYLabels;
        }
        if (c.legendLabels != null && typeof c.legendLabels === 'object' && Object.keys(c.legendLabels).length) {
          base.legend_labels = c.legendLabels;
        }
        if (c.legendTitle != null && String(c.legendTitle).trim()) {
          base.legend_title = String(c.legendTitle).trim();
        }
        if (Number(c.legendScale) > 0 && Number(c.legendScale) !== 1) {
          base.legend_scale = Number(c.legendScale);
        }
        const legendPos = compactLegendPositionForSave(c.legendPosition);
        if (legendPos) base.legend_position = legendPos;
        if (c.variableStyles != null && typeof c.variableStyles === 'object' && Object.keys(c.variableStyles).length) {
          base.variable_styles = c.variableStyles;
        }
        if (c.axisRange != null) {
          const { xMin, xMax, yMin, yMax, xLocked, yLocked, xThreshold, dangerYThreshold, xReference, simulationStartAt, simulationEndAt, tLoop } =
            c.axisRange;
          const rangeObj = {};
          if (xThreshold != null && !Number.isNaN(xThreshold)) {
            rangeObj.x_threshold = xThreshold;
          }
          if (dangerYThreshold != null && !Number.isNaN(dangerYThreshold)) {
            rangeObj.danger_y_threshold = dangerYThreshold;
          }
          if (simulationStartAt != null && !Number.isNaN(simulationStartAt)) {
            rangeObj.simulation_start_at = simulationStartAt;
          }
          if (simulationEndAt != null && !Number.isNaN(simulationEndAt)) {
            rangeObj.simulation_end_at = simulationEndAt;
          }
          if (tLoop != null && !Number.isNaN(tLoop) && tLoop > 0) {
            rangeObj.t_loop = tLoop;
          }
          if (xReference != null && !Number.isNaN(xReference)) {
            rangeObj.x_reference = xReference;
          }
          if (xLocked) {
            if (xMin != null && !Number.isNaN(xMin)) rangeObj.x_min = xMin;
            if (xMax != null && !Number.isNaN(xMax)) rangeObj.x_max = xMax;
            rangeObj.x_locked = true;
          }
          if (yLocked) {
            if (yMin != null && !Number.isNaN(yMin)) rangeObj.y_min = yMin;
            if (yMax != null && !Number.isNaN(yMax)) rangeObj.y_max = yMax;
            rangeObj.y_locked = true;
          }
          const stackedSrc = c.axisRange?.stackedYRanges;
          if (stackedSrc != null && typeof stackedSrc === 'object') {
            const stackedOut = {};
            for (const [key, entry] of Object.entries(stackedSrc)) {
              if (!entry?.yLocked) continue;
              const row = { y_locked: true };
              if (entry.yMin != null && !Number.isNaN(entry.yMin)) row.y_min = entry.yMin;
              if (entry.yMax != null && !Number.isNaN(entry.yMax)) row.y_max = entry.yMax;
              stackedOut[key] = row;
            }
            if (Object.keys(stackedOut).length) rangeObj.stacked_y_ranges = stackedOut;
          }
          if (Object.keys(rangeObj).length) base.axis_range = rangeObj;
        }
        const uiDrawer = getChartUiDrawer(c);
        if (uiDrawer !== 'chart1') base.ui_drawer = uiDrawer;
        return base;
      });
      const body = {
        charts_to_display,
        chart_stacks: effectiveStacks,
        chart_sample_default: effectiveGlobal,
        chart_panel_height: effectiveHeight,
        chart_panel_opacity: effectiveOpacity,
        chart_card_width: effectiveCardWidth,
        view_mode: effectiveViewMode,
        simulation_speed: effectiveSpeed,
        ...(effectiveDerived != null && { derived_variables: effectiveDerived }),
      };
      const url = isEnsembleTab
        ? `${API_BASE_URL}/api/designs/${encodeURIComponent(designApiPath)}/ensembles/${encodeURIComponent(simulationMetadata.ensembleId)}/chart-panel`
        : `${API_BASE_URL}/api/designs/${encodeURIComponent(designApiPath)}/simulations/${encodeURIComponent(simulationMetadata.id)}/config`;
      const res = await fetch(url, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        console.warn('Failed to persist charts:', await res.text());
      } else {
        setActiveNamedSimulationConfig(null);
        if (isEnsembleTab) {
          const eid = simulationMetadata.ensembleId;
          setDesignEnsembles((prev) =>
            prev.map((ent) =>
              ent.id === eid
                ? {
                    ...ent,
                    chart_panel: {
                      charts_to_display,
                      chart_stacks: effectiveStacks,
                      chart_sample_default: effectiveGlobal,
                      chart_panel_height: effectiveHeight,
                      chart_panel_opacity: effectiveOpacity,
                      chart_card_width: effectiveCardWidth,
                      view_mode: effectiveViewMode,
                      simulation_speed: effectiveSpeed,
                      ...(effectiveDerived != null && { derived_variables: effectiveDerived }),
                    },
                  }
                : ent,
            ),
          );
          /* materialize is triggered explicitly by handleAddDerivedVariable */
        }
      }
    } catch (e) {
      console.warn('persistChartsToSimJson error:', e);
    }
  }, [
    simulationMetadata?.id,
    simulationMetadata?.isEnsemble,
    simulationMetadata?.ensembleId,
    simulationMetadata?.derivedVariables,
    designApiPath,
    globalSampleStep,
    perChartSampleStep,
    chartPanelHeight,
    chartPanelOpacity,
    chartCardWidth,
    chartStacks,
    viewMode,
    simulationSpeed,
    refreshSimulationsList,
  ]);

  const handleChartCardWidthChange = useCallback(
    (nextWidth) => {
      const w = Number(nextWidth);
      if (!Number.isFinite(w)) return;
      const clamped = Math.min(4000, Math.max(200, Math.round(w)));
      setChartCardWidth(clamped);
      if (persistChartCardWidthRef.current) clearTimeout(persistChartCardWidthRef.current);
      persistChartCardWidthRef.current = setTimeout(() => {
        if (simulationMetadata?.id) {
          persistChartsToSimJson(openCharts, { chart_card_width: clamped });
        }
        persistChartCardWidthRef.current = null;
      }, 400);
    },
    [simulationMetadata?.id, openCharts, persistChartsToSimJson],
  );

  /**
   * chartId = which graph box. nextWidth = narrower/wider number, or null = “forget special width, use top toolbar default.”
   */
  const handlePerChartCardWidthChange = useCallback(
    (chartId, nextWidth) => {
      setOpenCharts((prev) => {
        const next = prev.map((c) => {
          if (c.id !== chartId) return c;
          if (nextWidth == null) {
            const { chartCardWidth: _omit, ...rest } = c;
            return rest;
          }
          const clamped = Math.min(4000, Math.max(200, Math.round(Number(nextWidth))));
          return { ...c, chartCardWidth: clamped };
        });
        if (persistPerChartCardWidthRef.current) clearTimeout(persistPerChartCardWidthRef.current);
        persistPerChartCardWidthRef.current = setTimeout(() => {
          if (simulationMetadata?.id) persistChartsToSimJson(next);
          persistPerChartCardWidthRef.current = null;
        }, 400);
        return next;
      });
    },
    [simulationMetadata?.id, persistChartsToSimJson],
  );

  const persistChartPanelHeightRef = useRef(null);
  const handleChartPanelHeightChange = useCallback((newHeight) => {
    setChartPanelHeight(newHeight);
    if (persistChartPanelHeightRef.current) clearTimeout(persistChartPanelHeightRef.current);
    persistChartPanelHeightRef.current = setTimeout(() => {
      if (simulationMetadata?.id && openCharts.length >= 0) {
        persistChartsToSimJson(openCharts, { chart_panel_height: newHeight });
      }
      persistChartPanelHeightRef.current = null;
    }, 400);
  }, [simulationMetadata?.id, openCharts, persistChartsToSimJson]);

  const persistChartPanelOpacityRef = useRef(null);
  const handleChartPanelOpacityChange = useCallback((nextOpacity) => {
    const clamped = clampChartPanelOpacity(nextOpacity);
    setChartPanelOpacity(clamped);
    if (persistChartPanelOpacityRef.current) clearTimeout(persistChartPanelOpacityRef.current);
    persistChartPanelOpacityRef.current = setTimeout(() => {
      if (simulationMetadata?.id && openCharts.length > 0) {
        persistChartsToSimJson(openCharts, { chart_panel_opacity: clamped });
      }
      persistChartPanelOpacityRef.current = null;
    }, 400);
  }, [simulationMetadata?.id, openCharts, persistChartsToSimJson]);

  /**
   * Lazy mode: merge additional CSV columns into in-memory rows (and derived recompute).
   * Full mode: no-op — rows already contain every column.
   */
  const ensureSimulationColumnsLoaded = useCallback(
    async (columnNames) => {
      if (!useLazySimulationData) return;
      /* Ensemble uses `ensureEnsembleMemberColumnsLoaded` per real scenario id, not the synthetic __ensemble id. */
      if (simulationMetadataRef.current?.isEnsemble) return;
      if (!designApiPath || !simulationMetadataRef.current?.id || !columnNames?.length) {
        return;
      }
      const simId = simulationMetadataRef.current.id;
      const existingKeys = simulationDataRef.current?.length
        ? new Set(Object.keys(simulationDataRef.current[0]))
        : new Set();
      const missing = [...new Set(columnNames.filter(Boolean))].filter((c) => !existingKeys.has(c));
      if (!missing.length) return;
      const nRows = simulationDataRef.current?.length ?? 0;
      if (!nRows) return;
      try {
        const dataPayload = await fetchSimulationDataSubset(designApiPath, simId, missing, {
          offset: 0,
          limit: nRows,
        });
        const incoming = dataPayload.data || [];
        const derived = simulationMetadataRef.current?.derivedVariables || [];
        const merged = mergeSimulationDataByRowIndex(simulationDataRef.current, incoming);
        const augmented = augmentRowsWithDerived(merged, derived);
        simulationRawRowsRef.current = augmented;
        setSimulationData(augmented);
        lazyColumnNeedRef.current = [...new Set([...(lazyColumnNeedRef.current || []), ...missing])];
        setSimulationMetadata((m) => {
          if (!m) return m;
          const augKeys = Object.keys(augmented[0] || {});
          const base = Array.isArray(m.columns) && m.columns.length ? [...m.columns] : [...augKeys];
          const set = new Set(base);
          for (const k of augKeys) {
            if (!set.has(k)) {
              base.push(k);
              set.add(k);
            }
          }
          return { ...m, columns: base };
        });
      } catch (e) {
        console.warn('[DCS:lazy] ensureSimulationColumnsLoaded failed', e);
        alert(`Could not load columns: ${missing.join(', ')}\n\n${e.message || e}`);
        throw e;
      }
    },
    [designApiPath],
  );

  const requestMoreSimulationRows = useCallback(async () => {
    if (!useLazySimulationData) return;
    if (simulationMetadataRef.current?.isEnsemble) return;
    if (lazyPageLoadLockRef.current) return;
    const simId = simulationMetadataRef.current?.id;
    const need = lazyColumnNeedRef.current;
    if (!designApiPath || !simId || !need?.length) return;
    const total = simulationMetadataRef.current?.rowCount ?? 0;
    const cur = simulationDataRef.current?.length ?? 0;
    if (!total || cur >= total) return;
    lazyPageLoadLockRef.current = true;
    try {
      const dataPayload = await fetchSimulationDataSubset(designApiPath, simId, need, {
        offset: cur,
        limit: SIMULATION_LAZY_PAGE_SIZE,
      });
      const incoming = dataPayload.data || [];
      if (!incoming.length) return;
      const derived = simulationMetadataRef.current?.derivedVariables || [];
      const aug = augmentRowsWithDerived(incoming, derived);
      const next = [...(simulationDataRef.current || []), ...aug];
      simulationRawRowsRef.current = next;
      setSimulationData(next);
      setSimulationMetadata((m) =>
        m && m.id === simId
          ? { ...m, loadedRowCount: next.length }
          : m,
      );
    } catch (e) {
      console.warn('[DCS:lazy] requestMoreSimulationRows', e);
    } finally {
      lazyPageLoadLockRef.current = false;
    }
  }, [designApiPath, useLazySimulationData]);

  /** Paged lazy load: fetch the next chunk when play passes loaded data or charts need the full time span. */
  useEffect(() => {
    if (!useLazySimulationData) return;
    if (simulationMetadata?.isEnsemble) return;
    if (!simulationMetadata?.id) return;
    if (lazyColumnNeedRef.current == null) return;
    const total = simulationMetadata.rowCount;
    const loaded = simulationData?.length ?? 0;
    if (!total || loaded >= total) return;
    const rows = simulationData;
    if (!rows?.length) return;
    const tc = pickTimeColumn(Object.keys(rows[0]));
    if (!tc) return;
    const lastT = parseFloat(rows[rows.length - 1][tc]);
    if (!Number.isFinite(lastT)) return;
    const trMax = simulationMetadata.timeRange?.max;
    const needByPlay =
      simulationRunning && Number.isFinite(simulationTime) && simulationTime > lastT;
    const needByAxis = Number.isFinite(trMax) && trMax > lastT + 1e-6;
    if (!needByPlay && !needByAxis) return;
    const id = setTimeout(() => {
      void requestMoreSimulationRows();
    }, 350);
    return () => clearTimeout(id);
  }, [
    useLazySimulationData,
    simulationMetadata?.id,
    simulationMetadata?.isEnsemble,
    simulationMetadata?.rowCount,
    simulationMetadata?.timeRange?.max,
    simulationData?.length,
    simulationRunning,
    simulationTime,
    requestMoreSimulationRows,
  ]);

  /**
   * Lazy-load a subset of one ensemble member’s CSV, merge into that member’s row table, and recompute deriveds.
   * Serialized per `memberSimId` so parallel chart loads cannot clobber merges.
   */
  const ensureEnsembleMemberColumnsLoaded = useCallback(async (memberSimId, columnNames) => {
    if (!designApiPath || !memberSimId || !columnNames?.length) {
      return;
    }
    if (!simulationMetadataRef.current?.isEnsemble) {
      return;
    }

    const run = async () => {
      const g = ensembleColumnGroupsRef.current.find((x) => x.simId === memberSimId);
      const csvCols = g?.columns || [];
      if (!g) {
        console.warn('[DCS:ensemble-plot] ensureEnsembleMemberColumnsLoaded: no group for', memberSimId, {
          knownIds: (ensembleColumnGroupsRef.current || []).map((x) => x.simId),
        });
      }
      const derived = ensembleMemberDerivedBySimIdRef.current[memberSimId] || [];
      const needCsv = new Set(columnsNeededForDerived(derived, csvCols));
      for (const r of columnNames.filter(Boolean)) {
        if (csvCols.includes(r)) needCsv.add(r);
      }
      const need = [...needCsv];
      if (!need.length) {
        return;
      }

      const existingRows = ensembleMemberSimulationDataRef.current?.[memberSimId];
      const existingKeys = existingRows?.length ? new Set(Object.keys(existingRows[0])) : new Set();
      const missing = need.filter((c) => !existingKeys.has(c));
      if (!missing.length) {
        return;
      }
      let dataPayload;
      try {
        dataPayload = await fetchSimulationDataSubset(designApiPath, memberSimId, missing);
      } catch (e) {
        console.error('[DCS:ensemble-plot] fetchSimulationDataSubset failed', { memberSimId, missing, err: e });
        throw e;
      }
      const incoming = dataPayload.data || [];
      const merged = mergeSimulationDataByRowIndex(existingRows || [], incoming);
      const augmented = augmentRowsWithDerived(merged, derived);

      const members = simulationMetadataRef.current?.memberSimulations || [];
      const primary = members[0];

      let nextMap = { ...(ensembleMemberSimulationDataRef.current || {}), [memberSimId]: augmented };
      const ensCross = simulationMetadataRef.current?.derivedVariables || [];
      if (ensCross.length && primary) {
        nextMap = augmentEnsemblePrimaryWithCrossMemberDerived(members, nextMap, ensCross, primary);
      }
      ensembleMemberSimulationDataRef.current = nextMap;
      setEnsembleMemberSimulationData(nextMap);

      if (memberSimId === primary) {
        simulationRawRowsRef.current = augmented;
        simulationRawRowsSimIdRef.current = primary;
        setSimulationData(augmented);
      }

      setSimulationMetadata((m) => {
        if (!m?.isEnsemble) return m;
        const loaded = ensembleMemberSimulationDataRef.current || {};
        let gMin = Infinity;
        let gMax = -Infinity;
        for (const sid of Object.keys(loaded)) {
          const rows = loaded[sid];
          if (!rows?.length) continue;
          const gg = ensembleColumnGroupsRef.current.find((x) => x.simId === sid);
          const tcol = pickTimeColumn(gg?.columns?.length ? gg.columns : Object.keys(rows[0]));
          if (!tcol) continue;
          for (const row of rows) {
            const v = parseFloat(row[tcol]);
            if (!Number.isNaN(v)) {
              gMin = Math.min(gMin, v);
              gMax = Math.max(gMax, v);
            }
          }
        }
        const tR =
          Number.isFinite(gMin) && Number.isFinite(gMax) ? { min: gMin, max: gMax } : m.timeRange;
        return { ...m, timeRange: tR };
      });
    };

    const prev = ensembleLoadChainsRef.current[memberSimId] || Promise.resolve();
    const next = prev.then(run, run);
    ensembleLoadChainsRef.current[memberSimId] = next.catch((err) => {
      console.error('[DCS:ensemble-plot] ensureEnsembleMemberColumnsLoaded chain rejected', memberSimId, err);
    });
    return next;
  }, [designApiPath]);

  const handleOpenVariablePresenceDialog = useCallback((componentList) => {
    if (!componentList?.length) return;
    setVariablePresencePicker({ components: componentList });
  }, []);

  const handleOpenVariablePresenceDialogConnections = useCallback((connectionList) => {
    if (!connectionList?.length) return;
    setVariablePresencePicker({ connections: connectionList });
  }, []);

  const handleVariablePresenceRuleConfirm = useCallback(
    async (payload) => {
      const id = `vdp-${Date.now()}`;
      const rule = {
        id,
        column: payload.column,
        componentIds: [...(payload.componentIds || [])],
        connectionIds: [...(payload.connectionIds || [])],
        when: payload.when,
        threshold: payload.threshold,
      };
      try {
        const parsed = parseEnsembleQualifiedColumn(payload.column);
        if (parsed && designApiPath) {
          const g = ensembleColumnGroupsRef.current.find((x) => x.simId === parsed.simId);
          const tc = pickTimeColumn(g?.columns || []);
          await ensureEnsembleMemberColumnsLoaded(
            parsed.simId,
            [parsed.column, ...(tc ? [tc] : [])].filter(Boolean),
          );
        } else if (
          designApiPath &&
          simulationMetadataRef.current?.id &&
          !simulationMetadataRef.current?.isEnsemble
        ) {
          const rows = simulationDataRef.current;
          const tc = rows?.length ? pickTimeColumn(Object.keys(rows[0])) : null;
          await ensureSimulationColumnsLoaded([payload.column, ...(tc ? [tc] : [])].filter(Boolean));
        }
      } catch (e) {
        console.warn('[DCS] variable presence column prefetch', e);
      }
      setVariableDrivenPresence((prev) => [...prev, rule]);
      setVariablePresencePicker(null);
    },
    [designApiPath, ensureEnsembleMemberColumnsLoaded, ensureSimulationColumnsLoaded],
  );

  const handleRemoveVariableDrivenPresenceRule = useCallback((ruleId) => {
    setVariableDrivenPresence((prev) => prev.filter((r) => r.id !== ruleId));
  }, []);

  const ensureEnsemblePlaybackPrimed = useCallback(async () => {
    const members = simulationMetadataRef.current?.memberSimulations || [];
    await Promise.all(
      members.map((sid) => {
        const g = ensembleColumnGroupsRef.current.find((x) => x.simId === sid);
        const cols = g?.columns || [];
        const tc = pickTimeColumn(cols);
        if (!tc) return Promise.resolve();
        return ensureEnsembleMemberColumnsLoaded(sid, [tc]);
      }),
    );
  }, [ensureEnsembleMemberColumnsLoaded]);

  /** Sparkle slots → memberSimId → column names (includes synthetic `formula` Parquet member). */
  const collectConnectionReadoutLoadPlan = useCallback((components) => {
    const members = simulationMetadataRef.current?.memberSimulations || [];
    const validSimIds = new Set(members);
    const formulaGroup = ensembleColumnGroupsRef.current?.find((x) => x.simId === 'formula');
    if (formulaGroup?.columns?.length) validSimIds.add('formula');

    const bySid = new Map();
    for (const comp of components || []) {
      const slots = comp?.connectionReadout?.slots;
      if (!Array.isArray(slots)) continue;
      for (const slot of slots) {
        const sid = slot?.ensembleSimId;
        const col = slot?.column && String(slot.column).trim();
        if (!sid || !col || !validSimIds.has(sid)) continue;
        if (!bySid.has(sid)) bySid.set(sid, new Set());
        bySid.get(sid).add(col);
      }
    }
    return bySid;
  }, []);

  const prefetchConnectionReadoutColumns = useCallback(
    async (components) => {
      if (!designApiPath) return;
      const meta = simulationMetadataRef.current;
      const comps = components ?? canvasComponentsRef.current ?? [];

      if (meta?.isEnsemble) {
        const bySid = collectConnectionReadoutLoadPlan(comps);
        if (bySid.size === 0) return;
        for (const sid of bySid.keys()) {
          const g = ensembleColumnGroupsRef.current.find((x) => x.simId === sid);
          const csvCols = g?.columns || [];
          const tc = pickTimeColumn(csvCols);
          const need = new Set(bySid.get(sid));
          if (tc) need.add(tc);
          const cols = [...need];
          if (!cols.length) continue;
          try {
            await ensureEnsembleMemberColumnsLoaded(sid, cols);
          } catch {
            /* ensureEnsembleMemberColumnsLoaded may have alerted */
          }
        }
        return;
      }

      if (!meta?.id) return;
      const singleCols = new Set();
      for (const comp of comps) {
        const slots = comp?.connectionReadout?.slots;
        if (!Array.isArray(slots)) continue;
        for (const slot of slots) {
          const col = slot?.column && String(slot.column).trim();
          if (col && !slot?.ensembleSimId) singleCols.add(col);
        }
      }
      if (singleCols.size) {
        try {
          await ensureSimulationColumnsLoaded([...singleCols]);
        } catch (e) {
          console.warn('connection readout column prefetch failed', e);
        }
      }
    },
    [
      collectConnectionReadoutLoadPlan,
      designApiPath,
      ensureEnsembleMemberColumnsLoaded,
      ensureSimulationColumnsLoaded,
    ],
  );

  const prefetchConnectionReadoutColumnsRef = useRef(async () => {});
  useLayoutEffect(() => {
    prefetchConnectionReadoutColumnsRef.current = prefetchConnectionReadoutColumns;
  }, [prefetchConnectionReadoutColumns]);

  /*
   * Prefetch Parquet/CSV columns for canvas sparkles as soon as a scenario is loaded (not only on Play).
   * Materialized formula columns live under ensembleSimId `formula`, which is not in member_simulations.
   */
  useEffect(() => {
    if (!designApiPath || !simulationMetadata?.id) return;
    let cancelled = false;
    (async () => {
      if (cancelled) return;
      try {
        await prefetchConnectionReadoutColumns(canvasComponents);
      } catch {
        /* prefetchConnectionReadoutColumns may have alerted */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [
    canvasComponents,
    designApiPath,
    ensembleColumnGroups,
    prefetchConnectionReadoutColumns,
    simulationMetadata?.ensembleId,
    simulationMetadata?.id,
    simulationMetadata?.isEnsemble,
    simulationMetadata?.memberSimulations,
  ]);

  useLayoutEffect(() => {
    ensureEnsemblePlaybackPrimedRef.current = ensureEnsemblePlaybackPrimed;
  }, [ensureEnsemblePlaybackPrimed]);

  const collectEnsembleChartRawColumns = useCallback((chart) => {
    const s = new Set(
      [chart.xColumn, chart.yColumn, chart.timeColumn, ...(chart.yColumns || [])].filter(Boolean),
    );
    if (chart.isMultiComponent && chart.components?.length) {
      for (const c of chart.components) {
        if (c.columnName) s.add(c.columnName);
      }
    }
    return [...s];
  }, []);

  /** memberSimId -> raw column names to fetch (excludes ensemble derived names in base CSV). */
  const collectEnsembleChartLoadPlan = useCallback(
    (chart) => {
      const ensSet = new Set(
        (simulationMetadataRef.current?.derivedVariables || []).map((d) => d.name),
      );
      if (chart.ensembleCrossMember) {
        const parts = [chart.xColumn, chart.yColumn, chart.timeColumn, ...(chart.yColumns || [])].filter(
          (x) => x != null && x !== '',
        );
        if (chart.isMultiComponent && chart.components?.length) {
          for (const c of chart.components) {
            if (c.columnName) parts.push(c.columnName);
          }
        }
        const parsed = parseEnsembleColumnSelections(parts);
        if (!parsed) return {};
        const byM = groupColumnsByEnsembleMember(parsed.items);
        const out = {};
        for (const [sid, cols] of Object.entries(byM)) {
          out[sid] = cols.filter(
            (c) => c && (sid === 'formula' || !ensSet.has(c)),
          );
        }
        return out;
      }
      if (chart.ensembleSimId) {
        const raw = collectEnsembleChartRawColumns(chart);
        const out = {
          [chart.ensembleSimId]: raw.filter(
            (c) => c && (chart.ensembleSimId === 'formula' || !ensSet.has(c)),
          ),
        };
        return out;
      }
      return {};
    },
    [collectEnsembleChartRawColumns],
  );

  const onEnsureEnsembleChartColumns = useCallback(
    async (chart) => {
      if (!simulationMetadataRef.current?.isEnsemble) return;
      const plan = collectEnsembleChartLoadPlan(chart);
      for (const memberSimId of Object.keys(plan)) {
        const toLoad = plan[memberSimId];
        if (!memberSimId || !toLoad?.length) continue;
        try {
          await ensureEnsembleMemberColumnsLoaded(memberSimId, toLoad);
        } catch (e) {
          console.error('[DCS:ensemble-plot] onEnsureEnsembleChartColumns error', memberSimId, e);
        }
      }
    },
    [collectEnsembleChartLoadPlan, ensureEnsembleMemberColumnsLoaded],
  );

  useLayoutEffect(() => {
    onEnsureEnsembleChartColumnsRef.current = onEnsureEnsembleChartColumns;
  }, [onEnsureEnsembleChartColumns]);

  const preloadEnsembleChartPanelColumnsRef = useRef(async () => {});

  const preloadEnsembleChartPanelColumns = useCallback(
    async (chartPanel, primaryMemberId) => {
      const chartsToDisplay = chartPanel?.charts_to_display || [];
      if (!chartsToDisplay.length || !primaryMemberId) return;
      const { newCharts } = buildOpenChartsFromChartsToDisplay(
        chartsToDisplay,
        canvasComponentsRef.current,
        (def) =>
          def.ensemble_sim_id ? `${def.ensemble_sim_id}.data.csv` : `${primaryMemberId}.data.csv`,
      );
      await Promise.all(
        newCharts.filter(Boolean).map((chart) => onEnsureEnsembleChartColumns(chart)),
      );
    },
    [onEnsureEnsembleChartColumns],
  );

  useLayoutEffect(() => {
    preloadEnsembleChartPanelColumnsRef.current = preloadEnsembleChartPanelColumns;
  }, [preloadEnsembleChartPanelColumns]);

  /**
   * STEP 1 + STEP 4: Gate and column picker flow
   *
   * When the user right-clicks a component and chooses "Associate Chart", we first check
   * whether a simulation is loaded. If not, we show an instructive message. If yes,
   * we open the column picker dialog (Step 4) so the user can pick X and Y columns from
   * the current simulation's CSV. On confirm, we add the chart and persist to .sim.json.
   */
  const handleAssociateChart = (component, chartType) => {
    if (!simulationReadyForCharts) {
      alert('Run a simulation first to add or modify charts.\n\nClick a scenario button in the Simulation Controls panel.');
      return;
    }
    setColumnPickerContext({ component, chartType });
  };

  /**
   * STEP 4: Callback when user confirms column selection in the column picker dialog.
   * We create the chart object, add it to openCharts, persist to .sim.json, and close the dialog.
   */
  const handleColumnPickerConfirm = async ({ xColumn, yColumn, title, alsoOpenInPanel }) => {
    if (!columnPickerContext) return;
    let rawX = xColumn;
    let rawY = yColumn;
    let ensembleSimIdPick;
    let ensembleCrossPick = false;
    if (simulationMetadata?.isEnsemble) {
      const xp = parseEnsembleQualifiedColumn(xColumn);
      const yp = parseEnsembleQualifiedColumn(yColumn);
      if (!xp || !yp) {
        alert('Pick columns using the full member label, e.g. BESS_1 — Time (s).');
        return;
      }
      if (xp.simId === yp.simId) {
        ensembleSimIdPick = xp.simId;
        rawX = xp.column;
        rawY = yp.column;
        try {
          await ensureEnsembleMemberColumnsLoaded(ensembleSimIdPick, [rawX, rawY].filter(Boolean));
        } catch {
          return;
        }
      } else {
        ensembleCrossPick = true;
        try {
          await ensureEnsembleMemberColumnsLoaded(xp.simId, [xp.column].filter(Boolean));
          await ensureEnsembleMemberColumnsLoaded(yp.simId, [yp.column].filter(Boolean));
        } catch {
          return;
        }
      }
    } else {
      await ensureSimulationColumnsLoaded([xColumn, yColumn].filter(Boolean));
    }
    const { component, chartType } = columnPickerContext;
    const mem = simulationMetadata?.memberSimulations || [];
    const primaryMember = mem[0] || 'ensemble';
    const csvName = ensembleCrossPick
      ? `${primaryMember}.data.csv`
      : ensembleSimIdPick
        ? `${ensembleSimIdPick}.data.csv`
        : simulationMetadata?.id
          ? `${simulationMetadata.id}.data.csv`
          : '';

    if (chartType === '2d') {
      const spark = {
        id: `spark-${Date.now()}`,
        xColumn: ensembleCrossPick ? xColumn : rawX,
        yColumn: ensembleCrossPick ? yColumn : rawY,
        ...(ensembleSimIdPick && { ensembleSimId: ensembleSimIdPick }),
        ...(ensembleCrossPick && { ensembleCrossMember: true }),
      };
      setCanvasComponents((prev) =>
        prev.map((c) =>
          c.id === component.id
            ? { ...c, embeddedSparklines: [...(c.embeddedSparklines || []), spark] }
            : c
        )
      );
      setSelectedComponent((prev) =>
        prev?.id === component.id
          ? {
              ...prev,
              embeddedSparklines: [...(prev.embeddedSparklines || []), spark],
            }
          : prev
      );
      if (alsoOpenInPanel) {
        const openChart = {
          id: `open-${Date.now()}`,
          componentId: component.id,
          componentName: component.name,
          chartType,
          csvName,
          xColumn: ensembleCrossPick ? xColumn : rawX,
          yColumn: ensembleCrossPick ? yColumn : rawY,
          title: title || `${component.name} - ${ensembleCrossPick ? (yColumn || '').split(ENSEMBLE_COLUMN_SEP).pop() : rawY}`,
          ...(ensembleSimIdPick && { ensembleSimId: ensembleSimIdPick }),
          ...(ensembleCrossPick && { ensembleCrossMember: true }),
        };
        setOpenCharts((prev) => {
          const next = [...prev, openChart];
          persistChartsToSimJson(next);
          return next;
        });
      }
      setColumnPickerContext(null);
      return;
    }

    const openChart = {
      id: `open-${Date.now()}`,
      componentId: component.id,
      componentName: component.name,
      chartType,
      csvName,
      xColumn: ensembleCrossPick ? xColumn : rawX,
      yColumn: ensembleCrossPick ? yColumn : rawY,
      title: title || `${component.name} - ${ensembleCrossPick ? (yColumn || '').split(ENSEMBLE_COLUMN_SEP).pop() : rawY}`,
      ...(ensembleSimIdPick && { ensembleSimId: ensembleSimIdPick }),
      ...(ensembleCrossPick && { ensembleCrossMember: true }),
    };
    setOpenCharts(prev => {
      const next = [...prev, openChart];
      persistChartsToSimJson(next);
      return next;
    });
    setColumnPickerContext(null);
  };

  const handleConnectionReadoutSave = useCallback(
    async (config, componentId) => {
      // Apply readout to canvas state first so “Save Design” always serializes it even if the user
      // saves while column prefetch is still running (previously we updated only after awaits).
      handleUpdateComponent(componentId, { connectionReadout: config });
      try {
        for (const s of config.slots) {
          if (!s.column) continue;
          if (simulationMetadataRef.current?.isEnsemble && s.ensembleSimId) {
            await ensureEnsembleMemberColumnsLoaded(s.ensembleSimId, [s.column]);
          }
        }
        const singleCols = config.slots
          .filter((s) => s.column && !s.ensembleSimId)
          .map((s) => s.column);
        if (singleCols.length) {
          await ensureSimulationColumnsLoaded(singleCols);
        }
      } catch (e) {
        console.warn('connection readout column prefetch failed', e);
      }
    },
    [ensureEnsembleMemberColumnsLoaded, ensureSimulationColumnsLoaded, handleUpdateComponent],
  );

  const handleConnectionReadoutRemove = useCallback((componentId) => {
    handleUpdateComponent(componentId, { connectionReadout: null });
    setConnectionReadoutContext(null);
  }, [handleUpdateComponent]);

  /**
   * Handle opening a chart in the bottom panel (from a component's predefined charts).
   * After adding, we persist to .sim.json so the chart list is saved.
   */
  const handleOpenChart = async (component, chart) => {
    console.log('📊 Opening chart:', chart.chartType, 'for', component.name);
    
    const isAlreadyOpen = openCharts.some(c => 
      c.componentId === component.id && c.chartId === chart.id
    );
    if (isAlreadyOpen) {
      console.log('⚠️  Chart already open');
      return;
    }

    const ensembleSimFromCsv =
      simulationMetadata?.isEnsemble && chart.csvName?.endsWith('.data.csv')
        ? chart.csvName.replace(/\.data\.csv$/, '')
        : undefined;

    try {
      if (simulationMetadata?.isEnsemble && ensembleSimFromCsv) {
        await ensureEnsembleMemberColumnsLoaded(ensembleSimFromCsv, [
          chart.xColumn,
          chart.yColumn,
          ...(chart.yColumns || []),
        ].filter(Boolean));
      } else if (!simulationMetadata?.isEnsemble) {
        await ensureSimulationColumnsLoaded(
          [chart.xColumn, chart.yColumn, ...(chart.yColumns || [])].filter(Boolean),
        );
      }
    } catch {
      return;
    }

    const openChart = {
      id: `open-${Date.now()}`,
      componentId: component.id,
      componentName: component.name,
      chartId: chart.id,
      chartType: chart.chartType,
      csvName: chart.csvName,
      xColumn: chart.xColumn,
      ...(chart.yColumn != null && { yColumn: chart.yColumn }),
      ...(chart.yColumns != null && { yColumns: chart.yColumns }),
      ...(chart.splitBy && { splitBy: chart.splitBy }),
      ...(chart.manualGroupBreaks?.length && { manualGroupBreaks: chart.manualGroupBreaks }),
      ...(ensembleSimFromCsv && { ensembleSimId: ensembleSimFromCsv }),
    };

    setOpenCharts(prev => {
      const next = [...prev, openChart];
      persistChartsToSimJson(next);
      return next;
    });
  };

  /**
   * Handle creating a multi-component chart (animated bar chart, etc.).
   * After adding the chart to state, we persist the full chart list to .sim.json
   * so the new chart survives a reload.
   */
  const handleCreateMultiComponentChart = async (chartConfig) => {
    console.log('📊 Creating multi-component chart:', chartConfig);

    const cols = [
      chartConfig.timeColumn,
      ...(chartConfig.components || []).map((c) => c.columnName),
    ].filter(Boolean);

    let ensembleSimMulti;
    let normalizedConfig = chartConfig;
    let ensembleCrossMulti = false;
    if (simulationMetadata?.isEnsemble) {
      const parsed = parseEnsembleColumnSelections(cols);
      if (!parsed) {
        alert(
          'Each block must use a qualified name (e.g. LM2500_1 — Time (s)) — text before the — must be the member scenario for that column.',
        );
        return;
      }
      const byMem = groupColumnsByEnsembleMember(parsed.items);
      const ensSet = new Set(
        (simulationMetadata.derivedVariables || []).map((d) => d.name),
      );
      for (const [memberSimId, rawCols] of Object.entries(byMem)) {
        const toLoad = rawCols.filter(
          (c) => c && (memberSimId === 'formula' || !ensSet.has(c)),
        );
        if (!toLoad.length) continue;
        try {
          await ensureEnsembleMemberColumnsLoaded(memberSimId, toLoad);
        } catch {
          return;
        }
      }
      if (isEnsembleCrossMemberSelection(parsed.items)) {
        if (chartConfig.type === 'multi-bar-chart') {
          alert(
            'Multi-block bar chart currently requires all columns to come from the same scenario. Use a multi-line chart to compare different member scenarios, or keep every block in one tab.',
          );
          return;
        }
        ensembleCrossMulti = true;
        normalizedConfig = { ...chartConfig };
      } else {
        const sim0 = parsed.items[0].simId;
        if (!parsed.items.every((it) => it.simId === sim0)) {
          alert('Inconsistent member ids in column picks.');
          return;
        }
        ensembleSimMulti = sim0;
        const rawTime = parsed.items[0].column;
        normalizedConfig = {
          ...chartConfig,
          timeColumn: rawTime,
          components: chartConfig.components.map((c, i) => ({
            ...c,
            columnName: parsed.items[i + 1].column,
          })),
        };
      }
    } else {
      try {
        await ensureSimulationColumnsLoaded(cols);
      } catch {
        return;
      }
    }

    const members = simulationMetadata?.memberSimulations || [];
    const primary = members[0] || 'ensemble';
    const multiChart = {
      id: `multi-${Date.now()}`,
      type: 'multi-component',
      chartType: normalizedConfig.type,
      title: normalizedConfig.title,
      csvName: ensembleSimMulti
        ? `${ensembleSimMulti}.data.csv`
        : ensembleCrossMulti
          ? `${primary}.data.csv`
          : normalizedConfig.csvFile,
      timeColumn: normalizedConfig.timeColumn,
      components: normalizedConfig.components || [],
      isMultiComponent: true,
      ...(ensembleSimMulti && { ensembleSimId: ensembleSimMulti }),
      ...(ensembleCrossMulti && { ensembleCrossMember: true }),
    };

    setOpenCharts(prev => {
      const next = [...prev, multiChart];
      persistChartsToSimJson(next);
      return next;
    });
  };

  /**
   * Add chart from SimulationChartBuilder (Property Panel when sim loaded).
   * Receives { chartType, selections } - maps to xColumn/yColumn based on chart type.
   */
  const handleAddChartFromBuilder = useCallback(async ({ chartType, selections, splitBy, manualGroupBreaks }) => {
    if (!simulationMetadata || !selections?.length) return;

    const lazyCols =
      chartType === 'nd' || chartType === 'stacked-nd'
        ? [...selections]
        : chartType === 'pie'
          ? (() => {
              const mc = (simulationMetadata?.columns || []).filter(Boolean);
              const tc = pickTimeColumn(mc);
              const s = [...selections];
              if (tc && !s.includes(tc)) return [tc, ...s];
              return s;
            })()
        : chartType === '2d' || chartType === 'bar'
          ? selections.slice(0, 2)
          : [...selections];

    let ensembleSimId;
    let rawSelections;
    let ensembleCrossMember = false;
    if (simulationMetadata.isEnsemble) {
      const qList = lazyCols.filter(Boolean);
      const parsed = parseEnsembleColumnSelections(qList);
      if (!parsed) {
        alert(
          'Each column must include its scenario prefix (e.g. LM2500_1 — Time (s)).',
        );
        return;
      }
      const byMem = groupColumnsByEnsembleMember(parsed.items);
      const ensDerivedNames = new Set(
        (simulationMetadata.derivedVariables || []).map((d) => d.name),
      );
      const members = simulationMetadata.memberSimulations || [];
      const primarySim = members[0] || null;
      const ensDerived = simulationMetadata.derivedVariables || [];
      for (const [memberSimId, rawColList] of Object.entries(byMem)) {
        let toLoad = rawColList.filter(
          (c) => c && (memberSimId === 'formula' || !ensDerivedNames.has(c)),
        );
        if (
          !toLoad.length &&
          memberSimId === primarySim &&
          rawColList.some((c) => c && ensDerivedNames.has(c)) &&
          ensDerived.length
        ) {
          const g = ensembleColumnGroupsRef.current.find((x) => x.simId === memberSimId);
          const csvCols = g?.columns || [];
          const tc = pickTimeColumn(csvCols);
          const needD = columnsNeededForDerived(ensDerived, csvCols);
          toLoad = [...new Set([tc, ...needD].filter(Boolean))];
        }
        if (!toLoad.length) {
          console.warn('[DCS:ensemble-plot] addChart: toLoad empty after rules — skipping member', {
            memberSimId,
            rawColList,
            primarySim,
            ensDerivedNames: [...ensDerivedNames],
          });
          continue;
        }
        try {
          await ensureEnsembleMemberColumnsLoaded(memberSimId, toLoad);
        } catch (e) {
          console.error('[DCS:ensemble-plot] addChart: ensureEnsembleMemberColumnsLoaded failed', memberSimId, e);
          return;
        }
      }
      ensembleCrossMember = isEnsembleCrossMemberSelection(parsed.items);
      if (ensembleCrossMember) {
        rawSelections = null;
        ensembleSimId = null;
      } else {
        ensembleSimId = parsed.items[0].simId;
        rawSelections = parsed.items.map((it) => it.column);
      }
    } else {
      try {
        await ensureSimulationColumnsLoaded(lazyCols.filter(Boolean));
      } catch {
        return;
      }
    }

    const members = simulationMetadata.memberSimulations || [];
    const primary = members[0] || 'ensemble';
    const cols = simulationMetadataRef.current?.columns || simulationMetadata.columns || [];
    const csvName = simulationMetadata.isEnsemble
      ? ensembleCrossMember
        ? `${primary}.data.csv`
        : `${ensembleSimId}.data.csv`
      : `${simulationMetadata.id}.data.csv`;
    const comp = canvasComponents[0];
    const componentId = comp?.id || 'sim-data';
    const componentName = comp?.name || simulationMetadata.displayName || 'Simulation';

    let xColumn, yColumn, yColumns, title;
    const sel =
      simulationMetadata.isEnsemble && !ensembleCrossMember
        ? rawSelections
        : !simulationMetadata.isEnsemble
          ? selections
          : null;
    if (ensembleCrossMember) {
      const quals = lazyCols.filter(Boolean);
      if (chartType === 'nd') {
        xColumn = quals[0];
        yColumns = quals.slice(1);
        title = `${componentName} - nD`;
      } else if (chartType === 'pie' && selections?.length >= 2) {
        xColumn = pickTimeColumn(cols.filter(Boolean)) || '';
        yColumns = [...selections];
        title = `${componentName} - Pie`;
      } else if (chartType === 'stacked-nd') {
        xColumn = quals[0];
        yColumns = quals.slice(1);
        title = `${componentName} - Stacked nD`;
      } else if (chartType === '2d' || chartType === 'bar') {
        xColumn = quals[0];
        yColumn = quals[1];
        const shortY = (quals[1] || '').split(ENSEMBLE_COLUMN_SEP).pop() || yColumn;
        title = `${componentName} - ${shortY}`;
      } else {
        xColumn = cols[0] || quals[0];
        yColumn = quals[0];
        title = `${componentName} - ${yColumn}`;
      }
    } else if (chartType === 'nd') {
      xColumn = sel[0];
      yColumns = sel.slice(1);
      title = `${componentName} - nD`;
    } else if (chartType === 'pie') {
      xColumn = pickTimeColumn(cols.filter(Boolean)) || '';
      yColumns = [...selections];
      title = `${componentName} - Pie`;
    } else if (chartType === 'stacked-nd') {
      xColumn = sel[0];
      yColumns = sel.slice(1);
      title = `${componentName} - Stacked nD`;
    } else if (chartType === '2d' || chartType === 'bar') {
      xColumn = sel[0];
      yColumn = sel[1];
      title = `${componentName} - ${yColumn}`;
    } else {
      xColumn = cols[0] || sel[0];
      yColumn = sel[0];
      title = `${componentName} - ${sel[0]}`;
    }

    const openChart = {
      id: `open-${Date.now()}`,
      componentId,
      componentName,
      chartType,
      csvName,
      xColumn,
      ...(yColumn != null && { yColumn }),
      ...(yColumns != null && { yColumns }),
      ...(chartType === 'stacked-nd' && splitBy && { splitBy }),
      ...(chartType === 'stacked-nd' && splitBy === 'manual' && manualGroupBreaks?.length && { manualGroupBreaks }),
      title,
      ...(ensembleSimId && { ensembleSimId }),
      ...(ensembleCrossMember && { ensembleCrossMember: true }),
    };
    setOpenCharts(prev => {
      const next = [...prev, openChart];
      persistChartsToSimJson(next);
      return next;
    });
  }, [
    simulationMetadata,
    ensureSimulationColumnsLoaded,
    ensureEnsembleMemberColumnsLoaded,
    canvasComponents,
    persistChartsToSimJson,
  ]);

  /**
   * Add a derived variable (formula-based column).
   * Ensemble mode: saves formula to .ensemble.json, materializes to formula.data.csv on disk,
   * then refreshes the formula group in the Variables panel — nothing is added to ƒ (live).
   * Single-scenario mode: augments in-memory simulationData and persists.
   */
  const handleAddDerivedVariable = useCallback(async (formula, variableName, options = {}) => {
    const { quick = false } = options;
    if (!currentConfigName) return;
    const meta = simulationMetadataRef.current;
    if (!meta?.id) return;
    if (meta.isEnsemble && !meta.ensembleId) return;

    if (!meta.isEnsemble) {
      const rows = simulationDataRef.current;
      if (!rows?.length) {
        alert('No simulation rows loaded — load scenario data before adding a derived variable.');
        return;
      }
    }

    const isEns = !!meta.isEnsemble;
    const overlayWorking = isEns
      ? {
          phase: 'working',
          headline: `Writing ${FORMULA_PARQUET_DISPLAY_NAME}…`,
          detail: quick
            ? 'Adding this column to Parquet on disk. Please wait — do not close the tab.'
            : 'Materializing formulas to Parquet on disk. Please wait — do not close the tab.',
        }
      : {
          phase: 'working',
          headline: 'Saving formula variable…',
          detail: 'Writing to your scenario configuration. Please wait.',
        };
    setDerivedVariableCommitOverlay(overlayWorking);

    try {
      if (isEns) {
        const eid = meta.ensembleId;
        const prevDv = meta.derivedVariables ?? [];
        const newDerived = [...prevDv, { name: variableName, formula }];

        await persistChartsToSimJson(openCharts, { derived_variables: newDerived });

        const matParams = new URLSearchParams();
        if (quick) {
          matParams.set('incremental', 'true');
          matParams.set('variable_name', variableName);
        }
        const matQuery = matParams.toString();
        const matUrl = `${API_BASE_URL}/api/designs/${encodeURIComponent(
          designApiPath,
        )}/ensembles/${encodeURIComponent(eid)}/materialize-formula-csv${matQuery ? `?${matQuery}` : ''}`;
        const matRes = await fetch(matUrl, { method: 'POST' });
        if (!matRes.ok) {
          const errText = await matRes.text();
          throw new Error(errText || `Materialize failed (${matRes.status})`);
        }

        const formulaMeta = await fetchSimulationMetadata(designApiPath, 'formula');
        if (formulaMeta?.columns?.length) {
          setEnsembleColumnGroups((prev) => {
            const withoutFormula = prev.filter((g) => g.simId !== 'formula');
            return [...withoutFormula, { simId: 'formula', columns: formulaMeta.columns }];
          });
          setSimulationMetadata((prev) => {
            const existing = new Set(prev.columns || []);
            const next = [...(prev.columns || [])];
            for (const c of formulaMeta.columns) {
              const q = qualifyEnsembleColumn('formula', c);
              if (!existing.has(q)) next.push(q);
            }
            return { ...prev, derivedVariables: newDerived, columns: next };
          });
        } else {
          setSimulationMetadata((prev) => ({ ...prev, derivedVariables: newDerived }));
        }

        setDerivedVariableCommitOverlay({
          phase: 'done',
          headline: `${FORMULA_PARQUET_DISPLAY_NAME} is ready`,
          detail:
            'Etched in Parquet and solidified on disk — treated like any other variable from now on.',
        });
        await new Promise((resolve) => setTimeout(resolve, 1100));
        return;
      }

      const rows = simulationDataRef.current;
      const prevDvSingle = meta.derivedVariables || [];
      const newDerived = [...prevDvSingle, { name: variableName, formula }];
      const augmented = augmentRowsWithDerived(rows, [{ name: variableName, formula }]);
      setSimulationMetadata((prev) => {
        const augKeys = Object.keys(augmented[0] || {});
        const base = Array.isArray(prev.columns) && prev.columns.length ? [...prev.columns] : [...augKeys];
        const colSet = new Set(base);
        for (const k of augKeys) {
          if (!colSet.has(k)) {
            base.push(k);
            colSet.add(k);
          }
        }
        return { ...prev, derivedVariables: newDerived, columns: base };
      });
      setSimulationData(augmented);
      await persistChartsToSimJson(openCharts, { derived_variables: newDerived });
      setDerivedVariableCommitOverlay({
        phase: 'done',
        headline: 'Formula variable saved',
        detail: 'You can use this column in charts and sparkles.',
      });
      await new Promise((resolve) => setTimeout(resolve, 900));
    } catch (e) {
      console.error('handleAddDerivedVariable', e);
      alert(e?.message || String(e));
    } finally {
      setDerivedVariableCommitOverlay(null);
    }
  }, [currentConfigName, openCharts, persistChartsToSimJson, designApiPath]);

  /**
   * Delete one CSV column from disk (Parquet bundle + manifest + SQLite mirror + derived prune),
   * then refresh metadata and in-memory rows.
   */
  const handleRemoveScenarioColumn = useCallback(
    async ({ simId: memberSimId, rawColumn }) => {
      const col = (rawColumn ?? '').trim();
      if (!col || !designApiPath || !currentConfigName) return;

      const snap = simulationMetadataRef.current;
      const targetSimId = snap?.isEnsemble ? memberSimId : snap?.id;
      if (!targetSimId) return;
      if (snap?.isEnsemble && !memberSimId) {
        alert('Missing member scenario id.');
        return;
      }

      if (
        !window.confirm(
          `Remove "${col}" from scenario "${targetSimId}"?\nThis deletes stored column data (Parquet / manifest), matching derived-variable definitions, and the SQLite mirror.`,
        )
      ) {
        return;
      }

      const url = `${API_BASE_URL}/api/designs/${encodeURIComponent(designApiPath)}/simulations/${encodeURIComponent(targetSimId)}/column?name=${encodeURIComponent(col)}`;
      let res;
      try {
        res = await fetch(url, { method: 'DELETE' });
      } catch (e) {
        alert(`Network error: ${e.message || e}`);
        return;
      }
      if (!res.ok) {
        try {
          const t = await res.text();
          alert(t || `Remove failed (${res.status})`);
        } catch (_) {
          alert(`Remove failed (${res.status})`);
        }
        return;
      }

      try {
        await deleteCachedSimulationPayload(designApiPath, targetSimId);
      } catch (_) {
        /* ignore IDB */
      }

      let meta;
      try {
        meta = await fetchSimulationMetadata(designApiPath, targetSimId);
      } catch (e) {
        alert(`Removed on server but metadata refresh failed: ${e.message || e}`);
        return;
      }

      const derivedNow = meta.sim_config?.derived_variables || [];
      ensembleMemberDerivedBySimIdRef.current = {
        ...ensembleMemberDerivedBySimIdRef.current,
        [targetSimId]: derivedNow,
      };
      ensembleMemberMetaCacheRef.current = {
        ...ensembleMemberMetaCacheRef.current,
        [targetSimId]: meta,
      };

      const snapAfter = simulationMetadataRef.current;
      const qRemoved = qualifyEnsembleColumn(targetSimId, col);
      const filteredEnsDerived =
        snapAfter?.isEnsemble && targetSimId === 'formula'
          ? (snapAfter.derivedVariables || []).filter(
              (d) => String(d?.name ?? '').trim() !== col.trim(),
            )
          : snapAfter?.derivedVariables || [];

      if (snapAfter?.isEnsemble) {
        setEnsembleColumnGroups((prev) =>
          prev.map((g) =>
            g.simId === targetSimId ? { ...g, columns: meta.columns || [] } : g,
          ),
        );
        setSimulationMetadata((prev) => {
          if (!prev?.isEnsemble) return prev;
          return {
            ...prev,
            columns: (prev.columns || []).filter((c) => c !== qRemoved),
            rowCount: Math.max(prev.rowCount ?? 0, meta.row_count ?? 0),
            ...(targetSimId === 'formula' ? { derivedVariables: filteredEnsDerived } : {}),
          };
        });
        const eid = snapAfter?.ensembleId;
        if (eid && targetSimId === 'formula') {
          setDesignEnsembles((prev) =>
            prev.map((ent) =>
              ent.id === eid
                ? {
                    ...ent,
                    chart_panel: {
                      ...(ent.chart_panel || {}),
                      derived_variables: filteredEnsDerived,
                    },
                  }
                : ent,
            ),
          );
        }

        const loadedMap = ensembleMemberSimulationDataRef.current || {};
        const existingRows = loadedMap[targetSimId];
        const members = snapAfter.memberSimulations || [];
        const primary = members[0];

        const stripRows = (rows) =>
          rows?.length
            ? rows.map((row) => {
                const o = { ...row };
                const hit =
                  Object.keys(o).find((k) => k === col || String(k).trim() === col.trim()) ?? null;
                if (hit) delete o[hit];
                return o;
              })
            : rows;

        if (existingRows?.length) {
          let stripped = stripRows(existingRows);
          stripped = augmentRowsWithDerived(stripped, derivedNow);
          let nextMap = { ...loadedMap, [targetSimId]: stripped };
          const ensCross = filteredEnsDerived;
          if (ensCross.length && primary) {
            nextMap = augmentEnsemblePrimaryWithCrossMemberDerived(members, nextMap, ensCross, primary);
          }
          ensembleMemberSimulationDataRef.current = nextMap;
          setEnsembleMemberSimulationData(nextMap);
          if (primary && targetSimId === primary) {
            simulationRawRowsRef.current = nextMap[primary];
            setSimulationData(nextMap[primary]);
          }
        }
        return;
      }

      let columnsForUi = [...(meta.columns || [])];
      const colSet = new Set(columnsForUi);
      for (const { name } of derivedNow) {
        if (name && !colSet.has(name)) {
          columnsForUi.push(name);
          colSet.add(name);
        }
      }

      const raw = simulationRawRowsRef.current;
      const rawFor = simulationRawRowsSimIdRef.current;
      if (raw?.length && rawFor === targetSimId) {
        const stripped = raw.map((row) => {
          const o = { ...row };
          const hit =
            Object.keys(o).find((k) => k === col || String(k).trim() === col.trim()) ?? null;
          if (hit) delete o[hit];
          return o;
        });
        simulationRawRowsRef.current = stripped;
        setSimulationData(augmentRowsWithDerived(stripped, derivedNow));
      } else {
        setSimulationData((prev) => {
          if (!prev?.length) return prev;
          return prev.map((row) => {
            const o = { ...row };
            const hit =
              Object.keys(o).find((k) => k === col || String(k).trim() === col.trim()) ?? null;
            if (hit) delete o[hit];
            return o;
          });
        });
      }

      if (useLazySimulationData && lazyColumnNeedRef.current?.length) {
        lazyColumnNeedRef.current = lazyColumnNeedRef.current.filter(
          (k) => k !== col && String(k).trim() !== col.trim(),
        );
      }

      setSimulationMetadata((prev) => ({
        ...prev,
        rowCount: meta.row_count ?? prev.rowCount,
        columns: columnsForUi,
        derivedVariables: derivedNow,
        timeRange:
          meta.time_column_min != null && meta.time_column_max != null
            ? { min: meta.time_column_min, max: meta.time_column_max }
            : prev.timeRange,
      }));
    },
    [designApiPath, currentConfigName, useLazySimulationData],
  );

  /** Open editor dialog for one ensemble member (rename + CSV replace). */
  const handleEditEnsembleMember = useCallback(
    (simId) => {
      if (!simId || !designApiPath || !currentConfigName) return;
      if (isFormulaParquetScenarioId(simId)) return;
      const group = ensembleColumnGroups.find((g) => g.simId === simId);
      setEnsembleMemberEditor({ simId, columns: group?.columns || [] });
    },
    [designApiPath, currentConfigName, ensembleColumnGroups],
  );

  /** Rename one ensemble member scenario id (updates disk refs + in-memory charts/readouts). */
  const applyEnsembleMemberRename = useCallback(
    async (oldSimId, newSimId) => {
      if (!oldSimId || !newSimId || oldSimId === newSimId || !designApiPath) return;

      const url = `${API_BASE_URL}/api/designs/${encodeURIComponent(designApiPath)}/simulations/${encodeURIComponent(oldSimId)}/rename`;
      let res;
      try {
        res = await fetch(url, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ new_sim_name: newSimId }),
        });
      } catch (e) {
        throw new Error(e.message || String(e));
      }
      if (!res.ok) {
        try {
          const err = await res.json();
          throw new Error(err.detail || `Rename failed (${res.status})`);
        } catch (e) {
          if (e.message?.startsWith('Rename failed')) throw e;
          throw new Error(`Rename failed (${res.status})`);
        }
      }

      setEnsembleColumnGroups((prev) => remapEnsembleColumnGroups(prev, oldSimId, newSimId));
      setOpenCharts((prev) => prev.map((c) => remapOpenChartForSimRename(c, oldSimId, newSimId)));
      setCanvasComponents((prev) => remapCanvasComponentsForSimRename(prev, oldSimId, newSimId));
      setVariableDrivenPresence((prev) => remapVariableDrivenPresenceRules(prev, oldSimId, newSimId));
      setSimulationMetadata((prev) => remapSimulationMetadataForSimRename(prev, oldSimId, newSimId));

      setEnsembleMemberSimulationData((prev) => {
        const next = remapEnsembleMemberData(prev, oldSimId, newSimId);
        ensembleMemberSimulationDataRef.current = next;
        return next;
      });

      if (ensembleMemberDerivedBySimIdRef.current?.[oldSimId]) {
        ensembleMemberDerivedBySimIdRef.current = {
          ...ensembleMemberDerivedBySimIdRef.current,
          [newSimId]: ensembleMemberDerivedBySimIdRef.current[oldSimId],
        };
        delete ensembleMemberDerivedBySimIdRef.current[oldSimId];
      }
      if (ensembleMemberMetaCacheRef.current?.[oldSimId]) {
        ensembleMemberMetaCacheRef.current = {
          ...ensembleMemberMetaCacheRef.current,
          [newSimId]: ensembleMemberMetaCacheRef.current[oldSimId],
        };
        delete ensembleMemberMetaCacheRef.current[oldSimId];
      }
      if (ensembleLoadChainsRef.current?.[oldSimId]) {
        ensembleLoadChainsRef.current = {
          ...ensembleLoadChainsRef.current,
          [newSimId]: ensembleLoadChainsRef.current[oldSimId],
        };
        delete ensembleLoadChainsRef.current[oldSimId];
      }

      await refreshSimulationsList();
      if (csvStatus?.use_design_dir) await refreshDesignEnsembles();
    },
    [designApiPath, refreshSimulationsList, refreshDesignEnsembles, csvStatus?.use_design_dir],
  );

  const handleReplaceEnsembleMemberCsv = useCallback(
    async (simId, file) => {
      if (!designApiPath || !file || !simId) {
        throw new Error('Missing upload file or scenario id.');
      }
      const formData = new FormData();
      formData.append('file', file);
      const response = await fetch(
        `${API_BASE_URL}/api/designs/${encodeURIComponent(designApiPath)}/simulations/${encodeURIComponent(simId)}/data`,
        { method: 'POST', body: formData },
      );
      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        const detail = errData.detail;
        throw new Error(
          typeof detail === 'string' ? detail : detail ? JSON.stringify(detail) : response.statusText,
        );
      }
      const result = await response.json();
      await deleteCachedSimulationPayload(designApiPath, simId);
      setEnsembleMemberSimulationData((prev) => {
        if (!prev?.[simId]) return prev;
        const next = { ...prev };
        delete next[simId];
        ensembleMemberSimulationDataRef.current = next;
        return next;
      });
      if (ensembleMemberMetaCacheRef.current) {
        delete ensembleMemberMetaCacheRef.current[simId];
      }
      if (ensembleLoadChainsRef.current) {
        delete ensembleLoadChainsRef.current[simId];
      }
      if (simulationRawRowsSimIdRef.current === simId) {
        simulationRawRowsRef.current = null;
        simulationRawRowsSimIdRef.current = null;
      }
      if (loopChartPlaybackStateRef.current) {
        for (const chart of openChartsRef.current || []) {
          if (chart.ensembleSimId === simId) {
            delete loopChartPlaybackStateRef.current[chart.id];
          }
        }
      }
      await refreshSimulationsList();
      if (result.row_count != null) {
        setSimulationMetadata((prev) => {
          if (!prev?.isEnsemble) return prev;
          return {
            ...prev,
            rowCount: Math.max(prev.rowCount ?? 0, Number(result.row_count) || 0),
          };
        });
      }
      return {
        row_count: result.row_count,
        column_count: result.column_count,
        message: `Replaced ${result.row_count} rows (${result.column_count} columns). Eye preview will show the new data.`,
      };
    },
    [designApiPath, refreshSimulationsList],
  );

  const handleRemoveEnsembleLiveDerived = useCallback(
    async (variableName) => {
      const vn = (variableName ?? '').trim();
      const metaInst = simulationMetadataRef.current;
      const eid = metaInst?.ensembleId;
      if (!vn || !designApiPath || !currentConfigName || !metaInst?.isEnsemble || !eid) return;

      if (
        !window.confirm(
          `Remove live formula "${vn}" from this ensemble?\nThis removes it from chart_panel (not member Parquet files).`,
        )
      ) {
        return;
      }

      const url = `${API_BASE_URL}/api/designs/${encodeURIComponent(designApiPath)}/ensembles/${encodeURIComponent(eid)}/derived-variables?name=${encodeURIComponent(vn)}`;
      let res;
      try {
        res = await fetch(url, { method: 'DELETE' });
      } catch (e) {
        alert(`Network error: ${e.message || e}`);
        return;
      }
      if (!res.ok) {
        try {
          const t = await res.text();
          alert(t || `Remove failed (${res.status})`);
        } catch (_) {
          alert(`Remove failed (${res.status})`);
        }
        return;
      }

      const members = metaInst.memberSimulations || [];
      const primary = members[0];
      const q = qualifyEnsembleColumn(primary, vn);
      const newDerived = (metaInst.derivedVariables || []).filter((d) => d.name !== vn);

      setSimulationMetadata((prev) => ({
        ...prev,
        derivedVariables: newDerived,
        columns: (prev.columns || []).filter((c) => c !== q),
      }));

      const loaded = ensembleMemberSimulationDataRef.current || {};
      if (primary && loaded[primary]?.length) {
        const stripped = loaded[primary].map((row) => {
          const o = { ...row };
          delete o[vn];
          delete o[q];
          return o;
        });
        let nextMap = { ...loaded, [primary]: stripped };
        nextMap = augmentEnsemblePrimaryWithCrossMemberDerived(members, nextMap, newDerived, primary);
        ensembleMemberSimulationDataRef.current = nextMap;
        setEnsembleMemberSimulationData(nextMap);
        simulationRawRowsRef.current = nextMap[primary];
        setSimulationData(nextMap[primary]);
      }
    },
    [designApiPath, currentConfigName],
  );

  /** Reindex chartStacks when a chart at removedIdx is removed */
  const reindexChartStacksAfterRemove = (stacks, removedIdx) => {
    return stacks
      .map(stack => stack
        .filter(i => i !== removedIdx)
        .map(i => i > removedIdx ? i - 1 : i)
      )
      .filter(stack => stack.length >= 2);
  };

  /**
   * Handle removing a chart from the bottom panel.
   * We compute the next chart list, update state, and persist to .sim.json so the
   * removal is saved and will persist across reloads.
   */
  const handleRemoveChart = (openChartId) => {
    console.log('🗑️  Removing chart:', openChartId);
    const removedIdx = openCharts.findIndex(c => c.id === openChartId);
    const nextCharts = openCharts.filter(c => c.id !== openChartId);
    const nextStacks = removedIdx >= 0 ? reindexChartStacksAfterRemove(chartStacks, removedIdx) : chartStacks;
    setOpenCharts(nextCharts);
    setChartStacks(nextStacks);
    setPerChartSampleStep(prev => {
      const next = { ...prev };
      delete next[openChartId];
      return next;
    });
    persistChartsToSimJson(nextCharts, { chart_stacks: nextStacks });
  };

  /** Update chart labels/title — persists to .sim.json. */
  const handleUpdateChart = useCallback((chartId, overrides) => {
    setOpenCharts(prev => {
      const next = prev.map(c => c.id === chartId ? { ...c, ...overrides } : c);
      persistChartsToSimJson(next);
      return next;
    });
  }, [persistChartsToSimJson]);

  /**
   * Handle closing the entire chart panel.
   * We clear charts and persist the empty list to .sim.json so reopening the design
   * will start with no charts.
   */
  const handleCloseChartPanel = () => {
    console.log('❌ Closing chart panel');
    setOpenCharts([]);
    setChartStacks([]);
    setPerChartSampleStep({});
    persistChartsToSimJson([], { chart_stacks: [] });
  };

  const handleStackCharts = (selectedChartIds) => {
    if (!selectedChartIds || selectedChartIds.size < 2) return;
    const indices = openCharts
      .map((c, i) => (selectedChartIds.has(c.id) ? i : -1))
      .filter(i => i >= 0)
      .sort((a, b) => a - b);
    if (indices.length < 2) return;
    if (dualWorkspaceDrawers || quadChartDrawers) {
      const drawerOf = (i) => {
        const ch = openCharts[i];
        if (!ch) return 'chart1';
        const d = getChartUiDrawer(ch);
        if (quadChartDrawers) return d;
        return d === 'chart2' ? 'chart2' : 'chart1';
      };
      const d0 = drawerOf(indices[0]);
      if (indices.some((i) => drawerOf(i) !== d0)) {
        alert(
          quadChartDrawers
            ? 'You can only stack charts that are in the same quadrant (chart1–chart4).'
            : 'You can only stack charts that are in the same drawer (chart1 or chart2).',
        );
        return;
      }
    }
    const selectedSet = new Set(indices);
    const nextStacks = chartStacks
      .map(stack => stack.filter(i => !selectedSet.has(i)))
      .filter(stack => stack.length >= 2);
    nextStacks.push(indices);
    setChartStacks(nextStacks);
    persistChartsToSimJson(openCharts, { chart_stacks: nextStacks });
  };

  const handleUnstackCharts = (selectedChartIds) => {
    if (!selectedChartIds || selectedChartIds.size === 0) return;
    const selectedIndices = new Set(
      openCharts.map((c, i) => (selectedChartIds.has(c.id) ? i : -1)).filter(i => i >= 0)
    );
    const nextStacks = chartStacks
      .map(stack => stack.filter(i => !selectedIndices.has(i)))
      .filter(stack => stack.length >= 2);
    setChartStacks(nextStacks);
    persistChartsToSimJson(openCharts, { chart_stacks: nextStacks });
  };

  const applyChartUiDrawer = useCallback((chart, drawer) => {
    const normalized = normalizeChartUiDrawer(drawer);
    if (normalized === 'chart1') {
      const next = { ...chart };
      delete next.uiDrawer;
      return next;
    }
    return { ...chart, uiDrawer: normalized };
  }, []);

  /** Move chart between chart1–chart4 drawers. */
  const handleMoveChartDrawer = (chartId, drawer) => {
    const normalized = normalizeChartUiDrawer(drawer);
    if (!chartId || !CHART_DRAWER_KEYS.includes(normalized)) return;
    setOpenCharts((prev) => {
      const nextCharts = prev.map((c) => {
        if (c.id !== chartId) return c;
        return applyChartUiDrawer(c, normalized);
      });
      setChartStacks((prevStacks) => {
        const nextStacks = sanitizeStacksForDrawers(nextCharts, prevStacks, {
          quad: quadChartDrawers,
        });
        persistChartsToSimJson(nextCharts, { chart_stacks: nextStacks });
        return nextStacks;
      });
      return nextCharts;
    });
  };

  /** Swap quadrant/stack slot between two charts (toolbar drag-and-drop). */
  const handleSwapChartDrawers = useCallback((chartIdA, chartIdB) => {
    if (!chartIdA || !chartIdB || chartIdA === chartIdB) return;
    setOpenCharts((prev) => {
      const idxA = prev.findIndex((c) => c.id === chartIdA);
      const idxB = prev.findIndex((c) => c.id === chartIdB);
      if (idxA < 0 || idxB < 0) return prev;

      const chartA = prev[idxA];
      const chartB = prev[idxB];
      const drawerA = getChartUiDrawer(chartA);
      const drawerB = getChartUiDrawer(chartB);

      if (drawerA !== drawerB) {
        const nextCharts = prev.map((c) => {
          if (c.id === chartIdA) return applyChartUiDrawer(c, drawerB);
          if (c.id === chartIdB) return applyChartUiDrawer(c, drawerA);
          return c;
        });
        setChartStacks((prevStacks) => {
          const nextStacks = sanitizeStacksForDrawers(nextCharts, prevStacks, {
            quad: quadChartDrawers,
          });
          persistChartsToSimJson(nextCharts, { chart_stacks: nextStacks });
          return nextStacks;
        });
        return nextCharts;
      }

      const stackAt = (chartStacks || []).findIndex(
        (stack) => stack.length >= 2 && stack.includes(idxA) && stack.includes(idxB),
      );
      const remapStackIndices = (stack) =>
        stack.map((fi) => {
          if (fi === idxA) return idxB;
          if (fi === idxB) return idxA;
          return fi;
        });

      let nextCharts = prev;
      let nextStacks;

      if (stackAt >= 0) {
        nextStacks = chartStacks.map((stack, i) =>
          i === stackAt ? remapStackIndices(stack) : stack,
        );
      } else {
        nextCharts = [...prev];
        [nextCharts[idxA], nextCharts[idxB]] = [nextCharts[idxB], nextCharts[idxA]];
        nextStacks = (chartStacks || []).map(remapStackIndices);
      }

      setChartStacks(() => {
        persistChartsToSimJson(nextCharts, { chart_stacks: nextStacks });
        return nextStacks;
      });

      return nextCharts;
    });
  }, [applyChartUiDrawer, chartStacks, quadChartDrawers, persistChartsToSimJson]);

  /**
   * Handle Load - Apply loaded configuration to the app
   */
  const handleConfigurationLoaded = (loadedConfig) => {
    const perfT0 = performance.now();
    console.log('[DCS:perf] handleConfigurationLoaded ▶ START', {
      name: loadedConfig.name,
      t: perfT0,
    });
    const skipSessionRestore = loadSkipSessionRestoreRef.current;
    loadSkipSessionRestoreRef.current = false;

    resetSimulationStateForDesignLoad();

    dcsSimDbg('handleConfigurationLoaded ▶', {
      configName: loadedConfig.name,
      skipSessionRestore,
      use_design_dir: loadedConfig.csv_status?.use_design_dir,
      design_catalog_rel: loadedConfig.csv_status?.design_catalog_rel,
      canvasComponentCount: loadedConfig.data?.canvasComponents?.length ?? 0,
      availableSimIds: (loadedConfig.csv_status?.available_simulations || []).map((s) => s.id),
    });

    // Leave wall / configurator overlay when loading a design (e.g. P2R_18 from toolbar Load).
    setConfiguratorOpen(false);
    clearConfiguratorViewFromUrl();

    console.log('✅ Loading configuration:', loadedConfig.name);
    console.log('🔍 Full loadedConfig:', loadedConfig); // DEBUG: See entire response
    console.log('🔍 csv_status:', loadedConfig.csv_status); // DEBUG: Check csv_status
    console.log('🔍 sim_config:', loadedConfig.sim_config); // DEBUG: Check sim_config
    
    // Save the configuration name for future quick saves
    setCurrentConfigName(loadedConfig.name);

    if (
      isP2R18Design(loadedConfig)
      || isP2RChilDesign(loadedConfig)
      || isWind02Design(loadedConfig)
      || isHDAeroDesign(loadedConfig)
      || isHDAeroIdeumDesign(loadedConfig)
    ) {
      // Same as pressing Hide on Simulation Controls — tuck property panel, keep scenario strip.
      setRightRailCollapsed(false);
      setRightRailGridPeek(true);
    } else {
      setRightRailGridPeek(false);
    }

    if (isHDAeroDesign(loadedConfig)) {
      pendingHdAeroInitRef.current = true;
      loadSkipSessionRestoreRef.current = true;
      pendingP2R18InitRef.current = false;
    } else if (isP2R18Design(loadedConfig)) {
      const ideumRemote =
        typeof window !== 'undefined'
          ? parseIdeumRemoteDeepLink(window.location.search)
          : null;
      if (ideumRemote) {
        suppressP2R18DefaultInitRef.current = true;
        pendingP2R18InitRef.current = false;
      } else {
        suppressP2R18DefaultInitRef.current = false;
        pendingP2R18InitRef.current = true;
      }
      loadSkipSessionRestoreRef.current = true;
    }

    // Store CSV status and fetch available simulations
    if (loadedConfig.csv_status) {
      setCsvStatus(loadedConfig.csv_status);
      const sims = loadedConfig.csv_status.available_simulations || [];
      setAvailableSimulations(sims.map(s => s.id));
      const simMap = {};
      sims.forEach(s => {
        simMap[s.id] = {
          display_name: s.display_name,
          description: s.description || '',
          has_data: !!s.has_data,
          ...(s.data_row_count != null && s.data_column_count != null
            ? { data_row_count: s.data_row_count, data_column_count: s.data_column_count }
            : {}),
        };
      });
      setSimConfig(sims.length > 0 ? { simulations: simMap } : null);
    } else {
      console.warn('⚠️ csv_status is missing from backend response!');
      setAvailableSimulations([]);
      setSimConfig(null);
    }
    
    // Extract data from the loaded configuration
    const { data } = loadedConfig;
    const dus = data.designUiSession;
    const loadedExpansion = normalizeDesignExpansion(dus?.designExpansion);
    setDesignExpansion(loadedExpansion);
    setIdeumExpansionMirror(
      isHDAeroIdeumDesign(loadedConfig)
        ? { ...loadedExpansion }
        : { ...DEFAULT_DESIGN_EXPANSION },
    );
    setIdeumSimulationMirror(true);
    confirmedSimulationRunningRef.current = true;
    setIdeumSimulationBusy(false);
    simulationBusyRef.current = false;
    simulationExpectRunningRef.current = null;
    setIdeumSimulateMirror(false);
    setIdeumSimulateLoopMirror(false);
    setIdeumSimulationSpeedMirror(1);
    const pendingNavStack = pendingIdeum05NavStackRef.current;
    pendingIdeum05NavStackRef.current = null;
    const pendingNavStack07 = pendingIdeum07NavStackRef.current;
    pendingIdeum07NavStackRef.current = null;
    const loadedIsIdeum05 = isIdeum05DesignName(loadedConfig.name);
    const loadedIsIdeum07 = isIdeum07DesignName(loadedConfig.name);
    const loadedIsIdeum08 = isIdeum08DesignName(loadedConfig.name);
    const loadedIsIdeumKiosk = loadedIsIdeum07 || loadedIsIdeum08;
    if (loadedIsIdeumKiosk) {
      ideumKioskHomeCatalogRef.current =
        ideumKioskCatalogForDesignName(loadedConfig.name) || DEFAULT_IDEUM_KIOSK_CATALOG;
      setIdeum07NavStack(
        Array.isArray(pendingNavStack07) && pendingNavStack07.length
          ? pendingNavStack07
          : [loadedIsIdeum08 ? IDEUM08_NAV_ROOT : IDEUM07_NAV_ROOT],
      );
      setIdeum05NavStack([IDEUM05_NAV_ROOT]);
    } else {
      setIdeum05NavStack(
        Array.isArray(pendingNavStack) && pendingNavStack.length
          ? pendingNavStack
          : [IDEUM05_NAV_ROOT],
      );
      if (loadedIsIdeum05) {
        ideumKioskHomeCatalogRef.current = IDEUM05_CATALOG;
      }
      setIdeum07NavStack([IDEUM07_NAV_ROOT]);
    }
    const catalogRel = loadedConfig.csv_status?.design_catalog_rel;
    const loadedIsDataCenter =
      isIdeumDataCenterOnlyConfig(data)
      || isDataCenterDesignName(loadedConfig.name)
      || isDataCenterCatalogRef(catalogRel);
    const loadedIsIdeum06Shell =
      isIdeumTrackpadOnlyConfig(data) || isIdeum06DesignName(loadedConfig.name);
    const loadedIsRef200MwShell =
      isIdeumRef200MwOnlyConfig(data)
      || isRef200MwDesignName(loadedConfig.name)
      || isRef200MwCatalogRef(catalogRel);
    const loadedIsConfiguratorShell =
      isIdeumConfiguratorOnlyConfig(data)
      || isDataConfiguratorDesignName(loadedConfig.name)
      || isDataConfiguratorCatalogRef(catalogRel);
    const loadedIsHdAeroShell =
      isIdeumHdAeroShellOnlyConfig(data) && isHDAeroIdeumDesign(loadedConfig);
    if (loadedIsDataCenter) {
      setIdeumShellMode('dataCenter');
      setIdeum05NavStack(['data-centers']);
      setZoom(1);
      setPan({ x: 0, y: 0 });
    } else if (loadedIsRef200MwShell) {
      setIdeumShellMode('ref200Mw');
    } else if (loadedIsConfiguratorShell) {
      setIdeumShellMode('configurator');
      setConfiguratorOpen(false);
      clearConfiguratorViewFromUrl();
    } else if (loadedIsHdAeroShell) {
      setIdeumShellMode('hdAero');
    } else if (loadedIsIdeum06Shell) {
      setIdeumShellMode('trackpad');
    } else {
      setIdeumShellMode(null);
    }
    if (loadedIsIdeum05 || loadedIsIdeumKiosk) {
      const normalizeNav = loadedIsIdeum08
        ? normalizeIdeum08NavViewports
        : loadedIsIdeumKiosk
          ? normalizeIdeum07NavViewports
          : normalizeIdeum05NavViewports;
      const navRoot = loadedIsIdeumKiosk
        ? (loadedIsIdeum08 ? IDEUM08_NAV_ROOT : IDEUM07_NAV_ROOT)
        : IDEUM05_NAV_ROOT;
      ideum05NavViewportsRef.current = normalizeNav(
        data.ideum07NavViewports ?? data.ideum05NavViewports ?? dus?.ideum05NavViewports,
        data.systemState,
      );
      ideum05SkipViewportApplyRef.current = true;
      ideum05PrevNavScreenRef.current = navRoot;
    } else {
      ideum05NavViewportsRef.current = {};
      ideum05BaseSnapshotRef.current = null;
      ideum05OverlayLoadedMetaRef.current = null;
      ideum05PrevNavScreenRef.current = null;
    }
    
    // Apply the loaded state to the application
    if (data.canvasComponents) {
      // Set all components to 'idle' status initially when loaded
      // They will turn 'online' when user presses "Start Simulation"
      const componentsWithIdleStatus = data.canvasComponents.map((comp) => {
        const isHdAeroStubCb =
          comp.id === HD_AERO_CB_A_ID || comp.id === HD_AERO_CB_B_ID;
        if (
          isHdAeroStubCb
          && (isHDAeroDesign(loadedConfig) || isHDAeroIdeumDesign(loadedConfig))
        ) {
          return {
            ...comp,
            status: 'open',
            initialSimStatus: 'open',
            isTripped: false,
          };
        }
        return {
          ...comp,
          status: 'idle',
          isTripped: false,
        };
      });
      setCanvasComponents(
        applyLoadedDesignExpansionToComponents(
          normalizeLoadedCanvasComponents(componentsWithIdleStatus),
          loadedExpansion,
          dus?.designSectionVisibility,
        ),
      );
    }
    
    if (data.connections) {
      setConnections(data.connections);
    }

    if (
      data.canvasBlockTypeScale != null &&
      typeof data.canvasBlockTypeScale === 'object' &&
      !Array.isArray(data.canvasBlockTypeScale)
    ) {
      setCanvasBlockTypeScale(data.canvasBlockTypeScale);
    } else {
      setCanvasBlockTypeScale({});
    }

    const gss = data.globalSampleStep;
    setGlobalSampleStep(normalizeSampleStep(gss));

    const loadedPlaybackTimeRange = normalizePlaybackTimeRange(data.playbackTimeRange);
    setPlaybackTimeRange(loadedPlaybackTimeRange);
    playbackTimeRangeRef.current = loadedPlaybackTimeRange;

    if (
      data.perChartSampleStep != null &&
      typeof data.perChartSampleStep === 'object' &&
      !Array.isArray(data.perChartSampleStep)
    ) {
      const cleaned = {};
      for (const [chartId, v] of Object.entries(data.perChartSampleStep)) {
        if (typeof v === 'number' && Number.isFinite(v) && v >= 1) {
          cleaned[chartId] = Math.min(65536, Math.max(1, Math.round(v)));
        }
      }
      setPerChartSampleStep(cleaned);
    } else {
      setPerChartSampleStep({});
    }

    if (
      dus &&
      typeof dus === 'object' &&
      typeof dus.ensembleId === 'string' &&
      dus.ensembleId.trim() !== ''
    ) {
      pendingDesignUiRestoreRef.current = { ensembleId: dus.ensembleId.trim() };
    } else {
      pendingDesignUiRestoreRef.current = null;
    }
    if (dus?.designSectionVisibility) {
      setDesignSectionVisibility(normalizeDesignSectionVisibility(dus.designSectionVisibility));
    } else {
      setDesignSectionVisibility({ ...DEFAULT_DESIGN_SECTION_VISIBILITY });
    }
    setQuickScenarioBranchCollapsed(
      normalizeQuickScenarioBranchCollapsed(dus?.quickScenarioBranchCollapsed),
    );
    setHiddenChartPanelNamedConfigs(
      normalizeHiddenChartPanelNamedConfigs(dus?.hiddenChartPanelNamedConfigs),
    );
    setMvupsDampingMode(normalizeMvupsDampingMode(dus?.mvupsDampingMode));

    setQuickScenarioButtons(
      ensureMvupsUndampedQuickScenarioButton(
        normalizeQuickScenarioButtons(data.quickScenarioButtons),
        data.named_configuration_keys || [],
      ),
    );
    const ideumComponents = getIdeumComponents(data.canvasComponents || []);
    const ideumModeActive =
      data.ideumKioskMode === true || ideumComponents.length > 0;
    setIdeumKioskMode(ideumModeActive);
    if (!ideumModeActive) {
      setRightRailCollapsed(false);
    }
    setIdeumControlButtons(
      Array.isArray(data.ideumControlButtons) ? data.ideumControlButtons : [],
    );
    setRemoteControlProfile(
      data.remoteControlProfile && typeof data.remoteControlProfile === 'object'
        ? data.remoteControlProfile
        : null,
    );
    setRemoteControlTarget(
      data.remoteControlTarget && typeof data.remoteControlTarget === 'object'
        ? data.remoteControlTarget
        : null,
    );
    setHiddenDefaultQuickScenarios(
      normalizeHiddenDefaultQuickScenarios(data.hiddenDefaultQuickScenarios),
    );

    if (Array.isArray(data.variableDrivenPresence)) {
      setVariableDrivenPresence(
        data.variableDrivenPresence.map((r) => ({
          ...r,
          componentIds: Array.isArray(r.componentIds) ? r.componentIds : [],
          connectionIds: Array.isArray(r.connectionIds) ? r.connectionIds : [],
        })),
      );
    } else {
      setVariableDrivenPresence([]);
    }

    setBusTransferSegments(normalizeBusTransferSegments(data.busTransferSegments));
    
    if (data.systemState) {
      setSystemState(data.systemState);
      
      let restoredViewport = false;
      if (loadedIsIdeum05) {
        restoredViewport = applyIdeum05ViewportForScreen(
          IDEUM05_NAV_ROOT,
          ideum05NavViewportsRef.current[IDEUM05_NAV_ROOT],
        );
      } else {
        // Apply zoom and pan if they exist
        if (data.systemState.zoom !== undefined) {
          const z = Number(data.systemState.zoom);
          setZoom(
            Number.isFinite(z)
              ? Math.min(CANVAS_ZOOM_MAX, Math.max(CANVAS_ZOOM_MIN, z))
              : 1,
          );
          restoredViewport = true;
        }
        if (isSavedViewportPoint(data.systemState.pan)) {
          setPan(data.systemState.pan);
          restoredViewport = true;
        }
        // conf3 stacked designs: restore saved UpperCanvas pan; auto-fit only on first load.
        if (designHasStackedSections(data.canvasComponents)) {
          const savedTop = data.systemState.panTop;
          if (isSavedViewportPoint(savedTop)) {
            setPanTop(savedTop);
            restoredViewport = true;
          } else {
            setPanTop({ x: 0, y: 0 });
            setAutoFitUpperPane(true);
          }
        } else if (isSavedViewportPoint(data.systemState.panTop)) {
          setPanTop(data.systemState.panTop);
          restoredViewport = true;
        } else if (isSavedViewportPoint(data.systemState.pan)) {
          setPanTop(data.systemState.pan);
          restoredViewport = true;
        } else {
          setPanTop({ x: 0, y: 0 });
        }
        if (isSavedViewportPoint(data.systemState.panBottom)) {
          setPanBottom(data.systemState.panBottom);
          restoredViewport = true;
        } else {
          setPanBottom({ x: 0, y: 0 });
        }
        if (restoredViewport) {
          setAutoFitUpperPane(false);
        }
      }
      if (data.systemState.quadBottomRowShare !== undefined) {
        const share = Number(data.systemState.quadBottomRowShare);
        if (Number.isFinite(share)) {
          setQuadBottomRowShare(clampQuadBottomRowShare(share));
        }
      }
      if (data.systemState.simulationRunning !== undefined) {
        setSimulationRunning(data.systemState.simulationRunning);
      }

      const u = data.systemState.uiFontPxShift;
      const c = data.systemState.canvasFontPxShift;
      const col = data.systemState.collapsedComponentFontPxShift;
      if (typeof u === 'number' && Number.isFinite(u)) setUiFontPxShift(clampFontPxShift(Math.round(u)));
      if (typeof c === 'number' && Number.isFinite(c))
        setCanvasFontPxShift(clampFontPxShift(Math.round(c)));
      if (typeof col === 'number' && Number.isFinite(col))
        setCollapsedComponentFontPxShift(clampFontPxShift(Math.round(col)));

      const restoredViewMode = data.systemState.designViewMode;
      if (restoredViewMode === 'canvas' || restoredViewMode === 'image' || restoredViewMode === 'split') {
        setDesignViewMode(restoredViewMode);
      } else {
        setDesignViewMode('canvas');
      }

      const restoredLayout = data.systemState.workspaceLayoutPreset;
      if (
        restoredLayout === 'conf1' ||
        restoredLayout === 'conf2' ||
        restoredLayout === 'conf3' ||
        restoredLayout === 'conf4' ||
        restoredLayout === 'conf5'
      ) {
        setWorkspaceLayoutPreset(restoredLayout);
      }
      setChartDockFractions(sanitizeChartDockFractions(data.systemState.chartSideDockFractions));
    } else {
      setDesignViewMode('canvas');
      setChartDockFractions({});
    }

    // Chart tray is filled when user picks a scenario, or restored via pendingDesignUiRestoreRef.
    setOpenCharts([]);
    
    // Reset selection
    setSelectedComponent(null);
    setSelectedConnection(null);
    setSelectedConnections([]);
    setSelectedComponents([]);

    // Step 4: after Load Design (not URL bootstrap), re-open the last scenario tab for this folder via localStorage.
    if (!skipSessionRestore && loadedConfig.csv_status?.use_design_dir) {
      setSessionRestoreTrigger((n) => n + 1);
    }

    setLastNamedPresetForUi(null);

    console.log('✅ Configuration loaded and applied');
    console.log('[DCS:perf] handleConfigurationLoaded ✓ END (sync React state queued)', {
      totalMs: Math.round(performance.now() - perfT0),
      sessionRestoreWillRun: !skipSessionRestore && !!loadedConfig.csv_status?.use_design_dir,
      note: 'Session restore may start handleRunSimulation async next — watch [DCS:perf] handleRunSimulation',
    });
    dcsSimDbg('handleConfigurationLoaded ✓ applied (session restore will bump unless skipSessionRestore)', {
      skipSessionRestore,
      willTriggerSessionRestore: !skipSessionRestore && !!loadedConfig.csv_status?.use_design_dir,
    });

    const catalogPath = designCatalogPathFromConfig(loadedConfig);
    if (catalogPath) {
      applyDesignToUrl(catalogPath);
    }
  };

  /**
   * Handle Save - Update current config name after save
   */
  const handleConfigurationSaved = (savedConfig) => {
    console.log('✅ Configuration saved:', savedConfig.name);
    
    // Update current config name for future quick saves
    setCurrentConfigName(savedConfig.name);

    // Persist current simulation's charts + sample rates to .sim.json
    if (simulationMetadata?.id) {
      persistChartsToSimJson(openCharts, {
        chart_sample_default: globalSampleStep,
        perChartSampleStep,
      });
    }
  };

  /**
   * Get current configuration for saving
   */
  const getCurrentConfiguration = () => {
    const saveIsIdeum05 = isIdeum05DesignName(currentConfigName);
    if (saveIsIdeum05) {
      captureIdeum05ViewportForScreen(getIdeum05NavScreen(ideum05NavStack));
    }
    const ideum05NavViewports = saveIsIdeum05
      ? { ...ideum05NavViewportsRef.current }
      : undefined;
    const rootViewport = saveIsIdeum05
      ? (ideum05NavViewportsRef.current[IDEUM05_NAV_ROOT] ?? readIdeum05ViewportFromState())
      : null;

    // Ideum05 Reference 500 MW loads HD_Aero as a temporary overlay — never persist overlay canvas into Ideum05.
    const ideum05OverlaySnap = ideum05BaseSnapshotRef.current;
    const preserveIdeum05BaseOnSave =
      saveIsIdeum05 &&
      ideum05OverlaySnap &&
      isIdeum05OverlayScreen(getIdeum05NavScreen(ideum05NavStack));
    const saveComponents = preserveIdeum05BaseOnSave
      ? ideum05OverlaySnap.canvasComponents
      : canvasComponents;
    const saveConnections = preserveIdeum05BaseOnSave
      ? ideum05OverlaySnap.connections
      : connections;
    const saveBlockTypeScale = preserveIdeum05BaseOnSave
      ? ideum05OverlaySnap.canvasBlockTypeScale
      : canvasBlockTypeScale;
    const saveDesignExpansion = preserveIdeum05BaseOnSave
      ? ideum05OverlaySnap.designExpansion
      : designExpansion;
    const saveDesignSectionVisibility = preserveIdeum05BaseOnSave
      ? ideum05OverlaySnap.designSectionVisibility
      : designSectionVisibility;
    const savePan = saveIsIdeum05
      ? (rootViewport?.pan ?? pan)
      : pan;
    const savePanTop = saveIsIdeum05
      ? (rootViewport?.panTop ?? panTop)
      : panTop;
    const savePanBottom = saveIsIdeum05
      ? (rootViewport?.panBottom ?? panBottom)
      : panBottom;
    const saveZoom = saveIsIdeum05
      ? (rootViewport?.zoom ?? zoom)
      : zoom;

    const componentsForSave =
      quadChartDrawers && designHasStackedSections(saveComponents)
        ? saveComponents.map((c) => ({
            ...c,
            canvasPane: resolveComponentCanvasPane(c),
          }))
        : saveComponents;

    return {
      canvasComponents: componentsForSave,
      connections: saveConnections,
      variableDrivenPresence,
      busTransferSegments,
      canvasBlockTypeScale: saveBlockTypeScale,
      globalSampleStep,
      perChartSampleStep,
      playbackTimeRange,
      ...(ideum05NavViewports ? { ideum05NavViewports } : {}),
      designUiSession: {
        ensembleId:
          simulationMetadata?.isEnsemble && simulationMetadata?.ensembleId
            ? simulationMetadata.ensembleId
            : null,
        designSectionVisibility: saveDesignSectionVisibility,
        quickScenarioBranchCollapsed,
        designExpansion: saveDesignExpansion,
        hiddenChartPanelNamedConfigs,
        mvupsDampingMode,
        ...(ideum05NavViewports ? { ideum05NavViewports } : {}),
      },
      quickScenarioButtons,
      hiddenDefaultQuickScenarios,
      ideumKioskMode,
      ideumControlButtons,
      remoteControlProfile,
      remoteControlTarget,
      systemState: {
        simulationRunning,
        zoom: saveZoom,
        pan: savePan,
        panTop: savePanTop,
        panBottom: savePanBottom,
        quadBottomRowShare,
        mode,
        uiFontPxShift,
        canvasFontPxShift,
        collapsedComponentFontPxShift,
        splitPaneTitles,
        designViewMode,
        workspaceLayoutPreset,
        chartSideDockFractions: chartDockFractions,
      },
    };
  };

  const handlePublishPlaybackTimeRange = useCallback(async () => {
    const { range, charts: nextCharts } = applyPlaybackRangeToCharts(
      openCharts,
      playbackTimeRangeRef.current,
    );
    const timeChartCount = nextCharts.filter(isTimeBasedChart).length;

    setPlaybackTimeRange(range);
    playbackTimeRangeRef.current = range;
    setSimulationTime((cur) => {
      const { loopStart, loopEnd } = resolvePlaybackLoopBounds(
        range,
        playbackMinTimeRef.current,
        playbackMaxTimeRef.current,
      );
      if (!Number.isFinite(cur) || cur < loopStart || cur > loopEnd) return loopStart;
      return cur;
    });
    setOpenCharts(nextCharts);

    try {
      if (simulationMetadata?.id && currentConfigName && designApiPath) {
        await persistChartsToSimJson(nextCharts);
      }
      if (currentConfigName) {
        const res = await fetch(`${API_BASE_URL}/api/save`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: currentConfigName,
            data: {
              ...getCurrentConfiguration(),
              playbackTimeRange: range,
            },
          }),
        });
        if (!res.ok) {
          throw new Error((await res.text()) || `Save failed (${res.status})`);
        }
      }
      if (timeChartCount === 0 && openCharts.length > 0) {
        console.warn('Publish: no time-based 2D/nD charts matched t1–t2 axis lock.');
      }
    } catch (e) {
      console.warn(e);
      alert(e.message || 'Failed to publish playback range');
    }
  }, [
    openCharts,
    currentConfigName,
    designApiPath,
    simulationMetadata?.id,
    persistChartsToSimJson,
  ]);

  const handleResetAllConf = useCallback(async () => {
    if (!designApiPath || !csvStatus?.use_design_dir) {
      alert('Load a design-folder scenario first.');
      return;
    }
    if (
      !window.confirm(
        'Reset Start simulation at / End simulation at on ALL saved configurations?\n\nEach chart will use the first and last time value from its data file (Parquet). Saved presets (HD, HD-A, etc.) will be updated on disk.',
      )
    ) {
      return;
    }
    try {
      const res = await fetch(
        `${API_BASE_URL}/api/designs/${encodeURIComponent(designApiPath)}/reset-all-config-simulation-bounds`,
        { method: 'POST' },
      );
      if (!res.ok) {
        const msg = await res.text();
        throw new Error(msg || `Reset failed (${res.status})`);
      }
      const summary = await res.json();

      await refreshSimulationsList();
      await refreshDesignEnsembles();

      ensembleMemberSimulationDataRef.current = {};
      setEnsembleMemberSimulationData({});
      ensembleMemberMetaCacheRef.current = {};
      await deleteCachedSimulationPayload(designApiPath, simulationMetadata?.id);

      const activePreset = activeNamedSimulationConfigRef.current;
      if (simulationMetadata?.isEnsemble && activePreset) {
        await handleActivateNamedSimulationConfig(activePreset);
      } else {
        const resolveBounds = (chart) =>
          resolveChartDataTimeBounds(chart, {
            simulationMetadata: simulationMetadataRef.current,
            simulationData: simulationDataRef.current,
            ensembleMemberSimulationData: ensembleMemberSimulationDataRef.current,
          });
        const { charts: nextCharts } = applyDataBoundsToCharts(openChartsRef.current, resolveBounds);
        setOpenCharts(nextCharts);
        if (simulationMetadata?.id && currentConfigName) {
          await persistChartsToSimJson(nextCharts);
        }
      }

      if (currentConfigName) {
        const saveRes = await fetch(`${API_BASE_URL}/api/save`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: currentConfigName,
            data: getCurrentConfiguration(),
          }),
        });
        if (!saveRes.ok) {
          throw new Error((await saveRes.text()) || `Design save failed (${saveRes.status})`);
        }
      }

      alert(
        `Reset complete: ${summary.charts_updated ?? 0} chart(s) in ${summary.configs_updated ?? 0} saved configuration(s).`,
      );
    } catch (e) {
      console.warn(e);
      alert(e.message || 'Failed to reset all configurations');
    }
  }, [
    designApiPath,
    csvStatus?.use_design_dir,
    refreshSimulationsList,
    refreshDesignEnsembles,
    simulationMetadata?.isEnsemble,
    simulationMetadata?.id,
    currentConfigName,
    persistChartsToSimJson,
  ]);

  const handleHideChartPanelNamedConfig = useCallback(
    async (presetName) => {
      if (!presetName) return;
      const next = normalizeHiddenChartPanelNamedConfigs([
        ...hiddenChartPanelNamedConfigs,
        presetName,
      ]);
      setHiddenChartPanelNamedConfigs(next);
      if (!currentConfigName) return;
      try {
        const base = getCurrentConfiguration();
        const res = await fetch(`${API_BASE_URL}/api/save`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: currentConfigName,
            data: {
              ...base,
              designUiSession: {
                ...base.designUiSession,
                hiddenChartPanelNamedConfigs: next,
              },
            },
          }),
        });
        if (!res.ok) {
          console.warn('persist hiddenChartPanelNamedConfigs failed', await res.text());
        }
      } catch (e) {
        console.warn('persist hiddenChartPanelNamedConfigs error', e);
      }
    },
    [hiddenChartPanelNamedConfigs, currentConfigName],
  );

  const visibleChartPanelNamedConfigs = useMemo(
    () =>
      namedSimulationConfigs.filter(
        (name) => !hiddenChartPanelNamedConfigs.includes(name),
      ),
    [namedSimulationConfigs, hiddenChartPanelNamedConfigs],
  );

  // Keep latest handlers in refs so one-shot URL bootstrap effects do not capture stale closures or re-run on every render.
  const handleConfigurationLoadedRef = useRef(null);
  const handleRunSimulationRef = useRef(null);
  const deepLinkBootstrapStartedRef = useRef(false);

  useEffect(() => {
    activeNamedSimulationConfigRef.current = activeNamedSimulationConfig;
  });

  useEffect(() => {
    fetchMachineRole()
      .then((role) => {
        setMachineRole(role);
        machineRoleRef.current = role;
      })
      .catch((e) => console.warn('Cluster machine role:', e));
  }, []);

  useEffect(() => {
    machineRoleRef.current = machineRole;
  }, [machineRole]);

  const handleRemoteClusterCommandRef = useRef(handleRemoteClusterCommand);
  useEffect(() => {
    handleRemoteClusterCommandRef.current = handleRemoteClusterCommand;
  });

  useEffect(() => {
    if (!isLocalClusterDev()) return undefined;
    if (getMaltaViewFromUrl() !== 'wall') return undefined;
    return installDevWallRemoteCommandListener((command, payload) => {
      handleRemoteClusterCommandRef.current?.(command, payload);
    });
  }, []);

  useEffect(() => {
    if (!isLocalClusterDev()) return undefined;
    return installDevWallSimulationAckListener((msg) => {
      releaseIdeumSimulationBusyRef.current(!!msg.running, !!msg.loop);
    });
  }, []);

  useEffect(() => {
    if (getMaltaViewFromUrl() === 'wall') return undefined;
    return installDevWallExpansionAckListener((msg) => {
      releaseIdeumExpansionBusy(msg);
    });
  }, [releaseIdeumExpansionBusy]);

  const handleOpenConfiguratorRef = useRef(handleOpenConfigurator);
  useEffect(() => {
    handleOpenConfiguratorRef.current = handleOpenConfigurator;
  });

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const view = new URLSearchParams(window.location.search).get('view');
      if (view === 'configurator-martin-preview') return undefined;
    }
    const mv = getMaltaViewFromUrl();
    if (machineRole?.isMalta) {
      if (mv !== 'wall') return undefined;
    } else if (machineRole?.isIdeum) {
      return undefined;
    }
    const hostname = typeof window !== 'undefined' ? window.location.hostname : '';
    const likelyMaingearHost =
      hostname === '192.168.50.1' || hostname === 'localhost' || hostname === '127.0.0.1';
    const shouldListen =
      isClusterWallCommandTarget(machineRole, mv)
      || isLocalClusterDev()
      || (likelyMaingearHost && !machineRole?.isMalta)
      || (machineRole == null && likelyMaingearHost);
    if (!shouldListen) return undefined;
    return connectClusterWebSocket((msg) => {
      if (msg?.type === 'configurator_open_wall') {
        setConfiguratorWallMountKey((k) => k + 1);
        fireKioskFocusFastRef.current('showDcs');
        handleOpenConfiguratorRef.current('wall');
        return;
      }
      if (msg?.type === 'configurator_close_wall') {
        setConfiguratorOpen(false);
        clearConfiguratorViewFromUrl();
        return;
      }
      if (msg?.type === 'remote_command' && msg.command) {
        handleRemoteClusterCommandRef.current(msg.command, msg.payload);
      }
    });
  }, [machineRole?.isMaingear, machineRole?.isIdeum, machineRole?.isMalta]);

  useEffect(() => {
    const mv = getMaltaViewFromUrl();
    if (machineRole?.isMalta && mv !== 'touch') {
      return undefined;
    }
    if (
      isIdeum06
      || isDataCenter
      || isRef200MwShell
      || isConfiguratorShell
      || !isClusterTouchCommandSource(machineRole, mv)
      || !machineRole?.peerBackendUrl
    ) {
      return undefined;
    }
    return connectPeerClusterWebSocket(machineRole.peerBackendUrl, (msg) => {
      if (msg?.type === 'expansion_applied') {
        releaseIdeumExpansionBusy(msg);
        return;
      }
      if (msg?.type === 'simulation_state' && typeof msg.running === 'boolean') {
        releaseIdeumSimulationBusyRef.current(msg.running, !!msg.loop);
      }
    });
  }, [
    isIdeum06,
    isDataCenter,
    isRef200MwShell,
    isConfiguratorShell,
    machineRole?.isIdeum,
    machineRole?.isMalta,
    machineRole?.peerBackendUrl,
    releaseIdeumExpansionBusy,
  ]);

  useEffect(() => {
    const mv = getMaltaViewFromUrl();
    const onClusterLan = typeof window !== 'undefined'
      && window.location.hostname.startsWith('192.168.50.');
    const shouldConnect =
      (isIdeum05 || isIdeum06 || isIdeumKiosk)
      && (isClusterTouchCommandSource(machineRole, mv) || onClusterLan);
    if (!shouldConnect) {
      ideumMouseClientRef.current?.disconnect();
      ideumMouseClientRef.current = null;
      return undefined;
    }
    const url = resolveMaingearMouseWebSocketUrl(machineRole);
    const client = new IdeumRemoteMouseClient(url);
    ideumMouseClientRef.current = client;
    client.connect().catch((e) => console.warn('[ideum-mouse] preconnect failed', url, e));
    return () => {
      client.disconnect();
      if (ideumMouseClientRef.current === client) {
        ideumMouseClientRef.current = null;
      }
    };
  }, [machineRole, isIdeum05, isIdeum06, isIdeumKiosk]);

  /** Ideum06 loads straight into wall control — focus Vernova like Grid Connected. */
  useEffect(() => {
    if (!isIdeum06) return;
    fireKioskFocusFast('showVernova');
  }, [isIdeum06, currentConfigName, fireKioskFocusFast]);

  useEffect(() => {
    handleConfigurationLoadedRef.current = handleConfigurationLoaded;
    handleRunSimulationRef.current = handleRunSimulation;
  });

  // Step 3: optional startup URL ?design=catalogPath (&sim=…&config=…) — load canvas from disk; sim params run scenario after load.
  // React Strict Mode runs mount → cleanup → mount again; we must reset deepLinkBootstrapStartedRef in cleanup or the remount exits early and never fetches.
  useEffect(() => {
    if (deepLinkBootstrapStartedRef.current) return;
    const bootstrapView = new URLSearchParams(window.location.search).get('view');
    if (bootstrapView === 'configurator-martin-preview') return;
    const simParsed = parseSimulationDeepLink(window.location.search);
    const designOnlyParsed = simParsed ? null : parseDesignOnlyDeepLink(window.location.search);
    const catalogDesign = simParsed?.design ?? designOnlyParsed?.design;
    const ideumRemoteBootstrap = parseIdeumRemoteDeepLink(window.location.search);
    if (!catalogDesign) return;
    deepLinkBootstrapStartedRef.current = true;
    dcsSimDbg('URL bootstrap parsed', {
      design: catalogDesign,
      sim: simParsed?.sim ?? '(design only)',
      config: simParsed?.config ?? '(current draft)',
      rawSearch: window.location.search,
    });
    if (simParsed) {
      console.log(
        '[Deep link] Parsed URL → design=%s sim=%s config=%s',
        catalogDesign,
        simParsed.sim,
        simParsed.config ?? '(current draft)',
      );
    } else {
      console.log('[Deep link] Parsed URL → design=%s (design only)', catalogDesign);
    }
    let cancelled = false;
    (async () => {
      try {
        const url = `${API_BASE_URL}/api/designs/catalog/${encodeURIComponent(catalogDesign)}/load`;
        const res = await fetch(url);
        if (!res.ok) {
          if (!cancelled) console.warn('[Deep link] Design load failed', res.status, await res.text());
          return;
        }
        const loadedConfig = await res.json();
        if (cancelled) {
          console.log('[Deep link] Ignored design response (superseded remount)');
          return;
        }
        console.log('[Deep link] Design loaded, applying canvas…');
        loadSkipSessionRestoreRef.current = true;
        handleConfigurationLoadedRef.current?.(loadedConfig);
        if (simParsed) {
          setSimDeepLinkFollowup({ sim: simParsed.sim, config: simParsed.config });
        }
        if (
          ideumRemoteBootstrap
          && IDEUM_DEV_WALL_REMOTE_COMMANDS.has(ideumRemoteBootstrap)
        ) {
          setIdeumRemoteFollowup(ideumRemoteBootstrap);
        }
      } catch (e) {
        if (!cancelled) console.warn('[Deep link] Error', e);
      }
    })();
    return () => {
      cancelled = true;
      deepLinkBootstrapStartedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (!ideumRemoteFollowup) return;
    if (!designApiPath || !csvStatus?.use_design_dir) return;
    const loadedDesign = {
      name: currentConfigName,
      design_catalog_rel: designApiPath,
      csv_status: { design_catalog_rel: designApiPath },
    };
    const remoteDesignReady =
      isP2R18Design(loadedDesign)
      || isP2RChilDesign(loadedDesign)
      || isWind02Design(loadedDesign);
    if (!remoteDesignReady) return;
    const windPlotsFollowup = ideumRemoteFollowup === SHOW_WIND02_PLOTS_IDEUM_COMMAND;
    if (!windPlotsFollowup && !remoteControlProfile?.commands?.[ideumRemoteFollowup]) return;
    if (
      isWind02Design(loadedDesign)
      && ensemblesHydratedForPathRef.current !== designApiPath
    ) {
      return;
    }

    const command = ideumRemoteFollowup;
    if (isWind02Design(loadedDesign)) {
      windPlotsHeldRef.current = !windPlotsFollowup;
      windWallBlankRef.current = false;
    }
    setIdeumRemoteFollowup(null);
    let cancelled = false;
    (async () => {
      try {
        if (isWind02Design(loadedDesign) && windPlotsFollowup) {
          await applyWind02ShowPlotsRef.current();
        } else if (isWind02Design(loadedDesign)) {
          await applyWind02RemoteAddBessOnlyRef.current();
        } else {
          await handleRemoteClusterCommandRef.current(command);
        }
      } catch (e) {
        if (!cancelled) console.warn('[Deep link] ideumRemote follow-up failed', command, e);
      } finally {
        if (!cancelled) {
          suppressP2R18DefaultInitRef.current = false;
          stripIdeumRemoteFromUrl();
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [
    ideumRemoteFollowup,
    designApiPath,
    csvStatus?.use_design_dir,
    currentConfigName,
    remoteControlProfile,
    designEnsembles,
  ]);

  useEffect(() => {
    if (!pendingWind02AddBessRef.current || pendingWind02PlotsRef.current) return;
    if (!designApiPath || !csvStatus?.use_design_dir) return;
    const loadedDesign = {
      name: currentConfigName,
      design_catalog_rel: designApiPath,
      csv_status: { design_catalog_rel: designApiPath },
    };
    if (!isWind02Design(loadedDesign)) return;
    if (ensemblesHydratedForPathRef.current !== designApiPath) return;

    pendingWind02AddBessRef.current = false;
    void applyWind02RemoteAddBessOnlyRef.current();
  }, [
    designApiPath,
    csvStatus?.use_design_dir,
    currentConfigName,
    designEnsembles,
    sessionRestoreTrigger,
  ]);

  useEffect(() => {
    if (!pendingWind02PlotsRef.current) return;
    if (!designApiPath || !csvStatus?.use_design_dir) return;
    const loadedDesign = {
      name: currentConfigName,
      design_catalog_rel: designApiPath,
      csv_status: { design_catalog_rel: designApiPath },
    };
    if (!isWind02Design(loadedDesign)) return;
    if (ensemblesHydratedForPathRef.current !== designApiPath) return;

    pendingWind02PlotsRef.current = false;
    pendingWind02AddBessRef.current = false;
    void applyWind02ShowPlotsRef.current();
  }, [
    designApiPath,
    csvStatus?.use_design_dir,
    currentConfigName,
    designEnsembles,
    sessionRestoreTrigger,
  ]);

  useEffect(() => {
    if (!simDeepLinkFollowup) return;
    if (!designApiPath || !csvStatus?.use_design_dir) {
      dcsSimDbg('deepLink follow-up ⏸ wait designApiPath / use_design_dir', {
        simDeepLinkFollowup,
        designApiPath,
        use_design_dir: csvStatus?.use_design_dir,
      });
      return;
    }
    const { sim, config } = simDeepLinkFollowup;
    if (availableSimulations.length === 0) {
      dcsSimDbg('deepLink follow-up ⏸ wait availableSimulations', { sim, config, designApiPath });
      return;
    }
    if (!availableSimulations.includes(sim)) {
      console.warn(
        `[Deep link] Simulation id "${sim}" not in this design. Available:`,
        availableSimulations,
      );
      dcsSimDbg('deepLink follow-up ✖ sim not in design list', { sim, availableSimulations });
      setSimDeepLinkFollowup(null);
      return;
    }
    // Do not clear simDeepLinkFollowup before awaits: Strict Mode cleanup used to run mid-IDB, then we skipped handleRunSimulation
    // while follow-up was already null — graphs never loaded. Epoch lets the latest effect run clear state in finally.
    const epochAtStart = deepLinkFollowupEpochRef.current;
    const followupStillCurrent = () => deepLinkFollowupEpochRef.current === epochAtStart;
    const presetKey = config ? simulationPayloadStoreKey(designApiPath, sim, config) : null;
    dcsSimDbg('deepLink follow-up ▶ RUN', {
      sim,
      config,
      designApiPath,
      presetIdbKey: presetKey,
      canvasRefLenNow: canvasComponentsRef.current.length,
    });
    console.log('[Deep link] Running scenario', sim, config ? `+ preset "${config}"` : '');
    const deepLinkT0 = performance.now();
    console.log('[DCS:perf] simDeepLinkFollowup ▶ async start', { sim, config: config || null });
    (async () => {
      try {
        if (config) {
          activeNamedSimulationConfigRef.current = config;
          const presetCached = await getCachedSimulationPayload(designApiPath, sim, config);
          console.log('[DCS:perf] simDeepLinkFollowup preset IDB lookup', {
            ms: Math.round(performance.now() - deepLinkT0),
            hit: !!(presetCached?.data?.length),
            rows: presetCached?.data?.length ?? 0,
          });
          dcsSimDbg('deepLink preset IDB lookup', {
            key: presetKey,
            hit: !!(presetCached?.data?.length),
            rows: presetCached?.data?.length ?? 0,
          });
          if (presetCached?.data?.length) {
            if (!followupStillCurrent()) {
              dcsSimDbg('deepLink preset path aborted (superseded remount) before handleRunSimulation');
              return;
            }
            dcsSimDbg('deepLink → handleRunSimulation (preset cache hit, no activate POST)', { sim });
            await handleRunSimulationRef.current?.(sim, { presetResult: presetCached });
          } else {
            dcsSimDbg('deepLink → activate POST then handleRunSimulation with cachePresetName', {
              sim,
              config,
            });
            const actRes = await fetch(
              `${API_BASE_URL}/api/designs/${encodeURIComponent(designApiPath)}/simulations/${encodeURIComponent(sim)}/named-configurations/${encodeURIComponent(config)}/activate`,
              { method: 'POST' },
            );
            if (!actRes.ok) {
              if (followupStillCurrent()) {
                alert((await actRes.text()) || `Failed to activate preset (${actRes.status})`);
              }
              return;
            }
            const activated = await actRes.json().catch(() => ({}));
            await mergeCachedSimulationAfterActivate(designApiPath, sim, activated);
            if (!followupStillCurrent()) {
              dcsSimDbg('deepLink activate path aborted (superseded remount) before handleRunSimulation');
              return;
            }
            await handleRunSimulationRef.current?.(sim, { cachePresetName: config });
          }
        } else if (followupStillCurrent()) {
          dcsSimDbg('deepLink → handleRunSimulation (no named preset)', { sim });
          console.log('[DCS:perf] simDeepLinkFollowup → handleRunSimulation (draft)', {
            ms: Math.round(performance.now() - deepLinkT0),
          });
          await handleRunSimulationRef.current?.(sim);
        }
        if (!followupStillCurrent()) return;
        if (config) {
          setActiveNamedSimulationConfig(config);
          setLastNamedPresetForUi(config);
        }
        dcsSimDbg('deepLink follow-up ✓ finished; keeping ?design=, removing sim/config from URL if present', {
          designApiPath,
        });
        if (designApiPath) {
          applyDesignToUrl(designApiPath);
        } else {
          stripSimulationParamsFromUrl();
        }
      } catch (e) {
        if (followupStillCurrent()) console.warn('Deep link follow-up failed', e);
        if (followupStillCurrent()) dcsSimDbg('deepLink follow-up ✖ exception', { message: e?.message, stack: e?.stack });
      } finally {
        console.log('[DCS:perf] simDeepLinkFollowup finally', {
          totalMs: Math.round(performance.now() - deepLinkT0),
          sim,
          config: config || null,
        });
        if (followupStillCurrent()) {
          setSimDeepLinkFollowup(null);
        }
      }
    })();
    return () => {
      deepLinkFollowupEpochRef.current += 1;
    };
  }, [simDeepLinkFollowup, designApiPath, csvStatus?.use_design_dir, availableSimulations]);

  useEffect(() => {
    if (sessionRestoreTrigger === 0) return;
    if (!designApiPath || !csvStatus?.use_design_dir) {
      dcsSimDbg('session restore ⏸ gated', { sessionRestoreTrigger, designApiPath, use_design_dir: csvStatus?.use_design_dir });
      return;
    }

    const wantEnsId = pendingDesignUiRestoreRef.current?.ensembleId;
    if (wantEnsId) {
      if (ensemblesHydratedForPathRef.current !== designApiPath) {
        dcsSimDbg('post-load restore ⏸ waiting for ensembles list', { wantEns: wantEnsId, designApiPath });
        return;
      }
      const ens = designEnsembles.find((e) => e.id === wantEnsId);
      pendingDesignUiRestoreRef.current = null;
      if (ens) {
        setSessionRestoreTrigger(0);
        dcsSimDbg('post-load restore → ensemble', { ensembleId: ens.id });
        void handleSelectEnsemble(ens);
        return;
      }
      dcsSimDbg('post-load restore ⏹ ensemble id not in design; falling back to localStorage scenario', {
        wantEns: wantEnsId,
      });
    }

    if (availableSimulations.length === 0) {
      dcsSimDbg('session restore ⏸ wait simulations list', { designApiPath });
      return;
    }
    let stored;
    const lsKey = lastScenarioSessionStorageKey(designApiPath);
    try {
      const raw = localStorage.getItem(lsKey);
      if (!raw) {
        dcsSimDbg('session restore ⏹ no localStorage entry', { lsKey });
        setSessionRestoreTrigger(0);
        return;
      }
      stored = JSON.parse(raw);
    } catch (e) {
      dcsSimDbg('session restore ✖ parse localStorage failed', { lsKey, message: e?.message });
      setSessionRestoreTrigger(0);
      return;
    }
    const simId = stored?.simId;
    const namedConfig = stored?.namedConfig ?? null;
    if (!simId || !availableSimulations.includes(simId)) {
      dcsSimDbg('session restore ⏹ sim not available', { simId, namedConfig, availableSimulations });
      setSessionRestoreTrigger(0);
      return;
    }
    setSessionRestoreTrigger(0);
    dcsSimDbg('session restore → queue same as deep link', {
      simId,
      namedConfig: namedConfig || '(current draft / null)',
      designApiPath,
      lsKey: lastScenarioSessionStorageKey(designApiPath),
    });
    console.log('[Session restore] Resuming', simId, namedConfig || 'current draft');
    console.log('[DCS:perf] sessionRestore → setSimDeepLinkFollowup (will run handleRunSimulation async)', {
      simId,
      namedConfig: namedConfig || null,
      note: 'This runs after Load Design; can overlap with SaveLoad 1s dialog close',
    });
    setSimDeepLinkFollowup({ sim: simId, config: namedConfig });
  }, [
    sessionRestoreTrigger,
    designApiPath,
    csvStatus?.use_design_dir,
    availableSimulations,
    designEnsembles,
    handleSelectEnsemble,
  ]);

  const handleCopyScenarioLink = useCallback(async () => {
    if (!designApiPath || !simulationMetadata?.id) return;
    const query = buildSimulationDeepLinkQuery({
      designApiPath,
      simulationId: simulationMetadata.id,
      namedConfig: activeNamedSimulationConfig || null,
    });
    const fullUrl = `${window.location.origin}${window.location.pathname}${query}`;
    dcsSimDbg('═══ COPY SCENARIO LINK ═══ paste into address bar in this or another tab', {
      fullUrl,
      query,
      parts: { designApiPath, simulationId: simulationMetadata.id, namedConfig: activeNamedSimulationConfig || null },
      filterConsole: 'Copy all lines starting with [DCS:',
    });
    if (await copyTextToClipboard(fullUrl)) {
      dcsSimDbg('clipboard: scenario link copy OK');
      return;
    }
    dcsSimDbg('clipboard: scenario link fell back to prompt');
    window.prompt('Copy this scenario link (select, then Ctrl+C / ⌘C):', fullUrl);
  }, [designApiPath, simulationMetadata?.id, activeNamedSimulationConfig]);

  /** Deep link with a specific named preset (conf01, …) for sharing to another browser. */
  const handleCopyNamedPresetLink = useCallback(async (presetName) => {
    if (!designApiPath || !simulationMetadata?.id || !presetName) return;
    const query = buildSimulationDeepLinkQuery({
      designApiPath,
      simulationId: simulationMetadata.id,
      namedConfig: presetName,
    });
    const fullUrl = `${window.location.origin}${window.location.pathname}${query}`;
    dcsSimDbg('═══ COPY NAMED PRESET LINK ═══', {
      fullUrl,
      presetName,
      parts: { designApiPath, simulationId: simulationMetadata.id, namedConfig: presetName },
    });
    if (await copyTextToClipboard(fullUrl)) {
      dcsSimDbg('clipboard: preset link copy OK', { presetName });
      return;
    }
    dcsSimDbg('clipboard: preset link fell back to prompt', { presetName });
    window.prompt('Copy this preset link (select, then Ctrl+C / ⌘C):', fullUrl);
  }, [designApiPath, simulationMetadata?.id]);

  const renderSimulationControls = (gridPeek) => (
    <SimulationControls
      mode={mode}
      viewMode={viewMode}
      simulationRunning={simulationRunning}
      activeSimulationId={
        simulationMetadata?.isEnsemble ? null : (simulationMetadata?.id ?? null)
      }
      activeEnsembleId={simulationMetadata?.isEnsemble ? simulationMetadata.ensembleId : null}
      designEnsembles={designEnsembles}
      onSelectEnsemble={handleSelectEnsemble}
      onDeleteEnsemble={handleDeleteEnsemble}
      designApiPath={designApiPath}
      onRefreshDesignEnsembles={refreshDesignEnsembles}
      selectedComponent={selectedComponent}
      onTripComponent={handleTripComponent}
      onRestartComponent={handleRestartComponent}
      onOpenBreaker={handleOpenBreaker}
      onCloseBreaker={handleCloseBreaker}
      onTripBreaker={handleTripBreaker}
      onTripRandomTurbine={handleTripRandomTurbine}
      onTripAllTurbines={handleTripAllTurbines}
      onGridLoss={handleGridLoss}
      onOpenAllBreakers={handleOpenAllBreakers}
      simulationTime={simulationTime}
      simulationSpeed={simulationSpeed}
      onSetSimulationSpeed={handleSetSimulationSpeed}
      playbackTimeRange={playbackTimeRange}
      onPlaybackTimeRangeChange={handleSetPlaybackTimeRange}
      onPublishPlaybackTimeRange={handlePublishPlaybackTimeRange}
      onResetAllConf={handleResetAllConf}
      availableSimulations={availableSimulations}
      simConfig={simConfig}
      onRunSimulation={handleRunSimulation}
      useDesignDir={!!csvStatus?.use_design_dir}
      currentConfigName={currentConfigName}
      onUploadSimData={handleUploadSimData}
      onDeleteSimulation={handleDeleteSimulation}
      onDeleteAllSimulations={handleDeleteAllSimulations}
      onClearSimulationCache={handleClearSimulationCache}
      onViewSimData={handleViewSimData}
      onAddSimulation={handleAddSimulation}
      onAddSimulationsFromXlsx={handleAddSimulationsFromXlsx}
      onAddSimulationsFromPkl={handleAddSimulationsFromPkl}
      onAddSimulationFromPkl2={handleAddSimulationFromPkl2}
      onAddSimulationsFromCsv={handleAddSimulationsFromCsv}
      simulationLoadProgress={simulationLoadProgress}
      quickScenarioButtons={quickScenarioButtons}
      ideumControlButtons={ideumControlButtons}
      machineRole={machineRole}
      hiddenDefaultQuickScenarios={hiddenDefaultQuickScenarios}
      activeQuickScenarioPlaying={activeQuickScenarioPlaying}
      activeNamedSimulationConfig={activeNamedSimulationConfig}
      onQuickScenarioShortcutClick={handleQuickScenarioShortcutClick}
      onQuickScenarioPlotsClick={handleQuickScenarioPlotsClick}
      showP2r18PlotsButton={isActiveP2R18Design()}
      p2r18CanvasPreset={p2r18CanvasPreset}
      onIdeumControlButtonClick={handleIdeumControlButtonClick}
      onSaveQuickScenarioPreset={handleSaveQuickScenarioPreset}
      onDeleteQuickScenarioButton={handleDeleteQuickScenarioButton}
      onHideDefaultQuickScenario={handleHideDefaultQuickScenario}
      mvupsDampingMode={mvupsDampingMode}
      onMvupsDampingModeChange={handleMvupsDampingModeChange}
      showMvupsDampingToggle={false}
      namedSimulationConfigs={namedSimulationConfigs}
      canSaveScenarioAs={Boolean(csvStatus?.use_design_dir && simulationMetadata?.id && designApiPath)}
      onSaveScenarioAsReplace={handleOpenSaveScenarioAs}
      rightRailGridPeek={gridPeek}
      onToggleRightRailGridPeek={toggleRightRailGridPeek}
      showExpansionPanel={designSupportsExpansionPanel(designApiPath, currentConfigName)}
      stackedBreakerExpansion={designHasStackedBreakerExpansion(canvasComponents)}
      designExpansion={designExpansion}
      onDesignExpansionChange={handleDesignExpansionChange}
    />
  );

  const controlsRail = (
    <div
      className={`app-right-rail ${rightRailCollapsed ? 'app-right-rail--collapsed' : ''} ${
        rightRailGridPeek && controlsDockRight ? 'app-right-rail--grid-peek' : ''
      } ${
        controlsDockRight
          ? 'app-right-rail--dock-right'
          : 'app-right-rail--dock-left-bottom'
      }`}
      ref={rightRailRef}
      style={
        controlsDockLeftBottom
          ? {
              top: `${headerBottomPx}px`,
              left: `${controlsLeftInsetPx}px`,
              ['--controls-left-inset']: `${controlsLeftInsetPx}px`,
              ['--controls-rail-top']: `${headerBottomPx}px`,
              ['--chart-side-dock-width']:
                workspaceLayoutPreset === 'conf2' ||
                workspaceLayoutPreset === 'conf3' ||
                workspaceLayoutPreset === 'conf4' ||
                workspaceLayoutPreset === 'conf5'
                  ? `${chartSideDockWidth}px`
                  : '0px',
              ['--controls-chart-gap']: `${CONTROLS_CHART_GAP_PX}px`,
            }
          : undefined
      }
    >
      <button
        type="button"
        className={`app-right-rail__hinge ${rightRailCollapsed ? 'app-right-rail__hinge--collapsed' : ''}`}
        onClick={toggleRightRail}
        title={rightRailCollapsed ? 'Show property & simulation panels' : 'Hide property & simulation panels'}
        aria-expanded={!rightRailCollapsed}
        aria-label={
          rightRailCollapsed ? 'Expand controls panels' : 'Collapse controls panels'
        }
      >
        <span className="app-right-rail__hinge-chev" aria-hidden>
          {rightRailCollapsed
            ? controlsDockRight
              ? '«'
              : '»'
            : controlsDockRight
              ? '»'
              : '«'}
        </span>
        {rightRailCollapsed && (
          <span className="app-right-rail__hinge-vlabel">Controls</span>
        )}
      </button>
      <div className="app-right-rail__panels">
        <div
          className="panel-focus-wrapper"
          style={{ position: 'relative', zIndex: focusedPanel === 'property' ? 1100 : 10 }}
          onMouseDown={(e) => handlePanelFocus('property', e)}
        >
          <PropertyPanel
            selectedComponent={selectedComponent}
            selectedConnection={selectedConnection}
            simulationMetadata={simulationMetadata}
            simulationColumns={simulationMetadata?.columns || []}
            ensembleColumnGroups={ensembleColumnGroups}
            derivedVariables={simulationMetadata?.derivedVariables || []}
            variableDrivenPresence={variableDrivenPresence}
            onRemoveVariableDrivenPresenceRule={handleRemoveVariableDrivenPresenceRule}
            onAddDerivedVariable={handleAddDerivedVariable}
            onRemoveScenarioColumn={handleRemoveScenarioColumn}
            onRemoveEnsembleLiveDerived={handleRemoveEnsembleLiveDerived}
            onRenameEnsembleMember={handleEditEnsembleMember}
            canvasComponents={canvasComponents}
            onUpdateComponent={handleUpdateComponent}
            onUpdateConnection={handleUpdateConnection}
            onDeleteComponent={handleDeleteComponent}
            onDeleteConnection={handleDeleteConnection}
            onAddChartFromBuilder={handleAddChartFromBuilder}
            onClose={() => {
              setSelectedComponent(null);
              setSelectedConnection(null);
              setSelectedConnections([]);
            }}
            disabled={mode === 'simulation'}
          />
        </div>

        <div
          className="panel-focus-wrapper"
          style={{ position: 'relative', zIndex: focusedPanel === 'simulation' ? 1100 : 10 }}
          onMouseDown={(e) => handlePanelFocus('simulation', e)}
        >
          {renderSimulationControls(controlsDockRight && rightRailGridPeek)}
        </div>
      </div>
    </div>
  );

  const gridPeekDock = controlsDockLeftBottom && rightRailGridPeek && (
    <div
      className="sim-controls-grid-peek-dock"
      style={{ position: 'relative', zIndex: focusedPanel === 'simulation' ? 1100 : 5200 }}
      onMouseDown={(e) => handlePanelFocus('simulation', e)}
    >
      {renderSimulationControls(true)}
    </div>
  );

  /** Maingear 4-wall / kiosk shells — full-screen overlay (main app path already has inline configurator). */
  const configuratorWallLayer =
    showConfigurator && effectiveConfiguratorMode === 'wall' ? (
      <div className="app-container app-container--configurator-wall ideum-configurator-wall-overlay">
        <div className="app-main app-main--configurator">
          <DataCenterConfigurator
            key={`wall-${configuratorWallMountKey}`}
            mode="wall"
            onClose={handleConfiguratorWallClose}
          />
        </div>
      </div>
    ) : null;

  const usHeatmapLayer = usHeatmapOpen ? (
    <div className="app-container app-container--us-heatmap">
      <UsStateHeatmap onClose={() => setUsHeatmapOpen(false)} />
    </div>
  ) : null;

  if (isDataCenter) {
    return (
      <FontScaleProvider
        uiFontPxShift={uiFontPxShift}
        canvasFontPxShift={canvasFontPxShift}
        collapsedComponentFontPxShift={collapsedComponentFontPxShift}
        setUiFontPxShift={setUiFontPxShift}
        setCanvasFontPxShift={setCanvasFontPxShift}
        setCollapsedComponentFontPxShift={setCollapsedComponentFontPxShift}
      >
        <IdeumKioskNavShell
          screenId="data-centers"
          onSelectCard={handleDataCenterNavSelect}
          onBack={handleDataCenterBack}
          showBack
          zoom={zoom}
          pan={pan}
        />
        {showDialog && (
          <SaveLoadDialog
            mode={dialogMode}
            onClose={handleCloseDialog}
            onSave={handleConfigurationSaved}
            onLoad={handleConfigurationLoaded}
            onOpenConfigurator={handleOpenConfigurator}
            onOpenUsHeatmap={handleOpenUsHeatmap}
            onCloneGraphsFromDesign={handleCloneGraphsFromDesign}
            destinationDesignDir={designApiPath}
            getCurrentConfiguration={getCurrentConfiguration}
            currentConfiguration={getCurrentConfiguration()}
            currentConfigName={currentConfigName}
            setSavingOverlay={setIsSaving}
          />
        )}
        {isSaving && (
          <div className="saving-overlay">
            <div className="saving-spinner-container">
              <div className="saving-spinner" />
              <div className="saving-text">Saving Configuration...</div>
              <div className="saving-subtext">Please wait</div>
            </div>
          </div>
        )}
        {configuratorWallLayer}
        {usHeatmapLayer}
      </FontScaleProvider>
    );
  }

  if (isRef200MwShell) {
    return (
      <FontScaleProvider
        uiFontPxShift={uiFontPxShift}
        canvasFontPxShift={canvasFontPxShift}
        collapsedComponentFontPxShift={collapsedComponentFontPxShift}
        setUiFontPxShift={setUiFontPxShift}
        setCanvasFontPxShift={setCanvasFontPxShift}
        setCollapsedComponentFontPxShift={setCollapsedComponentFontPxShift}
      >
        <IdeumKioskControlsShell
          components={canvasComponents}
          zoom={zoom}
          pan={pan}
          canvasBlockTypeScale={canvasBlockTypeScale}
          onBack={handleDataCenterChildBack}
          onReset={handleIdeum05Reset}
          onLiveRtds={handleIdeum05LiveRtds}
          onIdeumClick={handleIdeumControlButtonClick}
          ideumExpansionMirror={ideumExpansionMirror}
          onIdeumExpansionToggle={handleIdeumExpansionRemoteToggle}
        />
        {showDialog && (
          <SaveLoadDialog
            mode={dialogMode}
            onClose={handleCloseDialog}
            onSave={handleConfigurationSaved}
            onLoad={handleConfigurationLoaded}
            onOpenConfigurator={handleOpenConfigurator}
            onOpenUsHeatmap={handleOpenUsHeatmap}
            onCloneGraphsFromDesign={handleCloneGraphsFromDesign}
            destinationDesignDir={designApiPath}
            getCurrentConfiguration={getCurrentConfiguration}
            currentConfiguration={getCurrentConfiguration()}
            currentConfigName={currentConfigName}
            setSavingOverlay={setIsSaving}
          />
        )}
        {isSaving && (
          <div className="saving-overlay">
            <div className="saving-spinner-container">
              <div className="saving-spinner" />
              <div className="saving-text">Saving Configuration...</div>
              <div className="saving-subtext">Please wait</div>
            </div>
          </div>
        )}
        {configuratorWallLayer}
        {usHeatmapLayer}
      </FontScaleProvider>
    );
  }

  if (isConfiguratorShell) {
    return (
      <FontScaleProvider
        uiFontPxShift={uiFontPxShift}
        canvasFontPxShift={canvasFontPxShift}
        collapsedComponentFontPxShift={collapsedComponentFontPxShift}
        setUiFontPxShift={setUiFontPxShift}
        setCanvasFontPxShift={setCanvasFontPxShift}
        setCollapsedComponentFontPxShift={setCollapsedComponentFontPxShift}
      >
        <IdeumKioskConfiguratorShell>
          <DataCenterConfigurator
            mode="ideum"
            onBack={handleDataCenterChildBack}
            onClose={handleConfiguratorShellClose}
          />
        </IdeumKioskConfiguratorShell>
        {showDialog && (
          <SaveLoadDialog
            mode={dialogMode}
            onClose={handleCloseDialog}
            onSave={handleConfigurationSaved}
            onLoad={handleConfigurationLoaded}
            onOpenConfigurator={handleOpenConfigurator}
            onOpenUsHeatmap={handleOpenUsHeatmap}
            onCloneGraphsFromDesign={handleCloneGraphsFromDesign}
            destinationDesignDir={designApiPath}
            getCurrentConfiguration={getCurrentConfiguration}
            currentConfiguration={getCurrentConfiguration()}
            currentConfigName={currentConfigName}
            setSavingOverlay={setIsSaving}
          />
        )}
        {isSaving && (
          <div className="saving-overlay">
            <div className="saving-spinner-container">
              <div className="saving-spinner" />
              <div className="saving-text">Saving Configuration...</div>
              <div className="saving-subtext">Please wait</div>
            </div>
          </div>
        )}
        {usHeatmapLayer}
      </FontScaleProvider>
    );
  }

  if (isHdAeroShell) {
    return (
      <FontScaleProvider
        uiFontPxShift={uiFontPxShift}
        canvasFontPxShift={canvasFontPxShift}
        collapsedComponentFontPxShift={collapsedComponentFontPxShift}
        setUiFontPxShift={setUiFontPxShift}
        setCanvasFontPxShift={setCanvasFontPxShift}
        setCollapsedComponentFontPxShift={setCollapsedComponentFontPxShift}
      >
        <IdeumHdAeroKioskShell onBack={handleDataCenterChildBack}>
          <Canvas
            ref={canvasRef}
            components={canvasComponents}
            connections={connections}
            selectedComponent={selectedComponent}
            selectedConnection={selectedConnection}
            onSelectComponent={setSelectedComponent}
            onSelectConnection={handleSelectConnection}
            selectedComponents={selectedComponents}
            onMultiSelect={handleMultiSelect}
            onClearMultiSelection={handleClearMultiSelection}
            onClearConnectionMultiSelection={handleClearConnectionMultiSelection}
            selectedConnectionIds={selectedConnections}
            isComponentMultiSelected={isComponentMultiSelected}
            onMoveComponent={handleMoveComponent}
            onMoveComponents={handleMoveComponents}
            onMarqueeSelect={handleMarqueeCanvasSelect}
            onCopySelection={handleCopyCanvasSelection}
            onPasteSelection={handlePasteCanvasSelection}
            onDeleteSelection={handleDeleteCanvasSelection}
            onAddComponent={handleAddComponent}
            onAddConnection={handleAddConnection}
            onUpdateComponent={handleCanvasUpdateComponent}
            onMvupsFlatUnifiedCollapse={handleMvupsFlatUnifiedCollapse}
            onAssociateChart={handleAssociateChart}
            onOpenChart={handleOpenChart}
            onCreateMultiComponentChart={handleCreateMultiComponentChart}
            canAddCharts={false}
            simulationColumns={[]}
            simulationCsvName=""
            ensembleColumnGroups={[]}
            onConfigureConnectionReadout={() => {}}
            zoom={zoom}
            onZoomIn={() => setZoom((prev) => Math.min(prev + CANVAS_ZOOM_STEP, CANVAS_ZOOM_MAX))}
            onZoomOut={() => setZoom((prev) => Math.max(prev - CANVAS_ZOOM_STEP, CANVAS_ZOOM_MIN))}
            pan={pan}
            onPan={setPan}
            canvasZoomMin={CANVAS_ZOOM_MIN}
            canvasZoomMax={CANVAS_ZOOM_MAX}
            onCanvasViewport={applyCanvasViewport}
            mode="design"
            viewMode="canvas"
            simulationRunning={false}
            simulationData={[]}
            ensembleMemberSimulationData={null}
            simulationTime={0}
            systemState={systemState}
            designSectionVisibility={designSectionVisibility}
            variableDrivenPresence={variableDrivenPresence}
            busTransferSegments={busTransferSegments}
            canvasBlockTypeScale={canvasBlockTypeScale}
            onNudgeCanvasBlockTypeScale={handleNudgeCanvasBlockTypeScale}
            ideumKioskMode
            ideumControlButtons={ideumControlButtons}
            onIdeumControlButtonClick={handleIdeumControlButtonClick}
            ideumExpansionMirror={ideumExpansionMirror}
            onIdeumExpansionToggle={handleIdeumExpansionRemoteToggle}
            ideumSimulationMirror={ideumSimulationMirror}
            onIdeumSimulationClick={handleIdeumSimulationRemoteClick}
            ideumSimulateMirror={ideumSimulateMirror}
            onIdeumSimulateClick={handleIdeumSimulateRemoteClick}
            ideumSimulateLoopMirror={ideumSimulateLoopMirror}
            onIdeumSimulateLoopClick={handleIdeumSimulateLoopRemoteClick}
            ideumSimulationSpeedMirror={ideumSimulationSpeedMirror}
            onIdeumSimulationSpeedClick={handleIdeumSimulationSpeedRemoteClick}
            isIdeum05={false}
            ideum05ShowControls
            ideum05OverlayMode={false}
            ideumHdAeroViewCompact={ideumExpansionMirror.peripheralsCompact}
            onIdeumHdAeroViewToggle={handleIdeumHdAeroViewToggle}
            disableCanvasPan
            disableCanvasGestureZoom
            splitView={false}
            panTop={panTop}
            panBottom={panBottom}
            onPanTop={setPanTop}
            onPanBottom={setPanBottom}
          />
        </IdeumHdAeroKioskShell>
        {showDialog && (
          <SaveLoadDialog
            mode={dialogMode}
            onClose={handleCloseDialog}
            onSave={handleConfigurationSaved}
            onLoad={handleConfigurationLoaded}
            onOpenConfigurator={handleOpenConfigurator}
            onOpenUsHeatmap={handleOpenUsHeatmap}
            onCloneGraphsFromDesign={handleCloneGraphsFromDesign}
            destinationDesignDir={designApiPath}
            getCurrentConfiguration={getCurrentConfiguration}
            currentConfiguration={getCurrentConfiguration()}
            currentConfigName={currentConfigName}
            setSavingOverlay={setIsSaving}
          />
        )}
        {isSaving && (
          <div className="saving-overlay">
            <div className="saving-spinner-container">
              <div className="saving-spinner" />
              <div className="saving-text">Saving Configuration...</div>
              <div className="saving-subtext">Please wait</div>
            </div>
          </div>
        )}
        {configuratorWallLayer}
        {usHeatmapLayer}
      </FontScaleProvider>
    );
  }

  if (isIdeum06) {
    return (
      <FontScaleProvider
        uiFontPxShift={uiFontPxShift}
        canvasFontPxShift={canvasFontPxShift}
        collapsedComponentFontPxShift={collapsedComponentFontPxShift}
        setUiFontPxShift={setUiFontPxShift}
        setCanvasFontPxShift={setCanvasFontPxShift}
        setCollapsedComponentFontPxShift={setCollapsedComponentFontPxShift}
      >
        <IdeumRemoteControlOverlay
          mouseClientRef={ideumMouseClientRef}
          onBack={handleIdeum06Back}
        />
        {showDialog && (
          <SaveLoadDialog
            mode={dialogMode}
            onClose={handleCloseDialog}
            onSave={handleConfigurationSaved}
            onLoad={handleConfigurationLoaded}
            onOpenConfigurator={handleOpenConfigurator}
            onOpenUsHeatmap={handleOpenUsHeatmap}
            onCloneGraphsFromDesign={handleCloneGraphsFromDesign}
            destinationDesignDir={designApiPath}
            getCurrentConfiguration={getCurrentConfiguration}
            currentConfiguration={getCurrentConfiguration()}
            currentConfigName={currentConfigName}
            setSavingOverlay={setIsSaving}
          />
        )}
        {isSaving && (
          <div className="saving-overlay">
            <div className="saving-spinner-container">
              <div className="saving-spinner" />
              <div className="saving-text">Saving Configuration...</div>
              <div className="saving-subtext">Please wait</div>
            </div>
          </div>
        )}
        {configuratorWallLayer}
        {usHeatmapLayer}
      </FontScaleProvider>
    );
  }

  return (
    <FontScaleProvider
      uiFontPxShift={uiFontPxShift}
      canvasFontPxShift={canvasFontPxShift}
      collapsedComponentFontPxShift={collapsedComponentFontPxShift}
      setUiFontPxShift={setUiFontPxShift}
      setCanvasFontPxShift={setCanvasFontPxShift}
      setCollapsedComponentFontPxShift={setCollapsedComponentFontPxShift}
    >
    <div className={`app-container${ideumKioskMode ? ' app-container--ideum-mode' : ''}${isConfiguratorIdeum ? ' app-container--configurator-ideum' : ''}${isConfiguratorWall ? ' app-container--configurator-wall' : ''}`}>
      {!hideAppHeader && (
      <header ref={appHeaderRef} className="app-header">
        <div className="header-left">
          <img 
            src="/ge-vernova-logo.png" 
            alt="GE Vernova" 
            className="ge-vernova-logo"
          />
          <h1>ACDC lab</h1>
          {currentConfigName && (
            <div className="config-status-badge">
              <span className="config-name">{currentConfigName}</span>
              {csvStatus && !csvStatus.use_design_dir && (
                  <span className={`csv-status ${csvStatus.exists ? 'csv-loaded' : 'csv-missing'}`}>
                    {csvStatus.exists ? '✅ Data loaded' : '⚠️ No CSV data'}
                  </span>
              )}
            </div>
          )}
          <div className="view-mode-toggle">
            <span className={`view-badge view-${viewMode}`}>
              {viewMode === 'designer' ? '🔧 DESIGNER' : '👤 CUSTOMER'}
            </span>
            <label className="toggle-switch" title={viewMode === 'designer' ? 'Switch to Customer View' : 'Switch to Designer View'}>
              <input 
                type="checkbox" 
                checked={viewMode === 'customer'} 
                onChange={handleToggleViewMode}
              />
              <span className="toggle-slider"></span>
            </label>
          </div>
        </div>
        <div className="header-fetch-status" aria-label="Simulation data load status">
          <SimulationFetchStatusBar />
        </div>
        <Toolbar
          workspaceLayoutPreset={workspaceLayoutPreset}
          onWorkspaceLayoutPresetChange={handleWorkspaceLayoutPresetChange}
          mode={mode}
          onToggleMode={handleToggleMode}
          viewMode={viewMode}
          simulationRunning={simulationRunning}
          simulationLoopMode={simulationLoopMode}
          onStartSimulation={handleStartSimulation}
          onStartSimulationWithLoop={handleStartSimulationWithLoop}
          onStopSimulation={handleStopSimulation}
          zoom={zoom}
          onZoomIn={() => setZoom((prev) => Math.min(prev + CANVAS_ZOOM_STEP, CANVAS_ZOOM_MAX))}
          onZoomOut={() => setZoom((prev) => Math.max(prev - CANVAS_ZOOM_STEP, CANVAS_ZOOM_MIN))}
          onResetView={() => {
            setZoom(1);
            setPan({ x: 0, y: 0 });
            setPanBottom({ x: 0, y: 0 });
            if (designHasStackedSections(canvasComponents)) {
              setPanTop({ x: 0, y: 0 });
              setAutoFitUpperPane(true);
            } else {
              setPanTop({ x: 0, y: 0 });
            }
          }}
          onSave={handleQuickSave}
          onSaveAs={handleOpenSaveDialog}
          onSaveToIdeum={handleSaveToIdeum}
          canSaveToIdeum={canSaveToIdeum}
          onSaveSimulationConfig={() => setSaveSimConfigDialogOpen(true)}
          onSaveScenarioAs={() => handleOpenSaveScenarioAs(null)}
          onLoad={handleOpenLoadDialog}
          onCloneGraphs={handleOpenCloneGraphsDialog}
          canCloneGraphs={Boolean(csvStatus?.use_design_dir && designApiPath)}
          hasComponents={canvasComponents.length > 0}
          canSave={currentConfigName !== null}
          canSaveSimulationConfig={Boolean(csvStatus?.use_design_dir && simulationMetadata?.id && designApiPath)}
          canSaveScenarioAs={Boolean(csvStatus?.use_design_dir && simulationMetadata?.id && designApiPath)}
          onCopyScenarioLink={handleCopyScenarioLink}
          canCopyScenarioLink={Boolean(csvStatus?.use_design_dir && simulationMetadata?.id && designApiPath)}
        />
      </header>
      )}

      {showConfigurator && effectiveConfiguratorMode !== 'wall' ? (
        <div className="app-main app-main--configurator">
          <DataCenterConfigurator
            mode={effectiveConfiguratorMode}
            onClose={() => {
              setConfiguratorOpen(false);
              clearConfiguratorViewFromUrl();
              if (isIdeum05 && isIdeum05ConfiguratorScreen(ideum05NavScreen)) {
                setIdeum05NavStack((prev) => (prev.length > 1 ? prev.slice(0, -1) : prev));
              }
              if (isIdeumKiosk && isConfiguratorShell) {
                handleConfiguratorShellClose();
              }
            }}
          />
        </div>
      ) : null}
      {configuratorWallLayer}
      {usHeatmapLayer}
      {!showConfigurator || effectiveConfiguratorMode === 'wall' ? (
      <div className="app-main">
        {viewMode === 'designer' && !ideumKioskMode && (
          <ComponentLibrary
            onAddComponent={handleAddComponent}
            disabled={mode === 'simulation'}
          />
        )}

        {!ideumKioskMode && gridPeekDock}
        {!ideumKioskMode && controlsDockLeftBottom && !rightRailGridPeek && controlsRail}

        <div
          className={`panel-focus-wrapper design-view-wrapper ${designImageUrl ? `mode-${designViewMode}` : ''}`}
          style={{ position: 'relative', zIndex: focusedPanel === 'canvas' ? 1100 : 10 }}
          onMouseDown={(e) => handlePanelFocus('canvas', e)}
        >
          {designImageUrl && (designViewMode === 'image' || designViewMode === 'split') && (
            <div className="design-view-image-panel">
              <img src={designImageUrl} alt={`${currentConfigName} design diagram`} />
            </div>
          )}
          {(designViewMode === 'canvas' || designViewMode === 'split') && (
            <Canvas
              ref={canvasRef}
              components={canvasComponents}
              connections={connections}
              selectedComponent={selectedComponent}
              selectedConnection={selectedConnection}
              onSelectComponent={setSelectedComponent}
              onSelectConnection={handleSelectConnection}
              selectedComponents={selectedComponents}
              onMultiSelect={handleMultiSelect}
              onClearMultiSelection={handleClearMultiSelection}
              onClearConnectionMultiSelection={handleClearConnectionMultiSelection}
              selectedConnectionIds={selectedConnections}
              isComponentMultiSelected={isComponentMultiSelected}
              onMoveComponent={handleMoveComponent}
              onMoveComponents={handleMoveComponents}
              onMarqueeSelect={handleMarqueeCanvasSelect}
              onCopySelection={handleCopyCanvasSelection}
              onPasteSelection={handlePasteCanvasSelection}
              onDeleteSelection={handleDeleteCanvasSelection}
              onAddComponent={handleAddComponent}
              onAddConnection={handleAddConnection}
              onUpdateComponent={handleCanvasUpdateComponent}
              onMvupsFlatUnifiedCollapse={handleMvupsFlatUnifiedCollapse}
              onAssociateChart={handleAssociateChart}
              onOpenChart={handleOpenChart}
              onCreateMultiComponentChart={handleCreateMultiComponentChart}
              canAddCharts={simulationReadyForCharts}
              simulationColumns={simulationMetadata?.columns || []}
              simulationCsvName={simulationMetadata?.id ? `${simulationMetadata.id}.data.csv` : ''}
              ensembleColumnGroups={ensembleColumnGroups}
              onConfigureConnectionReadout={(comp) => setConnectionReadoutContext(comp)}
              zoom={zoom}
              onZoomIn={() => setZoom((prev) => Math.min(prev + CANVAS_ZOOM_STEP, CANVAS_ZOOM_MAX))}
              onZoomOut={() => setZoom((prev) => Math.max(prev - CANVAS_ZOOM_STEP, CANVAS_ZOOM_MIN))}
              pan={pan}
              onPan={setPan}
              canvasZoomMin={CANVAS_ZOOM_MIN}
              canvasZoomMax={CANVAS_ZOOM_MAX}
              onCanvasViewport={applyCanvasViewport}
              splitView={quadChartDrawers || windCanvasSplit}
              splitBottomShare={quadBottomRowShare}
              panTop={panTop}
              panBottom={panBottom}
              onPanTop={setPanTop}
              onPanBottom={setPanBottom}
              autoFitUpperPane={autoFitUpperPane}
              onAutoFitUpperPaneDone={() => setAutoFitUpperPane(false)}
              splitPaneTitles={splitPaneTitles}
              mode={mode}
              viewMode={viewMode}
              simulationRunning={simulationRunning}
              simulationData={simulationDataForCanvas}
              ensembleMemberSimulationData={ensembleMemberSimulationData}
              simulationTime={simulationTime}
              systemState={systemState}
              presenceForcedOfflineIds={presenceForcedOfflineIds}
              presenceForcedOfflineConnectionIds={presenceForcedOfflineConnectionIds}
              designSectionVisibility={designSectionVisibility}
              variableDrivenPresence={variableDrivenPresence}
              busTransferSegments={busTransferSegments}
              onOpenVariablePresenceDialog={handleOpenVariablePresenceDialog}
              onOpenVariablePresenceDialogConnections={handleOpenVariablePresenceDialogConnections}
              canvasBlockTypeScale={canvasBlockTypeScale}
              onNudgeCanvasBlockTypeScale={handleNudgeCanvasBlockTypeScale}
              ideumKioskMode={ideumKioskMode}
              ideumControlButtons={ideumControlButtons}
              onIdeumControlButtonClick={handleIdeumControlButtonClick}
              ideumExpansionMirror={ideumExpansionMirror}
              onIdeumExpansionToggle={handleIdeumExpansionRemoteToggle}
              onIdeumToggleSimulation={handleIdeumToggleSimulation}
              ideumSimulationMirror={ideumSimulationMirror}
              ideumSimulationBusy={ideumSimulationBusy}
              onIdeumSimulationClick={handleIdeumSimulationRemoteClick}
              ideumSimulateMirror={ideumSimulateMirror}
              onIdeumSimulateClick={handleIdeumSimulateRemoteClick}
              ideumSimulateLoopMirror={ideumSimulateLoopMirror}
              onIdeumSimulateLoopClick={handleIdeumSimulateLoopRemoteClick}
              ideumSimulationSpeedMirror={ideumSimulationSpeedMirror}
              onIdeumSimulationSpeedClick={handleIdeumSimulationSpeedRemoteClick}
              disableCanvasPan={isIdeumDesignName(currentConfigName)}
              disableCanvasGestureZoom={isIdeum05 || isIdeumKiosk}
              isIdeum05={isIdeum05}
              isIdeum07={isIdeumKiosk}
              isIdeum08={isIdeum08}
              ideum05ShowControls={ideum05ShowControls}
              ideum07ShowControls={ideum07ShowControls}
              ideum05OverlayMode={ideum05OverlayMode}
              ideum07OverlayMode={ideum07OverlayMode}
              ideum05NavScreen={ideum05NavScreen}
              ideum07NavScreen={ideum07NavScreen}
              ideum05NavStack={ideum05NavStack}
              ideum07NavStack={ideum07NavStack}
              onIdeum05NavSelect={handleIdeum05NavSelect}
              onIdeum07NavSelect={handleIdeum07NavSelect}
              onIdeum05NavBack={handleIdeum05NavBack}
              onIdeum07NavBack={handleIdeum07NavBack}
              onIdeum07HubOpenConfigurator={handleIdeum07HubOpenConfigurator}
              onIdeum07HubOpenReferenceArchitectures={handleIdeum07HubOpenReferenceArchitectures}
              onIdeum07Ref200MwCommand={handleIdeum07Ref200MwCommand}
              onIdeumTestRefArchCommand={handleIdeumTestRefArchCommand}
              onIdeumKioskHome={isIdeumKiosk ? handleIdeumKioskHome : undefined}
              onIdeum05Reset={handleIdeum05Reset}
              onIdeum05LiveRtds={handleIdeum05LiveRtds}
              ideumHdAeroViewCompact={ideumExpansionMirror.peripheralsCompact}
              onIdeumHdAeroViewToggle={handleIdeumHdAeroViewToggle}
            />
          )}
        </div>

        {!ideumKioskMode && controlsDockRight && controlsRail}
      </div>
      ) : null}

      {/* Save/Load Dialog */}
      {showDialog && (
        <SaveLoadDialog
          mode={dialogMode}
          onClose={handleCloseDialog}
          onSave={handleConfigurationSaved}
          onLoad={handleConfigurationLoaded}
          onOpenConfigurator={handleOpenConfigurator}
          onOpenUsHeatmap={handleOpenUsHeatmap}
          onCloneGraphsFromDesign={handleCloneGraphsFromDesign}
          destinationDesignDir={designApiPath}
          getCurrentConfiguration={getCurrentConfiguration}
          currentConfiguration={getCurrentConfiguration()}
          currentConfigName={currentConfigName}
          setSavingOverlay={setIsSaving}
        />
      )}

      {/* STEP 4: Column picker – when user picks a chart type, choose X/Y from simulation CSV */}
      {columnPickerContext && (
        <ColumnPickerDialog
          key={`${columnPickerContext.component?.id}-${columnPickerContext.chartType}`}
          component={columnPickerContext.component}
          chartType={columnPickerContext.chartType}
          columns={simulationMetadata?.columns || []}
          csvName={simulationMetadata?.id ? `${simulationMetadata.id}.data.csv` : ''}
          onConfirm={handleColumnPickerConfirm}
          onClose={() => setColumnPickerContext(null)}
        />
      )}

      {connectionReadoutContext && (
        <ConnectionReadoutDialog
          key={connectionReadoutContext.id}
          component={connectionReadoutContext}
          simulationMetadata={simulationMetadata}
          ensembleColumnGroups={ensembleColumnGroups}
          onClose={() => setConnectionReadoutContext(null)}
          onSave={handleConnectionReadoutSave}
          onRemove={handleConnectionReadoutRemove}
        />
      )}

      {(variablePresencePicker?.components?.length > 0 ||
        variablePresencePicker?.connections?.length > 0) && (
        <VariablePresenceRuleDialog
          open
          componentIds={(variablePresencePicker.components || []).map((c) => c.id)}
          componentSummary={(variablePresencePicker.components || []).map((c) => c.name).join(', ')}
          connectionIds={(variablePresencePicker.connections || []).map((c) => c.id)}
          connectionSummary={(variablePresencePicker.connections || [])
            .map((c) => (c.voltage > 0 ? `${c.voltage} kV` : 'line'))
            .join(', ')}
          columns={simulationMetadata?.columns || []}
          isEnsemble={!!simulationMetadata?.isEnsemble}
          ensembleColumnGroups={ensembleColumnGroups}
          derivedVariables={simulationMetadata?.derivedVariables || []}
          onClose={() => setVariablePresencePicker(null)}
          onConfirm={handleVariablePresenceRuleConfirm}
        />
      )}

      {/* Chart Panel */}
      {openCharts.length > 0 && ideum05ShowControls && !ideum05OverlayMode && !showConfigurator && (
        <ChartPanel
          charts={openCharts}
          chartStacks={chartStacks}
          onStackCharts={handleStackCharts}
          onUnstackCharts={handleUnstackCharts}
          onClose={handleCloseChartPanel}
          onRemoveChart={handleRemoveChart}
          onUpdateChart={handleUpdateChart}
          height={chartPanelHeight}
          onHeightChange={handleChartPanelHeightChange}
          panelOpacity={chartPanelOpacity}
          onPanelOpacityChange={handleChartPanelOpacityChange}
          chartCardWidth={chartCardWidth}
          onChartCardWidthChange={handleChartCardWidthChange}
          onPerChartCardWidthChange={handlePerChartCardWidthChange}
          simulationTime={simulationTime}
          simulationRunning={simulationRunning}
          simulationLoopMode={simulationLoopMode}
          loopChartPlaybackStateRef={loopChartPlaybackStateRef}
          selectedComponentId={selectedComponent?.id}
          simulationData={simulationData}
          ensembleMemberSimulationData={ensembleMemberSimulationData}
          onEnsureEnsembleChartColumns={
            simulationMetadata?.isEnsemble ? onEnsureEnsembleChartColumns : undefined
          }
          simulationMetadata={simulationMetadata}
          ensembleColumnGroups={ensembleColumnGroups}
          derivedVariables={simulationMetadata?.derivedVariables || []}
          eventMarkers={simConfig?.simulations?.[simulationMetadata?.id]?.event_markers}
          hdAeroChartEvents={
            isHDAeroDesign({ name: currentConfigName, csv_status: { design_catalog_rel: designApiPath } })
              ? hdAeroChartEvents
              : null
          }
          globalSampleStep={globalSampleStep}
          perChartSampleStep={perChartSampleStep}
          onGlobalSampleStepChange={(step) => {
            setGlobalSampleStep(step);
            if (simulationMetadata?.id && openCharts.length > 0) {
              persistChartsToSimJson(openCharts, { chart_sample_default: step });
            }
          }}
          onPerChartSampleStepChange={(chartId, step) => {
            setPerChartSampleStep(prev => {
              const next = { ...prev, [chartId]: step };
              if (simulationMetadata?.id && openCharts.length > 0) {
                persistChartsToSimJson(openCharts, { perChartSampleStep: next });
              }
              return next;
            });
          }}
          currentConfigName={currentConfigName}
          designCatalogPath={designApiPath}
          selectedRowIndices={selectedRowIndices}
          onSelectionChange={setSelectedRowIndices}
          onFocus={(e) => handlePanelFocus('charts', e)}
          isFocused={focusedPanel === 'charts'}
          namedSimulationConfigs={visibleChartPanelNamedConfigs}
          activeNamedSimulationConfig={activeNamedSimulationConfig}
          lastNamedPresetForUi={lastNamedPresetForUi}
          onActivateNamedSimulationConfig={
            csvStatus?.use_design_dir && designApiPath ? handleActivateNamedSimulationConfig : undefined
          }
          onCopyNamedPresetLink={
            csvStatus?.use_design_dir && designApiPath ? handleCopyNamedPresetLink : undefined
          }
          onHideChartPanelNamedConfig={handleHideChartPanelNamedConfig}
          onSaveNamedSimulationConfig={
            csvStatus?.use_design_dir && designApiPath ? handleSaveNamedSimulationConfig : undefined
          }
          onRequestMoreRows={
            useLazySimulationData && !simulationMetadata?.isEnsemble
              ? requestMoreSimulationRows
              : undefined
          }
          insetLeft={chartPanelLeftInset}
          insetRight={chartPanelRightInset}
          layoutMode={chartPanelLayoutMode}
          expandRequest={chartDrawerExpandRequest}
          headerBottomPx={headerBottomPx}
          sidePanelWidth={chartSideDockWidth}
          onSidePanelWidthChange={handleChartSideDockWidthChange}
          dualChartDrawers={dualWorkspaceDrawers}
          dualChartDrawersStacked={dualChartDrawersStacked}
          quadChartDrawers={quadChartDrawers}
          equalVerticalChartColumn={equalVerticalChartColumn}
          quadBottomRowShare={quadBottomRowShare}
          onQuadBottomRowShareChange={setQuadBottomRowShare}
          onMoveChartDrawer={handleMoveChartDrawer}
          onSwapChartDrawers={handleSwapChartDrawers}
          playbackTimeRange={playbackTimeRange}
          liveRtdsSeries={liveRtdsSeries}
        />
      )}

      <SaveSimulationConfigDialog
        open={saveSimConfigDialogOpen}
        existingNames={namedSimulationConfigs}
        onClose={() => setSaveSimConfigDialogOpen(false)}
        onSave={handleConfirmSaveSimulationConfig}
      />

      <SaveScenarioAsDialog
        open={saveScenarioAsDialogOpen}
        existingPresetNames={namedSimulationConfigs}
        replaceTarget={saveScenarioAsReplaceTarget}
        onClose={handleCloseSaveScenarioAsDialog}
        onSave={handleConfirmSaveScenarioAs}
      />

      {/* Saving Spinner Overlay */}
      {isSaving && (
        <div className="saving-overlay">
          <div className="saving-spinner-container">
            <div className="saving-spinner"></div>
            <div className="saving-text">Saving Configuration...</div>
            <div className="saving-subtext">Please wait</div>
          </div>
        </div>
      )}

      {/* Derived variable commit — blocks until Parquet materialization completes */}
      {derivedVariableCommitOverlay && (
        <div
          className={`saving-overlay derived-variable-commit-overlay${derivedVariableCommitOverlay.phase === 'done' ? ' derived-variable-commit-overlay--done' : ''}`}
          role="alertdialog"
          aria-busy={derivedVariableCommitOverlay.phase === 'working'}
          aria-live="polite"
        >
          <div className="saving-spinner-container">
            {derivedVariableCommitOverlay.phase === 'working' ? (
              <div className="saving-spinner" />
            ) : (
              <div className="derived-variable-commit-check" aria-hidden="true">
                ✓
              </div>
            )}
            <div className="saving-text">{derivedVariableCommitOverlay.headline}</div>
            <div className="saving-subtext derived-variable-commit-hint">
              {derivedVariableCommitOverlay.detail}
            </div>
          </div>
        </div>
      )}

      {/* Upload Spinner Overlay */}
      {isUploading && (
        <div className="saving-overlay">
          <div className="saving-spinner-container">
            <div className="saving-spinner"></div>
            <div className="saving-text">Uploading...</div>
            <div className="saving-subtext">Please wait</div>
          </div>
        </div>
      )}

      {/* View Data Modal */}
      {viewModal && (
        <ViewDataModal
          simName={viewModal.simName}
          displayName={viewModal.displayName}
          data={viewModal.data}
          loading={viewModal.loading}
          onClose={() => setViewModal(null)}
        />
      )}

      {ensembleMemberEditor && (
        <EnsembleMemberEditorDialog
          open
          simId={ensembleMemberEditor.simId}
          columns={ensembleMemberEditor.columns}
          onClose={() => setEnsembleMemberEditor(null)}
          onRename={applyEnsembleMemberRename}
          onReplaceCsv={handleReplaceEnsembleMemberCsv}
        />
      )}

    </div>
    </FontScaleProvider>
  );
}

export default App;
