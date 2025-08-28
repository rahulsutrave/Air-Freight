import OpenAI from "openai";

// the newest OpenAI model is "gpt-5" which was released August 7, 2025. do not change this unless explicitly requested by the user
const openai = new OpenAI({ 
  apiKey: process.env.OPENAI_API_KEY || process.env.LLM_API_KEY 
});

interface ExtractionResult {
  payload: any;
  confidence: number;
}

const EXTRACTION_SCHEMA = {
  type: "object",
  properties: {
    shipper: { type: "string", description: "Shipper company name" },
    consignee: { type: "string", description: "Consignee company name" },
    contact: { type: "string", description: "Contact email or phone" },
    customerAccount: { type: "string", description: "Customer account reference" },
    origin: { type: "string", description: "Origin city or IATA code" },
    destination: { type: "string", description: "Destination city or IATA code" },
    commodity: { type: "string", description: "Description of goods" },
    unNumber: { type: "string", description: "UN number for dangerous goods" },
    stackable: { type: "boolean", description: "Whether packages can be stacked" },
    temperatureRange: { 
      type: "object",
      properties: {
        min: { type: "number" },
        max: { type: "number" }
      }
    },
    pieces: { type: "number", description: "Number of pieces/packages" },
    dimensions: {
      type: "object", 
      properties: {
        length: { type: "number", description: "Length in cm" },
        width: { type: "number", description: "Width in cm" },
        height: { type: "number", description: "Height in cm" },
        perPiece: { type: "boolean", description: "Whether dimensions are per piece or total" }
      }
    },
    grossWeight: { type: "number", description: "Total gross weight in kg" },
    packaging: { type: "string", description: "Type of packaging (carton, pallet, etc.)" },
    readyDate: { type: "string", format: "date", description: "Date when goods are ready" },
    serviceLevel: { 
      type: "string", 
      enum: ["EXPRESS", "ECONOMY"],
      description: "Required service level" 
    },
    incoterm: { type: "string", description: "Incoterms (EXW, FOB, DDP, etc.)" },
    pickupNeeded: { type: "boolean", description: "Whether pickup is required" },
    deliveryNeeded: { type: "boolean", description: "Whether delivery is required" },
    customsDocuments: { type: "string", description: "Available customs documentation" },
    specialHandling: { 
      type: "array",
      items: { type: "string" },
      description: "Special handling requirements (VAL, PER, HUM, AVI)" 
    },
    securityConstraints: { type: "string", description: "Security or X-ray constraints" },
    quoteValidity: { type: "string", description: "Requested quote validity period" },
    currency: { type: "string", description: "Preferred currency" },
    paymentTerms: { type: "string", description: "Payment terms" },
    confidence: { 
      type: "number", 
      minimum: 0, 
      maximum: 1,
      description: "Confidence score for extraction quality" 
    }
  },
  required: ["confidence"]
};

export async function extractStructuredData(
  emailContent: string, 
  attachments?: any[]
): Promise<ExtractionResult> {
  try {
    const prompt = `
You are an expert freight forwarding assistant. Extract structured information from this air freight inquiry email.

IMPORTANT INSTRUCTIONS:
1. Focus on India → Germany air freight routes
2. Extract dimensions carefully - note if they are per piece or total
3. Calculate if dangerous goods (DG) are mentioned (UN numbers, lithium batteries, etc.)
4. Identify service level from keywords like "urgent", "express", "economy"
5. Set confidence based on how complete and clear the information is
6. If information is missing or unclear, set confidence lower

EMAIL CONTENT:
${emailContent}

${attachments && attachments.length > 0 ? `
ATTACHMENTS MENTIONED:
${attachments.map(a => `- ${a.filename} (${a.size || 'unknown size'})`).join('\n')}
` : ''}

Return a JSON object following the exact schema provided. Be precise with confidence scoring:
- 0.9-1.0: All critical info present and clear
- 0.7-0.8: Most info present, minor gaps
- 0.5-0.6: Significant info missing
- 0.3-0.4: Very limited info extracted
- 0.1-0.2: Almost no useful info found
`;

    const response = await openai.chat.completions.create({
      model: "gpt-5",
      messages: [
        {
          role: "system",
          content: "You are a freight forwarding data extraction expert. Return only valid JSON matching the provided schema."
        },
        {
          role: "user", 
          content: prompt
        }
      ],
      response_format: { type: "json_object" },
      temperature: 0.1
    });

    const result = JSON.parse(response.choices[0].message.content || '{}');
    
    // Validate and set defaults
    const confidence = Math.max(0, Math.min(1, result.confidence || 0.5));
    
    // Retry with more specific prompting if confidence is very low
    if (confidence < 0.3) {
      return await retryExtractionWithFocus(emailContent, attachments);
    }

    return {
      payload: result,
      confidence
    };

  } catch (error) {
    console.error("LLM extraction error:", error);
    return {
      payload: { confidence: 0.1 },
      confidence: 0.1
    };
  }
}

async function retryExtractionWithFocus(
  emailContent: string, 
  attachments?: any[]
): Promise<ExtractionResult> {
  try {
    const focusedPrompt = `
This is a retry extraction. Focus on finding these CRITICAL fields only:
1. Origin and destination cities/airports
2. Weight and dimensions 
3. Number of pieces
4. Ready date
5. Service level requirements

EMAIL:
${emailContent}

Extract whatever you can find, even if partial. Be specific about what you found vs. what's missing.
Return JSON with at least these fields filled where possible.
`;

    const response = await openai.chat.completions.create({
      model: "gpt-5",
      messages: [
        {
          role: "system",
          content: "Extract only the critical freight information you can confidently identify. Set confidence based on how much critical info you found."
        },
        {
          role: "user",
          content: focusedPrompt
        }
      ],
      response_format: { type: "json_object" },
      temperature: 0
    });

    const result = JSON.parse(response.choices[0].message.content || '{}');
    const confidence = Math.max(0.1, Math.min(0.6, result.confidence || 0.3));

    return {
      payload: result,
      confidence
    };

  } catch (error) {
    console.error("Retry extraction error:", error);
    return {
      payload: { confidence: 0.1 },
      confidence: 0.1
    };
  }
}
