import "./styles.css";
import React from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Layout from "./components/Layout";
import Landing from "./pages/Landing";
import Register from "./pages/Register";
import ClaimStatus from "./pages/ClaimStatus";
import Login from "./pages/Login";
import ClaimsNewDocuments from "./pages/ClaimsNewDocuments";
import ClaimDetail from "./pages/ClaimDetail";
import Dashboard from "./pages/Dashboard";
import ClaimsNew from "./pages/ClaimsNew";
import AdjusterClaimsQueue from "./pages/AdjusterClaimsQueue";
import AdminAnalytics from "./pages/AdminAnalytics";
import AdminStpRules from "./pages/AdminStpRules";
import AdminAuditLog from "./pages/AdminAuditLog";
import ClaimApproved from "./pages/ClaimApproved";
import AdjusterClaimWorkbench from "./pages/AdjusterClaimWorkbench";
import ClaimsNewRepairShop from "./pages/ClaimsNewRepairShop";

function App() {
  return (
    <BrowserRouter>

      <Routes>
        <Route element={<Layout />}>
                <Route path="/" element={<Landing />} />
      <Route path="/register" element={<Register />} />
      <Route path="/claims/:id/status" element={<ClaimStatus />} />
      <Route path="/login" element={<Login />} />
      <Route path="/claims/new/documents" element={<ClaimsNewDocuments />} />
      <Route path="/claims/:id" element={<ClaimDetail />} />
      <Route path="/dashboard" element={<Dashboard />} />
      <Route path="/claims/new" element={<ClaimsNew />} />
      <Route path="/adjuster/claims" element={<AdjusterClaimsQueue />} />
      <Route path="/admin/analytics" element={<AdminAnalytics />} />
      <Route path="/admin/stp-rules" element={<AdminStpRules />} />
      <Route path="/admin/audit-log" element={<AdminAuditLog />} />
      <Route path="/claims/:id/approved" element={<ClaimApproved />} />
      <Route path="/adjuster/claims/:id" element={<AdjusterClaimWorkbench />} />
      <Route path="/claims/new/repair-shop" element={<ClaimsNewRepairShop />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
