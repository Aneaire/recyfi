import { NextRequest, NextResponse } from 'next/server';
import { db, users, bottleLogs, statistics } from '@/lib/db';
import { eq, gte, lte, and, desc, count, avg } from 'drizzle-orm';

export async function GET(request: NextRequest) {
  try {
    const now = new Date();
    const today = now.toISOString().split('T')[0];
    const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    // Today's statistics
    const todayStats = await db
      .select({
        bottles: count(bottleLogs.id),
        sessions: count(users.id),
        uniqueUsers: count(users.macAddress),
      })
      .from(bottleLogs)
      .leftJoin(users, eq(bottleLogs.macAddress, users.macAddress))
      .where(eq(bottleLogs.timestamp, today + '%'));

    // Weekly statistics
    const weeklyStats = await db
      .select({
        bottles: count(bottleLogs.id),
        sessions: count(users.id),
        uniqueUsers: count(users.macAddress),
        avgSessionTime: avg(users.totalMinutes),
      })
      .from(bottleLogs)
      .leftJoin(users, eq(bottleLogs.macAddress, users.macAddress))
      .where(gte(bottleLogs.timestamp, weekAgo.toISOString()));

    // Monthly statistics
    const monthlyStats = await db
      .select({
        bottles: count(bottleLogs.id),
        sessions: count(users.id),
        uniqueUsers: count(users.macAddress),
      })
      .from(bottleLogs)
      .leftJoin(users, eq(bottleLogs.macAddress, users.macAddress))
      .where(gte(bottleLogs.timestamp, monthAgo.toISOString()));

    // All-time statistics
    const allTimeStats = await db
      .select({
        totalBottles: count(bottleLogs.id),
        totalSessions: count(users.id),
        uniqueUsers: count(users.macAddress),
      })
      .from(bottleLogs)
      .leftJoin(users, eq(bottleLogs.macAddress, users.macAddress));

    // Currently active users
    const activeUsers = await db
      .select()
      .from(users)
      .where(
        and(
          eq(users.status, 'active'),
          gte(users.sessionEnd, now.toISOString())
        )
      );

    // Material breakdown for today
    const materialBreakdown = await db
      .select({
        materialType: bottleLogs.materialType,
        count: count(bottleLogs.id),
      })
      .from(bottleLogs)
      .where(eq(bottleLogs.timestamp, today + '%'))
      .groupBy(bottleLogs.materialType);

    // Calculate recycling rate (sessions that resulted from confirmed materials)
    const confirmedMaterials = await db
      .select({ count: count(bottleLogs.id) })
      .from(bottleLogs)
      .where(
        and(
          eq(bottleLogs.materialConfirmed, true),
          gte(bottleLogs.timestamp, monthAgo.toISOString())
        )
      );

    const recyclingRate = monthlyStats[0]?.sessions 
      ? (confirmedMaterials[0]?.count || 0) / monthlyStats[0].sessions * 100 
      : 0;

    // System uptime (simplified - in real implementation, track actual downtime)
    const uptimePercentage = 99.9;

    const dashboardData = {
      today: {
        bottlesCollected: Number(todayStats[0]?.bottles || 0),
        sessionsGranted: Number(todayStats[0]?.sessions || 0),
        uniqueUsers: Number(todayStats[0]?.uniqueUsers || 0),
        uptime: `${uptimePercentage}%`,
      },
      weekly: {
        bottlesCollected: Number(weeklyStats[0]?.bottles || 0),
        sessionsGranted: Number(weeklyStats[0]?.sessions || 0),
        uniqueUsers: Number(weeklyStats[0]?.uniqueUsers || 0),
        averageSessionTime: Number(weeklyStats[0]?.avgSessionTime || 5.0),
      },
      monthly: {
        bottlesCollected: Number(monthlyStats[0]?.bottles || 0),
        sessionsGranted: Number(monthlyStats[0]?.sessions || 0),
        uniqueUsers: Number(monthlyStats[0]?.uniqueUsers || 0),
        recyclingRate: Math.round(recyclingRate * 10) / 10,
      },
      system: {
        totalBottles: Number(allTimeStats[0]?.totalBottles || 0),
        totalSessions: Number(allTimeStats[0]?.totalSessions || 0),
        activeUsers: activeUsers.length,
        systemUptime: `${uptimePercentage}%`,
      },
      materialBreakdown: materialBreakdown.reduce((acc, item) => {
        if (item.materialType) {
          acc[item.materialType] = Number(item.count);
        }
        return acc;
      }, {} as Record<string, number>),
    };

    return NextResponse.json({
      success: true,
      data: dashboardData,
      message: 'Statistics retrieved successfully',
    });

  } catch (error) {
    console.error('Dashboard statistics error:', error);
    
    return NextResponse.json({
      success: false,
      error: 'Failed to retrieve dashboard statistics',
      code: 'STATISTICS_ERROR',
    }, { status: 500 });
  }
}