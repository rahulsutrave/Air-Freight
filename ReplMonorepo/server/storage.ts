import { 
  users, 
  inquiries, 
  rawMessages,
  extractions,
  shipments,
  quotes,
  quoteEmails,
  ratesCarriers,
  ratesBuyTiers,
  ratesSurcharges,
  marginRules,
  type User, 
  type InsertUser,
  type Inquiry,
  type InsertInquiry,
  type RawMessage,
  type Extraction,
  type InsertExtraction,
  type Shipment,
  type InsertShipment,
  type Quote,
  type InsertQuote,
  type RatesCarrier,
  type RatesBuyTier,
  type RatesSurcharge,
  type MarginRule
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, and, gte, lte, sql } from "drizzle-orm";

export interface IStorage {
  // Users
  getUser(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;

  // Inquiries
  getInquiries(filters?: { status?: string; limit?: number; offset?: number }): Promise<Inquiry[]>;
  getInquiry(id: string): Promise<Inquiry | undefined>;
  createInquiry(inquiry: InsertInquiry): Promise<Inquiry>;
  updateInquiry(id: string, updates: Partial<Inquiry>): Promise<Inquiry>;

  // Raw Messages
  createRawMessage(message: Omit<RawMessage, 'id' | 'createdAt'>): Promise<RawMessage>;
  getRawMessage(id: string): Promise<RawMessage | undefined>;

  // Extractions
  createExtraction(extraction: InsertExtraction): Promise<Extraction>;
  getLatestExtraction(inquiryId: string): Promise<Extraction | undefined>;

  // Shipments
  createShipment(shipment: InsertShipment): Promise<Shipment>;
  getShipmentByInquiry(inquiryId: string): Promise<Shipment | undefined>;
  updateShipment(id: string, updates: Partial<Shipment>): Promise<Shipment>;

  // Quotes
  createQuote(quote: InsertQuote): Promise<Quote>;
  getQuotesByInquiry(inquiryId: string): Promise<Quote[]>;
  getQuote(id: string): Promise<Quote | undefined>;
  approveQuote(id: string, userId: string): Promise<Quote>;

  // Quote Emails
  createQuoteEmail(email: Omit<typeof quoteEmails.$inferInsert, 'id' | 'createdAt'>): Promise<typeof quoteEmails.$inferSelect>;

  // Rates & Carriers
  getCarriers(): Promise<RatesCarrier[]>;
  getBuyTiers(originIata: string, destIata: string): Promise<RatesBuyTier[]>;
  getSurcharges(carrierId: string): Promise<RatesSurcharge[]>;
  getMarginRules(): Promise<MarginRule[]>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }

  async getInquiries(filters?: { status?: string; limit?: number; offset?: number }): Promise<Inquiry[]> {
    let query = db.select().from(inquiries);
    
    if (filters?.status && filters.status !== 'ALL') {
      query = query.where(eq(inquiries.status, filters.status as any));
    }
    
    query = query.orderBy(desc(inquiries.createdAt));
    
    if (filters?.limit) {
      query = query.limit(filters.limit);
    }
    
    if (filters?.offset) {
      query = query.offset(filters.offset);
    }

    return query;
  }

  async getInquiry(id: string): Promise<Inquiry | undefined> {
    const [inquiry] = await db.select().from(inquiries).where(eq(inquiries.id, id));
    return inquiry || undefined;
  }

  async createInquiry(inquiry: InsertInquiry): Promise<Inquiry> {
    const [newInquiry] = await db.insert(inquiries).values(inquiry).returning();
    return newInquiry;
  }

  async updateInquiry(id: string, updates: Partial<Inquiry>): Promise<Inquiry> {
    const [updated] = await db
      .update(inquiries)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(inquiries.id, id))
      .returning();
    return updated;
  }

  async createRawMessage(message: Omit<RawMessage, 'id' | 'createdAt'>): Promise<RawMessage> {
    const [rawMessage] = await db.insert(rawMessages).values(message).returning();
    return rawMessage;
  }

  async getRawMessage(id: string): Promise<RawMessage | undefined> {
    const [message] = await db.select().from(rawMessages).where(eq(rawMessages.id, id));
    return message || undefined;
  }

  async createExtraction(extraction: InsertExtraction): Promise<Extraction> {
    const [newExtraction] = await db.insert(extractions).values(extraction).returning();
    return newExtraction;
  }

  async getLatestExtraction(inquiryId: string): Promise<Extraction | undefined> {
    const [extraction] = await db
      .select()
      .from(extractions)
      .where(eq(extractions.inquiryId, inquiryId))
      .orderBy(desc(extractions.createdAt))
      .limit(1);
    return extraction || undefined;
  }

  async createShipment(shipment: InsertShipment): Promise<Shipment> {
    const [newShipment] = await db.insert(shipments).values(shipment).returning();
    return newShipment;
  }

  async getShipmentByInquiry(inquiryId: string): Promise<Shipment | undefined> {
    const [shipment] = await db.select().from(shipments).where(eq(shipments.inquiryId, inquiryId));
    return shipment || undefined;
  }

  async updateShipment(id: string, updates: Partial<Shipment>): Promise<Shipment> {
    const [updated] = await db
      .update(shipments)
      .set(updates)
      .where(eq(shipments.id, id))
      .returning();
    return updated;
  }

  async createQuote(quote: InsertQuote): Promise<Quote> {
    const [newQuote] = await db.insert(quotes).values(quote).returning();
    return newQuote;
  }

  async getQuotesByInquiry(inquiryId: string): Promise<Quote[]> {
    return await db
      .select()
      .from(quotes)
      .where(eq(quotes.inquiryId, inquiryId))
      .orderBy(desc(quotes.createdAt));
  }

  async getQuote(id: string): Promise<Quote | undefined> {
    const [quote] = await db.select().from(quotes).where(eq(quotes.id, id));
    return quote || undefined;
  }

  async approveQuote(id: string, userId: string): Promise<Quote> {
    const [approved] = await db
      .update(quotes)
      .set({ 
        approvedByUserId: userId, 
        approvedAt: new Date() 
      })
      .where(eq(quotes.id, id))
      .returning();
    return approved;
  }

  async createQuoteEmail(email: Omit<typeof quoteEmails.$inferInsert, 'id' | 'createdAt'>): Promise<typeof quoteEmails.$inferSelect> {
    const [newEmail] = await db.insert(quoteEmails).values(email).returning();
    return newEmail;
  }

  async getCarriers(): Promise<RatesCarrier[]> {
    return await db
      .select()
      .from(ratesCarriers)
      .where(eq(ratesCarriers.active, true))
      .orderBy(ratesCarriers.name);
  }

  async getBuyTiers(originIata: string, destIata: string): Promise<RatesBuyTier[]> {
    return await db
      .select()
      .from(ratesBuyTiers)
      .where(
        and(
          eq(ratesBuyTiers.originIata, originIata),
          eq(ratesBuyTiers.destIata, destIata),
          eq(ratesBuyTiers.active, true)
        )
      )
      .orderBy(ratesBuyTiers.weightBreakFrom);
  }

  async getSurcharges(carrierId: string): Promise<RatesSurcharge[]> {
    return await db
      .select()
      .from(ratesSurcharges)
      .where(
        and(
          eq(ratesSurcharges.carrierId, carrierId),
          eq(ratesSurcharges.active, true)
        )
      );
  }

  async getMarginRules(): Promise<MarginRule[]> {
    return await db
      .select()
      .from(marginRules)
      .where(eq(marginRules.active, true))
      .orderBy(marginRules.name);
  }
}

export const storage = new DatabaseStorage();
