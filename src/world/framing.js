import * as T from 'three';

// In this orthographic view a floor step of depth units occupies one image pixel.
// Raising and moving a vertex toward the camera in this ratio preserves its projection.
export function curvedSurface(width, height, unit, depth, bend) {
  const geometry = new T.PlaneGeometry(width/unit,height/unit,40,96);
  const p = geometry.attributes.position;
  const slope = Math.sqrt(depth*depth-1);
  for (let i=0;i<p.count;i++) {
    const row = height*(1-geometry.attributes.uv.getY(i));
    const rise = Math.max(0,bend-row)**2/(2*bend);
    p.setXYZ(i,p.getX(i),rise/unit,(row*depth+rise*slope)/unit);
  }
  geometry.computeVertexNormals();
  return geometry;
}

export function frameMap(camera, area, target, aspect, zoom) {
  const {left,width,height,unit,depth,room} = area;
  const span = Math.min(width-2,(height-2)*aspect,(room?540:700)*aspect,room?width:1440)/zoom;
  const halfX = span/2, halfY = halfX/aspect;
  const x = T.MathUtils.clamp(target.x,left+halfX+1,left+width-halfX-1);
  const y = T.MathUtils.clamp(target.y,halfY+1,height-halfY-1);
  const sin = 1/depth, cos = Math.sqrt(1-sin*sin);
  const distance = room?16:20;
  camera.position.set(x/unit,distance*sin,y*depth/unit+distance*cos);
  camera.lookAt(x/unit,0,y*depth/unit);
  if (camera.right!==halfX/unit || camera.top!==halfY/unit) {
    camera.left=-(camera.right=halfX/unit);
    camera.bottom=-(camera.top=halfY/unit);
    camera.updateProjectionMatrix();
  }
  camera.updateMatrixWorld();
  return {x,y,distance};
}

// Warp only the distant part of the painting. Fade to zero at its sides and
// before the walkable floor so the painted ground and hit targets stay registered.
export function distantLayer(material, area, bend) {
  const offset = new T.Vector2();
  material.onBeforeCompile = shader => {
    shader.uniforms.distantOffset = {value: offset};
    shader.vertexShader = 'uniform vec2 distantOffset;\n'+shader.vertexShader.replace(
      '#include <uv_vertex>', `#include <uv_vertex>
        float farWeight = smoothstep(0.,1.,1.-(1.-uv.y)*${(area.height/bend).toFixed(6)});
        vMapUv += distantOffset * farWeight * uv * (1.-uv) * 4.;`);
  };
  material.customProgramCacheKey = () => 'distant-'+area.height+'-'+bend;
  return offset;
}
