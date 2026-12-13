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
  import SimpleToggle from '$lib/components/SimpleToggle.svelte'
  import SegmentedSwitch from '$lib/components/SegmentedSwitch.svelte'
  import { exportBtn } from '$lib/styles/reused.module.css'
  import { signOut } from 'firebase/auth'
  import { user, firebaseAuth } from '$lib/store'
  import { ui, setLang, t, orderedLangs } from '$lib/lang.svelte.ts'
  import { NAV_FEATURES } from '$lib/utils/navFeatures.ts'
  import { getContext } from 'svelte'

  const { User } = getContext('app')
  const langs = orderedLangs()

  async function handleLogoClick() {
    await signOut($firebaseAuth)
    window.location.href = '/'
  }

  let statusMessage = $state('')

  const settingsGroup = 'shrink-0 flex flex-col gap-y-4 p-[16px] bg-[var(--navbar-bg-color)]'
</script>

<div class="flex h-full flex-col overflow-y-auto bg-[rgb(235,235,235)]">
  <div class="flex flex-col gap-3">
    <div class={settingsGroup}>
      <h2>App</h2>
      <div class="flex flex-wrap items-center gap-3">
        <ColorSettings />
        <SegmentedSwitch
          options={langs.map(tag => ({ value: tag, label: t(`lang.${tag}`, ui.lang) }))}
          value={ui.lang}
          onchange={(tag) => setLang(tag, { source: 'user' })}
        />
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
      <div class="flex w-full max-w-[280px] flex-col rounded-lg border border-solid border-black/5 bg-white/60 px-3">
        {#each NAV_FEATURES as { key, label, Icon }, i (key)}
          {#if i > 0}<div class="h-px bg-black/5"></div>{/if}
          <SimpleToggle
            spread
            {Icon}
            {label}
            checked={$user[key] !== false}
            onchange={event => User.update({ [key]: event.target.checked })}
          />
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
