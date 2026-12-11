import { useEffect, useState, type FormEvent } from 'react'

import { PageHeader } from '../../components/layout/AppShell'
import { ThemeChoiceControl } from '../../components/theme/ThemeChoice'
import { IconCheck, IconDownload } from '../../components/icons/Icons'
import { Button } from '../../components/ui/Button'
import { ConfirmDialog } from '../../components/ui/ConfirmDialog'
import { FormAlert } from '../../components/ui/FormAlert'
import { Input, PasswordInput } from '../../components/ui/Input'
import { Toggle } from '../../components/ui/Toggle'
import { useAuth } from '../../context/AuthContext'
import { deleteAccount, exportAccountData, updateOwnerProfile } from '../../features/owner/api'
import { storeConsent, getStoredConsent } from '../../lib/analytics'
import { downloadText } from '../../lib/download'
import { getErrorMessage } from '../../lib/errors'
import { requireSupabase } from '../../lib/supabase'
import { OwnerLayout } from './OwnerLayout'

export function AccountPage() {
  const { user, profile, refreshAccount, signOut, updatePassword } = useAuth()
  const [nom, setNom] = useState(profile?.nom ?? '')
  const [prenom, setPrenom] = useState(profile?.prenom ?? '')
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [consent, setConsent] = useState(getStoredConsent())
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [notificationsEnabled, setNotificationsEnabled] = useState(
    Boolean(profile?.notifications_push_enabled),
  )
  const [notificationsBusy, setNotificationsBusy] = useState(false)

  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [passwordError, setPasswordError] = useState<string | null>(null)
  const [passwordToast, setPasswordToast] = useState(false)
  const [passwordBusy, setPasswordBusy] = useState(false)

  // La notification disparaît seule après quelques secondes
  useEffect(() => {
    if (!passwordToast) return
    const timer = window.setTimeout(() => setPasswordToast(false), 4000)
    return () => window.clearTimeout(timer)
  }, [passwordToast])

  async function saveProfile(event: FormEvent) {
    event.preventDefault()
    if (!user) return
    try {
      await updateOwnerProfile(user.id, { nom, prenom })
      await refreshAccount()
      setMessage('Profil enregistré.')
      setError(null)
    } catch (saveError) {
      setError(getErrorMessage(saveError))
    }
  }

  async function changePassword(event: FormEvent) {
    event.preventDefault()
    if (!user?.email || passwordBusy) return
    setPasswordError(null)
    setPasswordToast(false)

    if (newPassword.length < 6) {
      setPasswordError('Le nouveau mot de passe doit contenir au moins 6 caractères.')
      return
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('Les deux nouveaux mots de passe ne correspondent pas.')
      return
    }

    setPasswordBusy(true)
    try {
      // Vérifie le mot de passe actuel avant de le changer
      const { error: authError } = await requireSupabase().auth.signInWithPassword({
        email: user.email,
        password: currentPassword,
      })
      if (authError) {
        setPasswordError('Mot de passe actuel incorrect.')
        return
      }

      const result = await updatePassword(newPassword)
      if (result.error) {
        setPasswordError(result.error)
        return
      }

      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      setPasswordToast(true)
    } catch (saveError) {
      setPasswordError(getErrorMessage(saveError))
    } finally {
      setPasswordBusy(false)
    }
  }

  async function toggleNotifications(enabled: boolean) {
    if (!user || notificationsBusy) return
    const previous = notificationsEnabled
    setNotificationsEnabled(enabled)
    setNotificationsBusy(true)
    const { error: updateError } = await requireSupabase()
      .from('profiles')
      .update({ notifications_push_enabled: enabled })
      .eq('id', user.id)
    setNotificationsBusy(false)
    if (updateError) {
      setNotificationsEnabled(previous)
      setError(getErrorMessage(updateError))
      return
    }
    await refreshAccount()
    setError(null)
  }

  return (
    <OwnerLayout>
      <PageHeader
        eyebrow="Compte"
        title="Paramètres"
        description={`${[prenom, nom].filter(Boolean).join(' ') || 'Votre compte'} · ${user?.email ?? ''}`}
      />
      <div className="grid gap-4 lg:grid-cols-2">
        <form onSubmit={saveProfile} className="surface grid gap-4 p-5">
          <h2 className="font-title text-lg font-semibold">Profil</h2>
          <Input label="Prénom" value={prenom} onChange={(event) => setPrenom(event.target.value)} />
          <Input label="Nom" value={nom} onChange={(event) => setNom(event.target.value)} />
          <p className="font-body text-sm text-muted">{user?.email}</p>
          {error ? <FormAlert>{error}</FormAlert> : null}
          {message ? <p role="status" className="font-body text-sm text-primary">{message}</p> : null}
          <Button type="submit">Enregistrer</Button>
        </form>

        <form onSubmit={changePassword} className="surface grid gap-4 p-5">
          <h2 className="font-title text-lg font-semibold">Mot de passe</h2>
          <p className="font-body text-sm text-muted">
            Saisissez votre mot de passe actuel, puis choisissez-en un nouveau.
          </p>
          <PasswordInput
            label="Mot de passe actuel"
            value={currentPassword}
            onChange={(event) => setCurrentPassword(event.target.value)}
            required
            autoComplete="current-password"
          />
          <PasswordInput
            label="Nouveau mot de passe"
            value={newPassword}
            onChange={(event) => setNewPassword(event.target.value)}
            required
            autoComplete="new-password"
            hint="6 caractères minimum"
          />
          <PasswordInput
            label="Confirmer le nouveau mot de passe"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            required
            autoComplete="new-password"
          />
          {passwordError ? <FormAlert>{passwordError}</FormAlert> : null}
          <Button type="submit" loading={passwordBusy}>
            Changer le mot de passe
          </Button>
        </form>

        <section className="surface space-y-3 p-5">
          <h2 className="font-title text-lg font-semibold">Thème</h2>
          <p className="font-body text-sm text-muted">
            Système suit cet appareil. Clair et sombre restent fixes. La page d’accueil publique reste sur le
            papier clair.
          </p>
          <ThemeChoiceControl />
        </section>

        <section className="surface space-y-3 p-5 h-fit">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0 flex flex-col gap-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-title text-lg font-semibold">Notifications</h2>
                <Toggle
                  checked={notificationsEnabled}
                  disabled={notificationsBusy}
                  label={notificationsEnabled ? 'Désactiver les notifications' : 'Activer les notifications'}
                  onChange={(enabled) => void toggleNotifications(enabled)}
                />
              </div>
              <p className="mt-1 font-body text-sm text-muted">
                Les rappels restent visibles dans l’application. Cet espace ne déclenche pas de notification du
                téléphone.
              </p>
            </div>
          </div>
        </section>

        <section className="surface space-y-3 p-5 h-fit">
          <div className="flex items-start justify-between gap-4">
            <div className="flex min-w-0 flex-col gap-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-title text-lg font-semibold">Mesure d’audience</h2>
                <Toggle
                  checked={consent === 'granted'}
                  label={
                    consent === 'granted'
                      ? 'Refuser la mesure d’audience'
                      : 'Accepter la mesure d’audience'
                  }
                  onChange={(enabled) => {
                    const next = enabled ? 'granted' : 'denied'
                    storeConsent(next)
                    setConsent(next)
                  }}
                />
              </div>
              <p className="mt-1 font-body text-sm text-muted">
                Microsoft Clarity et Google Analytics ne se chargent pas sans votre accord. Le refus coupe la
                mesure d’audience.
              </p>
            </div>
          </div>
        </section>

        <section className="surface space-y-3 p-5">
          <h2 className="font-title text-lg font-semibold">Vos données</h2>
          <p className="font-body text-sm text-muted">
            Export JSON complet, ou suppression du compte et des animaux dont vous êtes propriétaire.
          </p>
          <Button
            variant="secondary"
            icon={<IconDownload className="h-4 w-4" />}
            onClick={() => {
              void exportAccountData()
                .then((payload) =>
                  downloadText('vetopoil-donnees.json', JSON.stringify(payload, null, 2), 'application/json'),
                )
                .catch((exportError) => setError(getErrorMessage(exportError)))
            }}
          >
            Télécharger mes données
          </Button>
          <Button variant="danger" onClick={() => setConfirmDelete(true)}>
            Supprimer mon compte
          </Button>
        </section>
      </div>
      <ConfirmDialog
        open={confirmDelete}
        title="Supprimer le compte ?"
        description="Les animaux dont vous êtes propriétaire et les données associées sont effacés. Cette action est définitive."
        confirmLabel="Supprimer le compte"
        busy={deleting}
        error={error}
        onClose={() => setConfirmDelete(false)}
        onConfirm={() => {
          setDeleting(true)
          void deleteAccount()
            .then(() => signOut())
            .catch((deleteError) => {
              setError(getErrorMessage(deleteError))
              setDeleting(false)
            })
        }}
      />
      {passwordToast ? (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-[14px] border border-green-ink/15 bg-green-soft px-4 py-3 font-body text-sm font-medium text-green-ink shadow-lg"
        >
          <IconCheck className="h-4 w-4 shrink-0" />
          Mot de passe modifié avec succès
        </div>
      ) : null}
    </OwnerLayout>
  )
}
