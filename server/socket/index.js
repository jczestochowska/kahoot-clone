const { registerHostHandlers } = require('./hostHandlers');
const { registerPlayerHandlers } = require('./playerHandlers');

function registerSocketHandlers(io) {
  io.on('connection', (socket) => {
    socket.data = {};
    registerHostHandlers(io, socket);
    registerPlayerHandlers(io, socket);
  });
}

module.exports = { registerSocketHandlers };
