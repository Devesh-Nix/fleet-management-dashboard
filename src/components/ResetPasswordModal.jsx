  import React, { useState } from "react";
  import {
    Dialog,
    DialogHeader,
    DialogBody,
    DialogFooter,
    Input,
    Button,
    Typography, 
  } from "@material-tailwind/react";

  export default function ResetPasswordModal({ open, handleClose }) {
    const [email, setEmail] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");

    const handleSubmit = async (e) => {
      e.preventDefault();
      setError("");
      setMessage("");
      setLoading(true);

      if (!email || !newPassword || !confirmPassword) {
        setError("All fields are required");
        setLoading(false);
        return;
      }

      if (newPassword !== confirmPassword) {
        setError("Passwords do not match");
        setLoading(false);
        return;
      }

      if (newPassword.length < 6) {
        setError("Password must be at least 6 characters long");
        setLoading(false);
        return;
      }

      try {
        console.log('Attempting to reset password for:', email);
        
        // Use Vite environment variable or fallback to localhost for development
        const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000';
        
        const response = await fetch(
          `${API_BASE_URL}/veyza-api/v0/account/reset-password`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            credentials: "include",
            body: JSON.stringify({ email, newPassword }),
          }
        );

        console.log('Response status:', response.status);
        
        // Check if response is JSON
        const contentType = response.headers.get("content-type");
        if (!contentType || !contentType.includes("application/json")) {
          throw new Error("Server returned non-JSON response. Please check if the server is running.");
        }
        
        const data = await response.json();
        console.log('Response data:', data);

        if (!response.ok) {
          throw new Error(data.message || "Failed to reset password");
        }

        setMessage("Password reset successful! You can now login with your new password.");
        setEmail("");
        setNewPassword("");
        setConfirmPassword("");
        
        // Close modal after 2 seconds
        setTimeout(() => {
          handleClose();
          setMessage("");
        }, 2000);
      } catch (err) {
        console.error('Reset password error:', err);
        setError(err.message || "Failed to reset password");
      } finally {
        setLoading(false);
      }
    };

    const handleCloseModal = () => {
      setEmail("");
      setNewPassword("");
      setConfirmPassword("");
      setError("");
      setMessage("");
      handleClose();
    };

    return (
      <Dialog open={open} handler={handleCloseModal} size="sm">
        <DialogHeader>Reset Password</DialogHeader>
        <form onSubmit={handleSubmit}>
          <DialogBody className="space-y-4">
            <Typography variant="small" color="gray" className="mb-4">
              Enter your email and new password to reset your account password.
            </Typography>
            
            {error && (
              <div className="text-red-500 text-sm mb-4">{error}</div>
            )}
            
            {message && (
              <div className="text-green-500 text-sm mb-4">{message}</div>
            )}

            <Input
              type="email"
              label="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              disabled={loading}
            />

            <Input
              type="password"
              label="New Password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
              disabled={loading}
            />

            <Input
              type="password"
              label="Confirm New Password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              disabled={loading}
            />
          </DialogBody>
          <DialogFooter className="space-x-2">
            <Button 
              variant="text" 
              color="gray" 
              onClick={handleCloseModal}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button 
              type="submit" 
              color="blue"
              disabled={loading}
            >
              {loading ? "Resetting..." : "Reset Password"}
            </Button>
          </DialogFooter>
        </form>
      </Dialog>
    );
  }
