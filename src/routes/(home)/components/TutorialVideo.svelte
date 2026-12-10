<script>
  import { t, ui } from '$lib/lang.svelte.js'
</script>

<section class="mx-auto mt-28 w-full max-w-3xl text-center">
  <h2 class="m-0 text-lg font-medium leading-snug tracking-[-0.02em] text-gray-600">
    {t('home.tutorial', ui.lang)}
  </h2>
  <div class="relative mt-6 aspect-video w-full overflow-hidden">
    <iframe
      class="absolute inset-0 size-full border-0"
      src="https://www.youtube-nocookie.com/embed/SmrK_Ni918o"
      title="actions.life in-depth tutorial"
      loading="lazy"
      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
      referrerpolicy="strict-origin-when-cross-origin"
      allowfullscreen
    ></iframe>
  </div>
</section>
