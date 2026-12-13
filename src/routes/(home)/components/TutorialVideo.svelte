<script lang="ts">
  import type MuxPlayer from './MuxPlayer.svelte'
  import { lazyCallable } from '$lib/utils/svelteActions.js'
  const ID = '8023clBAWKJVnN024ccjV2KZgOq1gVXotRnhzTBQOb2Rg'
  let Player = $state<typeof MuxPlayer>()

</script>

<section {@attach lazyCallable(() => import('./MuxPlayer.svelte').then(m => Player = m.default), { once: true, rootMargin: '200px', threshold: 0 })} class="mx-auto mt-28 w-full max-w-3xl">
  {#if Player}
    <Player playbackID={ID} title="actions.life in-depth tutorial" />
  {:else}
    <img
      class="aspect-video w-full rounded-2xl object-cover"
      src="https://image.mux.com/{ID}/thumbnail.webp?width=1200"
      loading="lazy"
    />
  {/if}
</section>
