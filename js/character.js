/* Character Studio shared character kit.
   Data, validation (also used by the gallery GitHub Action in Node) and the three.js character builder. */
(function(root){
'use strict';
const SKIN=['#fbe3d3','#f6dccb','#eac0a2','#d9a07b','#c08359','#9c6444','#7a4a30','#5a3522','#3e2418','#8fd18a','#9db8ff'];
const HAIRC=['#1b1412','#3b2416','#6b4024','#a5683a','#d9b26f','#f1e2b4','#b23a1f','#c9c9c9','#ffffff','#ff5fa2','#4a6cff','#2fbf71','#8b4dff'];
const EYEC=['#4a2e1c','#7a5230','#3f6a3a','#3a6e9e','#6b7a86','#1d1d1d','#a14bd9','#d63a3a','#e8b33d'];
const LIPS=['#8a3b36','#b5545a','#d9737a','#c2185b','#e53935','#6a1b4d','#5d4037','#f4a3a8'];
const BGS={Studio:null,Sunset:['#efcfb6','#efcfb6',0],Mint:['#d3e6d5','#d3e6d5',0],Blush:['#eed8dd','#eed8dd',0],Slate:['#c5c9cf','#c5c9cf',0],Night:['#24272c','#24272c',1],Forest:['#2d4235','#2d4235',1]};
const OPTS={
  hair:['Short','Side swoop','Long','Bob','Ponytail','Pigtails','Braids','Bun','Space buns','Curly','Afro','Mohawk','Spiky','Buzz','Bald'],
  dye:['Off','Lengths','Streak'],
  beard:['None','Stubble','Moustache','Goatee','Full','Wizard'],
  expr:['Neutral','Smile','Grin','Laugh','Surprised','Sad','Angry','Wink','Smirk','Sleepy','Silly'],
  lashes:['None','Short','Long','Dramatic'],
  ears:['Small','Normal','Big','Elf'],
  skinx:['Freckles','Blush','Beauty mark','Scar','Face paint','Arm tattoo'],
  top:['Tee','Long sleeve','Tank','Crop top','Hoodie','Jacket','Sweater','Dress'],
  topPat:['Plain','Stripes','Plaid','Dots','Camo','Stars','Zigzag','Gradient','Tie-dye','My image'],
  bottom:['Trousers','Shorts','Skirt','Long skirt'],
  botPat:['Plain','Denim','Stripes','Plaid','Camo','Dots'],
  shoeStyle:['Sneakers','Boots','Heels','Sandals','Barefoot'],
  hat:['None','Cap','Beanie','Top hat','Cowboy','Wizard','Crown','Beret','Party'],
  acc:['Glasses','Sunglasses','Eye patch','Face mask','Earrings','Nose ring','Necklace','Scarf','Bow tie','Tie','Headphones','Headband','Flower','Cat ears','Horns','Halo','Backpack','Cape','Wings','Watch','Bracelets','Belt','Vest','Gloves','Duty belt','Flag patches'],
  held:['None','Sword','Wand','Coffee','Balloon','Shield','Book','Phone','Ice cream','Pistol'],
  pose:['Stand','Wave','Hero','Walk','Cheer','Think','Point','Shrug','Dance'],
  bg:Object.keys(BGS),
  light:['Studio','Warm','Cool','Spotlight']
};
const DEF={name:'Mara Okafor',height:172,build:.5,chub:.25,muscle:.3,shoulders:.5,hips:.5,legs:1,arms:1,head:1,neck:1,skin:'#9c6444',skinx:['Freckles'],
  expr:'Smile',eye:'#4a2e1c',eyeSize:1,lashes:'Long',brows:.5,nose:1,ears:'Normal',lips:'#8a3b36',beard:'None',
  hair:'Curly',hairLen:.55,hairColor:'#1b1412',dye:'Off',hair2:'#ff5fa2',
  top:'Hoodie',topColor:'#ff4b2b',top2:'#ffffff',topPat:'Plain',topImg:'',print:'',
  bottom:'Trousers',bottomColor:'#24305e',botPat:'Denim',shoeStyle:'Sneakers',shoes:'#f4f4f4',
  hat:'None',hatColor:'#24305e',acc:['Earrings','Headphones'],accColor:'#e8b33d',vestColor:'#4b6276',badge:'',held:'Coffee',
  pose:'Hero',bg:'Studio',light:'Studio'};
const PRESETS=[
  {label:'Mara',s:DEF},
  {label:'Theo',s:{name:'Theo Lindqvist',height:186,build:.62,chub:.1,muscle:.7,shoulders:.75,hips:.4,legs:1.04,arms:1,head:.98,neck:1.05,skin:'#f6dccb',skinx:['Scar'],expr:'Smirk',eye:'#3a6e9e',eyeSize:.95,lashes:'Short',brows:.8,nose:1.1,ears:'Normal',lips:'#b5545a',beard:'Full',hair:'Side swoop',hairLen:.4,hairColor:'#d9b26f',dye:'Off',hair2:'#ffffff',top:'Jacket',topColor:'#2f5d4b',top2:'#f1e2b4',topPat:'Plain',topImg:'',print:'',bottom:'Trousers',bottomColor:'#c9b99a',botPat:'Plain',shoeStyle:'Boots',shoes:'#5a3522',hat:'None',hatColor:'#5a3522',acc:['Watch','Backpack','Belt'],accColor:'#c9c9c9',held:'Sword',pose:'Walk',bg:'Forest',light:'Warm'}},
  {label:'Yui',s:{name:'Yui Tanaka',height:158,build:.3,chub:.15,muscle:.1,shoulders:.3,hips:.5,legs:1.02,arms:1,head:1.1,neck:1,skin:'#eac0a2',skinx:['Blush'],expr:'Wink',eye:'#1d1d1d',eyeSize:1.2,lashes:'Dramatic',brows:.3,nose:.8,ears:'Small',lips:'#d9737a',beard:'None',hair:'Space buns',hairLen:.6,hairColor:'#1b1412',dye:'Lengths',hair2:'#ff5fa2',top:'Tee',topColor:'#ffd23f',top2:'#4a6cff',topPat:'Stars',topImg:'',print:'',bottom:'Skirt',bottomColor:'#4a6cff',botPat:'Plaid',shoeStyle:'Sneakers',shoes:'#ffffff',hat:'None',hatColor:'#ff5fa2',acc:['Cat ears','Bracelets'],accColor:'#ff5fa2',held:'Balloon',pose:'Wave',bg:'Blush',light:'Studio'}},
  {label:'Rex',s:{name:'Rex Volta',height:190,build:.85,chub:.75,muscle:.5,shoulders:.85,hips:.7,legs:.95,arms:1.05,head:.95,neck:.85,skin:'#5a3522',skinx:['Face paint','Arm tattoo'],expr:'Grin',eye:'#e8b33d',eyeSize:1,lashes:'Short',brows:.9,nose:1.2,ears:'Big',lips:'#5d4037',beard:'Goatee',hair:'Mohawk',hairLen:.8,hairColor:'#2fbf71',dye:'Lengths',hair2:'#e8b33d',top:'Tank',topColor:'#1b1412',top2:'#ff4b2b',topPat:'Plain',topImg:'',print:'ROCK',bottom:'Shorts',bottomColor:'#3b3b3b',botPat:'Camo',shoeStyle:'Boots',shoes:'#1b1412',hat:'None',hatColor:'#1b1412',acc:['Sunglasses','Necklace','Nose ring','Bracelets'],accColor:'#c9c9c9',held:'None',pose:'Cheer',bg:'Night',light:'Spotlight'}},
  {label:'Officer',s:{...DEF,name:'Officer',height:182,build:.6,chub:.15,muscle:.55,shoulders:.65,hips:.45,skin:'#eac0a2',skinx:[],expr:'Neutral',eye:'#4a2e1c',lashes:'Short',brows:.7,beard:'None',hair:'Buzz',hairLen:.3,hairColor:'#1b1412',top:'Long sleeve',topColor:'#5d7a92',top2:'#3f5366',topPat:'Plain',topImg:'',print:'',bottom:'Trousers',bottomColor:'#4f667b',botPat:'Plain',shoeStyle:'Boots',shoes:'#1d1f22',hat:'None',acc:['Vest','Gloves','Duty belt','Flag patches'],accColor:'#c9c9c9',vestColor:'#4b6276',badge:'H2O',held:'Pistol',pose:'Stand',bg:'Slate',light:'Studio'}}
];

const REPO='tanishallam50-collab/makecharacter';
const RANGES={height:[140,210],build:[0,1],chub:[0,1],muscle:[0,1],shoulders:[0,1],hips:[0,1],legs:[.85,1.15],arms:[.88,1.12],head:[.85,1.25],neck:[.6,1.5],eyeSize:[.7,1.5],brows:[0,1],nose:[.6,1.6],hairLen:[0,1]};
const COLORS=['skin','eye','lips','hairColor','hair2','topColor','top2','bottomColor','shoes','hatColor','accColor','vestColor'];
const ENUMS=['expr','lashes','ears','beard','hair','dye','top','topPat','bottom','botPat','shoeStyle','hat','held','pose','bg','light'];
const LISTS=['acc','skinx'];
const TEXTS={name:40,print:14,badge:6};
const clone=o=>JSON.parse(JSON.stringify(o));
const fix=o=>{const s={...clone(DEF),...(o&&typeof o==='object'?o:{})};for(const k of LISTS)if(!Array.isArray(s[k]))s[k]=[];return s};
const plain=s=>String(s).replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069]/g,'').replace(/\s+/g,' ');
/* Strict check: accepts only what Character Studio itself can produce.
   Unknown fields, out-of-range numbers, unknown options, odd colours or long text are refused.
   Returns {ok, errors, character} where character is the canonical, cleaned copy. */
