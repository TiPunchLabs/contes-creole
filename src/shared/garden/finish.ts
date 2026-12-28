import * as THREE from "three";
import { breath } from "../breath";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";

/** Materials whose shaders are asked for between two frames of the page. */
const AT_ONCE = 8;

export type FinishQuality = "high" | "low";

/** Lighter brush for touch devices and very dense screens. */
export function finishQuality(coarsePointer: boolean, pixelRatio: number): FinishQuality {
  return coarsePointer || pixelRatio > 2 ? "low" : "high";
}

const VERTEX = `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`;

// One brush for the whole sheet, so painted cut-outs and lit volumes end in the same hand: a small
// round stroke whose edges wander with the paper's tooth, pigment pooled along value edges,
// granulation in the darks. The grain is a painted, static texture: nothing crawls between frames.
const FRAGMENT = `uniform sampler2D tDiffuse; uniform sampler2D uGrain; uniform vec2 uTexel; uniform float uAspect; uniform vec3 uPaper; varying vec2 vUv;
  #ifdef LIGHT
  // A phone's brush: the calmest of four corners, each read in four smoothed samples.
  void corner(vec2 uv,vec2 way,inout vec3 best,inout float least){
    vec3 m=vec3(0.); vec3 s=vec3(0.);
    for(int j=0;j<2;j++){ for(int i=0;i<2;i++){
      vec3 c=sqrt(max(texture2D(tDiffuse,uv+way*(vec2(float(i),float(j))*1.5+.25)*uTexel).rgb,0.)); m+=c; s+=c*c; } }
    m*=.25; vec3 v=abs(s*.25-m*m); float e=v.r+v.g+v.b;
    if(e<least){ least=e; best=m; } }
  vec3 stroke(vec2 uv){
    vec3 best=vec3(0.); float least=1e9;
    corner(uv,vec2(1.,1.),best,least); corner(uv,vec2(-1.,1.),best,least);
    corner(uv,vec2(1.,-1.),best,least); corner(uv,vec2(-1.,-1.),best,least);
    return best*best; }
  #else
  // Generalised Kuwahara: eight soft overlapping sectors instead of four squares, so a stroke has
  // a round tip and follows the form. Values are compared after a square root: darks keep detail.
  vec3 stroke(vec2 uv){
    vec4 m[8]; vec3 s[8]; for(int k=0;k<8;k++){ m[k]=vec4(0.); s[k]=vec3(0.); }
    const float zeta=2./float(RADIUS); const float eta=(zeta+.38268)/.85355;
    for(int j=-RADIUS;j<=RADIUS;j++){ for(int i=-RADIUS;i<=RADIUS;i++){
      vec2 v=vec2(float(i),float(j))/float(RADIUS); float r2=dot(v,v); if(r2>1.05) continue;
      vec3 c=sqrt(max(texture2D(tDiffuse,uv+vec2(float(i),float(j))*uTexel*SPREAD).rgb,0.));
      float w[8]; float z; float xx=zeta-eta*v.x*v.x; float yy=zeta-eta*v.y*v.y;
      z=max(0.,v.y+xx); w[0]=z*z; z=max(0.,-v.x+yy); w[2]=z*z; z=max(0.,-v.y+xx); w[4]=z*z; z=max(0.,v.x+yy); w[6]=z*z;
      vec2 d=.70711*vec2(v.x-v.y,v.x+v.y); xx=zeta-eta*d.x*d.x; yy=zeta-eta*d.y*d.y;
      z=max(0.,d.y+xx); w[1]=z*z; z=max(0.,-d.x+yy); w[3]=z*z; z=max(0.,-d.y+xx); w[5]=z*z; z=max(0.,d.x+yy); w[7]=z*z;
      float sum=w[0]+w[1]+w[2]+w[3]+w[4]+w[5]+w[6]+w[7]; float g=exp(-3.125*r2)/max(sum,1e-5);
      for(int k=0;k<8;k++){ float wk=w[k]*g; m[k]+=vec4(c*wk,wk); s[k]+=c*c*wk; } } }
    vec4 o=vec4(0.);
    for(int k=0;k<8;k++){ vec3 mean=m[k].rgb/max(m[k].a,1e-5); vec3 var=abs(s[k]/max(m[k].a,1e-5)-mean*mean);
      float w=1./(1.+pow(min(900.*(var.r+var.g+var.b),24.),4.)); o+=vec4(mean*w,w); }
    vec3 r=o.rgb/max(o.a,1e-6); return r*r; }
  #endif
  float luma(vec3 c){ return dot(c,vec3(.299,.587,.114)); }
  void main(){
    vec2 g=vUv*vec2(uAspect,1.)*3.2;
    vec3 tooth=texture2D(uGrain,g).rgb;
    vec2 wander=(texture2D(uGrain,g*.31).gb-.5)*uTexel*4.;
    vec4 raw=texture2D(tDiffuse,vUv);
    // Additive lights (halos, sparks) can push the mask past 1 in a float target.
    raw.a=clamp(raw.a,0.,1.);
    vec3 c=mix(raw.rgb,stroke(vUv+wander),raw.a);
    float l0=luma(texture2D(tDiffuse,vUv+vec2(uTexel.x*2.,0.)).rgb);
    float l1=luma(texture2D(tDiffuse,vUv-vec2(uTexel.x*2.,0.)).rgb);
    float l2=luma(texture2D(tDiffuse,vUv+vec2(0.,uTexel.y*2.)).rgb);
    float l3=luma(texture2D(tDiffuse,vUv-vec2(0.,uTexel.y*2.)).rgb);
    // Only a real edge pools pigment: a star or a spark is gone again a few pixels away.
    vec2 far=uTexel*7.;
    float f0=luma(texture2D(tDiffuse,vUv+vec2(far.x,0.)).rgb)-luma(texture2D(tDiffuse,vUv-vec2(far.x,0.)).rgb);
    float f1=luma(texture2D(tDiffuse,vUv+vec2(0.,far.y)).rgb)-luma(texture2D(tDiffuse,vUv-vec2(0.,far.y)).rgb);
    float edge=clamp(length(min(abs(vec2(l0-l1,l2-l3)),abs(vec2(f0,f1))*1.4))*5.,0.,1.);
    // Pigment pools on the dark side of an edge; small lights (stars, sparks) are left alone.
    edge*=1.-smoothstep(0.,.06,luma(raw.rgb)-(l0+l1+l2+l3)*.25);
    c*=1.-edge*(.3+.4*tooth.b)*raw.a;
    float l=luma(c);
    c*=1.-(tooth.r-.5)*.2*(1.-.55*l);
    c*=1.+(tooth.g-.5)*.07;
    // Dry brush: where a light wash crosses the tooth, specks of bare paper show through.
    float bare=smoothstep(.74,.93,tooth.r)*smoothstep(.25,.8,l)*raw.a;
    c=mix(c,max(c,uPaper*(.55+.45*l)),bare*.32);
    c=mix(c,c*uPaper,.14);
    // Bright lights roll off instead of clipping to flat yellow; the sheet's corners sit back.
    c=mix(c,.7+.3*(1.-exp(-(c-.7)/.3)),step(.7,c));
    vec2 q=(vUv-.5)*vec2(1.05,1.); c*=1.-.34*smoothstep(.16,.62,dot(q,q));
    gl_FragColor=vec4(c,1.); }`;

