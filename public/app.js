import {report} from './spending.js'
const $=s=>document.querySelector(s),app=$('#app')
const [geo,maps,icons,news,wards,photos,locals,market]=await Promise.all(['geo','maps','icons','news','wards','photos','locals','market'].map(async name=>{
 const r=await fetch(name+(name=='photos'?'.txt':'.json')+'?v=4')
 return name=='photos'?(await r.text()).trim().split('\n'):r.json()
})).catch(()=>{app.textContent='पाना लोड हुन सकेन। कृपया फेरि खोल्नुहोस्।';throw Error('Data unavailable')})
Object.assign(maps,locals)
const {m,d,p}=geo
const byId=Object.fromEntries([...m,...d,...p].map(a=>[a.id,a]))
const keyed=new Map(m.map(a=>[a.feed||a.slug,a]))
const bySlug=s=>keyed.get(s)||m.find(a=>a.slug===s)
const pk=bySlug('pokhara')
let en=localStorage.lang==='en',saved=JSON.parse(localStorage.palikas||'[]')
const t=(ne,eng)=>en?eng:ne, name=a=>t(a.nameNe,a.nameEn), n=x=>en?String(x):String(x).replace(/\d/g,v=>'०१२३४५६७८९'[v])
const icon=k=>icons[k].replace('<svg','<svg aria-hidden="true"')
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const out=(url,label)=>`<a class="link" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)} ${icon('external-link')}</a>`
const go=(page,label,cls='link',i='arrow-right')=>`<a class="${cls}" href="#${page}">${label} ${i?icon(i):''}</a>`
const count=(a,id)=>a.filter(x=>x.id.startsWith(id)).length
const point=(a)=>name(a).split(' ')[0]
const title=(h,url,more)=>`<div class="sectiontop"><h2>${h}</h2>${url?go(url,more):''}</div>`
const allTitle=()=>t('सबै हेर्नुहोस्','View all')
const selected=a=>a?'selected':''
const navs=()=>[['home',t('गृहपृष्ठ','Home')],['list',t('पालिका सूची','Directory')],['budget',t('बजेट र खर्च','Budget')],['news',t('सूचना','Notices')],['compare',t('तुलना','Compare')],['market',t('कृषि','Farming')]]
const themeKey='palika-theme'
const colorPref=matchMedia('(prefers-color-scheme: dark)')
function setMode(mode){
 document.documentElement.dataset.theme=mode
 const dark=mode==='dark'
 document.querySelector('meta[name="theme-color"]').content=dark?'#091325':'#ffffff'
 if(!$('#mode'))return
 const label=dark?t('उज्यालो मोड','Light mode'):t('अँध्यारो मोड','Dark mode')
 $('#mode').setAttribute('aria-label',label)
 $('#mode').title=label
 $('#mode').innerHTML=icon(dark?'sun':'moon')
}
colorPref.onchange=()=>{if(!localStorage.getItem(themeKey))setMode(colorPref.matches?'dark':'light')}
const header=k=>`<header><div class="wrap">
<a href="#home" class="brand"><img src="mark.svg" alt=""><div>${t('पालिका','Palika')} <span>${t('खोज','Khoj')}</span></div></a>
<nav class="nav" id="primaryNav">${navs().map(([id,label])=>go(id,label,(k==='local'?'list':k)===id?'active':'','')).join('')}</nav>
<div class="actions"><button id="lang" class="control" title="${t('English','नेपाली')}" aria-label="Switch language">${icon('globe')}${t('EN','ने')}</button>
<button id="mode" class="control" aria-label="Theme"></button>
<a class="pill" href="#saved" aria-label="${t('मेरो पालिका','Saved')}">${icon('bookmark')}<span>${t('मेरो पालिका','Saved')}</span></a>
<button id="menu" class="control" aria-controls="primaryNav" aria-label="Menu" aria-expanded="false">${icon('menu')}</button></div></div></header>`
function atlas(prov){
 const positions=[[1535,733],[1258,841],[1195,651],[941,451],[718,564],[624,300],[385,303]]
 const vb=prov?maps[prov][1]:[237,58,1485,858]
 const pad=prov?6:24
 const view=[vb[0]-pad,vb[1]-pad,vb[2]+2*pad,vb[3]+2*pad]
 const district=prov?.includes('.')
 const units=district?m.filter(a=>a.districtId==prov):prov?d.filter(a=>a.provinceId===prov):p
 const paths=units.map(a=>maps[a.id][0]).join('')
 return `<svg class="atlas" viewBox="${view.join(' ')}" aria-label="${t('नेपालको नक्सा','Map of Nepal')}">
 <defs><clipPath id="cut"><path d="${paths}"/></clipPath></defs>
 <path class="mapbase" transform="translate(0,${prov?vb[2]*.005:10})" d="${paths}"/>
 ${units.map((a,i)=>{
 let [x,y]=positions[i]||[0,0]
 return `<a class="maplink tone${i%7}" href="#${district?'local':'list'}/${a.id}" data-place="${a.id}" aria-label="${name(a)}"><title>${name(a)}</title><path class="zone" style="stroke-width:${district?.55:prov?1.5:4}" d="${maps[a.id][0]}"/>
 ${prov?'':`<text x="${x}" y="${y}" text-anchor="middle">${name(a)}</text>`}</a>`
 }).join('')}
 ${prov?'':`<path class="districtLine" d="${d.map(a=>maps[a.id][0]).join('')}"/>`}</svg>`
}
const panelNews=mode=>noticeList(feed().filter(v=>mode==='all'||v.cat===Number(mode)).slice(0,4))
function home(){
 const stats=[['map',7,'प्रदेश','Provinces','provinces'],['layers',77,'जिल्ला','Districts','districts'],['building-2',293,'नगरपालिका','Municipalities','list/all/urban'],['house',460,'गाउँपालिका','Rural areas','list/all/rural'],['grid-2x2',6743,'वडा','Wards','list']]
 return `<div class="hero"><div class="intro">
 <h1>${t('मेरो पालिका,','My palika,')} <span>${t('मेरो जानकारी।','my updates.')}</span></h1>
 <p>${t('नेपालका ७५३ वटै पालिकाको बजेट, जनप्रतिनिधि र सूचना एकै ठाउँमा।','Find budgets, leaders and notices for all 753 local governments in Nepal.')}</p>
 <div class="searchbox"><form class="search">${icon('search')}<input id="q" autocomplete="off" aria-label="Search" placeholder="${t('पालिका वा जिल्लाको नाम खोज्नुहोस्','Search for a municipality or district')}"><button aria-label="Search"><span>${t('खोज्नुहोस्','Search')}</span>${icon('arrow-right')}</button></form><div class="suggest" hidden></div></div>
 <div class="quick"><span>${icon('trend')}${t('लोकप्रिय खोज','Popular')}</span>${['kathmandu','pokhara','lalitpur','bharatpur'].map(k=>go('local/'+bySlug(k).id,point(bySlug(k)),'','')).join('')}</div>
 </div></div>
 <div class="stats">${stats.map(([i,num,ne,eng,h],j)=>`<a href="#${h}" class="swatch${j}"><i>${icon(i)}</i><div><strong>${number(num)}</strong><small>${t(ne,eng)}</small></div></a>`).join('')}</div>
 <div class="spotlight">
 <section class="panel mapwrap"><div class="sectiontop"><h2>${icon('map')}${t('प्रदेशबाट खोज्नुहोस्','Explore by province')}</h2>${go('map',icon('expand'),'mapbtn','')}</div>
 <div class="mapstage">${atlas()}</div><div class="mapHelp">${icon('map-pin')}<span></span></div></section>
 <section class="panel bulletin"><div class="sectiontop"><h2>${icon('megaphone')}${t('पछिल्ला सूचना','Latest notices')}</h2>${go('news',allTitle())}</div>
 <div class="newsFilter">${[['all',t('सबै','All')],[1,cats()[1]],[0,cats()[0]],[2,cats()[2]],[3,cats()[3]]].map(([i,l])=>`<button data-feed="${i}" aria-pressed="${i==='all'}">${l}</button>`).join('')}</div>
 <div id="recent">${panelNews('all')}</div></section>
 </div>
 <section class="explore"><div class="sectiontop"><h2>${t('एकै नजरमा','Quick access')}</h2>${go('data',t('देशभरको तथ्याङ्क','Explore national data'))}</div>${shortcuts()}</section>
 ${provinces()}`
}

