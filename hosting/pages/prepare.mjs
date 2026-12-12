import {readFile,writeFile} from 'node:fs/promises';
const api=new URL(process.env.VITE_PAGES_API);
if(api.protocol!=='https:')throw new Error('The Pages API must use HTTPS');
const csp="default-src 'self'; connect-src 'self' "+api.origin+"; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'; form-action 'self'";
const html=await readFile('dist/index.html','utf8');
const result=html.replace('<head>','<head>\n<meta http-equiv="Content-Security-Policy" content="'+csp+'">')
  .replace(/(property="og:image" content=")[^"]+/, '$1https://zhongyemay.github.io/snowletter/assets/snow-night.webp');
await writeFile('dist/index.html',result);
