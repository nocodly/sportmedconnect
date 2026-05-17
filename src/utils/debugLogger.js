const isDevMode = import.meta.env.DEV;

const getTimestamp = () => {
  const now = new Date();
  return now.toISOString().split('T')[1].slice(0, -1); // HH:MM:SS.mmm
};

const createLogger = (componentName) => {
  const prefix = `[${componentName}]`;
  
  return {
    mount: (message = 'Component mounted') => {
      if (isDevMode) console.log(`${getTimestamp()} ${prefix} 🔵 ${message}`);
    },
    
    roleChange: (fromRole, toRole) => {
      if (isDevMode) console.log(`${getTimestamp()} ${prefix} 🔄 Role change: ${fromRole} → ${toRole}`);
    },
    
    query: (tableName, queryDetails) => {
      if (isDevMode) console.log(`${getTimestamp()} ${prefix} 🔍 Querying ${tableName}:`, queryDetails);
    },
    
    response: (operation, data) => {
      if (isDevMode) console.log(`${getTimestamp()} ${prefix} ✅ ${operation} response:`, data);
    },
    
    stateUpdate: (stateName, value) => {
      if (isDevMode) console.log(`${getTimestamp()} ${prefix} 📝 State update - ${stateName}:`, value);
    },
    
    error: (operation, error) => {
      if (isDevMode) console.error(`${getTimestamp()} ${prefix} ❌ Error in ${operation}:`, error);
    },
    
    warn: (message) => {
      if (isDevMode) console.warn(`${getTimestamp()} ${prefix} ⚠️ ${message}`);
    },
    
    info: (message, data = null) => {
      if (isDevMode) {
        if (data) {
          console.log(`${getTimestamp()} ${prefix} ℹ️ ${message}:`, data);
        } else {
          console.log(`${getTimestamp()} ${prefix} ℹ️ ${message}`);
        }
      }
    },
    
    cache: (action, data = null) => {
      if (isDevMode) {
        if (data) {
          console.log(`${getTimestamp()} ${prefix} 💾 Cache ${action}:`, data);
        } else {
          console.log(`${getTimestamp()} ${prefix} 💾 Cache ${action}`);
        }
      }
    },
    
    divider: (label = '') => {
      if (isDevMode) {
        const line = '='.repeat(60);
        console.log(`${getTimestamp()} ${prefix} ${line}`);
        if (label) console.log(`${getTimestamp()} ${prefix} ${label}`);
        console.log(`${getTimestamp()} ${prefix} ${line}`);
      }
    }
  };
};

export default createLogger;