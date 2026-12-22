// Bespoke Swiss / Editorial vector linework & UI icons for DocVault
// Strict 1px architectural hairlines — adapts cleanly to Light & Dark via CSS variables

export type SpaceTheme = 'claims' | 'sales' | 'hr' | 'default';

export function resolveSpaceTheme(spaceId: string, nameHint = ''): SpaceTheme {
  const hay = `${spaceId} ${nameHint}`.toLowerCase();
  if (/claim|custom|logist|претенз|логист|тамож|груз|доставк|перевоз/.test(hay)) return 'claims';
  if (/sale|proposal|contract|deal|кп|продаж|сделк|договор|коммерч|бизнес/.test(hay)) return 'sales';
  if (/\bhr\b|offer|recruit|hiring|кадр|оффер|найм|персонал|сотрудн/.test(hay)) return 'hr';
  return 'default';
}

export const LOGO_SVG = `
<svg class="dv-logo" viewBox="0 0 36 36" width="30" height="30" fill="none" aria-hidden="true">
  <rect x="2" y="2" width="32" height="32" rx="8" fill="var(--logo-bg)" stroke="var(--logo-stroke)" stroke-width="1.2"/>
  <path d="M11.5 10.5H20.5L25 15V25.5H11.5V10.5Z" stroke="var(--logo-ink)" stroke-width="1.5" stroke-linejoin="round"/>
  <path d="M20 10.5V15.5H25" stroke="var(--logo-ink)" stroke-width="1.5" stroke-linejoin="round"/>
  <line x1="14.5" y1="19" x2="21.5" y2="19" stroke="var(--logo-ink)" stroke-width="1.4" stroke-linecap="round" opacity="0.65"/>
  <circle cx="15.2" cy="14.5" r="1.8" fill="var(--acc)"/>
</svg>`;

