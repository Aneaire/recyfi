CREATE TABLE `bottle_logs` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`mac_address` text NOT NULL,
	`timestamp` text NOT NULL,
	`material_confirmed` integer DEFAULT false NOT NULL,
	`weight` real,
	`size` real,
	`material_type` text,
	`session_id` integer,
	`created_at` text DEFAULT '2025-10-23T06:23:07.583Z' NOT NULL,
	FOREIGN KEY (`session_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `configuration` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`key` text NOT NULL,
	`value` text NOT NULL,
	`description` text,
	`created_at` text DEFAULT '2025-10-23T06:23:07.583Z' NOT NULL,
	`updated_at` text DEFAULT '2025-10-23T06:23:07.583Z' NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `configuration_key_unique` ON `configuration` (`key`);--> statement-breakpoint
CREATE TABLE `statistics` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`date` text NOT NULL,
	`total_bottles` integer DEFAULT 0 NOT NULL,
	`total_sessions` integer DEFAULT 0 NOT NULL,
	`unique_users` integer DEFAULT 0 NOT NULL,
	`uptime_percentage` real DEFAULT 100 NOT NULL,
	`average_session_time` real DEFAULT 5 NOT NULL,
	`material_breakdown` text,
	`created_at` text DEFAULT '2025-10-23T06:23:07.583Z' NOT NULL,
	`updated_at` text DEFAULT '2025-10-23T06:23:07.583Z' NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `statistics_date_unique` ON `statistics` (`date`);--> statement-breakpoint
CREATE TABLE `system_logs` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`timestamp` text NOT NULL,
	`level` text NOT NULL,
	`component` text NOT NULL,
	`message` text NOT NULL,
	`context` text,
	`created_at` text DEFAULT '2025-10-23T06:23:07.583Z' NOT NULL
);
--> statement-breakpoint
CREATE TABLE `users` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`mac_address` text NOT NULL,
	`session_start` text NOT NULL,
	`session_end` text,
	`status` text DEFAULT 'active' NOT NULL,
	`bottles_deposited` integer DEFAULT 1 NOT NULL,
	`total_minutes` integer DEFAULT 5 NOT NULL,
	`created_at` text DEFAULT '2025-10-23T06:23:07.582Z' NOT NULL,
	`updated_at` text DEFAULT '2025-10-23T06:23:07.582Z' NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `users_mac_address_unique` ON `users` (`mac_address`);