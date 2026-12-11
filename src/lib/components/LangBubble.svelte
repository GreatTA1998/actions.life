<script>
  import { ui, t, setLang, revertToEnglish, orderedLangs } from '$lib/lang.svelte.js'
  import SegmentedSwitch from '$lib/components/SegmentedSwitch.svelte'

  const langs = orderedLangs()

  function pick (tag) {
    setLang(tag, { source: 'user' })
  }
</script>

{#if ui.ready && ui.notice === 'pending'}
  <div class="lang-bubble rounded-xl border border-black/10 bg-white p-3 pragmatic-shadow" role="status">
    <p class="mb-2.5 text-[0.9375rem] leading-snug text-gray-700">
      {t('bubble.switched', ui.lang, { lang: t(`lang.${ui.lang}`, ui.lang) })}
    </p>
    <div class="mb-2">
      <SegmentedSwitch
        options={langs.map(tag => ({ value: tag, label: t(`lang.${tag}`, ui.lang) }))}
        value={ui.lang}
        onchange={pick}
      />
    </div>
    <button
      type="button"
      class="mt-2 w-full rounded-md bg-black/5 px-2 py-2.5 text-sm font-semibold text-gray-700"
      onclick={revertToEnglish}
    >
      {t('bubble.revert', ui.lang)}
    </button>
  </div>
{/if}

<style>
  .lang-bubble {
    position: fixed;
    z-index: 40;
    right: 12px;
    bottom: 12px;
    width: min(20rem, calc(100vw - 24px));
    box-sizing: border-box;
  }
</style>
