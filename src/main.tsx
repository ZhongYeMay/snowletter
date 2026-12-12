import React,{useEffect,useRef,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {TreePine, Globe2, Music2, VolumeX, Sparkles, ArrowRight, Gift, LockKeyhole, Share2, Settings2, X, Snowflake, ChevronDown, Mail, Clock3, Plus, Copy, Download, ExternalLink} from 'lucide-react';
import {messages,locales,languageNames,ornaments,type Lang} from './i18n';
import {Ornament} from './ornament';
import './style.css';

const pagesApi:string|undefined=import.meta.env.VITE_PAGES_API;
const basePath=import.meta.env.BASE_URL;
const asset=(path:string)=>basePath+path;
const currentTree=()=>pagesApi?new URLSearchParams(location.search).get('tree')||'':location.pathname.match(/^\/t\/([^/]+)\/?$/)?.[1]||'';
const treePath=(id:string)=>!id?basePath:pagesApi?basePath+'?tree='+encodeURIComponent(id):'/t/'+id;
const pagesPrivacy={
  zh:'GitHub Pages 版使用 IndexedDB 中的设备密钥识别树主人。',
  ja:'GitHub Pages 版はブラウザに保存された端末キーでツリーの持ち主を確認します。',
  en:'The GitHub Pages edition uses a browser-stored device key to recognize tree owners.',
  ko:'GitHub Pages 버전에서는 브라우저에 저장된 기기 키로 트리 주인을 확인합니다.'
};

type Tree = {id:string; owner:string; name:string; welcome:string; theme:string; unlock_at:string; tz:string; show_names:boolean; server_now:string; managed:boolean; unlocked:boolean; count:number; pages:number; ornaments:Decoration[]};
type Decoration = { id:string; kind:number; slot:number; sender:string|null; created_at?:string };
type Letter = { id:string; sender:string; body:string; created_at:string; read_at:string|null };
type ModalName = 'create'|'mine'|'share'|'recovery'|'restore'|'wish'|'letter'|'all'|'settings'|'privacy'|'about'|'sound';
const DEFAULT = '2026-12-24T12:00:00.000Z';
const zones=['Asia/Shanghai','Asia/Tokyo','Asia/Seoul','UTC','Europe/London','America/New_York','America/Los_Angeles'];
const readPref=(key:string)=>localStorage.getItem('snowletter-'+key);
const pref=(key:string,value:string)=>localStorage.setItem('snowletter-'+key,value);
const supported=(value:string|null):value is Lang=>value!==null&&Object.hasOwn(messages,value);
async function api<T>(path:string,body?:object):Promise<T>{
  let response:Response;
  try{
    response=pagesApi?await (await import('./pages-session')).pagesRequest(pagesApi,'/api'+path,body===undefined?undefined:JSON.stringify(body)):await fetch('/api'+path,body===undefined?{cache:'no-store'}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),cache:'no-store'});
  }catch{throw new Error('offline')}
  if(!response.ok) throw new Error((await response.json().catch(()=>null))?.error || 'server');
  return response.json();
}
function saveFile(href:string,name:string){
  const a=document.createElement('a');a.href=href;a.download=name;a.click();
}
function saveText(content:string,name:string){
  const href=URL.createObjectURL(new Blob([content],{type:'text/plain;charset=utf-8'}));
  saveFile(href,name);setTimeout(()=>URL.revokeObjectURL(href),1000);
}
function localDate(iso:string,tz:string){
  const fields=new Intl.DateTimeFormat('en-GB',{timeZone:tz,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).formatToParts(new Date(iso));
  const f=Object.fromEntries(fields.map(p=>[p.type,p.value]));
  return f.year+'-'+f.month+'-'+f.day+'T'+f.hour+':'+f.minute+':'+f.second;
}
function utcDate(date:string,tz:string){
  if(!date) return DEFAULT;
  const intended=date.length===16?date+':00':date;
  const target=Date.parse(intended+'Z');
  let guess=target;
  for(let i=0;i<4;i++)guess+=target-Date.parse(localDate(new Date(guess).toISOString(),tz)+'Z');
  if(localDate(new Date(guess).toISOString(),tz)!==intended) throw new Error('invalid');
  return new Date(guess).toISOString();
}
function position(slot:number){
  const widths=[2,4,6,8,10,11,12,14,16,17];
  let n=slot%100,row=0;
  while(n>=widths[row])n-=widths[row++];
  const spread=4+row*4.6;
  return {left:(50+spread*((n+.5)/widths[row]*2-1))+'%',top:(15+row*7.4)+'%'};
}
function Snow({active}:{active:boolean}){
  const canvas=useRef<HTMLCanvasElement>(null);
  useEffect(()=>{
    const el=canvas.current,ctx=el?.getContext('2d');
    if(!active||!el||!ctx)return;
    const flakes=Array.from({length:(navigator.hardwareConcurrency||4)<5?32:66},()=>({x:Math.random(),y:Math.random(),r:.45+Math.random()*2,s:.00015+Math.random()*.00055,a:.2+Math.random()*.55}));
    let frame=0,w=0,h=0;
    const resize=()=>{w=el.width=el.clientWidth;h=el.height=el.clientHeight};
    const draw=()=>{
      ctx.clearRect(0,0,w,h);
      for(const f of flakes){
        ctx.beginPath();ctx.fillStyle='rgba(231,237,255,'+f.a+')';
        ctx.arc(f.x*w+Math.sin(f.y*9)*16,f.y*h,f.r,0,Math.PI*2);ctx.fill();
        f.y=(f.y+f.s)%1;
      }
      frame=requestAnimationFrame(draw);
    };
    const pause=()=>{cancelAnimationFrame(frame);if(!document.hidden)draw()};
    resize();draw();window.addEventListener('resize',resize);document.addEventListener('visibilitychange',pause);
    return()=>{cancelAnimationFrame(frame);window.removeEventListener('resize',resize);document.removeEventListener('visibilitychange',pause);ctx.clearRect(0,0,w,h)};
  },[active]);
  return <canvas ref={canvas} className="snow" aria-hidden="true"/>;
}
function Countdown({seconds,t,home}:{seconds:number;t:typeof messages.zh;home:boolean}){
  const vals=[Math.floor(seconds/86400),Math.floor(seconds/3600)%24,Math.floor(seconds/60)%60,seconds%60];
  return <div className="countdown"><div className="count-label"><Clock3 size={14}/>{home?t.countdown:t.unlock}</div><div className="clock">{vals.map((n,i)=><React.Fragment key={i}>{i>0&&<span className="colon">:</span>}<div><strong>{String(n).padStart(2,'0')}</strong><small>{[t.day,t.hour,t.min,t.sec][i]}</small></div></React.Fragment>)}</div></div>;
}
function Dialog({title,closeLabel,close,children}:{title:string;closeLabel:string;close:()=>void;children:React.ReactNode}){
  const ref=useRef<HTMLDialogElement>(null);
  useEffect(()=>{ref.current?.showModal()},[]);
  return <dialog ref={ref} aria-labelledby="dialog-title" onCancel={e=>{e.preventDefault();close()}} onClick={e=>{if(e.target===e.currentTarget)close()}}><section className="dialog-body"><header><h2 id="dialog-title">{title}</h2><button className="icon quiet" onClick={close} aria-label={closeLabel}><X size={20}/></button></header>{children}</section></dialog>;
}
function App(){
  const [lang,setLang]=useState<Lang>(()=>{const stored=readPref('lang'),browser=navigator.language.split('-')[0];return supported(stored)?stored:supported(browser)?browser:'en'});
  const t=messages[lang];
  const [languageOpen,setLanguageOpen]=useState(false);
  const [modal,setModal]=useState<ModalName|null>(null);
  const [tree,setTree]=useState<Tree|null>(null);
  const [id,setId]=useState(currentTree);
  const [mine,setMine]=useState<Pick<Tree,'id'|'owner'|'name'>[]>([]);
  const [page,setPage]=useState(0);
  const [base,setBase]=useState<{server:number;at:number}|null>(null);
  const [tick,setTick]=useState(performance.now());
  const [error,setError]=useState('');
  const [loadError,setLoadError]=useState('');
  const [busy,setBusy]=useState(false);
  const [toast,setToast]=useState('');
  const [recovery,setRecovery]=useState('');
  const [qr,setQr]=useState('');
  const [kind,setKind]=useState(1);
  const [selected,setSelected]=useState<Decoration|null>(null);
  const [letters,setLetters]=useState<Letter[]>([]);
  const [letterPage,setLetterPage]=useState(0);
  const [newWish,setNewWish]=useState('');
  const [celebrate,setCelebrate]=useState(false);
  const lastTree=useRef<{id:string;unlocked:boolean}|null>(null);
  const synth=useRef<AudioContext|null>(null);
  const [motion,setMotion]=useState(()=>readPref('motion')!=='off');
  const [reduceMotion,setReduceMotion]=useState(()=>matchMedia('(prefers-reduced-motion: reduce)').matches);
  useEffect(()=>{const media=matchMedia('(prefers-reduced-motion: reduce)');const change=()=>setReduceMotion(media.matches);media.addEventListener('change',change);return()=>media.removeEventListener('change',change)},[]);
  const [volume,setVolume]=useState(()=>Number(readPref('volume')??.35));
  const [music,setMusic]=useState(false);
  const audio=useRef<HTMLAudioElement>(null);
  const requestId=useRef('');
  const toastTimer=useRef(0);
  const flight=useRef(false);
  const link=location.origin+treePath(id);
  const now=base?base.server+Math.max(0,tick-base.at):null;
  const seconds=now===null?0:Math.max(0,Math.ceil((Date.parse(tree?.unlock_at||DEFAULT)-now)/1000));
  const unlocked=!!tree?.unlocked;
  const title=(row:Pick<Tree,'name'|'owner'>)=>row.name||row.owner+t.defaultName;
  const date=(value:string)=>new Intl.DateTimeFormat(locales[lang],{dateStyle:'long',timeStyle:'short',timeZone:(lang==='ja'?'Asia/Tokyo':lang==='ko'?'Asia/Seoul':lang==='zh'?'Asia/Shanghai':undefined)}).format(new Date(value));
  const sentTime=(value:string)=><small className="letter-time">{t.sentAt} <time dateTime={value}>{date(value)}</time></small>;
  const label=(code:string)=>({key:t.badKey,sealed:t.sealed,origin:t.owner}[code]??(t[code as keyof typeof t]||t.server));
  function say(msg:string){setToast(msg);clearTimeout(toastTimer.current);toastTimer.current=window.setTimeout(()=>setToast(''),3200)}
  function show(name:ModalName){setError('');setModal(name)}
  function go(next:string){
    if(next===id){setModal(null);return}
    history.pushState({},'',treePath(next));
    setId(next);setTree(null);setLoadError('');setPage(0);setModal(null);
  }
  useEffect(()=>{
    const change=()=>{setId(currentTree());setTree(null);setPage(0);setModal(null)};
    addEventListener('popstate',change);return()=>removeEventListener('popstate',change);
  },[]);
  const calibrate=(server_now:string)=>{const at=performance.now();setBase({server:Date.parse(server_now),at});setTick(at)};
  const refreshMine=()=>api<typeof mine>('/mine').then(setMine).catch(()=>{});
  const loadTree=async()=>{if(!id)return;const row=await api<Tree>('/trees/'+id+'?page='+page);setTree(row);calibrate(row.server_now);setLoadError('')};
  useEffect(()=>{
    let active=true;
    async function refresh(){
      try{
        if(id){
          const row=await api<Tree>('/trees/'+id+'?page='+page);
          if(active){setTree(row);calibrate(row.server_now);setLoadError('')}
        }else{
          const time=await api<{server_now:string}>('/time');
          if(active)calibrate(time.server_now);
        }
      }catch(e){if(active)setLoadError((e as Error).message)}
    }
    void refresh();void refreshMine();
    const timer=setInterval(()=>{if(!document.hidden)void refresh()},4500);
    const resumed=()=>{if(!document.hidden)void refresh()};
    document.addEventListener('visibilitychange',resumed);
    return()=>{active=false;clearInterval(timer);document.removeEventListener('visibilitychange',resumed)};
  },[id,page]);
  useEffect(()=>{const timer=setInterval(()=>{if(!document.hidden)setTick(performance.now())},1000);return()=>clearInterval(timer)},[]);
  useEffect(()=>{if(tree && now!==null && seconds===0 && !unlocked)void loadTree().catch(()=>{})},[seconds,unlocked,tree?.id]);
  useEffect(()=>{document.documentElement.lang=locales[lang];pref('lang',lang)},[lang]);
  useEffect(()=>{
    let active=true;setQr('');
    if(id)void import('qrcode').then(QRCode=>QRCode.toDataURL(link,{margin:2,width:340})).then(value=>{if(active)setQr(value)}).catch(()=>{});
    return()=>{active=false};
  },[id,link]);
  useEffect(()=>{if(audio.current)audio.current.volume=volume;pref('volume',String(volume))},[volume]);
  useEffect(()=>{
    if(!tree)return;
    const previous=lastTree.current;
    lastTree.current={id:tree.id,unlocked};
    if(previous?.id===tree.id&&!previous.unlocked&&unlocked){
      setCelebrate(true);
      const timer=setTimeout(()=>setCelebrate(false),1900);
      return()=>clearTimeout(timer);
    }
  },[tree?.id,unlocked]);
  function chime(opening:boolean){
    if(!music||!synth.current)return;
    const context=synth.current;
    const notes=opening?[523,659,784,1047]:[659,880];
    notes.forEach((frequency,index)=>{
      const tone=context.createOscillator(),gain=context.createGain(),time=context.currentTime+index*.085;
      tone.type='sine';tone.frequency.value=frequency;
      gain.gain.setValueAtTime(.001,time);
      gain.gain.exponentialRampToValueAtTime(.065*volume+.001,time+.018);
      gain.gain.exponentialRampToValueAtTime(.001,time+.35);
      tone.connect(gain).connect(context.destination);tone.start(time);tone.stop(time+.39);
    });
  }
  const toggleMusic=async()=>{
    if(!audio.current)return;
    if(music){audio.current.pause();setMusic(false)}
    else try{if(window.AudioContext){synth.current??=new AudioContext();void synth.current.resume().catch(()=>{})}await audio.current.play();setMusic(true)}catch{say(t.server)}
  };
  async function run(job:()=>Promise<void>){
    if(flight.current)return;
    flight.current=true;setBusy(true);setError('');
    try{await job()}catch(e){setError((e as Error).message)}finally{flight.current=false;setBusy(false)}
  }
  async function copy(content:string){
    try{await navigator.clipboard.writeText(content);say(t.copied)}catch{
      const field=document.createElement('textarea');field.value=content;(document.querySelector('dialog[open]')||document.body).appendChild(field);
      field.select();const ok=document.execCommand('copy');field.remove();say(ok?t.copied:t.server);
    }
  }
  async function makePoster(){
    const canvas=document.createElement('canvas');canvas.width=1080;canvas.height=1920;
    const c=canvas.getContext('2d');if(!c||!tree)return;
    const load=(src:string)=>new Promise<HTMLImageElement>((resolve,reject)=>{const i=new Image();i.onload=()=>resolve(i);i.onerror=reject;i.src=src});
    const [bg,code]=await Promise.all([load(asset('assets/snow-night.webp')),load(qr)]);
    c.fillStyle='#0b1028';c.fillRect(0,0,1080,1920);
    const crop=bg.height*1080/1520;
    c.drawImage(bg,Math.min(bg.width-crop,bg.width*.74-crop/2),0,crop,bg.height,0,0,1080,1520);
    const shade=c.createLinearGradient(0,680,0,1630);shade.addColorStop(0,'transparent');shade.addColorStop(1,'#0b1028');
    c.fillStyle=shade;c.fillRect(0,680,1080,960);
    c.textAlign='center';c.fillStyle='#f9e9ec';c.font='100px Georgia';c.fillText('SnowLetter',540,1150,990);
    c.font='56px sans-serif';c.fillText(title(tree),540,1260,960);c.font='40px sans-serif';c.fillText(t.invite,540,1340,960);
    c.fillStyle='#f9b8c7';c.font='33px sans-serif';c.fillText(date(tree.unlock_at),540,1415,960);
    c.drawImage(code,380,1480,320,320);saveFile(canvas.toDataURL('image/png'),'SnowLetter.png');
  }
  function submitSettings(e:React.FormEvent<HTMLFormElement>,editing:boolean){
    e.preventDefault();const f=new FormData(e.currentTarget);
    void run(async()=>{
      const tz=String(f.get('tz'));
      const payload={owner:String(f.get('owner')),name:String(f.get('name')),welcome:String(f.get('welcome')),theme:String(f.get('theme')),tz,unlock:utcDate(String(f.get('unlock')),tz),show_names:f.has('show_names')};
      if(editing){await api('/trees/'+id+'/settings',payload);await loadTree();setModal(null)}
      else{
        const result=await api<{id:string;recovery:string}>('/trees',payload);
        go(result.id);setRecovery(result.recovery);show('recovery');void refreshMine();
      }
    });
  }
  function openWish(){setKind(1);requestId.current=crypto.randomUUID();show('wish')}
  function openLetter(decoration:Decoration){
    setSelected(decoration);setLetters([]);show('letter');
    if(tree?.managed&&unlocked)void run(async()=>{
      const data=await api<Letter[]>('/trees/'+id+'/private?wish='+decoration.id);
      if(data.length){setLetters(data);chime(true);await api('/trees/'+id+'/read/'+decoration.id,{})}
    });
  }
  async function listLetters(p:number){
    const data=await api<Letter[]>('/trees/'+id+'/private?page='+p);
    setLetterPage(p);setLetters(data);
  }
  const tz=tree?.tz||(lang==='ja'?'Asia/Tokyo':lang==='ko'?'Asia/Seoul':lang==='zh'?'Asia/Shanghai':(Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC'));
  const ornamentNames=ornaments[lang].split(lang==='en'?'|':' ');
  const publicSender=tree?.show_names?tree.ornaments.find(ornament=>ornament.id===selected?.id)?.sender:null;
  const dialogTitles:Record<ModalName,string>={create:t.create,mine:t.mine,share:t.share,recovery:t.recovery,restore:t.restore,wish:t.message,letter:t.message,all:t.all,settings:t.settings,privacy:t.privacy,about:t.about,sound:t.music};
  return <div className={'app '+(tree?.theme||'village')+(motion?'':' still')}>
    <main className={'stage '+(id?'tree-stage':'home-stage')} onClick={()=>languageOpen&&setLanguageOpen(false)}>
      <div className="landscape" aria-hidden="true"/><div className="shade" aria-hidden="true"/><div className="tree-glow" aria-hidden="true"/><Snow active={motion&&!reduceMotion}/>
      <header className="topbar">
        <a className="brand" href={basePath} onClick={e=>{e.preventDefault();go('')}}><span className="brand-icon"><TreePine size={23} strokeWidth={1.6}/><Sparkles size={10}/></span><span>SnowLetter<small>聖夜の手紙</small></span></a>
        <div className="top-actions">
          {mine.length>0&&<button className="nav-button mine" onClick={()=>show('mine')}><TreePine size={15}/>{t.mine}</button>}
          <div className="lang-wrap"><button className="nav-button" aria-expanded={languageOpen} onClick={e=>{e.stopPropagation();setLanguageOpen(!languageOpen)}}><Globe2 size={16}/><span>{languageNames[lang]}</span><ChevronDown size={12}/></button>
          {languageOpen&&<div className="lang-menu">{Object.entries(languageNames).map(([k,v])=><button key={k} onClick={()=>{setLang(k as Lang);setLanguageOpen(false)}} aria-current={k===lang}>{v}</button>)}</div>}</div>
          <button className="icon nav-button" aria-label={t.music} onClick={()=>show('sound')}>{music?<Music2 size={17}/>:<VolumeX size={17}/>}</button>
          <button className="icon nav-button snow-toggle" aria-label={t.motion} aria-pressed={motion} onClick={()=>{setMotion(!motion);pref('motion',motion?'off':'on')}}><Snowflake size={17}/></button>
        </div>
      </header>
      {!id?<section className="hero">
        <div className="season"><Sparkles size={15}/>{t.season}</div>
        <h1>SnowLetter</h1>
        <div className="japanese" lang="ja"><span/>聖夜の手紙<span/></div>
        <h2>{t.lead}<br/><em>{t.accent}</em></h2>
        <p className="intro">{t.intro}</p>
        <div className="home-action"><button className="primary" onClick={()=>show('create')}><TreePine size={19}/>{t.create}<ArrowRight size={17}/></button><span className="guest"><LockKeyhole size={12}/>{t.guest}</span></div>
        {base?<Countdown seconds={seconds} t={t} home/>:<div className="clock-placeholder"/>}
      </section>:tree?<section className="hero tree-hero">
        <div className="season"><Sparkles size={15}/>{tree.owner}</div>
        <h1 className="tree-name">{title(tree)}</h1>
        <p className="intro tree-intro">{tree.welcome||t.invite}</p>
        <div className="date"><LockKeyhole size={14}/>{date(tree.unlock_at)}</div>
        {unlocked?<p className="opened"><Sparkles size={19}/>{t.opened}</p>:<Countdown seconds={seconds} t={t} home={false}/>}
        <div className="hero-buttons"><button className="primary" onClick={openWish}><Gift size={18}/>{t.add}</button><button className="secondary" onClick={()=>show('share')}><Share2 size={17}/>{t.share}</button></div>
        <div className="tree-meta"><span><Mail size={15}/>{tree.count} {t.wishes}</span>{tree.managed?<button onClick={()=>show('settings')}><Settings2 size={15}/>{t.settings}</button>:<button onClick={()=>show('restore')}>{t.restore}</button>}</div>
        {tree.managed&&unlocked&&<button className="secondary" onClick={()=>{setLetters([]);show('all');void run(()=>listLetters(0))}}>{t.all}<ArrowRight size={15}/></button>}
        <button className="text-button tree-create" onClick={()=>show('create')}><Plus size={15}/>{t.create}</button>
      </section>:<section className="hero"><p role="status">{loadError?label(loadError):t.loading}</p>{loadError&&<button className="secondary" onClick={()=>location.reload()}>{t.retry}</button>}</section>}
      {tree&&<div className="tree-area" style={{'--dense':Math.max(0,(tree.ornaments.length-12)/88)} as React.CSSProperties}>
        {tree.ornaments.map(o=><button key={o.id} style={position(o.slot)} className={'ornament '+(newWish===o.id?'appearing':'')} aria-label={ornamentNames[o.kind]+(o.sender?' · '+o.sender:'')} onClick={()=>openLetter(o)}><Ornament kind={o.kind}/></button>)}
        {celebrate&&motion&&!reduceMotion&&<div className="celebration" aria-hidden="true">{Array.from({length:20},(_,index)=><span key={index} style={{'--spin':(index*137.508)+'deg','--distance':(54+(index%6)*22)+'px'} as React.CSSProperties}/>)}</div>}
        <button className="add-on-tree"  aria-label={t.add} onClick={openWish}><Plus size={22}/></button>
        {tree.pages>1&&<div className="paging"><button className="secondary" disabled={!page} onClick={()=>setPage(page-1)}>{t.previous}</button><span>{page+1}/{tree.pages}</span><button className="secondary" disabled={page+1>=tree.pages} onClick={()=>setPage(page+1)}>{t.next}</button></div>}
      </div>}
      <div className="scene-caption"><span/><Snowflake size={13}/>{t[(tree?.theme||'village') as 'village'|'rose'|'starlight']}</div>
    </main>
    <footer className="footer"><span><Snowflake size={15}/> <b>SnowLetter</b><span className="footer-divider"/> {t.built}</span><div><button onClick={()=>show('privacy')}>{t.privacy}</button><button onClick={()=>show('about')}>{t.about}</button><span>© 2026 SnowLetter</span></div></footer>
    <audio ref={audio} preload="none" loop><source src={asset('assets/music.ogg')} type="audio/ogg"/><source src={asset('assets/music.mp3')} type="audio/mpeg"/></audio>
    {toast&&<div className="toast" role="status"><Sparkles size={16}/>{toast}</div>}
    {modal&&<Dialog title={dialogTitles[modal]} closeLabel={t.close} close={()=>{setModal(null);if(modal==='recovery')setRecovery('')}}>
      {error&&<p className="error" role="alert">{label(error)}</p>}
      {(modal==='create'||modal==='settings')&&<form onSubmit={e=>submitSettings(e,modal==='settings')}>
        {(()=>{const editing=modal==='settings'&&tree;const zone=editing?editing.tz:tz;const currentThemes=['village','starlight','rose'] as const;
          return <><label>{t.nickname}<input name="owner" required maxLength={36} defaultValue={editing?editing.owner:''} autoFocus/></label>
          <details open={!!editing}><summary>{t.advanced}</summary><div className="fields">
          <label>{t.name}<input name="name" maxLength={64} defaultValue={editing?editing.name:''}/></label>
          <label>{t.welcome}<textarea name="welcome" maxLength={220} defaultValue={editing?editing.welcome:''}/></label>
          <label>{t.theme}<select name="theme" defaultValue={editing?editing.theme:'village'}>{currentThemes.map(k=><option key={k} value={k}>{t[k]}</option>)}</select></label>
          <label>{t.timezone}<select name="tz" defaultValue={zone}>{[...new Set([zone,...zones,...((Intl.supportedValuesOf&&Intl.supportedValuesOf('timeZone'))||[])])].map(z=><option key={z}>{z}</option>)}</select></label>
          <label>{t.unlock} <input name="unlock" type="datetime-local" step="1" required defaultValue={localDate(editing?editing.unlock_at:DEFAULT,zone)}/></label>
          <label className="check"><input name="show_names" type="checkbox" defaultChecked={!!(editing&&editing.show_names)}/>{t.showNames}</label>
          </div></details><button className="primary wide" disabled={busy}>{editing?t.save:t.create}<ArrowRight size={16}/></button></>;
        })()}
        {modal==='settings'&&<div className="management">
          <button type="button" className="secondary" onClick={()=>void run(async()=>{if(!confirm(t.rotate))return;const data=await api<{recovery:string}>('/trees/'+id+'/rotate',{});setRecovery(data.recovery);show('recovery')})}>{t.rotate}</button>
          <button type="button" className="text-button danger" onClick={()=>void run(async()=>{if(!confirm(t.confirmDelete))return;await api('/trees/'+id+'/delete',{confirm:id});go('');void refreshMine()})}>{t.deleteTree}</button>
        </div>}
      </form>}
      {modal==='mine'&&<div className="mine-list">{mine.map(r=><button key={r.id} className="secondary" onClick={()=>go(r.id)}><TreePine size={18}/>{title(r)}<ArrowRight size={17}/></button>)}</div>}
      {modal==='recovery'&&<div className="fields"><p>{t.keep}</p><input readOnly aria-label={t.recovery} value={recovery} onFocus={e=>e.currentTarget.select()}/><div className="dialog-actions"><button className="secondary" onClick={()=>void copy(recovery)}><Copy size={15}/>{t.copy}</button><button className="secondary" onClick={()=>saveText(link+'\n'+recovery,'SnowLetter-recovery.txt')}><Download size={15}/>{t.downloadKey}</button></div><button className="primary wide" onClick={()=>{setRecovery('');show('share')}}><Share2 size={16}/>{t.share}</button></div>}
      {modal==='share'&&<div className="fields share"><p>{t.invite}</p>{qr&&<img src={qr} width="160" height="160" alt={t.share}/>}<input value={link} readOnly aria-label={t.share} onFocus={e=>e.currentTarget.select()}/><div className="dialog-actions"><button className="primary" onClick={()=>void copy(link)}><Copy size={16}/>{t.copy}</button>{typeof navigator.share==='function'&&<button className="secondary" onClick={()=>void navigator.share({title:tree?title(tree):'SnowLetter',text:t.invite,url:link}).catch(()=>{})}><ExternalLink size={16}/>{t.share}</button>}</div><button className="secondary" disabled={!qr||busy} onClick={()=>void run(makePoster)}><Download size={16}/>{t.poster}</button></div>}
      {modal==='restore'&&<form onSubmit={e=>{e.preventDefault();const key=String(new FormData(e.currentTarget).get('key')).trim();void run(async()=>{await api('/trees/'+id+'/recover',{key});await loadTree();void refreshMine();setModal(null)})}}><label>{t.key}<input name="key" required autoComplete="off" spellCheck={false}/></label><button className="primary wide" disabled={busy}>{t.restore}</button></form>}
      {modal==='wish'&&<form onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);void run(async()=>{
        const slot=String(f.get('position'));
        const result=await api<{id:string}>('/trees/'+id+'/wishes',{kind,requestId:requestId.current,sender:f.get('sender'),body:f.get('body'),slot:slot?Number(slot):null});
        setNewWish(result.id);setModal(null);say(t.sent);chime(false);void loadTree().catch(()=>{});
      })}}>
        <fieldset><legend>{t.ornament}</legend><div className="ornament-list">{ornamentNames.map((n,i)=><button key={n} type="button" aria-label={n} title={n} aria-pressed={kind===i} onClick={()=>setKind(i)}><Ornament kind={i}/></button>)}</div></fieldset>
        <label>{t.nickname}<input name="sender" maxLength={36} placeholder={t.anonymous}/></label>
        <label>{t.message}<textarea name="body" rows={4} required maxLength={1200}/></label>
        <label>{t.position}<select name="position"><option value="">{t.auto}</option>{Array.from({length:100},(_,i)=><option key={i} value={i}>{i+1}</option>)}</select></label>
        <button className="primary wide" disabled={busy}><Gift size={17}/>{t.send}</button>
      </form>}
      {modal==='letter'&&selected&&<div className="fields letter"><div className="letter-icon"><Ornament kind={selected.kind}/></div>
        {letters.length?letters.map(l=><article key={l.id}><b>{l.sender||({zh:'匿名',en:'Anonymous',ja:'匿名',ko:'익명'}[lang])}</b>{sentTime(l.created_at)}<p>{l.body}</p></article>):<>
          {publicSender&&<p className="letter-sender"><strong>{publicSender}</strong></p>}
          {selected.created_at&&sentTime(selected.created_at)}
          <p>{busy?t.loading:unlocked?t.private:t.sealed}</p>
          {tree?.managed&&!tree.show_names&&!unlocked&&<small>{t.hiddenNames}</small>}
        </>}
        <div className="dialog-actions"><button className="secondary" disabled={busy} onClick={()=>void run(async()=>{await api('/trees/'+id+'/report/'+selected.id,{});say(t.reported)})}>{t.report}</button>
        {tree?.managed&&<button className="text-button danger" onClick={()=>void run(async()=>{if(!confirm(t.remove))return;await api('/trees/'+id+'/remove/'+selected.id,{});await loadTree();setModal(null)})}>{t.remove}</button>}</div>
      </div>}
      {modal==='all'&&<div className="fields letter">{letters.length===0&&!busy&&<p>{t.empty}</p>}{letters.map(l=><details key={l.id} onToggle={e=>{if(e.currentTarget.open&&!l.read_at)void api('/trees/'+id+'/read/'+l.id,{}).then(()=>setLetters(rows=>rows.map(row=>row.id===l.id?{...row,read_at:new Date().toISOString()}:row))).catch(()=>say(t.server))}}><summary>{l.sender||({zh:'匿名',en:'Anonymous',ja:'匿名',ko:'익명'}[lang])} · {l.read_at?t.read:t.unread}</summary><article>{sentTime(l.created_at)}<p>{l.body}</p></article></details>)}
        <div className="dialog-actions"><button className="secondary" disabled={!letterPage||busy} onClick={()=>void run(()=>listLetters(letterPage-1))}>{t.previous}</button><button className="secondary" disabled={letters.length<100||busy} onClick={()=>void run(()=>listLetters(letterPage+1))}>{t.next}</button><button className="secondary" disabled={busy} onClick={()=>void run(async()=>saveText(JSON.stringify(await api<Letter[]>('/trees/'+id+'/private?export=1'),null,2),'SnowLetter-wishes.json'))}>{t.export}</button></div></div>}
      {modal==='privacy'&&<p>{pagesApi?pagesPrivacy[lang]+' '+t.privacyText.replace(/^[^。.]+[。.]\s*/, ''):t.privacyText}</p>}
      {modal==='about'&&<p>{t.aboutText}</p>}
      {modal==='sound'&&<div className="fields"><button className="secondary" onClick={()=>void toggleMusic()} aria-pressed={music}>{music?<Music2 size={18}/>:<VolumeX size={18}/>} {t.music}</button><label>{t.volume}<input type="range" min="0" max="1" step=".01" value={volume} onChange={e=>setVolume(+e.target.value)}/></label><label className="check"><input type="checkbox" checked={motion} onChange={e=>{setMotion(e.target.checked);pref('motion',e.target.checked?'on':'off')}}/>{t.motion}</label></div>}
    </Dialog>}
  </div>;
}
createRoot(document.getElementById('root')!).render(<App/>);
if(import.meta.env.PROD&&'serviceWorker'in navigator)void navigator.serviceWorker.register(asset('sw.js'));
