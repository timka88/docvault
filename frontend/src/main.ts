import './styles.css';
import './phase2.css';
import { computeWordDiff } from './diff';
import { formatBytes, printStyledPdf } from './fileio';
import { getInitialLang, I18N } from './i18n';
import {
  detailCornerSvg,
  donutChartSvg,
  EMPTY_DOC_SVG,
  EMPTY_SEARCH_SVG,
  heroArtSvg,
  ICONS,
  LOGO_SVG,
  monthlyTrendSvg,
  resolveSpaceTheme,
  spaceIconSvg,
} from './icons';
import { createStorage, type StorageAdapter } from './storage/adapter';
import type { Attachment, DocumentItem, FieldDef, FilterState, HistoryEntry, Lang, SavedView, Snippet, Space, StatusCode } from './types';

interface AutoField {
  key: string;
  label: string;
  re: RegExp;
  orig: string;
  n: number;
  value: string;
}

interface CondBlock {
  idx: number;
  label: string;
  raw: string;
  body: string;
  enabled: boolean;
}

interface CustomRepl {
  find: string;
  value: string;
}

interface MarkInfo {
  mi: number;
  label: string;
  orig: string;
  val: string;
  done: boolean;
  before: string;
  after: string;
}

const PH = /\{([^{}\n]{1,60})\}/g;
const COND_RE = /\[\?([^:\]\n]{1,80}):\s*([\s\S]*?)\]/g;

let storage: StorageAdapter;
let lang: Lang = getInitialLang();
let spaces: Space[] = [];
let docs: DocumentItem[] = [];
let views: SavedView[] = [];
let snippets: Snippet[] = [];
let activeSpaceId = '';
let activeViewId = '';
let activeTab: 'docs' | 'build' | 'stats' = 'docs';
let selectedDocId: string | null = null;
let editingDocId: string | null = null;

const filters: FilterState = { q: '', num: '', status: '', fieldValues: {}, tags: [], from: '', to: '' };

let tCond: CondBlock[] = [];
let tf: AutoField[] = [];
let tc: CustomRepl[] = [];
let docView: 'flow' | 'pages' = (localStorage.getItem('dv-docview') as 'flow' | 'pages') || 'flow';
let curMark = -1;
let chListOpen = false;
let lastMarks: MarkInfo[] = [];

let histEntries: HistoryEntry[] = [];
let histSelectedHid = 0;

const T = () => I18N[lang];
const esc = (s: unknown): string =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] || c));
const normCode = (s: string): string => s.toLowerCase().replace(/[^0-9a-zа-яё]/g, '');
const reEsc = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const uid = (): string => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const fmtDate = (d: string): string => (d ? d.split('-').reverse().join('.') : '—');
const fmtStamp = (iso: string): string => {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString(lang === 'en' ? 'en-GB' : 'ru-RU', { dateStyle: 'short', timeStyle: 'short' });
};
const today = (): string => new Date().toISOString().slice(0, 10);

function currentSpace(): Space {
  return spaces.find((s) => s.id === activeSpaceId) || spaces[0];
}
function spaceName(sp: Space): string {
  return lang === 'en' ? sp.name_en : sp.name_ru;
}
function fieldLabel(f: FieldDef): string {
  return lang === 'en' ? f.label_en : f.label_ru;
}
function statusLabel(sp: Space, code: StatusCode): string {
  const s = sp.statuses;
  if (code === 'win') return lang === 'en' ? s.win_en : s.win_ru;
  if (code === 'lose') return lang === 'en' ? s.lose_en : s.lose_ru;
  return lang === 'en' ? s.wait_en : s.wait_ru;
}

let toastTimer: number | undefined;
function toast(msg: string): void {
  const el = document.getElementById('toast')!;
  el.textContent = msg;
  el.classList.add('on');
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => el.classList.remove('on'), 2200);
}

async function copyText(text: string, msg?: string): Promise<void> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      toast(msg || T().copied);
      return;
    }
  } catch {
    // fallback
  }
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.cssText = 'position:fixed;opacity:0';
  document.body.appendChild(ta);
  ta.select();
  document.execCommand('copy');
  ta.remove();
  toast(msg || T().copied);
}

