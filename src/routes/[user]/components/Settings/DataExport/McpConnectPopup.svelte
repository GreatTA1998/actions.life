<script lang="ts">
  import NewBasePopup from '$lib/components/NewBasePopup.svelte'
  import { mcpSetupPrompt } from '$lib/utils/mcpSetupPrompt.ts'

  let { onClose }: { onClose: () => void } = $props()

  const setupPrompt = mcpSetupPrompt()
  let copied = $state(false)

  async function copySetupPrompt () {
    await navigator.clipboard.writeText(setupPrompt)
    copied = true
  }
</script>

<NewBasePopup onExit={onClose}>
  <div class="flex w-screen max-w-[26rem] flex-col gap-4 p-5 text-sm">
    <h2 class="text-lg font-semibold">Connect your AI</h2>
    <p>Paste this prompt into your AI assistant and it will help you connect:</p>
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
