-- Seed data for FreightFlow application
-- This file contains sample data for carriers, rates, surcharges, and margin rules

-- Users
INSERT INTO users (email, name, role) VALUES
('john.smith@freightflow.com', 'John Smith', 'OPERATIONS_MANAGER'),
('admin@freightflow.com', 'System Admin', 'ADMIN'),
('ops@freightflow.com', 'Operations Team', 'OPERATOR')
ON CONFLICT (email) DO NOTHING;

-- Inboxes
INSERT INTO inboxes (type, address, settings_json, active) VALUES
('IMAP', 'sales@freightflow.com', '{"host": "imap.gmail.com", "port": 993, "secure": true}', true),
('GMAIL', 'sales@freightflow.com', '{"client_id": "gmail_client_id", "refresh_token": "refresh_token"}', true),
('WHATSAPP', '+91-98765-43210', '{"webhook_url": "/api/webhooks/whatsapp"}', true)
ON CONFLICT DO NOTHING;

-- Carriers
INSERT INTO rates_carriers (name, iata_code, active) VALUES
('Lufthansa Cargo', 'LH', true),
('Emirates SkyCargo', 'EK', true),
('Qatar Airways Cargo', 'QR', true),
('Air India Cargo', 'AI', true),
('Etihad Cargo', 'EY', true),
('Turkish Cargo', 'TK', true),
('Singapore Airlines Cargo', 'SQ', true),
('Cathay Pacific Cargo', 'CX', true)
ON CONFLICT DO NOTHING;

-- Get carrier IDs for rate setup
WITH carrier_ids AS (
  SELECT id, name, iata_code FROM rates_carriers WHERE active = true
)

-- Buy Rate Tiers for BOM->FRA route
INSERT INTO rates_buy_tiers (carrier_id, origin_iata, dest_iata, weight_break_from, weight_break_to, base_rate_per_kg, currency, valid_from, valid_to, active) 
SELECT 
  c.id,
  'BOM',
  'FRA',
  weight_break_from,
  weight_break_to,
  base_rate_per_kg,
  'EUR',
  CURRENT_DATE,
  CURRENT_DATE + INTERVAL '6 months',
  true
FROM carrier_ids c
CROSS JOIN (VALUES
  -- Lufthansa (Premium rates for direct service)
  (0, 100, 2.80),
  (100, 300, 2.50),
  (300, 500, 2.20),
  (500, 1000, 1.95),
  (1000, 9999999, 1.85)
) AS rates(weight_break_from, weight_break_to, base_rate_per_kg)
WHERE c.iata_code = 'LH'

UNION ALL

SELECT 
  c.id,
  'BOM',
  'FRA',
  weight_break_from,
  weight_break_to,
  base_rate_per_kg,
  'EUR',
  CURRENT_DATE,
  CURRENT_DATE + INTERVAL '6 months',
  true
FROM carrier_ids c
CROSS JOIN (VALUES
  -- Emirates (Competitive rates via Dubai)
  (0, 100, 2.40),
  (100, 300, 2.15),
  (300, 500, 1.90),
  (500, 1000, 1.70),
  (1000, 9999999, 1.65)
) AS rates(weight_break_from, weight_break_to, base_rate_per_kg)
WHERE c.iata_code = 'EK'

UNION ALL

SELECT 
  c.id,
  'BOM',
  'FRA',
  weight_break_from,
  weight_break_to,
  base_rate_per_kg,
  'EUR',
  CURRENT_DATE,
  CURRENT_DATE + INTERVAL '6 months',
  true
FROM carrier_ids c
CROSS JOIN (VALUES
  -- Qatar Airways (Via Doha)
  (0, 100, 2.30),
  (100, 300, 2.05),
  (300, 500, 1.80),
  (500, 1000, 1.65),
  (1000, 9999999, 1.60)
) AS rates(weight_break_from, weight_break_to, base_rate_per_kg)
WHERE c.iata_code = 'QR'
ON CONFLICT DO NOTHING;

