import React from 'react';
import { useDatabaseHealth } from '@/hooks/useDatabaseHealth';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { AlertCircle, CheckCircle2, RefreshCw, Clock, Database, Activity } from 'lucide-react';
import { dbMonitor } from '@/services/databaseMonitor';

const DatabaseStatusPage = () => {
  const { isConnected, connectionStatus, lastChecked, error, report, manualRetry } = useDatabaseHealth();
  const history = dbMonitor.getConnectionHistory();

  const getStatusColor = (status) => {
    switch(status) {
      case 'healthy': case 'ok': return 'text-green-500';
      case 'degraded': return 'text-yellow-500';
      case 'error': case 'disconnected': return 'text-destructive';
      default: return 'text-muted-foreground';
    }
  };

  return (
    <div className="container max-w-4xl py-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Database Diagnostics</h1>
          <p className="text-muted-foreground mt-1">System connection health and table access status.</p>
        </div>
        <Button onClick={manualRetry} disabled={connectionStatus === 'checking'}>
          <RefreshCw className={`w-4 h-4 mr-2 ${connectionStatus === 'checking' ? 'animate-spin' : ''}`} />
          Run Health Check
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="pt-6 flex flex-col items-center justify-center text-center">
            {isConnected ? <Database className="w-8 h-8 text-green-500 mb-2" /> : <Database className="w-8 h-8 text-destructive mb-2" />}
            <p className="text-sm text-muted-foreground">Overall Status</p>
            <p className={`font-bold capitalize ${getStatusColor(connectionStatus)}`}>{connectionStatus}</p>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="pt-6 flex flex-col items-center justify-center text-center">
            <Clock className="w-8 h-8 text-primary mb-2" />
            <p className="text-sm text-muted-foreground">Last Checked</p>
            <p className="font-medium">{new Date(lastChecked).toLocaleTimeString()}</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6 flex flex-col items-center justify-center text-center">
            <Activity className="w-8 h-8 text-primary mb-2" />
            <p className="text-sm text-muted-foreground">Uptime Checks</p>
            <p className="font-medium">{history.length} recent logs</p>
          </CardContent>
        </Card>
      </div>

      {error && (
        <div className="bg-destructive/10 border border-destructive text-destructive px-4 py-3 rounded-lg flex gap-3">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">Current Error</p>
            <p className="text-sm">{error}</p>
          </div>
        </div>
      )}

      {report?.tables && (
        <Card>
          <CardHeader>
            <CardTitle>Table Access Status</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {Object.entries(report.tables).map(([tableName, result]) => (
              <div key={tableName} className="flex items-center justify-between p-3 bg-secondary/50 rounded-lg">
                <span className="font-medium">{tableName}</span>
                <div className="flex items-center gap-4">
                  <span className="text-xs text-muted-foreground">{result.duration}ms</span>
                  {result.status === 'ok' ? (
                    <span className="flex items-center gap-1 text-sm text-green-500"><CheckCircle2 className="w-4 h-4"/> OK</span>
                  ) : (
                    <span className="flex items-center gap-1 text-sm text-destructive"><AlertCircle className="w-4 h-4"/> Error</span>
                  )}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Connection History</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {history.map((log, i) => (
              <div key={i} className="flex justify-between items-center py-2 border-b last:border-0">
                <span className="text-sm text-muted-foreground">{new Date(log.timestamp).toLocaleString()}</span>
                <span className={`text-sm font-medium capitalize ${getStatusColor(log.status)}`}>{log.status}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default DatabaseStatusPage;