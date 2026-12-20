// The ink+grade and lens fragment shaders — verbatim from the spec (code_core.ink_shader_glsl / dof_shader_glsl).
// VERT is the fullscreen-quad vertex shader both passes share; ND_* write normal+depth for pass 2.

export const VERT = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`;

export const INK_FRAG = `uniform sampler2D col, nd; uniform vec2 res; uniform float px, sat, vig, flash; uniform vec3 fogCol, lift, gain; varying vec2 vUv;
float edgeAt(vec2 uv, float r){
vec4 c = texture2D(nd, uv); if (dot(c.rgb,c.rgb) < .01) return 0.; float d = c.a; vec3 n = c.rgb*2.-1.;
float e = 0.; float rr = r * clamp(7./d, .62, 1.25);
for (int i=0;i<16;i++){ float a = float(i)*.785398 + (i>7 ? .39 : 0.); float k = i>7 ? .5 : 1.;
vec2 o = vec2(cos(a), sin(a))*rr*k/res; vec4 s = texture2D(nd, uv+o);
float ds = s.a; bool card = dot(s.rgb,s.rgb) < .01;
if (card && ds > 0.) continue; // character cards: never outlined by the world ink
if (card) ds = 1e4; // sky
vec3 ns = s.rgb*2.-1.;
e = max(e, smoothstep(.006, .02, (ds - d)/d)); // depth jump, near side only
if (!card && abs(ds-d)/d < .06) e = max(e, smoothstep(.88, .72, dot(n, ns)) * .9); // crease
}
return e * (1. - smoothstep(140., 520., d)*.8);
}
void main(){
vec3 c = texture2D(col, vUv).rgb;
float e = edgeAt(vUv, px);
c = mix(c, vec3(.012,.01,.014), e);
if (flash < -0.5) c = vec3(e);
float l = dot(c, vec3(.299,.587,.114)); c = mix(vec3(l), c, sat);
c = c*gain + lift;
vec2 q = vUv-.5; c *= 1. - vig*dot(q*vec2(1.,.75), q*vec2(1.,.75))*2.2;
c = mix(c, vec3(1.), flash);
gl_FragColor = vec4(c,1.); }`;

export const DOF_FRAG = `uniform sampler2D src, nd; uniform vec2 res; uniform float focus, cinf, near; varying vec2 vUv;
float coc(vec2 uv){ float d = texture2D(nd, uv).a; if (d <= 0.) d = 2000.; float k = 1. - focus/d; return k > 0. ? cinf*k : min(-k*cinf*near, cinf*1.4); }
void main(){
float c0 = coc(vUv);
if (cinf < .5 || c0 < .6) { gl_FragColor = linearToOutputTexel(vec4(texture2D(src, vUv).rgb, 1.)); return; }
vec3 acc = vec3(0.); float wsum = 0.;
for (int i=0;i<48;i++){ float fi = float(i); float r = sqrt((fi+.5)/48.); float a = fi*2.39996;
vec2 o = vec2(cos(a), sin(a))*r*c0/res; float cs = coc(vUv+o);
float w = smoothstep(r*c0-1.5, r*c0+.5, cs + .5);
acc += texture2D(src, vUv+o).rgb*w; wsum += w; }
gl_FragColor = linearToOutputTexel(vec4(acc/max(wsum,1e-3), 1.)); }`;

// Pass 2 — normal + view depth. Meshes (instanced or not) and alpha-tested cards.
export const ND_VERT = `varying vec3 vN; varying float vD; varying vec2 vUv;
void main(){
  vec3 pos = position; vec3 nrm = normal; vUv = uv;
  #ifdef USE_INSTANCING
    pos = (instanceMatrix * vec4(pos, 1.)).xyz;
    nrm = mat3(instanceMatrix) * nrm;
  #endif
  vec4 mv = modelViewMatrix * vec4(pos, 1.);
  vN = normalize(normalMatrix * nrm); vD = -mv.z;
  gl_Position = projectionMatrix * mv;
}`;
export const ND_FRAG = `varying vec3 vN; varying float vD;
void main(){ vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n; gl_FragColor = vec4(n*.5+.5, vD); }`;
export const ND_CARD_FRAG = `uniform sampler2D map; varying float vD; varying vec2 vUv;
void main(){ if (texture2D(map, vUv).a < .5) discard; gl_FragColor = vec4(0., 0., 0., vD); }`;

// Sky dome: horizon -> top by pow(y,.55), optional sun disc.
export const SKY_VERT = `varying vec3 vDir; void main(){ vDir = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position,1.); gl_Position = p.xyww; }`;
export const SKY_FRAG = `uniform vec3 top, horizon, sunDir, sunCol; uniform float sunDisc; varying vec3 vDir;
void main(){ vec3 d = normalize(vDir); float y = max(d.y, 0.);
vec3 c = mix(horizon, top, pow(y, .55));
float s = dot(d, normalize(sunDir)); c += sunCol * sunDisc * (smoothstep(.9985, .9992, s) + .25 * pow(max(s, 0.), 64.));
gl_FragColor = vec4(c, 1.); }`;
