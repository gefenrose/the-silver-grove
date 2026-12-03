(() => {
"use strict";
const DB_NAME="silver-grove-neocities-v2", DB_VERSION=1;
const CATS={
 wheel:["Wheel of the Year","Eight seasonal chapters and the modern Wheel"],
 moon:["Lunar Cycles","Eight phases and reflective practices"],
 runes:["Runes & Ogham","The Elder Futhark and early Irish writing"],
 tarot:["Tarot","Major and Minor Arcana, spreads, and study"],
 spells:["Spells & Rituals","Contemporary symbolic practices"],
 plants:["Plants & Herbs","Botanical knowledge, folklore, and safety"],
 stones:["Stones & Crystals","Mineral identification and symbolism"],
 mythology:["Mythology & Deities","Irish and Welsh literary traditions"],
 traditions:["Spiritual Traditions","Ancient evidence and modern practice"],
 history:["Jewish & Pagan History","Research notes and source criticism"],
 books:["Book Library","Reading list and personal research notes"],
 journal:["Personal Journal","Private entries stored in this browser"],
 general:["General Notes","Your own notes and research"]
};
const META_LABELS_HE={arcana:"ארקנה",number:"מספר",suit:"סדרה",symbol:"סמל",upright:"קלף זקוף",reversed:"קלף הפוך",illustration:"דימוי",glyph:"סימן",name:"שם",pronunciation:"הגייה",reconstruction:"שחזור",scientificName:"שם מדעי",mineral:"מינרל",safety:"בטיחות",author:"מחברת או מחבר",language:"שפה",readingStatus:"מצב קריאה",topic:"נושא",date:"תאריך",evidence:"ראיות",sourceType:"סוג מקור",tradition:"מסורת",symbolism:"סמליות"};
const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s));
const main=$("#main-view");
let db,records=[],pendingAttachments=[],confirmAction=null,draftTimer=null;
const editor=$("#editor-dialog");

