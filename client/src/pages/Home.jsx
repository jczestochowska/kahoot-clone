import { useNavigate } from 'react-router-dom';

export default function Home() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-8 p-6">
      <div className="text-center">
        <h1 className="text-6xl font-black text-white mb-2">
          <span className="text-purple-400">K</span>ahoot
          <span className="text-yellow-400"> Clone</span>
        </h1>
        <p className="text-gray-400 text-lg">Real-time multiplayer quizzes</p>
      </div>

      <div className="flex flex-col sm:flex-row gap-4 w-full max-w-md">
        <button
          onClick={() => navigate('/quizzes')}
          className="flex-1 py-5 rounded-2xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xl transition-colors shadow-lg"
        >
          📝 Create Quiz
        </button>
        <button
          onClick={() => navigate('/join')}
          className="flex-1 py-5 rounded-2xl bg-yellow-500 hover:bg-yellow-400 text-gray-900 font-bold text-xl transition-colors shadow-lg"
        >
          🎮 Join Game
        </button>
      </div>
    </div>
  );
}
