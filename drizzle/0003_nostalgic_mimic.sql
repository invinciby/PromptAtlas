CREATE TABLE `prompt_favorites` (
	`user_id` text NOT NULL,
	`pair_id` text NOT NULL,
	`created_at` integer NOT NULL,
	PRIMARY KEY(`user_id`, `pair_id`)
);
--> statement-breakpoint
CREATE INDEX `idx_prompt_favorites_user_created_at` ON `prompt_favorites` (`user_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `idx_prompt_favorites_pair_id` ON `prompt_favorites` (`pair_id`);