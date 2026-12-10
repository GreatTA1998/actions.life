<script>
  import { ui, t, langLabel, revertToEnglish } from '$lib/lang.svelte.js'
</script>

{#if ui.ready && ui.notice === 'pending'}
  <div class="lang-bubble" role="status">
    <p>
      {t('bubble.switched', ui.lang, { lang: langLabel(ui.lang, ui.lang) })}
    </p>
    <button type="button" onclick={revertToEnglish}>
      {t('bubble.revert', ui.lang)}
    </button>
  </div>
{/if}

<style>
  .lang-bubble {
    position: fixed;
    z-index: 40;
    right: 12px;
    bottom: 5.75rem;
    width: min(20rem, calc(100vw - 24px));
    padding: 12px;
    border: 1px solid #ccc;
    border-radius: 12px;
    background: #fff;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.12);
    box-sizing: border-box;
    overflow: visible;
  }

  .lang-bubble::after {
    content: '';
    position: absolute;
    right: 20px;
    bottom: -7px;
    width: 12px;
    height: 12px;
    background: #fff;
    border: solid #ccc;
    border-width: 0 1px 1px 0;
    transform: rotate(45deg);
  }

  .lang-bubble p {
    margin: 0 0 10px;
    font-size: 0.9375rem;
    line-height: 1.4;
    color: #374151;
  }

  .lang-bubble button {
    display: block;
    width: 100%;
    padding: 10px 8px;
    border: 0;
    border-radius: 8px;
    background: #eee;
    color: #111;
    font: inherit;
    font-size: 0.875rem;
    font-weight: 600;
    cursor: pointer;
  }

  .lang-bubble button:hover {
    filter: brightness(0.96);
  }
</style>
