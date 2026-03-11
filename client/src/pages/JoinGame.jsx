import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import socket from '../socket';

const ADJECTIVES = ['Swift', 'Brave', 'Clever', 'Sneaky', 'Mighty', 'Funky', 'Zesty', 'Wild', 'Bouncy', 'Cosmic'];
const NOUNS = ['Tiger', 'Panda', 'Falcon', 'Shark', 'Penguin', 'Otter', 'Gecko', 'Fox', 'Koala', 'Llama'];

function randomName() {
  const adj = ADJECTIVES[Math.floor(Math.random() * ADJECTIVES.length)];
  const noun = NOUNS[Math.floor(Math.random() * NOUNS.length)];
  return `${adj}${noun}`;
}

export default function JoinGame() {
  const { sessionId: paramSessionId } = useParams();
  const navigate = useNavigate();
  const [pin, setPin] = useState(paramSessionId || '');
  const [username, setUsername] = useState('');
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState('');

  const handleJoin = () => {
    const cleanPin = pin.trim().toUpperCase();
    const cleanUsername = username.trim();
    if (!cleanPin) return setError('Enter a game PIN');
    setJoining(true);
    setError('');

    socket.emit('player:join', { sessionId: cleanPin, username: cleanUsername }, (ack) => {
      if (ack?.ok) {
        localStorage.setItem(`player_${cleanPin}`, JSON.stringify({
          sessionId: cleanPin,
          playerId: ack.playerId,
          username: ack.username,
        }));
        navigate(`/play/${cleanPin}`);
      } else {
        setError(ack?.error || 'Could not join game');
        setJoining(false);
      }
    });
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6 gap-6">
      <div className="text-center">
        <h1 className="text-4xl font-black text-white mb-2">Join a Game</h1>
        <p className="text-gray-400">Enter the game PIN shown on screen</p>
      </div>

      <div className="w-full max-w-sm flex flex-col gap-4">
        <input
          value={pin}
          onChange={e => setPin(e.target.value.toUpperCase())}
          onKeyDown={e => e.key === 'Enter' && handleJoin()}
          placeholder="GAME PIN"
          maxLength={6}
          className="bg-gray-800 rounded-2xl px-5 py-4 text-center text-3xl font-black tracking-widest text-white placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-purple-500 uppercase"
          autoFocus
        />

        <div className="flex gap-2">
          <input
            value={username}
            onChange={e => setUsername(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleJoin()}
            placeholder="Your nickname (optional)"
            maxLength={20}
            className="flex-1 bg-gray-800 rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500"
          />
          <button
            onClick={() => setUsername(randomName())}
            title="Random name"
            className="px-3 py-3 bg-gray-700 hover:bg-gray-600 rounded-xl text-lg"
          >🎲</button>
        </div>

        {error && <p className="text-red-400 text-center text-sm">{error}</p>}

        <button
          onClick={handleJoin}
          disabled={joining}
          className="py-4 bg-yellow-500 hover:bg-yellow-400 text-gray-900 font-black text-xl rounded-2xl disabled:opacity-50"
        >
          {joining ? 'Joining…' : 'Join Game'}
        </button>

        <button onClick={() => navigate('/')} className="text-gray-500 hover:text-gray-300 text-sm text-center">
          ← Back to home
        </button>
      </div>
    </div>
  );
}