function provinces(){
 return `<section id="provinces">${title(t('प्रदेशअनुसार खोज्नुहोस्','Explore by province'),'list',t('सबै पालिका','All municipalities'))}
 <div class="cards">${p.map(a=>`<a class="photo" href="#list/${a.id}"><img loading="lazy" src="${a.number}.webp" alt=""><span class="circle">${icon('arrow-up-right')}</span><b>${name(a)} ${t('प्रदेश','')}</b><small>${n(count(d,a.id))} ${t('जिल्ला','districts')}　·　${n(count(m,a.id))} ${t('पालिका','local units')}</small></a>`).join('')}
 <a class="photo last" href="#districts"><span class="circle">${icon('arrow-up-right')}</span>${icon('layers')}<b>${t('सबै जिल्ला','All districts')}</b><small>${t('७७ जिल्लाको सूची','Browse 77 districts')}</small></a></div></section>`
}
const norm=s=>s.normalize().toLowerCase().replace(/[ँं\s-]/g,'').replaceAll('काठमाण्डौ','काठमाडौ').replaceAll('काठमान्डौ','काठमाडौ')
function matches(rows,q){
 let term=norm(q)
 const rank=a=>[a.nameEn,a.nameNe,a.slug,...a.aliases||[],...(a.slug=='kathmandu'?['काठमाडौं','काठमाण्डौ','ktm']:[])].reduce((r,s)=>Math.min(r,norm(s).indexOf(term)<0?100:norm(s).indexOf(term)),100)
 return rows.map(a=>[a,rank(a)]).filter(([,v])=>v<100).sort((a,b)=>a[1]-b[1]).map(([a])=>a)
}
function item(a){
 let local=!!a.districtId
 return `<a class="item" href="#${local?'local':'list'}/${a.id}"><div class="line">${icon(local?'map-pin':'layers')}<div>${name(a)}<small>${local?name(byId[a.districtId])+' · '+name(byId[a.id.slice(0,2)])+' · '+n(a.wards)+t(' वडा',' wards'):t('जिल्ला','District')+' · '+n(count(m,a.id))+' '+t('पालिका','local units')}</small></div></div>${icon('chevron-right')}</a>`
}
const empty=(msg=t('विवरण भेटिएन','No records found'))=>`<div class="empty">${msg}</div>`
function search(){
 const q=$('#q'),box=$('.suggest')
 function show(){
  let found=matches([...m,...d],q.value).slice(0,6)
  box.innerHTML=found.map(item).join('')||empty()
  box.hidden=!q.value.trim()
 }
 q.oninput=q.onfocus=q.onclick=show
 q.onkeydown=e=>{if(e.key=='Escape')box.hidden=true;if(e.key=='ArrowDown'){e.preventDefault();show();box.querySelector('a')?.focus()}}
 $('.search').onsubmit=e=>{e.preventDefault();if(!q.value.trim())location.hash='list';else box.querySelector('a')?.click()}
 box.onkeydown=e=>{
  const links=[...box.querySelectorAll('a')],idx=links.indexOf(e.target)
  if(['Escape','ArrowDown','ArrowUp'].includes(e.key))e.preventDefault()
  if(e.key==='Escape'){q.focus();box.hidden=true}
  if(e.key==='ArrowDown')links[idx+1]?.focus()
  if(e.key==='ArrowUp')(links[idx-1]||q).focus()
 }
 $('.searchbox').onfocusout=e=>{if(!e.currentTarget.contains(e.relatedTarget))box.hidden=true}
 document.onclick=e=>{if(!e.target.closest('.searchbox'))box.hidden=true}
}
function directory(id='all',type='all'){
 let district=id.includes('.')?id:'',state=id=='all'?'':id.slice(0,2)
 const opt=(list,value,label)=>`<option value="">${label}</option>`+list.map(a=>`<option value="${a.id}" ${selected(a.id==value)}>${name(a)}</option>`).join('')
 return `<div class="filters">
 <label class="field">${icon('search')}<input type="search" id="filter" aria-label="Search" placeholder="${t('पालिका खोज्नुहोस्','Search local units')}"></label>
 <select id="state" aria-label="Province">${opt(p,state,t('सबै प्रदेश','All provinces'))}</select>
 <select id="district" aria-label="District">${opt(d.filter(a=>!state||a.provinceId==state),district,t('सबै जिल्ला','All districts'))}</select>
 <select id="type" aria-label="Type"><option value="all">${t('सबै प्रकार','All types')}</option><option value="urban" ${selected(type=='urban')}>${t('नगरपालिका','Urban')}</option><option value="rural" ${selected(type=='rural')}>${t('गाउँपालिका','Rural')}</option></select></div>
 <div id="results"></div>`
}
function bindList(id='all',type='all'){
 let page=0
 const route=next=>location.hash='list/'+(next||'all')+'/'+$('#type').value
 $('#state').onchange=e=>route(e.target.value)
 $('#district').onchange=e=>route(e.target.value||$('#state').value)
 $('#type').onchange=()=>route(id)
 const update=()=>{
  const data=matches(m.filter(a=>(id=='all'||a.id.startsWith(id))&&(type=='all'||(a.type=='rural-municipality')==(type=='rural'))),$('#filter').value)
  $('#results').innerHTML=`<p class="meta">${n(data.length)} ${t('स्थानीय तह','local governments')}</p><div class="grid">${data.slice(page*18,page*18+18).map(item).join('')||empty()}</div>`+(data.length>18?`<div class="pagination"><button class="circle" aria-label="Previous" ${page?'':'disabled'}>${icon('chevron-left')}</button>${n(page+1)} / ${n(Math.ceil(data.length/18))}<button aria-label="Next" class="circle" ${page*18+18>=data.length?'disabled':''}>${icon('chevron-right')}</button></div>`:'')
  document.querySelectorAll('.pagination button').forEach((b,i)=>b.onclick=()=>{page+=i?1:-1;update();$('.filters').scrollIntoView()})
 }
 $('#filter').oninput=()=>{page=0;update()};update()
}
const cats=()=>[t('कृषि','Farming'),t('रोजगारी','Jobs'),t('ठेक्का','Tenders'),t('बजेट','Budget'),t('अन्य','Other')]
const ci=['sprout','briefcase-business','file-text','wallet','megaphone']
let cachedFeed
function feed(){
 if(cachedFeed)return cachedFeed
 const key=v=>{
  if(!v.date)return 0
  const [day,month,year]=v.date.replace('वैशाख','बैशाख').replace('श्रावण','साउन').replace('भाद्र','भदौ').replace('आश्विन','असोज').replace('कार्तिक','कात्तिक').replace('पौष','पुष').replace('पुस','पुष').replace('चैत्र','चैत').replace(',','').replace(/[०-९]/g,d=>'०१२३४५६७८९'.indexOf(d)).split(' ')
  const index='बैशाख जेठ असार साउन भदौ असोज कात्तिक मंसिर पुष माघ फागुन चैत'.split(' ').indexOf(month)
  return index>=0&&day>0&&day<=32?year*10000+(index+1)*100+Number(day):0
 }
 const lists=Object.entries(news).map(([s,v])=>v.items.map(([label,url,cat,date])=>{
  const order=key({date})
  if(date&&!order){label+=date;date=''}
  return {s,label,url,cat,date,order}
 }))
 return cachedFeed=Array.from({length:Math.max(...lists.map(l=>l.length))},(_,i)=>lists.map(l=>l[i]).filter(Boolean)).flat().sort((a,b)=>b.order-a.order)
}
function noticeList(rows){
 return rows.length?`<div class="panel notices">${rows.map(a=>`<a class="item" title="${esc(a.label)}" target="_blank" rel="noopener noreferrer" href="${esc(a.url)}"><div class="line"><i class="circle swatch${[2,0,1,3,4][a.cat]}">${icon(ci[a.cat])}</i><div><small>${name(bySlug(a.s))} · ${cats()[a.cat]}${a.date?'　·　'+esc(a.date):''}</small><span class="noticeTitle">${esc(a.label)}</span></div></div>${icon('arrow-up-right')}</a>`).join('')}</div>`:empty(t('यहाँ अहिले कुनै सूचना भेटिएन।','No notices found here.'))
}
const tabs=(arr,active)=>`<div class="tabs">${arr.map(([url,label],i)=>go(url,label,i==active?'on':'','')).join('')}</div>`
function notices(c='all',s='all'){
 if(!Object.hasOwn(news,s))s='all'
 
 return `<p class="meta">${t(n(Object.keys(news).length)+' पालिकाका वेबसाइटबाट लिएका सूचना। म्याद र खुला पद मूल सूचनामा हेर्नुहोस्।','From '+Object.keys(news).length+' local websites. Check dates and open posts in the original notice.')}</p>
 <div class="sectiontop">${tabs([t('सबै','All'),...cats()].map((a,i)=>['news/'+(i?i-1:'all')+'/'+s,a]),c=='all'?0:+c+1)}
 <select id="feedplace" aria-label="Municipality"><option value="all">${t('सबै पालिका','All local units')}</option>${Object.keys(news).sort((a,b)=>name(bySlug(a)).localeCompare(name(bySlug(b)))).map(k=>`<option value="${k}" ${selected(s===k)}>${name(bySlug(k))} · ${name(byId[bySlug(k).districtId])}</option>`).join('')}</select></div>
 <label class="field">${icon('search')}<input id="newsSearch" type="search" aria-label="Find a notice" placeholder="${t('सूचना खोज्नुहोस्','Search notices')}"></label><div id="notices"></div>`
}
const money=v=>t('रु ','Rs ')+n(v.toLocaleString('en-IN'))
const pdf='https://lgwebprimarycdn.gov.np/media/pdf_upload/Red%20Book%202083-PMC_kv64ir1.pdf'
function finances(tab,arg){
 const a=bySlug(report.slug),alt=tab=='spending'
 const past=tab==='history'&&places[arg]?.audit
 const picker=`<div class="row findData"><label class="pick">${t('पालिका र आर्थिक वर्ष','Municipality and year')}<select id="finance"><optgroup label="${t('२०८३/८४','2083/84 BS')}"><option value="budget">${name(pk)}</option><option value="budget/spending" ${selected(alt)}>${name(a)}</option></optgroup>
 <optgroup label="${fy()}">${placeOptions(m.filter(x=>places[x.id].audit),past&&arg,'budget/history/')}</optgroup></select></label>${go('data',icon('chart-pie')+t('देशभरको विवरण','Explore all data'),'pill')}</div>`
 if(past)return picker+title(name(byId[arg]),'local/'+arg,t('पालिकाको पाना','View profile'))+accounts(byId[arg])
 if(!alt)return picker+budget(tab)+go('news/3',t('अरू पालिकाका बजेट र खर्चका कागजात','More budget and spending documents'))
 const bar=([ne,eng,v,c])=>{
  const rate=n((100*c/v).toFixed(2))
  return `<div class="bar"><div class="row"><b>${t(ne,eng)}</b><span>${money(c)} / ${money(v)} · ${rate}%</span></div><div><i style="width:${100*c/v}%"></i></div></div>`
 }
 return picker+`<div class="sectiontop"><div><h2>${name(a)}</h2><p class="meta">${t('पहिलो तीन महिना · २०८३/०४/०१ देखि २०८३/०७/०१','First quarter · 2083/04/01 to 2083/07/01 BS')}</p></div>${out(report.url,t('मूल रिपोर्ट','Original report'))}</div>
 <div class="panel finance"><div class="summary"><div class="donut" style="background:conic-gradient(var(--accent) 16.67%,var(--secondary) 0)"><b>${n('16.67')}%</b><small>${t('खर्च','Spent')}</small></div><div><span>${t('जम्मा खर्च','Total spending')}</span><h2 class="highlight">${money(report.spend)}</h2><p>${t('वर्षको बजेट','Annual budget')} · ${money(report.total)}</p></div></div>
 <div class="note"><div><b>${t('जम्मा आम्दानी','Total receipts')}</b><h3 class="highlight">${money(report.income)}</h3><p>${t('बैंकको पुरानो मौज्दात पनि जोडिएको छ।','Includes the opening bank balance.')}</p></div></div></div>
 <div class="panel farm"><h3>${t('कति खर्च भयो?','How much was spent?')}</h3><p class="meta">${t('खर्च / वर्षको बजेट · खर्च भएको प्रतिशत','Spending / Annual budget · Share spent')}</p>
 ${report.rows.slice(0,2).map(bar).join('')}<hr><h3>${t('केही शीर्षकको विवरण','Selected items')}</h3>${report.rows.slice(2).map(bar).join('')}<p class="meta">${t('स्रोत · पालिकाको आय र खर्च विवरण, पृष्ठ १ र २','Source · Local income and spending statement, pages 1 and 2')}</p></div>`
}
function budget(tab='sector'){
 const labels=[['सामाजिक विकास','Social services',2695697544],['पूर्वाधार','Infrastructure',2665358502],['कार्यालय र प्रशासन','Office and staff',1202956350],['आर्थिक विकास','Economic growth',409383500],['सुशासन र अन्य','Governance and other',179104104]]
 const sources=[['आन्तरिक स्रोत','Local funds',3874964000],['नेपाल सरकार','Federal government',3186000000],['प्रदेश सरकार','Province',91536000]]
 const total=7152500000
 const w=tab==='ward'
 return `<div class="sectiontop"><div><h2>${name(pk)}</h2><p class="meta">${t('आर्थिक वर्ष २०८३/८४','Fiscal year 2083/84 BS')}</p></div>${out(pdf,t('बजेट पुस्तिका (PDF)','Budget book (PDF)'))}</div>
 <div class="panel finance"><div class="summary"><div class="donut"><b>${n(53)}%</b><small>${t('चालु','Operating')}</small></div><div><span>${t('कुल बजेट','Total budget')}</span><h2 class="highlight">${money(total)}</h2><div class="legend"><span>${t('चालु','Operating')} · ${n(53)}%</span> ${money(3780490450)}</div><div class="legend capital"><span>${t('पुँजीगत','Capital')} · ${n(47)}%</span> ${money(3372009550)}</div></div></div>
 <div class="note">${icon('info')}<div><b>${t('कति खर्च भयो?','How much was spent?')}</b><p>${t('खर्चको पुष्टि भएको विवरण आउन बाँकी छ। यहाँ छुट्याएको बजेट मात्र देखाइएको छ।','Spending is not yet verified. These figures show the budget only.')}</p></div></div></div>
 ${tabs([['budget',t('कुन काममा कति?','By sector')],['budget/source',t('पैसा कहाँबाट?','Funding sources')],['budget/ward',t('वडा कार्यालय','Ward offices')]],w?2:tab=='source'?1:0)}
 <div class="panel">${w?`<div class="sectiontop"><h3>${t('वडा कार्यालयको बजेट','Ward office budgets')}</h3><button class="link" id="download">${icon('download')} CSV</button></div>
 <p class="meta">${t('वडा ८ को जम्मा रकम चालु र पुँजीगतको जोडभन्दा रु १,००० बढी छ। पुस्तिकाकै रकम देखाइएको छ।','The printed total for ward 8 is Rs 1,000 above the sum of its two columns. All values follow the source.')}</p><div class="tablewrap" tabindex="0" role="region" aria-label="${t('वडा बजेट','Ward budgets')}"><table><thead><tr>${[t('वडा','Ward'),t('चालु','Operating'),t('पुँजीगत','Capital'),t('जम्मा','Total')].map(x=>'<th>'+x+'</th>').join('')}</tr></thead><tbody>${wards.map((row,i)=>'<tr><td>'+n(i+1)+'</td>'+row.map(x=>'<td>'+money(x)+'</td>').join('')+'</tr>').join('')}</tbody></table></div>`:
 (tab=='source'?sources:labels).map(([ne,eng,v])=>`<div class="bar"><div class="row"><b>${t(ne,eng)}</b><span>${money(v)} · ${n((v/total*100).toFixed(1))}%</span></div><div><i style="width:${v/total*100}%"></i></div></div>`).join('')}
 <div class="meta">${t('स्रोत · पोखरा महानगरपालिका, पृष्ठ','Source · Pokhara, page')} ${n(w?'7–9':tab=='source'?'5':'194–195')}</div></div>
 <div class="panel farm"><h3 class="line">${icon('sprout')}${t('कृषिका लागि कति?','What about farming?')}</h3><p>${t('आर्थिक विकासभित्र कृषिमा','The economic growth budget includes')} <b class="highlight">${money(55154000)}</b> ${t('र पशुपन्छीमा','for crops and')} <b class="highlight">${money(18865000)}</b> ${t('छुट्याइएको छ।','for livestock.')}</p>${go('news/0',t('सबै कृषि सूचना','All farming notices'))}</div>`
}
function placeOptions(rows,id,prefix=''){
 return [...rows].sort((a,b)=>name(a).localeCompare(name(b),t('ne','en'))).map(x=>`<option value="${prefix+x.id}" ${selected(id===x.id)}>${name(x)} · ${name(byId[x.districtId])}</option>`).join('')
}
const censusURL='https://censusresults.nsonepal.gov.np/downloads/ward?type=data'
const electionsURL='https://result.election.gov.np/LocalElectionResult2079.aspx'
const oagURL='https://github.com/swapnil-up/kagaj/tree/main/datasets/oag-audit'
const number=x=>n(x.toLocaleString('en-IN'))
const metric=(key,v)=>`<div><small>${key}</small><strong>${v}</strong></div>`
const fy=()=>t('आ.व. २०८१/८२','FY 2081/82 BS')
const labelsNe={
 'Economic development':'आर्थिक विकास','Social development':'सामाजिक विकास',
 'Infrastructure development':'पूर्वाधार विकास','Office operation and administration':'कार्यालय सञ्चालन र प्रशासन',
 'Governance and cross-cutting sectors':'सुशासन र अन्य सम्बन्धित क्षेत्र',
 'Institutional development, service delivery and governance':'संस्थागत विकास, सेवा र सुशासन',
 'Other office operation and administration':'अन्य कार्यालय सञ्चालन र प्रशासन',
 'Financial management and governance':'वित्तीय व्यवस्थापन र सुशासन',
 'Environment and development':'वातावरण र विकास','Environment and disaster management':'वातावरण र विपद् व्यवस्थापन',
 'Institutional development and service delivery':'संस्थागत विकास र सेवा','Governance development':'सुशासन विकास'
}
function ratioBar(label,value,total,desc){
 const share=value*100/total
 return `<div class="bar"><div class="row"><b>${esc(label)}</b><span>${desc} · <b class="highlight">${n(+share.toFixed(1))}%</b></span></div><div><i style="width:${Math.min(100,share)}%"></i></div></div>`
}
function accounts(a){
 const {audit,docs=[],links=[]}=places[a.id],{cash,sector,capital,pdf:link}=audit||{}
 const page=i=>out(link+'#page='+i,t('पृष्ठ ','Page ')+n(i))
 const recent=a===pk?go('budget',t('पोखराको बजेट · २०८३/८४','Pokhara budget · 2083/84 BS')):a.slug===report.slug?go('budget/spending',t('पहिलो तीन महिनाको खर्च · २०८३/८४','First quarter spending · 2083/84 BS')):''
 const budgetLink=links.find(l=>l.includes('annual-budget'))
 const docLinks=docs.length||budgetLink||recent?`<div class="documents">${recent}${docs.map(([s,url])=>out(url,s)).join('')}${budgetLink?out(a.web.slice(0,-1)+budgetLink,t('पालिकाका बजेट कागजात','Budget documents on the official site')):''}</div>`:''
 if(!audit&&!docLinks)return `<p class="meta">${t('यस पालिकाको खर्च रिपोर्ट पुष्टि भएको छैन।','No verified spending report for this municipality.')}</p>`
 return `${docLinks}${audit?`<div class="panel accounts">
 <div class="sectiontop"><h3>${t('महालेखापरीक्षकको रिपोर्ट','Auditor General’s report')} · ${fy()}</h3>${out(link,t('पूरा PDF','Full PDF'))}</div>
 ${sector?`<div class="summary"><div class="donut" style="background:conic-gradient(var(--accent) ${sector[1]*100/sector[0]}%,var(--secondary) 0)"><b>${n((sector[1]*100/sector[0]).toFixed(1))}%</b><small>${t('खर्च','Spent')}</small></div>
 <div><small>${t('क्षेत्रगत खर्च','Sector spending')}</small><h2 class="highlight">${money(sector[1])}</h2>${t('बजेट','Budget')} · ${money(sector[0])}</div></div>
 <div class="sectiontop"><h3>${t('कुन क्षेत्रमा कति?','Spending by sector')}</h3>${page(sector[2])}</div>
 <p class="meta">${t('खर्च / बजेट · बजेटको कति प्रतिशत खर्च भयो','Spent / budget · share of budget spent')}</p>
 ${sector[3].map(([ne,eng,b,c])=>ratioBar(t(labelsNe[eng]||ne,eng||ne),c,b,money(c)+' / '+money(b))).join('')}`:''}
 ${cash?`<div class="sectiontop"><h3>${cash[5]?t('एकीकृत आर्थिक विवरण','Integrated financial statement'):t('आम्दानी र खर्चको विवरण','Income and expenditure statement')}</h3>${page(cash[4])}</div>
 <div class="figures cash">${[t('अघिल्लो वर्षको बाँकी','Opening balance'),t('प्राप्त रकम','Receipts'),t('भुक्तानी','Payments'),t('अन्तिम मौज्दात','Closing balance')].map((label,i)=>metric(label,money(cash[i]))).join('')}</div>
 ${sector?`<p class="meta">${t('यस विवरणमा क्षेत्रगत बजेट बाहिरको कारोबार पनि पर्न सक्छ। माथिको खर्चमा यो रकम नजोड्नुहोस्।','Payments may include transactions outside the sector budget. Keep the two statements separate.')}</p>`:''}`:''}
 ${capital?`<div class="sectiontop"><h3>${t('पुँजीगत खर्च','Capital spending')} · ${money(capital[1])}</h3>${page(capital[0])}</div>
 <div class="quarters">${capital.slice(2).map((v,i)=>ratioBar(t('त्रैमासिक ','Q')+n(i+1),v,capital[1],money(v))).join('')}</div>`:''}
 <p class="meta">${t('रकम रिपोर्टबाट स्वचालित रूपमा निकालिएको हो। प्रयोग गर्नुअघि मूल PDF जाँच्नुहोस्।','Figures are extracted automatically. Check the PDF before relying on them.') } ${out(oagURL,'Kagaj · CC BY 4.0')}</p></div>`:''}`
}
function winner([ne,eng,votes,party],role){
 const [np,ep]=parties[party]
 return `<div class="winner"><small>${role}</small><h3>${esc(t(ne,eng||ne))}</h3>${esc(t(np,ep||np))}<div class="highlight">${votes==null?t('निर्विरोध','Unopposed'):number(votes)+t(' मत',' votes')}</div></div>`
}
function regionSummary(key){
 const [hh,pop,male,female,institutional]=totals[key]
 const metricNames=[t('जनसंख्या','Population'),t('घरपरिवार','Households'),t('महिला','Female'),t('पुरुष','Male')]
 return `<div class="panel regionTotal">
 <div class="sectiontop"><h3>${key==='NP'?t('नेपाल','Nepal'):name(byId[key])}</h3>${out(censusURL,t('जनगणना २०७८','Census 2021'))}</div>
 <div class="figures">${[pop,hh,female,male].map((v,i)=>metric(metricNames[i],number(v))).join('')}</div>
 <p class="meta">${t('यसमा संस्थामा बस्ने ','This includes ')}${number(institutional)}${t(' जना पनि छन्। जनगणनाले उनीहरूलाई जिल्लामा छुट्टै गनेकाले पालिकाको जोड फरक हुन्छ।',' people counted separately in institutions at district level, outside municipal totals.')}</p></div>`
}

