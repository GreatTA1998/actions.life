<script>
  import { user } from '$lib/store'
  import { getContext } from 'svelte'
  import { calendarDensity } from '$lib/utils/constants.js'
  import SegmentedSwitch from '$lib/components/SegmentedSwitch.svelte'

  const { User } = getContext('app')

  const densityKey = $derived(
    Object.entries(calendarDensity).find(([, density]) => density.pixelsPerHour === $user.pixelsPerHour)?.[0]
  )
  const densityOptions = Object.entries(calendarDensity).map(([key]) => ({
    value: key,
    label: key[0].toUpperCase() + key.slice(1)
  }))
</script>

<SegmentedSwitch
  options={densityOptions}
  value={densityKey}
  onchange={(key) => User.update(calendarDensity[key])}
/>