function validate(o,{share=false}={}){
  const errors=[];
  if(!o||typeof o!=='object'||Array.isArray(o))return{ok:false,errors:['This is not a character file.'],character:null};
  const extra=Object.keys(o).filter(k=>!(k in DEF));
  if(extra.length)errors.push(`Unknown fields (${extra.slice(0,5).join(', ')}): this was not made in Character Studio.`);
  const c={};
  for(const k of Object.keys(DEF)){
    const v=k in o?o[k]:DEF[k];
    if(k in RANGES){const[a,b]=RANGES[k];if(typeof v!=='number'||!isFinite(v)||v<a-1e-9||v>b+1e-9)errors.push(`${k} must be a number from ${a} to ${b}.`);else c[k]=k==='height'?Math.round(v):Math.round(v*100)/100}
    else if(COLORS.includes(k)){if(typeof v!=='string'||!/^#[0-9a-f]{6}$/i.test(v))errors.push(`${k} must be a colour like #ff4b2b.`);else c[k]=v.toLowerCase()}
    else if(ENUMS.includes(k)){if(!OPTS[k].includes(v))errors.push(`${k} "${String(v).slice(0,20)}" is not an option.`);else c[k]=v}
    else if(LISTS.includes(k)){if(!Array.isArray(v)||v.some(x=>!OPTS[k].includes(x)))errors.push(`${k} has items that are not options.`);else c[k]=[...new Set(v)]}
    else if(k in TEXTS){if(typeof v!=='string'||v.length>TEXTS[k]*2)errors.push(`${k} must be text up to ${TEXTS[k]} characters.`);else{const t=plain(v).trim();if(t.length>TEXTS[k])errors.push(`${k} must be up to ${TEXTS[k]} characters.`);c[k]=t}}
    else if(k==='topImg'){if(typeof v!=='string'||(v&&!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(v)))errors.push('topImg must be a picture made by the uploader.');else c[k]=v}
  }
  if(!errors.length){
    if(share){c.topImg='';if(c.topPat==='My image')c.topPat='Plain'}
    if(c.topPat==='My image'&&!c.topImg)c.topPat='Plain';
    if(share&&!c.name)errors.push('Give your character a name before sharing.');
  }
  return{ok:!errors.length,errors,character:errors.length?null:c};
}
const shareURL=c=>{const body=`Please do not edit the block below. It was made by the Share button in Character Studio.\n\n\`\`\`json\n${JSON.stringify(c)}\n\`\`\`\n`;
  return`https://github.com/${REPO}/issues/new?title=${encodeURIComponent('Character: '+c.name)}&body=${encodeURIComponent(body)}`};

/* ---------- three.js builder ---------- */
function create(T){
  /* materials and textures */
  let mats={},TX={};
  const lin=c=>new T.Color(c).convertSRGBToLinear();
  const M=(c,r=.62,metal=0)=>{const k=c+r+metal;return mats[k]||(mats[k]=new T.MeshStandardMaterial({color:lin(c),roughness:r,metalness:metal}))};
  const shade=(c,a)=>{const x=new T.Color(c);x.offsetHSL(0,0,a);return'#'+x.getHexString()};
  function star(g,x,y,r){g.beginPath();for(let i=0;i<10;i++){const a=i*Math.PI/5-Math.PI/2,q=i%2?r*.45:r;g.lineTo(x+Math.cos(a)*q,y+Math.sin(a)*q)}g.fill()}
  function cover(g,im,x,y,w,h){const s=Math.max(w/im.width,h/im.height);g.save();g.beginPath();g.rect(x,y,w,h);g.clip();g.drawImage(im,x+(w-im.width*s)/2,y+(h-im.height*s)/2,im.width*s,im.height*s);g.restore()}
  /* a small canvas texture, cached by key */
  function ctex(key,w,h,draw){if(TX[key])return TX[key];const cv=document.createElement('canvas');cv.width=w;cv.height=h;draw(cv.getContext('2d'),w,h);
    const t=new T.CanvasTexture(cv);t.encoding=T.sRGBEncoding;t.anisotropy=4;return TX[key]=t}
  const shadeHex=(hex,k)=>'#'+[16,8,0].map(b=>Math.max(0,Math.min(255,Math.round((parseInt(hex.slice(1),16)>>b&255)*k))).toString(16).padStart(2,'0')).join('');
  /* the vest wraps a cylinder whose seam is on the wearer's right side: u .25 is the back, .75 the front */
  function vestTex(col,badge){return ctex('vest|'+col+'|'+badge,1024,384,(g,W,H)=>{
    g.fillStyle=col;g.fillRect(0,0,W,H);
    g.fillStyle=shadeHex(col,.72);for(let r=0;r<6;r++){const y=H*.36+r*H*.095;for(const c of [.25,.75]){g.fillRect(W*(c-.17),y,W*.34,H*.045)}}
    g.fillStyle=shadeHex(col,.82);for(const c of [.25,.75])for(let x=-3;x<=3;x++)g.fillRect(W*(c+x*.05)-2,H*.36,4,H*.57);
    const patch=(cx,cy,pw,ph,font)=>{g.fillStyle='#f4f4f2';g.fillRect(cx-pw/2,cy-ph/2,pw,ph);g.strokeStyle='#1d1f22';g.lineWidth=3;g.strokeRect(cx-pw/2+4,cy-ph/2+4,pw-8,ph-8);
      if(badge){g.fillStyle='#141414';g.font=`700 ${font}px Arial,Helvetica,sans-serif`;g.textAlign='center';g.textBaseline='middle';g.fillText(badge,cx,cy+font*.04,pw-14)}};
    patch(W*.25,H*.2,W*.2,H*.22,H*.15);
    patch(W*.835,H*.2,W*.085,H*.12,H*.075);
  })}
  function flagTex(){return ctex('flag',96,60,(g,W,H)=>{const r='#7d3b3b',w='#c9c4b8';for(let i=0;i<7;i++){g.fillStyle=i%2?w:r;g.fillRect(0,i*H/7,W,H/7+1)}
    g.fillStyle='#2f3d55';g.fillRect(0,0,W*.42,H*4/7);g.fillStyle=w;for(let y=0;y<4;y++)for(let x=0;x<5;x++)g.fillRect(4+x*7.5,3+y*8,2,2)})}
  function tex(kind,c1,c2,text,img){
    const key=[kind,c1,c2,text,kind==='My image'&&img?img.src.length+(img.complete?'y':'n'):0].join('|');if(TX[key])return TX[key];
    const cv=document.createElement('canvas');cv.width=512;cv.height=256;const g=cv.getContext('2d');
    let sd=11;const rnd=()=>(sd=sd*16807%2147483647)/2147483647;
    g.fillStyle=c1;g.fillRect(0,0,512,256);g.fillStyle=c2;g.strokeStyle=c2;
    if(kind==='Stripes')for(let y=0;y<256;y+=32)g.fillRect(0,y,512,14);
    else if(kind==='Plaid'){g.globalAlpha=.45;for(let x=0;x<512;x+=64)g.fillRect(x,0,24,256);for(let y=0;y<256;y+=64)g.fillRect(0,y,512,24);g.globalAlpha=.85;g.lineWidth=2;
      for(let x=44;x<512;x+=64){g.beginPath();g.moveTo(x,0);g.lineTo(x,256);g.stroke()}for(let y=44;y<256;y+=64){g.beginPath();g.moveTo(0,y);g.lineTo(512,y);g.stroke()}g.globalAlpha=1}
    else if(kind==='Dots')for(let y=16,r=0;y<256;y+=32,r++)for(let x=(r%2)*16+8;x<512;x+=32){g.beginPath();g.arc(x,y,7,0,7);g.fill()}
    else if(kind==='Camo'){const cs=[c2,shade(c1,-.12),shade(c2,.15)];for(let i=0;i<110;i++){g.fillStyle=cs[i%3];g.beginPath();g.ellipse(rnd()*512,rnd()*256,14+rnd()*30,8+rnd()*16,rnd()*3,0,7);g.fill()}}
    else if(kind==='Stars')for(let y=24,r=0;y<256;y+=48,r++)for(let x=(r%2)*32+16;x<512;x+=64)star(g,x,y,12);
    else if(kind==='Zigzag'){g.lineWidth=8;g.lineJoin='round';for(let y=20;y<256;y+=40){g.beginPath();for(let x=0;x<=512;x+=32)g.lineTo(x,y+((x/32)%2?12:-12));g.stroke()}}
    else if(kind==='Gradient'){const gr=g.createLinearGradient(0,0,0,256);gr.addColorStop(0,c1);gr.addColorStop(1,c2);g.fillStyle=gr;g.fillRect(0,0,512,256)}
    else if(kind==='Tie-dye'){for(const cx of [0,256,512])for(let r=260;r>0;r-=20){g.fillStyle=(r/20|0)%2?c1:c2;g.globalAlpha=.7;g.beginPath();g.arc(cx,128+Math.sin(r)*10,r,0,7);g.fill()}g.globalAlpha=1}
    else if(kind==='Denim'){for(let i=0;i<3200;i++){g.fillStyle=rnd()<.5?'rgba(255,255,255,.09)':'rgba(0,0,0,.12)';g.fillRect(rnd()*512,rnd()*256,7,1)}}
    else if(kind==='My image'&&img&&img.complete&&img.naturalWidth){cover(g,img,0,0,256,256);cover(g,img,256,0,256,256)}
    if(text){let fs=64;const f=()=>`800 ${fs}px system-ui, "Arial Black", sans-serif`;g.font=f();while(g.measureText(text).width>190&&fs>14){fs-=4;g.font=f()}
      g.textAlign='center';g.textBaseline='middle';g.lineWidth=fs/8;g.strokeStyle=c1;g.fillStyle=c2.toLowerCase()===c1.toLowerCase()?'#ffffff':c2;g.strokeText(text,256,96);g.fillText(text,256,96)}
    const t=new T.CanvasTexture(cv);t.wrapS=T.RepeatWrapping;t.offset.x=.5;t.encoding=T.sRGBEncoding;t.anisotropy=4;return TX[key]=t;
  }
  const patMat=(kind,c1,c2,text='',r=.8,img=null)=>{if(kind==='Plain'&&!text)return M(c1,r);const k=['P',kind,c1,c2,text,r,kind==='My image'&&img?img.src.length+(img.complete?'y':'n'):''].join('|');
    return mats[k]||(mats[k]=new T.MeshStandardMaterial({map:tex(kind,c1,c2,text,img),roughness:r}))};
  function clear(){for(const m of Object.values(mats))m.dispose();for(const t of Object.values(TX))t.dispose();mats={};TX={}}
  const cacheSize=()=>Object.keys(mats).length;

  const mesh=(g,m,p)=>{const o=new T.Mesh(g,m);o.castShadow=true;o.receiveShadow=true;if(p)o.position.set(...p);return o};
  const ad=(p,m,x,y,z)=>{m.scale.set(x,y,z);p.add(m);return m};
  const cap=(r,len)=>new T.CapsuleGeometry(r,Math.max(.001,len),8,20);
  const sph=(r,w=20,h=14)=>new T.SphereGeometry(r,w,h);
  const UP=new T.Vector3(0,1,0);
  function limb(parent,pos,r,len,mat,r2,jr){
    const piv=new T.Group();piv.position.set(...pos);parent.add(piv);
    piv.add(mesh(new T.CylinderGeometry(r,r2??r*.85,len,20),mat,[0,-len/2,0]));
    piv.add(mesh(sph(jr||r),mat));
    const end=new T.Group();end.position.y=-len;piv.add(end);
    return{piv,end};
  }
  function build(st,img){
    st=fix(st);if(st.topPat==='My image'&&!img)st.topPat='Plain';
    const pm=(k,a,b,t='',r=.8)=>patMat(k,a,b,t,r,k==='My image'?img:null);
    const fig=new T.Group(),rig={eyes:[]};
    const A=new Set(st.acc),X=new Set(st.skinx),ch=st.chub,mu=st.muscle;
    const w=.82+st.build*.42,sh=.85+st.shoulders*.35,lg=st.legs,thick=1+ch*.35;
    const skin=M(st.skin,.55),hairM=M(st.hairColor,.7),lenM=st.dye==='Lengths'?M(st.hair2,.7):hairM;
    const dress=st.top==='Dress';
    const topM=pm(st.topPat,st.topColor,st.top2,st.print.trim().slice(0,14)),slvM=pm(st.topPat,st.topColor,st.top2);
    const botM=pm(st.botPat,st.bottomColor,st.botPat==='Denim'?st.bottomColor:st.top2,'',.85);
    const shoeM=M(st.shoes,.45),acc=M(st.accColor,.3,.75),fab=M(st.top2,.85);
    const body=new T.Group();fig.add(body);rig.body=body;
    /* legs */
    const hipY=.06+.87*lg,legX=.095*w*(.85+st.hips*.3);
    const legTop=dress||st.bottom.includes('kirt')?skin:botM,legLow=st.bottom==='Trousers'&&!dress?botM:skin;
    for(const sd of [-1,1]){
      const up=limb(body,[sd*legX,hipY,0],.072*w*thick,.44*lg,legTop,.056*w*thick);
      const lo=limb(up.end,[0,0,0],.056*w*thick,.43*lg,legLow,.042*w*(1+ch*.2));
      const S=st.shoeStyle;
      if(S==='Barefoot'||S==='Sandals'){const f=mesh(cap(.04,.1),skin,[0,-.035,.045]);f.rotation.x=Math.PI/2;f.scale.set(1,1,.7);lo.end.add(f);
        if(S==='Sandals'){lo.end.add(mesh(new T.BoxGeometry(.085,.012,.18),shoeM,[0,-.068,.045]));const s2=mesh(new T.TorusGeometry(.04,.007,6,20,Math.PI),shoeM,[0,-.05,.07]);s2.rotation.y=Math.PI/2;s2.rotation.z=Math.PI/2;lo.end.add(s2)}}
      else{const ft=mesh(cap(.05,.12),shoeM,[0,-.03,.05]);ft.rotation.x=Math.PI/2;ft.scale.set(1.05,1,.75);lo.end.add(ft);
        if(S==='Sneakers'){const so=mesh(cap(.054,.13),M('#ffffff',.6),[0,-.052,.05]);so.rotation.x=Math.PI/2;so.scale.set(1.08,1,.3);lo.end.add(so)}
        if(S==='Boots')lo.end.add(mesh(new T.CylinderGeometry(.06*w,.058,.17,20),shoeM,[0,.06,0]));
        if(S==='Heels'){ft.rotation.x=Math.PI/2-.35;ft.position.y=.0;lo.end.add(mesh(new T.CylinderGeometry(.008,.006,.07,8),shoeM,[0,-.05,-.03]))}}
      rig[sd<0?'lL':'rL']=up;rig[sd<0?'lK':'rK']=lo;
    }
    const sk=(top,bottom,h,y,m)=>{const g=mesh(new T.CylinderGeometry(top,bottom,h,40,1,true),m,[0,y,0]);g.material=g.material.clone();g.material.side=T.DoubleSide;body.add(g)};
    if(!dress&&st.bottom==='Skirt')sk(.15*w*thick,.25*w*thick,.42*lg,hipY-.17*lg,botM);
    if(!dress&&st.bottom==='Long skirt')sk(.15*w*thick,.32*w*thick,.86*lg,hipY-.39*lg,botM);
    if(dress)sk(.15*w*thick,.3*w*thick,.55*lg,hipY-.22*lg,slvM);
    /* upper body */
    const waist=new T.Group();waist.position.y=hipY;body.add(waist);rig.waist=waist;const ub=new T.Group();ub.position.y=-.93;waist.add(ub);rig.ub=ub;
    const pr=.13*w*(.85+st.hips*.35)*(1+ch*.25);
    ad(ub,mesh(sph(pr,24,16),dress?slvM:legTop===skin&&!st.bottom.includes('kirt')?skin:legTop===skin?botM:legTop,[0,.98,0]),1.05,.6,.65);
    const tr=.15*w*thick*(1+mu*.08),zs=.68*(1+ch*.28),front=tr*zs;
    const crop=st.top==='Crop top';
    const Lc=Math.max(.02,.62-2*tr),tg=new T.Group();tg.position.y=1.18;tg.scale.set(sh*1.05,1,zs);ub.add(tg);
    tg.add(mesh(new T.CylinderGeometry(tr,tr,Lc,40),crop?skin:topM));
    tg.add(mesh(new T.SphereGeometry(tr,40,14,0,Math.PI*2,0,Math.PI/2),slvM,[0,Lc/2,0]));
    tg.add(mesh(new T.SphereGeometry(tr,40,14,0,Math.PI*2,Math.PI/2,Math.PI/2),crop?skin:slvM,[0,-Lc/2,0]));
    if(crop)tg.add(mesh(new T.CylinderGeometry(tr*1.02,tr*1.02,Lc*.5,40),topM,[0,Lc/4,0]));
    const br=.09+ch*.08,bellyZ=ch>.05?br*.38:0;
    if(ch>.05&&!A.has('Vest')){const b=mesh(sph(br,24,16),crop?skin:slvM,[0,1.08,front-br*.62]);b.scale.set(1.25,1,1);ub.add(b)}
    if(mu>.4){for(const sd of [-1,1]){const p=mesh(sph(.065*(mu+.3),20,14),slvM,[sd*.065*sh,1.33,front-.04]);p.scale.set(1.2,.8,.6);ub.add(p)}}
    if(st.top==='Hoodie'){const hood=mesh(new T.TorusGeometry(.09,.045,12,24),slvM,[0,1.47,-.05]);hood.rotation.x=Math.PI/2.4;ub.add(hood);
      for(const sd of [-1,1])ub.add(mesh(new T.CylinderGeometry(.004,.004,.12,6),fab,[sd*.03,1.36,front+.01]))}
    if(st.top==='Jacket'){ub.add(mesh(new T.BoxGeometry(.1*w,.4,.02),fab,[0,1.24,front-.005]));
      for(const sd of [-1,1]){const l=mesh(new T.BoxGeometry(.045,.16,.015),topM,[sd*.05,1.38,front+.004]);l.rotation.z=sd*.35;ub.add(l)}
      const col=mesh(new T.TorusGeometry(.075,.022,10,24),slvM,[0,1.47,-.01]);col.rotation.x=Math.PI/2;ub.add(col)}
    if(st.top==='Sweater'){ub.add(mesh(new T.CylinderGeometry(.062,.07,.11,20),slvM,[0,1.5,0]))}
    if(st.top==='Tee'||st.top==='Dress'){const c=mesh(new T.TorusGeometry(.055,.008,8,24),M(shade(st.topColor,-.08),.8),[0,1.455,0]);c.rotation.x=Math.PI/2;ub.add(c)}
    const nl=.12*st.neck;ub.add(mesh(new T.CylinderGeometry(.045*(1+ch*.3),.054*(1+ch*.3),nl,16),skin,[0,1.44+nl/2,0]));
    /* arms */
    const armUp=st.top==='Tank'?skin:slvM,armLo=['Long sleeve','Hoodie','Jacket','Sweater'].includes(st.top)?slvM:skin;
    const ar=.05*w*(1+ch*.3)*(1+mu*.4),al=st.arms;
    for(const sd of [-1,1]){
      const up=limb(ub,[sd*.2*sh*w*.95*(1+ch*.06),1.4,0],ar,.29*al,armUp,ar*.82,ar*(1+mu*.25));
      const lo=limb(up.end,[0,0,0],ar*.84,.26*al,armLo,ar*.68);
      const hand=mesh(sph(.045,16,12),A.has('Gloves')?M('#1d1f22',.75):skin,[0,-.03,0]);hand.scale.set(.8,1.2,.55);lo.end.add(hand);
      rig[sd<0?'lA':'rA']=up;rig[sd<0?'lE':'rE']=lo;
      if(A.has('Flag patches')){const f=mesh(new T.PlaneGeometry(.07,.045),new T.MeshStandardMaterial({map:flagTex(),roughness:.9}),[sd*ar*1.03,-.08,0]);f.rotation.y=sd*Math.PI/2;f.castShadow=false;up.piv.add(f)}
      if(sd<0&&X.has('Arm tattoo')){const tt=mesh(new T.TorusGeometry(ar*.98,.008,6,24),M('#1c2b4a',.6),[0,-.12*al,0]);tt.rotation.x=Math.PI/2;up.piv.add(tt);const t2=tt.clone();t2.position.y=-.15*al;up.piv.add(t2)}
    }
    if(A.has('Watch')){const wt=mesh(new T.TorusGeometry(ar*.75,.01,8,20),M('#222',.5),[0,.03,0]);wt.rotation.x=Math.PI/2;rig.lE.end.add(wt);const fc=mesh(new T.CylinderGeometry(.016,.016,.008,16),acc,[0,.03,ar*.8]);fc.rotation.x=Math.PI/2;rig.lE.end.add(fc)}
    if(A.has('Bracelets'))for(let i=0;i<3;i++){const b=mesh(new T.TorusGeometry(ar*.72,.005,6,20),i%2?acc:M(st.top2,.4),[0,.03+i*.014,0]);b.rotation.x=Math.PI/2;rig.rE.end.add(b)}
    /* body accessories */
    if(A.has('Necklace')){const n=mesh(new T.TorusGeometry(.07,.004,6,32),acc,[0,1.44,.01]);n.rotation.x=Math.PI/2+.45;ub.add(n);ub.add(mesh(sph(.012,12,8),acc,[0,1.395,front*.82+.02]))}
    if(A.has('Scarf')){const s=mesh(new T.TorusGeometry(.068,.032,10,24),fab,[0,1.47,0]);s.rotation.x=Math.PI/2;ub.add(s);const tl=mesh(new T.BoxGeometry(.05,.2,.02),fab,[.04,1.34,front+.02]);tl.rotation.z=.08;ub.add(tl)}
    if(A.has('Bow tie')){for(const sd of [-1,1]){const c=mesh(new T.ConeGeometry(.02,.035,4),fab,[sd*.018,1.445,front*.75+.03]);c.rotation.z=sd*Math.PI/2;ub.add(c)}ub.add(mesh(sph(.009,8,6),fab,[0,1.445,front*.75+.035]))}
    if(A.has('Tie')){const t=mesh(new T.BoxGeometry(.035,.26,.01),fab,[0,1.3,front+.008]);ub.add(t);ub.add(mesh(new T.BoxGeometry(.025,.025,.015),fab,[0,1.43,front*.8+.02]))}
    const badge=st.badge.trim().slice(0,6);
    if(A.has('Vest')){const vc=st.vestColor,vm=new T.MeshStandardMaterial({map:vestTex(vc,badge),roughness:.85}),plain=M(vc,.85);
      const vh=Lc+tr*.85,vy=-tr*.1,v=mesh(new T.CylinderGeometry(tr*1.1,tr*1.13,vh,40,1,false,Math.PI/2),[vm,plain,plain],[0,vy,0]);tg.add(v);
      for(const sd of [-1,1]){const strap=mesh(new T.BoxGeometry(.055,.03,tr*2.15),plain,[sd*.075,vy+vh/2+tr*.1,0]);tg.add(strap)}
      const side=mesh(new T.BoxGeometry(.03,.07,tr*1.4),M(shadeHex(vc,.7),.85),[0,0,0]);for(const sd of [-1,1]){const s2=side.clone();s2.position.set(sd*tr*1.1,vy-vh*.15,0);tg.add(s2)}}
    else if(badge){const pt=ctex('patch|'+badge,256,128,(g,W,H)=>{g.fillStyle='#f4f4f2';g.fillRect(0,0,W,H);g.fillStyle='#141414';g.font='700 80px Arial,Helvetica,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(badge,W/2,H/2+3,W-16)});
      const pp=mesh(new T.PlaneGeometry(.08,.04),new T.MeshStandardMaterial({map:pt,roughness:.9}),[.07*sh,1.34,front+.012]);pp.castShadow=false;ub.add(pp)}
    if(A.has('Duty belt')){const bm=M('#1d1f22',.6),b=mesh(new T.TorusGeometry(pr*1.08,.024,8,32),bm,[0,.99,0]);b.rotation.x=Math.PI/2;b.scale.set(1.05,.65,1);ub.add(b);
      ub.add(mesh(new T.BoxGeometry(.05,.035,.012),acc,[0,.99,pr*.7+.018]));
      const hol=mesh(new T.BoxGeometry(.045,.14,.075),bm,[-pr*1.1,.93,.02]);hol.rotation.z=.08;ub.add(hol);
      for(const x of [-.06,.06,pr*1.05])ub.add(mesh(new T.BoxGeometry(.045,.055,.035),bm,[x,.985,x===pr*1.05?.02:pr*.66+.02]))}
    if(A.has('Belt')){const b=mesh(new T.TorusGeometry(pr*1.06,.014,8,32),M('#2a1d16',.5),[0,.99,0]);b.rotation.x=Math.PI/2;b.scale.set(1.05,.65,1);ub.add(b);ub.add(mesh(new T.BoxGeometry(.04,.03,.01),acc,[0,.99,pr*.7+.01]))}
    if(A.has('Backpack')){const bp=mesh(cap(.1*w,.14),fab,[0,1.22,-front-.06]);bp.scale.set(1.25,1,.55);ub.add(bp);
      for(const sd of [-1,1])ub.add(mesh(new T.BoxGeometry(.025,.3,.012),M(shade(st.top2,-.2),.8),[sd*.075*sh,1.3,front+bellyZ*.3+.004]))}
    if(A.has('Cape')){const c=mesh(new T.CylinderGeometry(.17*sh*w,.34,.95*lg,32,1,true,Math.PI-1.3,2.6),fab,[0,1.43-.475*lg,-.02]);c.material=c.material.clone();c.material.side=T.DoubleSide;ub.add(c)}
    if(A.has('Wings')){rig.wings=[];for(const sd of [-1,1]){const wg=new T.Group();wg.position.set(sd*.05,1.32,-front-.01);ub.add(wg);
      for(let i=0;i<3;i++){const f=mesh(sph(.12-i*.025,16,10),M('#ffffff',.9),[sd*(.13+i*.04),.02-i*.07,0]);f.scale.set(1.5,.42,.12);f.rotation.z=sd*(.35-i*.25);wg.add(f)}rig.wings.push([wg,sd])}}
    /* head */
    const head=new T.Group();head.position.y=1.44+nl+.1;head.scale.setScalar(st.head);ub.add(head);rig.head=head;
    const R=.11,fw=.92+ch*.12;
    ad(head,mesh(sph(R,40,30),skin),fw,1.08,1);
    ad(head,mesh(sph(.07,24,16),skin,[0,-.05,.02]),1+ch*.35,.9,1.05);
    if(ch>.3)for(const sd of [-1,1])head.add(mesh(sph(.032*(.6+ch),16,12),skin,[sd*.058*fw,-.035,.06]));
    if(ch>.6)ad(head,mesh(sph(.05,16,12),skin,[0,-.1,.035]),1.2,.55,1);
    const surf=(x,y,o=.002)=>{const nx=x/(R*fw),ny=y/(R*1.08);return[x,y,Math.sqrt(Math.max(0,1-nx*nx-ny*ny))*R+o]};
    /* ears */
    for(const sd of [-1,1]){const E=st.ears;const es=E==='Small'?.7:E==='Big'?1.4:1;
      const e=mesh(sph(.024,12,10),skin,[sd*.1*fw,0,0]);e.scale.set(.5*es,es,.8*es);head.add(e);
      if(E==='Elf'){const p=mesh(new T.ConeGeometry(.018,.07,10),skin,[sd*.115*fw,.035,-.01]);p.rotation.z=-sd*.7;p.scale.z=.45;head.add(p)}
      if(A.has('Earrings')){const r=mesh(new T.TorusGeometry(.011,.0025,6,16),acc,[sd*.104*fw,-.035,.004]);r.rotation.y=Math.PI/2;head.add(r)}}
    /* eyes */
    const ex=st.expr,lashN={None:0,Short:5,Long:7,Dramatic:9}[st.lashes],lashL={None:0,Short:.008,Long:.014,Dramatic:.021}[st.lashes];
    const lashM=M('#141012',.6),lidM=skin,closed=sd=>ex==='Laugh'||(ex==='Wink'&&sd>0);
    for(const sd of [-1,1]){
      const eg=new T.Group();eg.position.set(sd*.038,.012,.092);eg.scale.setScalar(st.eyeSize*(ex==='Surprised'?1.18:1));head.add(eg);
      if(closed(sd)){const a=mesh(new T.TorusGeometry(.015,.003,6,16,Math.PI),lashM,[0,-.004,.012]);eg.add(a);for(let i=0;i<lashN;i+=2){const l=mesh(new T.BoxGeometry(.0018,lashL*.7,.0012),lashM);const an=Math.PI*(.3+.4*i/Math.max(1,lashN-1));l.position.set(Math.cos(an)*.017,Math.sin(an)*.017-.004,.012);l.rotation.z=an-Math.PI/2;eg.add(l)}continue}
      const inner=new T.Group();eg.add(inner);rig.eyes.push(inner);
      inner.add(mesh(sph(.017,16,12),M('#ffffff',.3)));
      inner.add(mesh(sph(.0105,16,12),M(st.eye,.25),[0,0,.012]));
      inner.add(mesh(sph(.005,8,6),M('#050505',.2),[0,0,.021]));
      inner.add(mesh(sph(.002,6,4),M('#ffffff',.1),[.004,.004,.025]));
      const lid=ex==='Sleepy'?[.55,0]:ex==='Angry'?[.42,sd*.5]:ex==='Sad'?[.4,-sd*.45]:ex==='Smirk'&&sd<0?[.45,0]:null;
      if(lid){const l=mesh(new T.SphereGeometry(.0185,16,10,0,Math.PI*2,0,Math.PI*lid[0]),lidM);l.rotation.set(.35,0,lid[1]);inner.add(l)}
      for(let i=0;i<lashN;i++){const t=i/Math.max(1,lashN-1),an=Math.PI*(.2+.6*t);
        const len=lashL*(st.lashes==='Dramatic'?(sd>0?.6+t*.7:1.3-t*.7):1);
        const l=mesh(new T.BoxGeometry(st.lashes==='Dramatic'?.0026:.0018,len,.0012),lashM);
        const rr=.0175;l.position.set(Math.cos(an)*rr+Math.cos(an)*len/2,Math.sin(an)*rr+Math.sin(an)*len/2+(lid?-.004:0),.008);l.rotation.z=an-Math.PI/2;l.rotation.x=-.5;inner.add(l)}
    }
    /* brows */
    const bt=.005+st.brows*.009;
    for(const sd of [-1,1]){
      const by=.04+(ex==='Surprised'?.016:ex==='Angry'?-.006:(ex==='Smirk'&&sd>0)?.012:0)+(st.eyeSize-1)*.012;
      const rz=ex==='Angry'?sd*.38:ex==='Sad'?-sd*.38:-sd*.12;
      const br=mesh(new T.BoxGeometry(.036,bt,.008),hairM,[sd*.039,by,.101]);br.rotation.z=rz;head.add(br)}
    /* nose and mouth */
    const nose=mesh(new T.ConeGeometry(.013*st.nose,.038*st.nose,12),skin,[0,-.012,.112]);nose.rotation.x=Math.PI/2.3;head.add(nose);
    const lipM=M(st.lips,.45),dark=M('#3a0d12',.6),white=M('#ffffff',.3);
    const mouth=new T.Group();mouth.position.set(0,-.046,.1);head.add(mouth);
    const arc=(r,t,up)=>{const m=mesh(new T.TorusGeometry(r,t,8,20,Math.PI),lipM);if(up)m.rotation.z=Math.PI;return m};
    if(ex==='Neutral'||ex==='Sleepy')mouth.add(mesh(new T.BoxGeometry(.034,.006,.006),lipM));
    else if(ex==='Smile'||ex==='Wink')mouth.add(arc(.022,.0045,true));
    else if(ex==='Smirk'){const a=arc(.016,.0045,true);a.position.x=.008;a.rotation.z=Math.PI+.35;mouth.add(a)}
    else if(ex==='Sad'){const a=arc(.018,.0045,false);a.position.y=-.012;mouth.add(a)}
    else if(ex==='Angry'){const a=arc(.02,.005,false);a.scale.y=.45;a.position.y=-.006;mouth.add(a)}
    else if(ex==='Surprised'){const o=mesh(new T.TorusGeometry(.011,.004,8,20),lipM);o.scale.y=1.3;mouth.add(o);ad(mouth,mesh(sph(.011,12,8),dark,[0,0,-.003]),1,1.3,.4)}
    else{const big=ex==='Laugh'?1.25:1;const m=mesh(new T.SphereGeometry(.026*big,20,10,0,Math.PI*2,Math.PI/2,Math.PI/2),dark,[0,.006,0]);m.scale.set(1,1,.35);mouth.add(m);
      mouth.add(mesh(new T.BoxGeometry(.04*big,.008,.006),white,[0,.002,.006]));
      if(ex==='Silly'){const tg=mesh(sph(.012,12,8),M('#e57383',.5),[.004,-.02,.008]);tg.scale.set(1,1.3,.6);mouth.add(tg)}}
    /* skin details */
    if(X.has('Freckles')){let s=3;const r=()=>(s=s*16807%2147483647)/2147483647;const fm=M(shade(st.skin,-.18),.7);
      for(let i=0;i<22;i++){const sd=i%2?1:-1;head.add(mesh(sph(.0025,6,4),fm,surf(sd*(.02+r()*.045),-.02+r()*.03)))}}
    if(X.has('Blush'))for(const sd of [-1,1]){const b=mesh(sph(.02,16,10),M('#ff7d8f',.6),surf(sd*.055,-.022,-.008));b.material=b.material.clone();b.material.transparent=true;b.material.opacity=.45;b.scale.set(1.2,.7,.5);head.add(b)}
    if(X.has('Beauty mark'))head.add(mesh(sph(.003,6,4),M('#2a1a14',.6),surf(.035,-.06)));
    if(X.has('Scar')){const s=mesh(new T.BoxGeometry(.004,.05,.004),M(shade(st.skin,.12),.5),surf(.04,.028,.004));s.rotation.z=.4;head.add(s)}
    if(X.has('Face paint'))for(const sd of [-1,1])for(let i=0;i<2;i++){const p=mesh(new T.BoxGeometry(.03,.005,.004),M(st.accColor,.6),surf(sd*.05,-.022-i*.012,.002));p.rotation.z=-sd*.15;head.add(p)}
    /* facial hair */
    const B=st.beard;
    if(B==='Stubble'||B==='Full'||B==='Wizard'){const g=new T.SphereGeometry(B==='Stubble'?R*1.005:R*1.05,32,16,Math.PI*.05,Math.PI*.9,Math.PI*.55,Math.PI*.45);
      const b=mesh(g,B==='Stubble'?M(st.hairColor,.95).clone():hairM);b.scale.set(fw*1.01,1.1,1.03);if(B==='Stubble'){b.material.transparent=true;b.material.opacity=.4}head.add(b);
      if(B==='Wizard'){const c=mesh(new T.ConeGeometry(.06,.16+st.hairLen*.2,16),lenM,[0,-.15-st.hairLen*.1,.06]);c.rotation.x=Math.PI;c.scale.z=.6;head.add(c)}}
    if(B==='Moustache'||B==='Goatee'||B==='Full')for(const sd of [-1,1]){const m=mesh(cap(.008,.025),hairM,[sd*.017,-.033,.108]);m.rotation.z=Math.PI/2+sd*.3;head.add(m)}
    if(B==='Goatee'){const g=mesh(sph(.02,12,10),hairM,[0,-.098,.075]);g.scale.set(1,1.3,.8);head.add(g)}
    /* hair */
    const capG=(r,t)=>new T.SphereGeometry(r,40,20,0,Math.PI*2,0,Math.PI*t);
    const H=st.hair,HL=st.hairLen;
    const capM=(r,t,m=hairM)=>{const c=mesh(capG(r,t),m);c.rotation.x=-.32;c.scale.set(fw*1.03,1.05,1.04);head.add(c);return c};
    const hang=(pos,r,len,rx,rz,m=lenM)=>{const g=new T.Group();g.position.set(...pos);g.rotation.set(rx,0,rz);head.add(g);const c=mesh(cap(r,len),m,[0,-(len/2+r*.6),0]);g.add(c);return c};
    if(!['Bald','Afro','Mohawk','Buzz'].includes(H))capM(R*1.08,.52);
    if(H==='Buzz')capM(R*1.015,.42,M(st.hairColor,.95));
    if(H==='Side swoop'){const s=mesh(sph(.06,20,12),hairM,[.02,.085,.07]);s.scale.set(1.5,.45,.8);s.rotation.z=-.3;head.add(s)}
    if(H==='Long'){const len=.05+HL*.42;const c=hang([0,.05,-.06],.085,len,.05,0);c.scale.set(1.15*fw,1,.55);
      for(const sd of [-1,1])hang([sd*.088*fw,.02,.015],.026,.03+HL*.28,0,sd*.05)}
    if(H==='Bob'){const h=.08+HL*.1;const b=mesh(new T.CylinderGeometry(R*1.1,R*1.16,h,40,1,true,.62,Math.PI*2-1.24),lenM,[0,.04-h/2,-.006]);b.material=b.material.clone();b.material.side=T.DoubleSide;b.scale.x=fw;head.add(b);
      const fr=mesh(sph(.06,20,12),hairM,[0,.075,.075]);fr.scale.set(1.5,.45,.7);head.add(fr)}
    if(H==='Ponytail'){head.add(mesh(sph(.026,12,10),M(st.top2,.6),[0,.05,-.115]));hang([0,.05,-.12],.034,.05+HL*.32,.35,0)}
    if(H==='Pigtails')for(const sd of [-1,1]){head.add(mesh(sph(.02,12,10),M(st.top2,.6),[sd*.095*fw,.02,-.04]));hang([sd*.1*fw,.02,-.045],.03,.04+HL*.26,.1,sd*.35)}
    if(H==='Braids')for(const sd of [-1,1]){const n=3+Math.round(HL*9);for(let i=0;i<n;i++){const b=mesh(sph(.022*(1-i*.025),12,10),lenM,[sd*(.08*fw-i*.002),-.04-i*.026,-.03+i*.009]);b.scale.set(1,1.25,1);head.add(b)}
      head.add(mesh(sph(.012,8,6),M(st.top2,.6),[sd*(.08*fw-n*.002),-.04-n*.026,-.03+n*.009]))}
    if(H==='Bun')head.add(mesh(sph(.04+HL*.035,20,16),lenM,[0,.1+HL*.02,-.07]));
    if(H==='Space buns')for(const sd of [-1,1])head.add(mesh(sph(.034+HL*.025,20,16),lenM,[sd*.068*fw,.095,-.02]));
    if(H==='Curly'||H==='Afro'){let s=7;const rnd=()=>(s=s*16807%2147483647)/2147483647;const g=sph(1,10,8);
      const big=H==='Afro',rad=big?R*(1.25+HL*.5):R*(1.08+HL*.12),n=big?160:70+Math.round(HL*60),cs=big?.035:.024+HL*.012;
      const host=new T.Group();host.scale.set(fw,1,1);head.add(host);
      if(big){const core=mesh(new T.SphereGeometry(rad*.95,32,16,0,Math.PI*2,0,Math.PI*.62),hairM,[0,.025,-.02]);core.rotation.x=-.6;host.add(core)}
      for(let i=0;i<n;i++){const th=rnd()*Math.PI*2,ph=rnd()*Math.PI*(big?.62:.5+HL*.12);
        const v=new T.Vector3(Math.sin(ph)*Math.cos(th),Math.cos(ph),Math.sin(ph)*Math.sin(th));
        if(big)v.applyAxisAngle(new T.Vector3(1,0,0),-.6);
        v.multiplyScalar(rad);if(!big&&v.z>.06&&v.y<.06)continue;
        const b=mesh(g,i%5===0&&st.dye==='Lengths'?lenM:hairM,[v.x,v.y+(big?.025:.012),v.z-(big?.02:.012)]);b.scale.setScalar(cs*(.8+rnd()*.6));host.add(b)}}
    if(H==='Mohawk'){capM(R*1.012,.45,M(shade(st.hairColor,.05),.95));
      const n=9;for(let i=0;i<n;i++){const a=.7-i*(2.5/(n-1)),h=(.03+HL*.13)*(1-Math.abs(i-n*.35)/n*.6);
        const f=mesh(new T.ConeGeometry(.024,h,4),i%2&&st.dye==='Lengths'?lenM:hairM,[0,Math.cos(a)*(R*1.02+h/2-.01),Math.sin(a)*(R*1.02+h/2-.01)]);f.rotation.x=a;f.scale.x=.45;head.add(f)}}
    if(H==='Spiky'){let s=5;const rnd=()=>(s=s*16807%2147483647)/2147483647;
      for(let i=0;i<26;i++){const th=rnd()*Math.PI*2,ph=rnd()*Math.PI*.42;const d=new T.Vector3(Math.sin(ph)*Math.cos(th),Math.cos(ph),Math.sin(ph)*Math.sin(th));d.applyAxisAngle(new T.Vector3(1,0,0),-.3);
        const h=.03+HL*.07;const c=mesh(new T.ConeGeometry(.02,h,8),i%3===0?lenM:hairM);c.position.copy(d.clone().multiplyScalar(R*1.02+h/2-.012));c.position.x*=fw;c.quaternion.setFromUnitVectors(UP,d);head.add(c)}}
    if(st.dye==='Streak'&&H!=='Bald'){const s=mesh(new T.SphereGeometry(R*1.095,12,12,Math.PI*.38,Math.PI*.12,0,Math.PI*.5),M(st.hair2,.7));s.rotation.x=-.32;s.scale.set(fw*1.03,1.05,1.04);head.add(s)}
    /* hats */
    const hatM=M(st.hatColor,.75),HT=st.hat;
    const hatG=new T.Group();hatG.position.y=.05;hatG.rotation.x=-.18;head.add(hatG);
    if(HT==='Cap'){const c=mesh(capG(R*1.14,.5),hatM);c.scale.x=fw;c.rotation.x=-.05;hatG.add(c);const b=mesh(new T.CylinderGeometry(.09,.09,.008,32,1,false,-Math.PI/2,Math.PI),hatM,[0,.0,.075]);b.rotation.x=.1;hatG.add(b);hatG.add(mesh(sph(.012,8,6),hatM,[0,R*1.14,0]))}
    if(HT==='Beanie'){const b=mesh(capG(R*1.16,.5),hatM);b.scale.set(fw,1.25,1);hatG.add(b);const bd=mesh(new T.TorusGeometry(R*1.1,.018,10,40),hatM,[0,-.012,0]);bd.rotation.x=Math.PI/2;bd.scale.x=fw;hatG.add(bd);hatG.add(mesh(sph(.03,12,10),M(st.top2,.95),[0,R*1.35,0]))}
    if(HT==='Top hat'){hatG.add(mesh(new T.CylinderGeometry(.155,.155,.01,40),hatM,[0,.03,0]));hatG.add(mesh(new T.CylinderGeometry(.088,.085,.17,40),hatM,[0,.12,0]));hatG.add(mesh(new T.CylinderGeometry(.087,.087,.025,40),M(st.top2,.6),[0,.05,0]))}
    if(HT==='Cowboy'){const b=mesh(new T.CylinderGeometry(.2,.2,.01,48),hatM,[0,.02,0]);b.scale.z=.8;hatG.add(b);const c=mesh(sph(.1,32,16),hatM,[0,.07,0]);c.scale.set(1,.85,1.1);hatG.add(c);const bd=mesh(new T.TorusGeometry(.098,.008,6,32),M('#2a1d16',.5),[0,.05,0]);bd.rotation.x=Math.PI/2;hatG.add(bd)}
    if(HT==='Wizard'){hatG.add(mesh(new T.CylinderGeometry(.18,.18,.01,48),hatM,[0,.03,0]));const c=mesh(new T.ConeGeometry(.11,.32,32),hatM,[0,.19,0]);c.rotation.z=.12;hatG.add(c);for(let i=0;i<4;i++){const s=mesh(new T.OctahedronGeometry(.012),acc,[Math.sin(i*1.7)*.07,.08+i*.05,Math.cos(i*1.7)*.07]);hatG.add(s)}}
    if(HT==='Crown'){hatG.add(mesh(new T.CylinderGeometry(.085,.08,.045,32,1,true),acc,[0,.06,0]));for(let i=0;i<8;i++){const a=i/8*Math.PI*2;hatG.add(mesh(new T.ConeGeometry(.013,.04,6),acc,[Math.sin(a)*.084,.1,Math.cos(a)*.084]));hatG.add(mesh(sph(.008,8,6),M('#e0245e',.2),[Math.sin(a)*.085,.065,Math.cos(a)*.085]))}}
    if(HT==='Beret'){const b=mesh(sph(.13,32,12),hatM,[.02,.065,-.01]);b.scale.set(1,.3,1);b.rotation.z=-.2;hatG.add(b);hatG.add(mesh(new T.CylinderGeometry(.004,.004,.02,6),hatM,[.02,.105,0]))}
    if(HT==='Party'){const c=mesh(new T.ConeGeometry(.055,.17,24),pm('Stripes',st.hatColor,st.top2),[.03,.13,0]);c.rotation.z=-.15;hatG.add(c);hatG.add(mesh(sph(.02,10,8),M(st.top2,.9),[.043,.215,0]))}
    /* head accessories */
    const gm=M('#1a1a1a',.3);
    if(A.has('Glasses')){for(const sd of [-1,1]){head.add(mesh(new T.TorusGeometry(.026,.0035,8,28),acc,[sd*.038,.012,.118]));const t=mesh(new T.BoxGeometry(.003,.003,.1),acc,[sd*.1*fw,.015,.065]);head.add(t)}
      head.add(mesh(new T.BoxGeometry(.024,.004,.004),acc,[0,.016,.12]))}
    if(A.has('Sunglasses')){const sg=M('#0d0f14',.08,.4);for(const sd of [-1,1]){const l=mesh(new T.CylinderGeometry(.027,.024,.006,24),sg,[sd*.039,.012,.12]);l.rotation.x=Math.PI/2;l.scale.set(1.15,1,.85);head.add(l);head.add(mesh(new T.BoxGeometry(.003,.003,.1),sg,[sd*.1*fw,.015,.065]))}head.add(mesh(new T.BoxGeometry(.03,.005,.004),sg,[0,.024,.12]))}
    if(A.has('Eye patch')){const p=mesh(new T.CylinderGeometry(.025,.025,.006,20),gm,[.038,.012,.118]);p.rotation.x=Math.PI/2;head.add(p);const s=mesh(new T.TorusGeometry(R*1.02,.003,6,40),gm,[0,.02,0]);s.rotation.set(Math.PI/2,-.5,0);s.scale.x=fw;head.add(s)}
    if(A.has('Face mask')){const m=mesh(new T.SphereGeometry(R*1.035,32,12,Math.PI*.5-1.25,2.5,Math.PI*.5,Math.PI*.24),fab);m.scale.set(fw*1.02,1.08,1.02);head.add(m)}
    if(A.has('Nose ring')){const r=mesh(new T.TorusGeometry(.007,.0018,6,14),acc,[.011,-.034,.113]);r.rotation.y=Math.PI/2;head.add(r)}
    if(A.has('Headphones')){const hp=M('#1f2333',.4);const b=mesh(new T.TorusGeometry(R*1.2,.01,8,32,Math.PI),hp,[0,.0,0]);b.scale.x=fw*.98;head.add(b);
      for(const sd of [-1,1]){const c=mesh(new T.CylinderGeometry(.04,.04,.03,24),acc,[sd*R*1.12*fw,0,0]);c.rotation.z=Math.PI/2;head.add(c)}}
    if(A.has('Headband')){const h=mesh(new T.TorusGeometry(R*1.07,.012,8,40),fab,[0,.045,0]);h.rotation.x=Math.PI/2-.35;h.scale.x=fw;head.add(h)}
    if(A.has('Flower')){const fg=new T.Group();fg.position.set(.08*fw,.075,.05);fg.rotation.set(.3,.6,0);head.add(fg);
      for(let i=0;i<5;i++){const a=i/5*Math.PI*2;const p=mesh(sph(.015,10,8),M('#ff7eb6',.6),[Math.cos(a)*.017,Math.sin(a)*.017,0]);p.scale.z=.4;fg.add(p)}fg.add(mesh(sph(.009,8,6),M('#ffd23f',.6),[0,0,.004]))}
    if(A.has('Cat ears'))for(const sd of [-1,1]){const c=mesh(new T.ConeGeometry(.035,.065,4),hairM,[sd*.065*fw,.115,-.01]);c.rotation.z=-sd*.3;head.add(c);const i=mesh(new T.ConeGeometry(.02,.04,4),M('#ff9fb5',.6),[sd*.064*fw,.112,.0]);i.rotation.z=-sd*.3;head.add(i)}
    if(A.has('Horns'))for(const sd of [-1,1]){const c=mesh(new T.ConeGeometry(.016,.06,12),M('#b0221b',.4),[sd*.05*fw,.12,.035]);c.rotation.set(.3,0,-sd*.45);head.add(c)}
    if(A.has('Halo')){const h=new T.Mesh(new T.TorusGeometry(.075,.008,10,40),new T.MeshStandardMaterial({color:lin(st.accColor),emissive:lin(st.accColor),emissiveIntensity:.8,roughness:.3}));h.position.y=.22;h.rotation.x=Math.PI/2-.2;head.add(h);rig.halo=h}
    /* held items */
    const hand=new T.Group();hand.position.y=-.035;rig.rE.end.add(hand);
    const HI=st.held;
    if(HI==='Sword'){const g=new T.Group();g.rotation.x=1.25;hand.add(g);g.add(mesh(new T.CylinderGeometry(.012,.012,.08,8),M('#4a2e1c',.6)));g.add(mesh(new T.BoxGeometry(.09,.012,.02),acc,[0,.045,0]));g.add(mesh(new T.BoxGeometry(.03,.42,.006),M('#d8dde6',.15,.9),[0,.26,0]));const tip=mesh(new T.ConeGeometry(.021,.05,4),M('#d8dde6',.15,.9),[0,.495,0]);tip.scale.z=.2;g.add(tip)}
    if(HI==='Wand'){const g=new T.Group();g.rotation.x=1.2;hand.add(g);g.add(mesh(new T.CylinderGeometry(.005,.007,.28,8),M('#3b2416',.5),[0,.1,0]));g.add(mesh(new T.OctahedronGeometry(.022),new T.MeshStandardMaterial({color:lin('#ffd23f'),emissive:lin('#ffd23f'),emissiveIntensity:.7}),[0,.25,0]))}
    if(HI==='Coffee'){hand.add(mesh(new T.CylinderGeometry(.03,.024,.09,20),M('#f4efe6',.7),[0,0,.03]));hand.add(mesh(new T.CylinderGeometry(.031,.031,.012,20),M(st.topColor,.6),[0,.05,.03]));hand.add(mesh(new T.CylinderGeometry(.0305,.0285,.03,20),M('#a67c52',.8),[0,0,.03]))}
    if(HI==='Shield'){const s=mesh(new T.CylinderGeometry(.16,.16,.02,40),M(st.top2,.4,.3),[0,0,0]);s.rotation.z=Math.PI/2;const g=new T.Group();g.position.set(-.035,0,0);g.add(s);const b=mesh(sph(.03,12,8),acc,[-.012,0,0]);b.scale.x=.5;g.add(b);rig.lE.end.add(g)}
    if(HI==='Book'){const b=mesh(new T.BoxGeometry(.03,.17,.13),M(st.top2,.6),[0,-.02,.04]);hand.add(b);hand.add(mesh(new T.BoxGeometry(.026,.16,.122),M('#f7f1e1',.9),[0,-.02,.044]))}
    if(HI==='Pistol'){const gm=M('#1d1f22',.45,.4),g=new T.Group();hand.add(g);
      g.add(mesh(new T.BoxGeometry(.026,.036,.17),gm,[0,.0,.055]));const grip=mesh(new T.BoxGeometry(.024,.085,.036),gm,[0,-.04,-.005]);grip.rotation.x=-.25;g.add(grip);
      g.add(mesh(new T.BoxGeometry(.006,.03,.03),gm,[0,-.028,.03]))}
    if(HI==='Phone'){const p=mesh(new T.BoxGeometry(.012,.13,.065),M('#16181f',.3),[.01,-.02,.03]);hand.add(p)}
    if(HI==='Ice cream'){const g=new T.Group();g.rotation.x=-.2;g.position.z=.03;hand.add(g);const c=mesh(new T.ConeGeometry(.03,.1,16),M('#d9a35b',.8),[0,-.01,0]);c.rotation.x=Math.PI;g.add(c);g.add(mesh(sph(.034,16,12),M('#ffb3c7',.6),[0,.05,0]));g.add(mesh(sph(.03,16,12),M('#7a4a30',.6),[0,.1,0]))}
    if(HI==='Balloon'){const bm=new T.MeshStandardMaterial({color:lin(st.top2),roughness:.25});const ball=mesh(sph(.16,32,24),bm,[.5,2.05,.05]);ball.scale.y=1.18;fig.add(ball);ball.add(mesh(new T.ConeGeometry(.02,.03,8),bm,[0,-.145,0]));
      const str=mesh(new T.CylinderGeometry(.0025,.0025,1,4),M('#ffffff',.8));fig.add(str);rig.balloon={ball,str}}
    fig.scale.setScalar(st.height/175);
    const out={fig,rig,st,pose:(t,name)=>pose(fig,rig,st,t,name),dispose:()=>fig.traverse(o=>o.geometry&&o.geometry.dispose())};
    out.pose(0);return out;
  }
  const P={Stand:{lA:[0,0,-.12],rA:[0,0,.12],lE:[-.15,0,0],rE:[-.15,0,0]},
    Wave:{lA:[0,0,-.12],rA:[0,0,2.5],lE:[-.15,0,0],rE:[0,0,.6]},
    Hero:{lA:[0,0,-.75],rA:[0,0,.75],lE:[0,0,1.9],rE:[0,0,-1.9],lL:[0,0,-.08],rL:[0,0,.08]},
    Walk:{lA:[0,0,-.08],rA:[0,0,.08],lE:[-.35,0,0],rE:[-.35,0,0]},
    Cheer:{lA:[0,0,-2.7],rA:[0,0,2.7],lE:[0,0,-.3],rE:[0,0,.3],lL:[0,0,-.1],rL:[0,0,.1]},
    Think:{lA:[-.6,0,-.15],rA:[-.25,0,.25],lE:[-1.4,.0,.9],rE:[-2.4,0,0]},
    Point:{lA:[0,0,-.12],rA:[-1.45,0,.1],lE:[-.15,0,0],rE:[-.05,0,0]},
    Shrug:{lA:[0,0,-.4],rA:[0,0,.4],lE:[-1.3,0,-.4],rE:[-1.3,0,.4]},
    Dance:{lA:[0,0,-1.2],rA:[0,0,1.2],lE:[0,0,-1],rE:[0,0,1]}};
  const tmp=new T.Vector3(),tmp2=new T.Vector3();
  function pose(fig,rig,st,t,name){
    const pn=name||st.pose,p=P[pn]||P.Stand,s=Math.sin;
    /* 'Custom': joints are set by the caller (the animator); only small life details run here */
    if(pn!=='Custom'){
    for(const k of ['lA','rA','lE','rE','lL','rL','lK','rK']){const r=p[k]||[0,0,0];rig[k].piv.rotation.set(...r)}
    rig.body.rotation.set(0,0,0);rig.body.position.set(0,0,0);rig.waist.rotation.set(0,0,0);rig.head.rotation.set(0,s(t*.7)*.06,0);
    if(pn==='Wave')rig.rE.piv.rotation.z=.4+s(t*6)*.35;
    if(pn==='Walk'){const a=s(t*3);rig.lA.piv.rotation.x=a*.5;rig.rA.piv.rotation.x=-a*.5;rig.lL.piv.rotation.x=-a*.42;rig.rL.piv.rotation.x=a*.42;rig.lK.piv.rotation.x=Math.max(0,a)*.6;rig.rK.piv.rotation.x=Math.max(0,-a)*.6;rig.body.position.y=Math.abs(s(t*3))*.015}
    if(pn==='Cheer'){rig.body.position.y=Math.abs(s(t*5))*.03;rig.lA.piv.rotation.z=-2.7+s(t*5)*.15;rig.rA.piv.rotation.z=2.7-s(t*5)*.15}
    if(pn==='Dance'){const a=s(t*4);rig.lA.piv.rotation.z=-1.2-a*.6;rig.rA.piv.rotation.z=1.2-a*.6;rig.body.rotation.z=a*.07;rig.body.position.y=Math.abs(s(t*4))*.02;rig.lK.piv.rotation.x=Math.max(0,a)*.35;rig.rK.piv.rotation.x=Math.max(0,-a)*.35;rig.head.rotation.z=-a*.12}
    if(pn==='Think')rig.head.rotation.set(.12,.15,.1);
    if(pn==='Shrug')rig.head.rotation.z=.15;
    }
    rig.ub.scale.y=1+s(t*2)*.004;
    const bl=(t%3.7)<.13?.08:1;for(const e of rig.eyes)e.scale.y=bl;
    if(rig.halo)rig.halo.position.y=.22+s(t*2)*.01;
    if(rig.wings)for(const [g,sd] of rig.wings)g.rotation.y=sd*(-.4+s(t*3)*.18);
    if(rig.balloon){const{ball,str}=rig.balloon;ball.position.x=.5+s(t*1.1)*.03;fig.updateMatrixWorld(true);
      rig.rE.end.getWorldPosition(tmp);fig.worldToLocal(tmp);tmp2.copy(ball.position);tmp2.y-=.19;
      const d=tmp2.clone().sub(tmp);str.position.copy(tmp).add(tmp2).multiplyScalar(.5);str.scale.set(1,d.length(),1);str.quaternion.setFromUnitVectors(UP,d.normalize())}
  }
  return{build,clear,cacheSize,P,lin};
}
/* Small off-screen renderer for portrait thumbnails */
function thumbnailer(T){
  let ren,scene,cam,kit;
  return function(st,w=160,h=200){
    if(!ren){ren=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});ren.outputEncoding=T.sRGBEncoding;ren.setPixelRatio(1);ren.setSize(w,h);
      scene=new T.Scene();scene.add(new T.HemisphereLight(0xf2f2f2,0x6a6a6a,.9));const k=new T.DirectionalLight(0xfff1e0,1.2);k.position.set(2,4,3);scene.add(k);
      cam=new T.PerspectiveCamera(30,w/h,.1,20);kit=create(T)}
    const c=kit.build({...fix(st),pose:'Stand'});scene.add(c.fig);
    const s=c.st.height/175;cam.position.set(.35,1.05*s,4.2*s);cam.lookAt(0,.98*s,0);
    ren.render(scene,cam);const url=ren.domElement.toDataURL('image/png');scene.remove(c.fig);c.dispose();
    if(kit.cacheSize()>200)kit.clear();
    return url;
  };
}
const api={SKIN,HAIRC,EYEC,LIPS,BGS,OPTS,DEF,PRESETS,RANGES,REPO,clone,fix,validate,shareURL,create,thumbnailer};
root.CharacterKit=api;
if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
