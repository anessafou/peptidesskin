export function bagMessage({email,cfg,step,requested,hours,open,confirm,stop}){
 const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
 const subject=[cfg.subject,cfg.remind,cfg.last][step]
 const reminder=!requested?'':'Confirm two reminders after '+hours[1]+' and '+hours[2]+' hours'
 const body=step?'You asked us to remind you about your saved selection.':cfg.intro
 const footer=!stop?'Test message. No order or reminder was created.': 'Your private link expires 30 days after saving. For laboratory research only. Not for human consumption.'
 const logo='https://peptidesskin.com/cdn/shop/files/peptidesskin-peptide-logo.png'
 const text=['PEPTIDES SKIN',subject,body,'Review saved bag: '+open,requested?reminder+': '+confirm:'',footer,stop?'Stop reminders: '+stop:''].filter(Boolean).join('\n\n')
 const html='<div style="background:#f2f6f7;padding:22px 10px;font:16px/1.6 Arial,sans-serif;color:#102e40"><div style="max-width:540px;margin:auto;background:#fff;border-radius:12px;overflow:hidden"><div style="background:#0a2031;padding:22px 26px;border-bottom:2px solid #c69c56"><img src="'+logo+'" width="36" alt="PS" style="vertical-align:middle"> <strong style="color:#e6c584;letter-spacing:2px">PEPTIDES <span style="color:#fff">SKIN</span></strong></div><div style="padding:26px"><h1 style="font:30px/1.2 Georgia,serif;margin:0">'+esc(subject)+'</h1><p>'+esc(body)+'</p><a href="'+esc(open)+'" style="display:inline-block;background:#102e40;color:white;padding:13px 22px;border-radius:6px;text-decoration:none">Review saved bag →</a>'+(requested?'<p><a style="color:#19546a" href="'+esc(confirm)+'">'+reminder+'</a>. No reminders will be sent unless you confirm.</p>':'')+'<p style="font-size:13px;color:#526672">'+footer+'</p>'+(stop?'<a style="color:#19546a;font-size:13px" href="'+esc(stop)+'">Unsubscribe from reminders</a>':'')+'</div></div></div>'
 return {to:{address:email,name:''},subject,text,html}
}
