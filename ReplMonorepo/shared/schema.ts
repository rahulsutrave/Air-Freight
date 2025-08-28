import { sql, relations } from "drizzle-orm";
import { 
  pgTable, 
  text, 
  varchar, 
  integer, 
  decimal,
  boolean, 
  timestamp, 
  date,
  jsonb,
  pgEnum
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Enums
export const inquiryStatusEnum = pgEnum('inquiry_status', [
  'NEW', 'EXTRACTED', 'READY', 'PRICED', 'ESCALATED', 'SENT', 'OTHER'
]);

export const serviceLevelEnum = pgEnum('service_level', ['EXPRESS', 'ECONOMY']);
export const inboxTypeEnum = pgEnum('inbox_type', ['IMAP', 'GMAIL', 'WHATSAPP', 'PORTAL']);
export const calcTypeEnum = pgEnum('calc_type', ['FIXED', 'PER_KG', 'PERCENT']);

// Users table
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  role: text("role").notNull().default('USER'),
  createdAt: timestamp("created_at").defaultNow(),
});

// Inboxes table
export const inboxes = pgTable("inboxes", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  type: inboxTypeEnum("type").notNull(),
  address: text("address").notNull(),
  settingsJson: jsonb("settings_json"),
  active: boolean("active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

// Raw messages table
export const rawMessages = pgTable("raw_messages", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  inboxId: varchar("inbox_id").references(() => inboxes.id),
  sourceId: text("source_id").notNull(),
  receivedAt: timestamp("received_at").notNull(),
  subject: text("subject"),
  fromEmail: text("from_email"),
  toEmails: text("to_emails"),
  ccEmails: text("cc_emails"),
  bodyText: text("body_text"),
  bodyHtml: text("body_html"),
  mimeJson: jsonb("mime_json"),
  attachmentsJson: jsonb("attachments_json"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Inquiries table
export const inquiries = pgTable("inquiries", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  rawMessageId: varchar("raw_message_id").references(() => rawMessages.id),
  status: inquiryStatusEnum("status").default('NEW'),
  isIndiaToGermany: boolean("is_india_to_germany").default(false),
  confidence: decimal("confidence", { precision: 5, scale: 2 }),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Extractions table
export const extractions = pgTable("extractions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  inquiryId: varchar("inquiry_id").references(() => inquiries.id),
  payloadJson: jsonb("payload_json").notNull(),
  confidence: decimal("confidence", { precision: 5, scale: 2 }),
  createdAt: timestamp("created_at").defaultNow(),
});

// Shipments table
export const shipments = pgTable("shipments", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  inquiryId: varchar("inquiry_id").references(() => inquiries.id),
  shipper: text("shipper"),
  consignee: text("consignee"),
  contact: text("contact"),
  customerAccount: text("customer_account"),
  originIata: varchar("origin_iata", { length: 3 }),
  destIata: varchar("dest_iata", { length: 3 }),
  commodity: text("commodity"),
  unNumber: text("un_number"),
  stackable: boolean("stackable").default(true),
  dg: boolean("dg").default(false),
  temperatureMinC: decimal("temperature_min_c", { precision: 5, scale: 2 }),
  temperatureMaxC: decimal("temperature_max_c", { precision: 5, scale: 2 }),
  pieces: integer("pieces"),
  dimsJson: jsonb("dims_json"),
  grossWeightKg: decimal("gross_weight_kg", { precision: 10, scale: 2 }),
  volumetricWeightKg: decimal("volumetric_weight_kg", { precision: 10, scale: 2 }),
  chargeableWeightKg: decimal("chargeable_weight_kg", { precision: 10, scale: 2 }),
  packaging: text("packaging"),
  readyDate: date("ready_date"),
  serviceLevel: serviceLevelEnum("service_level"),
  incoterm: text("incoterm"),
  pickupNeeded: boolean("pickup_needed").default(false),
  deliveryNeeded: boolean("delivery_needed").default(false),
  customsJson: jsonb("customs_json"),
  specialHandlingJson: jsonb("special_handling_json"),
  securityConstraintsJson: jsonb("security_constraints_json"),
  currency: varchar("currency", { length: 3 }).default('EUR'),
  paymentTerms: text("payment_terms"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Rate carriers table
export const ratesCarriers = pgTable("rates_carriers", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  iataCode: varchar("iata_code", { length: 2 }),
  active: boolean("active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

// Buy rate tiers table
export const ratesBuyTiers = pgTable("rates_buy_tiers", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  carrierId: varchar("carrier_id").references(() => ratesCarriers.id),
  originIata: varchar("origin_iata", { length: 3 }),
  destIata: varchar("dest_iata", { length: 3 }),
  weightBreakFrom: decimal("weight_break_from", { precision: 10, scale: 2 }),
  weightBreakTo: decimal("weight_break_to", { precision: 10, scale: 2 }),
  baseRatePerKg: decimal("base_rate_per_kg", { precision: 8, scale: 4 }),
  currency: varchar("currency", { length: 3 }).default('EUR'),
  validFrom: date("valid_from"),
  validTo: date("valid_to"),
  active: boolean("active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

// Surcharges table
export const ratesSurcharges = pgTable("rates_surcharges", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  carrierId: varchar("carrier_id").references(() => ratesCarriers.id),
  code: varchar("code", { length: 10 }).notNull(),
  description: text("description").notNull(),
  calcType: calcTypeEnum("calc_type").notNull(),
  amount: decimal("amount", { precision: 10, scale: 4 }),
  currency: varchar("currency", { length: 3 }).default('EUR'),
  active: boolean("active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

// Margin rules table
export const marginRules = pgTable("margin_rules", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  ruleJson: jsonb("rule_json").notNull(),
  active: boolean("active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

// Quotes table
export const quotes = pgTable("quotes", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  inquiryId: varchar("inquiry_id").references(() => inquiries.id),
  version: integer("version").default(1),
  optionsJson: jsonb("options_json").notNull(),
  totalsJson: jsonb("totals_json").notNull(),
  currency: varchar("currency", { length: 3 }).default('EUR'),
  validityUntil: timestamp("validity_until"),
  createdAt: timestamp("created_at").defaultNow(),
  approvedByUserId: varchar("approved_by_user_id").references(() => users.id),
  approvedAt: timestamp("approved_at"),
});

// Quote emails table
export const quoteEmails = pgTable("quote_emails", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  quoteId: varchar("quote_id").references(() => quotes.id),
  toEmail: text("to_email").notNull(),
  subject: text("subject").notNull(),
  bodyHtml: text("body_html").notNull(),
  attachmentsJson: jsonb("attachments_json"),
  sentAt: timestamp("sent_at"),
  status: text("status").default('DRAFT'),
  createdAt: timestamp("created_at").defaultNow(),
});

// Hard examples table
export const hardExamples = pgTable("hard_examples", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  inquiryId: varchar("inquiry_id").references(() => inquiries.id),
  note: text("note"),
  inputExcerpt: text("input_excerpt"),
  groundTruthJson: jsonb("ground_truth_json"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Relations
export const inquiriesRelations = relations(inquiries, ({ one, many }) => ({
  rawMessage: one(rawMessages, {
    fields: [inquiries.rawMessageId],
    references: [rawMessages.id],
  }),
  extractions: many(extractions),
  shipments: many(shipments),
  quotes: many(quotes),
}));

export const extractionsRelations = relations(extractions, ({ one }) => ({
  inquiry: one(inquiries, {
    fields: [extractions.inquiryId],
    references: [inquiries.id],
  }),
}));

export const shipmentsRelations = relations(shipments, ({ one }) => ({
  inquiry: one(inquiries, {
    fields: [shipments.inquiryId],
    references: [inquiries.id],
  }),
}));

export const quotesRelations = relations(quotes, ({ one, many }) => ({
  inquiry: one(inquiries, {
    fields: [quotes.inquiryId],
    references: [inquiries.id],
  }),
  approvedBy: one(users, {
    fields: [quotes.approvedByUserId],
    references: [users.id],
  }),
  emails: many(quoteEmails),
}));

// Zod schemas for validation
export const insertUserSchema = createInsertSchema(users).pick({
  email: true,
  name: true,
  role: true,
});

export const insertInquirySchema = createInsertSchema(inquiries).pick({
  rawMessageId: true,
  status: true,
  isIndiaToGermany: true,
  confidence: true,
  notes: true,
});

export const insertExtractionSchema = createInsertSchema(extractions).pick({
  inquiryId: true,
  payloadJson: true,
  confidence: true,
});

export const insertShipmentSchema = createInsertSchema(shipments).omit({
  id: true,
  createdAt: true,
});

export const insertQuoteSchema = createInsertSchema(quotes).omit({
  id: true,
  createdAt: true,
  approvedAt: true,
});

// Types
export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type Inquiry = typeof inquiries.$inferSelect;
export type InsertInquiry = z.infer<typeof insertInquirySchema>;
export type Extraction = typeof extractions.$inferSelect;
export type InsertExtraction = z.infer<typeof insertExtractionSchema>;
export type Shipment = typeof shipments.$inferSelect;
export type InsertShipment = z.infer<typeof insertShipmentSchema>;
export type Quote = typeof quotes.$inferSelect;
export type InsertQuote = z.infer<typeof insertQuoteSchema>;
export type RawMessage = typeof rawMessages.$inferSelect;
export type RatesCarrier = typeof ratesCarriers.$inferSelect;
export type RatesBuyTier = typeof ratesBuyTiers.$inferSelect;
export type RatesSurcharge = typeof ratesSurcharges.$inferSelect;
export type MarginRule = typeof marginRules.$inferSelect;
export type QuoteEmail = typeof quoteEmails.$inferSelect;
