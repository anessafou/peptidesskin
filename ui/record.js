export function recordVisit(asPath){
  try{
   const id=sessionStorage.psVisit??=crypto.randomUUID()
   async function record(type){
    const k=type+new Date().toISOString().slice(0,10)
    if(sessionStorage[k])return
    const r=await fetch('/api/preview',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'activity',id,type})})
    if(r.ok)sessionStorage[k]='1'
   }
   record('visit').then(()=>asPath.startsWith('/checkout')&&record('checkout')).catch(()=>{})
  }catch{}
}
