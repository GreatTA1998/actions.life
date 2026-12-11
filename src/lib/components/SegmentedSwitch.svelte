<script>
  let {
    options,
    value = $bindable(),
    onchange
  } = $props()
</script>

<div class="flex w-fit rounded-lg border border-solid border-black/5 bg-black/5">
  {#each options as opt (opt.value)}
    <button
      type="button"
      class={[
        'rounded-md px-4 py-1 text-sm font-medium text-gray-600',
        value === opt.value && 'bg-white core-shadow cast-shadow'
      ]}
      onclick={() => {
        value = opt.value
        onchange?.(opt.value)
      }}
    >
      {opt.label}
    </button>
  {/each}
</div>
