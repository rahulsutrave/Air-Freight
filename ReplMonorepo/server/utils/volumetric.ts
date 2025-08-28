// Volumetric weight calculation utilities for air freight

/**
 * Calculate volumetric weight using standard air freight formula
 * Formula: (Length × Width × Height × Pieces) ÷ 6000
 */
export function calculateVolumetricWeight(
  lengthCm: number,
  widthCm: number,
  heightCm: number,
  pieces: number
): number {
  if (!lengthCm || !widthCm || !heightCm || !pieces) {
    return 0;
  }
  
  const volumetricWeight = (lengthCm * widthCm * heightCm * pieces) / 6000;
  return Math.round(volumetricWeight * 100) / 100; // Round to 2 decimal places
}

/**
 * Calculate chargeable weight (higher of gross weight vs volumetric weight)
 */
export function calculateChargeableWeight(
  grossWeightKg: number,
  volumetricWeightKg: number
): number {
  return Math.max(grossWeightKg || 0, volumetricWeightKg || 0);
}

/**
 * Parse dimensions from various text formats
 * Supports formats like: "60x40x30", "60×40×30", "60 x 40 x 30", "L60 W40 H30"
 */
export function parseDimensions(dimensionText: string): {
  length: number;
  width: number;
  height: number;
} | null {
  if (!dimensionText) return null;
  
  // Clean the input
  const cleaned = dimensionText.toLowerCase()
    .replace(/[^\d.x×\s]/g, '') // Keep only digits, dots, x, ×, and spaces
    .replace(/×/g, 'x'); // Normalize multiplication symbols
  
  // Try to extract three numbers
  const patterns = [
    /(\d+(?:\.\d+)?)\s*x\s*(\d+(?:\.\d+)?)\s*x\s*(\d+(?:\.\d+)?)/,
    /(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)/
  ];
  
  for (const pattern of patterns) {
    const match = cleaned.match(pattern);
    if (match) {
      return {
        length: parseFloat(match[1]),
        width: parseFloat(match[2]),
        height: parseFloat(match[3])
      };
    }
  }
  
  return null;
}

/**
 * Validate if dimensions are reasonable for air freight
 */
export function validateDimensions(
  lengthCm: number,
  widthCm: number,
  heightCm: number
): {
  valid: boolean;
  warnings: string[];
} {
  const warnings: string[] = [];
  
  // Check for oversized cargo (typical air freight limits)
  const maxDimension = Math.max(lengthCm, widthCm, heightCm);
  if (maxDimension > 300) {
    warnings.push(`Maximum dimension ${maxDimension}cm exceeds typical air freight limit (300cm)`);
  }
  
  // Check for very small dimensions
  if (lengthCm < 1 || widthCm < 1 || heightCm < 1) {
    warnings.push('Dimensions seem too small - please verify measurements');
  }
  
  // Check for unusual aspect ratios
  const ratios = [
    lengthCm / widthCm,
    lengthCm / heightCm,
    widthCm / heightCm
  ];
  
  const maxRatio = Math.max(...ratios);
  if (maxRatio > 10) {
    warnings.push('Unusual package proportions detected - please verify dimensions');
  }
  
  return {
    valid: warnings.length === 0,
    warnings
  };
}
