import { useEffect } from 'react';
import { useAuthStore } from '../store/authStore';
import { authApi } from '../api/auth';

export const useAuthInit = () => {
  const { accessToken, user, initAuth, clearAuth, isInitialized } = useAuthStore();

  useEffect(() => {
    if (isInitialized) return;

    const initializeAuth = async () => {
      if (accessToken && !user) {
        try {
          const userData = await authApi.getMe();
          initAuth(userData);
          console.log('Auth initialisiert: Benutzer vom Backend wiederhergestellt');
        } catch (error) {
          console.error('Fehler beim Wiederherstellen der Benutzersitzung:', error);
          clearAuth();
        }
      } else if (!accessToken) {
        useAuthStore.setState({ isInitialized: true });
      } else if (user) {
        useAuthStore.setState({ isInitialized: true });
        console.log('Auth initialisiert: Benutzer vom lokalen Speicher wiederhergestellt');
      }
    };

    initializeAuth();
  }, [accessToken, user, initAuth, clearAuth, isInitialized]);
};