// Page change: the picture of the page just left stays on the sheet and the new page soaks through
// it, as a wet wash eats into a dry one. The edge follows the paper's tooth (large blotches, fine
// grain), runs across the sheet the way the pages turn, and carries a darker rim of pooled pigment.
// `uPlain` is the reduced-motion version: an even cross-fade, no travelling edge.
const WASH_FRAGMENT = `uniform sampler2D uHeld; uniform sampler2D uGrain; uniform float uAspect; uniform float uLeft; uniform float uWay; uniform float uPlain; varying vec2 vUv;
  void main(){
    vec3 held=texture2D(uHeld,vUv).rgb;
    vec2 g=vUv*vec2(uAspect,1.);
    float blot=texture2D(uGrain,g*.11+.17).r*.7+texture2D(uGrain,g*.47).g*.22+texture2D(uGrain,g*2.3).b*.08;
    float across=uWay>0.?1.-vUv.x:vUv.x;
    float n=clamp((blot*.5+across*.5-.14)/.72,0.,1.);
    float soft=.11;
    float t=(1.-uLeft)*(1.+2.*soft)-soft;
    float a=mix(smoothstep(t-soft,t+soft,n),uLeft,uPlain);
    float rim=a*(1.-a)*4.*(1.-uPlain);
    held*=1.-.3*rim;
    gl_FragColor=vec4(held,a); }`;

/**
 * The sheet's finish: renders the scene, then lays the brush, the pooled edges and the paper's
 * tooth over the whole picture. Owns its render targets.
 */
