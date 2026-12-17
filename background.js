chrome.action.onClicked.addListener(()=>chrome.tabs.create({url:chrome.runtime.getURL('index.html')}));
chrome.runtime.onInstalled.addListener(()=>chrome.storage.local.set({enabled:false}));
chrome.runtime.onStartup.addListener(()=>chrome.storage.local.set({enabled:false}));
let chain=Promise.resolve();
chrome.runtime.onMessage.addListener((msg,sender,respond)=>{
 if(msg.type==='clear'&&!sender.tab?.url?.startsWith('https:')&&sender.url===chrome.runtime.getURL('index.html')){
   chain=chain.catch(()=>{}).then(async()=>{await chrome.storage.local.clear();await chrome.action.setBadgeText({text:''})});
   chain.then(()=>respond(true),()=>respond(false));return true;
 }
 if(msg.type!=='ingest'||!sender.tab)return;
 chain=chain.then(async()=>{
   const {enabled,rows=[]}=await chrome.storage.local.get(['enabled','rows']);
   if(!enabled)return;
   const ids=new Set(rows.map(x=>x.id));
   for(const x of msg.items){
    const u=new URL(x.url);
    if(u.origin!==new URL(sender.url).origin||u.protocol!=='https:'||!x.text)continue;
    const id=JSON.stringify([x.platform,x.url,x.authorId||x.authorName,x.text]);
    if(ids.has(id))continue;
    if(rows.length>=2000){await chrome.storage.local.set({enabled:false,warning:'已达 2000 条，请导出再清空'});break}
    ids.add(id);
    rows.push({...x,id,at:Date.now(),postedAt:null});
   }
   await chrome.storage.local.set({rows});
   await chrome.action.setBadgeText({text:String(rows.length)});
 }).catch(()=>chrome.storage.local.set({enabled:false,warning:'读取或保存失败，请检查扩展存储并重试'}));
 chain.then(()=>respond(true),()=>respond(false));return true;
});