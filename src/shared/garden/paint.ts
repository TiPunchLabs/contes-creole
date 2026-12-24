import * as THREE from "three";

/** Warm lights the painted (unlit) layers answer to: hero calabash, lantern, the tree's glow. */
export const GLOW_LIGHTS = 3;
/** Most calabashes in the branches whose light the leaves, bark and ground around them take. */
export const MAX_FRUITS = 24;

/** Uniforms shared by every material of the tale; the world updates them once per frame. */
export interface Wash {
  uGrain: { value: THREE.Texture };
  uTime: { value: number };
  /** Light the painted layers are seen in (the page's key: dusk, night, dawn). */
  uAmbient: { value: THREE.Color };
  uGlowPos: { value: THREE.Vector3[] };
  uGlowCol: { value: THREE.Color[] };
  uGlowRange: { value: number[] };
  /** Aerial perspective: the colour distance fades into, and how fast (per metre). */
  uAir: { value: THREE.Color };
  uAirK: { value: number };
  /** Golden reflections the calabash throws on the bedroom walls (0..1). */
  uShimmer: { value: number };
  /** Foliage sway (0 under reduced motion). */
  uWind: { value: number };
  /** Share of the calabashes in the branches that are lit (0..1), and their look (0 green, 1 gold). */
  uLit: { value: number };
  uGold: { value: number };
  /** Calabashes in the branches: centre (world) and light group (w), and how many there are. */
  uFruits: { value: THREE.Vector4[] };
  uFruitCount: { value: number };
  /** The light running through the tree (page 11): its front, metres from the roots; its strength. */
  uRun: { value: number };
  uRunK: { value: number };
  /** Lamps lit inside the houses, seen through their windows (0..1). */
  uHome: { value: number };
  /** Foot of the tree the running light starts from. */
  uRoot: { value: THREE.Vector3 };
}

/** Creates the shared uniforms around the paper-grain texture. */
export function createWash(grain: THREE.Texture): Wash {
  return {
    uGrain: { value: grain },
    uTime: { value: 0 },
    uAmbient: { value: new THREE.Color(1, 1, 1) },
    uGlowPos: { value: Array.from({ length: GLOW_LIGHTS }, () => new THREE.Vector3()) },
    uGlowCol: { value: Array.from({ length: GLOW_LIGHTS }, () => new THREE.Color(0, 0, 0)) },
    uGlowRange: { value: Array.from({ length: GLOW_LIGHTS }, () => 1) },
    uAir: { value: new THREE.Color(1, 1, 1) },
    uAirK: { value: 0 },
    uShimmer: { value: 0 },
    uWind: { value: 1 },
    uLit: { value: 0 },
    uGold: { value: 0 },
    uFruits: { value: Array.from({ length: MAX_FRUITS }, () => new THREE.Vector4()) },
    uFruitCount: { value: 0 },
    uRun: { value: 0 },
    uRunK: { value: 0 },
    uHome: { value: 0 },
    uRoot: { value: new THREE.Vector3() },
  };
}

/** Soft ramp of the toon shading: many close values, so forms turn like a graded wash. */
export function softRamp(): THREE.DataTexture {
  const values = [84, 112, 140, 168, 192, 214, 232, 246, 255];
  const t = new THREE.DataTexture(new Uint8Array(values), values.length, 1, THREE.RedFormat);
  t.minFilter = THREE.LinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}

/** What a skirt follows (body space): the legs under it, and the way its hem trails. */
export interface Skirt {
  /** Right then left leg: hip, knee and ankle, as they are against a skirt that hangs straight. */
  uHip: { value: THREE.Vector3[] };
  uKnee: { value: THREE.Vector3[] };
  uAnkle: { value: THREE.Vector3[] };
  /** Room a leg takes under the cloth from its axis; 0 for a skirt too wide to be touched. */
  uLegRoom: { value: number };
  /** The hem trails: sideways, along her way (metres) and round her (radians). */
  uTrail: { value: THREE.Vector3 };
  /** What the skirt turns back of the hips' lean, to hang straight down: forward, sideways. */
  uHang: { value: THREE.Vector2 };
  /** Turn of the chest on the hips, which the top of the garment follows. */
  uBend: { value: THREE.Vector3 };
  /** Heights of the hips, of the foot and the top of the bend, and of its middle. */
  uSpine: { value: THREE.Vector4 };
}

