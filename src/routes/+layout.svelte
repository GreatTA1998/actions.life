<script>
  import { reportError } from '$lib/utils/errors.js'
  import { goto } from '$app/navigation'
  import { loadSounds } from '$lib/features/audio.js'
  import { loading, user, authUser, authChecked, loggedIn, initialDataReady, activeView, firebaseAuth } from '$lib/store'
  import { page } from '$app/state'
  import { onAuthStateChanged } from 'firebase/auth'
  import { onMount } from 'svelte'
  import { translateJSConstantsToCSSVariables } from '$lib/utils/constants.js'
  import { fade } from 'svelte/transition'
  import LoadingLogo from '$lib/components/LoadingLogo.svelte'
  import '@fontsource-variable/inter'
  import 'virtual:uno.css'
  import 'normalize.css/normalize.css'
  import '$lib/styles/variables.css'
  import '$lib/styles/view-transitions.css'
  import '$lib/styles/reset.css'
  import '$lib/styles/utility.css'

  let { children } = $props()

  $effect(() => {
    if ($authChecked && $loggedIn && $user.email && $initialDataReady) {
      loading.set(false)
    }
  })

  onMount(() => {    
    // Lab must render even when Firebase auth is unreachable (offline reopen)
    if (page.url.pathname.startsWith('/pwa-lab')) {
      loading.set(false)
    }

    loadSounds()

    translateJSConstantsToCSSVariables()

    onAuthStateChanged($firebaseAuth, onResult, onError)
  })

  async function onResult (resultUser) {
    authChecked.set(true) // from cookie, takes around 300 - 500ms
    authUser.set($firebaseAuth.currentUser)

    // PWA proof-of-concept lab must stay reachable without auth / redirects
    if (page.url.pathname.startsWith('/pwa-lab')) {
      loading.set(false)
      return
    }

    if (page.url.pathname.startsWith('/auth/callback')) {
      loading.set(false)
      // let /auth/callback/+page.svelte handle redirecting
    }

    else if (page.url.pathname.startsWith('/oauth/authorize')) {
      loading.set(false)
      loggedIn.set(Boolean(resultUser))
    }

    else if (page.url.pathname.startsWith('/auth')) {
      loading.set(false)
    }
  
    else if (!resultUser) {
      goto('/')
      loading.set(false)
      loggedIn.set(false)
      initialDataReady.set(false)
      user.set({})
      activeView.set('CALENDAR')
    } 

    else if (resultUser.isAnonymous) {
      goto('/', { noScroll: true }) // otherwise new visitor gets scroll reset to top when anonymousLogin resolves
      loading.set(false)
      loggedIn.set(true)
    }
    
    else if (resultUser.email) {
      goto('/' + $authUser.uid)
      loggedIn.set(true)
      // <UserAppInstance/> above will later set `initialDataReady = true`
    }
  }

  async function onError (error) {
    reportError({
      subject: 'onAuthStateChanged () failed',
      content: `code: ${error.code ?? ''}\nmessage: ${error.message}\nstack: ${error.stack ?? ''}`
    })
  }
</script>

<div class="relative z-0">
  {@render children()}
</div>

{#if $loading}
  <div transition:fade class={['center', 'w-screen h-screen bg-[var(--offwhite-bg)]']}>

  </div>
{/if}

{#if $loading} <!-- must be separate from the transition block -->
  <LoadingLogo />
{/if}

<style>
  .center {
    position: absolute;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
  }
</style>