import { storage } from "../storage";
import type { Shipment } from "@shared/schema";

interface PricingOption {
  id: string;
  carrier: string;
  carrierCode: string;
  route: string;
  transitTime: string;
  serviceLevel: string;
  baseRate: number;
  surcharges: Array<{
    code: string;
    description: string;
    amount: number;
  }>;
  total: number;
  currency: string;
  cutoffTime: string;
  notes: string[];
}

export async function calculatePricing(shipment: Shipment): Promise<PricingOption[]> {
  try {
    const carriers = await storage.getCarriers();
    const options: PricingOption[] = [];

    for (const carrier of carriers) {
      // Get buy rates for this route
      const buyTiers = await storage.getBuyTiers(
        shipment.originIata || '',
        shipment.destIata || ''
      );

      if (buyTiers.length === 0) continue;

      // Find applicable rate tier
      const chargeableWeight = parseFloat(shipment.chargeableWeightKg || '0');
      const applicableTier = buyTiers.find(tier => 
        chargeableWeight >= parseFloat(tier.weightBreakFrom || '0') &&
        chargeableWeight <= parseFloat(tier.weightBreakTo || '999999')
      ) || buyTiers[0];

      if (!applicableTier) continue;

      // Calculate base rate
      const baseRatePerKg = parseFloat(applicableTier.baseRatePerKg || '0');
      const baseAmount = baseRatePerKg * chargeableWeight;

      // Get surcharges
      const surcharges = await storage.getSurcharges(carrier.id);
      let totalSurcharges = 0;
      const surchargeDetails: any[] = [];

      surcharges.forEach(surcharge => {
        let amount = 0;
        const surchargeAmount = parseFloat(surcharge.amount || '0');

        switch (surcharge.calcType) {
          case 'FIXED':
            amount = surchargeAmount;
            break;
          case 'PER_KG':
            amount = surchargeAmount * chargeableWeight;
            break;
          case 'PERCENT':
            amount = baseAmount * (surchargeAmount / 100);
            break;
        }

        totalSurcharges += amount;
        surchargeDetails.push({
          code: surcharge.code,
          description: surcharge.description,
          amount: Math.round(amount * 100) / 100
        });
      });

      // Apply margin rules (simplified)
      const marginRules = await storage.getMarginRules();
      let marginMultiplier = 1.15; // Default 15% margin

      // Find applicable margin rule
      for (const rule of marginRules) {
        const ruleData = rule.ruleJson as any;
        if (ruleData.carrier === carrier.name || ruleData.default) {
          marginMultiplier = ruleData.multiplier || 1.15;
          break;
        }
      }

      const subtotal = baseAmount + totalSurcharges;
      const total = subtotal * marginMultiplier;

      // Determine transit time and service details
      const isDirect = ['LH', 'QR'].includes(carrier.iataCode || '');
      const transitTime = isDirect ? '2-3 days' : '3-4 days';
      const cutoffTime = isDirect ? '4:00 PM' : '6:00 PM';

      options.push({
        id: `${carrier.id}-${shipment.serviceLevel || 'ECONOMY'}`,
        carrier: carrier.name,
        carrierCode: carrier.iataCode || '',
        route: `${shipment.originIata} → ${shipment.destIata}`,
        transitTime,
        serviceLevel: shipment.serviceLevel || 'ECONOMY',
        baseRate: Math.round(baseAmount * 100) / 100,
        surcharges: surchargeDetails,
        total: Math.round(total * 100) / 100,
        currency: shipment.currency || 'EUR',
        cutoffTime,
        notes: [
          isDirect ? 'Direct flight' : '1 transit stop',
          'Pickup available',
          'Space subject to availability'
        ]
      });
    }

    // Sort by total price
    return options.sort((a, b) => a.total - b.total);

  } catch (error) {
    console.error('Pricing calculation error:', error);
    throw new Error(`Failed to calculate pricing: ${error.message}`);
  }
}
