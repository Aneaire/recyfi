import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { db, systemLogs } from '@/lib/db';
import { desc, and, lte, gte, eq } from 'drizzle-orm';

const logsQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(200).default(50),
  level: z.enum(['error', 'warn', 'info', 'debug']).optional(),
  component: z.enum(['api', 'database', 'mikrotik', 'hardware']).optional(),
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),
});

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const query = Object.fromEntries(searchParams.entries());
    const { limit, level, component, startDate, endDate } = logsQuerySchema.parse(query);

    // Build query conditions
    const conditions = [];
    
    if (level) {
      conditions.push(eq(systemLogs.level, level));
    }
    
    if (component) {
      conditions.push(eq(systemLogs.component, component));
    }
    
    if (startDate) {
      conditions.push(gte(systemLogs.timestamp, startDate));
    }
    
    if (endDate) {
      conditions.push(lte(systemLogs.timestamp, endDate));
    }

    // Query logs
    const logs = await db
      .select()
      .from(systemLogs)
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(desc(systemLogs.timestamp))
      .limit(limit);

    // Get total count for the same filters
    const totalCount = await db
      .select({ count: systemLogs.id })
      .from(systemLogs)
      .where(conditions.length > 0 ? and(...conditions) : undefined);

    return NextResponse.json({
      success: true,
      data: {
        logs: logs.map(log => ({
          ...log,
          context: log.context ? JSON.parse(log.context) : null,
        })),
        total: totalCount.length,
        filtered: level || component || startDate || endDate ? true : false,
      },
      message: 'Logs retrieved successfully',
    });

  } catch (error) {
    console.error('Log retrieval error:', error);
    
    if (error instanceof z.ZodError) {
      return NextResponse.json({
        success: false,
        error: 'Invalid query parameters',
        code: 'INVALID_QUERY',
        details: error.issues,
      }, { status: 400 });
    }

    return NextResponse.json({
      success: false,
      error: 'Failed to retrieve logs',
      code: 'LOG_RETRIEVAL_FAILED',
    }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    const logEntrySchema = z.object({
      level: z.enum(['error', 'warn', 'info', 'debug']),
      component: z.enum(['api', 'database', 'mikrotik', 'hardware']),
      message: z.string().min(1).max(1000),
      context: z.record(z.string(), z.any()).optional(),
    });

    const { level, component, message, context } = logEntrySchema.parse(body);

    // Insert log entry
    await db.insert(systemLogs).values({
      timestamp: new Date().toISOString(),
      level,
      component,
      message,
      context: context ? JSON.stringify(context) : null,
    });

    return NextResponse.json({
      success: true,
      data: {
        logged: true,
        timestamp: new Date().toISOString(),
      },
      message: 'Log entry created successfully',
    });

  } catch (error) {
    console.error('Log creation error:', error);
    
    return NextResponse.json({
      success: false,
      error: 'Failed to create log entry',
      code: 'LOG_CREATION_FAILED',
    }, { status: 500 });
  }
}