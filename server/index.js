require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const path = require('path');

const quizzesRouter = require('./routes/quizzes');
const gamesRouter = require('./routes/games');
const { registerSocketHandlers } = require('./socket');

const app = express();
const httpServer = http.createServer(app);

const clientOrigin = process.env.CLIENT_ORIGIN || 'http://localhost:5173';
const clientDist = path.join(__dirname, '../client/dist');
const serveStatic = require('fs').existsSync(clientDist);

// When serving the built client, allow any origin (same origin requests)
const io = new Server(httpServer, {
  cors: serveStatic ? false : { origin: clientOrigin, methods: ['GET', 'POST'] },
});

if (!serveStatic) {
  app.use(cors({ origin: clientOrigin, credentials: true }));
}
app.use(express.json());

// Serve uploaded images
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// API routes
app.use('/api/quizzes', quizzesRouter);
app.use('/api/games', gamesRouter);

// Register socket handlers
registerSocketHandlers(io);

// Serve built React app (production)
if (serveStatic) {
  app.use(express.static(clientDist));
  app.get('*', (req, res) => res.sendFile(path.join(clientDist, 'index.html')));
}

const PORT = process.env.PORT || 3001;
httpServer.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  if (serveStatic) console.log('Serving built client from', clientDist);
});
