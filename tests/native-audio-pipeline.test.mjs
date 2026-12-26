import test from 'node:test';
import assert from 'node:assert/strict';
import {parsePcmWav,decodePcmWav,encodeMonoPcmWav,processPcm,createPcmSpeechToSingingEngine,createPcmPlaybackController} from '../assets/js/native/pcm-speech-to-singing-engine.js';
const SR=16000;
function sine(hz,seconds=2,amp=.35){const a=new Float32Array(Math.floor(SR*seconds));for(let i=0;i<a.length;i++)a[i]=amp*Math.sin(2*Math.PI*hz*i/SR);return a;}
function wav(bits,channels,frames){const bps=bits/8,align=bps*channels,bytes=frames.length*align,b=new ArrayBuffer(44+bytes),v=new DataView(b),u=new Uint8Array(b);const cc=(p,s)=>[...s].forEach((c,i)=>v.setUint8(p+i,c.charCodeAt(0)));cc(0,'RIFF');v.setUint32(4,36+bytes,true);cc(8,'WAVE');cc(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,channels,true);v.setUint32(24,SR,true);v.setUint32(28,SR*align,true);v.setUint16(32,align,true);v.setUint16(34,bits,true);cc(36,'data');v.setUint32(40,bytes,true);let p=44;for(const frame of frames)for(let x of frame){if(bits===8)v.setUint8(p,Math.round(x*128+128));else if(bits===16)v.setInt16(p,Math.round(x*32768),true);else if(bits===24){let n=Math.round(x*8388608);if(n<0)n+=0x1000000;u[p]=n&255;u[p+1]=(n>>8)&255;u[p+2]=(n>>16)&255;}else v.setInt32(p,Math.round(x*2147483647),true);p+=bps;}return b;}
function hz(a){let z=0;for(let i=1;i<a.length;i++)if(a[i-1]<=0&&a[i]>0)z++;return z*SR/a.length;}
test('GROUP 1: WAV/PCM bit depths, stereo downmix and malformed RIFF rejection',()=>{
 for(const bits of [8,16,24,32]){const b=wav(bits,1,[[.25],[-.25],[.5],[-.5]]);const m=parsePcmWav(b),d=decodePcmWav(b);assert.equal(m.bitsPerSample,bits);assert.equal(d.samples.length,4);assert.ok(Math.abs(d.samples[0]-.25)<(bits===8?.01:.001));}
 const st=decodePcmWav(wav(24,2,[[.5,-.5],[.25,.25]]));assert.equal(st.metadata.channels,2);assert.ok(Math.abs(st.samples[0])<.001);
 assert.throws(()=>parsePcmWav(new ArrayBuffer(20)),e=>e.code==='PCM_SIZE_INVALID');
 const bad=wav(16,1,[[.1]]);new DataView(bad).setUint32(4,12,true);assert.throws(()=>parsePcmWav(bad),e=>e.code==='WAV_RIFF_LENGTH_INVALID');
});
test('GROUP 2: measured pitch, duration, contour, silence, finite output and abort',async()=>{
 const input=sine(440),p=await processPcm(input,SR,{pitchSemitones:3});assert.equal(p.frames,input.length);assert.ok(Math.abs(hz(p.samples)-440*Math.pow(2,3/12))<12);
 const d=await processPcm(input,SR,{durationScale:1.25});assert.equal(d.frames,Math.round(input.length*1.25));assert.ok(Math.abs(hz(d.samples)-440)<10);
 const c=await processPcm(input,SR,{pitchContour:[{timeSeconds:0,semitones:2},{timeSeconds:1.5,semitones:-2}]});assert.equal(c.frames,input.length);
 for(const out of [p.samples,d.samples,c.samples])for(const x of out){assert.ok(Number.isFinite(x));assert.ok(Math.abs(x)<=.96001);}
 const silent=await processPcm(new Float32Array(4096),SR,{pitchSemitones:4,durationScale:.8,formantAmount:.5});assert.ok(silent.samples.every(x=>x===0));
 const ac=new AbortController(),pending=processPcm(sine(220,25),SR,{durationScale:1.5},ac.signal);setTimeout(()=>ac.abort(),1);await assert.rejects(pending,e=>e.code==='ABORTED');
});
test('GROUP 3: tempo and swara score validation, duration mapping and voiced-frame processing',async()=>{
 const input=sine(220,2),score={
  tempoBpm:120,tonicHz:220,transitionSeconds:.04,
  notes:[{swara:'sa',beats:2},{swara:'pa',beats:2}]
 };
 const out=await processPcm(input,SR,{swarScore:score});
 assert.equal(out.frames,input.length);
 assert.equal(out.processing.swarScore.tempoBpm,120);
 assert.equal(out.processing.swarScore.tonicHz,220);
 assert.equal(out.processing.swarScore.totalBeats,4);
 assert.equal(out.processing.swarScore.notes,2);
 assert.ok(out.processing.swarScore.voicedFrames>0);
 assert.ok(out.processing.swarScore.maximumAbsoluteShiftSemitones>0);
 assert.ok(out.wav instanceof ArrayBuffer);
 await assert.rejects(processPcm(input,SR,{swarScore:{tempoBpm:120,tonicHz:220,notes:[{swara:'x',beats:2},{swara:'sa',beats:2}]}}),e=>e.code==='SWARA_UNSUPPORTED');
 await assert.rejects(processPcm(input,SR,{swarScore:{tempoBpm:120,tonicHz:220,notes:[{swara:'sa',beats:2},{swara:'pa',beats:2}]},pitchContour:[{timeSeconds:0,semitones:0}]}),e=>e.code==='SWAR_SCORE_CONTOUR_CONFLICT');
 const silent=new Float32Array(input.length);
 await assert.rejects(processPcm(silent,SR,{swarScore:score}),e=>e.code==='SWAR_SCORE_NO_VOICED_PCM');
});
test('GROUP 3: exact Sanskrit source, Native Bridge contract, playback lifecycle and cleanup',async()=>{
 const text='ॐ नमः शिवाय  ।\\nशिवताण्डवस्तोत्रम्',audio=encodeMonoPcmWav(sine(220,1),SR),meta=parsePcmWav(audio);let got,fetched=false;
 const bridge={async synthesize(p){got=p;return{sourceTextPreserved:true};},async fetchPcm(){fetched=true;return{arrayBuffer:audio,metadata:meta};},async cancel(){return true;}};
 const engine=createPcmSpeechToSingingEngine({nativeBridge:bridge,window:globalThis}),out=await engine.synthesizeAndSing({text,voiceName:'local-test'});
 assert.deepEqual(got,{text,voiceName:'local-test'});assert.equal(out.originalText,text);assert.equal(out.sourceTextPreserved,true);assert.ok(fetched);assert.ok(out.wav instanceof ArrayBuffer);
 engine.close();assert.equal(engine.closed,true);await assert.rejects(engine.processPcm(sine(220,.1),SR),e=>e.code==='ENGINE_CLOSED');
 const revoked=[];class AudioMock{constructor(){this.paused=true;this.currentTime=0;this.ended=false;this.duration=1;}play(){this.paused=false;return Promise.resolve();}pause(){this.paused=true;}removeAttribute(){}load(){}}
 const player=createPcmPlaybackController({window:{Audio:AudioMock,Blob,URL:{createObjectURL:()=> 'blob:test',revokeObjectURL:x=>revoked.push(x)}}});
 player.load({wav:audio});await player.play();assert.equal(player.state,'playing');player.pause();assert.equal(player.state,'paused');await player.resume();player.stop();player.close();assert.deepEqual(revoked,['blob:test']);
});
