import { Router, Request, Response } from 'express';
import { TourismAgent } from '../agents/tourismAgent.js';
import { z } from 'zod';

const router = Router();
const tourismAgent = new TourismAgent();

// Request validation schema
const tourismRequestSchema = z.object({
  message: z.string().min(1, 'Message cannot be empty'),
});

/**
 * POST /api/tourism/query
 * Main endpoint for tourism queries
 */
router.post('/query', async (req: Request, res: Response): Promise<void> => {
  try {
    // Validate request body - check message is a non-empty string
    const validationResult = tourismRequestSchema.safeParse(req.body);
    if (!validationResult.success) {
      res.status(400).json({
        error: 'Invalid request',
        details: validationResult.error.errors,
      });
      return;
    }

    const { message } = validationResult.data;

    // Call handleTourismQuery and return the TourismResponse structure
    const response = await tourismAgent.handleTourismQuery(message);

    res.json(response);
  } catch (error) {
    console.error('Error processing tourism query:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: error instanceof Error ? error.message : 'Unknown error occurred',
    });
  }
});

export default router;

