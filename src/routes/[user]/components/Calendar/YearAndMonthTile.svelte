<script>
  import { isCompact, timestampsColumnWidth, compactTimeAxisWidth } from './store.js'
  import { trackWidth } from '$lib/utils/svelteActions.js'
  import { HEIGHTS } from '$lib/utils/constants.js'
  import { ui } from '$lib/lang.svelte.ts'

  let {
    viewportLeft,
    originDT,
    height
  } = $props()

  let currentDT = $derived(viewportLeft ? originDT.plus({ days: viewportLeft }) : originDT)
  let monthLabel = $derived($isCompact ? currentDT.toFormat('M') : currentDT.setLocale(ui.lang).toLocaleString({ month: 'short' }))
</script>

<div 
  class={['absolute top-0 left-0 z-3 select-none bg-[var(--cal-bg)]']}
  style:height="{height}px"
  style:width="{$timestampsColumnWidth}px"
  style:border-right="1px solid var(--faint-color)"
  style:box-shadow="0 3px 3px -2px rgba(0, 0, 0, 0.1)"
>
  <div 
    class={[
      'flex justify-center gap-y-0.5 text-md text-neutral-700',
      $isCompact
        ? 'flex-row mt-[8px] ml-0'
        : 'flex-col text-center'
    ]}
    style:margin-top={$isCompact ? '' : `${HEIGHTS.ROOT_DROPZONE}rem`}
  >
    <div use:trackWidth={width => $compactTimeAxisWidth = width} class="uppercase self-center shrink-0 min-w-[2ch] px-1 text-center whitespace-nowrap tabular-nums">
      {monthLabel}
    </div>
    {#if !$isCompact}
      <div>
        {currentDT.toFormat('yyyy')}
      </div>
    {/if}
  </div>
</div>