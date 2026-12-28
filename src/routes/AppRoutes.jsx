import React, { Suspense, lazy } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

import AuthLayout from '../layouts/AuthLayout';
import SuperAdminLayout from '../layouts/SuperAdminLayout';
import OrganizationLayout from '../layouts/OrganizationLayout';
import TeacherLayout from '../layouts/TeacherLayout';
import ParentLayout from '../layouts/ParentLayout';
import EmployeeLayout from '../layouts/EmployeeLayout';

import ProtectedRoute from './ProtectedRoute';
import RoleRoute from './RoleRoute';
import Loader from '../components/common/Loader';

// Code-split routes for faster initial load
const Login = lazy(() => import('../pages/auth/Login'));
const Register = lazy(() => import('../pages/auth/Register'));
const ForgotPassword = lazy(() => import('../pages/auth/ForgotPassword'));
const ResetPassword = lazy(() => import('../pages/auth/ResetPassword'));
const NotFound = lazy(() => import('../pages/NotFound'));

const SuperAdminDashboard = lazy(() => import('../pages/superadmin/Dashboard'));
const Organizations = lazy(() => import('../pages/superadmin/Organizations'));
const CreateOrganization = lazy(() => import('../pages/superadmin/CreateOrganization'));
const Admins = lazy(() => import('../pages/superadmin/Admins'));
const Employees = lazy(() => import('../pages/organization/Employees'));
const Plans = lazy(() => import('../pages/superadmin/Plans'));
const Subscriptions = lazy(() => import('../pages/superadmin/Subscriptions'));
const Payments = lazy(() => import('../pages/superadmin/Payments'));
const Reports = lazy(() => import('../pages/superadmin/Reports'));
const Notifications = lazy(() => import('../pages/superadmin/Notifications'));
const Support = lazy(() => import('../pages/superadmin/Support'));
const Settings = lazy(() => import('../pages/superadmin/Settings'));
const OrgDashboard = lazy(() => import('../pages/organization/Dashboard'));
const AddEmployee = lazy(() => import('../pages/organization/AddEmployee'));
const Departments = lazy(() => import('../pages/organization/Departments'));
const Admissions = lazy(() => import('../pages/organization/Admissions'));
const Parents = lazy(() => import('../pages/organization/Parents'));
const Fees = lazy(() => import('../pages/organization/Fees'));
const TeacherAttendance = lazy(() => import('../pages/organization/TeacherAttendance'));
const Attendance = lazy(() => import('../pages/organization/Attendance'));
const LeaveRequests = lazy(() => import('../pages/organization/LeaveRequests'));
const Shifts = lazy(() => import('../pages/organization/Shifts'));
const OrgReports = lazy(() => import('../pages/organization/Reports'));
const CompanyProfile = lazy(() => import('../pages/organization/CompanyProfile'));
const OrgProfile = lazy(() => import('../pages/organization/Profile'));
const TeacherDashboard = lazy(() => import('../pages/teacher/TeacherDashboard'));
const TeacherPortal = lazy(() => import('../pages/teacher/TeacherPortal'));
const ParentDashboard = lazy(() => import('../pages/parent/ParentDashboard'));
const ParentChildren = lazy(() => import('../pages/parent/ParentChildren'));
const ParentAttendance = lazy(() => import('../pages/parent/ParentAttendance'));
const ParentLeaves = lazy(() => import('../pages/parent/ParentLeaves'));
const ParentAcademics = lazy(() => import('../pages/parent/ParentAcademics'));
const ParentHomework = lazy(() => import('../pages/parent/ParentHomework'));
const ParentFees = lazy(() => import('../pages/parent/ParentFees'));
const ParentCommunication = lazy(() => import('../pages/parent/ParentCommunication'));
const ParentNotifications = lazy(() => import('../pages/parent/ParentNotifications'));
const ParentBusTracking = lazy(() => import('../pages/parent/ParentBusTracking'));
const ParentPickup = lazy(() => import('../pages/parent/ParentPickup'));
const ParentProfileSettings = lazy(() => import('../pages/parent/ParentProfileSettings'));
const ParentPlaceholder = lazy(() => import('../pages/parent/ParentPlaceholder'));

const RootRedirect = () => {
  const { isAuthenticated, loading, user, getDefaultRouteForRole } = useAuth();
  if (loading) {
    return <Loader fullscreen label="Loading AttendFlow..." />;
  }
  return <Navigate to={isAuthenticated ? getDefaultRouteForRole(user?.role) : '/login'} replace />;
};

const PublicOnlyRoute = ({ children }) => {
  const { isAuthenticated, loading, user, getDefaultRouteForRole } = useAuth();
  if (loading) {
    return <Loader fullscreen label="Loading..." />;
  }
  if (isAuthenticated) {
    return <Navigate to={getDefaultRouteForRole(user?.role)} replace />;
  }
  return <AuthLayout>{children}</AuthLayout>;
};

