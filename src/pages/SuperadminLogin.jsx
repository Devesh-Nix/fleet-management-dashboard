import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import SuperadminLogin from "../components/SuperadminLogin";

export default function SuperadminLoginPage() {
  const navigate = useNavigate();

  const handleLogin = (token, user) => {
    localStorage.setItem("superadminToken", token);
    localStorage.setItem("superadminUser", JSON.stringify(user));
    navigate("/superadmin/dashboard");
  };

  return <SuperadminLogin onLogin={handleLogin} />;
}
