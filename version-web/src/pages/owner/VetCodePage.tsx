import QRCode from 'qrcode'
import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'

import { AnimalAvatar } from '../../components/animal/AnimalAvatar'
import { PageHeader } from '../../components/layout/AppShell'
import { IconPaw } from '../../components/icons/Icons'
import { Button, ButtonLink } from '../../components/ui/Button'
import { EmptyState, ErrorState, ListSkeleton } from '../../components/ui/Feedback'
import { FormAlert } from '../../components/ui/FormAlert'
import { useAuth } from '../../context/AuthContext'
import { fetchAnimalAccess, fetchAnimals, fetchVetTokens, generateVetToken, revokeVetToken } from '../../features/owner/api'
import { useAsync } from '../../hooks/useAsync'
import { getErrorMessage } from '../../lib/errors'
import { countdownLabel } from '../../lib/format'
import { rememberAnimal, rememberedAnimal } from '../../lib/routes'
import type { Animal } from '../../types/owner'
import { OwnerLayout } from './OwnerLayout'

export function VetCodePage() {
  const { user } = useAuth()
  const animalsQuery = useAsync(fetchAnimals)
  const animals = animalsQuery.data
  const [searchParams, setSearchParams] = useSearchParams()
  const [canWrite, setCanWrite] = useState(false)
  const [accessLoading, setAccessLoading] = useState(false)

  const selectedId = useMemo(() => {
    const fromQuery = searchParams.get('animal')
    if (fromQuery && animals?.some((animal) => animal.id === fromQuery)) return fromQuery
    const remembered = rememberedAnimal()
    if (remembered && animals?.some((animal) => animal.id === remembered)) return remembered
    return animals?.[0]?.id ?? null
  }, [animals, searchParams])

  const selected = animals?.find((animal) => animal.id === selectedId) ?? null

  useEffect(() => {
    if (!selected || !user) {
      setCanWrite(false)
      setAccessLoading(false)
      return
    }
    let cancelled = false
    setAccessLoading(true)
    fetchAnimalAccess(selected.id, user.id)
      .then((access) => {
        if (!cancelled) setCanWrite(access.canWrite)
      })
      .catch(() => {
        if (!cancelled) setCanWrite(false)
      })
      .finally(() => {
        if (!cancelled) setAccessLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [selected, user])

  function selectAnimal(animalId: string) {
    rememberAnimal(animalId)
    setSearchParams({ animal: animalId }, { replace: true })
  }

  return (
    <OwnerLayout>
      <PageHeader
        eyebrow="Consultation"
        title="Code vétérinaire"
        description="Choisissez un animal, puis générez un code valable 4 heures pour ouvrir le dossier."
      />
      {animalsQuery.loading ? <ListSkeleton rows={3} label="Chargement des animaux…" /> : null}
      {animalsQuery.error ? <ErrorState message={animalsQuery.error} onRetry={animalsQuery.retry} /> : null}
      {!animalsQuery.loading && !animalsQuery.error && (!animals || animals.length === 0) ? (
        <EmptyState
          icon={<IconPaw className="h-6 w-6" />}
          title="Aucun animal"
          description="Créez une fiche avant de générer un code pour le vétérinaire."
          action={<ButtonLink to="/espace/animaux/nouveau">Créer une fiche</ButtonLink>}
        />
      ) : null}
      {!animalsQuery.loading && animals && animals.length > 0 ? (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,280px)_1fr]">
          <AnimalPicker animals={animals} selectedId={selectedId} onSelect={selectAnimal} />
          {selected && accessLoading ? (
            <ListSkeleton rows={2} label="Vérification des droits…" />
          ) : null}
          {selected && !accessLoading ? (
            <CodePanel key={selected.id} animal={selected} canWrite={canWrite} />
          ) : null}
          {!selected ? (
            <p className="font-body text-sm text-muted">Sélectionnez un animal pour continuer.</p>
          ) : null}
        </div>
      ) : null}
    </OwnerLayout>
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
    <ul className="flex flex-col gap-1.5" aria-label="Choisir un animal">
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

function CodePanel({ animal, canWrite }: { animal: Animal; canWrite: boolean }) {
  const [code, setCode] = useState<string | null>(null)
  const [expires, setExpires] = useState<string | null>(null)
  const [label, setLabel] = useState('')
  const [image, setImage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    setCode(null)
    setExpires(null)
    setImage(null)
    setError(null)
    fetchVetTokens(animal.id)
      .then((rows) => {
        const active = rows.find((row) => row.statut === 'actif' && new Date(row.expire_le).getTime() > Date.now())
        if (!active) return
        setCode(active.token)
        setExpires(active.expire_le)
      })
      .catch((loadError) => setError(getErrorMessage(loadError)))
  }, [animal.id])

  useEffect(() => {
    if (!expires) return
    const timer = window.setInterval(() => setLabel(countdownLabel(expires)), 1000)
    setLabel(countdownLabel(expires))
    return () => window.clearInterval(timer)
  }, [expires])

  useEffect(() => {
    if (!code) return
    const url = `${window.location.origin}/consultation?token=${code}`
    void QRCode.toDataURL(url, { margin: 1, width: 280 }).then(setImage)
  }, [code])

  if (!canWrite) {
    return (
      <p className="font-body text-sm text-muted">Seul le propriétaire peut générer un code.</p>
    )
  }

  function generate() {
    void generateVetToken(animal.id)
      .then((row) => {
        setCode(row.token)
        setExpires(row.expire_le)
      })
      .catch((generateError) => setError(getErrorMessage(generateError)))
  }

  function revoke() {
    if (!code) return
    void revokeVetToken(code).then(() => {
      setCode(null)
      setExpires(null)
      setImage(null)
    })
  }

  return (
    <section className="mx-auto max-w-md rounded-3xl bg-surface p-5 text-center">
      <h2 className="font-title text-lg font-semibold">Code pour {animal.nom}</h2>
      <p className="mt-2 font-body text-sm text-muted">Le vétérinaire ouvre le dossier, puis le code s’éteint.</p>
      {code ? (
        <div className="mt-4 flex flex-col items-center gap-3">
          <p className="font-title text-[2rem] font-semibold tracking-[0.34em]" data-testid="vet-code">
            {code}
          </p>
          <p className="font-body text-sm text-muted">Temps restant : {label}</p>
          {image ? <img src={image} alt="QR du code vétérinaire" className="h-44 w-44" /> : null}
          <Button variant="ghost" onClick={revoke}>
            Révoquer
          </Button>
        </div>
      ) : (
        <Button className="mt-4" onClick={generate}>
          Générer un code
        </Button>
      )}
      {error ? <FormAlert>{error}</FormAlert> : null}
    </section>
  )
}
