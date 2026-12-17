// resample clips to 30fps
import fs from 'fs';import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
globalThis.self=globalThis;const S='src-assets/';
const L=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);await MeshoptDecoder.ready;
const load=f=>new Promise((r,e)=>L.parse(new Uint8Array(fs.readFileSync(S+f)).buffer,'',r,e));
const b=fs.readFileSync(S+'model.glb'),n=b.readUInt32LE(12),j=JSON.parse(b.slice(20,20+n));
const joints=j.skins[0].joints,par={};j.nodes.forEach((N,i)=>(N.children||[]).forEach(c=>par[c]=i));
const a0=j.accessors[j.skins[0].inverseBindMatrices],v0=j.bufferViews[a0.bufferView],o=20+n+8+(v0.byteOffset||0)+(a0.byteOffset||0);
const ibm=[...new Float32Array(new Uint8Array(b.slice(o,o+a0.count*64)).buffer)].map(x=>+x.toFixed(5));
const bones=joints.map(i=>{const N=j.nodes[i];return{n:N.name,p:joints.indexOf(par[i]),t:(N.translation||[0,0,0]).map(x=>+x.toFixed(5)),r:(N.rotation||[0,0,0,1]).map(x=>+x.toFixed(5)),s:N.scale}});
console.log('joint order',bones.map(b=>b.n+':'+b.p).join(' '));console.log('arm',JSON.stringify(j.nodes[57]),JSON.stringify(j.nodes[56]).slice(0,200));
const clips={};
// src-assets also holds Mesh2Motion's CC0 sleep and lay-to-idle clips (v3); not used: lying down, resting and getting up are authored in src/rest.js
const FILE={getup:'lay-to-idle'};
for(const a of ['eating','idle','run','trot','walk','rear']){const g=await load(`a_${FILE[a]||a}.glb`),c=g.animations[0],fps=a=='idle'||a=='eating'||a=='sleep'?10:30,nf=Math.max(2,Math.round(c.duration*fps)+1);
 const q=[],pos=[],I=bones.map(b=>c.tracks.find(t=>t.name==b.n+'.quaternion')?.createInterpolant()),hp=c.tracks.find(t=>t.name=='hips.position').createInterpolant();
 for(let f=0;f<nf;f++){const t=f/(nf-1)*c.duration;I.forEach((i,k)=>{const v=i?[...i.evaluate(t)]:bones[k].r;const Q=new THREE.Quaternion(...v).normalize();q.push(Q.x,Q.y,Q.z,Q.w)});pos.push(...[...hp.evaluate(t)].map(x=>+x.toFixed(4)))}
 clips[a]={d:+c.duration.toFixed(4),n:nf,pos,q:Buffer.from(new Int16Array(q.map(x=>Math.round(x*32767))).buffer).toString('base64')};console.log(a,nf)}
fs.writeFileSync(S+'rig.json',JSON.stringify({bones,ibm,clips}));console.log(fs.statSync(S+'rig.json').size)
