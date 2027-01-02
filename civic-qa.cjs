const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox']})
 try{
 const page=await browser.newPage()
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.setDefaultTimeout(6000)
 if(process.env.PROFILE_EDITOR){
  await page.setContent(require('node:fs').readFileSync(process.env.PROFILE_EDITOR,'utf8'))
  await page.fill('[name=bioNe]','परीक्षण')
  await page.fill('[name=Website]','https://example.org/')
  await page.click('form button')
  assert.equal(JSON.parse(await page.inputValue('#json')).social.Website,'https://example.org/')
  await page.fill('[name=Website]','http://example.org/')
  await page.click('form button')
  assert.ok(await page.isHidden('#result'))
 }
 await page.goto(process.env.BASE_URL||'http://127.0.0.1:3024/palika-khoj/')
 await page.click('[data-mode="2"]')
 await page.fill('#q','jobs')
 await page.waitForSelector('.suggest a[href^="https://"]')
 await page.click('[data-mode="1"]')
 await page.fill('#q','birth')
 await page.press('#q','ArrowDown')
 await page.keyboard.press('Enter')
 await page.waitForSelector('.guide')
 await page.check('.guide input')
 assert.equal(await page.locator('.guide input').count(),3)
 await page.selectOption('#office0','P4')
 await page.selectOption('#office1','P4.D03')
 await page.selectOption('#office2','P4.D03.L01')
 assert.match(await page.innerText('#officeContact'),/pokharamun/)
 await page.click('#lang')
 assert.equal(await page.inputValue('#office2'),'P4.D03.L01')
 await page.click('#officeContact a[href^="#local/"]')
 await page.waitForSelector('.placeContact')
 await page.click('footer a[href="#about"]')
 await page.waitForSelector('.author a[href^="mailto:"]')
 for(const lang of ['en','ne']){
  if(lang==='ne')await page.click('#lang')
  for(const width of [320,390,768,961,1080,1280,1440]){
   await page.setViewportSize({width,height:850})
   for(const route of ['about','services','services/birth','home']){
    await page.evaluate(u=>location.hash=u,route)
    await page.waitForTimeout(90)
    const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1||document.querySelector('header .wrap').scrollWidth>document.querySelector('header .wrap').clientWidth+1)
    if(overflow)errors.push({route,width,lang})
   }
  }
 }
 assert.deepEqual(errors,[])
 console.log('Services, search, contacts, profile, language and responsive layouts passed')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)})
