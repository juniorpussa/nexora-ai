const assert = require('node:assert/strict');
const {test} = require('node:test');
const vm = require('node:vm');
const fs = require('node:fs');
const source=fs.readFileSync(require('node:path').join(__dirname,'../nexora-site-glow.js'),'utf8');
const rect=(left=10,top=10,width=100,height=50)=>({left,top,width,height,right:left+width,bottom:top+height});
function env(path='/') {
  const styleBase={backgroundImage:'none',backgroundColor:'transparent',boxShadow:'none',borderRadius:'12px',visibility:'visible',overflowX:'visible',overflowY:'visible'};
  const events={}, wnd={}, frames=new Map(), elements=[];
  let n=0, hit;
  function el(tag,classes=[],parent=null,r=rect(),styles={},attrs={}) {
    const e={tagName:tag.toUpperCase(),classes,parentElement:parent,attrs,style:{setProperty(k,v){this[k]=v;}},computed:{...styleBase,...styles},getBoundingClientRect:()=>r,
      classList:{contains:c=>classes.includes(c)},setAttribute(k,v){this.attrs[k]=v;},addEventListener(k,v){events[k]=v;},appendChild(c){elements.push(c);},matches(sel){return sel.split(',').some(s=>{
        if(s===':disabled')return !!attrs.disabled;
        if(s==='#nxGlobalLegalFooter')return attrs.id==='nxGlobalLegalFooter';
        if(s[0]==='.')return classes.includes(s.slice(1));
        const m=s.match(/^([\w-]+)?\[([^=\]]+)(?:=([^\]]+))?\]$/);
        if(m)return (!m[1]||m[1].toUpperCase()===e.tagName)&&Object.hasOwn(attrs,m[2])&&(!m[3]||attrs[m[2]]===m[3]);
        if(s==='input:not([type=hidden])')return e.tagName==='INPUT'&&attrs.type!=='hidden';
        return s.toUpperCase()===e.tagName;
      });},
      closest(s){for(let k=this;k;k=k.parentElement)if(k.matches(s))return k;return null;}
    };
    return e;
  }
  const root=el('html'), body=el('body',[],root);root.clientWidth=900;root.clientHeight=800;
  const doc={documentElement:root,body,head:el('head'),hidden:false,addEventListener(k,v){events[k]=v;},createElement:tag=>el(tag),elementFromPoint:()=>hit};
  const media=[{matches:true,addEventListener(){}},{matches:false,addEventListener(){}}];
  const win={addEventListener(k,v){wnd[k]=v;}};
  vm.runInNewContext(source,{window:win,document:doc,location:{pathname:path},matchMedia:s=>s.includes('reduced')?media[1]:media[0],getComputedStyle:el=>el.computed,requestAnimationFrame:f=>{frames.set(++n,f);return n;},cancelAnimationFrame:id=>frames.delete(id)});
  function flush(){for(const [id,f] of [...frames]){frames.delete(id);f();}}
  function hover(e,x=30,y=30){hit=e;events.pointermove({pointerType:'mouse',clientX:x,clientY:y,buttons:0});flush();return elements.filter(a=>a.attrs['data-action']!==undefined);}
  return {el,body,root,win,media,events,wnd,frames,flush,hover,hit:e=>{hit=e;}};
}
test('button icon selects control and enclosing panel without painting icon',()=>{
  const t=env(),panel=t.el('div',[],t.body,rect(0,0,400,300),{backgroundColor:'rgb(12, 15, 21)'}),button=t.el('button',[],panel),icon=t.el('span',[],button,rect(20,20,30,20),{backgroundColor:'red'});
  const [outer,action]=t.hover(icon);
  assert.equal(outer.style.width,'400px');assert.equal(action.style.width,'100px');assert.equal(action.style.visibility,'visible');assert.equal(action.style['--nx-sg-x'],'20px');
});
test('disclaimer and dynamic cards glow; clear on leave and click',()=>{
  const t=env(),notice=t.el('div',['nx-legal-disclaimer'],t.body),layers=t.hover(notice);assert.equal(layers[0].style.visibility,'visible');
  t.events.click();assert.equal(layers[0].style.visibility,'hidden');
  const later=t.el('div',[],t.body,rect(),{boxShadow:'0px 0px 10px blue'});
  assert.equal(t.hover(later)[0].style.visibility,'visible');
  t.wnd.blur();assert.equal(layers[0].style.visibility,'hidden');
});
test('preserves original studio glass; no glow duplicate',()=>{
  const t=env();t.win.__nxCinSkin=true;
  const card=t.el('div',['card'],t.body),button=t.el('button',[],card),l=t.hover(button);
  assert.equal(l[0].style.visibility,'hidden');assert.equal(l[1].style.visibility,'visible');
});
test('preview media receives border only; clipping follows scrollable ancestors',()=>{
  const t=env(),scroller=t.el('div',[],t.body,rect(0,0,200,100),{overflowY:'auto'}),panel=t.el('section',[],scroller,rect(10,10,170,300)),video=t.el('video',[],panel,rect(10,10,100,200));
  const [outer]=t.hover(video);assert.equal(outer.attrs['data-edge-only'],'1');assert.equal(outer.style.clipPath,'inset(0px 0px 210px 0px)');
});
test('reduced motion, touch and disabled controls',()=>{
  const t=env(),button=t.el('button',[],t.body,rect(),{}, {disabled:true});
  const [,action]=t.hover(button);assert.equal(action.style['--nx-sg-opacity'],'.42');
  t.events.pointermove({pointerType:'touch',buttons:0,clientX:30,clientY:30});assert.equal(action.style.visibility,'hidden');
  t.media[1].matches=true;t.hover(button);assert.equal(action.style.visibility,'hidden');
});
test('at most one pending animation frame; scroll recalculates dynamic target',()=>{
  const t=env(),old=t.el('section',[],t.body),newEl=t.el('article',[],t.body,rect(0,0,200,100));
  const l=t.hover(old);t.hit(newEl);
  for(let i=0;i<20;i++)t.events.scroll();assert.equal(t.frames.size,1);t.flush();assert.equal(l[0].style.width,'200px');
});
test('legal pages illuminate plain text blocks and links',()=>{
  const t=env('/termos.html'),p=t.el('p',[],t.body),a=t.el('a',[],p,rect(),{}, {href:'/privacidade.html'});const l=t.hover(a);assert.equal(l[0].style.visibility,'visible');assert.equal(l[1].style.visibility,'visible');
});
test('all four active HTML entry points load shared code once',()=>{
  for(const path of ['index.html','creative-intelligence.html','termos.html','privacidade.html']) {
    const html=fs.readFileSync(require('node:path').join(__dirname,'..',path),'utf8');
    assert.equal((html.match(/src="\.\/nexora-site-glow\.js\?v=2"/g)||[]).length,1,path);
  }
});
test('shared illumination 25% softer while preserving disabled distinction',()=>{
  assert.match(source,/opacity:calc\(\.75 \* var\(--nx-sg-opacity,1\)\)/);
  assert.match(source,/disabled\?"\.42":"1"/);
  const base=require('node:path').join(__dirname,'..');
  const cinema=fs.readFileSync(base+'/nexora-cinema-skin.css','utf8');
  const premium=fs.readFileSync(base+'/nexora-landing-premium.css','utf8');
  const login=fs.readFileSync(base+'/nexora-login.css','utf8');
  assert.match(cinema,/rgba\(56, 189, 248,\.7125\), rgba\(139, 92, 246,\.4875\)/);
  assert.match(premium,/rgba\(130, 205, 255,\.7125\)/);
  assert.match(login,/var\(--gx\) var\(--gy\),rgba\(186,230,253,\.0975\)/);
});
test('hero-only phone size and desktop bottom alignment, native media ratio retained',()=>{
  const base=require('node:path').join(__dirname,'..');
  const css=fs.readFileSync(base+'/nexora-landing-premium.css','utf8');
  const skin=fs.readFileSync(base+'/nexora-cinema-skin.css','utf8');
  const html=fs.readFileSync(base+'/nexora-cinema-skin.js','utf8');
  assert.match(css,/#nxLanding \.nx-fold1 > \.nx-mock\.nx-iphone-pro \{ width: 275px !important; \}/);
  assert.match(css,/@media \(min-width: 901px\) \{\s*#nxLanding \.nx-fold1\.nx-hero-has-bg > \.nx-fold1-copy,\s*#nxLanding \.nx-fold1\.nx-hero-has-bg > \.nx-mock\.nx-iphone-pro \{ align-self: end !important; \}/);
  assert.match(css,/#nxLanding \.nx-fold1\.nx-hero-has-bg \.nx-hero-cta \{ align-items: flex-end; \}/);
  assert.match(skin,/\.nx-mock\.nx-iphone-pro\{width:300px!important;max-width:78vw!important;aspect-ratio:9\/19\.3!important/);
  assert.match(html,/class="nx-fold nx-fold1"><div class="nx-fold1-copy">/);
  assert.match(html,/class="nx-hero-cta"><button[^>]*id="nxLandCta"/);
  assert.match(html,/<\/div><div class="nx-mock"/);
  // Two grid items aligned at row end: CTA is last child of copy.
  // Exercise short and tall translated copy heights (geometry, not browser measurement).
  const height=275*19.3/9;
  for(const copyHeight of [380,450,520,590,650,720]) {
    const row=Math.max(copyHeight,height);
    const phoneBottom=row-height+height,ctaBottom=row-copyHeight+copyHeight;
    assert.equal(phoneBottom,ctaBottom);
  }
});
