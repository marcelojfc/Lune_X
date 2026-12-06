(() => {
 'use strict';
 const doc=document.documentElement;
 const requested=new URLSearchParams(location.search).get('lang');
 if(['it','en','es'].includes(requested)&&requested!==doc.lang){
  location.replace(new URL(doc.getAttribute('data-hub-'+requested),location.href));return;
 }
 const button=document.querySelector('[data-hub-copy]');
 button?.addEventListener('click',async()=>{
  const status=document.querySelector('.hub-status');
  try{await navigator.clipboard.writeText(button.dataset.hubCopy);status.textContent=button.dataset.copyOk;}
  catch{status.textContent=button.dataset.copyFailed;}
 });
})();
