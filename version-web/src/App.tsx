import { lazy, Suspense, type ReactNode } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useParams } from 'react-router-dom'

import { AnalyticsRoot } from './components/analytics/AnalyticsRoot'
import { RequireOwner } from './components/auth/RequireOwner'
import { RequireVetAuth } from './components/auth/RequireVetAuth'
import { RequireVetToken } from './components/auth/RequireVetToken'
import { AuthProvider } from './context/AuthContext'
import { VetSessionProvider } from './context/VetSessionContext'
const LandingPage = lazy(() => import('./pages/public/LandingPage').then((module) => ({ default: module.LandingPage })))

const authPages = () => import('./pages/public/AuthPages')
const ownerPages = () => import('./pages/owner/OwnerPages')
const legalPages = () => import('./pages/public/LegalPages')

const LoginPage = lazy(() => authPages().then((module) => ({ default: module.LoginPage })))
const RoleChoicePage = lazy(() => authPages().then((module) => ({ default: module.RoleChoicePage })))
const OwnerSignupPage = lazy(() => authPages().then((module) => ({ default: module.OwnerSignupPage })))
const VetSignupPage = lazy(() => authPages().then((module) => ({ default: module.VetSignupPage })))
const ForgotPasswordPage = lazy(() => authPages().then((module) => ({ default: module.ForgotPasswordPage })))
const ResetPasswordPage = lazy(() => authPages().then((module) => ({ default: module.ResetPasswordPage })))
const AuthCallbackPage = lazy(() => authPages().then((module) => ({ default: module.AuthCallbackPage })))
const TermsPage = lazy(() => legalPages().then((module) => ({ default: module.TermsPage })))
const PrivacyPage = lazy(() => legalPages().then((module) => ({ default: module.PrivacyPage })))
const DashboardPage = lazy(() => ownerPages().then((module) => ({ default: module.DashboardPage })))
const AnimalsPage = lazy(() => ownerPages().then((module) => ({ default: module.AnimalsPage })))
const NewAnimalPage = lazy(() => ownerPages().then((module) => ({ default: module.NewAnimalPage })))
const RemindersPage = lazy(() => ownerPages().then((module) => ({ default: module.RemindersPage })))
const PartnersPage = lazy(() => ownerPages().then((module) => ({ default: module.PartnersPage })))
const AnimalPage = lazy(() => import('./pages/owner/AnimalPages').then((module) => ({ default: module.AnimalPage })))
const VetCodePage = lazy(() => import('./pages/owner/VetCodePage').then((module) => ({ default: module.VetCodePage })))
const SharesPage = lazy(() => import('./pages/owner/SharesPage').then((module) => ({ default: module.SharesPage })))
const AccountPage = lazy(() => import('./pages/owner/AccountPage').then((module) => ({ default: module.AccountPage })))
const VetAccessPage = lazy(() => import('./pages/VetAccessPage').then((module) => ({ default: module.VetAccessPage })))
const ConsultationPage = lazy(() => import('./pages/ConsultationPage').then((module) => ({ default: module.ConsultationPage })))
const SuccessPage = lazy(() => import('./pages/SuccessPage').then((module) => ({ default: module.SuccessPage })))
const VetPatientsPage = lazy(() => import('./pages/VetPatientsPage').then((module) => ({ default: module.VetPatientsPage })))
const VetAnimalPage = lazy(() => import('./pages/VetAnimalPage').then((module) => ({ default: module.VetAnimalPage })))
const VetAccountPage = lazy(() => import('./pages/vet/VetAccountPage').then((module) => ({ default: module.VetAccountPage })))

function Owner({ children }: { children: ReactNode }) {
  return <RequireOwner>{children}</RequireOwner>
}

// Ancienne URL /analyse : redirige vers l’onglet Document fusionné
function RedirectAnimalAnalyse() {
  const { animalId } = useParams()
  return <Navigate to={`/espace/animaux/${animalId}/documents`} replace />
}

// Ancien onglet Code de la fiche : redirige vers la page dédiée
function RedirectAnimalCode() {
  const { animalId } = useParams()
  return <Navigate to={`/espace/code?animal=${animalId}`} replace />
}

