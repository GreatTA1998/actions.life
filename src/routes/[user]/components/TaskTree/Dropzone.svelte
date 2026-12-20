<div 
  {@attach registerDropzone({ 
    id,
    clipRectFunction: clipRectFunction(),
    onDrop: () => placeOnList({ parentID, rooms: roomsInThisLevel, index: idxInThisLevel, dropChanges }),
    ignoreIf: isAdjacentToDragged,
  })}
  onclick={e => {
    e.stopPropagation();
    activateInput({
      anchorID,
      fontSize: parentID === '' ? rootFontSize() : subFontSize(),
      modifiers: {
        onList: true,
        orderValue: computeOrderValue(idxInThisLevel, roomsInThisLevel),
        parentID,
        ...dropChanges
      },
      onCreate () {
        overrideOptions.set({
          ...$overrideOptions,
          orderValue: computeOrderValue(idxInThisLevel, roomsInThisLevel)
        })
      }
    })
  }}
  class="select-none {extraClass}"
  style="
    anchor-name: {anchorID};
    height: {parentID === '' ? dzRootHeight() : dzSubHeight()}; 
    border-radius: var(--left-padding);
    border: {debug() ? 1 : 0}px solid {debugColor}; 
    {$bestDropzoneID === id ? dropPreviewCSS : ''}
    {extraStyle};
  "
></div>

<script>
  import { randomID } from '$lib/utils/core.js'
  import { getContext } from 'svelte'

  const { 
    registerDropzone, bestDropzoneID, dropPreviewCSS, draggedItem,
    computeOrderValue, placeOnList
  } = getContext('drag-drop')
  const { dzRootHeight, dzSubHeight, debug, clipRectFunction, rootFontSize, subFontSize } = getContext('list-config')
  const { activateInput, overrideOptions } = getContext('popover-input')

  let {
    roomsInThisLevel,
    idxInThisLevel,
    parentID = '',
    debugColor = 'red',
    extraClass = '',
    extraStyle = '',
    dropChanges
  } = $props()

  const id = randomID()
  let anchorID = $derived(`--dropzone-${id}`)

  function isAdjacentToDragged () {
    const { id: draggedTaskID, origin } = $draggedItem
    if (origin !== 'list') return false
    return roomsInThisLevel[idxInThisLevel]?.id === draggedTaskID || roomsInThisLevel[idxInThisLevel - 1]?.id === draggedTaskID
  }
</script>
