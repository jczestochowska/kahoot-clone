const { v4: uuidv4 } = require('uuid');

const sessions = new Map();

const ADJECTIVES = ['Swift', 'Brave', 'Clever', 'Sneaky', 'Mighty', 'Funky', 'Zesty', 'Wild', 'Bouncy', 'Cosmic'];
const NOUNS = ['Tiger', 'Panda', 'Falcon', 'Shark', 'Penguin', 'Otter', 'Gecko', 'Fox', 'Koala', 'Llama'];

function randomUsername() {
  const adj = ADJECTIVES[Math.floor(Math.random() * ADJECTIVES.length)];
  const noun = NOUNS[Math.floor(Math.random() * NOUNS.length)];
  return `${adj}${noun}${Math.floor(Math.random() * 100)}`;
}

function generateSessionId() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let id = '';
  for (let i = 0; i < 6; i++) id += chars[Math.floor(Math.random() * chars.length)];
  return id;
}

function createSession(quiz) {
  let sessionId;
  do { sessionId = generateSessionId(); } while (sessions.has(sessionId));
  sessions.set(sessionId, {
    sessionId, quizId: quiz.id, quiz,
    phase: 'LOBBY', questionIndex: -1,
    questionStartTime: null, questionTimer: null, tickInterval: null,
    secondsRemaining: 0, hostSocketId: null, io: null,
    players: new Map(),
  });
  return sessionId;
}

function getSession(sessionId) { return sessions.get(sessionId) || null; }

function deleteSession(sessionId) {
  const session = sessions.get(sessionId);
  if (session) { clearTimeout(session.questionTimer); clearInterval(session.tickInterval); sessions.delete(sessionId); }
}

function addPlayer(sessionId, { socketId, username }) {
  const session = sessions.get(sessionId);
  if (!session) return null;
  let finalUsername = username && username.trim() ? username.trim() : randomUsername();
  const existing = new Set([...session.players.values()].map(p => p.username));
  if (existing.has(finalUsername)) finalUsername = `${finalUsername}${Math.floor(Math.random() * 100)}`;
  const playerId = uuidv4();
  session.players.set(playerId, { playerId, username: finalUsername, socketId, score: 0, connected: true, answers: new Map() });
  return { playerId, username: finalUsername };
}

function reconnectPlayer(sessionId, playerId, socketId) {
  const session = sessions.get(sessionId);
  if (!session) return false;
  const player = session.players.get(playerId);
  if (!player) return false;
  player.socketId = socketId; player.connected = true;
  return true;
}

function disconnectPlayer(sessionId, playerId) {
  const session = sessions.get(sessionId);
  if (!session) return;
  const player = session.players.get(playerId);
  if (player) player.connected = false;
}

function recordAnswer(sessionId, playerId, optionIds, answeredAt) {
  const session = sessions.get(sessionId);
  if (!session || session.phase !== 'IN_QUESTION') return null;
  const player = session.players.get(playerId);
  if (!player || player.answers.has(session.questionIndex)) return null;

  const ids = Array.isArray(optionIds) ? optionIds : [optionIds];
  const question = session.quiz.questions[session.questionIndex];
  const correctIds = question.options.filter(o => o.is_correct).map(o => o.id);
  // Correct = selected at least one AND every selected option is correct
  const correct = ids.length > 0 && ids.every(id => correctIds.includes(id));

  let pointsEarned = 0;
  if (correct) {
    const elapsed = Math.min((answeredAt - session.questionStartTime) / 1000, question.time_limit);
    const speedFactor = 1 - (elapsed / question.time_limit) * 0.5;
    pointsEarned = Math.round(question.points * speedFactor);
  }
  player.answers.set(session.questionIndex, { optionIds: ids, answeredAt, correct, pointsEarned });
  player.score += pointsEarned;
  return { correct, pointsEarned };
}

function startQuestion(sessionId) {
  const session = sessions.get(sessionId);
  if (!session) return;
  const nextIndex = session.questionIndex + 1;
  if (nextIndex >= session.quiz.questions.length) return;

  session.questionIndex = nextIndex;
  session.phase = 'IN_QUESTION';
  session.questionStartTime = Date.now();
  const question = session.quiz.questions[nextIndex];
  session.secondsRemaining = question.time_limit;

  session.tickInterval = setInterval(() => {
    session.secondsRemaining--;
    session.io.to(sessionId).emit('question:tick', { questionIndex: nextIndex, secondsRemaining: session.secondsRemaining });
  }, 1000);

  session.questionTimer = setTimeout(() => endQuestion(sessionId), question.time_limit * 1000);

  const safeOptions = question.options.map(({ id, body, image, position }) => ({ id, body, image, position }));
  session.io.to(sessionId).emit('question:start', {
    questionIndex: nextIndex,
    totalQuestions: session.quiz.questions.length,
    question: { id: question.id, body: question.body, image: question.image, timeLimit: question.time_limit },
    options: safeOptions,
  });
}

