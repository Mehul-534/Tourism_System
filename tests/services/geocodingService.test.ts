import { describe, it, expect, beforeEach, jest } from '@jest/globals';
import { GeocodingService } from '../../src/services/geocodingService.js';
import axios from 'axios';

jest.mock('axios');
const mockedAxios = axios as jest.Mocked<typeof axios>;

describe('GeocodingService', () => {
  let geocodingService: GeocodingService;

  beforeEach(() => {
    geocodingService = new GeocodingService();
    jest.clearAllMocks();
  });

  describe('geocodePlace', () => {
    it('should geocode a valid city (e.g., "Bangalore") and return coordinates', async () => {
      const mockResponse = {
        data: [
          {
            lat: '12.9716',
            lon: '77.5946',
            display_name: 'Bangalore, Karnataka, India',
          },
        ],
      };

      mockedAxios.get = jest.fn().mockResolvedValue(mockResponse);

      const result = await geocodingService.geocodePlace('Bangalore');

      expect(result).not.toBeNull();
      expect(result?.lat).toBe(12.9716);
      expect(result?.lon).toBe(77.5946);
      expect(result?.displayName).toBe('Bangalore, Karnataka, India');
      expect(mockedAxios.get).toHaveBeenCalledWith(
        'https://nominatim.openstreetmap.org/search',
        expect.objectContaining({
          params: {
            q: 'Bangalore',
            format: 'json',
            limit: 1,
          },
        })
      );
    });

    it('should return null for invalid/gibberish city', async () => {
      const mockResponse = {
        data: [],
      };

      mockedAxios.get = jest.fn().mockResolvedValue(mockResponse);

      const result = await geocodingService.geocodePlace('NonExistentCity12345');

      expect(result).toBeNull();
    });

    it('should return null for 404 response', async () => {
      const error = {
        isAxiosError: true,
        response: { status: 404 },
        message: 'Not found',
      };
      mockedAxios.get = jest.fn().mockRejectedValue(error);
      mockedAxios.isAxiosError = jest.fn().mockReturnValue(true);

      const result = await geocodingService.geocodePlace('InvalidPlace');

      expect(result).toBeNull();
    });

    it('should handle timeout errors', async () => {
      const error = {
        isAxiosError: true,
        code: 'ETIMEDOUT',
        message: 'Request timed out',
      };
      mockedAxios.get = jest.fn().mockRejectedValue(error);
      mockedAxios.isAxiosError = jest.fn().mockReturnValue(true);

      await expect(geocodingService.geocodePlace('Bangalore')).rejects.toThrow();
    });
  });

  describe('validateLocation', () => {
    it('should return true for valid location', async () => {
      const mockResponse = {
        data: [
          {
            lat: '12.9716',
            lon: '77.5946',
            display_name: 'Bangalore, Karnataka, India',
          },
        ],
      };

      mockedAxios.get = jest.fn().mockResolvedValue(mockResponse);

      const isValid = await geocodingService.validateLocation('Bangalore');

      expect(isValid).toBe(true);
    });

    it('should return false for invalid location', async () => {
      const mockResponse = {
        data: [],
      };

      mockedAxios.get = jest.fn().mockResolvedValue(mockResponse);

      const isValid = await geocodingService.validateLocation('NonExistentCity');

      expect(isValid).toBe(false);
    });
  });
});

