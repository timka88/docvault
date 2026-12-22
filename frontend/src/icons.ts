// Bespoke SVG vector graphics & UI icons for DocVault (adapts to Light & Dark via CSS variables)

export type SpaceTheme = 'claims' | 'sales' | 'hr' | 'default';

export function resolveSpaceTheme(spaceId: string, nameHint = ''): SpaceTheme {
  const hay = `${spaceId} ${nameHint}`.toLowerCase();
  if (/claim|custom|logist|претенз|логист|тамож|груз|доставк|перевоз/.test(hay)) return 'claims';
  if (/sale|proposal|contract|deal|кп|продаж|сделк|договор|коммерч|бизнес/.test(hay)) return 'sales';
  if (/\bhr\b|offer|recruit|hiring|кадр|оффер|найм|персонал|сотрудн/.test(hay)) return 'hr';
  return 'default';
}

export const LOGO_SVG = `
<svg class="dv-logo" viewBox="0 0 36 36" width="32" height="32" fill="none" aria-hidden="true">
  <rect x="2" y="2" width="32" height="32" rx="9" fill="var(--logo-bg)" stroke="var(--logo-stroke)" stroke-width="1.2"/>
  <path d="M11 10.5C11 9.67 11.67 9 12.5 9H21L26 14V25.5C26 26.33 25.33 27 24.5 27H12.5C11.67 27 11 26.33 11 25.5V10.5Z" stroke="var(--logo-ink)" stroke-width="1.6" stroke-linejoin="round"/>
  <path d="M20.5 9V14.5H26" stroke="var(--logo-ink)" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M14.5 18.5H22.5M14.5 22H19.5" stroke="var(--logo-ink)" stroke-width="1.5" stroke-linecap="round" opacity="0.72"/>
  <circle cx="15" cy="14" r="2" fill="var(--acc)"/>
</svg>`;

