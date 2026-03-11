import { useState } from 'react';

const ANSWER_STYLES = [
  { bg: 'bg-red-500 hover:bg-red-600', icon: '▲' },
  { bg: 'bg-blue-500 hover:bg-blue-600', icon: '◆' },
  { bg: 'bg-yellow-400 hover:bg-yellow-500 text-gray-900', icon: '●' },
  { bg: 'bg-green-500 hover:bg-green-600', icon: '■' },
];

export default function AnswerGrid({ options, onSubmit, submitted }) {
  const [selected, setSelected] = useState([]);

  const toggle = (id) => {
    if (submitted) return;
    setSelected(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  };

  const handleSubmit = () => {
    if (selected.length === 0 || submitted) return;
    onSubmit && onSubmit(selected);
  };

  return (
    <div className="flex flex-col gap-3 w-full">
      <div className="grid grid-cols-2 gap-3 w-full">
        {options.map((option, i) => {
          const style = ANSWER_STYLES[i] || ANSWER_STYLES[0];
          const isSelected = selected.includes(option.id);
          return (
            <button
              key={option.id}
              disabled={submitted}
              onClick={() => toggle(option.id)}
              className={`answer-btn text-white ${style.bg} ${isSelected ? 'ring-4 ring-white brightness-110' : 'opacity-80'} disabled:cursor-not-allowed`}
            >
              <span className="text-2xl">{style.icon}</span>
              {option.body && (
                <span className="text-center break-words leading-tight">{option.body}</span>
              )}
              {isSelected && <span className="ml-auto text-xl">✓</span>}
            </button>
          );
        })}
      </div>

      {submitted ? (
        <div className="text-center py-3 text-white font-bold text-lg">
          ✓ Answer submitted — waiting for results…
        </div>
      ) : (
        <button
          onClick={handleSubmit}
          disabled={selected.length === 0}
          className="w-full py-3 rounded-2xl bg-white text-gray-900 font-black text-lg disabled:opacity-30 disabled:cursor-not-allowed"
        >
          {selected.length === 0 ? 'Select an answer' : `Submit (${selected.length} selected)`}
        </button>
      )}
    </div>
  );
}