// Restrained Swiss architectural hairline geometry — unique per Section and per Space
export function heroArtSvg(tab: 'docs' | 'build' | 'stats', theme: SpaceTheme = 'default'): string {
  if (tab === 'build') {
    // Typographic drafting ruler & baseline registration marks
    return `
<svg class="hero-art" viewBox="0 0 420 92" fill="none" aria-hidden="true" preserveAspectRatio="xMaxYMid slice">
  <defs>
    <pattern id="dv-ruler" width="12" height="92" patternUnits="userSpaceOnUse">
      <line x1="0" y1="0" x2="0" y2="7" stroke="var(--line-strong)" stroke-width="0.9"/>
      <line x1="6" y1="0" x2="6" y2="4" stroke="var(--line)" stroke-width="0.8"/>
    </pattern>
    <linearGradient id="dv-fade-b" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="var(--surface)" stop-opacity="1"/>
      <stop offset="35%" stop-color="var(--surface)" stop-opacity="0.15"/>
      <stop offset="100%" stop-color="var(--surface)" stop-opacity="0"/>
    </linearGradient>
  </defs>
  <rect x="140" y="0" width="280" height="92" fill="url(#dv-ruler)" opacity="0.75"/>
  <line x1="160" y1="34" x2="420" y2="34" stroke="var(--line)" stroke-width="0.9"/>
  <line x1="160" y1="62" x2="420" y2="62" stroke="var(--line)" stroke-width="0.9" stroke-dasharray="3 4"/>
  <line x1="256" y1="0" x2="256" y2="92" stroke="var(--line)" stroke-width="0.9"/>
  <line x1="352" y1="0" x2="352" y2="92" stroke="var(--line)" stroke-width="0.9"/>
  <path d="M251 34H261M256 29V39" stroke="var(--acc)" stroke-width="1.2"/>
  <path d="M347 62H357M352 57V67" stroke="var(--acc)" stroke-width="1.2"/>
  <line x1="256" y1="34" x2="352" y2="62" stroke="var(--acc)" stroke-width="1" stroke-dasharray="2 3" opacity="0.7"/>
  <rect width="420" height="92" fill="url(#dv-fade-b)"/>
</svg>`;
  }

  if (tab === 'stats') {
    // Logarithmic coordinate grid & single hairline contour
    return `
<svg class="hero-art" viewBox="0 0 420 92" fill="none" aria-hidden="true" preserveAspectRatio="xMaxYMid slice">
  <defs>
    <linearGradient id="dv-fade-s" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="var(--surface)" stop-opacity="1"/>
      <stop offset="36%" stop-color="var(--surface)" stop-opacity="0.12"/>
      <stop offset="100%" stop-color="var(--surface)" stop-opacity="0"/>
    </linearGradient>
  </defs>
  <g stroke="var(--line)" stroke-width="0.85">
    <line x1="160" y1="22" x2="420" y2="22"/>
    <line x1="160" y1="46" x2="420" y2="46"/>
    <line x1="160" y1="70" x2="420" y2="70"/>
    <line x1="220" y1="0" x2="220" y2="92"/>
    <line x1="286" y1="0" x2="286" y2="92"/>
    <line x1="352" y1="0" x2="352" y2="92"/>
  </g>
  <path d="M170 72 C210 68, 236 46, 286 44 C330 42, 358 24, 412 18" stroke="var(--acc)" stroke-width="1.35" opacity="0.78"/>
  <circle cx="286" cy="44" r="2.6" fill="var(--surface)" stroke="var(--acc)" stroke-width="1.4"/>
  <circle cx="352" cy="30" r="2.6" fill="var(--acc)"/>
  <rect width="420" height="92" fill="url(#dv-fade-s)"/>
</svg>`;
  }

  // Documents tab — Space-specific Swiss geometric drafting rhythms
  if (theme === 'claims') {
    // Logistics & Claims: Cartographic meridian arcs & bearing line with registration ticks
    return `
<svg class="hero-art" viewBox="0 0 420 92" fill="none" aria-hidden="true" preserveAspectRatio="xMaxYMid slice">
  <defs>
    <linearGradient id="dv-fade-cl" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="var(--surface)" stop-opacity="1"/>
      <stop offset="38%" stop-color="var(--surface)" stop-opacity="0.12"/>
      <stop offset="100%" stop-color="var(--surface)" stop-opacity="0"/>
    </linearGradient>
  </defs>
  <circle cx="378" cy="112" r="96" stroke="var(--line)" stroke-width="0.9"/>
  <circle cx="378" cy="112" r="68" stroke="var(--line)" stroke-width="0.9" stroke-dasharray="3 4"/>
  <circle cx="378" cy="112" r="40" stroke="var(--line-strong)" stroke-width="0.85" opacity="0.75"/>
  <line x1="210" y1="46" x2="420" y2="46" stroke="var(--line)" stroke-width="0.85"/>
  <line x1="312" y1="0" x2="312" y2="92" stroke="var(--line)" stroke-width="0.85"/>
  <path d="M234 74 Q312 18 394 34" stroke="var(--acc)" stroke-width="1.25" stroke-dasharray="4 3" opacity="0.75"/>
  <path d="M229 74H239M234 69V79" stroke="var(--acc)" stroke-width="1.1"/>
  <circle cx="394" cy="34" r="3" fill="var(--acc)"/>
  <rect width="420" height="92" fill="url(#dv-fade-cl)"/>
</svg>`;
  }

  if (theme === 'sales') {
    // Sales & Proposals: Golden-ratio architectural framing & ledger rulings
    return `
<svg class="hero-art" viewBox="0 0 420 92" fill="none" aria-hidden="true" preserveAspectRatio="xMaxYMid slice">
  <defs>
    <linearGradient id="dv-fade-sa" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="var(--surface)" stop-opacity="1"/>
      <stop offset="38%" stop-color="var(--surface)" stop-opacity="0.12"/>
      <stop offset="100%" stop-color="var(--surface)" stop-opacity="0"/>
    </linearGradient>
  </defs>
  <rect x="236" y="14" width="166" height="64" stroke="var(--line)" stroke-width="0.9"/>
  <line x1="338" y1="14" x2="338" y2="78" stroke="var(--line)" stroke-width="0.9"/>
  <line x1="338" y1="53" x2="402" y2="53" stroke="var(--line)" stroke-width="0.9"/>
  <line x1="363" y1="53" x2="363" y2="78" stroke="var(--line-strong)" stroke-width="0.9"/>
  <path d="M236 78 L338 14" stroke="var(--line-strong)" stroke-width="0.85" stroke-dasharray="3 4"/>
  <path d="M338 53 A25 25 0 0 1 363 28" stroke="var(--acc)" stroke-width="1.25" opacity="0.8"/>
  <circle cx="338" cy="14" r="2.5" fill="var(--acc)"/>
  <line x1="202" y1="78" x2="402" y2="78" stroke="var(--line)" stroke-width="0.9"/>
  <rect width="420" height="92" fill="url(#dv-fade-sa)"/>
</svg>`;
  }

  if (theme === 'hr') {
    // HR & Offers: Intersecting harmonic circles & balanced axis lines
    return `
<svg class="hero-art" viewBox="0 0 420 92" fill="none" aria-hidden="true" preserveAspectRatio="xMaxYMid slice">
  <defs>
    <linearGradient id="dv-fade-hr" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="var(--surface)" stop-opacity="1"/>
      <stop offset="38%" stop-color="var(--surface)" stop-opacity="0.12"/>
      <stop offset="100%" stop-color="var(--surface)" stop-opacity="0"/>
    </linearGradient>
  </defs>
  <line x1="190" y1="46" x2="420" y2="46" stroke="var(--line)" stroke-width="0.85"/>
  <circle cx="294" cy="46" r="32" stroke="var(--line-strong)" stroke-width="0.9"/>
  <circle cx="332" cy="46" r="32" stroke="var(--line)" stroke-width="0.9"/>
  <circle cx="370" cy="46" r="32" stroke="var(--acc)" stroke-width="1" stroke-dasharray="3 4" opacity="0.65"/>
  <circle cx="294" cy="46" r="2.4" fill="var(--line-strong)"/>
  <circle cx="332" cy="46" r="2.6" fill="var(--acc)"/>
  <circle cx="370" cy="46" r="2.4" fill="var(--line-strong)"/>
  <rect width="420" height="92" fill="url(#dv-fade-hr)"/>
</svg>`;
  }

  // Default: Swiss editorial baseline grid with diagonal construction line
  return `
<svg class="hero-art" viewBox="0 0 420 92" fill="none" aria-hidden="true" preserveAspectRatio="xMaxYMid slice">
  <defs>
    <pattern id="dv-grid" width="24" height="24" patternUnits="userSpaceOnUse">
      <path d="M 24 0 L 0 0 0 24" fill="none" stroke="var(--line)" stroke-width="0.75" opacity="0.65"/>
    </pattern>
    <linearGradient id="dv-fade-d" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="var(--surface)" stop-opacity="1"/>
      <stop offset="40%" stop-color="var(--surface)" stop-opacity="0.12"/>
      <stop offset="100%" stop-color="var(--surface)" stop-opacity="0"/>
    </linearGradient>
  </defs>
  <rect x="150" y="0" width="270" height="92" fill="url(#dv-grid)"/>
  <line x1="264" y1="92" x2="384" y2="0" stroke="var(--acc)" stroke-width="1.1" opacity="0.6"/>
  <path d="M331 36H341M336 31V41" stroke="var(--acc)" stroke-width="1.2"/>
  <rect width="420" height="92" fill="url(#dv-fade-d)"/>
</svg>`;
}

