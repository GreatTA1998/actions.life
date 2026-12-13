<script>
  let {
    isFirst,
    isLast,
    lineHeight,
    markerTop
  } = $props()
</script>

{#if isFirst}
  <div class="timeline-line" style:top="-6px" style:height="6px"></div>
{/if}

{#if lineHeight > 0}
  <div class="timeline-line" style:top="50%" style:height="{lineHeight}px"></div>
{/if}

{#if isLast}
  <div class="timeline-line" style:top="100%" style:height="6px"></div>
{/if}

{#if markerTop}
  <div class="marker-dot" style:top={markerTop}></div>
{/if}

<style>
  .timeline-line {
    pointer-events: none;
    position: absolute;
    left: 50%;
    transform: translateX(-50%);
    width: 1px;
    background-color: rgb(240, 240, 240);
  }

  .marker-dot {
    pointer-events: none;
    position: absolute;
    z-index: 2;
    left: 50%;
    transform: translate(-50%, -50%);
    width: 4px;
    height: 4px;
    border-radius: 50%;
    background-color: var(--location-indicator-color, #ff5722);
  }
</style>
