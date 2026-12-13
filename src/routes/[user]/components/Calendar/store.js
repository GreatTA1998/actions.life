import { writable, derived, get } from 'svelte/store'
import { WIDTHS, HEIGHTS, calendarDensity } from '$lib/utils/constants.js'
import { user } from '$lib/store'

export const headerHeight = writable(HEIGHTS.CORNER_LABEL)

export const pixelsPerHour = derived(user, $user => $user.pixelsPerHour || calendarDensity.dense.pixelsPerHour)
export const calColumnWidth = derived(user, $user => $user.calColumnWidth || calendarDensity.dense.calColumnWidth)

export const isCompact = writable(false) 

export const compactTimeAxisWidth = writable(WIDTHS.MOBILE_TIME_AXIS) // measured from the month label, so it follows the font scale

export const timestampsColumnWidth = derived([isCompact, compactTimeAxisWidth], ([$isCompact, $compactTimeAxisWidth]) =>
  $isCompact ? $compactTimeAxisWidth : WIDTHS.DESKTOP_TIME_AXIS
)

export function calBodyClip (scrollRect, timestampsW, headerH) {
  return {
    left: scrollRect.left + timestampsW,
    right: scrollRect.right,
    top: scrollRect.top + headerH,
    bottom: scrollRect.bottom
  }
}

export function calHeaderClip (scrollRect, timestampsW, headerH) {
  return {
    left: scrollRect.left + timestampsW,
    right: scrollRect.right,
    top: scrollRect.top,
    bottom: scrollRect.top + headerH
  }
}