// Unique Hero Vector Art per Section (Documents / Builder / Analytics) AND per Space (Logistics & Claims / Sales / HR / Custom)
export function heroArtSvg(tab: 'docs' | 'build' | 'stats', theme: SpaceTheme = 'default'): string {
  if (tab === 'build') {
    // Architectural Blueprint & Variable Substitution Motif
    return `
<svg class="hero-art" viewBox="0 0 460 124" fill="none" aria-hidden="true" preserveAspectRatio="xMaxYMid slice">
  <defs>
    <pattern id="dv-dots" width="16" height="16" patternUnits="userSpaceOnUse">
      <circle cx="2" cy="2" r="1" fill="var(--line-strong)" opacity="0.55"/>
    </pattern>
    <linearGradient id="dv-fade-b" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="var(--surface)" stop-opacity="1"/>
      <stop offset="40%" stop-color="var(--surface)" stop-opacity="0.12"/>
      <stop offset="100%" stop-color="var(--surface)" stop-opacity="0"/>
    </linearGradient>
  </defs>
  <rect width="460" height="124" fill="url(#dv-dots)"/>
  <rect x="206" y="24" width="74" height="26" rx="7" fill="var(--pan)" stroke="var(--acc)" stroke-width="1.3" stroke-dasharray="4 3"/>
  <text x="243" y="41" text-anchor="middle" fill="var(--acc)" font-family="ui-monospace, monospace" font-size="11" font-weight="600">{field}</text>
  <path d="M280 37 C304 37, 304 62, 328 62" stroke="var(--acc)" stroke-width="1.5" stroke-dasharray="3 3"/>
  <circle cx="328" cy="62" r="3.5" fill="var(--acc)"/>
  <rect x="218" y="68" width="84" height="32" rx="8" fill="var(--surface)" stroke="var(--line-strong)" stroke-width="1.2"/>
  <rect x="228" y="77" width="14" height="14" rx="4" fill="var(--acc)"/>
  <path d="M231.5 84L234 86.5L238.5 81.5" stroke="var(--acc-ink)" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
  <line x1="250" y1="81" x2="290" y2="81" stroke="var(--ink)" stroke-width="1.8" stroke-linecap="round" opacity="0.4"/>
  <line x1="250" y1="89" x2="278" y2="89" stroke="var(--mute)" stroke-width="1.4" stroke-linecap="round" opacity="0.35"/>
  <rect x="336" y="16" width="102" height="98" rx="10" fill="var(--surface)" stroke="var(--line-strong)" stroke-width="1.3"/>
  <line x1="352" y1="36" x2="414" y2="36" stroke="var(--ink)" stroke-width="2" stroke-linecap="round" opacity="0.28"/>
  <rect x="352" y="48" width="54" height="13" rx="4" fill="var(--acc-soft)" stroke="var(--acc)" stroke-width="1"/>
  <line x1="352" y1="72" x2="422" y2="72" stroke="var(--mute)" stroke-width="1.5" stroke-linecap="round" opacity="0.35"/>
  <line x1="352" y1="84" x2="404" y2="84" stroke="var(--mute)" stroke-width="1.5" stroke-linecap="round" opacity="0.28"/>
  <rect x="352" y="94" width="38" height="10" rx="3" fill="var(--win-soft)"/>
  <rect width="460" height="124" fill="url(#dv-fade-b)"/>
</svg>`;
  }

  if (tab === 'stats') {
    // Editorial Data Telemetry & Trend Curve Motif
    return `
<svg class="hero-art" viewBox="0 0 460 124" fill="none" aria-hidden="true" preserveAspectRatio="xMaxYMid slice">
  <defs>
    <linearGradient id="dv-area" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="var(--acc)" stop-opacity="0.24"/>
      <stop offset="100%" stop-color="var(--acc)" stop-opacity="0.01"/>
    </linearGradient>
    <linearGradient id="dv-fade-s" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="var(--surface)" stop-opacity="1"/>
      <stop offset="38%" stop-color="var(--surface)" stop-opacity="0.1"/>
      <stop offset="100%" stop-color="var(--surface)" stop-opacity="0"/>
    </linearGradient>
  </defs>
  <line x1="180" y1="28" x2="450" y2="28" stroke="var(--line)" stroke-width="1" stroke-dasharray="3 4"/>
  <line x1="180" y1="62" x2="450" y2="62" stroke="var(--line)" stroke-width="1" stroke-dasharray="3 4"/>
  <line x1="180" y1="96" x2="450" y2="96" stroke="var(--line)" stroke-width="1"/>
  <rect x="218" y="68" width="16" height="28" rx="4" fill="var(--pan)" stroke="var(--line)" stroke-width="1"/>
  <rect x="256" y="54" width="16" height="42" rx="4" fill="var(--pan)" stroke="var(--line)" stroke-width="1"/>
  <rect x="294" y="62" width="16" height="34" rx="4" fill="var(--pan)" stroke="var(--line)" stroke-width="1"/>
  <rect x="332" y="40" width="16" height="56" rx="4" fill="var(--acc-soft)" stroke="var(--acc)" stroke-width="1"/>
  <rect x="370" y="30" width="16" height="66" rx="4" fill="var(--win-soft)" stroke="var(--win)" stroke-width="1"/>
  <rect x="408" y="22" width="16" height="74" rx="4" fill="var(--acc-soft)" stroke="var(--acc)" stroke-width="1"/>
  <path d="M196 86 C224 78, 240 52, 264 56 C288 60, 312 42, 340 38 C368 34, 388 22, 426 18 L426 96 L196 96 Z" fill="url(#dv-area)"/>
  <path d="M196 86 C224 78, 240 52, 264 56 C288 60, 312 42, 340 38 C368 34, 388 22, 426 18" stroke="var(--acc)" stroke-width="2" stroke-linecap="round"/>
  <circle cx="264" cy="56" r="3.5" fill="var(--surface)" stroke="var(--acc)" stroke-width="2"/>
  <circle cx="340" cy="38" r="3.5" fill="var(--surface)" stroke="var(--acc)" stroke-width="2"/>
  <circle cx="426" cy="18" r="4.5" fill="var(--acc)"/>
  <rect width="460" height="124" fill="url(#dv-fade-s)"/>
</svg>`;
  }

  // Space-specific Hero Illustrations on Documents tab
  if (theme === 'claims') {
    // Logistics & Claims: Shipping container + Route arc A->B + Customs seal stamp
    return `
<svg class="hero-art" viewBox="0 0 460 124" fill="none" aria-hidden="true" preserveAspectRatio="xMaxYMid slice">
  <defs>
    <pattern id="dv-log-grid" width="20" height="20" patternUnits="userSpaceOnUse">
      <path d="M 20 0 L 0 0 0 20" fill="none" stroke="var(--line)" stroke-width="0.7" opacity="0.5"/>
    </pattern>
    <linearGradient id="dv-fade-cl" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="var(--surface)" stop-opacity="1"/>
      <stop offset="40%" stop-color="var(--surface)" stop-opacity="0.1"/>
      <stop offset="100%" stop-color="var(--surface)" stop-opacity="0"/>
    </linearGradient>
  </defs>
  <rect width="460" height="124" fill="url(#dv-log-grid)"/>
  <!-- Route curve from port A to hub B -->
  <path d="M204 92 C244 26, 312 24, 356 68" stroke="var(--acc)" stroke-width="1.6" stroke-dasharray="4 4"/>
  <circle cx="204" cy="92" r="5" fill="var(--surface)" stroke="var(--acc)" stroke-width="2"/>
  <circle cx="278" cy="40" r="3.5" fill="var(--acc)"/>
  <circle cx="356" cy="68" r="5.5" fill="var(--acc)"/>
  <!-- Isometric shipping container -->
  <g transform="translate(230, 56)">
    <rect x="0" y="10" width="84" height="44" rx="5" fill="var(--surface)" stroke="var(--line-strong)" stroke-width="1.4"/>
    <line x1="16" y1="18" x2="16" y2="46" stroke="var(--line-strong)" stroke-width="1.4" opacity="0.75"/>
    <line x1="30" y1="18" x2="30" y2="46" stroke="var(--line-strong)" stroke-width="1.4" opacity="0.75"/>
    <line x1="44" y1="18" x2="44" y2="46" stroke="var(--line-strong)" stroke-width="1.4" opacity="0.75"/>
    <line x1="58" y1="18" x2="58" y2="46" stroke="var(--line-strong)" stroke-width="1.4" opacity="0.75"/>
    <line x1="72" y1="18" x2="72" y2="46" stroke="var(--line-strong)" stroke-width="1.4" opacity="0.75"/>
    <rect x="12" y="0" width="60" height="10" rx="3" fill="var(--acc-soft)" stroke="var(--acc)" stroke-width="1"/>
  </g>
  <!-- Customs / Legal seal stamp on the right -->
  <g transform="translate(392, 62)">
    <circle cx="0" cy="0" r="34" fill="var(--surface)" stroke="var(--line-strong)" stroke-width="1.3"/>
    <circle cx="0" cy="0" r="26" stroke="var(--acc)" stroke-width="1.2" stroke-dasharray="3 3"/>
    <path d="M-12 4H12M0 -12V10M-10 -6H10M-10 -6L-14 2H-6L-10 -6ZM10 -6L6 2H14L10 -6Z" stroke="var(--acc)" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>
  </g>
  <rect width="460" height="124" fill="url(#dv-fade-cl)"/>
</svg>`;
  }

  if (theme === 'sales') {
    // Sales & Proposals: Proposal folio + Deal growth bars + Signature flourish
    return `
<svg class="hero-art" viewBox="0 0 460 124" fill="none" aria-hidden="true" preserveAspectRatio="xMaxYMid slice">
  <defs>
    <pattern id="dv-sales-diag" width="18" height="18" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
      <line x1="0" y1="0" x2="0" y2="18" stroke="var(--line)" stroke-width="0.8" opacity="0.5"/>
    </pattern>
    <linearGradient id="dv-fade-sa" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="var(--surface)" stop-opacity="1"/>
      <stop offset="40%" stop-color="var(--surface)" stop-opacity="0.1"/>
      <stop offset="100%" stop-color="var(--surface)" stop-opacity="0"/>
    </linearGradient>
  </defs>
  <rect width="460" height="124" fill="url(#dv-sales-diag)"/>
  <!-- Commercial growth card -->
  <rect x="216" y="46" width="92" height="62" rx="10" fill="var(--pan)" stroke="var(--line-strong)" stroke-width="1.2"/>
  <rect x="230" y="78" width="12" height="18" rx="3" fill="var(--line-strong)" opacity="0.7"/>
  <rect x="248" y="68" width="12" height="28" rx="3" fill="var(--acc-soft)" stroke="var(--acc)" stroke-width="1"/>
  <rect x="266" y="60" width="12" height="36" rx="3" fill="var(--acc-soft)" stroke="var(--acc)" stroke-width="1"/>
  <rect x="284" y="54" width="12" height="42" rx="3" fill="var(--win-soft)" stroke="var(--win)" stroke-width="1"/>
  <!-- Proposal sheet with signature flourish -->
  <rect x="322" y="14" width="114" height="100" rx="10" fill="var(--surface)" stroke="var(--line-strong)" stroke-width="1.3"/>
  <rect x="338" y="28" width="44" height="12" rx="4" fill="var(--acc-soft)" stroke="var(--acc)" stroke-width="1"/>
  <circle cx="414" cy="34" r="7" fill="var(--win-soft)" stroke="var(--win)" stroke-width="1.3"/>
  <path d="M411 34L413.2 36.2L417.5 31.8" stroke="var(--win)" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
  <line x1="338" y1="54" x2="418" y2="54" stroke="var(--ink)" stroke-width="1.8" stroke-linecap="round" opacity="0.28"/>
  <line x1="338" y1="66" x2="402" y2="66" stroke="var(--mute)" stroke-width="1.4" stroke-linecap="round" opacity="0.35"/>
  <!-- Calligraphic signature stroke -->
  <path d="M340 94 C350 82, 358 100, 368 88 C378 78, 386 96, 404 86 C410 83, 415 86, 420 84" stroke="var(--acc)" stroke-width="1.8" stroke-linecap="round" fill="none"/>
  <line x1="338" y1="100" x2="420" y2="100" stroke="var(--line-strong)" stroke-width="1" stroke-dasharray="2 3"/>
  <rect width="460" height="124" fill="url(#dv-fade-sa)"/>
</svg>`;
  }

  if (theme === 'hr') {
    // HR & Offers: Candidate profile card + Connected org/team nodes + Verified offer seal
    return `
<svg class="hero-art" viewBox="0 0 460 124" fill="none" aria-hidden="true" preserveAspectRatio="xMaxYMid slice">
  <defs>
    <pattern id="dv-hr-dots" width="18" height="18" patternUnits="userSpaceOnUse">
      <circle cx="3" cy="3" r="1.1" fill="var(--line-strong)" opacity="0.5"/>
    </pattern>
    <linearGradient id="dv-fade-hr" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="var(--surface)" stop-opacity="1"/>
      <stop offset="40%" stop-color="var(--surface)" stop-opacity="0.1"/>
      <stop offset="100%" stop-color="var(--surface)" stop-opacity="0"/>
    </linearGradient>
  </defs>
  <rect width="460" height="124" fill="url(#dv-hr-dots)"/>
  <!-- Org / team connection arcs -->
  <path d="M236 62 C264 36, 294 36, 322 50" stroke="var(--acc)" stroke-width="1.4" stroke-dasharray="3 3"/>
  <path d="M236 62 C264 88, 294 88, 322 76" stroke="var(--line-strong)" stroke-width="1.3"/>
  <!-- Left team nodes -->
  <circle cx="236" cy="62" r="16" fill="var(--surface)" stroke="var(--acc)" stroke-width="1.4"/>
  <circle cx="236" cy="57" r="4.5" stroke="var(--acc)" stroke-width="1.5"/>
  <path d="M227.5 70 C229 65, 243 65, 244.5 70" stroke="var(--acc)" stroke-width="1.5" stroke-linecap="round"/>
  <circle cx="278" cy="34" r="9" fill="var(--pan)" stroke="var(--line-strong)" stroke-width="1.2"/>
  <circle cx="278" cy="92" r="9" fill="var(--pan)" stroke="var(--line-strong)" stroke-width="1.2"/>
  <!-- Offer card on the right -->
  <rect x="322" y="16" width="114" height="94" rx="11" fill="var(--surface)" stroke="var(--line-strong)" stroke-width="1.3"/>
  <circle cx="348" cy="42" r="12" fill="var(--acc-soft)" stroke="var(--acc)" stroke-width="1.2"/>
  <circle cx="348" cy="38.5" r="3.5" fill="var(--acc)"/>
  <path d="M341 49 C342.5 45, 353.5 45, 355 49" stroke="var(--acc)" stroke-width="1.4" stroke-linecap="round"/>
  <line x1="368" y1="36" x2="420" y2="36" stroke="var(--ink)" stroke-width="2" stroke-linecap="round" opacity="0.32"/>
  <line x1="368" y1="46" x2="404" y2="46" stroke="var(--mute)" stroke-width="1.4" stroke-linecap="round" opacity="0.35"/>
  <rect x="336" y="66" width="46" height="12" rx="4" fill="var(--pan)" stroke="var(--line-strong)" stroke-width="1"/>
  <rect x="388" y="66" width="32" height="12" rx="4" fill="var(--win-soft)" stroke="var(--win)" stroke-width="1"/>
  <line x1="336" y1="90" x2="412" y2="90" stroke="var(--mute)" stroke-width="1.4" stroke-linecap="round" opacity="0.28"/>
  <rect width="460" height="124" fill="url(#dv-fade-hr)"/>
</svg>`;
  }

  // Default: Universal Documents Archive & Editorial Folio Motif
  return `
<svg class="hero-art" viewBox="0 0 460 124" fill="none" aria-hidden="true" preserveAspectRatio="xMaxYMid slice">
  <defs>
    <pattern id="dv-grid" width="24" height="24" patternUnits="userSpaceOnUse">
      <path d="M 24 0 L 0 0 0 24" fill="none" stroke="var(--line)" stroke-width="0.75" opacity="0.55"/>
    </pattern>
    <linearGradient id="dv-fade-d" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="var(--surface)" stop-opacity="1"/>
      <stop offset="44%" stop-color="var(--surface)" stop-opacity="0.12"/>
      <stop offset="100%" stop-color="var(--surface)" stop-opacity="0"/>
    </linearGradient>
  </defs>
  <rect width="460" height="124" fill="url(#dv-grid)"/>
  <g opacity="0.92">
    <rect x="266" y="20" width="96" height="110" rx="10" transform="rotate(-7 266 20)" fill="var(--pan)" stroke="var(--line)" stroke-width="1.2"/>
    <rect x="304" y="14" width="106" height="114" rx="10" transform="rotate(3 304 14)" fill="var(--surface)" stroke="var(--line-strong)" stroke-width="1.2"/>
    <line x1="320" y1="38" x2="378" y2="41" stroke="var(--ink)" stroke-width="2" stroke-linecap="round" opacity="0.25"/>
    <line x1="319" y1="52" x2="392" y2="56" stroke="var(--mute)" stroke-width="1.4" stroke-linecap="round" opacity="0.32"/>
    <line x1="318" y1="64" x2="384" y2="67" stroke="var(--mute)" stroke-width="1.4" stroke-linecap="round" opacity="0.26"/>
    <rect x="317" y="76" width="48" height="14" rx="4" transform="rotate(3 317 76)" fill="var(--acc-soft)" stroke="var(--acc)" stroke-width="1"/>
    <circle cx="390" cy="34" r="5" fill="var(--acc)" opacity="0.88"/>
    <circle cx="242" cy="84" r="28" stroke="var(--acc)" stroke-width="1" stroke-dasharray="3 4" opacity="0.45"/>
    <circle cx="242" cy="84" r="4" fill="var(--acc)" opacity="0.65"/>
  </g>
  <rect width="460" height="124" fill="url(#dv-fade-d)"/>
</svg>`;
}

