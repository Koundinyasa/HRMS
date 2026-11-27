import { lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
// First screens stay in the main bundle so they open instantly.
import Login from "../features/auth/pages/Login";
import DomainVerification from "../features/domain-verification/pages/DomainVerification";
import { AdminChildRoutes } from "./AdminRoutes";
import PageLoader from "@/shared/components/PageLoader";

import ProtectedRoute from "./ProtectedRoute";

// Everything after login (layouts, sidebars, chatbot) and the less-used auth
// pages load on demand, keeping them out of the main bundle.
const ForgotPassword = lazy(() => import("../features/auth/pages/ForgotPassword"));
const VerifyOtp = lazy(() => import("../features/auth/pages/VerifyOtp"));
const ResetPassword = lazy(() => import("../features/auth/pages/ResetPassword"));
const FirstLoginResetPassword = lazy(
  () => import("@/features/auth/pages/FirstLoginResetPassword"),
);
const AdminLayout = lazy(() => import("@/features/admin/components/AdminLayout"));
const EmployeeRoutes = lazy(() => import("./EmployeeRoutes"));
const Unauthorized = lazy(() => import("./Unauthorized"));
import {
  ADMIN_PORTAL_ROLES,
  EMPLOYEE_PORTAL_ROLES,
} from "@/shared/constants/roles";

function AppRoutes() {
  return (
    <BrowserRouter>
      <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route path="/" element={<DomainVerification />} />
        <Route path="/:domain/login" element={<Login />} />
        <Route path="/:domain/forgot-password" element={<ForgotPassword />} />
        <Route path="/:domain/verify-otp" element={<VerifyOtp />} />
        <Route path="/:domain/reset-password" element={<ResetPassword />} />
        <Route path="/:domain/first-login-reset-password"
              element={<FirstLoginResetPassword />}
            />
 
        {/* ✅ Admin routes, role-protected */}
        <Route element={<ProtectedRoute allowedRoles={ADMIN_PORTAL_ROLES} />}>
          <Route path="/admin" element={<AdminLayout />}>
            {AdminChildRoutes}
          </Route>
          <Route path="/:domain/admin" element={<AdminLayout />}>
            {AdminChildRoutes}
          </Route>
        </Route>
 
        <Route element={<ProtectedRoute allowedRoles={EMPLOYEE_PORTAL_ROLES} />}>
          <Route path="/employee/*" element={<EmployeeRoutes />} />
          <Route path="/:domain/employee/*" element={<EmployeeRoutes />} />
        </Route>

        {/* Wrong role, and any address that matches nothing */}
        <Route path="/unauthorized" element={<Unauthorized />} />
        <Route path="*" element={<Unauthorized />} />
      </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
 
export default AppRoutes;
 
