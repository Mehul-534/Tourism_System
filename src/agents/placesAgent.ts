import axios from 'axios';
import { GeocodingService } from '../services/geocodingService.js';
import { PlaceNotFoundError } from '../errors/placeNotFoundError.js';
import { config } from '../config/index.js';
import { createApiError } from '../middleware/errorHandler.js';

export { PlaceNotFoundError };

export interface Place {
  name: string;
  type?: string;
}

export interface PlacesData {
  location: string;
  places: Place[];
  totalResults: number;
}

export class PlacesAgent {
  private geocodingService: GeocodingService;

  constructor() {
    this.geocodingService = new GeocodingService();
  }

  /**
   * Fetches real tourist attractions for a place using Overpass API
   * Returns an array of places with name and type
   * Throws PlaceNotFoundError if geocoding fails
   */
  async getTouristAttractions(placeName: string): Promise<Array<{ name: string; type?: string }>> {
    // Call geocodePlace to get coordinates
    const geocodeResult = await this.geocodingService.geocodePlace(placeName);
    
    // If geocoding fails, return a clear error
    if (!geocodeResult) {
      throw new PlaceNotFoundError(placeName);
    }

    try {
      // Construct Overpass query to find tourist attractions near the location
      // Search within configured radius for tourism=attraction, amenity=park, leisure=park, etc.
      const radius = config.overpassRadius;
      const overpassQuery = `[out:json][timeout:25];
(
  node["tourism"="attraction"](around:${radius},${geocodeResult.lat},${geocodeResult.lon});
  way["tourism"="attraction"](around:${radius},${geocodeResult.lat},${geocodeResult.lon});
  relation["tourism"="attraction"](around:${radius},${geocodeResult.lat},${geocodeResult.lon});
  node["amenity"="park"](around:${radius},${geocodeResult.lat},${geocodeResult.lon});
  way["amenity"="park"](around:${radius},${geocodeResult.lat},${geocodeResult.lon});
  node["leisure"="park"](around:${radius},${geocodeResult.lat},${geocodeResult.lon});
  way["leisure"="park"](around:${radius},${geocodeResult.lat},${geocodeResult.lon});
  node["tourism"="museum"](around:${radius},${geocodeResult.lat},${geocodeResult.lon});
  way["tourism"="museum"](around:${radius},${geocodeResult.lat},${geocodeResult.lon});
  node["tourism"="monument"](around:${radius},${geocodeResult.lat},${geocodeResult.lon});
  way["tourism"="monument"](around:${radius},${geocodeResult.lat},${geocodeResult.lon});
);
out body;`;

      const response = await axios.post(
        'https://overpass-api.de/api/interpreter',
        overpassQuery,
        {
          headers: {
            'Content-Type': 'text/plain',
          },
          timeout: config.placesTimeout,
        }
      );

      if (!response.data || !response.data.elements) {
        return [];
      }

      // Extract unique places (by name) and limit to configured max results
      const placesMap = new Map<string, { name: string; type?: string }>();
      
      for (const element of response.data.elements) {
        const name = element.tags?.name;
        if (name && !placesMap.has(name)) {
          // Determine type from tags
          let type: string | undefined;
          if (element.tags?.tourism) {
            type = element.tags.tourism;
          } else if (element.tags?.amenity) {
            type = element.tags.amenity;
          } else if (element.tags?.leisure) {
            type = element.tags.leisure;
          }

          placesMap.set(name, { name, type });
          
          // Limit to configured max results
          if (placesMap.size >= config.overpassMaxResults) {
            break;
          }
        }
      }

      return Array.from(placesMap.values());
    } catch (error: unknown) {
      if (axios.isAxiosError(error)) {
        // Log API error details
        const statusCode = error.response?.status;
        const message = error.message;
        console.error('[Overpass API Error]', {
          statusCode,
          message,
          placeName,
        });

        const errorObj = error as Error;
        if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
          throw createApiError('Overpass', `Overpass API request timed out: ${message}`, 504, errorObj);
        }
        throw createApiError(
          'Overpass',
          `Overpass API error: ${message}`,
          statusCode || 500,
          errorObj
        );
      }
      throw error;
    }
  }

  /**
   * Legacy method for backward compatibility
   * Returns null if the location doesn't exist (instead of throwing)
   */
  async getPlaces(locationName: string, maxResults: number = 10): Promise<PlacesData | null> {
    try {
      const geocodeResult = await this.geocodingService.geocodePlace(locationName);
      if (!geocodeResult) {
        return null;
      }

      const attractions = await this.getTouristAttractions(locationName);
      const limitedAttractions = attractions.slice(0, maxResults);

      return {
        location: geocodeResult.displayName,
        places: limitedAttractions.map(attr => ({
          name: attr.name,
          address: '', // Overpass doesn't provide addresses
          types: attr.type ? [attr.type] : [],
        })),
        totalResults: limitedAttractions.length,
      };
    } catch (error) {
      if (error instanceof PlaceNotFoundError) {
        return null;
      }
      throw error;
    }
  }

  /**
   * Format places data as a human-readable response
   */
  formatPlacesResponse(placesData: PlacesData | null, locationName: string): string {
    if (!placesData) {
      return `I don't know if "${locationName}" exists as a valid location. I cannot provide tourist attraction information for places I cannot verify.`;
    }

    if (placesData.places.length === 0) {
      return `I found the location "${placesData.location}" but could not find any tourist attractions in that area.`;
    }

    let response = `Tourist attractions in ${placesData.location}:\n\n`;
    placesData.places.forEach((place, index) => {
      response += `${index + 1}. ${place.name}\n`;
      if (place.type) {
        response += `   Type: ${place.type}\n`;
      }
      response += '\n';
    });

    return response.trim();
  }
}

