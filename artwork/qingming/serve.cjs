const http=require('node:http'),path=require('node:path'),fs=require('node:fs');
const {pipeline}=require('node:stream');
const root=path.resolve(__dirname,'../../static/');
const types={
  css:'text/css',js:'text/javascript',html:'text/html; charset=utf-8',
  jpg:'image/jpeg',webp:'image/webp',woff2:'font/woff2',mp3:'audio/mpeg',
  svg:'image/svg+xml',json:'application/json',png:'image/png',vtt:'text/vtt'
};
http.createServer((req,res)=>{
  const finish=status=>{res.writeHead(status);res.end()};
  if(req.method!=='GET'&&req.method!=='HEAD')return finish(405);
  let raw;
  try {raw=decodeURIComponent(new URL(req.url,'http://localhost').pathname)}
  catch {return finish(400)}
  if(raw==='/favicon.ico')return finish(204);
  const filename=path.resolve(root,'.'+raw+(raw.endsWith('/')?'index.html':''));
  if(!filename.startsWith(root+path.sep)||filename.includes('\0'))return finish(404);
  const stat=fs.statSync(filename,{throwIfNoEntry:false});
  if(!stat?.isFile())return finish(404);
  const size=stat.size;
  res.setHeader('Content-Type',types[path.extname(filename).slice(1).toLowerCase()]||'application/octet-stream');
  res.setHeader('Accept-Ranges','bytes');
  // Audio players probe the first bytes, then resume with open or suffix ranges.
  const range=req.method==='GET'&&/^bytes=(\d*)-(\d*)$/i.exec(req.headers.range||'');
  let start=0,end=size-1;
  if(range) {
    const [,first,last]=range;
    if(first) {
      start=Number(first);
      if(last)end=Math.min(end,Number(last));
    } else start=Math.max(0,size-Number(last));
    if(start>end){
      res.setHeader('Content-Range',`bytes */${size}`);
      return finish(416);
    }
    res.statusCode=206;
    res.setHeader('Content-Range',`bytes ${start}-${end}/${size}`);
  }
  res.setHeader('Content-Length',end-start+1);
  if(req.method==='HEAD'||!size)return res.end();
  pipeline(fs.createReadStream(filename,{start,end}),res,error=>{
    if(error&&error.code!=='ERR_STREAM_PREMATURE_CLOSE')console.error(error);
  });
}).listen(8786,'127.0.0.1',()=>console.log('Serving on http://127.0.0.1:8786/ PID',process.pid));
