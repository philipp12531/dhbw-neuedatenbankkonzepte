import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { authApi } from '../api/auth';
import { useAuthStore } from '../store/authStore';
import { validateEmail, validateUsername, validatePassword } from '../utils/validation';
import {useNotification} from "../context/NotificationContext.tsx";

export const RegisterPage = () => {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { setAuth } = useAuthStore();
  const { showToast } = useNotification();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateUsername(username)) {
      showToast({
        message: 'Benutzername muss zwischen 3 und 30 Zeichen lang sein',
        type: 'error',
      });
      return;
    }

    if (!validateEmail(email)) {
      showToast({
        message: 'Ungültige E-Mail-Adresse',
        type: 'error',
      });
      return;
    }

    if (!validatePassword(password)) {
      showToast({
        message: 'Das Passwort muss mindestens 6 Zeichen lang sein!',
        type: 'error',
      });
      return;
    }

    setLoading(true);

    try {
      const result = await authApi.register(username, email, password);
      setAuth(result.user, result.accessToken, result.refreshToken);
      navigate('/');
    } catch (error: any) {
      showToast({
        message: error.response?.data?.message || 'Registrierung fehlgeschlagen',
        type: 'error',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center px-4">
      <div className="max-w-md w-full bg-white rounded-lg shadow-md p-8">
        <h1 className="text-3xl font-bold text-center mb-8">Konto erstellen</h1>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Benutzername</label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="Wählen Sie einen Benutzernamen"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">E-Mail</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="ihre@email.com"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Passwort</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="Min. 6 Zeichen"
              required
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition"
          >
            {loading ? 'Konto wird erstellt...' : 'Registrieren'}
          </button>
        </form>
        <div className="my-6 flex items-center">
          <div className="flex-1 border-t border-gray-300"></div>
          <span className="px-3 text-gray-500 text-sm">Anmelden</span>
          <div className="flex-1 border-t border-gray-300"></div>
        </div>
        <div className="text-center">
          <p className="text-gray-700 text-sm">Sie haben bereits ein Konto?{' '}<Link to="/login" className="text-blue-600 hover:text-blue-700 font-semibold transition">Anmelden</Link></p>
        </div>
      </div>
    </div>
  );
};