-- Buy Rate Tiers for DEL->MUC route
INSERT INTO rates_buy_tiers (carrier_id, origin_iata, dest_iata, weight_break_from, weight_break_to, base_rate_per_kg, currency, valid_from, valid_to, active)
SELECT 
  c.id,
  'DEL',
  'MUC',
  weight_break_from,
  weight_break_to,
  base_rate_per_kg,
  'EUR',
  CURRENT_DATE,
  CURRENT_DATE + INTERVAL '6 months',
  true
FROM carrier_ids c
CROSS JOIN (VALUES
  (0, 100, 2.70),
  (100, 300, 2.40),
  (300, 500, 2.10),
  (500, 1000, 1.85),
  (1000, 9999999, 1.75)
) AS rates(weight_break_from, weight_break_to, base_rate_per_kg)
WHERE c.iata_code = 'LH'
ON CONFLICT DO NOTHING;

-- Surcharges
INSERT INTO rates_surcharges (carrier_id, code, description, calc_type, amount, currency, active)
SELECT 
  c.id,
  surcharge_code,
  description,
  calc_type::calc_type,
  amount,
  'EUR',
  true
FROM carrier_ids c
CROSS JOIN (VALUES
  ('FSC', 'Fuel Surcharge', 'PERCENT', 15.0),
  ('SSC', 'Security Surcharge', 'PER_KG', 0.10),
  ('WSC', 'War Risk Surcharge', 'PER_KG', 0.05),
  ('THC', 'Terminal Handling Charge', 'FIXED', 150.0),
  ('DOC', 'Documentation Fee', 'FIXED', 75.0),
  ('AWB', 'Air Waybill Fee', 'FIXED', 85.0),
  ('XRAY', 'X-Ray Screening', 'PER_KG', 0.08),
  ('PER', 'Perishables Handling', 'PERCENT', 25.0),
  ('VAL', 'Valuable Cargo', 'PERCENT', 0.5),
  ('HUM', 'Human Remains', 'FIXED', 500.0),
  ('AVI', 'Live Animals', 'PERCENT', 50.0)
) AS surcharges(surcharge_code, description, calc_type, amount)
WHERE c.iata_code IN ('LH', 'EK', 'QR')
ON CONFLICT DO NOTHING;

-- Emirates specific surcharges (different rates)
INSERT INTO rates_surcharges (carrier_id, code, description, calc_type, amount, currency, active)
SELECT 
  c.id,
  'FSC',
  'Fuel Surcharge',
  'PERCENT',
  18.0,  -- Higher fuel surcharge for Emirates
  'EUR',
  true
FROM carrier_ids c
WHERE c.iata_code = 'EK'
ON CONFLICT DO NOTHING;

-- AWB fee adjustment for Emirates  
UPDATE rates_surcharges 
SET amount = 50.0 
WHERE code = 'AWB' 
AND carrier_id IN (SELECT id FROM rates_carriers WHERE iata_code = 'EK');

-- Margin Rules
INSERT INTO margin_rules (name, rule_json, active) VALUES
('Default Margin', '{"default": true, "multiplier": 1.15, "description": "Standard 15% margin"}', true),
('Premium Carrier Margin', '{"carrier": "Lufthansa Cargo", "multiplier": 1.20, "description": "20% margin for premium carriers"}', true),
('High Volume Discount', '{"weight_threshold": 1000, "multiplier": 1.12, "description": "Reduced margin for shipments over 1000kg"}', true),
('Express Service Premium', '{"service_level": "EXPRESS", "multiplier": 1.25, "description": "Premium pricing for express service"}', true),
('New Customer Rate', '{"customer_type": "NEW", "multiplier": 1.18, "description": "Standard rate for new customers"}', true)
ON CONFLICT DO NOTHING;

