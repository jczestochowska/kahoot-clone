import { Routes, Route, Navigate } from 'react-router-dom';
import Home from './pages/Home';
import QuizList from './pages/QuizList';
import QuizBuilder from './pages/QuizBuilder';
import HostSession from './pages/HostSession';
import JoinGame from './pages/JoinGame';
import PlayerGame from './pages/PlayerGame';
import FinalLeaderboard from './pages/FinalLeaderboard';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/quizzes" element={<QuizList />} />
      <Route path="/quizzes/new" element={<QuizBuilder />} />
      <Route path="/quizzes/:id/edit" element={<QuizBuilder />} />
      <Route path="/host/:sessionId" element={<HostSession />} />
      <Route path="/join" element={<JoinGame />} />
      <Route path="/join/:sessionId" element={<JoinGame />} />
      <Route path="/play/:sessionId" element={<PlayerGame />} />
      <Route path="/final/:sessionId" element={<FinalLeaderboard />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
