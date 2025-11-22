import { describe, it, expect, beforeEach, jest } from '@jest/globals';
import { WeatherAgent, PlaceNotFoundError } from '../../src/agents/weatherAgent.js';
import { GeocodingService } from '../../src/services/geocodingService.js';
import axios from 'axios';

jest.mock('../../src/services/geocodingService.js');
jest.mock('axios');
const mockedAxios = axios as jest.Mocked<typeof axios>;
const mockedGeocodingService = GeocodingService as jest.MockedClass<typeof GeocodingService>;

describe('WeatherAgent', () => {
  let weatherAgent: WeatherAgent;
  let mockGeocodingService: jest.Mocked<GeocodingService>;

  beforeEach(() => {
    mockGeocodingService = {
      geocodePlace: jest.fn(),
    } as any;
    mockedGeocodingService.mockImplementation(() => mockGeocodingService as any);
    weatherAgent = new WeatherAgent();
    jest.clearAllMocks();
  });

  describe('getWeatherForPlace', () => {
    it('should return correct structure with temperature for valid city', async () => {
      // Mock geocoding
      mockGeocodingService.geocodePlace.mockResolvedValue({
        lat: 12.9716,
        lon: 77.5946,
        displayName: 'Bangalore, Karnataka, India',
      });

      // Mock Open-Meteo response
      const mockWeatherResponse = {
        data: {
          current_weather: {
            temperature: 28.5,
          },
          hourly: {
            precipitation_probability: [15, 20, 25],
          },
        },
      };

      mockedAxios.get = jest.fn().mockResolvedValue(mockWeatherResponse);

      const result = await weatherAgent.getWeatherForPlace('Bangalore');

      expect(result).toEqual({
        temperatureC: 29, // rounded
        rainProbabilityPercent: 15,
      });
      expect(mockGeocodingService.geocodePlace).toHaveBeenCalledWith('Bangalore');
    });

    it('should throw PlaceNotFoundError for invalid city', async () => {
      mockGeocodingService.geocodePlace.mockResolvedValue(null);

      await expect(weatherAgent.getWeatherForPlace('NonExistentCity')).rejects.toThrow(
        PlaceNotFoundError
      );
      await expect(weatherAgent.getWeatherForPlace('NonExistentCity')).rejects.toThrow(
        'Place "NonExistentCity" was not found'
      );
    });

    it('should handle API timeout errors', async () => {
      mockGeocodingService.geocodePlace.mockResolvedValue({
        lat: 12.9716,
        lon: 77.5946,
        displayName: 'Bangalore',
      });

      const error = {
        isAxiosError: true,
        code: 'ETIMEDOUT',
        message: 'Request timed out',
      };
      mockedAxios.get = jest.fn().mockRejectedValue(error);
      mockedAxios.isAxiosError = jest.fn().mockReturnValue(true);

      await expect(weatherAgent.getWeatherForPlace('Bangalore')).rejects.toThrow();
    });

    it('should handle missing precipitation probability', async () => {
      mockGeocodingService.geocodePlace.mockResolvedValue({
        lat: 12.9716,
        lon: 77.5946,
        displayName: 'Bangalore',
      });

      const mockWeatherResponse = {
        data: {
          current_weather: {
            temperature: 28.5,
          },
          hourly: {},
        },
      };

      mockedAxios.get = jest.fn().mockResolvedValue(mockWeatherResponse);

      const result = await weatherAgent.getWeatherForPlace('Bangalore');

      expect(result).toEqual({
        temperatureC: 29,
        rainProbabilityPercent: undefined,
      });
    });
  });
});

