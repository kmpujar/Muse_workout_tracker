CREATE TABLE `day_assignments` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`date` text NOT NULL,
	`day_index` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `day_assignments_date_unique` ON `day_assignments` (`date`);