function countryView(){
 return `${regionSummary('NP')}<div class="panel national">
 <div class="sectiontop"><h2>${t('पालिकाको तथ्याङ्क','Municipal data')}</h2><button id="countryDownload" class="link">${icon('download')} CSV</button></div>
 <div class="filters">
 <label class="field">${icon('search')}<input id="placeSearch" type="search" aria-label="Municipality or district" placeholder="${t('पालिका वा जिल्ला खोज्नुहोस्','Municipality or district')}"></label>
 <select id="provinceSelect" aria-label="Province"><option value="">${t('सबै प्रदेश','All provinces')}</option>${p.map(a=>`<option value="${a.id}">${name(a)}</option>`).join('')}</select>
 <select id="topic" aria-label="Indicator">${[t('क्षेत्रगत बजेट','Sector budget'),t('क्षेत्रगत खर्च','Sector spending'),t('बजेटको खर्च प्रतिशत','Budget spent (%)'),t('प्राप्त रकम','Receipts'),t('भुक्तानी','Payments'),t('जनसंख्या','Population'),t('साक्षरता','Literacy'),t('कृषिमा काम गर्ने','Agriculture jobs'),t('इन्टरनेट भएका घर','Households with internet')].map((s,i)=>`<option value="${i}">${s}</option>`).join('')}</select></div>
 <a href="Palika-Khoj-Data.zip" class="link" download>${icon('download')}${t('सबै पालिका, वडा र खर्चको डेटा · ZIP','All places, wards and financial data · ZIP')}</a>
 <div id="ranking"></div></div>`
}
function bindCountry(){
 let limit=12
 function update(){
  const field=+$('#topic').value,term=norm($('#placeSearch').value),province=$('#provinceSelect').value
  const tx=$('#topic').selectedOptions[0].textContent
  const values=m.filter(x=>x.id.startsWith(province)&&[x,byId[x.districtId]].some(a=>[a.nameEn,a.nameNe,a.slug,...a.aliases||[]].some(v=>v&&norm(v).includes(term)))).map(x=>{
   const {audit,census}=places[x.id],c=census[0],s=audit?.sector
   const value=[s?.[0],s?.[1],s&&100*s[1]/s[0],audit?.cash?.[1],audit?.cash?.[2],c[1],c[4],c[13],c[8]][field]
   return [x,value]
  }).filter(([,v])=>v!=null).sort((a,b)=>b[1]-a[1])
  const fmt=v=>[2,6].includes(field)?n(+v.toFixed(2))+'%':field<5?money(v):number(v)
  $('#ranking').innerHTML=`<p class="meta">${field<5?fy():t('जनगणना २०७८','Census 2021')} · ${t('विवरण उपलब्ध भएका पालिका','Municipalities with data')} · ${n(values.length)}</p>`+
  (values.length?`<table><thead><tr><th>${t('पालिका','Municipality')}</th><th>${esc(tx)}</th></tr></thead><tbody>${values.slice(0,limit).map(([x,v])=>`<tr><td>${go((field<5?'budget/history/':'local/')+x.id,name(x),'link','')}<small>${name(byId[x.districtId])}</small></td><td>${fmt(v)}<div><i style="width:${v*100/(values[0][1]||1)}%"></i></div></td></tr>`).join('')}</tbody></table>`:empty())+
  (values.length>limit?`<button id="morePlaces" class="pill">${t('थप हेर्नुहोस्','Load more')}</button>`:'')
  if($('#morePlaces'))$('#morePlaces').onclick=()=>{limit+=30;update()}
  $('#countryDownload').disabled=!values.length
  $('#countryDownload').onclick=()=>{
   const titles=['Budget_NPR','Sector_spend_NPR','Budget_spent_pct','Receipts_NPR','Payments_NPR','Population','Literacy_pct','Employed_agriculture','Internet_HH']
   const txt=['Municipality,District,Year,'+titles[field]+',Source',...values.map(([x,v])=>[x.nameEn,byId[x.districtId].nameEn,field<5?'2081/82 BS':'2021',v,field<5?places[x.id].audit.pdf:censusURL].join(','))].join('\r\n')
   const link=document.createElement('a')
   link.href=URL.createObjectURL(new Blob([txt],{type:'text/csv'}))
   link.download='Palika-'+titles[field]+'.csv';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000)
  }
 }
 $('#placeSearch').oninput=$('#topic').onchange=$('#provinceSelect').onchange=()=>{limit=12;update()}
 update()
}


