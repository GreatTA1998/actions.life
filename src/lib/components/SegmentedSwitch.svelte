<script lang="ts" generics="T">
  let props: {
    options: { value: T, label: string }[]
    value: T
    onchange: (value: T) => void
  } = $props()
</script>

<div class="flex w-fit rounded-lg border border-solid border-black/5 bg-black/5">
  {#each props.options as option (option.value)}
    <button
      type="button"
      class={[
        'rounded-md px-4 py-1 text-sm font-medium text-gray-600',
        props.value === option.value && 'bg-white core-shadow cast-shadow'
      ]}
      onclick={() => props.onchange(option.value)}
    >
      {option.label}
    </button>
  {/each}
</div>
