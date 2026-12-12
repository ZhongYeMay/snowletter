import {readdir,readFile,mkdir,writeFile} from 'node:fs/promises';
import {join} from 'node:path';

const [directory,projectId]=process.argv.slice(2);
if(!directory || !projectId)throw new Error('Usage: node hosting/sites/package.mjs <output-dir> <site-project-id>');
const assets={};
async function collect(path,relative){
  for(const entry of await readdir(path,{withFileTypes:true})){
    if(entry.isDirectory())await collect(join(path,entry.name),relative+'/'+entry.name);
    else assets[relative+'/'+entry.name]=(await readFile(join(path,entry.name))).toString('base64');
  }
}
await collect('dist','');
const worker=await readFile(new URL('./worker.mjs',import.meta.url),'utf-8');
await mkdir(join(directory,'dist/server'),{recursive:true});
await mkdir(join(directory,'.openai'),{recursive:true});
await writeFile(join(directory,'.openai/hosting.json'),JSON.stringify({project_id:projectId})+'\n');
await writeFile(join(directory,'dist/server/index.js'),'const assets='+JSON.stringify(assets)+';\n'+worker);
