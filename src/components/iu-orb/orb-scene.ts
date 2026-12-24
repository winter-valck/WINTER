// Browser-only: imported dynamically from IuOrb.tsx so three.js never runs during SSR.
import * as THREE from "three";

export type OrbMode = "idle" | "listening" | "thinking" | "speaking";

// Each mode is one row of look-and-feel values; the scene eases between rows.
// Shader colors are resolved from global CSS tokens at scene creation.
type ModeParams = {
  energy: number; // 0 calm surface → 1 fully turbulent
  levelGain: number; // extra energy added by the voice level (0..1)
  band: number; // 0 full surface → 1 thinned into ribbons
  ripple: number; // strength of the concentric rings
  ringSpeed: number; // + rings travel inward (receiving), − outward (emitting)
  spin: number; // whole-body rotation speed
  twist: number; // counter-rotation between the layers
  flow: number; // speed of the surface's own drift
  corePulse: number; // slow heartbeat of the core
  breath: number; // how much the whole body swells with each breath
  flare: number; // how far the outer edges and layers reach outward
  sheen: number; // soft highlight that glides across the surface
  spark: number; // pulses of light running along the ribbons
  gather: number; // dust streaming inward to the core
  orbit: number; // strength of the mode-specific particle halo
  rim: [number, number, number];
  deep: [number, number, number];
  accent: [number, number, number];
  core: [number, number, number];
};

const MODES: Record<OrbMode, ModeParams> = {
  idle: {
    energy: 0.03, levelGain: 0, band: 0, ripple: 0, ringSpeed: 0.4, spin: 0.045, twist: 0, flow: 0.62, corePulse: 0.35, breath: 0.085, flare: 0, sheen: 1, spark: 0, gather: 0, orbit: 0.1,
    rim: [0, 0, 0], deep: [0, 0, 0], accent: [0, 0, 0], core: [0, 0, 0],
  },
  listening: {
    energy: 0.11, levelGain: 0.1, band: 0, ripple: 1.18, ringSpeed: 1.55, spin: 0.04, twist: 0.035, flow: 0.76, corePulse: 0.28, breath: 0, flare: 0, sheen: 0.62, spark: 0.4, gather: 1, orbit: 0.62,
    rim: [0, 0, 0], deep: [0, 0, 0], accent: [0, 0, 0], core: [0, 0, 0],
  },
  thinking: {
    energy: 0.48, levelGain: 0, band: 1, ripple: 0, ringSpeed: 0.4, spin: 0.08, twist: 0.3, flow: 0.64, corePulse: 0.9, breath: 0, flare: 0, sheen: 0.52, spark: 1, gather: 0, orbit: 0.3,
    rim: [0, 0, 0], deep: [0, 0, 0], accent: [0, 0, 0], core: [0, 0, 0],
  },
  speaking: {
    energy: 0.34, levelGain: 0.4, band: 0.18, ripple: 0.65, ringSpeed: -1.8, spin: 0.1, twist: 0.08, flow: 0.95, corePulse: 0.2, breath: 0, flare: 1, sheen: 0.9, spark: 0.3, gather: 0, orbit: 1,
    rim: [0, 0, 0], deep: [0, 0, 0], accent: [0, 0, 0], core: [0, 0, 0],
  },
};

// Feel constants: lower is calmer.
const MODE_FOLLOW = 1.5; // how quickly the body eases into a new mode
const LEVEL_FOLLOW = 5.0; // how quickly it follows the voice level
const BREATH_SECONDS = 8.2; // one slow, visible inhale and exhale while at rest

const NOISE = /* glsl */ `
vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 mod289(vec4 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 permute(vec4 x){return mod289(((x*34.0)+1.0)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}
float snoise(vec3 v){
  const vec2 C=vec2(1.0/6.0,1.0/3.0);
  const vec4 D=vec4(0.0,0.5,1.0,2.0);
  vec3 i=floor(v+dot(v,C.yyy));
  vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz);
  vec3 l=1.0-g;
  vec3 i1=min(g.xyz,l.zxy);
  vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx;
  vec3 x2=x0-i2+C.yyy;
  vec3 x3=x0-D.yyy;
  i=mod289(i);
  vec4 p=permute(permute(permute(i.z+vec4(0.0,i1.z,i2.z,1.0))+i.y+vec4(0.0,i1.y,i2.y,1.0))+i.x+vec4(0.0,i1.x,i2.x,1.0));
  float n_=0.142857142857;
  vec3 ns=n_*D.wyz-D.xzx;
  vec4 j=p-49.0*floor(p*ns.z*ns.z);
  vec4 x_=floor(j*ns.z);
  vec4 y_=floor(j-7.0*x_);
  vec4 x=x_*ns.x+ns.yyyy;
  vec4 y=y_*ns.x+ns.yyyy;
  vec4 h=1.0-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy);
  vec4 b1=vec4(x.zw,y.zw);
  vec4 s0=floor(b0)*2.0+1.0;
  vec4 s1=floor(b1)*2.0+1.0;
  vec4 sh=-step(h,vec4(0.0));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy;
  vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x);
  vec3 p1=vec3(a0.zw,h.y);
  vec3 p2=vec3(a1.xy,h.z);
  vec3 p3=vec3(a1.zw,h.w);
  vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
  p0*=norm.x;p1*=norm.y;p2*=norm.z;p3*=norm.w;
  vec4 m=max(0.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0);
  m=m*m;
  return 42.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}
`;