-- Sample Raw Message (for testing extraction)
INSERT INTO raw_messages (inbox_id, source_id, received_at, subject, from_email, to_emails, body_text, attachments_json)
SELECT 
  i.id,
  'MSG_001_DEMO',
  NOW() - INTERVAL '2 hours',
  'Urgent: Electronics shipment BOM→FRA',
  'rajesh@techexports.in',
  'sales@freightflow.com',
  E'Dear FreightFlow Team,\n\nWe need urgent air freight from Mumbai (BOM) to Frankfurt (FRA) for electronics shipment.\n\nDetails:\n• Shipper: TechExports India Pvt Ltd\n• Consignee: German Electronics GmbH\n• Commodity: Computer components & accessories\n• Total pieces: 15 cartons\n• Gross weight: 1,250 kg\n• Dimensions: Each carton 60x40x30 cm\n• Ready date: ' || (CURRENT_DATE + 3)::text || E'\n• Service: Express (max 3 days)\n• Incoterm: EXW Mumbai\n• No dangerous goods\n\nPlease provide quote with door-to-airport rates.\n\nBest regards,\nRajesh Kumar\nExport Manager',
  '[{"filename": "shipment_details.xlsx", "size": "24 KB"}, {"filename": "commercial_invoice.pdf", "size": "156 KB"}]'::jsonb
FROM inboxes i 
WHERE i.type = 'IMAP' 
LIMIT 1
ON CONFLICT DO NOTHING;

-- Sample Inquiry (linked to the raw message)
INSERT INTO inquiries (raw_message_id, status, is_india_to_germany, confidence, notes)
SELECT 
  rm.id,
  'NEW',
  true,
  0.95,
  'Auto-classified as India to Germany freight inquiry'
FROM raw_messages rm 
WHERE rm.source_id = 'MSG_001_DEMO'
ON CONFLICT DO NOTHING;

-- Sample Raw Message 2 (Escalated DG shipment)
INSERT INTO raw_messages (inbox_id, source_id, received_at, subject, from_email, to_emails, body_text, attachments_json)
SELECT 
  i.id,
  'MSG_002_DG_DEMO',
  NOW() - INTERVAL '1 day',
  'Dangerous goods - Lithium batteries BLR→FRA',
  'exports@battertech.com',
  'sales@freightflow.com',
  E'Dear Team,\n\nWe have lithium battery shipment requiring air transport from Bangalore to Frankfurt.\n\nShipment details:\n• Commodity: Lithium ion batteries UN3480\n• Weight: 850 kg\n• Pieces: 12 packages\n• Packaging: As per IATA Section II\n• Special handling required\n• DGD certificate available\n\nUrgent quote needed.\n\nThanks,\nSales Team\nBatterTech',
  '[{"filename": "dg_declaration.pdf", "size": "89 KB"}, {"filename": "msds.pdf", "size": "234 KB"}]'::jsonb
FROM inboxes i 
WHERE i.type = 'IMAP' 
LIMIT 1
ON CONFLICT DO NOTHING;

-- Sample Inquiry 2 (DG - should be escalated)
INSERT INTO inquiries (raw_message_id, status, is_india_to_germany, confidence, notes)
SELECT 
  rm.id,
  'ESCALATED',
  true,
  0.85,
  'Dangerous goods detected - requires manual review'
FROM raw_messages rm 
WHERE rm.source_id = 'MSG_002_DG_DEMO'
ON CONFLICT DO NOTHING;

-- Sample Extraction for first inquiry
INSERT INTO extractions (inquiry_id, payload_json, confidence)
SELECT 
  inq.id,
  '{
    "shipper": "TechExports India Pvt Ltd",
    "consignee": "German Electronics GmbH", 
    "contact": "rajesh@techexports.in",
    "origin": "BOM",
    "destination": "FRA",
    "commodity": "Computer components & accessories",
    "pieces": 15,
    "grossWeight": 1250,
    "dimensions": {"length": 60, "width": 40, "height": 30, "perPiece": true},
    "readyDate": "' || (CURRENT_DATE + 3)::text || '",
    "serviceLevel": "EXPRESS",
    "incoterm": "EXW Mumbai",
    "dg": false,
    "confidence": 0.95
  }'::jsonb,
  0.95
