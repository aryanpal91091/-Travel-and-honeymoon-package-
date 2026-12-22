import { z } from 'zod';
import { ChatHistory } from '../models/ChatHistory.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { generateAssistantReply } from '../services/aiAssistantService.js';

export const chatWithAssistant = asyncHandler(async (req, res) => {
  const { message, sessionId } = z
    .object({
      message: z.string().trim().min(1, 'Please enter a message').max(800),
      sessionId: z.string().trim().min(4).max(100),
    })
    .parse(req.body);

  let chatDoc = await ChatHistory.findOne({
    sessionId,
    ...(req.user ? { $or: [{ user: req.user._id }, { user: null }] } : { user: null }),
  });

  if (!chatDoc) {
    chatDoc = new ChatHistory({
      sessionId,
      user: req.user?._id || null,
      messages: [],
    });
  } else if (req.user && !chatDoc.user) {
    chatDoc.user = req.user._id;
  }

  const reply = await generateAssistantReply({
    message,
    history: chatDoc.messages,
    user: req.user,
  });

  chatDoc.messages.push(
    { role: 'user', content: message, provider: 'user' },
    { role: 'assistant', content: reply.content, links: reply.links, provider: reply.provider }
  );

  // Keep last 50 messages per session
  if (chatDoc.messages.length > 50) {
    chatDoc.messages = chatDoc.messages.slice(-50);
  }
  await chatDoc.save();

  res.json({
    success: true,
    reply: {
      role: 'assistant',
      content: reply.content,
      links: reply.links,
      provider: reply.provider,
    },
    messages: chatDoc.messages,
  });
});

export const getChatHistory = asyncHandler(async (req, res) => {
  const { sessionId } = req.params;
  const chatDoc = await ChatHistory.findOne({
    sessionId,
    ...(req.user ? { $or: [{ user: req.user._id }, { user: null }] } : { user: null }),
  }).lean();

  res.json({
    success: true,
    messages: chatDoc?.messages || [],
  });
});

export const clearChatHistory = asyncHandler(async (req, res) => {
  const { sessionId } = req.params;
  await ChatHistory.deleteOne({
    sessionId,
    ...(req.user ? { $or: [{ user: req.user._id }, { user: null }] } : { user: null }),
  });

  res.json({
    success: true,
    message: 'Chat history cleared',
  });
});
