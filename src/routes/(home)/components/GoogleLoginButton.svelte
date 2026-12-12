<script>
  import GoogleLogo from '$lib/components/GoogleLogo.svelte'
  import { requestGoogleSignIn } from '$lib/features/google-calendar/GIS.js'
  import { t, ui } from '$lib/lang.svelte.ts'
</script>

<button
  onclick={requestGoogleSignIn}
  class="inline-flex items-center gap-1.5 rounded-full border border-solid border-black/20 bg-transparent px-3.5 py-2.5 text-sm leading-none tracking-[-0.015em] text-gray-500"
>
  <span class="size-3.5 shrink-0">
    <GoogleLogo />
  </span>
  {t('home.google', ui.lang)}
</button>
