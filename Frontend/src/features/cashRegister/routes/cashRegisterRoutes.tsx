import { Navigate, Routes, Route } from "react-router-dom";

import CashRegister from "../pages/CashRegister";
import CashRegisterDailyHistory from "../pages/CashRegisterDailyHistory";
import CashRegisterMonthlyHistory from "../pages/CashRegisterMonthlyHistory";

import { CashRegisterAgencyProvider } from "../context/CashRegisterAgencyContext";

function CashRegisterRoutes() {
  return (
    <CashRegisterAgencyProvider>
      <Routes>
        <Route index element={<CashRegister />} />

        <Route
          path="history"
          element={<Navigate to="daily" replace />}
        />

        <Route
          path="history/daily"
          element={<CashRegisterDailyHistory />}
        />

        <Route
          path="history/monthly"
          element={<CashRegisterMonthlyHistory />}
        />
      </Routes>
    </CashRegisterAgencyProvider>
  );
}

export default CashRegisterRoutes;