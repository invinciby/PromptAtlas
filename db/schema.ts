import { index, integer, primaryKey, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core';

export const promptPairs = sqliteTable('prompt_pairs', {
  id: text('id').primaryKey(),
  ownerId: text('owner_id').notNull().default(''),
  title: text('title').notNull(),
  prompt: text('prompt').notNull(),
  category: text('category').notNull(),
  contentType: text('content_type', { enum: ['prompt_pair', 'reference'] }).notNull().default('prompt_pair'),
  source: text('source').notNull().default(''),
  model: text('model'),
  visibility: text('visibility', { enum: ['private', 'public'] }).notNull().default('private'),
  frame: text('frame').notNull(),
  colors: text('colors').notNull(),
  imageKey: text('image_key').notNull(),
  imageName: text('image_name').notNull(),
  imageType: text('image_type').notNull(),
  imageSize: integer('image_size').notNull(),
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull().default(0)
}, (table) => [
  index('idx_prompt_pairs_category_created_at').on(table.category, table.createdAt),
  index('idx_prompt_pairs_owner_category_created_at').on(table.ownerId, table.category, table.createdAt),
  index('idx_prompt_pairs_visibility_created_at').on(table.visibility, table.createdAt)
]);

export const promptVersions = sqliteTable('prompt_versions', {
  id: text('id').primaryKey(),
  threadId: text('thread_id').notNull(),
  ownerId: text('owner_id').notNull(),
  versionNumber: integer('version_number').notNull(),
  parentVersionId: text('parent_version_id'),
  title: text('title').notNull(),
  inputPrompt: text('input_prompt').notNull(),
  outputPrompt: text('output_prompt').notNull(),
  optimizationMode: text('optimization_mode').notNull().default(''),
  optimizerModel: text('optimizer_model').notNull().default(''),
  targetModel: text('target_model').notNull().default(''),
  outputLanguage: text('output_language').notNull().default(''),
  lockedTerms: text('locked_terms').notNull().default('[]'),
  createdAt: integer('created_at').notNull()
}, (table) => [
  uniqueIndex('idx_prompt_versions_thread_version').on(table.threadId, table.versionNumber),
  index('idx_prompt_versions_owner_created_at').on(table.ownerId, table.createdAt),
  index('idx_prompt_versions_parent').on(table.parentVersionId)
]);

export const promptFavorites = sqliteTable('prompt_favorites', {
  userId: text('user_id').notNull(),
  pairId: text('pair_id').notNull(),
  createdAt: integer('created_at').notNull()
}, (table) => [
  primaryKey({ columns: [table.userId, table.pairId] }),
  index('idx_prompt_favorites_user_created_at').on(table.userId, table.createdAt),
  index('idx_prompt_favorites_pair_id').on(table.pairId)
]);

export const generationFavorites = sqliteTable('generation_favorites', {
  id: text('id').primaryKey(),
  ownerId: text('owner_id').notNull(),
  title: text('title').notNull(),
  prompt: text('prompt').notNull(),
  promptVersionId: text('prompt_version_id'),
  sourcePrompt: text('source_prompt').notNull().default(''),
  optimizationMode: text('optimization_mode').notNull().default(''),
  optimizerModel: text('optimizer_model').notNull().default(''),
  targetModel: text('target_model').notNull().default(''),
  outputLanguage: text('output_language').notNull().default(''),
  lockedTerms: text('locked_terms').notNull().default('[]'),
  requestParameters: text('request_parameters').notNull().default('{}'),
  model: text('model').notNull(),
  provider: text('provider').notNull().default(''),
  size: text('size').notNull(),
  quality: text('quality').notNull(),
  imageKey: text('image_key').notNull(),
  imageType: text('image_type').notNull(),
  imageSize: integer('image_size').notNull(),
  createdAt: integer('created_at').notNull()
}, (table) => [
  index('idx_generation_favorites_owner_created_at').on(table.ownerId, table.createdAt),
  index('idx_generation_favorites_prompt_version').on(table.promptVersionId)
]);
