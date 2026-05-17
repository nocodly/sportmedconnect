import { useState, useEffect, useCallback } from 'react';
import { dbMonitor } from '@/services/databaseMonitor';

export const useDatabaseHealth = () => {
  const [healthData, setHealthData] = useState({
    isConnected: true,
    connectionStatus: 'checking',
    lastChecked: new Date().toISOString(),
    error: null,
    report: null
  });

  useEffect(() => {
    // Ensure monitor is running
    dbMonitor.startMonitoring();

    const handleUpdate = (data) => {
      setHealthData({
        isConnected: data.status === 'healthy' || data.status === 'degraded',
        connectionStatus: data.status,
        lastChecked: data.report?.timestamp || new Date().toISOString(),
        error: data.report?.errors?.[0] || null,
        report: data.report
      });
    };

    const unsubscribe = dbMonitor.subscribe(handleUpdate);

    // Initial populate
    const history = dbMonitor.getConnectionHistory();
    if (history.length > 0) {
      const latest = history[0];
      setHealthData({
        isConnected: latest.status === 'healthy' || latest.status === 'degraded',
        connectionStatus: latest.status,
        lastChecked: latest.timestamp,
        error: latest.errors?.[0] || null,
        report: null // Requires full runCheck to populate report
      });
    }

    return () => unsubscribe();
  }, []);

  const manualRetry = useCallback(async () => {
    setHealthData(prev => ({ ...prev, connectionStatus: 'checking', error: null }));
    await dbMonitor.runCheck();
  }, []);

  return {
    ...healthData,
    manualRetry
  };
};