const SHELL_VERT = /* glsl */ `
uniform float uTime;
uniform float uEnergy;
uniform float uBand;
uniform float uRipple;
uniform float uRingT;
uniform float uLevel;
uniform float uFlare;
uniform float uSheen;
uniform float uSpark;
uniform float uClock;
uniform float uLayer;
uniform vec3 uRingAxis;
uniform float uRadius;
uniform float uSize;
uniform float uScale;
varying float vRim;
varying float vTex;
varying float vFront;
varying float vMask;
varying float vRing;
varying float vHue;
varying float vSheen;
varying float vSpark;
varying float vCrest;
${NOISE}
void main(){
  vec3 dir=normalize(position);
  vec3 nrm=normalize(normalMatrix*dir);
  float e=smoothstep(0.0,1.0,uEnergy);
  float t=uTime;
  vec3 q=dir*mix(1.4,1.75,e)+vec3(0.0,t*0.1,0.0)+uLayer*(0.35+e*2.0);
  float warp=snoise(q*0.7+t*0.07);
  float n1=snoise(q+warp*mix(0.35,1.0,e)+t*mix(0.09,0.3,e));
  float n2=snoise(dir*6.5+vec3(t*0.1,0.0,-t*0.08)+uLayer*4.0);
  float ridge=1.0-abs(n1);
  ridge*=ridge;
  float calm=n1*0.07+n2*0.02-uLayer*0.035;
  float swell=snoise(dir*2.6+vec3(t*0.26,-t*0.2,t*0.14)+uLayer*2.0);
  float wild=n1*0.34+swell*0.15+(ridge-0.45)*0.13;
  float disp=mix(calm,wild,e);
  // Concentric rings, always centred on the viewer: inward while listening, outward while speaking.
  // The centre of the waves wanders and their spacing breathes, so no two pulses look alike.
  float ang=acos(clamp(dot(dir,normalize(uRingAxis)),-1.0,1.0));
  float wob=snoise(dir*1.6+vec3(0.0,uClock*0.17,uRingT*0.05))*(0.6+uFlare*1.6);
  float ring=sin(ang*(5.0+uFlare*2.5*sin(uClock*0.23))+uRingT+wob);
  disp+=uRipple*(0.05+uLevel*0.07)*ring;
  // The voice state blooms into a bright, almost closed particle halo, like a living torus.
  float equator=exp(-pow((ang-1.5708)/(0.34+uLevel*0.13),2.0));
  disp+=uFlare*equator*(0.07+uLevel*0.12)-uFlare*(1.0-equator)*0.035;
  // Sculpt an elegant, living silhouette: broad petals drift slowly and sharpen with voice.
  float petals=sin(ang*3.0+uClock*0.17+uLayer*1.8);
  float contour=sin(ang*5.0-uClock*0.11+uLayer*2.4);
  float sculpt=(0.018+e*0.028+uFlare*0.026+uLevel*0.045)*(petals+contour*0.28);
  disp+=sculpt;
  vRing=ring*0.5+0.5;
  // The surface thins into ribbons that follow the contour lines of a slow field.
  float field=snoise(dir*1.05+vec3(0.0,t*0.05,0.0)+uLayer*1.9+7.0);
  float organicBand=1.0-smoothstep(0.11,0.26,abs(fract(field*2.2+uLayer*0.33)-0.5));
  // Thinking mode reveals a fine radial web over the underlying particle shell.
  float spoke=1.0-smoothstep(0.06,0.17,abs(sin(ang*13.0+uLayer*0.8+uClock*0.035)));
  float webArc=1.0-smoothstep(0.08,0.2,abs(sin(field*13.0+ang*2.0+uLayer*1.4)));
  float web=max(spoke*0.82,webArc*0.76);
  float band=mix(organicBand,max(organicBand*0.28,web),step(0.5,uBand));
  vMask=mix(1.0,band,uBand);
  vMask=mix(vMask,max(vMask*0.2,equator),uFlare*0.64);
  vHue=smoothstep(-0.25,0.7,field);
  // A soft highlight glides over the face of the body, like light on glass.
  float sa=uClock*0.22;
  vec3 light=normalize(vec3(sin(sa)*0.85,cos(sa*0.7)*0.55,0.62));
  vSheen=uSheen*pow(max(dot(nrm,light),0.0),5.0);
  // Pulses of light run along the ribbons, like thoughts firing.
  vSpark=uSpark*pow(0.5+0.5*sin(field*15.0-uClock*1.9+uLayer*2.1),8.0);
  // Flare: crests stretch outward into wide petals and the inner layers fan out past the first.
  float reach=uFlare*(0.45+0.55*uLevel);
  float crest=smoothstep(-0.05,0.3,disp);
  vCrest=crest*reach;
  vec3 p=dir*uRadius*(1.0+disp)*(1.0+e*0.05+uLevel*0.1+reach*(crest*0.34+uLayer*0.11));
  vec3 tng=vec3(snoise(q*1.1+11.3),snoise(q*1.1+23.7+t*0.15),snoise(q*1.1+37.1));
  tng-=dir*dot(tng,dir);
  p+=tng*(0.02+e*0.1)*(1.0-uFlare*0.65);
  vec4 mv=modelViewMatrix*vec4(p,1.0);
  float facing=dot(nrm,normalize(-mv.xyz));
  vRim=pow(1.0-abs(facing),2.4);
  vFront=smoothstep(-0.4,0.4,facing);
  vTex=smoothstep(-0.35,0.55,n2);
  gl_Position=projectionMatrix*mv;
  gl_PointSize=uSize*uScale*mix(0.85,1.1,vFront)/-mv.z;
}
`;

