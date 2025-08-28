import puppeteer from 'puppeteer';
import path from 'path';
import fs from 'fs';

interface QuotePDFData {
  quote: any;
  shipment: any;
  inquiry: any;
  selectedOptionId?: string;
}

export async function generateQuotePDF(data: QuotePDFData): Promise<Buffer> {
  try {
    // Load HTML template
    const templatePath = path.join(process.cwd(), 'templates', 'quote-pdf.html');
    let htmlTemplate = await fs.promises.readFile(templatePath, 'utf-8');

    // Replace template variables
    const templateData = {
      quoteId: data.quote.id,
      inquiryId: data.inquiry.id,
      date: new Date().toLocaleDateString(),
      customerName: data.shipment?.shipper || 'Valued Customer',
      origin: data.shipment?.originIata || 'N/A',
      destination: data.shipment?.destIata || 'N/A',
      weight: data.shipment?.chargeableWeightKg || 'N/A',
      pieces: data.shipment?.pieces || 'N/A',
      commodity: data.shipment?.commodity || 'General cargo',
      options: data.quote.optionsJson || [],
      totals: data.quote.totalsJson || {},
      validUntil: data.quote.validityUntil ? 
        new Date(data.quote.validityUntil).toLocaleDateString() : 
        'N/A'
    };

    // Simple template replacement
    Object.entries(templateData).forEach(([key, value]) => {
      const placeholder = `{{${key}}}`;
      htmlTemplate = htmlTemplate.replace(
        new RegExp(placeholder, 'g'), 
        typeof value === 'object' ? JSON.stringify(value) : String(value)
      );
    });

    // Generate PDF with Puppeteer
    const browser = await puppeteer.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });

    const page = await browser.newPage();
    await page.setContent(htmlTemplate);
    
    const pdfBuffer = await page.pdf({
      format: 'A4',
      printBackground: true,
      margin: {
        top: '20mm',
        right: '15mm',
        bottom: '20mm',
        left: '15mm'
      }
    });

    await browser.close();
    return pdfBuffer;

  } catch (error) {
    console.error('PDF generation error:', error);
    throw new Error(`Failed to generate PDF: ${error.message}`);
  }
}
