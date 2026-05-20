import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import SuperadminDashboard from "../components/SuperadminDashboard";

export default function SuperadminDashboardPage() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);

  useEffect(() => {
    const token = localStorage.getItem("superadminToken");
    const userData = localStorage.getItem("superadminUser");
    
    if (!token) {
      navigate("/superadmin/login");
      return;
    }
    
    if (userData) {
      try {
        setUser(JSON.parse(userData));
      } catch (err) {
        console.error("Error parsing user data:", err);
        navigate("/superadmin/login");
      }
    }
  }, [navigate]);

  const handleLogout = () => {
    localStorage.removeItem("superadminToken");
    localStorage.removeItem("superadminUser");
    // Clear cookies
    document.cookie.split(";").forEach((c) => {
      document.cookie = c
        .replace(/^ +/, "")
        .replace(/=.*/, `=;expires=${new Date(0).toUTCString()};path=/`);
    });
    navigate("/superadmin/login");
  };

  if (!user) {
    return <div className="flex items-center justify-center min-h-screen">Loading...</div>;
  }

  return <SuperadminDashboard user={user} onLogout={handleLogout} />;
}
