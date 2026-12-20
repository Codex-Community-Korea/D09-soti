// Small illustrated props are pinned to the same coordinates as the investigation buttons.
const drawings = {
  obj_school_01: <>
    <path fill="#996036" d="M13 75l11-52h6L20 75zm59 0L62 23h6l11 52z"/>
    <rect x="5" y="11" width="82" height="50" rx="2" fill="#bb8550"/>
    <rect x="10" y="16" width="72" height="40" fill="#24453d"/>
    <path stroke="#efe1bc" strokeWidth="1.5" d="M19 25h32m-32 8h51m-51 8h19m6 0h22m-47 8h44"/>
    <path fill="#cf9a5b" d="M4 55h84v5H4z"/><path stroke="#fff2cf" d="M58 54h11"/>
  </>,
  obj_press_01: <>
    <path fill="#404648" d="M14 71h65v5H14zm7-55h8v55h-8zm43 0h8v55h-8zM13 12h66v7H13z"/>
    <path fill="#c59958" d="M42 4h8v39h-8zM14 6h64v4H14z"/>
    <path fill="#6e4a31" d="M12 53h69v8H12zM30 41h32v6H30z"/>
    <path fill="#ffdf9c" d="M30 49h35l8 8H24z"/>
    <path stroke="#ba955d" d="M41 24l10-3m-10 9 10-3m-10 9 10-3"/>
  </>,
  obj_store_01: <>
    <path fill="#9e6d38" d="M6 35h45v40H6zm45 4h35v36H51zM24 3h44v32H24z"/>
    <path stroke="#d29e61" strokeWidth="5" d="M10 38l36 33m0-33L10 71m46-28 26 28m0-28L56 71M29 7l34 24m0-24L29 31"/>
    <rect x="59" y="46" width="20" height="13" fill="#e6ce98"/><text x="69" y="56" fontSize="10" stroke="none" fill="#3e2d20" textAnchor="middle">27</text>
  </>,
  obj_post_01: <>
    <path fill="#87382b" d="M24 71V20a22 14 0 0 1 44 0v51z"/>
    <path fill="#3d3028" d="M20 68h52v8H20zM19 18h54v5H19zm12 10h30v6H31z"/>
    <rect x="33" y="41" width="26" height="17" fill="#fae3af"/>
    <path fill="none" stroke="#8a4c25" d="M33 41l13 11 13-11"/>
    <path stroke="#e0ab68" d="M27 24h38m-38 41h38"/>
  </>,
};

export default function SceneProp({ id }) {
  if (!Object.hasOwn(drawings,id)) return null;
  return <svg className="scene-prop" aria-hidden="true" viewBox="0 0 92 80" stroke="#37231b" strokeWidth="2.5" strokeLinejoin="round">
    <ellipse cx="46" cy="75" rx="43" ry="4" fill="#170e0ab0" stroke="none"/>
    {drawings[id]}
  </svg>;
}
