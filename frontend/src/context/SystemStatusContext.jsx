import { createContext, useCallback, useEffect, useState } from "react";
import { fetchHealthStatus } from "../services/healthService";

export const SystemStatusContext = createContext(null);

export function SystemStatusProvider({ children }) {
  const [health, setHealth] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const refreshHealth = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await fetchHealthStatus();
      setHealth(data);
    } catch (err) {
      setError(err);
      setHealth(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshHealth();
  }, [refreshHealth]);

  return (
    <SystemStatusContext.Provider
      value={{
        health,
        isLoading,
        error,
        refreshHealth,
      }}
    >
      {children}
    </SystemStatusContext.Provider>
  );
}
