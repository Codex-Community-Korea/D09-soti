import { belfry } from './belfry.js';
import * as T from 'three';
import { props } from '../data/diorama.js';
import { cutout, frame, glowMap, interior, paving, texture } from './art.js';
import { createFilm, enableDissolve } from './film.js';
import { particles } from './particles.js';
import { bounds, roomSize } from '../adapters/villageLayout.js';
import { behindLamp, lampWarmth, plazaLamp } from '../adapters/Diorama.jsx';
import { lightweightScenery } from '../adapters/Atmosphere.jsx';
import { curvedSurface, distantLayer, frameMap } from './framing.js';

const trail = { down:[-32,-25], up:[28,28], left:[43,-7], right:[-43,-7] };
const ease = (dt,rate)=>1-Math.exp(-rate*dt);
const lerp = T.MathUtils.lerp;

export function createWorld(canvas, images, initial, controls) {
  const {room, markers} = initial;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const still = reduced || lightweightScenery();
  const renderer=new T.WebGLRenderer({canvas,alpha:false,powerPreference:'high-performance'});
  renderer.debug.onShaderError=(_gl,program)=>{throw Error(_gl.getProgramInfoLog(program)||'WebGL shader compilation failed');};
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  const scene=new T.Scene();
  const camera=new T.OrthographicCamera(-1,1,1,-1,.1,64);
  scene.background=new T.Color(room?0x18131a:0x263647);
  scene.fog=new T.FogExp2(room?0x756c72:0x59647c,.014);
  const film=createFilm(renderer,scene,camera,Boolean(room));
  const unit=room?43:69;
  const depth=room?1.34:1.42;
  const vertical=1.23;
  const worldX=x=>x/unit, worldZ=y=>y*depth/unit;
  const glow=texture(glowMap());
  const progress={value:0};
  const people=new Map(), lights=[], trees=[], flags=[];
  let tower,clock,plazaPost;

  function mesh(image,w,h,x,y,z,ground=false) {
    const map=texture(image);
    const material=new T.MeshStandardMaterial({map,roughness:.9,metalness:0,
      alphaTest:ground?0:.45,side:ground?T.FrontSide:T.DoubleSide});
    const obj=new T.Mesh(new T.PlaneGeometry(w,h),material);
    obj.position.set(x,y,z);
    obj.receiveShadow=true;
    obj.castShadow=!ground;
    if(ground) obj.rotation.x=-Math.PI/2;
    scene.add(obj);
    return obj;
  }

  function lamp(x,y,z,intensity,onTower=false) {
    const position=new T.Vector3(x,y,z+.14);

    const halo=new T.Sprite(new T.SpriteMaterial({
      map:glow, color:0xff9d39, opacity:.62, blending:T.AdditiveBlending,
      transparent:true,depthWrite:false
    }));
    halo.position.copy(position);
    halo.scale.setScalar(intensity>4?2.3:1.65);
    scene.add(halo);
    lights.push({position,intensity,halo,onTower});
  }

  const art=room?interior(images,room):paving(images);
  const pixels=room?art.width/roomSize.width:1;
  const area={left:room?0:bounds.left,width:art.width/pixels,height:art.height/pixels,unit,depth,room};
  const bend=room?160:85;
  const surface=curvedSurface(area.width,area.height,unit,depth,bend);
  const map=texture(art);
  map.minFilter=T.LinearMipmapLinearFilter;
  map.magFilter=T.LinearFilter;
  map.generateMipmaps=true;
  const ground=new T.Mesh(surface,new T.MeshStandardMaterial({map,roughness:.95}));
  ground.position.x=worldX(area.left+area.width/2);
  ground.receiveShadow=true;
  scene.add(ground);
  const drift=distantLayer(ground.material,area,initial.sceneId==='zone_harbor'?215:bend);
  if(room) {
    for(const x of [115,605]) lamp(x/unit,1.7,worldZ(210),7);
    lamp(362/unit,3.8,worldZ(350),12);
  } else {
    ground.material.color.set(0xced1da);
    ground.material.bumpMap=ground.material.map;
    ground.material.bumpScale=.012;
    for(const item of props) {
      const {x,y,width,height,style,kind}=item;
      const h=height*vertical/unit;
      const obj=mesh(cutout(images,item),width/unit,h,worldX(x),
        -style.top*vertical/unit-h/2,worldZ(y));
      obj.userData.kind=kind;
      if(item===plazaLamp) {
        // Draw after the opaque hero, retaining the depth test so walking in front hides the pole.
        plazaPost=obj;
        obj.material.transparent=true;
        obj.material.forceSinglePass=true;
      }
      if(kind==='tree') trees.push(obj);
      if(kind==='flag') flags.push(obj);
      if(kind==='tower'){
        tower=obj;
        enableDissolve(obj,progress);
        clock=belfry(scene,unit,vertical,obj.position.z);
      }
      for(const [u,v] of item.lights) {
        if(kind==='lamp' || kind==='tower')
          lamp(worldX(x+u-width/2),-(style.top+v)*vertical/unit,worldZ(y),kind==='lamp'?1.65:2.1,kind==='tower');
      }
    }
  }

  const sky=new T.HemisphereLight(0xdbe3fb,0xb8a9c8,1.55);
  const sun=new T.DirectionalLight(0xffede0,1.07);
  sun.castShadow=true;
  sun.shadow.mapSize.set(1024,1024);
  Object.assign(sun.shadow.camera,{left:-12,right:12,top:12,bottom:-12,near:.5,far:45});
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias=.016;
  sun.shadow.bias=-.00025;
  scene.add(sky,sun,sun.target);
  // Keep the number of active lights constant to avoid recompiling PBR shaders.
  const pool=Array.from({length:Math.min(lights.length,9)},(_,i)=>{
    const point=new T.PointLight(0xffaa44,0,room?8:5,2);
    if(!i) {
      point.castShadow=true;
      point.shadow.mapSize.set(256,256);
      point.shadow.bias=-.003;
      point.shadow.normalBias=.014;
    }
    scene.add(point);
    return point;
  });

  function actor(image,w,h) {
    const height=h*vertical/unit;
    const obj=mesh(image,w/unit,height,0,0,0);
    obj.geometry.translate(0,height/2,0);
    obj.receiveShadow=false;
    obj.material.emissive.set(0x28211f);
    const shade=new T.Mesh(new T.PlaneGeometry(w/unit*1.3,h/unit*.42),
      new T.MeshBasicMaterial({map:glow,color:0x09050a,transparent:true,opacity:.92,depthWrite:false}));
    shade.rotation.x=-Math.PI/2;
    shade.position.y=.012;
    scene.add(shade);
    obj.userData.shade=shade;
    return obj;
  }
  const heroHeight=room?86:70;
  const hero=actor(images['detective-walk'],heroHeight*2/3,heroHeight);
  const ambientTint=hero.material.emissive.clone();
  const lanternTint=new T.Color(0x714020);
  const owl=actor(images['owl-walk'],40,40);
  const scout=actor(images.owl,29,36);
  for(const m of markers.filter(m=>m.kind==='person')){
    const image=images[m.sprite], h=room?75:66;
    const npc=actor(image,h*image.width/image.height,h);
    npc.position.set(worldX(m.x),0,worldZ(m.y));
    people.set(m.id,npc);
  }
  const updateParticles=particles(scene,glow,still);
  const ow={x:initial.view.x-32,y:initial.view.y-25,stride:0};
  const ray=new T.Raycaster(), floor=new T.Plane(new T.Vector3(0,1,0),0);
  const tmp=new T.Vector3();
  function pick(clientX,clientY) {
    const r=canvas.getBoundingClientRect();
    ray.setFromCamera({x:2*(clientX-r.left)/r.width-1,y:1-2*(clientY-r.top)/r.height},camera);
    if(!ray.ray.intersectPlane(floor,tmp)) return null;
    return {x:tmp.x*unit,y:tmp.z*unit/depth};
  }

  let width,height;
  function resize(){
    width=canvas.clientWidth;
    height=canvas.clientHeight;
    if(!width || !height) return;
    const ratio=Math.min(devicePixelRatio,1.5,Math.sqrt(2304000/(width*height)));
    const w=Math.round(width*ratio),h=Math.round(height*ratio);
    renderer.setSize(w,h,false);
    film.resize(w,h);
  }
  const observer=new ResizeObserver(resize);
  observer.observe(canvas);
  resize();

  function labels() {
    for(const el of controls.children) {
      const {x,y,base,person}=el.dataset;
      tmp.set(+x/unit,(base-y)*vertical/unit,worldZ(+base)).project(camera);
      const visible=tmp.z<1 && Math.abs(tmp.x)<1.1 && Math.abs(tmp.y)<1.15;
      el.hidden=!visible;
      if(!visible) continue;
      const px=(tmp.x+1)*width/2, py=(1-tmp.y)*height/2;
      el.style.left=px+'px';
      el.style.top=py+'px';
      if(person){
        tmp.set(+x/unit,(room?75:66)*vertical/unit,worldZ(+base)).project(camera);
        el.style.height=Math.max(28,py-(1-tmp.y)*height/2)+'px';
      }
    }
  }

  let last=0,closeup=0,stage=0,riftAt=null,stageOffset=0;
  const aim=new T.Vector2(), lastFocus=new T.Vector2();
  function render(state,now) {
    if(!width || !height) return;
    const dt=last?Math.min(.08,now-last):0;
    last=now;
    const {view,focus,anomaly,talking,searching,coreCount,heroPose}=state;
    const blend=reduced?1:ease(dt,7);
    closeup=lerp(closeup,talking?1:0,blend);
    stage=lerp(stage,anomaly?1:0,blend);
    const x=worldX(view.x),z=worldZ(view.y);
    const zoom=1+closeup*.26+stage*.08;
    const spanY=Math.min(area.height-2,room?540:700,(room?area.width-2:1440)*height/width)/zoom;
    aim.set(view.x,view.y-spanY*(room ? .17 : .15));
    if(focus){
      lastFocus.set(anomaly?focus.x:(focus.x+view.x)/2,anomaly?205:Math.max(focus.y,view.y)+spanY*.11);
    }
    aim.lerp(lastFocus,Math.max(stage,closeup));
    // Follow the tower face down to the real spawn without moving the player.
    const descent = state.openingCamera?.current ?? 0;
    if (descent) aim.lerp({ x:750, y:114 }, descent);
    const center=frameMap(camera,area,aim,width/height,zoom*(1+descent**2*2.15));
    if(!still) drift.set(
      -((lerp(center.x,view.x,.6)-area.left)/area.width-.5)*.045,
      (lerp(center.y,view.y,.6)/area.height-.5)*.025
    );
    sun.target.position.set(x,0,z);
    sun.position.set(x-6,12,z+6);
    sky.intensity=coreCount>=6?1.03:1.55;
    scene.fog.density=(coreCount>=3 ? .31 : .24)/center.distance;
    for(const source of lights) source.d=source.position.distanceToSquared(sun.target.position);
    lights.sort((a,b)=>a.d-b.d);
    pool.forEach((point,i)=>{
      const source=lights[i];
      point.position.copy(source.position);
      point.intensity=source.intensity*(source.onTower ? 1-progress.value : 1);
    });

    const shift=talking?(focus.x<view.x?1:-1)*Math.max(0,55-Math.abs(focus.x-view.x)):0;
    stageOffset=lerp(stageOffset,shift,blend);
    hero.position.set(x+stageOffset/unit,reduced?0:heroPose.lift*(view.velocity||0)/unit,z);
    if(plazaPost) {
      const footX=view.x+stageOffset;
      const warmth=anomaly ? 0 : lampWarmth(footX,view.y,still);
      hero.material.emissive.lerpColors(ambientTint,lanternTint,warmth);
      plazaPost.material.opacity=!anomaly && behindLamp(footX,view.y) ? .74 : 1;
    }
    hero.userData.step=view.moving?heroPose.step:-1;
    frame(hero.material.map,heroPose.center-96,heroPose.sole-288,192,288,heroPose.mirror);
    for(const npc of people.values()){
      const dx=hero.position.x-npc.position.x;
      if(Math.abs(dx)>.23 && npc.position.distanceTo(hero.position)<2.5)
        npc.scale.x=dx<0?-1:1;
      npc.scale.y=reduced?1:1+.009*Math.sin(now*2+npc.position.x);
    }
    const [ox,oy]=trail[view.look];
    const vx=view.x+ox-ow.x,vy=view.y+oy-ow.y;
    const follow=reduced?1:ease(dt,13.5);
    ow.x+=vx*follow;
    ow.y+=vy*follow;
    ow.stride+=Math.hypot(vx,vy)*follow;
    const col=!reduced && Math.hypot(vx,vy)>1.5?1+Math.floor(ow.stride/16)%2:0;
    const row=view.look==='down'?0:view.look==='up'?2:1;
    frame(owl.material.map,col*418,row*418,418,418,view.look==='left');
    owl.position.set(worldX(ow.x),0,worldZ(ow.y));
    scout.position.copy(owl.position);
    scout.scale.x=view.look==='left'?-1:1;
    owl.visible=!searching && !talking && !anomaly;
    scout.visible=searching && !talking && !anomaly;
    hero.visible=!anomaly;
    for(const [id,npc] of people) npc.visible=!anomaly && (!talking || id===focus.id);
    for(const actor of [hero,owl,scout,...people.values()]){
      const shade=actor.userData.shade;
      shade.visible=actor.visible;
      shade.position.x=actor.position.x;
      shade.position.z=actor.position.z;
    }
    if(!still){
      trees.forEach((obj,i)=>{obj.rotation.z=.012*Math.sin(now*(1+i*.12)+i);});
      flags.forEach((obj,i)=>{obj.rotation.y=.34*Math.sin(now*3+i);});
    }
    if(anomaly==='rupture' && riftAt===null) riftAt=now;
    if(!anomaly) riftAt=null;
    const age=riftAt===null?0:now-riftAt;
    progress.value=anomaly==='witness'?1:Math.min(1,age/1.35);
    if(tower) {
      tower.visible=progress.value<1;
      clock(reduced?0:now,progress.value);
      for(const light of lights) if(light.onTower) light.halo.material.opacity=.44*(1-progress.value);
    }
    updateParticles(hero,tower,now,progress.value);
    if(!anomaly && !talking) labels();
    const focalDepth=center.distance+(center.y-view.y)*Math.sqrt(depth*depth-1)/unit;
    film.draw(reduced?0:now,closeup,reduced || !riftAt?0:Math.exp(-age*3.6),anomaly?center.distance:focalDepth);
  }

  function dispose() {
    observer.disconnect();
    scene.traverse(obj=>{
      obj.geometry?.dispose();
      obj.shadow?.dispose();
      obj.material?.map?.dispose();
      obj.material?.dispose();
      obj.customDepthMaterial?.dispose();
      obj.customDistanceMaterial?.dispose();
    });
    film.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
  }
  return {render,pick,dispose};
}
