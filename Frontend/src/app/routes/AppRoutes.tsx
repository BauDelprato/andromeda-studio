import { Routes, Route } from "react-router-dom";
import Layout from "@/components/layout/Layout";
import Dashboard from "@/pages/Dashboard"; //Re-reoutear cuando se haga la pagina de dashboard!!
import { ProtectedRoute } from "@/app/routes/ProtectedRoute";
import { AdminRoute } from "@/app/routes/AdminRoute";
import LoginPage from "@/features/auth/pages/LoginPage";
import AdminDashboardPage from "@/features/adminDashboard/pages/AdminDashboardPage";

import StudentRoutes from "@/features/students/routes/StudentRoutes";
import CrewRoutes from "@/features/crews/routes/CrewRoutes";
import RegistrationRoutes from "@/features/registrations/routes/RegistrationRoutes";
import PaymentRoutes from "@/features/payments/routes/PaymentRoutes";
import CashRegisterRoutes from "@/features/cashRegister/routes/cashRegisterRoutes";
import Discounts from "@/features/discounts/pages/Discounts"; // Importa la página de descuentos

function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />

      <Route element={<ProtectedRoute />}>
        <Route path="/" element={<Layout />}>
          <Route index element={<Dashboard />} />

          <Route path="students/*" element={<StudentRoutes />} />
          <Route path="crews/*" element={<CrewRoutes />} />
          <Route path="registrations/*" element={<RegistrationRoutes />} />
          <Route path="payments/*" element={<PaymentRoutes />} />
          <Route path="cash-register/*" element={<CashRegisterRoutes />} />
          <Route path="discounts" element={<Discounts />} />

          <Route element={<AdminRoute />}>
            <Route path="dashboard" element={<AdminDashboardPage />} />
          </Route>
        </Route>
      </Route>
    </Routes>
  );
}

export default AppRoutes;
