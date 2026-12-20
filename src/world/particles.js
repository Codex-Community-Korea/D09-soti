import * as T from 'three';

export function particles(scene, map, reduced) {
  const dust = 24, sand = reduced ? 0 : 1650;
  const count = dust+sand;
  const positions = new Float32Array(count*3).fill(-100);
  const colors = new Float32Array(count*3);
  const geometry = new T.BufferGeometry();
  const batch = new T.Points(geometry,new T.PointsMaterial({
    map, size:.115, transparent:true, vertexColors:true, depthWrite:false,
    blending:T.AdditiveBlending
  }));
  batch.frustumCulled=false;
  geometry.setAttribute('position',new T.BufferAttribute(positions,3));
  geometry.setAttribute('color',new T.BufferAttribute(colors,3));
  scene.add(batch);
  const seeds = Array.from({length:count},(_,i)=>{
    const x=Math.random()-.5,y=Math.random();
    colors.set(i<dust?[.48,.34,.17]:[1,.08+Math.random()*.31,.025],i*3);
    return {x,y,delay:Math.hypot(x*1.32,y-.4)+Math.random()*.06,born:-1};
  });
  let step=-1;
  return (hero,tower,time,progress)=>{
    if(reduced) return;
    const index=hero.userData.step;
    if(index!==step && index>=0) {
      for(let i=0;i<dust/2;i++){
        const p=seeds[i+(index%2)*dust/2];
        p.born=time;
        p.start=hero.position.clone();
      }
    }
    step=index;
    for(let i=0;i<dust;i++){
      const p=seeds[i],age=(time-p.born)*3;
      if(age>=1){positions[3*i+1]=-100;continue;}
      positions.set([p.start.x+p.x*age*.6,.02+p.y*age*.16,p.start.z+p.x*.16],3*i);
      colors.set([.34*(1-age),.24*(1-age),.12*(1-age)],3*i);
    }
    if(tower && (progress>0 || batch.userData.previous>0)){
      for(let i=dust;i<count;i++){
        const p=seeds[i],a=progress*1.12-.12-p.delay;
        if(a<0 || a>.41 || progress>=1){positions[3*i+1]=-100;continue;}
        const width=tower.geometry.parameters.width,height=tower.geometry.parameters.height;
        positions.set([tower.position.x+p.x*width*(1+1.8*a)+a*Math.sin(i),
          tower.position.y+(p.y-.5)*height+a*(2+Math.sin(i*2))-a*a*18,
          tower.position.z+.03+a*Math.cos(i)*2],3*i);
      }
    }
    batch.userData.previous=progress;
    geometry.attributes.position.needsUpdate=true;
    geometry.attributes.color.needsUpdate=true;
  };
}
