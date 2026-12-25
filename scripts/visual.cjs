const {chromium}=require('playwright'), fs=require('node:fs')
;(async()=>{
 const [url,selector,mode]=process.argv.slice(2)
 if(!url||!selector)throw Error('Indica URL y selector visible')
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined})
 try{
 const dir='.harness/evidence/'+Date.now()
 fs.mkdirSync(dir,{recursive:true})
 for(const [width,height] of [[390,844],[1440,900],[360,800],[430,932],[768,1024]].slice(0,mode==='full'?5:2)){
 const page=await browser.newPage({viewport:{width,height}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 const response=await page.goto(url)
 if(!response?.ok()) throw Error('HTTP '+response?.status())
 await page.locator(selector).first().waitFor({state:'visible',timeout:10000})
 if(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1))errors.push('Desbordamiento horizontal')
 await page.screenshot({path:dir+'/'+width+'.png',fullPage:true})
 console.log(dir,width,errors)
 if(errors.length)process.exitCode=1
 await page.close()
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
