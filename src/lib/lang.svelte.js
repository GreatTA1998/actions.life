export const LANG_KEY = 'al-lang'
export const NOTICE_KEY = 'al-lang-notice' // 'pending' | 'done'
export const SUPPORTED = /** @type {const} */ (['en', 'ja'])

/** @typedef {'en'|'ja'} Lang */

export const ui = $state({
  lang: /** @type {Lang} */ ('en'),
  notice: /** @type {'pending'|'done'|'unset'} */ ('unset'),
  ready: false
})

/** @type {Record<string, [string, string]>} */
const S = {
  'home.headline': ['The zone of reliable execution', '確実に実行できるゾーン'],
  'home.prose': [
    'See the full picture of your commitments. Reminders, events and projects all on one page.',
    '約束ごとを一目で。リマインダー・予定・プロジェクトを、すべて1ページに。'
  ],
  'home.google': ['Continue with Google', 'Googleで続ける'],
  'home.unsupported': [
    'WARNING: Unsupported browser. Please use the latest Chrome or Safari (iOS 26 or newer).',
    '警告: 非対応のブラウザです。最新の Chrome か Safari（iOS 26以降）を使ってください。'
  ],
  'home.loadingDemo': ['Loading demo account...', 'デモアカウントを読み込み中...'],
  'home.card.create': ['Click to create tasks', 'クリックしてタスクを作成'],
  'home.card.drag': ['Drag to move and schedule', 'ドラッグして移動・予定を入れる'],
  'home.card.connect': ['Customize and integrate', 'カスタムと連携'],
  'home.tutorial': ['In-depth tutorial', '詳しいチュートリアル'],
  'footer.inOffice': ['In Tokyo office', '東京オフィス対応中'],
  'footer.outOffice': ['Out of office', 'オフィス時間外'],
  'footer.localTime': ['local time', '現地時間'],
  'footer.privacy': ['Privacy', 'プライバシー'],
  'footer.terms': ['Terms', '利用規約'],
  'bubble.switched': ['Page switched to {lang}', 'ページを{lang}に切り替えました'],
  'bubble.revert': ['Revert to English', '英語に戻す'],
  'nav.lang': ['Language', '言語'],
  'lang.en': ['English', 'English'],
  'lang.ja': ['日本語', '日本語']
}

/** @returns {string} */
export function detectBrowserLang () {
  if (typeof navigator === 'undefined') return 'en'
  const raw = (navigator.languages?.[0] || navigator.language || 'en').toLowerCase()
  return raw.split('-')[0] || 'en'
}

/**
 * @param {string} tag
 * @returns {Lang | null}
 */
export function isSupported (tag) {
  if (!tag) return null
  const primary = String(tag).toLowerCase().split('-')[0]
  return /** @type {Lang[]} */ ([...SUPPORTED]).includes(/** @type {Lang} */ (primary))
    ? /** @type {Lang} */ (primary)
    : null
}

/**
 * Supported non-en browser lang, else English.
 * @param {string} [detected]
 * @returns {Lang}
 */
export function offerLang (detected = detectBrowserLang()) {
  const supported = isSupported(detected)
  return supported && supported !== 'en' ? supported : 'en'
}

/** @returns {Lang | null} */
export function getSavedLang () {
  try {
    const v = (localStorage.getItem(LANG_KEY) || '').trim()
    return isSupported(v)
  } catch {
    return null
  }
}

/** @returns {'pending'|'done'|null} */
export function getNotice () {
  try {
    const v = (localStorage.getItem(NOTICE_KEY) || '').trim()
    if (v === 'pending' || v === 'done') return v
    return null
  } catch {
    return null
  }
}

/** @param {Lang} lang */
export function applyLangDom (lang) {
  if (typeof document === 'undefined') return
  document.documentElement.lang = lang
}

/**
 * @param {string} tag
 * @param {{ source: 'auto'|'user' }} opts
 */
export function setLang (tag, { source }) {
  const lang = isSupported(tag) || 'en'
  ui.lang = lang
  applyLangDom(lang)

  try {
    localStorage.setItem(LANG_KEY, lang)
  } catch { /* ignore */ }

  if (source === 'user') {
    ui.notice = 'done'
    try {
      localStorage.setItem(NOTICE_KEY, 'done')
    } catch { /* ignore */ }
  } else if (lang !== 'en') {
    ui.notice = 'pending'
    try {
      localStorage.setItem(NOTICE_KEY, 'pending')
    } catch { /* ignore */ }
  }
}

export function revertToEnglish () {
  setLang('en', { source: 'user' })
}

export function dismissNotice () {
  ui.notice = 'done'
  try {
    localStorage.setItem(NOTICE_KEY, 'done')
  } catch { /* ignore */ }
}

/** Call once on the client. Idempotent via ui.ready. */
export function initLang () {
  if (ui.ready) return
  if (typeof window === 'undefined') return

  const saved = getSavedLang()
  if (saved) {
    ui.lang = saved
    applyLangDom(saved)
    ui.notice = getNotice() || 'done'
    ui.ready = true
    return
  }

  const offered = offerLang()
  if (offered === 'en') {
    setLang('en', { source: 'user' })
  } else {
    setLang(offered, { source: 'auto' })
  }
  ui.ready = true
}

/**
 * @param {string} key
 * @param {string} [lang]
 * @param {Record<string, string | number>} [vars]
 */
export function t (key, lang = ui.lang, vars) {
  const pair = S[key]
  let s = pair ? (lang === 'ja' ? pair[1] : pair[0]) : key
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      s = s.split(`{${k}}`).join(String(v))
    }
  }
  return s
}

/**
 * @param {string} tag
 * @param {string} [inLang]
 */
export function langLabel (tag, inLang = tag) {
  const pair = S[`lang.${tag}`]
  if (pair) return inLang === 'ja' ? pair[1] : pair[0]
  try {
    return new Intl.DisplayNames([inLang], { type: 'language' }).of(tag) || tag
  } catch {
    return tag
  }
}