function getFilteredDocs(): DocumentItem[] {
  const spDocs = docs.filter((d) => d.space_id === activeSpaceId);
  const q = filters.q.trim().toLowerCase();
  const num = normCode(filters.num);
  return spDocs
    .filter((d) => {
      if (filters.status && d.status !== filters.status) return false;
      if (filters.from && d.date < filters.from) return false;
      if (filters.to && d.date > filters.to) return false;
      for (const [k, v] of Object.entries(filters.fieldValues)) {
        if (v && String(d.fields[k] || '') !== v) return false;
      }
      if (filters.tags.length) {
        const docTags = Object.values(d.fields).flatMap((v) => (Array.isArray(v) ? v : []));
        if (!filters.tags.every((t) => docTags.includes(t))) return false;
      }
      if (num) {
        const hay = normCode(
          [d.title, ...Object.values(d.fields).map((v) => (Array.isArray(v) ? v.join(' ') : String(v || '')))].join(' '),
        );
        if (!hay.includes(num)) return false;
      }
      if (q) {
        const hay = [
          d.title,
          d.notes,
          d.body,
          ...Object.values(d.fields).map((v) => (Array.isArray(v) ? v.join(' ') : String(v || ''))),
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    })
    .sort((a, b) => (b.date || '').localeCompare(a.date || ''));
}

function mountShell(): void {
  const app = document.getElementById('app')!;
  app.innerHTML = `
    <header><div class="in">
      <div class="brand-wrap">
        ${LOGO_SVG}
        <h1 id="brand"></h1>
      </div>
      <nav>
        <a href="#docs" data-tab="docs" id="nav-docs"></a>
        <a href="#build" data-tab="build" id="nav-build"></a>
        <a href="#stats" data-tab="stats" id="nav-stats"></a>
      </nav>
      <div class="hdr-tools">
        <button type="button" class="cmd-pill" id="cmd-btn"></button>
        <button type="button" class="icon-btn" id="lang-btn"></button>
        <button type="button" class="icon-btn" id="theme-btn"></button>
        <button type="button" class="icon-btn" id="import-btn"></button>
        <button type="button" class="pri" id="add-doc"></button>
      </div>
    </div></header>

    <div class="shell">
      <aside class="sidebar">
        <div class="sb-sec">
          <div class="sb-head"><span id="sb-spaces-title"></span></div>
          <div id="sb-spaces"></div>
          <button type="button" class="sb-add" id="add-space"></button>
        </div>
        <div class="sb-sec">
          <div class="sb-head"><span id="sb-views-title"></span></div>
          <div id="sb-views"></div>
          <button type="button" class="sb-add" id="save-view"></button>
        </div>
        <div class="sb-sec">
          <div class="sb-head"><span id="sb-snips-title"></span></div>
          <div id="sb-snips"></div>
          <button type="button" class="sb-add" id="add-snip"></button>
        </div>
        <div class="sb-sec">
          <button type="button" class="sb-btn" id="open-trash"></button>
        </div>
        <div class="sb-foot">
          ${ICONS.shield}
          <span id="st"></span>
        </div>
      </aside>

      <main>
        <section class="hero-banner" id="hero"></section>

        <section class="view" id="v-docs">
          <aside class="flt" id="flt"></aside>
          <div>
            <p class="cnt" id="cnt"></p>
            <div id="list"></div>
          </div>
          <article class="det" id="det"></article>
        </section>

        <section class="view" id="v-build" hidden>
          <div class="build-panel">
            <h2 id="b-h2"></h2>
            <p class="note" id="b-sub"></p>
            <label class="fl" style="margin-top:12px"><span id="b-base-lbl"></span><select id="t-base"></select></label>
            <div id="t-cond-wrap" hidden>
              <p class="sec" id="b-cond-lbl"></p>
              <div class="cond-list" id="t-cond"></div>
            </div>
            <p class="sec" id="b-auto-lbl"></p>
            <div class="fields" id="t-fields"></div>
            <p class="sec" id="b-cust-lbl"></p>
            <div class="fields" id="t-cust"></div>
            <div class="acts"><button type="button" id="t-add"></button></div>
            <div class="hint" id="b-hint"></div>
          </div>
          <div>
            <div class="tbar" id="tbar">
              <div class="tnav">
                <span id="t-stat"></span>
                <button type="button" id="t-prev" aria-label="Previous">${ICONS.arrowUp}</button>
                <b id="t-pos">0 / 0</b>
                <button type="button" id="t-next" aria-label="Next">${ICONS.arrowDown}</button>
                <button type="button" id="t-list-btn" aria-pressed="false"></button>
              </div>
              <div class="tmode">
                <button type="button" data-dv="flow" id="dv-flow"></button>
                <button type="button" data-dv="pages" id="dv-pages"></button>
              </div>
            </div>
            <div class="ch-list" id="t-chlist" hidden></div>
            <div class="txt" id="t-out"></div>
            <div class="acts">
              <button type="button" class="pri" id="t-copy"></button>
              <button type="button" id="t-word"></button>
              <button type="button" id="t-pdf"></button>
              <button type="button" id="t-save"></button>
            </div>
          </div>
        </section>

        <section class="view" id="v-stats" hidden>
          <div class="stats-top" id="stats-top"></div>
          <div id="s-trend"></div>
          <div class="bars" id="s-bars"></div>
          <div id="s-corr"></div>
        </section>
      </main>
    </div>

    <dialog id="ed-dlg"><form class="dlg" id="ed-form" method="dialog">
      <h2 id="ed-h"></h2>
      <div class="g2">
        <label><span id="ed-l-title"></span><input id="e-title" required></label>
        <label><span id="ed-l-date"></span><input id="e-date" type="date"></label>
        <label><span id="ed-l-status"></span><select id="e-status"></select></label>
      </div>
      <div class="g2" id="e-dyn-fields"></div>
      <div class="snip-bar" id="e-snip-bar" hidden></div>
      <label><span id="ed-l-body"></span><textarea id="e-body" rows="10"></textarea></label>
      <label><span id="ed-l-notes"></span><textarea id="e-notes" rows="2"></textarea></label>
      <div class="acts">
        <button type="submit" class="pri" id="ed-save"></button>
        <button type="button" id="ed-cancel"></button>
      </div>
    </form></dialog>

    <dialog id="sp-dlg"><form class="dlg" id="sp-form" method="dialog">
      <h2 id="sp-h"></h2>
      <div class="g2">
        <label><span id="sp-l-ru"></span><input id="sp-ru" required></label>
        <label><span id="sp-l-en"></span><input id="sp-en" required></label>
      </div>
      <label><span id="sp-l-fields"></span><input id="sp-fields" required placeholder="Client, Contract #, Amount"></label>
      <div class="acts">
        <button type="submit" class="pri" id="sp-save"></button>
        <button type="button" id="sp-cancel"></button>
      </div>
    </form></dialog>

    <dialog id="sn-dlg"><form class="dlg" id="sn-form" method="dialog">
      <h2 id="sn-h"></h2>
      <div class="g2">
        <label><span id="sn-l-title"></span><input id="sn-title" required></label>
        <label><span id="sn-l-sc"></span><input id="sn-sc" required placeholder="/ст309"></label>
      </div>
      <label><span id="sn-l-body"></span><textarea id="sn-body" rows="5" required></textarea></label>
      <div class="acts">
        <button type="submit" class="pri" id="sn-save"></button>
        <button type="button" id="sn-cancel"></button>
      </div>
    </form></dialog>

    <dialog id="hist-dlg" class="hist-dlg"><div class="dlg">
      <h2 id="hist-h"></h2>
      <div id="hist-body"></div>
      <div class="acts">
        <button type="button" id="hist-close"></button>
      </div>
    </div></dialog>

    <dialog id="trash-dlg"><div class="dlg">
      <h2 id="trash-h"></h2>
      <div class="trash-list" id="trash-list"></div>
      <div class="acts">
        <button type="button" id="trash-close"></button>
      </div>
    </div></dialog>

    <dialog id="cmd-dlg"><div class="dlg" style="padding:16px">
      <input id="cmd-in" autocomplete="off">
      <div class="cmd-list" id="cmd-list"></div>
    </div></dialog>

    <div id="toast" role="status"></div>
    <button type="button" id="sel-copy"></button>
    <input type="file" id="import-input" accept=".docx,.pdf,.txt,.md,.csv,.json" hidden>
    <input type="file" id="att-input" hidden>
    <div class="drop-overlay" id="drop-overlay"><div class="drop-overlay-inner">${ICONS.upload}<span id="drop-msg"></span></div></div>
  `;
}

function renderStaticTexts(): void {
  const t = T();
  document.documentElement.lang = lang;
  document.getElementById('brand')!.innerHTML = `${esc(t.brandA)}<span>${esc(t.brandB)}</span>`;
  document.getElementById('nav-docs')!.innerHTML = `${ICONS.docs}<span>${esc(t.navDocs)}</span>`;
  document.getElementById('nav-build')!.innerHTML = `${ICONS.build}<span>${esc(t.navBuild)}</span>`;
  document.getElementById('nav-stats')!.innerHTML = `${ICONS.stats}<span>${esc(t.navStats)}</span>`;
  document.getElementById('cmd-btn')!.innerHTML = `${ICONS.search}<span>${esc(t.cmdHint)}</span><kbd>⌘K</kbd>`;
  document.getElementById('lang-btn')!.textContent = lang === 'ru' ? 'EN' : 'RU';
  document.getElementById('import-btn')!.innerHTML = `${ICONS.upload}<span>${esc(t.importBtn)}</span>`;
  document.getElementById('drop-msg')!.textContent = t.importDrop;
  document.getElementById('add-doc')!.innerHTML = `${ICONS.plus}<span>${esc(t.newDoc)}</span>`;
  document.getElementById('sb-spaces-title')!.textContent = t.spacesTitle;
  document.getElementById('add-space')!.innerHTML = `${ICONS.plus}<span>${esc(t.newSpace)}</span>`;
  document.getElementById('sb-views-title')!.textContent = t.viewsTitle;
  document.getElementById('save-view')!.innerHTML = `${ICONS.plus}<span>${esc(t.saveViewBtn)}</span>`;
  document.getElementById('sb-snips-title')!.textContent = t.snippetsTitle;
  document.getElementById('add-snip')!.innerHTML = `${ICONS.plus}<span>${esc(t.newSnippet)}</span>`;
  document.getElementById('open-trash')!.innerHTML = `<span class="sb-l">${ICONS.trash}<span>${esc(t.trashBtn)}</span></span>`;
  document.getElementById('st')!.textContent = storage.mode === 'server' ? t.stServer : t.stBrowser;
  document.getElementById('b-h2')!.textContent = t.buildH2;
  document.getElementById('b-sub')!.textContent = t.buildSub;
  document.getElementById('b-base-lbl')!.textContent = t.buildBase;
  document.getElementById('b-cond-lbl')!.textContent = t.buildCond;
  document.getElementById('b-auto-lbl')!.textContent = t.buildAuto;
  document.getElementById('b-cust-lbl')!.textContent = t.buildCustom;
  document.getElementById('t-add')!.innerHTML = `${ICONS.plus}<span>${esc(t.buildAdd)}</span>`;
  document.getElementById('b-hint')!.textContent = t.buildHint;
  document.getElementById('dv-flow')!.innerHTML = `${ICONS.flow}<span>${esc(t.dvFlow)}</span>`;
  document.getElementById('dv-pages')!.innerHTML = `${ICONS.pages}<span>${esc(t.dvPages)}</span>`;
  document.getElementById('t-copy')!.innerHTML = `${ICONS.copy}<span>${esc(t.copyText)}</span>`;
  document.getElementById('t-word')!.innerHTML = `${ICONS.word}<span>${esc(t.openWord)}</span>`;
  document.getElementById('t-pdf')!.innerHTML = `${ICONS.printer}<span>${esc(t.printPdf)}</span>`;
  document.getElementById('t-save')!.innerHTML = `${ICONS.plus}<span>${esc(t.saveAsNew)}</span>`;
  document.getElementById('sel-copy')!.innerHTML = `${ICONS.copy}<span>${esc(t.copySel)}</span>`;
  document.getElementById('ed-l-title')!.textContent = t.lTitle;
  document.getElementById('ed-l-date')!.textContent = t.lDate;
  document.getElementById('ed-l-status')!.textContent = t.status;
  document.getElementById('ed-l-body')!.textContent = t.lBody;
  document.getElementById('ed-l-notes')!.textContent = t.lNotes;
  document.getElementById('ed-save')!.textContent = t.save;
  document.getElementById('ed-cancel')!.textContent = t.cancel;
  document.getElementById('sp-h')!.textContent = t.spNew;
  document.getElementById('sp-l-ru')!.textContent = t.spNameRu;
  document.getElementById('sp-l-en')!.textContent = t.spNameEn;
  document.getElementById('sp-l-fields')!.textContent = t.spFields;
  document.getElementById('sp-save')!.textContent = t.save;
  document.getElementById('sp-cancel')!.textContent = t.cancel;
  document.getElementById('sn-h')!.textContent = t.newSnippet;
  document.getElementById('sn-l-title')!.textContent = t.snipTitle;
  document.getElementById('sn-l-sc')!.textContent = t.snipShortcut;
  document.getElementById('sn-l-body')!.textContent = t.snipBody;
  document.getElementById('sn-save')!.textContent = t.save;
  document.getElementById('sn-cancel')!.textContent = t.cancel;
  document.getElementById('hist-h')!.textContent = t.historyTitle;
  document.getElementById('hist-close')!.textContent = t.close;
  document.getElementById('trash-h')!.textContent = t.trashTitle;
  document.getElementById('trash-close')!.textContent = t.close;
  (document.getElementById('cmd-in') as HTMLInputElement).placeholder = t.cmdPh;

  const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
  document.getElementById('theme-btn')!.innerHTML = isDark
    ? `${ICONS.sun}<span>${esc(t.themeLight)}</span>`
    : `${ICONS.moon}<span>${esc(t.themeDark)}</span>`;
}

function renderHero(): void {
  const sp = currentSpace();
  const t = T();
  const spDocs = docs.filter((d) => d.space_id === sp.id);
  const w = spDocs.filter((d) => d.status === 'win').length;
  const l = spDocs.filter((d) => d.status === 'lose').length;
  const pct = w + l ? Math.round((w * 100) / (w + l)) : null;

  const spTheme = resolveSpaceTheme(sp.id, `${sp.name_ru} ${sp.name_en}`);
  const kickerIcon = activeTab === 'build' ? ICONS.build : activeTab === 'stats' ? ICONS.stats : spaceIconSvg(sp.id, `${sp.name_ru} ${sp.name_en}`);
  const kickerText = activeTab === 'build' ? t.heroKickerBuild : activeTab === 'stats' ? t.heroKickerStats : t.heroKicker;
  const titleText =
    activeTab === 'build'
      ? `${t.navBuild} · ${spaceName(sp)}`
      : activeTab === 'stats'
        ? `${t.navStats} · ${spaceName(sp)}`
        : spaceName(sp);

  document.getElementById('hero')!.innerHTML = `
    ${heroArtSvg(activeTab, spTheme)}
    <div class="hero-body">
      <div class="hero-kicker">${kickerIcon}<span>${esc(kickerText)}</span></div>
      <h2 class="hero-title">${esc(titleText)}</h2>
      <div class="hero-meta">
        <span><strong>${esc(t.heroDocs(spDocs.length))}</strong></span>
        ${pct !== null ? `<span>${esc(t.heroWinRate(pct))}</span>` : ''}
        <span>${esc(t.heroOffline)}</span>
      </div>
    </div>
  `;
}

function renderSidebar(): void {
  const spBox = document.getElementById('sb-spaces')!;
  spBox.innerHTML = spaces
    .map((sp) => {
      const count = docs.filter((d) => d.space_id === sp.id).length;
      return `<button type="button" class="sb-btn" data-sp="${esc(sp.id)}"${sp.id === activeSpaceId ? ' aria-current="true"' : ''}>
        <span class="sb-l">${spaceIconSvg(sp.id, `${sp.name_ru} ${sp.name_en}`)}<span>${esc(spaceName(sp))}</span></span>
        <span class="sb-cnt">${count}</span>
      </button>`;
    })
    .join('');

  const vwBox = document.getElementById('sb-views')!;
  const spViews = views.filter((v) => v.space_id === activeSpaceId);
  vwBox.innerHTML = spViews.length
    ? spViews
        .map(
          (v) => `<div style="display:flex;gap:2px;align-items:center">
        <button type="button" class="sb-btn" data-vw="${esc(v.id)}"${v.id === activeViewId ? ' aria-current="true"' : ''}>
          <span class="sb-l">${ICONS.bookmark}<span>${esc(v.name)}</span></span>
        </button>
        <button type="button" class="sb-del" data-vw-del="${esc(v.id)}" title="${esc(T().del)}">×</button></div>`,
        )
        .join('')
    : `<p class="note" style="padding:0 6px">${esc(T().noViews)}</p>`;

  const snBox = document.getElementById('sb-snips')!;
  const spSnips = snippets.filter((s) => s.space_id === activeSpaceId);
  snBox.innerHTML = spSnips.length
    ? spSnips
        .map(
          (s) => `<div style="display:flex;gap:2px;align-items:center">
        <button type="button" class="sb-btn" data-sn-copy="${esc(s.id)}" title="${esc(s.body)}">
          <span class="sb-l">${ICONS.snippet}<span>${esc(s.title)}</span></span>
          <span class="snip-sc">${esc(s.shortcut)}</span>
        </button>
        <button type="button" class="sb-del" data-sn-del="${esc(s.id)}" title="${esc(T().del)}">×</button></div>`,
        )
        .join('')
    : `<p class="note" style="padding:0 6px">${esc(T().noSnippets)}</p>`;
}

function renderFilters(): void {
  const sp = currentSpace();
  const t = T();
  const spDocs = docs.filter((d) => d.space_id === sp.id);
  const flt = document.getElementById('flt')!;

  const selectFields = sp.fields.filter((f) => f.filterable && f.type !== 'tags' && f.type !== 'code');
  const tagFields = sp.fields.filter((f) => f.type === 'tags');
  const allTags = [...new Set(spDocs.flatMap((d) => tagFields.flatMap((tfld) => (Array.isArray(d.fields[tfld.key]) ? (d.fields[tfld.key] as string[]) : []))))].sort();

  const dynSelects = selectFields
    .map((f) => {
      const vals = [...new Set(spDocs.map((d) => String(d.fields[f.key] || '')).filter(Boolean))].sort();
      const cur = filters.fieldValues[f.key] || '';
      return `<label>${esc(fieldLabel(f))}<select data-ff="${esc(f.key)}">
        <option value="">${esc(t.all)}</option>
        ${vals.map((v) => `<option value="${esc(v)}"${v === cur ? ' selected' : ''}>${esc(v)}</option>`).join('')}
      </select></label>`;
    })
    .join('');

  const statuses: Array<['' | StatusCode, string]> = [
    ['', t.all],
    ['win', statusLabel(sp, 'win')],
    ['lose', statusLabel(sp, 'lose')],
    ['wait', statusLabel(sp, 'wait')],
  ];

  flt.innerHTML = `
    <label>${esc(t.searchCode)}<input id="f-num" type="search" value="${esc(filters.num)}" placeholder="${esc(t.searchCodePh)}"></label>
    <label>${esc(t.searchText)}<input id="f-q" type="search" value="${esc(filters.q)}" placeholder="${esc(t.searchTextPh)}"></label>
    ${dynSelects}
    <div><div style="font-size:12px;font-weight:500;color:var(--mute);margin-bottom:5px">${esc(t.status)}</div>
      <div class="chips" id="f-st">${statuses.map(([k, lbl]) => `<button type="button" data-st="${k}" aria-pressed="${filters.status === k}">${esc(lbl)}</button>`).join('')}</div>
    </div>
    ${
      allTags.length
        ? `<div><div style="font-size:12px;font-weight:500;color:var(--mute);margin-bottom:5px">${esc(fieldLabel(tagFields[0]))}</div>
      <div class="chips" id="f-tags">${allTags.map((tg) => `<button type="button" data-tg="${esc(tg)}" aria-pressed="${filters.tags.includes(tg)}">${esc(tg)}</button>`).join('')}</div></div>`
        : ''
    }
    <div class="row2">
      <label>${esc(t.fromDate)}<input id="f-from" type="date" value="${esc(filters.from)}"></label>
      <label>${esc(t.toDate)}<input id="f-to" type="date" value="${esc(filters.to)}"></label>
    </div>
    <button type="button" class="ghost" id="f-reset">${esc(t.resetFilters)}</button>
  `;
}

function renderListAndDet(): void {
  const sp = currentSpace();
  const t = T();
  const list = getFilteredDocs();
  const totalInSpace = docs.filter((d) => d.space_id === sp.id).length;

  if (!selectedDocId || !list.some((d) => d.id === selectedDocId)) {
    selectedDocId = list[0]?.id ?? null;
  }

  document.getElementById('cnt')!.textContent = list.length ? t.shown(1, list.length, list.length, totalInSpace) : t.foundZero(totalInSpace);
  document.getElementById('list')!.innerHTML = list.length
    ? list
        .map((d) => {
          const preview = sp.fields
            .slice(0, 2)
            .map((f) => d.fields[f.key])
            .filter(Boolean)
            .map((v) => (Array.isArray(v) ? v.join(', ') : String(v)))
            .join(' · ');
          return `<button type="button" class="card" data-id="${esc(d.id)}"${d.id === selectedDocId ? ' aria-current="true"' : ''}>
            <b>${esc(d.title)}</b>
            <small>${esc(preview || '—')} · ${fmtDate(d.date)}</small>
            <span class="badge b-${d.status}">${esc(statusLabel(sp, d.status))}</span>
          </button>`;
        })
        .join('')
    : `<div class="empty">${EMPTY_SEARCH_SVG}<span>${esc(t.emptyList)}</span></div>`;

  const det = document.getElementById('det')!;
  const cur = list.find((d) => d.id === selectedDocId);
  if (!cur) {
    det.innerHTML = `<div class="empty">${EMPTY_DOC_SVG}<span>${esc(t.emptyDet)}</span></div>`;
    return;
  }

  const metaHtml = [
    `<div>${esc(t.lDate)}<span>${fmtDate(cur.date)}</span></div>`,
    ...sp.fields.map((f) => {
      const raw = cur.fields[f.key];
      const val = Array.isArray(raw) ? raw.join(', ') : String(raw || '—');
      return `<div>${esc(fieldLabel(f))}<span>${esc(val || '—')}</span></div>`;
    }),
  ].join('');

  const bodyHtml = esc(cur.body)
    .replace(COND_RE, (_m, lbl, inner) => `<span class="cond-badge">? ${lbl}</span>${inner}`)
    .replace(PH, '<mark>{$1}</mark>');

  const spTheme = resolveSpaceTheme(sp.id, `${sp.name_ru} ${sp.name_en}`);
  det.innerHTML = `
    ${detailCornerSvg(spTheme)}
    <h2>${esc(cur.title)}</h2>
    <div class="chips" style="margin-bottom:14px">
      ${(['win', 'lose', 'wait'] as StatusCode[])
        .map((s) => `<button type="button" data-qst="${s}" aria-pressed="${cur.status === s}">${esc(statusLabel(sp, s))}</button>`)
        .join('')}
    </div>
    <div class="meta">${metaHtml}</div>
    ${cur.notes ? `<p style="margin:0 0 12px;font-size:13.5px"><b>${esc(t.notes)}</b> ${esc(cur.notes)}</p>` : ''}
    <div class="txt">${bodyHtml}</div>
    <div class="acts">
      <button type="button" class="pri" data-a="copy">${ICONS.copy}<span>${esc(t.copyText)}</span></button>
      <button type="button" data-a="word">${ICONS.word}<span>${esc(t.openWord)}</span></button>
      <button type="button" data-a="pdf">${ICONS.printer}<span>${esc(t.printPdf)}</span></button>
      <button type="button" data-a="use">${ICONS.build}<span>${esc(t.useAsTpl)}</span></button>
      <button type="button" data-a="edit">${ICONS.edit}<span>${esc(t.edit)}</span></button>
      <button type="button" data-a="history">${ICONS.history}<span>${esc(t.historyBtn)}</span></button>
      <button type="button" class="ghost" data-a="del">${ICONS.trash}<span>${esc(t.del)}</span></button>
    </div>
    <div class="att-sec">
      <div class="att-head">
        <span>${ICONS.paperclip}${esc(t.attTitle)}</span>
        <button type="button" data-a="attach">${ICONS.plus}<span>${esc(t.attAdd)}</span></button>
      </div>
      <div class="att-list" id="att-list"></div>
    </div>
  `;
  void renderAttachments(cur.id);
}

let currentAttachments: Attachment[] = [];
async function renderAttachments(docId: string): Promise<void> {
  const box = document.getElementById('att-list');
  if (!box) return;
  currentAttachments = await storage.listAttachments(docId);
  if (selectedDocId !== docId) return;
  box.innerHTML = currentAttachments.length
    ? currentAttachments
        .map(
          (a) => `<div class="att-row">
            <div class="att-info"><b>${esc(a.name)}</b><small>${esc(formatBytes(a.size))}</small></div>
            <div class="att-acts">
              <button type="button" data-att-dl="${esc(a.id)}" title="Download">${ICONS.download}</button>
              <button type="button" class="ghost" data-att-del="${esc(a.id)}" title="${esc(T().del)}">×</button>
            </div>
          </div>`,
        )
        .join('')
    : `<p class="note" style="margin:0">${esc(T().attEmpty)}</p>`;
}

async function handleImportFile(file: File): Promise<void> {
  const t = T();
  try {
    const { title, body } = await storage.importFile(file);
    openDocEditor({
      id: '',
      space_id: activeSpaceId,
      title,
      date: today(),
      status: 'wait',
      fields: {},
      notes: '',
      body,
    });
    toast(t.importDone(file.name));
  } catch (err) {
    const msg = err instanceof Error ? err.message : '';
    if (msg.includes('UNSUPPORTED_BROWSER:.pdf')) {
      toast(t.importPdfLocal);
    } else {
      toast(t.importErr);
    }
  }
}

// --- Template Builder 2.0 (Conditional Blocks + Auto-Fields + Telegram Navigator + Pages) ---
function parseCondBlocks(body: string): CondBlock[] {
  const out: CondBlock[] = [];
  const rx = new RegExp(COND_RE.source, 'g');
  let m: RegExpExecArray | null;
  let idx = 0;
  while ((m = rx.exec(body))) {
    out.push({ idx: idx++, label: m[1].trim(), raw: m[0], body: m[2], enabled: true });
  }
  return out;
}

function applyCondBlocks(body: string): string {
  let idx = 0;
  return body.replace(new RegExp(COND_RE.source, 'g'), () => {
    const blk = tCond[idx++];
    return blk && blk.enabled ? blk.body : '';
  });
}

function detectAutoFields(doc: DocumentItem): AutoField[] {
  const sp = currentSpace();
  const effectiveBody = applyCondBlocks(doc.body);
  const out: AutoField[] = [];
  const add = (key: string, label: string, pattern: string, orig: string) => {
    try {
      const re = new RegExp(pattern, 'gi');
      const n = (effectiveBody.match(re) || []).length;
      if (n > 0) out.push({ key, label, re, orig, n, value: '' });
    } catch {
      // ignore invalid regex
    }
  };

  for (const f of sp.fields) {
    if (f.template_auto === false) continue;
    const raw = doc.fields[f.key];
    if (!raw || Array.isArray(raw)) continue;
    const str = String(raw).trim();
    if (str.length < 3) continue;
    add(f.key, fieldLabel(f), reEsc(str), str);
  }
  const seen = new Set<string>();
  let m: RegExpExecArray | null;
  const rx = new RegExp(PH.source, 'g');
  while ((m = rx.exec(effectiveBody))) {
    if (!seen.has(m[1])) {
      seen.add(m[1]);
      add(`ph:${m[1]}`, `{${m[1]}}`, reEsc(`{${m[1]}}`), `{${m[1]}}`);
    }
  }
  return out;
}

function composeDoc() {
  const baseId = (document.getElementById('t-base') as HTMLSelectElement).value;
  const doc = docs.find((d) => d.id === baseId);
  if (!doc) return null;
  const all = [
    ...tf,
    ...tc.filter((c) => c.find).map((c) => ({ label: c.find, re: new RegExp(reEsc(c.find), 'g'), value: c.value })),
  ];
  const parts: Array<{ i: number; orig: string; label: string; mi?: number }> = [];
  let t = applyCondBlocks(doc.body).replace(/[\ue000-\uf8ff]/g, '');
  all.forEach((f, i) => {
    t = t.replace(f.re, (match) => {
      parts.push({ i, orig: match, label: f.label });
      return String.fromCharCode(0xe000 + parts.length - 1);
    });
  });

  const ordered: MarkInfo[] = [];
  let pos = 0;
  for (let k = 0; k < t.length; k++) {
    const code = t.charCodeAt(k);
    if (code >= 0xe000 && code <= 0xf8ff) {
      const p = parts[code - 0xe000];
      const val = all[p.i].value;
      const before = t.slice(Math.max(0, k - 24), k).replace(/[\ue000-\uf8ff]/g, '…').replace(/\s+/g, ' ');
      const after = t.slice(k + 1, k + 25).replace(/[\ue000-\uf8ff]/g, '…').replace(/\s+/g, ' ');
      p.mi = pos;
      ordered.push({ mi: pos, label: p.label, orig: p.orig, val, done: !!val, before, after });
      pos++;
    }
  }
  return { doc, t, parts, all, ordered };
}

function renderSeg(seg: string, c: NonNullable<ReturnType<typeof composeDoc>>): string {
  return esc(seg).replace(/[\ue000-\uf8ff]/g, (ch) => {
    const p = c.parts[ch.charCodeAt(0) - 0xe000];
    const v = c.all[p.i].value;
    const mi = p.mi ?? 0;
    const cur = mi === curMark ? ' cur-mark' : '';
    return v
      ? `<mark data-mi="${mi}" class="${cur.trim()}">${esc(v)}</mark>`
      : `<mark data-mi="${mi}" class="old${cur}">${esc(p.orig)}</mark>`;
  });
}

function splitPages(text: string): string[] {
  const paras = text.split('\n');
  const pages: string[] = [];
  let cur: string[] = [];
  let lines = 0;
  for (const ln of paras) {
    const est = Math.max(1, Math.ceil((ln.length || 1) / 68));
    if (cur.length && lines + est > 34) {
      pages.push(cur.join('\n'));
      cur = [ln];
      lines = est;
    } else {
      cur.push(ln);
      lines += est;
    }
  }
  if (cur.length) pages.push(cur.join('\n'));
  return pages.length ? pages : [''];
}

function getBuiltPlainText(): string {
  const c = composeDoc();
  if (!c) return '';
  return c.t.replace(/[\ue000-\uf8ff]/g, (ch) => {
    const p = c.parts[ch.charCodeAt(0) - 0xe000];
    return c.all[p.i].value || p.orig;
  });
}

function renderChList(): void {
  const box = document.getElementById('t-chlist')!;
  box.hidden = !chListOpen;
  document.getElementById('t-list-btn')!.setAttribute('aria-pressed', String(chListOpen));
  if (!chListOpen) return;
  if (!lastMarks.length) {
    box.innerHTML = `<p class="note" style="padding:10px 12px;margin:0">${esc(T().chEmpty)}</p>`;
    return;
  }
  box.innerHTML = lastMarks
    .map((m) => {
      const ctx =
        (m.before ? `…${esc(m.before)}` : '') +
        (m.done ? `<del>${esc(m.orig)}</del><ins>${esc(m.val)}</ins>` : `<b>${esc(m.orig)}</b>`) +
        (m.after ? `${esc(m.after)}…` : '');
      return `<button type="button" class="ch-row" data-jump="${m.mi}"${m.mi === curMark ? ' aria-current="true"' : ''}>
        <span class="ch-top"><span class="ch-tag ${m.done ? 'done' : 'todo'}">${esc(m.done ? T().chDone : T().chTodo)}</span><span>#${m.mi + 1} · ${esc(m.label)}</span></span>
        <span class="ch-ctx">${ctx}</span></button>`;
    })
    .join('');
}

function jumpToMark(idx: number): void {
  if (!lastMarks.length) return;
  curMark = ((idx % lastMarks.length) + lastMarks.length) % lastMarks.length;
  document.getElementById('t-pos')!.textContent = `${curMark + 1} / ${lastMarks.length}`;
  document.querySelectorAll('#t-out mark.cur-mark').forEach((el) => el.classList.remove('cur-mark'));
  const target = document.querySelector(`#t-out mark[data-mi="${curMark}"]`);
  if (target) {
    target.classList.add('cur-mark');
    target.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
  renderChList();
}

function renderBuildOut(): void {
  const out = document.getElementById('t-out')!;
  document.getElementById('dv-flow')!.setAttribute('aria-pressed', String(docView === 'flow'));
  document.getElementById('dv-pages')!.setAttribute('aria-pressed', String(docView === 'pages'));
  const c = composeDoc();
  if (!c) {
    lastMarks = [];
    curMark = -1;
    out.classList.remove('paged');
    out.innerHTML = `<div class="empty">${EMPTY_DOC_SVG}<span>${esc(T().emptyDet)}</span></div>`;
    return;
  }
  lastMarks = c.ordered;
  if (curMark >= lastMarks.length) curMark = lastMarks.length - 1;
  const doneCnt = lastMarks.filter((m) => m.done).length;
  document.getElementById('t-stat')!.textContent = T().chStat(doneCnt, lastMarks.length);
  document.getElementById('t-pos')!.textContent = lastMarks.length ? `${curMark >= 0 ? curMark + 1 : 0} / ${lastMarks.length}` : '0 / 0';
  document.getElementById('t-list-btn')!.innerHTML = `${ICONS.list}<span>${esc(T().chListBtn(lastMarks.length))}</span>`;
  (document.getElementById('t-prev') as HTMLButtonElement).disabled = !lastMarks.length;
  (document.getElementById('t-next') as HTMLButtonElement).disabled = !lastMarks.length;

  if (docView === 'pages') {
    out.classList.add('paged');
    const pgs = splitPages(c.t);
    out.innerHTML = pgs
      .map(
        (pg, i) =>
          `<div class="doc-page"><div class="doc-page-body">${renderSeg(pg, c)}</div><div class="doc-page-ft">${esc(T().pageOf(i + 1, pgs.length))}</div></div>`,
      )
      .join('');
  } else {
    out.classList.remove('paged');
    out.innerHTML = renderSeg(c.t, c);
  }
  renderChList();
}

function renderCondControls(): void {
  const wrap = document.getElementById('t-cond-wrap')!;
  const box = document.getElementById('t-cond')!;
  wrap.hidden = tCond.length === 0;
  if (!tCond.length) return;
  box.innerHTML = tCond
    .map(
      (c, i) => `<label class="cond-item${c.enabled ? ' on' : ''}">
        <input type="checkbox" data-cond="${i}"${c.enabled ? ' checked' : ''}>
        <div><strong>${esc(c.label)}</strong><span>${esc(c.body.trim().slice(0, 95))}${c.body.trim().length > 95 ? '…' : ''}</span></div>
      </label>`,
    )
    .join('');
}

function renderAutoFieldsList(): void {
  document.getElementById('t-fields')!.innerHTML = tf.length
    ? tf
        .map(
          (f, i) => `<label class="fl"><span>${esc(f.label)}</span>
          <input data-tfi="${i}" value="${esc(f.value)}" placeholder="${esc(T().newValPh)}">
          <small>${esc(T().nowInText(f.orig, f.n))}</small></label>`,
        )
        .join('')
    : `<p class="note">${esc(T().noAutoFields)}</p>`;
}

function renderBuilderFields(): void {
  const sel = document.getElementById('t-base') as HTMLSelectElement;
  const spDocs = docs.filter((d) => d.space_id === activeSpaceId);
  const prev = sel.value;
  sel.innerHTML = spDocs.map((d) => `<option value="${esc(d.id)}">${esc(d.title)}</option>`).join('');
  if (spDocs.some((d) => d.id === prev)) sel.value = prev;
  const doc = spDocs.find((d) => d.id === sel.value);
  tCond = doc ? parseCondBlocks(doc.body) : [];
  tf = doc ? detectAutoFields(doc) : [];
  tc = [];
  curMark = -1;

  renderCondControls();
  renderAutoFieldsList();
  renderCustomFields();
  renderBuildOut();
}

function renderCustomFields(): void {
  document.getElementById('t-cust')!.innerHTML = tc.length
    ? tc
        .map(
          (c, i) => `<div class="cust">
          <input data-tci="${i}" data-k="find" placeholder="${esc(T().custFind)}" value="${esc(c.find)}">
          <input data-tci="${i}" data-k="value" placeholder="${esc(T().custVal)}" value="${esc(c.value)}">
          <button type="button" data-tcx="${i}">×</button></div>`,
        )
        .join('')
    : `<p class="note">—</p>`;
}

// --- Version History & Visual Diff + Trash ---
async function openHistoryDialog(doc: DocumentItem): Promise<void> {
  const dlg = document.getElementById('hist-dlg') as HTMLDialogElement;
  histEntries = await storage.getHistory(doc.id);
  histSelectedHid = histEntries[0]?.hid || 0;
  renderHistoryDialog(doc);
  dlg.showModal();
}

function renderHistoryDialog(doc: DocumentItem): void {
  const box = document.getElementById('hist-body')!;
  const t = T();
  if (!histEntries.length) {
    box.innerHTML = `<div class="empty">${EMPTY_DOC_SVG}<span>${esc(t.historyEmpty)}</span></div>`;
    return;
  }
  const active = histEntries.find((h) => h.hid === histSelectedHid) || histEntries[0];
  const diff = computeWordDiff(active.version.body, doc.body);
  const diffHtml = diff.tokens
    .map((tok) => {
      if (tok.type === 'del') return `<del class="diff-del">${esc(tok.text)}</del>`;
      if (tok.type === 'add') return `<ins class="diff-ins">${esc(tok.text)}</ins>`;
      return esc(tok.text);
    })
    .join('');

  box.innerHTML = `
    <div class="hist-grid">
      <div class="hist-list" id="hist-list">
        ${histEntries
          .map(
            (h) => `<button type="button" class="hist-row" data-hid="${h.hid}"${h.hid === active.hid ? ' aria-current="true"' : ''}>
            <b>${esc(h.version.title)}</b>
            <small>${esc(fmtStamp(h.saved_at))} · ${esc(h.action)}</small>
          </button>`,
          )
          .join('')}
      </div>
      <div>
        <div class="diff-meta">
          <span>${esc(diff.added || diff.removed ? t.diffSummary(diff.added, diff.removed) : t.diffSame)}</span>
          <button type="button" class="pri" id="hist-restore" data-hid="${active.hid}">${ICONS.restore}<span>${esc(t.restoreVer)}</span></button>
        </div>
        <div class="diff-box">${diffHtml}</div>
      </div>
    </div>
  `;

  document.getElementById('hist-list')!.onclick = (e) => {
    const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-hid]');
    if (!btn) return;
    histSelectedHid = Number(btn.dataset.hid);
    renderHistoryDialog(doc);
  };

  document.getElementById('hist-restore')!.onclick = async () => {
    const restored = await storage.restoreHistory(active.hid);
    docs = await storage.listDocuments();
    selectedDocId = restored.id;
    (document.getElementById('hist-dlg') as HTMLDialogElement).close();
    renderAll();
    toast(t.restored);
  };
}

async function openTrashDialog(): Promise<void> {
  const dlg = document.getElementById('trash-dlg') as HTMLDialogElement;
  const items = await storage.getTrash(activeSpaceId);
  const listEl = document.getElementById('trash-list')!;
  const t = T();
  listEl.innerHTML = items.length
    ? items
        .map(
          (it) => `<div class="trash-row">
            <div><b>${esc(it.version.title)}</b><small>${esc(fmtStamp(it.saved_at))}</small></div>
            <button type="button" class="pri" data-restore-hid="${it.hid}">${ICONS.restore}<span>${esc(t.restore)}</span></button>
          </div>`,
        )
        .join('')
    : `<div class="empty">${EMPTY_SEARCH_SVG}<span>${esc(t.trashEmpty)}</span></div>`;

  listEl.onclick = async (e) => {
    const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-restore-hid]');
    if (!btn) return;
    const restored = await storage.restoreHistory(Number(btn.dataset.restoreHid));
    docs = await storage.listDocuments();
    selectedDocId = restored.id;
    dlg.close();
    renderAll();
    toast(t.restored);
  };
  dlg.showModal();
}

function renderStats(): void {
  const sp = currentSpace();
  const spDocs = docs.filter((d) => d.space_id === sp.id);
  const w = spDocs.filter((d) => d.status === 'win').length;
  const l = spDocs.filter((d) => d.status === 'lose').length;
  const p = spDocs.length - w - l;
  const pct = w + l ? Math.round((w * 100) / (w + l)) : 0;
  const pctLabel = w + l ? `${pct}%` : '—';

  document.getElementById('stats-top')!.innerHTML = `
    ${donutChartSvg(w, l, p, pctLabel)}
    <div style="width:100%">
      <h2 style="font-family:var(--font-serif);font-size:24px;margin-bottom:12px">${esc(w + l ? T().statsPct(pct) : T().statsH2)}</h2>
      <div class="kpi">
        ${[
          [T().kpiTotal, spDocs.length, false],
          [statusLabel(sp, 'win'), w, true],
          [statusLabel(sp, 'lose'), l, false],
          [statusLabel(sp, 'wait'), p, false],
        ]
          .map(([k, v, hi]) => `<div${hi ? ' class="hi"' : ''}><b>${v}</b><span>${esc(k)}</span></div>`)
          .join('')}
      </div>
    </div>
  `;

  const byMonth = new Map<string, { total: number; win: number }>();
  spDocs.forEach((d) => {
    const ym = (d.date || '').slice(0, 7);
    if (!/^\d{4}-\d{2}$/.test(ym)) return;
    const cur = byMonth.get(ym) || { total: 0, win: 0 };
    cur.total++;
    if (d.status === 'win') cur.win++;
    byMonth.set(ym, cur);
  });
  const buckets = [...byMonth.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .slice(-8)
    .map(([ym, v]) => ({ label: `${ym.slice(5, 7)}.${ym.slice(2, 4)}`, total: v.total, win: v.win }));

  const trendEl = document.getElementById('s-trend')!;
  trendEl.innerHTML = buckets.length
    ? `<div class="trend-card"><h3><span>${esc(T().trendTitle)}</span><small>${esc(T().trendLegend)}</small></h3>${monthlyTrendSvg(buckets)}</div>`
    : '';

  const groupFields = sp.fields.filter((f) => f.filterable && f.type !== 'tags').slice(0, 2);
  document.getElementById('s-bars')!.innerHTML = groupFields
    .map((f) => {
      const m = new Map<string, { n: number; w: number; l: number }>();
      spDocs.forEach((d) => {
        const key = String(d.fields[f.key] || '—');
        const cur = m.get(key) || { n: 0, w: 0, l: 0 };
        cur.n++;
        if (d.status === 'win') cur.w++;
        if (d.status === 'lose') cur.l++;
        m.set(key, cur);
      });
      const rows = [...m.entries()]
        .sort((a, b) => b[1].n - a[1].n)
        .slice(0, 8)
        .map(([g, s]) => {
          const r = s.w + s.l ? Math.round((s.w * 100) / (s.w + s.l)) : 0;
          return `<div class="br"><span>${esc(g)} <small style="color:var(--mute)">(${s.n})</small></span><i><s style="width:${r}%"></s></i><em>${s.w + s.l ? r + '%' : '—'}</em></div>`;
        })
        .join('');
      return `<div class="bar-card"><h3>${esc(T().byField(fieldLabel(f)))}</h3>${rows || `<p class="note">${esc(T().noData)}</p>`}</div>`;
    })
    .join('');

  // F12 Correlation Analytics: win-rate lift per tag / field value vs space baseline
  const closed = spDocs.filter((d) => d.status === 'win' || d.status === 'lose');
  const corrBox = document.getElementById('s-corr')!;
  if (!closed.length) {
    corrBox.innerHTML = `<div class="corr-card"><h3><span>${esc(T().corrTitle)}</span><small>${esc(T().corrLegend)}</small></h3><p class="note">${esc(T().corrEmpty)}</p></div>`;
  } else {
    const baseRate = (closed.filter((d) => d.status === 'win').length * 100) / closed.length;
    const factors = new Map<string, { label: string; w: number; n: number }>();
    for (const d of closed) {
      for (const f of sp.fields) {
        if (!f.filterable && f.type !== 'tags') continue;
        const raw = d.fields[f.key];
        const vals = Array.isArray(raw) ? raw : raw ? [String(raw)] : [];
        for (const v of vals) {
          const key = `${f.key}:${v}`;
          const cur = factors.get(key) || { label: `${fieldLabel(f)}: ${v}`, w: 0, n: 0 };
          cur.n++;
          if (d.status === 'win') cur.w++;
          factors.set(key, cur);
        }
      }
    }
    const ranked = [...factors.values()]
      .map((x) => {
        const rate = Math.round((x.w * 100) / x.n);
        const delta = Math.round(rate - baseRate);
        return { ...x, rate, delta };
      })
      .sort((a, b) => b.delta - a.delta || b.n - a.n)
      .slice(0, 8);

    corrBox.innerHTML = `<div class="corr-card">
      <h3><span>${esc(T().corrTitle)}</span><small>${esc(T().corrLegend)}</small></h3>
      ${
        ranked.length
          ? `<div class="corr-grid">${ranked
              .map((r) => {
                const cls = r.delta > 0 ? 'pos' : r.delta < 0 ? 'neg' : 'neu';
                const sign = r.delta > 0 ? '+' : '';
                return `<div class="corr-row">
                  <span class="corr-lbl"><b>${esc(r.label)}</b><small>(n=${r.n})</small></span>
                  <span class="corr-rate">${r.rate}%</span>
                  <span class="corr-delta ${cls}">${sign}${r.delta}%</span>
                </div>`;
              })
              .join('')}</div>`
          : `<p class="note">${esc(T().corrEmpty)}</p>`
      }
    </div>`;
  }
}

function renderAll(): void {
  renderStaticTexts();
  renderHero();
  renderSidebar();
  renderFilters();
  renderListAndDet();
  renderBuilderFields();
  renderStats();
  switchTab(activeTab);
}

function switchTab(tab: 'docs' | 'build' | 'stats'): void {
  activeTab = tab;
  (['docs', 'build', 'stats'] as const).forEach((t) => {
    document.getElementById(`v-${t}`)!.hidden = t !== tab;
    const link = document.getElementById(`nav-${t}`)!;
    if (t === tab) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  if (spaces.length) renderHero();
}

function insertAtCursor(ta: HTMLTextAreaElement, text: string): void {
  const start = ta.selectionStart ?? ta.value.length;
  const end = ta.selectionEnd ?? ta.value.length;
  ta.value = ta.value.slice(0, start) + text + ta.value.slice(end);
  const next = start + text.length;
  ta.focus();
  ta.setSelectionRange(next, next);
}

function openDocEditor(doc: DocumentItem | null): void {
  const sp = currentSpace();
  editingDocId = doc?.id ?? null;
  document.getElementById('ed-h')!.textContent = editingDocId ? T().edEdit : T().edNew;
  (document.getElementById('e-title') as HTMLInputElement).value = doc?.title || '';
  (document.getElementById('e-date') as HTMLInputElement).value = doc?.date || today();
  const stSel = document.getElementById('e-status') as HTMLSelectElement;
  stSel.innerHTML = (['wait', 'win', 'lose'] as StatusCode[])
    .map((c) => `<option value="${c}">${esc(statusLabel(sp, c))}</option>`)
    .join('');
  stSel.value = doc?.status || 'wait';
  (document.getElementById('e-body') as HTMLTextAreaElement).value = doc?.body || '';
  (document.getElementById('e-notes') as HTMLTextAreaElement).value = doc?.notes || '';

  document.getElementById('e-dyn-fields')!.innerHTML = sp.fields
    .map((f) => {
      const raw = doc?.fields[f.key];
      const val = Array.isArray(raw) ? raw.join(', ') : String(raw || '');
      return `<label>${esc(fieldLabel(f))}<input data-ef="${esc(f.key)}" data-et="${f.type}" value="${esc(val)}"></label>`;
    })
    .join('');

  const spSnips = snippets.filter((s) => s.space_id === activeSpaceId);
  const snipBar = document.getElementById('e-snip-bar')!;
  snipBar.hidden = spSnips.length === 0;
  if (spSnips.length) {
    snipBar.innerHTML = `<small>${esc(T().snipHint)}</small>${spSnips
      .map(
        (s) => `<button type="button" class="snip-chip" data-ins-sn="${esc(s.id)}"><span>${esc(s.title)}</span> <code>${esc(s.shortcut)}</code></button>`,
      )
      .join('')}`;
  }

  (document.getElementById('ed-dlg') as HTMLDialogElement).showModal();
}

function openCmdPalette(): void {
  const dlg = document.getElementById('cmd-dlg') as HTMLDialogElement;
  const inp = document.getElementById('cmd-in') as HTMLInputElement;
  inp.value = '';
  renderCmdResults('');
  dlg.showModal();
  inp.focus();
}

function renderCmdResults(q: string): void {
  const query = q.trim().toLowerCase();
  const t = T();
  const items: Array<{ label: string; meta: string; action: () => void }> = [];

  for (const sp of spaces) {
    if (!query || spaceName(sp).toLowerCase().includes(query)) {
      items.push({
        label: spaceName(sp),
        meta: t.spacesTitle,
        action: () => {
          activeSpaceId = sp.id;
          activeViewId = '';
          resetFilters();
          renderAll();
        },
      });
    }
  }
  for (const d of docs) {
    if (!query || d.title.toLowerCase().includes(query) || d.body.toLowerCase().includes(query)) {
      const sp = spaces.find((s) => s.id === d.space_id);
      items.push({
        label: d.title,
        meta: sp ? spaceName(sp) : '',
        action: () => {
          activeSpaceId = d.space_id;
          selectedDocId = d.id;
          switchTab('docs');
          renderAll();
        },
      });
    }
  }
  for (const sn of snippets) {
    if (!query || sn.title.toLowerCase().includes(query) || sn.shortcut.toLowerCase().includes(query)) {
      items.push({
        label: `${sn.shortcut} — ${sn.title}`,
        meta: t.snippetsTitle,
        action: () => void copyText(sn.body, t.copied),
      });
    }
  }
  items.push(
    { label: t.cmdActionNew, meta: 'Action', action: () => openDocEditor(null) },
    { label: t.cmdActionTheme, meta: 'Theme', action: toggleTheme },
    { label: t.cmdActionLang, meta: 'Lang', action: toggleLang },
  );

  const listEl = document.getElementById('cmd-list')!;
  listEl.innerHTML = items.length
    ? items.slice(0, 14).map((it, i) => `<button type="button" class="cmd-item" data-ci="${i}"><span>${esc(it.label)}</span><small>${esc(it.meta)}</small></button>`).join('')
    : `<p class="note" style="padding:10px">${esc(t.cmdEmpty)}</p>`;

  listEl.onclick = (e) => {
    const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-ci]');
    if (!btn) return;
    (document.getElementById('cmd-dlg') as HTMLDialogElement).close();
    items[Number(btn.dataset.ci)].action();
  };
}

function resetFilters(): void {
  filters.q = '';
  filters.num = '';
  filters.status = '';
  filters.fieldValues = {};
  filters.tags = [];
  filters.from = '';
  filters.to = '';
  activeViewId = '';
}

function toggleTheme(): void {
  const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  try {
    localStorage.setItem('dv-theme', next);
  } catch {
    // ignore
  }
  renderStaticTexts();
}

function toggleLang(): void {
  lang = lang === 'ru' ? 'en' : 'ru';
  try {
    localStorage.setItem('dv-lang', lang);
  } catch {
    // ignore
  }
  renderAll();
}

function wireEvents(): void {
  document.querySelectorAll<HTMLAnchorElement>('header nav a').forEach((a) => {
    a.onclick = (e) => {
      e.preventDefault();
      switchTab(a.dataset.tab as 'docs' | 'build' | 'stats');
    };
  });

  document.getElementById('theme-btn')!.onclick = toggleTheme;
  document.getElementById('lang-btn')!.onclick = toggleLang;
  document.getElementById('cmd-btn')!.onclick = openCmdPalette;
  document.getElementById('add-doc')!.onclick = () => openDocEditor(null);
  const impIn = document.getElementById('import-input') as HTMLInputElement;
  document.getElementById('import-btn')!.onclick = () => {
    impIn.value = '';
    impIn.click();
  };
  impIn.onchange = () => {
    const f = impIn.files?.[0];
    if (f) void handleImportFile(f);
  };
  const attIn = document.getElementById('att-input') as HTMLInputElement;
  attIn.onchange = async () => {
    const f = attIn.files?.[0];
    if (!f || !selectedDocId) return;
    try {
      await storage.addAttachment(selectedDocId, f);
      await renderAttachments(selectedDocId);
      toast(T().attAdded);
    } catch (err) {
      toast(err instanceof Error && err.message === 'FILE_TOO_LARGE_IDB' ? T().attTooLarge : T().importErr);
    }
  };
  // Global drag-and-drop import
  const dropOverlay = document.getElementById('drop-overlay')!;
  let dragDepth = 0;
  window.addEventListener('dragenter', (e) => {
    if (e.dataTransfer?.types.includes('Files')) {
      dragDepth++;
      dropOverlay.classList.add('on');
    }
  });
  window.addEventListener('dragover', (e) => {
    if (e.dataTransfer?.types.includes('Files')) e.preventDefault();
  });
  window.addEventListener('dragleave', () => {
    dragDepth = Math.max(0, dragDepth - 1);
    if (dragDepth === 0) dropOverlay.classList.remove('on');
  });
  window.addEventListener('drop', (e) => {
    e.preventDefault();
    dragDepth = 0;
    dropOverlay.classList.remove('on');
    const f = e.dataTransfer?.files?.[0];
    if (f) void handleImportFile(f);
  });
  document.getElementById('open-trash')!.onclick = () => void openTrashDialog();
  document.getElementById('hist-close')!.onclick = () => (document.getElementById('hist-dlg') as HTMLDialogElement).close();
  document.getElementById('trash-close')!.onclick = () => (document.getElementById('trash-dlg') as HTMLDialogElement).close();

  document.getElementById('sb-spaces')!.onclick = (e) => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-sp]');
    if (!b) return;
    activeSpaceId = b.dataset.sp!;
    resetFilters();
    renderAll();
  };

  document.getElementById('sb-views')!.onclick = async (e) => {
    const delBtn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-vw-del]');
    if (delBtn) {
      await storage.deleteView(delBtn.dataset.vwDel!);
      views = await storage.listViews();
      if (activeViewId === delBtn.dataset.vwDel) activeViewId = '';
      renderSidebar();
      return;
    }
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-vw]');
    if (!b) return;
    const v = views.find((x) => x.id === b.dataset.vw);
    if (!v) return;
    activeViewId = v.id;
    Object.assign(filters, {
      q: v.filters.q || '',
      num: v.filters.num || '',
      status: v.filters.status || '',
      fieldValues: { ...(v.filters.fieldValues || {}) },
      tags: [...(v.filters.tags || [])],
      from: v.filters.from || '',
      to: v.filters.to || '',
    });
    switchTab('docs');
    renderSidebar();
    renderFilters();
    renderListAndDet();
  };

  document.getElementById('sb-snips')!.onclick = async (e) => {
    const delBtn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-sn-del]');
    if (delBtn) {
      await storage.deleteSnippet(delBtn.dataset.snDel!);
      snippets = await storage.listSnippets();
      renderSidebar();
      return;
    }
    const copyBtn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-sn-copy]');
    if (!copyBtn) return;
    const sn = snippets.find((s) => s.id === copyBtn.dataset.snCopy);
    if (sn) await copyText(sn.body, `${T().copied}: ${sn.shortcut}`);
  };

  document.getElementById('add-snip')!.onclick = () => {
    (document.getElementById('sn-title') as HTMLInputElement).value = '';
    (document.getElementById('sn-sc') as HTMLInputElement).value = '/';
    (document.getElementById('sn-body') as HTMLTextAreaElement).value = '';
    (document.getElementById('sn-dlg') as HTMLDialogElement).showModal();
  };
  document.getElementById('sn-cancel')!.onclick = () => (document.getElementById('sn-dlg') as HTMLDialogElement).close();
  document.getElementById('sn-form')!.onsubmit = async (e) => {
    e.preventDefault();
    const rawSc = (document.getElementById('sn-sc') as HTMLInputElement).value.trim();
    const shortcut = rawSc.startsWith('/') ? rawSc : `/${rawSc}`;
    const sn: Snippet = {
      id: uid(),
      space_id: activeSpaceId,
      title: (document.getElementById('sn-title') as HTMLInputElement).value.trim(),
      shortcut,
      body: (document.getElementById('sn-body') as HTMLTextAreaElement).value.trim(),
    };
    await storage.saveSnippet(sn);
    snippets = await storage.listSnippets();
    (document.getElementById('sn-dlg') as HTMLDialogElement).close();
    renderSidebar();
    toast(T().saved);
  };

  // Snippet quick-insert bar & /shortcut auto-expand in Document Editor
  document.getElementById('e-snip-bar')!.onclick = (e) => {
    const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-ins-sn]');
    if (!btn) return;
    const sn = snippets.find((s) => s.id === btn.dataset.insSn);
    if (sn) {
      insertAtCursor(document.getElementById('e-body') as HTMLTextAreaElement, sn.body);
      toast(T().snipInserted(sn.shortcut));
    }
  };
  (document.getElementById('e-body') as HTMLTextAreaElement).addEventListener('keydown', (e) => {
    if (e.key !== ' ' && e.key !== 'Enter') return;
    const ta = e.currentTarget as HTMLTextAreaElement;
    const pos = ta.selectionStart ?? 0;
    const before = ta.value.slice(0, pos);
    const m = before.match(/(\/[^\s/]{1,24})$/);
    if (!m) return;
    const sc = m[1].toLowerCase();
    const sn = snippets.find((s) => s.space_id === activeSpaceId && s.shortcut.toLowerCase() === sc);
    if (!sn) return;
    e.preventDefault();
    const start = pos - m[1].length;
    const suffix = e.key === 'Enter' ? '\n' : ' ';
    ta.value = ta.value.slice(0, start) + sn.body + suffix + ta.value.slice(pos);
    const next = start + sn.body.length + suffix.length;
    ta.setSelectionRange(next, next);
    toast(T().snipInserted(sn.shortcut));
  });

  document.getElementById('save-view')!.onclick = async () => {
    const name = window.prompt(T().saveViewPrompt);
    if (!name?.trim()) return;
    const vw: SavedView = {
      id: uid(),
      space_id: activeSpaceId,
      name: name.trim(),
      filters: JSON.parse(JSON.stringify(filters)),
    };
    await storage.saveView(vw);
    views = await storage.listViews();
    activeViewId = vw.id;
    renderSidebar();
    toast(T().saved);
  };

  const flt = document.getElementById('flt')!;
  flt.addEventListener('input', (e) => {
    const el = e.target as HTMLInputElement;
    if (el.id === 'f-q') filters.q = el.value;
    if (el.id === 'f-num') filters.num = el.value;
    activeViewId = '';
    renderListAndDet();
  });
  flt.addEventListener('change', (e) => {
    const el = e.target as HTMLInputElement | HTMLSelectElement;
    if (el.id === 'f-from') filters.from = el.value;
    if (el.id === 'f-to') filters.to = el.value;
    if (el.dataset.ff) filters.fieldValues[el.dataset.ff] = el.value;
    activeViewId = '';
    renderListAndDet();
  });
  flt.addEventListener('click', (e) => {
    const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('button');
    if (!btn) return;
    if (btn.id === 'f-reset') {
      resetFilters();
      renderSidebar();
      renderFilters();
      renderListAndDet();
      return;
    }
    if (btn.dataset.st !== undefined) {
      filters.status = btn.dataset.st as '' | StatusCode;
      activeViewId = '';
      renderFilters();
      renderListAndDet();
    }
    if (btn.dataset.tg) {
      const tg = btn.dataset.tg;
      filters.tags = filters.tags.includes(tg) ? filters.tags.filter((x) => x !== tg) : [...filters.tags, tg];
      activeViewId = '';
      renderFilters();
      renderListAndDet();
    }
  });

  document.getElementById('list')!.onclick = (e) => {
    const card = (e.target as HTMLElement).closest<HTMLButtonElement>('.card');
    if (!card) return;
    selectedDocId = card.dataset.id!;
    renderListAndDet();
  };

  document.getElementById('det')!.onclick = async (e) => {
    const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('button');
    const cur = docs.find((d) => d.id === selectedDocId);
    if (!btn || !cur) return;
    if (btn.dataset.qst && btn.dataset.qst !== cur.status) {
      const updated = { ...cur, status: btn.dataset.qst as StatusCode };
      await storage.saveDocument(updated, false);
      docs = await storage.listDocuments();
      renderHero();
      renderListAndDet();
      renderStats();
      return;
    }
    if (btn.dataset.attDl) {
      const att = currentAttachments.find((x) => x.id === btn.dataset.attDl);
      if (att) await storage.downloadAttachment(att);
      return;
    }
    if (btn.dataset.attDel) {
      await storage.deleteAttachment(btn.dataset.attDel);
      await renderAttachments(cur.id);
      return;
    }
    const a = btn.dataset.a;
    if (a === 'copy') await copyText(cur.body);
    if (a === 'word') {
      if (storage.exportDocx) {
        const res = await storage.exportDocx(cur.body, cur.title);
        toast(res.name);
      } else {
        await copyText(cur.body, T().wordOnlyApp);
      }
    }
    if (a === 'pdf') {
      const sp = currentSpace();
      const meta: Array<[string, string]> = [
        [T().lDate, fmtDate(cur.date)],
        [T().status, statusLabel(sp, cur.status)],
        ...sp.fields
          .map((f): [string, string] => {
            const raw = cur.fields[f.key];
            const val = Array.isArray(raw) ? raw.join(', ') : String(raw || '');
            return [fieldLabel(f), val];
          })
          .filter(([, v]) => Boolean(v)),
      ];
      printStyledPdf(cur.title, meta, cur.body);
    }
    if (a === 'attach') {
      attIn.value = '';
      attIn.click();
    }
    if (a === 'use') {
      switchTab('build');
      (document.getElementById('t-base') as HTMLSelectElement).value = cur.id;
      renderBuilderFields();
    }
    if (a === 'edit') openDocEditor(cur);
    if (a === 'history') await openHistoryDialog(cur);
    if (a === 'del') {
      await storage.deleteDocument(cur.id);
      docs = await storage.listDocuments();
      renderAll();
      toast(T().deleted);
    }
  };

  // Builder events (including conditional blocks)
  document.getElementById('t-base')!.onchange = () => renderBuilderFields();
  document.getElementById('t-cond')!.onchange = (e) => {
    const cb = e.target as HTMLInputElement;
    if (cb.dataset.cond == null) return;
    const idx = Number(cb.dataset.cond);
    tCond[idx].enabled = cb.checked;
    const prevVals = new Map(tf.map((f) => [f.key, f.value]));
    const base = docs.find((d) => d.id === (document.getElementById('t-base') as HTMLSelectElement).value);
    if (base) {
      tf = detectAutoFields(base).map((f) => ({ ...f, value: prevVals.get(f.key) || '' }));
    }
    renderCondControls();
    renderAutoFieldsList();
    renderBuildOut();
  };
  document.getElementById('t-fields')!.oninput = (e) => {
    const inp = e.target as HTMLInputElement;
    if (inp.dataset.tfi != null) {
      tf[Number(inp.dataset.tfi)].value = inp.value;
      renderBuildOut();
    }
  };
  document.getElementById('t-cust')!.oninput = (e) => {
    const inp = e.target as HTMLInputElement;
    if (inp.dataset.tci != null && inp.dataset.k) {
      tc[Number(inp.dataset.tci)][inp.dataset.k as 'find' | 'value'] = inp.value;
      renderBuildOut();
    }
  };
  document.getElementById('t-cust')!.onclick = (e) => {
    const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-tcx]');
    if (!btn) return;
    tc.splice(Number(btn.dataset.tcx), 1);
    renderCustomFields();
    renderBuildOut();
  };
  let pendingSel = '';
  document.getElementById('t-add')!.onmousedown = () => {
    const s = window.getSelection();
    const out = document.getElementById('t-out')!;
    pendingSel = s && out.contains(s.anchorNode) ? String(s).trim().slice(0, 200) : '';
  };
  document.getElementById('t-add')!.onclick = () => {
    tc.push({ find: pendingSel, value: '' });
    pendingSel = '';
    renderCustomFields();
    renderBuildOut();
  };
  document.getElementById('t-prev')!.onclick = () => jumpToMark(curMark <= 0 ? lastMarks.length - 1 : curMark - 1);
  document.getElementById('t-next')!.onclick = () => jumpToMark(curMark < 0 ? 0 : curMark + 1);
  document.getElementById('t-list-btn')!.onclick = () => {
    chListOpen = !chListOpen;
    renderChList();
  };
  document.getElementById('t-chlist')!.onclick = (e) => {
    const row = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-jump]');
    if (row) jumpToMark(Number(row.dataset.jump));
  };
  document.getElementById('tbar')!.onclick = (e) => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-dv]');
    if (!b) return;
    docView = b.dataset.dv as 'flow' | 'pages';
    try {
      localStorage.setItem('dv-docview', docView);
    } catch {
      // ignore
    }
    renderBuildOut();
  };
  document.getElementById('t-copy')!.onclick = () => copyText(getBuiltPlainText());
  document.getElementById('t-word')!.onclick = async () => {
    const text = getBuiltPlainText();
    const base = docs.find((d) => d.id === (document.getElementById('t-base') as HTMLSelectElement).value);
    if (storage.exportDocx) {
      const res = await storage.exportDocx(text, base?.title || 'document');
      toast(res.name);
    } else {
      await copyText(text, T().wordOnlyApp);
    }
  };
  document.getElementById('t-pdf')!.onclick = () => {
    const text = getBuiltPlainText();
    const base = docs.find((d) => d.id === (document.getElementById('t-base') as HTMLSelectElement).value);
    printStyledPdf(base?.title || 'Document', [[T().lDate, fmtDate(today())]], text);
  };
  document.getElementById('t-save')!.onclick = () => {
    const base = docs.find((d) => d.id === (document.getElementById('t-base') as HTMLSelectElement).value);
    if (!base) return;
    openDocEditor({ ...base, id: '', title: `${base.title} (new)`, date: today(), status: 'wait', body: getBuiltPlainText(), notes: '' });
  };

  document.getElementById('ed-form')!.onsubmit = async (e) => {
    e.preventDefault();
    const fieldsObj: Record<string, string | string[]> = {};
    document.querySelectorAll<HTMLInputElement>('#e-dyn-fields input[data-ef]').forEach((inp) => {
      const key = inp.dataset.ef!;
      if (inp.dataset.et === 'tags') {
        fieldsObj[key] = inp.value
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);
      } else {
        fieldsObj[key] = inp.value.trim();
      }
    });
    const isNew = !editingDocId;
    const item: DocumentItem = {
      id: editingDocId || uid(),
      space_id: activeSpaceId,
      title: (document.getElementById('e-title') as HTMLInputElement).value.trim(),
      date: (document.getElementById('e-date') as HTMLInputElement).value,
      status: (document.getElementById('e-status') as HTMLSelectElement).value as StatusCode,
      fields: fieldsObj,
      body: (document.getElementById('e-body') as HTMLTextAreaElement).value,
      notes: (document.getElementById('e-notes') as HTMLTextAreaElement).value.trim(),
    };
    await storage.saveDocument(item, isNew);
    docs = await storage.listDocuments();
    selectedDocId = item.id;
    (document.getElementById('ed-dlg') as HTMLDialogElement).close();
    switchTab('docs');
    renderAll();
    toast(T().saved);
  };
  document.getElementById('ed-cancel')!.onclick = () => (document.getElementById('ed-dlg') as HTMLDialogElement).close();

  document.getElementById('add-space')!.onclick = () => (document.getElementById('sp-dlg') as HTMLDialogElement).showModal();
  document.getElementById('sp-cancel')!.onclick = () => (document.getElementById('sp-dlg') as HTMLDialogElement).close();
  document.getElementById('sp-form')!.onsubmit = async (e) => {
    e.preventDefault();
    const rawFields = (document.getElementById('sp-fields') as HTMLInputElement).value
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const sp: Space = {
      id: uid(),
      name_ru: (document.getElementById('sp-ru') as HTMLInputElement).value.trim(),
      name_en: (document.getElementById('sp-en') as HTMLInputElement).value.trim(),
      icon: 'folder',
      fields: rawFields.map((name, i) => ({
        key: `f${i + 1}`,
        label_ru: name,
        label_en: name,
        type: 'text',
        filterable: i < 2,
        template_auto: true,
      })),
      statuses: { win_ru: 'Успех', win_en: 'Won', lose_ru: 'Отказ', lose_en: 'Lost', wait_ru: 'В работе', wait_en: 'Pending' },
    };
    await storage.saveSpace(sp);
    spaces = await storage.listSpaces();
    activeSpaceId = sp.id;
    resetFilters();
    (document.getElementById('sp-dlg') as HTMLDialogElement).close();
    renderAll();
    toast(T().saved);
  };

  document.getElementById('cmd-in')!.oninput = (e) => renderCmdResults((e.target as HTMLInputElement).value);
  document.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      openCmdPalette();
    }
  });

  const selBtn = document.getElementById('sel-copy')!;
  let lastSel = '';
  const hideSel = () => {
    selBtn.classList.remove('on');
    lastSel = '';
  };
  const checkSel = () => {
    const s = window.getSelection();
    if (!s || s.isCollapsed || !s.rangeCount) return hideSel();
    const txt = String(s).trim();
    const det = document.getElementById('det')!;
    const out = document.getElementById('t-out')!;
    const inDet = det.contains(s.anchorNode) && det.contains(s.focusNode);
    const inOut = out.contains(s.anchorNode) && out.contains(s.focusNode);
    if (!txt || (!inDet && !inOut)) return hideSel();
    const rect = s.getRangeAt(0).getBoundingClientRect();
    if (!rect.width && !rect.height) return hideSel();
    lastSel = txt;
    selBtn.classList.add('on');
    const bw = selBtn.offsetWidth || 150;
    const bh = selBtn.offsetHeight || 34;
    selBtn.style.left = `${Math.max(10, Math.min(window.innerWidth - bw - 10, rect.left + rect.width / 2 - bw / 2))}px`;
    selBtn.style.top = `${rect.top > bh + 14 ? rect.top - bh - 8 : Math.min(window.innerHeight - bh - 10, rect.bottom + 8)}px`;
  };
  selBtn.onmousedown = (e) => e.preventDefault();
  selBtn.onclick = () => {
    if (lastSel) copyText(lastSel, T().copiedSel);
    hideSel();
  };
  document.addEventListener('mouseup', () => window.setTimeout(checkSel, 10));
  document.addEventListener('scroll', hideSel, true);
}

async function boot(): Promise<void> {
  mountShell();
  storage = await createStorage();
  spaces = await storage.listSpaces();
  docs = await storage.listDocuments();
  views = await storage.listViews();
  snippets = await storage.listSnippets();
  activeSpaceId = spaces[0]?.id || '';
  wireEvents();
  renderAll();
}

boot();