function endQuestion(sessionId) {
  const session = sessions.get(sessionId);
  if (!session || session.phase !== 'IN_QUESTION') return;

  clearTimeout(session.questionTimer); clearInterval(session.tickInterval);
  session.questionTimer = null; session.tickInterval = null;
  session.phase = 'QUESTION_END';

  const qi = session.questionIndex;
  const question = session.quiz.questions[qi];
  const correctOptionIds = question.options.filter(o => o.is_correct).map(o => o.id);

  const answerBreakdown = question.options.map(o => ({
    optionId: o.id,
    count: [...session.players.values()].filter(p => {
      const a = p.answers.get(qi);
      return a && a.optionIds.includes(o.id);
    }).length,
  }));

  const results = [...session.players.values()]
    .map(p => { const a = p.answers.get(qi); return { playerId: p.playerId, username: p.username, correct: a ? a.correct : false, pointsEarned: a ? a.pointsEarned : 0, totalScore: p.score }; })
    .sort((a, b) => b.totalScore - a.totalScore);

  session.io.to(sessionId).emit('question:end', { questionIndex: qi, correctOptionIds, answerBreakdown, results });
  // No auto-transition: host must call host:next to show leaderboard
}

function showLeaderboard(sessionId) {
  const session = sessions.get(sessionId);
  if (!session || session.phase !== 'QUESTION_END') return;

  const qi = session.questionIndex;
  const previousScores = new Map();
  [...session.players.values()].forEach(p => {
    const a = p.answers.get(qi);
    previousScores.set(p.playerId, p.score - (a ? a.pointsEarned : 0));
  });

  const leaderboard = [...session.players.values()]
    .sort((a, b) => b.score - a.score)
    .map((p, i) => ({ rank: i + 1, playerId: p.playerId, username: p.username, score: p.score, delta: p.score - (previousScores.get(p.playerId) || 0) }));

  session.phase = 'LEADERBOARD';
  session.io.to(sessionId).emit('leaderboard:show', { questionIndex: qi, leaderboard });
}

function checkAllAnswered(sessionId) {
  const session = sessions.get(sessionId);
  if (!session || session.phase !== 'IN_QUESTION') return;
  const total = session.players.size;
  if (total === 0) return;
  const answered = [...session.players.values()].filter(p => p.answers.has(session.questionIndex)).length;
  if (answered === total) endQuestion(sessionId);
}

function advanceGame(sessionId) {
  const session = sessions.get(sessionId);
  if (!session || session.phase !== 'LEADERBOARD') return;
  const nextIndex = session.questionIndex + 1;
  if (nextIndex < session.quiz.questions.length) {
    startQuestion(sessionId);
  } else {
    session.phase = 'ENDED';
    const finalLeaderboard = [...session.players.values()]
      .sort((a, b) => b.score - a.score)
      .map((p, i) => ({ rank: i + 1, playerId: p.playerId, username: p.username, score: p.score }));
    session.io.to(sessionId).emit('game:end', { sessionId, finalLeaderboard });
    setTimeout(() => deleteSession(sessionId), 10 * 60 * 1000);
  }
}

function getStateSnapshot(sessionId, playerId) {
  const session = sessions.get(sessionId);
  if (!session) return null;
  const player = session.players.get(playerId);
  const qi = session.questionIndex;
  const question = qi >= 0 ? session.quiz.questions[qi] : null;

  const snapshot = {
    phase: session.phase, questionIndex: qi,
    secondsRemaining: session.phase === 'IN_QUESTION' ? session.secondsRemaining : null,
    playerScore: player ? player.score : 0,
    hasAnsweredCurrentQuestion: player && qi >= 0 ? player.answers.has(qi) : false,
    totalQuestions: session.quiz.questions.length,
  };

  if (question && session.phase === 'IN_QUESTION') {
    const safeOptions = question.options.map(({ id, body, image, position }) => ({ id, body, image, position }));
    snapshot.currentQuestion = {
      questionIndex: qi, totalQuestions: session.quiz.questions.length,
      question: { id: question.id, body: question.body, image: question.image, timeLimit: question.time_limit },
      options: safeOptions,
    };
  }

  if (session.phase === 'LEADERBOARD' || session.phase === 'QUESTION_END') {
    snapshot.leaderboard = [...session.players.values()]
      .sort((a, b) => b.score - a.score)
      .map((p, i) => ({ rank: i + 1, playerId: p.playerId, username: p.username, score: p.score, delta: 0 }));
  }

  return snapshot;
}

module.exports = {
  createSession, getSession, deleteSession,
  addPlayer, reconnectPlayer, disconnectPlayer,
  recordAnswer, startQuestion, endQuestion, showLeaderboard,
  checkAllAnswered, advanceGame, getStateSnapshot, randomUsername,
};
