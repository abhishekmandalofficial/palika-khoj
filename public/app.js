import {report} from './spending.js'
const $=s=>document.querySelector(s),app=$('#app')
const [geo,maps,icons,news,wards,photos,locals]=await Promise.all(['geo','maps','icons','news','wards','photos','locals'].map(async name=>{
 const r=await fetch(name+(name=='photos'?'.txt':'.json'))
 return name=='photos'?(await r.text()).trim().split('\n'):r.json()
})).catch(()=>{app.textContent='पाना लोड हुन सकेन। कृपया फेरि खोल्नुहोस्।';throw Error('Data unavailable')})
Object.assign(maps,locals)
const {m,d,p}=geo
const byId=Object.fromEntries([...m,...d,...p].map(a=>[a.id,a]))
const bySlug=s=>m.find(a=>a.slug==s)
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
const navs=()=>[['home',t('गृहपृष्ठ','Home')],['list',t('पालिका सूची','Directory')],['budget',t('बजेट र खर्च','Budget')],['news',t('सूचनाहरू','Notices')]]
const header=k=>`<div class="back ${k=='home'?'home':''}">${k=='home'?'<div class="land"></div>':''}</div>
<header><div class="wrap">
<a href="#home" class="brand"><img src="mark.svg" alt=""><div>${t('पालिका','Palika')} <span>${t('खोज','Khoj')}</span></div></a>
<nav class="nav">${navs().map(([id,label])=>go(id,label,k==id?'active':'','')).join('')}</nav>
<div class="actions"><button id="lang" class="control" aria-label="Switch language">${icon('globe')}${t('EN','ने')}</button>
<a class="pill" href="#saved" aria-label="${t('मेरो पालिका','Saved')}">${icon('bookmark')}<span>${t('मेरो पालिका','Saved')}</span></a>
<button id="menu" class="control" aria-label="Menu" aria-expanded="false">${icon('menu')}</button></div></div></header>`
function atlas(prov){
 const positions=[[1515,707],[1258,820],[1175,643],[939,454],[718,559],[626,304],[386,291]]
 const vb=prov?maps[prov][1]:[237,58,1485,858]
 const pad=prov?5:30
 const view=[vb[0]-pad,vb[1]-pad,vb[2]+2*pad,vb[3]+2*pad]
 const district=prov?.includes('.')
 const units=district?m.filter(a=>a.districtId==prov):prov?d.filter(a=>a.provinceId===prov):p
 const paths=units.map(a=>maps[a.id][0]).join('')
 return `<svg class="atlas" viewBox="${view.join(' ')}" aria-label="${t('नेपालको नक्सा','Map of Nepal')}">
 <defs><clipPath id="cut"><path d="${paths}"/></clipPath></defs>
 <g fill="#233922" stroke="#bd9d57" stroke-width="${district?.4:2}"><path transform="translate(0,${prov?vb[2]*.006:10})" d="${paths}"/><path transform="translate(0,${prov?vb[2]*.003:5})" d="${paths}"/></g>
 <g clip-path="url(#cut)"><image href="terrain.webp" width="1792" height="1280" preserveAspectRatio="none"/><path d="${d.map(a=>maps[a.id][0]).join('')}" stroke="#fff7c945" fill="none" stroke-width="1.6"/></g>
 ${units.map((a,i)=>{
 let [x,y]=positions[i]||[0,0]
 return `<a class="maplink" href="#${district?"local":"list"}/${a.id}" data-place="${a.id}" aria-label="${name(a)}"><title>${name(a)}</title><path class="zone" style="stroke-width:${district?.5:prov?1.2:2.8}" d="${maps[a.id][0]}"/>
 ${prov?'':`<g transform="translate(${x},${y})"><circle r="24" fill="#f5cd753f"/><circle r="13" fill="#ffca65" stroke="#fff7d6" stroke-width="4"/><text y="60" text-anchor="middle">${name(a)}</text></g>`}</a>`
 }).join('')}</svg>`
}
function home(){
 const stats=[['map',7,'प्रदेश','Provinces','provinces'],['layers',77,'जिल्ला','Districts','districts'],['building-2',293,'नगरपालिका','Urban areas','list/all/urban'],['house',460,'गाउँपालिका','Rural areas','list/all/rural']]
 return `<div class="hero">
 <div class="intro"><div class="eyebrow">${t('नेपालका ७५३ स्थानीय तह','753 local governments of Nepal')}</div>
 <h1>${t('मेरो पालिका,','My palika,')}<br><span>${t('मेरो जानकारी।','my updates.')}</span></h1>
 <p>${t('बजेट, योजना, जनप्रतिनिधि र स्थानीय सूचना एकै ठाउँमा।','Explore budgets, local leaders, plans and notices.')}</p>
 <div class="searchbox"><form class="search">${icon('search')}<input id="q" autocomplete="off" aria-label="Search" placeholder="${t('पालिका वा जिल्ला खोज्नुहोस्...','Find a municipality or district...')}"><button aria-label="Search">${icon('arrow-right')}</button></form><div class="suggest" hidden></div></div>
 <div class="quick">${t('लोकप्रिय खोज','Popular')} ${['kathmandu','pokhara','lalitpur'].map(k=>go('local/'+bySlug(k).id,point(bySlug(k)),'','')).join('')}</div>
 </div>
 <div class="mapwrap">${atlas()}${go('map',icon('expand')+t('नक्सा हेर्नुहोस्','Explore map'),'pill mapbtn','')}</div></div>
 <div class="stats">${stats.map(([i,num,ne,eng,h])=>`<a href="#${h}"><i>${icon(i)}</i><div><strong>${n(num)}</strong><small>${t(ne,eng)}</small></div></a>`).join('')}</div>
 ${provinces()}
 <section>${title(t('पालिका सूचना','Local notices'),'news',allTitle())}${noticeList(feed().slice(0,5))}</section>`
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
 return `<a class="item" href="#${local?'local':'list'}/${a.id}"><div class="line">${icon(local?'map-pin':'layers')}<div>${name(a)}<small>${local?name(byId[a.districtId])+' · '+name(byId[a.id.slice(0,2)]):t('जिल्ला','District')+' · '+n(count(m,a.id))+' '+t('पालिका','local units')}</small></div></div>${icon('chevron-right')}</a>`
}
const empty=(msg=t('विवरण भेटिएन','No records found'))=>`<div class="empty">${msg}</div>`
function search(){
 const q=$('#q'),box=$('.suggest')
 function show(){
  let found=matches([...m,...d],q.value).slice(0,6)
  box.innerHTML=found.map(item).join('')||empty()
  box.hidden=!q.value.trim()
 }
 q.oninput=q.onfocus=show
 q.onkeydown=e=>{if(e.key=='Escape')box.hidden=true;if(e.key=='ArrowDown')box.querySelector('a')?.focus()}
 $('.search').onsubmit=e=>{e.preventDefault();if(!q.value.trim())location.hash='list';else box.querySelector('a')?.click()}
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
function feed(){
 const key=v=>{
  if(!v.date)return 0
  const [day,month,year]=v.date.replace(',','').replace(/[०-९]/g,d=>'०१२३४५६७८९'.indexOf(d)).split(' ')
  return year*10000+('बैशाख जेठ असार साउन भदौ असोज कात्तिक मंसिर पुष माघ फागुन चैत'.split(' ').indexOf(month)+1)*100+Number(day)
 }
 const lists=Object.entries(news).map(([s,v])=>v.items.map(([label,url,cat,date])=>({s,label,url,cat,date})))
 return Array.from({length:Math.max(...lists.map(l=>l.length))},(_,i)=>lists.map(l=>l[i]).filter(Boolean)).flat().sort((a,b)=>key(b)-key(a))
}
function noticeList(rows){
 return rows.length?`<div class="panel notices">${rows.map(a=>`<a class="item" target="_blank" rel="noopener noreferrer" href="${esc(a.url)}"><div class="line"><i class="circle">${icon(ci[a.cat])}</i><div><small>${point(bySlug(a.s))}　·　${cats()[a.cat]}${a.date?'　·　'+esc(a.date):''}</small>${esc(a.label)}</div></div>${icon('arrow-up-right')}</a>`).join('')}</div>`:empty(t('यहाँ अहिले कुनै सूचना भेटिएन।','No notices found here.'))
}
const tabs=(arr,active)=>`<div class="tabs">${arr.map(([url,label],i)=>go(url,label,i==active?'on':'','')).join('')}</div>`
function notices(c='all',s='all'){
 
 return `<p class="meta">${t(n(Object.keys(news).length)+' पालिकाका वेबसाइटबाट लिएका सूचना। म्याद र खुला पद मूल सूचनामा हेर्नुहोस्।','From '+Object.keys(news).length+' local websites. Check dates and open posts in the original notice.')}</p>
 <div class="sectiontop">${tabs([t('सबै','All'),...cats()].map((a,i)=>['news/'+(i?i-1:'all')+'/'+s,a]),c=='all'?0:+c+1)}
 <select id="feedplace" aria-label="Municipality"><option value="all">${t('सबै पालिका','All local units')}</option>${Object.keys(news).map(k=>`<option value="${k}" ${selected(s===k)}>${name(bySlug(k))}</option>`).join('')}</select></div>
 <label class="field">${icon('search')}<input id="newsSearch" type="search" aria-label="Find a notice" placeholder="${t('सूचना खोज्नुहोस्','Search notices')}"></label><div id="notices"></div>`
}
const money=v=>t('रु ','Rs ')+n(v.toLocaleString('en-IN'))
const pdf='https://lgwebprimarycdn.gov.np/media/pdf_upload/Red%20Book%202083-PMC_kv64ir1.pdf'
function finances(tab){
 const a=bySlug(report.slug),alt=tab=='spending'
 const picker='<label class="pick">'+t('पालिका छान्नुहोस्','Choose a local government')+'<select id="finance"><option value="budget">'+name(pk)+'</option><option value="budget/spending" '+selected(alt)+'>'+name(a)+'</option></select></label>'
 if(!alt)return picker+budget(tab)+go('news/3',t('अरू पालिकाका बजेट र खर्चका कागजात','More budget and spending documents'))
 const bar=([ne,eng,v,c])=>{
  const rate=n((100*c/v).toFixed(2))
  return `<div class="bar"><div class="row"><b>${t(ne,eng)}</b><span>${money(c)} / ${money(v)} · ${rate}%</span></div><div><i style="width:${100*c/v}%"></i></div></div>`
 }
 return picker+`<div class="sectiontop"><div><h2>${name(a)}</h2><p class="meta">${t('पहिलो तीन महिना · २०८३/०४/०१ देखि २०८३/०७/०१','First quarter · 2083/04/01 to 2083/07/01 BS')}</p></div>${out(report.url,t('मूल रिपोर्ट','Original report'))}</div>
 <div class="panel finance"><div class="summary"><div class="donut" style="background:conic-gradient(var(--gold) 16.67%,#416a4c 0)"><b>${n('16.67')}%</b><small>${t('खर्च','Spent')}</small></div><div><span>${t('जम्मा खर्च','Total spending')}</span><h2 class="gold">${money(report.spend)}</h2><p>${t('वर्षको बजेट','Annual budget')} · ${money(report.total)}</p></div></div>
 <div class="note"><div><b>${t('जम्मा आम्दानी','Total receipts')}</b><h3 class="gold">${money(report.income)}</h3><p>${t('बैंकको पुरानो मौज्दात पनि जोडिएको छ।','Includes the opening bank balance.')}</p></div></div></div>
 <div class="panel farm"><h3>${t('कति खर्च भयो?','How much was spent?')}</h3><p class="meta">${t('खर्च / वर्षको बजेट · खर्च भएको प्रतिशत','Spending / Annual budget · Share spent')}</p>
 ${report.rows.slice(0,2).map(bar).join('')}<hr><h3>${t('केही शीर्षकको विवरण','Selected items')}</h3>${report.rows.slice(2).map(bar).join('')}<p class="meta">${t('स्रोत · पालिकाको आय र खर्च विवरण, पृष्ठ १ र २','Source · Local income and spending statement, pages 1 and 2')}</p></div>`
}
function budget(tab='sector'){
 const labels=[['सामाजिक विकास','Social services',2695697544],['पूर्वाधार','Infrastructure',2665358502],['कार्यालय र प्रशासन','Office and staff',1202956350],['आर्थिक विकास','Economic growth',409383500],['सुशासन र अन्य','Governance and other',179104104]]
 const sources=[['आन्तरिक स्रोत','Local funds',3874964000],['नेपाल सरकार','Federal government',3186000000],['प्रदेश सरकार','Province',91536000]]
 const total=7152500000
 const w=tab==='ward'
 return `<div class="sectiontop"><div><h2>${name(pk)}</h2><p class="meta">${t('आर्थिक वर्ष २०८३/८४','Fiscal year 2083/84 BS')}</p></div>${out(pdf,t('बजेट पुस्तिका (PDF)','Budget book (PDF)'))}</div>
 <div class="panel finance"><div class="summary"><div class="donut"><b>${n(53)}%</b><small>${t('चालु','Operating')}</small></div><div><span>${t('कुल बजेट','Total budget')}</span><h2 class="gold">${money(total)}</h2><div class="legend"><span>${t('चालु','Operating')} · ${n(53)}%</span> ${money(3780490450)}</div><div class="legend capital"><span>${t('पुँजीगत','Capital')} · ${n(47)}%</span> ${money(3372009550)}</div></div></div>
 <div class="note">${icon('info')}<div><b>${t('कति खर्च भयो?','How much was spent?')}</b><p>${t('खर्चको पुष्टि भएको विवरण आउन बाँकी छ। यहाँ छुट्याएको बजेट मात्र देखाइएको छ।','Spending is not yet verified. These figures show the budget only.')}</p></div></div></div>
 ${tabs([['budget',t('कुन काममा कति?','By sector')],['budget/source',t('पैसा कहाँबाट?','Funding sources')],['budget/ward',t('वडा कार्यालय','Ward offices')]],w?2:tab=='source'?1:0)}
 <div class="panel">${w?`<div class="sectiontop"><h3>${t('वडा कार्यालयको बजेट','Ward office budgets')}</h3><button class="link" id="download">${icon('download')} CSV</button></div>
 <p class="meta">${t('वडा ८ को जम्मा रकम चालु र पुँजीगतको जोडभन्दा रु १,००० बढी छ। पुस्तिकाकै रकम देखाइएको छ।','The printed total for ward 8 is Rs 1,000 above the sum of its two columns. All values follow the source.')}</p><div class="tablewrap"><table><thead><tr>${[t('वडा','Ward'),t('चालु','Operating'),t('पुँजीगत','Capital'),t('जम्मा','Total')].map(x=>'<th>'+x+'</th>').join('')}</tr></thead><tbody>${wards.map((row,i)=>'<tr><td>'+n(i+1)+'</td>'+row.map(x=>'<td>'+money(x)+'</td>').join('')+'</tr>').join('')}</tbody></table></div>`:
 (tab=='source'?sources:labels).map(([ne,eng,v])=>`<div class="bar"><div class="row"><b>${t(ne,eng)}</b><span>${money(v)} · ${n((v/total*100).toFixed(1))}%</span></div><div><i style="width:${v/total*100}%"></i></div></div>`).join('')}
 <div class="meta">${t('स्रोत · पोखरा महानगरपालिका, पृष्ठ','Source · Pokhara, page')} ${n(w?'7–9':tab=='source'?'5':'194–195')}</div></div>
 <div class="panel farm"><h3 class="line">${icon('sprout')}${t('कृषिका लागि कति?','What about farming?')}</h3><p>${t('आर्थिक विकासभित्र कृषिमा','The economic growth budget includes')} <b class="gold">${money(55154000)}</b> ${t('र पशुपन्छीमा','for crops and')} <b class="gold">${money(18865000)}</b> ${t('छुट्याइएको छ।','for livestock.')}</p>${go('news/0',t('सबै कृषि सूचना','All farming notices'))}</div>`
}
function local(a){
 const dist=byId[a.districtId],pr=byId[dist.provinceId],rural=a.type==='rural-municipality'
 const f=news[a.slug]
 const people=a.slug=='machhapuchchhre'?['मिन बहादुर गुरुङ','सिता अधिकारी']:[a.mayor,a.deputy]
 return `<div class="banner"><img alt="" src="${pr.number}.webp"><div class="line">${icon('map-pin')}${go('list/'+pr.id,name(pr),'','')} / ${go('list/'+dist.id,name(dist),'','')}</div>
 <div class="sectiontop"><div><h1>${name(a)}</h1><p>${en?a.nameNe:a.nameEn} · ${n(a.wards)} ${t('वडा','wards')}</p></div><button class="save" data-id="${a.id}"></button></div></div>
 <div class="split"><div class="panel"><h3>${t('जनप्रतिनिधि','Local leaders')}</h3>
 ${people.map((v,i)=>`<div class="item"><span>${i?rural?t('उपाध्यक्ष','Vice chair'):t('उपमेयर','Deputy mayor'):rural?t('अध्यक्ष','Chair'):t('मेयर','Mayor')}</span><b>${v?esc(v):t('पुष्टि हुन बाँकी','Not verified')}</b></div>`).join('')}
 <p class="meta">${t('नाम फेरिएको हुन सक्छ। हालको विवरण स्रोतमा जाँच्नुहोस्।','Names may change. Check the source for current details.')}</p>
 <div class="line">${a.source?out(a.source,t('नगरपालिका संघ','MuAN')):''}${a.web?out(a.web,t('पालिका वेबसाइट','Official site')):''}</div></div>
 <div class="panel"><h3>${t('बजेट र खर्च','Budget and spending')}</h3>
 ${a.slug===report.slug?`<p class="meta">${t('पहिलो तीन महिनाको खर्च · २०८३/८४','First quarter spending · 2083/84 BS')}</p><h2 class="gold">${money(report.spend)}</h2>${go('budget/spending',t('खर्च हेर्नुहोस्','See spending'))}`:a==pk?`<p class="meta">${t('कुल बजेट · २०८३/८४','Budget · 2083/84 BS')}</p><h2 class="gold">${money(7152500000)}</h2>${go('budget',t('बजेट हेर्नुहोस्','View budget'))}`:`<p class="meta">${t('यस पालिकाको बजेट र खर्चको विवरण यहाँ थप्न बाँकी छ।','Budget and spending figures are not available here yet.')}</p>${f&&a.slug!='kathmandu'?out(a.web.replace(/\/?$/,'/')+'category/annual-budget/',t('बजेट खोज्नुहोस्','Find budget documents')):''}`}
 <hr><p>${t('खुला पद','Open positions')} · ${t('सङ्ख्या पुष्टि हुन बाँकी','Count not verified')}</p>
 ${f?go('news/1/'+a.slug,t('रोजगारीका सूचना','Job notices')):''}</div></div>
 <section>${title(t('पालिकाका सूचना','Local notices'),f?'news/all/'+a.slug:'',allTitle())}
 ${f?noticeList(feed().filter(v=>v.s==a.slug).slice(0,6)):empty(t('यस पालिकाका सूचना जोड्न बाँकी छ।','This local notice feed is not connected yet.'))}</section>`
}
function sources(){
 return `<div class="panel credits"><h3>${t('हाम्रा स्रोत','Data sources')}</h3><p>${t('पालिका खोज स्वतन्त्र नागरिक परियोजना हो। यो सरकारी वेबसाइट होइन।','Palika Khoj is an independent project. This is not a government website.')}</p>
 ${out('https://www.npmjs.com/package/nepali-geo-pro-max/v/2.0.0','Nepali Geo Pro Max · 2.0.0')}
 <p>${t('पालिका, वडा र सीमाको सन्दर्भ सूची। नक्सा खोज्नका लागि हो। पछिल्लो आधिकारिक सीमासँग मिलाउन बाँकी छ।','Directory, ward counts and boundaries for browsing. Boundaries have not been checked against the latest official map.')}</p>
 ${out('https://registry.opendata.aws/terrain-tiles/','Terrain Tiles · Mapzen / AWS Open Data')}
 ${out('https://www.npmjs.com/package/nepal-municipality-data','Municipal Association of Nepal · nepal-municipality-data')}
 ${out(pdf,'Pokhara · 2083/84 BS · PDF')}
 <h3>${t('सूचना जाँचेको समय','Notice checks')}</h3><p>${t('हरेक ६ घण्टामा जाँच गर्ने तालिका छ। पछिल्लो सफल जाँचको समय तल छ। शीर्षकका आधारमा सूचना छुट्याइएकाले केही फरक पर्न सक्छ।','Checks are scheduled every six hours. Last successful checks are below. Categories are inferred from titles and may be inaccurate.')}</p>
 ${Object.entries(news).map(([k,v])=>`<div class="item">${out(bySlug(k).web,point(bySlug(k)))} <small>${new Date(v.time).toLocaleString('en-GB',{timeZone:'Asia/Kathmandu'})} NPT</small></div>`).join('')}
 <h3>Wikimedia Commons</h3><p>Photos resized and shown with crops and overlays. Derivatives retain the linked licenses.</p>
 ${['Utsab Raj Giri','Rdevany','Abhishek Dutta, chromatic correction by uploader','Bijay Chaurasia','PageantUpdatess','Bibek Raj Pandeya','Aadesh Baniya','Rajanmaharjan'].map((x,i)=>{let v=i===1?'by-sa/3.0':i===2?'by/3.0':'by-sa/4.0';return `<div class="item">${out(photos[i],x)}${out('https://creativecommons.org/licenses/'+v+'/','CC '+v.toUpperCase())}</div>`}).join('')}
 ${out('licenses.txt','Software, font & icon licenses')}</div>`
}
function render(reset=true){
 const [k='home',id,arg]=(location.hash.slice(1)||'home').split('/')
 let h=navs().find(([u])=>u===k)?.[1],content=''
 document.onclick=null
 if(k==='home') content=home()
 else if(k==='list'){
  const area=byId[id]
  if(area)h=name(area)+' · '+t('पालिका','Local units')
  content=(area?`<div class="provinceBanner"><img src="${area.id[1]}.webp" alt=""><div>${atlas(id)}<span class="mapLabel"></span></div></div>`:'')+directory(id,arg)
 }else if(k==='local'&&byId[id]?.districtId)content=local(byId[id])
 else if(k==='news')content=notices(id,arg)
 else if(k==='budget')content=finances(id)
 else if(k==='saved'){
  h=t('मेरो पालिका','Saved places')
  content=`<div class="grid">${saved.map(i=>byId[i]).filter(Boolean).map(item).join('')||empty(t('पालिकाको पाना खोलेर “सेभ गर्नुहोस्” थिच्नुहोस्।','Open a local page and select Save.'))}</div>${go('list',t('पालिका खोज्नुहोस्','Find a place'))}`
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
 app.innerHTML=header(k)+`<main class="wrap ${k=='home'?'':'inside'}">${k=='home'?'':`<div class="crumb">${go('home',icon('arrow-left')+t('गृहपृष्ठ','Home'),'line','')}${k=='local'?' / '+go('list',t('पालिका सूची','Directory'),'',''):''}</div>${h?'<h1>'+h+'</h1>':''}`}${content}</main>
 <footer class="wrap foot"><div>© Palika Khoj　·　${t('स्वतन्त्र नागरिक परियोजना, सरकारी वेबसाइट होइन।','Independent civic project. Not a government website.')}</div>${go('sources',icon('info')+t('स्रोत र जानकारी','Sources & credits'),'','')}</footer>`
 $('#lang').onclick=()=>{en=!en;localStorage.lang=en?'en':'ne';render(false)}
 $('#menu').onclick=()=>$('#menu').setAttribute('aria-expanded',$('.nav').classList.toggle('open'))
 $('.nav').onclick=()=>$('.nav').classList.remove('open')
 if(k=='home')search()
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
