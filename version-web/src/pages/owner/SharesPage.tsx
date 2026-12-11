import { useEffect, useMemo, useState, type FormEvent } from 'react'

import { AnimalAvatar } from '../../components/animal/AnimalAvatar'
import { IconPaw, IconShare } from '../../components/icons/Icons'
import { PageHeader } from '../../components/layout/AppShell'
import { Button, ButtonLink } from '../../components/ui/Button'
import { EmptyState, ErrorState, ListSkeleton } from '../../components/ui/Feedback'
import { FormAlert } from '../../components/ui/FormAlert'
import { Input } from '../../components/ui/Input'
import { SelectField } from '../../components/ui/SelectField'
import {
  acceptShare,
  fetchAnimals,
  fetchPendingInvitations,
  fetchShares,
  inviteShare,
  refuseShare,
  revokeShare,
} from '../../features/owner/api'
import { useAsync } from '../../hooks/useAsync'
import { getErrorMessage } from '../../lib/errors'
import { getInvitationStatusLabel, getShareRoleLabel } from '../../lib/medicalLabels'
import { rememberAnimal, rememberedAnimal } from '../../lib/routes'
import type { Animal, AnimalShare, PartageRole } from '../../types/owner'
import { OwnerLayout } from './OwnerLayout'

export function SharesPage() {
  return (
    <OwnerLayout>
      <PageHeader
        eyebrow="Accès"
        title="Partage"
        description="Gérez les invitations reçues et invitez quelqu’un sur le dossier d’un animal."
      />
      <div className="grid gap-8">
        <ReceivedInvitations />
        <InviteSection />
      </div>
    </OwnerLayout>
  )
}

function ReceivedInvitations() {
  const invitations = useAsync(fetchPendingInvitations)
  const rows = (invitations.data ?? []) as Array<Record<string, unknown>>

  return (
    <section className="grid gap-4">
      <div>
        <h2 className="font-title text-lg font-semibold">Invitations reçues</h2>
        <p className="mt-1 font-body text-sm text-muted">
          Demandes en attente pour accéder à un dossier partagé avec vous.
        </p>
      </div>
      {invitations.error ? <ErrorState message={invitations.error} onRetry={invitations.retry} /> : null}
      {invitations.loading ? <ListSkeleton label="Chargement des invitations…" /> : null}
      {!invitations.loading && !invitations.error && rows.length === 0 ? (
        <EmptyState
          icon={<IconShare className="h-6 w-6" />}
          title="Aucune invitation en attente"
          description="Quand un proche vous invite sur un dossier, la demande apparaît ici."
        />
      ) : null}
      {!invitations.loading && rows.length > 0 ? (
        <ul className="flex flex-col gap-3">
          {rows.map((row) => {
            const id = String(row.id ?? '')
            return (
              <li key={id} className="surface flex flex-wrap items-center justify-between gap-3 p-4">
                <span>
                  <span className="block font-body text-sm font-semibold text-ink">
                    {String(row.email_invite ?? 'Invitation')}
                  </span>
                  <span className="block font-body text-xs text-muted">
                    {getShareRoleLabel(String(row.role ?? ''))}
                  </span>
                </span>
                <span className="flex gap-2">
                  <Button
                    fullWidth={false}
                    onClick={() =>
                      void acceptShare(id).then(() =>
                        invitations.setData(rows.filter((item) => item.id !== id)),
                      )
                    }
                  >
                    Accepter
                  </Button>
                  <Button
                    fullWidth={false}
                    variant="ghost"
                    onClick={() =>
                      void refuseShare(id).then(() =>
                        invitations.setData(rows.filter((item) => item.id !== id)),
                      )
                    }
                  >
                    Refuser
                  </Button>
                </span>
              </li>
            )
          })}
        </ul>
      ) : null}
    </section>
  )
}