export function createFinish(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.Camera,
  grain: THREE.Texture,
  quality: FinishQuality,
): {
  /**
   * Prepares the scene as `render` draws it: its textures go to the graphics card one at a time and
   * its shaders are compiled aside, so that the page still answers and the first picture and the
   * first page change do not stall.
   */
  warm(textures: readonly THREE.Texture[]): Promise<void>;
  /** Keeps the picture now on the screen, for the next page to soak through (`render`'s `left`). */
  hold(): void;
  /**
   * Draws the frame. `left` (1 → 0) is how much of the held picture remains over it; `way` is +1
   * towards the next page, −1 back; `plain` asks for an even cross-fade.
   */
  render(left?: number, way?: number, plain?: boolean): void;
  dispose(): void;
} {
  const target = new THREE.WebGLRenderTarget(1, 1, {
    type: THREE.HalfFloatType,
    samples: quality === "high" ? 4 : 0,
  });
  const composer = new EffectComposer(renderer, target);
  // The scene is drawn into the read buffer, the brush into the other: a flat picture, which needs
  // neither samples nor depth. Every frame swaps them twice, so each keeps its part.
  composer.writeBuffer.samples = 0;
  composer.writeBuffer.depthBuffer = false;
  const brush = new ShaderPass({
    uniforms: {
      tDiffuse: { value: null },
      uGrain: { value: grain },
      uTexel: { value: new THREE.Vector2(1 / 1024, 1 / 1024) },
      uAspect: { value: 1 },
      uPaper: { value: new THREE.Color("#fbf1df") },
    },
    defines: quality === "high" ? { RADIUS: 3, SPREAD: "1.15" } : { LIGHT: 1 },
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
  });
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(brush);
  composer.addPass(new OutputPass());
  const size = new THREE.Vector2();
  let width = 0;
  let height = 0;
  let density = 0;
  let held: THREE.FramebufferTexture | null = null;
  const wash = new THREE.ShaderMaterial({
    uniforms: {
      uHeld: { value: null },
      uGrain: { value: grain },
      uAspect: { value: 1 },
      uLeft: { value: 0 },
      uWay: { value: 1 },
      uPlain: { value: 0 },
    },
    vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`,
    fragmentShader: WASH_FRAGMENT,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  });
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), wash);
  sheet.frustumCulled = false;
  const overlay = new THREE.Scene();
  overlay.add(sheet);
  const flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const buffer = new THREE.Vector2();
  return {
    async warm(textures) {
      for (const texture of textures) {
        renderer.initTexture(texture);
        await breath();
      }
      // A shader depends on where it draws: into the sheet, not on the screen.
      renderer.setRenderTarget(composer.readBuffer);
      // A few materials at a time first: all at once they hold the graphics card, and the page's
      // own movements with it, for as long as they take.
      const seen = new Set<string>();
      const kinds: THREE.Object3D[] = [];
      scene.traverse((object) => {
        const { material, type } = object as THREE.Mesh;
        if (!material || object.children.length) return;
        const key = `${type} ${[material]
          .flat()
          .map(({ uuid }) => uuid)
          .join(" ")}`;
        if (!seen.has(key)) kinds.push(object);
        seen.add(key);
      });
      for (let i = 0; i < kinds.length; i += AT_ONCE) {
        renderer.setRenderTarget(composer.readBuffer);
        for (const object of kinds.slice(i, i + AT_ONCE)) renderer.compile(object, camera, scene);
        renderer.setRenderTarget(null);
        renderer.getContext().flush();
        await breath();
      }
      renderer.setRenderTarget(composer.readBuffer);
      const compiled = renderer.compileAsync(scene, camera);
      renderer.setRenderTarget(null);
      await compiled;
    },
    hold() {
      renderer.getDrawingBufferSize(buffer);
      if (!held || held.image.width !== buffer.x || held.image.height !== buffer.y) {
        held?.dispose();
        held = new THREE.FramebufferTexture(buffer.x, buffer.y);
        wash.uniforms.uHeld.value = held;
      }
      renderer.setRenderTarget(null);
      renderer.copyFramebufferToTexture(held);
    },
    render(left = 0, way = 1, plain = false) {
      renderer.getSize(size);
      const ratio = renderer.getPixelRatio();
      if (size.x !== width || size.y !== height || ratio !== density) {
        width = size.x;
        height = size.y;
        density = ratio;
        composer.setPixelRatio(ratio);
        composer.setSize(width, height);
        brush.uniforms.uTexel.value.set(1 / (width * ratio), 1 / (height * ratio));
        brush.uniforms.uAspect.value = width / height;
      }
      composer.render();
      // A screen resized or turned since the picture was held: nothing sensible to soak through.
      renderer.getDrawingBufferSize(buffer);
      if (left <= 0 || !held || held.image.width !== buffer.x || held.image.height !== buffer.y) {
        return;
      }
      wash.uniforms.uLeft.value = left;
      wash.uniforms.uWay.value = way;
      wash.uniforms.uPlain.value = plain ? 1 : 0;
      wash.uniforms.uAspect.value = size.x / size.y;
      const auto = renderer.autoClear;
      renderer.autoClear = false;
      renderer.setRenderTarget(null);
      renderer.render(overlay, flat);
      renderer.autoClear = auto;
    },
    dispose() {
      for (const pass of composer.passes) pass.dispose();
      composer.dispose();
      target.dispose();
      held?.dispose();
      wash.dispose();
      sheet.geometry.dispose();
    },
  };
}
