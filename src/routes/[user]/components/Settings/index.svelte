<script>
  import CommunityChat from '$lib/components/CommunityChat/index.svelte'
  import ModeSettings from './ModeSettings.svelte'
  import DensitySettings from './DensitySettings.svelte'
  import FontScaleSettings from './FontScaleSettings.svelte'
  import ColorSettings from './ColorSettings.svelte'
  import PhotoSettings from './PhotoSettings.svelte'
  import IconBrowser from '../Templates/components/IconsDisplay/IconBrowser.svelte'
  import GridlineSettings from './GridlineSettings.svelte'
  import DataExport from './DataExport/index.svelte'
  import AddAccount from '$lib/features/google-calendar/AddAccount.svelte'
  import GCalDashboard from '$lib/features/google-calendar/GCalDashboard.svelte'
  import GithubButton from '$lib/components/GithubButton.svelte'
  import { exportBtn } from '$lib/styles/reused.module.css'
  import { signOut } from 'firebase/auth'
  import { user, firebaseAuth } from '$lib/store'
  import { ui, setLang, t, SUPPORTED } from '$lib/lang.svelte.js'
  import { NAV_FEATURES } from '$lib/navFeatures.js'
  import { getContext } from 'svelte'

  const { User } = getContext('app')

  async function handleLogoClick() {
    await signOut($firebaseAuth)
    window.location.href = '/'
  }

  let statusMessage = $state('')

  const settingsGroup = 'shrink-0 flex flex-col gap-y-4 p-[16px] bg-[var(--navbar-bg-color)]'
  const chipRow = 'flex w-fit gap-1 rounded-lg border border-solid border-black/5 bg-black/5 p-1'
  const chip = (on) => ['rounded-md px-3 py-1 text-sm font-medium', on ? 'bg-white text-gray-700 core-shadow cast-shadow' : 'text-gray-400']
</script>

<div class="flex h-full flex-col overflow-y-auto bg-[rgb(235,235,235)]">
  <div class="flex flex-col gap-3">
    <div class={settingsGroup}>
      <h2>App</h2>
      <div class="flex flex-wrap items-center gap-3">
        <div class={chipRow}>
          {#each SUPPORTED as tag (tag)}
            <button onclick={() => setLang(tag, { source: 'user' })} class={chip(ui.lang === tag)}>{t(`lang.${tag}`, ui.lang)}</button>
          {/each}
        </div>
        <ColorSettings />
      </div>
      <ModeSettings />
      <FontScaleSettings />
    </div>

    <div class={settingsGroup}>
      <h2>Calendar</h2>
      <DensitySettings />
      <GridlineSettings />
      <AddAccount />
      <GCalDashboard />
    </div>

    <div class={settingsGroup}>
      <h2>Features</h2>
      <div class="flex flex-wrap gap-2">
        {#each NAV_FEATURES as { key, label, Icon } (key)}
          <button onclick={() => User.update({ [key]: $user[key] === false })} class={['inline-flex items-center gap-1.5 rounded-md border border-solid border-black/5 px-3 py-1.5 text-sm font-medium', $user[key] !== false ? 'bg-white text-gray-700 core-shadow cast-shadow' : 'bg-black/5 text-gray-400']}>
            <Icon style="font-size: 1.25rem" />
            {label}
          </button>
        {/each}
      </div>
    </div>

    <div class={settingsGroup}>
      <h2>Icons</h2>
      <IconBrowser gridClass="gap-1 mb-3" />
    </div>

    <div class={settingsGroup}>
      <h2>Photo</h2>
      <PhotoSettings />
    </div>

    <div class={settingsGroup}>
      <div class="flex items-center gap-x-3">
        <h2>Data</h2>
        <span class="text-sm text-[var(--success-color)]">{statusMessage}</span>
      </div>
      <DataExport onFinish={message => statusMessage = message}/>
    </div>

    <div class={settingsGroup}>
      <h2>Community Chat</h2>
      <CommunityChat />
    </div>

    <div class="flex shrink-0 items-center gap-3 p-[16px] pb-24">
      <GithubButton />
      <button class={exportBtn} onclick={handleLogoClick}>Sign out</button>
    </div>
  </div>
</div>

<style>
  h2 {
    font-size: 1rem;
    font-weight: 600;
  }
</style>
