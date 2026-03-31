import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { authApi } from '../api/auth';
import { useAuthStore } from '../store/authStore';
import { validatePassword } from '../utils/validation';
import {useNotification} from "../context/NotificationContext.tsx";

export const LoginPage = () => {
  const [usernameOrEmail, setUsernameOrEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { setAuth } = useAuthStore();
  const { showToast } = useNotification();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!usernameOrEmail.trim()) {
      console.error('Bitte geben Sie Ihre E-Mail-Adresse oder Ihren Benutzernamen ein');
      return;
    }

    if (!validatePassword(password)) {
      console.error('Das Passwort muss mindestens 8 Zeichen lang sein und mindestens einen Großbuchstaben, einen Kleinbuchstaben, eine Zahl und ein Sonderzeichen enthalten');
      return;
    }

    setLoading(true);
    try {
      const result = await authApi.login(usernameOrEmail, password);
      setAuth(result.user, result.accessToken, result.refreshToken);
      navigate('/');
    } catch (error: any) {
      showToast({
        message: error.response?.data?.message || 'Anmeldung fehlgeschlagen - bitte überprüfen Sie Ihre Anmeldedaten',
        type: 'error',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center px-4">
      <div className="max-w-md w-full bg-white rounded-lg shadow-lg p-8">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-800 mb-2">Social-Chat</h1>
          <p className="text-gray-600">Melde dich mit deinem Account an</p>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Bentutzername oder E-Mail Adresse</label>
            <input
              type="text"
              value={usernameOrEmail}
              onChange={(e) => setUsernameOrEmail(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
              placeholder="Geben Sie Ihre E-Mail-Adresse oder Ihren Benutzernamen ein"
              disabled={loading}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Passwort</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
              placeholder="Geben Sie Ihr Passwort ein"
              disabled={loading}
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-semibold py-2 rounded-lg hover:from-blue-700 hover:to-indigo-700 disabled:from-gray-400 disabled:to-gray-400 disabled:cursor-not-allowed transition duration-200 mt-6">
            {loading ? 'Anmelden...' : 'Anmelden'}
          </button>
        </form>
        <div className="my-6 flex items-center">
          <div className="flex-1 border-t border-gray-300"></div>
          <span className="px-3 text-gray-500 text-sm">Registrieren</span>
          <div className="flex-1 border-t border-gray-300"></div>
        </div>
        <div className="text-center">
          <p className="text-gray-700 text-sm">Sie haben noch kein Konto ?{' '}<Link to="/register" className="text-blue-600 hover:text-blue-700 font-semibold transition">Registrieren</Link>
          </p>
        </div>
      </div>
    </div>
  );
};