/** A skirt at rest. */
export function createSkirt(room: number): Skirt {
  const pair = (): { value: THREE.Vector3[] } => ({
    value: [new THREE.Vector3(), new THREE.Vector3()],
  });
  return {
    uHip: pair(),
    uKnee: pair(),
    uAnkle: pair(),
    uLegRoom: { value: room },
    uTrail: { value: new THREE.Vector3() },
    uHang: { value: new THREE.Vector2() },
    uBend: { value: new THREE.Vector3() },
    uSpine: { value: new THREE.Vector4(0.5, 0.6, 0.8, 0.7) },
  };
}

/**
 * A garment bends with the spine above the waist and hangs from the hips below it. `aHem` is negative
 * on what is not on the trunk (sleeves): those stay with their own bone.
 */
const SUPPLE_PARS = `attribute float aHem; uniform vec2 uHang; uniform vec3 uBend; uniform vec4 uSpine;
vec3 turnAll(vec3 v, vec3 a){ vec3 c=cos(a); vec3 s=sin(a);
  v=vec3(c.z*v.x-s.z*v.y,s.z*v.x+c.z*v.y,v.z);
  v=vec3(c.y*v.x+s.y*v.z,v.y,c.y*v.z-s.y*v.x);
  return vec3(v.x,c.x*v.y-s.x*v.z,s.x*v.y+c.x*v.z); }
vec3 supple(vec3 v, float y, float place){
  if(aHem<0.) return v;
  vec3 h=vec3(0.,uSpine.w*place,0.);
  v=turnAll(v-h,uBend*smoothstep(uSpine.y,uSpine.z,y))+h;
  h.y=uSpine.x*place;
  return turnAll(v-h,vec3(uHang.x,0.,uHang.y)*(1.-smoothstep(uSpine.x-.06,uSpine.x+.12,y)))+h; }
`;

/** What draws the shadow of a garment that bends: its cloth is moved as on the picture. */
export function createGarmentShadow(skirt: Skirt): THREE.MeshDepthMaterial {
  const mat = new THREE.MeshDepthMaterial();
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, skirt);
    sh.vertexShader =
      SUPPLE_PARS +
      sh.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\ntransformed=supple(transformed,position.y,1.);",
      );
  };
  mat.customProgramCacheKey = () => "garment-shadow";
  return mat;
}

export interface WashedOptions {
  color?: THREE.ColorRepresentation;
  map?: THREE.Texture | null;
  vertexColors?: boolean;
  side?: THREE.Side;
  alphaTest?: number;
  /** Pigment granulation in the paper's tooth (0..1). */
  gran?: number;
  /** Pigment pooled at the silhouette (0..1). */
  pool?: number;
  /** Grain scale in object space (repeats per metre). */
  scale?: number;
  /** Uneven drying of the wash: value and warm/cool drift over metres (0..1). */
  vary?: number;
  /** How far the paper's tooth breaks the edge of each shade (0 smooth, 1 ragged). */
  ragged?: number;
  /** Extra shader code; each kind is its own program. */
  kind?: "plain" | "bark" | "wall" | "inner" | "leaves" | "ground" | "gourd" | "gourds" | "dress";
  /** Ground only: the earth texture blended in by the vertex colour. */
  earth?: THREE.Texture;
  /**
   * Share of the sheet's brush this surface takes (1 by default). Faces take little, so the
   * finish never smears eyes and mouths; the value travels in the frame's alpha.
   */
  brush?: number;
  /** Sky light caught on the outline (0..1): figures stand out from the dark behind them. */
  rim?: number;
  /** Dresses only: what the skirt follows. */
  skirt?: Skirt;
  /** Hero calabash only: its own light (0..1). */
  glow?: { value: number };
}

