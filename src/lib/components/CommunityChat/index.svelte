<script>
  import Message from '$lib/db/models/Message.js'
  import RecursiveMessage from './RecursiveMessage.svelte'
  import CommunityChatComposer from './NewMessage.svelte'
  import { onMount } from 'svelte'

  let roots = $state([])
  let scrollParent = $state(null)

  onMount(() => {
    const stopRootListen = Message.listenByParent('', messages => roots = messages)
    return stopRootListen
  })

  $effect(() => {
    if (roots.length) {
      scrollParent.scrollTop = scrollParent.scrollHeight
    }
  })
</script>

<div>
  <div bind:this={scrollParent} class="max-h-[min(360px,80dvh)] overflow-y-auto">
    {#each roots as message (message.id)}
      <RecursiveMessage {message} />
    {/each}
  </div>
  <CommunityChatComposer parentID='' />
</div>
