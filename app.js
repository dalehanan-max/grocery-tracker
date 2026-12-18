{
const COLORS={dorignacs:'#d62718',zuppardos:'#1f9d55',cansecos:'#7cc242',rouses:'#e8590c',robert:'#14532d',lakeview:'#2b6cb0',wholefoods:'#00674b',freshmarket:'#8a5a2b',breauxmart:'#1d5fbf',costco:'#e31837',sams:'#0067a0',walmart:'#ffc220'};
const per=(v,q)=>(v<1?(Math.round(v*1000)/10)+'¢':'$'+v.toFixed(2))+(q==='ct'?' each':q==='floz'?'/fl oz':'/oz');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const $=id=>document.getElementById(id);
const st={view:'compare',q:'',cat:'All',on:{},sort:'spread',multi:true,dsort:'price'};
let D;
try{const s=JSON.parse(localStorage.getItem('adtracker')||'{}');Object.assign(st,{on:s.on||{},multi:s.multi??true})}catch(e){}
const save=()=>{try{localStorage.setItem('adtracker',JSON.stringify({on:st.on,multi:st.multi}))}catch(e){}};
// All and Meat & Seafood: tenderloin and salmon first, then the other beef cuts, then everything else
const PIN=['Beef tenderloin / filet','Salmon','Standing rib roast / prime rib','Top sirloin / sirloin steak','Short ribs','Brisket','Shoulder / chuck / rump roast','Ground beef / ground round','Smoked salmon','Fish fillets (drum, catfish, grouper, cod, tuna)'];
const slink=(k,label)=>`<a class="sl" href="${esc(D.stores[k].url)}" target="_blank" rel="noopener noreferrer" title="Open ${esc(D.stores[k].name)}'s weekly ad">${esc(label||D.stores[k].name)}</a>`;
const money=v=>v==null?'':(v<1?Math.round(v*100)+'¢':'$'+v.toFixed(2));

fetch('data.json').then(r=>r.json()).then(d=>{D=d;for(const k in D.stores)if(st.on[k]===undefined)st.on[k]=true;init()}).catch(()=>{$('meta').textContent='Could not load the price data. Reload the page to try again.'});

function init(){
 $('nItems').textContent=D.items.length;
 $('note').textContent=D.notice||'';$('note').parentElement.hidden=!D.notice;
 $('stores').innerHTML=Object.entries(D.stores).map(([k,s])=>`<button class="st" data-k="${k}" aria-pressed="${st.on[k]}"><i style="background:${COLORS[k]}"></i><span>${esc(s.name)}</span><em>${esc(s.dates)}</em></button>`).join('');
 $('stores').onclick=e=>{const b=e.target.closest('.st');if(!b)return;const k=b.dataset.k;st.on[k]=!st.on[k];b.setAttribute('aria-pressed',st.on[k]);save();render()};
 const cats=['All','Meat & Seafood',...[...new Set(D.items.map(i=>i.cat))].filter(c=>c!=='Meat & Seafood').sort()];
 $('cats').innerHTML=cats.map(c=>`<button data-c="${esc(c)}" aria-pressed="${c===st.cat}">${esc(c)}</button>`).join('');
 $('cats').onclick=e=>{const b=e.target.closest('button');if(!b)return;st.cat=b.dataset.c;for(const x of $('cats').children)x.setAttribute('aria-pressed',x===b);render()};
 $('q').oninput=e=>{st.q=e.target.value.trim().toLowerCase();render()};
 $('sort').onchange=e=>{if(st.view==='compare')st.sort=e.target.value;else st.dsort=e.target.value;render()};
 $('multi').checked=st.multi;$('multi').onchange=e=>{st.multi=e.target.checked;save();render()};
 $('t-compare').onclick=()=>go('compare');$('t-deals').onclick=()=>go('deals');
 $('foot').innerHTML='Prices transcribed from each store\'s posted weekly ad, last updated '+esc(D.asOf||'')+'. Always check the ad and shelf tag in-store, since limits, sizes and "select varieties" rules apply. Whole Foods shows the regular sale price (Prime members pay less; see each note). Robért and Lakeview Grocery are sister stores with the same ad.'+(D.footnote?' '+esc(D.footnote):'')+'<br><br>Sources: '+Object.values(D.stores).map(s=>`<a href="${esc(s.url)}">${esc(s.name)}</a>`).join(' · ');
 window.addEventListener('hashchange',()=>go(location.hash.slice(1)||'compare',true));
 go(location.hash.slice(1)||'compare',true);
}
function go(v,fromHash){
 st.view=v==='deals'?'deals':'compare';
 if(!fromHash)history.replaceState(null,'','#'+st.view);
 $('t-compare').setAttribute('aria-selected',st.view==='compare');$('t-deals').setAttribute('aria-selected',st.view==='deals');
 $('multiWrap').style.display=st.view==='compare'?'':'none';
 $('sort').innerHTML=st.view==='compare'
  ?'<option value="spread">Biggest price gap</option><option value="stores">Most stores</option><option value="az">A–Z</option>'
  :'<option value="price">Lowest price</option><option value="store">Store</option><option value="az">A–Z</option>';
 $('sort').value=st.view==='compare'?st.sort:st.dsort;
 render();
}
function filtered(){
 const q=st.q;
 return D.items.filter(i=>st.on[i.store]&&(st.cat==='All'||i.cat===st.cat)&&(!q||(i.name+' '+(i.group||'')+' '+i.size+' '+D.stores[i.store].name).toLowerCase().includes(q)));
}
function render(){(st.view==='compare'?renderCompare:renderDeals)()}

function renderCompare(){
 const items=filtered().filter(i=>i.group);
 const groups={};for(const i of items)(groups[i.group]=groups[i.group]||[]).push(i);
 let list=Object.entries(groups).map(([g,arr])=>{
  // Robért and Lakeview share one ad: fold Lakeview into Robért's row
  const both=st.on.robert&&st.on.lakeview;
  arr=arr.filter(i=>!(both&&i.store==='lakeview'));
  const stores=new Set(arr.map(i=>i.store));if(both&&stores.has('robert'))stores.add('lakeview');
  const priced=arr.filter(i=>i.price!=null);
  const units={};for(const i of priced)(units[i.unit]=units[i.unit]||[]).push(i.price);
  let spread=0;for(const u in units){const v=units[u];if(v.length>1)spread=Math.max(spread,(Math.max(...v)-Math.min(...v))/Math.max(...v))}
  return {g,arr,stores,spread,units};
 });
 if(st.multi)list=list.filter(x=>x.stores.size>1);
 list.sort(st.sort==='az'?(a,b)=>a.g.localeCompare(b.g):st.sort==='stores'?(a,b)=>b.stores.size-a.stores.size||b.spread-a.spread:(a,b)=>b.spread-a.spread||b.stores.size-a.stores.size);
 if(st.cat==='Meat & Seafood'||st.cat==='All'){const rank=g=>{const i=PIN.findIndex(p=>p===g);return i<0?999:i};list.sort((a,b)=>rank(a.g)-rank(b.g))}
 $('meta').textContent=`${list.length} item types compared${st.multi?' (on sale at 2+ stores)':''}. Lowest price is marked "Best": per pound for meat and produce, and per ounce or per count when package sizes differ.`;
 if(!list.length){$('view').innerHTML='<div class="empty">No matching items. Try another search, category or store.</div>';return}
 $('view').innerHTML='<div class="grid">'+list.map(card).join('')+'</div>';
}
function card({g,arr,stores}){
 const lab=i=>i.store==='robert'&&st.on.lakeview&&st.on.robert?slink('robert','Robért')+' / '+slink('lakeview','Lakeview'):slink(i.store);
 const sec=(title,rows,isEa)=>{
  if(!rows.length)return'';
  // packages of different sizes: rank by price per oz / fl oz / count when 2+ rows share a measure
  let Q=null;
  if(isEa){const c={};rows.forEach(r=>{if(r.qunit&&r.qty&&r.price!=null)c[r.qunit]=(c[r.qunit]||0)+1});const top=Object.entries(c).sort((a,b)=>b[1]-a[1])[0];if(top&&top[1]>=2)Q=top[0]}
  const val=r=>r.price==null?null:Q?(r.qunit===Q&&r.qty?r.price/r.qty:null):r.price;
  rows.sort((a,b)=>(val(a)??1e9)-(val(b)??1e9)||(a.price??1e9)-(b.price??1e9));
  const vals=rows.map(val).filter(v=>v!=null);const max=Math.max(0,...vals);const min=vals.length?Math.min(...vals):null;
  const multi=new Set(rows.filter(r=>val(r)!=null).map(r=>r.store)).size>1;
  return (title?`<div class="hr">${title}</div>`:'')+rows.map(i=>{
   const v=val(i);const best=multi&&v!=null&&v===min;
   const w=v!=null&&max?Math.round(v/max*100):0;
   const unitTxt=Q&&i.qunit===Q&&i.qty?`<small>${per(i.price/i.qty,Q)}</small>`:i.price!=null&&/for|%/.test(i.deal)?`<small>${money(i.price)}${i.unit==='lb'?'/lb':' each'}</small>`:'';
   return `<div class="row${best?' best':''}"><div class="b" style="width:${w}%"></div><div class="s"><i style="background:${COLORS[i.store]}"></i>${lab(i)}${best?' <span class="pill">Best</span>':''}</div><div class="n">${esc(i.name)}${i.size?' · '+esc(i.size):''}${i.note?' · '+esc(i.note):''}</div><div class="p"><b>${esc(i.deal)}</b>${unitTxt}</div></div>`}).join('');
 };
 const lb=arr.filter(i=>i.unit==='lb'),ea=arr.filter(i=>i.unit==='ea'),other=arr.filter(i=>i.price==null);
 const mixed=lb.length&&ea.length;
 return `<article class="g"><h3>${esc(g)}</h3><div class="sub">${stores.size} store${stores.size>1?'s':''}</div>${sec(mixed?'Priced per pound':'',lb)}${sec(mixed?'Priced per item / package':'',ea,true)}${sec(other.length&&(lb.length||ea.length)?'Percent-off and member deals':'',other)}</article>`;
}

function renderDeals(){
 let items=filtered();
 const s=st.dsort;
 items.sort(s==='az'?(a,b)=>a.name.localeCompare(b.name):s==='store'?(a,b)=>a.store.localeCompare(b.store)||a.name.localeCompare(b.name):(a,b)=>(a.price??1e9)-(b.price??1e9));
 $('meta').textContent=`${items.length} deals shown. "Each" price splits multi-buy deals like 2 for $5.`;
 if(!items.length){$('view').innerHTML='<div class="empty">No matching deals. Try another search, category or store.</div>';return}
 $('view').innerHTML='<div class="scroll"><table class="stack"><thead><tr><th>Item</th><th>Store</th><th>Sale price</th><th>Each / lb</th><th>Category</th></tr></thead><tbody>'+items.map(i=>`<tr><td>${esc(i.name)}${i.size||i.note?`<small>${esc([i.size,i.note].filter(Boolean).join(' · '))}</small>`:''}</td><td><span class="dot" style="background:${COLORS[i.store]}"></span>${slink(i.store)}</td><td class="pr">${esc(i.deal)}</td><td>${i.price!=null?money(i.price)+(i.unit==='lb'?'/lb':''):'–'}</td><td>${esc(i.cat)}</td></tr>`).join('')+'</tbody></table></div>';
}
}
new MutationObserver(()=>{for(const c of document.querySelectorAll('.stack td:not([data-l])')){let i=0,p=c;while(p=p.previousElementSibling)i+=p.colSpan;c.dataset.l=c.closest('table').rows[0].cells[i]?.textContent||''}}).observe(document,{childList:true,subtree:true})