const SHELL_FRAG = /* glsl */ `
uniform vec3 uDeep;
uniform vec3 uRimColor;
uniform vec3 uAccent;
uniform float uEnergy;
uniform float uBand;
uniform float uRipple;
uniform float uFlare;
uniform float uLevel;
uniform float uOpacity;
varying float vRim;
varying float vTex;
varying float vFront;
varying float vMask;
varying float vRing;
varying float vHue;
varying float vSheen;
varying float vSpark;
varying float vCrest;
void main(){
  vec2 c=gl_PointCoord-0.5;
  float d=dot(c,c);
  if(d>0.25||vMask<0.02)discard;
  float soft=1.0-smoothstep(0.06,0.25,d);
  vec3 col=mix(uDeep,uRimColor,clamp(vRim*1.25+uEnergy*0.3,0.0,1.0));
  col=mix(col,uAccent,vHue*0.62);
  // Petal tips shift toward the accent, so the open edges read as a gradient.
  col=mix(col,uAccent,clamp(vCrest*0.8,0.0,1.0));
  col=mix(col,uRimColor,clamp(vSheen*0.4+vSpark*0.6,0.0,1.0));
  float a=(0.36+vRim*0.95)*(0.35+0.9*vTex)*mix(0.42,1.0,vFront);
  a*=mix(1.0,0.2+1.9*vRing*vRing*vRing,uRipple);
  a*=1.0+vSheen*1.3+vSpark*2.6;
  a*=1.0+uBand*0.3+uEnergy*0.1;
  a*=1.0+uFlare*(0.1+uLevel*0.3)*(0.4+vRim)+vCrest*0.35;
  gl_FragColor=vec4(col*a*soft*uOpacity*vMask*0.42,1.0);
  #include <colorspace_fragment>
}
`;

const CORE_VERT = /* glsl */ `
uniform float uTime;
uniform float uEnergy;
uniform float uLevel;
uniform float uPulse;
uniform float uRadius;
uniform float uSize;
uniform float uScale;
varying float vRim;
${NOISE}
void main(){
  vec3 dir=normalize(position);
  float n=snoise(dir*2.4+uTime*0.3);
  float beat=sin(uTime*1.1);
  float r=uRadius*(1.0+n*(0.015+uEnergy*0.07)+uLevel*0.16+beat*(0.012+uPulse*0.07));
  vec4 mv=modelViewMatrix*vec4(dir*r,1.0);
  vec3 nrm=normalize(normalMatrix*dir);
  float facing=dot(nrm,normalize(-mv.xyz));
  vRim=pow(1.0-abs(facing),1.8)*step(-0.15,facing)+0.12;
  gl_Position=projectionMatrix*mv;
  gl_PointSize=uSize*uScale/-mv.z;
}
`;

const CORE_FRAG = /* glsl */ `
uniform vec3 uColor;
uniform float uLevel;
varying float vRim;
void main(){
  vec2 c=gl_PointCoord-0.5;
  float d=dot(c,c);
  if(d>0.25)discard;
  float soft=1.0-smoothstep(0.1,0.25,d);
  float a=(0.22+vRim*0.62)*(1.0+uLevel*0.6);
  gl_FragColor=vec4(uColor*a*soft*0.42,1.0);
  #include <colorspace_fragment>
}
`;

const GLOW_VERT = /* glsl */ `
varying vec2 vUv;
void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}
`;

// One soft plane behind everything: the core's light plus a faint aura hugging the shell.
const GLOW_FRAG = /* glsl */ `
uniform vec3 uColor;
uniform vec3 uRimColor;
uniform vec3 uAccent;
uniform float uEnergy;
uniform float uLevel;
uniform float uPulse;
uniform float uTime;
uniform float uBreath;
uniform float uFlare;
varying vec2 vUv;
void main(){
  vec2 uvc=vUv-0.5;
  float r=length(uvc)*10.0;
  float beat=0.5+0.5*sin(uTime*1.1);
  float core=exp(-r*r*30.0)*(0.5+uLevel*0.7+uPulse*beat*0.35);
  float halo=exp(-r*r*1.9)*(0.13+uLevel*0.1+uPulse*beat*0.05)*(1.0+uBreath*6.0);
  float shellR=1.02+uEnergy*0.25+uBreath+uFlare*(0.12+uLevel*0.22);
  float aura=exp(-pow((r-shellR)/(0.42+uFlare*0.3),2.0))*(0.1+uEnergy*0.06+uFlare*(0.03+uLevel*0.05))*(1.0+uBreath*7.0);
  // The glow is a slow two-tone gradient that drifts around the body.
  float ga=atan(uvc.y,uvc.x);
  vec3 auraCol=mix(uRimColor,uAccent,0.5+0.5*sin(ga+uTime*0.3));
  vec3 col=mix(uColor,auraCol,0.5)*halo+uColor*core+auraCol*aura;
  gl_FragColor=vec4(col*(1.0-smoothstep(4.3,5.0,r))*0.16,1.0);
  #include <colorspace_fragment>
}
`;

const DUST_VERT = /* glsl */ `
uniform float uTime;
uniform float uEnergy;
uniform float uRipple;
uniform float uRingT;
uniform float uGather;
uniform float uGatherT;
uniform float uScale;
attribute float aSeed;
attribute float aSize;
varying float vAlpha;
varying float vSeed;
void main(){
  float s=aSeed*6.2831;
  float len=length(position);
  vec3 p=position*(1.0+uEnergy*(0.14+aSeed*0.32));
  p*=1.0+uRipple*0.035*sin(len*7.0+uRingT);
  // Gathering: each speck drifts from far out toward the core, then starts again.
  float g=fract(aSeed*7.31+uGatherT);
  p*=mix(1.0,mix(1.3,0.42,g*g),uGather);
  p+=vec3(sin(uTime*0.3+s),cos(uTime*0.24+s*1.7),sin(uTime*0.27+s*2.3))*0.04;
  vec4 mv=modelViewMatrix*vec4(p,1.0);
  float twinkle=0.55+0.45*sin(uTime*(0.5+aSeed*1.5)+s*3.0);
  float fade=1.0-smoothstep(1.2,2.3,len);
  vAlpha=twinkle*(0.25+fade*0.75)*(0.8+uEnergy*0.6)*mix(1.0,1.5*sin(g*3.1416),uGather);
  vSeed=aSeed;
  gl_Position=projectionMatrix*mv;
  gl_PointSize=aSize*uScale/-mv.z;
}
`;

