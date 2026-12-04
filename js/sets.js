/* Shared maps ("sets") for the Cutscene Editor and the Animator.
   SceneSets.SETS: name -> {d: description, c: [two swatch colours]}
   SceneSets.create(THREE) -> {BUILD, sky, lin}; BUILD[name](group) fills the group and returns lighting:
   {sky:[top,bottom], fog:[colour,near,far]|null, hemi:[sky,ground,intensity], key:[colour,intensity], fill:[colour,intensity]} */
(function(root){
const SETS={
  'Studio':{d:'Simple and clean',c:['#c9d2ff','#7d8ef0']},
  'Park':{d:'Trees, grass and a bench',c:['#9fd8ff','#5fb35a']},
  'City night':{d:'Street lamps and lit windows',c:['#2a2f6b','#060a24']},
  'Beach':{d:'Sand, sea and a sunshade',c:['#7fc8ff','#f0d9a4']},
  'Living room':{d:'Sofa, lamp and a window',c:['#f3d9bd','#a8714a']},
  'Space':{d:'The moon, stars and a planet',c:['#1a1f4a','#020312']}};
function create(T){
const lin=c=>new T.Color(c).convertSRGBToLinear();
const mat=(c,r=.85,e,ei=1)=>new T.MeshStandardMaterial({color:lin(c),roughness:r,...(e?{emissive:lin(e),emissiveIntensity:ei}:{})});
const mesh=(g,m,x=0,y=0,z=0)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;return o};
const box=(w,h,d,m,x,y,z)=>mesh(new T.BoxGeometry(w,h,d),m,x,y,z);
const plane=(w,d,m,x=0,y=0,z=0)=>{const o=mesh(new T.PlaneGeometry(w,d),m,x,y,z);o.rotation.x=-Math.PI/2;o.castShadow=false;return o};
const canvasTex=(w,h,draw,rep)=>{const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;if(rep){t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(...rep)}return t};
const sky=(a,b)=>canvasTex(2,256,(g)=>{const gr=g.createLinearGradient(0,0,0,256);gr.addColorStop(0,a);gr.addColorStop(1,b);g.fillStyle=gr;g.fillRect(0,0,2,256)});
let seed=1;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
function tree(x,z,s){const g=new T.Group();g.position.set(x,0,z);g.scale.setScalar(s);g.add(mesh(new T.CylinderGeometry(.12,.18,1.6,10),mat('#7a5230'),0,.8,0));
  for(const [dx,dy,r] of [[0,2.1,.9],[-.45,1.7,.65],[.5,1.75,.6]])g.add(mesh(new T.IcosahedronGeometry(r,1),mat(['#4f9e47','#5cb352','#3f8a3c'][Math.floor(rnd()*3)],.9),dx,dy,0));return g}
function palm(x,z){const g=new T.Group();g.position.set(x,0,z);let y=0;for(let i=0;i<7;i++){const s=mesh(new T.CylinderGeometry(.1,.13,.5,8),mat('#a07a4a'),i*.06,y+.25,0);s.rotation.z=-.08;g.add(s);y+=.48}
  for(let i=0;i<6;i++){const l=mesh(new T.SphereGeometry(.6,10,6),mat('#3f9a4a',.8),.4+Math.cos(i)*.55,y,Math.sin(i)*.55);l.scale.set(1.4,.12,.45);l.rotation.y=-i;l.rotation.z=-.4;g.add(l)}return g}
function lamp(x,z){const g=new T.Group();g.position.set(x,0,z);g.add(mesh(new T.CylinderGeometry(.05,.07,3.2,8),mat('#2a2d38',.5),0,1.6,0));g.add(mesh(new T.SphereGeometry(.18,16,12),mat('#fff2c4',.3,'#ffd98a',2),0,3.25,0));
  const p=new T.PointLight(0xffd48a,1.4,9,1.5);p.position.set(0,3.1,0);g.add(p);return g}
const BUILD={
  'Studio':g=>{g.add(plane(80,80,mat('#e6e8f4',.95),0,0,0));const r=mesh(new T.CylinderGeometry(4.2,4.2,.04,64),mat('#ffffff',.9),0,.02,0);g.add(r);
    return{sky:['#c9d2ff','#7d8ef0'],fog:['#a9b6f6',14,40],hemi:[0xeef0ff,0x6a5a70,.8],key:[0xfff1e0,1.2],fill:[0xaab8ff,.6]}},
  'Park':g=>{seed=4;g.add(plane(120,120,mat('#7cc36a',.95)));g.add(plane(16,1.8,mat('#e6d6aa',.95),0,.005,0));
    for(let i=0;i<16;i++)g.add(tree(-14+i*1.9+rnd()*.8,-5-rnd()*7,.8+rnd()*.6));
    const b=new T.Group();b.position.set(4,0,-2.3);b.add(box(1.8,.08,.5,mat('#9a6b3e'),0,.48,0));b.add(box(1.8,.45,.08,mat('#9a6b3e'),0,.78,-.22));for(const dx of [-.8,.8])b.add(box(.08,.48,.45,mat('#3a3d48',.5),dx,.24,0));g.add(b);
    for(let i=0;i<24;i++)g.add(mesh(new T.SphereGeometry(.07,8,6),mat(['#ff7eb6','#ffd23f','#ffffff'][i%3],.7),-6+rnd()*12,.07,-1.3-rnd()*2));
    return{sky:['#7fc4ff','#d8f0ff'],fog:['#cfe9ff',16,48],hemi:[0xdff2ff,0x6a8a50,.85],key:[0xfff3d6,1.3],fill:[0xbfe0ff,.5]}},
  'City night':g=>{seed=9;g.add(plane(120,120,mat('#22242f',.9)));g.add(plane(30,3,mat('#4a4d5c',.9),0,.005,-.2));
    g.add(plane(30,4,mat('#15161d',.8),0,.004,3.5));for(let x=-14;x<15;x+=2)g.add(plane(.9,.12,mat('#e8e2c0',.6),x,.008,3.5));
    const win=canvasTex(64,128,(c,w,h)=>{c.fillStyle='#14162a';c.fillRect(0,0,w,h);for(let y=6;y<h;y+=14)for(let x=6;x<w;x+=14){c.fillStyle=rnd()<.45?'#ffd77a':'#252a4a';c.fillRect(x,y,8,9)}});
    for(let x=-13;x<14;x+=2.6+rnd()){const h=4+rnd()*9,w=2+rnd()*.8;const m=new T.MeshStandardMaterial({color:lin('#2b2f4a'),map:win,emissive:new T.Color(1,1,1),emissiveMap:win,emissiveIntensity:.9,roughness:.8});m.map.repeat.set(1,h/4);g.add(box(w,h,2,m,x,h/2,-7-rnd()*3))}
    g.add(lamp(-3.6,-1.5));g.add(lamp(3.6,-1.5));g.add(mesh(new T.SphereGeometry(1.2,24,16),mat('#f4f1e0',.6,'#f4f1e0',1),9,13,-40));
    return{sky:['#060a24','#2a2f6b'],fog:['#141a40',12,42],hemi:[0x5a66b0,0x101020,.45],key:[0x9fb0ff,.55],fill:[0xff9a6a,.35]}},
  'Beach':g=>{seed=2;g.add(plane(120,60,mat('#f0d9a4',.95),0,0,10));const sea=plane(160,80,mat('#2c9fd6',.25),0,.01,-44);g.add(sea);g.add(plane(160,.6,mat('#ffffff',.6),0,.015,-4.2));
    g.add(palm(-4.6,-2.6));g.add(palm(5.2,-3.2));
    const st=canvasTex(64,8,(c,w,h)=>{for(let i=0;i<8;i++){c.fillStyle=i%2?'#ffffff':'#ff4b2b';c.fillRect(i*8,0,8,h)}});
    const u=new T.Group();u.position.set(3.4,0,-1.6);u.add(mesh(new T.CylinderGeometry(.03,.03,2.2,8),mat('#ffffff',.5),0,1.1,0));u.add(mesh(new T.ConeGeometry(1.2,.45,16,1,true),new T.MeshStandardMaterial({map:st,side:T.DoubleSide,roughness:.8}),0,2.2,0));g.add(u);
    g.add(box(.8,.02,1.7,mat('#4a6cff',.9),2.6,.012,-1.2));g.add(mesh(new T.SphereGeometry(2.2,24,16),mat('#fff1c2',.6,'#ffdb7a',1.2),-14,9,-60));
    return{sky:['#56b4f5','#ffe9c7'],fog:['#cfe9ff',25,70],hemi:[0xfff5e0,0xc2a070,.9],key:[0xfff0cc,1.45],fill:[0x9fd8ff,.5]}},
  'Living room':g=>{const wood=canvasTex(256,256,(c,w,h)=>{for(let y=0;y<h;y+=32){c.fillStyle=y/32%2?'#b07c4f':'#a8714a';c.fillRect(0,y,w,32);c.fillStyle='rgba(0,0,0,.18)';c.fillRect(0,y,w,2);c.fillRect((y*37)%w,y,2,32)}},[8,8]);
    g.add(plane(40,40,new T.MeshStandardMaterial({map:wood,roughness:.7})));
    const wall=mat('#f3e3d3',.95);g.add(box(24,5,.2,wall,0,2.5,-3.4));g.add(box(.2,5,14,wall,-7.5,2.5,3));g.add(box(.2,5,14,wall,7.5,2.5,3));
    g.add(box(2.6,1.6,.06,mat('#bfe6ff',.3,'#d8f0ff',.7),-3.4,2.6,-3.28));g.add(box(2.8,.1,.12,mat('#ffffff',.5),-3.4,1.75,-3.24));
    const so=mat('#4a6cff',.95),s=new T.Group();s.position.set(2.6,0,-2.6);s.add(box(2.6,.45,.9,so,0,.32,0));s.add(box(2.6,.7,.25,so,0,.75,-.35));for(const dx of [-1.35,1.35])s.add(box(.25,.65,.9,so,dx,.42,0));for(const dx of [-.62,.62])s.add(box(1.15,.14,.75,mat('#6b86ff',.95),dx,.6,.05));g.add(s);
    const l=new T.Group();l.position.set(-5.6,0,-2.6);l.add(mesh(new T.CylinderGeometry(.03,.03,1.8,8),mat('#2a2d38',.4),0,.9,0));l.add(mesh(new T.ConeGeometry(.35,.4,20,1,true),mat('#fff2c4',.6,'#ffd98a',.8),0,1.9,0));const pl=new T.PointLight(0xffd8a0,.9,8,1.5);pl.position.set(0,1.8,0);l.add(pl);g.add(l);
    g.add(mesh(new T.CylinderGeometry(2.2,2.2,.02,48),mat('#d9737a',.95),0,.011,.2));g.add(box(1.4,1,.06,mat('#2f7d5b',.6),2.6,2.6,-3.28));
    g.add(mesh(new T.CylinderGeometry(.25,.2,.5,16),mat('#c0643c',.8),5.4,.25,-2.8));g.add(mesh(new T.IcosahedronGeometry(.45,1),mat('#4f9e47',.9),5.4,.85,-2.8));
    return{sky:['#f3e3d3','#e8d2bd'],fog:null,hemi:[0xfff1e0,0x8a6a50,.75],key:[0xffe2c4,1.1],fill:[0xbfe6ff,.4]}},
  'Space':g=>{seed=6;g.add(plane(120,120,mat('#9a9aa6',.95)));for(let i=0;i<26;i++){const r=.3+rnd()*1.2;g.add(mesh(new T.CylinderGeometry(r,r*1.1,.03,24),mat('#7d7d8a',.95),-14+rnd()*28,.01,-2-rnd()*14))}
    const pts=[];for(let i=0;i<900;i++){const v=new T.Vector3(rnd()-.5,rnd()*.9+.05,rnd()-.5).normalize().multiplyScalar(80);pts.push(v.x,v.y,v.z)}
    const sg=new T.BufferGeometry();sg.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.add(new T.Points(sg,new T.PointsMaterial({color:0xffffff,size:.25})));
    const pl=mesh(new T.SphereGeometry(6,32,24),mat('#ff8a5c',.7,'#ff6a3c',.35),-16,14,-50);g.add(pl);const rg=mesh(new T.TorusGeometry(9,.6,4,64),mat('#ffd7a8',.6,'#ffb070',.3),-16,14,-50);rg.rotation.x=1.2;rg.scale.z=.2;g.add(rg);
    return{sky:['#020312','#0b1030'],fog:null,hemi:[0x9aa8ff,0x202030,.5],key:[0xffffff,1.4],fill:[0x6a7cff,.4]}}
};
return{BUILD,sky,lin};
}
root.SceneSets={SETS,create};
})(window);
