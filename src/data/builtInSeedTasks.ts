import type { ChecklistItem, Task } from '../types/task'
import { normalizeTask } from '../lib/taskModel'

type RawSeed = Omit<Task, 'checklist'> & {
  checklist?: unknown
}

function normalizeChecklist(raw: unknown): ChecklistItem[] {
  if (!Array.isArray(raw)) return []
  return raw.map((item, i) => {
    if (typeof item === 'string') {
      return { id: `c-seed-${i}-${item.slice(0, 8)}`, text: item, done: false }
    }
    if (item && typeof item === 'object' && 'text' in item) {
      const o = item as { id?: string; text?: string; done?: boolean }
      return {
        id: o.id ?? `c-seed-${i}`,
        text: String(o.text ?? ''),
        done: Boolean(o.done),
      }
    }
    return { id: `c-seed-${i}`, text: '', done: false }
  })
}

/** Bundled default library blocks (no network). Same content as the former `public/tasks.json`. */
const RAW_SEED: RawSeed[] = [
  {
    id: 'l4dc-01',
    title: 'CN (Computer Networks)',
    subtitle: 'Reading & Theory',
    stars: 1,
    category: 'L4DC',
    assignedTimeSlot: null,
    completed: false,
    notes: '',
    checklist: ['Read CN textbook'],
  },
  {
    id: 'l4dc-02',
    title: 'SE (Software Engineering)',
    subtitle: 'Reading & Theory',
    stars: 1,
    category: 'L4DC',
    assignedTimeSlot: null,
    completed: false,
    notes: '',
    checklist: ['Read SE textbook'],
  },
  {
    id: 'l4dc-03',
    title: 'C# Study',
    subtitle: 'Practical Exploration',
    stars: 1,
    category: 'L4DC',
    assignedTimeSlot: null,
    completed: false,
    notes: '',
    checklist: ['Explore C# syntax'],
  },
  {
    id: 'dnc-01',
    title: 'DNC UDE Practical',
    subtitle: 'Experiments & Note-taking',
    stars: 1,
    category: 'DNC UDE',
    assignedTimeSlot: null,
    completed: false,
    notes: '',
    checklist: ['Generate notes from practicals'],
  },
  {
    id: 'dnc-02',
    title: 'DNC Book Revision',
    subtitle: 'Daily Chapter Review',
    stars: 1,
    category: 'DNC UDE',
    assignedTimeSlot: null,
    completed: false,
    notes: '',
    checklist: ['Read one chapter'],
  },
  {
    id: 'kmba-01',
    title: 'KidMBA Presentation',
    subtitle: 'Practice Session',
    stars: 2,
    category: 'KidMBA',
    assignedTimeSlot: null,
    completed: false,
    notes: '',
    checklist: [
      'Review gathering',
      'Slide editing',
      'Task managing',
      'Final edit & confirm',
    ],
  },
  {
    id: 'cloud-01',
    title: 'AWS Cloud Practitioner',
    subtitle: 'Daily Course Chapter',
    stars: 2,
    category: 'Cloud Architecture',
    assignedTimeSlot: null,
    completed: false,
    notes: '',
    checklist: ['Watch one chapter', 'Complete daily module'],
  },
  {
    id: 'soft-arch-01',
    title: 'SE Textbook Study',
    subtitle: 'Reading & Note-taking',
    stars: 2,
    category: 'Software Architecture',
    assignedTimeSlot: null,
    completed: false,
    notes: '',
    checklist: ['Read SE textbook', 'Write notes'],
  },
  {
    id: 'soft-arch-02',
    title: 'SE by Saturn God',
    subtitle: 'Industry Insights',
    stars: 1,
    category: 'Software Architecture',
    assignedTimeSlot: null,
    completed: false,
    notes: '',
    checklist: ['Review Saturn God notes'],
  },
  {
    id: 'soft-arch-03',
    title: 'Database Research',
    subtitle: 'SQL & NoSQL Comparison',
    stars: 2,
    category: 'Software Architecture',
    assignedTimeSlot: null,
    completed: false,
    notes: '',
    checklist: ['MySQL', 'Postgres', 'MariaDB', 'NoSQL research'],
  },
  {
    id: 'extra-01',
    title: 'React Mastery',
    subtitle: 'Basic + Advanced Hooks',
    stars: 3,
    category: 'Extra Tech',
    assignedTimeSlot: null,
    completed: false,
    notes: '',
    checklist: ['Implement advanced hooks'],
  },
  {
    id: 'extra-02',
    title: 'Flutter Crash Course',
    subtitle: 'Basic to Implementation',
    stars: 2,
    category: 'Extra Tech',
    assignedTimeSlot: null,
    completed: false,
    notes: '',
    checklist: ['Complete crash course module'],
  },
  {
    id: 'extra-03',
    title: 'Laravel Documentation',
    subtitle: 'Coding & Training',
    stars: 3,
    category: 'Extra Tech',
    assignedTimeSlot: null,
    completed: false,
    notes: '',
    checklist: ['Documentation review', 'Pattern training'],
  },
  {
    id: 'extra-04',
    title: 'AProgrammer Blog',
    subtitle: 'Knowledge Consumption',
    stars: 1,
    category: 'Extra Tech',
    assignedTimeSlot: null,
    completed: false,
    notes: '',
    checklist: ['Read latest blog posts'],
  },
  {
    id: 'teach-01',
    title: 'HTML Teaching',
    subtitle: 'Kids Education',
    stars: 1,
    category: 'Service',
    assignedTimeSlot: null,
    completed: false,
    notes: '',
    checklist: ['HTML basic syntax teaching'],
  },
  {
    id: 'nous-01',
    title: 'Nous Business Sprint',
    subtitle: 'Idea Implementation & Test',
    stars: 1,
    category: 'Nous',
    assignedTimeSlot: null,
    completed: false,
    notes: '',
    checklist: [
      'Investment cost calculation',
      'Marketing discussion',
      'Demo preparation',
    ],
  },
  {
    id: 'sing-01',
    title: 'Singapore Project',
    subtitle: 'System Requirements (SPS)',
    stars: 1,
    category: 'Business',
    assignedTimeSlot: null,
    completed: false,
    notes: '',
    checklist: ['Draft SPS document', 'Refine requirements'],
  },
]

export function getBuiltInSeedTasks(): Task[] {
  return RAW_SEED.map((row) =>
    normalizeTask({
      ...row,
      checklist: normalizeChecklist(row.checklist),
    }),
  )
}