const DUST_FRAG = /* glsl */ `
uniform vec3 uColor;
uniform vec3 uAccent;
varying float vAlpha;
varying float vSeed;
void main(){
  vec2 c=gl_PointCoord-0.5;
  float d=dot(c,c);
  if(d>0.25)discard;
  float soft=exp(-d*14.0);
  vec3 col=mix(uColor,uAccent,step(0.93,vSeed)*0.5);
  col=mix(col,uAccent,step(vSeed,0.45)*0.85);
  gl_FragColor=vec4(col*vAlpha*soft*0.32,1.0);
  #include <colorspace_fragment>
}
`;

// Three nested dotted halos form the video's signature: a ring that gathers, turns and blooms.
const ORBIT_VERT = /* glsl */ `
uniform float uClock;
uniform float uOrbit;
uniform float uLevel;
uniform float uScale;
attribute float aSeed;
attribute float aSize;
varying float vPulse;
void main(){
  vec3 p=position;
  float phase=uClock*(0.12+uOrbit*0.22)+aSeed*6.2831;
  float wave=sin(phase*2.0+uLevel*4.0);
  p.xy*=1.0+wave*(0.008+uOrbit*0.018+uLevel*0.035);
  p.z+=sin(phase*1.3)*(.015+uOrbit*.045+uLevel*.035);
  vec4 mv=modelViewMatrix*vec4(p,1.0);
  vPulse=0.48+0.52*sin(phase*3.0);
  gl_Position=projectionMatrix*mv;
  gl_PointSize=aSize*uScale*(1.0+vPulse*.45)/-mv.z;
}
`;

const ORBIT_FRAG = /* glsl */ `
uniform vec3 uRimColor;
uniform vec3 uAccent;
uniform float uOrbit;
uniform float uLevel;
varying float vPulse;
void main(){
  vec2 c=gl_PointCoord-0.5;
  float d=dot(c,c);
  if(d>0.25)discard;
  float soft=exp(-d*16.0);
  vec3 col=mix(uRimColor,uAccent,smoothstep(.2,.9,vPulse));
  float alpha=(.08+uOrbit*.42+uLevel*.25)*(.42+vPulse*.85);
  gl_FragColor=vec4(col*alpha*soft,1.0);
  #include <colorspace_fragment>
}
`;

// Tendrils: thin curved filaments growing from the core toward the inside of the shell,
// fading out along their length, like fingers reaching from within.
const TENDRIL_VERT = /* glsl */ `
uniform float uTime;
uniform float uEnergy;
uniform float uLevel;
uniform float uSpark;
uniform float uFlare;
uniform float uGather;
uniform float uClock;
uniform float uScale;
attribute vec3 aDir;
attribute vec3 aBend;
attribute float aT;
attribute float aSeed;
varying float vT;
varying float vPulse;
${NOISE}
void main(){
  float reach=0.78+uEnergy*0.22+uLevel*0.18+uFlare*0.08;
  float along=mix(aT,1.0-aT,uGather);
  float r=mix(0.3,reach,along)*(0.94+0.06*sin(uTime*0.7+aSeed*6.28));
  float sway=snoise(aDir*1.7+vec3(uTime*0.22,aSeed*5.0,-uTime*0.18));
  vec3 axis2=cross(aDir,aBend);
  float curl=sin(uTime*0.55+aSeed*9.0)*0.6+sway*0.5;
  vec3 bend=(aBend*cos(curl)+axis2*sin(curl))*(0.22+0.16*sway)*aT*aT;
  vec3 p=normalize(aDir+bend)*r;
  p+=vec3(snoise(p*2.2+uTime*0.3),snoise(p*2.2+13.0-uTime*0.25),snoise(p*2.2+29.0+uTime*0.2))*0.05*aT;
  vec4 mv=modelViewMatrix*vec4(p,1.0);
  vT=aT;
  float travelling=exp(-abs(fract(uClock*0.18+aSeed)-aT)*13.0);
  vPulse=pow(0.5+0.5*sin(aT*9.0-uTime*2.2+aSeed*12.0),6.0)*(0.35+uSpark*0.9+uLevel*0.6)+travelling*(uGather*0.75+uLevel*0.85);
  gl_Position=projectionMatrix*mv;
  gl_PointSize=mix(6.0,2.2,aT)*uScale/-mv.z*9.0;
}
`;

const TENDRIL_FRAG = /* glsl */ `
uniform vec3 uRimColor;
uniform vec3 uAccent;
uniform vec3 uColor;
varying float vT;
varying float vPulse;
void main(){
  vec2 c=gl_PointCoord-0.5;
  float d=dot(c,c);
  if(d>0.25)discard;
  float soft=1.0-smoothstep(0.04,0.25,d);
  float fade=smoothstep(0.0,0.12,vT)*(1.0-smoothstep(0.55,1.0,vT));
  vec3 col=mix(uColor,mix(uRimColor,uAccent,vT),smoothstep(0.0,0.6,vT));
  float a=fade*(0.11+vPulse*0.42);
  gl_FragColor=vec4(col*a*soft*0.5,1.0);
  #include <colorspace_fragment>
}
`;

// Nucleus: a living jewel at the centre — iridescent fresnel edge, flowing veins of light
// and a soft inner heart, all in the mode's own colours.
const NUCLEUS_VERT = /* glsl */ `
uniform float uTime;
uniform float uLevel;
uniform float uPulse;
varying vec3 vN;
varying vec3 vView;
varying vec3 vPos;
${NOISE}
void main(){
  vec3 dir=normalize(position);
  float n=snoise(dir*2.0+uTime*0.35);
  float beat=sin(uTime*1.1);
  vec3 p=dir*0.27*(1.0+n*0.06+uLevel*0.14+beat*(0.01+uPulse*0.05));
  vec4 mv=modelViewMatrix*vec4(p,1.0);
  vN=normalize(normalMatrix*dir);
  vView=normalize(-mv.xyz);
  vPos=dir;
  gl_Position=projectionMatrix*mv;
}
`;

