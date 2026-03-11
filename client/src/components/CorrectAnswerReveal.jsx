const ANSWER_STYLES = [
  { bg: 'bg-red-500', icon: '▲' },
  { bg: 'bg-blue-500', icon: '◆' },
  { bg: 'bg-yellow-400 text-gray-900', icon: '●' },
  { bg: 'bg-green-500', icon: '■' },
];

export default function CorrectAnswerReveal({ options, correctOptionIds, answerBreakdown }) {
  const total = answerBreakdown ? answerBreakdown.reduce((s, a) => s + a.count, 0) : 0;
  const imageMode = options.some(o => o.image);
  const correctOptions = options.filter(o => correctOptionIds?.includes(o.id));

  if (imageMode) {
    return (
      <div className="flex flex-col gap-5 w-full max-w-2xl mx-auto items-center">
        <h2 className="text-2xl font-bold text-white">
          Correct answer{correctOptions.length > 1 ? 's' : ''}
        </h2>

        {/* Large correct image(s) */}
        <div className={`flex gap-4 justify-center w-full ${correctOptions.length === 1 ? '' : 'flex-wrap'}`}>
          {correctOptions.map(option => {
            const i = options.indexOf(option);
            const style = ANSWER_STYLES[i] || ANSWER_STYLES[0];
            return (
              <div key={option.id} className="flex flex-col items-center gap-2 flex-1 min-w-0 max-w-sm">
                <div className="relative rounded-2xl overflow-hidden ring-4 ring-white w-full">
                  {option.image
                    ? <img src={option.image} alt={option.body || 'Correct'} className="w-full max-h-72 object-contain bg-gray-900" />
                    : <div className={`w-full h-40 flex items-center justify-center text-xl font-bold ${style.bg}`}>{option.body}</div>
                  }
                  <div className={`absolute bottom-0 left-0 right-0 px-3 py-1.5 flex items-center gap-2 ${style.bg}`}>
                    <span className="font-bold">{style.icon}</span>
                    {option.body && <span className="font-semibold truncate text-sm">{option.body}</span>}
                    <span className="ml-auto font-bold">✓</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Stats row for all 4 options */}
        <div className="grid grid-cols-4 gap-2 w-full mt-1">
          {options.map((option, i) => {
            const style = ANSWER_STYLES[i] || ANSWER_STYLES[0];
            const isCorrect = correctOptionIds?.includes(option.id);
            const breakdown = answerBreakdown?.find(b => b.optionId === option.id);
            const count = breakdown?.count || 0;
            const pct = total > 0 ? Math.round((count / total) * 100) : 0;
            return (
              <div key={option.id} className={`flex flex-col gap-1 rounded-xl p-2 ${style.bg} ${isCorrect ? 'ring-2 ring-white' : 'opacity-50'}`}>
                <div className="flex items-center gap-1">
                  <span className="text-sm font-bold">{style.icon}</span>
                  {isCorrect && <span className="text-sm ml-auto">✓</span>}
                </div>
                <div className="bg-black/30 rounded-full h-1.5 w-full">
                  <div className="h-1.5 rounded-full bg-white/70 transition-all duration-700" style={{ width: `${pct}%` }} />
                </div>
                <span className="text-xs text-white/80">{count} ({pct}%)</span>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // Text mode — original card layout
  return (
    <div className="flex flex-col gap-4 w-full max-w-lg mx-auto">
      <h2 className="text-2xl font-bold text-center text-white">
        Correct answer{correctOptions.length > 1 ? 's' : ''}
      </h2>
      <div className="grid grid-cols-2 gap-3">
        {options.map((option, i) => {
          const style = ANSWER_STYLES[i] || ANSWER_STYLES[0];
          const isCorrect = correctOptionIds?.includes(option.id);
          const breakdown = answerBreakdown?.find(b => b.optionId === option.id);
          const count = breakdown?.count || 0;
          const pct = total > 0 ? Math.round((count / total) * 100) : 0;
          return (
            <div key={option.id} className={`rounded-xl p-3 flex flex-col gap-2 ${style.bg} ${isCorrect ? 'ring-4 ring-white' : 'opacity-40'}`}>
              <div className="flex items-center gap-2 min-h-8">
                <span className="text-lg flex-shrink-0">{style.icon}</span>
                {option.body && <span className="font-semibold text-sm truncate">{option.body}</span>}
                {isCorrect && <span className="ml-auto text-lg flex-shrink-0">✓</span>}
              </div>
              <div className="bg-black/30 rounded-full h-2 w-full">
                <div className="h-2 rounded-full bg-white/70 transition-all duration-700" style={{ width: `${pct}%` }} />
              </div>
              <span className="text-xs text-white/80">{count} answer{count !== 1 ? 's' : ''} ({pct}%)</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
