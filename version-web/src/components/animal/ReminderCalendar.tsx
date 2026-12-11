import { useMemo, useState } from 'react'

import { IconChevronRight } from '../icons/Icons'
import type { Reminder } from '../../types/owner'

const WEEKDAYS = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim']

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

interface ReminderCalendarProps {
  reminders: Reminder[]
}

export function ReminderCalendar({ reminders }: ReminderCalendarProps) {
  const todayKey = toDateKey(new Date())
  const now = new Date()
  const [cursor, setCursor] = useState(() => startOfMonth(now.getFullYear(), now.getMonth()))

  const year = cursor.getFullYear()
  const month = cursor.getMonth()

  const reminderDates = useMemo(() => {
    const map = new Map<string, number>()
    for (const reminder of reminders) {
      if (reminder.statut !== 'actif') continue
      const key = toDateKey(reminder.date_echeance)
      map.set(key, (map.get(key) ?? 0) + 1)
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
          const count = reminderDates.get(cell.key) ?? 0
          const hasReminder = count > 0
          const isToday = cell.key === todayKey
          return (
            <span
              key={cell.key}
              aria-label={`${cell.day}${hasReminder ? `, ${count} rappel${count > 1 ? 's' : ''}` : ''}`}
              className={`relative flex h-9 items-center justify-center rounded-[10px] font-body text-xs font-semibold ${
                hasReminder
                  ? 'bg-primary-fill text-white'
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

      <p className="mt-3 font-body text-xs text-muted">
        Les jours colorés indiquent un rappel programmé.
      </p>
    </div>
  )
}
