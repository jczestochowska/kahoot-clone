const express = require('express');
const router = express.Router();
const upload = require('../middleware/upload');
const db = require('../db');

// Upload image
router.post('/upload', upload.single('image'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file or invalid type' });
  res.json({ url: `/uploads/${req.file.filename}` });
});

// List quizzes
router.get('/', (req, res) => {
  res.json(db.listQuizzes.all());
});

// Get full quiz
router.get('/:id', (req, res) => {
  const quiz = db.getFullQuiz(Number(req.params.id));
  if (!quiz) return res.status(404).json({ error: 'Not found' });
  res.json(quiz);
});

// Create quiz
router.post('/', (req, res) => {
  const { title, description = null, cover_image = null } = req.body;
  if (!title) return res.status(400).json({ error: 'title is required' });
  const result = db.createQuiz.run({ title, description, cover_image });
  res.status(201).json(db.getQuiz.get(result.lastInsertRowid));
});

// Update quiz
router.put('/:id', (req, res) => {
  const { title, description = null, cover_image = null } = req.body;
  db.updateQuiz.run({ id: Number(req.params.id), title, description, cover_image });
  res.json(db.getQuiz.get(Number(req.params.id)));
});

// Delete quiz
router.delete('/:id', (req, res) => {
  db.deleteQuiz.run(Number(req.params.id));
  res.status(204).end();
});

// Add question to quiz
router.post('/:quizId/questions', (req, res) => {
  const { body = null, image = null, time_limit = 20, points = 1000, position } = req.body;
  const result = db.createQuestion.run({
    quiz_id: Number(req.params.quizId),
    body,
    image,
    time_limit,
    points,
    position: position ?? 0,
  });
  const question = db.db.prepare('SELECT * FROM questions WHERE id = ?').get(result.lastInsertRowid);
  question.options = [];
  res.status(201).json(question);
});

// Update question
router.put('/questions/:id', (req, res) => {
  const { body = null, image = null, time_limit = 20, points = 1000, position = 0 } = req.body;
  db.updateQuestion.run({ id: Number(req.params.id), body, image, time_limit, points, position });
  res.json(db.db.prepare('SELECT * FROM questions WHERE id = ?').get(Number(req.params.id)));
});

// Delete question
router.delete('/questions/:id', (req, res) => {
  db.deleteQuestion.run(Number(req.params.id));
  res.status(204).end();
});

// Add option to question
router.post('/questions/:questionId/options', (req, res) => {
  const { body = null, image = null, is_correct = 0, position = 0 } = req.body;
  const result = db.createOption.run({
    question_id: Number(req.params.questionId),
    body,
    image,
    is_correct: is_correct ? 1 : 0,
    position,
  });
  const option = db.db.prepare('SELECT * FROM options WHERE id = ?').get(result.lastInsertRowid);
  option.is_correct = Boolean(option.is_correct);
  res.status(201).json(option);
});

// Update option
router.put('/options/:id', (req, res) => {
  const { body = null, image = null, is_correct = 0, position = 0 } = req.body;
  db.updateOption.run({ id: Number(req.params.id), body, image, is_correct: is_correct ? 1 : 0, position });
  const option = db.db.prepare('SELECT * FROM options WHERE id = ?').get(Number(req.params.id));
  option.is_correct = Boolean(option.is_correct);
  res.json(option);
});

// Delete option
router.delete('/options/:id', (req, res) => {
  db.deleteOption.run(Number(req.params.id));
  res.status(204).end();
});

module.exports = router;
