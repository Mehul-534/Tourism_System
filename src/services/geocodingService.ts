import axios from 'axios';
import { config } from '../config/index.js';
import { createApiError } from '../middleware/errorHandler.js';

export interface GeocodingResult {
  lat: number;
  lon: number;
  displayName: string;
  name?: string;
  country?: string;
  state?: string;
}

export class GeocodingService {
  /**
   * Geocode a place name to coordinates using Nominatim (OpenStreetMap)
   * Per Nominatim usage policy, we set a proper User-Agent header
   */
  async geocodePlace(placeName: string): Promise<{ lat: number; lon: number; displayName: string } | null> {
    try {
      const response = await axios.get('https://nominatim.openstreetmap.org/search', {
  params: {
    q: placeName,
    format: 'json',
    limit: 1,
  },
  headers: {
    'User-Agent': 'AI-Tourism-Agent/1.0 (mehul.kushwahamehul2@gmail.com)',
    'Accept-Language': 'en',
    'Referer': 'http://localhost:3000/'
  },
  timeout: config.geocodingTimeout,
});


      if (!response.data || response.data.length === 0) {
        return null; // Location not found
      }

      const result = response.data[0];
      return {
        lat: parseFloat(result.lat),
        lon: parseFloat(result.lon),
        displayName: result.display_name || placeName,
      };
    } catch (error) {
      if (axios.isAxiosError(error)) {
        // Log API error details
        console.error('[Nominatim API Error]', {
          statusCode: error.response?.status,
          message: error.message,
          placeName,
        });

        if (error.response?.status === 404 || error.response?.status === 400) {
          return null; // Location not found
        }
        if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
          throw createApiError('Nominatim', `Geocoding request timed out: ${error.message}`, 504, error);
        }
        throw createApiError(
          'Nominatim',
          `Geocoding API error: ${error.message}`,
          error.response?.status || 500,
          error
        );
      }
      throw error;
    }
  }

  /**
   * Legacy method for backward compatibility
   * @deprecated Use geocodePlace instead
   */
  async geocodeLocation(locationName: string): Promise<GeocodingResult | null> {
    const result = await this.geocodePlace(locationName);
    if (!result) {
      return null;
    }
    return {
      lat: result.lat,
      lon: result.lon,
      displayName: result.displayName,
      name: result.displayName.split(',')[0],
    };
  }

  /**
   * Validate if a location exists
   */
  async validateLocation(locationName: string): Promise<boolean> {
    const result = await this.geocodePlace(locationName);
    return result !== null;
  }
}

