import { time } from 'console';
import { integer, pgTable, timestamp, varchar } from 'drizzle-orm/pg-core';

export const guestBook = pgTable('guestBook', {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  name: varchar({ length: 255 }).notNull(),
  email: varchar({ length: 255 }).notNull().unique(),
});

export const articles = pgTable('articles', {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  timestamp: timestamp().defaultNow().notNull(),
  title: varchar({ length: 255 }).notNull(),
  content: varchar({ length: 1000 }).notNull(),
  author: varchar({ length: 255 }).default('Anonymous').notNull(),
});
