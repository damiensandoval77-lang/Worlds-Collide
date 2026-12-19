/* Exact semantic calls approved by ART-001. Never recolor by position or global palette. */
const surfaces = [
 ['neck-collar',"armor(0,49,-.1,[[-1.9,3.7,2.9],[1.2,3.5,2.7],[2.0,2.7,2.1]],dark,2);",'dark',1],
 ['scarf-root',"plate(0,46.1,-4.7,6.1,4.1,.65,0x8c67bd,16,-.12);",'0x8c67bd',1],
 ['scarf-middle',"plate(-5.0,37.4,-7.0,2.15,12.8,.4,0x76549f,17,-.28);",'0x76549f',1],
 ['scarf-tip',"plate(-7.7,27.0,-10.2,1.65,9.6,.32,0xb18af2,18,-.22);",'0xb18af2',1],
 ['head',"ell(0,57.3,0,w,5.05,3.1,pal[0]);",'pal[0]',1],
 ['jaw',"armor(0,54.5,.6,[[-2.0,w*.57,1.7],[-.2,w*.79,2.5],[1.9,w*.88,2.7]],pal[0],3);",'pal[0]',1],
 ['ear',"ell(s*w*.96,57.0,0,.48,1.0,.55,pal[0],0,3,6,8);",'pal[0]',2],
 ['nose',"ell(0,56.8,3.04,.5,.86,.53,pal[0],0,3,6,8);",'pal[0]',1]
].map(([id,original,color,calls])=>({id,original,candidate:original.replace(color,`wcNightglassMaterials.color(hero,'${id}',${color})`),calls}));
module.exports = surfaces;
