/* A camera-facing cutaway only for the static world; collisions and meshes are unchanged.

WC_VISIBILITY_UNIFORM_BEGIN
uniform vec4 uHeroCutaway;
WC_VISIBILITY_UNIFORM_END

WC_VISIBILITY_FRAGMENT_BEGIN
if(uHeroCutaway.w>.5&&vPos.y>12.){
  vec3 ray=uHeroCutaway.xyz-uEye;
  float depth=length(ray);
  vec3 forward=ray/max(depth,.001);
  float along=dot(vPos-uEye,forward);
  if(along>2.&&along<depth-8.){
    vec3 right=normalize(vec3(forward.z,0.,-forward.x));
    vec3 up=cross(right,forward);
    vec3 offset=vPos-uEye-forward*along;
    vec2 aperture=vec2(34.,51.)*uHeroCutaway.w*max(.05,along/depth);
    vec2 distanceToView=vec2(dot(offset,right),dot(offset,up))/aperture;
    if(dot(distanceToView,distanceToView)<1.)discard;
  }
}
WC_VISIBILITY_FRAGMENT_END
*/
const wcVisibility=(()=>{
  const uniform=G.getUniformLocation(pr,'uHeroCutaway');
  if(uniform===null)throw Error('The world visibility shader was not integrated.');
  const previousDrawBuffer=drawBuffer,verify=new URLSearchParams(location.search).has('verify');
  let enabled=true,lastFocus=null;
  drawBuffer=function(buffer,count,values){
    if(buffer!==sb||!enabled)return previousDrawBuffer(buffer,count,values);
    const size=hero().name==='Faultline'?1.28:1,center=(p.jumpHeight||0)+32.5*size;
    G.uniform4f(uniform,p.x,center,p.y,size);
    if(verify)lastFocus={x:p.x,y:center,z:p.y,scale:size,lift:p.jumpHeight||0};
    try{return previousDrawBuffer(buffer,count,values);}
    finally{G.uniform4f(uniform,0,0,0,0);}
  };
  if(verify)window.__wcVisibility={
    enable:value=>{enabled=value!==false;pausedRender=false;return enabled;},
    snapshot:()=>({enabled,focus:lastFocus?{...lastFocus}:null})
  };
  return {};
})();
