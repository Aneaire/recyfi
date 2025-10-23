import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { db, users } from '@/lib/db';
import { eq, and, gte } from 'drizzle-orm';

const macAddressSchema = z.string().regex(/^([0-9A-Fa-f]{2}[:-]){5}([0-9A-Fa-f]{2})$/, 'Invalid MAC address format');

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ macAddress: string }> }
) {
  try {
    const { macAddress } = await params;
    const validatedMac = macAddressSchema.parse(macAddress);
    
    const now = new Date();
    
    // Find active session for the MAC address
    const userSessions = await db
      .select()
      .from(users)
      .where(
        and(
          eq(users.macAddress, validatedMac),
          eq(users.status, 'active'),
          gte(users.sessionEnd, now.toISOString())
        )
      )
      .limit(1);

    if (userSessions.length === 0) {
      return NextResponse.json({
        success: false,
        error: 'No active session found for this MAC address',
        code: 'SESSION_NOT_FOUND',
      }, { status: 404 });
    }

    const session = userSessions[0];
    const sessionEnd = new Date(session.sessionEnd);
    const remainingTime = Math.max(0, Math.floor((sessionEnd.getTime() - now.getTime()) / 1000));

    return NextResponse.json({
      success: true,
      data: {
        sessionId: session.id,
        macAddress: session.macAddress,
        sessionStart: session.sessionStart,
        sessionEnd: session.sessionEnd,
        remainingTime,
        status: session.status,
        bottlesDeposited: session.bottlesDeposited,
        totalMinutes: session.totalMinutes,
      },
      message: 'Session information retrieved',
    });

  } catch (error) {
    console.error('Session lookup error:', error);
    
    if (error instanceof z.ZodError) {
      return NextResponse.json({
        success: false,
        error: 'Invalid MAC address format',
        code: 'INVALID_MAC_ADDRESS',
      }, { status: 400 });
    }

    return NextResponse.json({
      success: false,
      error: 'Failed to retrieve session information',
      code: 'INTERNAL_ERROR',
    }, { status: 500 });
  }
}