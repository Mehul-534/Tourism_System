import axios from 'axios';
import { GeocodingService } from '../services/geocodingService.js';
import { PlaceNotFoundError } from '../errors/placeNotFoundError.js';
import { config } from '../config/index.js';
import { createApiError } from '../middleware/errorHandler.js';

export { PlaceNotFoundError };

export interface WeatherData {
  location: string;
  temperature: number;
  temperatureC: number;
  rainProbabilityPercent?: number;
  coordinates: {
    lat: number;
    lon: number;
  };
  displayName: string;
}

export class WeatherAgent {
  private geocodingService: GeocodingService;

  constructor() {
    this.geocodingService = new GeocodingService();
  }

  /**
   * Fetches real weather data for a place using Open-Meteo API
   * Throws PlaceNotFoundError if the location doesn't exist
   */
  async getWeatherForPlace(placeName: string): Promise<{ temperatureC: number; rainProbabilityPercent?: number }> {
    // Call geocodePlace to get lat and lon
    const geocodeResult = await this.geocodingService.geocodePlace(placeName);
    
    // If geocoding fails (null), signal that the place was not found
    if (!geocodeResult) {
      throw new PlaceNotFoundError(placeName);
    }

    try {
      // Call Open-Meteo with latitude, longitude, current_weather=true, and precipitation probability
      const response = await axios.get('https://api.open-meteo.com/v1/forecast', {
        params: {
          latitude: geocodeResult.lat,
          longitude: geocodeResult.lon,
          current_weather: true,
          hourly: 'precipitation_probability',
          timezone: 'auto',
        },
        timeout: config.weatherTimeout,
      });

      const data = response.data;
      const currentWeather = data.current_weather;
      
      // Get precipitation probability from hourly data (use current hour)
      const hourlyPrecipitation = data.hourly?.precipitation_probability;
      const rainProbability = hourlyPrecipitation && hourlyPrecipitation.length > 0 
        ? hourlyPrecipitation[0] 
        : undefined;

      return {
        temperatureC: Math.round(currentWeather.temperature),
        rainProbabilityPercent: rainProbability,
      };
    } catch (error: unknown) {
      if (axios.isAxiosError(error)) {
        // Log API error details
        const statusCode = error.response?.status;
        const message = error.message;
        console.error('[Open-Meteo API Error]', {
          statusCode,
          message,
          placeName,
        });

        const errorObj = error as Error;
        if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
          throw createApiError('Open-Meteo', `Weather request timed out: ${message}`, 504, errorObj);
        }
        throw createApiError(
          'Open-Meteo',
          `Weather API error: ${message}`,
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
  async getWeather(locationName: string): Promise<WeatherData | null> {
    try {
      const geocodeResult = await this.geocodingService.geocodePlace(locationName);
      if (!geocodeResult) {
        return null;
      }

      const weatherResult = await this.getWeatherForPlace(locationName);
      
      return {
        location: geocodeResult.displayName,
        temperature: weatherResult.temperatureC,
        temperatureC: weatherResult.temperatureC,
        rainProbabilityPercent: weatherResult.rainProbabilityPercent,
        coordinates: {
          lat: geocodeResult.lat,
          lon: geocodeResult.lon,
        },
        displayName: geocodeResult.displayName,
      };
    } catch (error) {
      if (error instanceof PlaceNotFoundError) {
        return null;
      }
      throw error;
    }
  }

  /**
   * Format weather data as a human-readable response
   */
  formatWeatherResponse(weatherData: WeatherData | null, locationName: string): string {
    if (!weatherData) {
      return `I don't know if "${locationName}" exists as a valid location. I cannot provide weather information for places I cannot verify.`;
    }

    let response = `Weather in ${weatherData.displayName}:
- Temperature: ${weatherData.temperatureC}°C`;

    if (weatherData.rainProbabilityPercent !== undefined) {
      response += `\n- Chance of Rain: ${weatherData.rainProbabilityPercent}%`;
    }

    return response;
  }
}

