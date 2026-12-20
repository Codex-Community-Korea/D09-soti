import * as T from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

const vertexShader = `
  varying vec2 vUv;
  void main(){
    vUv=uv;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }`;

export function createFilm(renderer,scene,camera,enclosed) {
  const composer = new EffectComposer(renderer);
  // EffectComposer alternates its render targets after each shader pass.
  for(const target of [composer.readBuffer,composer.writeBuffer]) {
    target.depthTexture=new T.DepthTexture(target.width,target.height);
  }
  const render = new RenderPass(scene,camera);
  const finish = new ShaderPass({
    uniforms: { tDiffuse:{value:null}, pixel:{value:new T.Vector2()}, time:{value:0},
      tDepth:{value:null}, clipRange:{value:new T.Vector2(camera.near,camera.far)},
      focalDepth:{value:0}, enclosed:{value:Number(enclosed)},
      closeup:{value:0}, pulse:{value:0}, grain:{value:.03} },
    vertexShader,
    fragmentShader:`
      uniform sampler2D tDiffuse;
      uniform sampler2D tDepth;
      uniform vec2 clipRange;
      uniform float focalDepth,enclosed;
      uniform vec2 pixel;
      uniform float time,closeup,pulse,grain;
      varying vec2 vUv;
      float random(vec2 p){
        vec3 a=fract(vec3(p.xyx)*.1031);
        a+=dot(a,a.yzx+33.33);
        return fract((a.x+a.y)*a.z);
      }
      void main(){
        vec2 d=vUv-.5;
        float r=length(d);
        vec2 uv=vUv+d*pulse*.023*sin(53.*r-time*17.);
        float depth=mix(clipRange.x,clipRange.y,texture2D(tDepth,uv).x);
        float haze=smoothstep(1.6,7.5,depth-focalDepth);
        float blur=haze*2.3+smoothstep(.37,.52,abs(d.y-.09*closeup))*(1.2+closeup*2.);
        blur+=closeup*smoothstep(.15,.38,length((d-vec2(0.,.18))*vec2(1.45,1.)))*1.85;
        vec3 color=texture2D(tDiffuse,uv).rgb;
        if(blur>.08){
          vec3 sum=color*2.;
          for(int i=0;i<12;i++){
            float a=float(i)*2.39996;
            vec2 tap=vec2(cos(a),sin(a))*sqrt((float(i)+.5)/12.);
            sum+=texture2D(tDiffuse,uv+tap*pixel*blur).rgb;
          }
          color=sum/14.;
        }
        color.r=mix(color.r,texture2D(tDiffuse,uv+pixel*4.).r,pulse);
        color=mix(color,vec3(.20,.215,.26),.105*haze);
        vec2 border=smoothstep(vec2(.335),vec2(.515),abs(d));
        color*=1.-.49*smoothstep(.29,.76,r);
        color*=1.-enclosed*(.22*border.x+.16*border.y);
        color+=vec3(.004,.006,.012);
        gl_FragColor=vec4(color,1.);
        #include <colorspace_fragment>
        gl_FragColor.rgb+=grain*(random(gl_FragCoord.xy+floor(time*20.))-.5);
      }`
  });
  composer.addPass(render);
  composer.addPass(finish);
  return {
    resize(w,h){
      composer.setSize(w,h);
      finish.uniforms.pixel.value.set(1/w,1/h);
    },
    draw(time,closeup,pulse,focalDepth){
      finish.uniforms.tDepth.value=composer.readBuffer.depthTexture;
      finish.uniforms.focalDepth.value=focalDepth;
      finish.uniforms.time.value=time;
      finish.uniforms.closeup.value=closeup;
      finish.uniforms.pulse.value=pulse;
      composer.render();
    },
    dispose(){ render.dispose(); finish.dispose(); composer.dispose(); }
  };
}

// The depth passes must discard the same fragments as the lit facade.
export function enableDissolve(mesh,progress) {
  const {map,alphaTest}=mesh.material;
  mesh.customDepthMaterial = new T.MeshDepthMaterial({map,alphaTest,depthPacking:T.RGBADepthPacking});
  mesh.customDistanceMaterial = new T.MeshDistanceMaterial({map,alphaTest});
  for (const material of [mesh.material,mesh.customDepthMaterial,mesh.customDistanceMaterial]) {
    material.onBeforeCompile = shader=>{
      shader.uniforms.rupture = progress;
      shader.fragmentShader = 'uniform float rupture;\n'+shader.fragmentShader.replace(
        '#include <alphatest_fragment>',`
        #include <alphatest_fragment>
        vec2 cog=(vMapUv-vec2(.51,.4))*vec2(1.32,1.);
        float tooth=smoothstep(-.25,.25,cos(atan(cog.y,cog.x)*18.));
        float radius=length(cog)-.043*tooth;
        vec2 cell=floor(vMapUv*180.);
        float grit=fract(sin(dot(cell,vec2(12.9898,78.233)))*43758.5453);
        float edge=radius+grit*.057-mix(-.12,1.,rupture);
        if(edge<0.)discard;`);
      if(material===mesh.material) {
        shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
          outgoingLight+=vec3(3.2,.085,.012)*(1.-smoothstep(0.,.065,edge))*step(.001,rupture);
          #include <opaque_fragment>`);
      }
    };
  }
}
