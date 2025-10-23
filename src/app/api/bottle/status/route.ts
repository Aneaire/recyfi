import { NextRequest, NextResponse } from 'next/server';
import { getMikrotikService } from '@/lib/mikrotik';

export async function GET(request: NextRequest) {
  try {
    const mikrotik = getMikrotikService();
    
    // Check Mikrotik connectivity
    const mikrotikConnected = await mikrotik.checkConnection();
    
    // Get active users from Mikrotik
    let activeUsers = [];
    if (mikrotikConnected) {
      try {
        activeUsers = await mikrotik.getActiveUsers();
      } catch (error) {
        console.error('Failed to get active users:', error);
      }
    }

    // Simulate sensor status (in real implementation, this would check actual hardware)
    const sensorStatus = {
      topSensor: 'active',
      bottomSensor: 'active',
      spectroscopy: 'active',
      lastPing: new Date().toISOString(),
    };

    // Database status (simplified check)
    const databaseStatus = {
      status: 'healthy',
      // In real implementation, you'd check actual database connectivity
    };

    const systemStatus = {
      systemStatus: mikrotikConnected ? 'online' : 'degraded',
      sensors: sensorStatus,
      mikrotik: {
        connected: mikrotikConnected,
        lastCheck: new Date().toISOString(),
        activeUsers: activeUsers.length,
      },
      database: databaseStatus,
    };

    return NextResponse.json({
      success: true,
      data: systemStatus,
      message: mikrotikConnected 
        ? 'All systems operational' 
        : 'Some systems degraded',
    });

  } catch (error) {
    console.error('System status check error:', error);
    
    return NextResponse.json({
      success: false,
      error: 'Failed to check system status',
      code: 'STATUS_CHECK_FAILED',
    }, { status: 500 });
  }
}