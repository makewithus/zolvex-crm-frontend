import { Routes, Route } from 'react-router-dom';
import { MainLayout } from '@/components/layouts/MainLayout';
import { Dashboard } from '@/pages/Dashboard';
import { LandingPage } from '@/pages/LandingPage';
import { Login } from '@/features/auth';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useEffect } from 'react';
import { FEATURE_REGISTRY } from '@/config/features';
import { useCurrentUser } from '@/features/auth/hooks/useAuth';
import { CitiesList } from '@/features/cities';
import { UsersList } from '@/features/users';
import { RolesList } from '@/features/roles';
import { ServicesList } from '@/features/services';
import { PricingRulesList } from '@/features/pricing-rules';
import { LeadList, LeadDetail, LeadForm } from '@/features/leads';
import CustomerList from '@/features/customers/pages/CustomerList';
import CustomerDetail from '@/features/customers/pages/CustomerDetail';

import { BookingsList } from '@/features/bookings/pages/BookingsList';
import { BookingDetail } from '@/features/bookings/pages/BookingDetail';
import { JobsList } from '@/features/jobs/pages/JobsList';
import { JobDetail } from '@/features/jobs/pages/JobDetail';
import { JobCalendar } from '@/features/jobs/pages/JobCalendar';
import { InvoiceList } from '@/features/invoices/pages/InvoiceList';
import { InvoiceDetail } from '@/features/invoices/pages/InvoiceDetail';
import { PaymentsList } from '@/features/payments/pages/PaymentsList';
import { ReportsDashboard } from '@/features/reports/pages/ReportsDashboard';
import { FinancialReport } from '@/features/reports/pages/FinancialReport';
import { OperationalReport } from '@/features/reports/pages/OperationalReport';
import { TechnicianReport } from '@/features/reports/pages/TechnicianReport';
import { GSTReport } from '@/features/reports/pages/GSTReport';
import { FinanceOverviewReport } from '@/features/reports/pages/FinanceOverviewReport';
import { Settings } from '@/features/settings/pages/Settings';
import ChecklistTemplates from '@/features/settings/pages/ChecklistTemplates';
import ComplaintList from '@/features/complaints/pages/ComplaintList';
import ComplaintDetail from '@/features/complaints/pages/ComplaintDetail';
import FeedbackList from '@/features/feedback/pages/FeedbackList';
import WhatsAppInbox from '@/features/whatsapp/pages/WhatsAppInbox';
import { ExpenseList } from '@/features/expenses/pages/ExpenseList';
import { QuoteList } from '@/features/quotes/pages/QuoteList';
import { QuoteDetail } from '@/features/quotes/pages/QuoteDetail';

const PrivateRoute = ({ children }: { children: React.ReactNode }) => {
  const token = localStorage.getItem('token');
  const location = useLocation();
  const navigate = useNavigate();

  // Re-validate token on every mount to prevent bfcache from showing
  // protected pages after logout (browser Back button issue).
  useEffect(() => {
    const checkToken = () => {
      if (!localStorage.getItem('token')) {
        navigate('/login', { replace: true });
      }
    };

    checkToken();

    // Handle bfcache restorations (when the user clicks the browser back button)
    const handlePageShow = (event: PageTransitionEvent) => {
      if (event.persisted) {
        checkToken();
      }
    };
    window.addEventListener('pageshow', handlePageShow);
    return () => {
      window.removeEventListener('pageshow', handlePageShow);
    };
  }, [navigate]);

  if (!token) {
    if (location.pathname === '/') {
      return <LandingPage />;
    }
    return <Navigate to="/login" replace />;
  }
  return <>{children}</>;
};

const getFeatureRoles = (routePath: string, extraRoles: string[] = []): string[] => {
  const feat = FEATURE_REGISTRY.find((f) => f.route === routePath);
  const base = feat ? feat.requiredRoles : [];
  return Array.from(new Set([...base, ...extraRoles]));
};

const RoleGuard = ({ routePath, extraRoles, children }: { routePath: string; extraRoles?: string[]; children: React.ReactNode }) => {
  const { data: currentUser, isLoading } = useCurrentUser();
  const token = localStorage.getItem('token');
  const userRole = currentUser?.role?.name || localStorage.getItem('userRole') || '';

  if (!token) {
    return <Navigate to="/login" replace />;
  }
  if (!userRole && isLoading) {
    return null;
  }
  const allowed = getFeatureRoles(routePath, extraRoles);
  if (!userRole || !allowed.includes(userRole)) {
    return <Navigate to="/" replace />;
  }
  return <>{children}</>;
};

