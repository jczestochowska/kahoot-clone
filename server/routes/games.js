const express = require('express');
const router = express.Router();
const qrcode = require('qrcode');
const { getFullQuiz } = require('../db');
const { createSession, getSession } = require('../gameState');

router.post('/', async (req, res) => {
  const { quizId } = req.body;
  if (!quizId) return res.status(400).json({ error: 'quizId is required' });

  const quiz = getFullQuiz(Number(quizId));
  if (!quiz) return res.status(404).json({ error: 'Quiz not found' });
  if (!quiz.questions.length) return res.status(400).json({ error: 'Quiz has no questions' });

  const sessionId = createSession(quiz);
  const clientOrigin = process.env.CLIENT_ORIGIN || 'http://localhost:5173';
  const joinUrl = `${clientOrigin}/join/${sessionId}`;
  const qrCodeDataUrl = await qrcode.toDataURL(joinUrl, { width: 256, margin: 2 });

  res.status(201).json({ sessionId, joinUrl, qrCodeDataUrl });
});

router.get('/:sessionId', (req, res) => {
  const session = getSession(req.params.sessionId);
  if (!session) return res.status(404).json({ error: 'Session not found' });
  res.json({ sessionId: session.sessionId, phase: session.phase, playerCount: session.players.size });
});

module.exports = router;
