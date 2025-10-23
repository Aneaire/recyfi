import { NextRequest, NextResponse } from 'next/server';
import { getMikrotikService } from '@/lib/mikrotik';

export async function GET(request: NextRequest) {
  try {
    const mikrotik = getMikrotikService();
    
    // Test basic connection
    const isConnected = await mikrotik.checkConnection();
    
    if (!isConnected) {
      return NextResponse.json({
        success: false,
        error: 'Cannot connect to Mikrotik router',
        details: {
          host: process.env.MIKROTIK_HOST,
          username: process.env.MIKROTIK_USERNAME,
        }
      }, { status: 500 });
    }

    // Test hotspot profile creation
    await mikrotik.createHotspotProfile();

    // Test getting active users
    const activeUsers = await mikrotik.getActiveUsers();

    return NextResponse.json({
      success: true,
      data: {
        connection: 'successful',
        activeUsers: activeUsers.length,
        host: process.env.MIKROTIK_HOST,
        message: 'Mikrotik integration is working correctly'
      }
    });

  } catch (error) {
    console.error('Mikrotik test failed:', error);
    
    return NextResponse.json({
      success: false,
      error: 'Mikrotik integration test failed',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
}