// Ancien onglet Partage de la fiche : redirige vers la page Partage
function RedirectAnimalPartage() {
  return <Navigate to="/espace/partage" replace />
}

function RouteFallback() {
  return (
    <div role="status" className="flex min-h-[100svh] items-center justify-center bg-canvas">
      <span aria-hidden="true" className="h-8 w-8 animate-spin rounded-full border-2 border-primary/20 border-t-primary" />
      <span className="sr-only">Chargement…</span>
    </div>
  )
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <VetSessionProvider>
          <Suspense fallback={<RouteFallback />}>
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/connexion" element={<LoginPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/inscription" element={<RoleChoicePage />} />
              <Route path="/inscription/proprietaire" element={<OwnerSignupPage />} />
              <Route path="/inscription/veterinaire" element={<VetSignupPage />} />
              <Route path="/mot-de-passe-oublie" element={<ForgotPasswordPage />} />
              <Route path="/reinitialiser-mot-de-passe" element={<ResetPasswordPage />} />
              <Route path="/auth/callback" element={<AuthCallbackPage />} />
              <Route path="/cgu" element={<TermsPage />} />
              <Route path="/confidentialite" element={<PrivacyPage />} />
              <Route path="/acces" element={<VetAccessPage />} />
              <Route path="/consultation" element={<RequireVetToken><ConsultationPage /></RequireVetToken>} />
              <Route path="/succes" element={<RequireVetToken><SuccessPage /></RequireVetToken>} />

              <Route path="/espace" element={<Owner><DashboardPage /></Owner>} />
              <Route path="/espace/animaux" element={<Owner><AnimalsPage /></Owner>} />
              <Route path="/espace/animaux/nouveau" element={<Owner><NewAnimalPage /></Owner>} />
              <Route path="/espace/animaux/:animalId" element={<Owner><AnimalPage section="fiche" /></Owner>} />
              <Route path="/espace/animaux/:animalId/modifier" element={<Owner><AnimalPage section="modifier" /></Owner>} />
              <Route path="/espace/animaux/:animalId/historique" element={<Owner><AnimalPage section="historique" /></Owner>} />
              <Route path="/espace/animaux/:animalId/documents" element={<Owner><AnimalPage section="documents" /></Owner>} />
              <Route path="/espace/animaux/:animalId/analyse" element={<Owner><RedirectAnimalAnalyse /></Owner>} />
              <Route path="/espace/animaux/:animalId/code" element={<Owner><RedirectAnimalCode /></Owner>} />
              <Route path="/espace/animaux/:animalId/rappels" element={<Owner><AnimalPage section="rappels" /></Owner>} />
              <Route path="/espace/animaux/:animalId/partage" element={<Owner><RedirectAnimalPartage /></Owner>} />
              <Route path="/espace/animaux/:animalId/journal" element={<Owner><AnimalPage section="journal" /></Owner>} />
              <Route path="/espace/animaux/:animalId/budget" element={<Owner><AnimalPage section="budget" /></Owner>} />
              <Route path="/espace/animaux/:animalId/score" element={<Owner><AnimalPage section="score" /></Owner>} />
              <Route path="/espace/animaux/:animalId/pdf" element={<Owner><AnimalPage section="pdf" /></Owner>} />
              <Route path="/espace/rappels" element={<Owner><RemindersPage /></Owner>} />
              <Route path="/espace/code" element={<Owner><VetCodePage /></Owner>} />
              <Route path="/espace/partage" element={<Owner><SharesPage /></Owner>} />
              <Route path="/espace/partenaires" element={<Owner><PartnersPage /></Owner>} />
              <Route path="/espace/compte" element={<Owner><AccountPage /></Owner>} />

              <Route path="/mes-patients" element={<RequireVetAuth><VetPatientsPage /></RequireVetAuth>} />
              <Route path="/animal/:animalId" element={<RequireVetAuth><VetAnimalPage /></RequireVetAuth>} />
              <Route path="/compte-veterinaire" element={<VetAccountPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
          <AnalyticsRoot />
        </VetSessionProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App
