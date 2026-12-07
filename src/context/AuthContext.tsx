import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { apiClient, ApiError } from '../services/api/apiClient';
import type { LoginRequest, RegisterRequest, UserResponse } from '../services/api/contracts';
import { authService } from '../services/auth/authService';

interface AuthContextValue {
  user: UserResponse | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  login: (request: LoginRequest) => Promise<UserResponse>;
  register: (request: RegisterRequest) => Promise<UserResponse>;
  logout: () => void;
  clearError: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserResponse | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(() => Boolean(authService.getToken()));
  const [error, setError] = useState<string | null>(null);

  const handleUnauthorized = useCallback(() => {
    authService.clearToken();
    setUser(null);
  }, []);

  useEffect(() => {
    apiClient.setUnauthorizedHandler(handleUnauthorized);
    return () => apiClient.setUnauthorizedHandler(null);
  }, [handleUnauthorized]);

  useEffect(() => {
    const token = authService.getToken();
    if (!token) {
      setIsLoading(false);
      return;
    }

    let cancelled = false;
    authService
      .me()
      .then((profile) => {
        if (!cancelled) {
          setUser(profile);
        }
      })
      .catch(() => {
        if (!cancelled) {
          authService.clearToken();
          setUser(null);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(async (request: LoginRequest): Promise<UserResponse> => {
    setError(null);
    setIsLoading(true);
    try {
      const response = await authService.login(request);
      setUser(response.user);
      return response.user;
    } catch (err) {
      const message = err instanceof ApiError ? err.message : 'Unable to sign in';
      setError(message);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const register = useCallback(async (request: RegisterRequest): Promise<UserResponse> => {
    setError(null);
    setIsLoading(true);
    try {
      const response = await authService.register(request);
      setUser(response.user);
      return response.user;
    } catch (err) {
      const message = err instanceof ApiError ? err.message : 'Unable to register';
      setError(message);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const logout = useCallback(() => {
    authService.logout();
    setUser(null);
    setError(null);
  }, []);

  const clearError = useCallback(() => setError(null), []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        isLoading,
        error,
        login,
        register,
        logout,
        clearError,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
