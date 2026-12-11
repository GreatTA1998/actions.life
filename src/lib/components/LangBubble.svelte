<script>
  import { ui, t, setLang, revertToEnglish, orderedLangs } from '$lib/lang.svelte.js'

  const langs = orderedLangs()

  function pick (tag) {
    setLang(tag, { source: 'user' })
  }
</script>

{#if ui.ready && ui.notice === 'pending'}
  <div class="lang-bubble" role="status">
    <p>
      {t('bubble.switched', ui.lang, { lang: t(`lang.${ui.lang}`, ui.lang) })}
    </p>
    <div class="picks">
      {#each langs as tag (tag)}
        <button type="button" class={{ on: ui.lang === tag }} onclick={() => pick(tag)}>
          {t(`lang.${tag}`, ui.lang)}
        </button>
      {/each}
    </div>
    <button type="button" class="revert" onclick={revertToEnglish}>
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
    padding: 12px;
    border: 1px solid #ccc;
    border-radius: 12px;
    background: #fff;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.12);
    box-sizing: border-box;
  }

  .lang-bubble p {
    margin: 0 0 10px;
    font-size: 0.9375rem;
    line-height: 1.4;
    color: #374151;
  }

  .picks {
    display: flex;
    gap: 4px;
    margin-bottom: 8px;
  }

  .picks button,
  .revert {
    border: 0;
    border-radius: 8px;
    font: inherit;
    font-size: 0.875rem;
    font-weight: 600;
    cursor: pointer;
  }

  .picks button {
    flex: 1;
    padding: 8px;
    background: #f3f4f6;
    color: #6b7280;
  }

  .picks button.on {
    background: #eee;
    color: #111;
  }

  .revert {
    display: block;
    width: 100%;
    padding: 10px 8px;
    background: #eee;
    color: #111;
  }

  .revert:hover,
  .picks button:hover {
    filter: brightness(0.96);
  }
</style>
