<script lang="ts">
  import NewBasePopup from '$lib/components/NewBasePopup.svelte'
  import MsSmartToyOutline from 'virtual:icons/material-symbols/smart-toy-outline'

  let props: { compact?: boolean } = $props()
  let popupOpen = $state(false)
  let copied = $state(false)
  let setupPrompt = $state('')

  function openPopup () {
    setupPrompt = 'Set me up on actions.life: ' + window.location.origin + '/mcp.md'
    copied = false
    popupOpen = true
  }

  async function copySetupPrompt () {
    await navigator.clipboard.writeText(setupPrompt)
    copied = true
  }
</script>

<button
  class={[
    'flex items-center self-start whitespace-nowrap border border-solid border-[#dadce0] bg-white font-medium text-[#3c4043]',
    props.compact ? 'gap-1.5 rounded px-2 py-1 text-xs' : 'gap-2 rounded-md px-3 py-1.5 text-sm'
  ]}
  onclick={openPopup}
>
  <MsSmartToyOutline style="font-size: {props.compact ? '1rem' : '1.125rem'}" />
  <span>Connect MCP server</span>
</button>

{#if popupOpen}
  <NewBasePopup onExit={() => popupOpen = false}>
    <div class="flex w-screen max-w-[26rem] flex-col gap-4 p-5 text-sm">
      <h2 class="text-lg font-semibold">Copy &amp; paste this to your AI agent</h2>
      <pre class="whitespace-pre-wrap rounded-md bg-black/5 p-3 text-xs">{setupPrompt}</pre>
      <div class="flex justify-end gap-2">
        <button class="rounded-md px-4 py-2 font-medium text-white bg-[var(--logo-twig-color)]" onclick={copySetupPrompt}>
          {copied ? 'Copied' : 'Copy prompt'}
        </button>
        <button class="rounded-md px-4 py-2 font-medium text-white bg-[grey]" onclick={() => popupOpen = false}>
          Done
        </button>
      </div>
    </div>
  </NewBasePopup>
{/if}
