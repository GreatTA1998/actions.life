<script>
  import { ui, setLang, t, SUPPORTED } from '$lib/lang.svelte.js'

  let open = $state(false)

  function pick (tag) {
    setLang(tag, { source: 'user' })
    open = false
  }

  function toggle () {
    open = !open
  }

  function onWindowClick (event) {
    if (!open) return
    const root = event.target?.closest?.('[data-lang-control]')
    if (!root) open = false
  }
</script>

<svelte:window onclick={onWindowClick} />

<div class="lang-control" data-lang-control>
  <button type="button" class="trigger" onclick={toggle}>
    <span class="sr">{t('nav.lang', ui.lang)}</span>
    <span class="abbr">{ui.lang === 'ja' ? 'JA' : 'EN'}</span>
  </button>

  {#if open}
    <div class="menu" role="listbox">
      {#each SUPPORTED as tag (tag)}
        <button
          type="button"
          role="option"
          class={{ on: ui.lang === tag }}
          aria-selected={ui.lang === tag}
          onclick={() => pick(tag)}
        >
          {t(`lang.${tag}`, ui.lang)}
        </button>
      {/each}
    </div>
  {/if}
</div>

<style>
  .lang-control {
    position: relative;
    display: inline-flex;
    align-items: center;
    justify-content: center;
  }

  .trigger {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 40px;
    height: 40px;
    padding: 0 8px;
    border: 0;
    border-radius: 12px;
    background: transparent;
    color: #6b7280;
    font: inherit;
    font-size: 0.75rem;
    font-weight: 600;
    letter-spacing: 0.04em;
    cursor: pointer;
  }

  .abbr {
    line-height: 1;
  }

  .sr {
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    margin: -1px;
    overflow: hidden;
    clip: rect(0, 0, 0, 0);
    white-space: nowrap;
    border: 0;
  }

  .menu {
    position: absolute;
    right: 0;
    bottom: calc(100% + 6px);
    z-index: 5;
    min-width: 8.5rem;
    overflow: hidden;
    border: 1px solid #ccc;
    border-radius: 8px;
    background: #fff;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.12);
  }

  .menu button {
    display: block;
    width: 100%;
    padding: 8px 12px;
    border: 0;
    border-bottom: 1px solid #eee;
    background: #fff;
    color: #374151;
    font: inherit;
    font-size: 0.875rem;
    text-align: left;
    cursor: pointer;
  }

  .menu button:last-child {
    border-bottom: 0;
  }

  .menu button.on {
    font-weight: 600;
    background: rgba(180, 180, 180, 0.2);
  }
</style>