function shortcuts(){
 const total=i=>n(feed().filter(v=>v.cat===i).length)
 const topics=[
 ['compare','layers',t('पालिका तुलना','Compare places'),t('जनसंख्या, शिक्षा र खर्च','People, education and spending')],
 ['market','sprout',t('कृषि बजार','Farm market'),t('कालीमाटीको थोक मूल्य','Kalimati wholesale prices')],
 ['news/1','briefcase-business',t('रोजगारी','Jobs'),total(1)+t(' सूचना',' notices')],
 ['news/2','file-text',t('ठेक्का र खरिद','Procurement'),total(2)+t(' सूचना',' notices')]]
 return `<div class="topics">${topics.map(([link,i,title,sub])=>`<a href="#${link}"><div class="row">${icon(i)}${icon('arrow-up-right')}</div><h3>${title}</h3><small>${sub}</small></a>`).join('')}</div>`
}
const pct=(x,y)=>n(+(100*x/y).toFixed(1))+'%'
function compare(first,second){
 const a=byId[first]?.districtId?byId[first]:bySlug('kathmandu')
 const b=byId[second]?.districtId?byId[second]:a===pk?bySlug('kathmandu'):pk
 const pair=[a,b]
 const row=(label,metric,format=number)=>{
  const data=pair.map(x=>metric(places[x.id].census[0],places[x.id].audit))
  const max=Math.max(...data.map(v=>v||0),1)
  return `<div class="comparisonRow"><b>${label}</b>${data.map((v,i)=>`<div>${v==null?'—':format(v)}<div><i style="width:${100*(v||0)/max}%"></i></div></div>`).join('')}</div>`
 }
 const rate=v=>n(+v.toFixed(2))+'%'
 return `<div class="panel comparison">
 <div class="comparisonRow pair"><b>${t('दुई पालिका छान्नुहोस्','Choose two places')}</b>
 ${pair.map((x,i)=>`<div><select class="compareSelect" aria-label="Municipality ${i+1}">${placeOptions(m,x.id)}</select>${go('local/'+x.id,name(x))}</div>`).join('')}</div>
 <h3>${out(censusURL,t('जनगणना २०७८','Census 2021'))}</h3>
 ${row(t('जनसंख्या','Population'),c=>c[1])}
 ${row(t('घरपरिवार','Households'),c=>c[0])}
 ${row(t('साक्षरता','Literacy age 5+'),c=>c[4],rate)}
 ${row(t('इन्टरनेट भएका घर','Households with internet'),c=>100*c[8]/c[0],rate)}
 ${row(t('धारा भएका घर','Tap on premises'),c=>100*c[5]/c[0],rate)}
 ${row(t('कृषिमा काम गर्ने','Agricultural employment'),c=>c[13])}
 <h3>${t('बजेट र खर्च','Finances')} · ${fy()}</h3>
 ${row(t('क्षेत्रगत बजेट','Sector budget'),(_,f)=>f?.sector?.[0],money)}
 ${row(t('क्षेत्रगत खर्च','Sector spending'),(_,f)=>f?.sector?.[1],money)}
 ${row(t('बजेटको खर्च प्रतिशत','Budget spent'),(_,f)=>f?.sector&&100*f.sector[1]/f.sector[0],rate)}
 ${row(t('प्राप्त रकम','Receipts'),(_,f)=>f?.cash?.[1],money)}
 ${row(t('भुक्तानी','Payments'),(_,f)=>f?.cash?.[2],money)}
 <p class="meta">${t('प्रत्येक पङ्क्तिमा ठूलो अंकसँग तुलना गरिएको छ। ड्यास (—) भएको विवरण उपलब्ध छैन। मूल स्रोत पालिकाको पानामा हेर्नुहोस्।','Each row is scaled to its larger value. A dash means the data is unavailable. See profiles for sources.')}</p></div>`
}
function marketPage(){
 return `<div class="panel market"><div class="sectiontop"><div><h2>${t('कालीमाटी थोक मूल्य','Kalimati wholesale prices')}</h2><p class="meta">${t('काठमाडौं','Kathmandu')} · ${esc(market.date)} · ${n(market.prices.length)} ${t('उपज','products')}</p></div>
 ${out('https://kalimatimarket.gov.np/',t('बजार विकास समिति','Market Development Board'))}</div>
 <div class="filters"><label class="field">${icon('search')}<input type="search" id="crop" aria-label="Search produce" placeholder="${t('आलु, प्याज, स्याउ...','Search in Nepali, e.g. आलु')}"></label>
 <select id="priceOrder" aria-label="Price order"><option value="">${t('मूल सूची','Source order')}</option><option value="1">${t('औसत · सस्तो पहिले','Lowest average first')}</option><option value="-1">${t('औसत · महँगो पहिले','Highest average first')}</option></select></div>
 <div id="prices"></div></div>
 <section>${title(t('पालिकाका कृषि सूचना','Local farming notices'),'news/0',allTitle())}${noticeList(feed().filter(v=>v.cat===0).slice(0,8))}</section>`
}
function priceRows(){
 const q=norm($('#crop').value), order=Number($('#priceOrder').value)
 const records=market.prices.filter(v=>norm(v[0]).includes(q)).sort((a,b)=>order*(a[3]-b[3]))
 $('#prices').innerHTML=records.length?`<div class="tablewrap" tabindex="0" role="region" aria-label="${t('थोक मूल्य','Wholesale prices')}"><table><thead><tr>${[t('कृषि उपज र एकाइ','Produce and unit'),t('न्यूनतम','Low'),t('अधिकतम','High'),t('औसत','Average')].map(s=>'<th>'+s+'</th>').join('')}</tr></thead><tbody>${records.map(([title,...values])=>`<tr><td>${esc(title)}</td>${values.map(v=>'<td>'+money(v)+'</td>').join('')}</tr>`).join('')}</tbody></table></div>`:empty()
}
function downloadData(a){
 const fields=['Ward (0 = all)','Households','Population','Male','Female','Literacy 5+ (%)','On-site tap (HH)','Electric lighting (HH)','No toilet (HH)','Internet (HH)','Age 0-14','Age 15-64','Age 65+','Employed','Employed in agriculture','Non-agricultural employment']
 const csv=[fields,...places[a.id].census.map((v,i)=>[i,...v])].map(r=>r.join(',')).join('\r\n')
 const link=document.createElement('a')
 link.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}))
 link.download=a.slug+'-'+a.id+'-Census-2021.csv'
 link.click()
 setTimeout(()=>URL.revokeObjectURL(link.href),1000)
}