FROM inquiries inq
JOIN raw_messages rm ON inq.raw_message_id = rm.id
WHERE rm.source_id = 'MSG_001_DEMO'
ON CONFLICT DO NOTHING;

-- Sample Shipment record
INSERT INTO shipments (inquiry_id, shipper, consignee, contact, origin_iata, dest_iata, commodity, dg, pieces, dims_json, gross_weight_kg, volumetric_weight_kg, chargeable_weight_kg, ready_date, service_level, incoterm, currency)
SELECT 
  inq.id,
  'TechExports India Pvt Ltd',
  'German Electronics GmbH',
  'rajesh@techexports.in',
  'BOM',
  'FRA',
  'Computer components & accessories',
  false,
  15,
  '{"length": 60, "width": 40, "height": 30}'::jsonb,
  1250.00,
  1800.00,  -- (60*40*30*15)/6000
  1800.00,  -- Higher of gross vs volumetric
  CURRENT_DATE + 3,
  'EXPRESS',
  'EXW Mumbai',
  'EUR'
FROM inquiries inq
JOIN raw_messages rm ON inq.raw_message_id = rm.id
WHERE rm.source_id = 'MSG_001_DEMO'
ON CONFLICT DO NOTHING;

-- Sample Quote
INSERT INTO quotes (inquiry_id, version, options_json, totals_json, currency, validity_until)
SELECT 
  inq.id,
  1,
  '[
    {
      "id": "lh-direct",
      "carrier": "Lufthansa Direct",
      "carrierCode": "LH",
      "route": "BOM → FRA",
      "transitTime": "2-3 days",
      "serviceLevel": "Express",
      "baseRate": 3330,
      "surcharges": [
        {"code": "FSC", "description": "Fuel surcharge (15%)", "amount": 500},
        {"code": "SSC", "description": "Security surcharge", "amount": 180},
        {"code": "THC", "description": "Terminal handling", "amount": 150},
        {"code": "DOC", "description": "Documentation", "amount": 75},
        {"code": "AWB", "description": "AWB fee", "amount": 85}
      ],
      "total": 4320,
      "currency": "EUR",
      "cutoffTime": "Jan 17, 4:00 PM",
      "notes": ["Direct flight", "Pickup available"]
    },
    {
      "id": "ek-transit", 
      "carrier": "Emirates via Dubai",
      "carrierCode": "EK",
      "route": "BOM → DXB → FRA",
      "transitTime": "3-4 days",
      "serviceLevel": "Express",
      "baseRate": 2970,
      "surcharges": [
        {"code": "FSC", "description": "Fuel surcharge (18%)", "amount": 535},
        {"code": "SSC", "description": "Security surcharge", "amount": 180},
        {"code": "THC", "description": "Terminal handling", "amount": 150},
        {"code": "DOC", "description": "Documentation", "amount": 75},
        {"code": "AWB", "description": "AWB fee", "amount": 50}
      ],
      "total": 3960,
      "currency": "EUR", 
      "cutoffTime": "Jan 17, 6:00 PM",
      "notes": ["1 transit stop", "Space subject to availability"]
    }
  ]'::jsonb,
  '{"Lufthansa Direct": 4320, "Emirates via Dubai": 3960}'::jsonb,
  'EUR',
  CURRENT_DATE + 7
FROM inquiries inq
JOIN raw_messages rm ON inq.raw_message_id = rm.id  
WHERE rm.source_id = 'MSG_001_DEMO'
ON CONFLICT DO NOTHING;

-- Update the first inquiry status to PRICED since we have a quote
UPDATE inquiries 
SET status = 'PRICED'
WHERE id IN (
  SELECT inq.id 
  FROM inquiries inq
  JOIN raw_messages rm ON inq.raw_message_id = rm.id
  WHERE rm.source_id = 'MSG_001_DEMO'
);

