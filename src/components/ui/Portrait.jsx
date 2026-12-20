import { useState } from 'react';

const residents = ['barton', 'arthur', 'claire', 'marco', 'ella', 'beatrice',
  'julian', 'henry', 'sophia', 'thomas', 'sebastian', 'leo'];

const expressions = {
  neutral: 'M45 63h14',
  happy: 'M43 61q9 12 18 0',
  nervous: 'M46 65q6-9 12 0',
  angry: 'M44 66q8-7 16 0',
};

const localSprites = { npc_detective: 'detective', npc_barton: 'barton', npc_arthur: 'arthur', npc_claire: 'claire' };

export default function Portrait({ id, name, emotion = 'neutral', base = import.meta.env.BASE_URL, useLocalSprite }) {
  const [attempt, setAttempt] = useState(0);
  const path = `${base}assets/npcs/${encodeURIComponent(id)}_${emotion}`;
  const local = localSprites[id] ?? id.replace(/^npc_/, '');
  const index = residents.indexOf(local);
  const frame = emotion === 'happy' ? 2 : emotion === 'nervous' || emotion === 'angry' ? 1 : 0;
  return (
    <figure className="portrait" data-mood={emotion}>
      {useLocalSprite && index >= 0 && attempt === 0 ? (
        <div className="expression-bust">
          <img src={`${base}assets/village/expressions.png`} alt={name} onError={() => setAttempt(2)}
            style={{ left: -100 * ((index % 2) * 3 + frame) + '%', top: -100 * Math.floor(index / 2) + '%' }} />
        </div>
      ) : useLocalSprite && local && attempt === 0 ? (
        <img className="village-portrait" data-emotion={emotion} src={`${base}assets/village/${local}.png`} alt={name}
          onError={() => setAttempt(2)} />
      ) : attempt < 2 ? (
        <img src={`${path}.${attempt === 0 ? 'png' : 'svg'}`} alt={name} onError={() => setAttempt(i => i + 1)} />
      ) : (
        <svg viewBox="0 0 104 110" role="img" aria-label={name}>
          <rect x="0" y="0" width="104" height="110" rx="6" fill={id === 'npc_detective' ? '#3a4b4e' : '#64534e'} />
          <circle cx="52" cy="51" r="38" fill="#ac936c" opacity=".36" />
          <path d="M12 110q4-27 29-29h22q25 2 29 29" fill="#352d35" />
          <path d="M44 83l8 17 8-17z" fill="#d0af7b" />
          <ellipse cx="52" cy="53" rx="23" ry="29" fill="#d1a47e" />
          <path d="m20 39 12-9 5-15 28 1 8 15 12 9q-30 11-65-1z" fill={id === 'npc_detective' ? '#283a40' : '#443138'} />
          <path d="M39 49h4m18 0h4" stroke="#32282d" strokeWidth="3" strokeLinecap="round" />
          {emotion === 'angry' && <path d="m37 43 9 3m12 0 9-3" stroke="#32282d" strokeWidth="2" />}
          {emotion === 'nervous' && <path d="M75 47q-6 9 0 9t0-9z" fill="#a9d4db" />}
          <path d={expressions[emotion]} fill="none" stroke="#603c38" strokeWidth="2" strokeLinecap="round" />
        </svg>
      )}
      <figcaption>{name}</figcaption>
    </figure>
  );
}
