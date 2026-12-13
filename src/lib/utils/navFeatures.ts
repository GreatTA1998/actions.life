/// <reference types="unplugin-icons/types/svelte" />
import MsPhotoCameraBackOutline from 'virtual:icons/material-symbols/photo-camera-back-outline'
import MsRepeat from 'virtual:icons/material-symbols/repeat'
import MsScheduleOutline from 'virtual:icons/material-symbols/schedule-outline'

export const NAV_FEATURES = [
  { key: 'scheduleEnabled', label: 'Schedule', view: 'SCHEDULE', Icon: MsScheduleOutline },
  { key: 'repeatEnabled', label: 'Routines', view: 'ROUTINES', Icon: MsRepeat },
  { key: 'photoEnabled', label: 'Photo', view: 'PHOTOS', Icon: MsPhotoCameraBackOutline },
] as const
