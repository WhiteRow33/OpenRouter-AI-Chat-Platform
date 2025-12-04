import { Router, Request, Response } from 'express';
import { historyService } from '../services/historyService';
import { HistoryResponse } from '../types';

const router = Router();

/**
 * GET /api/history
 * Get all chat sessions
 */
router.get('/', (_req: Request, res: Response) => {
  try {
    const sessions = historyService.getAllSessions();
    
    const response: HistoryResponse = {
      sessions,
    };

    return res.json(response);
  } catch (error) {
    console.error('History error:', error);
    return res.status(500).json({
      error: error instanceof Error ? error.message : 'Internal server error',
    });
  }
});

/**
 * GET /api/history/:sessionId
 * Get a specific chat session
 */
router.get('/:sessionId', (req: Request, res: Response) => {
  try {
    const { sessionId } = req.params;
    const session = historyService.getSession(sessionId);

    if (!session) {
      return res.status(404).json({
        error: 'Session not found',
      });
    }

    return res.json(session);
  } catch (error) {
    console.error('History error:', error);
    return res.status(500).json({
      error: error instanceof Error ? error.message : 'Internal server error',
    });
  }
});

/**
 * DELETE /api/history/:sessionId
 * Delete a specific chat session
 */
router.delete('/:sessionId', (req: Request, res: Response) => {
  try {
    const { sessionId } = req.params;
    const deleted = historyService.deleteSession(sessionId);

    if (!deleted) {
      return res.status(404).json({
        error: 'Session not found',
      });
    }

    return res.json({ success: true });
  } catch (error) {
    console.error('History error:', error);
    return res.status(500).json({
      error: error instanceof Error ? error.message : 'Internal server error',
    });
  }
});

/**
 * DELETE /api/history
 * Clear all chat sessions
 */
router.delete('/', (_req: Request, res: Response) => {
  try {
    historyService.clearAll();
    return res.json({ success: true });
  } catch (error) {
    console.error('History error:', error);
    return res.status(500).json({
      error: error instanceof Error ? error.message : 'Internal server error',
    });
  }
});

export default router;
