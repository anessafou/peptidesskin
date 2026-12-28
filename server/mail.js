import nodemailer from 'nodemailer'
const sender='peptidesskin@gmail.com'
const password=()=>process.env.PS_GMAIL_APP_PASSWORD?.replace(/\s/g,'')
export function mailState(){
 const configured=!!password()
 return {configured,active:configured&&process.env.PS_MAIL_MODE==='transactional'}
}
function transport(){
 if(!mailState().configured)throw new RangeError('Gmail is not connected. Set PS_GMAIL_APP_PASSWORD in Vercel and redeploy.')
 return nodemailer.createTransport({host:'smtp.gmail.com',port:465,secure:true,tls:{minVersion:'TLSv1.2',rejectUnauthorized:true},auth:{user:sender,pass:password()},connectionTimeout:8000,greetingTimeout:8000,socketTimeout:12000,disableFileAccess:true,disableUrlAccess:true})
}
export async function verifyMail(){
 const smtp=transport()
 try{await smtp.verify();return {ok:true}}catch{throw new RangeError('Gmail connection failed. Check the app password and account access.')}finally{smtp.close()}
}
function format({email,subject,text,link}){
 if(!/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(email)||/[\r\n]/.test(subject)||!link.startsWith('https://peptidesskin-store.vercel.app/'))throw new RangeError('Invalid message.')
 const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
 const label=link.includes('#access=')?'Choose password':'View account'
 return {from:{name:'Peptides Skin',address:sender},to:{address:email,name:''},subject,text:text+'\n\n'+label+': '+link,html:'<div style="max-width:540px;margin:auto;padding:28px;color:#112e41;font:16px/1.6 Arial,sans-serif"><strong>PEPTIDES SKIN</strong><h2>'+esc(subject)+'</h2><p>'+esc(text).replaceAll('\n','<br>')+'</p><a style="display:inline-block;color:white;background:#112e41;border-radius:6px;padding:12px 20px;text-decoration:none" href="'+esc(link)+'">'+label+'</a><p style="font-size:13px">Peptides Skin · Account services</p></div>'}
}
export async function checkTemplate(){
 const smtp=nodemailer.createTransport({streamTransport:true,buffer:true})
 const subjects=['Confirm your email address','Activate your account','Reset your password','Order confirmation','Shipping update','Order status']
 for(const [i,subject] of subjects.entries()){
  const {message}=await smtp.sendMail(format({email:'preview@example.test',subject,text:'Preview check',link:'https://peptidesskin-store.vercel.app/account'+(i<3?'#access='+'0'.repeat(64):'')}))
  if(!message.includes('text/plain')||!message.includes('text/html'))throw new RangeError('Missing email format.')
 }
 return {ok:true}
}
export async function deliver(m){
 if(!mailState().active||m.email.endsWith('.test'))return false
 const smtp=transport()
 try{const info=await smtp.sendMail(format(m));return info.accepted.length===1}finally{smtp.close()}
}
// Only a single mailbox and locally built text/HTML are accepted here.
export function savedMail({to,subject,text,html}){
 const address=typeof to==='string'?to:to?.address
 if(typeof address!=='string'||address.length>240||!/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(address)||
    typeof subject!=='string'||/[\r\n]/.test(subject)||typeof text!=='string'||(html!==undefined&&typeof html!=='string')){
  throw new RangeError('Invalid notification')
 }
 return {from:{name:'Peptides Skin',address:sender},to:{address,name:''},subject,text,...(html===undefined?{}:{html})}
}
export async function deliverSaved(message){
 if(!mailState().configured)return false
 const smtp=transport()
 try{
  const info=await smtp.sendMail(savedMail(message))
  return info.accepted.length===1
 }finally{smtp.close()}
}
