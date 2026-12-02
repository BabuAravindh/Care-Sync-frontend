import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from '../api/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [doctorProfile, setDoctorProfile] = useState(null);
  const [loading, setLoading] = useState(!!localStorage.getItem('token'));

  const logout = useCallback(() => {
    localStorage.removeItem('token');
    setUser(null); setDoctorProfile(null);
  }, []);

  const refreshMe = useCallback(async () => {
    try {
      const d = await api('/auth/me');
      setUser(d.user); setDoctorProfile(d.doctorProfile);
    } catch { logout(); }
    finally { setLoading(false); }
  }, [logout]);

  // eslint-disable-next-line react-hooks/set-state-in-effect -- restoring the session from a stored token is a one-time bootstrap, not a render loop
  useEffect(() => { if (localStorage.getItem('token')) refreshMe(); }, [refreshMe]);

  useEffect(() => {
    window.addEventListener('auth:expired', logout);
    return () => window.removeEventListener('auth:expired', logout);
  }, [logout]);

  function login(data) {                      // data = { token, user, doctorProfile }
    localStorage.setItem('token', data.token);
    setUser(data.user); setDoctorProfile(data.doctorProfile ?? null);
  }

  return (
    <AuthContext.Provider value={{ user, doctorProfile, loading, login, logout, refreshMe }}>
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => useContext(AuthContext);