/** Light the lit calabashes and the running light lay on a vertex: x fruits, y the runner's front. */
const FRUIT_PARS = `
uniform vec4 uFruits[${MAX_FRUITS}]; uniform int uFruitCount; uniform float uLit; uniform float uGold;
uniform float uRun; uniform vec3 uRoot; varying vec2 vFruit; varying vec3 vPlace;
`;
const FRUIT_VERTEX = `
{ vec3 fw=(modelMatrix*vec4(transformed,1.)).xyz; vPlace=fw; float sum=0.;
  for(int i=0;i<uFruitCount;i++){ vec4 fr=uFruits[i];
    float on=smoothstep(fr.w*.72,fr.w*.72+.28,uLit)*step(.001,uLit);
    float d=distance(fw,fr.xyz); sum+=on/(1.+7.*d*d)*(1.-smoothstep(1.4,2.6,d)); }
  vec3 fromRoot=fw-uRoot;
  vFruit=vec2(sum*uGold,fromRoot.y*.9+length(fromRoot.xz)*.75); }
`;

const WASH_PARS = `
varying vec2 vFruit; varying vec3 vPlace; uniform float uRun; uniform float uRunK;
uniform sampler2D uGrain; uniform float uGran; uniform float uPool; uniform float uWcScale; uniform float uVary;
uniform vec3 uAir; uniform float uAirK; uniform float uRim; uniform vec3 uAmbient;
varying vec3 vWcP; varying vec3 vWcN;
float wcGrain(vec3 p, vec3 n){ vec3 w=abs(n)+1e-3; w/=w.x+w.y+w.z;
  return texture2D(uGrain,p.yz).r*w.x+texture2D(uGrain,p.xz).r*w.y+texture2D(uGrain,p.xy).r*w.z; }
`;

/** Granulation and pooled edges, applied to the lit colour just before it is written. */
const WASH_FRAGMENT = `
{ vec3 wp=vWcP*uWcScale; float wg=wcGrain(wp,vWcN); float wb=texture2D(uGrain,wp.xz*.19+wp.y*.13).g;
  float wf=1.-clamp(dot(normalize(normal),normalize(vViewPosition)),0.,1.);
  // The wash dried unevenly: slow blooms of value, drifting a little warm or cool.
  float wv=texture2D(uGrain,vWcP.xz*.05+vWcP.y*.07).g; float wu=texture2D(uGrain,vWcP.zx*.021+vWcP.y*.03+.37).g;
  float drift=(wv-.5)*.6+(wu-.5)*.7;
  outgoingLight*=1.+uVary*drift*.55;
  outgoingLight*=mix(vec3(1.),vec3(1.07,1.,.9),clamp(.5+drift*uVary*1.6,0.,1.))*mix(1.,.97,uVary);
  outgoingLight*=1.+uGran*((wg-.5)*1.1+(wb-.5)*.5);
  outgoingLight*=1.-uPool*smoothstep(.5,1.,wf+(wg-.5)*.4);
  // Sky light on the upper edge of a figure.
  outgoingLight+=uAmbient*uRim*smoothstep(.55,.95,wf)*clamp(.45+.55*normal.y,0.,1.);
  // Distance takes the colour of the air: far planes go lighter and bluer, near ones stay rich.
  outgoingLight=mix(outgoingLight,uAir,1.-exp(-length(vViewPosition)*uAirK)); }
`;

/**
 * The shade of a form is laid as washes: its steps follow the paper's tooth instead of a clean
 * line. The normal used for lighting is nudged by the grain, fixed to the object.
 */
const RAGGED_FRAGMENT = `
{ vec3 rp=vWcP*uWcScale*1.7; vec3 rn=abs(vWcN)+1e-3; rn/=rn.x+rn.y+rn.z;
  vec2 rg=texture2D(uGrain,rp.yz).gb*rn.x+texture2D(uGrain,rp.xz).gb*rn.y+texture2D(uGrain,rp.xy).gb*rn.z;
  normal=normalize(normal+vec3(rg-.5,0.)*uRagged*.9); }
`;