const NUCLEUS_FRAG = /* glsl */ `
uniform vec3 uColor;
uniform vec3 uAccent;
uniform vec3 uRimColor;
uniform vec3 uDeep;
uniform float uTime;
uniform float uLevel;
uniform float uSpark;
varying vec3 vN;
varying vec3 vView;
varying vec3 vPos;
${NOISE}
void main(){
  float f=1.0-max(dot(normalize(vN),vView),0.0);
  float fres=pow(f,2.2);
  float veins=1.0-abs(snoise(vPos*3.2+vec3(uTime*0.25,-uTime*0.18,uTime*0.12)));
  veins=pow(veins,7.0);
  float swirl=0.5+0.5*sin(atan(vPos.y,vPos.x)*3.0+vPos.z*4.0+uTime*0.6);
  vec3 irid=mix(uRimColor,uAccent,swirl);
  vec3 col=uDeep*0.35*(1.0-f)+irid*fres*1.1+uColor*veins*(0.55+uSpark*0.6+uLevel*0.8);
  col+=uColor*pow(1.0-f,4.0)*(0.18+uLevel*0.4);
  gl_FragColor=vec4(col*0.55,1.0);
  #include <colorspace_fragment>
}
`;

function tendrilGeometry(strands: number, perStrand: number): THREE.BufferGeometry {
  const n = strands * perStrand;
  const pos = new Float32Array(n * 3);
  const dir = new Float32Array(n * 3);
  const bend = new Float32Array(n * 3);
  const tt = new Float32Array(n);
  const seed = new Float32Array(n);
  const d = new THREE.Vector3();
  const b = new THREE.Vector3();
  for (let s = 0; s < strands; s++) {
    d.randomDirection();
    b.randomDirection().cross(d).normalize();
    const sd = Math.random();
    for (let j = 0; j < perStrand; j++) {
      const i = s * perStrand + j;
      dir.set([d.x, d.y, d.z], i * 3);
      bend.set([b.x, b.y, b.z], i * 3);
      tt[i] = j / (perStrand - 1);
      seed[i] = sd;
    }
  }
  const g = pointsGeometry(pos);
  g.setAttribute("aDir", new THREE.BufferAttribute(dir, 3));
  g.setAttribute("aBend", new THREE.BufferAttribute(bend, 3));
  g.setAttribute("aT", new THREE.BufferAttribute(tt, 1));
  g.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
  return g;
}

function fibonacciSphere(count: number): Float32Array {
  const out = new Float32Array(count * 3);
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < count; i++) {
    const y = 1 - (i / (count - 1)) * 2;
    const r = Math.sqrt(1 - y * y);
    const a = golden * i;
    out[i * 3] = Math.cos(a) * r;
    out[i * 3 + 1] = y;
    out[i * 3 + 2] = Math.sin(a) * r;
  }
  return out;
}

function pointsGeometry(positions: Float32Array): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 4);
  return g;
}

function orbitGeometry(count: number, radius: number, phase: number): THREE.BufferGeometry {
  const positions = new Float32Array(count * 3);
  const seeds = new Float32Array(count);
  const sizes = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const t = i / count;
    const angle = t * Math.PI * 2;
    const seed = (t + phase) % 1;
    const r = radius + Math.sin(angle * 7 + phase * 9) * 0.012 + Math.sin(angle * 13 + phase * 4) * 0.006;
    positions[i * 3] = Math.cos(angle) * r;
    positions[i * 3 + 1] = Math.sin(angle) * r;
    positions[i * 3 + 2] = Math.sin(angle * 3 + phase * 6) * 0.025;
    seeds[i] = seed;
    sizes[i] = seed > 0.975 ? 22 : 10 + seed * 5;
  }
  const geometry = pointsGeometry(positions);
  geometry.setAttribute("aSeed", new THREE.BufferAttribute(seeds, 1));
  geometry.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));
  return geometry;
}

function dustGeometry(count: number): THREE.BufferGeometry {
  const pos = new Float32Array(count * 3);
  const seed = new Float32Array(count);
  const size = new Float32Array(count);
  const clusters: THREE.Vector3[] = [];
  for (let i = 0; i < 46; i++) {
    clusters.push(
      new THREE.Vector3()
        .randomDirection()
        .multiplyScalar(1.08 + Math.random() * 0.4),
    );
  }
  const v = new THREE.Vector3();
  for (let i = 0; i < count; i++) {
    const c = clusters[Math.floor(Math.random() * clusters.length)];
    if (c && Math.random() < 0.6) {
      v.randomDirection().multiplyScalar(Math.pow(Math.random(), 1.6) * 0.14).add(c);
    } else {
      v.randomDirection().multiplyScalar(1.05 + Math.pow(Math.random(), 2.2) * 1.2);
    }
    pos[i * 3] = v.x;
    pos[i * 3 + 1] = v.y;
    pos[i * 3 + 2] = v.z;
    const s = Math.random();
    seed[i] = s;
    size[i] = s > 0.985 ? 34 + Math.random() * 22 : 9 + Math.random() * 10;
  }
  const g = pointsGeometry(pos);
  g.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
  g.setAttribute("aSize", new THREE.BufferAttribute(size, 1));
  return g;
}

export type OrbScene = {
  setMode: (mode: OrbMode) => void;
  /** Drive the body with a real voice level (0..1); null returns to the built-in rhythm. */
  setLevel: (level: number | null) => void;
  dispose: () => void;
};

const lerp = THREE.MathUtils.lerp;

