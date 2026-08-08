import React, { createContext, useState, useContext, ReactNode } from 'react';

// Create Context
interface AuthContextType {
  isAuthenticated: boolean;
  user: { username: string; password: string } | null;
  login: (username: string, password: string) => boolean;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

// Create Provider Component
export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState<{ username: string; password: string } | null>(null);

  const login = (username: string, password: string) => {
    // Perform validation / API calls here
    if (username && password) {
      setIsAuthenticated(true);
      setUser({ username, password });
      return true;
    }
    return false;
  };

  const logout = () => {
    setIsAuthenticated(false);
    setUser(null);
  };

  const value: AuthContextType = { isAuthenticated, user, login, logout };

  return React.createElement(
    AuthContext.Provider,
    { value },
    children
  );
};

// Custom Hook for clean consumption
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