// Per-space corner watermark inside the document detail card
export function detailCornerSvg(theme: SpaceTheme = 'default'): string {
  if (theme === 'claims') {
    // Logistics compass / customs seal watermark
    return `
<svg class="sheet-corner" viewBox="0 0 88 88" width="84" height="84" fill="none" aria-hidden="true">
  <circle cx="60" cy="28" r="20" stroke="var(--acc)" stroke-width="1.1" stroke-dasharray="3 3" opacity="0.5"/>
  <circle cx="60" cy="28" r="12" stroke="var(--line-strong)" stroke-width="1" opacity="0.65"/>
  <path d="M60 12V18M60 38V44M44 28H50M70 28H76" stroke="var(--acc)" stroke-width="1.2" stroke-linecap="round" opacity="0.6"/>
  <path d="M22 14 C34 14, 38 28, 48 28" stroke="var(--line-strong)" stroke-width="1.1" stroke-dasharray="2 3"/>
  <circle cx="60" cy="28" r="2.6" fill="var(--acc)" opacity="0.8"/>
</svg>`;
  }
  if (theme === 'sales') {
    // Sales rising bars & diamond crest watermark
    return `
<svg class="sheet-corner" viewBox="0 0 88 88" width="84" height="84" fill="none" aria-hidden="true">
  <path d="M60 10L74 24L60 38L46 24Z" stroke="var(--acc)" stroke-width="1.1" opacity="0.48"/>
  <rect x="44" y="46" width="6" height="12" rx="1.5" fill="var(--line-strong)" opacity="0.5"/>
  <rect x="54" y="40" width="6" height="18" rx="1.5" fill="var(--acc-soft)" stroke="var(--acc)" stroke-width="0.9"/>
  <rect x="64" y="34" width="6" height="24" rx="1.5" fill="var(--acc)" opacity="0.55"/>
  <path d="M22 20 C28 14, 34 24, 42 18" stroke="var(--acc)" stroke-width="1.2" stroke-linecap="round" opacity="0.55"/>
</svg>`;
  }
  if (theme === 'hr') {
    // HR org-nodes & verification arc watermark
    return `
<svg class="sheet-corner" viewBox="0 0 88 88" width="84" height="84" fill="none" aria-hidden="true">
  <path d="M36 22 C44 12, 56 12, 64 22" stroke="var(--acc)" stroke-width="1.1" stroke-dasharray="3 3" opacity="0.55"/>
  <path d="M36 22 C44 36, 56 36, 64 22" stroke="var(--line-strong)" stroke-width="1" opacity="0.6"/>
  <circle cx="64" cy="22" r="8" stroke="var(--acc)" stroke-width="1.2" opacity="0.6"/>
  <circle cx="64" cy="22" r="2.5" fill="var(--acc)" opacity="0.75"/>
  <circle cx="36" cy="22" r="4.5" stroke="var(--line-strong)" stroke-width="1.1" opacity="0.65"/>
  <circle cx="52" cy="40" r="4" stroke="var(--acc)" stroke-width="1" opacity="0.5"/>
</svg>`;
  }
  return `
<svg class="sheet-corner" viewBox="0 0 88 88" width="84" height="84" fill="none" aria-hidden="true">
  <path d="M88 0L88 88" stroke="var(--line)" stroke-width="1"/>
  <circle cx="62" cy="26" r="18" stroke="var(--acc)" stroke-width="1" stroke-dasharray="3 3" opacity="0.45"/>
  <circle cx="62" cy="26" r="10" stroke="var(--line-strong)" stroke-width="1" opacity="0.6"/>
  <circle cx="62" cy="26" r="2.5" fill="var(--acc)" opacity="0.75"/>
  <path d="M24 12H42M30 20H42" stroke="var(--line-strong)" stroke-width="1.2" stroke-linecap="round" opacity="0.55"/>
</svg>`;
}

