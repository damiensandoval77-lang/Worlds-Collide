// Isolated graphics pilot; no change to collision, controls, saves or combat.
const wcGraphicsPilot=(()=>{
  const enabled=new URLSearchParams(location.search).get('graphics')==='imported';
  const data=new Float32Array(@MESH@);
  let visible=true, ready=false, drawn=0, status=enabled?'loading':'disabled';
  const publish=()=>{document.documentElement.dataset.graphicsPilot=status;};
  publish();
  if(enabled){
    const tex=G.createTexture(), uniform=G.getUniformLocation(pr,'uGraphicsAlbedo');
    const img=new Image();
    img.onload=()=>{
      try{
        G.activeTexture(G.TEXTURE1);G.bindTexture(G.TEXTURE_2D,tex);
        G.pixelStorei(G.UNPACK_FLIP_Y_WEBGL,false);
        G.texImage2D(G.TEXTURE_2D,0,G.RGBA,G.RGBA,G.UNSIGNED_BYTE,img);
        G.texParameteri(G.TEXTURE_2D,G.TEXTURE_WRAP_S,G.CLAMP_TO_EDGE);
        G.texParameteri(G.TEXTURE_2D,G.TEXTURE_WRAP_T,G.CLAMP_TO_EDGE);
        G.texParameteri(G.TEXTURE_2D,G.TEXTURE_MIN_FILTER,G.LINEAR);
        G.texParameteri(G.TEXTURE_2D,G.TEXTURE_MAG_FILTER,G.LINEAR);
        G.activeTexture(G.TEXTURE0);
        ready=!!uniform; status=ready?'ready':'failed';publish();pausedRender=false;
      }catch(error){G.activeTexture(G.TEXTURE0);status='failed';publish();console.error('Pilot texture',error);}
    };
    img.onerror=()=>{status='failed';publish();};
    img.src='data:image/png;base64,@ALBEDO@';
    const original=draw;
    draw=function(){
      drawn=0;
      if(ready){G.useProgram(pr);G.activeTexture(G.TEXTURE1);G.bindTexture(G.TEXTURE_2D,tex);G.uniform1i(uniform,1);G.activeTexture(G.TEXTURE0);}
      return original();
    };
  }
  function lockers(x,z){
    if(!enabled||!ready||!visible)return false;
    for(const offset of [-110/3,0,110/3]){
      for(let i=0;i<data.length;i+=10){
        verts.push(x+data[i],data[i+1],z+offset+data[i+2],data[i+3],data[i+4],data[i+5],data[i+6],data[i+7],0,-8);
      }
      drawn++;
    }
    return true;
  }
  if(new URLSearchParams(location.search).has('verify')){
    window.__wcGraphicsPilot=()=>({enabled,ready,status,drawn,triangles:data.length/30*drawn});
    window.__wcGraphicsToggle=value=>{visible=!!value;};
  }
  return {enabled,lockers};
})();
