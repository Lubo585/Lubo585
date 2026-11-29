// Interaktívny 3D model aparthotela (ideový návrh nad objemom z hmotovej štúdie).
// Budova sa načíta zo súboru model/aparthotel.glb; fasáda, okná a okolie sú ilustračné.
/* eslint-disable */
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { Sky } from 'three/examples/jsm/objects/Sky.js'

export function initViz(stage){
  var T=THREE, renderer;
  try{renderer=new T.WebGLRenderer({antialias:true});}catch(e){return false;}
  var small=Math.min(window.innerWidth,window.innerHeight)<700;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,small?1.5:2));
  renderer.outputEncoding=T.sRGBEncoding; renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.shadowMap.enabled=true; renderer.shadowMap.type=T.PCFSoftShadowMap;
  stage.insertBefore(renderer.domElement,stage.firstChild);
  function C(hex){return new T.Color(hex).convertSRGBToLinear();}
  var rnd=(function(){var s=20261129;return function(){s=(s*1664525+1013904223)%4294967296;return s/4294967296;};})();
  function gauss(){return (rnd()+rnd()+rnd()+rnd()-2)*0.87;}

  var scene=new T.Scene(), bld=new T.Group(); scene.add(bld);

  // ---- materiály: vzory dosiek, kameňa a dlažby sa počítajú z polohy na stavbe ----
  var HEAD='varying vec3 vWP;\nfloat h1(float n){return fract(sin(n*127.1)*43758.5453);}\nfloat h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}\n'+
    'float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}\n'+
    'vec3 lin(vec3 c){return pow(c,vec3(2.2));}\n';
  var whiteU={value:0};
  function patt(mat,glsl){
    mat.onBeforeCompile=function(sh){
      sh.uniforms.uWhite=whiteU;
      sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWP;')
        .replace('#include <begin_vertex>','#include <begin_vertex>\n#ifdef USE_INSTANCING\nvWP=(modelMatrix*instanceMatrix*vec4(transformed,1.0)).xyz;\n#else\nvWP=(modelMatrix*vec4(transformed,1.0)).xyz;\n#endif');
      sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform float uWhite;\n'+HEAD)
        .replace('#include <color_fragment>','#include <color_fragment>\n{vec3 c=diffuseColor.rgb;\n'+glsl+'\ndiffuseColor.rgb=mix(c,vec3(0.86),uWhite);}');
    };
    return mat;
  }
  function std(hex,rough,metal){return new T.MeshStandardMaterial({color:C(hex),roughness:rough===undefined?0.9:rough,metalness:metal||0,flatShading:true});}
  var G_TIMBER='float u=(vWP.x+vWP.z)/0.125;float b=floor(u);c=lin(mix(vec3(0.55,0.36,0.20),vec3(0.74,0.54,0.33),h1(b)));c*=0.9+0.2*vn(vec2(b*7.0,vWP.y*2.5));if(fract(u)<0.08)c*=0.3;';
  var G_DECK='float u=vWP.z/0.14;float b=floor(u);c=lin(mix(vec3(0.49,0.38,0.28),vec3(0.66,0.55,0.42),h1(b)));c*=0.9+0.2*vn(vec2(vWP.x*2.5,b*7.0));if(fract(u)<0.08)c*=0.35;';
  var G_STONE='float r=floor(vWP.y/0.3);float u=(vWP.x+vWP.z)/0.72+0.5*mod(r,2.0);c=lin(mix(vec3(0.56,0.53,0.49),vec3(0.64,0.60,0.55),h2(vec2(floor(u),r))));c*=0.88+0.24*vn(vec2(u*9.0,vWP.y*30.0));if(fract(u)<0.02||fract(vWP.y/0.3)<0.05)c*=0.45;';
  var G_PAVE='float r=floor(vWP.z/0.3);float u=vWP.x/0.6+0.5*mod(r,2.0);c=lin(mix(vec3(0.72,0.71,0.67),vec3(0.78,0.77,0.73),h2(vec2(floor(u),r))));if(fract(u)<0.02||fract(vWP.z/0.3)<0.04)c*=0.7;';
  var G_PLASTER='c*=0.94+0.1*vn(vWP.xz*0.6+vWP.y*0.7);';
  var G_SEDUM='float n=vn(vWP.xz*0.9)*0.6+vn(vWP.xz*5.0)*0.4;c=lin(mix(mix(vec3(0.36,0.44,0.23),vec3(0.50,0.56,0.30),smoothstep(0.3,0.55,n)),vec3(0.50,0.38,0.29),smoothstep(0.62,0.8,n)));';
  var G_GRAVEL='c*=0.8+0.4*vn(vWP.xz*22.0);';
  var G_ASPH='c*=0.82+0.3*vn(vWP.xz*1.3)+0.12*vn(vWP.xz*30.0);';
  var G_NONE='';
  var MAT={
    plaster:patt(std('#f0ede6',0.92),G_PLASTER), parter:patt(std('#d6d2c9',0.9),G_PLASTER), white:patt(std('#efeeea',0.85),G_NONE),
    ceiling:std('#e9e7e2',0.9), room:std('#8f8a82',0.95), floor:std('#8a6b4c',0.6), curtain:std('#e8e3d8',0.95),
    frame:patt(std('#22262b',0.45,0.6),G_NONE), louvre:patt(std('#3a4046',0.5,0.6),'c*=fract(vWP.y/0.12)<0.25?0.45:1.0;'), alu:patt(std('#b9bcbe',0.4,0.85),G_NONE), steel:std('#a9adb0',0.32,0.9),
    gravel:patt(std('#a4a39c',1),G_GRAVEL), asphalt:patt(std('#3c3d3f',0.9),G_ASPH), paint:std('#e6e4dc',0.7), curb:std('#b5b2aa',0.9), soil:std('#3b2f25',1),
    woodfurn:std('#a47a50',0.55), chair:std('#3b3f44',0.6),
    timber:patt(std('#b9844f',0.62),G_TIMBER), deck:patt(std('#94765a',0.7),G_DECK), stone:patt(std('#968f82',0.85),G_STONE), pavers:patt(std('#c0bcb2',0.9),G_PAVE), sedum:patt(std('#76864a',1),G_SEDUM),
    lit:new T.MeshStandardMaterial({color:C('#cfc6b6'),roughness:0.9,emissive:C('#ffc070'),emissiveIntensity:0}),
    soffit:new T.MeshStandardMaterial({color:C('#e8e6e0'),emissive:C('#ffd39a'),emissiveIntensity:0}),
    lamp:new T.MeshStandardMaterial({color:C('#e8e6e0'),emissive:C('#ffd9a0'),emissiveIntensity:0}),
    sign:new T.MeshStandardMaterial({color:C('#e8e6e0'),roughness:0.4,emissive:C('#fff1d6'),emissiveIntensity:0}),
    glass:new T.MeshStandardMaterial({color:C('#3f5560'),roughness:0.04,metalness:0.9,transparent:true,opacity:0.5,depthWrite:false,envMapIntensity:0.3}),
    railglass:new T.MeshStandardMaterial({color:C('#9fbcc0'),roughness:0.04,metalness:0.7,transparent:true,opacity:0.2,depthWrite:false,envMapIntensity:0.3})
  };
  var EMIT={lit:1.25,soffit:3.0,lamp:4.0,sign:1.3};

  // ---- obloha a svetlo ----
  var sky=null, pmrem=new T.PMREMGenerator(renderer), envRT=null;
  if(Sky){ sky=new Sky(); sky.scale.setScalar(9000); scene.add(sky); }
  var hemi=new T.HemisphereLight(0xffffff,0x777777,1), sun=new T.DirectionalLight(0xffffff,1);
  sun.castShadow=true; sun.shadow.mapSize.set(small?2048:4096,small?2048:4096); sun.shadow.bias=-0.0004; sun.shadow.normalBias=0.06;
  var sc=sun.shadow.camera; sc.left=-75;sc.right=75;sc.top=75;sc.bottom=-75;sc.near=10;sc.far=500;
  scene.add(hemi); scene.add(sun); scene.add(sun.target);
  scene.fog=new T.Fog(0xffffff,350,2600);
  var dusk=false;
  function light(d){
    dusk=d; stage.classList.toggle('dusk',d);
    var el=(d?2.5:36)*Math.PI/180, az=(d?250:212)*Math.PI/180;
    var dir=new T.Vector3(Math.cos(el)*Math.sin(az),Math.sin(el),-Math.cos(el)*Math.cos(az));
    if(sky){
      var u=sky.material.uniforms; u.turbidity.value=d?2.5:5; u.rayleigh.value=d?3.2:1.3; u.mieCoefficient.value=0.004; u.mieDirectionalG.value=0.82;
      u.sunPosition.value.copy(dir);
      if(envRT) envRT.dispose();
      var es=new T.Scene(), s2=new Sky(); s2.scale.setScalar(9000); s2.material.uniforms.turbidity.value=u.turbidity.value; s2.material.uniforms.rayleigh.value=u.rayleigh.value;
      s2.material.uniforms.mieCoefficient.value=0.004; s2.material.uniforms.mieDirectionalG.value=0.82; s2.material.uniforms.sunPosition.value.copy(dir); es.add(s2);
      var te=renderer.toneMappingExposure; renderer.toneMappingExposure=d?0.25:0.5;
      envRT=pmrem.fromScene(es); scene.environment=envRT.texture; renderer.toneMappingExposure=te;
    }
    if(d){
      hemi.color.copy(C('#8fa3e0')); hemi.groundColor.copy(C('#3a3848')); hemi.intensity=0.95;
      sun.color.copy(C('#ffa877')); sun.intensity=0.55; scene.fog.color.copy(C('#5d6694')); renderer.toneMappingExposure=0.9;
    } else {
      hemi.color.copy(C('#dcebff')); hemi.groundColor.copy(C('#a9a590')); hemi.intensity=0.5;
      sun.color.copy(C('#fff1dc')); sun.intensity=3.1; scene.fog.color.copy(C('#b9cfe0')); renderer.toneMappingExposure=0.56;
    }
    sun.position.copy(dir).multiplyScalar(220); if(d) sun.position.y=Math.max(sun.position.y,30);
    Object.keys(EMIT).forEach(function(k){MAT[k].emissiveIntensity=d?EMIT[k]:0;});
    MAT.glass.opacity=d?0.14:0.5; scene.traverse(function(o){ if(o.material&&o.material.envMapIntensity!==undefined&&o.material!==MAT.glass&&o.material!==MAT.railglass) o.material.envMapIntensity=d?0.3:0.1; });
    document.getElementById('l-day').setAttribute('aria-pressed',d?'false':'true');
    document.getElementById('l-dusk').setAttribute('aria-pressed',d?'true':'false');
  }

  // ---- terén s kopcami ----
  var W=[],K=[1/900,1/620,1/470,1/380,1/300,1/240,1/190,1/150,1/120,1/95,1/75,1/60],A=[1,.8,.7,.55,.45,.36,.28,.22,.17,.13,.1,.08],P=[];
  for(var i=0;i<12;i++){var a=rnd()*6.283;W.push([Math.cos(a),Math.sin(a)]);P.push(rnd()*6.283);}
  function ss(a,b,v){var t=Math.min(1,Math.max(0,(v-a)/(b-a)));return t*t*(3-2*t);}
  function nz(x,z){var n=0;for(var i=0;i<12;i++)n+=A[i]*Math.sin(K[i]*6.283*(W[i][0]*x+W[i][1]*z)+P[i]);return n/2.1;}
  function height(x,z){var r=Math.sqrt(x*x+z*z),n=nz(x,z);
    var near=ss(95,330,r)*5*(n*0.6+0.25), hills=ss(260,1100,r)*(95+150*Math.pow(Math.min(1.5,Math.max(0,0.5+0.5*n)),1.3));
    var valley=Math.abs(x)>120?1-0.75*Math.exp(-Math.pow((z-46)/240,2)):1, road=Math.abs(x)>80?ss(18,60,Math.abs(z-46)):1;
    return (near+hills*valley)*road;}
  (function(){
    var N=150, g=new T.PlaneGeometry(3800,3800,N,N); g.rotateX(-Math.PI/2);
    var p=g.attributes.position, col=new Float32Array(p.count*3), c1=C('#4f6d31'), c2=C('#63803a'), c3=C('#7d8444'), f1=C('#22402a'), f2=C('#35573a'), t=new T.Color();
    for(var i=0;i<p.count;i++){
      var x=p.getX(i), z=p.getZ(i); x=Math.sign(x)*Math.pow(Math.abs(x)/1900,1.8)*1900; z=Math.sign(z)*Math.pow(Math.abs(z)/1900,1.8)*1900;
      p.setX(i,x); p.setZ(i,z); p.setY(i,height(x,z)-0.02);
      var r=Math.sqrt(x*x+z*z), n=nz(x*3.1+40,z*3.1-70)*0.5+0.5, m=nz(x*9+11,z*9+5)*0.5+0.5;
      t.copy(c1).lerp(c2,Math.min(1,Math.max(0,m))).lerp(c3,Math.min(1,Math.max(0,n*0.8-0.25)));
      var fo=ss(330,430,r+n*240-120); t.lerp(f1.clone().lerp(f2,m),fo);
      col[i*3]=t.r; col[i*3+1]=t.g; col[i*3+2]=t.b;
    }
    g.setAttribute('color',new T.BufferAttribute(col,3)); g.computeVertexNormals();
    var m=patt(new T.MeshStandardMaterial({vertexColors:true,roughness:1}),'c*=0.86+0.2*vn(vWP.xz*0.35)+0.1*vn(vWP.xz*6.0);');
    var gr=new T.Mesh(g,m); gr.receiveShadow=true; scene.add(gr);
  })();

  // ---- stromy z oblakov lístia ----
  function foliage(kind){
    var pos=[],nor=[],col=[],base=kind==='spruce'?[C('#203f28'),C('#3f6b3a')]:[C('#3d5c26'),C('#76963e')],tc=new T.Color();
    function leaf(p,a,b,s,c0){
      var v=[[p[0]+a[0]*s,p[1]+a[1]*s,p[2]+a[2]*s],[p[0]-a[0]*s*.5+b[0]*s*.85,p[1]-a[1]*s*.5+b[1]*s*.85,p[2]-a[2]*s*.5+b[2]*s*.85],[p[0]-a[0]*s*.5-b[0]*s*.85,p[1]-a[1]*s*.5-b[1]*s*.85,p[2]-a[2]*s*.5-b[2]*s*.85]];
      var n=[p[0]-c0[0],p[1]-c0[1],p[2]-c0[2]], l=Math.sqrt(n[0]*n[0]+n[1]*n[1]+n[2]*n[2])||1; n=[n[0]/l,n[1]/l*0.6+0.4,n[2]/l];
      tc.copy(base[0]).lerp(base[1],rnd());
      for(var k=0;k<3;k++){pos.push(v[k][0],v[k][1],v[k][2]);nor.push(n[0],n[1],n[2]);col.push(tc.r,tc.g,tc.b);}
    }
    function unit(v){var l=Math.sqrt(v[0]*v[0]+v[1]*v[1]+v[2]*v[2])||1;return [v[0]/l,v[1]/l,v[2]/l];}
    var H,trunkH,trunkR;
    if(kind==='spruce'){
      H=16+rnd()*5; var R=H*0.2; trunkH=H*0.95; trunkR=0.26;
      for(var i=0;i<3200;i++){
        var y=H*(0.1+0.9*(1-Math.sqrt(1-rnd()*0.985))), rz=R*Math.pow(1-(y-H*0.1)/(H*0.92),0.85), tier=0.72+0.28*Math.abs(Math.sin(Math.PI*y/(H/13)));
        var ang=Math.round(rnd()*9+Math.floor(y/(H/13))*0.37)/9*6.283+gauss()*0.16, rho=rz*tier*(0.12+0.88*Math.pow(rnd(),0.55));
        var rd=[Math.cos(ang),0,Math.sin(ang)];
        leaf([rd[0]*rho,y-0.33*rho+gauss()*0.12,rd[2]*rho],unit([rd[0]+gauss()*.25,-0.45+gauss()*.25,rd[2]+gauss()*.25]),unit([-rd[2]+gauss()*.35,gauss()*.35,rd[0]+gauss()*.35]),0.5+rnd()*0.45,[0,y,0]);
      }
    } else {
      H=8+rnd()*4; trunkH=H*0.45; trunkR=0.2; var cr=H*0.33;
      for(var b=0;b<10;b++){
        var c=[gauss()*cr*0.55,trunkH*0.85+(H-trunkH)*0.55+gauss()*cr*0.4,gauss()*cr*0.55], br=cr*(0.5+rnd()*0.3);
        for(var j=0;j<420;j++){
          var d=unit([gauss(),gauss(),gauss()]), rr=br*(0.55+0.45*Math.sqrt(rnd()));
          leaf([c[0]+d[0]*rr,c[1]+d[1]*rr*0.8,c[2]+d[2]*rr],unit([d[0]+gauss()*.9,d[1]+gauss()*.9,d[2]+gauss()*.9]),unit([gauss(),gauss(),gauss()]),0.3+rnd()*0.24,c);
        }
      }
    }
    var g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(pos,3)); g.setAttribute('normal',new T.Float32BufferAttribute(nor,3)); g.setAttribute('color',new T.Float32BufferAttribute(col,3));
    var tg=new T.CylinderGeometry(trunkR*0.3,trunkR,trunkH,6); tg.translate(0,trunkH/2,0);
    return {leaf:g,trunk:tg};
  }
  function blocked(x,z){ if(x>-31&&x<80&&z>-34&&z<52) return true; if(Math.abs(z-46)<9) return true; return false; }
  (function(){
    var leafMat=new T.MeshStandardMaterial({vertexColors:true,roughness:0.85,side:T.DoubleSide}), barkMat=new T.MeshStandardMaterial({color:C('#4a3a2c'),roughness:1});
    var spots=[], n=0;
    while(n<(small?150:230)){ var ang=rnd()*6.283, rad=44+Math.pow(rnd(),0.62)*520, x=Math.cos(ang)*rad, z=Math.sin(ang)*rad;
      if(blocked(x,z)) continue; if(rad<300&&rnd()<0.72) continue;
      spots.push({x:x,z:z,k:rnd()<(rad<200?0.55:0.85)?'spruce':'tree',s:0.75+rnd()*0.6}); n++; }
    [[-38,14,'tree',1.15],[-34,-8,'spruce',.8],[-32,-24,'tree',.95],[16,38.5,'tree',.85],[26,38.5,'tree',.8],[0,-40,'spruce',.9],[-18,-38,'tree',1.1],[-30,-36,'tree',1],[86,12,'tree',1.1],[88,30,'tree',.95],[50,1.5,'tree',.7],[62,1.5,'tree',.75]]
      .forEach(function(s){spots.push({x:s[0],z:s[1],k:s[2],s:s[3]});});
    ['spruce','tree'].forEach(function(kind){ for(var v=0;v<2;v++){
      var f=foliage(kind), mine=spots.filter(function(s,i){return s.k===kind&&i%2===v;});
      [true,false].forEach(function(near){
        var set=mine.filter(function(s){return (s.x*s.x+s.z*s.z<150*150)===near;}); if(!set.length) return;
        var a=new T.InstancedMesh(f.leaf,leafMat,set.length), b=new T.InstancedMesh(f.trunk,barkMat,set.length), m=new T.Matrix4(), q=new T.Quaternion(), up=new T.Vector3(0,1,0);
        set.forEach(function(s,i){ q.setFromAxisAngle(up,rnd()*6.283); m.compose(new T.Vector3(s.x,height(s.x,s.z)-0.05,s.z),q,new T.Vector3(s.s,s.s*(0.9+rnd()*0.2),s.s)); a.setMatrixAt(i,m); b.setMatrixAt(i,m); });
        a.castShadow=near; b.castShadow=near; a.receiveShadow=near; a.frustumCulled=false; b.frustumCulled=false; scene.add(a); scene.add(b);
      });
    }});
  })();

  // ---- kamera ----
  var cam=new T.PerspectiveCamera(34,16/9,0.5,20000);
  var VIEWS={front:{p:[-47,5.2,70],t:[2,8.5,3]},back:{p:[58,19,-70],t:[-1,9.5,-3]},air:{p:[-66,46,96],t:[6,5,6]},walk:{p:[-31,1.75,66],t:[2,8,6]}};
  var target=new T.Vector3(), goal=null, controls=null, NAMES=['front','back','air','walk'];
  function setView(k,instant){var v=VIEWS[k]; goal={p:new T.Vector3().fromArray(v.p),t:new T.Vector3().fromArray(v.t)};
    if(instant){cam.position.copy(goal.p); target.copy(goal.t); if(controls) controls.target.copy(target); goal=null;}
    NAMES.forEach(function(n){document.getElementById('v-'+n).setAttribute('aria-pressed',n===k?'true':'false');});}
  if(OrbitControls){
    controls=new OrbitControls(cam,renderer.domElement); controls.enableDamping=true; controls.dampingFactor=0.08;
    controls.maxPolarAngle=Math.PI/2-0.012; controls.minDistance=14; controls.maxDistance=340; controls.autoRotateSpeed=0.7;
    controls.addEventListener('start',function(){goal=null; NAMES.forEach(function(n){document.getElementById('v-'+n).setAttribute('aria-pressed','false');});});
  }
  setView('front',true);
  function size(){var w=stage.clientWidth,h=stage.clientHeight; if(!w||!h) return; renderer.setSize(w,h,false); cam.aspect=w/h; cam.fov=w/h<1?48:36; cam.updateProjectionMatrix();}
  if(window.ResizeObserver) new ResizeObserver(size).observe(stage); else window.addEventListener('resize',size);
  size(); light(false);
  function frame(){
    requestAnimationFrame(frame); if(stage.dataset.live==='0') return;
    if(goal){ cam.position.lerp(goal.p,0.09); target.lerp(goal.t,0.09); if(controls) controls.target.copy(target); if(cam.position.distanceTo(goal.p)<0.15) goal=null; }
    else if(controls) target.copy(controls.target);
    if(controls) controls.update(); else cam.lookAt(target);
    renderer.render(scene,cam);
  }
  frame();

  // ---- budova ----
  new GLTFLoader().load(new URL('./model/aparthotel.glb',document.baseURI).href,function(g){
    g.scene.traverse(function(o){
      if(!o.isMesh) return;
      var name=o.material&&o.material.name, m=MAT[name]||MAT.white; o.material=m; o.userData.mat=name;
      var tr=name==='glass'||name==='railglass';
      o.castShadow=!tr&&name!=='paint'; o.receiveShadow=!tr; if(tr) o.renderOrder=2;
      if(!o.geometry.attributes.normal) o.geometry.computeVertexNormals();
    });
    bld.add(g.scene); light(dusk); stage.dataset.ready='1';
  },undefined,function(){stage.dataset.ready='0';});

  // ---- ovládanie ----
  Array.prototype.forEach.call(document.querySelectorAll('[data-view]'),function(b){b.addEventListener('click',function(){setView(b.dataset.view,false);});});
  document.getElementById('l-day').addEventListener('click',function(){light(false);});
  document.getElementById('l-dusk').addEventListener('click',function(){light(true);});
  var bw=document.getElementById('t-white');
  bw.addEventListener('click',function(){var on=whiteU.value<0.5; whiteU.value=on?1:0; bw.setAttribute('aria-pressed',on?'true':'false');});
  var bs=document.getElementById('t-spin');
  bs.addEventListener('click',function(){ if(!controls) return; controls.autoRotate=!controls.autoRotate; bs.setAttribute('aria-pressed',controls.autoRotate?'true':'false');});
  return true;
}
