import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import socket from '../socket';
import Timer from '../components/Timer';
import AnswerGrid from '../components/AnswerGrid';
import Leaderboard from '../components/Leaderboard';
import CorrectAnswerReveal from '../components/CorrectAnswerReveal';

export default function PlayerGame() {
  const { sessionId } = useParams();
  const navigate = useNavigate();

  const [phase, setPhase] = useState('LOBBY');
  const [username, setUsername] = useState('');
  const [playerId, setPlayerId] = useState('');
  const [questionData, setQuestionData] = useState(null);
  const [secondsRemaining, setSecondsRemaining] = useState(0);
  const [answered, setAnswered] = useState(null); // optionId or null
  const [lastResult, setLastResult] = useState(null); // { correct, pointsEarned }
  const [questionEndData, setQuestionEndData] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [myScore, setMyScore] = useState(0);
  const [error, setError] = useState('');

  useEffect(() => {
    // Try to restore player identity from localStorage
    const stored = localStorage.getItem(`player_${sessionId}`);
    if (!stored) {
      navigate(`/join/${sessionId}`);
      return;
    }

    const { playerId: pid, username: uname } = JSON.parse(stored);
    setPlayerId(pid);
    setUsername(uname);

    // Try reconnect first
    socket.emit('player:reconnect', { sessionId, playerId: pid }, (ack) => {
      if (ack?.ok) {
        const state = ack.state;
        setPhase(state.phase || 'LOBBY');
        setMyScore(state.playerScore || 0);
        if (state.hasAnsweredCurrentQuestion) setAnswered(-1); // already answered

        if (state.phase === 'IN_QUESTION' && state.currentQuestion) {
          setQuestionData(state.currentQuestion);
          setSecondsRemaining(state.secondsRemaining || 0);
        }
        if ((state.phase === 'LEADERBOARD' || state.phase === 'QUESTION_END') && state.leaderboard) {
          setLeaderboard(state.leaderboard);
        }
        if (state.phase === 'ENDED') {
          navigate(`/final/${sessionId}`);
        }
      }
      // If reconnect fails (new session), they were redirected to join already
    });

    // Socket event listeners
    socket.on('game:start', () => {
      setPhase('STARTING');
    });

    socket.on('question:start', (data) => {
      setQuestionData(data);
      setSecondsRemaining(data.question.timeLimit);
      setAnswered(null);
      setLastResult(null);
      setQuestionEndData(null);
      setPhase('IN_QUESTION');
    });

    socket.on('question:tick', ({ secondsRemaining }) => {
      setSecondsRemaining(secondsRemaining);
    });

    socket.on('question:end', (data) => {
      setQuestionEndData(data);
      // Find this player's result
      const myResult = data.results?.find(r => r.playerId === pid);
      if (myResult) {
        setLastResult({ correct: myResult.correct, pointsEarned: myResult.pointsEarned });
        setMyScore(myResult.totalScore);
      }
      setPhase('QUESTION_END');
    });

    socket.on('leaderboard:show', ({ leaderboard }) => {
      setLeaderboard(leaderboard);
      setPhase('LEADERBOARD');
    });

    socket.on('game:end', ({ finalLeaderboard }) => {
      sessionStorage.setItem(`final_${sessionId}`, JSON.stringify(finalLeaderboard));
      navigate(`/final/${sessionId}`);
    });

    return () => {
      socket.off('game:start');
      socket.off('question:start');
      socket.off('question:tick');
      socket.off('question:end');
      socket.off('leaderboard:show');
      socket.off('game:end');
    };
  }, [sessionId]);

  const handleSubmit = (optionIds) => {
    if (answered !== null) return;
    setAnswered(optionIds); // mark as submitted (truthy)

    socket.emit('player:answer', {
      sessionId,
      playerId,
      optionIds,
      answeredAt: Date.now(),
    }, (ack) => {
      if (!ack?.ok) {
        setAnswered(null); // revert if server rejected
      }
    });
  };

  // ---- Render phases ----

  if (phase === 'LOBBY') {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-6 p-6 text-center">
        <div className="text-6xl animate-bounce">⏳</div>
        <div>
          <p className="text-gray-400 mb-1">You're in!</p>
          <h2 className="text-3xl font-black text-white">{username}</h2>
        </div>
        <p className="text-gray-500">Waiting for the host to start the game…</p>
        <div className="bg-gray-800 rounded-xl px-6 py-3 text-gray-400 text-sm">
          PIN: <span className="font-black text-white tracking-widest">{sessionId}</span>
        </div>
      </div>
    );
  }

  if (phase === 'STARTING') {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 text-center">
        <div className="text-8xl animate-bounce">🚀</div>
        <h2 className="text-4xl font-black">Get ready!</h2>
      </div>
    );
  }

  if (phase === 'IN_QUESTION' && questionData) {
    const { question, options } = questionData;
    return (
      <div className="min-h-screen flex flex-col p-4 gap-4">
        <div className="flex items-center justify-between">
          <span className="text-gray-400 text-sm font-semibold">
            Q{(questionData.questionIndex || 0) + 1}/{questionData.totalQuestions}
          </span>
          <Timer duration={question.timeLimit} secondsRemaining={secondsRemaining} />
          <span className="text-gray-400 text-sm font-semibold">{myScore.toLocaleString()} pts</span>
        </div>

        {/* Question display */}
        <div className="bg-gray-800 rounded-2xl p-4 text-center">
          {question.image && (
            <img src={question.image} alt="" className="max-h-40 mx-auto mb-3 rounded-xl object-contain" />
          )}
          {question.body && (
            <p className="text-lg font-bold text-white">{question.body}</p>
          )}
        </div>

        <AnswerGrid
            options={options}
            onSubmit={handleSubmit}
            submitted={answered !== null}
          />
      </div>
    );
  }

  if (phase === 'QUESTION_END' && questionData && questionEndData) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 gap-6">
        {lastResult && (
          <div className={`text-center mb-2 ${lastResult.correct ? 'text-green-400' : 'text-red-400'}`}>
            <div className="text-5xl mb-2">{lastResult.correct ? '✓' : '✗'}</div>
            <p className="text-2xl font-black">
              {lastResult.correct ? `+${lastResult.pointsEarned.toLocaleString()} pts` : 'Wrong answer'}
            </p>
          </div>
        )}
        {!lastResult && (
          <div className="text-center text-gray-400 mb-2">
            <div className="text-5xl mb-2">⏱</div>
            <p className="text-xl font-bold">Time's up!</p>
          </div>
        )}
        <CorrectAnswerReveal
          options={questionData.options}
          correctOptionIds={questionEndData.correctOptionIds}
          answerBreakdown={questionEndData.answerBreakdown}
        />
      </div>
    );
  }

  if (phase === 'LEADERBOARD') {
    return (
      <div className="min-h-screen flex flex-col items-center p-6 gap-6">
        <h2 className="text-3xl font-black">Leaderboard</h2>
        <p className="text-gray-400">Your score: <span className="text-white font-bold">{myScore.toLocaleString()}</span></p>
        <Leaderboard entries={leaderboard} highlightPlayerId={playerId} />
        <p className="text-gray-500 text-sm mt-2">Waiting for host…</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center text-gray-400">
      {error || 'Connecting…'}
    </div>
  );
}
