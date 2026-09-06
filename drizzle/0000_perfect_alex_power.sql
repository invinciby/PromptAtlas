CREATE TABLE `prompt_pairs` (
	`id` text PRIMARY KEY NOT NULL,
	`title` text NOT NULL,
	`prompt` text NOT NULL,
	`category` text NOT NULL,
	`model` text,
	`frame` text NOT NULL,
	`colors` text NOT NULL,
	`image_key` text NOT NULL,
	`image_name` text NOT NULL,
	`image_type` text NOT NULL,
	`image_size` integer NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_prompt_pairs_category_created_at` ON `prompt_pairs` (`category`,`created_at`);
--> statement-breakpoint
PRAGMA optimize;
