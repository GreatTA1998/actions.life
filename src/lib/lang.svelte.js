import { Settings } from 'luxon'

export const LANG_KEY = 'al-lang'
export const NOTICE_KEY = 'al-lang-notice' // 'pending' | 'done'
export const SUPPORTED = /** @type {const} */ (['en', 'ja', 'zh-TW'])

/** @typedef {'en'|'ja'|'zh-TW'} Lang */

export const ui = $state({
  lang: /** @type {Lang} */ ('en'),
  notice: /** @type {'pending'|'done'|'unset'} */ ('unset'),
  ready: false
})

/** en, ja, zh-TW — index matches SUPPORTED */
/** @type {Record<string, [string, string, string]>} */
const S = {
  'home.headline': ['The zone of reliable execution', '確実に実行できるゾーン', '可靠執行的地帶'],
  'home.prose': [
    'See the full picture of your commitments. Reminders, events and projects all on one page.',
    '約束ごとを一目で。リマインダー・予定・プロジェクトを、すべて1ページに。',
    '一眼掌握所有承諾。提醒、行程與專案，全都在同一頁。'
  ],
  'home.google': ['Continue with Google', 'Googleで続ける', '使用 Google 繼續'],
  'home.unsupported': [
    'WARNING: Unsupported browser. Please use the latest Chrome or Safari (iOS 26 or newer).',
    '警告: 非対応のブラウザです。最新の Chrome か Safari（iOS 26以降）を使ってください。',
    '警告：不支援的瀏覽器。請使用最新版 Chrome 或 Safari（iOS 26 以上）。'
  ],
  'home.loadingDemo': ['Loading demo account...', 'デモアカウントを読み込み中...', '正在載入示範帳號...'],
  'home.card.create': ['Click to create tasks', 'クリックしてタスクを作成', '點一下就能建立任務'],
  'home.card.drag': ['Drag to move and schedule', 'ドラッグして移動・予定を入れる', '拖曳來移動並排程'],
  'home.card.connect': ['Customize and integrate', 'カスタムと連携', '自訂與整合'],
  'home.tutorial': ['In-depth tutorial', '詳しいチュートリアル', '深入教學'],
  'footer.inOffice': ['In Tokyo office', '東京オフィス対応中', '東京辦公室服務中'],
  'footer.outOffice': ['Out of office', 'オフィス時間外', '非辦公時間'],
  'footer.localTime': ['local time', '現地時間', '當地時間'],
  'footer.privacy': ['Privacy', 'プライバシー', '隱私權'],
  'footer.terms': ['Terms', '利用規約', '服務條款'],
  'bubble.switched': ['Page switched to {lang}', 'ページを{lang}に切り替えました', '已將頁面切換為{lang}'],
  'bubble.revert': ['Revert to English', '英語に戻す', '還原為英文'],
  'lang.en': ['English', 'English', 'English'],
  'lang.ja': ['日本語', '日本語', '日本語'],
  'lang.zh-TW': ['中文', '中文', '中文']
}

/**
 * Map BCP-47 / stored tags → Lang.
 * zh-TW / zh-Hant / zh-HK / zh-* → zh-TW (Simplified Chinese out of scope).
 * @param {string} [tag]
 * @returns {Lang | null}
 */
export function resolveLang (tag) {
  if (!tag) return null
  const raw = String(tag).toLowerCase()
  if (raw === 'zh-tw' || raw.startsWith('zh-hant') || raw.startsWith('zh-hk') || raw === 'zh' || raw.startsWith('zh-')) {
    return 'zh-TW'
  }
  const primary = raw.split('-')[0]
  return primary === 'en' || primary === 'ja' ? primary : null
}

/** @returns {Lang} */
export function detectBrowserLang () {
  if (typeof navigator === 'undefined') return 'en'
  return resolveLang(navigator.languages?.[0] || navigator.language) || 'en'
}

/** Detected (if supported) first, then the rest in SUPPORTED order. */
export function orderedLangs (detected = detectBrowserLang()) {
  const first = resolveLang(detected) || 'en'
  return /** @type {Lang[]} */ ([first, ...SUPPORTED.filter(l => l !== first)])
}

/** Supported non-en browser lang, else English. */
export function offerLang (detected = detectBrowserLang()) {
  const lang = resolveLang(detected)
  return lang && lang !== 'en' ? lang : 'en'
}

/** @param {string} key */
function read (key) {
  try {
    return (localStorage.getItem(key) || '').trim() || null
  } catch {
    return null
  }
}

/** @param {string} key @param {string} val */
function write (key, val) {
  try {
    localStorage.setItem(key, val)
  } catch { /* ignore */ }
}

/** @param {Lang} lang */
export function applyLangDom (lang) {
  if (typeof document !== 'undefined') document.documentElement.lang = lang
  Settings.defaultLocale = lang
}

/**
 * @param {string} tag
 * @param {{ source: 'auto'|'user' }} opts
 */
export function setLang (tag, { source }) {
  const lang = resolveLang(tag) || 'en'
  ui.lang = lang
  applyLangDom(lang)
  write(LANG_KEY, lang)
  if (source === 'user') {
    ui.notice = 'done'
    write(NOTICE_KEY, 'done')
  } else if (lang !== 'en') {
    ui.notice = 'pending'
    write(NOTICE_KEY, 'pending')
  }
}

export function revertToEnglish () {
  setLang('en', { source: 'user' })
}

export function dismissNotice () {
  ui.notice = 'done'
  write(NOTICE_KEY, 'done')
}

/** Call once on the client. Idempotent via ui.ready. */
export function initLang () {
  if (ui.ready || typeof window === 'undefined') return
  const saved = resolveLang(read(LANG_KEY) || '')
  if (saved) {
    ui.lang = saved
    applyLangDom(saved)
    const n = read(NOTICE_KEY)
    ui.notice = n === 'pending' || n === 'done' ? n : 'done'
  } else {
    const offered = offerLang()
    setLang(offered, { source: offered === 'en' ? 'user' : 'auto' })
  }
  ui.ready = true
}

/**
 * @param {string} key
 * @param {string} [lang]
 * @param {Record<string, string | number>} [vars]
 */
export function t (key, lang = ui.lang, vars) {
  const row = S[key]
  const i = SUPPORTED.indexOf(/** @type {Lang} */ (lang))
  let s = row ? (row[i] ?? row[0]) : key
  if (vars) {
    for (const [k, v] of Object.entries(vars)) s = s.split(`{${k}}`).join(String(v))
  }
  return s
}
