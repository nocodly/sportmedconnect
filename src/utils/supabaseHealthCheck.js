import { supabase, verifySupabaseConnection } from '@/lib/supabaseClient';

export const testTableAccess = async (tableName) => {
  try {
    const startTime = performance.now();
    const { error } = await supabase.from(tableName).select('id').limit(1);
    const duration = Math.round(performance.now() - startTime);
    
    if (error && error.code !== 'PGRST116') {
      return { status: 'error', error: error.message, code: error.code, duration };
    }
    return { status: 'ok', duration };
  } catch (err) {
    return { status: 'error', error: err.message, duration: 0 };
  }
};

export const checkDatabaseHealth = async () => {
  console.log(`[HealthCheck] Starting comprehensive database health check at ${new Date().toISOString()}`);
  
  const report = {
    timestamp: new Date().toISOString(),
    overallStatus: 'checking',
    tables: {},
    connection: null,
    errors: []
  };

  try {
    // 1. Test basic connection first
    const isConnected = await verifySupabaseConnection(2);
    report.connection = isConnected ? 'connected' : 'disconnected';
    
    if (!isConnected) {
      report.overallStatus = 'error';
      report.errors.push('Basic connection check failed. Pool may be exhausted or service unreachable.');
      return report;
    }

    // 2. Test specific tables
    const tablesToTest = [
      'users',
      'events',
      'email_logs',
      'conversations',
      'chat_messages'
    ];

    let allOk = true;

    for (const table of tablesToTest) {
      const result = await testTableAccess(table);
      report.tables[table] = result;
      if (result.status !== 'ok') {
        allOk = false;
        report.errors.push(`Table ${table} access failed: ${result.error}`);
      }
    }

    report.overallStatus = allOk ? 'healthy' : 'degraded';
    console.log(`[HealthCheck] Report generated:`, report);
    return report;

  } catch (err) {
    console.error(`[HealthCheck] Fatal error during health check:`, err);
    report.overallStatus = 'error';
    report.errors.push(`Fatal error: ${err.message}`);
    return report;
  }
};