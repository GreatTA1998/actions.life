<script lang="ts" generics="T">
  let props: {
    options: { value: T, label: string }[]
    value: T
    onchange: (value: T) => void
  } = $props()
</script>

<div class="flex w-fit rounded-lg border border-solid border-black/5 bg-black/5">
  {#each props.options as opt (opt.value)}
    <button
      type="button"
      class={[
        'rounded-md px-4 py-1 text-sm font-medium text-gray-600',
        props.value === opt.value && 'bg-white core-shadow cast-shadow'
      ]}
      onclick={() => props.onchange(opt.value)}
    >
      {opt.label}
    </button>
  {/each}
</div>
