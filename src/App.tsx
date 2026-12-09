import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { MainLayout } from '@/components/layout/MainLayout';
import { ParticipantLayout } from '@/components/layout/ParticipantLayout';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { AdminGuard } from '@/components/auth/AdminGuard';
import { HomePage } from '@/pages/public/HomePage';
import { AboutPage } from '@/pages/public/AboutPage';
import { EventsPage } from '@/pages/public/EventsPage';
import { EventDetailsPage } from '@/pages/public/EventDetailsPage';
import { SchedulePage } from '@/pages/public/SchedulePage';
import { SponsorsPage } from '@/pages/public/SponsorsPage';
import { RegisterPage } from '@/pages/public/RegisterPage';
import { PaymentPage } from '@/pages/public/PaymentPage';
import { ConfirmationPage } from '@/pages/public/ConfirmationPage';
import { ContactPage } from '@/pages/public/ContactPage';
import { FaqPage } from '@/pages/public/FaqPage';
import { NotFoundPage } from '@/pages/public/NotFoundPage';
import { ParticipantLoginPage } from '@/pages/participant/ParticipantLoginPage';
import { ParticipantDashboardPage } from '@/pages/participant/ParticipantDashboardPage';
import { AdminLoginPage } from '@/pages/admin/AdminLoginPage';
import { AdminOverviewPage } from '@/pages/admin/AdminOverviewPage';
import { AdminCheckInPage } from '@/pages/admin/AdminCheckInPage';
import { AdminRegistrationsPage } from '@/pages/admin/AdminRegistrationsPage';
import { AdminPaymentsPage } from '@/pages/admin/AdminPaymentsPage';
import { AdminEventsPage } from '@/pages/admin/AdminEventsPage';
import { AdminSponsorsPage } from '@/pages/admin/AdminSponsorsPage';
import { AdminAnnouncementsPage } from '@/pages/admin/AdminAnnouncementsPage';
import { AdminEnquiriesPage } from '@/pages/admin/AdminEnquiriesPage';
import { AdminTeamPage } from '@/pages/admin/AdminTeamPage';
import { AdminSettingsPage } from '@/pages/admin/AdminSettingsPage';
import { AdminAuditLogsPage } from '@/pages/admin/AdminAuditLogsPage';

// This file maps URLs to pages and wraps related pages in their shared layouts.
export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<MainLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/events" element={<EventsPage />} />
          <Route path="/events/:slug" element={<EventDetailsPage />} />
          <Route path="/schedule" element={<SchedulePage />} />
          <Route path="/sponsors" element={<SponsorsPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/payment" element={<PaymentPage />} />
          <Route path="/confirmation" element={<ConfirmationPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/faq" element={<FaqPage />} />
          <Route path="/login" element={<ParticipantLoginPage />} />
        </Route>

        <Route element={<ParticipantLayout />}>
          <Route path="/dashboard" element={<ParticipantDashboardPage />} />
        </Route>

        <Route path="/admin/login" element={<AdminLoginPage />} />

        {/* Every staff page sits behind a session + staff-profile check. */}
        <Route element={<AdminGuard />}>
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<AdminOverviewPage />} />
            <Route path="registrations" element={<AdminRegistrationsPage />} />
            <Route path="payments" element={<AdminPaymentsPage />} />
            <Route path="events" element={<AdminEventsPage />} />
            <Route path="sponsors" element={<AdminSponsorsPage />} />
            <Route path="announcements" element={<AdminAnnouncementsPage />} />
            <Route path="enquiries" element={<AdminEnquiriesPage />} />
            <Route path="check-in" element={<AdminCheckInPage />} />
            <Route path="team" element={<AdminTeamPage />} />
            <Route path="settings" element={<AdminSettingsPage />} />
            <Route path="audit-logs" element={<AdminAuditLogsPage />} />
            <Route path="*" element={<Navigate to="/admin" replace />} />
          </Route>
        </Route>

        <Route element={<MainLayout />}>
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