const AppRoutes = () => {
  return (
    <Suspense fallback={<Loader fullscreen label="Loading page..." />}>
      <Routes>
        <Route path="/" element={<RootRedirect />} />

        {/* Public Auth Routes */}
        <Route
          path="/login"
          element={
            <PublicOnlyRoute>
              <Login />
            </PublicOnlyRoute>
          }
        />
        <Route
          path="/register"
          element={
            <PublicOnlyRoute>
              <Register />
            </PublicOnlyRoute>
          }
        />
        <Route
          path="/forgot-password"
          element={
            <PublicOnlyRoute>
              <ForgotPassword />
            </PublicOnlyRoute>
          }
        />
        <Route
          path="/reset-password"
          element={
            <PublicOnlyRoute>
              <ResetPassword />
            </PublicOnlyRoute>
          }
        />

        {/* Protected Routes */}
        <Route element={<ProtectedRoute />}>
          {/* Super Admin */}
          <Route element={<RoleRoute allowedRoles={['SUPER_ADMIN']} />}>
            <Route path="/superadmin" element={<SuperAdminLayout />}>
              <Route index element={<Navigate to="dashboard" replace />} />
              <Route path="dashboard" element={<SuperAdminDashboard />} />
              <Route path="organizations" element={<Organizations />} />
              <Route path="organizations/create" element={<CreateOrganization />} />
              <Route path="admins" element={<Admins />} />
              <Route path="teachers" element={<Employees />} />
              <Route path="employees" element={<Navigate to="/superadmin/teachers" replace />} />
              <Route path="plans" element={<Plans />} />
              <Route path="subscriptions" element={<Subscriptions />} />
              <Route path="payments" element={<Payments />} />
              <Route path="reports" element={<Reports />} />
              <Route path="notifications" element={<Notifications />} />
              <Route path="support" element={<Support />} />
              <Route path="roles" element={<Settings initialTab="roles" />} />
              <Route path="activity-logs" element={<Navigate to="/superadmin/dashboard" replace />} />
              <Route path="settings" element={<Settings initialTab="settings" />} />
              <Route path="profile" element={<Settings initialTab="profile" />} />
            </Route>
          </Route>

          {/* Organization Admin */}
          <Route element={<RoleRoute allowedRoles={['ORG_ADMIN']} />}>
            <Route path="/organization" element={<OrganizationLayout />}>
              <Route index element={<Navigate to="dashboard" replace />} />
              <Route path="dashboard" element={<OrgDashboard />} />
              <Route path="teachers" element={<Employees />} />
              <Route path="teachers/add" element={<AddEmployee />} />
              <Route path="employees" element={<Navigate to="/organization/teachers" replace />} />
              <Route path="employees/add" element={<Navigate to="/organization/teachers/add" replace />} />
              <Route path="departments" element={<Departments />} />
              <Route path="admissions" element={<Admissions />} />
              <Route path="parents" element={<Parents />} />
              <Route path="fees" element={<Fees />} />
              <Route path="teacher-attendance" element={<TeacherAttendance />} />
              <Route path="attendance" element={<Attendance />} />
              <Route path="leaves" element={<LeaveRequests />} />
              <Route path="shifts" element={<Shifts initialTab="shifts" />} />
              <Route path="holidays" element={<Shifts initialTab="holidays" />} />
              <Route path="reports" element={<OrgReports initialMode="reports" />} />
              <Route path="payroll" element={<OrgReports initialMode="payroll" />} />
              <Route path="notifications" element={<Notifications />} />
              <Route path="users" element={<OrgProfile initialTab="users" />} />
              <Route path="company-profile" element={<CompanyProfile />} />
              <Route path="settings" element={<OrgProfile initialTab="settings" />} />
            </Route>
          </Route>

          {/* Teacher */}
          <Route element={<RoleRoute allowedRoles={['TEACHER']} />}>
            <Route path="/teacher" element={<TeacherLayout />}>
              <Route index element={<Navigate to="dashboard" replace />} />
              <Route path="dashboard" element={<TeacherDashboard />} />
              <Route path="profile" element={<TeacherPortal section="profile" />} />
              <Route path="students" element={<TeacherPortal section="students" />} />
              <Route path="classes" element={<TeacherPortal section="classes" />} />
              <Route path="subjects" element={<TeacherPortal section="subjects" />} />
              <Route path="attendance" element={<TeacherPortal section="attendance" />} />
              <Route path="attendance-history" element={<TeacherPortal section="attendance-history" />} />
              <Route path="timetable" element={<TeacherPortal section="timetable" />} />
              <Route path="assignments" element={<TeacherPortal section="assignments" />} />
              <Route path="homework" element={<TeacherPortal section="homework" />} />
              <Route path="exams" element={<TeacherPortal section="exams" />} />
              <Route path="marks" element={<TeacherPortal section="marks" />} />
              <Route path="leaves" element={<TeacherPortal section="leaves" />} />
              <Route path="notifications" element={<TeacherPortal section="notifications" />} />
              <Route path="messages" element={<TeacherPortal section="messages" />} />
              <Route path="reports" element={<TeacherPortal section="reports" />} />
              <Route path="settings" element={<TeacherPortal section="settings" />} />
            </Route>
          </Route>

          {/* Parent */}
          <Route element={<RoleRoute allowedRoles={['PARENT']} />}>
            <Route path="/parent" element={<ParentLayout />}>
              <Route index element={<Navigate to="dashboard" replace />} />
              <Route path="dashboard" element={<ParentDashboard />} />
              <Route path="children" element={<ParentChildren />} />
              <Route path="attendance" element={<ParentAttendance />} />
              <Route path="leaves" element={<ParentLeaves />} />
              <Route path="academics" element={<ParentAcademics />} />
              <Route path="homework" element={<ParentHomework />} />
              <Route path="fees" element={<ParentFees />} />
              <Route path="communication" element={<ParentCommunication />} />
              <Route path="announcements" element={<ParentNotifications mode="announcements" />} />
              <Route path="notifications" element={<ParentNotifications mode="all" />} />
              <Route path="bus-tracking" element={<ParentBusTracking />} />
              <Route path="pickup" element={<ParentPickup />} />
              <Route path="profile" element={<ParentProfileSettings initialTab="profile" />} />
              <Route path="settings" element={<ParentProfileSettings initialTab="settings" />} />
            </Route>
          </Route>

          {/* Legacy /employee route disabled — school system uses Teachers only */}
          <Route path="/employee/*" element={<Navigate to="/login" replace />} />
        </Route>

        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  );
};

export default AppRoutes;