function InviteSection() {
  const animalsQuery = useAsync(fetchAnimals)
  const animals = animalsQuery.data
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [email, setEmail] = useState('')
  const [role, setRole] = useState<PartageRole>('read_only')
  const [shares, setShares] = useState<AnimalShare[]>([])
  const [error, setError] = useState<string | null>(null)
  const [info, setInfo] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  // Sélection par défaut : animal mémorisé, sinon le premier
  useEffect(() => {
    if (!animals || animals.length === 0) {
      setSelectedId(null)
      return
    }
    setSelectedId((current) => {
      if (current && animals.some((animal) => animal.id === current)) return current
      const remembered = rememberedAnimal()
      if (remembered && animals.some((animal) => animal.id === remembered)) return remembered
      return animals[0].id
    })
  }, [animals])

  const selected = useMemo(
    () => animals?.find((animal) => animal.id === selectedId) ?? null,
    [animals, selectedId],
  )

  function reloadShares(animalId: string) {
    fetchShares(animalId)
      .then(setShares)
      .catch((loadError) => setError(getErrorMessage(loadError)))
  }

  useEffect(() => {
    if (!selectedId) {
      setShares([])
      return
    }
    setError(null)
    setInfo(null)
    reloadShares(selectedId)
  }, [selectedId])

  function selectAnimal(animalId: string) {
    rememberAnimal(animalId)
    setSelectedId(animalId)
  }

  function handleInvite(event: FormEvent) {
    event.preventDefault()
    if (!selectedId || busy) return
    setBusy(true)
    setError(null)
    setInfo(null)
    void inviteShare(selectedId, email, role)
      .then(() => {
        setEmail('')
        setInfo('Invitation envoyée.')
        reloadShares(selectedId)
      })
      .catch((saveError) => setError(getErrorMessage(saveError)))
      .finally(() => setBusy(false))
  }

  return (
    <section className="grid gap-4">
      <div>
        <h2 className="font-title text-lg font-semibold">Inviter quelqu’un</h2>
        <p className="mt-1 font-body text-sm text-muted">
          Choisissez un animal, puis envoyez un accès lecture (famille) ou journal (pet-sitter).
        </p>
      </div>

      {animalsQuery.loading ? <ListSkeleton rows={3} label="Chargement des animaux…" /> : null}
      {animalsQuery.error ? <ErrorState message={animalsQuery.error} onRetry={animalsQuery.retry} /> : null}

      {!animalsQuery.loading && !animalsQuery.error && (!animals || animals.length === 0) ? (
        <EmptyState
          icon={<IconPaw className="h-6 w-6" />}
          title="Aucun animal"
          description="Créez une fiche avant d’inviter quelqu’un sur un dossier."
          action={<ButtonLink to="/espace/animaux/nouveau">Créer une fiche</ButtonLink>}
        />
      ) : null}

      {!animalsQuery.loading && animals && animals.length > 0 ? (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,240px)_1fr]">
          <AnimalPicker animals={animals} selectedId={selectedId} onSelect={selectAnimal} />
          <div className="grid gap-4">
            {selected ? (
              <form onSubmit={handleInvite} className="surface grid gap-3 p-4 sm:p-5">
                <p className="font-body text-sm font-semibold text-ink">
                  Partager le dossier de {selected.nom}
                </p>
                <Input
                  label="E-mail"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  required
                />
                <SelectField
                  label="Rôle"
                  value={role}
                  onChange={(value) => setRole(value as PartageRole)}
                  options={[
                    { value: 'read_only', label: 'Famille - lecture' },
                    { value: 'contributor', label: 'Pet-sitter - journal' },
                  ]}
                />
                {error ? <FormAlert>{error}</FormAlert> : null}
                {info ? (
                  <p role="status" className="font-body text-sm text-primary">
                    {info}
                  </p>
                ) : null}
                <Button type="submit" loading={busy}>
                  Envoyer l’invitation
                </Button>
              </form>
            ) : (
              <p className="font-body text-sm text-muted">Sélectionnez un animal pour continuer.</p>
            )}

            {selected && shares.length > 0 ? (
              <ul className="flex flex-col gap-2" aria-label="Accès déjà envoyés">
                {shares.map((row) => (
                  <li
                    key={row.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-surface px-4 py-3"
                  >
                    <span className="font-body text-sm">
                      {row.email_invite} · {getShareRoleLabel(row.role)} ·{' '}
                      {getInvitationStatusLabel(row.statut)}
                    </span>
                    {row.statut !== 'revoquee' ? (
                      <Button
                        fullWidth={false}
                        variant="danger"
                        onClick={() =>
                          void revokeShare(row.id)
                            .then(() => reloadShares(selected.id))
                            .catch((revokeError) => setError(getErrorMessage(revokeError)))
                        }
                      >
                        Révoquer
                      </Button>
                    ) : null}
                  </li>
                ))}
              </ul>
            ) : null}
            {selected && shares.length === 0 ? (
              <p className="font-body text-sm text-muted">Aucun accès envoyé pour cet animal.</p>
            ) : null}
          </div>
        </div>
      ) : null}
    </section>
  )
}

function AnimalPicker({
  animals,
  selectedId,
  onSelect,
}: {
  animals: Animal[]
  selectedId: string | null
  onSelect: (animalId: string) => void
}) {
  return (
    <ul className="flex flex-col gap-1.5" aria-label="Choisir un animal à partager">
      {animals.map((animal) => {
        const isSelected = animal.id === selectedId
        return (
          <li key={animal.id}>
            <button
              type="button"
              onClick={() => onSelect(animal.id)}
              className={`flex w-full min-h-11 items-center gap-3 rounded-[14px] px-3 py-2.5 text-left font-body text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-primary ${
                isSelected
                  ? 'bg-primary-fill font-semibold text-white'
                  : 'bg-surface text-ink hover:bg-black/5'
              }`}
            >
              <AnimalAvatar animal={animal} size="xs" />
              <span className="min-w-0 flex-1 truncate">{animal.nom}</span>
              <span className={`shrink-0 text-xs ${isSelected ? 'text-white/80' : 'text-muted'}`}>
                {animal.espece}
              </span>
            </button>
          </li>
        )
      })}
    </ul>
  )
}
