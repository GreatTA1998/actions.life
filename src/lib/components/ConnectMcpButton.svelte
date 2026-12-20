<script lang="ts">
  import NewBasePopup from '$lib/components/NewBasePopup.svelte'
  import MsSmartToyOutline from 'virtual:icons/material-symbols/smart-toy-outline'

  let props: { compact?: boolean } = $props()
  let popupOpen = $state(false)
  let copied = $state(false)
  let setupPrompt = $state('')

  function openPopup () {
    setupPrompt = 'Set me up on actions.life: ' + window.location.origin + '/mcp.md'
    popupOpen = true
  }

  async function copySetupPrompt () {
    await navigator.clipboard.writeText(setupPrompt)
    copied = true
  }
</script>

<button
  class={[
    'flex items-center self-start font-semibold text-[var(--logo-twig-color)] bg-[linear-gradient(135deg,#fff7f0,#f8e7d8)] border border-solid border-[rgb(179,79,27,0.3)]',
    props.compact ? 'gap-[6px] px-[8px] py-[4px] text-[0.75rem] rounded-[6px] whitespace-nowrap' : 'gap-[10px] py-[7px] pl-[11px] pr-[14px] text-[0.875rem] rounded-[10px]'
  ]}
  onclick={openPopup}
>
  <MsSmartToyOutline style="font-size: {props.compact ? '1rem' : '1.375rem'}" />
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
        <button class="rounded-md px-4 py-2 font-medium text-white" style:background-color="grey" onclick={() => popupOpen = false}>
          Done
        </button>
      </div>
    </div>
  </NewBasePopup>
{/if}
