import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { authAPI, profileAPI } from '../services/api';
import { storageHelpers } from '../config/storage';
import logger from '../utils/logger';

interface User {
  id: string;
  email: string;
  name: string;
  phone?: string;
  default_sos_message?: string;
}

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, name: string) => Promise<void>;
  logout: () => Promise<void>;
  updateProfile: (data: { name?: string; phone?: string; default_sos_message?: string }) => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Check if user is already logged in
    const checkAuth = async () => {
      try {
        const token = await storageHelpers.getAccessToken();
        const storedProfile = await storageHelpers.getUserProfile();

        if (token && storedProfile) {
          // Try to refresh user profile with timeout
          try {
            // Add timeout to prevent hanging
            const profilePromise = profileAPI.get();
            const timeoutPromise = new Promise((_, reject) =>
              setTimeout(() => reject(new Error('Request timeout')), 5000)
            );
            
            const profile = await Promise.race([profilePromise, timeoutPromise]) as any;
            setUser(profile);
            await storageHelpers.setUserProfile(profile);
          } catch (error) {
            // Token might be invalid or network error, clear storage and continue
            logger.warn('Failed to refresh user profile:', error);
            await storageHelpers.clearTokens();
            await storageHelpers.setUserProfile(null);
            setUser(null);
          }
        } else {
          // No token or profile, user is not authenticated
          setUser(null);
        }
      } catch (error) {
        logger.error('Auth check error:', error);
        // On error, assume user is not authenticated
        setUser(null);
      } finally {
        setIsLoading(false);
      }
    };

    checkAuth();
  }, []);

  const login = async (email: string, password: string) => {
    try {
      const response = await authAPI.login(email, password);
      
      // Store tokens
      await storageHelpers.setAccessToken(response.tokens.accessToken);
      await storageHelpers.setRefreshToken(response.tokens.refreshToken);
      
      // Store user profile
      setUser(response.user);
      await storageHelpers.setUserProfile(response.user);

      logger.info('User logged in:', response.user.email);
    } catch (error: any) {
      logger.error('Login error:', error);
      throw error;
    }
  };

  const register = async (email: string, password: string, name: string) => {
    try {
      const response = await authAPI.register(email, password, name);
      
      // Store tokens
      await storageHelpers.setAccessToken(response.tokens.accessToken);
      await storageHelpers.setRefreshToken(response.tokens.refreshToken);
      
      // Store user profile
      setUser(response.user);
      await storageHelpers.setUserProfile(response.user);

      logger.info('User registered:', response.user.email);
    } catch (error: any) {
      logger.error('Registration error:', error);
      throw error;
    }
  };

  const logout = async () => {
    try {
      await storageHelpers.clearTokens();
      await storageHelpers.setUserProfile(null);
      setUser(null);
      logger.info('User logged out');
    } catch (error) {
      logger.error('Logout error:', error);
    }
  };

  const updateProfile = async (data: { name?: string; phone?: string; default_sos_message?: string }) => {
    try {
      const updated = await profileAPI.update(data);
      setUser(updated);
      await storageHelpers.setUserProfile(updated);
      logger.info('Profile updated');
    } catch (error: any) {
      logger.error('Profile update error:', error);
      throw error;
    }
  };

  const refreshUser = async () => {
    try {
      const profile = await profileAPI.get();
      setUser(profile);
      await storageHelpers.setUserProfile(profile);
    } catch (error) {
      logger.error('Error refreshing user:', error);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isLoading,
        login,
        register,
        logout,
        updateProfile,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

