import { useState } from "react";
import {
  Input,
  Button,
  Card,
  Typography,
  Checkbox,
} from "@material-tailwind/react";
import { superadminLogin } from "../api/auth";
// If you want a Google icon button, add your own SVG or PNG in assets and import like:
// import googleIcon from "../assets/google-icon.png";
import logo from "../assets/logo-dark.svg"; // replace with your logo file
// import sideImage from "../assets/side-image.jpg"; // replace with your side image

export default function SuperadminLogin({ onLogin }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    try {
      const data = await superadminLogin(email, password);
      onLogin(data.token, data.user);
    } catch (err) {
      setError(err.message);
    }
  };

  const backgroundImageUrl =
    "https://plus.unsplash.com/premium_photo-1661932015882-c35eee885897?q=80&w=2206&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D";

  return (
    <div className="flex min-h-screen">
      {/* Left side image + testimonial */}
      <div
        className="hidden lg:flex flex-1 bg-cover bg-center relative"
        style={{ backgroundImage: `url(${backgroundImageUrl})` }}
      >
        <div className="absolute inset-0 bg-black/50" />
        <div className="relative p-12 text-white flex flex-col justify-end h-full">
          <img src={logo} alt="Logo" className="w-28 mb-8 filter invert" />

        </div>
      </div>

      {/* Right side form */}
      <div className="flex flex-1 items-center justify-center bg-gray-50 p-6">
        <Card className="w-full max-w-md p-8 shadow-lg">
          <div className="text-center mb-6">
            <Typography variant="h4" className="font-bold">
              Superadmin Portal
            </Typography>
            <Typography variant="small" className="text-gray-600">
              Access administrative controls and system management.
            </Typography>
          </div>
          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label="Email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              size="lg"
            />

            <Input
              label="Password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              size="lg"
            />

            {error && (
              <Typography color="red" className="text-center text-sm">
                {error}
              </Typography>
            )}
            <Button
                  color="blue"
                  size="lg"
                  className="normal-case mt-4"
                  type="submit"
                  fullWidth
                >
                  Login to Superadmin
                </Button>

          </form>
        </Card>
      </div>
    </div>
  );
}
