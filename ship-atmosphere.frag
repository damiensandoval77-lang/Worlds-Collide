precision highp float;
varying vec3 vPos,vNormal,vColor;
varying float vGlow;
uniform vec3 uEye,uFog,uSun;
uniform vec4 uHeroCutaway;
uniform float uShipArt,uHeroArt,uHeroOpacity;
uniform sampler2D uShipVista;
uniform sampler2D uMod0,uMod1,uMod2,uMod3,uMod4,uMod5;
uniform float uModEnabled;
void main(){
  bool shipBulkhead=vGlow< -1.5;
  float glow=shipBulkhead?-vGlow-2.:vGlow;
  vec3 baseColor=vColor;
  if(uShipArt>.5&&uHeroArt<.5&&abs(vGlow-1.375)<.001){
    glow=0.;
    if(uModEnabled>.5){
      vec4 sampleColor;
      if(vColor.z<.5)sampleColor=texture2D(uMod0,vColor.xy);
      else if(vColor.z<1.5)sampleColor=texture2D(uMod1,vColor.xy);
      else if(vColor.z<2.5)sampleColor=texture2D(uMod2,vColor.xy);
      else if(vColor.z<3.5)sampleColor=texture2D(uMod3,vColor.xy);
      else if(vColor.z<4.5)sampleColor=texture2D(uMod4,vColor.xy);
      else sampleColor=texture2D(uMod5,vColor.xy);
      if(sampleColor.a<.45)discard;
      baseColor=sampleColor.rgb;
    }else baseColor=vec3(.35,.42,.46);
  }
  // The station camera stays inside its architecture. Keep the existing
  // outdoor mission cutaway, but never punch a hole through an interior wall.
  if(uShipArt<.5){
    /* WC_CAMERA_CUTAWAY */
  }
  if(glow>1.5){
    // Project the same original vista along each backdrop's horizontal axis;
    // a side window must not sample one constant column of the north image.
    float horizontal=abs(vNormal.x)>.5?vPos.z:vPos.x;
    if(vNormal.x<-.5||vNormal.z<-.5)horizontal=-horizontal;
    vec2 uv=clamp((vec2(horizontal,vPos.y)-vec2(-2400.,-1000.))/vec2(4800.,1800.),0.,1.);
    gl_FragColor=vec4(texture2D(uShipVista,uv).rgb,1.);
    return;
  }
  if(glow<-.01){gl_FragColor=vec4(baseColor,-glow);return;}
  vec3 n=normalize(vNormal),view=normalize(uEye-vPos);
  float rim=pow(1.-max(dot(n,view),0.),3.);
  float d=length(uEye-vPos),edge=1.-smoothstep(0.,.19,abs(dot(n,view)));
  vec3 c;
  float fog;
  // Each fragment evaluates one material path; none is shaded and then overwritten.
  if(uHeroArt>.5){
    // A soft camera-side fill preserves rear costume colors at phone scale.
    vec3 key=normalize(vec3(-.35,.82,.45));
    float diffuse=max(dot(n,key),0.),backFill=max(dot(n,normalize(vec3(.45,.42,.78))),0.);
    c=baseColor*(.37+.15*n.y+diffuse*.77)+baseColor*vec3(.16,.21,.28)*backFill;
    c+=pow(max(dot(n,normalize(view+key)),0.),42.)*.08;
    if(uShipArt>.5)c+=vec3(.025,.041,.055)*rim;
    c+=(baseColor*.15+vec3(.018))*rim;
    c*=1.-edge*.12;
    fog=(uShipArt>.5?smoothstep(650.,1950.,d)*.29:smoothstep(390.,1450.,d)*.76)*.5;
  }else if(uShipArt>.5){
    // Neutral ivory hull, dark deck and warm key light remain separate materials.
    vec3 key=normalize(vec3(-.35,.86,.48));
    float diffuse=max(dot(n,key),0.),bounce=max(dot(n,normalize(vec3(.65,.28,-.66))),0.);
    c=baseColor*(.29+.12*n.y+diffuse*.68)*vec3(1.065,1.025,.96);
    // Broad, low-cost overhead light pools suggest alternating ceiling bays.
    // World anchored so lighting does not swim with the camera.
    vec2 bay=abs(fract(vPos.xz/150.+.5)-.5)*2.;
    float pool=1.-smoothstep(.15,1.,min(bay.x,bay.y));
    float ceilingBounce=smoothstep(35.,270.,vPos.y);
    c+=baseColor*(.045+pool*.10)*vec3(1.08,1.035,.92)*(1.-ceilingBounce*.45);
    c+=baseColor*vec3(.12,.18,.22)*bounce;
    c+=baseColor*.11*max(dot(n,view),0.);
    c*=mix(.66,1.,smoothstep(0.,52.,vPos.y));
    c+=pow(max(dot(n,normalize(view+key)),0.),48.)*.09;
    c+=baseColor*vec3(.10,.12,.14)*rim;
    // Fine material variation, without the noisy blue concrete grain of the prototype.
    float grain2=fract(sin(dot(floor(vPos*.14),vec3(19.19,71.13,24.7)))*43758.5453);
    c*=1.+(grain2-.5)*(vPos.y<3.?.025:.012);
    c*=1.-edge*.10;
    fog=smoothstep(650.,1950.,d)*.29;
  }else{
    float sun=max(dot(n,normalize(vec3(-.55,.82,.32))),0.);
    float fill=max(dot(n,normalize(vec3(.6,.35,-.8))),0.);
    float hemi=.31+.20*n.y;
    c=baseColor*(hemi+sun*.91)*uSun+baseColor*vec3(.16,.23,.31)*fill;
    float spec=pow(max(dot(n,normalize(view+normalize(vec3(-.55,.82,.32)))),0.),36.);
    c+=spec*.25*(1.-glow)+baseColor*vec3(.12,.16,.24)*rim;
    float grain=fract(sin(dot(floor(vPos*1.65),vec3(12.9898,78.233,39.425)))*43758.5453);
    float grain2=fract(sin(dot(floor(vPos*.14),vec3(19.19,71.13,24.7)))*43758.5453);
    float amount=vPos.y<3.?0.055:0.008;
    c*=1.+(grain-.5)*amount+(grain2-.5)*amount*.7;
    c*=1.-edge*.17;
    fog=smoothstep(390.,1450.,d)*.76;
  }
  c=mix(c,baseColor*1.2,clamp(glow,0.,1.));
  c=mix(c,uFog,fog);
  gl_FragColor=vec4(pow(max(c,vec3(0.)),vec3(uShipArt>.5||uHeroArt>.5?.90:.87)),uHeroArt>.5?uHeroOpacity:1.);
}
