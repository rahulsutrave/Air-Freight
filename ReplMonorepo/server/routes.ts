import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { z } from "zod";
import { 
  insertInquirySchema, 
  insertExtractionSchema,
  insertShipmentSchema,
  insertQuoteSchema
} from "@shared/schema";
import { extractStructuredData } from "./services/llm";
import { calculateVolumetricWeight, calculateChargeableWeight } from "./utils/volumetric";
import { normalizeIataCode } from "./services/iata";
import { calculatePricing } from "./services/pricing";
import { generateQuotePDF } from "./services/pdf";
import { sendQuoteEmail, pollImapInboxes } from "./services/email";
import { processBackgroundJob } from "./services/background-jobs";

export async function registerRoutes(app: Express): Promise<Server> {
  // Health endpoints
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", timestamp: new Date().toISOString() });
  });

  app.get("/api/ready", (req, res) => {
    res.json({ status: "ready", timestamp: new Date().toISOString() });
  });

  // Webhook endpoints
  app.post("/api/webhooks/gmail", async (req, res) => {
    try {
      // Gmail push notification webhook (stub)
      console.log("Gmail webhook received:", req.body);
      
      // Enqueue background job to fetch full email
      await processBackgroundJob('fetch_gmail_message', req.body);
      
      res.json({ success: true });
    } catch (error) {
      console.error("Gmail webhook error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.post("/api/webhooks/whatsapp", async (req, res) => {
    try {
      // WhatsApp Business API webhook (stub)
      console.log("WhatsApp webhook received:", req.body);
      
      // Store WhatsApp message for processing
      res.json({ success: true });
    } catch (error) {
      console.error("WhatsApp webhook error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Inbox management
  app.post("/api/inboxes/imap/poll-now", async (req, res) => {
    try {
      await processBackgroundJob('poll_imap', {});
      res.json({ success: true, message: "IMAP polling initiated" });
    } catch (error) {
      console.error("IMAP poll error:", error);
      res.status(500).json({ error: "Failed to initiate IMAP polling" });
    }
  });

  // Inquiry lifecycle endpoints
  app.get("/api/inquiries", async (req, res) => {
    try {
      const { status, limit = 50, offset = 0 } = req.query;
      
      const inquiries = await storage.getInquiries({
        status: status as string,
        limit: parseInt(limit as string),
        offset: parseInt(offset as string)
      });

      res.json(inquiries);
    } catch (error) {
      console.error("Get inquiries error:", error);
      res.status(500).json({ error: "Failed to fetch inquiries" });
    }
  });

  app.get("/api/inquiries/:id", async (req, res) => {
    try {
      const inquiry = await storage.getInquiry(req.params.id);
      if (!inquiry) {
        return res.status(404).json({ error: "Inquiry not found" });
      }

      // Get related data
      const rawMessage = inquiry.rawMessageId ? 
        await storage.getRawMessage(inquiry.rawMessageId) : null;
      const extraction = await storage.getLatestExtraction(inquiry.id);
      const shipment = await storage.getShipmentByInquiry(inquiry.id);
      const quotes = await storage.getQuotesByInquiry(inquiry.id);

      res.json({
        inquiry,
        rawMessage,
        extraction,
        shipment,
        quotes
      });
    } catch (error) {
      console.error("Get inquiry error:", error);
      res.status(500).json({ error: "Failed to fetch inquiry" });
    }
  });

  app.post("/api/inquiries/:id/classify", async (req, res) => {
    try {
      const inquiry = await storage.getInquiry(req.params.id);
      if (!inquiry) {
        return res.status(404).json({ error: "Inquiry not found" });
      }

      // Simple classification logic - check for India/Germany mentions
      const rawMessage = inquiry.rawMessageId ? 
        await storage.getRawMessage(inquiry.rawMessageId) : null;
      
      const content = `${rawMessage?.subject || ''} ${rawMessage?.bodyText || ''}`.toLowerCase();
      const indiaKeywords = ['india', 'mumbai', 'delhi', 'bangalore', 'bom', 'del', 'blr', 'maa', 'hyd'];
      const germanyKeywords = ['germany', 'frankfurt', 'munich', 'berlin', 'fra', 'muc', 'ber', 'cgn', 'dus'];
      
      const hasIndia = indiaKeywords.some(keyword => content.includes(keyword));
      const hasGermany = germanyKeywords.some(keyword => content.includes(keyword));
      const isIndiaToGermany = hasIndia && hasGermany;

      const updated = await storage.updateInquiry(req.params.id, {
        isIndiaToGermany,
        status: isIndiaToGermany ? 'NEW' : 'OTHER'
      });

      res.json(updated);
    } catch (error) {
      console.error("Classify inquiry error:", error);
      res.status(500).json({ error: "Failed to classify inquiry" });
    }
  });

  app.post("/api/inquiries/:id/extract", async (req, res) => {
    try {
      const inquiry = await storage.getInquiry(req.params.id);
      if (!inquiry) {
        return res.status(404).json({ error: "Inquiry not found" });
      }

      const rawMessage = inquiry.rawMessageId ? 
        await storage.getRawMessage(inquiry.rawMessageId) : null;

      if (!rawMessage) {
        return res.status(400).json({ error: "No raw message found for extraction" });
      }

      // Extract structured data using LLM
      const { payload, confidence } = await extractStructuredData(
        rawMessage.bodyText || rawMessage.bodyHtml || '',
        rawMessage.attachmentsJson as any
      );

      // Store extraction
      const extraction = await storage.createExtraction({
        inquiryId: inquiry.id,
        payloadJson: payload,
        confidence: confidence.toString()
      });

      // Update inquiry status
      await storage.updateInquiry(inquiry.id, {
        status: 'EXTRACTED',
        confidence: confidence.toString()
      });

      res.json(extraction);
    } catch (error) {
      console.error("Extract inquiry error:", error);
      res.status(500).json({ error: "Failed to extract inquiry data" });
    }
  });

  app.post("/api/inquiries/:id/validate-enrich", async (req, res) => {
    try {
      const extraction = await storage.getLatestExtraction(req.params.id);
      if (!extraction) {
        return res.status(400).json({ error: "No extraction found for validation" });
      }

      const data = extraction.payloadJson as any;
      
      // Normalize IATA codes
      const originIata = normalizeIataCode(data.origin, 'India');
      const destIata = normalizeIataCode(data.destination, 'Germany');

      // Calculate volumetric and chargeable weights
      const volumetricWeight = calculateVolumetricWeight(
        data.dimensions?.length || 0,
        data.dimensions?.width || 0,
        data.dimensions?.height || 0,
        data.pieces || 1
      );

      const chargeableWeight = calculateChargeableWeight(
        data.grossWeight || 0,
        volumetricWeight
      );

      // Create or update shipment record
      const shipmentData = {
        inquiryId: req.params.id,
        shipper: data.shipper,
        consignee: data.consignee,
        contact: data.contact,
        originIata,
        destIata,
        commodity: data.commodity,
        unNumber: data.unNumber,
        dg: !!data.unNumber,
        pieces: data.pieces,
        dimsJson: data.dimensions,
        grossWeightKg: data.grossWeight?.toString(),
        volumetricWeightKg: volumetricWeight.toString(),
        chargeableWeightKg: chargeableWeight.toString(),
        readyDate: data.readyDate,
        serviceLevel: data.serviceLevel || 'ECONOMY',
        incoterm: data.incoterm,
        currency: 'EUR'
      };

      const shipment = await storage.createShipment(shipmentData);

      // Update inquiry status
      await storage.updateInquiry(req.params.id, {
        status: 'READY'
      });

      res.json({
        shipment,
        volumetricWeight,
        chargeableWeight,
        originIata,
        destIata
      });
    } catch (error) {
      console.error("Validate and enrich error:", error);
      res.status(500).json({ error: "Failed to validate and enrich inquiry" });
    }
  });

  app.post("/api/inquiries/:id/price", async (req, res) => {
    try {
      const shipment = await storage.getShipmentByInquiry(req.params.id);
      if (!shipment) {
        return res.status(400).json({ error: "No shipment found for pricing" });
      }

      // Calculate pricing options
      const pricingOptions = await calculatePricing(shipment);

      // Create quote record
      const quote = await storage.createQuote({
        inquiryId: req.params.id,
        optionsJson: pricingOptions,
        totalsJson: pricingOptions.reduce((acc: any, option: any) => {
          acc[option.carrier] = option.total;
          return acc;
        }, {}),
        validityUntil: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 days
      });

      // Update inquiry status
      await storage.updateInquiry(req.params.id, {
        status: 'PRICED'
      });

      res.json({
        quote,
        options: pricingOptions
      });
    } catch (error) {
      console.error("Price inquiry error:", error);
      res.status(500).json({ error: "Failed to price inquiry" });
    }
  });

  app.post("/api/inquiries/:id/draft-reply", async (req, res) => {
    try {
      const { selectedOptionId } = req.body;
      
      const quotes = await storage.getQuotesByInquiry(req.params.id);
      const quote = quotes[0];
      
      if (!quote) {
        return res.status(400).json({ error: "No quote found" });
      }

      const inquiry = await storage.getInquiry(req.params.id);
      const shipment = await storage.getShipmentByInquiry(req.params.id);
      const rawMessage = inquiry?.rawMessageId ? 
        await storage.getRawMessage(inquiry.rawMessageId) : null;

      // Generate PDF quote
      const pdfBuffer = await generateQuotePDF({
        quote,
        shipment,
        inquiry,
        selectedOptionId
      });

      // Draft email content
      const emailContent = {
        to: rawMessage?.fromEmail || '',
        subject: `Quote for ${shipment?.originIata} → ${shipment?.destIata} shipment`,
        body: `Dear Customer,\n\nPlease find attached our competitive quote for your air freight shipment.\n\nBest regards,\nFreightFlow Team`,
        attachments: [{
          filename: `quote-${inquiry?.id}.pdf`,
          content: pdfBuffer.toString('base64')
        }]
      };

      res.json({
        emailContent,
        pdfGenerated: true
      });
    } catch (error) {
      console.error("Draft reply error:", error);
      res.status(500).json({ error: "Failed to draft reply" });
    }
  });

  app.post("/api/inquiries/:id/send", async (req, res) => {
    try {
      const { emailContent, selectedOptionId } = req.body;
      
      // Send email
      const emailResult = await sendQuoteEmail(emailContent);

      // Create quote email record
      await storage.createQuoteEmail({
        quoteId: req.body.quoteId,
        toEmail: emailContent.to,
        subject: emailContent.subject,
        bodyHtml: emailContent.body,
        attachmentsJson: emailContent.attachments,
        sentAt: new Date(),
        status: 'SENT'
      });

      // Update inquiry status
      await storage.updateInquiry(req.params.id, {
        status: 'SENT'
      });

      res.json({ success: true, emailResult });
    } catch (error) {
      console.error("Send inquiry error:", error);
      res.status(500).json({ error: "Failed to send inquiry" });
    }
  });

  app.post("/api/inquiries/:id/escalate", async (req, res) => {
    try {
      const { reason } = req.body;
      
      const updated = await storage.updateInquiry(req.params.id, {
        status: 'ESCALATED',
        notes: reason
      });

      res.json(updated);
    } catch (error) {
      console.error("Escalate inquiry error:", error);
      res.status(500).json({ error: "Failed to escalate inquiry" });
    }
  });

  // Rates management endpoints
  app.get("/api/rates/carriers", async (req, res) => {
    try {
      const carriers = await storage.getCarriers();
      res.json(carriers);
    } catch (error) {
      console.error("Get carriers error:", error);
      res.status(500).json({ error: "Failed to fetch carriers" });
    }
  });

  app.get("/api/quotes/:id", async (req, res) => {
    try {
      const quote = await storage.getQuote(req.params.id);
      if (!quote) {
        return res.status(404).json({ error: "Quote not found" });
      }
      res.json(quote);
    } catch (error) {
      console.error("Get quote error:", error);
      res.status(500).json({ error: "Failed to fetch quote" });
    }
  });

  app.get("/api/quotes", async (req, res) => {
    try {
      const { inquiryId } = req.query;
      if (inquiryId) {
        const quotes = await storage.getQuotesByInquiry(inquiryId as string);
        res.json(quotes);
      } else {
        res.json([]);
      }
    } catch (error) {
      console.error("Get quotes error:", error);
      res.status(500).json({ error: "Failed to fetch quotes" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
