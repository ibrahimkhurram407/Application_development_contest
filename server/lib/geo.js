// Built-in coordinates so the map works without a paid geocoding API.
export const LOCATIONS = {
  Lahore: {
    center: [31.5204, 74.3587],
    areas: {
      Gulberg: [31.5167, 74.3436], 'DHA': [31.4805, 74.3950], 'Model Town': [31.4840, 74.3260],
      'Johar Town': [31.4697, 74.2728], 'Iqbal Town': [31.5105, 74.2880], 'Cantt': [31.5300, 74.3800],
      'Shadman': [31.5390, 74.3290], 'Bahria Town': [31.3700, 74.1850],
    },
  },
  Karachi: {
    center: [24.8607, 67.0011],
    areas: {
      Clifton: [24.8138, 67.0300], 'DHA': [24.8050, 67.0650], 'Gulshan-e-Iqbal': [24.9200, 67.0900],
      'North Nazimabad': [24.9420, 67.0400], Saddar: [24.8560, 67.0230], 'Korangi': [24.8300, 67.1300],
    },
  },
  Islamabad: {
    center: [33.6844, 73.0479],
    areas: {
      'F-7': [33.7200, 73.0560], 'G-9': [33.6880, 73.0300], 'I-8': [33.6670, 73.0750],
      'E-11': [33.7000, 72.9800], 'Blue Area': [33.7100, 73.0600], 'Bahria Town': [33.5300, 73.1200],
    },
  },
  Rawalpindi: {
    center: [33.5651, 73.0169],
    areas: { Saddar: [33.5960, 73.0510], 'Satellite Town': [33.6390, 73.0700], 'Chaklala': [33.5900, 73.0900] },
  },
  Faisalabad: {
    center: [31.4504, 73.1350],
    areas: { 'D Ground': [31.4220, 73.0870], 'Madina Town': [31.4280, 73.1080], 'Peoples Colony': [31.4100, 73.1000] },
  },
};

export const CITIES = Object.keys(LOCATIONS);

/** Coordinates for a city/area; unknown areas fall back to the city centre, unknown cities to null. */
export function locate(city, area) {
  const c = LOCATIONS[city];
  if (!c) return null;
  return (area && c.areas[area]) || c.center;
}

export function haversineKm([lat1, lng1], [lat2, lng2]) {
  const R = 6371;
  const toRad = (x) => (x * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}