export const BUILDER_HEADER_SVG = `
<svg class="build-ornament" viewBox="0 0 360 18" fill="none" aria-hidden="true" preserveAspectRatio="none">
  <line x1="0" y1="9" x2="360" y2="9" stroke="var(--line)" stroke-width="1" stroke-dasharray="4 4"/>
  <circle cx="12" cy="9" r="3" fill="var(--acc)"/>
  <rect x="44" y="5" width="28" height="8" rx="4" fill="var(--acc-soft)" stroke="var(--acc)" stroke-width="1"/>
  <circle cx="348" cy="9" r="3" stroke="var(--acc)" stroke-width="1.4" fill="var(--surface)"/>
</svg>`;

export const EMPTY_SEARCH_SVG = `
<svg class="empty-art" viewBox="0 0 180 124" width="160" height="110" fill="none" aria-hidden="true">
  <rect x="34" y="20" width="76" height="88" rx="10" fill="var(--pan)" stroke="var(--line)" stroke-width="1.4"/>
  <rect x="52" y="12" width="76" height="88" rx="10" fill="var(--surface)" stroke="var(--line)" stroke-width="1.4"/>
  <line x1="68" y1="34" x2="112" y2="34" stroke="var(--line)" stroke-width="3" stroke-linecap="round"/>
  <line x1="68" y1="48" x2="104" y2="48" stroke="var(--line)" stroke-width="2.5" stroke-linecap="round"/>
  <line x1="68" y1="60" x2="96" y2="60" stroke="var(--line)" stroke-width="2.5" stroke-linecap="round"/>
  <circle cx="118" cy="76" r="22" fill="var(--surface)" stroke="var(--acc)" stroke-width="2"/>
  <path d="M134 92L147 105" stroke="var(--acc)" stroke-width="2.6" stroke-linecap="round"/>
  <path d="M112 76H124" stroke="var(--mute)" stroke-width="2" stroke-linecap="round"/>
</svg>`;

