const {
  getSession,
  addPlayer,
  reconnectPlayer,
  disconnectPlayer,
  recordAnswer,
  checkAllAnswered,
  getStateSnapshot,
} = require('../gameState');

function registerPlayerHandlers(io, socket) {
  socket.on('player:join', ({ sessionId, username }, ack) => {
    const session = getSession(sessionId);
    if (!session) return ack && ack({ ok: false, error: 'Session not found' });
    if (session.phase !== 'LOBBY') return ack && ack({ ok: false, error: 'Game already in progress' });

    const result = addPlayer(sessionId, { socketId: socket.id, username });
    if (!result) return ack && ack({ ok: false, error: 'Could not join' });

    socket.join(sessionId);
    socket.data.sessionId = sessionId;
    socket.data.playerId = result.playerId;
    socket.data.role = 'player';

    // Notify host
    io.to(`${sessionId}:host`).emit('player:joined', {
      playerId: result.playerId,
      username: result.username,
      playerCount: session.players.size,
    });

    ack && ack({ ok: true, playerId: result.playerId, username: result.username, sessionStatus: session.phase });
  });

  socket.on('player:answer', ({ sessionId, playerId, optionIds, answeredAt }, ack) => {
    const result = recordAnswer(sessionId, playerId, optionIds, answeredAt || Date.now());
    if (!result) return ack && ack({ ok: false, error: 'Answer not recorded' });

    ack && ack({ ok: true, received: true });

    // Notify host of answer count
    const session = getSession(sessionId);
    if (session) {
      const answeredCount = [...session.players.values()].filter(p =>
        p.answers.has(session.questionIndex)
      ).length;
      io.to(`${sessionId}:host`).emit('answer:count', {
        questionIndex: session.questionIndex,
        answered: answeredCount,
        total: session.players.size,
      });
    }

    // Check if all players have answered
    checkAllAnswered(sessionId);
  });

  socket.on('player:reconnect', ({ sessionId, playerId }, ack) => {
    const session = getSession(sessionId);
    if (!session) return ack && ack({ ok: false, error: 'Session not found' });

    const ok = reconnectPlayer(sessionId, playerId, socket.id);
    if (!ok) return ack && ack({ ok: false, error: 'Player not found' });

    socket.join(sessionId);
    socket.data.sessionId = sessionId;
    socket.data.playerId = playerId;
    socket.data.role = 'player';

    const state = getStateSnapshot(sessionId, playerId);
    ack && ack({ ok: true, state });
  });

  socket.on('disconnect', () => {
    const { sessionId, playerId, role } = socket.data;
    if (role !== 'player' || !sessionId || !playerId) return;

    disconnectPlayer(sessionId, playerId);

    const session = getSession(sessionId);
    if (session) {
      const player = session.players.get(playerId);
      io.to(`${sessionId}:host`).emit('player:left', {
        playerId,
        username: player ? player.username : 'Unknown',
        playerCount: [...session.players.values()].filter(p => p.connected).length,
      });
    }
  });
}

module.exports = { registerPlayerHandlers };