/**
 * A lit, painted surface: soft toon shading, the painted texture, pigment granulation fixed to the
 * object (it never crawls on screen) and a darker pooled edge where the form turns away.
 */
export function washed(
  wash: Wash,
  ramp: THREE.Texture,
  options: WashedOptions = {},
): THREE.MeshToonMaterial {
  const { gran = 0.35, pool = 0.22, scale = 1.6, kind = "plain", brush = 1, vary = 0.5 } = options;
  const ragged = options.ragged ?? 0.5;
  const mat = new THREE.MeshToonMaterial({
    color: new THREE.Color(options.color ?? "#ffffff"),
    map: options.map ?? null,
    gradientMap: ramp,
    vertexColors: options.vertexColors ?? false,
    side: options.side ?? THREE.FrontSide,
    alphaTest: options.alphaTest ?? 0,
  });
  const glow = options.glow ?? { value: 0 };
  const skirt = options.skirt ?? createSkirt(0);
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uGrain = wash.uGrain;
    sh.uniforms.uGran = { value: gran };
    sh.uniforms.uPool = { value: pool };
    sh.uniforms.uWcScale = { value: scale };
    sh.uniforms.uTime = wash.uTime;
    sh.uniforms.uWind = wash.uWind;
    sh.uniforms.uLit = wash.uLit;
    sh.uniforms.uGold = wash.uGold;
    sh.uniforms.uGlow = glow;
    sh.uniforms.uBrush = { value: brush };
    sh.uniforms.uVary = { value: vary };
    sh.uniforms.uRagged = { value: ragged };
    sh.uniforms.uAir = wash.uAir;
    sh.uniforms.uAirK = wash.uAirK;
    sh.uniforms.uShimmer = wash.uShimmer;
    sh.uniforms.uGlowPos = wash.uGlowPos;
    sh.uniforms.uGlowCol = wash.uGlowCol;
    sh.uniforms.uGlowRange = wash.uGlowRange;
    sh.uniforms.uFruits = wash.uFruits;
    sh.uniforms.uFruitCount = wash.uFruitCount;
    sh.uniforms.uRun = wash.uRun;
    sh.uniforms.uRunK = wash.uRunK;
    sh.uniforms.uHome = wash.uHome;
    sh.uniforms.uAmbient = wash.uAmbient;
    sh.uniforms.uRim = { value: options.rim ?? 0 };
    sh.uniforms.uRoot = wash.uRoot;
    if (options.earth) sh.uniforms.uEarth = { value: options.earth };
    let vertexHead = "varying vec3 vWcP; varying vec3 vWcN;\n" + FRUIT_PARS;
    let vertexBody = "vWcP=position; vWcN=normal;\n";
    let normalBody = "";
    let fragmentHead = WASH_PARS + "uniform float uBrush; uniform float uRagged;\n";
    let diffuse = "";
    // The calabashes in the branches light what grows around them.
    let emissive = `totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.66,.26)*min(vFruit.x,1.5)*.8;\n`;
    if (kind === "leaves") {
      // Colour attribute (not a tint): r = how far the card's corner sways, g = its phase.
      vertexHead += "attribute vec4 color; uniform float uTime; uniform float uWind;\n";
      vertexBody += `{ float ph=color.g*6.283; float k=color.r*uWind;
        transformed.x+=sin(uTime*.9+ph)*.035*k; transformed.z+=cos(uTime*.7+ph*1.3)*.03*k;
        transformed.y+=sin(uTime*1.3+ph*2.1)*.012*k; }\n`;
      // A leaf is thin: a light near it shines through, turning it yellow-green from behind.
      fragmentHead += `uniform vec3 uGlowPos[${GLOW_LIGHTS}]; uniform vec3 uGlowCol[${GLOW_LIGHTS}]; uniform float uGlowRange[${GLOW_LIGHTS}];\n`;
      emissive += `{ vec3 through=vec3(0.); for(int i=0;i<${GLOW_LIGHTS};i++){
          float k=max(0.,1.-distance(vPlace,uGlowPos[i])/uGlowRange[i]); through+=uGlowCol[i]*k*k; }
        totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.1,.84,.36)*through*.62;
        float behind=(vFruit.y-uRun)*1.1; float crest=exp(-behind*behind)+.4*smoothstep(1.,-1.,vFruit.y-uRun);
        totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.5,.92,.32)*crest*uRunK; }\n`;
    } else if (kind === "wall" || kind === "inner") {
      // A rendered wall takes its wash from the top: paler under the eaves, pigment settled low.
      diffuse = `{ float low=smoothstep(1.5,0.,vWcP.y-.3); float high=smoothstep(1.6,3.,vWcP.y);
        diffuseColor.rgb*=1.-.2*low*(.6+.8*texture2D(uGrain,vWcP.xz*.4+vWcP.y*.13).g)+.06*high; }\n`;
      // The calabash's light plays on the walls around it: soft golden patches, slowly drifting.
      fragmentHead += "uniform float uShimmer; uniform float uTime; uniform vec3 uGlowPos[3];\n";
      emissive += `{ vec2 q=vec2(vWcP.x+vWcP.z,vWcP.y)*.2; float s=uTime*.012;
        float a=texture2D(uGrain,q+vec2(s,-s*.6)).g; float b=texture2D(uGrain,q*2.3-vec2(s*.8,s)).g;
        float d=distance(vPlace,uGlowPos[0]); float bloom=smoothstep(.3,.72,a*.65+b*.35);
        float pool=exp(-d*d*.42);
        vec3 gold=mix(vec3(1.,.5,.17),vec3(1.,.74,.34),pool);
        totalEmissiveRadiance+=diffuseColor.rgb*gold*uShimmer*pool*(.5+.75*bloom); }\n`;
      if (kind === "inner") {
        // A lamp is lit in the house: a pool of warmth on its walls, brown in the corners.
        fragmentHead += "uniform float uHome;\n";
        diffuse += "diffuseColor.rgb*=mix(vec3(1.),vec3(.62,.36,.15),uHome);\n";
        emissive += `{ float up=vPlace.y-1.55; float along=sin((vPlace.x-vPlace.z)*1.15+.6);
          float lamp=exp(-up*up*1.1)*(.55+.45*along); float wash=texture2D(uGrain,vWcP.xy*.35+vWcP.z*.2).g;
          totalEmissiveRadiance+=diffuseColor.rgb*mix(vec3(.9,.5,.2),vec3(1.9,1.3,.75),lamp)
            *(.3+.8*lamp)*(.75+.5*wash)*uHome; }\n`;
      }
    } else if (kind === "bark") {
      // Page 11: light rises in the wood, brightest in its fissures, a crest leading it.
      emissive += `{ float gap=vFruit.y-uRun; float crest=exp(-gap*gap*1.6); float wake=smoothstep(.6,-1.4,gap);
        float vein=texture2D(uGrain,vPlace.xz*.9+vPlace.y*vec2(.16,.31)).g;
        vein=smoothstep(.25,.85,vein);
        totalEmissiveRadiance+=vec3(1.,.47,.09)*uRunK*(crest*(.3+.5*vein)+wake*(.1+.3*vein)); }\n`;
    } else if (kind === "dress") {
      // Each hem (aHem 0 at the seam, 1 at the edge) stirs a little in the air and trails behind
      // the walk; where a leg comes against the cloth, the cloth goes with it.
      Object.assign(sh.uniforms, skirt);
      vertexHead += `${SUPPLE_PARS} uniform float uTime; uniform float uWind;
        uniform vec3 uHip[2]; uniform vec3 uKnee[2]; uniform vec3 uAnkle[2];
        uniform float uLegRoom; uniform vec3 uTrail;\n`;
      normalBody = "objectNormal=supple(objectNormal,position.y,0.);\n";
      vertexBody += `float hem=max(0.,aHem);
        { float hh=hem*hem; float tw=uTrail.z*hh; float c=cos(tw); float s=sin(tw);
        transformed.xz=vec2(c*transformed.x+s*transformed.z,c*transformed.z-s*transformed.x);
        transformed.xz+=uTrail.xy*hh;
        float stoop=min(1.,abs(uHang.x)*4.);
        if(uLegRoom>0.&&aHem>0.) for(int i=0;i<2;i++){
          vec3 k=uKnee[i]; float y=transformed.y;
          vec3 l=y>k.y?mix(k,uHip[i],clamp((y-k.y)/max(.01,uHip[i].y-k.y),0.,1.))
            :mix(uAnkle[i],k,clamp((y-uAnkle[i].y)/max(.01,k.y-uAnkle[i].y),0.,1.));
          float slope=y>k.y?(k.z-uHip[i].z)/max(.05,uHip[i].y-k.y):0.;
          slope=clamp(slope,-1.5,1.5);
          float room=(uLegRoom+.018*stoop)*mix(1.,sqrt(1.+slope*slope),stoop);
          float near=(transformed.x-l.x)/mix(.16,.22,stoop); near=exp(-near*near)*smoothstep(0.,mix(.25,.05,stoop),aHem);
          float side=position.z>0.?1.:-1.;
          transformed.z+=side*near*max(0.,side*l.z+room+.006*aHem-side*transformed.z); } }\n`;
      vertexBody += `{ float an=atan(transformed.z,transformed.x); float hh=hem*hem*uWind;
        transformed.x+=sin(uTime*1.6+an*3.+transformed.y*9.)*.009*hh;
        transformed.z+=cos(uTime*1.3+an*2.)*.008*hh; }\n`;
      // The legs were met by a skirt hanging straight; now the whole garment takes the bend.
      vertexBody += "transformed=supple(transformed,position.y,1.);\n";
    } else if (kind === "ground") {
      vertexHead += "attribute vec4 color; varying vec2 vMask;\n";
      vertexBody += "vMask=color.rg;\n";
      fragmentHead += "uniform sampler2D uEarth; varying vec2 vMask;\n";
      // r = beaten earth of the path (edge broken by the grain), g = shade under the tree.
      diffuse = `{ float e=smoothstep(.3,.7,vMask.r+(texture2D(uGrain,vMapUv*3.1).g-.5)*.7);
        diffuseColor.rgb=mix(diffuseColor.rgb,texture2D(uEarth,vMapUv*2.3).rgb,e);
        diffuseColor.rgb*=1.-vMask.g*.42; }\n`;
    } else if (kind === "gourd" || kind === "gourds") {
      fragmentHead += "uniform float uLit; uniform float uGold; uniform float uGlow;\n";
      const spot = "vWcP.xy*2.4+vWcP.z*1.7";
      if (kind === "gourds") {
        vertexHead += "attribute vec4 color; varying float vGroup;\n";
        vertexBody += "vGroup=color.r;\n";
        fragmentHead += "varying float vGroup;\n";
      }
      // Lit from inside: the shell warms to gold and glows most where it faces the eye.
      const lit =
        kind === "gourds" ? "smoothstep(vGroup*.72,vGroup*.72+.28,uLit)*step(.001,uLit)" : "uGlow";
      diffuse = `float gLit=${lit}; diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.2,.92,.42),uGold*gLit);\n`;
      // The heart of the light sits low in the fruit; the shell stays green where it turns away.
      emissive = `{ float gf=clamp(dot(normalize(normal),normalize(vViewPosition)),0.,1.);
        float heart=${kind === "gourds" ? "gf*.72+.1" : "pow(gf,1.6)"}; float cloud=texture2D(uGrain,${spot}).g;
        vec3 inside=mix(vec3(.62,.42,.05),vec3(1.,.62,.13),smoothstep(.1,.7,heart));
        inside=mix(inside,vec3(1.,.8,.36),smoothstep(.7,1.05,heart+(cloud-.5)*.35));
        totalEmissiveRadiance+=inside*gLit*uGold*(.16+.62*heart)*(.82+.36*cloud); }\n`;
    }
    sh.vertexShader =
      vertexHead +
      sh.vertexShader
        .replace("#include <beginnormal_vertex>", "#include <beginnormal_vertex>\n" + normalBody)
        .replace("#include <begin_vertex>", "#include <begin_vertex>\n" + vertexBody)
        .replace("#include <project_vertex>", FRUIT_VERTEX + "#include <project_vertex>");
    sh.fragmentShader =
      fragmentHead +
      sh.fragmentShader
        .replace("#include <map_fragment>", "#include <map_fragment>\n" + diffuse)
        .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n" + emissive)
        .replace(
          "#include <normal_fragment_maps>",
          "#include <normal_fragment_maps>\n" + RAGGED_FRAGMENT,
        )
        .replace("#include <opaque_fragment>", WASH_FRAGMENT + "#include <opaque_fragment>")
        .replace(
          "#include <dithering_fragment>",
          "#include <dithering_fragment>\ngl_FragColor.a=uBrush;",
        );
  };
  mat.customProgramCacheKey = () => `wash:${kind}`;
  return mat;
}

