import React from 'react';
import { useDatabaseHealth } from '@/hooks/useDatabaseHealth';
import { Button } from '@/components/ui/button';
import { AlertCircle, CheckCircle2, RefreshCw, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const DatabaseStatusIndicator = () => {
  const { isConnected, connectionStatus, lastChecked, error, manualRetry } = useDatabaseHealth();

  if (connectionStatus === 'healthy' && isConnected) {
    return null; // Auto-hide when healthy
  }

  return (
    <AnimatePresence>
      <motion.div 
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -20 }}
        className="fixed top-4 left-1/2 -translate-x-1/2 z-[100] bg-card border shadow-lg rounded-full px-4 py-2 flex items-center gap-3 text-sm"
      >
        {connectionStatus === 'checking' ? (
          <Loader2 className="w-4 h-4 text-yellow-500 animate-spin" />
        ) : isConnected ? (
          <CheckCircle2 className="w-4 h-4 text-green-500" />
        ) : (
          <AlertCircle className="w-4 h-4 text-destructive" />
        )}
        
        <span className="font-medium">
          {connectionStatus === 'checking' ? 'Checking connection...' :
           isConnected ? 'Connected (Degraded)' : 'Database Disconnected'}
        </span>

        {error && (
          <span className="text-muted-foreground truncate max-w-[200px]" title={error}>
            - {error}
          </span>
        )}

        <Button 
          variant="ghost" 
          size="icon" 
          className="h-6 w-6 ml-2 rounded-full hover:bg-secondary"
          onClick={manualRetry}
          disabled={connectionStatus === 'checking'}
        >
          <RefreshCw className={`w-3 h-3 ${connectionStatus === 'checking' ? 'animate-spin' : ''}`} />
        </Button>
      </motion.div>
    </AnimatePresence>
  );
};

export default DatabaseStatusIndicator;