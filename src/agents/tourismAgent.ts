import { WeatherAgent, PlaceNotFoundError } from './weatherAgent.js';
import { PlacesAgent } from './placesAgent.js';
import { GeocodingService } from '../services/geocodingService.js';

export interface TourismResponse {
  reply: string; // human-friendly natural language
  placeName?: string;
  placeExists: boolean;
  weather?: {
    temperatureC: number;
    rainProbabilityPercent?: number;
  };
  places?: Array<{ name: string; type?: string }>;
}

export class TourismAgent {
  private weatherAgent: WeatherAgent;
  private placesAgent: PlacesAgent;
  private geocodingService: GeocodingService;

  constructor() {
    this.weatherAgent = new WeatherAgent();
    this.placesAgent = new PlacesAgent();
    this.geocodingService = new GeocodingService();
  }

  /**
   * Analyzes user message and determines which agents to call
   * Uses keyword matching to identify intent
   */
  private determineIntent(userMessage: string): {
    needsWeather: boolean;
    needsPlaces: boolean;
  } {
    const lowerMessage = userMessage.toLowerCase();

    // Weather-related keywords: temperature, hot, cold, rain, etc.
    const weatherKeywords = [
      'temperature',
      'hot',
      'cold',
      'rain',
      'weather',
      'climate',
      'sunny',
      'forecast',
      'humidity',
      'wind',
    ];

    // Places/attractions-related keywords: places, sightseeing, attractions, visit, where can I go
    const placesKeywords = [
      'places',
      'sightseeing',
      'attractions',
      'visit',
      'where can i go',
      'where to go',
      'tourist',
      'landmarks',
      'things to do',
      'must see',
      'points of interest',
      'plan',
      'trip',
      'plan my trip',
    ];

    const needsWeather = weatherKeywords.some((keyword) => lowerMessage.includes(keyword));
    const needsPlaces = placesKeywords.some((keyword) => lowerMessage.includes(keyword));

    return { needsWeather, needsPlaces };
  }

  /**
   * Extracts location from user message
   * Handles patterns like "going to go to [Location]", "in [Location]", "there", etc.
   */
  private extractLocation(userMessage: string): string | null {
    // Pattern: "going to go to [Location]" or "going to [Location]"
    const goingToPattern = /going\s+to\s+(?:go\s+to\s+)?([A-Z][a-zA-Z\s]+?)(?:\s|$|,|\.|\?)/i;
    let match = userMessage.match(goingToPattern);
    if (match && match[1]) {
      return match[1].trim();
    }

    // Pattern: "in [Location]", "at [Location]", "for [Location]"
    const inPattern = /(?:in|at|for|near)\s+([A-Z][a-zA-Z\s]+?)(?:\s|$|,|\.|\?)/;
    match = userMessage.match(inPattern);
    if (match && match[1]) {
      return match[1].trim();
    }

    // Pattern: "there" - look for location mentioned earlier in the sentence
    // Find capitalized words before "there"
    if (/\bthere\b/i.test(userMessage)) {
      const beforeThere = userMessage.split(/\bthere\b/i)[0];
      const capitalizedWords = beforeThere.match(/\b([A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z]+)*)\b/g);
      if (capitalizedWords && capitalizedWords.length > 0) {
        // Take the last capitalized phrase before "there" (most likely the location)
        return capitalizedWords[capitalizedWords.length - 1].trim();
      }
    }

    // Fallback: Extract capitalized words (simple heuristic)
    const words = userMessage.split(/\s+/);
    const capitalizedWords = words.filter((word) => /^[A-Z][a-z]+/.test(word));

    if (capitalizedWords.length > 0) {
      // Take first 2-3 capitalized words as potential location
      return capitalizedWords.slice(0, 3).join(' ');
    }

    return null;
  }

  /**
   * Main handler for tourism queries
   * Implements the exact interface specified
   */
  async handleTourismQuery(message: string): Promise<TourismResponse> {
    const intent = this.determineIntent(message);
    const placeName = this.extractLocation(message);

    // If no location found, return error response
    if (!placeName) {
      return {
        reply: "I couldn't identify a location in your message. Please specify a city or region.",
        placeExists: false,
      };
    }

    // First, check if the place exists by geocoding
    const geocodeResult = await this.geocodingService.geocodePlace(placeName);

    // If place doesn't exist, return appropriate response
    if (!geocodeResult) {
      return {
        reply: "I don't know if this place exists, so I can't provide weather or attractions for it.",
        placeName,
        placeExists: false,
      };
    }

    // Place exists, proceed with agent calls
    const response: TourismResponse = {
      reply: '',
      placeName,
      placeExists: true,
    };

    const replyParts: string[] = [];

    // Call weather agent if needed
    if (intent.needsWeather) {
      try {
        const weatherResult = await this.weatherAgent.getWeatherForPlace(placeName);
        response.weather = {
          temperatureC: weatherResult.temperatureC,
          rainProbabilityPercent: weatherResult.rainProbabilityPercent,
        };

        let weatherReply = `The temperature in ${placeName} is ${weatherResult.temperatureC}°C`;
        if (weatherResult.rainProbabilityPercent !== undefined) {
          weatherReply += ` with a ${weatherResult.rainProbabilityPercent}% chance of rain`;
        }
        weatherReply += '.';
        replyParts.push(weatherReply);
      } catch (error) {
        if (error instanceof PlaceNotFoundError) {
          // This shouldn't happen since we already checked, but handle it
          return {
            reply: "I don't know if this place exists, so I can't provide weather or attractions for it.",
            placeName,
            placeExists: false,
          };
        }
        replyParts.push(`Unable to fetch weather data: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }
    }

    // Call places agent if needed
    if (intent.needsPlaces) {
      try {
        const placesResult = await this.placesAgent.getTouristAttractions(placeName);
        response.places = placesResult.slice(0, 5); // Limit to 5

        if (placesResult.length === 0) {
          replyParts.push(`I couldn't find any tourist attractions in ${placeName}.`);
        } else {
          let placesReply = `Here are some places you can visit in ${placeName}:\n`;
          placesResult.slice(0, 5).forEach((place, index) => {
            placesReply += `${index + 1}. ${place.name}`;
            if (place.type) {
              placesReply += ` (${place.type})`;
            }
            placesReply += '\n';
          });
          replyParts.push(placesReply.trim());
        }
      } catch (error) {
        if (error instanceof PlaceNotFoundError) {
          // This shouldn't happen since we already checked, but handle it
          return {
            reply: "I don't know if this place exists, so I can't provide weather or attractions for it.",
            placeName,
            placeExists: false,
          };
        }
        replyParts.push(`Unable to fetch tourist attractions: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }
    }

    // Combine reply parts
    response.reply = replyParts.join('\n\n');

    // If no intents were detected, provide a default response
    if (!intent.needsWeather && !intent.needsPlaces) {
      response.reply = `I found information about ${placeName}, but I'm not sure what you'd like to know. Please ask about the weather or places to visit.`;
    }

    return response;
  }

  /**
   * Legacy method for backward compatibility
   * @deprecated Use handleTourismQuery instead
   */
  async processRequest(userMessage: string): Promise<any> {
    return this.handleTourismQuery(userMessage);
  }
}

