CREATE TABLE `answer_bank` (
	`id` text PRIMARY KEY NOT NULL,
	`question` text NOT NULL,
	`answer` text NOT NULL,
	`source_job_id` text,
	`approved` integer DEFAULT true NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `calendar_events` (
	`id` text PRIMARY KEY NOT NULL,
	`google_event_id` text NOT NULL,
	`title` text NOT NULL,
	`start` text NOT NULL,
	`end` text NOT NULL,
	`is_interview` integer DEFAULT false NOT NULL,
	`linked_job_id` text
);
--> statement-breakpoint
CREATE TABLE `emails` (
	`id` text PRIMARY KEY NOT NULL,
	`gmail_id` text NOT NULL,
	`thread_id` text NOT NULL,
	`subject` text NOT NULL,
	`from_addr` text NOT NULL,
	`snippet` text NOT NULL,
	`priority_score` integer DEFAULT 0 NOT NULL,
	`priority_reason` text,
	`linked_job_id` text,
	`summary` text,
	`suggested_reply` text,
	`draft_saved` integer DEFAULT false NOT NULL,
	`received_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `generated_content` (
	`id` text PRIMARY KEY NOT NULL,
	`job_id` text,
	`kind` text NOT NULL,
	`tone` text DEFAULT 'concise' NOT NULL,
	`question` text,
	`content` text NOT NULL,
	`version` integer DEFAULT 1 NOT NULL,
	`approved` integer DEFAULT false NOT NULL,
	`provider_used` text,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `http_cache` (
	`id` text PRIMARY KEY NOT NULL,
	`cache_key` text NOT NULL,
	`source` text NOT NULL,
	`fetched_at` text NOT NULL,
	`response_json` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `http_cache_cache_key_unique` ON `http_cache` (`cache_key`);--> statement-breakpoint
CREATE TABLE `jobs` (
	`id` text PRIMARY KEY NOT NULL,
	`dedupe_key` text NOT NULL,
	`title` text NOT NULL,
	`company` text NOT NULL,
	`location` text,
	`work_mode` text DEFAULT 'unknown' NOT NULL,
	`salary_min` real,
	`salary_max` real,
	`salary_currency` text,
	`salary_period` text,
	`is_salary_estimated` integer DEFAULT false NOT NULL,
	`salary_estimated_min_lpa` real,
	`salary_estimated_max_lpa` real,
	`salary_estimation_reason` text,
	`posted_at` text,
	`date_unknown` integer DEFAULT false NOT NULL,
	`sources` text NOT NULL,
	`apply_url` text NOT NULL,
	`description` text NOT NULL,
	`required_skills` text DEFAULT '[]' NOT NULL,
	`seniority` text,
	`role_category` text,
	`mentions_cover_letter` integer DEFAULT false NOT NULL,
	`mentions_screening_questions` integer DEFAULT false NOT NULL,
	`match_score` integer DEFAULT 0 NOT NULL,
	`match_reasons` text,
	`status` text DEFAULT 'New' NOT NULL,
	`status_updated_at` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `posts` (
	`id` text PRIMARY KEY NOT NULL,
	`content` text NOT NULL,
	`format` text DEFAULT 'single' NOT NULL,
	`status` text DEFAULT 'Draft' NOT NULL,
	`pillar` text NOT NULL,
	`thread_parts` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `projects` (
	`id` text PRIMARY KEY NOT NULL,
	`repo_full_name` text NOT NULL,
	`name` text NOT NULL,
	`description` text,
	`activity_status` text NOT NULL,
	`completion_pct` integer DEFAULT 0 NOT NULL,
	`completion_reasoning` text DEFAULT '[]' NOT NULL,
	`manual_status` text,
	`last_commit_at` text,
	`languages` text DEFAULT '[]' NOT NULL,
	`open_issues` integer DEFAULT 0 NOT NULL,
	`open_prs` integer DEFAULT 0 NOT NULL,
	`has_tests` integer DEFAULT false NOT NULL,
	`has_ci` integer DEFAULT false NOT NULL,
	`deploy_url` text,
	`commit_heatmap` text DEFAULT '[]' NOT NULL,
	`next_suggestion` text,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `settings` (
	`key` text PRIMARY KEY NOT NULL,
	`value` text NOT NULL
);
