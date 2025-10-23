import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { db, users, bottleLogs } from '@/lib/db';
import { getMikrotikService } from '@/lib/mikrotik';
import { eq, and, gte } from 'drizzle-orm';

// Request validation schema
const depositRequestSchema = z.object({
  macAddress: z.string().regex(/^([0-9A-Fa-f]{2}[:-]){5}([0-9A-Fa-f]{2})$/, 'Invalid MAC address format'),
  weight: z.number().positive().optional(),
  size: z.number().positive().optional(),
  material: z.enum(['PET', 'HDPE', 'PP', 'LDPE', 'PS', 'PVC', 'OTHER']).optional(),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validatedData = depositRequestSchema.parse(body);
    
    const { macAddress, weight, size, material } = validatedData;
    const now = new Date();
    const sessionDuration = parseInt(process.env.SESSION_DURATION || '300'); // 5 minutes
    
    // Check if user already has an active session
    const existingUser = await db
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

    let user;
    let isNewSession = false;

    if (existingUser.length > 0) {
      // Extend existing session
      user = existingUser[0];
      const newSessionEnd = new Date(user.sessionEnd || now.toISOString());
      newSessionEnd.setSeconds(newSessionEnd.getSeconds() + sessionDuration);
      
      await db
        .update(users)
        .set({
          sessionEnd: newSessionEnd.toISOString(),
          bottlesDeposited: user.bottlesDeposited + 1,
          totalMinutes: user.totalMinutes + 5,
          updatedAt: now.toISOString(),
        })
        .where(eq(users.id, user.id));
      
      user = {
        ...user,
        sessionEnd: newSessionEnd.toISOString(),
        bottlesDeposited: user.bottlesDeposited + 1,
        totalMinutes: user.totalMinutes + 5,
      };
    } else {
      // Create new session
      const sessionEnd = new Date(now.getTime() + sessionDuration * 1000);
      
      const newUsers = await db
        .insert(users)
        .values({
          macAddress,
          sessionStart: now.toISOString(),
          sessionEnd: sessionEnd.toISOString(),
          status: 'active',
          bottlesDeposited: 1,
          totalMinutes: 5,
        })
        .returning();
      
      user = newUsers[0];
      isNewSession = true;
    }

    // Log the bottle deposit
    await db.insert(bottleLogs).values({
      macAddress,
      timestamp: now.toISOString(),
      materialConfirmed: !!material,
      weight: weight || null,
      size: size || null,
      materialType: material || null,
      sessionId: user.id,
    });

    // Create/update Mikrotik hotspot user
    try {
      const mikrotik = getMikrotikService();
      
      if (isNewSession) {
        await mikrotik.createHotspotUser(macAddress, sessionDuration);
      }
    } catch (mikrotikError) {
      console.error('Mikrotik integration failed:', mikrotikError);
      // Continue with database operation even if Mikrotik fails
    }

    return NextResponse.json({
      success: true,
      data: {
        sessionId: user.id,
        macAddress: user.macAddress,
        sessionDuration: sessionDuration,
        sessionEnd: user.sessionEnd,
        grantedAt: now.toISOString(),
        isNewSession,
        totalBottles: user.bottlesDeposited,
        totalMinutes: user.totalMinutes,
      },
      message: isNewSession 
        ? 'WiFi access granted for 5 minutes' 
        : 'Session extended by 5 minutes',
    });

  } catch (error) {
    console.error('Bottle deposit error:', error);
    
    if (error instanceof z.ZodError) {
      return NextResponse.json({
        success: false,
        error: 'Invalid request data',
        code: 'INVALID_REQUEST',
        details: error.issues,
      }, { status: 400 });
    }

    return NextResponse.json({
      success: false,
      error: 'Failed to process bottle deposit',
      code: 'INTERNAL_ERROR',
    }, { status: 500 });
  }
}