export const AppRoutes = () => {
  return (
    <Routes>
      <Route path="/home" element={<LandingPage />} />
      <Route path="/login" element={<Login />} />
      <Route path="/" element={
        <PrivateRoute>
          <MainLayout />
        </PrivateRoute>
      }>
        <Route index element={<Dashboard />} />
        <Route path="cities" element={<RoleGuard routePath="/cities"><CitiesList /></RoleGuard>} />
        <Route path="users" element={<RoleGuard routePath="/users"><UsersList /></RoleGuard>} />
        <Route path="roles" element={<RoleGuard routePath="/roles"><RolesList /></RoleGuard>} />
        <Route path="services" element={<RoleGuard routePath="/services"><ServicesList /></RoleGuard>} />
        <Route path="pricing-rules" element={<RoleGuard routePath="/pricing-rules"><PricingRulesList /></RoleGuard>} />
        <Route path="leads" element={<RoleGuard routePath="/leads"><LeadList /></RoleGuard>} />
        <Route path="leads/new" element={<RoleGuard routePath="/leads"><LeadForm /></RoleGuard>} />
        <Route path="leads/:id" element={<RoleGuard routePath="/leads"><LeadDetail /></RoleGuard>} />
        <Route path="leads/:id/edit" element={<RoleGuard routePath="/leads"><LeadForm /></RoleGuard>} />
        <Route path="customers" element={<RoleGuard routePath="/customers" extraRoles={['Finance', 'Technician']}><CustomerList /></RoleGuard>} />
        <Route path="customers/:id" element={<RoleGuard routePath="/customers" extraRoles={['Finance', 'Technician']}><CustomerDetail /></RoleGuard>} />
        
        {/* Bookings */}
        <Route path="bookings" element={<RoleGuard routePath="/bookings" extraRoles={['Finance', 'Technician']}><BookingsList /></RoleGuard>} />
        <Route path="bookings/:id" element={<RoleGuard routePath="/bookings" extraRoles={['Finance', 'Technician']}><BookingDetail /></RoleGuard>} />

        {/* Jobs */}
        <Route path="jobs" element={<RoleGuard routePath="/jobs" extraRoles={['Finance', 'Technician']}><JobsList /></RoleGuard>} />
        <Route path="jobs/:id" element={<RoleGuard routePath="/jobs" extraRoles={['Finance', 'Technician']}><JobDetail /></RoleGuard>} />
        <Route path="calendar" element={<RoleGuard routePath="/calendar"><JobCalendar /></RoleGuard>} />
        <Route path="invoices" element={<RoleGuard routePath="/invoices" extraRoles={['Support Agent']}><InvoiceList /></RoleGuard>} />
        <Route path="invoices/:id" element={<RoleGuard routePath="/invoices" extraRoles={['Support Agent']}><InvoiceDetail /></RoleGuard>} />
        <Route path="payments" element={<RoleGuard routePath="/payments"><PaymentsList /></RoleGuard>} />
        <Route path="reports" element={<RoleGuard routePath="/reports"><ReportsDashboard /></RoleGuard>} />
        <Route path="reports/financial" element={<RoleGuard routePath="/reports"><FinancialReport /></RoleGuard>} />
        <Route path="reports/operational" element={<RoleGuard routePath="/reports"><OperationalReport /></RoleGuard>} />
        <Route path="reports/technician" element={<RoleGuard routePath="/reports"><TechnicianReport /></RoleGuard>} />
        <Route path="reports/gst" element={<RoleGuard routePath="/reports"><GSTReport /></RoleGuard>} />
        <Route path="reports/finance-overview" element={<RoleGuard routePath="/reports"><FinanceOverviewReport /></RoleGuard>} />
        <Route path="settings" element={<RoleGuard routePath="/settings"><Settings /></RoleGuard>} />
        <Route path="settings/checklists" element={<RoleGuard routePath="/settings" extraRoles={['City Manager']}><ChecklistTemplates /></RoleGuard>} />
        <Route path="complaints" element={<RoleGuard routePath="/complaints"><ComplaintList /></RoleGuard>} />
        <Route path="complaints/:id" element={<RoleGuard routePath="/complaints"><ComplaintDetail /></RoleGuard>} />
        <Route path="feedback" element={<RoleGuard routePath="/feedback"><FeedbackList /></RoleGuard>} />
        <Route path="whatsapp" element={<RoleGuard routePath="/whatsapp"><WhatsAppInbox /></RoleGuard>} />
        {/* Finance — Expense Module */}
        <Route path="expenses" element={<RoleGuard routePath="/expenses"><ExpenseList /></RoleGuard>} />
        {/* Finance — Quotation Module */}
        <Route path="quotations" element={<RoleGuard routePath="/quotations"><QuoteList /></RoleGuard>} />
        <Route path="quotations/:id" element={<RoleGuard routePath="/quotations"><QuoteDetail /></RoleGuard>} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};
