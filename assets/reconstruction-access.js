(()=>{
'use strict';
const downloadApi = 'https://script.google.com/macros/s/AKfycbx6qfQFbhAwiqA4AdRisH2HuZDw8iLQEEw-pxraTYCCoMInj0O9cpygBSsB6ii32j21/exec';
const element = id => document.getElementById(id);
const credential = () => btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32)))).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
const showTicket = () => {
  element('exchange').hidden = true;
  element('ready').hidden = false;
};
const legacyArticle='image-reconstruction-guide';
const articleParam=new URLSearchParams(location.search).get('article') ?? legacyArticle;
const segmentedInstaller=articleParam==='image-to-svg';
const afScreenInstaller=articleParam==='af-screen';
const signedInstaller=segmentedInstaller||afScreenInstaller;
let ticket = location.hash.slice(1);
async function post(action, data) {
  const response = await fetch(downloadApi,{method:'POST',body:new URLSearchParams({action,...data}),credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store'});
  const result = await response.json();
  if (!result.ok) throw Error(result.error === 'invalid' ? '憑證無效、已使用或已過期，請洽詢管理員。' : result.error === 'update_required' ? '請重新整理頁面，再領取安裝檔。' : '服務暫時無法使用，請稍後重試。');
  return result;
}
const landing=new URL('reconstruction-access.html',document.currentScript.src);
window.renderGrantEntries=function(){
  document.querySelectorAll('[data-grant-entry]').forEach(host=>{
    if(host.querySelector('form'))return;
    const details=document.createElement('details'),summary=document.createElement('summary');
    summary.textContent='取得授權下載';details.append(summary);
    const form=document.createElement('form');form.dataset.grantArticle=host.dataset.grantEntry;
    const label=document.createElement('label');label.textContent='下載驗證碼 ';
    const input=document.createElement('input');input.type='password';input.autocomplete='off';input.required=true;input.placeholder='貼上管理員提供的驗證碼';label.append(input);
    const button=document.createElement('button');button.type='submit';button.textContent='送出驗證碼';
    const status=document.createElement('span');status.setAttribute('role','status');
    const contact=document.createElement('a');contact.href='mailto:zxc80057@gmail.com';contact.textContent='聯絡管理員　zxc80057@gmail.com';
    form.append(label,button,status);details.append(form,contact);host.replaceChildren(details);
  });
};
window.renderGrantEntries();
document.addEventListener('submit',async e=>{
  const form=e.target;
  if (!form.matches('#rebuild-code-form,#exchange,form[data-grant-article]'))return;
  e.preventDefault();
  const embedded=form.id!=='exchange';
  const article=embedded?(form.dataset.grantArticle||legacyArticle):articleParam;
  const button=form.querySelector('button'),input=form.querySelector('input');
  const status=embedded?form.querySelector('[role="status"]'):element('status');
  if(button.disabled)return;
  button.disabled=true;
  status.textContent='正在驗證…';
  try {
    const next=credential();
    const result=await post('redeemRebuild',{article,code:input.value.trim(),ticket:next});
    input.value='';
    if(embedded){
      landing.searchParams.set('article',article);landing.hash=next;
      location.assign(landing.href);
      return;
    }
    ticket=next;
    history.replaceState(null,'','#'+ticket);
    showTicket();
    element('expiry').textContent='有效至 '+new Date(result.until).toLocaleString('zh-TW',{timeZone:'Asia/Taipei'})+'（台灣時間）';
    status.textContent='驗證成功，可以下載。';
  } catch(error) {status.textContent=error.message;}
  finally {button.disabled=false;}
});
if (!element('exchange'))return;
if(articleParam!==legacyArticle){
  document.querySelector('main h1').textContent='文章授權下載';
  const articleLink=document.querySelector('main > a');
  articleLink.href='../cards/'+encodeURIComponent(articleParam)+'.html';
  articleLink.textContent='← 返回文章';element('download').textContent='確認下載檔案';
  document.title='文章授權下載';
  fetch(new URL('../data.json',landing),{credentials:'omit'}).then(r=>r.json()).then(data=>{
    const card=data.cards.find(item=>String(item.id)===articleParam);
    if(card){document.querySelector('main h1').textContent=card.title;document.title=card.title+' · 授權下載';}
  }).catch(()=>{});

  document.querySelector('main a[href^="mailto:"]').href='mailto:zxc80057@gmail.com';
}
function showInstaller(parts,until){
  if(!Array.isArray(parts)||parts.length!==2||!Number.isFinite(until)||until<=Date.now())return false;
  const links=parts.map(part=>{
    const url=new URL(part.url);
    if(url.origin!=='https://release-assets.githubusercontent.com')throw Error('下載連結無效，請聯絡管理員。');
    const link=document.createElement('a');
    link.href=url.href;link.textContent=afScreenInstaller
      ? (part.name.endsWith('.dmg')?'macOS（Apple Silicon）':'Windows（x64）')+' · '+part.name
      : part.name;link.rel='noreferrer';link.referrerPolicy='no-referrer';
    return link;
  });
  const list=element('installer-files');list.replaceChildren();
  links.forEach(link=>{const li=document.createElement('li');li.append(link);list.append(li);});
  element('installer-expiry').textContent='下載連結有效至 '+new Date(until).toLocaleString('zh-TW',{timeZone:'Asia/Taipei'})+'（台灣時間）。';
  element('exchange').hidden=true;element('ready').hidden=true;element('installer').hidden=false;
  return true;
}
// Keep temporary links in this tab across a refresh.
function receiptKey(){return articleParam+':parts:'+ticket;}
if(segmentedInstaller){
  element('ready').querySelector('p').textContent='按下確認後，會發出這份 Mac 安裝程式的兩個限時下載連結。請將兩個檔案存到同一個資料夾。';
  element('download').textContent='取得兩個安裝檔連結';
} else if(afScreenInstaller){
  element('installer').querySelector('h2').textContent='選擇 AF Screen 安裝檔';
  element('installer').querySelector('p').textContent='Mac 請開啟 .dmg 並將 AF Screen 拖入「應用程式」。Windows 請執行 .exe 安裝。';
  element('ready').querySelector('p').textContent='按下確認後，請選擇你的電腦適用的安裝檔。';
  element('download').textContent='取得安裝檔連結';
}
if(ticket){
  showTicket();
  if(signedInstaller){
    try {
      const saved=JSON.parse(sessionStorage.getItem(receiptKey()));
      if(saved&&!showInstaller(saved.parts,saved.until))sessionStorage.removeItem(receiptKey());
    } catch { /* Storage is optional. */ }
  }
}
element('copy').onclick = async () => {
  try {await navigator.clipboard.writeText(location.href);element('status').textContent='已複製臨時網址。';}
  catch {element('status').textContent='請複製瀏覽器網址列中的完整網址。';}
};
element('download').onclick = async () => {
  const button=element('download');
  button.disabled=true;
  element('status').textContent='正在取得檔案…';
  try {
    const result=await post('consumeRebuild',{article:articleParam,ticket,...(signedInstaller?{delivery:'parts-v1'}:{})});
    if(signedInstaller){
      if(!showInstaller(result.parts,result.until))throw Error('下載連結已失效，請洽詢管理員。');
      try {sessionStorage.setItem(receiptKey(),JSON.stringify({parts:result.parts,until:result.until}));} catch {}
      element('status').textContent=afScreenInstaller?'授權已兌領。請選擇你的系統。':'授權已兌領。請依序下載以下兩個檔案。';
      return;
    }
    const bytes=Uint8Array.from(atob(result.data),ch=>ch.charCodeAt(0));
    const url=URL.createObjectURL(new Blob([bytes],{type:result.mime||'application/octet-stream'}));
    const link=document.createElement('a');
    link.href=url;link.download=result.name;document.body.append(link);link.click();link.remove();
    setTimeout(()=>URL.revokeObjectURL(url),60000);
    history.replaceState(null,'',location.pathname+location.search);
    element('ready').hidden=true;
    element('status').textContent='已送出檔案，這個網址已失效。';
  } catch(error) {element('status').textContent=error.message;button.disabled=false;}
};
element('exchange').querySelector('button').disabled=false;
element('download').disabled=false;
})();
