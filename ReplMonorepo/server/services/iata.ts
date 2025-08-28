// IATA code normalization for India and Germany airports
const INDIA_AIRPORTS: Record<string, string> = {
  // Major Indian airports
  'mumbai': 'BOM',
  'delhi': 'DEL',
  'bangalore': 'BLR',
  'chennai': 'MAA',
  'hyderabad': 'HYD',
  'kolkata': 'CCU',
  'pune': 'PNQ',
  'ahmedabad': 'AMD',
  'kochi': 'COK',
  'goa': 'GOI',
  'trivandrum': 'TRV',
  'bhubaneswar': 'BBI',
  'indore': 'IDR',
  'nagpur': 'NAG',
  'coimbatore': 'CJB',
  'calicut': 'CCJ',
  'madurai': 'IXM',
  'vizag': 'VTZ',
  'visakhapatnam': 'VTZ',
  'tiruchy': 'TRZ',
  'surat': 'STV'
};

const GERMANY_AIRPORTS: Record<string, string> = {
  // Major German airports  
  'frankfurt': 'FRA',
  'munich': 'MUC',
  'berlin': 'BER',
  'leipzig': 'LEJ',
  'cologne': 'CGN',
  'köln': 'CGN',
  'düsseldorf': 'DUS',
  'dusseldorf': 'DUS',
  'hamburg': 'HAM',
  'stuttgart': 'STR',
  'hannover': 'HAJ',
  'hanover': 'HAJ',
  'nuremberg': 'NUE',
  'nürnberg': 'NUE',
  'bremen': 'BRE',
  'dortmund': 'DTM',
  'karlsruhe': 'FKB',
  'baden-baden': 'FKB'
};

export function normalizeIataCode(input: string, country: 'India' | 'Germany'): string {
  if (!input) return '';
  
  const cleanInput = input.toLowerCase().trim();
  
  // If already a 3-letter IATA code, return uppercase
  if (cleanInput.length === 3 && cleanInput.match(/^[a-z]{3}$/)) {
    return cleanInput.toUpperCase();
  }
  
  // Look up in appropriate airport mapping
  const airportMap = country === 'India' ? INDIA_AIRPORTS : GERMANY_AIRPORTS;
  
  // Direct lookup
  if (airportMap[cleanInput]) {
    return airportMap[cleanInput];
  }
  
  // Fuzzy matching - check if input contains airport name
  for (const [cityName, iataCode] of Object.entries(airportMap)) {
    if (cleanInput.includes(cityName) || cityName.includes(cleanInput)) {
      return iataCode;
    }
  }
  
  // Return original input if no match found
  return input.toUpperCase();
}

export function getAirportName(iataCode: string): string {
  const allAirports = { ...INDIA_AIRPORTS, ...GERMANY_AIRPORTS };
  
  for (const [cityName, code] of Object.entries(allAirports)) {
    if (code === iataCode) {
      return cityName.charAt(0).toUpperCase() + cityName.slice(1);
    }
  }
  
  return iataCode;
}

export function isValidIndiaGermanyRoute(origin: string, destination: string): boolean {
  const normalizedOrigin = normalizeIataCode(origin, 'India');
  const normalizedDest = normalizeIataCode(destination, 'Germany');
  
  const isIndianOrigin = Object.values(INDIA_AIRPORTS).includes(normalizedOrigin);
  const isGermanDest = Object.values(GERMANY_AIRPORTS).includes(normalizedDest);
  
  return isIndianOrigin && isGermanDest;
}
