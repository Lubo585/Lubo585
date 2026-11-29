// Interaktívna 3D vizualizácia aparthotela (ideový návrh nad objemom z hmotovej štúdie).
// Objem budovy vychádza z pôdorysov štúdie; fasáda, okná a okolie sú ilustračné.
/* eslint-disable */
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'

export function initViz(stage){
  var T=THREE, renderer;
  try{renderer=new T.WebGLRenderer({antialias:true,alpha:true});}catch(e){return false;}
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
  renderer.outputEncoding=T.sRGBEncoding; renderer.toneMapping=T.ACESFilmicToneMapping; renderer.toneMappingExposure=1.05;
  renderer.shadowMap.enabled=true; renderer.shadowMap.type=T.PCFSoftShadowMap; renderer.setClearColor(0x000000,0);
  stage.insertBefore(renderer.domElement,stage.firstChild);

  // ---- geometry source: plan metres, x across the balcony front, y towards the rear wing ----
  var ARM=[31.35,27.5,23.9,20.3], CX=5.4, CY=18.15, BASE=3.3;
  function tower(i){return [[-11.25,11.25,0,13.05],[-9.55,9.4,13.05,ARM[i]]];}
  var FLOORS=[
    {z:-3.3,h:3.3,kind:'stone',roof:'paving',rects:[[-14.4,25.85,-5.55,12.85],[-10.65,12.8,12.85,19.35],[-10.65,21.7,19.35,26.4],[-15,21.7,26.4,41.85]]},
    {z:0,h:4.2,kind:'parter',roof:'green',rects:[[-14.4,18.7,0,13],[-9.15,12.7,13,19.4],[-9.15,15.75,19.4,26.5],[-15,15.75,26.5,38.25],[-15,4.15,38.25,41.85]]},
    {z:4.2,h:3,kind:'plaster',roof:'deck',rects:tower(0),balc:true},
    {z:7.2,h:3,kind:'plaster',roof:'deck',rects:tower(1),balc:true},
    {z:10.2,h:3,kind:'plaster',roof:'deck',rects:tower(2),balc:true},
    {z:13.2,h:3,kind:'plaster',roof:'gravel',rects:tower(3),balc:true},
    {z:16.2,h:3,kind:'timber',roof:'gravel',rects:[[-4.2,3.1,9,16.3]],plant:true}
  ];

  function C(hex){return new T.Color(hex).convertSRGBToLinear();}
  var MATS={}, PAL={stone:'#8d877d',parter:'#d9d5cc',plaster:'#f1eee8',timber:'#b28255',paving:'#c6c2b8',green:'#81966a',deck:'#9c7d5e',gravel:'#a8a7a1',slab:'#ecebe7'};
  Object.keys(PAL).forEach(function(k){MATS[k]=new T.MeshStandardMaterial({color:C(PAL[k]),roughness:0.92,metalness:0});});
  var frameMat=new T.MeshStandardMaterial({color:C('#2a3038'),roughness:0.6});
  var glassDark=new T.MeshStandardMaterial({color:C('#33485a'),roughness:0.18,metalness:0.25,emissive:C('#ffbf66'),emissiveIntensity:0});
  var glassLit=new T.MeshStandardMaterial({color:C('#33485a'),roughness:0.18,metalness:0.25,emissive:C('#ffbf66'),emissiveIntensity:0});
  var railMat=new T.MeshStandardMaterial({color:C('#bcd6e2'),roughness:0.08,transparent:true,opacity:0.32,depthWrite:false});

  var scene=new T.Scene(), bld=new T.Group(); scene.add(bld);
  function box(x0,x1,y0,y1,z0,z1,mat,shadow){
    var m=new T.Mesh(new T.BoxGeometry(x1-x0,z1-z0,y1-y0),mat);
    m.position.set((x0+x1)/2-CX,(z0+z1)/2+BASE,-((y0+y1)/2-CY));
    if(shadow!==false){m.castShadow=true;m.receiveShadow=true;}
    bld.add(m); return m;
  }
  function sub(ivs,cut){var out=[];ivs.forEach(function(v){
    if(cut[1]<=v[0]+1e-6||cut[0]>=v[1]-1e-6){out.push(v);return;}
    if(cut[0]>v[0]+1e-6) out.push([v[0],cut[0]]);
    if(cut[1]<v[1]-1e-6) out.push([cut[1],v[1]]);
  });return out;}
  // exterior wall segments of a union of rectangles. o:'h' = line of constant y, 'v' = constant x; n = outward sign
  function outline(rects){var segs=[];rects.forEach(function(r,i){
    [['h',r[2],r[0],r[1],-1],['h',r[3],r[0],r[1],1],['v',r[0],r[2],r[3],-1],['v',r[1],r[2],r[3],1]].forEach(function(e){
      var ivs=[[e[2],e[3]]], c=e[1];
      rects.forEach(function(q,j){ if(j===i) return;
        var lo=e[0]==='h'?q[2]:q[0], hi=e[0]==='h'?q[3]:q[1];
        var covers=e[4]<0?(lo<c-1e-6&&hi>=c-1e-6):(hi>c+1e-6&&lo<=c+1e-6);
        if(covers) ivs=sub(ivs,e[0]==='h'?[q[0],q[1]]:[q[2],q[3]]);
      });
      ivs.forEach(function(v){ if(v[1]-v[0]>0.3) segs.push({o:e[0],c:c,a:v[0],b:v[1],n:e[4]}); });
    });});return segs;}
  // a rectangle hugging a segment: from `out0` to `out1` metres outside the wall line
  function strip(s,a,b,out0,out1){var p=s.c+s.n*out0,q=s.c+s.n*out1,lo=Math.min(p,q),hi=Math.max(p,q);
    return s.o==='h'?[a,b,lo,hi]:[lo,hi,a,b];}

  var rnd=(function(){var s=20261129;return function(){s=(s*1664525+1013904223)%4294967296;return s/4294967296;};})();
  var wins=[]; // {x,y,z,rot,w,h,lit}
  FLOORS.forEach(function(f,fi){
    f.segs=outline(f.rects);
    f.rects.forEach(function(r){box(r[0],r[1],r[2],r[3],f.z,f.z+f.h,MATS[f.kind]);});
    // roof finish, hidden wherever the next floor stands on it
    f.rects.forEach(function(r){box(r[0]+0.3,r[1]-0.3,r[2]+0.3,r[3]-0.3,f.z+f.h,f.z+f.h+0.06,MATS[f.roof],false).receiveShadow=true;});
    if(f.plant) return;
    // windows in the 3.6 m rhythm
    f.segs.forEach(function(s){
      var L=s.b-s.a; if(L<2.4) return;
      var n=Math.max(1,Math.round(L/3.6)), step=L/n, front=f.balc&&s.o==='h'&&s.n<0&&Math.abs(s.c)<0.01;
      var side=f.balc&&s.o==='v'&&s.a>=13&&Math.abs(Math.abs(s.c)-9.5)<0.2;
      var w,h,sill;
      if(f.kind==='stone'){w=1.8;h=1.6;sill=0.95;}
      else if(f.kind==='parter'){w=2.7;h=3.0;sill=0.35;}
      else if(front||side){w=2.3;h=2.3;sill=0.05;}
      else {w=1.6;h=1.7;sill=0.85;}
      for(var k=0;k<n;k++){
        var t=s.a+(k+0.5)*step;
        if(side&&t>s.b-3.7) {w=1.6;h=1.7;sill=0.85;}
        wins.push({s:s,t:t,zc:f.z+sill+h/2,w:w,h:h,lit:f.kind==='parter'?rnd()<0.85:rnd()<0.45});
      }
      if(front) { var p=strip(s,s.a,s.b,0,0.06); box(p[0],p[1],p[2],p[3],f.z,f.z+f.h,MATS.timber,false); }
    });
    // balconies with glass railings
    if(f.balc){
      var end=f.rects[1][3]-3.7, z=f.z;
      [[-11.25,11.25,-1.2,0],[-10.8,-9.55,13.05,end],[9.4,10.65,13.05,end]].forEach(function(r){box(r[0],r[1],r[2],r[3],z-0.2,z,MATS.slab);});
      [[-11.25,11.25,-1.2,-1.17],[-11.25,-11.22,-1.2,0],[11.22,11.25,-1.2,0],
       [-10.8,-10.77,13.05,end],[-10.8,-9.55,end-0.03,end],[10.62,10.65,13.05,end],[9.4,10.65,end-0.03,end]]
       .forEach(function(r){box(r[0],r[1],r[2],r[3],z,z+1.05,railMat,false);});
    }
    // parapet and railing wherever the wall does not continue upwards
    var up=FLOORS[fi+1]&&!FLOORS[fi+1].plant?FLOORS[fi+1]:null, top=fi>=5;
    f.segs.forEach(function(s){
      var ivs=[[s.a,s.b]];
      if(up) (up.segs||(up.segs=outline(up.rects))).forEach(function(u){ if(u.o===s.o&&u.n===s.n&&Math.abs(u.c-s.c)<0.3) ivs=sub(ivs,[u.a,u.b]); });
      ivs.forEach(function(v){ if(v[1]-v[0]<0.4) return;
        var ph=top?0.6:0.3, p=strip(s,v[0],v[1],-0.3,0); box(p[0],p[1],p[2],p[3],f.z+f.h,f.z+f.h+ph,MATS[f.kind]);
        if(!top){var g=strip(s,v[0],v[1],-0.17,-0.14); box(g[0],g[1],g[2],g[3],f.z+f.h+ph,f.z+f.h+ph+0.85,railMat,false);}
      });
    });
  });
  // windows as instanced frame + glass
  (function(){
    var unit=new T.BoxGeometry(1,1,1), m4=new T.Matrix4(), q=new T.Quaternion(), yAxis=new T.Vector3(0,1,0);
    var nl=wins.filter(function(w){return w.lit;}).length;
    var fr=new T.InstancedMesh(unit,frameMat,wins.length), gl=new T.InstancedMesh(unit,glassLit,nl), gd=new T.InstancedMesh(unit,glassDark,wins.length-nl);
    var il=0,id=0;
    function place(mesh,i,w,off,dw,dh,depth){
      var s=w.s, px, pz;
      if(s.o==='h'){px=w.t-CX; pz=-(s.c+s.n*off-CY); q.setFromAxisAngle(yAxis,0);}
      else {px=s.c+s.n*off-CX; pz=-(w.t-CY); q.setFromAxisAngle(yAxis,Math.PI/2);}
      m4.compose(new T.Vector3(px,w.zc+BASE,pz),q,new T.Vector3(w.w+dw,w.h+dh,depth)); mesh.setMatrixAt(i,m4);
    }
    wins.forEach(function(w,i){ place(fr,i,w,0.05,0.16,0.16,0.14); if(w.lit) place(gl,il++,w,0.09,0,0,0.12); else place(gd,id++,w,0.09,0,0,0.12); });
    fr.receiveShadow=true; bld.add(fr); bld.add(gl); bld.add(gd);
  })();

  // ---- surroundings (illustrative) ----
  var grassMat=new T.MeshStandardMaterial({color:C('#7f9a60'),roughness:1});
  var ground=new T.Mesh(new T.PlaneGeometry(2400,2400),grassMat); ground.rotation.x=-Math.PI/2; ground.receiveShadow=true; scene.add(ground);
  var apronMat=new T.MeshStandardMaterial({color:C('#bdb9b0'),roughness:1});
  var apron=new T.Mesh(new T.BoxGeometry(49,0.06,55.5),apronMat); apron.position.set(0,0.03,0); apron.receiveShadow=true; scene.add(apron);
  (function(){
    var N=150, cone=new T.ConeGeometry(2.4,10,7), trunk=new T.CylinderGeometry(0.28,0.36,2.4,6);
    var leafMat=new T.MeshStandardMaterial({color:C('#3f6b47'),roughness:1}), trunkMat=new T.MeshStandardMaterial({color:C('#5b4636'),roughness:1});
    var a=new T.InstancedMesh(cone,leafMat,N), b=new T.InstancedMesh(trunk,trunkMat,N), m=new T.Matrix4(), q=new T.Quaternion(), i=0;
    while(i<N){
      var ang=rnd()*Math.PI*2, rad=52+Math.pow(rnd(),0.7)*170, x=Math.cos(ang)*rad, z=Math.sin(ang)*rad;
      if(Math.abs(x)<34&&Math.abs(z)<38) continue;
      if(z>30&&Math.abs(x)<60&&rnd()<0.75) continue; // keep the view of the front open
      if(z<-30&&x>10&&x<110&&rnd()<0.8) continue;  // and of the terraces
      var s=0.7+rnd()*0.9;
      m.compose(new T.Vector3(x,(2+5)*s,z),q,new T.Vector3(s,s,s)); a.setMatrixAt(i,m);
      m.compose(new T.Vector3(x,1.2*s,z),q,new T.Vector3(s,s,s)); b.setMatrixAt(i,m); i++;
    }
    a.castShadow=true; b.castShadow=true; scene.add(a); scene.add(b);
    var hillMat=new T.MeshStandardMaterial({color:C('#4d6f55'),roughness:1,flatShading:true}), hg=new T.IcosahedronGeometry(1,2);
    for(var k=0;k<11;k++){
      var an=k/11*Math.PI*2+rnd()*0.3, d=520+rnd()*220, R=170+rnd()*150, h=new T.Mesh(hg,hillMat);
      h.scale.set(R,R*(0.3+rnd()*0.22),R); h.position.set(Math.cos(an)*d,-8,Math.sin(an)*d); scene.add(h);
    }
  })();

  // ---- light ----
  var hemi=new T.HemisphereLight(0xffffff,0x777777,1), sun=new T.DirectionalLight(0xffffff,1);
  sun.castShadow=true; sun.shadow.mapSize.set(2048,2048); sun.shadow.bias=-0.0005; sun.shadow.normalBias=0.04;
  var sc=sun.shadow.camera; sc.left=-80;sc.right=80;sc.top=80;sc.bottom=-80;sc.near=10;sc.far=400;
  scene.add(hemi); scene.add(sun); scene.add(sun.target);
  scene.fog=new T.Fog(0xffffff,320,1300);
  function light(dusk){
    stage.classList.toggle('dusk',dusk);
    if(dusk){
      hemi.color.copy(C('#7f8fc4')); hemi.groundColor.copy(C('#3a3540')); hemi.intensity=0.6;
      sun.color.copy(C('#ffb884')); sun.intensity=0.45; sun.position.set(-150,30,60);
      scene.fog.color.copy(C('#d99a7c')); glassLit.emissiveIntensity=1.5; renderer.toneMappingExposure=1.0;
    } else {
      hemi.color.copy(C('#dfeeff')); hemi.groundColor.copy(C('#8a8f7a')); hemi.intensity=0.55;
      sun.color.copy(C('#fff3e0')); sun.intensity=1.45; sun.position.set(-80,120,95);
      scene.fog.color.copy(C('#dfe9ef')); glassLit.emissiveIntensity=0; renderer.toneMappingExposure=1.0;
    }
    document.getElementById('l-day').setAttribute('aria-pressed',dusk?'false':'true');
    document.getElementById('l-dusk').setAttribute('aria-pressed',dusk?'true':'false');
  }
  light(false);

  // ---- camera ----
  var cam=new T.PerspectiveCamera(34,16/9,1,3000);
  var VIEWS={front:{p:[-52,22,76],t:[0,8,4]},back:{p:[66,40,-80],t:[0,7,-2]},air:{p:[18,104,60],t:[0,4,0]},walk:{p:[-34,1.7,66],t:[-2,9,8]}};
  var target=new T.Vector3(), goal=null, controls=null;
  function setView(k,instant){var v=VIEWS[k]; goal={p:new T.Vector3().fromArray(v.p),t:new T.Vector3().fromArray(v.t)};
    if(instant){cam.position.copy(goal.p); target.copy(goal.t); goal=null;}
    ['front','back','air','walk'].forEach(function(n){document.getElementById('v-'+n).setAttribute('aria-pressed',n===k?'true':'false');});}
  setView('front',true);
  {
    controls=new OrbitControls(cam,renderer.domElement); controls.enableDamping=true; controls.dampingFactor=0.08;
    controls.maxPolarAngle=Math.PI/2-0.01; controls.minDistance=22; controls.maxDistance=320; controls.autoRotateSpeed=0.7; controls.target.copy(target);
    controls.addEventListener('start',function(){goal=null; ['front','back','air','walk'].forEach(function(n){document.getElementById('v-'+n).setAttribute('aria-pressed','false');});});
  }
  function size(){var w=stage.clientWidth,h=stage.clientHeight; if(!w||!h) return; renderer.setSize(w,h,false); cam.aspect=w/h; cam.fov=w/h<1?46:34; cam.updateProjectionMatrix();}
  if(window.ResizeObserver) new ResizeObserver(size).observe(stage); else window.addEventListener('resize',size);
  size();
  function frame(){
    if(goal){
      cam.position.lerp(goal.p,0.09); target.lerp(goal.t,0.09); if(controls) controls.target.copy(target);
      if(cam.position.distanceTo(goal.p)<0.15) goal=null;
    } else if(controls) target.copy(controls.target);
    if(controls) controls.update(); else cam.lookAt(target);
    if(stage.dataset.live!=='0') renderer.render(scene,cam);
    requestAnimationFrame(frame);
  }
  frame();

  // ---- controls ----
  Array.prototype.forEach.call(document.querySelectorAll('[data-view]'),function(b){b.addEventListener('click',function(){setView(b.dataset.view,false);});});
  document.getElementById('l-day').addEventListener('click',function(){light(false);});
  document.getElementById('l-dusk').addEventListener('click',function(){light(true);});
  var white=false, bw=document.getElementById('t-white');
  bw.addEventListener('click',function(){white=!white; bw.setAttribute('aria-pressed',white?'true':'false');
    Object.keys(PAL).forEach(function(k){MATS[k].color.copy(C(white?'#eeeeeb':PAL[k]));});});
  var bs=document.getElementById('t-spin');
  bs.addEventListener('click',function(){ if(!controls) return; controls.autoRotate=!controls.autoRotate; bs.setAttribute('aria-pressed',controls.autoRotate?'true':'false');});
  return true;
}
