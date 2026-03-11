import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

const PODIUM_COLORS = ['bg-yellow-400 text-gray-900', 'bg-gray-400 text-gray-900', 'bg-orange-600 text-white'];
const MEDALS = ['🥇', '🥈', '🥉'];

function avatarColor(username) {
  const colors = ['bg-purple-500', 'bg-blue-500', 'bg-green-500', 'bg-yellow-500', 'bg-pink-500', 'bg-indigo-500', 'bg-red-500', 'bg-teal-500'];
  let hash = 0;
  for (const c of username) hash = (hash * 31 + c.charCodeAt(0)) % colors.length;
  return colors[hash];
}

export default function FinalLeaderboard() {
  const { sessionId } = useParams();
  const navigate = useNavigate();
  const [entries, setEntries] = useState([]);

  useEffect(() => {
    const stored = sessionStorage.getItem(`final_${sessionId}`);
    if (stored) {
      setEntries(JSON.parse(stored));
    }
  }, [sessionId]);

  const top3 = entries.slice(0, 3);
  const rest = entries.slice(3);

  // Podium order: 2nd, 1st, 3rd
  const podiumOrder = [top3[1], top3[0], top3[2]].filter(Boolean);
  const podiumHeights = [top3[1] ? 'h-28' : '', 'h-36', top3[2] ? 'h-20' : ''];

  return (
    <div className="min-h-screen flex flex-col items-center p-6 gap-8">
      <div className="text-center pt-4">
        <h1 className="text-4xl font-black text-white">🏆 Final Results</h1>
        <p className="text-gray-400 mt-1">Game {sessionId}</p>
      </div>

      {/* Podium */}
      {top3.length > 0 && (
        <div className="flex items-end gap-4 justify-center w-full max-w-sm">
          {podiumOrder.map((entry, i) => {
            if (!entry) return null;
            const podiumIndex = i === 0 ? 1 : i === 1 ? 0 : 2; // 2nd=0, 1st=1, 3rd=2
            const height = podiumHeights[i];
            const colorClass = PODIUM_COLORS[podiumIndex];
            return (
              <div key={entry.playerId} className="flex flex-col items-center gap-2 flex-1">
                <div className={`w-12 h-12 rounded-full flex items-center justify-center font-black text-lg flex-shrink-0 ${avatarColor(entry.username)}`}>
                  {entry.username[0].toUpperCase()}
                </div>
                <p className="text-xs font-bold text-center truncate w-full text-white">{entry.username}</p>
                <p className="text-xs text-gray-400">{entry.score.toLocaleString()}</p>
                <div className={`w-full rounded-t-xl flex items-center justify-center font-black text-2xl ${height} ${colorClass}`}>
                  {MEDALS[podiumIndex]}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Full list */}
      {rest.length > 0 && (
        <div className="w-full max-w-lg flex flex-col gap-2">
          {rest.map((entry) => (
            <div key={entry.playerId} className="flex items-center gap-3 bg-gray-800 rounded-xl px-4 py-3">
              <span className="text-gray-500 w-6 text-center font-bold">{entry.rank}</span>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm flex-shrink-0 ${avatarColor(entry.username)}`}>
                {entry.username[0].toUpperCase()}
              </div>
              <span className="flex-1 font-semibold truncate">{entry.username}</span>
              <span className="font-bold text-gray-300">{entry.score.toLocaleString()}</span>
            </div>
          ))}
        </div>
      )}

      {entries.length === 0 && (
        <p className="text-gray-400">No results found.</p>
      )}

      <button
        onClick={() => navigate('/')}
        className="px-8 py-3 bg-purple-600 hover:bg-purple-700 rounded-2xl font-bold text-lg"
      >
        Back to Home
      </button>
    </div>
  );
}
