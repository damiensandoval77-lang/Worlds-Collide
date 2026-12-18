/* Serve the assembled release, including generated atlas files, during browser acceptance. */
const fs=require('node:fs'), http=require('node:http'), path=require('node:path');
module.exports = function createGameServer() {
 const root=path.resolve('_site');
 return http.createServer((req,res)=>{
  let pathname;
  try { pathname=decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname); }
  catch (_) {res.statusCode=400;res.end();return;}
  const file=path.resolve(root,'.'+(pathname==='/'?'/index.html':pathname));
  if(!file.startsWith(root+path.sep)){res.statusCode=403;res.end();return;}
  fs.readFile(file,(error,body)=>{
   if(error){res.statusCode=404;res.end();return;}
   const types={'.html':'text/html; charset=utf-8','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.json':'application/json'};
   res.setHeader('Content-Type',types[path.extname(file)]||'application/octet-stream');
   res.end(body);
  });
 });
};
