import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import { useSQLiteContext } from 'expo-sqlite';
import { SqliteStore, type DataStore, type User } from '../db/store';

interface AppCtx {
  store: DataStore;
  user: User | null;
  setUser: (u: User | null) => void;
}

const Ctx = createContext<AppCtx | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const db = useSQLiteContext();
  // Swap SqliteStore for a GoogleSheetsStore here once the API is wired up.
  const store = useMemo(() => new SqliteStore(db), [db]);
  const [user, setUser] = useState<User | null>(null);
  return <Ctx.Provider value={{ store, user, setUser }}>{children}</Ctx.Provider>;
}

export function useApp() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useApp must be inside AppProvider');
  return c;
}

/** For screens that require a signed-in user. */
export function useUser() {
  const { user } = useApp();
  return user;
}
