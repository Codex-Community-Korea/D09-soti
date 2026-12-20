const sketches = {
  clue_001: 'M6 30h28v5H6z M14 30L27 9l4 2-13 19 M25 5l7 4 3-4-7-3z M8 14q-9 13 0 12t0-12',
  clue_002: 'M5 20a15 15 0 1 0 30 0 15 15 0 1 0-30 0 M20 8v12l-7-8 M20 29v3 M9 20h2 M29 20h2',
  clue_003: 'M4 6h32v22H19L9 36v-8H4z M10 13h20 M10 18h13 M10 23h16',
  clue_004: 'M16 3h8l1 5 5 2 4-1 4 7-5 4 4 5-4 7-6-2-4 7h-7l-2-6-5 1-5-7 3-5-4-5 4-6 6 1z M14 20a6 6 0 1 0 12 0 6 6 0 1 0-12 0',
  clue_005: 'M8 4h21v29l-5-3-6 3-5-3-5 3z M13 11h11 M13 16h11 M14 24h9 M30 8h5v29H13',
  clue_006: 'M9 23h22l4 7H5z M14 23l3-8q-9-11 3-12 12 1 3 12l3 8 M5 34h30',
};

export default function EvidenceCards({ clues, selectedId, onChoose }) {
  return <div className="evidence-sketches">{clues.map(item =>
    <button key={item.id} type="button" aria-pressed={item.id === selectedId} onClick={() => onChoose(item.id)}>
      <svg viewBox="0 0 40 40" aria-hidden="true"><path d={sketches[item.id]} /></svg>
      <span>{item.title}</span>
    </button>)}</div>;
}