// Quiet editorial registration crop-mark in top-right of the document sheet (never collides with title)
export function detailCornerSvg(theme: SpaceTheme = 'default'): string {
  const accent =
    theme === 'claims'
      ? '<circle cx="14" cy="14" r="2" fill="var(--acc)" opacity="0.7"/>'
      : theme === 'sales'
        ? '<rect x="12" y="12" width="4" height="4" transform="rotate(45 14 14)" fill="var(--acc)" opacity="0.7"/>'
        : theme === 'hr'
          ? '<circle cx="14" cy="14" r="3" stroke="var(--acc)" stroke-width="1.1" opacity="0.7"/>'
          : '<line x1="11" y1="14" x2="17" y2="14" stroke="var(--acc)" stroke-width="1.1" opacity="0.7"/>';

  return `
<svg class="sheet-corner" viewBox="0 0 28 28" width="26" height="26" fill="none" aria-hidden="true">
  <path d="M6 2H26V22" stroke="var(--line-strong)" stroke-width="1"/>
  ${accent}
</svg>`;
}

export const EMPTY_SEARCH_SVG = `
<svg class="empty-art" viewBox="0 0 72 56" width="68" height="52" fill="none" aria-hidden="true">
  <circle cx="32" cy="26" r="14" stroke="var(--line-strong)" stroke-width="1.4"/>
  <line x1="42" y1="36" x2="54" y2="48" stroke="var(--acc)" stroke-width="1.8" stroke-linecap="round"/>
  <line x1="27" y1="26" x2="37" y2="26" stroke="var(--mute)" stroke-width="1.3" stroke-linecap="round"/>
</svg>`;

