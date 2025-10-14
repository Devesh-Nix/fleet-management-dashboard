  // src/pages/Login.jsx
  import React, { useState } from "react";
  import {
    Card,
    CardBody,
    Typography,
    Input,
    Button, 
    Checkbox,
  } from "@material-tailwind/react";
import logo from "../assets/logo.png"; // adjust path as needed
import logoDark from "../assets/logo-dark.svg"; // Dark mode logo
import { useNavigate } from "react-router-dom";
import ResetPasswordModal from "../components/ResetPasswordModal";
import { API_BASE_URL } from '../services/api';  const backgroundImageUrl =
    "https://plus.unsplash.com/premium_photo-1661932015882-c35eee885897?q=80&w=2206&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D";

  export default function Login() {
    const navigate = useNavigate();

    // State for email and password
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [showResetModal, setShowResetModal] = useState(false);

    const handleLogin = async (event) => {
      event.preventDefault();
      setError("");

      if (!email || !password) {
        setError("Please enter your email and password.");
        return;
      }

    try {
    const response = await fetch(
      `${API_BASE_URL}/account/login`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
          // Removed Authorization header here, as token is not available yet
        },
        credentials: "include", // @gau
        body: JSON.stringify({ email, password }),
      }
    );


        if (!response.ok) {
          throw new Error("Invalid credentials");
        }
        // Parse JSON response to get token, user, and account
        const data = await response.json();
        console.log(data);
        const { token, user, account } = data;
        // if (!token) {
        //   throw new Error("No token found in response");
        // }

        // Store token and accountId in localStorage for subsequent requests
        localStorage.setItem("authToken", token);
        if (user && user.account_id) {
          localStorage.setItem("accountId", user.account_id);
        }
        // Store account data as well
        if (account) {
          localStorage.setItem("accountData", JSON.stringify(account));
        }

        // Navigate to the dashboard
        navigate("/dashboard");
      } catch (err) {
        console.error("Login failed:", err);
        setError("Login failed. Please check your credentials and try again.");
      }
    };

    return (
      <div className="relative flex min-h-screen bg-white">
        {/* Logo in the top-left */}
        <div className="absolute top-6 left-6 z-10 flex items-center">
          <img src={logoDark} alt="Veyza Logo" className="h-10 object-contain mr-2" />
        </div>

        {/* Left side (hidden on small screens) */}
        <div
          className="hidden lg:flex w-1/2 bg-cover bg-center"
          style={{ backgroundImage: `url(${backgroundImageUrl})` }}
        >
          <div className="w-full h-full bg-black/40 flex items-center justify-center">
            {/* Optionally, add branding text here */}
          </div>
        </div>

        {/* Right side: Login form */}
        <div className="w-full lg:w-1/2 flex items-center justify-center p-8">
          <Card className="w-full max-w-md shadow-lg rounded-lg">
            <CardBody>
              <Typography
                variant="h5"
                color="blue-gray"
                className="mb-6 font-bold"
              >
                Welcome Back
              </Typography>
              {error && (
                <div className="mb-4 text-sm text-red-500">{error}</div>
              )}
              <form className="flex flex-col gap-4" onSubmit={handleLogin}>
                {/* Email Input */}
                <Input
                  type="email"
                  label="Email"
                  size="lg"
                  className="w-full"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />

                {/* Password Input */}
                <Input
                  type="password"
                  label="Password"
                  size="lg"
                  className="w-full"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />

                {/* Remember Me and Forgot Password */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center">
                    <Checkbox id="rememberMe" containerProps={{ className: "p-0" }} />
                    <label
                      htmlFor="rememberMe"
                      className="text-sm text-blue-gray-500 ml-1 cursor-pointer"
                    >
                      Remember Me
                    </label>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowResetModal(true)}
                    className="text-sm text-blue-600 hover:text-blue-800 cursor-pointer"
                  >
                    Forgot Password?
                  </button>
                </div>

                {/* Login Button */}
                <Button
                  color="blue"
                  size="lg"
                  className="normal-case mt-4"
                  type="submit"
                >
                  Login
                </Button>
              </form>
            </CardBody>
          </Card>
        </div>

        {/* Reset Password Modal */}
        <ResetPasswordModal
          open={showResetModal}
          handleClose={() => setShowResetModal(false)}
        />
      </div>
    );
  }