function openDB(){return new Promise((resolve,reject)=>{const req=indexedDB.open(DB_NAME,DB_VERSION);req.onupgradeneeded=()=>{const d=req.result;if(!d.objectStoreNames.contains("records"))d.createObjectStore("records",{keyPath:"id"});if(!d.objectStoreNames.contains("kv"))d.createObjectStore("kv",{keyPath:"key"})};req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)})}
function store(name,mode="readonly"){return db.transaction(name,mode).objectStore(name)}
function getAll(){return new Promise((res,rej)=>{const r=store("records").getAll();r.onsuccess=()=>res(r.result||[]);r.onerror=()=>rej(r.error)})}
function putRecord(x){return new Promise((res,rej)=>{const r=store("records","readwrite").put(x);r.onsuccess=()=>res(x);r.onerror=()=>rej(r.error)})}
function deleteRecord(id){return new Promise((res,rej)=>{const r=store("records","readwrite").delete(id);r.onsuccess=()=>res();r.onerror=()=>rej(r.error)})}
function getKV(key){return new Promise((res,rej)=>{const r=store("kv").get(key);r.onsuccess=()=>res(r.result?.value);r.onerror=()=>rej(r.error)})}
function putKV(key,value){return new Promise((res,rej)=>{const r=store("kv","readwrite").put({key,value});r.onsuccess=()=>res();r.onerror=()=>rej(r.error)})}
function uid(){return "note-"+Date.now().toString(36)+"-"+Math.random().toString(36).slice(2,8)}
function slug(s){return String(s||"entry").toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,50)||uid()}
function esc(s=""){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function norm(s=""){return String(s).toLowerCase().trim().replace(/[’']/g,"'").replace(/\s+/g," ")}
function catName(c){return CATS[c]?.[0]||CATS.general[0]}
function fmtDate(v){try{return new Intl.DateTimeFormat(window.SG_LANG==="he"?"he-IL":"en-US",{dateStyle:"medium",timeZone:"Asia/Jerusalem"}).format(new Date(v))}catch{return ""}}
function localized(r){return window.SG_LOCALIZED_RECORD?window.SG_LOCALIZED_RECORD(r):r}
function toast(msg){$(".toast")?.remove();const n=document.createElement("div");n.className="toast";n.textContent=msg;document.body.appendChild(n);setTimeout(()=>n.remove(),3200)}
function safeUrl(v){try{const u=new URL(v);return ["http:","https:"].includes(u.protocol)?u.href:"#"}catch{return "#"}}
function sourceLabel(s){const value=String(s),i=value.indexOf(": https://");if(i<0)return window.SG_TRANSLATE_TEXT?window.SG_TRANSLATE_TEXT(value):value;const label=value.slice(0,i),url=value.slice(i+2);return (window.SG_TRANSLATE_TEXT?window.SG_TRANSLATE_TEXT(label):label)+": "+url.replace(/^https?:\/\//,"")}
function download(blob,name){const u=URL.createObjectURL(blob),a=document.createElement("a");a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),1200)}
const formerArchiveIds = new Set(["yule","imbolc","ostara","beltane","litha","lughnasadh","mabon","samhain","moon-new","moon-waxing-crescent","moon-first-quarter","moon-waxing-gibbous","moon-full","moon-waning-gibbous","moon-last-quarter","moon-waning-crescent","fehu","uruz","thurisaz","ansuz","raidho","kenaz","gebo","wunjo","hagalaz","nauthiz","isa","jera","eihwaz","perthro","algiz","sowilo","tiwaz","berkano","ehwaz","mannaz","laguz","ingwaz","dagaz","othala","rune-introduction","ogham-script","tarot-major-00","tarot-major-01","tarot-major-02","tarot-major-03","tarot-major-04","tarot-major-05","tarot-major-06","tarot-major-07","tarot-major-08","tarot-major-09","tarot-major-10","tarot-major-11","tarot-major-12","tarot-major-13","tarot-major-14","tarot-major-15","tarot-major-16","tarot-major-17","tarot-major-18","tarot-major-19","tarot-major-20","tarot-major-21","tarot-wands-ace","tarot-wands-two","tarot-wands-three","tarot-wands-four","tarot-wands-five","tarot-wands-six","tarot-wands-seven","tarot-wands-eight","tarot-wands-nine","tarot-wands-ten","tarot-wands-page","tarot-wands-knight","tarot-wands-queen","tarot-wands-king","tarot-cups-ace","tarot-cups-two","tarot-cups-three","tarot-cups-four","tarot-cups-five","tarot-cups-six","tarot-cups-seven","tarot-cups-eight","tarot-cups-nine","tarot-cups-ten","tarot-cups-page","tarot-cups-knight","tarot-cups-queen","tarot-cups-king","tarot-swords-ace","tarot-swords-two","tarot-swords-three","tarot-swords-four","tarot-swords-five","tarot-swords-six","tarot-swords-seven","tarot-swords-eight","tarot-swords-nine","tarot-swords-ten","tarot-swords-page","tarot-swords-knight","tarot-swords-queen","tarot-swords-king","tarot-pentacles-ace","tarot-pentacles-two","tarot-pentacles-three","tarot-pentacles-four","tarot-pentacles-five","tarot-pentacles-six","tarot-pentacles-seven","tarot-pentacles-eight","tarot-pentacles-nine","tarot-pentacles-ten","tarot-pentacles-page","tarot-pentacles-knight","tarot-pentacles-queen","tarot-pentacles-king","tarot-reading","tarot-spreads","tarot-history","lavender","rosemary","sage","mint","chamomile","rose","bay-laurel","basil","thyme","cinnamon","mugwort","olive","hazel","yew","rowan","elder","willow","birch","holly","ash","oak","hawthorn","clear-quartz","amethyst","rose-quartz","citrine","moonstone","labradorite","obsidian","black-tourmaline","hematite","tiger-eye","carnelian","green-aventurine","red-jasper","fluorite","malachite","selenite","local-stone","new-moon-intention","release-note","led-candle-intention","home-protection-bottle","red-thread-charm","nine-knots","space-reset","grounding-practice","seasonal-gratitude","manannan","lugh","rhiannon","brigid","dagda","morrigan","irish-mythology","mabinogion","mag-tuired","ancient-celtic-religion","wicca","modern-druidry","contemporary-paganism","eightfold-wheel","my-path","history-method","canaan-ugarit","yahweh-israel","asherah","transition-monotheism","jewish-festivals-land","moon-rosh-chodesh","jewish-magic-amulets","hebrew-calendar-wheel","local-seasons","daily-ritual","nature-meditation","offerings-reciprocity","digital-altar","critical-sources","dream-journal-guide","book-triumph-moon","book-ancient-jewish-magic","book-wicca-solitary","book-drawing-down-moon","book-paganism-intro","book-green-witch","book-modern-witchcraft","book-magical-herbs","book-crystal-magic","book-spell-book","plant-safety","book-library-guide","tarot-suit-wands","tarot-suit-cups","tarot-suit-swords","tarot-suit-pentacles","rune-reading-methods","self-kindness-charm","coin-abundance-reflection","seasonal-observation-ritual","confidence-through-craft","healing-symbolism"]);

function migrateArchive() {
  return new Promise((resolve, reject) => {
    const entries = store("records", "readwrite");
    const cursor = entries.openCursor();
    cursor.onsuccess = () => {
      const row = cursor.result;
      if (!row) return;
      const entry = row.value;
      if (entry.isPersonal === false && formerArchiveIds.has(entry.id)) {
        if (entry.createdAt && entry.createdAt === entry.updatedAt && !entry.attachments?.length && !entry.favorite) row.delete();
        else row.update({...entry, isPersonal:true});
      }
      row.continue();
    };
    entries.transaction.oncomplete = resolve;
    entries.transaction.onabort = () => reject(entries.transaction.error);
  });
}

async function refresh(){records=await getAll();records.sort((a,b)=>(a.title||"").localeCompare(b.title||""))}
function findTitle(title){const q=norm(title);return records.find(r=>norm(r.title)===q||norm(localized(r).title)===q)||records.find(r=>norm(r.title).replace(/^[^\s]+\s+/,"")===q||norm(localized(r).title).replace(/^[^\s]+\s+/,"")===q)||records.find(r=>norm(r.title).includes(q)||norm(localized(r).title).includes(q))}
function count(cat){return records.filter(r=>r.category===cat).length}
function card(r){const d=localized(r),image=r.kind==="tarot"?`<div class="tarot-thumb"><img src="${tarotCardImage(r)}" alt="${esc(d.title)}" loading="lazy" referrerpolicy="no-referrer"></div>`:"";return `<article class="entry-card ${image?"has-tarot-thumb":""}" data-entry="${esc(r.id)}">${image}<div class="card-top"><span class="card-category">${esc(catName(r.category))}</span><button class="favorite-button ${r.favorite?"active":""}" data-fav="${esc(r.id)}" aria-label="Toggle bookmark">${r.favorite?"★":"☆"}</button></div><h3>${esc(d.title)}</h3><p>${esc(d.summary||"Personal archive entry")}</p><div class="card-bottom">${(d.tags||[]).slice(0,3).map(t=>`<span class="tag">${esc(t)}</span>`).join("")}</div><span class="open-hint">Open entry ↗</span></article>`}
function categoryCard(c){return `<article class="category-card" data-category="${c}"><div class="category-mark"><svg class="nav-icon" aria-hidden="true" focusable="false"><use href="#sg-icon-${c}"/></svg></div><h3>${esc(CATS[c][0])}</h3><p>${esc(CATS[c][1])}</p><span class="count">${count(c)} entries</span></article>`}
function head(eyebrow,title,desc,actions=""){return `<div class="page-head"><div><p class="eyebrow">${esc(eyebrow)}</p><h1>${esc(title)}</h1><p>${esc(desc||"")}</p></div><div class="page-actions">${actions}</div></div>`}
function go(route){
 if(location.hash===route)renderRoute();
 else location.hash=route;
}
function setNav(route){$$(".side-link").forEach(b=>b.classList.toggle("active",b.dataset.route===route))}
function closeSidebar(){$("#sidebar").classList.remove("open");$("#mobile-menu").setAttribute("aria-expanded","false")}
function setBreadcrumb(v){$("#breadcrumb").textContent=v}
function renderRoute(){
 const h=location.hash||"#/home",p=h.replace(/^#\/?/,"").split("/"),r=p[0]||"home";
 closeSidebar();
 $("#search-results").hidden=true;
 if(r==="home"){setNav("#/home");setBreadcrumb("The Grove / Overview");renderHome()}
 else if(r==="library"){setNav("#/library");setBreadcrumb("The Grove / Library");renderLibrary()}
 else if(r==="category"){const c=p[1]||"general";setNav("#/category/"+c);setBreadcrumb((window.SG_LANG==="he"?"החורשה":"The Grove")+" / "+(window.SG_TRANSLATE_TEXT?window.SG_TRANSLATE_TEXT(catName(c)):catName(c)));renderCategory(c)}
 else if(r==="entry"){
  setNav("#/library");
  let id=null;
  try{id=decodeURIComponent(p[1]||"")}catch{}
  const item=records.find(x=>x.id===id);
  setBreadcrumb(item?(window.SG_LANG==="he"?"החורשה":"The Grove")+" / "+(window.SG_TRANSLATE_TEXT?window.SG_TRANSLATE_TEXT(catName(item.category)):catName(item.category))+" / "+localized(item).title:(window.SG_LANG==="he"?"החורשה / רשומה":"The Grove / Entry"));
  if(item){
   item.viewedAt=new Date().toISOString();
   putRecord(item);
   renderEntry(item);
  }else renderMissing();
 }
 else if(r==="my-notes"){setNav("#/my-notes");setBreadcrumb("The Grove / My Notes");renderMyNotes()}
 else if(r==="journal"){setNav("#/journal");setBreadcrumb("The Grove / Journal");renderJournal()}
 else if(r==="favorites"){setNav("#/favorites");setBreadcrumb("The Grove / Bookmarks");renderFavorites()}
 else if(r==="graph"){setNav("#/graph");setBreadcrumb("The Grove / Knowledge Graph");renderGraph()}
 else if(r==="settings"){setNav("#/settings");setBreadcrumb("The Grove / Data & Settings");renderSettings()}
 else {setNav("#/home");setBreadcrumb("The Grove / Overview");renderHome()}
}
function moonPhase(){
 const syn=29.530588853,epoch=Date.UTC(2000,0,6,18,14);let age=((Date.now()-epoch)/86400000)%syn;if(age<0)age+=syn;
 const f=age/syn,ph=[["New Moon",0],["Waxing Crescent",.07],["First Quarter",.22],["Waxing Gibbous",.30],["Full Moon",.47],["Waning Gibbous",.55],["Last Quarter",.72],["Waning Crescent",.80]];
 let name=ph[0][0];for(const x of ph)if(f>=x[1])name=x[0];
 return {name,age:age.toFixed(1),fraction:f};
}
function nextFestival(){
 const items=[["Imbolc",2,1,"imbolc"],["Ostara",3,20,"ostara"],["Beltane",5,1,"beltane"],["Litha",6,21,"litha"],["Lughnasadh",8,1,"lughnasadh"],["Mabon",9,22,"mabon"],["Samhain",10,31,"samhain"],["Yule",12,21,"yule"]];
 const n=new Date(),today=new Date(n.getFullYear(),n.getMonth(),n.getDate());
 let next=items.map(x=>({name:x[0],date:new Date(today.getFullYear(),x[1]-1,x[2]),id:x[3]})).find(x=>x.date>=today);
 if(!next)next={name:"Imbolc",date:new Date(today.getFullYear()+1,1,1),id:"imbolc"};
 return {...next,days:Math.ceil((next.date-today)/86400000)};
}
const readings=[
["Notice what is already growing","Let attention be a form of care. Choose one thing to tend today, and give it a little time.","I can grow steadily without rushing."],
["Make room for a clearer answer","You do not need to solve every question at once. Separate what you know from what you are still learning.","I can be curious and patient at the same time."],
["Return to the practical","A small action can carry more meaning than a large promise. Choose the next step that is actually within reach.","I can make progress one honest step at a time."],
["Keep a gentle boundary","Care includes knowing what you can give and what needs to remain yours. A thoughtful no can protect a meaningful yes.","My limits are part of my wisdom."],
["Gather what you have learned","Look back without judging the pace. Notice one lesson you can carry forward.","I honour the work I have already done."],
["Let the season be what it is","The natural world does not bloom on command. Give yourself the same permission to move in cycles.","I am allowed to have seasons."],
["Choose what deserves your attention","Not every signal needs a response. Return to the values and facts that matter most.","I can meet this day with clarity and care."]
];
let moonObserver = null;
function seasonalCards(t,he){
 const f=nextFestival(), m=window.SG_MOON, now=new Date(), p=m.phaseAt(now);
 const names={"moon-new":["New moon","ירח חדש"],"moon-waxing-crescent":["Waxing crescent","סהר מתמלא"],"moon-first-quarter":["First quarter","רבע ראשון"],"moon-waxing-gibbous":["Waxing gibbous","ירח מתמלא"],"moon-full":["Full moon","ירח מלא"],"moon-waning-gibbous":["Waning gibbous","ירח מתמעט"],"moon-last-quarter":["Last quarter","רבע אחרון"],"moon-waning-crescent":["Waning crescent","סהר מתמעט"]};
 const holidays={imbolc:"אימבולק",ostara:"אוסטרה",beltane:"בלטיין",litha:"ליתא",lughnasadh:"לונאסה",mabon:"מאבון",samhain:"סמהיין",yule:"יול"};
 const locale=he?"he-IL":"en-GB", archive="https://the-silver-grove.neocities.org/#/entry/";
 const sky=moonObserver && m.skyAt(now,moonObserver), events=sky && m.eventsAfter(now,moonObserver);
 const when=date=>date?date.toLocaleString(locale,{weekday:"short",day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"}):t("None in the next seven days","אין בשבעת הימים הקרובים");
 return `<div class="dashboard-grid"><section class="paper-card"><p class="eyebrow">${t("Next seasonal festival","החג הקרוב בגלגל השנה")}</p><h2>${he?holidays[f.id]:f.name}</h2><p>${f.date.toLocaleDateString(locale,{dateStyle:"long"})} · ${t("Traditional calendar date","התאריך המקובל בגלגל השנה")}</p><a href="${archive+f.id}">${t("About the festival","על החג בספר הצללים")}</a></section>
 <section class="paper-card"><p class="eyebrow">${t("Current moon","מצב הירח")}</p><svg width="64" height="64" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="47" fill="#38463f"/><path fill="#f2ebd7" d="${m.litDiscPath(p.illuminated)}" transform="rotate(${sky?sky.angle:p.angle} 50 50)"/></svg><h2>${t(...names[p.id])}</h2><p>${(100*p.illuminated).toFixed(1)}% ${t("illuminated","תאורה")}${p.age===null?"":" · "+t("Lunar age","גיל הירח")+" "+p.age.toFixed(1)+" "+t("days","ימים")}</p><a href="${archive+p.id}">${t("About this phase","על מופע הירח")}</a><hr>
 ${sky?`<p>${sky.altitude>=0?t("Above the horizon","מעל האופק"):t("Below the horizon","מתחת לאופק")} · <bdi>${sky.altitude.toFixed(1)}°</bdi></p><p>${t("Next moonrise","זריחת הירח הבאה")} · ${when(events.rise)}<br>${t("Next moonset","שקיעת הירח הבאה")} · ${when(events.set)}</p><small>${t("Times use your device’s time zone","הזמנים מוצגים לפי אזור הזמן של המכשיר")}</small>`:""}<p role="status" id="moon-status">${t("Location is used only on this device.","חישוב המיקום מתבצע במכשיר שלך בלבד.")}</p><button class="button secondary" id="moon-locate">${sky?t("Update location","עדכון מיקום"):t("Use my location","שימוש במיקום שלי")}</button> ${sky?'<button class="button secondary" id="moon-forget">'+t("Clear location","ניקוי מיקום")+'</button>':""}</section></div>`;
}
function bindMoonLocation(t){
 const button=document.getElementById("moon-locate"), status=document.getElementById("moon-status");
 button.onclick=()=>{
  if(!navigator.geolocation){status.textContent=t("Location unavailable","המיקום אינו זמין");return}
  button.disabled=true;status.textContent=t("Finding your location…","המיקום בבדיקה…");
  navigator.geolocation.getCurrentPosition(({coords})=>{
   if(!button.isConnected)return;
   moonObserver=window.SG_MOON.observerAt(coords.latitude,coords.longitude);renderHome();
  },error=>{button.disabled=false;status.textContent=error.code===1?t("Allow location access in browser settings to see local times.","כדי לראות זמנים מקומיים, אפשרי גישה למיקום בהגדרות הדפדפן."):t("Location unavailable. Try again.","המיקום אינו זמין כרגע. נסי שוב.")},{timeout:15000,maximumAge:60000});
 };
 const forget=document.getElementById("moon-forget");if(forget)forget.onclick=()=>{moonObserver=null;renderHome()};
}
function renderHome(){
 const he = window.SG_LANG === "he";
 const t = (en, hebrew) => he ? hebrew : en;
 const date = new Date();
 const day = new Intl.DateTimeFormat("en-US",{timeZone:"Asia/Jerusalem",day:"numeric"}).format(date);
 const reflections = [
  [t("Sun in Scorpio · Fourth house","שמש בעקרב · בית רביעי"),t("Choose an object that feels like home. Which memory would you like to keep beside its story?","בחרי חפץ שמזכיר לך בית. איזה זיכרון תרצי לשמור לצד הסיפור שלו?")],
  [t("Moon in Sagittarius · Fifth house","ירח בקשת · בית חמישי"),t("Follow a question into an unfamiliar book. Which image or sentence would you take into your own work?","פתחי ספר מסקרן בעקבות שאלה שמעסיקה אותך. איזה דימוי או משפט תרצי לקחת ממנו ליצירה שלך?")],
  [t("Cancer rising","אופק בסרטן"),t("Imagine welcoming someone into your grove. What would you show them first, and why?","דמייני שאת מזמינה מישהי לביקור בחורשה שלך. מה תראי לה קודם, ולמה דווקא אותו?")]
 ];
 const [placement,prompt] = reflections[(Number(day)-1)%reflections.length];
 main.innerHTML = `<section class="hero-panel hero"><div class="hero-copy"><p class="eyebrow">${t("My notebook","המחברת שלי")}</p><h1>${t("The Silver Grove","חורשת הכסף")}</h1><p>${t("Write freely, gather findings and record your rituals.","מקום לכתיבה חופשית, לממצאים ולטקסים שלך.")}</p>${notebookActions()} <a class="button secondary" href="https://the-silver-grove.neocities.org/" target="_blank" rel="noopener noreferrer">${t("Visit the published archive ↗","לספר הצללים ב־Neocities ↗")}</a></div><img class="hero-art" src="assets/emblem.png" alt="" style="max-width:35%;pointer-events:none"></section>
 ${notebookShelf()}
 <section class="paper-card"><p class="eyebrow">${t("My astrology","האסטרולוגיה שלי")} · ${date.toLocaleDateString(he?"he-IL":"en-GB",{timeZone:"Asia/Jerusalem",day:"numeric",month:"long"})}</p><h2>${placement}</h2><p>${prompt}</p><small>${t("A writing prompt inspired by my natal chart","הזמנה לכתיבה בהשראת מפת הלידה שלי")}</small></section>
 ${seasonalCards(t,he)}
 `;
 bindNotebook();
 bindMoonLocation(t);
}
function renderLibrary(){
 main.innerHTML=head("Browse the archive","The Library","Explore the starter collection, then add your own research, notes, and interpretations.")+
 `<div class="filter-row"><input id="library-filter" type="search" placeholder="Filter sections or entries…"><span class="muted">${records.length} entries in the archive</span></div><div class="category-grid">${Object.keys(CATS).filter(c=>!["journal","general"].includes(c)).map(categoryCard).join("")}</div>
 <div class="section-block"><div class="section-title"><div><p>All entries</p><h2>Browse the archive</h2></div></div><div id="all-entry-grid" class="entry-grid">${records.filter(r=>r.category!=="journal").slice(0,70).map(card).join("")}</div></div>`;
 $("#library-filter").addEventListener("input",e=>{const q=norm(e.target.value),cats=Object.keys(CATS).filter(c=>norm(CATS[c].join(" ")+" "+(window.SG_TRANSLATE_TEXT?window.SG_TRANSLATE_TEXT(CATS[c][0]):CATS[c][0])).includes(q));$$(".category-card").forEach(x=>x.hidden=!!q&&!cats.includes(x.dataset.category));const found=records.filter(r=>{const d=localized(r);return !q||norm([r.title,r.summary,(r.tags||[]).join(" "),d.title,d.summary,(d.tags||[]).join(" ")].join(" ")).includes(q)}).slice(0,100);$("#all-entry-grid").innerHTML=found.map(card).join("")||`<div class="empty-state"><h3>No entries found</h3><p>Try another search term.</p></div>`});
}
function renderCategory(c){
 if(!CATS[c])return renderMissing();const [name,desc]=CATS[c],list=records.filter(r=>r.category===c),display=list.map(localized),tags=[...new Set(display.flatMap(r=>r.tags||[]))].sort();
 main.innerHTML=head("The archive",name,desc,`<button class="button primary" data-create="${c}">＋ New entry</button>`)+
 `<div class="filter-row"><input id="category-search" type="search" placeholder="Search ${esc(name.toLowerCase())}…"><select id="category-tag"><option value="">All tags</option>${tags.map(t=>`<option value="${esc(t)}">${esc(t)}</option>`).join("")}</select><span class="muted">${list.length} entries</span></div><div class="entry-grid" id="category-entries">${list.map(card).join("")||`<div class="empty-state"><h3>No entries yet</h3><p>Create the first page in this section.</p></div>`}</div>`;
 const filter=()=>{const q=norm($("#category-search").value),tag=$("#category-tag").value,shown=list.filter(r=>{const d=localized(r);return (!q||norm(r.title+" "+r.summary+" "+r.body+" "+d.title+" "+d.summary+" "+d.body).includes(q))&&(!tag||(localized(r).tags||[]).includes(tag))});$("#category-entries").innerHTML=shown.map(card).join("")||`<div class="empty-state"><h3>No matching entries</h3><p>Change the filter or add a new page.</p></div>`};
 $("#category-search").addEventListener("input",filter);$("#category-tag").addEventListener("change",filter);
}
function markdown(src){
 const lines=String(src||"").replace(/\r/g,"").split("\n");let html="",list=false,para=[];
 const inline=s=>{let x=esc(s);x=x.replace(/\[\[([^\]]+)\]\]/g,(_,v)=>{const a=v.split("|");return `<button class="wiki-link" data-wiki="${esc(a[0].trim())}">${esc((a[1]||a[0]).trim())}</button>`});x=x.replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g,(_,t,u)=>`<a href="${safeUrl(u)}" target="_blank" rel="noopener noreferrer">${t}</a>`);x=x.replace(/\*\*(.+?)\*\*/g,"<strong>$1</strong>").replace(/\*(.+?)\*/g,"<em>$1</em>").replace(/`(.+?)`/g,"<code>$1</code>");return x};
 const flush=()=>{if(para.length){html+=`<p>${para.map(inline).join("<br>")}</p>`;para=[]}},close=()=>{if(list){html+="</ul>";list=false}};
 for(const line of lines){const t=line.trim();if(!t){flush();close();continue}if(/^#{1,3}\s/.test(t)){flush();close();const n=t.match(/^#+/)[0].length;html+=`<h${n+1}>${inline(t.replace(/^#{1,3}\s/,""))}</h${n+1}>`;continue}if(/^[-*]\s/.test(t)){flush();if(!list){html+="<ul>";list=true}html+=`<li>${inline(t.replace(/^[-*]\s/,""))}</li>`;continue}if(/^>\s?/.test(t)){flush();close();html+=`<blockquote>${inline(t.replace(/^>\s?/,""))}</blockquote>`;continue}if(/^---+$/.test(t)){flush();close();html+="<hr>";continue}para.push(t)}
 flush();close();return html;
}
function tarotCardFilename(r){
 const major={"00":"Fool","01":"Magician","02":"High Priestess","03":"Empress","04":"Emperor","05":"Hierophant","06":"Lovers","07":"Chariot","08":"Strength","09":"Hermit","10":"Wheel of Fortune","11":"Justice","12":"Hanged Man","13":"Death","14":"Temperance","15":"Devil","16":"Tower","17":"Star","18":"Moon","19":"Sun","20":"Judgement","21":"World"};
 if(r.id.startsWith("tarot-major-")){const n=r.id.slice(-2);return `RWS Tarot ${n} ${major[n]}.jpg`}
 const m=r.id.match(/^tarot-(wands|cups|swords|pentacles)-([a-z]+)$/);if(!m)return "";
 const suit={wands:"Wands",cups:"Cups",swords:"Swords",pentacles:"Pents"}[m[1]],rank={ace:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,page:11,knight:12,queen:13,king:14}[m[2]];
 return rank?`${suit}${String(rank).padStart(2,"0")}.jpg`:"";
}
function tarotCardImage(r){const filename=tarotCardFilename(r);return `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(filename)}?width=420`}
function renderEntry(r){
 r=localized(r);
 const links=(r.links||[]).map(id=>records.find(x=>x.id===id)).filter(Boolean).map(localized);
 const titleLinks=[...String(r.body||"").matchAll(/\[\[([^\]]+)\]\]/g)].map(m=>findTitle(m[1].split("|")[0])).filter(Boolean);
 const backlinks=records.filter(x=>x.id!==r.id&&((x.links||[]).includes(r.id)||String(x.body||"").toLowerCase().includes("[["+norm(r.title)))).map(localized);
 const tags=(r.tags||[]).map(t=>`<span class="tag">${esc(t)}</span>`).join("");
 let visual="";
 if(r.kind==="rune")visual=`<div class="rune-glyph">${esc(r.meta?.glyph||"ᚠ")}</div>`;
 if(r.kind==="tarot"){const label=window.SG_LANG==="he"?`קלף ${r.title} מחפיסת ריידר־וייט־סמית׳`:`${r.title}, Rider–Waite–Smith tarot card`;visual=`<figure class="tarot-figure"><div class="tarot-card-art"><img src="${tarotCardImage(r)}" alt="${esc(label)}" loading="lazy" referrerpolicy="no-referrer"><span class="tarot-fallback">${esc(r.meta?.symbol||"✧")}</span></div><figcaption><a href="https://commons.wikimedia.org/wiki/Category:Rider-Waite-Smith_tarot_deck_(TaionWC)" target="_blank" rel="noopener noreferrer">${window.SG_LANG==="he"?"דימוי קלף: Wikimedia Commons":"Card image: Wikimedia Commons"} ↗</a></figcaption></figure>`}
 const meta=Object.entries(r.meta||{}).filter(([k,v])=>v&&typeof v!=="object"&&!["illustration","symbol"].includes(k)).slice(0,8);
 main.innerHTML=`<div class="entry-page"><div class="page-head"><div><p class="eyebrow">${esc(catName(r.category))} / Entry</p><div class="entry-toolbar"><button class="button secondary" data-route="#/category/${esc(r.category)}">← Back to section</button><button class="button secondary" data-edit="${esc(r.id)}">Edit</button><button class="button secondary" data-fav="${esc(r.id)}">${r.favorite?"★ Bookmarked":"☆ Bookmark"}</button><button class="button secondary" data-export-md="${esc(r.id)}">Export Markdown</button><button class="button danger" data-delete="${esc(r.id)}">Delete</button></div></div></div>
 <div class="entry-hero">${visual}<h1>${esc(r.title)}</h1><p class="entry-summary">${esc(r.summary||"")}</p><div class="entry-meta"><span class="tag">${esc(catName(r.category))}</span>${tags}<span class="tag">Updated ${fmtDate(r.updatedAt)}</span></div></div>
 <div class="entry-content-grid"><article class="prose-card">${markdown(r.body)}${r.attachments?.length?`<div class="attachment-grid">${r.attachments.map(a=>a.dataUrl?.startsWith("data:image/")?`<img src="${a.dataUrl}" alt="${esc(a.name||"Attached image")}">`:`<a href="${a.dataUrl||"#"}" download="${esc(a.name||"attachment")}">${esc(a.name||"Attachment")}</a>`).join("")}</div>`:""}</article>
 <aside class="entry-aside">${meta.length?`<section class="aside-card"><h3>Entry details</h3><ul>${meta.map(([k,v])=>`<li><strong>${esc(window.SG_LANG==="he"?(META_LABELS_HE[k]||k.replace(/([A-Z])/g," $1")):k.replace(/([A-Z])/g," $1"))}:</strong> ${esc(v)}</li>`).join("")}</ul></section>`:""}
 ${links.length||titleLinks.length?`<section class="aside-card"><h3>Related entries</h3>${[...new Map([...links,...titleLinks].map(x=>[x.id,x])).values()].slice(0,14).map(x=>`<button class="aside-link" data-entry="${esc(x.id)}">${esc(x.title)} ↗</button>`).join("")}</section>`:""}
 ${backlinks.length?`<section class="aside-card"><h3>Backlinks</h3>${backlinks.slice(0,14).map(x=>`<button class="aside-link" data-entry="${esc(x.id)}">${esc(x.title)} ↗</button>`).join("")}</section>`:""}
 ${r.sources?.length?`<section class="aside-card source-list"><h3>Sources &amp; references</h3>${r.sources.map(s=>/^https?:\/\//i.test(s)?`<a href="${safeUrl(s)}" target="_blank" rel="noopener noreferrer">${esc(s.replace(/^https?:\/\//,""))} ↗</a>`:`<p>${esc(sourceLabel(s))}</p>`).join("")}</section>`:""}</aside></div></div>`;
}
function renderMissing(){main.innerHTML=`<div class="empty-state"><h3>Page not found</h3><p>This entry may have been deleted or moved.</p><button class="button primary" data-route="#/library">Return to the library</button></div>`}
function personal(r){return !!r.isPersonal||r.category==="journal"}
function noteRow(r){return `<div class="note-row"><div data-entry="${esc(r.id)}"><h3>${esc(r.title)}</h3><p>${esc(catName(r.category))} · ${fmtDate(r.updatedAt)} · ${(r.tags||[]).slice(0,3).map(esc).join(" · ")}</p></div><div class="row-actions"><button class="button secondary" data-edit="${esc(r.id)}">Edit</button><button class="button secondary" data-entry="${esc(r.id)}">Open</button></div></div>`}
function notebookActions(){
 const he=window.SG_LANG==="he";
 return `<div class="book-actions">
 <button class="button primary" data-create="general">${he?"דף חדש":"Blank page"}</button>
 <button class="button secondary" data-create="general" data-page="finding">${he?"ממצא חדש":"New finding"}</button>
 <button class="button secondary" data-create="spells" data-page="ritual">${he?"תיעוד טקס":"Record a ritual"}</button></div>`;
}
function notebookShelf(){
 const he=window.SG_LANG==="he";
 const labels=he?["כל הדפים","ממצאים","טקסים","יומן"]:["All pages","Findings","Rituals","Journal"];
 return `<section class="book-shelf"><h2>${he?"המחברת שלי":"My notebook"}</h2>
 <div class="book-actions">${labels.map((name,i)=>`<button class="button secondary" data-section="${i}" aria-pressed="${i===0}">${name}</button>`).join("")}</div>
 <input type="search" id="book-query" aria-label="${he?"חיפוש במחברת":"Search notebook"}" placeholder="${he?"חפשי לפי כותרת, תוכן, תגית או מקור":"Search titles, text, tags or sources"}">
 <div id="book-pages" class="note-list"></div></section>`;
}
function bindNotebook(){
 const pages=records.filter(personal).sort((a,b)=>new Date(b.updatedAt)-new Date(a.updatedAt));
 const buttons=main.querySelectorAll("[data-section]");
 const query=$("#book-query");
 let section=0;
 function showPages(){
  const term=norm(query.value);
  const matches=pages.filter(r=>{
   const group=r.category==="spells"||r.meta?.page==="ritual"?2:r.category==="journal"?3:r.meta?.page==="finding"||r.category!=="general"?1:0;
   return (!section||section===group)&&norm([r.title,r.body,r.summary,...(r.tags||[]),...(r.sources||[])].join(" ")).includes(term);
  });
  $("#book-pages").innerHTML=matches.map(noteRow).join("")||`<p class="muted">${window.SG_LANG==="he"?(term?"אין דפים מתאימים":"כאן יופיעו הדפים שתכתבי."):(term?"No matching pages":"Your pages will appear here.")}</p>`;
 }
 buttons.forEach(button=>button.onclick=()=>{
  section=Number(button.dataset.section);
  buttons.forEach(item=>item.setAttribute("aria-pressed",String(item===button)));
  showPages();
 });
 query.oninput=showPages;
 showPages();
}
function renderMyNotes(){
 main.innerHTML=notebookActions()+notebookShelf();
 bindNotebook();
}
function renderJournal(){const list=records.filter(r=>r.category==="journal").sort((a,b)=>new Date(b.updatedAt)-new Date(a.updatedAt));main.innerHTML=head("Your space","Personal Journal","Daily entries, dreams, reflections, and seasonal observations stored locally in this browser.",`<button class="button primary" data-create="journal">＋ New journal entry</button>`)+`<div class="note-callout">Journal entries are not uploaded to Vercel. They remain in this browser’s IndexedDB unless you export them. Do not add private writing to public site files.</div>`+(list.length?`<div class="note-list">${list.map(noteRow).join("")}</div>`:`<div class="empty-state"><h3>A quiet page to begin</h3><p>Use a daily reflection or write freely.</p><button class="button primary" data-create="journal">Write an entry</button></div>`)}
function renderFavorites(){const list=records.filter(r=>r.favorite);main.innerHTML=head("Your space","Bookmarks","A quiet shelf for the entries you want to return to.")+(list.length?`<div class="entry-grid">${list.map(card).join("")}</div>`:`<div class="empty-state"><h3>No bookmarks yet</h3><p>Use the star on any entry to save it here.</p><button class="button primary" data-route="#/library">Browse the library</button></div>`)}
function renderGraph(){
 const nodes=records.filter(r=>r.category!=="journal").slice(0,80),w=900,h=560,cx=450,cy=270,rad=Math.min(230,100+nodes.length*1.1),pos={};
 nodes.forEach((n,i)=>{const a=i/nodes.length*Math.PI*2-Math.PI/2,ring=rad*(i%3===0?1:i%3===1?.72:.44);pos[n.id]={x:cx+Math.cos(a)*ring,y:cy+Math.sin(a)*ring}});
 let edges="";nodes.forEach(n=>(n.links||[]).forEach(id=>{if(pos[id])edges+=`<line class="graph-edge" x1="${pos[n.id].x}" y1="${pos[n.id].y}" x2="${pos[id].x}" y2="${pos[id].y}"/>`}));
 const circles=nodes.map(n=>{const d=localized(n),title=d.title||n.title;return `<g class="graph-node" data-entry="${esc(n.id)}" transform="translate(${pos[n.id].x},${pos[n.id].y})"><circle r="${n.category==="wheel"||n.category==="history"?7:5}"/><text x="10" y="3">${esc(title.length>22?title.slice(0,20)+"…":title)}</text></g>`}).join("");
 main.innerHTML=head("Connected knowledge","Knowledge Graph","Explore links between your entries. Select a node to open its page.")+`<div class="graph-wrap"><svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Interactive knowledge graph">${edges}${circles}</svg></div><p class="muted">The graph shows up to 80 entries. Use [[Entry title]] in a note or add titles in the Related entries field to connect pages.</p>`;
}
function renderSettings(){
 main.innerHTML=head("Your space","Data & Settings","Manage the local archive, create backups, and import an existing Obsidian vault.")+
 `<div class="storage-warning"><strong>Important: Vercel is public static hosting.</strong> The site files are public. Personal notes and journal entries saved in this browser are stored in IndexedDB and are not uploaded to Vercel. There is no server account, authentication, or cloud sync in this static version. Do not place private writing in uploaded HTML or JavaScript files.</div>
 <div class="settings-grid">
 <section class="settings-card"><p class="eyebrow">Personal ownership</p><h3>JSON backup</h3><p>Export all entries, bookmarks, personal notes, and attachments into one portable backup file.</p><div class="settings-actions"><button class="button primary" id="export-json">Export JSON</button><button class="button secondary" id="import-json-btn">Restore JSON</button></div></section>
 <section class="settings-card"><p class="eyebrow">Obsidian compatibility</p><h3>Markdown &amp; vault import</h3><p>Export your library as Markdown. Import an Obsidian ZIP archive or individual Markdown files. Wikilinks, tags, and folder paths are retained where possible.</p><div class="settings-actions"><button class="button primary" id="export-zip">Export library ZIP</button><button class="button secondary" id="import-vault-btn">Import Obsidian vault</button></div></section>
 <section class="settings-card"><p class="eyebrow">Appearance</p><h3>Reading environment</h3><p>Choose a dark forest interface or a light parchment interface. Your preference is saved in this browser.</p><div class="settings-actions"><button class="button secondary" id="theme-dark">Dark theme</button><button class="button secondary" id="theme-light">Light theme</button></div></section>
 <section class="settings-card"><p class="eyebrow">Local storage</p><h3>Archive status</h3><p>${records.length} entries stored in this browser.</p><p>IndexedDB · local to this browser and site origin.</p><div class="settings-actions"><button class="button secondary" id="export-markdown">Export Markdown files</button></div></section></div>
 <div class="section-block"><div class="section-title"><div><p>Before you upload</p><h2>Vercel deployment</h2></div></div><div class="paper-card"><h3>Static hosting notes</h3><p>The site is deployed from the GitHub repository to Vercel. The site works without a build step. PWA offline caching and installation require HTTPS and a first successful visit. Local notes are tied to the same browser, device, and site origin.</p><p>For a second device, export a JSON or ZIP backup on the first device and import it on the second.</p></div></div>`;
 $("#export-json").onclick=exportJSON;$("#import-json-btn").onclick=()=>$("#json-import").click();$("#export-zip").onclick=exportLibraryZip;$("#import-vault-btn").onclick=()=>$("#vault-import").click();$("#theme-dark").onclick=()=>setTheme("dark");$("#theme-light").onclick=()=>setTheme("light");$("#export-markdown").onclick=exportMarkdownZip;
}
function setTheme(t){document.documentElement.dataset.theme=t;localStorage.setItem("sg-theme",t);$("#theme-toggle").textContent=t==="dark"?"◐":"◑";toast(t==="dark"?"Dark theme selected":"Light theme selected")}
function setupTheme(){
 const theme=localStorage.getItem("sg-theme")||"dark";
 document.documentElement.dataset.theme=theme;
 $("#theme-toggle").textContent=theme==="dark"?"◐":"◑";
 $("#theme-toggle").onclick=()=>setTheme(document.documentElement.dataset.theme==="dark"?"light":"dark");
}
function templateText(t){
 const date=new Date().toLocaleDateString("sv-SE"),templates={
 "Seasonal festival":"# Historical background\n\n# Seasonal symbolism\n\n# Traditions and sources\n\n# Contemporary practice\n\n# Plants and associations\n\n# Personal observance\n\n# Journal prompts\n",
 "Lunar phase":"# Phase and date\n\n# Astronomical observation\n\n# Traditional or contemporary associations\n\n# Reflection\n\n# Journal prompt\n",
 "Rune":"# Rune and pronunciation\n\n# Historical linguistic evidence\n\n# Reconstructed name and meaning\n\n# Modern divination interpretation\n\n# Personal notes\n",
 "Tarot card":"# Card and deck\n\n# Upright interpretation\n\n# Reversed interpretation\n\n# Imagery and symbolism\n\n# Historical / deck context\n\n# Personal interpretation\n",
 "Spell / ritual":"# Purpose\n\n# Source type: historical / folklore / contemporary / personal\n\n# Materials\n\n# Instructions\n\n# Timing or lunar association\n\n# Safety\n\n# Personal notes\n",
 "Plant / herb":"# Common and scientific names\n\n# Botanical identification\n\n# Historical and folkloric associations\n\n# Contemporary symbolic correspondences\n\n# Traditional uses (with source)\n\n# Safety and toxicity\n\n# References\n",
 "Stone / crystal":"# Identification and mineral composition\n\n# Geological context\n\n# Folklore and symbolic associations\n\n# Care instructions\n\n# Safety\n\n# Sources\n",
 "Book / research note":"# Author and publication details\n\n# Overview\n\n# Chapter notes\n\n# Brief quotations and page references\n\n# Personal reflections\n\n# Claims to verify\n\n# Related entries\n\n# Bibliography\n",
 "Daily journal":`# Date: ${date}\n\n## What did I notice in the world today?\n\n## What am I grateful for?\n\n## What felt meaningful?\n\n## Mood and energy\n\n## A small intention for tomorrow\n`,
 "Dream journal":`# Date: ${date}\n\n## What do I remember?\n\n## Feelings and themes\n\n## Possible personal interpretations (not predictions)\n\n## Questions to revisit\n`,
 "Ritual record":`# Date: ${date}\n\n## Ritual or practice\n\n## Intention\n\n## Source: historical / modern / personal\n\n## Materials\n\n## What did I do?\n\n## What did I notice?\n\n## Practical follow-up\n`
 };
 if(window.SG_LANG==="he"){
  const heTemplates={
   "Seasonal festival":"# רקע היסטורי\n\n# סמליות עונתית\n\n# מסורות ומקורות\n\n# תרגול בן זמננו\n\n# צמחים וזיקות\n\n# ציון אישי\n\n# שאלות לכתיבה\n",
   "Lunar phase":"# מופע הירח ותאריך\n\n# תצפית אסטרונומית\n\n# משמעויות מסורתיות או עכשוויות\n\n# התבוננות\n\n# שאלה ליומן\n",
   "Rune":"# הרונה והגייתה\n\n# עדויות לשוניות היסטוריות\n\n# שם ומשמעות משוחזרים\n\n# פרשנות ניבוי מודרנית\n\n# הערות אישיות\n",
   "Tarot card":"# קלף וחפיסה\n\n# פרשנות כשהקלף זקוף\n\n# פרשנות כשהקלף הפוך\n\n# דימויים וסמליות\n\n# הקשר היסטורי או הקשר החפיסה\n\n# פרשנות אישית\n",
   "Spell / ritual":"# מטרה\n\n# סוג המקור: היסטורי / פולקלור / עכשווי / אישי\n\n# חומרים\n\n# הוראות\n\n# תזמון או זיקה לירח\n\n# בטיחות\n\n# הערות אישיות\n",
   "Plant / herb":"# שמות נפוצים ומדעיים\n\n# זיהוי בוטני\n\n# משמעויות היסטוריות ופולקלוריות\n\n# הקבלות סמליות עכשוויות\n\n# שימושים מסורתיים (עם מקור)\n\n# בטיחות ורעילות\n\n# מקורות\n",
   "Stone / crystal":"# זיהוי והרכב מינרלי\n\n# הקשר גאולוגי\n\n# פולקלור ומשמעויות סמליות\n\n# הוראות טיפול\n\n# בטיחות\n\n# מקורות\n",
   "Book / research note":"# פרטי המחברת והפרסום\n\n# סקירה\n\n# הערות לפי פרקים\n\n# ציטוטים קצרים ומספרי עמודים\n\n# מחשבות אישיות\n\n# טענות לבדיקה\n\n# רשומות קשורות\n\n# ביבליוגרפיה\n",
   "Daily journal":"# תאריך: "+date+"\n\n## מה שמתי לב אליו בעולם היום?\n\n## על מה אני מודה?\n\n## מה היה משמעותי?\n\n## מצב רוח ואנרגיה\n\n## כוונה קטנה למחר\n",
   "Dream journal":"# תאריך: "+date+"\n\n## מה אני זוכרת?\n\n## רגשות ונושאים\n\n## פרשנויות אישיות אפשריות (לא תחזיות)\n\n## שאלות לחזור אליהן\n",
   "Ritual record":"# תאריך: "+date+"\n\n## טקס או תרגול\n\n## כוונה\n\n## מקור: היסטורי / מודרני / אישי\n\n## חומרים\n\n## מה עשיתי?\n\n## מה שמתי לב אליו?\n\n## צעד מעשי להמשך\n"
  };
  return heTemplates[t]||templates[t]||"";
 }
 return templates[t]||"";
}
function fillEditorOptions(){
 $("#entry-category").innerHTML=Object.entries(CATS).map(([k,v])=>`<option value="${k}">${esc(v[0])}</option>`).join("");
 const t=["None","Seasonal festival","Lunar phase","Rune","Tarot card","Spell / ritual","Plant / herb","Stone / crystal","Book / research note","Daily journal","Dream journal","Ritual record"];
 $("#entry-template").innerHTML=t.map(x=>`<option value="${esc(x)}">${esc(x)}</option>`).join("");
}
let draftKey, pageType, pendingDraft;
function flushNotebookDraft(){
 if(!pendingDraft)return;
 clearTimeout(draftTimer);
 const {key,draft}=pendingDraft;
 pendingDraft=null;
 return putKV(key,draft);
}
editor.addEventListener("close",flushNotebookDraft);
window.addEventListener("pagehide",flushNotebookDraft);
async function openEditor(category="general",r=null,page=""){
 pageType=r?.meta?.page||page;
 draftKey="draft:"+(r?"edit:"+r.id:"new:"+(page||category));
 pendingAttachments=r?.attachments?[...r.attachments]:[];$("#editor-title").textContent=r?"Edit entry":"Create an entry";
 $("#entry-title").value=r?.title||"";$("#entry-category").value=r?.category||category;$("#entry-summary").value=r?.summary||"";$("#entry-body").value=r?.body||"";
 $("#entry-tags").value=(r?.tags||[]).join(", ");$("#entry-links").value=(r?.links||[]).map(id=>records.find(x=>x.id===id)?.title).filter(Boolean).join(", ");
 $("#entry-sources").value=(r?.sources||[]).join("\n");$("#entry-mood").value=r?.meta?.mood||"";$("#entry-season").value=r?.meta?.season||"";
 $("#entry-files").value="";$("#entry-template").value="None";
 $("#draft-status").textContent="A local draft is saved while you edit.";
 $("#save-entry").dataset.editId=r?.id||"";renderAttachments();editor.showModal();
 const key=draftKey;
 const draft=await getKV(key);
 const legacy=!draft&&!r&&!page?await getKV("draft"):null;
 if(key!==draftKey||!editor.open)return;
 const saved=draft||(legacy?.category===category?legacy:null);
 if(saved){
  for(const field of ["title","category","body","summary","tags","links","sources","mood","season"]){
   if(saved[field]!=null)$("#entry-"+field).value=saved[field];
  }
  pendingAttachments=saved.attachments||pendingAttachments;
  renderAttachments();
  $("#draft-status").textContent=window.SG_LANG==="he"?"הטיוטה שוחזרה":"Draft restored";
  if(legacy){await putKV(key,legacy);await putKV("draft",null)}
 }else if(!r&&page){
  const headings=window.SG_LANG==="he"?["מה גיליתי","מקורות ועדויות","הפרשנות שלי","מה עוד לבדוק"]:["What I found","Sources and evidence","My interpretation","Open questions"];
  $("#entry-body").value=page==="ritual"?templateText("Ritual record"):headings.map(h=>"## "+h+"\n\n").join("");
 }
}
function renderAttachments(){$("#attachment-list").innerHTML=pendingAttachments.map((a,i)=>`<span class="attachment-chip">${esc(a.name||"Attachment")} <button type="button" data-remove-attachment="${i}">×</button></span>`).join("")}
function fileData(file){return new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result);r.onerror=()=>rej(r.error);r.readAsDataURL(file)})}
$("#entry-files").addEventListener("change",async e=>{for(const f of Array.from(e.target.files||[])){if(f.size>8*1024*1024){toast("Files larger than 8 MB are skipped.");continue}pendingAttachments.push({name:f.name,type:f.type,dataUrl:await fileData(f)})}renderAttachments();scheduleDraft();e.target.value=""});
function draftData(){return {attachments:[...pendingAttachments],mood:$("#entry-mood").value,season:$("#entry-season").value,category:$("#entry-category").value,title:$("#entry-title").value,summary:$("#entry-summary").value,body:$("#entry-body").value,tags:$("#entry-tags").value,links:$("#entry-links").value,sources:$("#entry-sources").value,savedAt:Date.now()}}
function scheduleDraft(){
 clearTimeout(draftTimer);
 const draft=draftData(),key=draftKey;
 pendingDraft={draft,key};
 $("#draft-status").textContent="Saving draft…";
 draftTimer=setTimeout(async()=>{
  await flushNotebookDraft();
  if(key!==draftKey)return;
  $("#draft-status").textContent="Draft saved locally.";
 },650);
}
$("#editor-form").addEventListener("input",scheduleDraft);
async function saveEditor(){
 const title=$("#entry-title").value.trim();if(!title){toast("Please give this entry a title.");$("#entry-title").focus();return}
 clearTimeout(draftTimer);
 pendingDraft=null;
 const id=$("#save-entry").dataset.editId||slug(title)+"-"+Date.now().toString(36),old=records.find(r=>r.id===id),cat=$("#entry-category").value;
 const names=$("#entry-links").value.split(",").map(s=>s.trim()).filter(Boolean),links=names.map(n=>findTitle(n)?.id).filter(Boolean);
 const tags=$("#entry-tags").value.split(",").map(s=>s.trim()).filter(Boolean);
 const r={...(old||{}),id,title,category:cat,summary:$("#entry-summary").value.trim(),body:$("#entry-body").value,tags,links,
 sources:$("#entry-sources").value.split("\n").map(s=>s.trim()).filter(Boolean),attachments:pendingAttachments,
 updatedAt:new Date().toISOString(),createdAt:old?.createdAt||new Date().toISOString(),favorite:old?.favorite||false,isPersonal:old?.isPersonal??true,
 kind:old?.kind||"note",meta:{...(old?.meta||{}),mood:$("#entry-mood").value,season:$("#entry-season").value}};
 r.meta.page=pageType;await putRecord(r);await putKV(draftKey,null);await refresh();editor.close();toast("Entry saved in this browser.");go("#/entry/"+encodeURIComponent(id));
}
$("#save-entry").onclick=saveEditor;$("#close-editor").onclick=()=>editor.close();$("#cancel-editor").onclick=()=>editor.close();
function askConfirm(title,copy,action){$("#confirm-title").textContent=title;$("#confirm-copy").textContent=copy;confirmAction=action;$("#confirm-dialog").showModal()}
$("#confirm-close").onclick=()=>$("#confirm-dialog").close();$("#confirm-cancel").onclick=()=>$("#confirm-dialog").close();
$("#confirm-yes").onclick=async()=>{if(confirmAction)await confirmAction();confirmAction=null;$("#confirm-dialog").close()};
async function toggleFavorite(id){const r=records.find(x=>x.id===id);if(!r)return;r.favorite=!r.favorite;await putRecord(r);await refresh();toast(r.favorite?"Added to bookmarks":"Removed from bookmarks");renderRoute()}
async function removeEntry(id){const r=records.find(x=>x.id===id);if(!r)return;askConfirm("Delete this entry?",`“${r.title}” will be removed from this browser’s local archive.`,async()=>{await deleteRecord(id);await refresh();toast("Entry deleted.");go("#/my-notes")})}
function parseFrontmatter(text){let tags=[],body=text;const m=text.match(/^---\s*\n([\s\S]*?)\n---\s*\n?/);if(m){body=text.slice(m[0].length);const t=m[1].match(/tags\s*:\s*(?:\[(.*?)\]|([\s\S]*?)(?=\n\w|\s*$))/i);if(t)tags=(t[1]||t[2]||"").split(/[,\n-]+/).map(x=>x.replace(/['"]/g,"").trim()).filter(Boolean)}return {tags,body}}
function inferCategory(path){const p=norm(path);if(/tarot|טארוט/.test(p))return"tarot";if(/rune|ogham|רונות|אוגם/.test(p))return"runes";if(/wheel|season|חגים|עונות/.test(p))return"wheel";if(/moon|ירח/.test(p))return"moon";if(/spell|ritual|כישוף|טקס/.test(p))return"spells";if(/plant|herb|tree|צמחים|עצים/.test(p))return"plants";if(/stone|crystal|אבנים/.test(p))return"stones";if(/myth|deit|אלוה|מיתולוגיה/.test(p))return"mythology";if(/history|היסטוריה/.test(p))return"history";if(/book|ספרייה|ספרים/.test(p))return"books";if(/journal|יומן/.test(p))return"journal";if(/practice|תרגול/.test(p))return"traditions";return"general"}
function markdownRecord(name,text,path=""){const f=parseFrontmatter(text),h=f.body.match(/^#\s+(.+)$/m),title=h?h[1].trim():name.replace(/\.(md|markdown)$/i,"").replace(/[_-]/g," ");return {id:slug(title)+"-"+Math.random().toString(36).slice(2,6),title,category:inferCategory(path||name),summary:"Imported from an Obsidian Markdown file.",body:f.body,tags:f.tags,links:[],sources:[],kind:"imported",meta:{sourcePath:path||name},attachments:[],favorite:false,isPersonal:true,createdAt:new Date().toISOString(),updatedAt:new Date().toISOString(),_linkNames:[...f.body.matchAll(/\[\[([^\]]+)\]\]/g)].map(m=>m[1].split("|")[0].trim())}}
function crc32(b){let c=0xffffffff;for(let i=0;i<b.length;i++){c^=b[i];for(let j=0;j<8;j++)c=(c>>>1)^((c&1)?0xedb88320:0)}return(c^0xffffffff)>>>0}
function u16(n){return new Uint8Array([n&255,(n>>>8)&255])}function u32(n){return new Uint8Array([n&255,(n>>>8)&255,(n>>>16)&255,(n>>>24)&255])}
function concat(parts){const n=parts.reduce((a,b)=>a+b.length,0),o=new Uint8Array(n);let p=0;for(const b of parts){o.set(b,p);p+=b.length}return o}
function zipStore(files){
 const enc=new TextEncoder(),locals=[],centrals=[];let offset=0;const d=new Date(),tm=(d.getHours()<<11)|(d.getMinutes()<<5)|(Math.floor(d.getSeconds()/2)),dt=((d.getFullYear()-1980)<<9)|((d.getMonth()+1)<<5)|d.getDate();
 for(const f of files){const name=enc.encode(f.name),data=typeof f.data==="string"?enc.encode(f.data):new Uint8Array(f.data),crc=crc32(data);
 const l=concat([u32(0x04034b50),u16(20),u16(0x0800),u16(0),u16(tm),u16(dt),u32(crc),u32(data.length),u32(data.length),u16(name.length),u16(0),name,data]);locals.push(l);
 const c=concat([u32(0x02014b50),u16(20),u16(20),u16(0x0800),u16(0),u16(tm),u16(dt),u32(crc),u32(data.length),u32(data.length),u16(name.length),u16(0),u16(0),u16(0),u16(0),u32(0),u32(offset),name]);centrals.push(c);offset+=l.length}
 const lb=concat(locals),cb=concat(centrals),end=concat([u32(0x06054b50),u16(0),u16(0),u16(files.length),u16(files.length),u32(cb.length),u32(lb.length),u16(0)]);
 return new Blob([lb,cb,end],{type:"application/zip"});
}
function dataUrlBytes(url){const b=atob(url.split(",")[1]||""),a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return a}
function toMarkdown(r){const fm=`---\ntitle: ${JSON.stringify(r.title)}\ncategory: ${r.category}\ntags: [${(r.tags||[]).map(t=>JSON.stringify(t)).join(", ")}]\n---\n\n`,related=(r.links||[]).map(id=>records.find(x=>x.id===id)?.title).filter(Boolean);return fm+`# ${r.title}\n\n${r.summary||""}\n\n${r.body||""}\n\n${related.length?"## Related entries\n\n"+related.map(t=>"- [["+t+"]] ").join("\n"):""}`}
async function exportJSON(){download(new Blob([JSON.stringify({app:"The Silver Grove",version:1,exportedAt:new Date().toISOString(),records},null,2)],{type:"application/json"}),"silver-grove-backup.json");toast("JSON backup prepared.")}
async function exportLibraryZip(){const files=[{name:"silver-grove-backup.json",data:JSON.stringify({app:"The Silver Grove",version:1,exportedAt:new Date().toISOString(),records},null,2)}];for(const r of records){files.push({name:`Book-of-Shadows/${r.category}/${slug(r.title)}.md`,data:toMarkdown(r)});(r.attachments||[]).forEach((a,i)=>{if(a.dataUrl?.startsWith("data:"))files.push({name:`Book-of-Shadows/_attachments/${slug(r.title)}-${i}-${(a.name||"attachment").replace(/[^a-z0-9._-]/gi,"_")}`,data:dataUrlBytes(a.dataUrl)})})}download(zipStore(files),"the-silver-grove-library.zip");toast("Library ZIP prepared.")}
async function exportMarkdownZip(){const files=records.map(r=>({name:`Book-of-Shadows/${r.category}/${slug(r.title)}.md`,data:toMarkdown(r)}));download(zipStore(files),"silver-grove-markdown-export.zip");toast("Markdown export prepared.")}
async function exportOne(id){const r=records.find(x=>x.id===id);if(r)download(new Blob([toMarkdown(r)],{type:"text/markdown;charset=utf-8"}),slug(r.title)+".md")}
async function restoreJSON(file){const data=JSON.parse(await file.text()),list=Array.isArray(data)?data:data.records;if(!Array.isArray(list))throw new Error("This file does not contain a Silver Grove backup.");askConfirm("Restore this backup?",`Import ${list.length} entries into this browser. Existing entries with matching IDs will be replaced.`,async()=>{for(const r of list)if(r?.id&&r?.title)await putRecord({...r,isPersonal:r.isPersonal??true,updatedAt:r.updatedAt||new Date().toISOString()});await refresh();toast(`Restored ${list.length} entries.`);go("#/my-notes")})}
async function unzipFile(file){
 const bytes=new Uint8Array(await file.arrayBuffer()),v=new DataView(bytes.buffer);let end=-1;
 for(let i=bytes.length-22;i>=Math.max(0,bytes.length-65557);i--)if(v.getUint32(i,true)===0x06054b50){end=i;break}
 if(end<0)throw new Error("This ZIP archive could not be read.");
 const count=v.getUint16(end+10,true);let p=v.getUint32(end+16,true),out=[];
 for(let i=0;i<count;i++){if(v.getUint32(p,true)!==0x02014b50)break;const flags=v.getUint16(p+8,true),method=v.getUint16(p+10,true),size=v.getUint32(p+20,true),nl=v.getUint16(p+28,true),el=v.getUint16(p+30,true),cl=v.getUint16(p+32,true),lo=v.getUint32(p+42,true);
 const nb=bytes.slice(p+46,p+46+nl),name=new TextDecoder("utf-8",{fatal:false}).decode(nb),ln=v.getUint16(lo+26,true),le=v.getUint16(lo+28,true),start=lo+30+ln+le;let data=bytes.slice(start,start+size);
 if(method===8){if(!window.DecompressionStream)throw new Error("This browser cannot decompress ZIP entries. Try selecting Markdown files individually.");const ds=new DecompressionStream("deflate-raw");data=new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(ds)).arrayBuffer())}
 else if(method!==0){p+=46+nl+el+cl;continue}
 out.push({name,data});p+=46+nl+el+cl;
 }return out;
}
async function importVault(fileList){
 const fs=Array.from(fileList);let imported=[];
 for(const f of fs){
  if(/\.zip$/i.test(f.name)){
   const z=await unzipFile(f),images=new Map(z.filter(x=>/\.(png|jpe?g|gif|webp)$/i.test(x.name)).map(x=>[x.name.split("/").pop(),x.data]));
   for(const x of z.filter(x=>/\.md$/i.test(x.name)&&!x.name.includes("__MACOSX/"))){
    const text=new TextDecoder("utf-8",{fatal:false}).decode(x.data),r=markdownRecord(x.name,text,x.name);
    const embeds=[...text.matchAll(/!\[\[([^\]]+)\]\]/g)].map(m=>m[1].split("|")[0].split("/").pop());
    for(const n of embeds){const b=images.get(n);if(b){const mime=/\.jpe?g$/i.test(n)?"image/jpeg":/\.webp$/i.test(n)?"image/webp":"image/png";r.attachments.push({name:n,type:mime,dataUrl:await fileData(new Blob([b],{type:mime}))})}}
    imported.push(r);
   }
  }else if(/\.md$/i.test(f.name)||/\.markdown$/i.test(f.name))imported.push(markdownRecord(f.name,await f.text(),f.webkitRelativePath||f.name));
 }
 if(!imported.length){toast("No Markdown entries were found.");return}
 const nameMap=new Map(imported.map(r=>[norm(r.title),r.id]));
 for(const r of imported){r.links=(r._linkNames||[]).map(n=>nameMap.get(norm(n))||findTitle(n)?.id).filter(Boolean);delete r._linkNames;await putRecord(r)}
 await refresh();toast(`Imported ${imported.length} Markdown entries.`);go("#/my-notes");
}
$("#json-import").addEventListener("change",async e=>{const f=e.target.files?.[0];if(f)try{await restoreJSON(f)}catch(err){toast("Import failed: "+err.message)}e.target.value=""});
$("#vault-import").addEventListener("change",async e=>{try{await importVault(e.target.files||[])}catch(err){toast("Vault import failed: "+err.message)}e.target.value=""});

function searchResults(q){const box=$("#search-results");if(!q.trim()){box.hidden=true;box.innerHTML="";return}const n=norm(q),found=records.filter(r=>{const d=localized(r);return norm([r.title,r.summary,r.body,(r.tags||[]).join(" "),d.title,d.summary,d.body,(d.tags||[]).join(" ")].join(" ")).includes(n)}).slice(0,9);box.hidden=false;box.innerHTML=found.length?found.map(r=>{const d=localized(r);return `<button class="search-result" data-entry="${esc(r.id)}"><strong>${esc(d.title)}</strong><small>${esc(catName(r.category))} · ${esc(d.summary||"")}</small></button>`}).join(""):`<div class="search-result"><strong>No matches</strong><small>Try another search term.</small></div>`}
$("#global-search").addEventListener("input",e=>searchResults(e.target.value));
$("#global-search").addEventListener("keydown",event=>{
 if(event.key==="Enter"&&!$("#search-results").hidden){
  $(".search-result[data-entry]")?.click();
 }
 if(event.key==="Escape"){
  $("#search-results").hidden=true;
  event.target.blur();
 }
});
document.addEventListener("keydown",e=>{if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==="k"){e.preventDefault();$("#global-search").focus()}});
$("#mobile-menu").onclick=()=>{const open=$("#sidebar").classList.toggle("open");$("#mobile-menu").setAttribute("aria-expanded",String(open))};
$("#quick-add").onclick=()=>openEditor("general");
document.addEventListener("click",async e=>{
 if(!e.target.closest(".search-box"))$("#search-results").hidden=true;
 const fav=e.target.closest("[data-fav]");if(fav){e.stopPropagation();await toggleFavorite(fav.dataset.fav);return}
 const edit=e.target.closest("[data-edit]");if(edit){const r=records.find(x=>x.id===edit.dataset.edit);if(r)await openEditor(r.category,r);return}
 const del=e.target.closest("[data-delete]");if(del){await removeEntry(del.dataset.delete);return}
 const md=e.target.closest("[data-export-md]");if(md){await exportOne(md.dataset.exportMd);return}
 const att=e.target.closest("[data-remove-attachment]");if(att){pendingAttachments.splice(Number(att.dataset.removeAttachment),1);renderAttachments();scheduleDraft();return}
 const create=e.target.closest("[data-create]");if(create){await openEditor(create.dataset.create,null,create.dataset.page);return}
 const route=e.target.closest("[data-route]");if(route){go(route.dataset.route);return}
 const cat=e.target.closest("[data-category]");if(cat){go("#/category/"+cat.dataset.category);return}
 const wiki=e.target.closest("[data-wiki]");if(wiki){const r=findTitle(wiki.dataset.wiki);if(r)go("#/entry/"+encodeURIComponent(r.id));else toast("No entry found for “"+wiki.dataset.wiki+"”.");return}
 const entry=e.target.closest("[data-entry]");
 if(entry){
  if(entry.closest("#search-results")){
   $("#global-search").value="";
   $("#search-results").hidden=true;
  }
  go("#/entry/"+encodeURIComponent(entry.dataset.entry));
 }
});
$("#entry-template").addEventListener("change",()=>{
 const template=$("#entry-template").value;
 if(template==="None"||$("#entry-body").value.trim())return;
 $("#entry-body").value=templateText(template);
 scheduleDraft();
});
$("#editor-form").addEventListener("submit",e=>e.preventDefault());
$("#editor-dialog").addEventListener("click",e=>{if(e.target===editor)editor.close()});
$("#confirm-dialog").addEventListener("click",e=>{if(e.target===$("#confirm-dialog"))$("#confirm-dialog").close()});
window.addEventListener("hashchange",()=>{
 renderRoute();
 window.scrollTo(0,0);
});
let translationRefreshTimer;window.addEventListener("sg:languagechange",()=>{if(db)renderRoute()});window.addEventListener("sg:recordtranslated",()=>{if(window.SG_LANG!=="he"||!db)return;clearTimeout(translationRefreshTimer);translationRefreshTimer=setTimeout(renderRoute,500)});window.addEventListener("sg:translationerror",()=>{if(window.SG_LANG==="he")toast("לא הצלחתי לטעון את התרגום. בדקי את חיבור האינטרנט ונסי שוב.")});
async function init(){
 try{db=await openDB();await migrateArchive();await refresh();$("#storage-status").textContent=records.length+" entries · this browser";$("#footer-date").textContent=new Intl.DateTimeFormat(window.SG_LANG==="he"?"he-IL":"en-US",{dateStyle:"medium",timeZone:"Asia/Jerusalem"}).format(new Date());fillEditorOptions();setupTheme();renderRoute();if("serviceWorker"in navigator&&location.protocol!=="file:")navigator.serviceWorker.register("./sw.js").catch(()=>{})}
 catch(err){$("#storage-status").textContent="Storage unavailable";main.innerHTML=`<div class="empty-state"><h3>Local storage is unavailable</h3><p>${esc(err.message||"Your browser could not open IndexedDB.")} Try a modern browser or allow site storage.</p></div>`}
}
init();
})();
