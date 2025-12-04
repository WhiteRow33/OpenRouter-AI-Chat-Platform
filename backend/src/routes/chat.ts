import { Router, Request, Response } from 'express';
import { routingService } from '../services/routingService';
import { historyService } from '../services/historyService';
import { ChatRequest, ChatResponse } from '../types';

const router = Router();

/**
 * POST /api/chat
 * Send a chat message and get a response from OpenRouter
 */
router.post('/', async (req: Request, res: Response) => {
  try {
    const { model, messages, sessionId }: ChatRequest = req.body;

    if (!model || !messages || !Array.isArray(messages)) {
      return res.status(400).json({
        error: 'Invalid request: model and messages are required',
      });
    }

    // Get or create session
    const session = historyService.getOrCreateSession(sessionId);

    // Add user messages to history
    for (const msg of messages) {
      if (!session.messages.find(m => m.content === msg.content && m.role === msg.role)) {
        historyService.addMessage(session.sessionId, msg);
      }
    }

    // Get all messages from session for context
    const allMessages = session.messages;

    // Send to OpenRouter
    const response = await routingService.chat(model, allMessages);

    // Add assistant response to history
    const assistantMessage = response.choices[0]?.message;
    if (assistantMessage) {
      historyService.addMessage(session.sessionId, assistantMessage);
    }

    const chatResponse: ChatResponse = {
      id: response.id,
      model: response.model,
      message: assistantMessage || { role: 'assistant', content: '' },
      sessionId: session.sessionId,
    };

    return res.json(chatResponse);
  } catch (error) {
    console.error('Chat error:', error);
    return res.status(500).json({
      error: error instanceof Error ? error.message : 'Internal server error',
    });
  }
});

export default router;
