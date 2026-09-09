ALTER TABLE `prompt_pairs` ADD `content_type` text DEFAULT 'prompt_pair' NOT NULL;--> statement-breakpoint
ALTER TABLE `prompt_pairs` ADD `source` text DEFAULT '' NOT NULL;