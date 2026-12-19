import { Suspense, lazy, useEffect } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { HelplineProvider } from './context/HelplineContext';
import { SiteAssistant } from './components/assistant/SiteAssistant';
import { Loader } from './components/common/Loader';
import { ProtectedRoute } from './components/layout/ProtectedRoute';
import { PublicLayout } from './components/layout/PublicLayout';
import { CitizenLayout } from './components/layout/CitizenLayout';
import { VolunteerLayout } from './components/layout/VolunteerLayout';
import { CoordinatorLayout } from './components/layout/CoordinatorLayout';
import { AdminLayout } from './components/layout/AdminLayout';
import { ROLES } from './utils/constants';
import { Login } from './pages/Login';
import { StaffLogin } from './pages/StaffLogin';
import { Register } from './pages/Register';
import { ForgotPassword } from './pages/ForgotPassword';
import { NotFoundPage } from './pages/NotFoundPage';
import { CitizenDashboard } from './pages/citizen/CitizenDashboard';
import { ReportEmergency } from './pages/citizen/ReportEmergency';
import { TrackEmergency } from './pages/citizen/TrackEmergency';
import { History } from './pages/citizen/History';
import { Support } from './pages/citizen/Support';
import { VolunteerDashboard } from './pages/volunteer/VolunteerDashboard';
import { VolunteerAvailability } from './pages/volunteer/VolunteerAvailability';
import { VolunteerProfile } from './pages/volunteer/VolunteerProfile';
import { VolunteerHistory } from './pages/volunteer/VolunteerHistory';
import { CoordinatorDashboard } from './pages/coordinator/CoordinatorDashboard';
import { CoordinatorMap } from './pages/coordinator/CoordinatorMap';
import { CoordinatorVolunteers } from './pages/coordinator/CoordinatorVolunteers';
import { CoordinatorResources } from './pages/coordinator/CoordinatorResources';
import { CoordinatorEscalations } from './pages/coordinator/CoordinatorEscalations';
import { AdminPlaceholder } from './pages/admin/MinimalPlaceholder';

const HomePage = lazy(() => import('./pages/public/Home'));
const DisastersPage = lazy(() => import('./pages/public/Disasters'));
const DisasterTypePage = lazy(() => import('./pages/public/DisasterType'));
const HowItWorksPage = lazy(() => import('./pages/public/HowItWorks'));
const CitizensPage = lazy(() => import('./pages/public/Citizens'));
const VolunteersPage = lazy(() => import('./pages/public/Volunteers'));
const OrganisationsPage = lazy(() => import('./pages/public/Organisations'));
const AboutPage = lazy(() => import('./pages/public/About'));
const CreditsPage = lazy(() => import('./pages/public/Credits'));