export const EMPTY_DOC_SVG = `
<svg class="empty-art" viewBox="0 0 72 56" width="68" height="52" fill="none" aria-hidden="true">
  <rect x="18" y="6" width="36" height="44" rx="4" stroke="var(--line-strong)" stroke-width="1.3" stroke-dasharray="3 3"/>
  <line x1="26" y1="20" x2="46" y2="20" stroke="var(--line-strong)" stroke-width="1.5" stroke-linecap="round"/>
  <line x1="26" y1="28" x2="42" y2="28" stroke="var(--line)" stroke-width="1.5" stroke-linecap="round"/>
  <circle cx="26" cy="38" r="2.2" fill="var(--acc)"/>
</svg>`;

const svg = (paths: string, size = 16): string =>
  `<svg class="ico" viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;

export const ICONS = {
  docs: svg('<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="13" y2="17"/>'),
  build: svg('<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>'),
  stats: svg('<line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/>'),
  search: svg('<circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>', 15),
  sun: svg('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>'),
  moon: svg('<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>'),
  plus: svg('<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>', 15),
  bookmark: svg('<path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/>', 14),
  copy: svg('<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>', 15),
  word: svg('<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><path d="M8 13l1.5 5 1.5-4 1.5 4L14 13"/>', 15),
  edit: svg('<path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4Z"/>', 15),
  trash: svg('<polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>', 15),
  history: svg('<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l3 2"/>', 15),
  restore: svg('<polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/>', 14),
  snippet: svg('<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>', 14),
  shield: svg('<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>', 14),
  scales: svg('<path d="M12 3v18"/><path d="M5 7h14"/><path d="M5 7l-2 6h4l-2-6zM19 7l-2 6h4l-2-6z"/><path d="M8 21h8"/>', 15),
  briefcase: svg('<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2"/>', 15),
  users: svg('<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>', 15),
  folder: svg('<path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>', 15),
  flow: svg('<line x1="4" y1="6" x2="20" y2="6"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="18" x2="14" y2="18"/>', 14),
  pages: svg('<rect x="5" y="3" width="14" height="8" rx="1.5"/><rect x="5" y="13" width="14" height="8" rx="1.5"/>', 14),
  arrowUp: svg('<polyline points="18 15 12 9 6 15"/>', 14),
  arrowDown: svg('<polyline points="6 9 12 15 18 9"/>', 14),
  list: svg('<line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><circle cx="4" cy="6" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="4" cy="18" r="1"/>', 14),
  upload: svg('<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>', 15),
  paperclip: svg('<path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"/>', 14),
  printer: svg('<polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>', 15),
  download: svg('<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>', 14),
};

export function spaceIconSvg(spaceId: string, nameHint = ''): string {
  const theme = resolveSpaceTheme(spaceId, nameHint);
  if (theme === 'claims') return ICONS.scales;
  if (theme === 'sales') return ICONS.briefcase;
  if (theme === 'hr') return ICONS.users;
  return ICONS.folder;
}

export function donutChartSvg(win: number, lose: number, wait: number, pctLabel: string): string {
  const total = win + lose + wait;
  const r = 42;
  const circ = 2 * Math.PI * r;
  if (!total) {
    return `<svg class="donut" viewBox="0 0 110 110" width="106" height="106" aria-hidden="true">
      <circle cx="55" cy="55" r="${r}" fill="none" stroke="var(--line)" stroke-width="10"/>
      <text x="55" y="59" text-anchor="middle" fill="var(--mute)" font-size="16" font-weight="600">—</text>
    </svg>`;
  }
  const wLen = (win / total) * circ;
  const lLen = (lose / total) * circ;
  const pLen = (wait / total) * circ;
  return `<svg class="donut" viewBox="0 0 110 110" width="106" height="106" aria-hidden="true">
    <circle cx="55" cy="55" r="${r}" fill="none" stroke="var(--line)" stroke-width="10"/>
    <g transform="rotate(-90 55 55)">
      <circle cx="55" cy="55" r="${r}" fill="none" stroke="var(--win)" stroke-width="10" stroke-dasharray="${wLen} ${circ}" stroke-dashoffset="0"/>
      <circle cx="55" cy="55" r="${r}" fill="none" stroke="var(--lose)" stroke-width="10" stroke-dasharray="${lLen} ${circ}" stroke-dashoffset="${-wLen}"/>
      <circle cx="55" cy="55" r="${r}" fill="none" stroke="var(--wait)" stroke-width="10" stroke-dasharray="${pLen} ${circ}" stroke-dashoffset="${-(wLen + lLen)}"/>
    </g>
    <text x="55" y="59" text-anchor="middle" fill="var(--ink)" font-size="18" font-weight="700">${pctLabel}</text>
  </svg>`;
}

export function monthlyTrendSvg(buckets: Array<{ label: string; total: number; win: number }>): string {
  if (!buckets.length) return '';
  const w = 520;
  const h = 132;
  const padX = 28;
  const padTop = 16;
  const padBot = 26;
  const maxVal = Math.max(1, ...buckets.map((b) => b.total));
  const chartH = h - padTop - padBot;
  const stepX = buckets.length > 1 ? (w - padX * 2) / (buckets.length - 1) : 0;

  const pts = buckets.map((b, i) => {
    const x = buckets.length === 1 ? w / 2 : padX + i * stepX;
    const yTot = padTop + chartH - (b.total / maxVal) * chartH;
    const yWin = padTop + chartH - (b.win / maxVal) * chartH;
    return { ...b, x, yTot, yWin };
  });

  const barW = Math.min(26, Math.max(12, (w - padX * 2) / Math.max(4, buckets.length * 2.2)));
  const bars = pts
    .map(
      (p) => `
      <rect x="${(p.x - barW / 2).toFixed(1)}" y="${p.yTot.toFixed(1)}" width="${barW.toFixed(1)}" height="${(padTop + chartH - p.yTot).toFixed(1)}" rx="3" fill="var(--pan)" stroke="var(--line-strong)" stroke-width="1"/>
      <rect x="${(p.x - barW / 2).toFixed(1)}" y="${p.yWin.toFixed(1)}" width="${barW.toFixed(1)}" height="${(padTop + chartH - p.yWin).toFixed(1)}" rx="3" fill="var(--win-soft)" stroke="var(--win)" stroke-width="1"/>
      <text x="${p.x.toFixed(1)}" y="${h - 7}" text-anchor="middle" fill="var(--mute)" font-family="ui-monospace, monospace" font-size="10.5">${p.label}</text>
    `,
    )
    .join('');

  const linePath = pts.length > 1 ? `M ${pts.map((p) => `${p.x.toFixed(1)} ${p.yTot.toFixed(1)}`).join(' L ')}` : '';
  const dots = pts
    .map((p) => `<circle cx="${p.x.toFixed(1)}" cy="${p.yTot.toFixed(1)}" r="3" fill="var(--surface)" stroke="var(--acc)" stroke-width="1.8"/>`)
    .join('');

  return `<svg class="trend-svg" viewBox="0 0 ${w} ${h}" width="100%" height="${h}" aria-hidden="true">
    <line x1="${padX}" y1="${padTop}" x2="${w - padX}" y2="${padTop}" stroke="var(--line)" stroke-dasharray="3 4"/>
    <line x1="${padX}" y1="${padTop + chartH / 2}" x2="${w - padX}" y2="${padTop + chartH / 2}" stroke="var(--line)" stroke-dasharray="3 4"/>
    <line x1="${padX}" y1="${padTop + chartH}" x2="${w - padX}" y2="${padTop + chartH}" stroke="var(--line)"/>
    ${bars}
    ${linePath ? `<path d="${linePath}" fill="none" stroke="var(--acc)" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>` : ''}
    ${dots}
  </svg>`;
}
