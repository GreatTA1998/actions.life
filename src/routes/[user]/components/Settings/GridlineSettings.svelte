<script>
  import { calSnapInterval } from '$lib/store'
  import { getContext } from 'svelte'
  import SegmentedSwitch from '$lib/components/SegmentedSwitch.svelte'
  
  const { User } = getContext('app')
</script>

<div class="flex items-center gap-3">
  <div class="text-sm text-gray-600">
    Snap to
  </div>

  <SegmentedSwitch
    options={[1, 5, 30].map(interval => ({ value: interval, label: `${interval} min` }))}
    value={$calSnapInterval}
    onchange={interval => User.update({ calSnapInterval: interval })}
  />
</div>
