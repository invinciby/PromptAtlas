CREATE TABLE `prompt_versions` (
	`id` text PRIMARY KEY NOT NULL,
	`thread_id` text NOT NULL,
	`owner_id` text NOT NULL,
	`version_number` integer NOT NULL,
	`parent_version_id` text,
	`title` text NOT NULL,
	`input_prompt` text NOT NULL,
	`output_prompt` text NOT NULL,
	`optimization_mode` text DEFAULT '' NOT NULL,
	`optimizer_model` text DEFAULT '' NOT NULL,
	`target_model` text DEFAULT '' NOT NULL,
	`output_language` text DEFAULT '' NOT NULL,
	`locked_terms` text DEFAULT '[]' NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `idx_prompt_versions_thread_version` ON `prompt_versions` (`thread_id`,`version_number`);--> statement-breakpoint
CREATE INDEX `idx_prompt_versions_owner_created_at` ON `prompt_versions` (`owner_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `idx_prompt_versions_parent` ON `prompt_versions` (`parent_version_id`);--> statement-breakpoint
ALTER TABLE `generation_favorites` ADD `prompt_version_id` text;--> statement-breakpoint
ALTER TABLE `generation_favorites` ADD `source_prompt` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `generation_favorites` ADD `optimization_mode` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `generation_favorites` ADD `optimizer_model` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `generation_favorites` ADD `target_model` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `generation_favorites` ADD `output_language` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `generation_favorites` ADD `locked_terms` text DEFAULT '[]' NOT NULL;--> statement-breakpoint
ALTER TABLE `generation_favorites` ADD `request_parameters` text DEFAULT '{}' NOT NULL;--> statement-breakpoint
CREATE INDEX `idx_generation_favorites_prompt_version` ON `generation_favorites` (`prompt_version_id`);--> statement-breakpoint
ALTER TABLE `prompt_pairs` ADD `updated_at` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
PRAGMA optimize;
