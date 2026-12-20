import { coinBases } from '../data/diorama.js';
import field from '../data/field.json' with { type: 'json' };

export { default as Owl } from './OwlSprite.jsx';

function coinPosition(camera,item) {
  const base = (coinBases[item.id] ?? 0)*1500/1536 || item.y;
  const p = camera.project({x:item.x,y:base});
  return {left:p.x,top:p.y+(item.y-base)*p.depth,zIndex:Math.round(base*10)+2};
}

export function FieldEffects({ camera, sceneId, searching, foundCoins, onCoin, blocked, coreCount }) {
  const weather = coreCount >= 6 ? 'night' : coreCount >= 3 ? 'fog' : 'dusk';
  return <>
    {sceneId === 'town' && <div className="weather" data-weather={weather} aria-hidden="true">
      {weather === 'fog' && Array.from({length: 14}, (_, i) => <i key={i}
        style={{left: (i * 37 % 116 - 25) + '%', top: (i * 23 % 86) + '%', animationDelay: -i * 2 + 's'}} />)}
    </div>}
    {field.coins.filter(item => item.room === sceneId && !foundCoins.includes(item.id)).map(item =>
      <button key={item.id} className="coin-spot" aria-label={item.label + ' 조사'} disabled={blocked}
        style={coinPosition(camera,item)} data-lit={searching}
        onClick={event => { event.stopPropagation(); onCoin(item); }}>✦</button>)}
  </>;
}
