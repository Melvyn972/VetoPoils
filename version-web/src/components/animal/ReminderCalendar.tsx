import { useMemo, useState } from 'react'

import { IconChevronRight } from '../icons/Icons'
import { REMINDER_TYPES } from '../../lib/medicalLabels'
import type { Reminder, ReminderType } from '../../types/owner'

const WEEKDAYS = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim']

// Couleur du jour selon le type de rappel
const reminderTypeStyles: Record<ReminderType, string> = {
  vaccination: 'bg-red-ink text-white',
  antiparasitaire: 'bg-logo-orange text-white',
  rdv: 'bg-accent-blue text-white',
  autre: 'bg-muted text-white',
}

const reminderTypeDotStyles: Record<ReminderType, string> = {
  vaccination: 'bg-red-ink',
  antiparasitaire: 'bg-logo-orange',
  rdv: 'bg-accent-blue',
  autre: 'bg-muted',
}

// Si plusieurs rappels le même jour, on garde le type le plus prioritaire
const typePriority: ReminderType[] = ['vaccination', 'antiparasitaire', 'rdv', 'autre']

function toDateKey(value: string | Date) {
  if (typeof value === 'string') return value.slice(0, 10)
  const year = value.getFullYear()
  const month = String(value.getMonth() + 1).padStart(2, '0')
  const day = String(value.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function startOfMonth(year: number, month: number) {
  return new Date(year, month, 1)
}

// Lundi = 0 … Dimanche = 6
function mondayIndex(date: Date) {
  return (date.getDay() + 6) % 7
}

function pickReminderType(types: ReminderType[]): ReminderType {
  for (const type of typePriority) {
    if (types.includes(type)) return type
  }
  return 'autre'
}

interface ReminderCalendarProps {
  reminders: Reminder[]
}

export function ReminderCalendar({ reminders }: ReminderCalendarProps) {
  const todayKey = toDateKey(new Date())
  const now = new Date()
  const [cursor, setCursor] = useState(() => startOfMonth(now.getFullYear(), now.getMonth()))

  const year = cursor.getFullYear()
  const month = cursor.getMonth()

  const reminderByDate = useMemo(() => {
    const map = new Map<string, ReminderType[]>()
    for (const reminder of reminders) {
      if (reminder.statut !== 'actif') continue
      const key = toDateKey(reminder.date_echeance)
      const types = map.get(key) ?? []
      types.push(reminder.type)
      map.set(key, types)
    }
    return map
  }, [reminders])

  const cells = useMemo(() => {
    const first = startOfMonth(year, month)
    const offset = mondayIndex(first)
    const daysInMonth = new Date(year, month + 1, 0).getDate()
    const total = Math.ceil((offset + daysInMonth) / 7) * 7
    const result: Array<{ key: string; day: number | null; inMonth: boolean }> = []

    for (let index = 0; index < total; index += 1) {
      const dayNumber = index - offset + 1
      if (dayNumber < 1 || dayNumber > daysInMonth) {
        result.push({ key: `empty-${index}`, day: null, inMonth: false })
        continue
      }
      const key = toDateKey(new Date(year, month, dayNumber))
      result.push({ key, day: dayNumber, inMonth: true })
    }
    return result
  }, [year, month])

  const monthLabel = cursor.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })

  return (
    <div className="rounded-3xl bg-surface p-4">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          aria-label="Mois précédent"
          className="flex h-9 w-9 items-center justify-center rounded-[10px] text-ink hover:bg-black/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          onClick={() => setCursor(startOfMonth(year, month - 1))}
        >
          <IconChevronRight className="h-4 w-4 rotate-180" />
        </button>
        <p className="font-title text-sm font-semibold capitalize text-ink">{monthLabel}</p>
        <button
          type="button"
          aria-label="Mois suivant"
          className="flex h-9 w-9 items-center justify-center rounded-[10px] text-ink hover:bg-black/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          onClick={() => setCursor(startOfMonth(year, month + 1))}
        >
          <IconChevronRight className="h-4 w-4" />
        </button>
      </div>

      <div className="mt-3 grid grid-cols-7 gap-1" aria-label="Calendrier des rappels">
        {WEEKDAYS.map((label) => (
          <span
            key={label}
            className="py-1 text-center font-body text-[10px] font-semibold uppercase tracking-wide text-muted"
          >
            {label}
          </span>
        ))}
        {cells.map((cell) => {
          if (!cell.inMonth || cell.day === null) {
            return <span key={cell.key} className="h-9" aria-hidden="true" />
          }
          const types = reminderByDate.get(cell.key)
          const reminderType = types ? pickReminderType(types) : null
          const isToday = cell.key === todayKey
          return (
            <span
              key={cell.key}
              aria-label={`${cell.day}${reminderType ? `, rappel ${reminderType}` : ''}`}
              className={`relative flex h-9 items-center justify-center rounded-[10px] font-body text-xs font-semibold ${
                reminderType
                  ? reminderTypeStyles[reminderType]
                  : isToday
                    ? 'bg-mint-soft text-primary-pressed'
                    : 'text-ink'
              }`}
            >
              {cell.day}
            </span>
          )
        })}
      </div>

      <ul className="mt-3 flex flex-wrap gap-x-3 gap-y-1.5" aria-label="Légende des types">
        {REMINDER_TYPES.map((item) => (
          <li key={item.value} className="inline-flex items-center gap-1.5 font-body text-[11px] text-muted">
            <span
              aria-hidden="true"
              className={`h-2 w-2 rounded-full ${reminderTypeDotStyles[item.value]}`}
            />
            {item.label}
          </li>
        ))}
      </ul>
    </div>
  )
}