export function AppRoutes() {
  return (
    <HelplineProvider>
      <Suspense fallback={<Loader fullScreen label="Loading page..." />}>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/disasters" element={<DisastersPage />} />
        <Route path="/disasters/:type" element={<DisasterTypePage />} />
        <Route path="/how-it-works" element={<HowItWorksPage />} />
        <Route path="/citizens" element={<CitizensPage />} />
        <Route path="/volunteers" element={<VolunteersPage />} />
        <Route path="/organisations" element={<OrganisationsPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/credits" element={<CreditsPage />} />
        <Route path="/login" element={<Login />} />
        <Route path="/staff/login" element={<StaffLogin />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />

      {/* Citizen Portal */}
      <Route
        path="/citizen/dashboard"
        element={
          <ProtectedRoute allowedRoles={[ROLES.CITIZEN]}>
            <CitizenDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/citizen/report"
        element={
          <ProtectedRoute allowedRoles={[ROLES.CITIZEN]}>
            <ReportEmergency />
          </ProtectedRoute>
        }
      />
      <Route
        path="/citizen/track"
        element={
          <ProtectedRoute allowedRoles={[ROLES.CITIZEN]}>
            <TrackEmergency />
          </ProtectedRoute>
        }
      />
      <Route
        path="/citizen/track/:id"
        element={
          <ProtectedRoute allowedRoles={[ROLES.CITIZEN]}>
            <TrackEmergency />
          </ProtectedRoute>
        }
      />
      <Route
        path="/citizen/history"
        element={
          <ProtectedRoute allowedRoles={[ROLES.CITIZEN]}>
            <History />
          </ProtectedRoute>
        }
      />
      <Route
        path="/citizen/support"
        element={
          <ProtectedRoute allowedRoles={[ROLES.CITIZEN]}>
            <Support />
          </ProtectedRoute>
        }
      />
      <Route
        path="/citizen/*"
        element={
          <ProtectedRoute allowedRoles={[ROLES.CITIZEN]}>
            <CitizenLayout breadcrumbs={[{ label: 'Not found' }]}>
              <NotFoundPage />
            </CitizenLayout>
          </ProtectedRoute>
        }
      />

      {/* Volunteer Portal */}
      <Route
        path="/volunteer/dashboard"
        element={
          <ProtectedRoute allowedRoles={[ROLES.VOLUNTEER]}>
            <VolunteerDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/volunteer/availability"
        element={
          <ProtectedRoute allowedRoles={[ROLES.VOLUNTEER]}>
            <VolunteerAvailability />
          </ProtectedRoute>
        }
      />
      <Route
        path="/volunteer/profile"
        element={
          <ProtectedRoute allowedRoles={[ROLES.VOLUNTEER]}>
            <VolunteerProfile />
          </ProtectedRoute>
        }
      />
      <Route
        path="/volunteer/history"
        element={
          <ProtectedRoute allowedRoles={[ROLES.VOLUNTEER]}>
            <VolunteerHistory />
          </ProtectedRoute>
        }
      />
      <Route
        path="/volunteer/*"
        element={
          <ProtectedRoute allowedRoles={[ROLES.VOLUNTEER]}>
            <VolunteerLayout breadcrumbs={[{ label: 'Not found' }]}>
              <NotFoundPage />
            </VolunteerLayout>
          </ProtectedRoute>
        }
      />

      {/* Coordinator Portal */}
      <Route
        path="/coordinator/dashboard"
        element={
          <ProtectedRoute allowedRoles={[ROLES.COORDINATOR]}>
            <CoordinatorDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/coordinator/map"
        element={
          <ProtectedRoute allowedRoles={[ROLES.COORDINATOR]}>
            <CoordinatorMap />
          </ProtectedRoute>
        }
      />
      <Route
        path="/coordinator/volunteers"
        element={
          <ProtectedRoute allowedRoles={[ROLES.COORDINATOR]}>
            <CoordinatorVolunteers />
          </ProtectedRoute>
        }
      />
      <Route
        path="/coordinator/resources"
        element={
          <ProtectedRoute allowedRoles={[ROLES.COORDINATOR]}>
            <CoordinatorResources />
          </ProtectedRoute>
        }
      />
      <Route
        path="/coordinator/escalations"
        element={
          <ProtectedRoute allowedRoles={[ROLES.COORDINATOR]}>
            <CoordinatorEscalations />
          </ProtectedRoute>
        }
      />
      <Route
        path="/coordinator/*"
        element={
          <ProtectedRoute allowedRoles={[ROLES.COORDINATOR]}>
            <CoordinatorLayout breadcrumbs={[{ label: 'Not found' }]}>
              <NotFoundPage />
            </CoordinatorLayout>
          </ProtectedRoute>
        }
      />

      {/* Admin Portal */}
      <Route
        path="/admin/dashboard"
        element={
          <ProtectedRoute allowedRoles={[ROLES.ADMIN]}>
            <AdminPlaceholder sectionTitle="Users" />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/approvals"
        element={
          <ProtectedRoute allowedRoles={[ROLES.ADMIN]}>
            <AdminPlaceholder sectionTitle="Volunteer approvals" />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/platform"
        element={
          <ProtectedRoute allowedRoles={[ROLES.ADMIN]}>
            <AdminPlaceholder sectionTitle="Platform configuration" />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/audit"
        element={
          <ProtectedRoute allowedRoles={[ROLES.ADMIN]}>
            <AdminPlaceholder sectionTitle="Audit log" />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/*"
        element={
          <ProtectedRoute allowedRoles={[ROLES.ADMIN]}>
            <AdminLayout breadcrumbs={[{ label: 'Not found' }]}>
              <NotFoundPage />
            </AdminLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="*"
        element={
          <PublicLayout
            breadcrumbs={[
              { label: 'Home', to: '/' },
              { label: 'Page not found' },
            ]}
          >
            <NotFoundPage />
          </PublicLayout>
        }
      />
      </Routes>
      </Suspense>
      <SiteAssistant />
    </HelplineProvider>
  );
}

function ScrollToTop() {
  const { pathname, search } = useLocation();

  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.scrollTo(0, 0);
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
    }
  }, [pathname, search]);

  return null;
}

export function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter basename={import.meta.env.BASE_URL}>
          <ScrollToTop />
          <AppRoutes />
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