export const EMPTY_DOC_SVG = `
<svg class="empty-art" viewBox="0 0 180 124" width="160" height="110" fill="none" aria-hidden="true">
  <rect x="46" y="14" width="88" height="96" rx="12" fill="var(--pan)" stroke="var(--line)" stroke-width="1.4" stroke-dasharray="4 4"/>
  <rect x="56" y="24" width="68" height="76" rx="8" fill="var(--surface)" stroke="var(--line)" stroke-width="1.2"/>
  <circle cx="72" cy="40" r="5" fill="var(--acc-soft)" stroke="var(--acc)" stroke-width="1.3"/>
  <line x1="84" y1="40" x2="110" y2="40" stroke="var(--line)" stroke-width="2.5" stroke-linecap="round"/>
  <line x1="68" y1="58" x2="112" y2="58" stroke="var(--line)" stroke-width="2" stroke-linecap="round"/>
  <line x1="68" y1="70" x2="104" y2="70" stroke="var(--line)" stroke-width="2" stroke-linecap="round"/>
  <line x1="68" y1="82" x2="92" y2="82" stroke="var(--line)" stroke-width="2" stroke-linecap="round"/>
</svg>`;

const svg = (paths: string, size = 16): string =>
  `<svg class="ico" viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;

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
    return `<svg class="donut" viewBox="0 0 110 110" width="110" height="110" aria-hidden="true">
      <circle cx="55" cy="55" r="${r}" fill="none" stroke="var(--line)" stroke-width="11"/>
      <text x="55" y="59" text-anchor="middle" fill="var(--mute)" font-size="16" font-weight="600">—</text>
    </svg>`;
  }
  const wLen = (win / total) * circ;
  const lLen = (lose / total) * circ;
  const pLen = (wait / total) * circ;
  return `<svg class="donut" viewBox="0 0 110 110" width="110" height="110" aria-hidden="true">
    <circle cx="55" cy="55" r="${r}" fill="none" stroke="var(--line)" stroke-width="11"/>
    <g transform="rotate(-90 55 55)">
      <circle cx="55" cy="55" r="${r}" fill="none" stroke="var(--win)" stroke-width="11" stroke-dasharray="${wLen} ${circ}" stroke-dashoffset="0"/>
      <circle cx="55" cy="55" r="${r}" fill="none" stroke="var(--lose)" stroke-width="11" stroke-dasharray="${lLen} ${circ}" stroke-dashoffset="${-wLen}"/>
      <circle cx="55" cy="55" r="${r}" fill="none" stroke="var(--wait)" stroke-width="11" stroke-dasharray="${pLen} ${circ}" stroke-dashoffset="${-(wLen + lLen)}"/>
    </g>
    <text x="55" y="59" text-anchor="middle" fill="var(--ink)" font-size="18" font-weight="700">${pctLabel}</text>
  </svg>`;
}

export function monthlyTrendSvg(buckets: Array<{ label: string; total: number; win: number }>): string {
  if (!buckets.length) return '';
  const w = 520;
  const h = 136;
  const padX = 28;
  const padTop = 18;
  const padBot = 28;
  const maxVal = Math.max(1, ...buckets.map((b) => b.total));
  const chartH = h - padTop - padBot;
  const stepX = buckets.length > 1 ? (w - padX * 2) / (buckets.length - 1) : 0;

  const pts = buckets.map((b, i) => {
    const x = buckets.length === 1 ? w / 2 : padX + i * stepX;
    const yTot = padTop + chartH - (b.total / maxVal) * chartH;
    const yWin = padTop + chartH - (b.win / maxVal) * chartH;
    return { ...b, x, yTot, yWin };
  });

  const barW = Math.min(28, Math.max(12, (w - padX * 2) / Math.max(4, buckets.length * 2.2)));
  const bars = pts
    .map(
      (p) => `
      <rect x="${(p.x - barW / 2).toFixed(1)}" y="${p.yTot.toFixed(1)}" width="${barW.toFixed(1)}" height="${(padTop + chartH - p.yTot).toFixed(1)}" rx="4" fill="var(--pan)" stroke="var(--line-strong)" stroke-width="1"/>
      <rect x="${(p.x - barW / 2).toFixed(1)}" y="${p.yWin.toFixed(1)}" width="${barW.toFixed(1)}" height="${(padTop + chartH - p.yWin).toFixed(1)}" rx="4" fill="var(--win-soft)" stroke="var(--win)" stroke-width="1"/>
      <text x="${p.x.toFixed(1)}" y="${h - 8}" text-anchor="middle" fill="var(--mute)" font-family="ui-monospace, monospace" font-size="10.5">${p.label}</text>
    `,
    )
    .join('');

  const linePath = pts.length > 1 ? `M ${pts.map((p) => `${p.x.toFixed(1)} ${p.yTot.toFixed(1)}`).join(' L ')}` : '';
  const dots = pts
    .map((p) => `<circle cx="${p.x.toFixed(1)}" cy="${p.yTot.toFixed(1)}" r="3.5" fill="var(--surface)" stroke="var(--acc)" stroke-width="2"/>`)
    .join('');

  return `<svg class="trend-svg" viewBox="0 0 ${w} ${h}" width="100%" height="${h}" aria-hidden="true">
    <line x1="${padX}" y1="${padTop}" x2="${w - padX}" y2="${padTop}" stroke="var(--line)" stroke-dasharray="3 4"/>
    <line x1="${padX}" y1="${padTop + chartH / 2}" x2="${w - padX}" y2="${padTop + chartH / 2}" stroke="var(--line)" stroke-dasharray="3 4"/>
    <line x1="${padX}" y1="${padTop + chartH}" x2="${w - padX}" y2="${padTop + chartH}" stroke="var(--line)"/>
    ${bars}
    ${linePath ? `<path d="${linePath}" fill="none" stroke="var(--acc)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>` : ''}
    ${dots}
  </svg>`;
}
