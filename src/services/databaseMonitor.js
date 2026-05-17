import { checkDatabaseHealth } from '@/utils/supabaseHealthCheck';
import { subscribeToConnectionStatus } from '@/lib/supabaseClient';

class DatabaseMonitor {
  constructor() {
    this.intervalId = null;
    this.currentStatus = 'unknown';
    this.history = this.loadHistory();
    this.listeners = new Set();
  }

  loadHistory() {
    try {
      const stored = localStorage.getItem('db_connection_history');
      return stored ? JSON.parse(stored) : [];
    } catch (e) {
      return [];
    }
  }

  saveHistory(entry) {
    this.history.unshift(entry);
    if (this.history.length > 10) this.history.pop();
    try {
      localStorage.setItem('db_connection_history', JSON.stringify(this.history));
    } catch (e) {}
  }

  notifyListeners(data) {
    this.listeners.forEach(listener => listener(data));
  }

  subscribe(callback) {
    this.listeners.add(callback);
    return () => this.listeners.delete(callback);
  }

  async runCheck() {
    const report = await checkDatabaseHealth();
    this.currentStatus = report.overallStatus;
    
    this.saveHistory({
      timestamp: report.timestamp,
      status: report.overallStatus,
      connection: report.connection,
      errors: report.errors
    });

    this.notifyListeners({
      status: this.currentStatus,
      report,
      history: this.history
    });
  }

  startMonitoring(intervalMs = 30000) {
    if (this.intervalId) return;
    console.log(`[DBMonitor] Starting background monitoring (Interval: ${intervalMs}ms)`);
    
    // Initial check
    this.runCheck();
    
    // Schedule loop
    this.intervalId = setInterval(() => this.runCheck(), intervalMs);

    // Also listen to raw client status changes
    this.clientUnsub = subscribeToConnectionStatus((status) => {
      if (status === 'disconnected' && this.currentStatus !== 'error') {
        this.runCheck(); // Force check on client disconnect
      }
    });
  }

  stopMonitoring() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
    if (this.clientUnsub) {
      this.clientUnsub();
      this.clientUnsub = null;
    }
    console.log('[DBMonitor] Stopped background monitoring');
  }

  getCurrentStatus() {
    return this.currentStatus;
  }

  getConnectionHistory() {
    return this.history;
  }
}

export const dbMonitor = new DatabaseMonitor();