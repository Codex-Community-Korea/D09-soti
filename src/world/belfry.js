import * as T from 'three';

// Physical clock hands on the tower and an afterimage left at its former position.
export function belfry(scene,unit,vertical,z) {
  const group=new T.Group();
  group.position.set(750/unit,(345-116)*1500/1536*vertical/unit,z+.03);
  scene.add(group);
  const brass=new T.MeshBasicMaterial({color:0xc79756});
  const ink=new T.MeshBasicMaterial({color:0x39231b});
  const radius=31/unit;
  const face=new T.Mesh(new T.CircleGeometry(radius,48),brass);
  group.add(face);
  function hand(angle,length,width) {
    const g=new T.PlaneGeometry(width*radius,length*radius);
    g.translate(0,length*radius*.41,0);
    const pointer=new T.Mesh(g,ink);
    pointer.position.z=.012;
    pointer.rotation.z=angle;
    group.add(pointer);
    return pointer;
  }
  hand(Math.PI/6,.73,.095);
  const minute=hand(0,.96,.063);
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6;
    hand(a,.14,.055).position.set(-.824*radius*Math.sin(a),.824*radius*Math.cos(a),.01);
  }

  const echo=new T.Mesh(new T.PlaneGeometry(5,5),new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    uniforms:{time:{value:0},fade:{value:0}},
    vertexShader:`
      varying vec2 vUv;
      void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
    `,
    fragmentShader:`
      varying vec2 vUv;
      uniform float time,fade;
      float line(float d){return 1.-smoothstep(.001,.007,abs(d));}
      void main(){
        vec2 p=vUv-.5;
        float r=length(p);
        float a=atan(p.y,p.x)+time*.22;
        float teeth=.342+.032*smoothstep(-.14,.14,cos(a*18.));
        float rings=line(r-teeth)+line(r-.29)+line(r-.136);
        float spokes=step(.14,r)*step(r,.29)*line(sin(4.*a)*r);
        float arc=exp(-abs(r-teeth)*45.);
        float glow=.85*rings+.6*spokes+.52*arc+.12*exp(-r*6.);
        gl_FragColor=vec4(1.,.09,.025,glow*fade);
      }
    `
  }));
  echo.position.set(750/unit,2.08,z+.06);
  scene.add(echo);
  return (time,fade)=>{
    group.visible=fade<.42;
    minute.rotation.z=Math.sin(time*39)*.018*Math.pow(Math.max(0,Math.sin(time*1.7)),16);
    echo.visible=fade>0;
    echo.material.uniforms.fade.value=fade;
    echo.material.uniforms.time.value=time;
  };
}