const CARD_VERTEX = `
uniform vec4 uCell; uniform float uTime; uniform float uWind; uniform float uSway;
varying vec2 vUv; varying vec3 vWorld;
void main(){ vUv=vec2(uv.x,1.-uv.y)*uCell.zw+uCell.xy; vec3 p=position;
  p.x+=sin(uTime*.6+modelMatrix[3].x*1.7)*uSway*uWind*uv.y*uv.y;
  vec4 w=modelMatrix*vec4(p,1.); vWorld=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }
`;

const CARD_FRAGMENT = `
uniform sampler2D map; uniform vec3 uAmbient; uniform vec3 uTint; uniform float uOpacity;
uniform vec3 uAir; uniform float uAirK; uniform float uAirGain;
uniform vec3 uGlowPos[${GLOW_LIGHTS}]; uniform vec3 uGlowCol[${GLOW_LIGHTS}]; uniform float uGlowRange[${GLOW_LIGHTS}];
varying vec2 vUv; varying vec3 vWorld;
void main(){ vec4 t=texture2D(map,vUv); if(t.a<.02) discard;
  vec3 light=uAmbient;
  for(int i=0;i<${GLOW_LIGHTS};i++){ float k=max(0.,1.-distance(vWorld,uGlowPos[i])/uGlowRange[i]); light+=uGlowCol[i]*k*k; }
  vec3 c=t.rgb*uTint*light;
  c=mix(c,uAir,(1.-exp(-distance(vWorld,cameraPosition)*uAirK))*uAirGain);
  gl_FragColor=vec4(c,t.a*uOpacity);
  #include <colorspace_fragment>
}
`;

