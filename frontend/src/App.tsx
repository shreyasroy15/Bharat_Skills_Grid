import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from './contexts/AuthContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AiAssistantWidget } from './components/AiAssistantWidget';

// Public Pages
import { HomePage } from './pages/public/HomePage';
import { ExploreGigsPage } from './pages/public/ExploreGigsPage';
import { GigDetailsPage } from './pages/public/GigDetailsPage';
import { CategoriesPage, WorkersDirectoryPage } from './pages/public/CategoriesAndWorkersPages';
import {
  LoginPage,
  RegisterPage,
  ForgotPasswordPage,
  ResetPasswordPage,
} from './pages/public/AuthPages';
import {
  AboutPage,
  HowItWorksPage,
  PricingPage,
  ContactPage,
  HelpCenterPage,
} from './pages/public/InfoPages';

// Worker Pages
import {
  WorkerDashboardPage,
  WorkerProfilePage,
  WorkerSkillsPage,
  WorkerPortfolioPage,
  WorkerBidsPage,
  WorkerProjectsPage,
  WorkerFinancePage,
  WorkerTrustPage,
} from './pages/worker/WorkerPages';

// Client Pages
import { ClientPostGigPage } from './pages/client/ClientPostGigPage';
import {
  ClientDashboardPage,
  ClientApplicationsPage,
  ClientProjectsPage,
  ClientProjectDetailsPage,
  ClientPaymentsPage,
} from './pages/client/ClientPages';

// Admin Pages
import {
  AdminDashboardPage,
  AdminUsersPage,
  AdminVerificationsPage,
  AdminGigsAndCategoriesPage,
  AdminPaymentsAndDisputesPage,
  AdminAuditAndSettingsPage,
} from './pages/admin/AdminPages';

// Shared Portal Pages
import { NotificationsPage, MessagesPage, SettingsPage } from './pages/shared/SharedPortalPages';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
    },
  },
});

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            {/* Public Routes (14 pages) */}
            <Route path="/" element={<HomePage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/how-it-works" element={<HowItWorksPage />} />
            <Route path="/gigs" element={<ExploreGigsPage />} />
            <Route path="/gigs/:id" element={<GigDetailsPage />} />
            <Route path="/categories" element={<CategoriesPage />} />
            <Route path="/workers" element={<WorkersDirectoryPage />} />
            <Route path="/pricing" element={<PricingPage />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="/help" element={<HelpCenterPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />

            {/* Worker Portal Routes (15 pages) */}
            <Route
              path="/worker/dashboard"
              element={
                <ProtectedRoute allowedRoles={['worker']}>
                  <WorkerDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/worker/profile"
              element={
                <ProtectedRoute allowedRoles={['worker']}>
                  <WorkerProfilePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/worker/skills"
              element={
                <ProtectedRoute allowedRoles={['worker']}>
                  <WorkerSkillsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/worker/portfolio"
              element={
                <ProtectedRoute allowedRoles={['worker']}>
                  <WorkerPortfolioPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/worker/explore"
              element={
                <ProtectedRoute allowedRoles={['worker']}>
                  <ExploreGigsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/worker/bids"
              element={
                <ProtectedRoute allowedRoles={['worker']}>
                  <WorkerBidsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/worker/projects"
              element={
                <ProtectedRoute allowedRoles={['worker']}>
                  <WorkerProjectsPage completedOnly={false} />
                </ProtectedRoute>
              }
            />
            <Route
              path="/worker/completed"
              element={
                <ProtectedRoute allowedRoles={['worker']}>
                  <WorkerProjectsPage completedOnly={true} />
                </ProtectedRoute>
              }
            />
            <Route
              path="/worker/earnings"
              element={
                <ProtectedRoute allowedRoles={['worker']}>
                  <WorkerFinancePage mode="earnings" />
                </ProtectedRoute>
              }
            />
            <Route
              path="/worker/wallet"
              element={
                <ProtectedRoute allowedRoles={['worker']}>
                  <WorkerFinancePage mode="wallet" />
                </ProtectedRoute>
              }
            />
            <Route
              path="/worker/reviews"
              element={
                <ProtectedRoute allowedRoles={['worker']}>
                  <WorkerTrustPage mode="reviews" />
                </ProtectedRoute>
              }
            />
            <Route
              path="/worker/badges"
              element={
                <ProtectedRoute allowedRoles={['worker']}>
                  <WorkerTrustPage mode="badges" />
                </ProtectedRoute>
              }
            />
            <Route
              path="/worker/notifications"
              element={
                <ProtectedRoute allowedRoles={['worker']}>
                  <NotificationsPage portal="worker" />
                </ProtectedRoute>
              }
            />
            <Route
              path="/worker/messages"
              element={
                <ProtectedRoute allowedRoles={['worker']}>
                  <MessagesPage portal="worker" />
                </ProtectedRoute>
              }
            />
            <Route
              path="/worker/settings"
              element={
                <ProtectedRoute allowedRoles={['worker']}>
                  <SettingsPage portal="worker" />
                </ProtectedRoute>
              }
            />

            {/* Client Portal Routes (11 pages) */}
            <Route
              path="/client/dashboard"
              element={
                <ProtectedRoute allowedRoles={['client']}>
                  <ClientDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/client/post-gig"
              element={
                <ProtectedRoute allowedRoles={['client']}>
                  <ClientPostGigPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/client/projects"
              element={
                <ProtectedRoute allowedRoles={['client']}>
                  <ClientProjectsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/client/projects/:id"
              element={
                <ProtectedRoute allowedRoles={['client']}>
                  <ClientProjectDetailsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/client/applications"
              element={
                <ProtectedRoute allowedRoles={['client']}>
                  <ClientApplicationsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/client/workers"
              element={
                <ProtectedRoute allowedRoles={['client']}>
                  <WorkersDirectoryPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/client/milestones"
              element={
                <ProtectedRoute allowedRoles={['client']}>
                  <ClientProjectsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/client/payments"
              element={
                <ProtectedRoute allowedRoles={['client']}>
                  <ClientPaymentsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/client/messages"
              element={
                <ProtectedRoute allowedRoles={['client']}>
                  <MessagesPage portal="client" />
                </ProtectedRoute>
              }
            />
            <Route
              path="/client/reviews"
              element={
                <ProtectedRoute allowedRoles={['client']}>
                  <ClientProjectsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/client/settings"
              element={
                <ProtectedRoute allowedRoles={['client']}>
                  <SettingsPage portal="client" />
                </ProtectedRoute>
              }
            />

            {/* Admin Panel Routes (13 pages) */}
            <Route
              path="/admin"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/users"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminUsersPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/verifications"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminVerificationsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/clients"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminUsersPage roleFilter="client" />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/gigs"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminGigsAndCategoriesPage mode="gigs" />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/categories"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminGigsAndCategoriesPage mode="categories" />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/payments"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminPaymentsAndDisputesPage mode="payments" />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/disputes"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminPaymentsAndDisputesPage mode="disputes" />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/reviews"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminPaymentsAndDisputesPage mode="reviews" />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/reports"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminGigsAndCategoriesPage mode="reports" />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/analytics"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminDashboardPage analyticsView={true} />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/audit-logs"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminAuditAndSettingsPage mode="audit" />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/settings"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminAuditAndSettingsPage mode="settings" />
                </ProtectedRoute>
              }
            />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
          <AiAssistantWidget />
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
