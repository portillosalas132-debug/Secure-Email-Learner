import { pgTable, text, serial, integer, boolean, timestamp, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const planEnum = pgEnum("plan", ["free", "premium"]);
export const providerEnum = pgEnum("provider", ["gmail", "hotmail", "other"]);
export const invitationStatusEnum = pgEnum("invitation_status", ["sent", "failed"]);

export const subscriptionsTable = pgTable("subscriptions", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull().unique(),
  plan: planEnum("plan").notNull().default("free"),
  maxContacts: integer("max_contacts").notNull().default(5),
  dailyEmailLimit: integer("daily_email_limit").notNull().default(50),
  toolsAccess: text("tools_access").notNull().default("basic"),
  expiresAt: timestamp("expires_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertSubscriptionSchema = createInsertSchema(subscriptionsTable).omit({ id: true, createdAt: true });
export type InsertSubscription = z.infer<typeof insertSubscriptionSchema>;
export type Subscription = typeof subscriptionsTable.$inferSelect;

export const contactsTable = pgTable("contacts", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull(),
  email: text("email").notNull(),
  name: text("name"),
  provider: providerEnum("provider").notNull().default("gmail"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertContactSchema = createInsertSchema(contactsTable).omit({ id: true, createdAt: true });
export type InsertContact = z.infer<typeof insertContactSchema>;
export type Contact = typeof contactsTable.$inferSelect;

export const invitationsTable = pgTable("invitations", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull(),
  recipientEmail: text("recipient_email").notNull(),
  subject: text("subject").notNull(),
  message: text("message").notNull(),
  status: invitationStatusEnum("status").notNull().default("sent"),
  errorMessage: text("error_message"),
  sentAt: timestamp("sent_at").notNull().defaultNow(),
});

export const insertInvitationSchema = createInsertSchema(invitationsTable).omit({ id: true, sentAt: true });
export type InsertInvitation = z.infer<typeof insertInvitationSchema>;
export type InvitationRecord = typeof invitationsTable.$inferSelect;