-- Additional sample inquiries for testing filters
INSERT INTO raw_messages (inbox_id, source_id, received_at, subject, from_email, to_emails, body_text)
SELECT 
  i.id,
  'MSG_003_AUTO',
  NOW() - INTERVAL '4 hours',
  'Auto parts shipment DEL→MUC',
  'shipping@autosupply.co.in',
  'sales@freightflow.com',
  'Regular auto parts shipment Delhi to Munich. 2890 kg, 28 pieces, ready tomorrow.'
FROM inboxes i 
WHERE i.type = 'IMAP' 
LIMIT 1
ON CONFLICT DO NOTHING;

INSERT INTO inquiries (raw_message_id, status, is_india_to_germany, confidence)
SELECT rm.id, 'EXTRACTED', true, 0.88
FROM raw_messages rm 
WHERE rm.source_id = 'MSG_003_AUTO'
ON CONFLICT DO NOTHING;

-- Add more sample messages for realistic testing
INSERT INTO raw_messages (inbox_id, source_id, received_at, subject, from_email, to_emails, body_text)
SELECT 
  i.id,
  generate_series || '_SAMPLE',
  NOW() - (generate_series || ' hours')::interval,
  CASE generate_series % 4
    WHEN 0 THEN 'Pharmaceutical shipment BOM→FRA'
    WHEN 1 THEN 'Textile export DEL→BER' 
    WHEN 2 THEN 'Electronics BLR→MUC'
    ELSE 'General cargo MAA→FRA'
  END,
  CASE generate_series % 3
    WHEN 0 THEN 'exports@pharmaind.com'
    WHEN 1 THEN 'logistics@textileexp.in'
    ELSE 'shipping@tradecorp.co.in'
  END,
  'sales@freightflow.com',
  'Sample inquiry for testing purposes.'
FROM inboxes i 
CROSS JOIN generate_series(4, 15)
WHERE i.type = 'IMAP'
ON CONFLICT DO NOTHING;

-- Create corresponding inquiries
INSERT INTO inquiries (raw_message_id, status, is_india_to_germany, confidence)
SELECT 
  rm.id,
  CASE (random() * 5)::int
    WHEN 0 THEN 'NEW'
    WHEN 1 THEN 'EXTRACTED' 
    WHEN 2 THEN 'READY'
    WHEN 3 THEN 'PRICED'
    ELSE 'SENT'
  END::inquiry_status,
  true,
  0.6 + (random() * 0.4)  -- Random confidence between 0.6 and 1.0
FROM raw_messages rm
WHERE rm.source_id LIKE '%_SAMPLE'
ON CONFLICT DO NOTHING;

-- Create a hard example for learning
INSERT INTO hard_examples (inquiry_id, note, input_excerpt, ground_truth_json)
SELECT 
  inq.id,
  'Difficult dimension extraction - mixed units',
  'Dimensions: 2 pallets each 120cm L x 80cm W x 180cm H',
  '{
    "pieces": 2,
    "dimensions": {"length": 120, "width": 80, "height": 180, "perPiece": true},
    "packaging": "Pallets",
    "notes": "Mixed unit extraction challenge"
  }'::jsonb
FROM inquiries inq
JOIN raw_messages rm ON inq.raw_message_id = rm.id
WHERE rm.source_id = 'MSG_001_DEMO'
LIMIT 1
ON CONFLICT DO NOTHING;

-- Performance check query
SELECT 
  'Carriers' as table_name, count(*) as record_count 
FROM rates_carriers 
UNION ALL
SELECT 'Buy Tiers', count(*) FROM rates_buy_tiers
UNION ALL  
SELECT 'Surcharges', count(*) FROM rates_surcharges
UNION ALL
SELECT 'Margin Rules', count(*) FROM margin_rules
UNION ALL
SELECT 'Inquiries', count(*) FROM inquiries
UNION ALL
SELECT 'Raw Messages', count(*) FROM raw_messages;