/** One cell of a painted atlas: (column, row from the top, columns, rows). */
export type Cell = readonly [number, number, number, number];

/**
 * A painted cut-out seen in the page's light: unlit, tinted by the ambient key and warmed by the
 * nearby glows, so it darkens and lights up with the 3D things around it.
 */
export function cardMaterial(
  wash: Wash,
  map: THREE.Texture,
  cell: Cell,
  tint: THREE.ColorRepresentation = "#ffffff",
  sway = 0,
): THREE.ShaderMaterial {
  const [cx, cy, cols, rows] = cell;
  return new THREE.ShaderMaterial({
    uniforms: {
      map: { value: map },
      uCell: { value: new THREE.Vector4(cx / cols, cy / rows, 1 / cols, 1 / rows) },
      uTint: { value: new THREE.Color(tint) },
      uOpacity: { value: 1 },
      uSway: { value: sway },
      uTime: wash.uTime,
      uWind: wash.uWind,
      uAmbient: wash.uAmbient,
      uAir: wash.uAir,
      uAirK: wash.uAirK,
      uAirGain: { value: 1 },
      uGlowPos: wash.uGlowPos,
      uGlowCol: wash.uGlowCol,
      uGlowRange: wash.uGlowRange,
    },
    vertexShader: CARD_VERTEX,
    fragmentShader: CARD_FRAGMENT,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
}

const SKY_VERTEX = `varying vec3 vDir; void main(){ vDir=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); gl_Position.z=gl_Position.w; }`;

const SKY_FRAGMENT = `
uniform sampler2D uWashMap; uniform vec3 uTop; uniform vec3 uLow; uniform vec3 uCloud; uniform float uCloudK;
varying vec3 vDir;
void main(){ vec3 d=normalize(vDir); float h=clamp(d.y*1.6+.08,0.,1.);
  vec2 uv=vec2(atan(d.x,-d.z)/6.2832+.5,clamp(.92-d.y*1.25,0.,1.));
  vec3 w=texture2D(uWashMap,uv*vec2(2.,1.)).rgb;
  // A graded wash: the horizon colour rises into the zenith colour, unevenly, as a wet sheet dries.
  vec3 w2=texture2D(uWashMap,uv*vec2(5.,2.3)+.31).rgb;
  float g=smoothstep(0.,1.,h+(w.g-.5)*.42+(w2.g-.5)*.12);
  vec3 c=mix(uLow,uTop,g);
  // Wet-in-wet blooms: the cloud pigment runs into the wash, with a hard dried rim here and there.
  float bloom=w.r*smoothstep(.0,.25,d.y+.1)*(1.-.45*h);
  c=mix(c,uCloud,clamp(bloom*uCloudK*1.45+smoothstep(.5,.62,bloom)*.16,0.,1.));
  // Backruns near the horizon, and pigment settled in the paper's tooth.
  c*=1.+(w2.r-.5)*.1*(1.-h);
  c*=1.-(w.b-.5)*.24-(w2.b-.5)*.12;
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
}
`;

/** The sky dome: a graded wash between the key's horizon and zenith colours, with cloud blooms. */
export function skyMaterial(washMap: THREE.Texture): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uWashMap: { value: washMap },
      uTop: { value: new THREE.Color() },
      uLow: { value: new THREE.Color() },
      uCloud: { value: new THREE.Color() },
      uCloudK: { value: 0.5 },
    },
    vertexShader: SKY_VERTEX,
    fragmentShader: SKY_FRAGMENT,
    side: THREE.BackSide,
    depthWrite: false,
    depthTest: true,
  });
}

