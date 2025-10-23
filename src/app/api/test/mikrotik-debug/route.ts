import { NextRequest, NextResponse } from 'next/server';
import { getMikrotikService } from '@/lib/mikrotik';

export async function GET(request: NextRequest) {
  try {
    console.log('Testing Mikrotik service...');
    
    const mikrotik = getMikrotikService();
    console.log('Mikrotik service created');
    
    // Test basic connection
    const isConnected = await mikrotik.checkConnection();
    console.log('Connection test result:', isConnected);
    
    if (!isConnected) {
      return NextResponse.json({
        success: false,
        error: 'Cannot connect to Mikrotik router',
        details: {
          host: process.env.MIKROTIK_HOST,
          username: process.env.MIKROTIK_USERNAME,
          password: process.env.MIKROTIK_PASSWORD ? '***' : 'missing',
        }
      }, { status: 500 });
    }

    // Test creating a user
    const testMac = '00:11:22:33:44:55';
    await mikrotik.createHotspotUser(testMac);
    
    // Test getting active users
    const activeUsers = await mikrotik.getActiveUsers();
    
    // Clean up test user
    await mikrotik.removeHotspotUser(testMac);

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