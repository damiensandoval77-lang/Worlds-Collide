precision highp float;
varying vec3 vPos,vNormal,vColor;
varying float vGlow;
uniform vec3 uEye,uFog,uSun;
uniform vec4 uHeroCutaway;
uniform vec4 uShipSectionCutaway;
uniform float uShipArt,uHeroArt;
uniform sampler2D uShipVista;
void main(){
  bool shipBulkhead=vGlow< -1.5;
  float glow=shipBulkhead?-vGlow-2.:vGlow;
  // Lower one actual foreground wall section to its capped base. This keeps
  // nearby floor visible without punching a circular hole through ship panels.
  if(shipBulkhead&&uShipArt>.5&&uHeroCutaway.w>.5&&uShipSectionCutaway.z>uShipSectionCutaway.x&&vPos.y>12.
     &&vPos.x>uShipSectionCutaway.x&&vPos.x<uShipSectionCutaway.z
     &&vPos.z>uShipSectionCutaway.y&&vPos.z<uShipSectionCutaway.w)discard;
  /* WC_CAMERA_CUTAWAY */
  if(glow>1.5){
    vec2 uv=clamp((vPos.xy-vec2(-1800.,-1000.))/vec2(3600.,1800.),0.,1.);
    gl_FragColor=vec4(texture2D(uShipVista,uv).rgb,1.);
    return;
  }
  if(glow<-.01){gl_FragColor=vec4(vColor,-glow);return;}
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
    c=vColor*(.48+.12*n.y+diffuse*.65)+vColor*vec3(.20,.22,.25)*backFill;
    c+=pow(max(dot(n,normalize(view+key)),0.),42.)*.10;
    c+=(vColor*.15+vec3(.018))*rim;
    c*=1.-edge*.12;
    fog=(uShipArt>.5?smoothstep(650.,1950.,d)*.29:smoothstep(390.,1450.,d)*.76)*.5;
  }else if(uShipArt>.5){
    // Neutral ivory hull, dark deck and warm key light remain separate materials.
    vec3 key=normalize(vec3(-.35,.86,.48));
    float diffuse=max(dot(n,key),0.),bounce=max(dot(n,normalize(vec3(.65,.28,-.66))),0.);
    c=vColor*(.39+.13*n.y+diffuse*.63)*vec3(1.07,1.035,.97);
    c+=vColor*vec3(.12,.18,.22)*bounce;
    c+=pow(max(dot(n,normalize(view+key)),0.),48.)*.13;
    c+=vColor*vec3(.10,.12,.14)*rim;
    // Fine material variation, without the noisy blue concrete grain of the prototype.
    float grain2=fract(sin(dot(floor(vPos*.14),vec3(19.19,71.13,24.7)))*43758.5453);
    c*=1.+(grain2-.5)*(vPos.y<3.?.025:.012);
    c*=1.-edge*.10;
    fog=smoothstep(650.,1950.,d)*.29;
  }else{
    float sun=max(dot(n,normalize(vec3(-.55,.82,.32))),0.);
    float fill=max(dot(n,normalize(vec3(.6,.35,-.8))),0.);
    float hemi=.31+.20*n.y;
    c=vColor*(hemi+sun*.91)*uSun+vColor*vec3(.16,.23,.31)*fill;
    float spec=pow(max(dot(n,normalize(view+normalize(vec3(-.55,.82,.32)))),0.),36.);
    c+=spec*.25*(1.-glow)+vColor*vec3(.12,.16,.24)*rim;
    float grain=fract(sin(dot(floor(vPos*1.65),vec3(12.9898,78.233,39.425)))*43758.5453);
    float grain2=fract(sin(dot(floor(vPos*.14),vec3(19.19,71.13,24.7)))*43758.5453);
    float amount=vPos.y<3.?0.055:0.008;
    c*=1.+(grain-.5)*amount+(grain2-.5)*amount*.7;
    c*=1.-edge*.17;
    fog=smoothstep(390.,1450.,d)*.76;
  }
  c=mix(c,vColor*1.2,clamp(glow,0.,1.));
  c=mix(c,uFog,fog);
  gl_FragColor=vec4(pow(max(c,vec3(0.)),vec3(uShipArt>.5||uHeroArt>.5?.90:.87)),1.);
}