const STAR_VERTEX = `
attribute float aGroup; attribute float aSize; uniform float uLit; uniform float uPixel;
uniform float uTime; varying float vOn; varying float vBig;
void main(){ vOn=smoothstep(aGroup,aGroup+.12,uLit)*step(.001,uLit);
  vBig=smoothstep(3.2,4.6,aSize); vOn*=.78+.22*sin(uTime*(.7+aGroup*1.6)+aGroup*61.);
  vec4 mv=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*mv; gl_Position.z=gl_Position.w;
  gl_PointSize=aSize*uPixel*(1.7+2.2*vBig); }
`;

const STAR_FRAGMENT = `
uniform vec3 uColor; varying float vOn; varying float vBig;
void main(){ vec2 q=gl_PointCoord-.5; float d=length(q);
  // The brightest are left as small crosses of bare paper, the others as dots.
  float ray=max(0.,1.-abs(q.x)*22.)*smoothstep(.5,.0,abs(q.y))+max(0.,1.-abs(q.y)*22.)*smoothstep(.5,.0,abs(q.x));
  float a=mix(smoothstep(.5,.05,d),smoothstep(.2,.03,d)+ray*.5,vBig)*vOn; a=min(a,1.); if(a<.01) discard;
  gl_FragColor=vec4(uColor,a);
  #include <colorspace_fragment>
}
`;

/** Stars as steady points in ordered groups: `uLit` 1 lights them all, 0 puts every one out. */
export function starMaterial(wash?: Pick<Wash, "uTime">): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uLit: { value: 1 },
      uTime: wash?.uTime ?? { value: 0 },
      uPixel: { value: 1 },
      uColor: { value: new THREE.Color("#fff3cf") },
    },
    vertexShader: STAR_VERTEX,
    fragmentShader: STAR_FRAGMENT,
    transparent: true,
    depthWrite: false,
  });
}
