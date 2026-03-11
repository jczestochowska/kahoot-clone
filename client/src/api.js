const BASE = '/api';

async function request(method, path, body) {
  const opts = { method, headers: {} };
  if (body) {
    opts.headers['Content-Type'] = 'application/json';
    opts.body = JSON.stringify(body);
  }
  const res = await fetch(`${BASE}${path}`, opts);
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error || res.statusText);
  }
  if (res.status === 204) return null;
  return res.json();
}

export const api = {
  // Quizzes
  listQuizzes: () => request('GET', '/quizzes'),
  getQuiz: (id) => request('GET', `/quizzes/${id}`),
  createQuiz: (data) => request('POST', '/quizzes', data),
  updateQuiz: (id, data) => request('PUT', `/quizzes/${id}`, data),
  deleteQuiz: (id) => request('DELETE', `/quizzes/${id}`),

  // Questions
  createQuestion: (quizId, data) => request('POST', `/quizzes/${quizId}/questions`, data),
  updateQuestion: (id, data) => request('PUT', `/quizzes/questions/${id}`, data),
  deleteQuestion: (id) => request('DELETE', `/quizzes/questions/${id}`),

  // Options
  createOption: (questionId, data) => request('POST', `/quizzes/questions/${questionId}/options`, data),
  updateOption: (id, data) => request('PUT', `/quizzes/options/${id}`, data),
  deleteOption: (id) => request('DELETE', `/quizzes/options/${id}`),

  // Upload
  uploadImage: async (file) => {
    const formData = new FormData();
    formData.append('image', file);
    const res = await fetch(`${BASE}/quizzes/upload`, { method: 'POST', body: formData });
    if (!res.ok) throw new Error('Upload failed');
    return res.json();
  },

  // Games
  createGame: (quizId) => request('POST', '/games', { quizId }),
  getGame: (sessionId) => request('GET', `/games/${sessionId}`),
};
