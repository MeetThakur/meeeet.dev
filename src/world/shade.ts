import * as THREE from "three";

/* Lighting that three.js does not do out of the box, shared by every material:
   1. contact-hardening shadows (sharp at the touch point, softer with distance);
   2. metal and enamel that reflect the painted wall behind them. */

const N_BANDS = 14;

/** Uniforms every material reads. Bands are the wall's paint colours, top to bottom. */
export const shared = {
  uBandY: { value: new Float32Array(N_BANDS) },
  uBandC: { value: Array.from({ length: N_BANDS }, () => new THREE.Vector3()) },
  uBandN: { value: 0 },
  uSunDir: { value: new THREE.Vector3(-0.6, 0.6, 0.6).normalize() },
  uSunCol: { value: new THREE.Vector3(0.6, 0.58, 0.48) },
  uAmbCol: { value: new THREE.Vector3(0.4, 0.42, 0.52) },
  uLamp: { value: new THREE.Vector3(0, -1e6, 200) },
  uLampCol: { value: new THREE.Vector3(1, 0.62, 0.28) },
  uLampOn: { value: 0 },
  uTime: { value: 0 },
};

export const BANDS_GLSL = /* glsl */ `
uniform float uBandY[${N_BANDS}];
uniform vec3 uBandC[${N_BANDS}];
uniform int uBandN;
vec3 wallPaint(float y){
  vec3 c = uBandC[0];
  for (int i = 1; i < ${N_BANDS}; i++) { if (i >= uBandN) break; c = mix(uBandC[i], c, step(uBandY[i], y)); }
  return c;
}
`;

export function setBands(bands: { y: number; color: string }[]) {
  shared.uBandN.value = bands.length;
  bands.forEach((b, i) => {
    shared.uBandY.value[i] = b.y;
    const c = new THREE.Color(b.color); // sRGB in, linear out
    shared.uBandC.value[i].set(c.r, c.g, c.b);
  });
}

/* Percentage-closer soft shadows for BasicShadowMap. shadowRadius is the light's size: the penumbra,
   in shadow-map UV, per unit of normalised depth between blocker and receiver. */
const PCSS = /* glsl */ `
	#else // SHADOWMAP_TYPE_BASIC
		#ifndef TAPS
		#define TAPS 22
		#endif
		float ign_( vec2 p ) { return fract( 52.9829189 * fract( dot( p, vec2( 0.06711056, 0.00583715 ) ) ) ); }
		vec2 vogel_( int i, int n, float phi ) {
			float r = sqrt( ( float( i ) + 0.5 ) / float( n ) );
			float t = float( i ) * 2.399963229728653 + phi;
			return vec2( cos( t ), sin( t ) ) * r;
		}
		float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			shadowCoord.xyz /= shadowCoord.w;
			shadowCoord.z += shadowBias;
			if ( shadowCoord.x < 0.0 || shadowCoord.x > 1.0 || shadowCoord.y < 0.0 || shadowCoord.y > 1.0 || shadowCoord.z > 1.0 ) return 1.0;
			float phi = ign_( gl_FragCoord.xy ) * 6.28318530718;
			float reach = min( shadowRadius * 0.16, 0.07 );
			float sum = 0.0, n = 0.0;
			for ( int i = 0; i < 12; i ++ ) {
				float d = texture2D( shadowMap, shadowCoord.xy + vogel_( i, 12, phi ) * reach ).r;
				if ( d < shadowCoord.z ) { sum += d; n += 1.0; }
			}
			if ( n < 0.5 ) return 1.0;
			float w = clamp( ( shadowCoord.z - sum / n ) * shadowRadius, 0.9 / shadowMapSize.x, reach );
			float lit = 0.0;
			for ( int i = 0; i < TAPS; i ++ ) lit += step( shadowCoord.z, texture2D( shadowMap, shadowCoord.xy + vogel_( i, TAPS, phi ) * w ).r );
			return mix( 1.0, lit / float( TAPS ), shadowIntensity );
		}
	#endif
`;

let patched = false;
export function patchShadows() {
  if (patched) return;
  patched = true;
  const src = THREE.ShaderChunk.shadowmap_pars_fragment;
  const fn = src.lastIndexOf("float getShadow( sampler2D shadowMap");
  const a = src.lastIndexOf("#else", fn), b = src.indexOf("#if NUM_SUN_LIGHT_SHADOWS > 0", fn);
  if (fn < 0 || a < 0 || b < 0) return; // a future three.js changed the chunk: keep its own shadows
  THREE.ShaderChunk.shadowmap_pars_fragment = src.slice(0, a) + PCSS.trim() + "\n\n\t" + src.slice(b);
}

const ENV = () =>
  THREE.ShaderChunk.envmap_physical_pars_fragment
    .replace(
      "return PI * envMapColor.rgb * envMapIntensity;",
      `vec3 irr_ = PI * envMapColor.rgb * envMapIntensity;
			vec3 wall_ = wallPaint( vW.y ) * ( uAmbCol + uSunCol ) * 2.6 * ( 1. - uLampOn * .6 );
			return mix( irr_, wall_, smoothstep( 0.45, -0.8, worldNormal.z ) );`,
    )
    .replace(
      "return envMapColor.rgb * envMapIntensity;",
      `vec3 rad_ = envMapColor.rgb * envMapIntensity;
			vec3 wallR_ = wallPaint( vW.y + reflectVec.y * 120.0 ) * ( uAmbCol + uSunCol ) * 0.95;
			float k_ = mix( 0.06, 0.5, roughness );
			return mix( rad_, wallR_, smoothstep( k_, -k_, reflectVec.z ) );`,
    );

