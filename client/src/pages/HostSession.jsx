import { useEffect, useState, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '../api';
import socket from '../socket';
import Timer from '../components/Timer';
import Leaderboard from '../components/Leaderboard';
import CorrectAnswerReveal from '../components/CorrectAnswerReveal';

// ---- Lobby phase ----
function LobbyView({ sessionId, joinUrl, qrCodeDataUrl, players, onStart }) {
  const [copied, setCopied] = useState(false);

  const copyUrl = () => {
    navigator.clipboard.writeText(joinUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="min-h-screen flex flex-col items-center p-6 gap-6">
      <div className="text-center">
        <p className="text-gray-400 uppercase tracking-widest text-sm mb-1">Game PIN</p>
        <h1 className="text-7xl font-black tracking-widest text-white">{sessionId}</h1>
      </div>

      {qrCodeDataUrl && (
        <img src={qrCodeDataUrl} alt="QR code to join" className="w-48 h-48 rounded-2xl border-4 border-white" />
      )}

      <div className="flex gap-2 items-center bg-gray-800 rounded-xl px-4 py-2 w-full max-w-sm">
        <span className="text-gray-400 text-sm truncate flex-1">{joinUrl}</span>
        <button onClick={copyUrl} className="text-sm text-purple-400 hover:text-purple-300 flex-shrink-0">
          {copied ? '✓ Copied' : 'Copy'}
        </button>
      </div>

      <div className="w-full max-w-sm">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-bold text-lg">Players ({players.length})</h2>
        </div>
        <div className="grid grid-cols-2 gap-2 max-h-60 overflow-y-auto">
          {players.map(p => (
            <div key={p.playerId} className="bg-gray-800 rounded-xl px-3 py-2 text-sm font-semibold truncate">
              {p.username}
            </div>
          ))}
        </div>
        {players.length === 0 && (
          <p className="text-gray-500 text-center py-4">Waiting for players to join…</p>
        )}
      </div>

      <button
        onClick={onStart}
        disabled={players.length === 0}
        className="px-10 py-4 bg-green-600 hover:bg-green-500 disabled:opacity-50 rounded-2xl font-black text-2xl transition-colors shadow-xl"
      >
        Start Game
      </button>
    </div>
  );
}

// ---- In-question phase ----
function QuestionView({ questionData, answeredCount, totalPlayers, secondsRemaining }) {
  const { question, options, questionIndex, totalQuestions } = questionData;

  return (
    <div className="min-h-screen flex flex-col items-center p-6 gap-6">
      <div className="flex items-center justify-between w-full max-w-2xl">
        <span className="text-gray-400 font-semibold">Question {questionIndex + 1} / {totalQuestions}</span>
        <Timer duration={question.timeLimit} secondsRemaining={secondsRemaining} />
        <span className="text-gray-400 font-semibold">{answeredCount}/{totalPlayers} answered</span>
      </div>

      <div className="w-full max-w-2xl bg-gray-800 rounded-2xl p-6 text-center">
        {question.image && (
          <img src={question.image} alt="" className="max-h-56 mx-auto mb-4 rounded-xl object-contain" />
        )}
        {question.body && (
          <h2 className="text-2xl font-bold text-white">{question.body}</h2>
        )}
      </div>

      <div className="grid grid-cols-2 gap-4 w-full max-w-2xl">
        {options.map((o, i) => {
          const COLORS = ['bg-red-600', 'bg-blue-600', 'bg-yellow-500', 'bg-green-600'];
          const ICONS = ['▲', '◆', '●', '■'];
          return (
            <div key={o.id} className={`rounded-xl p-4 ${COLORS[i]} flex items-center gap-3 min-h-20`}>
              <span className="text-2xl">{ICONS[i]}</span>
              {o.body && <span className="font-semibold text-white">{o.body}</span>}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ---- Main HostSession component ----
export default function HostSession() {
  const { sessionId } = useParams();
  const navigate = useNavigate();

  const [joinUrl, setJoinUrl] = useState('');
  const [qrCodeDataUrl, setQrCodeDataUrl] = useState('');
  const [phase, setPhase] = useState('LOADING');
  const [players, setPlayers] = useState([]);
  const [questionData, setQuestionData] = useState(null);
  const [secondsRemaining, setSecondsRemaining] = useState(0);
  const [answeredCount, setAnsweredCount] = useState(0);
  const [questionEndData, setQuestionEndData] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);

  useEffect(() => {
    // Load session info for QR/URL
    api.getGame(sessionId)
      .then(() => {
        const clientOrigin = window.location.origin;
        const url = `${clientOrigin}/join/${sessionId}`;
        setJoinUrl(url);
        // Re-generate QR on client side isn't possible without the lib, use server value
      })
      .catch(() => navigate('/quizzes'));

    // Fetch the game info including QR code from the session
    // (the QR was generated at session creation; we need it stored or regenerated)
    // We'll store it in sessionStorage from the QuizList page
    const stored = sessionStorage.getItem(`qr_${sessionId}`);
    if (stored) setQrCodeDataUrl(stored);

    // Join as host
    socket.emit('host:join', { sessionId }, (ack) => {
      if (ack?.ok) {
        setPhase('LOBBY');
      }
    });

    // Socket listeners
    socket.on('player:joined', ({ playerId, username, playerCount }) => {
      setPlayers(prev => {
        if (prev.find(p => p.playerId === playerId)) return prev;
        return [...prev, { playerId, username }];
      });
    });

    socket.on('player:left', ({ playerId }) => {
      setPlayers(prev => prev.filter(p => p.playerId !== playerId));
    });

    socket.on('game:start', () => {
      setPhase('STARTING');
    });

    socket.on('question:start', (data) => {
      setQuestionData(data);
      setSecondsRemaining(data.question.timeLimit);
      setAnsweredCount(0);
      setQuestionEndData(null);
      setPhase('IN_QUESTION');
    });

    socket.on('question:tick', ({ secondsRemaining }) => {
      setSecondsRemaining(secondsRemaining);
    });

    socket.on('answer:count', ({ answered }) => {
      setAnsweredCount(answered);
    });

    socket.on('question:end', (data) => {
      setQuestionEndData(data);
      setPhase('QUESTION_END');
    });

    socket.on('leaderboard:show', ({ leaderboard }) => {
      setLeaderboard(leaderboard);
      setPhase('LEADERBOARD');
    });

    socket.on('game:end', ({ finalLeaderboard }) => {
      setPhase('ENDED');
      sessionStorage.setItem(`final_${sessionId}`, JSON.stringify(finalLeaderboard));
      navigate(`/final/${sessionId}`);
    });

    return () => {
      socket.off('player:joined');
      socket.off('player:left');
      socket.off('game:start');
      socket.off('question:start');
      socket.off('question:tick');
      socket.off('answer:count');
      socket.off('question:end');
      socket.off('leaderboard:show');
      socket.off('game:end');
    };
  }, [sessionId]);

  const handleStart = () => {
    socket.emit('host:start', { sessionId });
  };

  const handleNext = () => {
    socket.emit('host:next', { sessionId });
  };

  if (phase === 'LOADING') {
    return <div className="min-h-screen flex items-center justify-center text-gray-400">Loading…</div>;
  }

  if (phase === 'LOBBY') {
    return (
      <LobbyView
        sessionId={sessionId}
        joinUrl={joinUrl || `${window.location.origin}/join/${sessionId}`}
        qrCodeDataUrl={qrCodeDataUrl}
        players={players}
        onStart={handleStart}
      />
    );
  }

  if (phase === 'STARTING') {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="text-8xl mb-4 animate-bounce">🚀</div>
          <h2 className="text-4xl font-black">Get ready!</h2>
        </div>
      </div>
    );
  }

  if (phase === 'IN_QUESTION' && questionData) {
    return (
      <QuestionView
        questionData={questionData}
        answeredCount={answeredCount}
        totalPlayers={players.length}
        secondsRemaining={secondsRemaining}
      />
    );
  }

  if (phase === 'QUESTION_END' && questionEndData && questionData) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 gap-6">
        <CorrectAnswerReveal
          options={questionData.options}
          correctOptionIds={questionEndData.correctOptionIds}
          answerBreakdown={questionEndData.answerBreakdown}
        />
        <button
          onClick={handleNext}
          className="mt-2 px-10 py-4 bg-purple-600 hover:bg-purple-700 rounded-2xl font-black text-xl"
        >
          Show Leaderboard →
        </button>
      </div>
    );
  }

  if (phase === 'LEADERBOARD') {
    const isLastQuestion = questionData && questionData.questionIndex + 1 >= questionData.totalQuestions;
    return (
      <div className="min-h-screen flex flex-col items-center p-6 gap-6">
        <h2 className="text-3xl font-black">Leaderboard</h2>
        <Leaderboard entries={leaderboard} />
        <button
          onClick={handleNext}
          className="mt-4 px-10 py-4 bg-purple-600 hover:bg-purple-700 rounded-2xl font-black text-xl"
        >
          {isLastQuestion ? 'Show Final Results →' : 'Next Question →'}
        </button>
      </div>
    );
  }

  return null;
}
