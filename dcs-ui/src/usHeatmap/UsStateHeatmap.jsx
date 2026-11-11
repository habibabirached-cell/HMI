import React, { useMemo, useState } from 'react';
import geometry from './usStateHeatmapData.json';
import levels from './usStateLevels.json';
import { DATAVIS_COLORSCALE_COLD_BLUE_HOT_AMBER } from '../configurator/dataVis/utils/dataVisColorScale';
import './UsStateHeatmap.css';

function mixHex(from, to, t) {
  const channel = (hex, index) => parseInt(hex.slice(index, index + 2), 16);
  const mix = (a, b) => Math.round(a + (b - a) * t).toString(16).padStart(2, '0');
  return `#${mix(channel(from, 1), channel(to, 1))}${mix(channel(from, 3), channel(to, 3))}${mix(channel(from, 5), channel(to, 5))}`;
}

/** Same stops as the parallel-coordinate chart: low is blue, high is amber. */
function colorFromScale(t) {
  const stops = DATAVIS_COLORSCALE_COLD_BLUE_HOT_AMBER;
  const x = Math.min(1, Math.max(0, t));
  let i = 0;
  while (i < stops.length - 1 && stops[i + 1][0] < x) i += 1;
  const [t0, c0] = stops[i];
  const [t1, c1] = stops[Math.min(i + 1, stops.length - 1)];
  const u = t1 === t0 ? 0 : (x - t0) / (t1 - t0);
  return mixHex(c0, c1, u);
}

function textOn(hex) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.62 ? '#1c1917' : '#f8fafc';
}

const LAYERS = [
  { id: 'sun', label: 'Sun' },
  { id: 'wind', label: 'Wind' },
];

const MISSING_FILL = '#e7e5e4';

/**
 * US state heatmap. Levels in usStateLevels.json are capacity factor (%).
 * Pass onClose when it is opened from Load. Omit it when embedding in a quadrant.
 */
export default function UsStateHeatmap({ onClose, initialLayer = 'sun' }) {
  const [layerId, setLayerId] = useState(initialLayer);
  const [hoverAbbr, setHoverAbbr] = useState(null);
  const layer = LAYERS.find((item) => item.id === layerId) || LAYERS[0];

  const states = useMemo(() => {
    const byAbbr = new Map(levels.states.map((row) => [row.abbr, row]));
    const values = levels.states
      .map((row) => row[layer.id])
      .filter((value) => typeof value === 'number' && Number.isFinite(value));
    const min = values.length ? Math.min(...values) : 0;
    const max = values.length ? Math.max(...values) : 1;
    const painted = geometry.states.map((shape) => {
      const row = byAbbr.get(shape.abbr) || {};
      const raw = row[layer.id];
      const hasValue = typeof raw === 'number' && Number.isFinite(raw);
      const fill = hasValue
        ? colorFromScale(max === min ? 0.5 : (raw - min) / (max - min))
        : MISSING_FILL;
      return {
        ...shape,
        value: hasValue ? raw : null,
        fill,
        textFill: hasValue ? textOn(fill) : '#44403c',
      };
    });
    return { painted, min, max, hasValues: values.length > 0 };
  }, [layer.id]);

  const hover = states.painted.find((state) => state.abbr === hoverAbbr) || null;
  const gradient = DATAVIS_COLORSCALE_COLD_BLUE_HOT_AMBER
    .map(([stop, color]) => `${color} ${Math.round(stop * 100)}%`)
    .join(', ');

  return (
    <section className="us-heatmap" aria-label="United States heatmap">
      <header className="us-heatmap__bar">
        <div className="us-heatmap__titles">
          <h2 className="us-heatmap__title">United States</h2>
          <p className="us-heatmap__note">
            Developable-land capacity factor. Colors run from the lowest state to the highest.
          </p>
        </div>
        <div className="us-heatmap__layers" role="group" aria-label="Heatmap layer">
          {LAYERS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`us-heatmap__layer${item.id === layer.id ? ' is-active' : ''}`}
              aria-pressed={item.id === layer.id}
              onClick={() => setLayerId(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
        {typeof onClose === 'function' ? (
          <button type="button" className="us-heatmap__close" onClick={onClose}>
            Close
          </button>
        ) : null}
      </header>

      <div className="us-heatmap__map">
        <svg viewBox={geometry.viewBox} role="img" aria-label={`${layer.label} by state`}>
          {states.painted.map((state) => (
            <path
              key={state.abbr}
              d={state.d}
              fill={state.fill}
              className={`us-heatmap__state${hoverAbbr === state.abbr ? ' is-hover' : ''}`}
              onMouseEnter={() => setHoverAbbr(state.abbr)}
              onMouseLeave={() => setHoverAbbr((current) => (current === state.abbr ? null : current))}
            >
              <title>
                {state.value == null
                  ? `${state.name}: not in this study`
                  : `${state.name}: ${state.value.toFixed(1)}% capacity factor`}
              </title>
            </path>
          ))}
          {states.painted.map((state) => (
            <text
              key={`${state.abbr}-label`}
              className="us-heatmap__label"
              x={state.labelX}
              y={state.labelY}
              fontSize={state.labelSize}
              fill={state.textFill}
              textAnchor="middle"
              dominantBaseline="central"
            >
              {state.label}
            </text>
          ))}
        </svg>
        {hover ? (
          <div className="us-heatmap__hover">
            <strong>{hover.name}</strong>
            <span>
              {hover.value == null
                ? 'Not in this study'
                : `${layer.label} ${hover.value.toFixed(1)}% capacity factor`}
            </span>
          </div>
        ) : null}
      </div>

      <footer className="us-heatmap__foot">
        <div className="us-heatmap__legend">
          <span>{states.hasValues ? `${states.min.toFixed(1)}%` : '—'}</span>
          <span
            className="us-heatmap__ramp"
            style={{ background: `linear-gradient(90deg, ${gradient})` }}
            role="img"
            aria-label="Low capacity factor to high capacity factor"
          />
          <span>{states.hasValues ? `${states.max.toFixed(1)}%` : '—'}</span>
          <span>capacity factor</span>
        </div>
        <p className="us-heatmap__source">
          Source:{' '}
          <a href={levels.source.url} target="_blank" rel="noreferrer">
            Lopez et al. 2024, NREL/TP-6A20-87843
          </a>
          . {levels.source.tables} {levels.source.metric} {levels.source.omitted}
        </p>
      </footer>
    </section>
  );
}
