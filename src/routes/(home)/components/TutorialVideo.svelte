<script>
  const ID = '8023clBAWKJVnN024ccjV2KZgOq1gVXotRnhzTBQOb2Rg'
  let Player = $state(null)

  function lazy (node) {
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return
      io.disconnect()
      import('./MuxPlayer.svelte').then(m => Player = m.default)
    }, { rootMargin: '200px' })
    io.observe(node)
    return () => io.disconnect()
  }
</script>

<section {@attach lazy} class="mx-auto mt-28 w-full max-w-3xl">
  {#if Player}
    <Player playbackID={ID} title="actions.life in-depth tutorial" />
  {:else}
    <img
      class="aspect-video w-full rounded-2xl object-cover"
      src="https://image.mux.com/{ID}/thumbnail.webp?width=1200"
      alt=""
      loading="lazy"
    />
  {/if}
</section>
