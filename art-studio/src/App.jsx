import { useEffect, useRef, useState } from 'react';
import WorldMapViewer, { Compass } from './components/map/WorldMapViewer.jsx';
import world from './data/mapLayout.json' with { type:'json' };
import characters from './data/characters.json';

const assetBase = import.meta.env.BASE_URL + 'assets/';
const objectLabels = Object.fromEntries(Object.values(world.zones).flatMap(zone => zone.objects.map(object => [object.id,object.label])));
const icons = { spark:'반짝임', board:'게시판', gear:'톱니바퀴', mail:'우편함', crate:'나무 상자', tea:'찻잔', lamp:'가로등', cobble:'돌길 타일' };

function GearLoader() {
  return <svg className="gear-loader" viewBox="0 0 40 40" aria-hidden="true">
    <path d="m17 2 6 0 1 5 3 1 4-3 4 4-3 4 1 3 5 1v6l-5 1-1 3 3 4-4 4-4-3-3 1-1 5h-6l-1-5-3-1-4 3-4-4 3-4-1-3-5-1v-6l5-1 1-3-3-4 4-4 4 3 3-1z" fill="none" stroke="currentColor" strokeWidth="2"/>
    <circle cx="20" cy="20" r="8" fill="none" stroke="currentColor" strokeWidth="2"/>
  </svg>;
}

function Gallery({manifest,error,onOpen}) {
  const [group,setGroup] = useState('scenes');
  const [mood,setMood] = useState('neutral');
  let items = [];
  if (manifest && group === 'scenes') {
    items = Object.entries(world.zones).map(([id,zone])=>({id,label:zone.name,path:manifest.backgrounds[id],description:zone.description}));
  }
  if (manifest && group === 'people') {
    items = Object.entries(characters).map(([id,person])=>({id,label:person.name,description:person.role,path:manifest.npcs[id][mood]}));
  }
  if (manifest && group === 'objects') {
    items = Object.entries(icons).map(([id,label])=>({id,label,path:`objects/${id}.svg`}));
  }
  return <section className="gallery-section" aria-label="일러스트 갤러리">
    <div className="gallery-bar">
      <div role="group" aria-label="에셋 종류">
        {[['scenes','장소 배경'],['people','주민 초상화'],['objects','지도 소품']].map(([id,label])=><button key={id} className="index-tab" aria-pressed={group===id} onClick={()=>setGroup(id)}>{label}</button>)}
      </div>
      {group==='people' && <label>표정 <select value={mood} onChange={event=>setMood(event.target.value)}><option value="neutral">기본</option><option value="nervous">동요</option></select></label>}
    </div>
    {error ? <p role="alert">{error}</p> : !manifest ? <div className="gallery-loading" role="status"><GearLoader/> 에셋을 불러오는 중</div> :
      <div className={`gallery-grid gallery-${group}`}>{items.map(item=><button className="asset-card paper-frame" key={item.id} onClick={()=>onOpen(item)}>
        <img src={assetBase+item.path} alt="" loading="lazy"/><span>{item.label}</span>{item.description && <small>{item.description}</small>}
      </button>)}</div>}
  </section>;
}

export default function App() {
  const [page,setPage] = useState('map');
  const [unlocked,setUnlocked] = useState(false);
  const [manifest,setManifest] = useState(null);
  const [error,setError] = useState('');
  const [detail,setDetail] = useState(null);
  const dialog = useRef(null);
  useEffect(()=>{
    const controller=new AbortController();
    fetch(assetBase+'manifest.json',{signal:controller.signal}).then(response=>{
      if (!response.ok) throw new Error('에셋 목록을 불러오지 못했습니다.');
      return response.json();
    }).then(setManifest).catch(error=>{
      if (error.name!=='AbortError') setError('에셋 목록을 불러오지 못했습니다. npm run art를 실행해 주세요.');
    });
    return ()=>controller.abort();
  },[]);
  useEffect(()=>{
    if (detail && !dialog.current.open) dialog.current.showModal();
  },[detail]);

  return <>
    <header className="studio-header">
      <div className="studio-header-inner">
        <div className="studio-brand"><Compass/><div><span>SUBTEXT LAB</span><small>아트 작업실</small></div></div>
        <nav aria-label="아트 작업실 메뉴">
          <button className="index-tab" aria-current={page==='map'?'page':undefined} onClick={()=>setPage('map')}>월드맵</button>
          <button className="index-tab" aria-current={page==='gallery'?'page':undefined} onClick={()=>setPage('gallery')}>일러스트 갤러리</button>
        </nav>
      </div>
    </header>
    <main className="studio-main">
      <div className="studio-title">
        <div className="studio-kicker"><span aria-hidden="true">✦</span> THE UNSPOKEN VILLAGE <span aria-hidden="true">✦</span></div>
        <h1>{page==='map'?'말하지 않은 마을':'일러스트 갤러리'}</h1>
        <p>{page==='map'?'중앙 광장에서 출발해 마을 곳곳을 걸어 보세요.':'구역 배경, 주민의 표정, 지도 소품을 살펴보세요.'}</p>
      </div>
      <section hidden={page!=='map'} aria-label="월드맵">
        <WorldMapViewer autoFocus={page==='map'} unlockedZones={unlocked?['attic']:[]} onInteractNPC={id=>setDetail({
          label:characters[id].name,description:characters[id].role,
          path:manifest?.npcs[id].neutral??`npcs/${id}_neutral.svg`,portrait:true,
        })} onInspectObject={id=>setDetail({label:objectLabels[id],description:'월드맵 조사 포인트'})}/>
        <div className="studio-options">
          <label><input type="checkbox" checked={unlocked} onChange={event=>setUnlocked(event.target.checked)}/> 최상층 열기</label>
          <span>프리뷰에서 계단을 테스트하는 설정</span>
        </div>
      </section>
      {page==='gallery' && <Gallery manifest={manifest} error={error} onOpen={setDetail}/>}
    </main>
    <dialog className="studio-dialog parchment-dialog paper-frame" ref={dialog} onClose={()=>setDetail(null)} aria-labelledby="art-detail-title">
      {detail && <><h2 id="art-detail-title">{detail.label}</h2>
        {detail.path && <img className={detail.portrait || detail.path.startsWith('npcs/')?'dialog-portrait':undefined} src={assetBase+detail.path} alt={detail.label}/>}
        {detail.description && <p>{detail.description}</p>}
        <form method="dialog"><button className="wax-seal">닫기</button></form>
      </>}
    </dialog>
  </>;
}
