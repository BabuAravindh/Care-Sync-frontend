import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from '../api/api';

const SettingsContext = createContext(null);

export function SettingsProvider({ children }) {
  const [settings, setSettings] = useState({
    appName: 'MediCare',
    logoUrl: null,
    commissionType: 'percent',
    commissionValue: 10,
  });

  const reload = useCallback(async () => {
    try {
      const data = await api('/settings');
      setSettings(data);
    } catch {
      // keep previous/default settings on failure
    }
  }, []);

  // eslint-disable-next-line react-hooks/set-state-in-effect -- loading settings once at startup is a one-time bootstrap, not a render loop
  useEffect(() => { reload(); }, [reload]);

  useEffect(() => { document.title = settings.appName; }, [settings.appName]);

  return (
    <SettingsContext.Provider value={{ ...settings, reload }}>
      {children}
    </SettingsContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export const useSettings = () => useContext(SettingsContext);
