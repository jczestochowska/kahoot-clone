const { getSession, startQuestion, showLeaderboard, advanceGame } = require('../gameState');

function registerHostHandlers(io, socket) {
  socket.on('host:join', ({ sessionId }, ack) => {
    const session = getSession(sessionId);
    if (!session) return ack && ack({ ok: false, error: 'Session not found' });

    session.hostSocketId = socket.id;
    session.io = io;
    socket.join(sessionId);
    socket.join(`${sessionId}:host`);
    socket.data.sessionId = sessionId;
    socket.data.role = 'host';

    const quizForHost = {
      ...session.quiz,
      questions: session.quiz.questions.map(q => ({
        ...q,
        options: q.options.map(({ id, body, image, position }) => ({ id, body, image, position })),
      })),
    };
    ack && ack({ ok: true, quiz: quizForHost });
  });

  socket.on('host:start', ({ sessionId }) => {
    const session = getSession(sessionId);
    if (!session || session.phase !== 'LOBBY') return;
    if (socket.id !== session.hostSocketId) return;
    session.io = io;
    io.to(sessionId).emit('game:start', { sessionId, totalQuestions: session.quiz.questions.length });
    setTimeout(() => startQuestion(sessionId), 1000);
  });

  // host:next handles two transitions:
  //   QUESTION_END  → emit leaderboard:show  (host reviewed the correct answer reveal)
  //   LEADERBOARD   → start next question or end game
  socket.on('host:next', ({ sessionId }) => {
    const session = getSession(sessionId);
    if (!session) return;
    if (socket.id !== session.hostSocketId) return;
    session.io = io;

    if (session.phase === 'QUESTION_END') {
      showLeaderboard(sessionId);
    } else if (session.phase === 'LEADERBOARD') {
      advanceGame(sessionId);
    }
  });

  socket.on('disconnect', () => {
    // Host socket disconnected — session persists, host can reconnect via host:join
  });
}

module.exports = { registerHostHandlers };
