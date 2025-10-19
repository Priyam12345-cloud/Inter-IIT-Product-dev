import { useState } from 'react';
import { LoginForm } from './components/LoginForm';
import { Dashboard } from './components/Dashboard';
import { Toaster } from './components/ui/sonner';

export default function App() {
  // Set to false to enable login screen, true to bypass
  const [isAuthenticated, setIsAuthenticated] = useState(true);

  const handleLogin = (email: string, password: string) => {
    // Mock authentication - in production, validate against Supabase
    if (email && password) {
      setIsAuthenticated(true);
    }
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
  };

  return (
    <>
      {isAuthenticated ? (
        <Dashboard onLogout={handleLogout} />
      ) : (
        <LoginForm onLogin={handleLogin} />
      )}
      <Toaster />
    </>
  );
}
