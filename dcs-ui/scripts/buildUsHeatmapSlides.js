/**
 * One-off builder for the snapshot deck. Output is a self-contained HTML file.
 */
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const geom = require(path.join(root, 'src/usHeatmap/usStateHeatmapData.json'));
const levels = require(path.join(root, 'src/usHeatmap/usStateLevels.json'));

const STOPS = [
  [0, '#1e40af'],
  [0.22, '#2563eb'],
  [0.45, '#38bdf8'],
  [0.62, '#fcd34d'],
  [0.82, '#f59e0b'],
  [1, '#b45309'],
];

function mixHex(from, to, t) {
  const channel = (hex, index) => parseInt(hex.slice(index, index + 2), 16);
  const mix = (a, b) => Math.round(a + (b - a) * t).toString(16).padStart(2, '0');
  return `#${mix(channel(from, 1), channel(to, 1))}${mix(channel(from, 3), channel(to, 3))}${mix(channel(from, 5), channel(to, 5))}`;
}

function colorAt(t) {
  const x = Math.min(1, Math.max(0, t));
  let i = 0;
  while (i < STOPS.length - 1 && STOPS[i + 1][0] < x) i += 1;
  const [t0, c0] = STOPS[i];
  const [t1, c1] = STOPS[Math.min(i + 1, STOPS.length - 1)];
  const u = t1 === t0 ? 0 : (x - t0) / (t1 - t0);
  return mixHex(c0, c1, u);
}

function textOn(hex) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.62 ? '#1c1917' : '#f8fafc';
}

function layerStats(key) {
  const rows = levels.states.filter((row) => typeof row[key] === 'number');
  const values = rows.map((row) => row[key]);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const ranked = rows.slice().sort((a, b) => b[key] - a[key]);
  return { min, max, ranked };
}

function fmt(n) {
  return `${n.toFixed(1)}%`;
}

function mapSvg(key, mode) {
  const { min, max } = layerStats(key);
  const byAbbr = new Map(levels.states.map((row) => [row.abbr, row]));
  const paths = geom.states.map((shape) => {
    const raw = byAbbr.get(shape.abbr)?.[key];
    const has = typeof raw === 'number';
    const fill = has ? colorAt(max === min ? 0.5 : (raw - min) / (max - min)) : '#d9d4cc';
    return `<path d="${shape.d}" fill="${fill}"/>`;
  }).join('');
  const labels = geom.states.map((shape) => {
    const raw = byAbbr.get(shape.abbr)?.[key];
    const has = typeof raw === 'number';
    const fill = has ? textOn(colorAt(max === min ? 0.5 : (raw - min) / (max - min))) : '#5c564e';
    const text = mode === 'name' ? shape.label : shape.abbr;
    const size = mode === 'name'
      ? shape.labelSize
      : Math.max(9, Math.min(15, shape.labelSize * 0.92));
    return `<text x="${shape.labelX}" y="${shape.labelY}" font-size="${size}" fill="${fill}">${text}</text>`;
  }).join('');
  return `<svg class="us" viewBox="${geom.viewBox}" role="img" aria-label="${key} capacity factor by state"><g class="states">${paths}</g><g class="labels">${labels}</g></svg>`;
}

const sun = layerStats('sun');
const wind = layerStats('wind');
const sunMapNamed = mapSvg('sun', 'name');
const sunMap = mapSvg('sun', 'abbr');
const windMap = mapSvg('wind', 'abbr');

const ramp = STOPS.map(([stop, color]) => `${color} ${Math.round(stop * 100)}%`).join(', ');

function topLine(stats, n) {
  return stats.ranked.slice(0, n).map((row) => `${row.name} ${fmt(row.sun ?? row.wind)}`).join('  ·  ');
}

function named(stats, key, n) {
  return stats.ranked.slice(0, n).map((row) => `${row.name} ${fmt(row[key])}`).join(' · ');
}

