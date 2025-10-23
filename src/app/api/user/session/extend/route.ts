import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { db, users, bottleLogs } from '@/lib/db';
import { getMikrotikService } from '@/lib/mikrotik';
import { eq, and, gte } from 'drizzle-orm';

const extendSessionSchema = z.object({
  macAddress: z.string().regex(/^([0-9A-Fa-f]{2}[:-]){5}([0-9A-Fa-f]{2})$/, 'Invalid MAC address format'),
  additionalBottles: z.number().int().positive().max(10).default(1),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { macAddress, additionalBottles } = extendSessionSchema.parse(body);
    
    const now = new Date();
    const sessionDuration = parseInt(process.env.SESSION_DURATION || '300'); // 5 minutes
    const additionalTime = additionalBottles * sessionDuration;
    
    // Find active session for the MAC address
    const existingUsers = await db
      .select()
      .from(users)
      .where(
        and(
          eq(users.macAddress, macAddress),
          eq(users.status, 'active'),
          gte(users.sessionEnd, now.toISOString())
        )
      )
      .limit(1);

    if (existingUsers.length === 0) {
      return NextResponse.json({
        success: false,
        error: 'No active session found to extend',
        code: 'SESSION_NOT_FOUND',
      }, { status: 404 });
    }

    const user = existingUsers[0];
    const currentSessionEnd = new Date(user.sessionEnd);
    const newSessionEnd = new Date(currentSessionEnd.getTime() + additionalTime * 1000);
    
    // Check maximum session duration (e.g., 30 minutes)
    const maxSessionDuration = 30 * 60; // 30 minutes in seconds
    const totalSessionTime = (newSessionEnd.getTime() - new Date(user.sessionStart).getTime()) / 1000;
    
    if (totalSessionTime > maxSessionDuration) {
      return NextResponse.json({
        success: false,
        error: 'Maximum session duration reached',
        code: 'MAX_EXTENSION_REACHED',
      }, { status: 400 });
    }

    // Update the session
    await db
      .update(users)
      .set({
        sessionEnd: newSessionEnd.toISOString(),
        bottlesDeposited: user.bottlesDeposited + additionalBottles,
        totalMinutes: user.totalMinutes + (additionalBottles * 5),
        updatedAt: now.toISOString(),
      })
      .where(eq(users.id, user.id));

    // Log additional bottles
    for (let i = 0; i < additionalBottles; i++) {
      await db.insert(bottleLogs).values({
        macAddress,
        timestamp: now.toISOString(),
        materialConfirmed: false, // Extension deposits don't require material confirmation
        sessionId: user.id,
      });
    }

    // Update Mikrotik user session
    try {
      const mikrotik = getMikrotikService();
      await mikrotik.createHotspotUser(macAddress, additionalTime);
    } catch (mikrotikError) {
      console.error('Mikrotik session extension failed:', mikrotikError);
      // Continue with database operation even if Mikrotik fails
    }

    return NextResponse.json({
      success: true,
      data: {
        sessionId: user.id,
        macAddress: user.macAddress,
        newEndTime: newSessionEnd.toISOString(),
        additionalTime,
        totalBottles: user.bottlesDeposited + additionalBottles,
        totalMinutes: user.totalMinutes + (additionalBottles * 5),
      },
      message: `Session extended by ${additionalBottles * 5} minutes`,
    });

  } catch (error) {
    console.error('Session extension error:', error);
    
    if (error instanceof z.ZodError) {
      return NextResponse.json({
        success: false,
        error: 'Invalid request data',
        code: 'INVALID_REQUEST',
        details: error.errors,
      }, { status: 400 });
    }

    return NextResponse.json({
      success: false,
      error: 'Failed to extend session',
      code: 'INTERNAL_ERROR',
    }, { status: 500 });
  }
}