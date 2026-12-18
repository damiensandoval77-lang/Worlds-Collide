/* Original environment artwork and lighting. No gameplay state or save schema changes. */
const wcShipSkyURL='data:image/webp;base64,@@SHIP_VISTA@@';
function wcShipInterior(){return !!(WC.spaceship&&WC.spaceship.active());}
function wcDrawShipSky(){
  quad([-1800,-1000,-1450],[1800,-1000,-1450],[1800,800,-1450],[-1800,800,-1450],'#ffffff',2);
}
const wcArtDirection=(()=>{
  const ship=G.getUniformLocation(pr,'uShipArt'),heroLight=G.getUniformLocation(pr,'uHeroArt'),vista=G.getUniformLocation(pr,'uShipVista'),section=G.getUniformLocation(pr,'uShipSectionCutaway');
  if(ship===null||heroLight===null||vista===null||section===null)throw Error('Art-direction shader integration is incomplete');
  const texture=G.createTexture();
  G.activeTexture(G.TEXTURE0);G.bindTexture(G.TEXTURE_2D,texture);
  G.texImage2D(G.TEXTURE_2D,0,G.RGBA,1,1,0,G.RGBA,G.UNSIGNED_BYTE,new Uint8Array([8,14,31,255]));
  G.texParameteri(G.TEXTURE_2D,G.TEXTURE_WRAP_S,G.CLAMP_TO_EDGE);G.texParameteri(G.TEXTURE_2D,G.TEXTURE_WRAP_T,G.CLAMP_TO_EDGE);
  G.texParameteri(G.TEXTURE_2D,G.TEXTURE_MIN_FILTER,G.LINEAR);G.texParameteri(G.TEXTURE_2D,G.TEXTURE_MAG_FILTER,G.LINEAR);
  document.documentElement.dataset.shipArtwork='loading';
  const ready=new Promise(resolve=>{
    const img=new Image();
    img.onload=()=>{
      try{
        G.activeTexture(G.TEXTURE0);G.bindTexture(G.TEXTURE_2D,texture);
        G.pixelStorei(G.UNPACK_FLIP_Y_WEBGL,true);
        G.texImage2D(G.TEXTURE_2D,0,G.RGBA,G.RGBA,G.UNSIGNED_BYTE,img);
        G.pixelStorei(G.UNPACK_FLIP_Y_WEBGL,false);
        document.documentElement.dataset.shipArtwork='ready';pausedRender=false;resolve(true);
      }catch(error){document.documentElement.dataset.shipArtwork='failed';console.error('Zenith artwork failed',error);resolve(false);}
    };
    img.onerror=()=>{document.documentElement.dataset.shipArtwork='failed';console.error('Zenith artwork could not decode');resolve(false);};
    img.src=wcShipSkyURL;
  });
  const priorInit=initRigs;
  initRigs=async function(){await ready;return priorInit();};
  const priorTheme=theme;
  theme=function(){const t=priorTheme();return wcShipInterior()?{...t,fog:'#080f1b',sun:[1.05,1.02,.98]}:t;};
  const priorDraw=draw;
  let lastInterior=null;
  draw=function(){
    const interior=wcShipInterior();
    G.useProgram(pr);G.uniform1f(ship,interior?1:0);G.uniform1f(heroLight,0);
    G.activeTexture(G.TEXTURE0);G.bindTexture(G.TEXTURE_2D,texture);G.uniform1i(vista,0);
    if(interior!==lastInterior){document.documentElement.dataset.shipInterior=interior?'true':'false';lastInterior=interior;}
    return priorDraw();
  };
  const priorBuffer=drawBuffer;
  drawBuffer=function(buffer,count,values){
    if(buffer!==sb)return priorBuffer(buffer,count,values);
    const rect=wcShipInterior()?WC.spaceship.foregroundCutaway(eye):null;
    G.uniform4f(section,...(rect||[0,0,0,0]));
    try{return priorBuffer(buffer,count,values);}finally{G.uniform4f(section,0,0,0,0);}
  };
  const priorHero=rigDrawHero;
  rigDrawHero=function(...args){
    G.useProgram(pr);G.uniform1f(heroLight,1);
    try{return priorHero(...args);}finally{G.uniform1f(heroLight,0);}
  };
  return {ready};
})();
