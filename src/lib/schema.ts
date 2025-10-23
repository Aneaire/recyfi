import { sqliteTable, text, integer, real } from 'drizzle-orm/sqlite-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

// Users table - stores user sessions and MAC addresses
export const users = sqliteTable('users', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  macAddress: text('mac_address').notNull().unique(),
  sessionStart: text('session_start').notNull(),
  sessionEnd: text('session_end'),
  status: text('status').notNull().default('active'), // active, expired, completed
  bottlesDeposited: integer('bottles_deposited').notNull().default(1),
  totalMinutes: integer('total_minutes').notNull().default(5),
  createdAt: text('created_at').notNull().default(new Date().toISOString()),
  updatedAt: text('updated_at').notNull().default(new Date().toISOString()),
});

// Bottle logs table - stores individual bottle deposits
export const bottleLogs = sqliteTable('bottle_logs', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  macAddress: text('mac_address').notNull(),
  timestamp: text('timestamp').notNull(),
  materialConfirmed: integer('material_confirmed', { mode: 'boolean' }).notNull().default(false),
  weight: real('weight'), // grams
  size: real('size'), // cm
  materialType: text('material_type'), // PET, HDPE, PP, etc.
  sessionId: integer('session_id').references(() => users.id),
  createdAt: text('created_at').notNull().default(new Date().toISOString()),
});

// System statistics table - stores daily aggregated stats
export const statistics = sqliteTable('statistics', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  date: text('date').notNull().unique(), // YYYY-MM-DD format
  totalBottles: integer('total_bottles').notNull().default(0),
  totalSessions: integer('total_sessions').notNull().default(0),
  uniqueUsers: integer('unique_users').notNull().default(0),
  uptimePercentage: real('uptime_percentage').notNull().default(100.0),
  averageSessionTime: real('average_session_time').notNull().default(5.0), // minutes
  materialBreakdown: text('material_breakdown'), // JSON string
  createdAt: text('created_at').notNull().default(new Date().toISOString()),
  updatedAt: text('updated_at').notNull().default(new Date().toISOString()),
});

// System health logs table - stores system status and errors
export const systemLogs = sqliteTable('system_logs', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  timestamp: text('timestamp').notNull(),
  level: text('level').notNull(), // error, warn, info, debug
  component: text('component').notNull(), // api, database, mikrotik, hardware
  message: text('message').notNull(),
  context: text('context'), // JSON string for additional context
  createdAt: text('created_at').notNull().default(new Date().toISOString()),
});

// Configuration table - stores system configuration
export const configuration = sqliteTable('configuration', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  key: text('key').notNull().unique(),
  value: text('value').notNull(),
  description: text('description'),
  createdAt: text('created_at').notNull().default(new Date().toISOString()),
  updatedAt: text('updated_at').notNull().default(new Date().toISOString()),
});

// Zod schemas for validation
export const insertUserSchema = createInsertSchema(users);
export const selectUserSchema = createSelectSchema(users);
export const insertBottleLogSchema = createInsertSchema(bottleLogs);
export const selectBottleLogSchema = createSelectSchema(bottleLogs);
export const insertStatisticsSchema = createInsertSchema(statistics);
export const selectStatisticsSchema = createSelectSchema(statistics);
export const insertSystemLogSchema = createInsertSchema(systemLogs);
export const selectSystemLogSchema = createSelectSchema(systemLogs);
export const insertConfigurationSchema = createInsertSchema(configuration);
export const selectConfigurationSchema = createSelectSchema(configuration);

// Types for TypeScript
export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type BottleLog = typeof bottleLogs.$inferSelect;
export type NewBottleLog = typeof bottleLogs.$inferInsert;
export type Statistics = typeof statistics.$inferSelect;
export type NewStatistics = typeof statistics.$inferInsert;
export type SystemLog = typeof systemLogs.$inferSelect;
export type NewSystemLog = typeof systemLogs.$inferInsert;
export type Configuration = typeof configuration.$inferSelect;
export type NewConfiguration = typeof configuration.$inferInsert;