// Bakes the CC0 Mesh2Motion horse into one compact binary: welded + Loop-subdivided mesh, skeleton, resampled clips.
import fs from 'fs'; import zlib from 'zlib';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
globalThis.self=globalThis;
const S='src-assets/';
const b=fs.readFileSync(S+'model.glb'); const n=b.readUInt32LE(12); const j=JSON.parse(b.slice(20,20+n)); const bin=b.slice(20+n+8);
const T={5121:Uint8Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array},C={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16};
const acc=i=>{const a=j.accessors[i],v=j.bufferViews[a.bufferView],A=T[a.componentType],c=C[a.type],o=(v.byteOffset||0)+(a.byteOffset||0),st=v.byteStride||A.BYTES_PER_ELEMENT*c;
  const out=[];for(let k=0;k<a.count;k++){const s=bin.slice(o+k*st,o+k*st+A.BYTES_PER_ELEMENT*c);const t=new A(new Uint8Array(s).buffer);out.push([...t]);}return out;};
const p=j.meshes[0].primitives[0],P=acc(p.attributes.POSITION),UV=acc(p.attributes.TEXCOORD_0),J=acc(p.attributes.JOINTS_0),W=acc(p.attributes.WEIGHTS_0),I=acc(p.indices).flat();
const wmax=j.accessors[p.attributes.WEIGHTS_0].componentType===5126?1:j.accessors[p.attributes.WEIGHTS_0].componentType===5121?255:65535;
const img=j.images[0],iv=j.bufferViews[img.bufferView];fs.writeFileSync(S+'palette.png',bin.slice(iv.byteOffset||0,(iv.byteOffset||0)+iv.byteLength));
// weld
const key=new Map(),map=[],V=[];
P.forEach((q,i)=>{const k=q.map(x=>Math.round(x*2e4)).join();if(!key.has(k)){key.set(k,V.length);const w={};J[i].forEach((b,c)=>{if(W[i][c])w[b]=(w[b]||0)+W[i][c]/wmax});V.push({p:q,w,uv:UV[i]})}map.push(key.get(k))});
let F=[];for(let i=0;i<I.length;i+=3){const t=[map[I[i]],map[I[i+1]],map[I[i+2]]];if(t[0]!==t[1]&&t[1]!==t[2]&&t[0]!==t[2])F.push({t,uv:UV[I[i]]});}
console.log('welded',V.length,'tris',F.length);
fs.writeFileSync(S+'welded.json',JSON.stringify({V,F,bones:j.skins[0].joints.map(i=>j.nodes[i].name)}));
// clips
const L=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);await MeshoptDecoder.ready;
const load=f=>new Promise((r,e)=>L.parse(new Uint8Array(fs.readFileSync(S+f)).buffer,'',r,e));
for(const a of ['eating','idle','run','trot','walk','rear','headbut']){const g=await load(`a_${a}.glb`);const c=g.animations[0];
 const tr=c.tracks.filter(t=>t.name.endsWith('.position')),mv=tr.filter(t=>{let mn=[9,9,9],mx=[-9,-9,-9];for(let i=0;i<t.values.length;i++){mn[i%3]=Math.min(mn[i%3],t.values[i]);mx[i%3]=Math.max(mx[i%3],t.values[i])}return mx.some((x,i)=>x-mn[i]>.004)}).map(t=>t.name);
 console.log(a,c.duration,c.tracks.length,'moving pos:',mv.join(' '), 'q keys', c.tracks.find(t=>t.name=='hips.quaternion')?.times.length);}
