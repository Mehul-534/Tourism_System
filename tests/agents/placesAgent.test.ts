import { describe, it, expect, beforeEach, jest } from '@jest/globals';
import { PlacesAgent, PlaceNotFoundError } from '../../src/agents/placesAgent.js';
import { GeocodingService } from '../../src/services/geocodingService.js';
import axios from 'axios';

jest.mock('../../src/services/geocodingService.js');
jest.mock('axios');
const mockedAxios = axios as jest.Mocked<typeof axios>;
const mockedGeocodingService = GeocodingService as jest.MockedClass<typeof GeocodingService>;

describe('PlacesAgent', () => {
  let placesAgent: PlacesAgent;
  let mockGeocodingService: jest.Mocked<GeocodingService>;

  beforeEach(() => {
    mockGeocodingService = {
      geocodePlace: jest.fn(),
    } as any;
    mockedGeocodingService.mockImplementation(() => mockGeocodingService as any);
    placesAgent = new PlacesAgent();
    jest.clearAllMocks();
  });

  describe('getTouristAttractions', () => {
    it('should return up to 5 attractions for valid city', async () => {
      // Mock geocoding
      mockGeocodingService.geocodePlace.mockResolvedValue({
        lat: 12.9716,
        lon: 77.5946,
        displayName: 'Bangalore, Karnataka, India',
      });

      // Mock Overpass response
      const mockOverpassResponse = {
        data: {
          elements: [
            {
              tags: {
                name: 'Lalbagh Botanical Garden',
                leisure: 'park',
              },
            },
            {
              tags: {
                name: 'Bangalore Palace',
                tourism: 'attraction',
              },
            },
            {
              tags: {
                name: 'Cubbon Park',
                amenity: 'park',
              },
            },
            {
              tags: {
                name: 'Tipu Sultan\'s Summer Palace',
                tourism: 'museum',
              },
            },
            {
              tags: {
                name: 'Vidhana Soudha',
                tourism: 'monument',
              },
            },
          ],
        },
      };

      mockedAxios.post = jest.fn().mockResolvedValue(mockOverpassResponse);

      const result = await placesAgent.getTouristAttractions('Bangalore');

      expect(result).toHaveLength(5);
      expect(result[0]).toEqual({
        name: 'Lalbagh Botanical Garden',
        type: 'park',
      });
      expect(result[1]).toEqual({
        name: 'Bangalore Palace',
        type: 'attraction',
      });
      expect(mockGeocodingService.geocodePlace).toHaveBeenCalledWith('Bangalore');
    });

    it('should throw PlaceNotFoundError for invalid city', async () => {
      mockGeocodingService.geocodePlace.mockResolvedValue(null);

      await expect(placesAgent.getTouristAttractions('NonExistentCity')).rejects.toThrow(
        PlaceNotFoundError
      );
      await expect(placesAgent.getTouristAttractions('NonExistentCity')).rejects.toThrow(
        'Place "NonExistentCity" was not found'
      );
    });

    it('should return empty array when no attractions found', async () => {
      mockGeocodingService.geocodePlace.mockResolvedValue({
        lat: 12.9716,
        lon: 77.5946,
        displayName: 'Bangalore',
      });

      const mockOverpassResponse = {
        data: {
          elements: [],
        },
      };

      mockedAxios.post = jest.fn().mockResolvedValue(mockOverpassResponse);

      const result = await placesAgent.getTouristAttractions('Bangalore');

      expect(result).toEqual([]);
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
      mockedAxios.post = jest.fn().mockRejectedValue(error);
      mockedAxios.isAxiosError = jest.fn().mockReturnValue(true);

      await expect(placesAgent.getTouristAttractions('Bangalore')).rejects.toThrow();
    });

    it('should limit results to 5 attractions', async () => {
      mockGeocodingService.geocodePlace.mockResolvedValue({
        lat: 12.9716,
        lon: 77.5946,
        displayName: 'Bangalore',
      });

      // Create 10 attractions
      const elements = Array.from({ length: 10 }, (_, i) => ({
        tags: {
          name: `Attraction ${i + 1}`,
          tourism: 'attraction',
        },
      }));

      const mockOverpassResponse = {
        data: {
          elements,
        },
      };

      mockedAxios.post = jest.fn().mockResolvedValue(mockOverpassResponse);

      const result = await placesAgent.getTouristAttractions('Bangalore');

      expect(result).toHaveLength(5);
    });
  });
});

