import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api';

export default function QuizList() {
  const navigate = useNavigate();
  const [quizzes, setQuizzes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [hostingId, setHostingId] = useState(null);

  useEffect(() => {
    api.listQuizzes().then(setQuizzes).finally(() => setLoading(false));
  }, []);

  const handleDelete = async (id) => {
    if (!confirm('Delete this quiz?')) return;
    await api.deleteQuiz(id);
    setQuizzes(q => q.filter(x => x.id !== id));
  };

  const handleHost = async (quizId) => {
    setHostingId(quizId);
    try {
      const { sessionId, qrCodeDataUrl } = await api.createGame(quizId);
      if (qrCodeDataUrl) sessionStorage.setItem(`qr_${sessionId}`, qrCodeDataUrl);
      navigate(`/host/${sessionId}`);
    } catch (e) {
      alert('Error: ' + e.message);
      setHostingId(null);
    }
  };

  return (
    <div className="min-h-screen p-6 max-w-2xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <button onClick={() => navigate('/')} className="text-gray-400 hover:text-white">← Back</button>
        <h1 className="text-3xl font-bold">My Quizzes</h1>
        <button
          onClick={() => navigate('/quizzes/new')}
          className="px-4 py-2 bg-purple-600 hover:bg-purple-700 rounded-xl font-semibold"
        >
          + New Quiz
        </button>
      </div>

      {loading ? (
        <p className="text-center text-gray-400">Loading…</p>
      ) : quizzes.length === 0 ? (
        <div className="text-center py-16">
          <p className="text-gray-400 text-lg mb-4">No quizzes yet.</p>
          <button
            onClick={() => navigate('/quizzes/new')}
            className="px-6 py-3 bg-purple-600 hover:bg-purple-700 rounded-xl font-semibold"
          >
            Create your first quiz
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {quizzes.map(quiz => (
            <div key={quiz.id} className="bg-gray-800 rounded-2xl p-4 flex items-center gap-4">
              {quiz.cover_image && (
                <img src={quiz.cover_image} alt="" className="w-16 h-16 rounded-xl object-cover flex-shrink-0" />
              )}
              <div className="flex-1 min-w-0">
                <h2 className="font-bold text-lg truncate">{quiz.title}</h2>
                <p className="text-gray-400 text-sm">{quiz.question_count} question{quiz.question_count !== 1 ? 's' : ''}</p>
              </div>
              <div className="flex gap-2 flex-shrink-0">
                <button
                  onClick={() => navigate(`/quizzes/${quiz.id}/edit`)}
                  className="px-3 py-1.5 bg-gray-700 hover:bg-gray-600 rounded-lg text-sm"
                >
                  Edit
                </button>
                <button
                  onClick={() => handleDelete(quiz.id)}
                  className="px-3 py-1.5 bg-red-800 hover:bg-red-700 rounded-lg text-sm"
                >
                  Delete
                </button>
                <button
                  onClick={() => handleHost(quiz.id)}
                  disabled={hostingId === quiz.id}
                  className="px-3 py-1.5 bg-green-600 hover:bg-green-700 rounded-lg text-sm font-bold disabled:opacity-50"
                >
                  {hostingId === quiz.id ? '…' : '▶ Host'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