const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>United States sun and wind — slides</title>
<style>
  :root { --s: 1; }
  * { box-sizing: border-box; }
  html, body { margin: 0; background: #070908; color: #14201f; }
  body { font-family: "Avenir Next", "Segoe UI", sans-serif; }
  .deck { height: 100vh; overflow-y: auto; scroll-snap-type: y mandatory; }
  .slide {
    height: 100vh;
    width: 100vw;
    scroll-snap-align: start;
    display: grid;
    place-items: center;
  }
  .scale-box { width: calc(1920px * var(--s)); height: calc(1080px * var(--s)); overflow: hidden; }
  .frame {
    width: 1920px;
    height: 1080px;
    transform: scale(var(--s));
    transform-origin: top left;
    position: relative;
    overflow: hidden;
    background: #f4f0e8;
  }
  .frame::before {
    content: "";
    position: absolute;
    left: 0; right: 0; top: 0;
    height: 8px;
    background: linear-gradient(90deg, #1e40af 0%, #38bdf8 45%, #fcd34d 62%, #b45309 100%);
    z-index: 3;
  }
  .kicker {
    letter-spacing: 0.16em;
    text-transform: uppercase;
    font-size: 15px;
    font-weight: 600;
    color: #0e6e68;
  }
  h1, h2 { font-family: "Iowan Old Style", Palatino, "Palatino Linotype", Georgia, serif; font-weight: 600; margin: 0; }
  .foot {
    position: absolute;
    left: 64px; right: 64px; bottom: 36px;
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    font-size: 16px;
    color: #5e675f;
    z-index: 2;
  }
  .foot strong { color: #14201f; font-weight: 600; }

  /* Slide 1 */
  .s1 { display: grid; grid-template-columns: 760px 1fr; height: 100%; background: #f4f0e8; padding-bottom: 78px; }
  .s1-copy {
    padding: 88px 64px 80px 72px;
    display: flex;
    flex-direction: column;
    background:
      radial-gradient(900px 600px at -10% 110%, rgba(20, 90, 86, 0.16), transparent 60%),
      #f4f0e8;
  }
  .s1 h1 {
    margin-top: 28px;
    font-size: 92px;
    line-height: 0.96;
    letter-spacing: -0.03em;
    color: #10211f;
  }
  .s1 h1 em { font-style: italic; color: #0c5c56; }
  .lede {
    margin-top: 28px;
    font-size: 28px;
    line-height: 1.35;
    color: #2c3834;
    max-width: 560px;
  }
  .statrow { margin-top: auto; display: flex; gap: 28px; }
  .stat { min-width: 0; }
  .stat b {
    display: block;
    font-family: "Iowan Old Style", Palatino, Georgia, serif;
    font-size: 42px;
    font-weight: 600;
    letter-spacing: -0.03em;
    color: #10211f;
  }
  .stat span { display: block; margin-top: 4px; font-size: 16px; color: #5c675f; line-height: 1.3; }
  .s1-map {
    margin: 28px 28px 28px 0;
    background: #fffdf8;
    border-radius: 28px;
    box-shadow: 0 24px 60px rgba(16, 33, 31, 0.12);
    display: flex;
    flex-direction: column;
    padding: 28px 22px 22px;
  }
  .map-head { display: flex; justify-content: space-between; align-items: baseline; padding: 0 12px 8px; }
  .map-head strong { font-size: 22px; }
  .map-head span { font-size: 16px; color: #5c675f; }
  .us { width: 100%; height: auto; display: block; }
  .us .states path { stroke: rgba(255,255,255,0.92); stroke-width: 1.1; vector-effect: non-scaling-stroke; }
  .us .labels text {
    font-family: "Avenir Next", "Segoe UI", sans-serif;
    font-weight: 600;
    text-anchor: middle;
    dominant-baseline: central;
  }
  .ramp-row { display: flex; align-items: center; gap: 12px; padding: 8px 12px 0; font-size: 15px; color: #3d4944; }
  .ramp { flex: 1; height: 12px; border-radius: 999px; background: linear-gradient(90deg, ${ramp}); }

  /* Slide 2 */
  .s2 { padding: 78px 72px 90px; }
  .s2 h2 { font-size: 68px; letter-spacing: -0.03em; line-height: 1; margin-top: 18px; max-width: 1400px; }
  .steps { margin-top: 54px; display: grid; grid-template-columns: 1.15fr 1fr 1fr; gap: 28px; }
  .card {
    background: #fffdf8;
    border-radius: 24px;
    padding: 32px 32px 28px;
    box-shadow: 0 16px 40px rgba(16, 33, 31, 0.06);
    min-height: 520px;
  }
  .num {
    font-family: "Iowan Old Style", Palatino, Georgia, serif;
    font-size: 28px;
    color: #0c5c56;
  }
  .card h3 { margin: 18px 0 0; font-size: 32px; letter-spacing: -0.02em; font-family: "Iowan Old Style", Palatino, Georgia, serif; font-weight: 600; }
  .card p { margin: 16px 0 0; font-size: 22px; line-height: 1.4; color: #2c3834; }
  .path {
    margin-top: 36px;
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .path i {
    font-style: normal;
    display: block;
    background: #10211f;
    color: #f4f0e8;
    border-radius: 12px;
    padding: 12px 16px;
    font-size: 20px;
    font-weight: 600;
  }
  .path i.ghost { background: #e7f3f1; color: #0c5c56; }
  .toggle {
    margin-top: 40px;
    display: inline-flex;
    padding: 6px;
    background: #efeae2;
    border-radius: 14px;
    gap: 6px;
  }
  .toggle b, .toggle span {
    padding: 12px 22px;
    border-radius: 10px;
    font-size: 20px;
  }
  .toggle b { background: #0c5c56; color: white; }
  .toggle span { color: #3d4944; }
  .swatches { display: flex; gap: 8px; margin-top: 36px; }
  .swatches i { width: 56px; height: 56px; border-radius: 12px; display: block; font-style: normal; }
  .card .fine { margin-top: 18px; font-size: 18px; color: #5c675f; }

  /* Slide 3 */
  .s3 { background: #10211f; color: #f4f0e8; }
  .s3 .kicker { color: #8fd9d0; }
  .s3 h2 { font-size: 56px; letter-spacing: -0.03em; line-height: 1; color: #f7f3ea; max-width: 1500px; }
  .s3 .insight { margin: 14px 0 0; font-size: 22px; color: #d5e4df; max-width: 1400px; }
  .s3-inner { padding: 72px 64px 88px; height: 100%; display: flex; flex-direction: column; }
  .pair { margin-top: 22px; display: grid; grid-template-columns: 1fr 1fr; gap: 22px; flex: 1; min-height: 0; }
  .pane {
    background: #fffdf8;
    color: #14201f;
    border-radius: 24px;
    padding: 16px 16px 12px;
    display: flex;
    flex-direction: column;
    min-height: 0;
  }
  .pane header { display: flex; justify-content: space-between; align-items: baseline; padding: 4px 10px 0; }
  .pane header strong { font-size: 26px; }
  .pane header span { font-size: 16px; color: #5c675f; }
  .pane .us { width: 100%; height: 560px; }
  .call { padding: 0 10px 6px; font-size: 16px; color: #2c3834; line-height: 1.35; }
  .s3 .foot { color: #b7c4bf; }
  .s3 .foot strong { color: #f4f0e8; }

  /* Slide 4 */
  .s4 { padding: 76px 72px 90px; display: flex; flex-direction: column; }
  .s4 h2 { font-size: 64px; letter-spacing: -0.03em; margin-top: 16px; }
  .formula {
    margin-top: 28px;
    background: #10211f;
    color: #f7f3ea;
    border-radius: 22px;
    padding: 22px 32px;
    font-family: "Iowan Old Style", Palatino, Georgia, serif;
    font-size: 34px;
    letter-spacing: -0.02em;
  }
  .formula em { font-style: italic; color: #fcd34d; }
  .limits { margin-top: 26px; display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 20px; }
  .limits article {
    background: #fffdf8;
    border-radius: 20px;
    padding: 24px 26px 22px;
    box-shadow: 0 12px 30px rgba(16, 33, 31, 0.05);
  }
  .limits h3 { margin: 0; font-size: 24px; font-family: "Iowan Old Style", Palatino, Georgia, serif; }
  .limits p { margin: 10px 0 0; font-size: 20px; line-height: 1.4; color: #2c3834; }
  .next {
    margin-top: 22px;
    font-size: 22px;
    color: #2c3834;
  }
  .next strong { color: #0c5c56; }
</style>
</head>
<body>
<div class="deck" id="deck">
  <section class="slide" id="s1">
    <div class="scale-box"><div class="frame">
      <div class="s1">
      <div class="s1-copy">
        <div class="kicker">ACDC lab · data center configurator</div>
        <h1>Where the <em>sun</em> is.<br/>Where the <em>wind</em> is.</h1>
        <p class="lede">A United States heatmap the customer can switch, state by state, before a data center site is chosen.</p>
        <div class="statrow">
          <div class="stat"><b>${fmt(sun.max)}</b><span>Highest solar capacity factor<br/>${sun.ranked[0].name}</span></div>
          <div class="stat"><b>${fmt(wind.max)}</b><span>Highest wind capacity factor<br/>${wind.ranked[0].name}</span></div>
          <div class="stat"><b>48</b><span>States in the NREL study.<br/>Alaska, Hawaii, and D.C. are blank.</span></div>
        </div>
      </div>
      <div class="s1-map">
        <div class="map-head"><strong>Sun</strong><span>Solar PV capacity factor</span></div>
        ${sunMapNamed}
        <div class="ramp-row"><span>${fmt(sun.min)}</span><div class="ramp"></div><span>${fmt(sun.max)}</span></div>
      </div>
      </div>
      <div class="foot"><span><strong>GE Vernova</strong> · ACDC lab</span><span>1 / 4</span></div>
    </div></div>
  </section>

  <section class="slide" id="s2">
    <div class="scale-box"><div class="frame s2">
      <div class="kicker">How it is used</div>
      <h2>Open it beside the designs.<br/>It is not a design.</h2>
      <div class="steps">
        <article class="card">
          <div class="num">01</div>
          <h3>Its own place in Load</h3>
          <p>The Heatmap section sits with Configurator, not in the design list. One entry: United States heatmap.</p>
          <div class="path">
            <i class="ghost">Load</i>
            <i class="ghost">Heatmap</i>
            <i>United States heatmap</i>
          </div>
        </article>
        <article class="card">
          <div class="num">02</div>
          <h3>Sun or wind</h3>
          <p>The same map. The button chooses which resource paints the states.</p>
          <div class="toggle"><b>Sun</b><span>Wind</span></div>
          <p>Names sit in the middle of each state. The smallest states use a two-letter abbreviation.</p>
        </article>
        <article class="card">
          <div class="num">03</div>
          <h3>The parallel-coordinate colors</h3>
          <p>Low in this set is blue. High in this set is amber. Same scale as the configurator chart.</p>
          <div class="swatches">
            <i style="background:#1e40af"></i>
            <i style="background:#2563eb"></i>
            <i style="background:#38bdf8"></i>
            <i style="background:#fcd34d"></i>
            <i style="background:#f59e0b"></i>
            <i style="background:#b45309"></i>
          </div>
          <p class="fine">The ramp is stretched from the lowest state to the highest, so a few points of capacity factor still show.</p>
        </article>
      </div>
      <div class="foot"><span><strong>GE Vernova</strong> · ACDC lab</span><span>2 / 4</span></div>
    </div></div>
  </section>

  <section class="slide" id="s3">
    <div class="scale-box"><div class="frame s3">
      <div class="s3-inner">
        <div class="kicker">The pattern</div>
        <h2>Sun and wind do not peak in the same places.</h2>
        <p class="insight">California is near the top for sun (${fmt(levels.states.find((s) => s.abbr === 'CA').sun)}) and at the bottom for wind (${fmt(levels.states.find((s) => s.abbr === 'CA').wind)}), on this measure.</p>
        <div class="pair">
          <div class="pane">
            <header><strong>Sun</strong><span>${fmt(sun.min)} – ${fmt(sun.max)}</span></header>
            ${sunMap}
            <div class="call">Highest: ${named(sun, 'sun', 3)}</div>
          </div>
          <div class="pane">
            <header><strong>Wind</strong><span>${fmt(wind.min)} – ${fmt(wind.max)}</span></header>
            ${windMap}
            <div class="call">Highest: ${named(wind, 'wind', 3)}</div>
          </div>
        </div>
        <div class="foot"><span>Lopez et al. 2024, NREL/TP-6A20-87843 · Reference siting · developable land</span><span>3 / 4</span></div>
      </div>
    </div></div>
  </section>

  <section class="slide" id="s4">
    <div class="scale-box"><div class="frame s4">
      <div class="kicker">What the number is</div>
      <h2>Capacity factor of developable land.</h2>
      <div class="formula">capacity factor = <em>annual generation</em> ÷ (capacity × 8,760 hours)</div>
      <div class="limits">
        <article>
          <h3>The source</h3>
          <p>Lopez et al. 2024, NREL/TP-6A20-87843. Table 11 is land-based wind. Table 12 is solar PV. Reference siting. The report gives capacity and generation. The percent is computed from those.</p>
        </article>
        <article>
          <h3>What it is not</h3>
          <p>Not the average over the whole state. Not output from plants already built. A small windy patch that passes NREL’s screen can score high.</p>
        </article>
        <article>
          <h3>Left blank</h3>
          <p>Alaska and Hawaii are outside this contiguous-U.S. study. D.C. wind has no Reference area. D.C. solar generation is published as 1 TWh, too round to use.</p>
        </article>
      </div>
      <p class="next"><strong>Next.</strong> This is a component now. It can sit in one quadrant of the configurator without becoming a design.</p>
      <div class="foot"><span>nrel.gov/docs/fy24osti/87843.pdf</span><span>4 / 4</span></div>
    </div></div>
  </section>
</div>
<script>
  function fit() {
    var s = Math.min(window.innerWidth / 1920, window.innerHeight / 1080);
    document.documentElement.style.setProperty('--s', String(s));
  }
  fit();
  window.addEventListener('resize', fit);
  var deck = document.getElementById('deck');
  var slides = Array.prototype.slice.call(document.querySelectorAll('.slide'));
  function index() {
    var top = deck.scrollTop;
    var h = deck.clientHeight || 1;
    return Math.max(0, Math.min(slides.length - 1, Math.round(top / h)));
  }
  function go(n) {
    var i = Math.max(0, Math.min(slides.length - 1, n));
    slides[i].scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  var hash = (location.hash || '').replace('#', '');
  if (hash) {
    var el = document.getElementById(hash);
    if (el) el.scrollIntoView();
  }
  document.addEventListener('keydown', function (e) {
    var next = ['ArrowDown', 'ArrowRight', 'PageDown', ' '];
    var prev = ['ArrowUp', 'ArrowLeft', 'PageUp'];
    if (next.indexOf(e.key) !== -1) { e.preventDefault(); go(index() + 1); }
    if (prev.indexOf(e.key) !== -1) { e.preventDefault(); go(index() - 1); }
  });
</script>
</body>
</html>
`;

const dest = path.join(root, 'public/us-heatmap-slides.html');
fs.writeFileSync(dest, html);
console.log('wrote', dest, fs.statSync(dest).size);
