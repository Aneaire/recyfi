import { NextRequest, NextResponse } from 'next/server';
import { db, systemLogs, users } from '@/lib/db';
import { getMikrotikService } from '@/lib/mikrotik';
import { eq, and, gte, lte, desc } from 'drizzle-orm';

export async function GET(request: NextRequest) {
  try {
    const now = new Date();
    const startTime = Date.now();

    // Database health check
    let databaseStatus = { status: 'healthy', responseTime: 0, size: '0MB' };
    try {
      const dbStartTime = Date.now();
      await db.select().from(users).limit(1);
      databaseStatus.responseTime = Date.now() - dbStartTime;
      databaseStatus.status = 'healthy';
    } catch (error) {
      databaseStatus.status = 'unhealthy';
      console.error('Database health check failed:', error);
    }

    // Mikrotik health check
    let mikrotikStatus = { status: 'disconnected', responseTime: 0, activeUsers: 0 };
    try {
      const mikrotik = getMikrotikService();
      const mikrotikStartTime = Date.now();
      const isConnected = await mikrotik.checkConnection();
      mikrotikStatus.responseTime = Date.now() - mikrotikStartTime;
      
      if (isConnected) {
        mikrotikStatus.status = 'connected';
        try {
          const activeUsers = await mikrotik.getActiveUsers();
          mikrotikStatus.activeUsers = activeUsers.length;
        } catch (error) {
          console.error('Failed to get active users:', error);
        }
      }
    } catch (error) {
      mikrotikStatus.status = 'disconnected';
      console.error('Mikrotik health check failed:', error);
    }

    // Hardware status (simulated - in real implementation, check actual sensors)
    const hardwareStatus = {
      status: 'online',
      lastPing: now.toISOString(),
      sensorCount: 3,
      sensors: {
        topSensor: 'active',
        bottomSensor: 'active',
        spectroscopy: 'active',
      },
    };

    // Network status (simulated - in real implementation, check actual network metrics)
    const networkStatus = {
      status: 'connected',
      bandwidth: '45.2 Mbps',
      latency: '12ms',
    };

    // System uptime (simplified - in real implementation, track actual uptime)
    const uptime = '15 days, 7 hours, 23 minutes'; // This would be calculated from actual start time

    // Overall system status
    const overallStatus = 
      databaseStatus.status === 'healthy' && 
      mikrotikStatus.status !== 'disconnected' 
        ? 'healthy' 
        : 'degraded';

    const healthData = {
      status: overallStatus,
      checks: {
        database: databaseStatus,
        mikrotik: mikrotikStatus,
        hardware: hardwareStatus,
        network: networkStatus,
      },
      uptime,
      responseTime: Date.now() - startTime,
    };

    return NextResponse.json({
      success: true,
      data: healthData,
      message: overallStatus === 'healthy' 
        ? 'System is healthy' 
        : 'System has degraded performance',
    });

  } catch (error) {
    console.error('System health check error:', error);
    
    return NextResponse.json({
      success: false,
      error: 'Failed to perform system health check',
      code: 'HEALTH_CHECK_FAILED',
    }, { status: 500 });
  }
}