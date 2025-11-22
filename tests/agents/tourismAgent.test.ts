import { describe, it, expect, beforeEach, jest } from '@jest/globals';
import { TourismAgent } from '../../src/agents/tourismAgent.js';
import { WeatherAgent } from '../../src/agents/weatherAgent.js';
import { PlacesAgent } from '../../src/agents/placesAgent.js';
import { GeocodingService } from '../../src/services/geocodingService.js';
import { PlaceNotFoundError } from '../../src/errors/placeNotFoundError.js';

jest.mock('../../src/agents/weatherAgent.js');
jest.mock('../../src/agents/placesAgent.js');
jest.mock('../../src/services/geocodingService.js');

const mockedWeatherAgent = WeatherAgent as jest.MockedClass<typeof WeatherAgent>;
const mockedPlacesAgent = PlacesAgent as jest.MockedClass<typeof PlacesAgent>;
const mockedGeocodingService = GeocodingService as jest.MockedClass<typeof GeocodingService>;

describe('TourismAgent', () => {
  let tourismAgent: TourismAgent;
  let mockWeatherAgent: jest.Mocked<WeatherAgent>;
  let mockPlacesAgent: jest.Mocked<PlacesAgent>;
  let mockGeocodingService: jest.Mocked<GeocodingService>;

  beforeEach(() => {
    mockWeatherAgent = {
      getWeatherForPlace: jest.fn(),
    } as any;
    mockPlacesAgent = {
      getTouristAttractions: jest.fn(),
    } as any;
    mockGeocodingService = {
      geocodePlace: jest.fn(),
    } as any;

    mockedWeatherAgent.mockImplementation(() => mockWeatherAgent as any);
    mockedPlacesAgent.mockImplementation(() => mockPlacesAgent as any);
    mockedGeocodingService.mockImplementation(() => mockGeocodingService as any);

    tourismAgent = new TourismAgent();
    jest.clearAllMocks();
  });

  describe('handleTourismQuery', () => {
    it('should handle only weather intent', async () => {
      mockGeocodingService.geocodePlace.mockResolvedValue({
        lat: 12.9716,
        lon: 77.5946,
        displayName: 'Bangalore, Karnataka, India',
      });

      mockWeatherAgent.getWeatherForPlace.mockResolvedValue({
        temperatureC: 28,
        rainProbabilityPercent: 15,
      });

      const result = await tourismAgent.handleTourismQuery(
        "I'm going to go to Bangalore, what is the temperature there."
      );

      expect(result.placeExists).toBe(true);
      expect(result.placeName).toBe('Bangalore');
      expect(result.weather).toEqual({
        temperatureC: 28,
        rainProbabilityPercent: 15,
      });
      expect(result.places).toBeUndefined();
      expect(result.reply).toContain('temperature');
      expect(result.reply).toContain('28°C');
      expect(result.reply).toContain('15%');
    });

    it('should handle only places intent', async () => {
      mockGeocodingService.geocodePlace.mockResolvedValue({
        lat: 12.9716,
        lon: 77.5946,
        displayName: 'Bangalore, Karnataka, India',
      });

      mockPlacesAgent.getTouristAttractions.mockResolvedValue([
        { name: 'Lalbagh Botanical Garden', type: 'park' },
        { name: 'Bangalore Palace', type: 'attraction' },
      ]);

      const result = await tourismAgent.handleTourismQuery(
        "I'm going to go to Bangalore, let's plan my trip."
      );

      expect(result.placeExists).toBe(true);
      expect(result.placeName).toBe('Bangalore');
      expect(result.weather).toBeUndefined();
      expect(result.places).toHaveLength(2);
      expect(result.reply).toContain('places you can visit');
      expect(result.reply).toContain('Lalbagh Botanical Garden');
    });

    it('should handle both intents', async () => {
      mockGeocodingService.geocodePlace.mockResolvedValue({
        lat: 12.9716,
        lon: 77.5946,
        displayName: 'Bangalore, Karnataka, India',
      });

      mockWeatherAgent.getWeatherForPlace.mockResolvedValue({
        temperatureC: 28,
        rainProbabilityPercent: 15,
      });

      mockPlacesAgent.getTouristAttractions.mockResolvedValue([
        { name: 'Lalbagh Botanical Garden', type: 'park' },
      ]);

      const result = await tourismAgent.handleTourismQuery(
        "I'm going to go to Bangalore, what is the temperature there? And what are the places I can visit?"
      );

      expect(result.placeExists).toBe(true);
      expect(result.placeName).toBe('Bangalore');
      expect(result.weather).toBeDefined();
      expect(result.places).toBeDefined();
      expect(result.reply).toContain('temperature');
      expect(result.reply).toContain('places you can visit');
    });

    it('should handle non-existent place scenario', async () => {
      mockGeocodingService.geocodePlace.mockResolvedValue(null);

      const result = await tourismAgent.handleTourismQuery(
        "I'm going to go to NonExistentCity12345, what is the temperature there?"
      );

      expect(result.placeExists).toBe(false);
      expect(result.placeName).toBe('NonExistentCity12345');
      expect(result.weather).toBeUndefined();
      expect(result.places).toBeUndefined();
      expect(result.reply).toContain("I don't know if this place exists");
      expect(mockWeatherAgent.getWeatherForPlace).not.toHaveBeenCalled();
      expect(mockPlacesAgent.getTouristAttractions).not.toHaveBeenCalled();
    });

    it('should handle place not found when geocoding fails but agent is called', async () => {
      mockGeocodingService.geocodePlace.mockResolvedValue({
        lat: 12.9716,
        lon: 77.5946,
        displayName: 'Bangalore',
      });

      mockWeatherAgent.getWeatherForPlace.mockRejectedValue(
        new PlaceNotFoundError('Bangalore')
      );

      const result = await tourismAgent.handleTourismQuery(
        "I'm going to go to Bangalore, what is the temperature there?"
      );

      expect(result.placeExists).toBe(false);
      expect(result.reply).toContain("I don't know if this place exists");
    });

    it('should handle missing location in message', async () => {
      const result = await tourismAgent.handleTourismQuery('What is the weather?');

      expect(result.placeExists).toBe(false);
      expect(result.placeName).toBeUndefined();
      expect(result.reply).toContain("I couldn't identify a location");
    });
  });
});