function community(a,w){
 const data=places[a.id], [hh,pop,male,female,literacy,tap,light,noToilet,net,young,working,senior,jobs,farm,other]=data.census[w]
 const ward=t('वडा ','Ward ')+n(w)
 return `<div class="figures">${[[t('जनसंख्या','Population'),number(pop)],[t('घरपरिवार','Households'),number(hh)],[t('महिला','Female'),number(female)],[t('पुरुष','Male'),number(male)]].map(v=>metric(...v)).join('')}</div>
 <div class="split">
 <div><small>${t('साक्षरता · ५ वर्ष र माथि','Literacy · ages 5 and up')}</small><h2 class="highlight">${n(literacy)}%</h2>
 ${w?winner(data.officials[w+1],ward+' · '+t('वडाध्यक्ष (२०७९ को नतिजा)','Chair (2079 election)')):''}
 </div><div><h3>${t('घरपरिवारमा सुविधा','Household facilities')}</h3>
 ${[[t('घर परिसरमा धारा','Tap on premises'),tap],[t('बत्तीका लागि बिजुली','Electric lighting'),light],[t('इन्टरनेट','Internet'),net],[t('शौचालय छैन','No toilet'),noToilet]].map(([label,v])=>ratioBar(label,v,hh,number(v)+t(' घरपरिवार',' households'))).join('')}</div></div> <div class="demography">
 <div><h3>${t('उमेर समूह','Age groups')}</h3>
 <div class="ages">${[young,working,senior].map(v=>`<i style="width:${v/pop*100}%"></i>`).join('')}</div>
 ${[young,working,senior].map((v,i)=>`<div class="ageLine"><span>${[t('०–१४ वर्ष','0–14 years'),t('१५–६४ वर्ष','15–64 years'),t('६५ वर्ष वा बढी','65 or older')][i]}</span><b>${number(v)} · ${pct(v,pop)}</b></div>`).join('')}</div>
 <div><h3>${t('कृषि र रोजगारी','Farming and employment')}</h3>
 <div class="row agriculture"><div class="donut" style="background:conic-gradient(var(--accent) ${farm/jobs*100}%,var(--secondary) 0)"><b>${pct(farm,jobs)}</b><small>${t('कृषि','Farming')}</small></div>
 <div><small>${t('काम गर्ने व्यक्ति','Employed people')}</small><h3>${number(jobs)}</h3>${t('कृषि','Agriculture')} · ${number(farm)}<br>${t('गैरकृषि','Non-agriculture')} · ${number(other)}</div></div>
 <div class="line">${go('market',t('कृषि बजार','Farm market'))}${news[a.feed||a.slug]?go('news/0/'+(a.feed||a.slug),t('कृषि सूचना','Farm notices')):''}</div></div></div>
 <div class="row exports"><button class="link" id="downloadCensus">${icon('download')}${t('सबै वडाको CSV','All wards CSV')}</button>${go('compare/'+a.id,t('अर्को पालिकासँग तुलना','Compare with another place'))}</div>
`
}
function local(a,ward){
 const dist=byId[a.districtId],pr=byId[dist.provinceId],rural=a.type==='rural-municipality'
 const s=a.feed||a.slug,f=news[s],data=places[a.id],{officials,links=[]}=data
 const team=f?.team?.length?f.team:data.team||[]
 const siteDate=new Date(f?.team?.length?f.time:data.teamTime).toLocaleDateString('en-GB',{timeZone:'Asia/Kathmandu'})
 const w=Number.isInteger(+ward)&&+ward>0&&+ward<=a.wards?+ward:0
 const leaders=links.find(l=>l.includes('elected-'))
 const localFeed=f?feed().filter(v=>v.s===s):[]
 const noticesLink=links.find(l=>l.includes('news-notice'))
 return `<div class="banner"><img alt="" src="${pr.number}.webp"><div class="line">${icon('map-pin')}${go('list/'+pr.id,name(pr),'','')} / ${go('list/'+dist.id,name(dist),'','')}</div>
 <div class="sectiontop"><div><h1>${name(a)}</h1><p>${en?a.nameNe:a.nameEn} · ${n(a.wards)} ${t('वडा','wards')}</p></div><button class="save" data-id="${a.id}"></button></div></div>
 <div class="line localnav">${[['community',t('वडा र जनसंख्या','Wards & people')],['expenses',t('बजेट र खर्च','Finances')],['leaders',t('जनप्रतिनिधि','Leaders')],['bulletin',t('सूचना','Notices')]].map(([key,label])=>`<button data-jump="${key}">${label}</button>`).join('')}${a.web?out(a.web,t('पालिका वेबसाइट','Official website')):''}</div>
 <section class="panel community" id="community"><div class="sectiontop"><div><h2>${w?t('वडा ','Ward ')+n(w):t('सिंगो पालिका','Whole municipality')}</h2>${out(censusURL,t('जनगणना २०७८','Census 2021'))}</div>
 <select id="ward" aria-label="Ward"><option value="0">${t('सबै वडा','All wards')}</option>${data.census.slice(1).map((_,i)=>`<option value="${i+1}" ${selected(w===i+1)}>${t('वडा ','Ward ')}${n(i+1)}</option>`).join('')}</select></div>
 <div aria-live="polite">${community(a,w)}</div></section>
 <section id="expenses">${title(t('बजेट र खर्च','Budget and expenditure'))}${accounts(a)}</section>
 <section id="leaders">${title(t('जनप्रतिनिधि र कार्यालय','Leaders and office'))}
 <div class="split"><div class="panel"><h3>${t('स्थानीय चुनाव · २०७९','Local election · 2022')}</h3>
 ${winner(officials[0],rural?t('अध्यक्ष','Chair'):t('मेयर','Mayor'))}
 ${winner(officials[1],rural?t('उपाध्यक्ष','Vice chair'):t('उपमेयर','Deputy mayor'))}
 <p class="meta">${t('चुनाव जितेका व्यक्ति अहिले पदमा नहुन सक्छन्।','Winners may have changed office since this election.')}</p>
 <div class="line">${out(electionsURL,t('निर्वाचन आयोग','Election Commission'))}${out('https://result.election.gov.np/JSONFiles/Election2079/Local/'+data.election+'.json',t('नतिजा','Results'))}</div></div>
 <div class="panel"><h3>${t('पालिकाको वेबसाइटमा','Municipal directory')}</h3>
 ${team.map(([who,role,url])=>`<div class="winner"><small>${esc(role)}</small>${out(a.web.slice(0,-1)+url,who)}</div>`).join('')}
 ${team.length?`<p class="meta">${t('वेबसाइटमा देखिएका नाम · जाँच मिति','Names on the website · checked')+' '+siteDate}</p>`:''}
 <div class="documents">${data.directoryOnly&&!f?'<small>'+t('ठेगाना सूचीबाट लिइएको हो। वेबसाइट नखुल्न सक्छ।','Directory listing. The site may be offline.')+'</small>':''}${data.email?`<a class="link" href="mailto:${esc(data.email)}">${esc(data.email)}</a>`:''}${leaders?out(a.web.slice(0,-1)+leaders,t('जनप्रतिनिधिको सूची','Representatives')):''}${a.web?out(a.web,t('पालिकाको आधिकारिक पाना','Official website')):''}${a.source?out(a.source,t('नगरपालिका संघ','MuAN')):''}
 ${!a.web&&!a.source?`<p>${t('पालिकाको वेबसाइट पुष्टि हुन बाँकी छ।','Municipal website unconfirmed.')}</p>${out('https://mofaga.gov.np/',t('मन्त्रालयको सम्पर्क सूची','Ministry directory'))}`:''}</div></div></div></section>
 <section id="bulletin">${title(t('पालिकाका सूचना','Local notices'),f?'news/all/'+s:'',allTitle())}
 ${f?`<div class="line">${[0,1,2,3].map(i=>go('news/'+i+'/'+s,cats()[i]+' ('+n(localFeed.filter(v=>v.cat===i).length)+')','link','')).join('')}</div>
 <p class="meta">${t('यी सूचनाको संख्या हुन्। खुला पद र म्याद मूल सूचनामा जाँच्नुहोस्।','Counts are for notices. Check each notice for openings and deadlines.')} · ${t('पछिल्लो जाँच','Last checked')} ${new Date(f.time).toLocaleString('en-GB',{timeZone:'Asia/Kathmandu'})} NPT</p>
 ${noticeList(localFeed.slice(0,6))}`:`<p class="meta">${t('यस पालिकाका सूचना यहाँ उपलब्ध छैनन्।','No local notice feed available here.')}</p>${a.web?out(a.web.slice(0,-1)+(noticesLink||'/'),t('पालिकामा हेर्नुहोस्','Check official website')):''}`}</section>`
}
function sources(){
 return `<div class="panel credits"><h3>${t('हाम्रा स्रोत','Data sources')}</h3><p>${t('पालिका खोज स्वतन्त्र नागरिक परियोजना हो। यो सरकारी वेबसाइट होइन।','Palika Khoj is an independent project. This is not a government website.')}</p>
 ${out('https://kalimatimarket.gov.np/',t('कालीमाटी बजार विकास समिति · दैनिक थोक मूल्य','Kalimati Market Development Board · daily wholesale prices'))}
 ${out(censusURL,t('राष्ट्रिय तथ्याङ्क कार्यालय · जनगणना २०७८','National Statistics Office · Census 2021'))}
 <p>${t('७५३ पालिका र ६,७४३ वडाको जनसंख्या र घरपरिवार।','Population and household tables for 753 municipalities and 6,743 wards.')}</p>
 ${out(electionsURL,t('निर्वाचन आयोग · स्थानीय चुनाव २०७९','Election Commission · Local elections 2022'))}
 <p>${t('चुनावको नतिजा त्यस वर्षको हो। अहिलेका पदाधिकारी पालिकामा जाँच्नुहोस्।','Historical results. Check the municipal office for current members.')}</p>
 ${out(oagURL,'Office of the Auditor General Nepal · FY 2081/82 · swapnil-up/kagaj')}
 ${out('https://github.com/swapnil-up/kagaj/tree/main/datasets/govweb','Municipal website directory · Kagaj')}
 ${out('https://creativecommons.org/licenses/by/4.0/','Derived tables · CC BY 4.0')}
 <p>${t('अंकहरूको जोड जाँचेर पालिकासँग मिलाइएको छ। मूल रिपोर्टको लिंक पालिकाको पानामा छ।','Tables linked to municipalities and filtered for matching totals. See each profile for original PDFs.')}</p>
 ${out('https://www.npmjs.com/package/nepali-geo-pro-max/v/2.0.0','Nepali Geo Pro Max · 2.0.0')}
 <p>${t('पालिका, वडा र सीमाको सन्दर्भ सूची। नक्सा खोज्नका लागि हो। पछिल्लो आधिकारिक सीमासँग मिलाउन बाँकी छ।','Directory, ward counts and boundaries for browsing. Boundaries have not been checked against the latest official map.')}</p>
 ${out('https://registry.opendata.aws/terrain-tiles/','Terrain Tiles · Mapzen / AWS Open Data')}
 ${out('https://www.npmjs.com/package/nepal-municipality-data','Municipal Association of Nepal · nepal-municipality-data')}
 ${out(pdf,'Pokhara · 2083/84 BS · PDF')}
 <h3>${t('सूचना जाँचेको समय','Notice checks')}</h3><p>${t('हरेक ६ घण्टामा जाँच गर्ने तालिका छ। पछिल्लो सफल जाँचको समय तल छ। शीर्षकका आधारमा सूचना छुट्याइएकाले केही फरक पर्न सक्छ।','Checks are scheduled every six hours. Last successful checks are below. Categories are inferred from titles and may be inaccurate.')}</p>
 ${Object.entries(news).map(([k,v])=>`<div class="item">${out(bySlug(k).web,point(bySlug(k)))} <small>${new Date(v.time).toLocaleString('en-GB',{timeZone:'Asia/Kathmandu'})} NPT</small></div>`).join('')}
 <h3>${t('चित्र र फोटो','Illustrations and photos')}</h3>
 <p>${t('गृहपृष्ठको बिहान र रातको चित्र एआईबाट बनाइएको हो। पालिकाका पानामा प्रदेशको प्रतिनिधि फोटो देखाइएको छ।','The two homepage illustrations were created with AI. Profile banners show representative scenes from each province.')}</p>
 <h3>Wikimedia Commons</h3><p>Photos resized and shown with crops and overlays. Derivatives retain the linked licenses.</p>
 ${['Utsab Raj Giri','Rdevany','Abhishek Dutta, chromatic correction by uploader','Bijay Chaurasia','PageantUpdatess','Bibek Raj Pandeya','Aadesh Baniya','Rajanmaharjan'].map((x,i)=>{let v=i===1?'by-sa/3.0':i===2?'by/3.0':'by-sa/4.0';return `<div class="item">${out(photos[i],x)}${out('https://creativecommons.org/licenses/'+v+'/','CC '+v.toUpperCase())}</div>`}).join('')}
 ${out('licenses.txt','Software, font & icon licenses')}</div>`
}
let places, parties, totals, profileLoad
async function render(reset=true){
 const [k='home',id,arg]=(location.hash.slice(1)||'home').replace(/[^A-Za-z0-9.\/-]/g,'').split('/')
 if(['list','local','compare','data','budget'].includes(k)&&!places){
  const route=location.hash
  app.setAttribute('aria-busy','true')
  try{
   profileLoad??=fetch('profiles.json?v=4').then(res=>res.json())
   ;({places,parties,totals}=await profileLoad)
  }catch{
   profileLoad=null
   if(route===location.hash)app.innerHTML='<button class="pill retry">'+t('फेरि प्रयास गर्नुहोस्','Retry')+'</button>'
   if($('.retry'))$('.retry').onclick=()=>render()
   return
  }finally{app.removeAttribute('aria-busy')}
  if(route!==location.hash)return
 }
 let h=navs().find(([u])=>u===k)?.[1],content=''
 document.onclick=null
 if(k==='home') content=home()
 else if(k==='list'){
  const area=totals[id]&&byId[id]
  if(area)h=name(area)+' · '+t('पालिका','Local units')
  content=(area?`<div class="provinceBanner"><img src="${area.id[1]}.webp" alt=""><div>${atlas(id)}<span class="mapLabel"></span></div></div>${regionSummary(id)}`:'')+directory(id,arg)
 }else if(k==='local'&&byId[id]?.districtId)content=local(byId[id],arg)
 else if(k==='news')content=notices(id,arg)
 else if(k==='budget')content=finances(id,arg)
 else if(k==='data'){h=t('देशभरको विवरण','National overview');content=countryView()}
 else if(k==='compare'){h=t('पालिका तुलना','Compare places');content=compare(id,arg)}
 else if(k==='market'){h=t('कृषि बजार','Farm market');content=marketPage()}
 else if(k==='saved'){
  h=t('मेरो पालिका','Saved places')
  const myFeed=feed().filter(v=>saved.includes(bySlug(v.s).id))
  content=`<div class="grid">${saved.map(i=>byId[i]).filter(Boolean).map(item).join('')||empty(t('पालिकाको पाना खोलेर “सेभ गर्नुहोस्” थिच्नुहोस्।','Open a local page and select Save.'))}</div>${go('list',t('पालिका खोज्नुहोस्','Find a place'))}
  ${saved.length>1?go('compare/'+saved.slice(0,2).join('/'),t('सेभ गरेका पालिका दाँज्नुहोस्','Compare saved places')):''}
  ${saved.length?'<section>'+title(t('मेरो पालिकाका सूचना','Notices from saved places'))+noticeList(myFeed.slice(0,20))+'</section>':''}`
 }else if(k==='districts'){
  h=t('सबै जिल्ला','All districts');content=p.map(a=>`<section>${title(name(a),'list/'+a.id,allTitle())}<div class="grid">${d.filter(b=>b.provinceId==a.id).map(item).join('')}</div></section>`).join('')
 }else if(k==='provinces')content=provinces()
 else if(k==='map'){
  h=t('नेपालको नक्सा','Map of Nepal')
  content=`<div class="panel mapPage">${atlas()}</div><p class="meta">${t('प्रदेश छानेर जिल्ला र पालिका हेर्नुहोस्। यो नक्सा खोजका लागि हो।','Choose a province to browse districts and local units. For reference only.')}</p>${provinces()}`
 }else if(k==='sources'){h=t('स्रोत र जानकारी','Sources and details');content=sources()}
 else{location.replace('#home');return}
 document.documentElement.lang=t('ne','en')
 document.title=(h||byId[id]&&name(byId[id])||'Palika Khoj')+' · पालिका खोज'
 app.innerHTML=header(k)+`<main class="wrap ${k=='home'?'landing':'inside'}">${k=='home'?'':`<div class="crumb">${go('home',icon('arrow-left')+t('गृहपृष्ठ','Home'),'line','')}${k=='local'?' / '+go('list',t('पालिका सूची','Directory'),'',''):''}</div>${h?'<h1>'+h+'</h1>':''}`}${content}</main>
 <footer class="wrap foot"><div>© Palika Khoj　·　${t('स्वतन्त्र नागरिक परियोजना, सरकारी वेबसाइट होइन।','Independent civic project. Not a government website.')}</div>${go('sources',icon('info')+t('स्रोत र जानकारी','Sources & credits'),'','')}</footer>`
 setMode(document.documentElement.dataset.theme)
 $('#mode').onclick=()=>{
  const mode=document.documentElement.dataset.theme==='dark'?'light':'dark'
  setMode(mode)
  localStorage.setItem(themeKey,mode)
 }
 const closeNav=()=>{$('.nav').classList.remove('open');$('#menu').setAttribute('aria-expanded','false')}
 document.onkeydown=e=>{
  if(e.key==='Escape'&&$('.nav').classList.contains('open')){closeNav();$('#menu').focus()}
  if(e.key==='/'&&$('#q')&&!e.target.matches('input,select,textarea')){e.preventDefault();$('#q').focus()}
 }
 $('#lang').onclick=async()=>{
  const fields=[...app.querySelectorAll('input[id],#priceOrder,#provinceSelect,#topic')].map(x=>[x.id,x.value])
  const category=$('[data-feed][aria-pressed=true]')?.dataset.feed
  en=!en;localStorage.lang=en?'en':'ne'
  await render(false)
  for(const [id,value] of fields){
   const el=document.getElementById(id)
   if(!el||!value)continue
   el.value=value
   if(id!=='q')el.dispatchEvent(new Event(el.tagName==='SELECT'?'change':'input'))
  }
  if(category)document.querySelector('[data-feed="'+category+'"]')?.click()
  $('#lang').focus({preventScroll:true})
 }
 $('#menu').onclick=()=>{
  const open=$('.nav').classList.toggle('open')
  $('#menu').setAttribute('aria-expanded',open)
  if(open)$('.nav a').focus()
 }
 $('.nav').onclick=closeNav
 if(k=='home'){
  search()
  const help=$('.mapHelp span')
  const prompt=t('नक्सामा प्रदेश छान्नुहोस्','Select a province on the map')
  help.textContent=prompt
  $('.mapbtn').setAttribute('aria-label',t('नक्सा ठूलो बनाउनुहोस्','Expand map'))
  document.querySelectorAll('.maplink').forEach(link=>{
   const unit=byId[link.dataset.place]
   link.onfocus=link.onmouseenter=()=>help.textContent=name(unit)+' · '+n(count(d,unit.id))+t(' जिल्ला',' districts')+' · '+n(count(m,unit.id))+t(' पालिका',' municipalities')
   link.onblur=link.onmouseleave=()=>help.textContent=prompt
  })
  const filters=document.querySelectorAll('[data-feed]')
  filters.forEach(button=>button.onclick=()=>{
   filters.forEach(a=>a.setAttribute('aria-pressed',a===button))
   const category=button.dataset.feed
   $('#recent').innerHTML=panelNews(category)
   $('.bulletin .sectiontop a').href='#news/'+category
  })
 }
 const otherClick=document.onclick
 document.onclick=e=>{
  otherClick?.(e)
  if(!e.target.closest('header'))closeNav()
 }
 if(k=='list'){
  bindList(id,arg)
  document.querySelectorAll('[data-place]').forEach(a=>{
   a.onmouseenter=a.onfocus=()=>{$('.mapLabel').textContent=name(byId[a.dataset.place])}
   a.onmouseleave=a.onblur=()=>{$('.mapLabel').textContent=''}
  })
 }
 if(k=='news'){
  const all=feed().filter(a=>(!arg||arg=='all'||a.s==arg)&&(!id||id=='all'||a.cat==id))
  function update(num=20){
   const rows=all.filter(v=>norm(v.label+' '+bySlug(v.s).nameEn+' '+bySlug(v.s).nameNe).includes(norm($('#newsSearch').value)))
   $('#notices').innerHTML='<p class="meta">'+n(rows.length)+' '+t('सूचना','notices')+'</p>'+noticeList(rows.slice(0,num))+(num<rows.length?'<button id="more" class="pill">'+t('थप हेर्नुहोस्','Load more')+'</button>':'')
   if($('#more'))$('#more').onclick=()=>update(num+20)
  }
  $('#newsSearch').oninput=()=>update();update()
 }
 if(k=='news')$('#feedplace').onchange=e=>location.hash='news/'+(id||'all')+'/'+e.target.value
 if(k==='data')bindCountry()
 if(k==='market'){
  $('#crop').oninput=$('#priceOrder').onchange=priceRows
  priceRows()
 }
 if(k==='compare'){
  const selects=[...document.querySelectorAll('.compareSelect')]
  selects.forEach(v=>v.onchange=()=>location.hash='compare/'+selects.map(x=>x.value).join('/'))
 }
 if($('#ward')){
  $('#downloadCensus').onclick=()=>downloadData(byId[id])
  $('#ward').onchange=e=>{
   history.replaceState(null,'','#local/'+id+(+e.target.value?'/'+e.target.value:''))
   render(false)
   $('#ward').focus({preventScroll:true})
  }
  document.querySelectorAll('[data-jump]').forEach(b=>b.onclick=()=>document.getElementById(b.dataset.jump).scrollIntoView())
 }
 const btn=$('.save')
 if(btn){
  function set(){const on=saved.includes(id);btn.setAttribute('aria-pressed',on);btn.innerHTML=icon(on?'check':'bookmark')+(on?t('सेभ भयो','Saved'):t('सेभ गर्नुहोस्','Save'))}
  set();btn.onclick=()=>{saved=saved.includes(id)?saved.filter(v=>v!==id):[...saved,id];localStorage.palikas=JSON.stringify(saved);set()}
 }
 if($('#finance'))$('#finance').onchange=e=>{location.hash=e.target.value;scrollTo(0,0)}
 if($('#download'))$('#download').onclick=()=>{
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob(['Ward,Current NPR,Capital NPR,Total NPR\n'+wards.map((r,i)=>[i+1,...r].join(',')).join('\n')],{type:'text/csv'}))
  a.download='Pokhara-2083-84.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
 }
 if(reset)scrollTo(0,0)
}
window.onhashchange=e=>render(!(/#(news|budget)/.test(e.oldURL)&&/#(news|budget)/.test(e.newURL)&&e.oldURL.split('#')[1].split('/')[0]==location.hash.slice(1).split('/')[0]))
render()
