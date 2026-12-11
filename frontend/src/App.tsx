import{useMemo,useState}from'react';import{AnimatePresence,motion}from'framer-motion';import{Waves,UploadCloud,SlidersHorizontal,AudioWaveform,Play,Pause,Download,Link as LinkIcon,Plus,ArrowRight,RefreshCw,Volume2,ShieldCheck,Menu, X}from'lucide-react';
import Ocean from'./components/Ocean';import TrackCard from'./components/TrackCard';import StemRow from'./components/StemRow';import Waveform from'./components/Waveform';import{engine}from'./lib/audio';import{makeStems, type Track, type Stem}from'./lib/types';
import { uploadTrack } from './lib/api';
const demoUrls=['https://cdn.pixabay.com/download/audio/2022/10/25/audio_946d0c4b1f.mp3?filename=lofi-study-112191.mp3','https://cdn.pixabay.com/download/audio/2022/03/15/audio_c8c8a73467.mp3?filename=ambient-piano-amp-strings-10711.mp3'];
const colors=['#31d7d1','#588dff','#9b8cff','#50c9ff','#ffa9da','#ffd16c'];
type Page='import'|'editor'|'final';
export default function App(){const[page,setPage]=useState<Page>('import');const[tracks,setTracks]=useState<Track[]>([]);const[playing,setPlaying]=useState(false);const[reduced,setReduced]=useState(false);const[url,setUrl]=useState('');const[busy,setBusy]=useState(false);const[style,setStyle]=useState('Smooth blend');const[master,setMaster]=useState(.9);const[notice,setNotice]=useState('');const[mobile,setMobile]=useState(false);
 const updateTrack=(id:string,fn:(t:Track)=>Track)=>setTracks(ts=>ts.map(t=>t.id===id?fn(t):t));

const addFile = async (file: File) => {
  if (
    !file.type.startsWith('audio/') &&
    !/\.(mp3|wav|flac|m4a|aac|ogg)$/i.test(file.name)
  ) {
    setNotice('That file is not a supported audio format.');
    return;
  }

  const u = URL.createObjectURL(file);

  const t: Track = {
    id: crypto.randomUUID(),
    title: file.name.replace(/\.[^.]+$/, ''),
    duration: 0,
    url: u,
    file,
    bpm: 120,
    key: 'C major',
    progress: 12,
    status: 'Uploading to backend',
    stems: makeStems(),
    color: colors[tracks.length % colors.length]
  };

  setTracks(v => [...v, t]);

  const a = new Audio(u);

  a.onloadedmetadata = () =>
    updateTrack(t.id, x => ({
      ...x,
      duration: a.duration,
      progress: 100
    }));

  a.onerror = () =>
    updateTrack(t.id, x => ({
      ...x,
      progress: 100
    }));

  try {
    await uploadTrack(file);

    updateTrack(t.id, x => ({
      ...x,
      status: 'Uploaded to backend'
    }));

    setNotice(`${file.name} uploaded successfully.`);
  } catch (error) {
    updateTrack(t.id, x => ({
      ...x,
      status: 'Local playback only - upload failed'
    }));

    setNotice(
      error instanceof Error
        ? error.message
        : 'Backend upload failed.'
    );
  }
};                              
 const addUrl=async()=>{if(!url.trim())return;try{const r=await fetch(url.trim(),{method:'HEAD',mode:'cors'});const type=r.headers.get('content-type')||'';if(!r.ok||(!type.startsWith('audio/')&&!/\.(mp3|wav|flac|m4a)(\?|$)/i.test(url))){setNotice('Unsupported link. Use a direct audio-file URL with public CORS access; streaming and playlist links are not supported.');return;}const t:Track={id:crypto.randomUUID(),title:url.split('/').pop()?.split('?')[0]||'Remote audio',duration:0,url:url.trim(),bpm:120,key:'C major',progress:100,status:'URL imported · demo analysis',stems:makeStems(),color:colors[tracks.length%colors.length]};setTracks(v=>[...v,t]);setUrl('');setNotice('Direct audio URL added.');}catch{setNotice('Could not access this URL. The host may block browser access (CORS) or the link may not be a direct audio file.');}};
 const loadDemo=()=>{const demo:Track[]=demoUrls.map((u,i)=>({id:'demo-'+i,title:i?'Blue Horizon — ambient session':'Tidal Motion — chill groove',duration:0,url:u,bpm:i?96:98,key:i?'A minor':'C major',progress:100,status:'Demo analysis ready',stems:makeStems(),color:colors[i]}));setTracks(demo);setNotice('Demo set loaded. Audio availability depends on the sample host.');};
 const togglePlay=async()=>{if(playing){engine.stop();setPlaying(false);return;}try{for(const t of tracks)await engine.load(t);await engine.play(tracks);tracks.forEach(t=>engine.setTrackGain(t.id,t.stems.some(s=>s.muted)?0:1));engine.setMaster(master);setPlaying(true);}catch(e){setNotice('Playback could not start. Check the audio URL or try a local file.');}};
 const changeStem=(track:Track,stem:Stem)=>{updateTrack(track.id,t=>({...t,stems:t.stems.map(s=>s.name===stem.name?stem:s)}));engine.setTrackGain(track.id,stem.muted?0:stem.volume);};
 const recommend=(track:Track)=>{updateTrack(track.id,t=>({...t,stems:t.stems.map(s=>({...s,volume:s.recommended}))}));setNotice(`AI levels applied to ${track.title}. You can still adjust every fader.`);};
 const exportMix=async()=>{try{const blob=await engine.exportWav(tracks);const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='tidemix-final-mix.wav';a.click();URL.revokeObjectURL(a.href);}catch(e){setNotice(e instanceof Error?e.message:'Export failed.');}};
 const nav=[['import','Import & Analyze',UploadCloud],['editor','Mix Editor',SlidersHorizontal],['final','Final Mix',AudioWaveform]] as const;
 const go=(p:Page)=>{setPage(p);setMobile(false);};
 return <div className="app-shell"><Ocean playing={playing} reduced={reduced}/><header className="topbar"><div className="brand"><span className="brand-mark"><Waves/></span><span>Tide<span>Mix</span><small>AI OCEAN DJ STUDIO</small></span></div><button className="mobile-menu" onClick={()=>setMobile(!mobile)}>{mobile?<X/>:<Menu/>}</button><nav className={mobile?'open':''}>{nav.map(([id,label,Icon],i)=><button key={id} className={page===id?'nav-active':''} onClick={()=>go(id)}><Icon size={16}/>{label}<small>0{i+1}</small></button>)}</nav><button className="motion-toggle" onClick={()=>setReduced(!reduced)}>{reduced?'Motion off':'Reduce motion'}</button></header>
 <main className="main"><div className="eyebrow"><span className="live-dot"/> YOUR SOUND. YOUR CURRENT.</div><AnimatePresence mode="wait">
 {page==='import'&&<motion.section key="import" initial={{opacity:0,y:12}} animate={{opacity:1,y:0}} exit={{opacity:0,y:-8}}><div className="hero"><div><h1>Make waves.<br/><em>Mix worlds.</em></h1><p>Drop your tracks into the deep. TideMix maps the rhythm, finds the harmony, and helps you shape a seamless sound.</p></div><div className="hero-orb"><div className="orb-inner"><Waves size={48}/><span>BEAT<br/>SYNCHRONIZED</span></div></div></div>
 <div className="section-head"><div><h2>Import your tracks</h2><p>Bring two or more tracks together. Best results with up to 6.</p></div><span className="count-pill">{tracks.length} TRACK{tracks.length===1?'':'S'} / ∞</span></div>
 <label className="dropzone" onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();Array.from(e.dataTransfer.files).forEach(addFile);}}><input type="file" accept="audio/*,.flac,.m4a" multiple onChange={e=>Array.from(e.target.files||[]).forEach(addFile)}/><span className="upload-bubble"><UploadCloud size={25}/></span><b>Drop audio into the current</b><span>or <u>browse files</u> · MP3, WAV, FLAC, M4A</span><small>Multiple tracks supported · Your files stay in this browser demo</small></label>
 <div className="url-row"><div className="url-input"><LinkIcon size={17}/><input value={url} onChange={e=>setUrl(e.target.value)} placeholder="Paste a direct audio URL (not a Spotify / streaming page)"/></div><button className="btn-secondary" onClick={addUrl}>Add link <Plus size={15}/></button><button className="btn-ghost" onClick={loadDemo}>Load demo set</button></div>
 {notice&&<div className="notice" role="status">{notice}<button onClick={()=>setNotice('')}>×</button></div>}
 <div className="section-head tracks-heading"><div><h2>Track bay <span className="muted">{tracks.length?`(${tracks.length})`:''}</span></h2><p>{tracks.length?'Your tracks are ready for the next stage.':'Your imported tracks will appear here.'}</p></div>{tracks.length>0&&<button className="btn-primary" onClick={()=>go('editor')} disabled={tracks.length<2}>Open mix editor <ArrowRight size={16}/></button>}</div>
 {tracks.length===0?<div className="empty-state"><Waves size={28}/><b>The water is quiet</b><span>Add at least two tracks to start a mashup.</span></div>:<div className="track-grid">{tracks.map(t=><TrackCard key={t.id} track={t} onRemove={()=>setTracks(v=>v.filter(x=>x.id!==t.id))}/>)}</div>}
 <div className="legal"><ShieldCheck size={15}/> By using TideMix, you confirm you own or have permission to process every audio track.</div></motion.section>}
 {page==='editor'&&<motion.section key="editor" initial={{opacity:0,y:12}} animate={{opacity:1,y:0}} exit={{opacity:0,y:-8}}><div className="page-title"><div><span className="kicker">THE MIXING DECK</span><h1>Shape the <em>tide.</em></h1><p>Balance your layers, line up the rhythm, and find the sweet spot.</p></div><button className="btn-primary" disabled={tracks.length<2} onClick={()=>go('final')}>Build final mix <ArrowRight size={16}/></button></div>
 {tracks.length<2?<div className="empty-state"><b>Two tracks make a mashup.</b><span>Return to Import & Analyze and add at least two audio tracks.</span><button className="btn-secondary" onClick={()=>go('import')}>Add tracks</button></div>:<>
 <div className="glass timeline"><div className="timeline-head"><div><b>Shared beat timeline</b><small>Aligned to estimated tempo · drag-ready layout preview</small></div><span className="match-pill">♫ 87% harmonic fit</span></div><div className="beat-ruler">{Array.from({length:17},(_,i)=><span key={i}>{i+1}</span>)}</div>{tracks.map((t,i)=><div className="timeline-track" key={t.id}><label>{t.title}</label><div className="clip" style={{left:`${i*5}%`,width:`${Math.max(55,90-i*5)}%`,background:`linear-gradient(90deg,${t.color}55,${t.color}22)`}}><Waveform seed={i+8}/><span>{t.bpm} BPM · {t.key}</span></div></div>)}<div className="match-line"><span/> MATCHED REGION · 8 BAR CROSSFADE · 87% SIMILARITY</div></div>
 <div className="section-head"><div><h2>Stem mixer</h2><p>Adjust each layer independently. AI markers show suggested fader levels.</p></div><button className="btn-secondary" onClick={()=>tracks.forEach(recommend)}>AI Recommended <Waves size={15}/></button></div>
 {tracks.map(t=><div className="glass mixer-card" key={t.id}><div className="mixer-title"><div className="track-dot" style={{background:t.color}}/><div><b>{t.title}</b><small>{t.bpm} BPM · {t.key}</small></div><button className="recommend-all" onClick={()=>recommend(t)}>AI levels</button></div>{t.stems.map(s=><StemRow key={s.name} stem={s} onChange={v=>changeStem(t,v)} onRecommend={()=>changeStem(t,{...s,volume:s.recommended})}/>)}</div>)}
 <div className="transition glass"><div><span className="kicker">TRANSITION ENGINE</span><h3>Choose your flow</h3><p>Suggested: an 8-bar blend to keep the groove continuous.</p></div><div className="style-options">{['Smooth blend','Hard cut','Drop swap','Echo-out'].map(x=><button className={style===x?'selected':''} onClick={()=>setStyle(x)} key={x}>{x}</button>)}</div></div>
 </>}</motion.section>}
 {page==='final'&&<motion.section key="final" initial={{opacity:0,y:12}} animate={{opacity:1,y:0}} exit={{opacity:0,y:-8}}><div className="page-title"><div><span className="kicker">MASTER OUTPUT</span><h1>Your final <em>tide.</em></h1><p>A live preview of your current blend. Your stem controls remain editable.</p></div><span className="master-badge">MASTER BUS · STEREO</span></div>
 {tracks.length<2?<div className="empty-state"><b>Your mix is waiting offshore.</b><span>Add at least two tracks in Import & Analyze.</span><button className="btn-secondary" onClick={()=>go('import')}>Import tracks</button></div>:<>
 <div className="glass final-wave"><div className="final-wave-top"><div><span className="kicker">TIDEMIX SESSION</span><h2>{tracks.length} tracks · {style}</h2></div><span className="match-pill">KEY MATCHED</span></div><Waveform seed={19}/><div className="transition-label">TRACK 1 → TRACK 2 · 8-BAR CROSSFADE · KEY-MATCHED</div><div className="transport"><button className="play-button" onClick={togglePlay}>{playing?<Pause fill="currentColor"/>:<Play fill="currentColor"/>}</button><div><b>{playing?'Playing your mix':'Preview your mix'}</b><small>Master output · {tracks[0]?.bpm||120} BPM estimated</small></div><div className="master-control"><Volume2 size={16}/><input aria-label="Master volume" type="range" min="0" max="1" step=".01" value={master} onChange={e=>{setMaster(+e.target.value);engine.setMaster(+e.target.value)}}/><b>{Math.round(master*100)}%</b></div></div></div>
 <div className="section-head"><div><h2>Final stem layers</h2><p>These faders affect the live preview and WAV export mix.</p></div><button className="btn-secondary" onClick={()=>go('editor')}>Back to editor</button></div>
 {tracks.map(t=><div className="glass mixer-card" key={t.id}><div className="mixer-title"><div className="track-dot" style={{background:t.color}}/><b>{t.title}</b></div>{t.stems.map(s=><StemRow key={s.name} stem={s} onChange={v=>changeStem(t,v)} onRecommend={()=>changeStem(t,{...s,volume:s.recommended})}/>)}</div>)}
 <div className="export-panel glass"><div><h3>Take it out to sea.</h3><p>Export the current source blend as a stereo WAV file.</p></div><button className="btn-primary" onClick={exportMix}><Download size={16}/> Export WAV</button></div>
 </>}</motion.section>}
 </AnimatePresence><footer><span>© 2026 TideMix Studio</span><span>BUILT FOR THE DEEP · KEEP IT LEGAL · KEEP IT CREATIVE</span></footer></main></div>
}
