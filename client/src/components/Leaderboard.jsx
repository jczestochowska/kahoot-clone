const MEDALS = ['🥇', '🥈', '🥉'];

function avatarColor(username) {
  const colors = ['bg-purple-500', 'bg-blue-500', 'bg-green-500', 'bg-yellow-500', 'bg-pink-500', 'bg-indigo-500', 'bg-red-500', 'bg-teal-500'];
  let hash = 0;
  for (const c of username) hash = (hash * 31 + c.charCodeAt(0)) % colors.length;
  return colors[hash];
}

export default function Leaderboard({ entries = [], highlightPlayerId }) {
  return (
    <div className="flex flex-col gap-2 w-full max-w-lg mx-auto">
      {entries.map((entry) => (
        <div
          key={entry.playerId}
          className={`flex items-center gap-3 rounded-xl px-4 py-3 ${
            entry.playerId === highlightPlayerId
              ? 'bg-indigo-600 ring-2 ring-white'
              : 'bg-gray-700'
          }`}
        >
          <span className="text-2xl w-8 text-center">
            {entry.rank <= 3 ? MEDALS[entry.rank - 1] : `${entry.rank}`}
          </span>
          <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm flex-shrink-0 ${avatarColor(entry.username)}`}>
            {entry.username[0].toUpperCase()}
          </div>
          <span className="flex-1 font-semibold truncate">{entry.username}</span>
          <div className="flex flex-col items-end">
            <span className="font-bold text-lg">{entry.score.toLocaleString()}</span>
            {entry.delta > 0 && (
              <span className="text-green-400 text-xs font-bold">+{entry.delta.toLocaleString()}</span>
            )}
          </div>
        </div>
      ))}
      {entries.length === 0 && (
        <p className="text-center text-gray-400">No players yet</p>
      )}
    </div>
  );
}
