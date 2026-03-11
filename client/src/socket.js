import { io } from 'socket.io-client';

// Connect to the same origin (proxied via Vite in dev, same server in prod)
const socket = io('/', {
  autoConnect: true,
  reconnection: true,
  reconnectionDelay: 1000,
  reconnectionAttempts: 5,
});

export default socket;
