// src/App.jsx
import React from "react";
import { Routes, Route } from "react-router-dom";

// Import pages and layouts
import MainLayout from "./layouts/MainLayout";
import Dashboard from "./pages/Dashboard";
import FleetUtilization from "./pages/FleetUtilization";
import FleetOperations from "./pages/FleetOperations";
import CreateTrip from "./pages/FleetOperations/CreateTrip";
import FleetMaintenance from "./pages/FleetMaintenance";
import Administration from "./pages/Administration";
import Subscription from "./pages/Subscription";
import Support from "./pages/Support";
import Login from "./pages/Login";
import Alerts from "./pages/Alerts";
import Reports from "./pages/Reports";
import BulkUploadGeofences from "./pages/FleetOperations/BulkUploadGeofences";
import SuperadminLoginPage from "./pages/SuperadminLogin";
import SuperadminDashboardPage from "./pages/SuperadminDashboard";

// Import the ProtectedRoute component changed to use relative imports
import ProtectedRoute from "./pages/ProtectedRoute";

export default function App() {
  return (
    <Routes>
      {/* Public Route */}
      <Route path="/login" element={<Login />} />

      {/* Superadmin Routes */}
      <Route path="/superadmin/login" element={<SuperadminLoginPage />} />
      <Route path="/superadmin/dashboard" element={<SuperadminDashboardPage />} />
      <Route path="/superadmin" element={<SuperadminDashboardPage />} />

      {/* Protected Routes */}
      <Route
        path="/*"
        element={
          <ProtectedRoute>
            <MainLayout />
          </ProtectedRoute>
        }
      >
        {/* Dashboard as index route */}
        <Route index element={<Dashboard />} />
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="fleet-utilization" element={<FleetUtilization />} />
        <Route path="create-trip" element={<CreateTrip />} />
        <Route path="fleet-operations" element={<FleetOperations />} />
        <Route path="fleet-maintenance" element={<FleetMaintenance />} />
        <Route path="administration" element={<Administration />} />
        <Route path="subscription" element={<Subscription />} />
        <Route path="support" element={<Support />} />
        <Route path="reports" element={<Reports />} />
        <Route path="alerts" element={<Alerts />} />

        {/* ✅ Fixed: Use relative path for nested route */}
        <Route path="bulk-upload-geofences" element={<BulkUploadGeofences />} />
      </Route>
    </Routes>
  );
}
