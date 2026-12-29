/* Butterchurn 2.6.7 and presets from butterchurn-presets, MIT license. See milkdrop-LICENSE.txt. */
var Ee=Object.create;var ve=Object.defineProperty;var Pe=Object.getOwnPropertyDescriptor;var Me=Object.getOwnPropertyNames;var qe=Object.getPrototypeOf,Re=Object.prototype.hasOwnProperty;var we=(t,w)=>()=>{try{return w||t((w={exports:{}}).exports,w),w.exports}catch(f){throw w=0,f}};var Le=(t,w,f,y)=>{if(w&&typeof w=="object"||typeof w=="function")for(let P of Me(w))!Re.call(t,P)&&P!==f&&ve(t,P,{get:()=>w[P],enumerable:!(y=Pe(w,P))||y.enumerable});return t};var ze=(t,w,f)=>(f=t!=null?Ee(qe(t)):{},Le(w||!t||!t.__esModule?ve(f,"default",{value:t,enumerable:!0}):f,t));var me=we((jt,Zt)=>{(function(w,f){typeof jt=="object"&&typeof Zt=="object"?Zt.exports=f():typeof define=="function"&&define.amd?define("butterchurn",[],f):typeof jt=="object"?jt.butterchurn=f():w.butterchurn=f()})(window,function(){return(function(t){var w={};function f(y){if(w[y])return w[y].exports;var P=w[y]={i:y,l:!1,exports:{}};return t[y].call(P.exports,P,P.exports,f),P.l=!0,P.exports}return f.m=t,f.c=w,f.d=function(y,P,T){f.o(y,P)||Object.defineProperty(y,P,{enumerable:!0,get:T})},f.r=function(y){typeof Symbol<"u"&&Symbol.toStringTag&&Object.defineProperty(y,Symbol.toStringTag,{value:"Module"}),Object.defineProperty(y,"__esModule",{value:!0})},f.t=function(y,P){if(P&1&&(y=f(y)),P&8||P&4&&typeof y=="object"&&y&&y.__esModule)return y;var T=Object.create(null);if(f.r(T),Object.defineProperty(T,"default",{enumerable:!0,value:y}),P&2&&typeof y!="string")for(var x in y)f.d(T,x,function(v){return y[v]}.bind(null,x));return T},f.n=function(y){var P=y&&y.__esModule?function(){return y.default}:function(){return y};return f.d(P,"a",P),P},f.o=function(y,P){return Object.prototype.hasOwnProperty.call(y,P)},f.p="",f(f.s="./src/index.js")})({"./node_modules/ecma-proposal-math-extensions/reference-implementation/index.js":(function(t,w,f){"use strict";{let y=(T,x)=>{var v=typeof x=="function",h=typeof x=="function",i=typeof x=="function";Object.defineProperty(Math,T,{configurable:v,enumerable:i,writable:h,value:x})};y("DEG_PER_RAD",Math.PI/180),y("RAD_PER_DEG",180/Math.PI);let P=new Float32Array(1);y("scale",function(x,v,h,i,e){return arguments.length===0?NaN:Number.isNaN(x)||Number.isNaN(v)||Number.isNaN(h)||Number.isNaN(i)||Number.isNaN(e)?NaN:x===1/0||x===-1/0?x:(x-v)*(e-i)/(h-v)+i}),y("fscale",function(x,v,h,i,e){return P[0]=Math.scale(x,v,h,i,e),P[0]}),y("clamp",function(x,v,h){return Math.min(h,Math.max(v,x))}),y("radians",function(x){return x*Math.DEG_PER_RAD}),y("degrees",function(x){return x*Math.RAD_PER_DEG})}}),"./src/audio/audioLevels.js":(function(t,w,f){"use strict";f.r(w),f.d(w,"default",function(){return x});function y(v,h){if(!(v instanceof h))throw new TypeError("Cannot call a class as a function")}function P(v,h){for(var i=0;i<h.length;i++){var e=h[i];e.enumerable=e.enumerable||!1,e.configurable=!0,"value"in e&&(e.writable=!0),Object.defineProperty(v,e.key,e)}}function T(v,h,i){return h&&P(v.prototype,h),i&&P(v,i),v}var x=(function(){function v(h){y(this,v),this.audio=h;var i;this.audio.audioContext?i=this.audio.audioContext.sampleRate:i=44100;var e=i/this.audio.fftSize,r=Math.clamp(Math.round(20/e)-1,0,this.audio.numSamps-1),s=Math.clamp(Math.round(320/e)-1,0,this.audio.numSamps-1),a=Math.clamp(Math.round(2800/e)-1,0,this.audio.numSamps-1),u=Math.clamp(Math.round(11025/e)-1,0,this.audio.numSamps-1);this.starts=[r,s,a],this.stops=[s,a,u],this.val=new Float32Array(3),this.imm=new Float32Array(3),this.att=new Float32Array(3),this.avg=new Float32Array(3),this.longAvg=new Float32Array(3),this.att.fill(1),this.avg.fill(1),this.longAvg.fill(1)}return T(v,[{key:"updateAudioLevels",value:function(i,e){if(this.audio.freqArray.length>0){var r=i;!v.isFiniteNumber(r)||r<15?r=15:r>144&&(r=144),this.imm.fill(0);for(var s=0;s<3;s++)for(var a=this.starts[s];a<this.stops[s];a++)this.imm[s]+=this.audio.freqArray[a];for(var u=0;u<3;u++){var o=void 0;this.imm[u]>this.avg[u]?o=.2:o=.5,o=v.adjustRateToFPS(o,30,r),this.avg[u]=this.avg[u]*o+this.imm[u]*(1-o),e<50?o=.9:o=.992,o=v.adjustRateToFPS(o,30,r),this.longAvg[u]=this.longAvg[u]*o+this.imm[u]*(1-o),this.longAvg[u]<.001?(this.val[u]=1,this.att[u]=1):(this.val[u]=this.imm[u]/this.longAvg[u],this.att[u]=this.avg[u]/this.longAvg[u])}}}},{key:"bass",get:function(){return this.val[0]}},{key:"bass_att",get:function(){return this.att[0]}},{key:"mid",get:function(){return this.val[1]}},{key:"mid_att",get:function(){return this.att[1]}},{key:"treb",get:function(){return this.val[2]}},{key:"treb_att",get:function(){return this.att[2]}}],[{key:"isFiniteNumber",value:function(i){return Number.isFinite(i)&&!Number.isNaN(i)}},{key:"adjustRateToFPS",value:function(i,e,r){return Math.pow(i,e/r)}}]),v})()}),"./src/audio/audioProcessor.js":(function(t,w,f){"use strict";f.r(w),f.d(w,"default",function(){return v});var y=f("./src/audio/fft.js");function P(h,i){if(!(h instanceof i))throw new TypeError("Cannot call a class as a function")}function T(h,i){for(var e=0;e<i.length;e++){var r=i[e];r.enumerable=r.enumerable||!1,r.configurable=!0,"value"in r&&(r.writable=!0),Object.defineProperty(h,r.key,r)}}function x(h,i,e){return i&&T(h.prototype,i),e&&T(h,e),h}var v=(function(){function h(i){P(this,h),this.numSamps=512,this.fftSize=this.numSamps*2,this.fft=new y.default(this.fftSize,512,!0),i&&(this.audioContext=i,this.audible=i.createDelay(),this.analyser=i.createAnalyser(),this.analyser.smoothingTimeConstant=0,this.analyser.fftSize=this.fftSize,this.audible.connect(this.analyser),this.analyserL=i.createAnalyser(),this.analyserL.smoothingTimeConstant=0,this.analyserL.fftSize=this.fftSize,this.analyserR=i.createAnalyser(),this.analyserR.smoothingTimeConstant=0,this.analyserR.fftSize=this.fftSize,this.splitter=i.createChannelSplitter(2),this.audible.connect(this.splitter),this.splitter.connect(this.analyserL,0),this.splitter.connect(this.analyserR,1)),this.timeByteArray=new Uint8Array(this.fftSize),this.timeByteArrayL=new Uint8Array(this.fftSize),this.timeByteArrayR=new Uint8Array(this.fftSize),this.timeArray=new Int8Array(this.fftSize),this.timeByteArraySignedL=new Int8Array(this.fftSize),this.timeByteArraySignedR=new Int8Array(this.fftSize),this.tempTimeArrayL=new Int8Array(this.fftSize),this.tempTimeArrayR=new Int8Array(this.fftSize),this.timeArrayL=new Int8Array(this.numSamps),this.timeArrayR=new Int8Array(this.numSamps)}return x(h,[{key:"sampleAudio",value:function(){this.analyser.getByteTimeDomainData(this.timeByteArray),this.analyserL.getByteTimeDomainData(this.timeByteArrayL),this.analyserR.getByteTimeDomainData(this.timeByteArrayR),this.processAudio()}},{key:"updateAudio",value:function(e,r,s){this.timeByteArray.set(e),this.timeByteArrayL.set(r),this.timeByteArrayR.set(s),this.processAudio()}},{key:"processAudio",value:function(){for(var e=0,r=0,s=0;e<this.fftSize;e++)this.timeArray[e]=this.timeByteArray[e]-128,this.timeByteArraySignedL[e]=this.timeByteArrayL[e]-128,this.timeByteArraySignedR[e]=this.timeByteArrayR[e]-128,this.tempTimeArrayL[e]=.5*(this.timeByteArraySignedL[e]+this.timeByteArraySignedL[s]),this.tempTimeArrayR[e]=.5*(this.timeByteArraySignedR[e]+this.timeByteArraySignedR[s]),e%2===0&&(this.timeArrayL[r]=this.tempTimeArrayL[e],this.timeArrayR[r]=this.tempTimeArrayR[e],r+=1),s=e;this.freqArray=this.fft.timeToFrequencyDomain(this.timeArray),this.freqArrayL=this.fft.timeToFrequencyDomain(this.timeByteArraySignedL),this.freqArrayR=this.fft.timeToFrequencyDomain(this.timeByteArraySignedR)}},{key:"connectAudio",value:function(e){e.connect(this.audible)}},{key:"disconnectAudio",value:function(e){e.disconnect(this.audible)}}]),h})()}),"./src/audio/fft.js":(function(t,w,f){"use strict";f.r(w),f.d(w,"default",function(){return x});function y(v,h){if(!(v instanceof h))throw new TypeError("Cannot call a class as a function")}function P(v,h){for(var i=0;i<h.length;i++){var e=h[i];e.enumerable=e.enumerable||!1,e.configurable=!0,"value"in e&&(e.writable=!0),Object.defineProperty(v,e.key,e)}}function T(v,h,i){return h&&P(v.prototype,h),i&&P(v,i),v}var x=(function(){function v(h,i){var e=arguments.length>2&&arguments[2]!==void 0?arguments[2]:!1;y(this,v),this.samplesIn=h,this.samplesOut=i,this.equalize=e,this.NFREQ=i*2,this.equalize&&this.initEqualizeTable(),this.initBitRevTable(),this.initCosSinTable()}return T(v,[{key:"initEqualizeTable",value:function(){this.equalizeArr=new Float32Array(this.samplesOut);for(var i=1/this.samplesOut,e=0;e<this.samplesOut;e++)this.equalizeArr[e]=-.02*Math.log((this.samplesOut-e)*i)}},{key:"initBitRevTable",value:function(){this.bitrevtable=new Uint16Array(this.NFREQ);for(var i=0;i<this.NFREQ;i++)this.bitrevtable[i]=i;for(var e=0,r=0;r<this.NFREQ;r++){if(e>r){var s=this.bitrevtable[r];this.bitrevtable[r]=this.bitrevtable[e],this.bitrevtable[e]=s}for(var a=this.NFREQ>>1;a>=1&&e>=a;)e-=a,a>>=1;e+=a}}},{key:"initCosSinTable",value:function(){for(var i=2,e=0;i<=this.NFREQ;)e+=1,i<<=1;this.cossintable=[new Float32Array(e),new Float32Array(e)],i=2;for(var r=0;i<=this.NFREQ;){var s=-2*Math.PI/i;this.cossintable[0][r]=Math.cos(s),this.cossintable[1][r]=Math.sin(s),r+=1,i<<=1}}},{key:"timeToFrequencyDomain",value:function(i){for(var e=new Float32Array(this.NFREQ),r=new Float32Array(this.NFREQ),s=0;s<this.NFREQ;s++){var a=this.bitrevtable[s];a<this.samplesIn?e[s]=i[a]:e[s]=0,r[s]=0}for(var u=2,o=0;u<=this.NFREQ;){for(var l=this.cossintable[0][o],n=this.cossintable[1][o],d=1,E=0,p=u>>1,_=0;_<p;_++){for(var b=_;b<this.NFREQ;b+=u){var R=b+p,B=d*e[R]-E*r[R],D=d*r[R]+E*e[R];e[R]=e[b]-B,r[R]=r[b]-D,e[b]+=B,r[b]+=D}var z=d;d=z*l-E*n,E=E*l+z*n}u<<=1,o+=1}var q=new Float32Array(this.samplesOut);if(this.equalize)for(var g=0;g<this.samplesOut;g++)q[g]=this.equalizeArr[g]*Math.sqrt(e[g]*e[g]+r[g]*r[g]);else for(var m=0;m<this.samplesOut;m++)q[m]=Math.sqrt(e[m]*e[m]+r[m]*r[m]);return q}}]),v})()}),"./src/blankPreset.js":(function(t,w,f){var y,P;y=[],P=(function(){"use strict;";var T={baseVals:{gammaadj:1.25,wave_g:.5,mv_x:12,warpscale:1,brighten:0,mv_y:9,wave_scale:1,echo_alpha:0,additivewave:0,sx:1,sy:1,warp:.01,red_blue:0,wave_mode:0,wave_brighten:0,wrap:0,zoomexp:1,fshader:0,wave_r:.5,echo_zoom:1,wave_smoothing:.75,warpanimspeed:1,wave_dots:0,wave_x:.5,wave_y:.5,zoom:1,solarize:0,modwavealphabyvolume:0,dx:0,cx:.5,dy:0,darken_center:0,cy:.5,invert:0,bmotionvectorson:0,rot:0,modwavealphaend:.95,wave_mystery:-.2,decay:.9,wave_a:1,wave_b:.5,rating:5,modwavealphastart:.75,darken:0,echo_orient:0,ib_r:.5,ib_g:.5,ib_b:.5,ib_a:0,ib_size:0,ob_r:.5,ob_g:.5,ob_b:.5,ob_a:0,ob_size:0,mv_dx:0,mv_dy:0,mv_a:0,mv_r:.5,mv_g:.5,mv_b:.5,mv_l:0},init_eqs:function(){var v={};return v},frame_eqs:function(v){return v.rkeys=["warp"],v.zoom=1.01+.02*v.treb_att,v.warp=.15+.25*v.bass_att,v},pixel_eqs:function(v){return v.warp=v.warp+v.rad*.15,v},waves:[{baseVals:{a:1,enabled:0,b:1,g:1,scaling:1,samples:512,additive:0,usedots:0,spectrum:0,r:1,smoothing:.5,thick:0,sep:0},init_eqs:function(v){return v.rkeys=[],v},frame_eqs:function(v){return v},point_eqs:""},{baseVals:{a:1,enabled:0,b:1,g:1,scaling:1,samples:512,additive:0,usedots:0,spectrum:0,r:1,smoothing:.5,thick:0,sep:0},init_eqs:function(v){return v.rkeys=[],v},frame_eqs:function(v){return v},point_eqs:""},{baseVals:{a:1,enabled:0,b:1,g:1,scaling:1,samples:512,additive:0,usedots:0,spectrum:0,r:1,smoothing:.5,thick:0,sep:0},init_eqs:function(v){return v.rkeys=[],v},frame_eqs:function(v){return v},point_eqs:""},{baseVals:{a:1,enabled:0,b:1,g:1,scaling:1,samples:512,additive:0,usedots:0,spectrum:0,r:1,smoothing:.5,thick:0,sep:0},init_eqs:function(v){return v.rkeys=[],v},frame_eqs:function(v){return v},point_eqs:""}],shapes:[{baseVals:{r2:0,a:1,enabled:0,b:0,tex_ang:0,thickoutline:0,g:0,textured:0,g2:1,tex_zoom:1,additive:0,border_a:.1,border_b:1,b2:0,a2:0,r:1,border_g:1,rad:.1,x:.5,y:.5,ang:0,sides:4,border_r:1},init_eqs:function(v){return v.rkeys=[],v},frame_eqs:function(v){return v}},{baseVals:{r2:0,a:1,enabled:0,b:0,tex_ang:0,thickoutline:0,g:0,textured:0,g2:1,tex_zoom:1,additive:0,border_a:.1,border_b:1,b2:0,a2:0,r:1,border_g:1,rad:.1,x:.5,y:.5,ang:0,sides:4,border_r:1},init_eqs:function(v){return v.rkeys=[],v},frame_eqs:function(v){return v}},{baseVals:{r2:0,a:1,enabled:0,b:0,tex_ang:0,thickoutline:0,g:0,textured:0,g2:1,tex_zoom:1,additive:0,border_a:.1,border_b:1,b2:0,a2:0,r:1,border_g:1,rad:.1,x:.5,y:.5,ang:0,sides:4,border_r:1},init_eqs:function(v){return v.rkeys=[],v},frame_eqs:function(v){return v}},{baseVals:{r2:0,a:1,enabled:0,b:0,tex_ang:0,thickoutline:0,g:0,textured:0,g2:1,tex_zoom:1,additive:0,border_a:.1,border_b:1,b2:0,a2:0,r:1,border_g:1,rad:.1,x:.5,y:.5,ang:0,sides:4,border_r:1},init_eqs:function(v){return v.rkeys=[],v},frame_eqs:function(v){return v}}],warp:`shader_body {
ret = texture2D(sampler_main, uv).rgb;
ret -= 0.004;
}
`,comp:`shader_body {
ret = texture2D(sampler_main, uv).rgb;
ret *= hue_shader;
}
`};return T}).apply(w,y),P!==void 0&&(t.exports=P)}),"./src/equations/presetEquationRunner.js":(function(t,w,f){"use strict";f.r(w),f.d(w,"default",function(){return v});var y=f("./src/utils.js");function P(h,i){if(!(h instanceof i))throw new TypeError("Cannot call a class as a function")}function T(h,i){for(var e=0;e<i.length;e++){var r=i[e];r.enumerable=r.enumerable||!1,r.configurable=!0,"value"in r&&(r.writable=!0),Object.defineProperty(h,r.key,r)}}function x(h,i,e){return i&&T(h.prototype,i),e&&T(h,e),h}var v=(function(){function h(i,e,r){P(this,h),this.preset=i,this.texsizeX=r.texsizeX,this.texsizeY=r.texsizeY,this.mesh_width=r.mesh_width,this.mesh_height=r.mesh_height,this.aspectx=r.aspectx,this.aspecty=r.aspecty,this.invAspectx=1/this.aspectx,this.invAspecty=1/this.aspecty,this.qs=y.default.range(1,33).map(function(s){return"q".concat(s)}),this.ts=y.default.range(1,9).map(function(s){return"t".concat(s)}),this.regs=y.default.range(100).map(function(s){return s<10?"reg0".concat(s):"reg".concat(s)}),this.initializeEquations(e)}return x(h,[{key:"initializeEquations",value:function(e){this.runVertEQs=this.preset.pixel_eqs!=="",this.mdVSQInit=null,this.mdVSRegs=null,this.mdVSFrame=null,this.mdVSUserKeys=null,this.mdVSFrameMap=null,this.mdVSShapes=null,this.mdVSUserKeysShapes=null,this.mdVSFrameMapShapes=null,this.mdVSWaves=null,this.mdVSUserKeysWaves=null,this.mdVSFrameMapWaves=null,this.mdVSQAfterFrame=null,this.gmegabuf=new Array(1048576).fill(0);var r={frame:e.frame,time:e.time,fps:e.fps,bass:e.bass,bass_att:e.bass_att,mid:e.mid,mid_att:e.mid_att,treb:e.treb,treb_att:e.treb_att,meshx:this.mesh_width,meshy:this.mesh_height,aspectx:this.invAspectx,aspecty:this.invAspecty,pixelsx:this.texsizeX,pixelsy:this.texsizeY,gmegabuf:this.gmegabuf};this.mdVS=Object.assign({},this.preset.baseVals,r),this.mdVS.megabuf=new Array(1048576).fill(0),this.mdVS.rand_start=new Float32Array([Math.random(),Math.random(),Math.random(),Math.random()]),this.mdVS.rand_preset=new Float32Array([Math.random(),Math.random(),Math.random(),Math.random()]);var s=this.qs.concat(this.regs,Object.keys(this.mdVS)),a=this.preset.init_eqs(y.default.cloneVars(this.mdVS));this.mdVSQInit=y.default.pick(a,this.qs),this.mdVSRegs=y.default.pick(a,this.regs);var u=y.default.pick(a,Object.keys(y.default.omit(a,s)));if(u.megabuf=a.megabuf,u.gmegabuf=a.gmegabuf,this.mdVSFrame=this.preset.frame_eqs(Object.assign({},this.mdVS,this.mdVSQInit,this.mdVSRegs,u)),this.mdVSUserKeys=Object.keys(y.default.omit(this.mdVSFrame,s)),this.mdVSFrameMap=y.default.pick(this.mdVSFrame,this.mdVSUserKeys),this.mdVSQAfterFrame=y.default.pick(this.mdVSFrame,this.qs),this.mdVSRegs=y.default.pick(this.mdVSFrame,this.regs),this.mdVSWaves=[],this.mdVSTWaveInits=[],this.mdVSUserKeysWaves=[],this.mdVSFrameMapWaves=[],this.preset.waves&&this.preset.waves.length>0)for(var o=0;o<this.preset.waves.length;o++){var l=this.preset.waves[o],n=l.baseVals;if(n.enabled!==0){var d=Object.assign({},n,r),E=this.qs.concat(this.ts,this.regs,Object.keys(d));Object.assign(d,this.mdVSQAfterFrame,this.mdVSRegs),d.megabuf=new Array(1048576).fill(0),l.init_eqs&&(d=l.init_eqs(d),this.mdVSRegs=y.default.pick(d,this.regs),Object.assign(d,n)),this.mdVSWaves.push(d),this.mdVSTWaveInits.push(y.default.pick(d,this.ts)),this.mdVSUserKeysWaves.push(Object.keys(y.default.omit(d,E))),this.mdVSFrameMapWaves.push(y.default.pick(d,this.mdVSUserKeysWaves[o]))}else this.mdVSWaves.push({}),this.mdVSTWaveInits.push({}),this.mdVSUserKeysWaves.push([]),this.mdVSFrameMapWaves.push({})}if(this.mdVSShapes=[],this.mdVSTShapeInits=[],this.mdVSUserKeysShapes=[],this.mdVSFrameMapShapes=[],this.preset.shapes&&this.preset.shapes.length>0)for(var p=0;p<this.preset.shapes.length;p++){var _=this.preset.shapes[p],b=_.baseVals;if(b.enabled!==0){var R=Object.assign({},b,r),B=this.qs.concat(this.ts,this.regs,Object.keys(R));Object.assign(R,this.mdVSQAfterFrame,this.mdVSRegs),R.megabuf=new Array(1048576).fill(0),_.init_eqs&&(R=_.init_eqs(R),this.mdVSRegs=y.default.pick(R,this.regs),Object.assign(R,b)),this.mdVSShapes.push(R),this.mdVSTShapeInits.push(y.default.pick(R,this.ts)),this.mdVSUserKeysShapes.push(Object.keys(y.default.omit(R,B))),this.mdVSFrameMapShapes.push(y.default.pick(R,this.mdVSUserKeysShapes[p]))}else this.mdVSShapes.push({}),this.mdVSTShapeInits.push({}),this.mdVSUserKeysShapes.push([]),this.mdVSFrameMapShapes.push({})}}},{key:"updatePreset",value:function(e,r){this.preset=e,this.initializeEquations(r)}},{key:"updateGlobals",value:function(e){this.texsizeX=e.texsizeX,this.texsizeY=e.texsizeY,this.mesh_width=e.mesh_width,this.mesh_height=e.mesh_height,this.aspectx=e.aspectx,this.aspecty=e.aspecty,this.invAspectx=1/this.aspectx,this.invAspecty=1/this.aspecty}},{key:"runFrameEquations",value:function(e){this.mdVSFrame=Object.assign({},this.mdVS,this.mdVSQInit,this.mdVSFrameMap,e),this.mdVSFrame=this.preset.frame_eqs(this.mdVSFrame),this.mdVSFrameMap=y.default.pick(this.mdVSFrame,this.mdVSUserKeys),this.mdVSQAfterFrame=y.default.pick(this.mdVSFrame,this.qs)}}]),h})()}),"./src/image/imageTextures.js":(function(t,w,f){"use strict";f.r(w),f.d(w,"default",function(){return x});function y(v,h){if(!(v instanceof h))throw new TypeError("Cannot call a class as a function")}function P(v,h){for(var i=0;i<h.length;i++){var e=h[i];e.enumerable=e.enumerable||!1,e.configurable=!0,"value"in e&&(e.writable=!0),Object.defineProperty(v,e.key,e)}}function T(v,h,i){return h&&P(v.prototype,h),i&&P(v,i),v}var x=(function(){function v(h){var i=this;y(this,v),this.gl=h,this.anisoExt=this.gl.getExtension("EXT_texture_filter_anisotropic")||this.gl.getExtension("MOZ_EXT_texture_filter_anisotropic")||this.gl.getExtension("WEBKIT_EXT_texture_filter_anisotropic"),this.samplers={},this.clouds2Image=new Image,this.clouds2Image.onload=function(){i.samplers.clouds2=i.gl.createTexture(),i.bindTexture(i.samplers.clouds2,i.clouds2Image,128,128)},this.clouds2Image.src="data:image/jpeg;base64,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",this.emptyImage=new Image,this.emptyImage.onload=function(){i.samplers.empty=i.gl.createTexture(),i.bindTexture(i.samplers.empty,i.emptyImage,1,1)},this.emptyImage.src="data:image/gif;base64,R0lGODlhAQABAIAAAAUEBAAAACwAAAAAAQABAAACAkQBADs="}return T(v,[{key:"bindTexture",value:function(i,e,r,s){if(this.gl.bindTexture(this.gl.TEXTURE_2D,i),this.gl.pixelStorei(this.gl.UNPACK_ALIGNMENT,1),this.gl.texImage2D(this.gl.TEXTURE_2D,0,this.gl.RGBA,r,s,0,this.gl.RGBA,this.gl.UNSIGNED_BYTE,e),this.gl.generateMipmap(this.gl.TEXTURE_2D),this.gl.texParameteri(this.gl.TEXTURE_2D,this.gl.TEXTURE_WRAP_S,this.gl.REPEAT),this.gl.texParameteri(this.gl.TEXTURE_2D,this.gl.TEXTURE_WRAP_T,this.gl.REPEAT),this.gl.texParameteri(this.gl.TEXTURE_2D,this.gl.TEXTURE_MIN_FILTER,this.gl.LINEAR_MIPMAP_LINEAR),this.gl.texParameteri(this.gl.TEXTURE_2D,this.gl.TEXTURE_MAG_FILTER,this.gl.LINEAR),this.anisoExt){var a=this.gl.getParameter(this.anisoExt.MAX_TEXTURE_MAX_ANISOTROPY_EXT);this.gl.texParameterf(this.gl.TEXTURE_2D,this.anisoExt.TEXTURE_MAX_ANISOTROPY_EXT,a)}}},{key:"loadExtraImages",value:function(i){var e=this;Object.keys(i).forEach(function(r){var s=i[r],a=s.data,u=s.width,o=s.height;if(!e.samplers[r]){var l=new Image;l.onload=function(){e.samplers[r]=e.gl.createTexture(),e.bindTexture(e.samplers[r],l,u,o)},l.src=a}})}},{key:"getTexture",value:function(i){var e=this.samplers[i];return e||this.samplers.clouds2}}]),v})()}),"./src/index.js":(function(t,w,f){"use strict";f.r(w),f.d(w,"default",function(){return r});var y=f("./node_modules/ecma-proposal-math-extensions/reference-implementation/index.js"),P=f.n(y),T=f("./src/presetBase.js"),x=f.n(T),v=f("./src/visualizer.js");function h(s,a){if(!(s instanceof a))throw new TypeError("Cannot call a class as a function")}function i(s,a){for(var u=0;u<a.length;u++){var o=a[u];o.enumerable=o.enumerable||!1,o.configurable=!0,"value"in o&&(o.writable=!0),Object.defineProperty(s,o.key,o)}}function e(s,a,u){return a&&i(s.prototype,a),u&&i(s,u),s}var r=(function(){function s(){h(this,s)}return e(s,null,[{key:"createVisualizer",value:function(u,o,l){return new v.default(u,o,l)}}]),s})()}),"./src/noise/noise.js":(function(t,w,f){"use strict";f.r(w),f.d(w,"default",function(){return x});function y(v,h){if(!(v instanceof h))throw new TypeError("Cannot call a class as a function")}function P(v,h){for(var i=0;i<h.length;i++){var e=h[i];e.enumerable=e.enumerable||!1,e.configurable=!0,"value"in e&&(e.writable=!0),Object.defineProperty(v,e.key,e)}}function T(v,h,i){return h&&P(v.prototype,h),i&&P(v,i),v}var x=(function(){function v(h){y(this,v),this.gl=h,this.anisoExt=this.gl.getExtension("EXT_texture_filter_anisotropic")||this.gl.getExtension("MOZ_EXT_texture_filter_anisotropic")||this.gl.getExtension("WEBKIT_EXT_texture_filter_anisotropic"),this.noiseTexLQ=this.gl.createTexture(),this.noiseTexLQLite=this.gl.createTexture(),this.noiseTexMQ=this.gl.createTexture(),this.noiseTexHQ=this.gl.createTexture(),this.noiseTexVolLQ=this.gl.createTexture(),this.noiseTexVolHQ=this.gl.createTexture(),this.nTexArrLQ=v.createNoiseTex(256,1),this.nTexArrLQLite=v.createNoiseTex(32,1),this.nTexArrMQ=v.createNoiseTex(256,4),this.nTexArrHQ=v.createNoiseTex(256,8),this.nTexArrVolLQ=v.createNoiseVolTex(32,1),this.nTexArrVolHQ=v.createNoiseVolTex(32,4),this.bindTexture(this.noiseTexLQ,this.nTexArrLQ,256,256),this.bindTexture(this.noiseTexLQLite,this.nTexArrLQLite,32,32),this.bindTexture(this.noiseTexMQ,this.nTexArrMQ,256,256),this.bindTexture(this.noiseTexHQ,this.nTexArrHQ,256,256),this.bindTexture3D(this.noiseTexVolLQ,this.nTexArrVolLQ,32,32,32),this.bindTexture3D(this.noiseTexVolHQ,this.nTexArrVolHQ,32,32,32),this.noiseTexPointLQ=this.gl.createSampler(),h.samplerParameteri(this.noiseTexPointLQ,h.TEXTURE_MIN_FILTER,h.NEAREST_MIPMAP_NEAREST),h.samplerParameteri(this.noiseTexPointLQ,h.TEXTURE_MAG_FILTER,h.NEAREST),h.samplerParameteri(this.noiseTexPointLQ,h.TEXTURE_WRAP_S,h.REPEAT),h.samplerParameteri(this.noiseTexPointLQ,h.TEXTURE_WRAP_T,h.REPEAT)}return T(v,[{key:"bindTexture",value:function(i,e,r,s){if(this.gl.bindTexture(this.gl.TEXTURE_2D,i),this.gl.pixelStorei(this.gl.UNPACK_ALIGNMENT,1),this.gl.texImage2D(this.gl.TEXTURE_2D,0,this.gl.RGBA,r,s,0,this.gl.RGBA,this.gl.UNSIGNED_BYTE,e),this.gl.generateMipmap(this.gl.TEXTURE_2D),this.gl.texParameteri(this.gl.TEXTURE_2D,this.gl.TEXTURE_WRAP_S,this.gl.REPEAT),this.gl.texParameteri(this.gl.TEXTURE_2D,this.gl.TEXTURE_WRAP_T,this.gl.REPEAT),this.gl.texParameteri(this.gl.TEXTURE_2D,this.gl.TEXTURE_MIN_FILTER,this.gl.LINEAR_MIPMAP_LINEAR),this.gl.texParameteri(this.gl.TEXTURE_2D,this.gl.TEXTURE_MAG_FILTER,this.gl.LINEAR),this.anisoExt){var a=this.gl.getParameter(this.anisoExt.MAX_TEXTURE_MAX_ANISOTROPY_EXT);this.gl.texParameterf(this.gl.TEXTURE_2D,this.anisoExt.TEXTURE_MAX_ANISOTROPY_EXT,a)}}},{key:"bindTexture3D",value:function(i,e,r,s,a){if(this.gl.bindTexture(this.gl.TEXTURE_3D,i),this.gl.pixelStorei(this.gl.UNPACK_ALIGNMENT,1),this.gl.texImage3D(this.gl.TEXTURE_3D,0,this.gl.RGBA,r,s,a,0,this.gl.RGBA,this.gl.UNSIGNED_BYTE,e),this.gl.generateMipmap(this.gl.TEXTURE_3D),this.gl.texParameteri(this.gl.TEXTURE_3D,this.gl.TEXTURE_WRAP_S,this.gl.REPEAT),this.gl.texParameteri(this.gl.TEXTURE_3D,this.gl.TEXTURE_WRAP_T,this.gl.REPEAT),this.gl.texParameteri(this.gl.TEXTURE_3D,this.gl.TEXTURE_WRAP_R,this.gl.REPEAT),this.gl.texParameteri(this.gl.TEXTURE_3D,this.gl.TEXTURE_MIN_FILTER,this.gl.LINEAR_MIPMAP_LINEAR),this.gl.texParameteri(this.gl.TEXTURE_3D,this.gl.TEXTURE_MAG_FILTER,this.gl.LINEAR),this.anisoExt){var u=this.gl.getParameter(this.anisoExt.MAX_TEXTURE_MAX_ANISOTROPY_EXT);this.gl.texParameterf(this.gl.TEXTURE_3D,this.anisoExt.TEXTURE_MAX_ANISOTROPY_EXT,u)}}}],[{key:"fCubicInterpolate",value:function(i,e,r,s,a){var u=a*a,o=a*u,l=s-r-i+e,n=i-e-l,d=r-i,E=e;return l*o+n*u+d*a+E}},{key:"dwCubicInterpolate",value:function(i,e,r,s,a){for(var u=[],o=0;o<4;o++){var l=v.fCubicInterpolate(i[o]/255,e[o]/255,r[o]/255,s[o]/255,a);l=Math.clamp(l,0,1),u[o]=l*255}return u}},{key:"createNoiseVolTex",value:function(i,e){for(var r=i*i*i,s=new Uint8Array(r*4),a=e>1?216:256,u=a*.5,o=0;o<r;o++)s[o*4+0]=Math.floor(Math.random()*a+u),s[o*4+1]=Math.floor(Math.random()*a+u),s[o*4+2]=Math.floor(Math.random()*a+u),s[o*4+3]=Math.floor(Math.random()*a+u);var l=i*i,n=i;if(e>1){for(var d=0;d<i;d+=e)for(var E=0;E<i;E+=e)for(var p=0;p<i;p++)if(p%e!==0){for(var _=Math.floor(p/e)*e+i,b=d*l+E*n,R=[],B=[],D=[],z=[],q=0;q<4;q++)R[q]=s[b*4+(_-e)%i*4+q],B[q]=s[b*4+_%i*4+q],D[q]=s[b*4+(_+e)%i*4+q],z[q]=s[b*4+(_+e*2)%i*4+q];for(var g=p%e/e,m=v.dwCubicInterpolate(R,B,D,z,g),c=0;c<4;c++){var A=p*4+c;s[d*l*4+E*n*4+A]=m[c]}}for(var U=0;U<i;U+=e)for(var M=0;M<i;M++)for(var C=0;C<i;C++)if(C%e!==0){for(var L=Math.floor(C/e)*e+i,I=U*l,F=[],Q=[],H=[],N=[],W=0;W<4;W++){var G=M*4+I*4+W;F[W]=s[(L-e)%i*n*4+G],Q[W]=s[L%i*n*4+G],H[W]=s[(L+e)%i*n*4+G],N[W]=s[(L+e*2)%i*n*4+G]}for(var it=C%e/e,V=v.dwCubicInterpolate(F,Q,H,N,it),k=0;k<4;k++){var j=M*4+I*4+k;s[C*n*4+j]=V[k]}}for(var X=0;X<i;X++)for(var O=0;O<i;O++)for(var J=0;J<i;J++)if(J%e!==0){for(var rt=O*n,et=Math.floor(J/e)*e+i,K=[],Z=[],nt=[],vt=[],tt=0;tt<4;tt++){var ot=X*4+rt*4+tt;K[tt]=s[(et-e)%i*l*4+ot],Z[tt]=s[et%i*l*4+ot],nt[tt]=s[(et+e)%i*l*4+ot],vt[tt]=s[(et+e*2)%i*l*4+ot]}for(var st=O%e/e,lt=v.dwCubicInterpolate(K,Z,nt,vt,st),at=0;at<4;at++){var Mt=X*4+rt*4+at;s[J*l*4+Mt]=lt[at]}}}return s}},{key:"createNoiseTex",value:function(i,e){for(var r=i*i,s=new Uint8Array(r*4),a=e>1?216:256,u=a*.5,o=0;o<r;o++)s[o*4+0]=Math.floor(Math.random()*a+u),s[o*4+1]=Math.floor(Math.random()*a+u),s[o*4+2]=Math.floor(Math.random()*a+u),s[o*4+3]=Math.floor(Math.random()*a+u);if(e>1){for(var l=0;l<i;l+=e)for(var n=0;n<i;n++)if(n%e!==0){for(var d=Math.floor(n/e)*e+i,E=l*i,p=[],_=[],b=[],R=[],B=0;B<4;B++)p[B]=s[E*4+(d-e)%i*4+B],_[B]=s[E*4+d%i*4+B],b[B]=s[E*4+(d+e)%i*4+B],R[B]=s[E*4+(d+e*2)%i*4+B];for(var D=n%e/e,z=v.dwCubicInterpolate(p,_,b,R,D),q=0;q<4;q++)s[l*i*4+n*4+q]=z[q]}for(var g=0;g<i;g++)for(var m=0;m<i;m++)if(m%e!==0){for(var c=Math.floor(m/e)*e+i,A=[],U=[],M=[],C=[],L=0;L<4;L++)A[L]=s[(c-e)%i*i*4+g*4+L],U[L]=s[c%i*i*4+g*4+L],M[L]=s[(c+e)%i*i*4+g*4+L],C[L]=s[(c+e*2)%i*i*4+g*4+L];for(var I=m%e/e,F=v.dwCubicInterpolate(A,U,M,C,I),Q=0;Q<4;Q++)s[m*i*4+g*4+Q]=F[Q]}}return s}}]),v})()}),"./src/presetBase.js":(function(t,w){var f=1e-5;window.sqr=function(T){return T*T},window.sqrt=function(T){return Math.sqrt(Math.abs(T))},window.log10=function(T){return Math.log(T)*Math.LOG10E},window.sign=function(T){return T>0?1:T<0?-1:0},window.rand=function(T){var x=Math.floor(T);return x<1?Math.random():Math.random()*x},window.randint=function(T){return Math.floor(rand(T))},window.bnot=function(T){return Math.abs(T)<f?1:0};function y(P){return isFinite(P)&&!isNaN(P)}window.pow=function(T,x){var v=Math.pow(T,x);return y(v)?v:0},window.div=function(T,x){return x===0?0:T/x},window.mod=function(T,x){if(x===0)return 0;var v=Math.floor(T)%Math.floor(x);return v},window.bitor=function(T,x){var v=Math.floor(T)|Math.floor(x);return v},window.bitand=function(T,x){var v=Math.floor(T)&Math.floor(x);return v},window.sigmoid=function(T,x){var v=1+Math.exp(-T*x);return Math.abs(v)>f?1/v:0},window.bor=function(T,x){return Math.abs(T)>f||Math.abs(x)>f?1:0},window.band=function(T,x){return Math.abs(T)>f&&Math.abs(x)>f?1:0},window.equal=function(T,x){return Math.abs(T-x)<f?1:0},window.above=function(T,x){return T>x?1:0},window.below=function(T,x){return T<x?1:0},window.ifcond=function(T,x,v){return Math.abs(T)>f?x:v},window.memcpy=function(T,x,v,h){var i=x,e=v,r=h;return e<0&&(r+=e,i-=e,e=0),i<0&&(r+=i,e-=i,i=0),r>0&&T.copyWithin(i,e,r),x}}),"./src/rendering/blendPattern.js":(function(t,w,f){"use strict";f.r(w),f.d(w,"default",function(){return x});function y(v,h){if(!(v instanceof h))throw new TypeError("Cannot call a class as a function")}function P(v,h){for(var i=0;i<h.length;i++){var e=h[i];e.enumerable=e.enumerable||!1,e.configurable=!0,"value"in e&&(e.writable=!0),Object.defineProperty(v,e.key,e)}}function T(v,h,i){return h&&P(v.prototype,h),i&&P(v,i),v}var x=(function(){function v(h){y(this,v),this.mesh_width=h.mesh_width,this.mesh_height=h.mesh_height,this.aspectx=h.aspectx,this.aspecty=h.aspecty,this.vertInfoA=new Float32Array((this.mesh_width+1)*(this.mesh_height+1)),this.vertInfoC=new Float32Array((this.mesh_width+1)*(this.mesh_height+1)),this.createBlendPattern()}return T(v,[{key:"updateGlobals",value:function(i){var e=this.mesh_width,r=this.mesh_height;this.mesh_width=i.mesh_width,this.mesh_height=i.mesh_height,this.aspectx=i.aspectx,this.aspecty=i.aspecty,(this.mesh_width!==e||this.mesh_height!==r)&&(this.vertInfoA=v.resizeMatrixValues(this.vertInfoA,e,r,this.mesh_width,this.mesh_height),this.vertInfoC=v.resizeMatrixValues(this.vertInfoC,e,r,this.mesh_width,this.mesh_height))}},{key:"genPlasma",value:function(i,e,r,s,a){var u=Math.floor((i+e)/2),o=Math.floor((r+s)/2),l=this.vertInfoC[r*(this.mesh_width+1)+i],n=this.vertInfoC[r*(this.mesh_width+1)+e],d=this.vertInfoC[s*(this.mesh_width+1)+i],E=this.vertInfoC[s*(this.mesh_width+1)+e];s-r>=2&&(i===0&&(this.vertInfoC[o*(this.mesh_width+1)+i]=.5*(l+d)+(Math.random()*2-1)*a*this.aspecty),this.vertInfoC[o*(this.mesh_width+1)+e]=.5*(n+E)+(Math.random()*2-1)*a*this.aspecty),e-i>=2&&(r===0&&(this.vertInfoC[r*(this.mesh_width+1)+u]=.5*(l+n)+(Math.random()*2-1)*a*this.aspectx),this.vertInfoC[s*(this.mesh_width+1)+u]=.5*(d+E)+(Math.random()*2-1)*a*this.aspectx),s-r>=2&&e-i>=2&&(l=this.vertInfoC[o*(this.mesh_width+1)+i],n=this.vertInfoC[o*(this.mesh_width+1)+e],d=this.vertInfoC[r*(this.mesh_width+1)+u],E=this.vertInfoC[s*(this.mesh_width+1)+u],this.vertInfoC[o*(this.mesh_width+1)+u]=.25*(d+E+l+n)+(Math.random()*2-1)*a,this.genPlasma(i,u,r,o,a*.5),this.genPlasma(u,e,r,o,a*.5),this.genPlasma(i,u,o,s,a*.5),this.genPlasma(u,e,o,s,a*.5))}},{key:"createBlendPattern",value:function(){var i=1+Math.floor(Math.random()*3);if(i===0)for(var e=0,r=0;r<=this.mesh_height;r++)for(var s=0;s<=this.mesh_width;s++)this.vertInfoA[e]=1,this.vertInfoC[e]=0,e+=1;else if(i===1)for(var a=Math.random()*6.28,u=Math.cos(a),o=Math.sin(a),l=.1+.2*Math.random(),n=1/l,d=0,E=0;E<=this.mesh_height;E++)for(var p=E/this.mesh_height*this.aspecty,_=0;_<=this.mesh_width;_++){var b=_/this.mesh_width*this.aspectx,R=(b-.5)*u+(p-.5)*o+.5;R=(R-.5)/Math.sqrt(2)+.5,this.vertInfoA[d]=n*(1+l),this.vertInfoC[d]=-n+n*R,d+=1}else if(i===2){var B=.12+.13*Math.random(),D=1/B;this.vertInfoC[0]=Math.random(),this.vertInfoC[this.mesh_width]=Math.random(),this.vertInfoC[this.mesh_height*(this.mesh_width+1)]=Math.random(),this.vertInfoC[this.mesh_height*(this.mesh_width+1)+this.mesh_width]=Math.random(),this.genPlasma(0,this.mesh_width,0,this.mesh_height,.25);for(var z=this.vertInfoC[0],q=this.vertInfoC[0],g=0,m=0;m<=this.mesh_height;m++)for(var c=0;c<=this.mesh_width;c++)z>this.vertInfoC[g]&&(z=this.vertInfoC[g]),q<this.vertInfoC[g]&&(q=this.vertInfoC[g]),g+=1;var A=1/(q-z);g=0;for(var U=0;U<=this.mesh_height;U++)for(var M=0;M<=this.mesh_width;M++){var C=(this.vertInfoC[g]-z)*A;this.vertInfoA[g]=D*(1+B),this.vertInfoC[g]=-D+D*C,g+=1}}else if(i===3)for(var L=.02+.14*Math.random()+.34*Math.random(),I=1/L,F=Math.floor(Math.random()*2)*2-1,Q=0,H=0;H<=this.mesh_height;H++)for(var N=(H/this.mesh_height-.5)*this.aspecty,W=0;W<=this.mesh_width;W++){var G=(W/this.mesh_width-.5)*this.aspectx,it=Math.sqrt(G*G+N*N)*1.41421;F===-1&&(it=1-it),this.vertInfoA[Q]=I*(1+L),this.vertInfoC[Q]=-I+I*it,Q+=1}}}],[{key:"resizeMatrixValues",value:function(i,e,r,s,a){for(var u=new Float32Array((s+1)*(a+1)),o=0,l=0;l<a+1;l++)for(var n=0;n<s+1;n++){var d=n/a,E=l/s;d*=e+1,E*=r+1,d=Math.clamp(d,0,e-1),E=Math.clamp(E,0,r-1);var p=Math.floor(d),_=Math.floor(E),b=d-p,R=E-_,B=i[_*(e+1)+p],D=i[_*(e+1)+(p+1)],z=i[(_+1)*(e+1)+p],q=i[(_+1)*(e+1)+(p+1)];u[o]=B*(1-b)*(1-R)+D*b*(1-R)+z*(1-b)*R+q*b*R,o+=1}return u}}]),v})()}),"./src/rendering/motionVectors/motionVectors.js":(function(t,w,f){"use strict";f.r(w),f.d(w,"default",function(){return v});var y=f("./src/rendering/shaders/shaderUtils.js");function P(h,i){if(!(h instanceof i))throw new TypeError("Cannot call a class as a function")}function T(h,i){for(var e=0;e<i.length;e++){var r=i[e];r.enumerable=r.enumerable||!1,r.configurable=!0,"value"in r&&(r.writable=!0),Object.defineProperty(h,r.key,r)}}function x(h,i,e){return i&&T(h.prototype,i),e&&T(h,e),h}var v=(function(){function h(i,e){P(this,h),this.gl=i,this.maxX=64,this.maxY=48,this.positions=new Float32Array(this.maxX*this.maxY*2*3),this.texsizeX=e.texsizeX,this.texsizeY=e.texsizeY,this.mesh_width=e.mesh_width,this.mesh_height=e.mesh_height,this.positionVertexBuf=this.gl.createBuffer(),this.floatPrecision=y.default.getFragmentFloatPrecision(this.gl),this.createShader()}return x(h,[{key:"updateGlobals",value:function(e){this.texsizeX=e.texsizeX,this.texsizeY=e.texsizeY,this.mesh_width=e.mesh_width,this.mesh_height=e.mesh_height}},{key:"createShader",value:function(){this.shaderProgram=this.gl.createProgram();var e=this.gl.createShader(this.gl.VERTEX_SHADER);this.gl.shaderSource(e,`#version 300 es
                                      in vec3 aPos;
                                      void main(void) {
                                        gl_Position = vec4(aPos, 1.0);
                                      }`),this.gl.compileShader(e);var r=this.gl.createShader(this.gl.FRAGMENT_SHADER);this.gl.shaderSource(r,`#version 300 es
                                      precision `.concat(this.floatPrecision,` float;
                                      precision highp int;
                                      precision mediump sampler2D;
                                      out vec4 fragColor;
                                      uniform vec4 u_color;
                                      void main(void) {
                                        fragColor = u_color;
                                      }`)),this.gl.compileShader(r),this.gl.attachShader(this.shaderProgram,e),this.gl.attachShader(this.shaderProgram,r),this.gl.linkProgram(this.shaderProgram),this.aPosLoc=this.gl.getAttribLocation(this.shaderProgram,"aPos"),this.colorLoc=this.gl.getUniformLocation(this.shaderProgram,"u_color")}},{key:"getMotionDir",value:function(e,r,s){var a=Math.floor(s*this.mesh_height),u=s*this.mesh_height-a,o=Math.floor(r*this.mesh_width),l=r*this.mesh_width-o,n=o+1,d=a+1,E=this.mesh_width+1,p,_;return p=e[(a*E+o)*2+0]*(1-l)*(1-u),_=e[(a*E+o)*2+1]*(1-l)*(1-u),p+=e[(a*E+n)*2+0]*l*(1-u),_+=e[(a*E+n)*2+1]*l*(1-u),p+=e[(d*E+o)*2+0]*(1-l)*u,_+=e[(d*E+o)*2+1]*(1-l)*u,p+=e[(d*E+n)*2+0]*l*u,_+=e[(d*E+n)*2+1]*l*u,[p,1-_]}},{key:"generateMotionVectors",value:function(e,r){var s=e.mv_a,a=Math.floor(e.mv_x),u=Math.floor(e.mv_y);if(s>.001&&a>0&&u>0){var o=e.mv_x-a,l=e.mv_y-u;a>this.maxX&&(a=this.maxX,o=0),u>this.maxY&&(u=this.maxY,l=0);var n=e.mv_dx,d=e.mv_dy,E=e.mv_l,p=1/this.texsizeX;this.numVecVerts=0;for(var _=0;_<u;_++){var b=(_+.25)/(u+l+.25-1);if(b-=d,b>1e-4&&b<.9999)for(var R=0;R<a;R++){var B=(R+.25)/(a+o+.25-1);if(B+=n,B>1e-4&&B<.9999){var D=this.getMotionDir(r,B,b),z=D[0],q=D[1],g=z-B,m=q-b;g*=E,m*=E;var c=Math.sqrt(g*g+m*m);c<p&&c>1e-8?(c=p/c,g*=c,m*=c):(g=p,g=p),z=B+g,q=b+m;var A=2*B-1,U=2*b-1,M=2*z-1,C=2*q-1;this.positions[this.numVecVerts*3+0]=A,this.positions[this.numVecVerts*3+1]=U,this.positions[this.numVecVerts*3+2]=0,this.positions[(this.numVecVerts+1)*3+0]=M,this.positions[(this.numVecVerts+1)*3+1]=C,this.positions[(this.numVecVerts+1)*3+2]=0,this.numVecVerts+=2}}}if(this.numVecVerts>0)return this.color=[e.mv_r,e.mv_g,e.mv_b,s],!0}return!1}},{key:"drawMotionVectors",value:function(e,r){this.generateMotionVectors(e,r)&&(this.gl.useProgram(this.shaderProgram),this.gl.bindBuffer(this.gl.ARRAY_BUFFER,this.positionVertexBuf),this.gl.bufferData(this.gl.ARRAY_BUFFER,this.positions,this.gl.STATIC_DRAW),this.gl.vertexAttribPointer(this.aPosLoc,3,this.gl.FLOAT,!1,0,0),this.gl.enableVertexAttribArray(this.aPosLoc),this.gl.uniform4fv(this.colorLoc,this.color),this.gl.lineWidth(1),this.gl.blendFunc(this.gl.SRC_ALPHA,this.gl.ONE_MINUS_SRC_ALPHA),this.gl.drawArrays(this.gl.LINES,0,this.numVecVerts))}}]),h})()}),"./src/rendering/renderer.js":(function(t,w,f){"use strict";f.r(w),f.d(w,"default",function(){return z});var y=f("./src/audio/audioLevels.js"),P=f("./src/blankPreset.js"),T=f.n(P),x=f("./src/equations/presetEquationRunner.js"),v=f("./src/rendering/waves/basicWaveform.js"),h=f("./src/rendering/waves/customWaveform.js"),i=f("./src/rendering/shapes/customShape.js"),e=f("./src/rendering/sprites/border.js"),r=f("./src/rendering/sprites/darkenCenter.js"),s=f("./src/rendering/motionVectors/motionVectors.js"),a=f("./src/rendering/shaders/warp.js"),u=f("./src/rendering/shaders/comp.js"),o=f("./src/rendering/shaders/output.js"),l=f("./src/rendering/shaders/resample.js"),n=f("./src/rendering/shaders/blur/blur.js"),d=f("./src/noise/noise.js"),E=f("./src/image/imageTextures.js"),p=f("./src/rendering/text/titleText.js"),_=f("./src/rendering/blendPattern.js"),b=f("./src/utils.js");function R(q,g){if(!(q instanceof g))throw new TypeError("Cannot call a class as a function")}function B(q,g){for(var m=0;m<g.length;m++){var c=g[m];c.enumerable=c.enumerable||!1,c.configurable=!0,"value"in c&&(c.writable=!0),Object.defineProperty(q,c.key,c)}}function D(q,g,m){return g&&B(q.prototype,g),m&&B(q,m),q}var z=(function(){function q(g,m,c){R(this,q),this.gl=g,this.audio=m,this.frameNum=0,this.fps=30,this.time=0,this.presetTime=0,this.lastTime=performance.now(),this.timeHist=[0],this.timeHistMax=120,this.blending=!1,this.blendStartTime=0,this.blendProgress=0,this.blendDuration=0,this.width=c.width||1200,this.height=c.height||900,this.mesh_width=c.meshWidth||48,this.mesh_height=c.meshHeight||36,this.pixelRatio=c.pixelRatio||window.devicePixelRatio||1,this.textureRatio=c.textureRatio||1,this.outputFXAA=c.outputFXAA||!1,this.texsizeX=this.width*this.pixelRatio*this.textureRatio,this.texsizeY=this.height*this.pixelRatio*this.textureRatio,this.aspectx=this.texsizeY>this.texsizeX?this.texsizeX/this.texsizeY:1,this.aspecty=this.texsizeX>this.texsizeY?this.texsizeY/this.texsizeX:1,this.invAspectx=1/this.aspectx,this.invAspecty=1/this.aspecty,this.qs=b.default.range(1,33).map(function(M){return"q".concat(M)}),this.ts=b.default.range(1,9).map(function(M){return"t".concat(M)}),this.regs=b.default.range(0,100).map(function(M){return M<10?"reg0".concat(M):"reg".concat(M)}),this.blurRatios=[[.5,.25],[.125,.125],[.0625,.0625]],this.audioLevels=new y.default(this.audio),this.prevFrameBuffer=this.gl.createFramebuffer(),this.targetFrameBuffer=this.gl.createFramebuffer(),this.prevTexture=this.gl.createTexture(),this.targetTexture=this.gl.createTexture(),this.compFrameBuffer=this.gl.createFramebuffer(),this.compTexture=this.gl.createTexture(),this.anisoExt=this.gl.getExtension("EXT_texture_filter_anisotropic")||this.gl.getExtension("MOZ_EXT_texture_filter_anisotropic")||this.gl.getExtension("WEBKIT_EXT_texture_filter_anisotropic"),this.bindFrameBufferTexture(this.prevFrameBuffer,this.prevTexture),this.bindFrameBufferTexture(this.targetFrameBuffer,this.targetTexture),this.bindFrameBufferTexture(this.compFrameBuffer,this.compTexture);var A={pixelRatio:this.pixelRatio,textureRatio:this.textureRatio,texsizeX:this.texsizeX,texsizeY:this.texsizeY,mesh_width:this.mesh_width,mesh_height:this.mesh_height,aspectx:this.aspectx,aspecty:this.aspecty};this.noise=new d.default(g),this.image=new E.default(g),this.warpShader=new a.default(g,this.noise,this.image,A),this.compShader=new u.default(g,this.noise,this.image,A),this.outputShader=new o.default(g,A),this.prevWarpShader=new a.default(g,this.noise,this.image,A),this.prevCompShader=new u.default(g,this.noise,this.image,A),this.numBlurPasses=0,this.blurShader1=new n.default(0,this.blurRatios,g,A),this.blurShader2=new n.default(1,this.blurRatios,g,A),this.blurShader3=new n.default(2,this.blurRatios,g,A),this.blurTexture1=this.blurShader1.blurVerticalTexture,this.blurTexture2=this.blurShader2.blurVerticalTexture,this.blurTexture3=this.blurShader3.blurVerticalTexture,this.basicWaveform=new v.default(g,A),this.customWaveforms=b.default.range(4).map(function(M){return new h.default(M,g,A)}),this.customShapes=b.default.range(4).map(function(M){return new i.default(M,g,A)}),this.prevCustomWaveforms=b.default.range(4).map(function(M){return new h.default(M,g,A)}),this.prevCustomShapes=b.default.range(4).map(function(M){return new i.default(M,g,A)}),this.darkenCenter=new r.default(g,A),this.innerBorder=new e.default(g,A),this.outerBorder=new e.default(g,A),this.motionVectors=new s.default(g,A),this.titleText=new p.default(g,A),this.blendPattern=new _.default(A),this.resampleShader=new l.default(g),this.supertext={startTime:-1},this.warpUVs=new Float32Array((this.mesh_width+1)*(this.mesh_height+1)*2),this.warpColor=new Float32Array((this.mesh_width+1)*(this.mesh_height+1)*4),this.gl.clearColor(0,0,0,1),this.blankPreset=T.a;var U={frame:0,time:0,fps:45,bass:1,bass_att:1,mid:1,mid_att:1,treb:1,treb_att:1};this.preset=T.a,this.prevPreset=this.preset,this.presetEquationRunner=new x.default(this.preset,U,A),this.prevPresetEquationRunner=new x.default(this.prevPreset,U,A),this.regVars=this.presetEquationRunner.mdVSRegs}return D(q,[{key:"loadPreset",value:function(m,c){this.blendPattern.createBlendPattern(),this.blending=!0,this.blendStartTime=this.time,this.blendDuration=c,this.blendProgress=0,this.prevPresetEquationRunner=this.presetEquationRunner,this.prevPreset=this.preset,this.preset=m,this.preset.baseVals.old_wave_mode=this.prevPreset.baseVals.wave_mode,this.presetTime=this.time;var A={frame:this.frameNum,time:this.time,fps:this.fps,bass:this.audioLevels.bass,bass_att:this.audioLevels.bass_att,mid:this.audioLevels.mid,mid_att:this.audioLevels.mid_att,treb:this.audioLevels.treb,treb_att:this.audioLevels.treb_att},U={pixelRatio:this.pixelRatio,textureRatio:this.textureRatio,texsizeX:this.texsizeX,texsizeY:this.texsizeY,mesh_width:this.mesh_width,mesh_height:this.mesh_height,aspectx:this.aspectx,aspecty:this.aspecty};this.presetEquationRunner=new x.default(this.preset,A,U),this.regVars=this.presetEquationRunner.mdVSRegs;var M=this.prevWarpShader;this.prevWarpShader=this.warpShader,this.warpShader=M;var C=this.prevCompShader;this.prevCompShader=this.compShader,this.compShader=C;var L=this.preset.warp.trim(),I=this.preset.comp.trim();this.warpShader.updateShader(L),this.compShader.updateShader(I),L.length===0?this.numBlurPasses=0:this.numBlurPasses=q.getHighestBlur(L),I.length!==0&&(this.numBlurPasses=Math.max(this.numBlurPasses,q.getHighestBlur(I)))}},{key:"loadExtraImages",value:function(m){this.image.loadExtraImages(m)}},{key:"setRendererSize",value:function(m,c,A){var U=this.texsizeX,M=this.texsizeY;if(this.width=m,this.height=c,this.mesh_width=A.meshWidth||this.mesh_width,this.mesh_height=A.meshHeight||this.mesh_height,this.pixelRatio=A.pixelRatio||this.pixelRatio,this.textureRatio=A.textureRatio||this.textureRatio,this.texsizeX=m*this.pixelRatio*this.textureRatio,this.texsizeY=c*this.pixelRatio*this.textureRatio,this.aspectx=this.texsizeY>this.texsizeX?this.texsizeX/this.texsizeY:1,this.aspecty=this.texsizeX>this.texsizeY?this.texsizeY/this.texsizeX:1,this.texsizeX!==U||this.texsizeY!==M){var C=this.gl.createTexture();this.bindFrameBufferTexture(this.targetFrameBuffer,C),this.bindFrambufferAndSetViewport(this.targetFrameBuffer,this.texsizeX,this.texsizeY),this.resampleShader.renderQuadTexture(this.targetTexture),this.targetTexture=C,this.bindFrameBufferTexture(this.prevFrameBuffer,this.prevTexture),this.bindFrameBufferTexture(this.compFrameBuffer,this.compTexture)}this.updateGlobals(),this.frameNum>0&&this.renderToScreen()}},{key:"setInternalMeshSize",value:function(m,c){this.mesh_width=m,this.mesh_height=c,this.updateGlobals()}},{key:"setOutputAA",value:function(m){this.outputFXAA=m}},{key:"updateGlobals",value:function(){var m={pixelRatio:this.pixelRatio,textureRatio:this.textureRatio,texsizeX:this.texsizeX,texsizeY:this.texsizeY,mesh_width:this.mesh_width,mesh_height:this.mesh_height,aspectx:this.aspectx,aspecty:this.aspecty};this.presetEquationRunner.updateGlobals(m),this.prevPresetEquationRunner.updateGlobals(m),this.warpShader.updateGlobals(m),this.prevWarpShader.updateGlobals(m),this.compShader.updateGlobals(m),this.prevCompShader.updateGlobals(m),this.outputShader.updateGlobals(m),this.blurShader1.updateGlobals(m),this.blurShader2.updateGlobals(m),this.blurShader3.updateGlobals(m),this.basicWaveform.updateGlobals(m),this.customWaveforms.forEach(function(c){return c.updateGlobals(m)}),this.customShapes.forEach(function(c){return c.updateGlobals(m)}),this.prevCustomWaveforms.forEach(function(c){return c.updateGlobals(m)}),this.prevCustomShapes.forEach(function(c){return c.updateGlobals(m)}),this.darkenCenter.updateGlobals(m),this.innerBorder.updateGlobals(m),this.outerBorder.updateGlobals(m),this.motionVectors.updateGlobals(m),this.titleText.updateGlobals(m),this.blendPattern.updateGlobals(m),this.warpUVs=new Float32Array((this.mesh_width+1)*(this.mesh_height+1)*2),this.warpColor=new Float32Array((this.mesh_width+1)*(this.mesh_height+1)*4)}},{key:"calcTimeAndFPS",value:function(m){var c;if(m)c=m;else{var A=performance.now();c=(A-this.lastTime)/1e3,(c>1||c<0||this.frame<2)&&(c=1/30),this.lastTime=A}this.time+=1/this.fps,this.blending&&(this.blendProgress=(this.time-this.blendStartTime)/this.blendDuration,this.blendProgress>1&&(this.blending=!1));var U=this.timeHist[this.timeHist.length-1]+c;this.timeHist.push(U),this.timeHist.length>this.timeHistMax&&this.timeHist.shift();var M=this.timeHist.length/(U-this.timeHist[0]);if(Math.abs(M-this.fps)>3&&this.frame>this.timeHistMax)this.fps=M;else{var C=.93;this.fps=C*this.fps+(1-C)*M}}},{key:"runPixelEquations",value:function(m,c,A,U){for(var M=this.mesh_width,C=this.mesh_height,L=M+1,I=C+1,F=this.time*c.warpanimspeed,Q=1/c.warpscale,H=11.68+4*Math.cos(F*1.413+10),N=8.77+3*Math.cos(F*1.113+7),W=10.54+3*Math.cos(F*1.233+3),G=11.49+4*Math.cos(F*.933+5),it=0/this.texsizeX,V=0/this.texsizeY,k=this.aspectx,j=this.aspecty,X=b.default.cloneVars(c),O=0,J=0,rt=0;rt<I;rt++)for(var et=0;et<L;et++){var K=et/M*2-1,Z=rt/C*2-1,nt=Math.sqrt(K*K*k*k+Z*Z*j*j);if(A){var vt=void 0;rt===C/2&&et===M/2?vt=0:vt=b.default.atan2(Z*j,K*k),X.x=K*.5*k+.5,X.y=Z*-.5*j+.5,X.rad=nt,X.ang=vt,X.zoom=c.zoom,X.zoomexp=c.zoomexp,X.rot=c.rot,X.warp=c.warp,X.cx=c.cx,X.cy=c.cy,X.dx=c.dx,X.dy=c.dy,X.sx=c.sx,X.sy=c.sy,X=m.pixel_eqs(X)}var tt=X.warp,ot=X.zoom,st=X.zoomexp,lt=X.cx,at=X.cy,Mt=X.sx,Kt=X.sy,Rt=X.dx,_t=X.dy,mt=X.rot,ct=Math.pow(ot,Math.pow(st,nt*2-1)),$=1/ct,Y=K*.5*k*$+.5,S=-Z*.5*j*$+.5;Y=(Y-lt)/Mt+lt,S=(S-at)/Kt+at,tt!==0&&(Y+=tt*.0035*Math.sin(F*.333+Q*(K*H-Z*G)),S+=tt*.0035*Math.cos(F*.375-Q*(K*W+Z*N)),Y+=tt*.0035*Math.cos(F*.753-Q*(K*N-Z*W)),S+=tt*.0035*Math.sin(F*.825+Q*(K*H+Z*G)));var qt=Y-lt,ft=S-at,At=Math.cos(mt),Ct=Math.sin(mt);if(Y=qt*At-ft*Ct+lt,S=qt*Ct+ft*At+at,Y-=Rt,S-=_t,Y=(Y-.5)/k+.5,S=(S-.5)/j+.5,Y+=it,S+=V,!U)this.warpUVs[O]=Y,this.warpUVs[O+1]=S,this.warpColor[J+0]=1,this.warpColor[J+1]=1,this.warpColor[J+2]=1,this.warpColor[J+3]=1;else{var gt=this.blendPattern.vertInfoA[O/2]*this.blendProgress+this.blendPattern.vertInfoC[O/2];gt=Math.clamp(gt,0,1),this.warpUVs[O]=this.warpUVs[O]*gt+Y*(1-gt),this.warpUVs[O+1]=this.warpUVs[O+1]*gt+S*(1-gt),this.warpColor[J+0]=1,this.warpColor[J+1]=1,this.warpColor[J+2]=1,this.warpColor[J+3]=gt}O+=2,J+=4}this.mdVSVertex=X}},{key:"bindFrambufferAndSetViewport",value:function(m,c,A){this.gl.bindFramebuffer(this.gl.FRAMEBUFFER,m),this.gl.viewport(0,0,c,A)}},{key:"bindFrameBufferTexture",value:function(m,c){if(this.gl.bindTexture(this.gl.TEXTURE_2D,c),this.gl.pixelStorei(this.gl.UNPACK_ALIGNMENT,1),this.gl.texImage2D(this.gl.TEXTURE_2D,0,this.gl.RGBA,this.texsizeX,this.texsizeY,0,this.gl.RGBA,this.gl.UNSIGNED_BYTE,new Uint8Array(this.texsizeX*this.texsizeY*4)),this.gl.generateMipmap(this.gl.TEXTURE_2D),this.gl.texParameteri(this.gl.TEXTURE_2D,this.gl.TEXTURE_WRAP_S,this.gl.CLAMP_TO_EDGE),this.gl.texParameteri(this.gl.TEXTURE_2D,this.gl.TEXTURE_WRAP_T,this.gl.CLAMP_TO_EDGE),this.gl.texParameteri(this.gl.TEXTURE_2D,this.gl.TEXTURE_MIN_FILTER,this.gl.LINEAR_MIPMAP_LINEAR),this.gl.texParameteri(this.gl.TEXTURE_2D,this.gl.TEXTURE_MAG_FILTER,this.gl.LINEAR),this.anisoExt){var A=this.gl.getParameter(this.anisoExt.MAX_TEXTURE_MAX_ANISOTROPY_EXT);this.gl.texParameterf(this.gl.TEXTURE_2D,this.anisoExt.TEXTURE_MAX_ANISOTROPY_EXT,A)}this.gl.bindFramebuffer(this.gl.FRAMEBUFFER,m),this.gl.framebufferTexture2D(this.gl.FRAMEBUFFER,this.gl.COLOR_ATTACHMENT0,this.gl.TEXTURE_2D,c,0)}},{key:"render",value:function(){var m=this,c=arguments.length>0&&arguments[0]!==void 0?arguments[0]:{},A=c.audioLevels,U=c.elapsedTime;this.calcTimeAndFPS(U),this.frameNum+=1,A?this.audio.updateAudio(A.timeByteArray,A.timeByteArrayL,A.timeByteArrayR):this.audio.sampleAudio(),this.audioLevels.updateAudioLevels(this.fps,this.frameNum);var M={frame:this.frameNum,time:this.time,fps:this.fps,bass:this.audioLevels.bass,bass_att:this.audioLevels.bass_att,mid:this.audioLevels.mid,mid_att:this.audioLevels.mid_att,treb:this.audioLevels.treb,treb_att:this.audioLevels.treb_att,meshx:this.mesh_width,meshy:this.mesh_height,aspectx:this.invAspectx,aspecty:this.invAspecty,pixelsx:this.texsizeX,pixelsy:this.texsizeY},C=Object.assign({},M);C.gmegabuf=this.prevPresetEquationRunner.gmegabuf,M.gmegabuf=this.presetEquationRunner.gmegabuf,Object.assign(M,this.regVars),this.presetEquationRunner.runFrameEquations(M);var L=this.presetEquationRunner.mdVSFrame;this.runPixelEquations(this.presetEquationRunner.preset,L,this.presetEquationRunner.runVertEQs,!1),Object.assign(this.regVars,b.default.pick(this.mdVSVertex,this.regs)),Object.assign(M,this.regVars);var I;this.blending?(this.prevPresetEquationRunner.runFrameEquations(C),this.runPixelEquations(this.prevPresetEquationRunner.preset,this.prevPresetEquationRunner.mdVSFrame,this.prevPresetEquationRunner.runVertEQs,!0),I=q.mixFrameEquations(this.blendProgress,L,this.prevPresetEquationRunner.mdVSFrame)):I=L;var F=this.targetTexture;this.targetTexture=this.prevTexture,this.prevTexture=F;var Q=this.targetFrameBuffer;this.targetFrameBuffer=this.prevFrameBuffer,this.prevFrameBuffer=Q,this.gl.bindTexture(this.gl.TEXTURE_2D,this.prevTexture),this.gl.generateMipmap(this.gl.TEXTURE_2D),this.bindFrambufferAndSetViewport(this.targetFrameBuffer,this.texsizeX,this.texsizeY),this.gl.clear(this.gl.COLOR_BUFFER_BIT),this.gl.enable(this.gl.BLEND),this.gl.blendEquation(this.gl.FUNC_ADD),this.gl.blendFunc(this.gl.SRC_ALPHA,this.gl.ONE_MINUS_SRC_ALPHA);var H=q.getBlurValues(I),N=H.blurMins,W=H.blurMaxs;this.blending?(this.prevWarpShader.renderQuadTexture(!1,this.prevTexture,this.blurTexture1,this.blurTexture2,this.blurTexture3,N,W,this.prevPresetEquationRunner.mdVSFrame,this.warpUVs,this.warpColor),this.warpShader.renderQuadTexture(!0,this.prevTexture,this.blurTexture1,this.blurTexture2,this.blurTexture3,N,W,I,this.warpUVs,this.warpColor)):this.warpShader.renderQuadTexture(!1,this.prevTexture,this.blurTexture1,this.blurTexture2,this.blurTexture3,N,W,L,this.warpUVs,this.warpColor),this.numBlurPasses>0&&(this.blurShader1.renderBlurTexture(this.targetTexture,L,N,W),this.numBlurPasses>1&&(this.blurShader2.renderBlurTexture(this.blurTexture1,L,N,W),this.numBlurPasses>2&&this.blurShader3.renderBlurTexture(this.blurTexture2,L,N,W)),this.bindFrambufferAndSetViewport(this.targetFrameBuffer,this.texsizeX,this.texsizeY)),this.motionVectors.drawMotionVectors(I,this.warpUVs),this.preset.shapes&&this.preset.shapes.length>0&&this.customShapes.forEach(function(k,j){k.drawCustomShape(m.blending?m.blendProgress:1,M,m.presetEquationRunner,m.preset.shapes[j],m.prevTexture)}),this.preset.waves&&this.preset.waves.length>0&&this.customWaveforms.forEach(function(k,j){k.drawCustomWaveform(m.blending?m.blendProgress:1,m.audio.timeArrayL,m.audio.timeArrayR,m.audio.freqArrayL,m.audio.freqArrayR,M,m.presetEquationRunner,m.preset.waves[j])}),this.blending&&(this.prevPreset.shapes&&this.prevPreset.shapes.length>0&&this.prevCustomShapes.forEach(function(k,j){k.drawCustomShape(1-m.blendProgress,C,m.prevPresetEquationRunner,m.prevPreset.shapes[j],m.prevTexture)}),this.prevPreset.waves&&this.prevPreset.waves.length>0&&this.prevCustomWaveforms.forEach(function(k,j){k.drawCustomWaveform(1-m.blendProgress,m.audio.timeArrayL,m.audio.timeArrayR,m.audio.freqArrayL,m.audio.freqArrayR,C,m.prevPresetEquationRunner,m.prevPreset.waves[j])})),this.basicWaveform.drawBasicWaveform(this.blending,this.blendProgress,this.audio.timeArrayL,this.audio.timeArrayR,I),this.darkenCenter.drawDarkenCenter(I);var G=[I.ob_r,I.ob_g,I.ob_b,I.ob_a];this.outerBorder.drawBorder(G,I.ob_size,0);var it=[I.ib_r,I.ib_g,I.ib_b,I.ib_a];if(this.innerBorder.drawBorder(it,I.ib_size,I.ob_size),this.supertext.startTime>=0){var V=(this.time-this.supertext.startTime)/this.supertext.duration;V>=1&&this.titleText.renderTitle(V,!0,M)}this.globalVars=M,this.mdVSFrame=L,this.mdVSFrameMixed=I,this.renderToScreen()}},{key:"renderToScreen",value:function(){this.outputFXAA?this.bindFrambufferAndSetViewport(this.compFrameBuffer,this.texsizeX,this.texsizeY):this.bindFrambufferAndSetViewport(null,this.width,this.height),this.gl.clear(this.gl.COLOR_BUFFER_BIT),this.gl.enable(this.gl.BLEND),this.gl.blendEquation(this.gl.FUNC_ADD),this.gl.blendFunc(this.gl.SRC_ALPHA,this.gl.ONE_MINUS_SRC_ALPHA);var m=q.getBlurValues(this.mdVSFrameMixed),c=m.blurMins,A=m.blurMaxs;if(this.blending?(this.prevCompShader.renderQuadTexture(!1,this.targetTexture,this.blurTexture1,this.blurTexture2,this.blurTexture3,c,A,this.prevPresetEquationRunner.mdVSFrame,this.warpColor),this.compShader.renderQuadTexture(!0,this.targetTexture,this.blurTexture1,this.blurTexture2,this.blurTexture3,c,A,this.mdVSFrameMixed,this.warpColor)):this.compShader.renderQuadTexture(!1,this.targetTexture,this.blurTexture1,this.blurTexture2,this.blurTexture3,c,A,this.mdVSFrame,this.warpColor),this.supertext.startTime>=0){var U=(this.time-this.supertext.startTime)/this.supertext.duration;this.titleText.renderTitle(U,!1,this.globalVars),U>=1&&(this.supertext.startTime=-1)}this.outputFXAA&&(this.gl.bindTexture(this.gl.TEXTURE_2D,this.compTexture),this.gl.generateMipmap(this.gl.TEXTURE_2D),this.bindFrambufferAndSetViewport(null,this.width,this.height),this.outputShader.renderQuadTexture(this.compTexture))}},{key:"launchSongTitleAnim",value:function(m){this.supertext={startTime:this.time,duration:1.7},this.titleText.generateTitleTexture(m)}},{key:"toDataURL",value:function(){var m=this,c=new Uint8Array(this.texsizeX*this.texsizeY*4),A=this.gl.createFramebuffer(),U=this.gl.createTexture();this.bindFrameBufferTexture(A,U);var M=q.getBlurValues(this.mdVSFrameMixed),C=M.blurMins,L=M.blurMaxs;this.compShader.renderQuadTexture(!1,this.targetTexture,this.blurTexture1,this.blurTexture2,this.blurTexture3,C,L,this.mdVSFrame,this.warpColor),this.gl.readPixels(0,0,this.texsizeX,this.texsizeY,this.gl.RGBA,this.gl.UNSIGNED_BYTE,c),Array.from({length:this.texsizeY},function(H,N){return c.slice(N*m.texsizeX*4,(N+1)*m.texsizeX*4)}).forEach(function(H,N){return c.set(H,(m.texsizeY-N-1)*m.texsizeX*4)});var I=document.createElement("canvas");I.width=this.texsizeX,I.height=this.texsizeY;var F=I.getContext("2d"),Q=F.createImageData(this.texsizeX,this.texsizeY);return Q.data.set(c),F.putImageData(Q,0,0),this.gl.deleteTexture(U),this.gl.deleteFramebuffer(A),I.toDataURL()}},{key:"warpBufferToDataURL",value:function(){var m=new Uint8Array(this.texsizeX*this.texsizeY*4);this.gl.bindFramebuffer(this.gl.FRAMEBUFFER,this.targetFrameBuffer),this.gl.readPixels(0,0,this.texsizeX,this.texsizeY,this.gl.RGBA,this.gl.UNSIGNED_BYTE,m);var c=document.createElement("canvas");c.width=this.texsizeX,c.height=this.texsizeY;var A=c.getContext("2d"),U=A.createImageData(this.texsizeX,this.texsizeY);return U.data.set(m),A.putImageData(U,0,0),c.toDataURL()}}],[{key:"getHighestBlur",value:function(m){return/sampler_blur3/.test(m)?3:/sampler_blur2/.test(m)?2:/sampler_blur1/.test(m)?1:0}},{key:"mixFrameEquations",value:function(m,c,A){var U=.5-.5*Math.cos(m*Math.PI),M=1-U,C=.5,L=b.default.cloneVars(c);return L.decay=U*c.decay+M*A.decay,L.wave_a=U*c.wave_a+M*A.wave_a,L.wave_r=U*c.wave_r+M*A.wave_r,L.wave_g=U*c.wave_g+M*A.wave_g,L.wave_b=U*c.wave_b+M*A.wave_b,L.wave_x=U*c.wave_x+M*A.wave_x,L.wave_y=U*c.wave_y+M*A.wave_y,L.wave_mystery=U*c.wave_mystery+M*A.wave_mystery,L.ob_size=U*c.ob_size+M*A.ob_size,L.ob_r=U*c.ob_r+M*A.ob_r,L.ob_g=U*c.ob_g+M*A.ob_g,L.ob_b=U*c.ob_b+M*A.ob_b,L.ob_a=U*c.ob_a+M*A.ob_a,L.ib_size=U*c.ib_size+M*A.ib_size,L.ib_r=U*c.ib_r+M*A.ib_r,L.ib_g=U*c.ib_g+M*A.ib_g,L.ib_b=U*c.ib_b+M*A.ib_b,L.ib_a=U*c.ib_a+M*A.ib_a,L.mv_x=U*c.mv_x+M*A.mv_x,L.mv_y=U*c.mv_y+M*A.mv_y,L.mv_dx=U*c.mv_dx+M*A.mv_dx,L.mv_dy=U*c.mv_dy+M*A.mv_dy,L.mv_l=U*c.mv_l+M*A.mv_l,L.mv_r=U*c.mv_r+M*A.mv_r,L.mv_g=U*c.mv_g+M*A.mv_g,L.mv_b=U*c.mv_b+M*A.mv_b,L.mv_a=U*c.mv_a+M*A.mv_a,L.echo_zoom=U*c.echo_zoom+M*A.echo_zoom,L.echo_alpha=U*c.echo_alpha+M*A.echo_alpha,L.echo_orient=U*c.echo_orient+M*A.echo_orient,L.wave_dots=U<C?A.wave_dots:c.wave_dots,L.wave_thick=U<C?A.wave_thick:c.wave_thick,L.additivewave=U<C?A.additivewave:c.additivewave,L.wave_brighten=U<C?A.wave_brighten:c.wave_brighten,L.darken_center=U<C?A.darken_center:c.darken_center,L.gammaadj=U<C?A.gammaadj:c.gammaadj,L.wrap=U<C?A.wrap:c.wrap,L.invert=U<C?A.invert:c.invert,L.brighten=U<C?A.brighten:c.brighten,L.darken=U<C?A.darken:c.darken,L.solarize=U<C?A.brighten:c.solarize,L.b1n=U*c.b1n+M*A.b1n,L.b2n=U*c.b2n+M*A.b2n,L.b3n=U*c.b3n+M*A.b3n,L.b1x=U*c.b1x+M*A.b1x,L.b2x=U*c.b2x+M*A.b2x,L.b3x=U*c.b3x+M*A.b3x,L.b1ed=U*c.b1ed+M*A.b1ed,L}},{key:"getBlurValues",value:function(m){var c=m.b1n,A=m.b2n,U=m.b3n,M=m.b1x,C=m.b2x,L=m.b3x,I=.1;if(M-c<I){var F=(c+M)*.5;c=F-I*.5,M=F-I*.5}if(C=Math.min(M,C),A=Math.max(c,A),C-A<I){var Q=(A+C)*.5;A=Q-I*.5,C=Q-I*.5}if(L=Math.min(C,L),U=Math.max(A,U),L-U<I){var H=(U+L)*.5;U=H-I*.5,L=H-I*.5}return{blurMins:[c,A,U],blurMaxs:[M,C,L]}}}]),q})()}),"./src/rendering/shaders/blur/blur.js":(function(t,w,f){"use strict";f.r(w),f.d(w,"default",function(){return h});var y=f("./src/rendering/shaders/blur/blurVertical.js"),P=f("./src/rendering/shaders/blur/blurHorizontal.js");function T(i,e){if(!(i instanceof e))throw new TypeError("Cannot call a class as a function")}function x(i,e){for(var r=0;r<e.length;r++){var s=e[r];s.enumerable=s.enumerable||!1,s.configurable=!0,"value"in s&&(s.writable=!0),Object.defineProperty(i,s.key,s)}}function v(i,e,r){return e&&x(i.prototype,e),r&&x(i,r),i}var h=(function(){function i(e,r,s){var a=arguments.length>3&&arguments[3]!==void 0?arguments[3]:{};T(this,i),this.blurLevel=e,this.blurRatios=r,this.gl=s,this.texsizeX=a.texsizeX,this.texsizeY=a.texsizeY,this.anisoExt=this.gl.getExtension("EXT_texture_filter_anisotropic")||this.gl.getExtension("MOZ_EXT_texture_filter_anisotropic")||this.gl.getExtension("WEBKIT_EXT_texture_filter_anisotropic"),this.blurHorizontalFrameBuffer=this.gl.createFramebuffer(),this.blurVerticalFrameBuffer=this.gl.createFramebuffer(),this.blurHorizontalTexture=this.gl.createTexture(),this.blurVerticalTexture=this.gl.createTexture(),this.setupFrameBufferTextures(),this.blurHorizontal=new P.default(s,this.blurLevel,a),this.blurVertical=new y.default(s,this.blurLevel,a)}return v(i,[{key:"updateGlobals",value:function(r){this.texsizeX=r.texsizeX,this.texsizeY=r.texsizeY,this.setupFrameBufferTextures()}},{key:"getTextureSize",value:function(r){var s=Math.max(this.texsizeX*r,16);s=Math.floor((s+3)/16)*16;var a=Math.max(this.texsizeY*r,16);return a=Math.floor((a+3)/4)*4,[s,a]}},{key:"setupFrameBufferTextures",value:function(){var r=this.blurLevel>0?this.blurRatios[this.blurLevel-1]:[1,1],s=this.blurRatios[this.blurLevel],a=this.getTextureSize(r[1]),u=this.getTextureSize(s[0]);this.bindFrameBufferTexture(this.blurHorizontalFrameBuffer,this.blurHorizontalTexture,u);var o=u,l=this.getTextureSize(s[1]);this.bindFrameBufferTexture(this.blurVerticalFrameBuffer,this.blurVerticalTexture,l),this.horizontalTexsizes=[a,u],this.verticalTexsizes=[o,l]}},{key:"bindFrambufferAndSetViewport",value:function(r,s){this.gl.bindFramebuffer(this.gl.FRAMEBUFFER,r),this.gl.viewport(0,0,s[0],s[1])}},{key:"bindFrameBufferTexture",value:function(r,s,a){if(this.gl.bindTexture(this.gl.TEXTURE_2D,s),this.gl.pixelStorei(this.gl.UNPACK_ALIGNMENT,1),this.gl.texImage2D(this.gl.TEXTURE_2D,0,this.gl.RGBA,a[0],a[1],0,this.gl.RGBA,this.gl.UNSIGNED_BYTE,new Uint8Array(a[0]*a[1]*4)),this.gl.generateMipmap(this.gl.TEXTURE_2D),this.gl.texParameteri(this.gl.TEXTURE_2D,this.gl.TEXTURE_WRAP_S,this.gl.CLAMP_TO_EDGE),this.gl.texParameteri(this.gl.TEXTURE_2D,this.gl.TEXTURE_WRAP_T,this.gl.CLAMP_TO_EDGE),this.gl.texParameteri(this.gl.TEXTURE_2D,this.gl.TEXTURE_MIN_FILTER,this.gl.LINEAR_MIPMAP_LINEAR),this.gl.texParameteri(this.gl.TEXTURE_2D,this.gl.TEXTURE_MAG_FILTER,this.gl.LINEAR),this.anisoExt){var u=this.gl.getParameter(this.anisoExt.MAX_TEXTURE_MAX_ANISOTROPY_EXT);this.gl.texParameterf(this.gl.TEXTURE_2D,this.anisoExt.TEXTURE_MAX_ANISOTROPY_EXT,u)}this.gl.bindFramebuffer(this.gl.FRAMEBUFFER,r),this.gl.framebufferTexture2D(this.gl.FRAMEBUFFER,this.gl.COLOR_ATTACHMENT0,this.gl.TEXTURE_2D,s,0)}},{key:"renderBlurTexture",value:function(r,s,a,u){this.bindFrambufferAndSetViewport(this.blurHorizontalFrameBuffer,this.horizontalTexsizes[1]),this.blurHorizontal.renderQuadTexture(r,s,a,u,this.horizontalTexsizes[0]),this.gl.bindTexture(this.gl.TEXTURE_2D,this.blurHorizontalTexture),this.gl.generateMipmap(this.gl.TEXTURE_2D),this.bindFrambufferAndSetViewport(this.blurVerticalFrameBuffer,this.verticalTexsizes[1]),this.blurVertical.renderQuadTexture(this.blurHorizontalTexture,s,this.verticalTexsizes[0]),this.gl.bindTexture(this.gl.TEXTURE_2D,this.blurVerticalTexture),this.gl.generateMipmap(this.gl.TEXTURE_2D)}}]),i})()}),"./src/rendering/shaders/blur/blurHorizontal.js":(function(t,w,f){"use strict";f.r(w),f.d(w,"default",function(){return v});var y=f("./src/rendering/shaders/shaderUtils.js");function P(h,i){if(!(h instanceof i))throw new TypeError("Cannot call a class as a function")}function T(h,i){for(var e=0;e<i.length;e++){var r=i[e];r.enumerable=r.enumerable||!1,r.configurable=!0,"value"in r&&(r.writable=!0),Object.defineProperty(h,r.key,r)}}function x(h,i,e){return i&&T(h.prototype,i),e&&T(h,e),h}var v=(function(){function h(i,e){P(this,h),this.gl=i,this.blurLevel=e;var r=[4,3.8,3.5,2.9,1.9,1.2,.7,.3],s=r[0]+r[1],a=r[2]+r[3],u=r[4]+r[5],o=r[6]+r[7],l=0+2*r[1]/s,n=2+2*r[3]/a,d=4+2*r[5]/u,E=6+2*r[7]/o;this.ws=new Float32Array([s,a,u,o]),this.ds=new Float32Array([l,n,d,E]),this.wDiv=.5/(s+a+u+o),this.positions=new Float32Array([-1,-1,1,-1,-1,1,1,1]),this.vertexBuf=this.gl.createBuffer(),this.floatPrecision=y.default.getFragmentFloatPrecision(this.gl),this.createShader()}return x(h,[{key:"createShader",value:function(){this.shaderProgram=this.gl.createProgram();var e=this.gl.createShader(this.gl.VERTEX_SHADER);this.gl.shaderSource(e,`#version 300 es
                                      const vec2 halfmad = vec2(0.5);
                                      in vec2 aPos;
                                      out vec2 uv;
                                      void main(void) {
                                        gl_Position = vec4(aPos, 0.0, 1.0);
                                        uv = aPos * halfmad + halfmad;
                                      }`),this.gl.compileShader(e);var r=this.gl.createShader(this.gl.FRAGMENT_SHADER);this.gl.shaderSource(r,`#version 300 es
       precision `.concat(this.floatPrecision,` float;
       precision highp int;
       precision mediump sampler2D;

       in vec2 uv;
       out vec4 fragColor;
       uniform sampler2D uTexture;
       uniform vec4 texsize;
       uniform float scale;
       uniform float bias;
       uniform vec4 ws;
       uniform vec4 ds;
       uniform float wdiv;

       void main(void) {
         float w1 = ws[0];
         float w2 = ws[1];
         float w3 = ws[2];
         float w4 = ws[3];
         float d1 = ds[0];
         float d2 = ds[1];
         float d3 = ds[2];
         float d4 = ds[3];

         vec2 uv2 = uv.xy;

         vec3 blur =
           ( texture(uTexture, uv2 + vec2( d1 * texsize.z,0.0) ).xyz
           + texture(uTexture, uv2 + vec2(-d1 * texsize.z,0.0) ).xyz) * w1 +
           ( texture(uTexture, uv2 + vec2( d2 * texsize.z,0.0) ).xyz
           + texture(uTexture, uv2 + vec2(-d2 * texsize.z,0.0) ).xyz) * w2 +
           ( texture(uTexture, uv2 + vec2( d3 * texsize.z,0.0) ).xyz
           + texture(uTexture, uv2 + vec2(-d3 * texsize.z,0.0) ).xyz) * w3 +
           ( texture(uTexture, uv2 + vec2( d4 * texsize.z,0.0) ).xyz
           + texture(uTexture, uv2 + vec2(-d4 * texsize.z,0.0) ).xyz) * w4;

         blur.xyz *= wdiv;
         blur.xyz = blur.xyz * scale + bias;

         fragColor = vec4(blur, 1.0);
       }`)),this.gl.compileShader(r),this.gl.attachShader(this.shaderProgram,e),this.gl.attachShader(this.shaderProgram,r),this.gl.linkProgram(this.shaderProgram),this.positionLocation=this.gl.getAttribLocation(this.shaderProgram,"aPos"),this.textureLoc=this.gl.getUniformLocation(this.shaderProgram,"uTexture"),this.texsizeLocation=this.gl.getUniformLocation(this.shaderProgram,"texsize"),this.scaleLoc=this.gl.getUniformLocation(this.shaderProgram,"scale"),this.biasLoc=this.gl.getUniformLocation(this.shaderProgram,"bias"),this.wsLoc=this.gl.getUniformLocation(this.shaderProgram,"ws"),this.dsLocation=this.gl.getUniformLocation(this.shaderProgram,"ds"),this.wdivLoc=this.gl.getUniformLocation(this.shaderProgram,"wdiv")}},{key:"getScaleAndBias",value:function(e,r){var s=[1,1,1],a=[0,0,0],u,o;return s[0]=1/(r[0]-e[0]),a[0]=-e[0]*s[0],u=(e[1]-e[0])/(r[0]-e[0]),o=(r[1]-e[0])/(r[0]-e[0]),s[1]=1/(o-u),a[1]=-u*s[1],u=(e[2]-e[1])/(r[1]-e[1]),o=(r[2]-e[1])/(r[1]-e[1]),s[2]=1/(o-u),a[2]=-u*s[2],{scale:s[this.blurLevel],bias:a[this.blurLevel]}}},{key:"renderQuadTexture",value:function(e,r,s,a,u){this.gl.useProgram(this.shaderProgram),this.gl.bindBuffer(this.gl.ARRAY_BUFFER,this.vertexBuf),this.gl.bufferData(this.gl.ARRAY_BUFFER,this.positions,this.gl.STATIC_DRAW),this.gl.vertexAttribPointer(this.positionLocation,2,this.gl.FLOAT,!1,0,0),this.gl.enableVertexAttribArray(this.positionLocation),this.gl.activeTexture(this.gl.TEXTURE0),this.gl.bindTexture(this.gl.TEXTURE_2D,e),this.gl.uniform1i(this.textureLoc,0);var o=this.getScaleAndBias(s,a),l=o.scale,n=o.bias;this.gl.uniform4fv(this.texsizeLocation,[u[0],u[1],1/u[0],1/u[1]]),this.gl.uniform1f(this.scaleLoc,l),this.gl.uniform1f(this.biasLoc,n),this.gl.uniform4fv(this.wsLoc,this.ws),this.gl.uniform4fv(this.dsLocation,this.ds),this.gl.uniform1f(this.wdivLoc,this.wDiv),this.gl.blendFunc(this.gl.SRC_ALPHA,this.gl.ONE_MINUS_SRC_ALPHA),this.gl.drawArrays(this.gl.TRIANGLE_STRIP,0,4)}}]),h})()}),"./src/rendering/shaders/blur/blurVertical.js":(function(t,w,f){"use strict";f.r(w),f.d(w,"default",function(){return v});var y=f("./src/rendering/shaders/shaderUtils.js");function P(h,i){if(!(h instanceof i))throw new TypeError("Cannot call a class as a function")}function T(h,i){for(var e=0;e<i.length;e++){var r=i[e];r.enumerable=r.enumerable||!1,r.configurable=!0,"value"in r&&(r.writable=!0),Object.defineProperty(h,r.key,r)}}function x(h,i,e){return i&&T(h.prototype,i),e&&T(h,e),h}var v=(function(){function h(i,e){P(this,h),this.gl=i,this.blurLevel=e;var r=[4,3.8,3.5,2.9,1.9,1.2,.7,.3],s=r[0]+r[1]+r[2]+r[3],a=r[4]+r[5]+r[6]+r[7],u=0+2*((r[2]+r[3])/s),o=2+2*((r[6]+r[7])/a);this.wds=new Float32Array([s,a,u,o]),this.wDiv=1/((s+a)*2),this.positions=new Float32Array([-1,-1,1,-1,-1,1,1,1]),this.vertexBuf=this.gl.createBuffer(),this.floatPrecision=y.default.getFragmentFloatPrecision(this.gl),this.createShader()}return x(h,[{key:"createShader",value:function(){this.shaderProgram=this.gl.createProgram();var e=this.gl.createShader(this.gl.VERTEX_SHADER);this.gl.shaderSource(e,`#version 300 es
                                      const vec2 halfmad = vec2(0.5);
                                      in vec2 aPos;
                                      out vec2 uv;
                                      void main(void) {
                                        gl_Position = vec4(aPos, 0.0, 1.0);
                                        uv = aPos * halfmad + halfmad;
                                      }`),this.gl.compileShader(e);var r=this.gl.createShader(this.gl.FRAGMENT_SHADER);this.gl.shaderSource(r,`#version 300 es
       precision `.concat(this.floatPrecision,` float;
       precision highp int;
       precision mediump sampler2D;

       in vec2 uv;
       out vec4 fragColor;
       uniform sampler2D uTexture;
       uniform vec4 texsize;
       uniform float ed1;
       uniform float ed2;
       uniform float ed3;
       uniform vec4 wds;
       uniform float wdiv;

       void main(void) {
         float w1 = wds[0];
         float w2 = wds[1];
         float d1 = wds[2];
         float d2 = wds[3];

         vec2 uv2 = uv.xy;

         vec3 blur =
           ( texture(uTexture, uv2 + vec2(0.0, d1 * texsize.w) ).xyz
           + texture(uTexture, uv2 + vec2(0.0,-d1 * texsize.w) ).xyz) * w1 +
           ( texture(uTexture, uv2 + vec2(0.0, d2 * texsize.w) ).xyz
           + texture(uTexture, uv2 + vec2(0.0,-d2 * texsize.w) ).xyz) * w2;

         blur.xyz *= wdiv;

         float t = min(min(uv.x, uv.y), 1.0 - max(uv.x, uv.y));
         t = sqrt(t);
         t = ed1 + ed2 * clamp(t * ed3, 0.0, 1.0);
         blur.xyz *= t;

         fragColor = vec4(blur, 1.0);
       }`)),this.gl.compileShader(r),this.gl.attachShader(this.shaderProgram,e),this.gl.attachShader(this.shaderProgram,r),this.gl.linkProgram(this.shaderProgram),this.positionLocation=this.gl.getAttribLocation(this.shaderProgram,"aPos"),this.textureLoc=this.gl.getUniformLocation(this.shaderProgram,"uTexture"),this.texsizeLocation=this.gl.getUniformLocation(this.shaderProgram,"texsize"),this.ed1Loc=this.gl.getUniformLocation(this.shaderProgram,"ed1"),this.ed2Loc=this.gl.getUniformLocation(this.shaderProgram,"ed2"),this.ed3Loc=this.gl.getUniformLocation(this.shaderProgram,"ed3"),this.wdsLocation=this.gl.getUniformLocation(this.shaderProgram,"wds"),this.wdivLoc=this.gl.getUniformLocation(this.shaderProgram,"wdiv")}},{key:"renderQuadTexture",value:function(e,r,s){this.gl.useProgram(this.shaderProgram),this.gl.bindBuffer(this.gl.ARRAY_BUFFER,this.vertexBuf),this.gl.bufferData(this.gl.ARRAY_BUFFER,this.positions,this.gl.STATIC_DRAW),this.gl.vertexAttribPointer(this.positionLocation,2,this.gl.FLOAT,!1,0,0),this.gl.enableVertexAttribArray(this.positionLocation),this.gl.activeTexture(this.gl.TEXTURE0),this.gl.bindTexture(this.gl.TEXTURE_2D,e),this.gl.uniform1i(this.textureLoc,0);var a=this.blurLevel===0?r.b1ed:0;this.gl.uniform4fv(this.texsizeLocation,[s[0],s[1],1/s[0],1/s[1]]),this.gl.uniform1f(this.ed1Loc,1-a),this.gl.uniform1f(this.ed2Loc,a),this.gl.uniform1f(this.ed3Loc,5),this.gl.uniform4fv(this.wdsLocation,this.wds),this.gl.uniform1f(this.wdivLoc,this.wDiv),this.gl.blendFunc(this.gl.SRC_ALPHA,this.gl.ONE_MINUS_SRC_ALPHA),this.gl.drawArrays(this.gl.TRIANGLE_STRIP,0,4)}}]),h})()}),"./src/rendering/shaders/comp.js":(function(t,w,f){"use strict";f.r(w),f.d(w,"default",function(){return v});var y=f("./src/rendering/shaders/shaderUtils.js");function P(h,i){if(!(h instanceof i))throw new TypeError("Cannot call a class as a function")}function T(h,i){for(var e=0;e<i.length;e++){var r=i[e];r.enumerable=r.enumerable||!1,r.configurable=!0,"value"in r&&(r.writable=!0),Object.defineProperty(h,r.key,r)}}function x(h,i,e){return i&&T(h.prototype,i),e&&T(h,e),h}var v=(function(){function h(i,e,r){var s=arguments.length>3&&arguments[3]!==void 0?arguments[3]:{};P(this,h),this.gl=i,this.noise=e,this.image=r,this.mesh_width=s.mesh_width,this.mesh_height=s.mesh_height,this.texsizeX=s.texsizeX,this.texsizeY=s.texsizeY,this.aspectx=s.aspectx,this.aspecty=s.aspecty,this.invAspectx=1/this.aspectx,this.invAspecty=1/this.aspecty,this.compWidth=32,this.compHeight=24,this.buildPositions(),this.indexBuf=i.createBuffer(),this.positionVertexBuf=this.gl.createBuffer(),this.compColorVertexBuf=this.gl.createBuffer(),this.floatPrecision=y.default.getFragmentFloatPrecision(this.gl),this.createShader(),this.mainSampler=this.gl.createSampler(),this.mainSamplerFW=this.gl.createSampler(),this.mainSamplerFC=this.gl.createSampler(),this.mainSamplerPW=this.gl.createSampler(),this.mainSamplerPC=this.gl.createSampler(),i.samplerParameteri(this.mainSampler,i.TEXTURE_MIN_FILTER,i.LINEAR_MIPMAP_LINEAR),i.samplerParameteri(this.mainSampler,i.TEXTURE_MAG_FILTER,i.LINEAR),i.samplerParameteri(this.mainSampler,i.TEXTURE_WRAP_S,i.REPEAT),i.samplerParameteri(this.mainSampler,i.TEXTURE_WRAP_T,i.REPEAT),i.samplerParameteri(this.mainSamplerFW,i.TEXTURE_MIN_FILTER,i.LINEAR_MIPMAP_LINEAR),i.samplerParameteri(this.mainSamplerFW,i.TEXTURE_MAG_FILTER,i.LINEAR),i.samplerParameteri(this.mainSamplerFW,i.TEXTURE_WRAP_S,i.REPEAT),i.samplerParameteri(this.mainSamplerFW,i.TEXTURE_WRAP_T,i.REPEAT),i.samplerParameteri(this.mainSamplerFC,i.TEXTURE_MIN_FILTER,i.LINEAR_MIPMAP_LINEAR),i.samplerParameteri(this.mainSamplerFC,i.TEXTURE_MAG_FILTER,i.LINEAR),i.samplerParameteri(this.mainSamplerFC,i.TEXTURE_WRAP_S,i.CLAMP_TO_EDGE),i.samplerParameteri(this.mainSamplerFC,i.TEXTURE_WRAP_T,i.CLAMP_TO_EDGE),i.samplerParameteri(this.mainSamplerPW,i.TEXTURE_MIN_FILTER,i.NEAREST_MIPMAP_NEAREST),i.samplerParameteri(this.mainSamplerPW,i.TEXTURE_MAG_FILTER,i.NEAREST),i.samplerParameteri(this.mainSamplerPW,i.TEXTURE_WRAP_S,i.REPEAT),i.samplerParameteri(this.mainSamplerPW,i.TEXTURE_WRAP_T,i.REPEAT),i.samplerParameteri(this.mainSamplerPC,i.TEXTURE_MIN_FILTER,i.NEAREST_MIPMAP_NEAREST),i.samplerParameteri(this.mainSamplerPC,i.TEXTURE_MAG_FILTER,i.NEAREST),i.samplerParameteri(this.mainSamplerPC,i.TEXTURE_WRAP_S,i.CLAMP_TO_EDGE),i.samplerParameteri(this.mainSamplerPC,i.TEXTURE_WRAP_T,i.CLAMP_TO_EDGE)}return x(h,[{key:"buildPositions",value:function(){for(var e=2,r=2,s=e/2,a=r/2,u=this.compWidth,o=this.compHeight,l=u+1,n=o+1,d=e/u,E=r/o,p=[],_=0;_<n;_++)for(var b=_*E-a,R=0;R<l;R++){var B=R*d-s;p.push(B,-b,0)}for(var D=[],z=0;z<o;z++)for(var q=0;q<u;q++){var g=q+l*z,m=q+l*(z+1),c=q+1+l*(z+1),A=q+1+l*z;D.push(g,m,A),D.push(m,c,A)}this.vertices=new Float32Array(p),this.indices=new Uint16Array(D)}},{key:"updateGlobals",value:function(e){this.mesh_width=e.mesh_width,this.mesh_height=e.mesh_height,this.texsizeX=e.texsizeX,this.texsizeY=e.texsizeY,this.aspectx=e.aspectx,this.aspecty=e.aspecty,this.invAspectx=1/this.aspectx,this.invAspecty=1/this.aspecty,this.buildPositions()}},{key:"createShader",value:function(){var e=arguments.length>0&&arguments[0]!==void 0?arguments[0]:"",r,s;if(e.length===0)r=`float orient_horiz = mod(echo_orientation, 2.0);
                        float orient_x = (orient_horiz != 0.0) ? -1.0 : 1.0;
                        float orient_y = (echo_orientation >= 2.0) ? -1.0 : 1.0;
                        vec2 uv_echo = ((uv - 0.5) *
                                        (1.0 / echo_zoom) *
                                        vec2(orient_x, orient_y)) + 0.5;

                        ret = mix(texture(sampler_main, uv).rgb,
                                  texture(sampler_main, uv_echo).rgb,
                                  echo_alpha);

                        ret *= gammaAdj;

                        if(fShader >= 1.0) {
                          ret *= hue_shader;
                        } else if(fShader > 0.001) {
                          ret *= (1.0 - fShader) + (fShader * hue_shader);
                        }

                        if(brighten != 0) ret = sqrt(ret);
                        if(darken != 0) ret = ret*ret;
                        if(solarize != 0) ret = ret * (1.0 - ret) * 4.0;
                        if(invert != 0) ret = 1.0 - ret;`,s="";else{var a=y.default.getShaderParts(e);s=a[0],r=a[1]}r=r.replace(/texture2D/g,"texture"),r=r.replace(/texture3D/g,"texture"),this.userTextures=y.default.getUserSamplers(s),this.shaderProgram=this.gl.createProgram();var u=this.gl.createShader(this.gl.VERTEX_SHADER);this.gl.shaderSource(u,`#version 300 es
                                      const vec2 halfmad = vec2(0.5);
                                      in vec2 aPos;
                                      in vec4 aCompColor;
                                      out vec2 vUv;
                                      out vec4 vColor;
                                      void main(void) {
                                        gl_Position = vec4(aPos, 0.0, 1.0);
                                        vUv = aPos * halfmad + halfmad;
                                        vColor = aCompColor;
                                      }`),this.gl.compileShader(u);var o=this.gl.createShader(this.gl.FRAGMENT_SHADER);this.gl.shaderSource(o,`#version 300 es
                                      precision `.concat(this.floatPrecision,` float;
                                      precision highp int;
                                      precision mediump sampler2D;
                                      precision mediump sampler3D;

                                      vec3 lum(vec3 v){
                                          return vec3(dot(v, vec3(0.32,0.49,0.29)));
                                      }

                                      in vec2 vUv;
                                      in vec4 vColor;
                                      out vec4 fragColor;
                                      uniform sampler2D sampler_main;
                                      uniform sampler2D sampler_fw_main;
                                      uniform sampler2D sampler_fc_main;
                                      uniform sampler2D sampler_pw_main;
                                      uniform sampler2D sampler_pc_main;
                                      uniform sampler2D sampler_blur1;
                                      uniform sampler2D sampler_blur2;
                                      uniform sampler2D sampler_blur3;
                                      uniform sampler2D sampler_noise_lq;
                                      uniform sampler2D sampler_noise_lq_lite;
                                      uniform sampler2D sampler_noise_mq;
                                      uniform sampler2D sampler_noise_hq;
                                      uniform sampler2D sampler_pw_noise_lq;
                                      uniform sampler3D sampler_noisevol_lq;
                                      uniform sampler3D sampler_noisevol_hq;

                                      uniform float time;
                                      uniform float gammaAdj;
                                      uniform float echo_zoom;
                                      uniform float echo_alpha;
                                      uniform float echo_orientation;
                                      uniform int invert;
                                      uniform int brighten;
                                      uniform int darken;
                                      uniform int solarize;
                                      uniform vec2 resolution;
                                      uniform vec4 aspect;
                                      uniform vec4 texsize;
                                      uniform vec4 texsize_noise_lq;
                                      uniform vec4 texsize_noise_mq;
                                      uniform vec4 texsize_noise_hq;
                                      uniform vec4 texsize_noise_lq_lite;
                                      uniform vec4 texsize_noisevol_lq;
                                      uniform vec4 texsize_noisevol_hq;

                                      uniform float bass;
                                      uniform float mid;
                                      uniform float treb;
                                      uniform float vol;
                                      uniform float bass_att;
                                      uniform float mid_att;
                                      uniform float treb_att;
                                      uniform float vol_att;

                                      uniform float frame;
                                      uniform float fps;

                                      uniform vec4 _qa;
                                      uniform vec4 _qb;
                                      uniform vec4 _qc;
                                      uniform vec4 _qd;
                                      uniform vec4 _qe;
                                      uniform vec4 _qf;
                                      uniform vec4 _qg;
                                      uniform vec4 _qh;

                                      #define q1 _qa.x
                                      #define q2 _qa.y
                                      #define q3 _qa.z
                                      #define q4 _qa.w
                                      #define q5 _qb.x
                                      #define q6 _qb.y
                                      #define q7 _qb.z
                                      #define q8 _qb.w
                                      #define q9 _qc.x
                                      #define q10 _qc.y
                                      #define q11 _qc.z
                                      #define q12 _qc.w
                                      #define q13 _qd.x
                                      #define q14 _qd.y
                                      #define q15 _qd.z
                                      #define q16 _qd.w
                                      #define q17 _qe.x
                                      #define q18 _qe.y
                                      #define q19 _qe.z
                                      #define q20 _qe.w
                                      #define q21 _qf.x
                                      #define q22 _qf.y
                                      #define q23 _qf.z
                                      #define q24 _qf.w
                                      #define q25 _qg.x
                                      #define q26 _qg.y
                                      #define q27 _qg.z
                                      #define q28 _qg.w
                                      #define q29 _qh.x
                                      #define q30 _qh.y
                                      #define q31 _qh.z
                                      #define q32 _qh.w

                                      uniform vec4 slow_roam_cos;
                                      uniform vec4 roam_cos;
                                      uniform vec4 slow_roam_sin;
                                      uniform vec4 roam_sin;

                                      uniform float blur1_min;
                                      uniform float blur1_max;
                                      uniform float blur2_min;
                                      uniform float blur2_max;
                                      uniform float blur3_min;
                                      uniform float blur3_max;

                                      uniform float scale1;
                                      uniform float scale2;
                                      uniform float scale3;
                                      uniform float bias1;
                                      uniform float bias2;
                                      uniform float bias3;

                                      uniform vec4 rand_frame;
                                      uniform vec4 rand_preset;

                                      uniform float fShader;

                                      float PI = `).concat(Math.PI,`;

                                      `).concat(s,`

                                      void main(void) {
                                        vec3 ret;
                                        vec2 uv = vUv;
                                        vec2 uv_orig = vUv;
                                        uv.y = 1.0 - uv.y;
                                        uv_orig.y = 1.0 - uv_orig.y;
                                        float rad = length(uv - 0.5);
                                        float ang = atan(uv.x - 0.5, uv.y - 0.5);
                                        vec3 hue_shader = vColor.rgb;

                                        `).concat(r,`

                                        fragColor = vec4(ret, vColor.a);
                                      }`)),this.gl.compileShader(o),this.gl.attachShader(this.shaderProgram,u),this.gl.attachShader(this.shaderProgram,o),this.gl.linkProgram(this.shaderProgram),this.positionLocation=this.gl.getAttribLocation(this.shaderProgram,"aPos"),this.compColorLocation=this.gl.getAttribLocation(this.shaderProgram,"aCompColor"),this.textureLoc=this.gl.getUniformLocation(this.shaderProgram,"sampler_main"),this.textureFWLoc=this.gl.getUniformLocation(this.shaderProgram,"sampler_fw_main"),this.textureFCLoc=this.gl.getUniformLocation(this.shaderProgram,"sampler_fc_main"),this.texturePWLoc=this.gl.getUniformLocation(this.shaderProgram,"sampler_pw_main"),this.texturePCLoc=this.gl.getUniformLocation(this.shaderProgram,"sampler_pc_main"),this.blurTexture1Loc=this.gl.getUniformLocation(this.shaderProgram,"sampler_blur1"),this.blurTexture2Loc=this.gl.getUniformLocation(this.shaderProgram,"sampler_blur2"),this.blurTexture3Loc=this.gl.getUniformLocation(this.shaderProgram,"sampler_blur3"),this.noiseLQLoc=this.gl.getUniformLocation(this.shaderProgram,"sampler_noise_lq"),this.noiseMQLoc=this.gl.getUniformLocation(this.shaderProgram,"sampler_noise_mq"),this.noiseHQLoc=this.gl.getUniformLocation(this.shaderProgram,"sampler_noise_hq"),this.noiseLQLiteLoc=this.gl.getUniformLocation(this.shaderProgram,"sampler_noise_lq_lite"),this.noisePointLQLoc=this.gl.getUniformLocation(this.shaderProgram,"sampler_pw_noise_lq"),this.noiseVolLQLoc=this.gl.getUniformLocation(this.shaderProgram,"sampler_noisevol_lq"),this.noiseVolHQLoc=this.gl.getUniformLocation(this.shaderProgram,"sampler_noisevol_hq"),this.timeLoc=this.gl.getUniformLocation(this.shaderProgram,"time"),this.gammaAdjLoc=this.gl.getUniformLocation(this.shaderProgram,"gammaAdj"),this.echoZoomLoc=this.gl.getUniformLocation(this.shaderProgram,"echo_zoom"),this.echoAlphaLoc=this.gl.getUniformLocation(this.shaderProgram,"echo_alpha"),this.echoOrientationLoc=this.gl.getUniformLocation(this.shaderProgram,"echo_orientation"),this.invertLoc=this.gl.getUniformLocation(this.shaderProgram,"invert"),this.brightenLoc=this.gl.getUniformLocation(this.shaderProgram,"brighten"),this.darkenLoc=this.gl.getUniformLocation(this.shaderProgram,"darken"),this.solarizeLoc=this.gl.getUniformLocation(this.shaderProgram,"solarize"),this.texsizeLoc=this.gl.getUniformLocation(this.shaderProgram,"texsize"),this.texsizeNoiseLQLoc=this.gl.getUniformLocation(this.shaderProgram,"texsize_noise_lq"),this.texsizeNoiseMQLoc=this.gl.getUniformLocation(this.shaderProgram,"texsize_noise_mq"),this.texsizeNoiseHQLoc=this.gl.getUniformLocation(this.shaderProgram,"texsize_noise_hq"),this.texsizeNoiseLQLiteLoc=this.gl.getUniformLocation(this.shaderProgram,"texsize_noise_lq_lite"),this.texsizeNoiseVolLQLoc=this.gl.getUniformLocation(this.shaderProgram,"texsize_noisevol_lq"),this.texsizeNoiseVolHQLoc=this.gl.getUniformLocation(this.shaderProgram,"texsize_noisevol_hq"),this.resolutionLoc=this.gl.getUniformLocation(this.shaderProgram,"resolution"),this.aspectLoc=this.gl.getUniformLocation(this.shaderProgram,"aspect"),this.bassLoc=this.gl.getUniformLocation(this.shaderProgram,"bass"),this.midLoc=this.gl.getUniformLocation(this.shaderProgram,"mid"),this.trebLoc=this.gl.getUniformLocation(this.shaderProgram,"treb"),this.volLoc=this.gl.getUniformLocation(this.shaderProgram,"vol"),this.bassAttLoc=this.gl.getUniformLocation(this.shaderProgram,"bass_att"),this.midAttLoc=this.gl.getUniformLocation(this.shaderProgram,"mid_att"),this.trebAttLoc=this.gl.getUniformLocation(this.shaderProgram,"treb_att"),this.volAttLoc=this.gl.getUniformLocation(this.shaderProgram,"vol_att"),this.frameLoc=this.gl.getUniformLocation(this.shaderProgram,"frame"),this.fpsLoc=this.gl.getUniformLocation(this.shaderProgram,"fps"),this.blur1MinLoc=this.gl.getUniformLocation(this.shaderProgram,"blur1_min"),this.blur1MaxLoc=this.gl.getUniformLocation(this.shaderProgram,"blur1_max"),this.blur2MinLoc=this.gl.getUniformLocation(this.shaderProgram,"blur2_min"),this.blur2MaxLoc=this.gl.getUniformLocation(this.shaderProgram,"blur2_max"),this.blur3MinLoc=this.gl.getUniformLocation(this.shaderProgram,"blur3_min"),this.blur3MaxLoc=this.gl.getUniformLocation(this.shaderProgram,"blur3_max"),this.scale1Loc=this.gl.getUniformLocation(this.shaderProgram,"scale1"),this.scale2Loc=this.gl.getUniformLocation(this.shaderProgram,"scale2"),this.scale3Loc=this.gl.getUniformLocation(this.shaderProgram,"scale3"),this.bias1Loc=this.gl.getUniformLocation(this.shaderProgram,"bias1"),this.bias2Loc=this.gl.getUniformLocation(this.shaderProgram,"bias2"),this.bias3Loc=this.gl.getUniformLocation(this.shaderProgram,"bias3"),this.randPresetLoc=this.gl.getUniformLocation(this.shaderProgram,"rand_preset"),this.randFrameLoc=this.gl.getUniformLocation(this.shaderProgram,"rand_frame"),this.fShaderLoc=this.gl.getUniformLocation(this.shaderProgram,"fShader"),this.qaLoc=this.gl.getUniformLocation(this.shaderProgram,"_qa"),this.qbLoc=this.gl.getUniformLocation(this.shaderProgram,"_qb"),this.qcLoc=this.gl.getUniformLocation(this.shaderProgram,"_qc"),this.qdLoc=this.gl.getUniformLocation(this.shaderProgram,"_qd"),this.qeLoc=this.gl.getUniformLocation(this.shaderProgram,"_qe"),this.qfLoc=this.gl.getUniformLocation(this.shaderProgram,"_qf"),this.qgLoc=this.gl.getUniformLocation(this.shaderProgram,"_qg"),this.qhLoc=this.gl.getUniformLocation(this.shaderProgram,"_qh"),this.slowRoamCosLoc=this.gl.getUniformLocation(this.shaderProgram,"slow_roam_cos"),this.roamCosLoc=this.gl.getUniformLocation(this.shaderProgram,"roam_cos"),this.slowRoamSinLoc=this.gl.getUniformLocation(this.shaderProgram,"slow_roam_sin"),this.roamSinLoc=this.gl.getUniformLocation(this.shaderProgram,"roam_sin");for(var l=0;l<this.userTextures.length;l++){var n=this.userTextures[l];n.textureLoc=this.gl.getUniformLocation(this.shaderProgram,"sampler_".concat(n.sampler))}}},{key:"updateShader",value:function(e){this.createShader(e)}},{key:"bindBlurVals",value:function(e,r){var s=e[0],a=e[1],u=e[2],o=r[0],l=r[1],n=r[2],d=o-s,E=s,p=l-a,_=a,b=n-u,R=u;this.gl.uniform1f(this.blur1MinLoc,s),this.gl.uniform1f(this.blur1MaxLoc,o),this.gl.uniform1f(this.blur2MinLoc,a),this.gl.uniform1f(this.blur2MaxLoc,l),this.gl.uniform1f(this.blur3MinLoc,u),this.gl.uniform1f(this.blur3MaxLoc,n),this.gl.uniform1f(this.scale1Loc,d),this.gl.uniform1f(this.scale2Loc,p),this.gl.uniform1f(this.scale3Loc,b),this.gl.uniform1f(this.bias1Loc,E),this.gl.uniform1f(this.bias2Loc,_),this.gl.uniform1f(this.bias3Loc,R)}},{key:"generateCompColors",value:function(e,r,s){for(var a=h.generateHueBase(r),u=this.compWidth+1,o=this.compHeight+1,l=new Float32Array(u*o*4),n=0,d=0;d<o;d++)for(var E=0;E<u;E++){for(var p=E/this.compWidth,_=d/this.compHeight,b=[1,1,1],R=0;R<3;R++)b[R]=a[0+R]*p*_+a[3+R]*(1-p)*_+a[6+R]*p*(1-_)+a[9+R]*(1-p)*(1-_);var B=1;if(e){p*=this.mesh_width+1,_*=this.mesh_height+1,p=Math.clamp(p,0,this.mesh_width-1),_=Math.clamp(_,0,this.mesh_height-1);var D=Math.floor(p),z=Math.floor(_),q=p-D,g=_-z,m=s[(z*(this.mesh_width+1)+D)*4+3],c=s[(z*(this.mesh_width+1)+(D+1))*4+3],A=s[((z+1)*(this.mesh_width+1)+D)*4+3],U=s[((z+1)*(this.mesh_width+1)+(D+1))*4+3];B=m*(1-q)*(1-g)+c*q*(1-g)+A*(1-q)*g+U*q*g}l[n+0]=b[0],l[n+1]=b[1],l[n+2]=b[2],l[n+3]=B,n+=4}return l}},{key:"renderQuadTexture",value:function(e,r,s,a,u,o,l,n,d){var E=this.generateCompColors(e,n,d);this.gl.useProgram(this.shaderProgram),this.gl.bindBuffer(this.gl.ELEMENT_ARRAY_BUFFER,this.indexBuf),this.gl.bufferData(this.gl.ELEMENT_ARRAY_BUFFER,this.indices,this.gl.STATIC_DRAW),this.gl.bindBuffer(this.gl.ARRAY_BUFFER,this.positionVertexBuf),this.gl.bufferData(this.gl.ARRAY_BUFFER,this.vertices,this.gl.STATIC_DRAW),this.gl.vertexAttribPointer(this.positionLocation,3,this.gl.FLOAT,!1,0,0),this.gl.enableVertexAttribArray(this.positionLocation),this.gl.bindBuffer(this.gl.ARRAY_BUFFER,this.compColorVertexBuf),this.gl.bufferData(this.gl.ARRAY_BUFFER,E,this.gl.STATIC_DRAW),this.gl.vertexAttribPointer(this.compColorLocation,4,this.gl.FLOAT,!1,0,0),this.gl.enableVertexAttribArray(this.compColorLocation);var p=n.wrap!==0?this.gl.REPEAT:this.gl.CLAMP_TO_EDGE;this.gl.samplerParameteri(this.mainSampler,this.gl.TEXTURE_WRAP_S,p),this.gl.samplerParameteri(this.mainSampler,this.gl.TEXTURE_WRAP_T,p),this.gl.activeTexture(this.gl.TEXTURE0),this.gl.bindTexture(this.gl.TEXTURE_2D,r),this.gl.bindSampler(0,this.mainSampler),this.gl.uniform1i(this.textureLoc,0),this.gl.activeTexture(this.gl.TEXTURE1),this.gl.bindTexture(this.gl.TEXTURE_2D,r),this.gl.bindSampler(1,this.mainSamplerFW),this.gl.uniform1i(this.textureFWLoc,1),this.gl.activeTexture(this.gl.TEXTURE2),this.gl.bindTexture(this.gl.TEXTURE_2D,r),this.gl.bindSampler(2,this.mainSamplerFC),this.gl.uniform1i(this.textureFCLoc,2),this.gl.activeTexture(this.gl.TEXTURE3),this.gl.bindTexture(this.gl.TEXTURE_2D,r),this.gl.bindSampler(3,this.mainSamplerPW),this.gl.uniform1i(this.texturePWLoc,3),this.gl.activeTexture(this.gl.TEXTURE4),this.gl.bindTexture(this.gl.TEXTURE_2D,r),this.gl.bindSampler(4,this.mainSamplerPC),this.gl.uniform1i(this.texturePCLoc,4),this.gl.activeTexture(this.gl.TEXTURE5),this.gl.bindTexture(this.gl.TEXTURE_2D,s),this.gl.uniform1i(this.blurTexture1Loc,5),this.gl.activeTexture(this.gl.TEXTURE6),this.gl.bindTexture(this.gl.TEXTURE_2D,a),this.gl.uniform1i(this.blurTexture2Loc,6),this.gl.activeTexture(this.gl.TEXTURE7),this.gl.bindTexture(this.gl.TEXTURE_2D,u),this.gl.uniform1i(this.blurTexture3Loc,7),this.gl.activeTexture(this.gl.TEXTURE8),this.gl.bindTexture(this.gl.TEXTURE_2D,this.noise.noiseTexLQ),this.gl.uniform1i(this.noiseLQLoc,8),this.gl.activeTexture(this.gl.TEXTURE9),this.gl.bindTexture(this.gl.TEXTURE_2D,this.noise.noiseTexMQ),this.gl.uniform1i(this.noiseMQLoc,9),this.gl.activeTexture(this.gl.TEXTURE10),this.gl.bindTexture(this.gl.TEXTURE_2D,this.noise.noiseTexHQ),this.gl.uniform1i(this.noiseHQLoc,10),this.gl.activeTexture(this.gl.TEXTURE11),this.gl.bindTexture(this.gl.TEXTURE_2D,this.noise.noiseTexLQLite),this.gl.uniform1i(this.noiseLQLiteLoc,11),this.gl.activeTexture(this.gl.TEXTURE12),this.gl.bindTexture(this.gl.TEXTURE_2D,this.noise.noiseTexLQ),this.gl.bindSampler(12,this.noise.noiseTexPointLQ),this.gl.uniform1i(this.noisePointLQLoc,12),this.gl.activeTexture(this.gl.TEXTURE13),this.gl.bindTexture(this.gl.TEXTURE_3D,this.noise.noiseTexVolLQ),this.gl.uniform1i(this.noiseVolLQLoc,13),this.gl.activeTexture(this.gl.TEXTURE14),this.gl.bindTexture(this.gl.TEXTURE_3D,this.noise.noiseTexVolHQ),this.gl.uniform1i(this.noiseVolHQLoc,14);for(var _=0;_<this.userTextures.length;_++){var b=this.userTextures[_];this.gl.activeTexture(this.gl.TEXTURE15+_),this.gl.bindTexture(this.gl.TEXTURE_2D,this.image.getTexture(b.sampler)),this.gl.uniform1i(b.textureLoc,15+_)}this.gl.uniform1f(this.timeLoc,n.time),this.gl.uniform1f(this.gammaAdjLoc,n.gammaadj),this.gl.uniform1f(this.echoZoomLoc,n.echo_zoom),this.gl.uniform1f(this.echoAlphaLoc,n.echo_alpha),this.gl.uniform1f(this.echoOrientationLoc,n.echo_orient),this.gl.uniform1i(this.invertLoc,n.invert),this.gl.uniform1i(this.brightenLoc,n.brighten),this.gl.uniform1i(this.darkenLoc,n.darken),this.gl.uniform1i(this.solarizeLoc,n.solarize),this.gl.uniform2fv(this.resolutionLoc,[this.texsizeX,this.texsizeY]),this.gl.uniform4fv(this.aspectLoc,[this.aspectx,this.aspecty,this.invAspectx,this.invAspecty]),this.gl.uniform4fv(this.texsizeLoc,new Float32Array([this.texsizeX,this.texsizeY,1/this.texsizeX,1/this.texsizeY])),this.gl.uniform4fv(this.texsizeNoiseLQLoc,[256,256,1/256,1/256]),this.gl.uniform4fv(this.texsizeNoiseMQLoc,[256,256,1/256,1/256]),this.gl.uniform4fv(this.texsizeNoiseHQLoc,[256,256,1/256,1/256]),this.gl.uniform4fv(this.texsizeNoiseLQLiteLoc,[32,32,1/32,1/32]),this.gl.uniform4fv(this.texsizeNoiseVolLQLoc,[32,32,1/32,1/32]),this.gl.uniform4fv(this.texsizeNoiseVolHQLoc,[32,32,1/32,1/32]),this.gl.uniform1f(this.bassLoc,n.bass),this.gl.uniform1f(this.midLoc,n.mid),this.gl.uniform1f(this.trebLoc,n.treb),this.gl.uniform1f(this.volLoc,(n.bass+n.mid+n.treb)/3),this.gl.uniform1f(this.bassAttLoc,n.bass_att),this.gl.uniform1f(this.midAttLoc,n.mid_att),this.gl.uniform1f(this.trebAttLoc,n.treb_att),this.gl.uniform1f(this.volAttLoc,(n.bass_att+n.mid_att+n.treb_att)/3),this.gl.uniform1f(this.frameLoc,n.frame),this.gl.uniform1f(this.fpsLoc,n.fps),this.gl.uniform4fv(this.randPresetLoc,n.rand_preset),this.gl.uniform4fv(this.randFrameLoc,new Float32Array([Math.random(),Math.random(),Math.random(),Math.random()])),this.gl.uniform1f(this.fShaderLoc,n.fshader),this.gl.uniform4fv(this.qaLoc,new Float32Array([n.q1||0,n.q2||0,n.q3||0,n.q4||0])),this.gl.uniform4fv(this.qbLoc,new Float32Array([n.q5||0,n.q6||0,n.q7||0,n.q8||0])),this.gl.uniform4fv(this.qcLoc,new Float32Array([n.q9||0,n.q10||0,n.q11||0,n.q12||0])),this.gl.uniform4fv(this.qdLoc,new Float32Array([n.q13||0,n.q14||0,n.q15||0,n.q16||0])),this.gl.uniform4fv(this.qeLoc,new Float32Array([n.q17||0,n.q18||0,n.q19||0,n.q20||0])),this.gl.uniform4fv(this.qfLoc,new Float32Array([n.q21||0,n.q22||0,n.q23||0,n.q24||0])),this.gl.uniform4fv(this.qgLoc,new Float32Array([n.q25||0,n.q26||0,n.q27||0,n.q28||0])),this.gl.uniform4fv(this.qhLoc,new Float32Array([n.q29||0,n.q30||0,n.q31||0,n.q32||0])),this.gl.uniform4fv(this.slowRoamCosLoc,[.5+.5*Math.cos(n.time*.005),.5+.5*Math.cos(n.time*.008),.5+.5*Math.cos(n.time*.013),.5+.5*Math.cos(n.time*.022)]),this.gl.uniform4fv(this.roamCosLoc,[.5+.5*Math.cos(n.time*.3),.5+.5*Math.cos(n.time*1.3),.5+.5*Math.cos(n.time*5),.5+.5*Math.cos(n.time*20)]),this.gl.uniform4fv(this.slowRoamSinLoc,[.5+.5*Math.sin(n.time*.005),.5+.5*Math.sin(n.time*.008),.5+.5*Math.sin(n.time*.013),.5+.5*Math.sin(n.time*.022)]),this.gl.uniform4fv(this.roamSinLoc,[.5+.5*Math.sin(n.time*.3),.5+.5*Math.sin(n.time*1.3),.5+.5*Math.sin(n.time*5),.5+.5*Math.sin(n.time*20)]),this.bindBlurVals(o,l),e?this.gl.blendFunc(this.gl.SRC_ALPHA,this.gl.ONE_MINUS_SRC_ALPHA):this.gl.disable(this.gl.BLEND),this.gl.drawElements(this.gl.TRIANGLES,this.indices.length,this.gl.UNSIGNED_SHORT,0),e||this.gl.enable(this.gl.BLEND)}}],[{key:"generateHueBase",value:function(e){for(var r=new Float32Array([1,1,1,1,1,1,1,1,1,1,1,1]),s=0;s<4;s++){r[s*3+0]=.6+.3*Math.sin(e.time*30*.0143+3+s*21+e.rand_start[3]),r[s*3+1]=.6+.3*Math.sin(e.time*30*.0107+1+s*13+e.rand_start[1]),r[s*3+2]=.6+.3*Math.sin(e.time*30*.0129+6+s*9+e.rand_start[2]);for(var a=Math.max(r[s*3],r[s*3+1],r[s*3+2]),u=0;u<3;u++)r[s*3+u]=r[s*3+u]/a,r[s*3+u]=.5+.5*r[s*3+u]}return r}}]),h})()}),"./src/rendering/shaders/output.js":(function(t,w,f){"use strict";f.r(w),f.d(w,"default",function(){return v});var y=f("./src/rendering/shaders/shaderUtils.js");function P(h,i){if(!(h instanceof i))throw new TypeError("Cannot call a class as a function")}function T(h,i){for(var e=0;e<i.length;e++){var r=i[e];r.enumerable=r.enumerable||!1,r.configurable=!0,"value"in r&&(r.writable=!0),Object.defineProperty(h,r.key,r)}}function x(h,i,e){return i&&T(h.prototype,i),e&&T(h,e),h}var v=(function(){function h(i,e){P(this,h),this.gl=i,this.textureRatio=e.textureRatio,this.texsizeX=e.texsizeX,this.texsizeY=e.texsizeY,this.positions=new Float32Array([-1,-1,1,-1,-1,1,1,1]),this.vertexBuf=this.gl.createBuffer(),this.floatPrecision=y.default.getFragmentFloatPrecision(this.gl),this.useFXAA()?this.createFXAAShader():this.createShader()}return x(h,[{key:"useFXAA",value:function(){return this.textureRatio<=1}},{key:"updateGlobals",value:function(e){this.textureRatio=e.textureRatio,this.texsizeX=e.texsizeX,this.texsizeY=e.texsizeY,this.gl.deleteProgram(this.shaderProgram),this.useFXAA()?this.createFXAAShader():this.createShader()}},{key:"createFXAAShader",value:function(){this.shaderProgram=this.gl.createProgram();var e=this.gl.createShader(this.gl.VERTEX_SHADER);this.gl.shaderSource(e,`#version 300 es
       const vec2 halfmad = vec2(0.5);
       in vec2 aPos;
       out vec2 v_rgbM;
       out vec2 v_rgbNW;
       out vec2 v_rgbNE;
       out vec2 v_rgbSW;
       out vec2 v_rgbSE;
       uniform vec4 texsize;
       void main(void) {
         gl_Position = vec4(aPos, 0.0, 1.0);

         v_rgbM = aPos * halfmad + halfmad;
         v_rgbNW = v_rgbM + (vec2(-1.0, -1.0) * texsize.zx);
         v_rgbNE = v_rgbM + (vec2(1.0, -1.0) * texsize.zx);
         v_rgbSW = v_rgbM + (vec2(-1.0, 1.0) * texsize.zx);
         v_rgbSE = v_rgbM + (vec2(1.0, 1.0) * texsize.zx);
       }`),this.gl.compileShader(e);var r=this.gl.createShader(this.gl.FRAGMENT_SHADER);this.gl.shaderSource(r,`#version 300 es
       precision `.concat(this.floatPrecision,` float;
       precision highp int;
       precision mediump sampler2D;

       in vec2 v_rgbM;
       in vec2 v_rgbNW;
       in vec2 v_rgbNE;
       in vec2 v_rgbSW;
       in vec2 v_rgbSE;
       out vec4 fragColor;
       uniform vec4 texsize;
       uniform sampler2D uTexture;

       #ifndef FXAA_REDUCE_MIN
         #define FXAA_REDUCE_MIN   (1.0/ 128.0)
       #endif
       #ifndef FXAA_REDUCE_MUL
         #define FXAA_REDUCE_MUL   (1.0 / 8.0)
       #endif
       #ifndef FXAA_SPAN_MAX
         #define FXAA_SPAN_MAX     8.0
       #endif

       void main(void) {
         vec4 color;
         vec3 rgbNW = textureLod(uTexture, v_rgbNW, 0.0).xyz;
         vec3 rgbNE = textureLod(uTexture, v_rgbNE, 0.0).xyz;
         vec3 rgbSW = textureLod(uTexture, v_rgbSW, 0.0).xyz;
         vec3 rgbSE = textureLod(uTexture, v_rgbSE, 0.0).xyz;
         vec3 rgbM  = textureLod(uTexture, v_rgbM, 0.0).xyz;
         vec3 luma = vec3(0.299, 0.587, 0.114);
         float lumaNW = dot(rgbNW, luma);
         float lumaNE = dot(rgbNE, luma);
         float lumaSW = dot(rgbSW, luma);
         float lumaSE = dot(rgbSE, luma);
         float lumaM  = dot(rgbM,  luma);
         float lumaMin = min(lumaM, min(min(lumaNW, lumaNE), min(lumaSW, lumaSE)));
         float lumaMax = max(lumaM, max(max(lumaNW, lumaNE), max(lumaSW, lumaSE)));

         mediump vec2 dir;
         dir.x = -((lumaNW + lumaNE) - (lumaSW + lumaSE));
         dir.y =  ((lumaNW + lumaSW) - (lumaNE + lumaSE));

         float dirReduce = max((lumaNW + lumaNE + lumaSW + lumaSE) *
                               (0.25 * FXAA_REDUCE_MUL), FXAA_REDUCE_MIN);

         float rcpDirMin = 1.0 / (min(abs(dir.x), abs(dir.y)) + dirReduce);
         dir = min(vec2(FXAA_SPAN_MAX, FXAA_SPAN_MAX),
                   max(vec2(-FXAA_SPAN_MAX, -FXAA_SPAN_MAX),
                   dir * rcpDirMin)) * texsize.zw;

         vec3 rgbA = 0.5 * (
             textureLod(uTexture, v_rgbM + dir * (1.0 / 3.0 - 0.5), 0.0).xyz +
             textureLod(uTexture, v_rgbM + dir * (2.0 / 3.0 - 0.5), 0.0).xyz);
         vec3 rgbB = rgbA * 0.5 + 0.25 * (
             textureLod(uTexture, v_rgbM + dir * -0.5, 0.0).xyz +
             textureLod(uTexture, v_rgbM + dir * 0.5, 0.0).xyz);

         float lumaB = dot(rgbB, luma);
         if ((lumaB < lumaMin) || (lumaB > lumaMax))
           color = vec4(rgbA, 1.0);
         else
           color = vec4(rgbB, 1.0);

         fragColor = color;
       }`)),this.gl.compileShader(r),this.gl.attachShader(this.shaderProgram,e),this.gl.attachShader(this.shaderProgram,r),this.gl.linkProgram(this.shaderProgram),this.positionLocation=this.gl.getAttribLocation(this.shaderProgram,"aPos"),this.textureLoc=this.gl.getUniformLocation(this.shaderProgram,"uTexture"),this.texsizeLoc=this.gl.getUniformLocation(this.shaderProgram,"texsize")}},{key:"createShader",value:function(){this.shaderProgram=this.gl.createProgram();var e=this.gl.createShader(this.gl.VERTEX_SHADER);this.gl.shaderSource(e,`#version 300 es
       const vec2 halfmad = vec2(0.5);
       in vec2 aPos;
       out vec2 uv;
       void main(void) {
         gl_Position = vec4(aPos, 0.0, 1.0);
         uv = aPos * halfmad + halfmad;
       }`),this.gl.compileShader(e);var r=this.gl.createShader(this.gl.FRAGMENT_SHADER);this.gl.shaderSource(r,`#version 300 es
       precision `.concat(this.floatPrecision,` float;
       precision highp int;
       precision mediump sampler2D;

       in vec2 uv;
       out vec4 fragColor;
       uniform sampler2D uTexture;

       void main(void) {
         fragColor = vec4(texture(uTexture, uv).rgb, 1.0);
       }`)),this.gl.compileShader(r),this.gl.attachShader(this.shaderProgram,e),this.gl.attachShader(this.shaderProgram,r),this.gl.linkProgram(this.shaderProgram),this.positionLocation=this.gl.getAttribLocation(this.shaderProgram,"aPos"),this.textureLoc=this.gl.getUniformLocation(this.shaderProgram,"uTexture")}},{key:"renderQuadTexture",value:function(e){this.gl.useProgram(this.shaderProgram),this.gl.bindBuffer(this.gl.ARRAY_BUFFER,this.vertexBuf),this.gl.bufferData(this.gl.ARRAY_BUFFER,this.positions,this.gl.STATIC_DRAW),this.gl.vertexAttribPointer(this.positionLocation,2,this.gl.FLOAT,!1,0,0),this.gl.enableVertexAttribArray(this.positionLocation),this.gl.activeTexture(this.gl.TEXTURE0),this.gl.bindTexture(this.gl.TEXTURE_2D,e),this.gl.uniform1i(this.textureLoc,0),this.useFXAA()&&this.gl.uniform4fv(this.texsizeLoc,new Float32Array([this.texsizeX,this.texsizeY,1/this.texsizeX,1/this.texsizeY])),this.gl.blendFunc(this.gl.SRC_ALPHA,this.gl.ONE_MINUS_SRC_ALPHA),this.gl.drawArrays(this.gl.TRIANGLE_STRIP,0,4)}}]),h})()}),"./src/rendering/shaders/resample.js":(function(t,w,f){"use strict";f.r(w),f.d(w,"default",function(){return v});var y=f("./src/rendering/shaders/shaderUtils.js");function P(h,i){if(!(h instanceof i))throw new TypeError("Cannot call a class as a function")}function T(h,i){for(var e=0;e<i.length;e++){var r=i[e];r.enumerable=r.enumerable||!1,r.configurable=!0,"value"in r&&(r.writable=!0),Object.defineProperty(h,r.key,r)}}function x(h,i,e){return i&&T(h.prototype,i),e&&T(h,e),h}var v=(function(){function h(i){P(this,h),this.gl=i,this.positions=new Float32Array([-1,-1,1,-1,-1,1,1,1]),this.vertexBuf=this.gl.createBuffer(),this.floatPrecision=y.default.getFragmentFloatPrecision(this.gl),this.createShader()}return x(h,[{key:"createShader",value:function(){this.shaderProgram=this.gl.createProgram();var e=this.gl.createShader(this.gl.VERTEX_SHADER);this.gl.shaderSource(e,`#version 300 es
       const vec2 halfmad = vec2(0.5);
       in vec2 aPos;
       out vec2 uv;
       void main(void) {
         gl_Position = vec4(aPos, 0.0, 1.0);
         uv = aPos * halfmad + halfmad;
       }`),this.gl.compileShader(e);var r=this.gl.createShader(this.gl.FRAGMENT_SHADER);this.gl.shaderSource(r,`#version 300 es
       precision `.concat(this.floatPrecision,` float;
       precision highp int;
       precision mediump sampler2D;

       in vec2 uv;
       out vec4 fragColor;
       uniform sampler2D uTexture;

       void main(void) {
         fragColor = vec4(texture(uTexture, uv).rgb, 1.0);
       }`)),this.gl.compileShader(r),this.gl.attachShader(this.shaderProgram,e),this.gl.attachShader(this.shaderProgram,r),this.gl.linkProgram(this.shaderProgram),this.positionLocation=this.gl.getAttribLocation(this.shaderProgram,"aPos"),this.textureLoc=this.gl.getUniformLocation(this.shaderProgram,"uTexture")}},{key:"renderQuadTexture",value:function(e){this.gl.useProgram(this.shaderProgram),this.gl.bindBuffer(this.gl.ARRAY_BUFFER,this.vertexBuf),this.gl.bufferData(this.gl.ARRAY_BUFFER,this.positions,this.gl.STATIC_DRAW),this.gl.vertexAttribPointer(this.positionLocation,2,this.gl.FLOAT,!1,0,0),this.gl.enableVertexAttribArray(this.positionLocation),this.gl.activeTexture(this.gl.TEXTURE0),this.gl.bindTexture(this.gl.TEXTURE_2D,e),this.gl.generateMipmap(this.gl.TEXTURE_2D),this.gl.uniform1i(this.textureLoc,0),this.gl.blendFunc(this.gl.SRC_ALPHA,this.gl.ONE_MINUS_SRC_ALPHA),this.gl.drawArrays(this.gl.TRIANGLE_STRIP,0,4)}}]),h})()}),"./src/rendering/shaders/shaderUtils.js":(function(t,w,f){"use strict";f.r(w),f.d(w,"default",function(){return h});function y(i,e){if(!(i instanceof e))throw new TypeError("Cannot call a class as a function")}function P(i,e){for(var r=0;r<e.length;r++){var s=e[r];s.enumerable=s.enumerable||!1,s.configurable=!0,"value"in s&&(s.writable=!0),Object.defineProperty(i,s.key,s)}}function T(i,e,r){return e&&P(i.prototype,e),r&&P(i,r),i}var x=/uniform sampler2D sampler_(?:.+?);/g,v=/uniform sampler2D sampler_(.+?);/,h=(function(){function i(){y(this,i)}return T(i,null,[{key:"getShaderParts",value:function(r){var s=r.indexOf("shader_body");if(r&&s>-1){var a=r.substring(0,s),u=r.substring(s),o=u.indexOf("{"),l=u.lastIndexOf("}"),n=u.substring(o+1,l);return[a,n]}return["",r]}},{key:"getFragmentFloatPrecision",value:function(r){return r.getShaderPrecisionFormat(r.FRAGMENT_SHADER,r.HIGH_FLOAT).precision>0?"highp":r.getShaderPrecisionFormat(r.FRAGMENT_SHADER,r.MEDIUM_FLOAT).precision>0?"mediump":"lowp"}},{key:"getUserSamplers",value:function(r){var s=[],a=r.match(x);if(a&&a.length>0)for(var u=0;u<a.length;u++){var o=a[u].match(v);if(o&&o.length>0){var l=o[1];s.push({sampler:l})}}return s}}]),i})()}),"./src/rendering/shaders/warp.js":(function(t,w,f){"use strict";f.r(w),f.d(w,"default",function(){return v});var y=f("./src/rendering/shaders/shaderUtils.js");function P(h,i){if(!(h instanceof i))throw new TypeError("Cannot call a class as a function")}function T(h,i){for(var e=0;e<i.length;e++){var r=i[e];r.enumerable=r.enumerable||!1,r.configurable=!0,"value"in r&&(r.writable=!0),Object.defineProperty(h,r.key,r)}}function x(h,i,e){return i&&T(h.prototype,i),e&&T(h,e),h}var v=(function(){function h(i,e,r){var s=arguments.length>3&&arguments[3]!==void 0?arguments[3]:{};P(this,h),this.gl=i,this.noise=e,this.image=r,this.texsizeX=s.texsizeX,this.texsizeY=s.texsizeY,this.mesh_width=s.mesh_width,this.mesh_height=s.mesh_height,this.aspectx=s.aspectx,this.aspecty=s.aspecty,this.invAspectx=1/this.aspectx,this.invAspecty=1/this.aspecty,this.buildPositions(),this.indexBuf=i.createBuffer(),this.positionVertexBuf=this.gl.createBuffer(),this.warpUvVertexBuf=this.gl.createBuffer(),this.warpColorVertexBuf=this.gl.createBuffer(),this.floatPrecision=y.default.getFragmentFloatPrecision(this.gl),this.createShader(),this.mainSampler=this.gl.createSampler(),this.mainSamplerFW=this.gl.createSampler(),this.mainSamplerFC=this.gl.createSampler(),this.mainSamplerPW=this.gl.createSampler(),this.mainSamplerPC=this.gl.createSampler(),i.samplerParameteri(this.mainSampler,i.TEXTURE_MIN_FILTER,i.LINEAR_MIPMAP_LINEAR),i.samplerParameteri(this.mainSampler,i.TEXTURE_MAG_FILTER,i.LINEAR),i.samplerParameteri(this.mainSampler,i.TEXTURE_WRAP_S,i.REPEAT),i.samplerParameteri(this.mainSampler,i.TEXTURE_WRAP_T,i.REPEAT),i.samplerParameteri(this.mainSamplerFW,i.TEXTURE_MIN_FILTER,i.LINEAR_MIPMAP_LINEAR),i.samplerParameteri(this.mainSamplerFW,i.TEXTURE_MAG_FILTER,i.LINEAR),i.samplerParameteri(this.mainSamplerFW,i.TEXTURE_WRAP_S,i.REPEAT),i.samplerParameteri(this.mainSamplerFW,i.TEXTURE_WRAP_T,i.REPEAT),i.samplerParameteri(this.mainSamplerFC,i.TEXTURE_MIN_FILTER,i.LINEAR_MIPMAP_LINEAR),i.samplerParameteri(this.mainSamplerFC,i.TEXTURE_MAG_FILTER,i.LINEAR),i.samplerParameteri(this.mainSamplerFC,i.TEXTURE_WRAP_S,i.CLAMP_TO_EDGE),i.samplerParameteri(this.mainSamplerFC,i.TEXTURE_WRAP_T,i.CLAMP_TO_EDGE),i.samplerParameteri(this.mainSamplerPW,i.TEXTURE_MIN_FILTER,i.NEAREST_MIPMAP_NEAREST),i.samplerParameteri(this.mainSamplerPW,i.TEXTURE_MAG_FILTER,i.NEAREST),i.samplerParameteri(this.mainSamplerPW,i.TEXTURE_WRAP_S,i.REPEAT),i.samplerParameteri(this.mainSamplerPW,i.TEXTURE_WRAP_T,i.REPEAT),i.samplerParameteri(this.mainSamplerPC,i.TEXTURE_MIN_FILTER,i.NEAREST_MIPMAP_NEAREST),i.samplerParameteri(this.mainSamplerPC,i.TEXTURE_MAG_FILTER,i.NEAREST),i.samplerParameteri(this.mainSamplerPC,i.TEXTURE_WRAP_S,i.CLAMP_TO_EDGE),i.samplerParameteri(this.mainSamplerPC,i.TEXTURE_WRAP_T,i.CLAMP_TO_EDGE)}return x(h,[{key:"buildPositions",value:function(){for(var e=2,r=2,s=e/2,a=r/2,u=this.mesh_width,o=this.mesh_height,l=u+1,n=o+1,d=e/u,E=r/o,p=[],_=0;_<n;_++)for(var b=_*E-a,R=0;R<l;R++){var B=R*d-s;p.push(B,-b,0)}for(var D=[],z=0;z<o;z++)for(var q=0;q<u;q++){var g=q+l*z,m=q+l*(z+1),c=q+1+l*(z+1),A=q+1+l*z;D.push(g,m,A),D.push(m,c,A)}this.vertices=new Float32Array(p),this.indices=new Uint16Array(D)}},{key:"updateGlobals",value:function(e){this.texsizeX=e.texsizeX,this.texsizeY=e.texsizeY,this.mesh_width=e.mesh_width,this.mesh_height=e.mesh_height,this.aspectx=e.aspectx,this.aspecty=e.aspecty,this.invAspectx=1/this.aspectx,this.invAspecty=1/this.aspecty,this.buildPositions()}},{key:"createShader",value:function(){var e=arguments.length>0&&arguments[0]!==void 0?arguments[0]:"",r,s;if(e.length===0)r="ret = texture(sampler_main, uv).rgb * decay;",s="";else{var a=y.default.getShaderParts(e);s=a[0],r=a[1]}r=r.replace(/texture2D/g,"texture"),r=r.replace(/texture3D/g,"texture"),this.userTextures=y.default.getUserSamplers(s),this.shaderProgram=this.gl.createProgram();var u=this.gl.createShader(this.gl.VERTEX_SHADER);this.gl.shaderSource(u,`#version 300 es
                                      precision `.concat(this.floatPrecision,` float;
                                      const vec2 halfmad = vec2(0.5);
                                      in vec2 aPos;
                                      in vec2 aWarpUv;
                                      in vec4 aWarpColor;
                                      out vec2 uv;
                                      out vec2 uv_orig;
                                      out vec4 vColor;
                                      void main(void) {
                                        gl_Position = vec4(aPos, 0.0, 1.0);
                                        uv_orig = aPos * halfmad + halfmad;
                                        uv = aWarpUv;
                                        vColor = aWarpColor;
                                      }`)),this.gl.compileShader(u);var o=this.gl.createShader(this.gl.FRAGMENT_SHADER);this.gl.shaderSource(o,`#version 300 es
                                      precision `.concat(this.floatPrecision,` float;
                                      precision highp int;
                                      precision mediump sampler2D;
                                      precision mediump sampler3D;

                                      in vec2 uv;
                                      in vec2 uv_orig;
                                      in vec4 vColor;
                                      out vec4 fragColor;
                                      uniform sampler2D sampler_main;
                                      uniform sampler2D sampler_fw_main;
                                      uniform sampler2D sampler_fc_main;
                                      uniform sampler2D sampler_pw_main;
                                      uniform sampler2D sampler_pc_main;
                                      uniform sampler2D sampler_blur1;
                                      uniform sampler2D sampler_blur2;
                                      uniform sampler2D sampler_blur3;
                                      uniform sampler2D sampler_noise_lq;
                                      uniform sampler2D sampler_noise_lq_lite;
                                      uniform sampler2D sampler_noise_mq;
                                      uniform sampler2D sampler_noise_hq;
                                      uniform sampler2D sampler_pw_noise_lq;
                                      uniform sampler3D sampler_noisevol_lq;
                                      uniform sampler3D sampler_noisevol_hq;
                                      uniform float time;
                                      uniform float decay;
                                      uniform vec2 resolution;
                                      uniform vec4 aspect;
                                      uniform vec4 texsize;
                                      uniform vec4 texsize_noise_lq;
                                      uniform vec4 texsize_noise_mq;
                                      uniform vec4 texsize_noise_hq;
                                      uniform vec4 texsize_noise_lq_lite;
                                      uniform vec4 texsize_noisevol_lq;
                                      uniform vec4 texsize_noisevol_hq;

                                      uniform float bass;
                                      uniform float mid;
                                      uniform float treb;
                                      uniform float vol;
                                      uniform float bass_att;
                                      uniform float mid_att;
                                      uniform float treb_att;
                                      uniform float vol_att;

                                      uniform float frame;
                                      uniform float fps;

                                      uniform vec4 _qa;
                                      uniform vec4 _qb;
                                      uniform vec4 _qc;
                                      uniform vec4 _qd;
                                      uniform vec4 _qe;
                                      uniform vec4 _qf;
                                      uniform vec4 _qg;
                                      uniform vec4 _qh;

                                      #define q1 _qa.x
                                      #define q2 _qa.y
                                      #define q3 _qa.z
                                      #define q4 _qa.w
                                      #define q5 _qb.x
                                      #define q6 _qb.y
                                      #define q7 _qb.z
                                      #define q8 _qb.w
                                      #define q9 _qc.x
                                      #define q10 _qc.y
                                      #define q11 _qc.z
                                      #define q12 _qc.w
                                      #define q13 _qd.x
                                      #define q14 _qd.y
                                      #define q15 _qd.z
                                      #define q16 _qd.w
                                      #define q17 _qe.x
                                      #define q18 _qe.y
                                      #define q19 _qe.z
                                      #define q20 _qe.w
                                      #define q21 _qf.x
                                      #define q22 _qf.y
                                      #define q23 _qf.z
                                      #define q24 _qf.w
                                      #define q25 _qg.x
                                      #define q26 _qg.y
                                      #define q27 _qg.z
                                      #define q28 _qg.w
                                      #define q29 _qh.x
                                      #define q30 _qh.y
                                      #define q31 _qh.z
                                      #define q32 _qh.w

                                      uniform vec4 slow_roam_cos;
                                      uniform vec4 roam_cos;
                                      uniform vec4 slow_roam_sin;
                                      uniform vec4 roam_sin;

                                      uniform float blur1_min;
                                      uniform float blur1_max;
                                      uniform float blur2_min;
                                      uniform float blur2_max;
                                      uniform float blur3_min;
                                      uniform float blur3_max;

                                      uniform float scale1;
                                      uniform float scale2;
                                      uniform float scale3;
                                      uniform float bias1;
                                      uniform float bias2;
                                      uniform float bias3;

                                      uniform vec4 rand_frame;
                                      uniform vec4 rand_preset;

                                      float PI = `).concat(Math.PI,`;

                                      `).concat(s,`

                                      void main(void) {
                                        vec3 ret;
                                        float rad = length(uv_orig - 0.5);
                                        float ang = atan(uv_orig.x - 0.5, uv_orig.y - 0.5);

                                        `).concat(r,`

                                        fragColor = vec4(ret, 1.0) * vColor;
                                      }`)),this.gl.compileShader(o),this.gl.attachShader(this.shaderProgram,u),this.gl.attachShader(this.shaderProgram,o),this.gl.linkProgram(this.shaderProgram),this.positionLocation=this.gl.getAttribLocation(this.shaderProgram,"aPos"),this.warpUvLocation=this.gl.getAttribLocation(this.shaderProgram,"aWarpUv"),this.warpColorLocation=this.gl.getAttribLocation(this.shaderProgram,"aWarpColor"),this.textureLoc=this.gl.getUniformLocation(this.shaderProgram,"sampler_main"),this.textureFWLoc=this.gl.getUniformLocation(this.shaderProgram,"sampler_fw_main"),this.textureFCLoc=this.gl.getUniformLocation(this.shaderProgram,"sampler_fc_main"),this.texturePWLoc=this.gl.getUniformLocation(this.shaderProgram,"sampler_pw_main"),this.texturePCLoc=this.gl.getUniformLocation(this.shaderProgram,"sampler_pc_main"),this.blurTexture1Loc=this.gl.getUniformLocation(this.shaderProgram,"sampler_blur1"),this.blurTexture2Loc=this.gl.getUniformLocation(this.shaderProgram,"sampler_blur2"),this.blurTexture3Loc=this.gl.getUniformLocation(this.shaderProgram,"sampler_blur3"),this.noiseLQLoc=this.gl.getUniformLocation(this.shaderProgram,"sampler_noise_lq"),this.noiseMQLoc=this.gl.getUniformLocation(this.shaderProgram,"sampler_noise_mq"),this.noiseHQLoc=this.gl.getUniformLocation(this.shaderProgram,"sampler_noise_hq"),this.noiseLQLiteLoc=this.gl.getUniformLocation(this.shaderProgram,"sampler_noise_lq_lite"),this.noisePointLQLoc=this.gl.getUniformLocation(this.shaderProgram,"sampler_pw_noise_lq"),this.noiseVolLQLoc=this.gl.getUniformLocation(this.shaderProgram,"sampler_noisevol_lq"),this.noiseVolHQLoc=this.gl.getUniformLocation(this.shaderProgram,"sampler_noisevol_hq"),this.decayLoc=this.gl.getUniformLocation(this.shaderProgram,"decay"),this.texsizeLoc=this.gl.getUniformLocation(this.shaderProgram,"texsize"),this.texsizeNoiseLQLoc=this.gl.getUniformLocation(this.shaderProgram,"texsize_noise_lq"),this.texsizeNoiseMQLoc=this.gl.getUniformLocation(this.shaderProgram,"texsize_noise_mq"),this.texsizeNoiseHQLoc=this.gl.getUniformLocation(this.shaderProgram,"texsize_noise_hq"),this.texsizeNoiseLQLiteLoc=this.gl.getUniformLocation(this.shaderProgram,"texsize_noise_lq_lite"),this.texsizeNoiseVolLQLoc=this.gl.getUniformLocation(this.shaderProgram,"texsize_noisevol_lq"),this.texsizeNoiseVolHQLoc=this.gl.getUniformLocation(this.shaderProgram,"texsize_noisevol_hq"),this.resolutionLoc=this.gl.getUniformLocation(this.shaderProgram,"resolution"),this.aspectLoc=this.gl.getUniformLocation(this.shaderProgram,"aspect"),this.bassLoc=this.gl.getUniformLocation(this.shaderProgram,"bass"),this.midLoc=this.gl.getUniformLocation(this.shaderProgram,"mid"),this.trebLoc=this.gl.getUniformLocation(this.shaderProgram,"treb"),this.volLoc=this.gl.getUniformLocation(this.shaderProgram,"vol"),this.bassAttLoc=this.gl.getUniformLocation(this.shaderProgram,"bass_att"),this.midAttLoc=this.gl.getUniformLocation(this.shaderProgram,"mid_att"),this.trebAttLoc=this.gl.getUniformLocation(this.shaderProgram,"treb_att"),this.volAttLoc=this.gl.getUniformLocation(this.shaderProgram,"vol_att"),this.timeLoc=this.gl.getUniformLocation(this.shaderProgram,"time"),this.frameLoc=this.gl.getUniformLocation(this.shaderProgram,"frame"),this.fpsLoc=this.gl.getUniformLocation(this.shaderProgram,"fps"),this.blur1MinLoc=this.gl.getUniformLocation(this.shaderProgram,"blur1_min"),this.blur1MaxLoc=this.gl.getUniformLocation(this.shaderProgram,"blur1_max"),this.blur2MinLoc=this.gl.getUniformLocation(this.shaderProgram,"blur2_min"),this.blur2MaxLoc=this.gl.getUniformLocation(this.shaderProgram,"blur2_max"),this.blur3MinLoc=this.gl.getUniformLocation(this.shaderProgram,"blur3_min"),this.blur3MaxLoc=this.gl.getUniformLocation(this.shaderProgram,"blur3_max"),this.scale1Loc=this.gl.getUniformLocation(this.shaderProgram,"scale1"),this.scale2Loc=this.gl.getUniformLocation(this.shaderProgram,"scale2"),this.scale3Loc=this.gl.getUniformLocation(this.shaderProgram,"scale3"),this.bias1Loc=this.gl.getUniformLocation(this.shaderProgram,"bias1"),this.bias2Loc=this.gl.getUniformLocation(this.shaderProgram,"bias2"),this.bias3Loc=this.gl.getUniformLocation(this.shaderProgram,"bias3"),this.randPresetLoc=this.gl.getUniformLocation(this.shaderProgram,"rand_preset"),this.randFrameLoc=this.gl.getUniformLocation(this.shaderProgram,"rand_frame"),this.qaLoc=this.gl.getUniformLocation(this.shaderProgram,"_qa"),this.qbLoc=this.gl.getUniformLocation(this.shaderProgram,"_qb"),this.qcLoc=this.gl.getUniformLocation(this.shaderProgram,"_qc"),this.qdLoc=this.gl.getUniformLocation(this.shaderProgram,"_qd"),this.qeLoc=this.gl.getUniformLocation(this.shaderProgram,"_qe"),this.qfLoc=this.gl.getUniformLocation(this.shaderProgram,"_qf"),this.qgLoc=this.gl.getUniformLocation(this.shaderProgram,"_qg"),this.qhLoc=this.gl.getUniformLocation(this.shaderProgram,"_qh"),this.slowRoamCosLoc=this.gl.getUniformLocation(this.shaderProgram,"slow_roam_cos"),this.roamCosLoc=this.gl.getUniformLocation(this.shaderProgram,"roam_cos"),this.slowRoamSinLoc=this.gl.getUniformLocation(this.shaderProgram,"slow_roam_sin"),this.roamSinLoc=this.gl.getUniformLocation(this.shaderProgram,"roam_sin");for(var l=0;l<this.userTextures.length;l++){var n=this.userTextures[l];n.textureLoc=this.gl.getUniformLocation(this.shaderProgram,"sampler_".concat(n.sampler))}}},{key:"updateShader",value:function(e){this.createShader(e)}},{key:"bindBlurVals",value:function(e,r){var s=e[0],a=e[1],u=e[2],o=r[0],l=r[1],n=r[2],d=o-s,E=s,p=l-a,_=a,b=n-u,R=u;this.gl.uniform1f(this.blur1MinLoc,s),this.gl.uniform1f(this.blur1MaxLoc,o),this.gl.uniform1f(this.blur2MinLoc,a),this.gl.uniform1f(this.blur2MaxLoc,l),this.gl.uniform1f(this.blur3MinLoc,u),this.gl.uniform1f(this.blur3MaxLoc,n),this.gl.uniform1f(this.scale1Loc,d),this.gl.uniform1f(this.scale2Loc,p),this.gl.uniform1f(this.scale3Loc,b),this.gl.uniform1f(this.bias1Loc,E),this.gl.uniform1f(this.bias2Loc,_),this.gl.uniform1f(this.bias3Loc,R)}},{key:"renderQuadTexture",value:function(e,r,s,a,u,o,l,n,d,E){this.gl.useProgram(this.shaderProgram),this.gl.bindBuffer(this.gl.ELEMENT_ARRAY_BUFFER,this.indexBuf),this.gl.bufferData(this.gl.ELEMENT_ARRAY_BUFFER,this.indices,this.gl.STATIC_DRAW),this.gl.bindBuffer(this.gl.ARRAY_BUFFER,this.positionVertexBuf),this.gl.bufferData(this.gl.ARRAY_BUFFER,this.vertices,this.gl.STATIC_DRAW),this.gl.vertexAttribPointer(this.positionLocation,3,this.gl.FLOAT,!1,0,0),this.gl.enableVertexAttribArray(this.positionLocation),this.gl.bindBuffer(this.gl.ARRAY_BUFFER,this.warpUvVertexBuf),this.gl.bufferData(this.gl.ARRAY_BUFFER,d,this.gl.STATIC_DRAW),this.gl.vertexAttribPointer(this.warpUvLocation,2,this.gl.FLOAT,!1,0,0),this.gl.enableVertexAttribArray(this.warpUvLocation),this.gl.bindBuffer(this.gl.ARRAY_BUFFER,this.warpColorVertexBuf),this.gl.bufferData(this.gl.ARRAY_BUFFER,E,this.gl.STATIC_DRAW),this.gl.vertexAttribPointer(this.warpColorLocation,4,this.gl.FLOAT,!1,0,0),this.gl.enableVertexAttribArray(this.warpColorLocation);var p=n.wrap!==0?this.gl.REPEAT:this.gl.CLAMP_TO_EDGE;this.gl.samplerParameteri(this.mainSampler,this.gl.TEXTURE_WRAP_S,p),this.gl.samplerParameteri(this.mainSampler,this.gl.TEXTURE_WRAP_T,p),this.gl.activeTexture(this.gl.TEXTURE0),this.gl.bindTexture(this.gl.TEXTURE_2D,r),this.gl.bindSampler(0,this.mainSampler),this.gl.uniform1i(this.textureLoc,0),this.gl.activeTexture(this.gl.TEXTURE1),this.gl.bindTexture(this.gl.TEXTURE_2D,r),this.gl.bindSampler(1,this.mainSamplerFW),this.gl.uniform1i(this.textureFWLoc,1),this.gl.activeTexture(this.gl.TEXTURE2),this.gl.bindTexture(this.gl.TEXTURE_2D,r),this.gl.bindSampler(2,this.mainSamplerFC),this.gl.uniform1i(this.textureFCLoc,2),this.gl.activeTexture(this.gl.TEXTURE3),this.gl.bindTexture(this.gl.TEXTURE_2D,r),this.gl.bindSampler(3,this.mainSamplerPW),this.gl.uniform1i(this.texturePWLoc,3),this.gl.activeTexture(this.gl.TEXTURE4),this.gl.bindTexture(this.gl.TEXTURE_2D,r),this.gl.bindSampler(4,this.mainSamplerPC),this.gl.uniform1i(this.texturePCLoc,4),this.gl.activeTexture(this.gl.TEXTURE5),this.gl.bindTexture(this.gl.TEXTURE_2D,s),this.gl.uniform1i(this.blurTexture1Loc,5),this.gl.activeTexture(this.gl.TEXTURE6),this.gl.bindTexture(this.gl.TEXTURE_2D,a),this.gl.uniform1i(this.blurTexture2Loc,6),this.gl.activeTexture(this.gl.TEXTURE7),this.gl.bindTexture(this.gl.TEXTURE_2D,u),this.gl.uniform1i(this.blurTexture3Loc,7),this.gl.activeTexture(this.gl.TEXTURE8),this.gl.bindTexture(this.gl.TEXTURE_2D,this.noise.noiseTexLQ),this.gl.uniform1i(this.noiseLQLoc,8),this.gl.activeTexture(this.gl.TEXTURE9),this.gl.bindTexture(this.gl.TEXTURE_2D,this.noise.noiseTexMQ),this.gl.uniform1i(this.noiseMQLoc,9),this.gl.activeTexture(this.gl.TEXTURE10),this.gl.bindTexture(this.gl.TEXTURE_2D,this.noise.noiseTexHQ),this.gl.uniform1i(this.noiseHQLoc,10),this.gl.activeTexture(this.gl.TEXTURE11),this.gl.bindTexture(this.gl.TEXTURE_2D,this.noise.noiseTexLQLite),this.gl.uniform1i(this.noiseLQLiteLoc,11),this.gl.activeTexture(this.gl.TEXTURE12),this.gl.bindTexture(this.gl.TEXTURE_2D,this.noise.noiseTexLQ),this.gl.bindSampler(12,this.noise.noiseTexPointLQ),this.gl.uniform1i(this.noisePointLQLoc,12),this.gl.activeTexture(this.gl.TEXTURE13),this.gl.bindTexture(this.gl.TEXTURE_3D,this.noise.noiseTexVolLQ),this.gl.uniform1i(this.noiseVolLQLoc,13),this.gl.activeTexture(this.gl.TEXTURE14),this.gl.bindTexture(this.gl.TEXTURE_3D,this.noise.noiseTexVolHQ),this.gl.uniform1i(this.noiseVolHQLoc,14);for(var _=0;_<this.userTextures.length;_++){var b=this.userTextures[_];this.gl.activeTexture(this.gl.TEXTURE15+_),this.gl.bindTexture(this.gl.TEXTURE_2D,this.image.getTexture(b.sampler)),this.gl.uniform1i(b.textureLoc,15+_)}this.gl.uniform1f(this.decayLoc,n.decay),this.gl.uniform2fv(this.resolutionLoc,[this.texsizeX,this.texsizeY]),this.gl.uniform4fv(this.aspectLoc,[this.aspectx,this.aspecty,this.invAspectx,this.invAspecty]),this.gl.uniform4fv(this.texsizeLoc,[this.texsizeX,this.texsizeY,1/this.texsizeX,1/this.texsizeY]),this.gl.uniform4fv(this.texsizeNoiseLQLoc,[256,256,1/256,1/256]),this.gl.uniform4fv(this.texsizeNoiseMQLoc,[256,256,1/256,1/256]),this.gl.uniform4fv(this.texsizeNoiseHQLoc,[256,256,1/256,1/256]),this.gl.uniform4fv(this.texsizeNoiseLQLiteLoc,[32,32,1/32,1/32]),this.gl.uniform4fv(this.texsizeNoiseVolLQLoc,[32,32,1/32,1/32]),this.gl.uniform4fv(this.texsizeNoiseVolHQLoc,[32,32,1/32,1/32]),this.gl.uniform1f(this.bassLoc,n.bass),this.gl.uniform1f(this.midLoc,n.mid),this.gl.uniform1f(this.trebLoc,n.treb),this.gl.uniform1f(this.volLoc,(n.bass+n.mid+n.treb)/3),this.gl.uniform1f(this.bassAttLoc,n.bass_att),this.gl.uniform1f(this.midAttLoc,n.mid_att),this.gl.uniform1f(this.trebAttLoc,n.treb_att),this.gl.uniform1f(this.volAttLoc,(n.bass_att+n.mid_att+n.treb_att)/3),this.gl.uniform1f(this.timeLoc,n.time),this.gl.uniform1f(this.frameLoc,n.frame),this.gl.uniform1f(this.fpsLoc,n.fps),this.gl.uniform4fv(this.randPresetLoc,n.rand_preset),this.gl.uniform4fv(this.randFrameLoc,new Float32Array([Math.random(),Math.random(),Math.random(),Math.random()])),this.gl.uniform4fv(this.qaLoc,new Float32Array([n.q1||0,n.q2||0,n.q3||0,n.q4||0])),this.gl.uniform4fv(this.qbLoc,new Float32Array([n.q5||0,n.q6||0,n.q7||0,n.q8||0])),this.gl.uniform4fv(this.qcLoc,new Float32Array([n.q9||0,n.q10||0,n.q11||0,n.q12||0])),this.gl.uniform4fv(this.qdLoc,new Float32Array([n.q13||0,n.q14||0,n.q15||0,n.q16||0])),this.gl.uniform4fv(this.qeLoc,new Float32Array([n.q17||0,n.q18||0,n.q19||0,n.q20||0])),this.gl.uniform4fv(this.qfLoc,new Float32Array([n.q21||0,n.q22||0,n.q23||0,n.q24||0])),this.gl.uniform4fv(this.qgLoc,new Float32Array([n.q25||0,n.q26||0,n.q27||0,n.q28||0])),this.gl.uniform4fv(this.qhLoc,new Float32Array([n.q29||0,n.q30||0,n.q31||0,n.q32||0])),this.gl.uniform4fv(this.slowRoamCosLoc,[.5+.5*Math.cos(n.time*.005),.5+.5*Math.cos(n.time*.008),.5+.5*Math.cos(n.time*.013),.5+.5*Math.cos(n.time*.022)]),this.gl.uniform4fv(this.roamCosLoc,[.5+.5*Math.cos(n.time*.3),.5+.5*Math.cos(n.time*1.3),.5+.5*Math.cos(n.time*5),.5+.5*Math.cos(n.time*20)]),this.gl.uniform4fv(this.slowRoamSinLoc,[.5+.5*Math.sin(n.time*.005),.5+.5*Math.sin(n.time*.008),.5+.5*Math.sin(n.time*.013),.5+.5*Math.sin(n.time*.022)]),this.gl.uniform4fv(this.roamSinLoc,[.5+.5*Math.sin(n.time*.3),.5+.5*Math.sin(n.time*1.3),.5+.5*Math.sin(n.time*5),.5+.5*Math.sin(n.time*20)]),this.bindBlurVals(o,l),e?this.gl.blendFunc(this.gl.SRC_ALPHA,this.gl.ONE_MINUS_SRC_ALPHA):this.gl.disable(this.gl.BLEND),this.gl.drawElements(this.gl.TRIANGLES,this.indices.length,this.gl.UNSIGNED_SHORT,0),e||this.gl.enable(this.gl.BLEND)}}]),h})()}),"./src/rendering/shapes/customShape.js":(function(t,w,f){"use strict";f.r(w),f.d(w,"default",function(){return h});var y=f("./src/utils.js"),P=f("./src/rendering/shaders/shaderUtils.js");function T(i,e){if(!(i instanceof e))throw new TypeError("Cannot call a class as a function")}function x(i,e){for(var r=0;r<e.length;r++){var s=e[r];s.enumerable=s.enumerable||!1,s.configurable=!0,"value"in s&&(s.writable=!0),Object.defineProperty(i,s.key,s)}}function v(i,e,r){return e&&x(i.prototype,e),r&&x(i,r),i}var h=(function(){function i(e,r,s){T(this,i),this.index=e,this.gl=r;var a=101;this.positions=new Float32Array((a+2)*3),this.colors=new Float32Array((a+2)*4),this.uvs=new Float32Array((a+2)*2),this.borderPositions=new Float32Array((a+1)*3),this.texsizeX=s.texsizeX,this.texsizeY=s.texsizeY,this.mesh_width=s.mesh_width,this.mesh_height=s.mesh_height,this.aspectx=s.aspectx,this.aspecty=s.aspecty,this.invAspectx=1/this.aspectx,this.invAspecty=1/this.aspecty,this.positionVertexBuf=this.gl.createBuffer(),this.colorVertexBuf=this.gl.createBuffer(),this.uvVertexBuf=this.gl.createBuffer(),this.borderPositionVertexBuf=this.gl.createBuffer(),this.floatPrecision=P.default.getFragmentFloatPrecision(this.gl),this.createShader(),this.createBorderShader(),this.mainSampler=this.gl.createSampler(),r.samplerParameteri(this.mainSampler,r.TEXTURE_MIN_FILTER,r.LINEAR_MIPMAP_LINEAR),r.samplerParameteri(this.mainSampler,r.TEXTURE_MAG_FILTER,r.LINEAR),r.samplerParameteri(this.mainSampler,r.TEXTURE_WRAP_S,r.REPEAT),r.samplerParameteri(this.mainSampler,r.TEXTURE_WRAP_T,r.REPEAT)}return v(i,[{key:"updateGlobals",value:function(r){this.texsizeX=r.texsizeX,this.texsizeY=r.texsizeY,this.mesh_width=r.mesh_width,this.mesh_height=r.mesh_height,this.aspectx=r.aspectx,this.aspecty=r.aspecty,this.invAspectx=1/this.aspectx,this.invAspecty=1/this.aspecty}},{key:"createShader",value:function(){this.shaderProgram=this.gl.createProgram();var r=this.gl.createShader(this.gl.VERTEX_SHADER);this.gl.shaderSource(r,`#version 300 es
                                      in vec3 aPos;
                                      in vec4 aColor;
                                      in vec2 aUv;
                                      out vec4 vColor;
                                      out vec2 vUv;
                                      void main(void) {
                                        vColor = aColor;
                                        vUv = aUv;
                                        gl_Position = vec4(aPos, 1.0);
                                      }`),this.gl.compileShader(r);var s=this.gl.createShader(this.gl.FRAGMENT_SHADER);this.gl.shaderSource(s,`#version 300 es
                                      precision `.concat(this.floatPrecision,` float;
                                      precision highp int;
                                      precision mediump sampler2D;
                                      uniform sampler2D uTexture;
                                      uniform float uTextured;
                                      in vec4 vColor;
                                      in vec2 vUv;
                                      out vec4 fragColor;
                                      void main(void) {
                                        if (uTextured != 0.0) {
                                          fragColor = texture(uTexture, vUv) * vColor;
                                        } else {
                                          fragColor = vColor;
                                        }
                                      }`)),this.gl.compileShader(s),this.gl.attachShader(this.shaderProgram,r),this.gl.attachShader(this.shaderProgram,s),this.gl.linkProgram(this.shaderProgram),this.aPosLocation=this.gl.getAttribLocation(this.shaderProgram,"aPos"),this.aColorLocation=this.gl.getAttribLocation(this.shaderProgram,"aColor"),this.aUvLocation=this.gl.getAttribLocation(this.shaderProgram,"aUv"),this.texturedLoc=this.gl.getUniformLocation(this.shaderProgram,"uTextured"),this.textureLoc=this.gl.getUniformLocation(this.shaderProgram,"uTexture")}},{key:"createBorderShader",value:function(){this.borderShaderProgram=this.gl.createProgram();var r=this.gl.createShader(this.gl.VERTEX_SHADER);this.gl.shaderSource(r,`#version 300 es
                                      in vec3 aBorderPos;
                                      uniform vec2 thickOffset;
                                      void main(void) {
                                        gl_Position = vec4(aBorderPos +
                                                           vec3(thickOffset, 0.0), 1.0);
                                      }`),this.gl.compileShader(r);var s=this.gl.createShader(this.gl.FRAGMENT_SHADER);this.gl.shaderSource(s,`#version 300 es
                                      precision `.concat(this.floatPrecision,` float;
                                      precision highp int;
                                      precision mediump sampler2D;
                                      out vec4 fragColor;
                                      uniform vec4 uBorderColor;
                                      void main(void) {
                                        fragColor = uBorderColor;
                                      }`)),this.gl.compileShader(s),this.gl.attachShader(this.borderShaderProgram,r),this.gl.attachShader(this.borderShaderProgram,s),this.gl.linkProgram(this.borderShaderProgram),this.aBorderPosLoc=this.gl.getAttribLocation(this.borderShaderProgram,"aBorderPos"),this.uBorderColorLoc=this.gl.getUniformLocation(this.borderShaderProgram,"uBorderColor"),this.thickOffsetLoc=this.gl.getUniformLocation(this.shaderProgram,"thickOffset")}},{key:"drawCustomShape",value:function(r,s,a,u,o){if(u.baseVals.enabled!==0){this.setupShapeBuffers(a.mdVSFrame);for(var l=Object.assign({},a.mdVSShapes[this.index],a.mdVSFrameMapShapes[this.index],a.mdVSQAfterFrame,a.mdVSTShapeInits[this.index],s),n=y.default.cloneVars(l),d=Math.clamp(l.num_inst,1,1024),E=0;E<d;E++){l.instance=E,l.x=n.x,l.y=n.y,l.rad=n.rad,l.ang=n.ang,l.r=n.r,l.g=n.g,l.b=n.b,l.a=n.a,l.r2=n.r2,l.g2=n.g2,l.b2=n.b2,l.a2=n.a2,l.border_r=n.border_r,l.border_g=n.border_g,l.border_b=n.border_b,l.border_a=n.border_a,l.thickoutline=n.thickoutline,l.textured=n.textured,l.tex_zoom=n.tex_zoom,l.tex_ang=n.tex_ang,l.additive=n.additive;var p=u.frame_eqs(l),_=p.sides;_=Math.clamp(_,3,100),_=Math.floor(_);var b=p.rad,R=p.ang,B=p.x*2-1,D=p.y*-2+1,z=p.r,q=p.g,g=p.b,m=p.a,c=p.r2,A=p.g2,U=p.b2,M=p.a2,C=p.border_r,L=p.border_g,I=p.border_b,F=p.border_a;this.borderColor=[C,L,I,F*r];var Q=p.thickoutline,H=p.textured,N=p.tex_zoom,W=p.tex_ang,G=p.additive,it=this.borderColor[3]>0,V=Math.abs(H)>=1,k=Math.abs(Q)>=1,j=Math.abs(G)>=1;this.positions[0]=B,this.positions[1]=D,this.positions[2]=0,this.colors[0]=z,this.colors[1]=q,this.colors[2]=g,this.colors[3]=m*r,V&&(this.uvs[0]=.5,this.uvs[1]=.5);for(var X=Math.PI*.25,O=1;O<=_+1;O++){var J=(O-1)/_,rt=J*2*Math.PI,et=rt+R+X;if(this.positions[O*3+0]=B+b*Math.cos(et)*this.aspecty,this.positions[O*3+1]=D+b*Math.sin(et),this.positions[O*3+2]=0,this.colors[O*4+0]=c,this.colors[O*4+1]=A,this.colors[O*4+2]=U,this.colors[O*4+3]=M*r,V){var K=rt+W+X;this.uvs[O*2+0]=.5+.5*Math.cos(K)/N*this.aspecty,this.uvs[O*2+1]=.5+.5*Math.sin(K)/N}it&&(this.borderPositions[(O-1)*3+0]=this.positions[O*3+0],this.borderPositions[(O-1)*3+1]=this.positions[O*3+1],this.borderPositions[(O-1)*3+2]=this.positions[O*3+2])}this.mdVSShapeFrame=p,this.drawCustomShapeInstance(o,_,V,it,k,j)}var Z=a.mdVSUserKeysShapes[this.index],nt=y.default.pick(this.mdVSShapeFrame,Z);a.mdVSFrameMapShapes[this.index]=nt}}},{key:"setupShapeBuffers",value:function(r){this.gl.bindBuffer(this.gl.ARRAY_BUFFER,this.positionVertexBuf),this.gl.bufferData(this.gl.ARRAY_BUFFER,this.positions,this.gl.DYNAMIC_DRAW),this.gl.vertexAttribPointer(this.aPosLocation,3,this.gl.FLOAT,!1,0,0),this.gl.enableVertexAttribArray(this.aPosLocation),this.gl.bindBuffer(this.gl.ARRAY_BUFFER,this.colorVertexBuf),this.gl.bufferData(this.gl.ARRAY_BUFFER,this.colors,this.gl.DYNAMIC_DRAW),this.gl.vertexAttribPointer(this.aColorLocation,4,this.gl.FLOAT,!1,0,0),this.gl.enableVertexAttribArray(this.aColorLocation),this.gl.bindBuffer(this.gl.ARRAY_BUFFER,this.uvVertexBuf),this.gl.bufferData(this.gl.ARRAY_BUFFER,this.uvs,this.gl.DYNAMIC_DRAW),this.gl.vertexAttribPointer(this.aUvLocation,2,this.gl.FLOAT,!1,0,0),this.gl.enableVertexAttribArray(this.aUvLocation),this.gl.bindBuffer(this.gl.ARRAY_BUFFER,this.borderPositionVertexBuf),this.gl.bufferData(this.gl.ARRAY_BUFFER,this.borderPositions,this.gl.DYNAMIC_DRAW),this.gl.vertexAttribPointer(this.aBorderPosLoc,3,this.gl.FLOAT,!1,0,0),this.gl.enableVertexAttribArray(this.aBorderPosLoc);var s=r.wrap!==0?this.gl.REPEAT:this.gl.CLAMP_TO_EDGE;this.gl.samplerParameteri(this.mainSampler,this.gl.TEXTURE_WRAP_S,s),this.gl.samplerParameteri(this.mainSampler,this.gl.TEXTURE_WRAP_T,s)}},{key:"drawCustomShapeInstance",value:function(r,s,a,u,o,l){this.gl.useProgram(this.shaderProgram);var n=new Float32Array(this.positions.buffer,0,(s+2)*3);this.gl.bindBuffer(this.gl.ARRAY_BUFFER,this.positionVertexBuf),this.gl.bufferSubData(this.gl.ARRAY_BUFFER,0,n),this.gl.vertexAttribPointer(this.aPosLocation,3,this.gl.FLOAT,!1,0,0),this.gl.enableVertexAttribArray(this.aPosLocation);var d=new Float32Array(this.colors.buffer,0,(s+2)*4);if(this.gl.bindBuffer(this.gl.ARRAY_BUFFER,this.colorVertexBuf),this.gl.bufferSubData(this.gl.ARRAY_BUFFER,0,d),this.gl.vertexAttribPointer(this.aColorLocation,4,this.gl.FLOAT,!1,0,0),this.gl.enableVertexAttribArray(this.aColorLocation),a){var E=new Float32Array(this.uvs.buffer,0,(s+2)*2);this.gl.bindBuffer(this.gl.ARRAY_BUFFER,this.uvVertexBuf),this.gl.bufferSubData(this.gl.ARRAY_BUFFER,0,E),this.gl.vertexAttribPointer(this.aUvLocation,2,this.gl.FLOAT,!1,0,0),this.gl.enableVertexAttribArray(this.aUvLocation)}if(this.gl.uniform1f(this.texturedLoc,a?1:0),this.gl.activeTexture(this.gl.TEXTURE0),this.gl.bindTexture(this.gl.TEXTURE_2D,r),this.gl.bindSampler(0,this.mainSampler),this.gl.uniform1i(this.textureLoc,0),l?this.gl.blendFunc(this.gl.SRC_ALPHA,this.gl.ONE):this.gl.blendFunc(this.gl.SRC_ALPHA,this.gl.ONE_MINUS_SRC_ALPHA),this.gl.drawArrays(this.gl.TRIANGLE_FAN,0,s+2),u){this.gl.useProgram(this.borderShaderProgram);var p=new Float32Array(this.borderPositions.buffer,0,(s+1)*3);this.gl.bindBuffer(this.gl.ARRAY_BUFFER,this.borderPositionVertexBuf),this.gl.bufferSubData(this.gl.ARRAY_BUFFER,0,p),this.gl.vertexAttribPointer(this.aBorderPosLoc,3,this.gl.FLOAT,!1,0,0),this.gl.enableVertexAttribArray(this.aBorderPosLoc),this.gl.uniform4fv(this.uBorderColorLoc,this.borderColor);for(var _=o?4:1,b=0;b<_;b++){var R=2;b===0?this.gl.uniform2fv(this.thickOffsetLoc,[0,0]):b===1?this.gl.uniform2fv(this.thickOffsetLoc,[R/this.texsizeX,0]):b===2?this.gl.uniform2fv(this.thickOffsetLoc,[0,R/this.texsizeY]):b===3&&this.gl.uniform2fv(this.thickOffsetLoc,[R/this.texsizeX,R/this.texsizeY]),this.gl.drawArrays(this.gl.LINE_STRIP,0,s+1)}}}}]),i})()}),"./src/rendering/sprites/border.js":(function(t,w,f){"use strict";f.r(w),f.d(w,"default",function(){return v});var y=f("./src/rendering/shaders/shaderUtils.js");function P(h,i){if(!(h instanceof i))throw new TypeError("Cannot call a class as a function")}function T(h,i){for(var e=0;e<i.length;e++){var r=i[e];r.enumerable=r.enumerable||!1,r.configurable=!0,"value"in r&&(r.writable=!0),Object.defineProperty(h,r.key,r)}}function x(h,i,e){return i&&T(h.prototype,i),e&&T(h,e),h}var v=(function(){function h(i){var e=arguments.length>1&&arguments[1]!==void 0?arguments[1]:{};P(this,h),this.gl=i,this.positions=new Float32Array(72),this.aspectx=e.aspectx,this.aspecty=e.aspecty,this.invAspectx=1/this.aspectx,this.invAspecty=1/this.aspecty,this.floatPrecision=y.default.getFragmentFloatPrecision(this.gl),this.createShader(),this.vertexBuf=this.gl.createBuffer()}return x(h,[{key:"updateGlobals",value:function(e){this.aspectx=e.aspectx,this.aspecty=e.aspecty,this.invAspectx=1/this.aspectx,this.invAspecty=1/this.aspecty}},{key:"createShader",value:function(){this.shaderProgram=this.gl.createProgram();var e=this.gl.createShader(this.gl.VERTEX_SHADER);this.gl.shaderSource(e,`#version 300 es
                                      in vec3 aPos;
                                      void main(void) {
                                        gl_Position = vec4(aPos, 1.0);
                                      }`),this.gl.compileShader(e);var r=this.gl.createShader(this.gl.FRAGMENT_SHADER);this.gl.shaderSource(r,`#version 300 es
                                      precision `.concat(this.floatPrecision,` float;
                                      precision highp int;
                                      precision mediump sampler2D;
                                      out vec4 fragColor;
                                      uniform vec4 u_color;
                                      void main(void) {
                                        fragColor = u_color;
                                      }`)),this.gl.compileShader(r),this.gl.attachShader(this.shaderProgram,e),this.gl.attachShader(this.shaderProgram,r),this.gl.linkProgram(this.shaderProgram),this.aPosLoc=this.gl.getAttribLocation(this.shaderProgram,"aPos"),this.colorLoc=this.gl.getUniformLocation(this.shaderProgram,"u_color")}},{key:"addTriangle",value:function(e,r,s,a){this.positions[e+0]=r[0],this.positions[e+1]=r[1],this.positions[e+2]=r[2],this.positions[e+3]=s[0],this.positions[e+4]=s[1],this.positions[e+5]=s[2],this.positions[e+6]=a[0],this.positions[e+7]=a[1],this.positions[e+8]=a[2]}},{key:"generateBorder",value:function(e,r,s){if(r>0&&e[3]>0){var a=2,u=2,o=a/2,l=u/2,n=s/2,d=r/2+n,E=n*a,p=n*u,_=d*a,b=d*u,R=[-o+E,-l+b,0],B=[-o+E,l-b,0],D=[-o+_,l-b,0],z=[-o+_,-l+b,0];return this.addTriangle(0,z,B,R),this.addTriangle(9,z,D,B),R=[o-E,-l+b,0],B=[o-E,l-b,0],D=[o-_,l-b,0],z=[o-_,-l+b,0],this.addTriangle(18,R,B,z),this.addTriangle(27,B,D,z),R=[-o+E,-l+p,0],B=[-o+E,b-l,0],D=[o-E,b-l,0],z=[o-E,-l+p,0],this.addTriangle(36,z,B,R),this.addTriangle(45,z,D,B),R=[-o+E,l-p,0],B=[-o+E,l-b,0],D=[o-E,l-b,0],z=[o-E,l-p,0],this.addTriangle(54,R,B,z),this.addTriangle(63,B,D,z),!0}return!1}},{key:"drawBorder",value:function(e,r,s){this.generateBorder(e,r,s)&&(this.gl.useProgram(this.shaderProgram),this.gl.bindBuffer(this.gl.ARRAY_BUFFER,this.vertexBuf),this.gl.bufferData(this.gl.ARRAY_BUFFER,this.positions,this.gl.STATIC_DRAW),this.gl.vertexAttribPointer(this.aPosLoc,3,this.gl.FLOAT,!1,0,0),this.gl.enableVertexAttribArray(this.aPosLoc),this.gl.uniform4fv(this.colorLoc,e),this.gl.blendFunc(this.gl.SRC_ALPHA,this.gl.ONE_MINUS_SRC_ALPHA),this.gl.drawArrays(this.gl.TRIANGLES,0,this.positions.length/3))}}]),h})()}),"./src/rendering/sprites/darkenCenter.js":(function(t,w,f){"use strict";f.r(w),f.d(w,"default",function(){return v});var y=f("./src/rendering/shaders/shaderUtils.js");function P(h,i){if(!(h instanceof i))throw new TypeError("Cannot call a class as a function")}function T(h,i){for(var e=0;e<i.length;e++){var r=i[e];r.enumerable=r.enumerable||!1,r.configurable=!0,"value"in r&&(r.writable=!0),Object.defineProperty(h,r.key,r)}}function x(h,i,e){return i&&T(h.prototype,i),e&&T(h,e),h}var v=(function(){function h(i,e){P(this,h),this.gl=i,this.aspectx=e.aspectx,this.aspecty=e.aspecty,this.invAspectx=1/this.aspectx,this.invAspecty=1/this.aspecty,this.generatePositions(),this.colors=new Float32Array([0,0,0,3/32,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0]),this.positionVertexBuf=this.gl.createBuffer(),this.colorVertexBuf=this.gl.createBuffer(),this.floatPrecision=y.default.getFragmentFloatPrecision(this.gl),this.createShader()}return x(h,[{key:"updateGlobals",value:function(e){this.aspectx=e.aspectx,this.aspecty=e.aspecty,this.invAspectx=1/this.aspectx,this.invAspecty=1/this.aspecty,this.generatePositions()}},{key:"generatePositions",value:function(){var e=.05;this.positions=new Float32Array([0,0,0,-e*this.aspecty,0,0,0,-e,0,e*this.aspecty,0,0,0,e,0,-e*this.aspecty,0,0])}},{key:"createShader",value:function(){this.shaderProgram=this.gl.createProgram();var e=this.gl.createShader(this.gl.VERTEX_SHADER);this.gl.shaderSource(e,`#version 300 es
                                      in vec3 aPos;
                                      in vec4 aColor;
                                      out vec4 vColor;
                                      void main(void) {
                                        vColor = aColor;
                                        gl_Position = vec4(aPos, 1.0);
                                      }`),this.gl.compileShader(e);var r=this.gl.createShader(this.gl.FRAGMENT_SHADER);this.gl.shaderSource(r,`#version 300 es
                                      precision `.concat(this.floatPrecision,` float;
                                      precision highp int;
                                      precision mediump sampler2D;
                                      in vec4 vColor;
                                      out vec4 fragColor;
                                      void main(void) {
                                        fragColor = vColor;
                                      }`)),this.gl.compileShader(r),this.gl.attachShader(this.shaderProgram,e),this.gl.attachShader(this.shaderProgram,r),this.gl.linkProgram(this.shaderProgram),this.aPosLocation=this.gl.getAttribLocation(this.shaderProgram,"aPos"),this.aColorLocation=this.gl.getAttribLocation(this.shaderProgram,"aColor")}},{key:"drawDarkenCenter",value:function(e){e.darken_center!==0&&(this.gl.useProgram(this.shaderProgram),this.gl.bindBuffer(this.gl.ARRAY_BUFFER,this.positionVertexBuf),this.gl.bufferData(this.gl.ARRAY_BUFFER,this.positions,this.gl.STATIC_DRAW),this.gl.vertexAttribPointer(this.aPosLocation,3,this.gl.FLOAT,!1,0,0),this.gl.enableVertexAttribArray(this.aPosLocation),this.gl.bindBuffer(this.gl.ARRAY_BUFFER,this.colorVertexBuf),this.gl.bufferData(this.gl.ARRAY_BUFFER,this.colors,this.gl.STATIC_DRAW),this.gl.vertexAttribPointer(this.aColorLocation,4,this.gl.FLOAT,!1,0,0),this.gl.enableVertexAttribArray(this.aColorLocation),this.gl.blendFunc(this.gl.SRC_ALPHA,this.gl.ONE_MINUS_SRC_ALPHA),this.gl.drawArrays(this.gl.TRIANGLE_FAN,0,this.positions.length/3))}}]),h})()}),"./src/rendering/text/titleText.js":(function(t,w,f){"use strict";f.r(w),f.d(w,"default",function(){return v});var y=f("./src/rendering/shaders/shaderUtils.js");function P(h,i){if(!(h instanceof i))throw new TypeError("Cannot call a class as a function")}function T(h,i){for(var e=0;e<i.length;e++){var r=i[e];r.enumerable=r.enumerable||!1,r.configurable=!0,"value"in r&&(r.writable=!0),Object.defineProperty(h,r.key,r)}}function x(h,i,e){return i&&T(h.prototype,i),e&&T(h,e),h}var v=(function(){function h(i){var e=arguments.length>1&&arguments[1]!==void 0?arguments[1]:{};P(this,h),this.gl=i,this.texsizeX=e.texsizeX,this.texsizeY=e.texsizeY,this.aspectx=e.aspectx,this.aspecty=e.aspecty,this.invAspectx=1/this.aspectx,this.invAspecty=1/this.aspecty,this.buildPositions(),this.textTexture=this.gl.createTexture(),this.indexBuf=i.createBuffer(),this.positionVertexBuf=this.gl.createBuffer(),this.vertexBuf=this.gl.createBuffer(),this.canvas=document.createElement("canvas"),this.canvas.width=this.texsizeX,this.canvas.height=this.texsizeY,this.context2D=this.canvas.getContext("2d"),this.floatPrecision=y.default.getFragmentFloatPrecision(this.gl),this.createShader()}return x(h,[{key:"generateTitleTexture",value:function(e){this.context2D.clearRect(0,0,this.texsizeX,this.texsizeY),this.fontSize=Math.floor(16*(this.texsizeX/256)),this.fontSize=Math.max(this.fontSize,6),this.context2D.font="italic ".concat(this.fontSize,"px Times New Roman");var r=e,s=this.context2D.measureText(r).width;if(s>this.texsizeX){var a=.91*(this.texsizeX/s);r="".concat(r.substring(0,Math.floor(r.length*a)),"..."),s=this.context2D.measureText(r).width}this.context2D.fillStyle="#FFFFFF",this.context2D.fillText(r,(this.texsizeX-s)/2,this.texsizeY/2);var u=new Uint8Array(this.context2D.getImageData(0,0,this.texsizeX,this.texsizeY).data.buffer);this.gl.pixelStorei(this.gl.UNPACK_FLIP_Y_WEBGL,!0),this.gl.bindTexture(this.gl.TEXTURE_2D,this.textTexture),this.gl.texImage2D(this.gl.TEXTURE_2D,0,this.gl.RGBA,this.texsizeX,this.texsizeY,0,this.gl.RGBA,this.gl.UNSIGNED_BYTE,u),this.gl.texParameteri(this.gl.TEXTURE_2D,this.gl.TEXTURE_MAG_FILTER,this.gl.LINEAR),this.gl.texParameteri(this.gl.TEXTURE_2D,this.gl.TEXTURE_MIN_FILTER,this.gl.LINEAR_MIPMAP_LINEAR),this.gl.texParameteri(this.gl.TEXTURE_2D,this.gl.TEXTURE_WRAP_S,this.gl.CLAMP_TO_EDGE),this.gl.texParameteri(this.gl.TEXTURE_2D,this.gl.TEXTURE_WRAP_T,this.gl.CLAMP_TO_EDGE),this.gl.generateMipmap(this.gl.TEXTURE_2D),this.gl.bindTexture(this.gl.TEXTURE_2D,null)}},{key:"updateGlobals",value:function(e){this.texsizeX=e.texsizeX,this.texsizeY=e.texsizeY,this.aspectx=e.aspectx,this.aspecty=e.aspecty,this.invAspectx=1/this.aspectx,this.invAspecty=1/this.aspecty,this.canvas.width=this.texsizeX,this.canvas.height=this.texsizeY}},{key:"buildPositions",value:function(){for(var e=2,r=2,s=e/2,a=r/2,u=15,o=7,l=u+1,n=o+1,d=e/u,E=r/o,p=[],_=0;_<n;_++)for(var b=_*E-a,R=0;R<l;R++){var B=R*d-s;p.push(B,-b,0)}for(var D=[],z=0;z<o;z++)for(var q=0;q<u;q++){var g=q+l*z,m=q+l*(z+1),c=q+1+l*(z+1),A=q+1+l*z;D.push(g,m,A),D.push(m,c,A)}this.vertices=new Float32Array(p),this.indices=new Uint16Array(D)}},{key:"createShader",value:function(){this.shaderProgram=this.gl.createProgram();var e=this.gl.createShader(this.gl.VERTEX_SHADER);this.gl.shaderSource(e,`#version 300 es
       const vec2 halfmad = vec2(0.5);
       in vec2 aPos;
       in vec2 aUv;
       out vec2 uv_orig;
       out vec2 uv;
       void main(void) {
         gl_Position = vec4(aPos, 0.0, 1.0);
         uv_orig = aPos * halfmad + halfmad;
         uv = aUv;
       }`),this.gl.compileShader(e);var r=this.gl.createShader(this.gl.FRAGMENT_SHADER);this.gl.shaderSource(r,`#version 300 es
       precision `.concat(this.floatPrecision,` float;
       precision highp int;
       precision mediump sampler2D;

       in vec2 uv_orig;
       in vec2 uv;
       out vec4 fragColor;
       uniform sampler2D uTexture;
       uniform float textColor;

       void main(void) {
         fragColor = texture(uTexture, uv) * vec4(textColor);
       }`)),this.gl.compileShader(r),this.gl.attachShader(this.shaderProgram,e),this.gl.attachShader(this.shaderProgram,r),this.gl.linkProgram(this.shaderProgram),this.positionLocation=this.gl.getAttribLocation(this.shaderProgram,"aPos"),this.uvLocation=this.gl.getAttribLocation(this.shaderProgram,"aUv"),this.textureLoc=this.gl.getUniformLocation(this.shaderProgram,"uTexture"),this.textColorLoc=this.gl.getUniformLocation(this.shaderProgram,"textColor")}},{key:"generateUvs",value:function(e,r,s){for(var a=15,u=7,o=a+1,l=u+1,n=[],d=.75,E=0;E<l;E++)for(var p=0;p<o;p++){var _=p/a,b=(E/u-.5)*d+.5,R=_*2-1,B=b*2-1;e>=1&&(B+=1/this.texsizeY),n.push(R,r?B:-B)}for(var D=Math.max(0,1-e*1.5),z=Math.pow(D,1.8)*1.3,q=0;q<l;q++)for(var g=0;g<o;g++){var m=q*o+g;n[m]+=z*.07*Math.sin(s.time*.31+n[m]*.39-n[m+1]*1.94),n[m]+=z*.044*Math.sin(s.time*.81-n[m]*1.91+n[m+1]*.27),n[m]+=z*.061*Math.sin(s.time*1.31+n[m]*.61+n[m+1]*.74),n[m+1]+=z*.061*Math.sin(s.time*.37+n[m]*1.83+n[m+1]*.69),n[m+1]+=z*.07*Math.sin(s.time*.67+n[m]*.42-n[m+1]*1.39),n[m+1]+=z*.087*Math.sin(s.time*1.07+n[m]*3.55+n[m+1]*.89)}for(var c=1.01/(Math.pow(e,.21)+.01),A=0;A<n.length/2;A++)n[A*2]*=c,n[A*2+1]*=c*this.invAspecty,n[A*2]=(n[A*2]+1)/2,n[A*2+1]=(n[A*2+1]+1)/2;return new Float32Array(n)}},{key:"renderTitle",value:function(e,r,s){this.gl.useProgram(this.shaderProgram);var a=this.generateUvs(e,r,s);this.gl.bindBuffer(this.gl.ELEMENT_ARRAY_BUFFER,this.indexBuf),this.gl.bufferData(this.gl.ELEMENT_ARRAY_BUFFER,this.indices,this.gl.STATIC_DRAW),this.gl.bindBuffer(this.gl.ARRAY_BUFFER,this.positionVertexBuf),this.gl.bufferData(this.gl.ARRAY_BUFFER,this.vertices,this.gl.STATIC_DRAW),this.gl.vertexAttribPointer(this.positionLocation,3,this.gl.FLOAT,!1,0,0),this.gl.enableVertexAttribArray(this.positionLocation),this.gl.bindBuffer(this.gl.ARRAY_BUFFER,this.vertexBuf),this.gl.bufferData(this.gl.ARRAY_BUFFER,a,this.gl.STATIC_DRAW),this.gl.vertexAttribPointer(this.uvLocation,2,this.gl.FLOAT,!1,0,0),this.gl.enableVertexAttribArray(this.uvLocation),this.gl.activeTexture(this.gl.TEXTURE0),this.gl.bindTexture(this.gl.TEXTURE_2D,this.textTexture),this.gl.uniform1i(this.textureLoc,0),this.gl.uniform1f(this.textColorLoc,Math.pow(e,.3)),this.gl.blendFunc(this.gl.SRC_ALPHA,this.gl.ONE_MINUS_SRC_ALPHA),this.gl.drawElements(this.gl.TRIANGLES,this.indices.length,this.gl.UNSIGNED_SHORT,0)}}]),h})()}),"./src/rendering/waves/basicWaveform.js":(function(t,w,f){"use strict";f.r(w),f.d(w,"default",function(){return h});var y=f("./src/rendering/shaders/shaderUtils.js"),P=f("./src/rendering/waves/waveUtils.js");function T(i,e){if(!(i instanceof e))throw new TypeError("Cannot call a class as a function")}function x(i,e){for(var r=0;r<e.length;r++){var s=e[r];s.enumerable=s.enumerable||!1,s.configurable=!0,"value"in s&&(s.writable=!0),Object.defineProperty(i,s.key,s)}}function v(i,e,r){return e&&x(i.prototype,e),r&&x(i,r),i}var h=(function(){function i(e){var r=arguments.length>1&&arguments[1]!==void 0?arguments[1]:{};T(this,i),this.gl=e;var s=512;this.positions=new Float32Array(s*3),this.positions2=new Float32Array(s*3),this.oldPositions=new Float32Array(s*3),this.oldPositions2=new Float32Array(s*3),this.smoothedPositions=new Float32Array((s*2-1)*3),this.smoothedPositions2=new Float32Array((s*2-1)*3),this.color=[0,0,0,1],this.texsizeX=r.texsizeX,this.texsizeY=r.texsizeY,this.aspectx=r.aspectx,this.aspecty=r.aspecty,this.invAspectx=1/this.aspectx,this.invAspecty=1/this.aspecty,this.floatPrecision=y.default.getFragmentFloatPrecision(this.gl),this.createShader(),this.vertexBuf=this.gl.createBuffer()}return v(i,[{key:"updateGlobals",value:function(r){this.texsizeX=r.texsizeX,this.texsizeY=r.texsizeY,this.aspectx=r.aspectx,this.aspecty=r.aspecty,this.invAspectx=1/this.aspectx,this.invAspecty=1/this.aspecty}},{key:"createShader",value:function(){this.shaderProgram=this.gl.createProgram();var r=this.gl.createShader(this.gl.VERTEX_SHADER);this.gl.shaderSource(r,`#version 300 es
                                      in vec3 aPos;
                                      uniform vec2 thickOffset;
                                      void main(void) {
                                        gl_Position = vec4(aPos + vec3(thickOffset, 0.0), 1.0);
                                      }`),this.gl.compileShader(r);var s=this.gl.createShader(this.gl.FRAGMENT_SHADER);this.gl.shaderSource(s,`#version 300 es
                                      precision `.concat(this.floatPrecision,` float;
                                      precision highp int;
                                      precision mediump sampler2D;
                                      out vec4 fragColor;
                                      uniform vec4 u_color;
                                      void main(void) {
                                        fragColor = u_color;
                                      }`)),this.gl.compileShader(s),this.gl.attachShader(this.shaderProgram,r),this.gl.attachShader(this.shaderProgram,s),this.gl.linkProgram(this.shaderProgram),this.aPosLoc=this.gl.getAttribLocation(this.shaderProgram,"aPos"),this.colorLoc=this.gl.getUniformLocation(this.shaderProgram,"u_color"),this.thickOffsetLoc=this.gl.getUniformLocation(this.shaderProgram,"thickOffset")}},{key:"generateWaveform",value:function(r,s,a,u,o){var l=o.wave_a,n=(o.bass+o.mid+o.treb)/3;if(n>-.01&&l>.001&&a.length>0){var d=i.processWaveform(a,o),E=i.processWaveform(u,o),p=Math.floor(o.wave_mode)%8,_=Math.floor(o.old_wave_mode)%8,b=o.wave_x*2-1,R=o.wave_y*2-1;this.numVert=0,this.oldNumVert=0;for(var B=r&&p!==_?2:1,D=0;D<B;D++){var z=D===0?p:_,q=o.wave_mystery;(z===0||z===1||z===4)&&(q<-1||q>1)&&(q=q*.5+.5,q-=Math.floor(q),q=Math.abs(q),q=q*2-1);var g=void 0,m=void 0,c=void 0;if(D===0?(m=this.positions,c=this.positions2):(m=this.oldPositions,c=this.oldPositions2),l=o.wave_a,z===0){if(o.modwavealphabyvolume>0){var A=o.modwavealphaend-o.modwavealphastart;l*=(n-o.modwavealphastart)/A}l=Math.clamp(l,0,1),g=Math.floor(d.length/2)+1;for(var U=1/(g-1),M=Math.floor((d.length-g)/2),C=0;C<g-1;C++){var L=.5+.4*E[C+M]+q,I=C*U*2*Math.PI+o.time*.2;if(C<g/10){var F=C/(g*.1);F=.5-.5*Math.cos(F*Math.PI);var Q=.5+.4*E[C+g+M]+q;L=(1-F)*Q+L*F}m[C*3+0]=L*Math.cos(I)*this.aspecty+b,m[C*3+1]=L*Math.sin(I)*this.aspectx+R,m[C*3+2]=0}m[(g-1)*3+0]=m[0],m[(g-1)*3+1]=m[1],m[(g-1)*3+2]=0}else if(z===1){if(l*=1.25,o.modwavealphabyvolume>0){var H=o.modwavealphaend-o.modwavealphastart;l*=(n-o.modwavealphastart)/H}l=Math.clamp(l,0,1),g=Math.floor(d.length/2);for(var N=0;N<g;N++){var W=.53+.43*E[N]+q,G=d[N+32]*.5*Math.PI+o.time*2.3;m[N*3+0]=W*Math.cos(G)*this.aspecty+b,m[N*3+1]=W*Math.sin(G)*this.aspectx+R,m[N*3+2]=0}}else if(z===2){if(this.texsizeX<1024?l*=.09:this.texsizeX>=1024&&this.texsizeX<2048?l*=.11:l*=.13,o.modwavealphabyvolume>0){var it=o.modwavealphaend-o.modwavealphastart;l*=(n-o.modwavealphastart)/it}l=Math.clamp(l,0,1),g=d.length;for(var V=0;V<d.length;V++)m[V*3+0]=E[V]*this.aspecty+b,m[V*3+1]=d[(V+32)%d.length]*this.aspectx+R,m[V*3+2]=0}else if(z===3){if(this.texsizeX<1024?l*=.15:this.texsizeX>=1024&&this.texsizeX<2048?l*=.22:l*=.33,l*=1.3,l*=o.treb*o.treb,o.modwavealphabyvolume>0){var k=o.modwavealphaend-o.modwavealphastart;l*=(n-o.modwavealphastart)/k}l=Math.clamp(l,0,1),g=d.length;for(var j=0;j<d.length;j++)m[j*3+0]=E[j]*this.aspecty+b,m[j*3+1]=d[(j+32)%d.length]*this.aspectx+R,m[j*3+2]=0}else if(z===4){if(o.modwavealphabyvolume>0){var X=o.modwavealphaend-o.modwavealphastart;l*=(n-o.modwavealphastart)/X}l=Math.clamp(l,0,1),g=d.length,g>this.texsizeX/3&&(g=Math.floor(this.texsizeX/3));for(var O=1/g,J=Math.floor((d.length-g)/2),rt=.45+.5*(q*.5+.5),et=1-rt,K=0;K<g;K++){var Z=2*K*O+(b-1)+E[(K+25+J)%d.length]*.44,nt=d[K+J]*.47+R;K>1&&(Z=Z*et+rt*(m[(K-1)*3+0]*2-m[(K-2)*3+0]),nt=nt*et+rt*(m[(K-1)*3+1]*2-m[(K-2)*3+1])),m[K*3+0]=Z,m[K*3+1]=nt,m[K*3+2]=0}}else if(z===5){if(this.texsizeX<1024?l*=.09:this.texsizeX>=1024&&this.texsizeX<2048?l*=.11:l*=.13,o.modwavealphabyvolume>0){var vt=o.modwavealphaend-o.modwavealphastart;l*=(n-o.modwavealphastart)/vt}l=Math.clamp(l,0,1);var tt=Math.cos(o.time*.3),ot=Math.sin(o.time*.3);g=d.length;for(var st=0;st<d.length;st++){var lt=(st+32)%d.length,at=E[st]*d[lt]+d[st]*E[lt],Mt=E[st]*E[st]-d[lt]*d[lt];m[st*3+0]=(at*tt-Mt*ot)*(this.aspecty+b),m[st*3+1]=(at*ot+Mt*tt)*(this.aspectx+R),m[st*3+2]=0}}else if(z===6||z===7){if(o.modwavealphabyvolume>0){var Kt=o.modwavealphaend-o.modwavealphastart;l*=(n-o.modwavealphastart)/Kt}l=Math.clamp(l,0,1),g=Math.floor(d.length/2),g>this.texsizeX/3&&(g=Math.floor(this.texsizeX/3));for(var Rt=Math.floor((d.length-g)/2),_t=Math.PI*.5*q,mt=Math.cos(_t),ct=Math.sin(_t),$=[b*Math.cos(_t+Math.PI*.5)-mt*3,b*Math.cos(_t+Math.PI*.5)+mt*3],Y=[b*Math.sin(_t+Math.PI*.5)-ct*3,b*Math.sin(_t+Math.PI*.5)+ct*3],S=0;S<2;S++)for(var qt=0;qt<4;qt++){var ft=void 0,At=!1;switch(qt){case 0:$[S]>1.1&&(ft=(1.1-$[1-S])/($[S]-$[1-S]),At=!0);break;case 1:$[S]<-1.1&&(ft=(-1.1-$[1-S])/($[S]-$[1-S]),At=!0);break;case 2:Y[S]>1.1&&(ft=(1.1-Y[1-S])/(Y[S]-Y[1-S]),At=!0);break;case 3:Y[S]<-1.1&&(ft=(-1.1-Y[1-S])/(Y[S]-Y[1-S]),At=!0);break;default:}if(At){var Ct=$[S]-$[1-S],gt=Y[S]-Y[1-S];$[S]=$[1-S]+Ct*ft,Y[S]=Y[1-S]+gt*ft}}mt=($[1]-$[0])/g,ct=(Y[1]-Y[0])/g;var te=Math.atan2(ct,mt),Yt=Math.cos(te+Math.PI*.5),Gt=Math.sin(te+Math.PI*.5);if(z===6)for(var dt=0;dt<g;dt++){var ee=d[dt+Rt];m[dt*3+0]=$[0]+mt*dt+Yt*.25*ee,m[dt*3+1]=Y[0]+ct*dt+Gt*.25*ee,m[dt*3+2]=0}else if(z===7){for(var It=Math.pow(R*.5+.5,2),xt=0;xt<g;xt++){var ie=d[xt+Rt];m[xt*3+0]=$[0]+mt*xt+Yt*(.25*ie+It),m[xt*3+1]=Y[0]+ct*xt+Gt*(.25*ie+It),m[xt*3+2]=0}for(var pt=0;pt<g;pt++){var re=E[pt+Rt];c[pt*3+0]=$[0]+mt*pt+Yt*(.25*re-It),c[pt*3+1]=Y[0]+ct*pt+Gt*(.25*re-It),c[pt*3+2]=0}}}D===0?(this.positions=m,this.positions2=c,this.numVert=g,this.alpha=l):(this.oldPositions=m,this.oldPositions2=c,this.oldNumVert=g,this.oldAlpha=l)}var ht=.5-.5*Math.cos(s*Math.PI),ut=1-ht;this.oldNumVert>0&&(l=ht*this.alpha+ut*this.oldAlpha);var Ht=Math.clamp(o.wave_r,0,1),Jt=Math.clamp(o.wave_g,0,1),Vt=Math.clamp(o.wave_b,0,1);if(o.wave_brighten!==0){var Xt=Math.max(Ht,Jt,Vt);Xt>.01&&(Ht/=Xt,Jt/=Xt,Vt/=Xt)}if(this.color=[Ht,Jt,Vt,l],this.oldNumVert>0)if(p===7){for(var se=(this.oldNumVert-1)/(this.numVert*2),bt=0;bt<this.numVert;bt++){var ne=bt*se,wt=Math.floor(ne),St=ne-wt,ce=this.oldPositions[wt*3+0]*(1-St)+this.oldPositions[(wt+1)*3+0]*St,fe=this.oldPositions[wt*3+1]*(1-St)+this.oldPositions[(wt+1)*3+1]*St;this.positions[bt*3+0]=this.positions[bt*3+0]*ht+ce*ut,this.positions[bt*3+1]=this.positions[bt*3+1]*ht+fe*ut,this.positions[bt*3+2]=0}for(var yt=0;yt<this.numVert;yt++){var ae=(yt+this.numVert)*se,Lt=Math.floor(ae),Ot=ae-Lt,ge=this.oldPositions[Lt*3+0]*(1-Ot)+this.oldPositions[(Lt+1)*3+0]*Ot,_e=this.oldPositions[Lt*3+1]*(1-Ot)+this.oldPositions[(Lt+1)*3+1]*Ot;this.positions2[yt*3+0]=this.positions2[yt*3+0]*ht+ge*ut,this.positions2[yt*3+1]=this.positions2[yt*3+1]*ht+_e*ut,this.positions2[yt*3+2]=0}}else if(_===7){for(var zt=this.numVert/2,he=(this.oldNumVert-1)/zt,Tt=0;Tt<zt;Tt++){var oe=Tt*he,Ut=Math.floor(oe),Nt=oe-Ut,Ae=this.oldPositions[Ut*3+0]*(1-Nt)+this.oldPositions[(Ut+1)*3+0]*Nt,de=this.oldPositions[Ut*3+1]*(1-Nt)+this.oldPositions[(Ut+1)*3+1]*Nt;this.positions[Tt*3+0]=this.positions[Tt*3+0]*ht+Ae*ut,this.positions[Tt*3+1]=this.positions[Tt*3+1]*ht+de*ut,this.positions[Tt*3+2]=0}for(var Et=0;Et<zt;Et++){var le=Et*he,Bt=Math.floor(le),Ft=le-Bt,xe=this.oldPositions2[Bt*3+0]*(1-Ft)+this.oldPositions2[(Bt+1)*3+0]*Ft,pe=this.oldPositions2[Bt*3+1]*(1-Ft)+this.oldPositions2[(Bt+1)*3+1]*Ft;this.positions2[Et*3+0]=this.positions[(Et+zt)*3+0]*ht+xe*ut,this.positions2[Et*3+1]=this.positions[(Et+zt)*3+1]*ht+pe*ut,this.positions2[Et*3+2]=0}}else for(var be=(this.oldNumVert-1)/this.numVert,Pt=0;Pt<this.numVert;Pt++){var ue=Pt*be,Dt=Math.floor(ue),kt=ue-Dt,ye=this.oldPositions[Dt*3+0]*(1-kt)+this.oldPositions[(Dt+1)*3+0]*kt,Te=this.oldPositions[Dt*3+1]*(1-kt)+this.oldPositions[(Dt+1)*3+1]*kt;this.positions[Pt*3+0]=this.positions[Pt*3+0]*ht+ye*ut,this.positions[Pt*3+1]=this.positions[Pt*3+1]*ht+Te*ut,this.positions[Pt*3+2]=0}for(var Qt=0;Qt<this.numVert;Qt++)this.positions[Qt*3+1]=-this.positions[Qt*3+1];if(this.smoothedNumVert=this.numVert*2-1,P.default.smoothWave(this.positions,this.smoothedPositions,this.numVert),p===7||_===7){for(var Wt=0;Wt<this.numVert;Wt++)this.positions2[Wt*3+1]=-this.positions2[Wt*3+1];P.default.smoothWave(this.positions2,this.smoothedPositions2,this.numVert)}return!0}return!1}},{key:"drawBasicWaveform",value:function(r,s,a,u,o){if(this.generateWaveform(r,s,a,u,o)){this.gl.useProgram(this.shaderProgram),this.gl.bindBuffer(this.gl.ARRAY_BUFFER,this.vertexBuf),this.gl.bufferData(this.gl.ARRAY_BUFFER,this.smoothedPositions,this.gl.STATIC_DRAW),this.gl.vertexAttribPointer(this.aPosLoc,3,this.gl.FLOAT,!1,0,0),this.gl.enableVertexAttribArray(this.aPosLoc),this.gl.uniform4fv(this.colorLoc,this.color);var l=1;(o.wave_thick!==0||o.wave_dots!==0)&&(l=4),o.additivewave!==0?this.gl.blendFunc(this.gl.SRC_ALPHA,this.gl.ONE):this.gl.blendFunc(this.gl.SRC_ALPHA,this.gl.ONE_MINUS_SRC_ALPHA);for(var n=o.wave_dots!==0?this.gl.POINTS:this.gl.LINE_STRIP,d=0;d<l;d++){var E=2;d===0?this.gl.uniform2fv(this.thickOffsetLoc,[0,0]):d===1?this.gl.uniform2fv(this.thickOffsetLoc,[E/this.texsizeX,0]):d===2?this.gl.uniform2fv(this.thickOffsetLoc,[0,E/this.texsizeY]):d===3&&this.gl.uniform2fv(this.thickOffsetLoc,[E/this.texsizeX,E/this.texsizeY]),this.gl.drawArrays(n,0,this.smoothedNumVert)}var p=Math.floor(o.wave_mode)%8;if(p===7){this.gl.bindBuffer(this.gl.ARRAY_BUFFER,this.vertexBuf),this.gl.bufferData(this.gl.ARRAY_BUFFER,this.smoothedPositions2,this.gl.STATIC_DRAW),this.gl.vertexAttribPointer(this.aPosLoc,3,this.gl.FLOAT,!1,0,0),this.gl.enableVertexAttribArray(this.aPosLoc);for(var _=0;_<l;_++){var b=2;_===0?this.gl.uniform2fv(this.thickOffsetLoc,[0,0]):_===1?this.gl.uniform2fv(this.thickOffsetLoc,[b/this.texsizeX,0]):_===2?this.gl.uniform2fv(this.thickOffsetLoc,[0,b/this.texsizeY]):_===3&&this.gl.uniform2fv(this.thickOffsetLoc,[b/this.texsizeX,b/this.texsizeY]),this.gl.drawArrays(n,0,this.smoothedNumVert)}}}}}],[{key:"processWaveform",value:function(r,s){var a=[],u=s.wave_scale/128,o=s.wave_smoothing,l=u*(1-o);a.push(r[0]*u);for(var n=1;n<r.length;n++)a.push(r[n]*l+a[n-1]*o);return a}}]),i})()}),"./src/rendering/waves/customWaveform.js":(function(t,w,f){"use strict";f.r(w),f.d(w,"default",function(){return i});var y=f("./src/utils.js"),P=f("./src/rendering/shaders/shaderUtils.js"),T=f("./src/rendering/waves/waveUtils.js");function x(e,r){if(!(e instanceof r))throw new TypeError("Cannot call a class as a function")}function v(e,r){for(var s=0;s<r.length;s++){var a=r[s];a.enumerable=a.enumerable||!1,a.configurable=!0,"value"in a&&(a.writable=!0),Object.defineProperty(e,a.key,a)}}function h(e,r,s){return r&&v(e.prototype,r),s&&v(e,s),e}var i=(function(){function e(r,s,a){x(this,e),this.index=r,this.gl=s;var u=512;this.pointsData=[new Float32Array(u),new Float32Array(u)],this.positions=new Float32Array(u*3),this.colors=new Float32Array(u*4),this.smoothedPositions=new Float32Array((u*2-1)*3),this.smoothedColors=new Float32Array((u*2-1)*4),this.texsizeX=a.texsizeX,this.texsizeY=a.texsizeY,this.mesh_width=a.mesh_width,this.mesh_height=a.mesh_height,this.aspectx=a.aspectx,this.aspecty=a.aspecty,this.invAspectx=1/this.aspectx,this.invAspecty=1/this.aspecty,this.positionVertexBuf=this.gl.createBuffer(),this.colorVertexBuf=this.gl.createBuffer(),this.floatPrecision=P.default.getFragmentFloatPrecision(this.gl),this.createShader()}return h(e,[{key:"updateGlobals",value:function(s){this.texsizeX=s.texsizeX,this.texsizeY=s.texsizeY,this.mesh_width=s.mesh_width,this.mesh_height=s.mesh_height,this.aspectx=s.aspectx,this.aspecty=s.aspecty,this.invAspectx=1/this.aspectx,this.invAspecty=1/this.aspecty}},{key:"createShader",value:function(){this.shaderProgram=this.gl.createProgram();var s=this.gl.createShader(this.gl.VERTEX_SHADER);this.gl.shaderSource(s,`#version 300 es
                                      uniform float uSize;
                                      uniform vec2 thickOffset;
                                      in vec3 aPos;
                                      in vec4 aColor;
                                      out vec4 vColor;
                                      void main(void) {
                                        vColor = aColor;
                                        gl_PointSize = uSize;
                                        gl_Position = vec4(aPos + vec3(thickOffset, 0.0), 1.0);
                                      }`),this.gl.compileShader(s);var a=this.gl.createShader(this.gl.FRAGMENT_SHADER);this.gl.shaderSource(a,`#version 300 es
                                      precision `.concat(this.floatPrecision,` float;
                                      precision highp int;
                                      precision mediump sampler2D;
                                      in vec4 vColor;
                                      out vec4 fragColor;
                                      void main(void) {
                                        fragColor = vColor;
                                      }`)),this.gl.compileShader(a),this.gl.attachShader(this.shaderProgram,s),this.gl.attachShader(this.shaderProgram,a),this.gl.linkProgram(this.shaderProgram),this.aPosLocation=this.gl.getAttribLocation(this.shaderProgram,"aPos"),this.aColorLocation=this.gl.getAttribLocation(this.shaderProgram,"aColor"),this.sizeLoc=this.gl.getUniformLocation(this.shaderProgram,"uSize"),this.thickOffsetLoc=this.gl.getUniformLocation(this.shaderProgram,"thickOffset")}},{key:"generateWaveform",value:function(s,a,u,o,l,n,d,E){if(d.baseVals.enabled!==0&&s.length>0){var p=Object.assign({},n.mdVSWaves[this.index],n.mdVSFrameMapWaves[this.index],n.mdVSQAfterFrame,n.mdVSTWaveInits[this.index],l),_=d.frame_eqs(p),b=512;Object.prototype.hasOwnProperty.call(_,"samples")?this.samples=_.samples:this.samples=b,this.samples>b&&(this.samples=b),this.samples=Math.floor(this.samples);var R=Math.floor(_.sep),B=_.scaling,D=_.spectrum,z=_.smoothing,q=_.usedots,g=_.r,m=_.g,c=_.b,A=_.a,U=n.mdVS.wave_scale;if(this.samples-=R,this.samples>=2||q!==0&&this.samples>=1){var M=D!==0,C=(M?.15:.004)*B*U,L=M?u:s,I=M?o:a,F=M?0:Math.floor((b-this.samples)/2-R/2),Q=M?0:Math.floor((b-this.samples)/2+R/2),H=M?(b-R)/this.samples:1,N=Math.pow(z*.98,.5),W=1-N;this.pointsData[0][0]=L[F],this.pointsData[1][0]=I[Q];for(var G=1;G<this.samples;G++){var it=L[Math.floor(G*H+F)],V=I[Math.floor(G*H+Q)];this.pointsData[0][G]=it*W+this.pointsData[0][G-1]*N,this.pointsData[1][G]=V*W+this.pointsData[1][G-1]*N}for(var k=this.samples-2;k>=0;k--)this.pointsData[0][k]=this.pointsData[0][k]*W+this.pointsData[0][k+1]*N,this.pointsData[1][k]=this.pointsData[1][k]*W+this.pointsData[1][k+1]*N;for(var j=0;j<this.samples;j++)this.pointsData[0][j]*=C,this.pointsData[1][j]*=C;for(var X=0;X<this.samples;X++){var O=this.pointsData[0][X],J=this.pointsData[1][X];_.sample=X/(this.samples-1),_.value1=O,_.value2=J,_.x=.5+O,_.y=.5+J,_.r=g,_.g=m,_.b=c,_.a=A,d.point_eqs!==""&&(_=d.point_eqs(_));var rt=(_.x*2-1)*this.invAspectx,et=(_.y*-2+1)*this.invAspecty,K=_.r,Z=_.g,nt=_.b,vt=_.a;this.positions[X*3+0]=rt,this.positions[X*3+1]=et,this.positions[X*3+2]=0,this.colors[X*4+0]=K,this.colors[X*4+1]=Z,this.colors[X*4+2]=nt,this.colors[X*4+3]=vt*E}var tt=n.mdVSUserKeysWaves[this.index],ot=y.default.pick(_,tt);return n.mdVSFrameMapWaves[this.index]=ot,this.mdVSWaveFrame=_,q===0&&T.default.smoothWaveAndColor(this.positions,this.colors,this.smoothedPositions,this.smoothedColors,this.samples),!0}}return!1}},{key:"drawCustomWaveform",value:function(s,a,u,o,l,n,d,E){if(E&&this.generateWaveform(a,u,o,l,n,d,E,s)){this.gl.useProgram(this.shaderProgram);var p=this.mdVSWaveFrame.usedots!==0,_=this.mdVSWaveFrame.thick!==0,b=this.mdVSWaveFrame.additive!==0,R,B,D;p?(R=this.positions,B=this.colors,D=this.samples):(R=this.smoothedPositions,B=this.smoothedColors,D=this.samples*2-1),this.gl.bindBuffer(this.gl.ARRAY_BUFFER,this.positionVertexBuf),this.gl.bufferData(this.gl.ARRAY_BUFFER,R,this.gl.STATIC_DRAW),this.gl.vertexAttribPointer(this.aPosLocation,3,this.gl.FLOAT,!1,0,0),this.gl.enableVertexAttribArray(this.aPosLocation),this.gl.bindBuffer(this.gl.ARRAY_BUFFER,this.colorVertexBuf),this.gl.bufferData(this.gl.ARRAY_BUFFER,B,this.gl.STATIC_DRAW),this.gl.vertexAttribPointer(this.aColorLocation,4,this.gl.FLOAT,!1,0,0),this.gl.enableVertexAttribArray(this.aColorLocation);var z=1;p?_?this.gl.uniform1f(this.sizeLoc,2+(this.texsizeX>=1024?1:0)):this.gl.uniform1f(this.sizeLoc,1+(this.texsizeX>=1024?1:0)):(this.gl.uniform1f(this.sizeLoc,1),_&&(z=4)),b?this.gl.blendFunc(this.gl.SRC_ALPHA,this.gl.ONE):this.gl.blendFunc(this.gl.SRC_ALPHA,this.gl.ONE_MINUS_SRC_ALPHA);for(var q=p?this.gl.POINTS:this.gl.LINE_STRIP,g=0;g<z;g++){var m=2;g===0?this.gl.uniform2fv(this.thickOffsetLoc,[0,0]):g===1?this.gl.uniform2fv(this.thickOffsetLoc,[m/this.texsizeX,0]):g===2?this.gl.uniform2fv(this.thickOffsetLoc,[0,m/this.texsizeY]):g===3&&this.gl.uniform2fv(this.thickOffsetLoc,[m/this.texsizeX,m/this.texsizeY]),this.gl.drawArrays(q,0,D)}}}}]),e})()}),"./src/rendering/waves/waveUtils.js":(function(t,w,f){"use strict";f.r(w),f.d(w,"default",function(){return x});function y(v,h){if(!(v instanceof h))throw new TypeError("Cannot call a class as a function")}function P(v,h){for(var i=0;i<h.length;i++){var e=h[i];e.enumerable=e.enumerable||!1,e.configurable=!0,"value"in e&&(e.writable=!0),Object.defineProperty(v,e.key,e)}}function T(v,h,i){return h&&P(v.prototype,h),i&&P(v,i),v}var x=(function(){function v(){y(this,v)}return T(v,null,[{key:"smoothWave",value:function(i,e,r){for(var s=arguments.length>3&&arguments[3]!==void 0?arguments[3]:!1,a=-.15,u=1.15,o=1.15,l=-.15,n=1/(a+u+o+l),d=0,E=0,p,_=1,b=0;b<r-1;b++){p=_,_=Math.min(r-1,b+2);for(var R=0;R<3;R++)e[d*3+R]=i[b*3+R];if(s)for(var B=0;B<3;B++)e[(d+1)*3+B]=(a*i[E*3+B]+u*i[b*3+B]+o*i[p*3+B]+l*i[_*3+B])*n;else{for(var D=0;D<2;D++)e[(d+1)*3+D]=(a*i[E*3+D]+u*i[b*3+D]+o*i[p*3+D]+l*i[_*3+D])*n;e[(d+1)*3+2]=0}E=b,d+=2}for(var z=0;z<3;z++)e[d*3+z]=i[(r-1)*3+z]}},{key:"smoothWaveAndColor",value:function(i,e,r,s,a){for(var u=arguments.length>5&&arguments[5]!==void 0?arguments[5]:!1,o=-.15,l=1.15,n=1.15,d=-.15,E=1/(o+l+n+d),p=0,_=0,b,R=1,B=0;B<a-1;B++){b=R,R=Math.min(a-1,B+2);for(var D=0;D<3;D++)r[p*3+D]=i[B*3+D];if(u)for(var z=0;z<3;z++)r[(p+1)*3+z]=(o*i[_*3+z]+l*i[B*3+z]+n*i[b*3+z]+d*i[R*3+z])*E;else{for(var q=0;q<2;q++)r[(p+1)*3+q]=(o*i[_*3+q]+l*i[B*3+q]+n*i[b*3+q]+d*i[R*3+q])*E;r[(p+1)*3+2]=0}for(var g=0;g<4;g++)s[p*4+g]=e[B*4+g],s[(p+1)*4+g]=e[B*4+g];_=B,p+=2}for(var m=0;m<3;m++)r[p*3+m]=i[(a-1)*3+m];for(var c=0;c<4;c++)s[p*4+c]=e[(a-1)*4+c]}}]),v})()}),"./src/utils.js":(function(t,w,f){"use strict";f.r(w),f.d(w,"default",function(){return e});function y(r){return x(r)||T(r)||P()}function P(){throw new TypeError("Invalid attempt to spread non-iterable instance")}function T(r){if(Symbol.iterator in Object(r)||Object.prototype.toString.call(r)==="[object Arguments]")return Array.from(r)}function x(r){if(Array.isArray(r)){for(var s=0,a=new Array(r.length);s<r.length;s++)a[s]=r[s];return a}}function v(r,s){if(!(r instanceof s))throw new TypeError("Cannot call a class as a function")}function h(r,s){for(var a=0;a<s.length;a++){var u=s[a];u.enumerable=u.enumerable||!1,u.configurable=!0,"value"in u&&(u.writable=!0),Object.defineProperty(r,u.key,u)}}function i(r,s,a){return s&&h(r.prototype,s),a&&h(r,a),r}var e=(function(){function r(){v(this,r)}return i(r,null,[{key:"atan2",value:function(a,u){var o=Math.atan2(a,u);return o<0&&(o+=2*Math.PI),o}},{key:"cloneVars",value:function(a){return Object.assign({},a)}},{key:"range",value:function(a,u){return u===void 0?y(Array(a).keys()):Array.from({length:u-a},function(o,l){return l+a})}},{key:"pick",value:function(a,u){for(var o={},l=0;l<u.length;l++){var n=u[l];o[n]=a[n]}return o}},{key:"omit",value:function(a,u){for(var o=Object.assign({},a),l=0;l<u.length;l++){var n=u[l];delete o[n]}return o}}]),r})()}),"./src/visualizer.js":(function(t,w,f){"use strict";f.r(w),f.d(w,"default",function(){return h});var y=f("./src/audio/audioProcessor.js"),P=f("./src/rendering/renderer.js");function T(i,e){if(!(i instanceof e))throw new TypeError("Cannot call a class as a function")}function x(i,e){for(var r=0;r<e.length;r++){var s=e[r];s.enumerable=s.enumerable||!1,s.configurable=!0,"value"in s&&(s.writable=!0),Object.defineProperty(i,s.key,s)}}function v(i,e,r){return e&&x(i.prototype,e),r&&x(i,r),i}var h=(function(){function i(e,r,s){T(this,i),this.audio=new y.default(e);var a=r.getContext("webgl2",{alpha:!1,antialias:!1,depth:!1,stencil:!1,premultipliedAlpha:!1});this.baseValsDefaults={decay:.98,gammaadj:2,echo_zoom:2,echo_alpha:0,echo_orient:0,red_blue:0,brighten:0,darken:0,wrap:1,darken_center:0,solarize:0,invert:0,fshader:0,b1n:0,b2n:0,b3n:0,b1x:1,b2x:1,b3x:1,b1ed:.25,wave_mode:0,additivewave:0,wave_dots:0,wave_thick:0,wave_a:.8,wave_scale:1,wave_smoothing:.75,wave_mystery:0,modwavealphabyvolume:0,modwavealphastart:.75,modwavealphaend:.95,wave_r:1,wave_g:1,wave_b:1,wave_x:.5,wave_y:.5,wave_brighten:1,mv_x:12,mv_y:9,mv_dx:0,mv_dy:0,mv_l:.9,mv_r:1,mv_g:1,mv_b:1,mv_a:1,warpanimspeed:1,warpscale:1,zoomexp:1,zoom:1,rot:0,cx:.5,cy:.5,dx:0,dy:0,warp:1,sx:1,sy:1,ob_size:.01,ob_r:0,ob_g:0,ob_b:0,ob_a:0,ib_size:.01,ib_r:.25,ib_g:.25,ib_b:.25,ib_a:0},this.shapeBaseValsDefaults={enabled:0,sides:4,additive:0,thickoutline:0,textured:0,num_inst:1,tex_zoom:1,tex_ang:0,x:.5,y:.5,rad:.1,ang:0,r:1,g:0,b:0,a:1,r2:0,g2:1,b2:0,a2:0,border_r:1,border_g:1,border_b:1,border_a:.1},this.waveBaseValsDefaults={enabled:0,samples:512,sep:0,scaling:1,smoothing:.5,r:1,g:1,b:1,a:1,spectrum:0,usedots:0,thick:0,additive:0},this.renderer=new P.default(a,this.audio,s)}return v(i,[{key:"connectAudio",value:function(r){this.audioNode=r,this.audio.connectAudio(r)}},{key:"disconnectAudio",value:function(r){this.audio.disconnectAudio(r)}},{key:"loadPreset",value:function(r){var s=arguments.length>1&&arguments[1]!==void 0?arguments[1]:0,a=Object.assign({},r);a.baseVals=Object.assign({},this.baseValsDefaults,a.baseVals);for(var u=0;u<a.shapes.length;u++)a.shapes[u].baseVals=Object.assign({},this.shapeBaseValsDefaults,a.shapes[u].baseVals);for(var o=0;o<a.waves.length;o++)a.waves[o].baseVals=Object.assign({},this.waveBaseValsDefaults,a.waves[o].baseVals);if(typeof a.init_eqs!="function"){a.init_eqs=new Function("a","".concat(a.init_eqs_str," return a;")),a.frame_eqs=new Function("a","".concat(a.frame_eqs_str," return a;")),a.pixel_eqs_str&&a.pixel_eqs_str!==""?a.pixel_eqs=new Function("a","".concat(a.pixel_eqs_str," return a;")):a.pixel_eqs="";for(var l=0;l<a.shapes.length;l++)a.shapes[l].baseVals.enabled!==0&&(a.shapes[l]=Object.assign({},a.shapes[l],{init_eqs:new Function("a","".concat(a.shapes[l].init_eqs_str," return a;")),frame_eqs:new Function("a","".concat(a.shapes[l].frame_eqs_str," return a;"))}));for(var n=0;n<a.waves.length;n++)if(a.waves[n].baseVals.enabled!==0){var d={init_eqs:new Function("a","".concat(a.waves[n].init_eqs_str," return a;")),frame_eqs:new Function("a","".concat(a.waves[n].frame_eqs_str," return a;"))};a.waves[n].point_eqs_str&&a.waves[n].point_eqs_str!==""?d.point_eqs=new Function("a","".concat(a.waves[n].point_eqs_str," return a;")):d.point_eqs="",a.waves[n]=Object.assign({},a.waves[n],d)}}this.renderer.loadPreset(a,s)}},{key:"loadExtraImages",value:function(r){this.renderer.loadExtraImages(r)}},{key:"setRendererSize",value:function(r,s){var a=arguments.length>2&&arguments[2]!==void 0?arguments[2]:{};this.renderer.setRendererSize(r,s,a)}},{key:"setInternalMeshSize",value:function(r,s){this.renderer.setInternalMeshSize(r,s)}},{key:"setOutputAA",value:function(r){this.renderer.setOutputAA(r)}},{key:"render",value:function(r){this.renderer.render(r)}},{key:"launchSongTitleAnim",value:function(r){this.renderer.launchSongTitleAnim(r)}},{key:"toDataURL",value:function(){return this.renderer.toDataURL()}},{key:"warpBufferToDataURL",value:function(){return this.renderer.warpBufferToDataURL()}}]),i})()})})})});var $t=ze(me()),Be=$t.default.default||$t.default,De=[{label:"Butterfly",name:"$$$ Royal - Mashup (220)",preset:{baseVals:{rating:3,gammaadj:1.07,decay:.95,echo_zoom:1,echo_alpha:.5,echo_orient:1,wave_mode:7,additivewave:1,modwavealphabyvolume:1,wave_brighten:0,wrap:0,brighten:1,darken:1,invert:1,wave_a:4.1,wave_scale:1.286,wave_smoothing:.63,modwavealphastart:.71,modwavealphaend:1.3,warpscale:1.331,zoom:.99951,warp:.01,wave_r:.65,wave_g:.65,wave_b:.65,ob_size:.5,ob_r:.01,ib_size:.26,mv_a:0},warp:` shader_body { 
  vec3 xfer_1;
  vec3 ret_2;
  vec4 tmpvar_3;
  vec2 tmpvar_4;
  tmpvar_4 = (uv - 0.5);
  tmpvar_3 = texture (sampler_main, (tmpvar_4 + 0.5));
  ret_2 = (tmpvar_3.xyz / ((tmpvar_3.x + tmpvar_3.y) + tmpvar_3.z));
  ret_2 = texture (sampler_main, ((tmpvar_4 * dot (ret_2, vec3(1.0, 0.975, 0.95))) + 0.5)).xyz;
  vec3 tmpvar_5;
  tmpvar_5 = clamp (((ret_2 - 0.05) * 99.0), 0.0, 1.0);
  xfer_1.x = tmpvar_5.x;
  xfer_1.yz = (tmpvar_5.yz * clamp ((
    (0.1 - ret_2.xy)
   * 99.0), 0.0, 1.0));
  ret_2 = (ret_2 + (vec3(-0.014, 0.014, 0.0) * tmpvar_5.xxx));
  ret_2 = (ret_2 + (vec3(0.0, -0.08, 0.08) * xfer_1.yyy));
  ret_2 = (ret_2 + (vec3(0.0, 0.0, -0.02) * xfer_1.zzz));
  ret_2 = (ret_2 + (vec3(5.0, 15.0, 40.0) * (
    (texture (sampler_noise_lq, (((uv_orig * texsize.xy) * texsize_noise_lq.zw) + rand_frame.xy)).xyz - 0.5)
   / 256.0)));
  vec4 tmpvar_6;
  tmpvar_6.w = 1.0;
  tmpvar_6.xyz = ret_2;
  ret = tmpvar_6.xyz;
 }`,comp:"",init_eqs:function(t){return t.it=0,t.radm=0,t.mod=0,t},frame_eqs:function(t){return t.wave_a=0,t},pixel_eqs:function(t){return t.it=.3*Math.sin(.2*t.time),t.radm=.5*t.rad,t.rot=.02*Math.sin(20*(t.radm+t.it)),t.mod=Math.sin(5*t.ang),t.mod*=t.mod*t.mod*t.mod*t.mod,t.zoom=1+Math.abs(.01*t.mod),t.zoom*=Math.min(1.05,Math.max(1,Math.max(t.bass,t.treb))),t},shapes:[{baseVals:{enabled:0},init_eqs:function(t){return t},frame_eqs:function(t){return t}},{baseVals:{enabled:0},init_eqs:function(t){return t},frame_eqs:function(t){return t}},{baseVals:{enabled:0},init_eqs:function(t){return t},frame_eqs:function(t){return t}},{baseVals:{enabled:0},init_eqs:function(t){return t},frame_eqs:function(t){return t}}],waves:[{baseVals:{enabled:1,spectrum:1,thick:1},init_eqs:function(t){return t.xang=0,t.fov=0,t.yang=0,t.my=0,t.oz=0,t.ayang=0,t.mz=0,t.oy=0,t.mod=0,t.azang=0,t.mx=0,t.vol=0,t.sp=0,t.zang=0,t.axang=0,t.ox=0,t},frame_eqs:function(t){return t},point_eqs:function(t){return t.sp=1607.68*t.sample,t.vol=.33*(t.bass_att+t.mid_att+t.treb_att),t.vol=.2+.5*(t.value1+t.value2),t.vol=.2,t.mod=1e-5<Math.abs(below(t.mid_att,1.8))?t.mid_att+.2:2,t.ox=.5*Math.sin(t.sp)*Math.sin(3.14*t.sample)*t.vol,t.oy=(t.sample-0)*t.mod,t.oz=.5*Math.cos(t.sp)*Math.sin(3.14*t.sample)*t.vol,t.xang=.672*t.time,t.axang=0,t.yang=-1.351*t.time,t.ayang=0,t.zang=-.401*t.time,t.azang=0,t.fov=.6+.2*Math.sin(t.time),t.fov=.5,t.mx=t.ox*Math.cos(t.zang)-t.oy*Math.sin(t.zang),t.my=t.ox*Math.sin(t.zang)+t.oy*Math.cos(t.zang),t.ox=t.mx,t.oy=t.my,t.mx=t.ox*Math.cos(t.yang)+t.oz*Math.sin(t.yang),t.mz=-t.ox*Math.sin(t.yang)+t.oz*Math.cos(t.yang),t.ox=t.mx,t.oz=t.mz,t.my=t.oy*Math.cos(t.xang)-t.oz*Math.sin(t.xang),t.mz=t.oy*Math.sin(t.xang)+t.oz*Math.cos(t.xang),t.oy=t.my,t.oz=t.mz,t.oz=Math.abs(t.oz)-2,t.x=div(t.ox*t.fov,t.oz)+.5,t.x=.75*(t.x-.5)+.5,t.y=div(t.oy*t.fov,t.oz)+.5,t.r=1+Math.sin(t.sp),t.b=.5+.5*Math.sin(1.57*t.sample),t.g=.5+.5*Math.cos(1.57*t.sample),t.a=.5+.25*(t.oz+2),t}},{baseVals:{enabled:1,spectrum:1,thick:1},init_eqs:function(t){return t.xang=0,t.fov=0,t.yang=0,t.my=0,t.oz=0,t.ayang=0,t.mz=0,t.oy=0,t.mod=0,t.azang=0,t.mx=0,t.vol=0,t.sp=0,t.zang=0,t.axang=0,t.ox=0,t},frame_eqs:function(t){return t},point_eqs:function(t){return t.sp=1607.68*t.sample,t.vol=.33*(t.bass_att+t.mid_att+t.treb_att),t.vol=.2+.5*(t.value1+t.value2),t.vol=.2,t.mod=1e-5<Math.abs(below(t.bass_att,1.8))?t.bass_att+.2:2,t.ox=.5*Math.sin(t.sp)*Math.sin(3.14*t.sample)*t.vol,t.oy=(t.sample-0)*t.mod,t.oz=.5*Math.cos(t.sp)*Math.sin(3.14*t.sample)*t.vol,t.xang=-.321*t.time,t.axang=0,t.yang=1.531*t.time,t.ayang=0,t.zang=-.101*t.time,t.azang=0,t.fov=.6+.2*Math.sin(t.time),t.fov=.5,t.mx=t.ox*Math.cos(t.zang)-t.oy*Math.sin(t.zang),t.my=t.ox*Math.sin(t.zang)+t.oy*Math.cos(t.zang),t.ox=t.mx,t.oy=t.my,t.mx=t.ox*Math.cos(t.yang)+t.oz*Math.sin(t.yang),t.mz=-t.ox*Math.sin(t.yang)+t.oz*Math.cos(t.yang),t.ox=t.mx,t.oz=t.mz,t.my=t.oy*Math.cos(t.xang)-t.oz*Math.sin(t.xang),t.mz=t.oy*Math.sin(t.xang)+t.oz*Math.cos(t.xang),t.oy=t.my,t.oz=t.mz,t.oz=Math.abs(t.oz)-2,t.x=div(t.ox*t.fov,t.oz)+.5,t.x=.75*(t.x-.5)+.5,t.y=div(t.oy*t.fov,t.oz)+.5,t.g=1+Math.sin(t.sp),t.r=.5+.5*Math.sin(1.57*t.sample),t.b=.5+.5*Math.cos(1.57*t.sample),t.a=.5+.25*(t.oz+2),t}},{baseVals:{enabled:1,spectrum:1,thick:1},init_eqs:function(t){return t.xang=0,t.fov=0,t.yang=0,t.my=0,t.oz=0,t.ayang=0,t.mz=0,t.oy=0,t.mod=0,t.azang=0,t.mx=0,t.vol=0,t.sp=0,t.zang=0,t.axang=0,t.ox=0,t},frame_eqs:function(t){return t},point_eqs:function(t){return t.sp=1607.68*t.sample,t.vol=.33*(t.bass_att+t.mid_att+t.treb_att),t.vol=.2+.5*(t.value1+t.value2),t.vol=.2,t.mod=1e-5<Math.abs(below(t.treb_att,1.8))?t.treb_att+.2:2,t.ox=.5*Math.sin(t.sp)*Math.sin(3.14*t.sample)*t.vol,t.oy=(t.sample-0)*t.mod,t.oz=.5*Math.cos(t.sp)*Math.sin(3.14*t.sample)*t.vol,t.xang=.221*t.time,t.axang=0,t.yang=-.411*t.time,t.ayang=0,t.zang=1.201*t.time,t.azang=0,t.fov=.6+.2*Math.sin(t.time),t.fov=.5,t.mx=t.ox*Math.cos(t.zang)-t.oy*Math.sin(t.zang),t.my=t.ox*Math.sin(t.zang)+t.oy*Math.cos(t.zang),t.ox=t.mx,t.oy=t.my,t.mx=t.ox*Math.cos(t.yang)+t.oz*Math.sin(t.yang),t.mz=-t.ox*Math.sin(t.yang)+t.oz*Math.cos(t.yang),t.ox=t.mx,t.oz=t.mz,t.my=t.oy*Math.cos(t.xang)-t.oz*Math.sin(t.xang),t.mz=t.oy*Math.sin(t.xang)+t.oz*Math.cos(t.xang),t.oy=t.my,t.oz=t.mz,t.oz=Math.abs(t.oz)-2,t.x=div(t.ox*t.fov,t.oz)+.5,t.x=.75*(t.x-.5)+.5,t.y=div(t.oy*t.fov,t.oz)+.5,t.b=1+Math.sin(t.sp),t.g=.5+.5*Math.sin(1.57*t.sample),t.r=.5+.5*Math.cos(1.57*t.sample),t.a=.5+.25*(t.oz+2),t}},{baseVals:{enabled:0},init_eqs:function(t){return t},frame_eqs:function(t){return t},point_eqs:""}]}},{label:"Potion",name:"Aderrasi - Potion of Spirits",preset:{baseVals:{rating:5,gammaadj:1.42,decay:1,echo_zoom:.999823,echo_alpha:.5,echo_orient:1,wave_mode:5,wave_thick:1,wave_brighten:0,wrap:0,darken:1,wave_a:.001185,wave_scale:.325446,wave_smoothing:.9,modwavealphastart:.5,modwavealphaend:1,warpanimspeed:2.630064,warpscale:3.209168,zoomexp:1.000158,dx:1e-5,dy:1e-5,warp:.01,wave_r:.5,wave_g:.5,wave_b:.5,ob_size:.005,ob_a:.5,ib_size:0,ib_r:0,ib_g:0,ib_b:0,ib_a:.1,mv_x:6.4,mv_y:4.8,mv_l:5,mv_a:0},warp:"",comp:"",init_eqs:function(t){return t.thresh=0,t.dx_r=0,t.dy_r=0,t.tg1=0,t.tg2=0,t.tg3=0,t.six=0,t},frame_eqs:function(t){return t.wave_r=.5+.5*Math.sin(1.6*t.time),t.wave_g=.5+.5*Math.sin(4.1*t.time),t.wave_b=-1+(1-t.wave_r+1-t.wave_g),t.warp=2,t.ob_r+=t.wave_b*above(Math.sin(.1*t.time),0),t.ob_b+=t.wave_g*above(Math.sin(.1*t.time),0),t.ob_g+=t.wave_r*above(Math.sin(.1*t.time),0),t.ob_r+=t.wave_g*below(Math.sin(.1*t.time),0),t.ob_b+=t.wave_r*below(Math.sin(.1*t.time),0),t.ob_g+=t.wave_b*below(Math.sin(.1*t.time),0),t},pixel_eqs:function(t){return t.thresh=2*above(t.bass_att,t.thresh)+(1-above(t.bass_att,t.thresh))*(.96*(t.thresh-1.3)+1.3),t.dx_r=.05*equal(t.thresh,2)*Math.sin(5*t.time)+(1-equal(t.thresh,2))*t.dx_r,t.dy_r=.056*equal(t.thresh,2)*Math.sin(6*t.time)+(1-equal(t.thresh,2))*t.dy_r,t.tg1=Math.abs(Math.sin(t.time)),t.tg2=22*above(t.tg1,.75)+12*below(t.tg1,.25)+18*above(t.tg1,.25)*below(t.tg1,.5)+12*above(t.tg1,.5)*below(t.tg1,.75),t.tg3=1e-5<Math.abs(equal(t.thresh,2))?t.tg2:t.tg3,t.six=Math.sin(t.x),t.dx+=t.dx_r*Math.sin(Math.abs(t.tg3*t.y))*Math.sin(t.time),t.dy+=t.dy_r*Math.sin(Math.abs(t.tg3*t.x))*Math.cos(t.time),t.dx+=t.dx_r*pow(t.rad,2*t.y)*Math.sin(t.time),t.dy+=t.dy_r*pow(t.rad,2*t.x)*Math.sin(t.time),t.zoom-=.0825*pow(t.rad,6*t.x)*Math.cos(6*t.ang),t.rot-=.039375*Math.sin(1.25*t.time)*pow(t.rad,t.x)*Math.sin(1.45*t.time)*Math.sin(t.time),t},shapes:[{baseVals:{enabled:0},init_eqs:function(t){return t},frame_eqs:function(t){return t}},{baseVals:{enabled:0},init_eqs:function(t){return t},frame_eqs:function(t){return t}},{baseVals:{enabled:0},init_eqs:function(t){return t},frame_eqs:function(t){return t}},{baseVals:{enabled:0},init_eqs:function(t){return t},frame_eqs:function(t){return t}}],waves:[{baseVals:{enabled:0},init_eqs:function(t){return t},frame_eqs:function(t){return t},point_eqs:""},{baseVals:{enabled:0},init_eqs:function(t){return t},frame_eqs:function(t){return t},point_eqs:""},{baseVals:{enabled:0},init_eqs:function(t){return t},frame_eqs:function(t){return t},point_eqs:""},{baseVals:{enabled:0},init_eqs:function(t){return t},frame_eqs:function(t){return t},point_eqs:""}]}},{label:"Nautilus",name:"Flexi + amandio c - piercing 05 - Kopie (2) - Kopie",preset:{baseVals:{rating:4,gammaadj:1.9,echo_zoom:1.169,echo_orient:1,wave_mode:5,additivewave:1,wave_a:0,wave_scale:.9,wave_smoothing:.63,wave_mystery:1,modwavealphastart:2,modwavealphaend:2,warpscale:2.853,rot:.006,warp:0,wave_r:.65,wave_g:.65,wave_b:.65,ob_size:.005,mv_x:0,mv_y:48,mv_dx:-.941,mv_dy:.426,mv_l:5,mv_r:.316,mv_g:.078,mv_b:.942,mv_a:0,b1ed:0},warp:`vec2 xlat_mutabled;
vec3 xlat_mutabledx;
vec3 xlat_mutabledy;
 shader_body { 
  vec3 ret_1;
  vec3 tmpvar_2;
  tmpvar_2 = (texture (sampler_noise_lq, ((
    (uv_orig * texsize.xy)
   * texsize_noise_lq.zw) + rand_frame.xy)).xyz - 0.5);
  xlat_mutabled = (texsize.zw * 4.0);
  xlat_mutabledx = (((texture (sampler_blur1, 
    (uv_orig + (vec2(1.0, 0.0) * xlat_mutabled))
  ).xyz * scale1) + bias1) - ((texture (sampler_blur1, 
    (uv_orig - (vec2(1.0, 0.0) * xlat_mutabled))
  ).xyz * scale1) + bias1));
  xlat_mutabledy = (((texture (sampler_blur1, 
    (uv_orig + (vec2(0.0, 1.0) * xlat_mutabled))
  ).xyz * scale1) + bias1) - ((texture (sampler_blur1, 
    (uv_orig - (vec2(0.0, 1.0) * xlat_mutabled))
  ).xyz * scale1) + bias1));
  xlat_mutabled = uv;
  vec2 tmpvar_3;
  tmpvar_3.x = xlat_mutabledx.y;
  tmpvar_3.y = xlat_mutabledy.y;
  vec2 tmpvar_4;
  tmpvar_4.x = xlat_mutabledx.z;
  tmpvar_4.y = xlat_mutabledy.z;
  vec4 tmpvar_5;
  tmpvar_5 = texture (sampler_main, uv_orig);
  ret_1.y = ((texture (sampler_main, (uv - 
    ((tmpvar_3 * texsize.zw) * 6.0)
  )).y - 0.008) + ((1.0 - tmpvar_5.x) * 0.018));
  ret_1.z = ((texture (sampler_main, (uv - 
    ((tmpvar_4 * texsize.zw) * 6.0)
  )).z - 0.008) + (tmpvar_5.x * 0.018));
  ret_1.x = texture (sampler_fc_main, (uv + ((tmpvar_2.xy * texsize.zw) * 0.5))).x;
  ret_1.x = (ret_1.x + ((
    (ret_1.x - ((texture (sampler_blur3, uv).xyz * scale3) + bias3).x)
   * 0.15) + (tmpvar_2 * 0.0042)).x);
  vec4 tmpvar_6;
  tmpvar_6.w = 1.0;
  tmpvar_6.xyz = ret_1;
  ret = tmpvar_6.xyz;
 }`,comp:` shader_body { 
  vec2 tmpvar_1;
  tmpvar_1.x = q3;
  tmpvar_1.y = q4;
  vec2 tmpvar_2;
  tmpvar_2.x = q6;
  tmpvar_2.y = q7;
  vec2 tmpvar_3;
  tmpvar_3.x = q9;
  tmpvar_3.y = q10;
  vec2 tmpvar_4;
  tmpvar_4.x = q12;
  tmpvar_4.y = q13;
  vec2 tmpvar_5;
  tmpvar_5 = (texsize.zw * 1.25);
  vec3 tmpvar_6;
  tmpvar_6 = (texture (sampler_main, (uv + (vec2(1.0, 0.0) * tmpvar_5))).xyz - texture (sampler_main, (uv - (vec2(1.0, 0.0) * tmpvar_5))).xyz);
  vec3 tmpvar_7;
  tmpvar_7 = (texture (sampler_main, (uv + (vec2(0.0, 1.0) * tmpvar_5))).xyz - texture (sampler_main, (uv - (vec2(0.0, 1.0) * tmpvar_5))).xyz);
  vec2 tmpvar_8;
  tmpvar_8.x = dot (tmpvar_6, vec3(0.32, 0.49, 0.29));
  tmpvar_8.y = dot (tmpvar_7, vec3(0.32, 0.49, 0.29));
  vec2 x_9;
  x_9 = ((uv - (tmpvar_8 * 8.0)) - tmpvar_1);
  vec2 tmpvar_10;
  tmpvar_10.x = dot (tmpvar_6, vec3(0.32, 0.49, 0.29));
  tmpvar_10.y = dot (tmpvar_7, vec3(0.32, 0.49, 0.29));
  vec2 x_11;
  x_11 = ((uv - (tmpvar_10 * 8.0)) - tmpvar_2);
  vec2 tmpvar_12;
  tmpvar_12.x = dot (tmpvar_6, vec3(0.32, 0.49, 0.29));
  tmpvar_12.y = dot (tmpvar_7, vec3(0.32, 0.49, 0.29));
  vec2 x_13;
  x_13 = ((uv - (tmpvar_12 * 8.0)) - tmpvar_3);
  vec2 tmpvar_14;
  tmpvar_14.x = dot (tmpvar_6, vec3(0.32, 0.49, 0.29));
  tmpvar_14.y = dot (tmpvar_7, vec3(0.32, 0.49, 0.29));
  vec2 x_15;
  x_15 = ((uv - (tmpvar_14 * 8.0)) - tmpvar_4);
  vec4 tmpvar_16;
  tmpvar_16.w = 1.0;
  tmpvar_16.xyz = mix (texture (sampler_main, uv).xyz, max (max (
    (vec3((1.0 - pow (sqrt(
      dot (x_9, x_9)
    ), 0.2))) * vec3(2.0, 1.0, -1.0))
  , 
    (vec3((1.0 - pow (sqrt(
      dot (x_11, x_11)
    ), 0.2))) * vec3(2.0, -1.0, 1.0))
  ), max (
    (vec3((1.0 - pow (sqrt(
      dot (x_13, x_13)
    ), 0.2))) * vec3(-1.0, 1.0, 2.0))
  , 
    (vec3((1.0 - pow (sqrt(
      dot (x_15, x_15)
    ), 0.2))) * vec3(1.0, -1.0, 2.0))
  )), vec3(0.5, 0.5, 0.5));
  ret = tmpvar_16.xyz;
 }`,init_eqs:function(t){return t.d=0,t.y3=0,t.y1=0,t.xx=0,t.res=0,t.q12=0,t.x1=0,t.vx3=0,t.q13=0,t.q6=0,t.dt=0,t.q1=0,t.q5=0,t.c_x=0,t.c_y=0,t.q9=0,t.d1=0,t.v=0,t.si1=0,t.vx4=0,t.diff=0,t.x3=0,t.q23=0,t.q24=0,t.d2=0,t.q11=0,t.q10=0,t.xx2=0,t.q4=0,t.yy1=0,t.vy4=0,t.dir=0,t.x4=0,t.r=0,t.x2=0,t.beat=0,t.vol=0,t.vy2=0,t.y2=0,t.size=0,t.q2=0,t.q14=0,t.si2=0,t.vx2=0,t.q3=0,t.yy=0,t.y4=0,t.q7=0,t.vy3=0,t.strength=0,t.xx1=0,t.velocity=0,t.q8=0,t.c_x=.5,t.c_y=.5,t},frame_eqs:function(t){return t.sx=1+.01*mod(8*t.bass,8)*equal(mod(t.time,Math.floor(24-2*t.bass)),0),t.sy=1+.01*mod(8*t.mid,8)*equal(mod(t.time,12+Math.floor(24-2*t.bass)),0),t.q1=t.aspectx,t.q2=t.aspecty,t.rot=0,t.zoom=1,t.warp=0,t.vol=8*t.bass+4*t.mid+2*t.treb,t.vol*=above(t.vol,17),t.monitor=t.vol,t.beat=above(t.vol,t.res),t.diff=(1-t.beat)*t.diff+t.beat*(t.vol-t.res),t.res=t.beat*(t.vol+2*t.diff)+(1-t.beat)*(t.res-div(60*(.04*t.diff+.12),t.fps)),t.res=Math.max(0,t.res),t.monitor=t.res,t.r=1e-5<Math.abs(t.beat)?1e-4*(randint(200)-100):t.r,t.rot=t.r,t.c_x=1e-5<Math.abs(t.beat)?.5+.005*(randint(200)-100):t.c_x,t.c_y=1e-5<Math.abs(t.beat)?.5+.005*(randint(200)-100):t.c_y,t.q23=t.c_x,t.q24=t.c_y,t.xx1=.9*t.xx1+.01*t.bass,t.xx2=.9*t.xx2+.01*t.treb,t.yy1=.94*t.yy1+.0075*(t.treb+t.bass),t.x1=.5+2*(t.xx1-t.xx2),t.y1=.4+1.5*t.yy1,t.dt=div(.03,t.fps),t.vx2=t.vx2*(1-2*t.dt)+10*t.dt*(t.x1+t.x3-2*t.x2),t.vy2=t.vy2*(1-2*t.dt)+t.dt*(10*(t.y1+t.y3-2*t.y2)-.5),t.vx3=t.vx3*(1-2*t.dt)+10*t.dt*(t.x2+t.x4-2*t.x3),t.vy3=t.vy3*(1-2*t.dt)+t.dt*(10*(t.y2+t.y4-2*t.y3)-.5),t.vx4=t.vx4*(1-2*t.dt)+10*t.dt*(t.x3-t.x4),t.vy4=t.vy4*(1-2*t.dt)+t.dt*(10*(t.y3-t.y4)-.5),t.x2+=t.vx2,t.y2+=t.vy2,t.x3+=t.vx3,t.y3+=t.vy3,t.x4+=t.vx4,t.y4+=t.vy4,t.vx2=1e-5<Math.abs(above(t.x2,0))?t.vx2:.5*Math.abs(t.vx2),t.vx2=1e-5<Math.abs(below(t.x2,1))?t.vx2:.5*-Math.abs(t.vx2),t.vx3=1e-5<Math.abs(above(t.x3,0))?t.vx3:.5*Math.abs(t.vx3),t.vx3=1e-5<Math.abs(below(t.x3,1))?t.vx3:.5*-Math.abs(t.vx3),t.vx4=1e-5<Math.abs(above(t.x4,0))?t.vx4:.5*Math.abs(t.vx4),t.vx4=1e-5<Math.abs(below(t.x4,1))?t.vx4:.5*-Math.abs(t.vx4),t.vy2=1e-5<Math.abs(above(t.y2,0))?t.vy2:.5*Math.abs(t.vy2),t.vy2=1e-5<Math.abs(below(t.y2,1))?t.vy2:.5*-Math.abs(t.vy2),t.vy3=1e-5<Math.abs(above(t.y3,0))?t.vy3:.5*Math.abs(t.vy3),t.vy3=1e-5<Math.abs(below(t.y3,1))?t.vy3:.5*-Math.abs(t.vy3),t.vy4=1e-5<Math.abs(above(t.y4,0))?t.vy4:.5*Math.abs(t.vy4),t.vy4=1e-5<Math.abs(below(t.y4,1))?t.vy4:.5*-Math.abs(t.vy4),t.q1=t.x1,t.q2=t.x2,t.q3=t.x3,t.q4=t.x4,t.q5=t.y1,t.q6=t.y2,t.q7=t.y3,t.q8=t.y4,t.q9=div(1,t.aspectx),t.q10=div(1,t.aspecty),t.q11=t.aspectx,t.q12=t.aspecty,t.q13=.8*sqrt(t.vx4*t.vx4+t.vy4*t.vy4),t.q14=Math.atan2(t.vx4,t.vy4),t},pixel_eqs:function(t){return t.d=pow(sqrt(sqr(t.x-t.q3)+sqr(t.y-t.q4)),2)-0,t.v=.03,t.dx=t.v*(t.x-t.q23)*t.d,t.dy=t.v*(t.y-t.q24)*t.d,t.x=.5+(t.x-.5)*t.q11,t.y=.5+(t.y-.5)*t.q12,t.dir=-t.q14+Math.asin(1),t.velocity=t.q13,t.strength=100,t.size=.07,t.xx=t.q4,t.yy=1-t.q8,t.x1=t.xx+Math.cos(t.dir+1.5708)*t.size,t.y1=t.yy-Math.sin(t.dir+1.5708)*t.size,t.x2=t.xx-Math.cos(t.dir+1.5708)*t.size,t.y2=t.yy+Math.sin(t.dir+1.5708)*t.size,t.d1=sqrt((t.x1-t.x)*(t.x1-t.x)+(t.y1-t.y)*(t.y1-t.y))-2*t.size,t.si1=1-div(1,1+pow(2,100*-t.d1)),t.d2=sqrt((t.x2-t.x)*(t.x2-t.x)+(t.y2-t.y)*(t.y2-t.y))-2*t.size,t.si2=1-div(1,1+pow(2,100*-t.d2)),t.dx+=(t.si1*Math.sin(t.y1-t.y)*t.d1-t.si2*Math.sin(t.y2-t.y)*t.d2)*t.strength*t.velocity,t.dy+=(-t.si1*Math.sin(t.x1-t.x)*t.d1+t.si2*Math.sin(t.x2-t.x)*t.d2)*t.strength*t.velocity,t},shapes:[{baseVals:{enabled:1,sides:100,textured:1,rad:.78903,ang:.62832,tex_zoom:1.02009,r:0,g:1,b:1,r2:.7,b2:1,border_a:0},init_eqs:function(t){return t.vx=0,t.vy=0,t},frame_eqs:function(t){return t}},{baseVals:{enabled:0},init_eqs:function(t){return t},frame_eqs:function(t){return t}},{baseVals:{enabled:0},init_eqs:function(t){return t},frame_eqs:function(t){return t}},{baseVals:{enabled:0},init_eqs:function(t){return t},frame_eqs:function(t){return t}}],waves:[{baseVals:{enabled:0},init_eqs:function(t){return t},frame_eqs:function(t){return t},point_eqs:""},{baseVals:{enabled:0},init_eqs:function(t){return t},frame_eqs:function(t){return t},point_eqs:""},{baseVals:{enabled:0},init_eqs:function(t){return t},frame_eqs:function(t){return t},point_eqs:""},{baseVals:{enabled:0},init_eqs:function(t){return t},frame_eqs:function(t){return t},point_eqs:""}]}},{label:"Neon web",name:"Flexi + stahlregen - jelly showoff parade",preset:{baseVals:{rating:5,gammaadj:1,decay:1,modwavealphabyvolume:1,wave_a:.207,wave_scale:.397,wave_smoothing:0,wave_mystery:.24,modwavealphaend:1.17,warpscale:16.016,zoomexp:11.56276,zoom:1.05971,warp:.13126,ob_size:.005,ob_a:1,ib_size:0,mv_x:64,mv_y:48,mv_l:0,mv_r:.35,mv_g:.35,mv_b:.35,mv_a:0},warp:` shader_body { 
  vec2 uv_1;
  vec3 ret_2;
  uv_1 = (0.5 + ((uv - 0.5) * 1.002));
  vec2 tmpvar_3;
  tmpvar_3 = (texsize.zw * 8.0);
  vec3 tmpvar_4;
  tmpvar_4 = (((texture (sampler_blur1, 
    (uv_1 + (vec2(1.0, 0.0) * tmpvar_3))
  ).xyz * scale1) + bias1) - ((texture (sampler_blur1, 
    (uv_1 - (vec2(1.0, 0.0) * tmpvar_3))
  ).xyz * scale1) + bias1));
  vec3 tmpvar_5;
  tmpvar_5 = (((texture (sampler_blur1, 
    (uv_1 + (vec2(0.0, 1.0) * tmpvar_3))
  ).xyz * scale1) + bias1) - ((texture (sampler_blur1, 
    (uv_1 - (vec2(0.0, 1.0) * tmpvar_3))
  ).xyz * scale1) + bias1));
  vec2 tmpvar_6;
  tmpvar_6.x = tmpvar_4.x;
  tmpvar_6.y = tmpvar_5.x;
  vec2 tmpvar_7;
  tmpvar_7 = fract(((0.5 + 
    (uv_1 - 0.5)
  ) - (tmpvar_6 * texsize.zw)));
  ret_2.x = texture (sampler_main, tmpvar_7).x;
  ret_2.x = (ret_2.x + ((
    (ret_2.x - ((texture (sampler_blur2, tmpvar_7).xyz * scale2) + bias2))
  .x * 0.4) + 0.006));
  vec2 tmpvar_8;
  tmpvar_8.x = tmpvar_5.x;
  tmpvar_8.y = -(tmpvar_4.x);
  vec2 tmpvar_9;
  tmpvar_9.x = tmpvar_4.z;
  tmpvar_9.y = tmpvar_5.z;
  ret_2.z = max ((clamp (
    (((texture (sampler_blur1, uv_1).xyz * scale1) + bias1).x - 0.3)
  , 0.0, 1.0) * 2.0), (texture (sampler_fc_main, (
    (uv_1 - ((tmpvar_8 * texsize.zw) * 8.0))
   + 
    ((tmpvar_9 * texsize.zw) * 4.0)
  )).z - 0.008));
  vec2 tmpvar_10;
  tmpvar_10.x = tmpvar_4.y;
  tmpvar_10.y = tmpvar_5.y;
  ret_2.y = max (ret_2.x, (texture (sampler_fc_main, (uv_1 + 
    (tmpvar_10 * texsize.zw)
  )).y - 0.016));
  vec4 tmpvar_11;
  tmpvar_11.w = 1.0;
  tmpvar_11.xyz = ret_2;
  ret = tmpvar_11.xyz;
 }`,comp:` shader_body { 
  vec3 ret_1;
  vec2 tmpvar_2;
  tmpvar_2 = (texsize.zw * 6.0);
  vec3 tmpvar_3;
  tmpvar_3 = (((texture (sampler_blur1, 
    (uv + (vec2(1.0, 0.0) * tmpvar_2))
  ).xyz * scale1) + bias1) - ((texture (sampler_blur1, 
    (uv - (vec2(1.0, 0.0) * tmpvar_2))
  ).xyz * scale1) + bias1));
  vec3 tmpvar_4;
  tmpvar_4 = (((texture (sampler_blur1, 
    (uv + (vec2(0.0, 1.0) * tmpvar_2))
  ).xyz * scale1) + bias1) - ((texture (sampler_blur1, 
    (uv - (vec2(0.0, 1.0) * tmpvar_2))
  ).xyz * scale1) + bias1));
  vec2 tmpvar_5;
  tmpvar_5.x = dot (tmpvar_3, vec3(0.32, 0.49, 0.29));
  tmpvar_5.y = dot (tmpvar_4, vec3(0.32, 0.49, 0.29));
  vec2 tmpvar_6;
  tmpvar_6 = (uv - (0.25 * tmpvar_5));
  vec2 tmpvar_7;
  tmpvar_7.x = dot (tmpvar_3, vec3(0.32, 0.49, 0.29));
  tmpvar_7.y = dot (tmpvar_4, vec3(0.32, 0.49, 0.29));
  vec2 tmpvar_8;
  tmpvar_8 = (uv + (0.25 * tmpvar_7));
  ret_1 = ((0.8 * (
    (texture (sampler_blur3, tmpvar_6).xyz * scale3)
   + bias3)) - ((texture (sampler_blur1, tmpvar_6).xyz * scale1) + bias1));
  ret_1 = (ret_1 + (0.6 * (
    (texture (sampler_blur1, uv).xyz * scale1)
   + bias1)));
  ret_1 = (ret_1 - ((
    (texture (sampler_blur2, tmpvar_8).xyz * scale2)
   + bias2) - (
    (texture (sampler_blur1, tmpvar_8).xyz * scale1)
   + bias1)));
  ret_1 = (ret_1 + ((1.2 * texture (sampler_main, tmpvar_8).xyz) + (0.15 * 
    ((texture (sampler_blur1, tmpvar_8).xyz * scale1) + bias1)
  )));
  ret_1 = (ret_1 + 1.0);
  float tmpvar_9;
  tmpvar_9 = dot (ret_1, vec3(0.32, 0.49, 0.29));
  ret_1 = (mix (vec3(tmpvar_9), (
    (0.75 * vec3(tmpvar_9))
   * 
    dot ((((0.6 * 
      ((texture (sampler_blur3, tmpvar_6).xyz * scale3) + bias3)
    ) - (0.7 * texture (sampler_main, uv).xyz)) - (0.3 * (
      (texture (sampler_blur1, tmpvar_8).xyz * scale1)
     + bias1))), vec3(0.32, 0.49, 0.29))
  ), pow (hue_shader, vec3(tmpvar_9))) * 0.9);
  ret_1 = (ret_1 * ret_1);
  vec3 tmpvar_10;
  tmpvar_10 = sqrt(ret_1);
  ret_1 = tmpvar_10;
  vec4 tmpvar_11;
  tmpvar_11.w = 1.0;
  tmpvar_11.xyz = tmpvar_10;
  ret = tmpvar_11.xyz;
 }`,init_eqs:function(t){return t.d=0,t.cx1=0,t.y3=0,t.y1=0,t.cy1=0,t.x1=0,t.vx3=0,t.q6=0,t.dt=0,t.q1=0,t.q5=0,t.v=0,t.vx4=0,t.grav=0,t.x3=0,t.xx2=0,t.q4=0,t.yy1=0,t.vy4=0,t.dir=0,t.bounce=0,t.x4=0,t.r=0,t.x2=0,t.vy2=0,t.y2=0,t.q2=0,t.spring=0,t.vx2=0,t.q3=0,t.resist=0,t.y4=0,t.q7=0,t.vy3=0,t.xx1=0,t.q8=0,t},frame_eqs:function(t){return t.decay=1,t.xx1=.9*t.xx1+.01*t.bass,t.xx2=.9*t.xx2+.01*t.treb,t.yy1=.94*t.yy1+.0075*(t.treb+t.bass),t.x1=.5+1.5*(t.xx1-t.xx2),t.y1=.5+t.yy1,t.spring=18,t.grav=1,t.resist=5,t.bounce=.9,t.dt=3e-4,t.vx2=t.vx2*(1-t.resist*t.dt)+t.dt*(t.x1+t.x3-2*t.x2)*t.spring,t.vy2=t.vy2*(1-t.resist*t.dt)+t.dt*((t.y1+t.y3-2*t.y2)*t.spring-t.grav),t.vx3=t.vx3*(1-t.resist*t.dt)+t.dt*(t.x2+t.x4-2*t.x3)*t.spring,t.vy3=t.vy3*(1-t.resist*t.dt)+t.dt*((t.y2+t.y4-2*t.y3)*t.spring-t.grav),t.vx4=t.vx4*(1-t.resist*t.dt)+t.dt*(t.x3-t.x4)*t.spring,t.vy4=t.vy4*(1-t.resist*t.dt)+t.dt*((t.y3-t.y4)*t.spring-t.grav),t.x2+=t.vx2,t.y2+=t.vy2,t.x3+=t.vx3,t.y3+=t.vy3,t.x4+=t.vx4,t.y4+=t.vy4,t.vx2=1e-5<Math.abs(above(t.x2,0))?t.vx2:Math.abs(t.vx2)*t.bounce,t.vx2=1e-5<Math.abs(below(t.x2,1))?t.vx2:-Math.abs(t.vx2)*t.bounce,t.vx3=1e-5<Math.abs(above(t.x3,0))?t.vx3:Math.abs(t.vx3)*t.bounce,t.vx3=1e-5<Math.abs(below(t.x3,1))?t.vx3:-Math.abs(t.vx3)*t.bounce,t.vx4=1e-5<Math.abs(above(t.x4,0))?t.vx4:Math.abs(t.vx4)*t.bounce,t.vx4=1e-5<Math.abs(below(t.x4,1))?t.vx4:-Math.abs(t.vx4)*t.bounce,t.vy2=1e-5<Math.abs(above(t.y2,0))?t.vy2:Math.abs(t.vy2)*t.bounce,t.vy2=1e-5<Math.abs(below(t.y2,1))?t.vy2:-Math.abs(t.vy2)*t.bounce,t.vy3=1e-5<Math.abs(above(t.y3,0))?t.vy3:Math.abs(t.vy3)*t.bounce,t.vy3=1e-5<Math.abs(below(t.y3,1))?t.vy3:-Math.abs(t.vy3)*t.bounce,t.vy4=1e-5<Math.abs(above(t.y4,0))?t.vy4:Math.abs(t.vy4)*t.bounce,t.vy4=1e-5<Math.abs(below(t.y4,1))?t.vy4:-Math.abs(t.vy4)*t.bounce,t.q1=t.x1,t.q2=t.x2,t.q3=t.x3,t.q4=t.x4,t.q5=t.y1,t.q6=t.y2,t.q7=t.y3,t.q8=t.y4,t.q6=Math.atan2(t.vx4,t.vy4),t.q5=sqrt(t.vx4*t.vx4+t.vy4*t.vy4),t.zoom=1.001,t.rot=0,t.warp=.2,t.wave_a=0,t},pixel_eqs:function(t){return t.r=.2,t.cx1=t.q4,t.cy1=t.q5,t.d=sqrt((t.x-t.cx1)*(t.x-t.cx1)+(t.y-t.cy1)*(t.y-t.cy1)),t.dir=-(t.r*t.r-t.d*t.d)*t.q3,t.x1=1e-5<Math.abs(above(t.d,t.r))?0:Math.sin(t.y-t.cy1)*t.dir,t.y1=1e-5<Math.abs(above(t.d,t.r))?0:-Math.sin(t.x-t.cx1)*t.dir,t.v=1,t.dx=t.x1*t.v,t.dy=t.y1*t.v,t},shapes:[{baseVals:{enabled:0},init_eqs:function(t){return t},frame_eqs:function(t){return t}},{baseVals:{enabled:0},init_eqs:function(t){return t},frame_eqs:function(t){return t}},{baseVals:{enabled:0},init_eqs:function(t){return t},frame_eqs:function(t){return t}},{baseVals:{enabled:0},init_eqs:function(t){return t},frame_eqs:function(t){return t}}],waves:[{baseVals:{enabled:0},init_eqs:function(t){return t},frame_eqs:function(t){return t},point_eqs:""},{baseVals:{enabled:0},init_eqs:function(t){return t},frame_eqs:function(t){return t},point_eqs:""},{baseVals:{enabled:0},init_eqs:function(t){return t},frame_eqs:function(t){return t},point_eqs:""},{baseVals:{enabled:0},init_eqs:function(t){return t},frame_eqs:function(t){return t},point_eqs:""}]}},{label:"Lava lamp",name:"Flexi - mindblob mix",preset:{baseVals:{rating:1,gammaadj:1,decay:1,echo_zoom:1,echo_alpha:.5,wave_thick:1,wave_brighten:0,wrap:0,wave_a:.004,wave_scale:.01,wave_smoothing:0,wave_mystery:-.44,modwavealphastart:1,modwavealphaend:1,warpanimspeed:.137,warpscale:13.125,zoom:.99951,warp:.99213,wave_y:.04,ob_size:.015,ob_r:.1,ob_g:.25,ob_a:1,ib_size:0,ib_b:1,mv_x:64,mv_y:48,mv_l:0,mv_b:0,mv_a:0},pixel_eqs:"",warp:` shader_body { 
  vec2 uv_1;
  vec2 my_uv_2;
  vec3 ret_3;
  vec2 tmpvar_4;
  tmpvar_4.x = q4;
  tmpvar_4.y = (1.0 - q8);
  vec2 tmpvar_5;
  tmpvar_5.x = -(q15);
  tmpvar_5.y = q16;
  vec2 domain_6;
  vec2 uv_rot_7;
  domain_6 = (uv - tmpvar_4);
  domain_6 = (domain_6 * aspect.xy);
  float tmpvar_8;
  tmpvar_8 = (1.0/((1.0 + exp(
    ((sqrt(dot (domain_6, domain_6)) - 0.07) * 50.0)
  ))));
  domain_6 = (domain_6 + ((tmpvar_5 * q13) * (aspect.wz * tmpvar_8)));
  float tmpvar_9;
  tmpvar_9 = sin(tmpvar_8);
  float tmpvar_10;
  tmpvar_10 = cos(tmpvar_8);
  uv_rot_7.x = ((tmpvar_10 * domain_6.x) - (tmpvar_9 * domain_6.y));
  uv_rot_7.y = ((tmpvar_9 * domain_6.x) + (tmpvar_10 * domain_6.y));
  uv_rot_7 = (uv_rot_7 * aspect.zw);
  uv_rot_7 = (uv_rot_7 + tmpvar_4);
  uv_1 = (clamp ((tmpvar_4 + 
    ((uv_rot_7 - tmpvar_4) * mix (1.0, 4.0, tmpvar_8))
  ), 0.0, 1.0) + (texsize.zw * vec2(0.0, 0.15)));
  vec2 tmpvar_11;
  tmpvar_11 = mix (uv_orig, uv_1, vec2(0.2, 0.2));
  uv_1 = tmpvar_11;
  vec2 tmpvar_12;
  tmpvar_12 = (vec2(1280.0, 1024.0) * texsize.zw);
  float tmpvar_13;
  tmpvar_13 = (((
    (texture (sampler_blur2, (tmpvar_11 + vec2(0.005, 0.0))).xyz * scale2)
   + bias2) - (
    (texture (sampler_blur2, (tmpvar_11 - vec2(0.005, 0.0))).xyz * scale2)
   + bias2)).x * tmpvar_12.x);
  float tmpvar_14;
  tmpvar_14 = (((
    (texture (sampler_blur2, (tmpvar_11 + vec2(0.0, 0.005))).xyz * scale2)
   + bias2) - (
    (texture (sampler_blur2, (tmpvar_11 - vec2(0.0, 0.005))).xyz * scale2)
   + bias2)).x * tmpvar_12.y);
  vec2 tmpvar_15;
  tmpvar_15.x = tmpvar_13;
  tmpvar_15.y = tmpvar_14;
  vec2 tmpvar_16;
  tmpvar_16.x = (((
    (texture (sampler_blur2, (tmpvar_11 + vec2(0.005, 0.0))).xyz * scale2)
   + bias2) - (
    (texture (sampler_blur2, (tmpvar_11 - vec2(0.005, 0.0))).xyz * scale2)
   + bias2)).x * tmpvar_12.x);
  tmpvar_16.y = (((
    (texture (sampler_blur2, (tmpvar_11 + vec2(0.0, 0.005))).xyz * scale2)
   + bias2) - (
    (texture (sampler_blur2, (tmpvar_11 - vec2(0.0, 0.005))).xyz * scale2)
   + bias2)).x * tmpvar_12.y);
  ret_3.x = texture (sampler_fw_main, ((tmpvar_11 - (tmpvar_15 * 0.006)) + (tmpvar_16 * 0.003))).x;
  ret_3.x = (ret_3.x + ((ret_3.x - 
    ((texture (sampler_blur3, tmpvar_11).xyz * scale3) + bias3)
  .x) * 0.1));
  ret_3.x = (ret_3.x + 0.004);
  vec2 tmpvar_17;
  tmpvar_17.x = tmpvar_14;
  tmpvar_17.y = -(tmpvar_13);
  my_uv_2 = (uv_orig + ((tmpvar_17 * 0.05) * (1.2 - 
    ((texture (sampler_blur3, uv_orig).xyz * scale3) + bias3)
  .y)));
  ret_3.z = texture (sampler_fw_main, my_uv_2).z;
  vec2 x_18;
  x_18 = (my_uv_2 - uv_orig);
  ret_3.z = (ret_3.z + ((
    ((ret_3.z - ((texture (sampler_blur1, uv_orig).xyz * scale1) + bias1).z) * sqrt(dot (x_18, x_18)))
   * 180.0) / sqrt(
    dot (tmpvar_12, tmpvar_12)
  )));
  ret_3.z = (ret_3.z * 0.85);
  ret_3.z = (ret_3.z + 0.008);
  vec2 tmpvar_19;
  tmpvar_19.x = -(tmpvar_14);
  tmpvar_19.y = tmpvar_13;
  my_uv_2 = (tmpvar_19 * 0.045);
  vec2 tmpvar_20;
  tmpvar_20.x = (((
    (texture (sampler_blur2, (tmpvar_11 + vec2(0.01, 0.0))).xyz * scale2)
   + bias2) - (
    (texture (sampler_blur2, (tmpvar_11 - vec2(0.01, 0.0))).xyz * scale2)
   + bias2)).y * tmpvar_12.x);
  tmpvar_20.y = (((
    (texture (sampler_blur2, (tmpvar_11 + vec2(0.0, 0.01))).xyz * scale2)
   + bias2) - (
    (texture (sampler_blur2, (tmpvar_11 - vec2(0.0, 0.01))).xyz * scale2)
   + bias2)).y * tmpvar_12.y);
  my_uv_2 = (my_uv_2 + (tmpvar_11 - (tmpvar_20 * 0.03)));
  ret_3.y = texture (sampler_fw_main, my_uv_2).y;
  ret_3.y = (ret_3.y + ((
    (ret_3.y - ((texture (sampler_blur3, my_uv_2).xyz * scale3) + bias3).y)
   * 0.1) + 0.03));
  vec4 tmpvar_21;
  tmpvar_21.w = 1.0;
  tmpvar_21.xyz = ret_3;
  ret = tmpvar_21.xyz;
 }`,comp:` shader_body { 
  vec2 dz_1;
  vec3 dy_2;
  vec3 dx_3;
  vec2 d_4;
  vec3 ret_5;
  vec2 tmpvar_6;
  vec2 tmpvar_7;
  tmpvar_7 = (vec2(1.0, 0.0) * texsize.zw);
  tmpvar_6.x = (texture (sampler_main, (uv + tmpvar_7)).xyz - texture (sampler_main, (uv - tmpvar_7)).xyz).y;
  vec2 tmpvar_8;
  tmpvar_8 = (vec2(0.0, 1.0) * texsize.zw);
  tmpvar_6.y = (texture (sampler_main, (uv + tmpvar_8)).xyz - texture (sampler_main, (uv - tmpvar_8)).xyz).y;
  d_4 = (texsize.zw * 2.0);
  dx_3 = (((texture (sampler_blur1, 
    (uv + (vec2(1.0, 0.0) * d_4))
  ).xyz * scale1) + bias1) - ((texture (sampler_blur1, 
    (uv - (vec2(1.0, 0.0) * d_4))
  ).xyz * scale1) + bias1));
  dy_2 = (((texture (sampler_blur1, 
    (uv + (vec2(0.0, 1.0) * d_4))
  ).xyz * scale1) + bias1) - ((texture (sampler_blur1, 
    (uv - (vec2(0.0, 1.0) * d_4))
  ).xyz * scale1) + bias1));
  vec2 tmpvar_9;
  tmpvar_9.x = dx_3.y;
  tmpvar_9.y = dy_2.y;
  dz_1 = ((tmpvar_6 * 3.0) + tmpvar_9);
  ret_5 = (vec3(((
    pow ((sqrt(dot (dz_1, dz_1)) * 0.8), 0.7)
   + 
    (((texture (sampler_blur2, uv).xyz * scale2) + bias2).y * 0.4)
  ) - 0.1)) * vec3(0.3, 0.5, 0.7));
  vec2 tmpvar_10;
  tmpvar_10.x = dx_3.x;
  tmpvar_10.y = dy_2.x;
  vec3 tmpvar_11;
  tmpvar_11 = mix (mix (ret_5, vec3(0.2, 0.1, 0.0), vec3((texture (sampler_main, 
    (uv + ((tmpvar_10 * texsize.zw) * 18.0))
  ).x * 6.0))), vec3(1.0, 1.0, 1.0), texture (sampler_main, uv).zzz);
  ret_5 = tmpvar_11;
  vec4 tmpvar_12;
  tmpvar_12.w = 1.0;
  tmpvar_12.xyz = tmpvar_11;
  ret = tmpvar_12.xyz;
 }`,init_eqs:function(t){return t.y3=0,t.y1=0,t.q12=0,t.x1=0,t.vx3=0,t.q13=0,t.q15=0,t.q6=0,t.dt=0,t.q1=0,t.q5=0,t.q9=0,t.vx4=0,t.x3=0,t.q11=0,t.q10=0,t.xx2=0,t.q4=0,t.yy1=0,t.vy4=0,t.q16=0,t.x4=0,t.x2=0,t.vy2=0,t.y2=0,t.q2=0,t.q14=0,t.vx2=0,t.q3=0,t.y4=0,t.q7=0,t.vy3=0,t.xx1=0,t.q8=0,t},frame_eqs:function(t){return t.warp=0,t.wave_a=0,t.xx1=.9*t.xx1+.01*t.bass,t.xx2=.9*t.xx2+.01*t.treb,t.yy1=.94*t.yy1+.0075*(t.treb+t.bass),t.x1=.5+2*(t.xx1-t.xx2),t.y1=.4+1.5*t.yy1,t.dt=div(.03,t.fps),t.vx2=t.vx2*(1-2*t.dt)+10*t.dt*(t.x1+t.x3-2*t.x2),t.vy2=t.vy2*(1-2*t.dt)+t.dt*(10*(t.y1+t.y3-2*t.y2)-.5),t.vx3=t.vx3*(1-2*t.dt)+10*t.dt*(t.x2+t.x4-2*t.x3),t.vy3=t.vy3*(1-2*t.dt)+t.dt*(10*(t.y2+t.y4-2*t.y3)-.5),t.vx4=t.vx4*(1-2*t.dt)+10*t.dt*(t.x3-t.x4),t.vy4=t.vy4*(1-2*t.dt)+t.dt*(10*(t.y3-t.y4)-.5),t.x2+=t.vx2,t.y2+=t.vy2,t.x3+=t.vx3,t.y3+=t.vy3,t.x4+=t.vx4,t.y4+=t.vy4,t.vx2=1e-5<Math.abs(above(t.x2,0))?t.vx2:.5*Math.abs(t.vx2),t.vx2=1e-5<Math.abs(below(t.x2,1))?t.vx2:.5*-Math.abs(t.vx2),t.vx3=1e-5<Math.abs(above(t.x3,0))?t.vx3:.5*Math.abs(t.vx3),t.vx3=1e-5<Math.abs(below(t.x3,1))?t.vx3:.5*-Math.abs(t.vx3),t.vx4=1e-5<Math.abs(above(t.x4,0))?t.vx4:.5*Math.abs(t.vx4),t.vx4=1e-5<Math.abs(below(t.x4,1))?t.vx4:.5*-Math.abs(t.vx4),t.vy2=1e-5<Math.abs(above(t.y2,0))?t.vy2:.5*Math.abs(t.vy2),t.vy2=1e-5<Math.abs(below(t.y2,1))?t.vy2:.5*-Math.abs(t.vy2),t.vy3=1e-5<Math.abs(above(t.y3,0))?t.vy3:.5*Math.abs(t.vy3),t.vy3=1e-5<Math.abs(below(t.y3,1))?t.vy3:.5*-Math.abs(t.vy3),t.vy4=1e-5<Math.abs(above(t.y4,0))?t.vy4:.5*Math.abs(t.vy4),t.vy4=1e-5<Math.abs(below(t.y4,1))?t.vy4:.5*-Math.abs(t.vy4),t.q1=t.x1,t.q2=t.x2,t.q3=t.x3,t.q4=t.x4,t.q5=t.y1,t.q6=t.y2,t.q7=t.y3,t.q8=t.y4,t.q9=div(1,t.aspectx),t.q10=div(1,t.aspecty),t.q11=t.aspectx,t.q12=t.aspecty,t.q13=sqrt(t.vx4*t.vx4+t.vy4*t.vy4),t.q14=Math.atan2(t.vx4,t.vy4),t.q15=Math.sin(t.q14),t.q16=Math.cos(t.q14),t},pixel_eqs:"",shapes:[{baseVals:{enabled:1,sides:100,thickoutline:1,rad:.02015,tex_ang:.12566,tex_zoom:1.51878,r:0,a:.1,g2:0,border_a:0},init_eqs:function(t){return t},frame_eqs:function(t){return t}},{baseVals:{enabled:0},init_eqs:function(t){return t},frame_eqs:function(t){return t}},{baseVals:{enabled:0},init_eqs:function(t){return t},frame_eqs:function(t){return t}},{baseVals:{enabled:0},init_eqs:function(t){return t},frame_eqs:function(t){return t}}],waves:[{baseVals:{enabled:0},init_eqs:function(t){return t},frame_eqs:function(t){return t},point_eqs:""},{baseVals:{enabled:0},init_eqs:function(t){return t},frame_eqs:function(t){return t},point_eqs:""},{baseVals:{enabled:0},init_eqs:function(t){return t},frame_eqs:function(t){return t},point_eqs:""},{baseVals:{enabled:0},init_eqs:function(t){return t},frame_eqs:function(t){return t},point_eqs:""}]}},{label:"Spiral swing",name:"flexi - swing out on the spiral",preset:{baseVals:{rating:5,gammaadj:1.56,decay:1,echo_zoom:.362,echo_orient:1,wave_thick:1,wave_brighten:0,darken:1,wave_a:.001,wave_scale:1.599,wave_smoothing:0,wave_mystery:-.5,modwavealphastart:2,modwavealphaend:2,warpscale:.107,zoomexp:.1584,fshader:1,warp:.01,wave_r:.51,wave_g:.5,ob_size:0,ob_a:1,ib_r:0,ib_g:0,ib_b:0,ib_a:1,mv_x:64,mv_y:48,mv_l:.5,mv_r:0,mv_g:0,mv_b:0,mv_a:0},warp:` shader_body { 
  vec3 tmpvar_1;
  vec4 tmpvar_2;
  tmpvar_2 = texture (sampler_main, uv);
  tmpvar_1 = vec3((((tmpvar_2.x + tmpvar_2.y) + tmpvar_2.z) * 0.33333));
  vec4 tmpvar_3;
  tmpvar_3.w = 1.0;
  tmpvar_3.xyz = ((texture (sampler_main, clamp (
    (uv - ((vec2(0.0, 0.0168) * (tmpvar_1 - 0.35).xy) * (tmpvar_1 - 0.4).xy))
  , 0.0, 1.0)).xyz - 0.001) + ((texture (sampler_noise_lq, 
    (((uv_orig * texsize.xy) * (texsize_noise_lq.zw * 2.0)) + rand_frame.xy)
  ) - 0.5) * 0.04).xyz);
  ret = tmpvar_3.xyz;
 }`,comp:` shader_body { 
  vec2 tmpvar_1;
  tmpvar_1 = ((uv - 0.5).yx * aspect.zw);
  float tmpvar_2;
  float tmpvar_3;
  tmpvar_3 = (min (abs(
    (tmpvar_1.x / tmpvar_1.y)
  ), 1.0) / max (abs(
    (tmpvar_1.x / tmpvar_1.y)
  ), 1.0));
  float tmpvar_4;
  tmpvar_4 = (tmpvar_3 * tmpvar_3);
  tmpvar_4 = (((
    ((((
      ((((-0.01213232 * tmpvar_4) + 0.05368138) * tmpvar_4) - 0.1173503)
     * tmpvar_4) + 0.1938925) * tmpvar_4) - 0.3326756)
   * tmpvar_4) + 0.9999793) * tmpvar_3);
  tmpvar_4 = (tmpvar_4 + (float(
    (abs((tmpvar_1.x / tmpvar_1.y)) > 1.0)
  ) * (
    (tmpvar_4 * -2.0)
   + 1.570796)));
  tmpvar_2 = (tmpvar_4 * sign((tmpvar_1.x / tmpvar_1.y)));
  if ((abs(tmpvar_1.y) > (1e-08 * abs(tmpvar_1.x)))) {
    if ((tmpvar_1.y < 0.0)) {
      if ((tmpvar_1.x >= 0.0)) {
        tmpvar_2 += 3.141593;
      } else {
        tmpvar_2 = (tmpvar_2 - 3.141593);
      };
    };
  } else {
    tmpvar_2 = (sign(tmpvar_1.x) * 1.570796);
  };
  vec2 tmpvar_5;
  tmpvar_5.x = (tmpvar_2 * q11);
  tmpvar_5.y = (((0.5 * 
    log(sqrt(dot (tmpvar_1, tmpvar_1)))
  ) - (tmpvar_2 * q11)) + q12);
  vec4 tmpvar_6;
  tmpvar_6.w = 1.0;
  tmpvar_6.xyz = pow (texture (sampler_main, (0.5 + (
    (0.5 - abs(((
      fract((tmpvar_5 * 0.5))
     * 2.0) - 1.0)))
   * vec2(0.96, 1.0)))).xyz, vec3(0.618034, 0.618034, 0.618034));
  ret = tmpvar_6.xyz;
 }`,init_eqs:function(t){return t.d=0,t.y3=0,t.y1=0,t.xx=0,t.s=0,t.q12=0,t.x1=0,t.vx3=0,t.q6=0,t.dt=0,t.q1=0,t.q5=0,t.v=0,t.vx4=0,t.mm=0,t.tt=0,t.grav=0,t.x3=0,t.xx2=0,t.q4=0,t.a=0,t.yy1=0,t.vy4=0,t.dir=0,t.bounce=0,t.x4=0,t.t=0,t.r=0,t.x2=0,t.mx=0,t.mn=0,t.vy2=0,t.y2=0,t.bb=0,t.q2=0,t.spring=0,t.vx2=0,t.q3=0,t.resist=0,t.yy=0,t.y4=0,t.vy3=0,t.xx1=0,t.q8=0,t.q11=div(.5,Math.asin(1)),t},frame_eqs:function(t){return t.ib_r=.3*Math.sin(5*t.time)+.7,t.ib_g=.3*Math.sin(4*t.time)+.3,t.ib_b=.5*Math.sin(4*div(t.time,3))+.5,t.xx1=.9*t.xx1+.01*t.bass,t.xx2=.9*t.xx2+.01*t.treb,t.yy1=.94*t.yy1+.0075*(t.treb+t.bass),t.x1=.5+3*(t.xx1-t.xx2),t.y1=.4+t.yy1,t.x1=Math.max(0,Math.min(1,t.x1)),t.y1=Math.max(0,Math.min(1,t.y1)),t.spring=25,t.grav=1.1,t.resist=1,t.bounce=.85,t.dt=2e-4*div(60,t.fps),t.vx2=t.vx2*(1-t.resist*t.dt)+t.dt*(t.x1+t.x3-2*t.x2)*t.spring,t.vy2=t.vy2*(1-t.resist*t.dt)+t.dt*((t.y1+t.y3-2*t.y2)*t.spring-t.grav),t.vx3=t.vx3*(1-t.resist*t.dt)+t.dt*(t.x2+t.x4-2*t.x3)*t.spring,t.vy3=t.vy3*(1-t.resist*t.dt)+t.dt*((t.y2+t.y4-2*t.y3)*t.spring-t.grav),t.vx4=t.vx4*(1-t.resist*t.dt)+t.dt*(t.x3-t.x4)*t.spring,t.vy4=t.vy4*(1-t.resist*t.dt)+t.dt*((t.y3-t.y4)*t.spring-t.grav),t.x2+=t.vx2,t.y2+=t.vy2,t.x3+=t.vx3,t.y3+=t.vy3,t.x4+=t.vx4,t.y4+=t.vy4,t.vx2=1e-5<Math.abs(above(t.x2,0))?t.vx2:Math.abs(t.vx2)*t.bounce,t.vx2=1e-5<Math.abs(below(t.x2,1))?t.vx2:-Math.abs(t.vx2)*t.bounce,t.vx3=1e-5<Math.abs(above(t.x3,0))?t.vx3:Math.abs(t.vx3)*t.bounce,t.vx3=1e-5<Math.abs(below(t.x3,1))?t.vx3:-Math.abs(t.vx3)*t.bounce,t.vx4=1e-5<Math.abs(above(t.x4,0))?t.vx4:Math.abs(t.vx4)*t.bounce,t.vx4=1e-5<Math.abs(below(t.x4,1))?t.vx4:-Math.abs(t.vx4)*t.bounce,t.vy2=1e-5<Math.abs(above(t.y2,0))?t.vy2:Math.abs(t.vy2)*t.bounce,t.vy2=1e-5<Math.abs(below(t.y2,1))?t.vy2:-Math.abs(t.vy2)*t.bounce,t.vy3=1e-5<Math.abs(above(t.y3,0))?t.vy3:Math.abs(t.vy3)*t.bounce,t.vy3=1e-5<Math.abs(below(t.y3,1))?t.vy3:-Math.abs(t.vy3)*t.bounce,t.vy4=1e-5<Math.abs(above(t.y4,0))?t.vy4:Math.abs(t.vy4)*t.bounce,t.vy4=1e-5<Math.abs(below(t.y4,1))?t.vy4:-Math.abs(t.vy4)*t.bounce,t.q4=t.x4,t.q8=t.y4,t.q1=t.aspectx,t.q2=t.aspecty,t.zoom=1,t.warp=0,t.bb=.99*t.bb+.02*t.bass,t.mm=.99*t.mm+.02*t.mid,t.tt=.99*t.tt+.02*t.treb,t.mx=Math.max(Math.max(t.bb,t.mm),t.tt),t.mn=Math.min(Math.min(t.bb,t.mm),t.tt),t.ob_r=div(t.bb-t.mn,t.mx-t.mn),t.ob_b=div(t.mm-t.mn,t.mx-t.mn),t.ob_g=div(t.tt-t.mn,t.mx-t.mn),t.q6=Math.atan2(t.vx4,t.vy4),t.q5=sqrt(t.vx4*t.vx4+t.vy4*t.vy4),t.a=.95*t.a+t.q5,t.s=.9*t.s+t.a,t.q3=.1*t.s,t.t+=div(.1,t.fps),t.t=1e-5<Math.abs(above(t.t,2))?t.t-2:t.t,t.q12=-t.t,t.monitor=t.t,t.wave_a=0,t},pixel_eqs:function(t){return t.x=.5+(t.x-.5)*t.q1,t.y=.5+(t.y-.5)*t.q2,t.dir=-t.q6+0*Math.asin(1),t.xx=t.q4,t.yy=1-t.q8,t.dx=0,t.dy=0,t.d=sqrt((t.x-t.xx)*(t.x-t.xx)+(t.y-t.yy)*(t.y-t.yy)),t.r=.08,t.v=-15*t.q5,t.dx=t.v*Math.sin(t.dir)*(t.r-t.d)*(1-sigmoid(t.d-t.r,200))*t.q2,t.dy=t.v*Math.cos(t.dir)*(t.r-t.d)*(1-sigmoid(t.d-t.r,200))*t.q1,t},shapes:[{baseVals:{enabled:0},init_eqs:function(t){return t},frame_eqs:function(t){return t}},{baseVals:{enabled:0},init_eqs:function(t){return t},frame_eqs:function(t){return t}},{baseVals:{enabled:0},init_eqs:function(t){return t},frame_eqs:function(t){return t}},{baseVals:{enabled:0},init_eqs:function(t){return t},frame_eqs:function(t){return t}}],waves:[{baseVals:{enabled:0},init_eqs:function(t){return t},frame_eqs:function(t){return t},point_eqs:""},{baseVals:{enabled:0},init_eqs:function(t){return t},frame_eqs:function(t){return t},point_eqs:""},{baseVals:{enabled:0},init_eqs:function(t){return t},frame_eqs:function(t){return t},point_eqs:""},{baseVals:{enabled:0},init_eqs:function(t){return t},frame_eqs:function(t){return t},point_eqs:""}]}},{label:"Oil slick",name:"Flexi - truly soft piece of software - this is generic texturing (Jelly) ",preset:{baseVals:{rating:4,gammaadj:1,decay:1,echo_zoom:1,echo_alpha:.5,wave_thick:1,wave_brighten:0,wave_a:.004,wave_scale:.01,wave_smoothing:0,wave_mystery:-.44,modwavealphastart:1,modwavealphaend:1,warpanimspeed:.01,warpscale:100,zoomexp:.24298,zoom:.9901,warp:.01,wave_y:.04,ob_size:0,ob_g:1,ib_size:0,ib_r:0,ib_g:0,ib_b:0,mv_x:64,mv_y:48,mv_l:0,mv_b:0,mv_a:0,b1ed:0},pixel_eqs:"",warp:` shader_body { 
  vec2 my_uv_1;
  vec3 ret_2;
  vec2 tmpvar_3;
  tmpvar_3 = (0.02 * aspect.zw);
  vec3 tmpvar_4;
  tmpvar_4 = (((texture (sampler_blur2, 
    ((uv + (vec2(1.0, 0.0) * tmpvar_3)) - floor((uv + (vec2(1.0, 0.0) * tmpvar_3))))
  ).xyz * scale2) + bias2) - ((texture (sampler_blur2, 
    ((uv - (vec2(1.0, 0.0) * tmpvar_3)) - floor((uv - (vec2(1.0, 0.0) * tmpvar_3))))
  ).xyz * scale2) + bias2));
  vec3 tmpvar_5;
  tmpvar_5 = (((texture (sampler_blur2, 
    ((uv + (vec2(0.0, 1.0) * tmpvar_3)) - floor((uv + (vec2(0.0, 1.0) * tmpvar_3))))
  ).xyz * scale2) + bias2) - ((texture (sampler_blur2, 
    ((uv - (vec2(0.0, 1.0) * tmpvar_3)) - floor((uv - (vec2(0.0, 1.0) * tmpvar_3))))
  ).xyz * scale2) + bias2));
  vec3 tmpvar_6;
  tmpvar_6 = ((texture (sampler_blur1, uv).xyz * scale1) + bias1);
  vec2 tmpvar_7;
  tmpvar_7.x = tmpvar_4.y;
  tmpvar_7.y = tmpvar_5.y;
  vec2 tmpvar_8;
  tmpvar_8.x = tmpvar_5.x;
  tmpvar_8.y = -(tmpvar_4.x);
  vec2 tmpvar_9;
  tmpvar_9 = ((uv - (tmpvar_7 * vec2(0.01, 0.01))) - (tmpvar_8 * -0.02));
  ret_2.y = texture (sampler_fc_main, (tmpvar_9 - floor(tmpvar_9))).y;
  ret_2.y = (ret_2.y + ((
    (ret_2.y - tmpvar_6.y)
   * 0.02) + 0.005));
  vec2 tmpvar_10;
  tmpvar_10.x = tmpvar_4.x;
  tmpvar_10.y = tmpvar_5.x;
  vec2 tmpvar_11;
  tmpvar_11.x = tmpvar_5.z;
  tmpvar_11.y = -(tmpvar_4.z);
  my_uv_1 = ((uv - (tmpvar_10 * vec2(0.01, 0.01))) - (tmpvar_11 * -0.02));
  ret_2.x = texture (sampler_fc_main, (my_uv_1 - floor(my_uv_1))).x;
  ret_2.x = (ret_2.x + ((
    (ret_2.x - tmpvar_6.x)
   * 0.02) + 0.005));
  vec2 tmpvar_12;
  tmpvar_12.x = tmpvar_4.z;
  tmpvar_12.y = tmpvar_5.z;
  vec2 tmpvar_13;
  tmpvar_13.x = tmpvar_5.y;
  tmpvar_13.y = -(tmpvar_4.y);
  my_uv_1 = ((uv - (tmpvar_12 * vec2(0.01, 0.01))) - (tmpvar_13 * -0.02));
  ret_2.z = texture (sampler_fc_main, (my_uv_1 - floor(my_uv_1))).z;
  ret_2.z = (ret_2.z + ((
    (ret_2.z - tmpvar_6.z)
   * 0.02) + 0.005));
  vec4 tmpvar_14;
  tmpvar_14.w = 1.0;
  tmpvar_14.xyz = ret_2;
  ret = tmpvar_14.xyz;
 }`,comp:` shader_body { 
  vec2 uv2_1;
  vec3 ret_2;
  uv2_1 = (uv + (vec2(1.0, 0.0) * texsize.zw));
  float tmpvar_3;
  tmpvar_3 = (((texture (sampler_main, uv2_1).xyz + 
    (((texture (sampler_blur1, uv2_1).xyz * scale1) + bias1) * 0.4)
  ) + (
    ((texture (sampler_blur2, uv2_1).xyz * scale2) + bias2)
   * 0.15)) + ((
    (texture (sampler_blur3, uv2_1).xyz * scale3)
   + bias3) * 0.1)).x;
  uv2_1 = (uv + (vec2(-1.0, 0.0) * texsize.zw));
  float tmpvar_4;
  tmpvar_4 = (((texture (sampler_main, uv2_1).xyz + 
    (((texture (sampler_blur1, uv2_1).xyz * scale1) + bias1) * 0.4)
  ) + (
    ((texture (sampler_blur2, uv2_1).xyz * scale2) + bias2)
   * 0.15)) + ((
    (texture (sampler_blur3, uv2_1).xyz * scale3)
   + bias3) * 0.1)).x;
  uv2_1 = (uv + (vec2(0.0, 1.0) * texsize.zw));
  float tmpvar_5;
  tmpvar_5 = (((texture (sampler_main, uv2_1).xyz + 
    (((texture (sampler_blur1, uv2_1).xyz * scale1) + bias1) * 0.4)
  ) + (
    ((texture (sampler_blur2, uv2_1).xyz * scale2) + bias2)
   * 0.15)) + ((
    (texture (sampler_blur3, uv2_1).xyz * scale3)
   + bias3) * 0.1)).x;
  uv2_1 = (uv + (vec2(0.0, -1.0) * texsize.zw));
  vec3 tmpvar_6;
  tmpvar_6.z = 0.14;
  tmpvar_6.x = (tmpvar_3 - tmpvar_4);
  tmpvar_6.y = (tmpvar_5 - ((
    (texture (sampler_main, uv2_1).xyz + (((texture (sampler_blur1, uv2_1).xyz * scale1) + bias1) * 0.4))
   + 
    (((texture (sampler_blur2, uv2_1).xyz * scale2) + bias2) * 0.15)
  ) + (
    ((texture (sampler_blur3, uv2_1).xyz * scale3) + bias3)
   * 0.1)).x);
  ret_2 = (0.5 + (0.5 * normalize(tmpvar_6)));
  vec2 x_7;
  x_7 = (ret_2.xy - 0.5);
  ret_2 = (ret_2 * clamp ((
    sqrt(dot (x_7, x_7))
   * 5.0), 0.0, 1.0));
  ret_2 = ret_2.xxy;
  ret_2 = (ret_2 + 1.15);
  ret_2 = (ret_2 * mix (ret_2, (ret_2 * 
    (((texture (sampler_blur3, uv).xyz * scale3) + bias3) - ((texture (sampler_blur1, uv).xyz * scale1) + bias1))
  ), pow (hue_shader.zxy, ret_2)));
  ret_2 = (ret_2 * ret_2);
  vec4 tmpvar_8;
  tmpvar_8.w = 1.0;
  tmpvar_8.xyz = ret_2;
  ret = tmpvar_8.xyz;
 }`,init_eqs:function(t){return t.x1=.9,t.y1=.5,t.x2=.5,t.y2=.5,t.x3=.5,t.y3=.5,t.x4=.5,t.y4=.5,t},frame_eqs:function(t){return t.zoom=1,t.warp=0,t},pixel_eqs:"",shapes:[{baseVals:{enabled:1,sides:100,thickoutline:1,rad:.01,tex_ang:.12566,tex_zoom:1.51878,r:.05,a:.1,g2:0,border_a:0},init_eqs:function(t){return t},frame_eqs:function(t){return t}},{baseVals:{enabled:0},init_eqs:function(t){return t},frame_eqs:function(t){return t}},{baseVals:{enabled:0},init_eqs:function(t){return t},frame_eqs:function(t){return t}},{baseVals:{enabled:0},init_eqs:function(t){return t},frame_eqs:function(t){return t}}],waves:[{baseVals:{enabled:0},init_eqs:function(t){return t},frame_eqs:function(t){return t},point_eqs:""},{baseVals:{enabled:0},init_eqs:function(t){return t},frame_eqs:function(t){return t},point_eqs:""},{baseVals:{enabled:0},init_eqs:function(t){return t},frame_eqs:function(t){return t},point_eqs:""},{baseVals:{enabled:0},init_eqs:function(t){return t},frame_eqs:function(t){return t},point_eqs:""}]}},{label:"Prism",name:"martin + flexi - diamond cutter [prismaticvortex.com] - camille - i wish i wish i wish i was constrained",preset:{baseVals:{rating:4,gammaadj:1.98,decay:.5,echo_zoom:1,echo_alpha:.5,echo_orient:3,wave_mode:7,additivewave:1,modwavealphabyvolume:1,wave_brighten:0,darken:1,wave_a:.001,wave_scale:1.157,wave_smoothing:.63,modwavealphastart:.71,modwavealphaend:1.3,warpscale:1.331,zoom:.9995,warp:.009,wave_r:.65,wave_g:.65,wave_b:.65,ob_size:.5,ob_r:.01,ib_size:.26,mv_x:64,mv_y:48,mv_l:0,mv_a:0,b1x:.7,b1ed:0},pixel_eqs:"",warp:` shader_body { 
  vec2 tmpvar_1;
  tmpvar_1 = (((uv_orig * texsize.xy) * (texsize_noise_lq.zw * 1.5)) + rand_frame.xy);
  vec4 tmpvar_2;
  tmpvar_2.w = 1.0;
  tmpvar_2.xyz = ((texture (sampler_main, (
    mix (uv_orig, uv, vec2(((dot (texture (sampler_main, 
      mix (uv_orig, uv, vec2(4.0, 4.0))
    ).xyz, vec3(0.32, 0.49, 0.29)) - dot (
      ((texture (sampler_blur2, mix (uv_orig, uv, vec2(-12.0, -12.0))).xyz * scale2) + bias2)
    , vec3(0.32, 0.49, 0.29))) * 12.0)))
   + 
    (((texture (sampler_noise_lq, tmpvar_1) - 0.5).xy * texsize.zw) * 0.5)
  )).xyz + (
    (texture (sampler_noise_lq, tmpvar_1) - 0.5)
   * 0.006).xyz) + -0.0006);
  ret = tmpvar_2.xyz;
 }`,comp:` shader_body { 
  vec2 uv_1;
  vec3 ret2_2;
  vec2 uv2_3;
  vec3 ret_4;
  uv2_3.y = uv.y;
  uv2_3.x = (1.0 - uv.x);
  uv2_3 = (0.5 + ((uv2_3 - 0.5) * 0.98));
  uv_1 = (0.5 + ((uv - 0.5) * 0.98));
  vec2 tmpvar_5;
  tmpvar_5 = (texsize.zw * 4.0);
  vec3 tmpvar_6;
  tmpvar_6 = (((texture (sampler_blur1, 
    (uv_1 + (vec2(1.0, 0.0) * tmpvar_5))
  ).xyz * scale1) + bias1) - ((texture (sampler_blur1, 
    (uv_1 - (vec2(1.0, 0.0) * tmpvar_5))
  ).xyz * scale1) + bias1));
  vec3 tmpvar_7;
  tmpvar_7 = (((texture (sampler_blur1, 
    (uv_1 + (vec2(0.0, 1.0) * tmpvar_5))
  ).xyz * scale1) + bias1) - ((texture (sampler_blur1, 
    (uv_1 - (vec2(0.0, 1.0) * tmpvar_5))
  ).xyz * scale1) + bias1));
  vec3 tmpvar_8;
  tmpvar_8.z = 0.0;
  tmpvar_8.x = dot (tmpvar_6, vec3(0.32, 0.49, 0.29));
  tmpvar_8.y = dot (tmpvar_7, vec3(0.32, 0.49, 0.29));
  vec4 tmpvar_9;
  tmpvar_9 = texture (sampler_noisevol_hq, ((vec3(0.05, 0.05, 0.0) * (
    ((uv_1.xyy + (tmpvar_8 * 0.5)) * texsize.xyy)
   * texsize_noisevol_hq.zww)) + (vec3(0.0, 0.0, 0.2) * time)));
  vec2 tmpvar_10;
  tmpvar_10.x = dot (tmpvar_6, vec3(0.32, 0.49, 0.29));
  tmpvar_10.y = dot (tmpvar_7, vec3(0.32, 0.49, 0.29));
  uv_1 = (uv_1 - (tmpvar_10 * 0.04));
  vec2 tmpvar_11;
  tmpvar_11.x = dot (((
    (texture (sampler_blur1, (uv2_3 + (vec2(1.0, 0.0) * tmpvar_5))).xyz * scale1)
   + bias1) - (
    (texture (sampler_blur1, (uv2_3 - (vec2(1.0, 0.0) * tmpvar_5))).xyz * scale1)
   + bias1)), vec3(0.32, 0.49, 0.29));
  tmpvar_11.y = dot (((
    (texture (sampler_blur1, (uv2_3 + (vec2(0.0, 1.0) * tmpvar_5))).xyz * scale1)
   + bias1) - (
    (texture (sampler_blur1, (uv2_3 - (vec2(0.0, 1.0) * tmpvar_5))).xyz * scale1)
   + bias1)), vec3(0.32, 0.49, 0.29));
  uv2_3 = (uv2_3 - (tmpvar_11 * 0.04));
  ret_4 = (abs((
    ((texture (sampler_main, uv_1).xyz + ((texture (sampler_blur1, uv_1).xyz * scale1) + bias1)) - ((texture (sampler_blur2, uv_1).xyz * scale2) + bias2))
   - 
    ((texture (sampler_blur3, uv_1).xyz * scale3) + bias3)
  )) * (dot (tmpvar_9, vec4(0.32, 0.49, 0.29, 0.0)) * 3.0));
  ret2_2 = (abs((
    ((texture (sampler_main, uv2_3).xyz + ((texture (sampler_blur1, uv2_3).xyz * scale1) + bias1)) - ((texture (sampler_blur2, uv2_3).xyz * scale2) + bias2))
   - 
    ((texture (sampler_blur3, uv2_3).xyz * scale3) + bias3)
  )) * (dot (tmpvar_9, vec4(0.32, 0.49, 0.29, 0.0)) * 3.0));
  ret2_2 = (0.5 - pow (ret2_2, vec3(0.5, 0.5, 0.5)));
  ret_4 = (pow (ret_4, vec3(0.5, 0.5, 0.5)) - (0.3 - ret2_2));
  vec4 tmpvar_12;
  tmpvar_12.w = 1.0;
  tmpvar_12.xyz = ret_4;
  ret = tmpvar_12.xyz;
 }`,init_eqs:function(t){return t.d=0,t.n=0,t.z=0,t.n2=0,t.q25=0,t.w2=0,t.q22=0,t.q21=0,t.q29=0,t.j3=0,t.q1=0,t.n1=0,t.v=0,t.w3=0,t.q31=0,t.q23=0,t.q24=0,t.pi=0,t.pi2inv=0,t.j2=0,t.w1=0,t.zz=0,t.vol=0,t.j1=0,t.q27=0,t.maskangle=0,t.q3=0,t.q32=0,t.q28=0,t.q30=0,t.q20=0,t.mtime=0,t.x1=2,t.y1=2,t.z1=2,t},frame_eqs:function(t){return t.d=20,t.z=4,t.zz=1+0*t.bass_att,t.pi=2*Math.asin(1),t.pi2inv=div(.5,t.pi),t.maskangle=Math.asin(div(1,t.d)),t.q32=t.maskangle,t.q31=t.d,t.q30=t.z,t.q29=t.pi2inv,t.q28=t.pi,t.q27=div(1,t.zz),t.v=.4,t.j1=.95*t.j1+sqr(4*t.bass)*t.v,t.j2=.95*t.j2+sqr(4*t.mid)*t.v,t.j3=.95*t.j3+sqr(4*t.treb)*t.v,t.n+=.0152*t.j1,t.n1+=.0152*t.j2,t.n2+=.0152*t.j3,t.vol=.25*(t.bass+t.mid+t.treb),t.vol=t.vol,t.q3=t.vol,t.mtime+=.01*t.vol,t.q1=t.mtime,t.zoom+=.015*t.vol,t.w1=.01*t.n,t.w2=.01*t.n1,t.w3=.01*t.n2,t.q20=Math.cos(t.w1),t.q21=Math.sin(t.w1),t.q22=Math.cos(t.w2),t.q23=Math.sin(t.w2),t.q24=Math.cos(t.w3),t.q25=Math.sin(t.w3),t},pixel_eqs:"",shapes:[{baseVals:{enabled:1,sides:14,num_inst:512,rad:.1026,tex_ang:.62832,r2:1,g2:0,a2:1,border_a:0},init_eqs:function(t){return t.ma=0,t.mx=0,t.my=0,t.r_border=0,t.g_border=0,t.b_border=0,t},frame_eqs:function(t){return t.ma+=3.1415*above(t.bass,1)*.01*t.bass,t.ma-=3.1415*above(t.treb,1)*.01*t.treb,t.mx+=2e-4*Math.cos(t.ma),t.my+=2e-4*Math.sin(t.ma),t.mx=1e-5<Math.abs(above(t.mx,.9))?.9-t.mx:t.mx,t.my=1e-5<Math.abs(above(t.my,.9))?.9-t.my:t.my,t.mx=1e-5<Math.abs(below(t.mx,.1))?.9+t.mx:t.mx,t.my=1e-5<Math.abs(below(t.my,.1))?.9+t.my:t.my,t.x=t.mx,t.y=t.my,t.rad=div(t.bass+t.treb,100),t.a=above(t.bass+t.mid+t.treb,.8),t.r=div(Math.floor(randint(100)),100),t.g=div(Math.floor(randint(100)),100),t.b=div(Math.floor(randint(100)),100),t.r2=div(Math.floor(randint(100)),100),t.g2=div(Math.floor(randint(100)),100),t.b2=div(Math.floor(randint(100)),100),t.r_border=div(Math.floor(randint(100)),100),t.g_border=div(Math.floor(randint(100)),100),t.b_border=div(Math.floor(randint(100)),100),t}},{baseVals:{enabled:1,sides:23,num_inst:1024,rad:.10262,ang:.43982,tex_ang:.62832,a:.5,r2:1,g2:0,a2:.5,border_a:0},init_eqs:function(t){return t.ma=0,t.mx=0,t.my=0,t.r_border=0,t.g_border=0,t.b_border=0,t},frame_eqs:function(t){return t.ma+=3.1415*above(t.bass,1)*.05*t.bass,t.ma-=3.1415*above(t.mid,1)*.05*t.mid,t.mx+=1e-4*Math.cos(t.ma),t.my+=1e-4*Math.sin(t.ma),t.mx=1e-5<Math.abs(above(t.mx,.9))?.9-t.mx:t.mx,t.my=1e-5<Math.abs(above(t.my,.9))?.9-t.my:t.my,t.mx=1e-5<Math.abs(below(t.mx,.1))?.9+t.mx:t.mx,t.my=1e-5<Math.abs(below(t.my,.1))?.9+t.my:t.my,t.x=t.mx,t.y=t.my,t.rad=div(t.bass+t.treb,75),t.a=above(t.bass+t.mid+t.treb,.1),t.r=div(Math.floor(randint(100)),100),t.g=div(Math.floor(randint(100)),100),t.b=div(Math.floor(randint(100)),100),t.r2=div(Math.floor(randint(100)),100),t.g2=div(Math.floor(randint(100)),100),t.b2=div(Math.floor(randint(100)),100),t.r_border=div(Math.floor(randint(100)),100),t.g_border=div(Math.floor(randint(100)),100),t.b_border=div(Math.floor(randint(100)),100),t}},{baseVals:{enabled:0},init_eqs:function(t){return t},frame_eqs:function(t){return t}},{baseVals:{enabled:0},init_eqs:function(t){return t},frame_eqs:function(t){return t}}],waves:[{baseVals:{enabled:0},init_eqs:function(t){return t},frame_eqs:function(t){return t},point_eqs:""},{baseVals:{enabled:0},init_eqs:function(t){return t},frame_eqs:function(t){return t},point_eqs:""},{baseVals:{enabled:0},init_eqs:function(t){return t},frame_eqs:function(t){return t},point_eqs:""},{baseVals:{enabled:0},init_eqs:function(t){return t},frame_eqs:function(t){return t},point_eqs:""}]}},{label:"Molten gold",name:"Martin - liquid arrows",preset:{baseVals:{rating:5,gammaadj:1.780001,decay:.5,echo_zoom:.999998,echo_alpha:.5,echo_orient:3,wave_mode:5,wave_dots:1,wave_thick:1,wave_brighten:0,darken:1,wave_a:.001,wave_scale:5.552,wave_smoothing:.504,wave_mystery:-1,modwavealphastart:.71,modwavealphaend:1.3,warpanimspeed:1.4595,warpscale:2.0067,zoom:.9999,warp:.01,sx:.9999,wave_g:0,wave_b:0,ob_size:.06,ob_r:1,ob_g:1,ob_b:1,ib_size:.26,mv_x:64,mv_y:48,mv_l:.85,mv_r:.5,mv_g:.5,mv_b:.5,mv_a:0,b1x:.6999,b1ed:0},pixel_eqs:"",warp:` shader_body { 
  vec2 tmpvar_1;
  tmpvar_1 = ((uv * texsize.xy) * 0.03);
  vec2 tmpvar_2;
  tmpvar_2.x = (cos((tmpvar_1.y * q1)) * sin(-(tmpvar_1.y)));
  tmpvar_2.y = (sin(tmpvar_1.x) * cos((tmpvar_1.y * q2)));
  vec4 tmpvar_3;
  tmpvar_3.w = 1.0;
  tmpvar_3.xyz = ((texture (sampler_main, (uv - 
    ((tmpvar_2 * texsize.zw) * 18.0)
  )).xyz * 0.99) - 0.01);
  ret = tmpvar_3.xyz;
 }`,comp:` shader_body { 
  vec2 uv1_1;
  vec3 tmpvar_2;
  tmpvar_2 = texture (sampler_main, uv).xyz;
  vec2 tmpvar_3;
  tmpvar_3.x = (texture (sampler_main, (uv - vec2(0.001, 0.0))).xyz - texture (sampler_main, (uv + vec2(0.001, 0.0))).xyz).x;
  tmpvar_3.y = (texture (sampler_main, (uv - vec2(0.0, 0.001))).xyz - texture (sampler_main, (uv + vec2(0.0, 0.001))).xyz).x;
  uv1_1 = ((0.3 * cos(
    ((uv - 0.5) + 1.8)
  )) - (2.0 * tmpvar_3));
  vec4 tmpvar_4;
  tmpvar_4.w = 1.0;
  tmpvar_4.xyz = (0.8 * ((0.3 * 
    dot (tmpvar_2, vec3(0.32, 0.49, 0.29))
  ) + (
    (22.0 * clamp ((0.01 / sqrt(
      dot (uv1_1, uv1_1)
    )), 0.0, 1.0))
   * 
    (tmpvar_2 + 0.1)
  )));
  ret = tmpvar_4.xyz;
 }`,init_eqs:function(t){return t.ready=0,t.index2=0,t.index4=0,t.index=0,t.q22=0,t.q21=0,t.sp0=0,t.q29=0,t.q1=0,t.dec_med=0,t.q5=0,t.index3=0,t.rott=0,t.is_beat=0,t.q31=0,t.q23=0,t.k1=0,t.q24=0,t.dec_slow=0,t.go=0,t.q4=0,t.is_beat2=0,t.q26=0,t.p2=0,t.avg=0,t.movez=0,t.q19=0,t.beat=0,t.p1=0,t.peak=0,t.q2=0,t.q27=0,t.q3=0,t.t0=0,t.q32=0,t.q28=0,t.q30=0,t.q20=0,t.index4=randint(2),t.index3=randint(4),t},frame_eqs:function(t){return t.dec_med=pow(.9,div(30,t.fps)),t.dec_slow=pow(.99,div(30,t.fps)),t.beat=Math.max(Math.max(t.bass,t.mid),t.treb),t.avg=t.avg*t.dec_slow+t.beat*(1-t.dec_slow),t.is_beat=above(t.beat,.5+t.avg+t.peak)*above(t.time,t.t0+.2),t.t0=t.is_beat*t.time+(1-t.is_beat)*t.t0,t.peak=t.is_beat*t.beat+(1-t.is_beat)*t.peak*t.dec_med,t.index=mod(t.index+t.is_beat,4),t.index2=mod(t.index2+t.is_beat*bnot(t.index),4),t.index3=mod(t.index3+t.is_beat*bnot(t.index)*bnot(t.index2),4),t.index4=mod(t.index4+t.is_beat*bnot(t.index)*bnot(t.index2)*bnot(t.index3),2),t.q20=t.avg,t.q21=t.beat,t.q22=t.peak,t.q23=t.index,t.q24=t.is_beat,t.q26=t.bass+t.mid+t.treb,t.ready=t.is_beat*bnot(t.ready)+bnot(t.is_beat2)*t.ready,t.is_beat2=t.ready*above(t.time,t.t0+.2),t.q19=t.is_beat2,t.k1=t.is_beat*equal(t.index,0),t.p1=t.k1*(t.p1+1)+(1-t.k1)*t.p1,t.p2=t.dec_med*t.p2+(1-t.dec_med)*t.p1,t.rott=div(3.14159265359*t.p2,2),t.q27=t.index+1,t.q28=t.index2+1,t.q29=4*t.index3+1,t.q30=t.index4,t.q1=Math.cos(t.rott),t.q2=Math.sin(t.rott),t.q3=-t.q2,t.q4=t.q1,t.sp0=t.dec_slow*t.sp0+(t.q24+.05)*(1-t.dec_slow),t.go=t.go*t.dec_med+(1-t.dec_med)*(1-bnot(t.index2+t.index3)),t.movez+=div(.015*30,t.fps)*t.go,t.q31=t.movez,t.q32=.5+.02*Math.sin(div(t.time,5)),t.q5=mod(t.index4,2),t.zoom=1,t.rot=0,t.dx=.05*Math.max(Math.sin(div(t.time,9.7))-.95,0),t.dy=.002*(1-t.go),t.rot=50*(t.dx-t.dy),t},pixel_eqs:"",shapes:[{baseVals:{enabled:0},init_eqs:function(t){return t},frame_eqs:function(t){return t}},{baseVals:{enabled:0},init_eqs:function(t){return t},frame_eqs:function(t){return t}},{baseVals:{enabled:1,sides:5,additive:1,x:.9,rad:.22613,g:.6,g2:0,border_a:0},init_eqs:function(t){return t},frame_eqs:function(t){return t.x=.05+div(randint(900),1e3),t.y=.05+div(randint(900),1e3),t.ang=div(randint(320),100),t}},{baseVals:{enabled:0},init_eqs:function(t){return t},frame_eqs:function(t){return t}}],waves:[{baseVals:{enabled:0},init_eqs:function(t){return t},frame_eqs:function(t){return t},point_eqs:""},{baseVals:{enabled:0},init_eqs:function(t){return t},frame_eqs:function(t){return t},point_eqs:""},{baseVals:{enabled:0},init_eqs:function(t){return t},frame_eqs:function(t){return t},point_eqs:""},{baseVals:{enabled:0},init_eqs:function(t){return t},frame_eqs:function(t){return t},point_eqs:""}]}},{label:"Mirage",name:"martin [shadow harlequins shape code] - fata morgana",preset:{baseVals:{rating:4,gammaadj:1.98,decay:.5,echo_zoom:1,echo_alpha:.5,echo_orient:3,additivewave:1,wave_thick:1,modwavealphabyvolume:1,darken:1,wave_a:.001,wave_scale:.133,wave_smoothing:0,wave_mystery:-1,modwavealphastart:1,modwavealphaend:1.3,warpanimspeed:1.459,warpscale:2.007,zoom:.9999,warp:.01,sx:.9999,wave_r:.5,wave_g:.5,wave_b:.5,ob_size:.015,ob_b:1,ib_size:.26,mv_a:0,b2x:.3,b1ed:0},warp:` shader_body { 
  vec2 uv_1;
  vec2 tmpvar_2;
  tmpvar_2 = (uv - vec2(0.5, 0.5));
  vec4 tmpvar_3;
  tmpvar_3.w = 0.0;
  vec4 tmpvar_4;
  tmpvar_4 = texture (sampler_blur1, uv);
  tmpvar_3.xyz = ((tmpvar_4.xyz * scale1) + bias1);
  float tmpvar_5;
  tmpvar_5 = (dot (tmpvar_3, roam_sin) * 16.0);
  mat2 tmpvar_6;
  tmpvar_6[uint(0)].x = cos(tmpvar_5);
  tmpvar_6[uint(0)].y = -(sin(tmpvar_5));
  tmpvar_6[1u].x = sin(tmpvar_5);
  tmpvar_6[1u].y = cos(tmpvar_5);
  uv_1 = ((tmpvar_2 + (
    (0.2 * dot (((tmpvar_4.xyz * scale1) + bias1), vec3(0.32, 0.49, 0.29)))
   * 
    (tmpvar_2 * tmpvar_6)
  )) - 0.5);
  vec2 tmpvar_7;
  tmpvar_7 = ((uv_1 * texsize.xy) * 0.02);
  vec2 tmpvar_8;
  tmpvar_8.x = (cos((tmpvar_7.y * q1)) * sin(-(tmpvar_7.y)));
  tmpvar_8.y = (sin(tmpvar_7.x) * cos((tmpvar_7.y * q2)));
  uv_1 = (uv_1 - ((tmpvar_8 * texsize.zw) * 12.0));
  vec4 tmpvar_9;
  tmpvar_9.w = 1.0;
  tmpvar_9.xyz = ((texture (sampler_main, uv_1).xyz * 0.98) - 0.02);
  ret = tmpvar_9.xyz;
 }`,comp:`vec3 xlat_mutableret1;
vec2 xlat_mutablers;
vec2 xlat_mutableuv1;
float xlat_mutablez;
 shader_body { 
  xlat_mutableuv1 = (uv - 0.5);
  xlat_mutablez = (0.2 / abs(xlat_mutableuv1.y));
  xlat_mutablers.x = (xlat_mutableuv1.x * xlat_mutablez);
  xlat_mutablers.y = ((xlat_mutablez / 2.0) + (time * 4.0));
  vec4 tmpvar_1;
  tmpvar_1 = texture (sampler_noise_hq, xlat_mutablers);
  xlat_mutableret1 = ((tmpvar_1.xyz * vec3(
    greaterThanEqual (tmpvar_1.xyz, vec3(0.0, 0.0, 0.0))
  )) - 0.6);
  float tmpvar_2;
  tmpvar_2 = clamp ((128.0 * xlat_mutableuv1.y), 0.0, 1.0);
  vec2 tmpvar_3;
  tmpvar_3 = fract(((
    (xlat_mutableuv1 * (1.0 - abs(xlat_mutableuv1.x)))
   - 0.5) - (
    (xlat_mutableret1 * 0.05)
   * tmpvar_2).xy));
  float x_4;
  x_4 = (tmpvar_3.y - 0.52);
  vec3 tmpvar_5;
  tmpvar_5 = (texture (sampler_main, tmpvar_3) + ((0.02 / 
    (0.02 + sqrt((x_4 * x_4)))
  ) * slow_roam_sin)).xyz;
  xlat_mutableret1 = tmpvar_5;
  vec2 tmpvar_6;
  tmpvar_6 = (32.0 * ((
    (uv * mat2(0.6, -0.8, 0.8, 0.6))
   + 
    (tmpvar_5 * 0.1)
  .xy) + (time / 64.0)));
  vec2 tmpvar_7;
  tmpvar_7 = abs((fract(tmpvar_6) - 0.5));
  vec3 tmpvar_8;
  tmpvar_8 = clamp (((0.25 / 
    sqrt(dot (tmpvar_7, tmpvar_7))
  ) * vec3((texture (sampler_pw_noise_lq, 
    (tmpvar_6 / 256.0)
  ).y - 0.9))), 0.0, 1.0);
  vec4 tmpvar_9;
  tmpvar_9.w = 1.0;
  tmpvar_9.xyz = (tmpvar_5 + ((
    (tmpvar_8.x * tmpvar_8.x)
   + 
    ((rand_preset * (0.5 - uv.y)).xyz * vec3(0.0, 0.0, 1.0))
  ) * (1.0 - tmpvar_2)));
  ret = tmpvar_9.xyz;
 }`,init_eqs:function(t){return t.index2=0,t.index=0,t.q22=0,t.q21=0,t.q1=0,t.dec_med=0,t.ps=0,t.rott=0,t.is_beat=0,t.q23=0,t.k1=0,t.q24=0,t.dec_slow=0,t.q4=0,t.q26=0,t.p2=0,t.avg=0,t.beat=0,t.p1=0,t.peak=0,t.q2=0,t.q27=0,t.q3=0,t.t0=0,t.q28=0,t.q20=0,t},frame_eqs:function(t){return t.dec_med=pow(.7,div(30,t.fps)),t.dec_slow=pow(.99,div(30,t.fps)),t.beat=Math.max(Math.max(t.bass,t.mid),t.treb),t.avg=t.avg*t.dec_slow+t.beat*(1-t.dec_slow),t.is_beat=above(t.beat,.2+t.avg+t.peak)*above(t.time,t.t0+.2),t.t0=t.is_beat*t.time+(1-t.is_beat)*t.t0,t.peak=t.is_beat*t.beat+(1-t.is_beat)*t.peak*t.dec_med,t.index=mod(t.index+t.is_beat,8),t.index2=mod(t.index2+t.is_beat*bnot(t.index),2),t.q20=t.avg,t.q21=t.beat,t.q22=t.peak,t.ps=.9*t.ps+.1*t.q22,t.q23=t.ps,t.q24=t.is_beat,t.q26=t.bass_att+t.mid_att+t.treb_att,t.q27=t.index+1,t.q28=t.index2,t.k1=t.is_beat*equal(mod(t.index,2),0),t.p1=t.k1*(t.p1+1)+(1-t.k1)*t.p1,t.p2=t.dec_med*t.p2+(1-t.dec_med)*t.p1,t.rott=div(3.1416*t.p2,4),t.q1=Math.cos(t.rott),t.q2=Math.sin(t.rott),t.q3=-t.q2,t.q4=t.q1,t},pixel_eqs:function(t){return t.zoom=1.05,t},shapes:[{baseVals:{enabled:1,sides:40,thickoutline:1,rad:.06623,tex_zoom:1.79845,r:0,a:.1,g2:0,border_b:0,border_a:0},init_eqs:function(t){return t.vol=0,t.bob=0,t.border_1=0,t.ro=0,t.sp=0,t.red=0,t.spi=0,t.tm=0,t.bob=1.5,t.ro=0,t.red=randint(20),t},frame_eqs:function(t){return t.vol=1+.2*div(t.bass_att+t.treb_att+t.mid_att,3),t.bob=t.bob*above(t.bob,.01)-.01+(1-above(t.bob,.01)),t.bob=.4+.4*Math.sin(.8*t.time),t.bob*=t.vol,t.border_1=.4,t.sides=30,t.ro+=.02,t.ang=t.ro,t.sp=.025*t.red,t.spi=.5-t.sp,t.tm=.1*t.time,t.border_r=.5+t.sp*Math.sin(.6*t.tm)+t.spi*Math.cos(1.46*t.tm),t.border_g=.5+t.sp*Math.sin(1.294*t.tm)+t.spi*Math.cos(.87*t.tm),t.border_b=.5+t.sp*Math.sin(1.418*t.tm)+t.spi*Math.cos(.76*t.tm),t}},{baseVals:{enabled:1,sides:40,additive:1,num_inst:4,g:1,b:1,g2:0,border_a:0},init_eqs:function(t){return t},frame_eqs:function(t){return t.x=.5+.225*Math.sin(.7*div(t.time,t.instance)),t.y=.5+.3*Math.cos(.7*div(t.time,t.instance)),t.x-=.4*t.x*Math.sin(t.time),t.y-=.4*t.y*Math.cos(t.time),t.rad*=t.mid_att,t.r=.5+.5*Math.sin(.5*t.frame),t.b=.5+.5*Math.sin(.5*t.frame+2.094),t.g=.5+.5*Math.sin(.5*t.frame+4.188),t}},{baseVals:{enabled:1,sides:40,additive:1,g:1,b:1,g2:0,border_a:0},init_eqs:function(t){return t},frame_eqs:function(t){return t.x=.5+.5*(.3*Math.sin(1.1*t.time)+.7*Math.sin(.5*t.time)),t.x=.5+.225*Math.sin(t.time+2.09),t.y=.5+.3*Math.cos(t.time+2.09),t.rad*=t.bass_att,t.r=.5+.5*Math.sin(.5*t.frame),t.b=.5+.5*Math.sin(.5*t.frame+2.094),t.g=.5+.5*Math.sin(.5*t.frame+4.188),t}},{baseVals:{enabled:1,sides:40,additive:1,num_inst:5,rad:.07419,g:1,b:1,g2:0,border_a:0},init_eqs:function(t){return t},frame_eqs:function(t){return t.x=.5+.225*Math.sin(div(t.time,t.instance)),t.y=.5+.3*Math.cos(div(t.time,t.instance)),t.x+=.4*t.x*Math.sin(t.time),t.y+=.4*t.y*Math.cos(t.time),t.rad*=t.treb_att,t.r=.5+.5*Math.sin(.5*t.frame),t.b=.5+.5*Math.sin(.5*t.frame+2.094),t.g=.5+.5*Math.sin(.5*t.frame+4.188),t}}],waves:[{baseVals:{enabled:0},init_eqs:function(t){return t},frame_eqs:function(t){return t},point_eqs:""},{baseVals:{enabled:0},init_eqs:function(t){return t},frame_eqs:function(t){return t},point_eqs:""},{baseVals:{enabled:0},init_eqs:function(t){return t},frame_eqs:function(t){return t},point_eqs:""},{baseVals:{enabled:0},init_eqs:function(t){return t},frame_eqs:function(t){return t},point_eqs:""}]}}];export{Be as butterchurn,De as presets};
