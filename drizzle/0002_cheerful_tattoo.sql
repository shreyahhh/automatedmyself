ALTER TABLE `emails` ADD `outcome` text;--> statement-breakpoint
ALTER TABLE `emails` ADD `job_related` integer DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `emails` ADD `hidden` integer DEFAULT false NOT NULL;