<script lang="ts">
  import NewBasePopup from '$lib/components/NewBasePopup.svelte'

  let { onClose }: { onClose: () => void } = $props()

  const setupPrompt = 'Set me up on actions.life: ' + window.location.origin + '/mcp.md'
  let copied = $state(false)

  async function copySetupPrompt () {
    await navigator.clipboard.writeText(setupPrompt)
    copied = true
  }
</script>

<NewBasePopup onExit={onClose}>
  <div class="flex w-screen max-w-[26rem] flex-col gap-4 p-5 text-sm">
    <h2 class="text-lg font-semibold">Connect your AI</h2>
    <p>Copy &amp; paste this to your AI agent</p>
    <pre class="whitespace-pre-wrap rounded-md bg-black/5 p-3 text-xs">{setupPrompt}</pre>
    <div class="flex justify-end gap-2">
      <button class="rounded-md px-4 py-2 font-medium text-white bg-[var(--logo-twig-color)]" onclick={copySetupPrompt}>
        {copied ? 'Copied' : 'Copy prompt'}
      </button>
      <button class="rounded-md px-4 py-2 font-medium text-white" style:background-color="grey" onclick={onClose}>
        Done
      </button>
    </div>
  </div>
</NewBasePopup>
