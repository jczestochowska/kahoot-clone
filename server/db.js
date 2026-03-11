const Database = require('better-sqlite3');
const path = require('path');

const db = new Database(path.join(__dirname, 'quiz.db'));

// Enable WAL mode for better performance and foreign keys
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// Create schema
db.exec(`
  CREATE TABLE IF NOT EXISTS quizzes (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    title       TEXT NOT NULL,
    description TEXT,
    cover_image TEXT,
    created_at  TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS questions (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    quiz_id    INTEGER NOT NULL REFERENCES quizzes(id) ON DELETE CASCADE,
    body       TEXT,
    image      TEXT,
    time_limit INTEGER DEFAULT 20,
    points     INTEGER DEFAULT 1000,
    position   INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS options (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    question_id INTEGER NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
    body        TEXT,
    image       TEXT,
    is_correct  INTEGER DEFAULT 0,
    position    INTEGER NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_questions_quiz ON questions(quiz_id);
  CREATE INDEX IF NOT EXISTS idx_options_question ON options(question_id);
`);

// --- Quiz statements ---
const listQuizzes = db.prepare(`
  SELECT q.id, q.title, q.description, q.cover_image, q.created_at,
         COUNT(qs.id) AS question_count
  FROM quizzes q
  LEFT JOIN questions qs ON qs.quiz_id = q.id
  GROUP BY q.id
  ORDER BY q.created_at DESC
`);

const getQuiz = db.prepare(`SELECT * FROM quizzes WHERE id = ?`);

const getQuizQuestions = db.prepare(`
  SELECT * FROM questions WHERE quiz_id = ? ORDER BY position
`);

const getQuestionOptions = db.prepare(`
  SELECT * FROM options WHERE question_id = ? ORDER BY position
`);

function getFullQuiz(quizId) {
  const quiz = getQuiz.get(quizId);
  if (!quiz) return null;
  const questions = getQuizQuestions.all(quizId);
  quiz.questions = questions.map(q => {
    q.options = getQuestionOptions.all(q.id).map(o => ({
      ...o,
      is_correct: Boolean(o.is_correct),
    }));
    return q;
  });
  return quiz;
}

const createQuiz = db.prepare(`
  INSERT INTO quizzes (title, description, cover_image) VALUES (@title, @description, @cover_image)
`);

const updateQuiz = db.prepare(`
  UPDATE quizzes SET title = @title, description = @description, cover_image = @cover_image WHERE id = @id
`);

const deleteQuiz = db.prepare(`DELETE FROM quizzes WHERE id = ?`);

// --- Question statements ---
const createQuestion = db.prepare(`
  INSERT INTO questions (quiz_id, body, image, time_limit, points, position)
  VALUES (@quiz_id, @body, @image, @time_limit, @points, @position)
`);

const updateQuestion = db.prepare(`
  UPDATE questions SET body = @body, image = @image, time_limit = @time_limit, points = @points, position = @position
  WHERE id = @id
`);

const deleteQuestion = db.prepare(`DELETE FROM questions WHERE id = ?`);

// --- Option statements ---
const createOption = db.prepare(`
  INSERT INTO options (question_id, body, image, is_correct, position)
  VALUES (@question_id, @body, @image, @is_correct, @position)
`);

const updateOption = db.prepare(`
  UPDATE options SET body = @body, image = @image, is_correct = @is_correct, position = @position
  WHERE id = @id
`);

const deleteOption = db.prepare(`DELETE FROM options WHERE id = ?`);

module.exports = {
  db,
  listQuizzes,
  getQuiz,
  getFullQuiz,
  createQuiz,
  updateQuiz,
  deleteQuiz,
  createQuestion,
  updateQuestion,
  deleteQuestion,
  createOption,
  updateOption,
  deleteOption,
};
