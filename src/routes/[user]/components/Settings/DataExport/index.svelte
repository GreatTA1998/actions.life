<script>
  import ExportLists from './ExportLists.svelte'
  import ExportCalendar from './ExportCalendar.svelte'
  import MsSmartToyOutline from 'virtual:icons/material-symbols/smart-toy-outline'
  import McpConnectPopup from './McpConnectPopup.svelte'
  import { mcpSetupPrompt } from '$lib/utils/mcpSetupPrompt.ts'

  let { onFinish } = $props()

  let mcpPopupOpen = $state(false)

  let previewMD = $state('')
  let tokenEstimate = $state(0)

  const PREVIEW_LIMIT = 1500
  const CLIPBOARD_TOKEN_LIMIT = 15000

  function onExport (md) {
    previewMD = md
    tokenEstimate = Math.ceil(md.length / 4)
    
    if (tokenEstimate < CLIPBOARD_TOKEN_LIMIT) copy(md)
    else download(md)
  }

  function copy (data) {
    navigator.clipboard.writeText(data)
    onFinish('Copied to clipboard')
  }

  async function copySetupPrompt () {
    await navigator.clipboard.writeText(mcpSetupPrompt())
    onFinish('Copied setup prompt')
    mcpPopupOpen = true
  }

  function download (data) {
    const blob = new Blob([data], { type: 'text/markdown' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `export-${new Date().toISOString().slice(0, 10)}.md`
    a.click()
    URL.revokeObjectURL(url)
    onFinish('Downloaded')
  }
</script>

{#if mcpPopupOpen}
  <McpConnectPopup onClose={() => mcpPopupOpen = false} />
{/if}

<div style="display: flex; flex-direction: column; gap: 16px;">
  <div style="display: flex; gap: 12px; align-items: center; flex-wrap: wrap;">
    <ExportLists {onExport} />

    <ExportCalendar {onExport} />

    <button class="mcpButton" onclick={copySetupPrompt}>
      <MsSmartToyOutline style="font-size: 1.375rem" />
      <span class="flex flex-col items-start leading-tight">
        <span class="font-semibold">Connect AI via MCP</span>
        <span class="text-xs font-normal text-[var(--task-name-color)]">Copy setup prompt</span>
      </span>
    </button>
  </div>

  {#if previewMD}
    <div style="display: flex; flex-direction: column; gap: 8px;"> 
      <pre>{previewMD.slice(0, PREVIEW_LIMIT)}
<!-- pre gets affected by code formatting -->
<span style="font-style: italic;">~{tokenEstimate.toLocaleString()} tokens</span>{#if previewMD.length > PREVIEW_LIMIT} <span class="truncated">... ({(previewMD.length - PREVIEW_LIMIT).toLocaleString()} more chars)</span>{/if}
      </pre>
    </div>
  {/if}
</div>

<style>
  pre {
    background: #f5f5f5;
    padding: 12px;
    border-radius: 8px;
    font-size: 0.75rem;
    max-height: 200px;
    overflow: auto;
    white-space: pre-wrap;
    word-break: break-word;
  }

  .mcpButton {
    gap: 10px;
    padding: 7px 14px 7px 11px;
    color: var(--logo-twig-color);
    background: linear-gradient(135deg, #fff7f0, #f8e7d8);
    border: 1px solid rgb(179, 79, 27, 0.3);
    border-radius: 10px;
    font-size: 0.875rem;
  }

</style>
