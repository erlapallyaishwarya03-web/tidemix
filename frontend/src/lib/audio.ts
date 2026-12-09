import type {Track} from './types';
export class AudioEngine{
 ctx:AudioContext|null=null; master:GainNode|null=null; sources=new Map<string,AudioBufferSourceNode>(); gains=new Map<string,GainNode>(); buffers=new Map<string,AudioBuffer>(); playing=false;
 async load(track:Track){if(!this.ctx)this.ctx=new AudioContext();if(this.buffers.has(track.id))return;const res=await fetch(track.url);const buf=await this.ctx.decodeAudioData(await res.arrayBuffer());this.buffers.set(track.id,buf);}
 async play(tracks:Track[],at=0){if(!this.ctx)this.ctx=new AudioContext();await this.ctx.resume();this.stop();this.master=this.ctx.createGain();this.master.gain.value=0.9;this.master.connect(this.ctx.destination);
  for(const t of tracks){const b=this.buffers.get(t.id);if(!b)continue;const src=this.ctx.createBufferSource(),g=this.ctx.createGain();src.buffer=b;g.gain.value=t.stems.some(s=>s.solo)?0:1;g.connect(this.master);src.connect(g);src.start(0,Math.min(at,b.duration));this.sources.set(t.id,src);this.gains.set(t.id,g);}
  this.playing=true;
 }
 setTrackGain(id:string,v:number){const g=this.gains.get(id);if(g)g.gain.setTargetAtTime(v,this.ctx?.currentTime||0,.025);}
 setMaster(v:number){if(this.master)this.master.gain.setTargetAtTime(v,this.ctx?.currentTime||0,.025);}
 stop(){this.sources.forEach(s=>{try{s.stop()}catch{}});this.sources.clear();this.gains.clear();this.playing=false;}
 async exportWav(tracks:Track[]):Promise<Blob>{const loaded=tracks.filter(t=>this.buffers.has(t.id));if(!loaded.length)throw new Error('Load or play audio first.');const duration=Math.max(...loaded.map(t=>this.buffers.get(t.id)!.duration));const rate=44100;const offline=new OfflineAudioContext(2,Math.ceil(duration*rate),rate);
  loaded.forEach(t=>{const src=offline.createBufferSource(),g=offline.createGain();src.buffer=this.buffers.get(t.id)!;g.gain.value=t.stems.some(s=>s.solo)?0:1;src.connect(g);g.connect(offline.destination);src.start();});const out=await offline.startRendering();const channels=[out.getChannelData(0),out.getChannelData(1)];const buffer=new ArrayBuffer(44+channels[0].length*4),view=new DataView(buffer);const write=(o:number,s:string)=>{for(let i=0;i<s.length;i++)view.setUint8(o+i,s.charCodeAt(i));};write(0,'RIFF');view.setUint32(4,36+channels[0].length*4,true);write(8,'WAVE');write(12,'fmt ');view.setUint32(16,16,true);view.setUint16(20,1,true);view.setUint16(22,2,true);view.setUint32(24,rate,true);view.setUint32(28,rate*4,true);view.setUint16(32,4,true);view.setUint16(34,16,true);write(36,'data');view.setUint32(40,channels[0].length*4,true);let p=44;for(let i=0;i<channels[0].length;i++)for(let c=0;c<2;c++){const s=Math.max(-1,Math.min(1,channels[c][i]));view.setInt16(p,s<0?s*0x8000:s*0x7fff,true);p+=2;}return new Blob([buffer],{type:'audio/wav'});
 }
}
export const engine=new AudioEngine();
