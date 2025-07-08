import { useState } from "react";
import Login from "@/pages/login";
import Register from "@/pages/register";

interface AuthWrapperProps {
  onAuthSuccess: () => void;
}

export default function AuthWrapper({ onAuthSuccess }: AuthWrapperProps) {
  const [isLogin, setIsLogin] = useState(true);

  const handleSwitchToRegister = () => {
    setIsLogin(false);
  };

  const handleSwitchToLogin = () => {
    setIsLogin(true);
  };

  if (isLogin) {
    return (
      <Login
        onLoginSuccess={onAuthSuccess}
        onSwitchToRegister={handleSwitchToRegister}
      />
    );
  }

  return (
    <Register
      onRegisterSuccess={onAuthSuccess}
      onSwitchToLogin={handleSwitchToLogin}
    />
  );
}