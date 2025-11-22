import { describe, it, expect, beforeEach, jest } from '@jest/globals';
import request from 'supertest';
import express, { Express } from 'express';
import tourismRoutes from '../../src/routes/tourismRoutes.js';
import { TourismAgent } from '../../src/agents/tourismAgent.js';

jest.mock('../../src/agents/tourismAgent.js');

const mockedTourismAgent = TourismAgent as jest.MockedClass<typeof TourismAgent>;

describe('Express Routes', () => {
  let app: Express;
  let mockTourismAgent: jest.Mocked<TourismAgent>;

  beforeEach(() => {
    app = express();
    app.use(express.json());
    app.use('/api/tourism', tourismRoutes);

    mockTourismAgent = {
      handleTourismQuery: jest.fn(),
    } as any;
    mockedTourismAgent.mockImplementation(() => mockTourismAgent as any);

    jest.clearAllMocks();
  });

  describe('GET /health', () => {
    it('should return { status: "ok" }', async () => {
      const response = await request(app).get('/health');

      expect(response.status).toBe(200);
      expect(response.body).toEqual({ status: 'ok' });
    });
  });

  describe('POST /api/tourism/query', () => {
    it('should return TourismResponse for valid query', async () => {
      const mockResponse = {
        reply: 'The temperature in Bangalore is 28°C with a 15% chance of rain.',
        placeName: 'Bangalore',
        placeExists: true,
        weather: {
          temperatureC: 28,
          rainProbabilityPercent: 15,
        },
      };

      mockTourismAgent.handleTourismQuery.mockResolvedValue(mockResponse);

      const response = await request(app)
        .post('/api/tourism/query')
        .send({ message: "I'm going to go to Bangalore, what is the temperature there?" });

      expect(response.status).toBe(200);
      expect(response.body).toEqual(mockResponse);
      expect(mockTourismAgent.handleTourismQuery).toHaveBeenCalledWith(
        "I'm going to go to Bangalore, what is the temperature there?"
      );
    });

    it('should return 400 for empty message', async () => {
      const response = await request(app).post('/api/tourism/query').send({ message: '' });

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('Invalid request');
    });

    it('should return 400 for missing message field', async () => {
      const response = await request(app).post('/api/tourism/query').send({});

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('Invalid request');
    });

    it('should return 400 for non-string message', async () => {
      const response = await request(app)
        .post('/api/tourism/query')
        .send({ message: 123 });

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('Invalid request');
    });

    it('should handle place not found scenario', async () => {
      const mockResponse = {
        reply: "I don't know if this place exists, so I can't provide weather or attractions for it.",
        placeName: 'NonExistentCity',
        placeExists: false,
      };

      mockTourismAgent.handleTourismQuery.mockResolvedValue(mockResponse);

      const response = await request(app)
        .post('/api/tourism/query')
        .send({ message: "I'm going to go to NonExistentCity, what is the temperature there?" });

      expect(response.status).toBe(200);
      expect(response.body.placeExists).toBe(false);
      expect(response.body.reply).toContain("I don't know if this place exists");
    });

    it('should handle internal server errors', async () => {
      mockTourismAgent.handleTourismQuery.mockRejectedValue(new Error('Internal error'));

      const response = await request(app)
        .post('/api/tourism/query')
        .send({ message: "I'm going to go to Bangalore" });

      expect(response.status).toBe(500);
      expect(response.body.error).toBe('Internal server error');
    });
  });
});

