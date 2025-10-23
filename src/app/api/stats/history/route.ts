import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { db, users, bottleLogs } from '@/lib/db';
import { eq, gte, lte, and, desc, count } from 'drizzle-orm';

const historyQuerySchema = z.object({
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date format').optional(),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date format').optional(),
  granularity: z.enum(['daily', 'weekly', 'monthly']).default('daily'),
});

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const query = Object.fromEntries(searchParams.entries());
    const { startDate, endDate, granularity } = historyQuerySchema.parse(query);

    const now = new Date();
    const defaultStartDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000); // 30 days ago
    
    const start = startDate ? new Date(startDate) : defaultStartDate;
    const end = endDate ? new Date(endDate + 'T23:59:59.999Z') : now;

    // Build date filter based on granularity
    let dateFormat = '';
    switch (granularity) {
      case 'daily':
        dateFormat = '%Y-%m-%d';
        break;
      case 'weekly':
        dateFormat = '%Y-%W';
        break;
      case 'monthly':
        dateFormat = '%Y-%m';
        break;
    }

    // Get historical data with material breakdown
    const historicalData = await db
      .select({
        date: bottleLogs.timestamp,
        bottlesCollected: count(bottleLogs.id),
        materialType: bottleLogs.materialType,
      })
      .from(bottleLogs)
      .where(
        and(
          gte(bottleLogs.timestamp, start.toISOString()),
          lte(bottleLogs.timestamp, end.toISOString())
        )
      )
      .orderBy(desc(bottleLogs.timestamp));

    // Get session data for the same period
    const sessionData = await db
      .select({
        date: users.sessionStart,
        sessionsGranted: count(users.id),
        uniqueUsers: count(users.macAddress),
      })
      .from(users)
      .where(
        and(
          gte(users.sessionStart, start.toISOString()),
          lte(users.sessionStart, end.toISOString())
        )
      )
      .groupBy(users.sessionStart)
      .orderBy(desc(users.sessionStart));

    // Aggregate data by granularity
    const aggregatedData = new Map();
    
    // Process bottle data
    historicalData.forEach(item => {
      let key = '';
      const date = new Date(item.date);
      
      switch (granularity) {
        case 'daily':
          key = date.toISOString().split('T')[0];
          break;
        case 'weekly':
          const weekStart = new Date(date.setDate(date.getDate() - date.getDay()));
          key = weekStart.toISOString().split('T')[0];
          break;
        case 'monthly':
          key = date.toISOString().slice(0, 7);
          break;
      }

      if (!aggregatedData.has(key)) {
        aggregatedData.set(key, {
          date: key,
          bottlesCollected: 0,
          sessionsGranted: 0,
          uniqueUsers: 0,
          materialBreakdown: {},
        });
      }

      const data = aggregatedData.get(key);
      data.bottlesCollected += Number(item.bottlesCollected);
      
      if (item.materialType) {
        data.materialBreakdown[item.materialType] = 
          (data.materialBreakdown[item.materialType] || 0) + 1;
      }
    });

    // Process session data
    sessionData.forEach(item => {
      let key = '';
      const date = new Date(item.date);
      
      switch (granularity) {
        case 'daily':
          key = date.toISOString().split('T')[0];
          break;
        case 'weekly':
          const weekStart = new Date(date.setDate(date.getDate() - date.getDay()));
          key = weekStart.toISOString().split('T')[0];
          break;
        case 'monthly':
          key = date.toISOString().slice(0, 7);
          break;
      }

      if (aggregatedData.has(key)) {
        const data = aggregatedData.get(key);
        data.sessionsGranted += Number(item.sessionsGranted);
        data.uniqueUsers += Number(item.uniqueUsers);
      }
    });

    // Convert to array and sort by date
    const records = Array.from(aggregatedData.values())
      .sort((a, b) => a.date.localeCompare(b.date));

    // Calculate summary
    const summary = records.reduce(
      (acc, record) => ({
        totalBottles: acc.totalBottles + record.bottlesCollected,
        totalSessions: acc.totalSessions + record.sessionsGranted,
        averageDailyUsers: acc.averageDailyUsers + record.uniqueUsers,
      }),
      { totalBottles: 0, totalSessions: 0, averageDailyUsers: 0 }
    );

    summary.averageDailyUsers = records.length > 0 
      ? Math.round(summary.averageDailyUsers / records.length) 
      : 0;

    return NextResponse.json({
      success: true,
      data: {
        period: {
          startDate: start.toISOString().split('T')[0],
          endDate: end.toISOString().split('T')[0],
          granularity,
        },
        records,
        summary,
      },
      message: 'Historical data retrieved',
    });

  } catch (error) {
    console.error('History data error:', error);
    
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
      error: 'Failed to retrieve historical data',
      code: 'HISTORY_ERROR',
    }, { status: 500 });
  }
}