/** Gives a standard or physical material the shared wall-bounce lighting. */
export function dress<T extends THREE.MeshStandardMaterial>(mat: T, extra?: { vert?: string; vertPars?: string; frag?: string; uniforms?: Record<string, THREE.IUniform> }): T {
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, shared, extra?.uniforms);
    s.vertexShader = s.vertexShader
      .replace("#include <common>", `#include <common>\nvarying vec3 vW;\nuniform float uTime;\n${extra?.vertPars ?? ""}`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>\n${extra?.vert ?? ""}`)
      .replace(
        "#include <project_vertex>",
        `#include <project_vertex>
        vec4 w_ = vec4( transformed, 1.0 );
        #ifdef USE_INSTANCING
          w_ = instanceMatrix * w_;
        #endif
        vW = ( modelMatrix * w_ ).xyz;`,
      );
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", `#include <common>\nvarying vec3 vW;\nuniform vec3 uSunCol, uAmbCol; uniform float uLampOn;\n${BANDS_GLSL}`)
      .replace("#include <envmap_physical_pars_fragment>", ENV());
    if (extra?.frag) s.fragmentShader = s.fragmentShader.replace("#include <color_fragment>", `#include <color_fragment>\n${extra.frag}`);
  };
  mat.customProgramCacheKey = () => "dress" + (extra?.vert ?? "") + (extra?.vertPars ?? "") + (extra?.frag ?? "");
  return mat;
}

/* The wall itself. It never paints its own colour: the page's CSS does that, with the real text on it.
   This layer only relights what is underneath. For each pixel it works out the light on the plaster,
   then the pair (darken T, add C) that turns the CSS paint into the lit paint. Text gets the same
   treatment, so shadows and trowel marks run straight across the words. */
export function wallMaterial(tex: THREE.Texture) {
  const u = THREE.UniformsUtils.clone(THREE.UniformsLib.lights);
  const mat = new THREE.ShaderMaterial({
    lights: true,
    blending: THREE.NoBlending,
    toneMapped: false,
    uniforms: { ...u, ...shared, uTex: { value: tex }, uTile: { value: 1 / 860 } },
    vertexShader: /* glsl */ `
      varying vec3 vW;
      #include <common>
      #include <shadowmap_pars_vertex>
      void main(){
        vec3 transformedNormal = normalMatrix * vec3(0.,0.,1.);
        vec4 worldPosition = modelMatrix * vec4(position,1.);
        vW = worldPosition.xyz;
        vec4 mvPosition = viewMatrix * worldPosition;
        gl_Position = projectionMatrix * mvPosition;
        #include <shadowmap_vertex>
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 vW;
      uniform sampler2D uTex; uniform float uTile;
      uniform vec3 uSunDir, uSunCol, uAmbCol, uLamp, uLampCol; uniform float uLampOn;
      #include <common>
      #include <packing>
      #include <lights_pars_begin>
      #define TAPS 26
      #include <shadowmap_pars_fragment>
      ${BANDS_GLSL}
      vec3 enc(vec3 c){ return mix(c*12.92, 1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055, step(.0031308,c)); }
      void main(){
        vec2 uv = vW.xy*uTile;
        vec3 a = texture2D(uTex, uv).rgb, b = texture2D(uTex, uv.yx*.37+.31).rgb;
        vec3 n = normalize(vec3((a.xy-.5)*2.*.42 + (b.xy-.5)*2.*.2, 1.));
        float cav = (a.z-.5) + (b.z-.5)*.6;
        float sun = 1., sky = 1.;
        #if NUM_DIR_LIGHT_SHADOWS > 0
          DirectionalLightShadow ds = directionalLightShadows[0];
          sun = getShadow(directionalShadowMap[0], ds.shadowMapSize, ds.shadowIntensity, ds.shadowBias, ds.shadowRadius, vDirectionalShadowCoord[0]);
        #endif
        #if NUM_DIR_LIGHT_SHADOWS > 1
          ds = directionalLightShadows[1];
          sky = getShadow(directionalShadowMap[1], ds.shadowMapSize, ds.shadowIntensity, ds.shadowBias, ds.shadowRadius, vDirectionalShadowCoord[1]);
        #endif
        float nl = max(dot(n,uSunDir),0.)/max(uSunDir.z,.12);
        nl = mix(1., nl, .8);
        float blotch = (texture2D(uTex, vW.xy*.00041).z-.5)*.10;
        vec3 m = uAmbCol*(.45+.55*sky)*(1.+cav*.5) + uSunCol*sun*nl;
        m *= 1. + cav*.16 + blotch;
        if (uLampOn > .001) {
          vec3 L = uLamp - vW; float d = length(L); L /= d;
          float cone = smoothstep(.12,.92, dot(L, normalize(vec3(0.,.86,.51))));
          float fall = 1./(1.+pow(d/430.,2.2));
          m += uLampCol*uLampOn*cone*fall*mix(1.,max(dot(n,L),0.)/max(L.z,.1),.75)*3.1*(.35+.65*sky);
        }
        vec3 lin = wallPaint(vW.y);
        vec3 wall = enc(lin), target = enc(min(lin*m, vec3(1.)));
        vec3 r = target/max(wall,vec3(.004));
        float T = clamp(min(r.r,min(r.g,r.b)),0.,1.);
        gl_FragColor = vec4(max(target-wall*T,0.), 1.-T);
      }`,
  });
  return mat;
}
