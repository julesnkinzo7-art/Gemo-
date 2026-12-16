import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL = "https://ejbkvpvcfktffcrzhhjh.supabase.co";
const SUPABASE_KEY = "sb_publishable_XYgRwxgBh09R_7WkfwOlRA_dZWKu0cT";
const db = createClient(SUPABASE_URL, SUPABASE_KEY);
const $ = (id) => document.getElementById(id);
let activeUser = null;
let transactionsCache = [];
let usageRange = "week";

function node(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined) el.textContent = text;
  return el;
}
function initials(value) {
  return String(value || "G").trim().split(/\s+/).slice(0,2).map(x=>x[0]||"").join("").toUpperCase() || "G";
}
function showNote(message) {
  const existing = $("toast");
  if (existing) {
    existing.textContent = message;
    existing.classList.add("show");
    setTimeout(()=>existing.classList.remove("show"), 3000);
  }
}
function stat(label,value) {
  const box=node("div","profile-overview-stat");
  box.append(node("small","",label),node("b","",String(value)));
  return box;
}
function buildProfileCard() {
  const grid=document.querySelector("#settingsView .settings-grid");
  if(!grid || $("profileOverview")) return;
  const card=node("section","settings-card profile-overview-card gemo-reveal");
  card.id="profileOverview";
  const inner=node("div","profile-overview-inner");
  const top=node("div","profile-overview-top");
  const avatar=node("div","profile-overview-avatar","G");avatar.id="profileOverviewAvatar";
  const titleWrap=node("div","");
  titleWrap.append(node("div","profile-overview-kicker","GEMO IDENTITY"),node("div","profile-overview-name","Ton espace personnel")); 
  titleWrap.lastChild.id="profileOverviewName";
  const email=node("div","profile-overview-email","Connecte-toi pour synchroniser ton profil");email.id="profileOverviewEmail";
  titleWrap.append(email);
  const plan=node("div","profile-overview-plan","FREE");plan.id="profileOverviewPlan";
  top.append(avatar,titleWrap,plan);
  const stats=node("div","profile-overview-stats");
  stats.append(stat("PROJETS","—"),stat("CRÉDITS RESTANTS","—"),stat("CRÉDITS UTILISÉS","—"),stat("ANCIENNETÉ","—"));
  ["profileProjectCount","profileCredits","profileCreditsUsed","profileMemberSince"].forEach((id,i)=>{stats.children[i].lastChild.id=id;});
  const foot=node("div","profile-overview-foot","Tes projets, préférences et crédits restent associés à ton compte Gemo.");
  inner.append(top,stats,foot);card.append(inner);grid.prepend(card);
}
function buildBillingCard() {
  const grid=document.querySelector("#settingsView .settings-grid");
  if(!grid || $("billingCard")) return;
  const card=node("section","settings-card billing-card gemo-reveal");card.id="billingCard";
  card.append(node("h3","","Paiements & facturation"));
  const provider=node("div","billing-provider");
  provider.append(node("div","billing-mark","CINET"),(()=>{const wrap=node("div","");wrap.append(node("b","","CinetPay"),node("small","","Mobile Money & cartes bancaires en RDC"));return wrap;})());
  const status=node("div","billing-status");status.append(node("i",""),document.createTextNode("CONFIGURATION REQUISE"));
  const copy=node("p","billing-note","Le connecteur CinetPay est prévu pour les paiements locaux. L'encaissement n'est pas activé : il faut un compte marchand vérifié, les clés côté serveur et la vérification du webhook avant de vendre Premium.");
  const button=node("button","secondary-btn wide","Paiement non configuré");button.type="button";button.disabled=true;
  card.append(provider,status,copy,button);
  const note=node("p","note","La configuration du compte marchand doit être réalisée par un adulte responsable, conformément aux conditions du prestataire. Aucun secret de paiement ne doit être placé dans le navigateur ou GitHub.");
  card.append(note);grid.append(card);
}
function renderProfile(user,profile,projectCount,transactions) {
  const display= user?.user_metadata?.display_name || user?.user_metadata?.full_name || user?.email?.split("@")[0] || "Membre Gemo";
  const spent=(transactions||[]).filter(x=>Number(x.amount)<0).reduce((s,x)=>s+Math.abs(Number(x.amount)||0),0);
  if($("profileOverviewName")) $("profileOverviewName").textContent=display;
  if($("profileOverviewEmail")) $("profileOverviewEmail").textContent=user?.email||"Adresse e-mail non disponible";
  if($("profileOverviewAvatar")) $("profileOverviewAvatar").textContent=initials(display);
  if($("profileOverviewPlan")) $("profileOverviewPlan").textContent=!user?"VISITEUR":profile?.plan==="paid"?"PREMIUM":"PLAN GRATUIT";
  if($("profileProjectCount")) $("profileProjectCount").textContent=String(projectCount??0);
  if($("profileCredits")) $("profileCredits").textContent=profile?.credits!=null?String(profile.credits):user?"0":"—";
  if($("profileCreditsUsed")) $("profileCreditsUsed").textContent=String(spent);
  const created=profile?.created_at||user?.created_at;
  if($("profileMemberSince")) $("profileMemberSince").textContent=created?new Date(created).toLocaleDateString("fr-FR",{month:"short",year:"numeric"}):"—";
}
async function syncAccount() {
  buildProfileCard();buildBillingCard();
  const {data:{session}}=await db.auth.getSession();
  activeUser=session?.user||null;
  if(!activeUser){renderProfile(null,null,0,[]);return;}
  const [profileResult,projectsResult,transactionsResult]=await Promise.all([
    db.from("profiles").select("credits,plan,created_at,theme").eq("id",activeUser.id).maybeSingle(),
    db.from("user_projects").select("id",{count:"exact",head:true}).eq("user_id",activeUser.id),
    db.from("credit_transactions").select("amount,reason,created_at").eq("user_id",activeUser.id).order("created_at",{ascending:false}).limit(250)
  ]);
  if(profileResult.error) console.warn("Gemo profile summary unavailable",profileResult.error.message);
  if(projectsResult.error) console.warn("Gemo project count unavailable",projectsResult.error.message);
  transactionsCache=transactionsResult.data||[];
  renderProfile(activeUser,profileResult.data,projectsResult.count??0,transactionsCache);
}
function getStart(range) {
  const now=new Date();
  if(range==="day") return new Date(now.getTime()-24*60*60*1000);
  if(range==="month") return new Date(now.getTime()-30*24*60*60*1000);
  return new Date(now.getTime()-7*24*60*60*1000);
}
function bucketLabel(date,range) {
  if(range==="day") return date.toLocaleTimeString("fr-FR",{hour:"2-digit"});
  return date.toLocaleDateString("fr-FR",{weekday:range==="week"?"short":undefined,day:"2-digit"});
}
function chartData(range) {
  const now=new Date(), start=getStart(range);
  if(range==="day") {
    const arr=Array.from({length:12},(_,i)=>({label:String((i*2+Math.floor(start.getHours()/2)*2)%24).padStart(2,"0")+"h",value:0}));
    for(const tx of transactionsCache){const d=new Date(tx.created_at);if(d>=start&&d<=now&&Number(tx.amount)<0){const idx=Math.min(11,Math.max(0,Math.floor((d-start)/(2*3600000))));arr[idx].value+=Math.abs(Number(tx.amount));}}
    return arr;
  }
  const n=range==="month"?30:7;
  const arr=Array.from({length:n},(_,i)=>{const d=new Date(start.getTime()+i*86400000);return {label:bucketLabel(d,range),value:0};});
  for(const tx of transactionsCache){const d=new Date(tx.created_at);if(d>=start&&d<=now&&Number(tx.amount)<0){const idx=Math.min(n-1,Math.max(0,Math.floor((d-start)/86400000)));arr[idx].value+=Math.abs(Number(tx.amount));}}
  if(range==="month") {
    return Array.from({length:10},(_,i)=>{
      const startIndex=i*3, endIndex=Math.min(startIndex+3,arr.length);
      const slice=arr.slice(startIndex,endIndex);
      return {label:"J"+(startIndex+1)+"–"+endIndex,value:slice.reduce((sum,x)=>sum+x.value,0)};
    });
  }
  return arr;
}
function renderUsageChart() {
  const host=$("gemoUsageChart"),summary=$("gemoUsageTotal"),period=$("gemoUsagePeriod");
  if(!host||!summary||!period)return;
  const data=chartData(usageRange),total=data.reduce((s,x)=>s+x.value,0);
  summary.textContent=String(total);period.textContent=usageRange==="day"?"sur les dernières 24 h":usageRange==="month"?"sur les 30 derniers jours":"sur les 7 derniers jours";
  host.replaceChildren();
  const max=Math.max(1,...data.map(x=>x.value));
  if(!transactionsCache.length){host.append(node("div","gemo-usage-empty","Ton activité apparaîtra ici après tes premières générations."));return;}
  data.forEach((item,index)=>{
    const bar=node("div","gemo-usage-bar");
    const fill=node("i","");fill.style.height=Math.max(3,(item.value/max)*100)+"%";
    fill.title=item.value+" crédit(s)";
    const label=node("small","",item.label);bar.append(fill,label);host.append(bar);
  });
}
function ensureUsagePanel() {
  const modal=document.querySelector("#creditsModal .modal");
  if(!modal || $("gemoUsagePanel"))return;
  const panel=node("section","gemo-usage-card gemo-reveal");panel.id="gemoUsagePanel";
  const head=node("div","gemo-usage-head");
  head.append(node("b","","Utilisation des crédits"));
  const tabs=node("div","gemo-usage-tabs");
  [["day","Jour"],["week","Semaine"],["month","Mois"]].forEach(([value,label])=>{
    const b=node("button","",label);b.type="button";b.dataset.range=value;b.setAttribute("aria-pressed",value===usageRange?"true":"false");
    b.addEventListener("click",()=>{usageRange=value;tabs.querySelectorAll("button").forEach(x=>x.setAttribute("aria-pressed",x.dataset.range===value?"true":"false"));renderUsageChart();});
    tabs.append(b);
  });
  head.append(tabs);
  const summary=node("div","gemo-usage-summary");summary.append(node("strong","","0"),node("span","","sur les 7 derniers jours"));
  summary.children[0].id="gemoUsageTotal";summary.children[1].id="gemoUsagePeriod";
  const chart=node("div","gemo-usage-chart");chart.id="gemoUsageChart";
  const foot=node("div","gemo-usage-legend","Seuls les crédits débités sont comptabilisés. Les générations échouées ne sont pas facturées.");
  const highlights=node("div","gemo-highlight-row");
  [["AUJOURD'HUI","gemoToday"],["7 JOURS","gemoWeek"],["30 JOURS","gemoMonth"]].forEach(([label,id])=>{const h=node("div","gemo-highlight");h.append(node("small","",label),node("b","","0"));h.lastChild.id=id;highlights.append(h);});
  panel.append(head,summary,chart,foot,highlights);
  const history=modal.querySelector("#creditHistory");
  if(history) modal.insertBefore(panel,history);
  else modal.append(panel);
}
function updateUsageHighlights() {
  const sumSince=(days)=>transactionsCache.filter(t=>Number(t.amount)<0&&new Date(t.created_at)>=new Date(Date.now()-days*86400000)).reduce((s,t)=>s+Math.abs(Number(t.amount)),0);
  if($("gemoToday")) $("gemoToday").textContent=String(sumSince(1));
  if($("gemoWeek")) $("gemoWeek").textContent=String(sumSince(7));
  if($("gemoMonth")) $("gemoMonth").textContent=String(sumSince(30));
}
async function loadTransactions() {
  if(!activeUser){const {data:{session}}=await db.auth.getSession();activeUser=session?.user||null;}
  if(!activeUser)return;
  const {data,error}=await db.from("credit_transactions").select("amount,reason,created_at").eq("user_id",activeUser.id).order("created_at",{ascending:false}).limit(250);
  if(error){console.warn("Credit chart unavailable",error.message);return;}
  transactionsCache=data||[];ensureUsagePanel();renderUsageChart();updateUsageHighlights();
}
document.addEventListener("click",(event)=>{
  const btn=event.target.closest("#creditsBtn");
  if(btn){setTimeout(()=>{ensureUsagePanel();loadTransactions();},250);}
},{capture:true});
document.addEventListener("click",(event)=>{
  if(event.target.closest("#profileBtn") || event.target.closest('[data-view="settings"]')) setTimeout(syncAccount,100);
});
const observer=new MutationObserver(()=>{if(document.querySelector("#settingsView.active"))syncAccount();});
const settings=document.getElementById("settingsView");if(settings)observer.observe(settings,{attributes:true,attributeFilter:["class"]});
db.auth.onAuthStateChange((_event,session)=>{activeUser=session?.user||null;setTimeout(syncAccount,0);});
document.addEventListener("DOMContentLoaded",()=>{buildProfileCard();buildBillingCard();syncAccount();});
if(document.readyState!=="loading"){buildProfileCard();buildBillingCard();syncAccount();}
