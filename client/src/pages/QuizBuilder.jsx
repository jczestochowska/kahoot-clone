import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '../api';
import ImageUpload from '../components/ImageUpload';

const EMPTY_OPTION = (pos) => ({ id: null, body: '', image: null, is_correct: false, position: pos });
const EMPTY_QUESTION = (pos) => ({
  id: null,
  body: '',
  image: null,
  time_limit: 20,
  points: 1000,
  position: pos,
  options: [0, 1, 2, 3].map(EMPTY_OPTION),
});

export default function QuizBuilder() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEdit = !!id;

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [coverImage, setCoverImage] = useState(null);
  const [questions, setQuestions] = useState([EMPTY_QUESTION(0)]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!isEdit) return;
    api.getQuiz(id).then(quiz => {
      setTitle(quiz.title);
      setDescription(quiz.description || '');
      setCoverImage(quiz.cover_image);
      if (quiz.questions.length > 0) {
        setQuestions(quiz.questions.map(q => ({
          ...q,
          options: q.options.length === 4 ? q.options : [
            ...q.options,
            ...[...Array(4 - q.options.length)].map((_, i) => EMPTY_OPTION(q.options.length + i)),
          ],
        })));
      }
    });
  }, [id]);

  const updateQuestion = (qi, patch) => {
    setQuestions(qs => qs.map((q, i) => i === qi ? { ...q, ...patch } : q));
  };

  const updateOption = (qi, oi, patch) => {
    setQuestions(qs => qs.map((q, i) => i === qi ? {
      ...q,
      options: q.options.map((o, j) => j === oi ? { ...o, ...patch } : o),
    } : q));
  };

  const toggleCorrect = (qi, oi) => {
    setQuestions(qs => qs.map((q, i) => i === qi ? {
      ...q,
      options: q.options.map((o, j) => j === oi ? { ...o, is_correct: !o.is_correct } : o),
    } : q));
  };

  const addQuestion = () => {
    setQuestions(qs => [...qs, EMPTY_QUESTION(qs.length)]);
  };

  const removeQuestion = (qi) => {
    setQuestions(qs => qs.filter((_, i) => i !== qi).map((q, i) => ({ ...q, position: i })));
  };

  const moveQuestion = (qi, dir) => {
    setQuestions(qs => {
      const arr = [...qs];
      const target = qi + dir;
      if (target < 0 || target >= arr.length) return arr;
      [arr[qi], arr[target]] = [arr[target], arr[qi]];
      return arr.map((q, i) => ({ ...q, position: i }));
    });
  };

  const handleSave = async () => {
    if (!title.trim()) return setError('Quiz title is required');
    const hasCorrect = questions.every(q => q.options.some(o => o.is_correct));
    if (!hasCorrect) return setError('Each question must have at least one correct answer marked');

    setSaving(true);
    setError(null);
    try {
      let quizId = id ? Number(id) : null;

      if (isEdit) {
        await api.updateQuiz(quizId, { title, description, cover_image: coverImage });
      } else {
        const created = await api.createQuiz({ title, description, cover_image: coverImage });
        quizId = created.id;
      }

      // Sync questions and options
      for (const q of questions) {
        if (q.id) {
          await api.updateQuestion(q.id, {
            body: q.body || null,
            image: q.image || null,
            time_limit: q.time_limit,
            points: q.points,
            position: q.position,
          });
        } else {
          const created = await api.createQuestion(quizId, {
            body: q.body || null,
            image: q.image || null,
            time_limit: q.time_limit,
            points: q.points,
            position: q.position,
          });
          q.id = created.id;
        }

        for (const o of q.options) {
          if (o.id) {
            await api.updateOption(o.id, {
              body: o.body || null,
              image: o.image || null,
              is_correct: o.is_correct,
              position: o.position,
            });
          } else {
            await api.createOption(q.id, {
              body: o.body || null,
              image: o.image || null,
              is_correct: o.is_correct,
              position: o.position,
            });
          }
        }
      }

      navigate('/quizzes');
    } catch (e) {
      setError('Save failed: ' + e.message);
    } finally {
      setSaving(false);
    }
  };

  const ANSWER_COLORS = ['border-red-500', 'border-blue-500', 'border-yellow-400', 'border-green-500'];
  const ANSWER_ICONS = ['▲', '◆', '●', '■'];

  return (
    <div className="min-h-screen p-4 max-w-3xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <button onClick={() => navigate('/quizzes')} className="text-gray-400 hover:text-white">← Back</button>
        <h1 className="text-2xl font-bold flex-1">{isEdit ? 'Edit Quiz' : 'New Quiz'}</h1>
        <button
          onClick={handleSave}
          disabled={saving}
          className="px-5 py-2 bg-purple-600 hover:bg-purple-700 rounded-xl font-bold disabled:opacity-50"
        >
          {saving ? 'Saving…' : 'Save Quiz'}
        </button>
      </div>

      {error && (
        <div className="mb-4 p-3 bg-red-900/50 border border-red-500 rounded-xl text-red-300">{error}</div>
      )}

      {/* Quiz metadata */}
      <div className="bg-gray-800 rounded-2xl p-4 mb-6 flex flex-col gap-3">
        <input
          value={title}
          onChange={e => setTitle(e.target.value)}
          placeholder="Quiz title *"
          className="bg-gray-700 rounded-xl px-4 py-2 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500 text-lg font-semibold"
        />
        <input
          value={description}
          onChange={e => setDescription(e.target.value)}
          placeholder="Description (optional)"
          className="bg-gray-700 rounded-xl px-4 py-2 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
        />
        <ImageUpload currentUrl={coverImage} onUpload={setCoverImage} label="Add cover image" />
      </div>

      {/* Questions */}
      <div className="flex flex-col gap-4">
        {questions.map((q, qi) => (
          <div key={qi} className="bg-gray-800 rounded-2xl p-4">
            <div className="flex items-center gap-2 mb-3">
              <span className="font-bold text-gray-400 w-8">Q{qi + 1}</span>
              <div className="flex gap-1 ml-auto">
                <button onClick={() => moveQuestion(qi, -1)} disabled={qi === 0} className="px-2 py-1 bg-gray-700 rounded text-sm disabled:opacity-30">↑</button>
                <button onClick={() => moveQuestion(qi, 1)} disabled={qi === questions.length - 1} className="px-2 py-1 bg-gray-700 rounded text-sm disabled:opacity-30">↓</button>
                <button onClick={() => removeQuestion(qi)} disabled={questions.length === 1} className="px-2 py-1 bg-red-800 hover:bg-red-700 rounded text-sm disabled:opacity-30">✕</button>
              </div>
            </div>

            <div className="flex flex-col gap-3 mb-4">
              <textarea
                value={q.body}
                onChange={e => updateQuestion(qi, { body: e.target.value })}
                placeholder="Question text (optional if you add an image)"
                rows={2}
                className="bg-gray-700 rounded-xl px-4 py-2 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500 resize-none"
              />
              <ImageUpload currentUrl={q.image} onUpload={url => updateQuestion(qi, { image: url })} label="Add question image" />

              <div className="flex gap-4">
                <label className="flex flex-col gap-1 text-sm text-gray-400">
                  Time limit (s)
                  <input
                    type="number"
                    min={5} max={120}
                    value={q.time_limit}
                    onChange={e => updateQuestion(qi, { time_limit: Number(e.target.value) })}
                    className="bg-gray-700 rounded-lg px-3 py-1.5 w-24 text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </label>
                <label className="flex flex-col gap-1 text-sm text-gray-400">
                  Points
                  <input
                    type="number"
                    min={100} max={2000} step={100}
                    value={q.points}
                    onChange={e => updateQuestion(qi, { points: Number(e.target.value) })}
                    className="bg-gray-700 rounded-lg px-3 py-1.5 w-28 text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </label>
              </div>
            </div>

            {/* Options */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {q.options.map((o, oi) => (
                <div key={oi} className={`border-2 rounded-xl p-3 flex flex-col gap-2 ${ANSWER_COLORS[oi]}`}>
                  <div className="flex items-center gap-2">
                    <span className="text-lg">{ANSWER_ICONS[oi]}</span>
                    <input
                      value={o.body}
                      onChange={e => updateOption(qi, oi, { body: e.target.value })}
                      placeholder={`Option ${oi + 1} text`}
                      className="flex-1 bg-gray-700 rounded-lg px-3 py-1.5 text-sm text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
                    />
                    <button
                      type="button"
                      onClick={() => toggleCorrect(qi, oi)}
                      title="Mark as correct answer"
                      className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center font-bold text-lg transition-colors ${
                        o.is_correct ? 'bg-green-500 text-white' : 'bg-gray-600 text-gray-400 hover:bg-gray-500'
                      }`}
                    >
                      ✓
                    </button>
                  </div>
                  <ImageUpload currentUrl={o.image} onUpload={url => updateOption(qi, oi, { image: url })} label="Reveal image (shown after answer)" />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      <button
        onClick={addQuestion}
        className="mt-4 w-full py-3 rounded-2xl border-2 border-dashed border-gray-600 hover:border-gray-400 text-gray-400 hover:text-white font-semibold transition-colors"
      >
        + Add Question
      </button>
    </div>
  );
}
