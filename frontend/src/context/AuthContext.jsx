import React, { useState, useEffect, useCallback } from 'react';
import { authApi } from '../api/authApi';

import { AuthContext } from '../hooks/useAuth';

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState(null);

  const saveAuthSession = (userData) => {
    if (userData) {
      localStorage.setItem('aether_user', JSON.stringify(userData));
      setUser(userData);
    }
    setAuthError(null);
  };

  const clearAuthSession = useCallback(() => {
    localStorage.removeItem('aether_user');
    setUser(null);
  }, []);

  // Verify auth session on initial load
  useEffect(() => {
    let cancelled = false;
    async function checkAuth() {
      try {
        const res = await authApi.getMe();
        if (cancelled) return;
        if (res?.data?.user) {
          setUser(res.data.user);
          localStorage.setItem('aether_user', JSON.stringify(res.data.user));
        } else {
          clearAuthSession();
        }
      } catch (err) {
        if (cancelled) return;
        console.warn('Session verification failed:', err.message);
        clearAuthSession();
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    checkAuth();
    return () => { cancelled = true; };
  }, [clearAuthSession]);

  useEffect(() => {
    const handleUnauthorized = () => clearAuthSession();
    window.addEventListener('circlechat:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('circlechat:unauthorized', handleUnauthorized);
  }, [clearAuthSession]);

  // Login handler
  const login = async ({ email, password }) => {
    setAuthError(null);
    try {
      const res = await authApi.login({ email, password });
      const { user: loggedInUser } = res.data;
      saveAuthSession(loggedInUser);
      return { success: true, user: loggedInUser };
    } catch (err) {
      const errMsg = err.message || 'Login failed. Please check your credentials.';
      setAuthError(errMsg);
      return { success: false, error: errMsg };
    }
  };

  // Register handler
  const register = async (payload) => {
    setAuthError(null);
    try {
      const res = await authApi.register(payload);
      const { user: registeredUser } = res.data;
      saveAuthSession(registeredUser);
      return { success: true, user: registeredUser };
    } catch (err) {
      const errMsg = err.message || 'Registration failed. Please try again.';
      setAuthError(errMsg);
      return { success: false, error: errMsg };
    }
  };

  // Logout handler
  const logout = async () => {
    try {
      await authApi.logout();
    } catch (err) {
      console.warn('Logout API error:', err.message);
    } finally {
      clearAuthSession();
    }
  };

  // Update profile
  const updateProfile = async (updates) => {
    try {
      const res = await authApi.updateProfile(updates);
      const updatedUser = res?.data?.user || res?.user;
      if (updatedUser) {
        setUser(updatedUser);
        localStorage.setItem('aether_user', JSON.stringify(updatedUser));
        return { success: true, user: updatedUser };
      }
      return { success: false, error: 'No user data returned' };
    } catch (err) {
      return { success: false, error: err.message || 'Profile update failed' };
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        authError,
        isAuthenticated: !!user,
        login,
        register,
        logout,
        updateProfile,
        setUser,
        clearAuthSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
