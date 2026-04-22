import type { Task, TimelinePreset } from '../types/task'

export type SlotDefinition = {
  id: string
  label: string
  hint: string
  accent: string
}

const FOUR_IDS = new Set(['Morning', 'Afternoon', 'Evening', 'Night'])
const THREE_IDS = new Set(['Early', 'Mid', 'Late'])
const TWO_IDS = new Set(['Day', 'Off'])

export const DEFAULT_TIMELINE_PRESET: TimelinePreset = 'four'

export function getSlotDefinitions(preset: TimelinePreset): SlotDefinition[] {
  switch (preset) {
    case 'four':
      return [
        {
          id: 'Morning',
          label: 'Morning',
          hint: '9:00 AM – 12:00 PM',
          accent: 'from-amber-500/25 to-transparent',
        },
        {
          id: 'Afternoon',
          label: 'Afternoon',
          hint: '12:00 PM – 5:00 PM',
          accent: 'from-sky-500/20 to-transparent',
        },
        {
          id: 'Evening',
          label: 'Evening',
          hint: '5:00 PM – 9:00 PM',
          accent: 'from-violet-500/20 to-transparent',
        },
        {
          id: 'Night',
          label: 'Night',
          hint: '9:00 PM – 9:00 AM',
          accent: 'from-indigo-500/25 to-transparent',
        },
      ]
    case 'three':
      return [
        {
          id: 'Early',
          label: 'Early',
          hint: '9:00 AM – 12:00 PM',
          accent: 'from-amber-500/25 to-transparent',
        },
        {
          id: 'Mid',
          label: 'Mid',
          hint: '12:00 PM – 5:00 PM',
          accent: 'from-sky-500/20 to-transparent',
        },
        {
          id: 'Late',
          label: 'Late',
          hint: '5:00 PM – 9:00 AM',
          accent: 'from-violet-500/25 to-transparent',
        },
      ]
    case 'two':
      return [
        {
          id: 'Day',
          label: 'Day',
          hint: '9:00 AM – 5:00 PM',
          accent: 'from-emerald-500/20 to-transparent',
        },
        {
          id: 'Off',
          label: 'Off',
          hint: '5:00 PM – 9:00 AM',
          accent: 'from-indigo-500/25 to-transparent',
        },
      ]
  }
}

export function getSlotIds(preset: TimelinePreset): string[] {
  return getSlotDefinitions(preset).map((s) => s.id)
}

function inferPresetForSlot(slot: string): TimelinePreset {
  if (FOUR_IDS.has(slot)) return 'four'
  if (THREE_IDS.has(slot)) return 'three'
  if (TWO_IDS.has(slot)) return 'two'
  return 'four'
}

/** Map any slot id into the four canonical buckets (hub). */
export function toFourCanonical(slot: string, from: TimelinePreset): string {
  switch (from) {
    case 'four':
      return FOUR_IDS.has(slot) ? slot : 'Morning'
    case 'three':
      switch (slot) {
        case 'Early':
          return 'Morning'
        case 'Mid':
          return 'Afternoon'
        case 'Late':
          return 'Evening'
        default:
          return 'Morning'
      }
    case 'two':
      switch (slot) {
        case 'Day':
          return 'Morning'
        case 'Off':
          return 'Night'
        default:
          return 'Morning'
      }
  }
}

/** Map four canonical slot into target preset id. */
export function fromFourCanonical(slot: string, to: TimelinePreset): string {
  if (!FOUR_IDS.has(slot)) return getSlotIds(to)[0]
  switch (to) {
    case 'four':
      return slot
    case 'three':
      if (slot === 'Morning') return 'Early'
      if (slot === 'Afternoon') return 'Mid'
      return 'Late'
    case 'two':
      if (slot === 'Morning' || slot === 'Afternoon') return 'Day'
      return 'Off'
  }
}

export function migrateSlotBetweenPresets(
  slot: string,
  from: TimelinePreset,
  to: TimelinePreset,
): string {
  if (from === to) return slot
  const hub = toFourCanonical(slot, from)
  return fromFourCanonical(hub, to)
}

export function migrateTasksBetweenPresets(
  tasks: Task[],
  from: TimelinePreset,
  to: TimelinePreset,
): Task[] {
  if (from === to) return tasks
  return tasks.map((t) => {
    if (t.assignedTimeSlot == null) return t
    const next = migrateSlotBetweenPresets(t.assignedTimeSlot, from, to)
    return { ...t, assignedTimeSlot: next }
  })
}

/** Fix tasks whose slot id does not match the active preset (e.g. after preset change). */
export function coerceTaskAssignedSlot(
  slot: string | null,
  preset: TimelinePreset,
): string | null {
  if (slot == null) return null
  const valid = new Set(getSlotIds(preset))
  if (valid.has(slot)) return slot
  const inferred = inferPresetForSlot(slot)
  return migrateSlotBetweenPresets(slot, inferred, preset)
}
