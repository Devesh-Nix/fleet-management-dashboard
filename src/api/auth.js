import { API_BASE_URL } from "../services/api";
export async function superadminLogin(email, password) {
  const res = await fetch(`${API_BASE_URL}/superadmin/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
    credentials: "include",
  });
  if (!res.ok) throw new Error((await res.json()).message || "Login failed");
  return res.json();
} 
 