// The body's colours live in linear space and reach the screen through the sRGB transfer
// curve, so anything wearing them has to read them the same way to match exactly.
const toSrgb = (v: number) => {
  const x = THREE.MathUtils.clamp(v, 0, 1);
  return x <= 0.0031308 ? x * 12.92 : 1.055 * Math.pow(x, 1 / 2.4) - 0.055;
};
const to255 = (v: number) => Math.round(toSrgb(v) * 255);

export function createOrbScene(mount: HTMLElement, onReady: () => void): OrbScene {
  const nav = navigator as Navigator & { deviceMemory?: number };
  const lowPower = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    || (nav.hardwareConcurrency > 0 && nav.hardwareConcurrency <= 4)
    || (nav.deviceMemory !== undefined && nav.deviceMemory <= 4);
  const frameInterval = lowPower ? 1000 / 30 : 0;
  const renderer = new THREE.WebGLRenderer({ antialias: !lowPower, alpha: false, powerPreference: lowPower ? "low-power" : "high-performance" });
  renderer.setClearColor(0x000000, 1);
  const canvas = renderer.domElement;
  canvas.style.display = "block";
  canvas.style.width = "100%";
  canvas.style.height = "100%";
  mount.appendChild(canvas);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 50);
  const orb = new THREE.Group();
  const stage = new THREE.Group();
  stage.position.y = 0.22; // leaves room for the mode selector below
  stage.add(orb);
  scene.add(stage);

  const paletteCanvas = document.createElement("canvas");
  paletteCanvas.width = paletteCanvas.height = 1;
  const paletteContext = paletteCanvas.getContext("2d", { willReadFrequently: true });
  const tokens = getComputedStyle(mount.ownerDocument.documentElement);
  const modes = structuredClone(MODES);
  if (paletteContext) {
    for (const mode of Object.keys(modes) as OrbMode[]) {
      for (const role of ["rim", "deep", "accent", "core"] as const) {
        paletteContext.clearRect(0, 0, 1, 1);
        paletteContext.fillStyle = tokens.getPropertyValue(`--orb-${mode}-${role}`).trim();
        paletteContext.fillRect(0, 0, 1, 1);
        const pixel = paletteContext.getImageData(0, 0, 1, 1).data;
        const color = new THREE.Color().setRGB((pixel[0] ?? 0) / 255, (pixel[1] ?? 0) / 255, (pixel[2] ?? 0) / 255, THREE.SRGBColorSpace);
        modes[mode][role] = [color.r, color.g, color.b];
      }
    }
  }
  const start = modes.idle;
  const shared = {
    uTime: { value: 0 },
    uEnergy: { value: start.energy },
    uBand: { value: 0 },
    uRipple: { value: 0 },
    uRingT: { value: 0 },
    uLevel: { value: 0 },
    uPulse: { value: start.corePulse },
    uBreath: { value: 0 },
    uFlare: { value: 0 },
    uSheen: { value: start.sheen },
    uSpark: { value: 0 },
    uGather: { value: 0 },
    uOrbit: { value: start.orbit },
    uGatherT: { value: 0 },
    uClock: { value: 0 },
    uRingAxis: { value: new THREE.Vector3(0, 0, 1) },
    uScale: { value: 1 },
    uRimColor: { value: new THREE.Color(...start.rim) },
    uDeep: { value: new THREE.Color(...start.deep) },
    uAccent: { value: new THREE.Color(...start.accent) },
    uColor: { value: new THREE.Color(...start.core) },
  };
  const blend = { transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending } as const;
  const disposables: { dispose: () => void }[] = [];

  const glowGeo = new THREE.PlaneGeometry(1, 1);
  const glowMat = new THREE.ShaderMaterial({ vertexShader: GLOW_VERT, fragmentShader: GLOW_FRAG, uniforms: { ...shared }, ...blend });
  const glow = new THREE.Mesh(glowGeo, glowMat);
  glow.scale.setScalar(10);
  stage.add(glow);

  const layers = lowPower ? [
    { count: 22000, layer: 0, radius: 1, opacity: 1, turn: 1, tilt: 0.22 },
    { count: 10000, layer: 1, radius: 0.965, opacity: 0.72, turn: -1.15, tilt: -0.16 },
    { count: 7000, layer: 2, radius: 0.93, opacity: 0.56, turn: 0.72, tilt: 0.12 },
    { count: 5200, layer: 3, radius: 1.035, opacity: 0.34, turn: -0.48, tilt: -0.09 },
  ] : [
    { count: 66000, layer: 0, radius: 1, opacity: 1, turn: 1, tilt: 0.22 },
    { count: 32000, layer: 1, radius: 0.965, opacity: 0.72, turn: -1.15, tilt: -0.16 },
    { count: 22000, layer: 2, radius: 0.93, opacity: 0.56, turn: 0.72, tilt: 0.12 },
    { count: 15000, layer: 3, radius: 1.035, opacity: 0.34, turn: -0.48, tilt: -0.09 },
  ];
  const shells: { points: THREE.Points; turn: number; tilt: number }[] = [];
  for (const l of layers) {
    const geo = pointsGeometry(fibonacciSphere(l.count));
    const mat = new THREE.ShaderMaterial({
      vertexShader: SHELL_VERT,
      fragmentShader: SHELL_FRAG,
      uniforms: {
        ...shared,
        uLayer: { value: l.layer },
        uRadius: { value: l.radius },
        uSize: { value: 16 },
        uOpacity: { value: l.opacity },
      },
      ...blend,
    });
    const points = new THREE.Points(geo, mat);
    orb.add(points);
    shells.push({ points, turn: l.turn, tilt: l.tilt });
    disposables.push(geo, mat);
  }

  const orbitSpecs = [
    { radius: 0.82, phase: 0.06, turn: 0.26, tilt: 0.22, count: lowPower ? 420 : 1100 },
    { radius: 1.04, phase: 0.37, turn: -0.18, tilt: -0.38, count: lowPower ? 500 : 1400 },
    { radius: 1.24, phase: 0.71, turn: 0.12, tilt: 0.52, count: lowPower ? 560 : 1600 },
  ];
  const particleOrbits: { points: THREE.Points; turn: number; tilt: number }[] = [];
  for (const ring of orbitSpecs) {
    const geo = orbitGeometry(ring.count, ring.radius, ring.phase);
    const mat = new THREE.ShaderMaterial({
      vertexShader: ORBIT_VERT,
      fragmentShader: ORBIT_FRAG,
      uniforms: { ...shared },
      ...blend,
    });
    const points = new THREE.Points(geo, mat);
    points.rotation.x = ring.tilt;
    orb.add(points);
    particleOrbits.push({ points, turn: ring.turn, tilt: ring.tilt });
    disposables.push(geo, mat);
  }

  const coreGeo = pointsGeometry(fibonacciSphere(lowPower ? 3500 : 9000));
  const coreMat = new THREE.ShaderMaterial({
    vertexShader: CORE_VERT,
    fragmentShader: CORE_FRAG,
    uniforms: { ...shared, uRadius: { value: 0.36 }, uSize: { value: 15 } },
    ...blend,
  });
  orb.add(new THREE.Points(coreGeo, coreMat));
  const nucleusGeo = new THREE.IcosahedronGeometry(1, lowPower ? 4 : 6);
  const nucleusMat = new THREE.ShaderMaterial({ vertexShader: NUCLEUS_VERT, fragmentShader: NUCLEUS_FRAG, uniforms: { ...shared }, ...blend });
  const nucleus = new THREE.Mesh(nucleusGeo, nucleusMat);
  orb.add(nucleus);
  disposables.push(nucleusGeo, nucleusMat);

  const tendrilGeo = tendrilGeometry(lowPower ? 28 : 54, lowPower ? 60 : 110);
  const tendrilMat = new THREE.ShaderMaterial({
    vertexShader: TENDRIL_VERT,
    fragmentShader: TENDRIL_FRAG,
    uniforms: { ...shared },
    ...blend,
  });
  const tendrils = new THREE.Points(tendrilGeo, tendrilMat);
  orb.add(tendrils);
  disposables.push(tendrilGeo, tendrilMat);

  const dustGeo = dustGeometry(lowPower ? 900 : 2600);
  const dustMat = new THREE.ShaderMaterial({
    vertexShader: DUST_VERT,
    fragmentShader: DUST_FRAG,
    uniforms: { ...shared, uColor: shared.uRimColor },
    ...blend,
  });
  const dust = new THREE.Points(dustGeo, dustMat);
  stage.add(dust);
  disposables.push(coreGeo, coreMat, dustGeo, dustMat, glowGeo, glowMat);

  const resize = () => {
    const w = Math.max(1, mount.clientWidth);
    const h = Math.max(1, mount.clientHeight);
    const dpr = Math.min(window.devicePixelRatio || 1, lowPower ? 1.25 : 2);
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Keep the orb the same share of the smaller screen side on phones and desktops.
    const base = 9.4;
    camera.position.z = camera.aspect < 0.95 ? base * (0.95 / camera.aspect) * 0.8 : base;
    camera.updateProjectionMatrix();
    shared.uScale.value = (h * dpr) / 900;
  };
  const observer = new ResizeObserver(resize);
  observer.observe(mount);
  resize();

  const pointer = { x: 0, y: 0 };
  const onMove = (ev: PointerEvent) => {
    pointer.x = (ev.clientX / window.innerWidth) * 2 - 1;
    pointer.y = (ev.clientY / window.innerHeight) * 2 - 1;
  };
  if (!lowPower) window.addEventListener("pointermove", onMove);

  let target: ModeParams = start;
  const cur = { ...start };
  let externalLevel: number | null = null;
  let level = 0;
  let clock = 0;
  let last = performance.now();
  let raf = 0;
  let announced = false;
  let ringWander = 0;

  const ease = (k: number) => {
    cur.energy = lerp(cur.energy, target.energy, k);
    cur.levelGain = lerp(cur.levelGain, target.levelGain, k);
    cur.band = lerp(cur.band, target.band, k);
    cur.ripple = lerp(cur.ripple, target.ripple, k);
    cur.ringSpeed = lerp(cur.ringSpeed, target.ringSpeed, k);
    cur.spin = lerp(cur.spin, target.spin, k);
    cur.twist = lerp(cur.twist, target.twist, k);
    cur.flow = lerp(cur.flow, target.flow, k);
    cur.corePulse = lerp(cur.corePulse, target.corePulse, k);
    cur.breath = lerp(cur.breath, target.breath, k);
    cur.flare = lerp(cur.flare, target.flare, k);
    cur.sheen = lerp(cur.sheen, target.sheen, k);
    cur.spark = lerp(cur.spark, target.spark, k);
    cur.gather = lerp(cur.gather, target.gather, k);
    cur.orbit = lerp(cur.orbit, target.orbit, k);
    shared.uRimColor.value.lerp(new THREE.Color(...target.rim), k);
    shared.uDeep.value.lerp(new THREE.Color(...target.deep), k);
    shared.uAccent.value.lerp(new THREE.Color(...target.accent), k);
    shared.uColor.value.lerp(new THREE.Color(...target.core), k);
  };

  // The body publishes its own live colour onto the document root, so the chat and every
  // glass surface wear exactly what the orb is showing right now — not a palette guessed
  // per mode. Throttled and skipped when nothing moved, to keep the style recalc cheap.
  const TINT_INTERVAL = lowPower ? 1 / 12 : 1 / 30;
  const tintLin = new THREE.Color();
  const written = { r: -1, g: -1, b: -1, a: -1, c: -1, d: -1 };
  let tintClock = 0;

  const publishTint = (dt: number) => {
    tintClock += dt;
    if (tintClock < TINT_INTERVAL) return;
    tintClock = 0;
    // What the eye reads as the body's colour: the deep field pulling up into the lit rim,
    // shaded by the accent, and lifted toward the core while the voice is on.
    tintLin
      .copy(shared.uDeep.value)
      .lerp(shared.uRimColor.value, 0.62)
      .lerp(shared.uAccent.value, 0.3)
      .lerp(shared.uColor.value, 0.12 + level * 0.22);
    const r = to255(tintLin.r);
    const g = to255(tintLin.g);
    const b = to255(tintLin.b);
    const a = to255(shared.uAccent.value.r);
    const c = to255(shared.uAccent.value.g);
    const d = to255(shared.uAccent.value.b);
    if (r === written.r && g === written.g && b === written.b && a === written.a && c === written.c && d === written.d) return;
    written.r = r; written.g = g; written.b = b; written.a = a; written.c = c; written.d = d;
    const root = mount.ownerDocument.documentElement;
    root.style.setProperty("--orb-tint", `rgb(${r} ${g} ${b})`);
    root.style.setProperty("--orb-accent", `rgb(${a} ${c} ${d})`);
  };

  // Built-in rhythm standing in for a voice: phrases with pauses, syllables inside them.
  const rhythm = (t: number) => {
    const phrase = THREE.MathUtils.smoothstep(Math.sin(t * 0.8) + Math.sin(t * 0.31 + 1.0) * 0.5, -0.5, 0.2);
    const syllable = 0.5 + 0.5 * Math.sin(t * 5.2) * Math.sin(t * 2.3 + 0.7);
    return phrase * (0.3 + 0.7 * syllable);
  };

  if (import.meta.env.DEV) {
    // Dev-only: window.__orb.snap(level?) jumps straight to the current mode's settled look,
    // optionally pinning the voice level (0..1).
    (window as unknown as { __orb?: unknown }).__orb = {
      snap: (v?: number) => {
        ease(1);
        if (v !== undefined) externalLevel = level = v;
      },
    };
  }

  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    if (frameInterval && now - last < frameInterval) return;
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    clock += dt;
    ease(1 - Math.exp(-MODE_FOLLOW * dt));
    const wanted = externalLevel ?? rhythm(clock);
    level += (wanted - level) * (1 - Math.exp(-LEVEL_FOLLOW * dt));
    const voiced = level * Math.min(1, cur.levelGain * 4);

    shared.uTime.value += dt * cur.flow;
    shared.uRingT.value += dt * cur.ringSpeed * (1 + voiced * 0.6);
    shared.uEnergy.value = cur.energy + level * cur.levelGain;
    shared.uBand.value = cur.band;
    shared.uRipple.value = cur.ripple;
    shared.uLevel.value = voiced;
    shared.uPulse.value = cur.corePulse;
    shared.uFlare.value = cur.flare;
    shared.uSheen.value = cur.sheen;
    shared.uSpark.value = cur.spark;
    shared.uGather.value = cur.gather;
    shared.uOrbit.value = cur.orbit;
    shared.uGatherT.value += dt * 0.11;
    shared.uClock.value = clock;
    // Wave centre drifts around the body; voice peaks push it to a new side.
    ringWander += dt * (0.25 + voiced * 1.6);
    const ax = Math.sin(ringWander * 0.9) * (0.25 + cur.flare * 0.75);
    const ay = Math.cos(ringWander * 0.63 + 1.3) * (0.25 + cur.flare * 0.7);
    shared.uRingAxis.value.set(ax, ay, 1).normalize();
    nucleus.rotation.y += dt * 0.3;
    nucleus.rotation.x += dt * 0.11;
    publishTint(dt);

    // Breathing: a slow inhale and a slightly longer exhale swell the whole body.
    const b = Math.sin((clock / BREATH_SECONDS) * Math.PI * 2);
    const breath = cur.breath * (b + 0.25 * Math.sin((clock / BREATH_SECONDS) * Math.PI * 4));
    shared.uBreath.value = breath;
    orb.scale.setScalar(1 + breath);
    dust.scale.setScalar(1 + breath * 0.5);

    orb.rotation.y += dt * cur.spin;
    orb.rotation.x += (pointer.y * 0.14 + 0.2 - orb.rotation.x) * 0.03;
    orb.rotation.z += (pointer.x * -0.06 - orb.rotation.z) * 0.03;
    for (const s of shells) {
      s.points.rotation.y += dt * cur.twist * s.turn;
      s.points.rotation.x += dt * cur.twist * s.tilt;
    }
    for (const ring of particleOrbits) {
      ring.points.rotation.y += dt * ring.turn * (0.08 + cur.orbit * 0.32);
      ring.points.rotation.x += dt * ring.tilt * (0.04 + cur.orbit * 0.18);
      ring.points.scale.setScalar(1 + cur.flare * 0.08 + voiced * 0.045);
    }
    tendrils.rotation.y -= dt * (0.05 + cur.twist * 0.4);
    dust.rotation.y -= dt * 0.025;
    dust.rotation.x = orb.rotation.x * 0.5;

    renderer.render(scene, camera);
    if (!announced) {
      announced = true;
      onReady();
    }
  };
  raf = requestAnimationFrame(frame);

  return {
    setMode: (mode) => {
      target = modes[mode];
    },
    setLevel: (v) => {
      externalLevel = v === null ? null : THREE.MathUtils.clamp(v, 0, 1);
    },
    dispose: () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      window.removeEventListener("pointermove", onMove);
      for (const d of disposables) d.dispose();
      renderer.dispose();
      canvas.remove();
    },
  };
}
