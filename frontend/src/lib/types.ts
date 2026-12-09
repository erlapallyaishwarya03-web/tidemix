export type StemName='Vocals'|'Drums'|'Bass'|'Instruments'|'Other';
export type Stem={name:StemName;volume:number;muted:boolean;solo:boolean;pan:number;recommended:number};
export type Track={id:string;title:string;duration:number;url:string;file?:File;bpm:number;key:string;progress:number;status:string;stems:Stem[];color:string};
export const stemNames:StemName[]=['Vocals','Drums','Bass','Instruments','Other'];
export const makeStems=():Stem[]=>stemNames.map((name,i)=>({name,volume:[.82,.9,.78,.72,.42][i],muted:false,solo:false,pan:0,recommended:[.7,.9,.74,.68,.35][i]}));
