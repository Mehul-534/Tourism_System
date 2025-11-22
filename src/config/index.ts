import dotenv from 'dotenv';

dotenv.config();

export const config = {
  port: parseInt(process.env.PORT || '3000', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  isDevelopment: process.env.NODE_ENV === 'development',
  isProduction: process.env.NODE_ENV === 'production',
  
  // API timeouts (in milliseconds)
  geocodingTimeout: parseInt(process.env.GEOCODING_TIMEOUT || '10000', 10),
  weatherTimeout: parseInt(process.env.WEATHER_TIMEOUT || '10000', 10),
  placesTimeout: parseInt(process.env.PLACES_TIMEOUT || '30000', 10),
  
  // Overpass API settings
  overpassRadius: parseInt(process.env.OVERPASS_RADIUS || '5000', 10), // meters
  overpassMaxResults: parseInt(process.env.OVERPASS_MAX_RESULTS || '5', 10),
  
  // Future: API keys (not needed for current APIs, but ready for future use)
  nominatimApiKey: process.env.NOMINATIM_API_KEY || '',
  openMeteoApiKey: process.env.OPEN_METEO_API_KEY || '',
  overpassApiKey: process.env.OVERPASS_API_KEY || '',
};

