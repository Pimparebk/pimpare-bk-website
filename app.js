var slideshowIndex=0, slideshowTimer=null;
// सार्वजनिक Supabase URL आणि anon/publishable key येथे भरा. service_role key कधीही वापरू नका.
const SUPABASE_URL = "https://ypcmnqordusuyaoxwzyr.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_7DnwSOpdU-mf6Ay8Cb0HTg_uB7FkDU5";
const STORAGE_BUCKET = "village photos";

let supabaseClient = null;
let isAdmin = false;
let siteContent = {};
const $ = id => document.getElementById(id);
const statusEl = $("admin-status"), noticeList = $("notice-list");
const panel = $("side-panel"), backdrop = $("panel-backdrop");
const panelTitle = $("panel-title"), closePanelButton = $("close-panel");
const panelSections = [...document.querySelectorAll(".panel-section")];
$("year").textContent = new Date().getFullYear();

const villageStatGroups = [
  {id:"basic",title:"मूलभूत माहिती",icon:"⌂",note:"लोकसंख्या, स्त्रिया, पुरुष व कुटुंबे – जनगणना २०११",items:[
    {id:"schoolsColleges",label:"शाळा व महाविद्यालये"},{id:"wards",label:"वार्डांची संख्या"},{id:"population",label:"एकूण लोकसंख्या (जनगणना २०११)"},{id:"men",label:"पुरुष संख्या (२०११)"},{id:"women",label:"महिला संख्या (२०११)"},{id:"families",label:"कुटुंबे (२०११)"},{id:"children0to6",label:"० ते ६ वयोगटातील मुले (२०११)"},{id:"wells",label:"विहिरी"},{id:"drinkingTanks",label:"पिण्याच्या पाण्याच्या टाक्या"}
  ]},
  {id:"education",title:"शिक्षण",icon:"▤",items:[
    {id:"scheduledCastes",label:"अनुसूचित जाती (२०११)"},{id:"scheduledTribes",label:"अनुसूचित जमाती (२०११)"},{id:"literate",label:"साक्षर (२०११)"},{id:"illiterate",label:"निरक्षर (२०११)"},{id:"anganwadis",label:"अंगणवाड्या"},{id:"primarySchools",label:"प्राथमिक शाळा"},{id:"secondarySchools",label:"माध्यमिक शाळा"},{id:"higherSecondarySchools",label:"उच्च माध्यमिक शाळा"},{id:"teachers",label:"शिक्षक संख्या"},{id:"students",label:"विद्यार्थी संख्या"},{id:"libraries",label:"ग्रंथालये"}
  ]},
  {id:"health",title:"आरोग्य",icon:"✚",items:[
    {id:"totalWorkers",label:"एकूण कामगार (२०११)"},{id:"mainWorkers",label:"मुख्य कामगार (२०११)"},{id:"marginalWorkers",label:"सीमांत कामगार (२०११)"},{id:"healthCentres",label:"प्राथमिक आरोग्य केंद्र / उपकेंद्र"},{id:"clinics",label:"दवाखाने"},{id:"medicalShops",label:"मेडिकल दुकाने"},{id:"ashaWorkers",label:"आशा वर्कर"},{id:"anganwadiWorkers",label:"अंगणवाडी सेविका"},{id:"veterinaryClinics",label:"पशुवैद्यकीय दवाखाने"}
  ]},
  {id:"water",title:"पाणी व स्वच्छता",icon:"◉",items:[
    {id:"borewellsPumps",label:"बोअरवेल / हातपंप"},{id:"tapConnections",label:"नळ जोडण्या"},{id:"waterTanks",label:"पाण्याच्या टाक्या"},{id:"waterBodies",label:"तलाव / नद्या / बंधारे"},{id:"publicToilets",label:"सार्वजनिक शौचालये"},{id:"drains",label:"गटारे"}
  ]},
  {id:"administration",title:"प्रशासन व सुविधा",icon:"▦",items:[
    {id:"mobileNetworks",label:"मोबाईल नेटवर्क सुविधा"},{id:"publicHalls",label:"सार्वजनिक सभागृह"},{id:"cremationGrounds",label:"स्मशानभूमी"},{id:"gpMembers",label:"ग्रामपंचायत सदस्य संख्या"},{id:"sarpanch",label:"सरपंच यांचे नाव",type:"name"},{id:"deputySarpanch",label:"उपसरपंच यांचे नाव",type:"name"},{id:"gramsevak",label:"ग्रामसेवक यांचे नाव",type:"name"},{id:"selfHelpGroups",label:"बचत गट"},{id:"cooperativeSocieties",label:"सहकारी संस्था"},{id:"dairies",label:"दूध डेअरी"},{id:"rationShops",label:"रेशन दुकाने"}
  ]},
  {id:"culture",title:"धार्मिक व सांस्कृतिक",icon:"✿",items:[
    {id:"temples",label:"मंदिरे"},{id:"mosques",label:"मस्जिद"},{id:"otherWorshipPlaces",label:"इतर प्रार्थनास्थळे"},{id:"yatrasFestivals",label:"यात्रा / उत्सव"},{id:"historicPlaces",label:"ऐतिहासिक किंवा प्रसिद्ध ठिकाणे"}
  ]}
];
const contactRoster = {
  body:[
    {id:"sarpanch",label:"सरपंच"},
    {id:"deputySarpanch",label:"उपसरपंच"},
    ...Array.from({length:9},(_,i)=>({id:"member"+(i+1),label:"सदस्य "+(i+1)})),
    {id:"administrator",label:"प्रशासक",optional:true}
  ],
  staff:[
    {id:"gramsevak",label:"ग्रामसेवक"},
    {id:"peon1",label:"शिपाई १"},
    {id:"peon2",label:"शिपाई २"},
    {id:"waterWorker1",label:"पाणी सोडणारे कामगार १"},
    {id:"waterWorker2",label:"पाणी सोडणारे कामगार २"},
    {id:"waterWorker3",label:"पाणी सोडणारे कामगार ३"},
    {id:"centerOperator",label:"केंद्र चालक"},
    {id:"employmentServant",label:"रोजगार सेवक"}
  ]
};
const defaults = {
  siteTitle:"ग्रामपंचायत पिंपरे बुद्रुक",
  tagline:"माझे गाव • माझा अभिमान • माझी जबाबदारी",
  heroText:"गावाचा विकास, नागरिकांचा सहभाग आणि पारदर्शक प्रशासन",
  about:"पिंपरे बुद्रुक हे खंडाळा तालुक्यातील सातारा जिल्ह्यातील गाव आहे. गावाची माहिती, ग्रामपंचायतीचे उपक्रम आणि नागरिकांसाठीच्या सेवा या पोर्टलवर उपलब्ध करून देण्याचा आमचा प्रयत्न आहे.",
  address:"ता. खंडाळा, जि. सातारा, महाराष्ट्र – ४१५५२१",
  tabAbout:"गावाची माहिती", tabNotices:"सूचना", tabWorks:"विकासकामे",
  tabServices:"नागरिक सेवा", tabContact:"संपर्क",
  waterTitle:"पाणीपुरवठा व स्वच्छता", waterText:"पाणीपुरवठा, स्वच्छता आणि सार्वजनिक आरोग्याशी संबंधित माहिती.",
  roadTitle:"रस्ते व मूलभूत सुविधा", roadText:"गावातील रस्ते आणि इतर पायाभूत सुविधांच्या विकासाची माहिती.",
  villageTitle:"ग्रामविकास उपक्रम", villageText:"ग्रामसभा, लोकसहभाग आणि ग्रामविकासाच्या उपक्रमांची माहिती.",
  birthText:"नोंदणीसंबंधी माहितीसाठी ग्रामपंचायत कार्यालयाशी संपर्क साधा.",
  certText:"आवश्यक कागदपत्रे आणि अर्ज प्रक्रियेची माहिती कार्यालयातून मिळवा.",
  taxText:"ग्रामपंचायत कर आणि पाणीपट्टीबाबत कार्यालयाशी संपर्क साधा.",
  contactName:"मनीषा आनंदराव भोईटे", contactRole:"ग्रामसेवक",
  contactPhone:"९२७०१४३००३", contactNote:"कार्यालयीन माहितीसाठी संपर्क साधा.",
  contactDirectory:{body:{},staff:{}},
  villageIdentity:{name:"",location:"",area:"",distances:"",transport:"",neighbors:"",wards:"",hamlets:""},
  historyCulture:{temples:"",fairs:"",places:"",inscriptions:"",oldPhotos:[]},
  statsChartTitle:"२०११ च्या जनगणनेनुसार",
  villageStats:{}, logoUrl:"", heroUrl:"", aboutUrl:"", worksUrl:"", slideshowUrls:[]
};
const fields = {
 "edit-stats-chart-title":"statsChartTitle",
 "edit-site-title":"siteTitle","edit-tagline":"tagline","edit-hero-text":"heroText",
 "edit-about":"about","edit-address":"address",
 "edit-work-water-title":"waterTitle",
 "edit-work-water-text":"waterText","edit-work-road-title":"roadTitle",
 "edit-work-road-text":"roadText","edit-work-village-title":"villageTitle",
 "edit-work-village-text":"villageText","edit-service-birth":"birthText",
 "edit-service-cert":"certText","edit-service-tax":"taxText",
 "edit-contact-name":"contactName","edit-contact-role":"contactRole",
 "edit-contact-phone":"contactPhone","edit-contact-note":"contactNote"
};
const titles = {about:"गावाची ओळख", "village-statistics-panel":"गावाची सांख्यिकी व मूलभूत माहिती","history-culture":"इतिहास व संस्कृती",notices:"महत्त्वाच्या सूचना",works:"विकासकामे व उपक्रम",services:"नागरिक सेवा","service-birth-death":"जन्म-मृत्यू नोंदणी","service-certificates":"नमुने व दाखले","service-tax-water":"कर व पाणीपट्टी","service-complaint":"नागरिक तक्रार नोंदणी","contact-body":"ग्रामपंचायत बॉडी","contact-staff":"पदाधिकारी व कर्मचारी",admin:"Admin लॉगिन"};
function openPanel(id, side="right") {
  const target = $(id);
  if (!target || !target.classList.contains("panel-section") || !panel || !backdrop) return;
  panelSections.forEach(section => section.classList.toggle("active", section.id === id));
  panel.classList.toggle("services-panel-open", id === "services");
  if (id === "services") {
    const navRect = document.querySelector(".main-nav")?.getBoundingClientRect();
    const navVisible = navRect && navRect.bottom > 0 && navRect.bottom < window.innerHeight * 0.55;
    panel.classList.toggle("services-panel-below-nav", Boolean(navVisible));
    if (navVisible) panel.style.setProperty("--services-panel-top", `${Math.ceil(navRect.bottom + 12)}px`);
    else panel.style.removeProperty("--services-panel-top");
  } else {
    panel.classList.remove("services-panel-below-nav");
    panel.style.removeProperty("--services-panel-top");
  }
  panelTitle.textContent = titles[id] || "विभाग";
  panel.classList.remove("from-left", "from-right", "open");
  panel.classList.add("from-center");
  backdrop.hidden = false;
  panel.setAttribute("aria-hidden", "false");
  document.body.classList.add("panel-open");
  requestAnimationFrame(() => {
    backdrop.classList.add("visible");
    panel.classList.add("open");
    closePanelButton?.focus();
  });
  document.querySelectorAll(".main-nav [data-panel]").forEach(link => {
    link.classList.toggle("active", link.dataset.panel === id);
  });
  document.querySelector("[data-home]")?.classList.remove("active");
  history.replaceState(null, "", `#${id}`);
}
function closePanel() {
  if (!panel || !backdrop) return;
  panel.classList.remove("open");
  panel.setAttribute("aria-hidden", "true");
  $("show-village-details")?.setAttribute("aria-expanded","false");
  backdrop.classList.remove("visible");
  document.body.classList.remove("panel-open");
  document.querySelectorAll(".main-nav a").forEach(link => link.classList.remove("active"));
  document.querySelector("[data-home]")?.classList.add("active");
  window.setTimeout(() => { backdrop.hidden = true; }, 350);
  history.replaceState(null, "", "#home");
}

/* मेनू, गाव माहिती ड्रॉपडाऊन आणि मुख्यपृष्ठातील कार्ड्ससाठी क्लिक हँडलर */
document.addEventListener("click", event => {
  const dropdownToggle = event.target.closest(".nav-dropdown-toggle");
  if (dropdownToggle) {
    event.preventDefault();
    const dropdown = dropdownToggle.closest(".nav-dropdown");
    const menu = dropdown?.querySelector(".nav-dropdown-menu");
    const willOpen = dropdownToggle.getAttribute("aria-expanded") !== "true";
    /* एकावेळी फक्त एकच उपमेनू उघडा ठेवा */
    document.querySelectorAll(".main-nav .nav-dropdown").forEach(other => {
      if (other === dropdown) return;
      other.classList.remove("is-open");
      other.querySelector(".nav-dropdown-menu")?.setAttribute("hidden", "");
      other.querySelector(".nav-dropdown-toggle")?.setAttribute("aria-expanded", "false");
    });
    document.querySelectorAll(".main-nav .nav-dropdown-menu").forEach(otherMenu => {
      if (otherMenu !== menu) otherMenu.hidden = true;
    });
    document.querySelectorAll(".main-nav .nav-dropdown-toggle").forEach(otherToggle => {
      if (otherToggle !== dropdownToggle) otherToggle.setAttribute("aria-expanded", "false");
    });
    dropdownToggle.setAttribute("aria-expanded", String(willOpen));
    if (menu) menu.hidden = !willOpen;
    dropdown?.classList.toggle("is-open", willOpen);
    return;
  }
  const navLink = event.target.closest(".main-nav [data-panel]");
  if (navLink) {
    event.preventDefault();
    event.stopPropagation();
    document.querySelectorAll(".nav-dropdown-menu").forEach(menu => menu.hidden = true);
    document.querySelectorAll(".nav-dropdown-toggle").forEach(toggle => toggle.setAttribute("aria-expanded","false"));
    document.querySelectorAll(".nav-dropdown").forEach(dropdown => dropdown.classList.remove("is-open"));
    if (navLink.dataset.panel === "village-statistics-panel") {
      const grid = $("village-stats-grid");
      if (grid) grid.hidden = false;
    }
    openPanel(navLink.dataset.panel, "center");
    return;
  }
  const homeLink = event.target.closest(".main-nav [data-home]");
  if (homeLink) {
    event.preventDefault();
    closePanel();
    return;
  }
  const openButton = event.target.closest("[data-open-panel]");
  if (openButton) {
    event.preventDefault();
    openPanel(openButton.dataset.openPanel, "center");
  }
  if (!event.target.closest(".nav-dropdown")) {
    document.querySelectorAll(".nav-dropdown-menu").forEach(menu => menu.hidden = true);
    document.querySelectorAll(".nav-dropdown-toggle").forEach(toggle => toggle.setAttribute("aria-expanded","false"));
    document.querySelectorAll(".nav-dropdown").forEach(dropdown => dropdown.classList.remove("is-open"));
  }
});
closePanelButton?.addEventListener("click", closePanel);
$("float-top")?.addEventListener("click",()=>window.scrollTo({top:0,behavior:"smooth"}));
backdrop?.addEventListener("click", closePanel);
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && panel?.classList.contains("open")) closePanel();
});

function configured(){return SUPABASE_URL.startsWith("https://")&&!SUPABASE_URL.includes("PASTE_")&&!SUPABASE_ANON_KEY.includes("PASTE_")&&window.supabase;}
if(configured()){
 supabaseClient=window.supabase.createClient(SUPABASE_URL,SUPABASE_ANON_KEY);
 loadSiteContent();loadNotices();renderHomeWorks();loadPublishedWorks();
 refreshCitizenAccount();
}else{
 noticeList.innerHTML='<p class="muted">सूचना लवकरच येथे प्रसिद्ध होतील.</p>';
 statusEl.textContent="";
 applyContent(defaults);
}

const menuPanelOptions=[
 ["about","गावाची ओळख"],["village-statistics-panel","गावाची सांख्यिकी व मूलभूत माहिती"],
 ["history-culture","इतिहास व संस्कृती"],["notices","सूचना"],["works","विकासकामे"],
 ["services","नागरिक सेवा"],["contact-body","ग्रामपंचायत बॉडी"],["contact-staff","पदाधिकारी व कर्मचारी"]
];
function defaultMenuItems(){
 return [
  {id:"home",label:"मुख्यपृष्ठ",panel:"home",parentId:"",order:0,visible:true},
  {id:"village-info",label:siteContent.tabAbout||"गावाची माहिती",panel:"",parentId:"",order:1,visible:true},
  {id:"about",label:"गावाची ओळख",panel:"about",parentId:"village-info",order:0,visible:true},
  {id:"village-statistics-panel",label:"गावाची सांख्यिकी व मूलभूत माहिती",panel:"village-statistics-panel",parentId:"village-info",order:1,visible:true},
  {id:"history-culture",label:"इतिहास व संस्कृती",panel:"history-culture",parentId:"village-info",order:2,visible:true},
  {id:"notices",label:siteContent.tabNotices||"सूचना",panel:"notices",parentId:"",order:2,visible:true},
  {id:"works",label:siteContent.tabWorks||"विकासकामे",panel:"",parentId:"",order:3,visible:true},
  {id:"work-water",label:"पाणीपुरवठा व स्वच्छता",panel:"works",parentId:"works",order:0,visible:true},
  {id:"work-roads",label:"रस्ते व मूलभूत सुविधा",panel:"works",parentId:"works",order:1,visible:true},
  {id:"work-growth",label:"ग्रामविकास उपक्रम",panel:"works",parentId:"works",order:2,visible:true},
  {id:"services",label:siteContent.tabServices||"नागरिक सेवा",panel:"",parentId:"",order:4,visible:true},
  {id:"service-birth-death",label:"जन्म व मृत्यू नोंदणी",panel:"services",parentId:"services",order:0,visible:true},
  {id:"service-certificates",label:"नमुने व दाखले",panel:"services",parentId:"services",order:1,visible:true},
  {id:"service-tax-water",label:"कर व पाणीपट्टी",panel:"services",parentId:"services",order:2,visible:true},
  {id:"service-complaint",label:"नागरिक तक्रार नोंदणी",panel:"services",parentId:"services",order:3,visible:true},
  {id:"contact",label:siteContent.tabContact||"संपर्क",panel:"",parentId:"",order:5,visible:true},
  {id:"contact-body",label:"ग्रामपंचायत बॉडी",panel:"contact-body",parentId:"contact",order:0,visible:true},
  {id:"contact-staff",label:"पदाधिकारी व कर्मचारी",panel:"contact-staff",parentId:"contact",order:1,visible:true},
  {id:"admin",label:"Admin",panel:"admin",parentId:"",order:6,visible:true}
 ];
}
function currentMenuItems(){
 const saved=siteContent.menuManagerVersion===1&&Array.isArray(siteContent.menuItems)?siteContent.menuItems:[];
 return saved.length?saved.map((x,i)=>({id:String(x.id||("menu-"+i)),label:String(x.label||"नवीन मेनू"),panel:String(x.panel||""),parentId:String(x.parentId||""),order:Number.isFinite(Number(x.order))?Number(x.order):i,visible:x.visible!==false})):defaultMenuItems();
}
function renderManagedNavigation(){
 const nav=document.querySelector(".main-nav");if(!nav)return;
 const items=currentMenuItems();
 const workRoot=items.find(x=>x.id==="works");
 if(workRoot&&!items.some(x=>x.parentId==="works")){
  workRoot.panel="";
  items.push(
   {id:"work-water",label:"पाणीपुरवठा व स्वच्छता",panel:"works",parentId:"works",order:0,visible:true},
   {id:"work-roads",label:"रस्ते व मूलभूत सुविधा",panel:"works",parentId:"works",order:1,visible:true},
   {id:"work-growth",label:"ग्रामविकास उपक्रम",panel:"works",parentId:"works",order:2,visible:true}
  );
 }
 const servicesRoot=items.find(x=>x.id==="services");
 if(servicesRoot&&!items.some(x=>x.parentId==="services")){
  servicesRoot.panel="";
  items.push(
   {id:"service-birth-death",label:"जन्म व मृत्यू नोंदणी",panel:"services",parentId:"services",order:0,visible:true},
   {id:"service-certificates",label:"नमुने व दाखले",panel:"services",parentId:"services",order:1,visible:true},
   {id:"service-tax-water",label:"कर व पाणीपट्टी",panel:"services",parentId:"services",order:2,visible:true},
   {id:"service-complaint",label:"नागरिक तक्रार नोंदणी",panel:"services",parentId:"services",order:3,visible:true}
  );
 }
 const roots=items.filter(x=>!x.parentId&&x.visible).sort((a,b)=>a.order-b.order);
 const navRoots=roots.filter(x=>x.id!=="admin");
 nav.replaceChildren();
 const iconFor=item=>item.panel==="home"?"⌂":item.panel==="admin"?"▣":item.panel==="works"?"⚒":item.panel==="notices"?"▤":item.panel==="services"?"▣":item.panel.startsWith("contact")?"☎":item.panel==="about"||item.id==="village-info"?"▦":"▤";
 const addLink=(item,parent)=>{
  if(["work-water","work-roads","work-growth"].includes(item.id)){
   const a=document.createElement("a");a.href="#works";
   a.dataset.workCategory=item.id==="work-water"?"water":item.id==="work-roads"?"roads":"growth";
   a.textContent=item.label;parent.append(a);return;
  }
  if(["service-birth-death","service-certificates","service-tax-water","service-complaint"].includes(item.id)){
   const a=document.createElement("a");a.href="#services";
   a.dataset.serviceCategory=item.id.replace("service-","");
   a.textContent=item.label;parent.append(a);return;
  }
  const a=document.createElement("a");a.href=item.panel==="home"?"#home":"#"+item.panel;
  if(item.panel==="home")a.dataset.home="";
  else a.dataset.panel=item.panel;
  if(item.panel==="admin")a.className="nav-admin";
  const label=document.createElement("span");label.textContent=item.label;
  if(!parent.classList.contains("nav-dropdown-menu")){
   const icon=document.createElement("span");icon.textContent=iconFor(item);
   a.append(icon,label);
  }else{
   a.append(label);
  }
  parent.append(a);
 };
 navRoots.forEach(item=>{
  const children=items.filter(x=>x.parentId===item.id&&x.visible).sort((a,b)=>a.order-b.order);
  if(children.length||!item.panel){
   if(!children.length)return;
   const wrap=document.createElement("div");wrap.className="nav-dropdown";wrap.id="nav-group-"+item.id;
   const toggle=document.createElement("button");toggle.type="button";toggle.className="nav-dropdown-toggle";toggle.setAttribute("aria-expanded","false");toggle.setAttribute("aria-controls","nav-menu-"+item.id);
   const icon=document.createElement("span");icon.textContent=iconFor(item);
   const label=document.createElement("span");label.textContent=item.label;
   const caret=document.createElement("span");caret.className="dropdown-caret";caret.setAttribute("aria-hidden","true");caret.textContent="⌄";
   toggle.append(icon,label,caret);
   const menu=document.createElement("div");menu.className="nav-dropdown-menu";menu.id="nav-menu-"+item.id;menu.hidden=true;
   children.forEach(child=>addLink(child,menu));
   wrap.append(toggle,menu);nav.append(wrap);
  }else addLink(item,nav);
 });
 /* Login ड्रॉपडाउन: Admin आणि नागरिक लॉगिन स्वतंत्र पर्याय */
 const loginWrap=document.createElement("div");loginWrap.className="nav-dropdown nav-login-group";loginWrap.id="login-dropdown";
 const loginToggle=document.createElement("button");loginToggle.type="button";loginToggle.className="nav-dropdown-toggle nav-login-toggle";loginToggle.setAttribute("aria-expanded","false");loginToggle.setAttribute("aria-controls","login-menu");
 const loginIcon=document.createElement("span");loginIcon.textContent="↪";
 const loginLabel=document.createElement("span");loginLabel.textContent="Login";
 const loginCaret=document.createElement("span");loginCaret.className="dropdown-caret";loginCaret.setAttribute("aria-hidden","true");loginCaret.textContent="⌄";
 loginToggle.append(loginIcon,loginLabel,loginCaret);
 const loginMenu=document.createElement("div");loginMenu.className="nav-dropdown-menu";loginMenu.id="login-menu";loginMenu.hidden=true;
 const adminLink=document.createElement("a");adminLink.href="#admin";adminLink.dataset.panel="admin";adminLink.textContent="Admin Login";
 const citizenLink=document.createElement("a");citizenLink.href="#service-complaint";citizenLink.dataset.loginTarget="citizen";citizenLink.textContent="नागरिक Login";
 loginMenu.append(adminLink,citizenLink);loginWrap.append(loginToggle,loginMenu);nav.append(loginWrap);
}
function renderMenuEditor(){
 const list=$("menu-editor-list"),panelSelect=$("menu-new-panel"),parentSelect=$("menu-new-parent");
 if(!list||!panelSelect||!parentSelect)return;
 const items=menuDraft||currentMenuItems();
 const roots=items.filter(x=>!x.parentId).sort((a,b)=>a.order-b.order);
 const groups=roots.filter(x=>!x.panel);
 panelSelect.replaceChildren();
 const none=document.createElement("option");none.value="";none.textContent="मुख्य मेनू गट (विभाग निवडू नका)";panelSelect.append(none);
 menuPanelOptions.forEach(([value,label])=>{const o=document.createElement("option");o.value=value;o.textContent=label;panelSelect.append(o);});
 parentSelect.replaceChildren();
 const root=document.createElement("option");root.value="";root.textContent="मुख्य मेनू म्हणून जोडा";parentSelect.append(root);
 groups.forEach(g=>{const o=document.createElement("option");o.value=g.id;o.textContent=g.label;parentSelect.append(o);});
 list.replaceChildren();
 const panelName=value=>menuPanelOptions.find(x=>x[0]===value)?.[1]||(value==="home"?"मुख्यपृष्ठ":value==="admin"?"Admin":"विभाग निवडा");
 const makeRow=(item,index,siblings)=>{
  const row=document.createElement("article");row.className="menu-editor-row"+(item.parentId?" is-child":"");
  const heading=document.createElement("div");heading.className="menu-editor-row-heading";
  const name=document.createElement("strong");name.textContent=item.parentId?"↳ उपमेनू":"मुख्य मेनू";
  const id=document.createElement("small");id.textContent=item.id;heading.append(name,id);
  const label=document.createElement("label");label.textContent="मेनूचे नाव";
  const input=document.createElement("input");input.maxLength=60;input.value=item.label;input.addEventListener("input",()=>{item.label=input.value;});label.append(input);
  const destination=document.createElement("label");destination.textContent="उघडणारा विभाग";
  const select=document.createElement("select");
  const empty=document.createElement("option");empty.value="";empty.textContent="फक्त उपमेनू गट";select.append(empty);
  menuPanelOptions.forEach(([value,text])=>{const o=document.createElement("option");o.value=value;o.textContent=text;select.append(o);});
  if(item.panel==="home"||item.panel==="admin"){const o=document.createElement("option");o.value=item.panel;o.textContent=panelName(item.panel);select.append(o);}
  select.value=item.panel;select.addEventListener("change",()=>{item.panel=select.value;});
  destination.append(select);
  if(item.parentId){
   const moveLabel=document.createElement("label");moveLabel.textContent="कोणत्या मुख्य मेनूखाली?";
   const moveSelect=document.createElement("select");
   const rootOption=document.createElement("option");rootOption.value="";rootOption.textContent="मुख्य मेनू म्हणून वर आणा";moveSelect.append(rootOption);
   roots.filter(g=>!g.panel&&g.id!==item.id).forEach(g=>{const o=document.createElement("option");o.value=g.id;o.textContent=g.label;moveSelect.append(o);});
   moveSelect.value=item.parentId;
   moveSelect.addEventListener("change",()=>{item.parentId=moveSelect.value;item.order=items.filter(x=>x.parentId===item.parentId&&x.id!==item.id).length;menuDraft=items;renderMenuEditor();});
   moveLabel.append(moveSelect);row.append(moveLabel);
  }
  const visibleLabel=document.createElement("label");visibleLabel.className="menu-visible-label";
  const visible=document.createElement("input");visible.type="checkbox";visible.checked=item.visible!==false;visible.disabled=item.id==="home"||item.id==="admin";visible.addEventListener("change",()=>{item.visible=visible.checked;});
  visibleLabel.append(visible,document.createTextNode(" वेबसाइटवर दाखवा"));
  const actions=document.createElement("div");actions.className="menu-row-actions";
  const up=document.createElement("button");up.type="button";up.className="secondary";up.textContent="↑ वर";up.disabled=index===0;
  up.addEventListener("click",()=>{const other=siblings[index-1];[item.order,other.order]=[other.order,item.order];menuDraft=items;renderMenuEditor();});
  const down=document.createElement("button");down.type="button";down.className="secondary";down.textContent="↓ खाली";down.disabled=index===siblings.length-1;
  down.addEventListener("click",()=>{const other=siblings[index+1];[item.order,other.order]=[other.order,item.order];menuDraft=items;renderMenuEditor();});
  const del=document.createElement("button");del.type="button";del.className="secondary danger";del.textContent="हटवा";del.disabled=item.id==="home"||item.id==="admin";
  del.addEventListener("click",()=>{
   const children=items.filter(x=>x.parentId===item.id);
   if(!confirm(children.length?"हा मुख्य मेनू आणि त्याखालील उपमेनू हटवायचे? वेबसाइटमधील विभाग/माहिती हटणार नाही.":"हा मेनू हटवायचा? वेबसाइटमधील विभाग/माहिती हटणार नाही."))return;
   menuDraft=items.filter(x=>x.id!==item.id&&x.parentId!==item.id);renderMenuEditor();
  });
  actions.append(up,down,del);
  row.append(heading,label,destination,visibleLabel,actions);return row;
 };
 roots.forEach((item)=>{
  const siblings=roots;
  list.append(makeRow(item,roots.indexOf(item),siblings));
  items.filter(x=>x.parentId===item.id).sort((a,b)=>a.order-b.order).forEach((child,idx,arr)=>list.append(makeRow(child,idx,arr)));
 });
 menuDraft=items;
}
let menuDraft=null;
$("menu-add-item")?.addEventListener("click",()=>{
 const label=$("menu-new-label")?.value.trim(),panel=$("menu-new-panel")?.value||"",parentId=$("menu-new-parent")?.value||"";
 if(!label){$("menu-save-status").textContent="कृपया मेनूचे नाव लिहा.";return;}
 if(parentId&&!panel){$("menu-save-status").textContent="उपमेनूसाठी कोणता विभाग उघडायचा ते निवडा.";return;}
 if(!panel&&!parentId&&menuDraft?.some(x=>!x.parentId&&!x.panel&&x.label.toLowerCase()===label.toLowerCase())){$("menu-save-status").textContent="या नावाचा मुख्य मेनू गट आधीच आहे.";return;}
 const siblings=(menuDraft||currentMenuItems()).filter(x=>x.parentId===parentId);
 const item={id:"menu-"+Date.now().toString(36)+"-"+Math.random().toString(36).slice(2,7),label,panel,parentId,order:siblings.length,visible:true};
 menuDraft=[...(menuDraft||currentMenuItems()),item];
 $("menu-new-label").value="";$("menu-new-panel").value="";renderMenuEditor();$("menu-save-status").textContent="नवीन मेनू जोडला आहे. कायम करण्यासाठी बदल जतन करा.";
});
$("menu-save-button")?.addEventListener("click",async()=>{
 if(!isAdmin||!supabaseClient)return;
 const items=menuDraft||currentMenuItems();
 const ids=new Set(items.map(x=>x.id));
 if(items.some(x=>!x.label.trim())){$("menu-save-status").textContent="प्रत्येक मेनूचे नाव भरा.";return;}
 if(items.some(x=>x.parentId&&!ids.has(x.parentId))){$("menu-save-status").textContent="उपमेनूचा मुख्य मेनू उपलब्ध नाही.";return;}
 if(items.some(x=>x.parentId&&!x.panel)){$("menu-save-status").textContent="प्रत्येक उपमेनूसाठी वेबसाइट विभाग निवडा.";return;}
 if(items.some(x=>!x.parentId&&x.panel&&items.some(c=>c.parentId===x.id))){$("menu-save-status").textContent="ज्या मुख्य मेनूखाली उपमेनू आहेत, त्याला स्वतःचा विभाग निवडू नका.";return;}
 if(!items.some(x=>x.id==="home"&&x.panel==="home"&&x.visible!==false)){$("menu-save-status").textContent="मुख्यपृष्ठ मेनू कायम ठेवणे आवश्यक आहे.";return;}
 if(!items.some(x=>x.id==="admin"&&x.panel==="admin"&&x.visible!==false)){$("menu-save-status").textContent="Admin मेनू कायम ठेवणे आवश्यक आहे.";return;}
 if(items.some(x=>x.parentId&&items.find(p=>p.id===x.parentId)?.parentId)){$("menu-save-status").textContent="उपमेनू फक्त मुख्य मेनूखाली ठेवता येईल.";return;}
 if(items.some(x=>!x.panel&&!items.some(c=>c.parentId===x.id))){$("menu-save-status").textContent="विभाग न जोडलेला मुख्य मेनू गट रिकामा आहे. त्याखाली उपमेनू जोडा किंवा गट हटवा.";return;}
 $("menu-save-button").disabled=true;$("menu-save-status").textContent="मेनू बदल जतन होत आहेत...";
 try{
  const next={...siteContent,menuManagerVersion:1,menuItems:items.map(x=>({...x}))};
  const {error}=await supabaseClient.from("website_content").upsert({id:"main",content:next,updated_at:new Date().toISOString()});
  if(error){$("menu-save-status").textContent="मेनू जतन झाले नाहीत: "+error.message;return;}
  siteContent=next;renderManagedNavigation();dirtyPanes.delete("menu");
  $("menu-save-status").textContent="मेनू बदल यशस्वीरीत्या जतन झाले.";
 }finally{$("menu-save-button").disabled=false;}
});
$("menu-reset-button")?.addEventListener("click",()=>{
 if(!confirm("मुख्य मेनू मूळ स्वरूपात परत आणायचा? वेबसाइटमधील माहिती किंवा फोटो हटणार नाहीत."))return;
 menuDraft=defaultMenuItems();renderMenuEditor();$("menu-save-status").textContent="मूळ मेनू तयार केला आहे. कायम करण्यासाठी बदल जतन करा.";
});

function applyContent(c){
 siteContent={...defaults,...(c||{})};
 renderVillageStatistics();
 const text=(selector,value)=>{const el=document.querySelector(selector);if(el&&value!==undefined)el.textContent=value;};
 text(".brand-copy h1",siteContent.siteTitle);text(".brand-tagline",siteContent.tagline);
 text(".hero-content h2",siteContent.siteTitle.replace("ग्रामपंचायत","").trim());
 text(".hero-description",siteContent.heroText);text(".about-lead",siteContent.about);
 text("#about .location-strip small",siteContent.address);
 renderVillageIdentity();
 renderHistoryCulture();
 text("#work-water-heading",siteContent.waterTitle);text("#work-water-description",siteContent.waterText);
 text("#work-roads-heading",siteContent.roadTitle);text("#work-roads-description",siteContent.roadText);
 text("#work-growth-heading",siteContent.villageTitle);text("#work-growth-description",siteContent.villageText);
 text("#services .service-item:nth-child(1) p",siteContent.birthText);text("#services .service-item:nth-child(2) p",siteContent.certText);
 text("#services .service-item:nth-child(3) p",siteContent.taxText);
 text(".contact-name",siteContent.contactName);text(".contact-role",siteContent.contactRole);
 text(".contact-note",siteContent.contactNote);
 renderContactDirectory();
 const phone=document.querySelector(".phone-link");if(phone){const firstPhone=String(siteContent.contactPhone||"").split(/[\n,;]+/).map(x=>x.trim()).filter(Boolean)[0]||"";phone.textContent="☎ "+firstPhone;phone.href="tel:"+firstPhone.replace(/\\D/g,"");}
 renderHomeContact();
 renderHomeWorks();
 renderManagedNavigation();
 if(siteContent.logoUrl){$("logo-slot").innerHTML=`<img src="${siteContent.logoUrl}" alt="ग्रामपंचायत लोगो">`;}
 renderSlideshow(siteContent.slideshowUrls||[]);
 if(siteContent.aboutUrl){let im=$("about-photo");if(!im){im=document.createElement("img");im.id="about-photo";im.className="content-photo";$("about").append(im);}im.src=siteContent.aboutUrl;im.alt="गावाची माहिती";}
 if(siteContent.worksUrl){let im=$("works-photo");if(!im){im=document.createElement("img");im.id="works-photo";im.className="content-photo";$("works").append(im);}im.src=siteContent.worksUrl;im.alt="विकासकामे";}
}
/* slideshowIndex व slideshowTimer फाईलच्या सुरुवातीला घोषित केले आहेत */
function renderSlideshow(urls){
 const wrap=$("photo-slideshow"), track=$("slideshow-track"), empty=wrap?.querySelector(".slideshow-empty"), dots=$("slide-dots");
 if(!wrap||!track||!dots)return;
 const slides=Array.isArray(urls)?urls.filter(Boolean):[];
 wrap.classList.toggle("has-slides",slides.length>0);dots.replaceChildren();track.replaceChildren();
 if(slideshowTimer){clearInterval(slideshowTimer);slideshowTimer=null;}
 track.ontransitionend=null;
 if(!slides.length){track.hidden=true;if(empty)empty.hidden=false;return;}
 if(empty)empty.hidden=true;
 track.style.width="100%";
 track.style.transition="none";
 if(slides.length===1){
  const image=document.createElement("img");image.src=slides[0];image.alt="पिंपरे बुद्रुक गावाचे छायाचित्र";
  image.style.flex="0 0 100%";track.append(image);track.style.transform="translateX(0)";
  track.hidden=false;$("slide-prev").hidden=true;$("slide-next").hidden=true;return;
 }
 // शेवटचा आणि पहिला फोटो क्लोन करून सलग, अखंड स्लाइड तयार केली आहे.
 const sequence=[slides[slides.length-1],...slides,slides[0]];
 sequence.forEach(url=>{
  const image=document.createElement("img");image.src=url;image.alt="पिंपरे बुद्रुक गावाचे छायाचित्र";
  image.style.flex="0 0 100%";track.append(image);
 });
 track.hidden=false;$("slide-prev").hidden=false;$("slide-next").hidden=false;
 let position=1;slideshowIndex=0;
 const paintDots=()=>{const active=(position-1+slides.length)%slides.length;[...dots.children].forEach((dot,i)=>dot.classList.toggle("active",i===active));};
 const place=(animate=true)=>{
  track.style.transition=animate?"transform 750ms cubic-bezier(.22,.68,.25,1)":"none";
  track.style.transform="translateX(-"+(position*100)+"%)";paintDots();
 };
 const move=(next)=>{position=next;place(true);};
 track.ontransitionend=(event)=>{
  if(event.propertyName!=="transform")return;
  if(position===slides.length+1){position=1;place(false);}
  else if(position===0){position=slides.length;place(false);}
  slideshowIndex=(position-1+slides.length)%slides.length;
 };
 slides.forEach((_,i)=>{const dot=document.createElement("button");dot.type="button";dot.className="slide-dot";dot.setAttribute("aria-label","फोटो "+(i+1));dot.addEventListener("click",()=>move(i+1));dots.append(dot);});
 $("slide-prev").onclick=()=>move(position-1);$("slide-next").onclick=()=>move(position+1);
 place(false);
 // पहिल्या फ्रेमनंतर transition सक्षम; फोटो सुरुवातीपासून स्पष्ट दिसतो.
 requestAnimationFrame(()=>{track.style.transition="transform 750ms cubic-bezier(.22,.68,.25,1)";});
 slideshowTimer=setInterval(()=>move(position+1),5000);
}
async function loadSiteContent(){
 const {data,error}=await supabaseClient.from("website_content").select("content").eq("id","main").maybeSingle();
 if(error){console.warn("website_content table:",error.message);applyContent(defaults);return;}
 applyContent(data?.content||defaults);
}
function fillEditor(){
 Object.entries(fields).forEach(([id,key])=>{if($(id))$(id).value=siteContent[key]??"";});
 renderVillageStatsEditor();
 fillVillageIdentityEditor();
 fillHistoryCultureEditor();
 renderContactDirectoryEditor();
}
function villageIdentityFields(){
 return [
  ["name","गावाचे अधिकृत नाव आणि ग्रामपंचायतीचे पूर्ण नाव"],
  ["location","तालुका, जिल्हा आणि पिनकोड"],
  ["area","एकूण क्षेत्रफळ (हेक्टर)"],
  ["distances","तालुका आणि जिल्हा मुख्यालयापासूनचे अंतर (किमी)"],
  ["transport","जवळचे रेल्वे स्थानक आणि बस स्थानक व अंतर"],
  ["neighbors","गावाच्या चारही दिशांना लगतची गावे"],
  ["wards","वॉर्डांची संख्या"],
  ["hamlets","वाड्या-वस्त्यांची नावे"]
 ];
}
function renderVillageIdentity(){
 const target=$("village-identity-list");if(!target)return;
 target.replaceChildren();
 const info=siteContent.villageIdentity||{};
 villageIdentityFields().forEach(([key,label],index)=>{
  const card=document.createElement("article");card.className="village-identity-item";
  const number=document.createElement("span");number.className="village-identity-number";number.textContent=String(index+1).padStart(2,"0");
  const body=document.createElement("div");body.className="village-identity-copy";
  const heading=document.createElement("h4");heading.textContent=label;
  const value=document.createElement("p");value.textContent=String(info[key]||"माहिती लवकरच उपलब्ध होईल.");
  body.append(heading,value);card.append(number,body);target.append(card);
 });
}
function fillVillageIdentityEditor(){
 const info=siteContent.villageIdentity||{};
 for(const [key] of villageIdentityFields()){
  const input=$("identity-"+key);if(input)input.value=info[key]||"";
 }
}
function renderHistoryCulture(){
 const info=siteContent.historyCulture||{};
 const setText=(id,value)=>{
  const target=$(id);if(!target)return;target.textContent=String(value||"माहिती लवकरच उपलब्ध होईल.");
 };
 setText("history-temples",info.temples);
 setText("history-fairs",info.fairs);
 setText("history-places",info.places);
 setText("history-inscriptions",info.inscriptions);
 const gallery=$("history-old-photos");if(!gallery)return;gallery.replaceChildren();
 const photos=Array.isArray(info.oldPhotos)?info.oldPhotos.filter(Boolean):[];
 if(!photos.length){const empty=document.createElement("p");empty.className="history-empty";empty.textContent="जुने फोटो लवकरच येथे उपलब्ध होतील.";gallery.append(empty);return;}
 photos.forEach((url,index)=>{
  const image=document.createElement("img");image.src=url;image.alt="गावाचा जुना फोटो "+(index+1);image.loading="lazy";gallery.append(image);
 });
}
function fillHistoryCultureEditor(){
 const info=siteContent.historyCulture||{};
 for(const [id,key] of [["history-edit-temples","temples"],["history-edit-fairs","fairs"],["history-edit-places","places"],["history-edit-inscriptions","inscriptions"]]){
  const input=$(id);if(input)input.value=info[key]||"";
 }
}
function renderVillageStatistics(){
 const grid=$("village-stats-grid"),chart=$("statistics-chart");if(!grid||!chart)return;
 grid.replaceChildren();chart.replaceChildren();
 const toNumber=value=>{
  const digits=String(value??"").trim().replace(/[०-९]/g,d=>String("०१२३४५६७८९".indexOf(d))).replace(/[٬,]/g,"").replace(/\s/g,"");
  if(!digits||!/^[-+]?\d+(\.\d+)?$/.test(digits))return null;
  const number=Number(digits);return Number.isFinite(number)?number:null;
 };
 /* जनगणना २०११ मधील पुरुष व महिला संख्येवर आधारित विभागणी. */
 const total=toNumber(siteContent.villageStats?.population)??0;
 const card=document.createElement("div");card.className="statistics-donut-card rise";
 const head=document.createElement("div");head.className="statistics-donut-heading";
 const heading=document.createElement("strong");heading.textContent=siteContent.statsChartTitle||"२०११ च्या जनगणनेनुसार";
 const badge=document.createElement("span");badge.textContent="लिंगनिहाय विभागणी";
 head.append(heading,badge);
 const body=document.createElement("div");body.className="statistics-donut-body";
 const visual=document.createElement("div");visual.className="statistics-donut-visual";
 const svgNS="http://www.w3.org/2000/svg";
 const svg=document.createElementNS(svgNS,"svg");svg.setAttribute("viewBox","0 0 160 160");svg.setAttribute("width","180");svg.setAttribute("height","180");svg.setAttribute("role","img");svg.setAttribute("aria-label","लोकसंख्या विभागणी डोनट चार्ट");
 const group=document.createElementNS(svgNS,"g");group.setAttribute("transform","rotate(-90 80 80)");group.setAttribute("fill","none");group.setAttribute("stroke-width","22");
 const makeCircle=(color,dash,offset,delay)=>{
  const circle=document.createElementNS(svgNS,"circle");
  circle.setAttribute("class","seg");circle.setAttribute("cx","80");circle.setAttribute("cy","80");circle.setAttribute("r","60");circle.setAttribute("pathLength","100");circle.setAttribute("stroke",color);circle.setAttribute("stroke-dasharray",dash);circle.setAttribute("stroke-dashoffset",offset);
  if(delay)circle.style.animationDelay=delay;
  group.append(circle);
 };
 const base=document.createElementNS(svgNS,"circle");base.setAttribute("cx","80");base.setAttribute("cy","80");base.setAttribute("r","60");base.setAttribute("pathLength","100");base.setAttribute("stroke","#e3ecf8");group.append(base);
 const men=toNumber(siteContent.villageStats?.men)??0;
 const women=toNumber(siteContent.villageStats?.women)??0;
 const genderTotal=men+women;
 const menPct=genderTotal?men/genderTotal*100:0;
 const womenPct=genderTotal?women/genderTotal*100:0;
 makeCircle("#082b55",menPct+" "+(100-menPct),"0","");
 makeCircle("#f28c28",womenPct+" "+(100-womenPct),String(-menPct),".3s");
 svg.append(group);visual.append(svg);
 const center=document.createElement("div");center.className="statistics-donut-center";
 const centerLabel=document.createElement("span");centerLabel.textContent="लोकसंख्या";
 const centerValue=document.createElement("strong");centerValue.textContent=total.toLocaleString("mr-IN");
 center.append(centerLabel,centerValue);visual.append(center);
 const legend=document.createElement("div");legend.className="statistics-donut-legend";
 [["#082b55","पुरुष",men],["#f28c28","महिला",women]].forEach(([color,label,count])=>{
  const row=document.createElement("div");row.className="statistics-donut-legend-row";
  const swatch=document.createElement("span");swatch.className="statistics-donut-swatch";swatch.style.background=color;
  const name=document.createElement("span");name.className="statistics-donut-label";name.textContent=label;
  const value=document.createElement("strong");value.textContent=count.toLocaleString("mr-IN")+(genderTotal?" ("+(count/genderTotal*100).toFixed(1)+"%)":"");
  row.append(swatch,name,value);legend.append(row);
 });
 body.append(visual,legend);card.append(head,body);chart.append(card);
 villageStatGroups.forEach(group=>{
  const card=document.createElement("section");card.className="village-stat-card";card.id="stats-"+group.id;
  const head=document.createElement("div");head.className="village-stat-card-header";
  const icon=document.createElement("span");icon.className="village-stat-icon";icon.textContent=group.icon;
  const heading=document.createElement("div");const title=document.createElement("h3");title.textContent=group.title;heading.append(title);
  if(group.note){const note=document.createElement("p");note.textContent=group.note;heading.append(note);}
  head.append(icon,heading);card.append(head);
  const list=document.createElement("div");list.className="village-stat-list";
  group.items.forEach(item=>{
   const row=document.createElement("div");row.className="village-stat-item"+(item.type==="name"?" is-name":"");
   const label=document.createElement("span");label.textContent=item.label;
   const value=document.createElement("strong");value.textContent=String(siteContent.villageStats?.[item.id]||"—");
   row.append(label,value);list.append(row);
  });
  card.append(list);grid.append(card);
 });
}
function showVillageDetails(groupId){
 const grid=$("village-stats-grid");if(!grid)return;
 grid.hidden=false;
 $("show-village-details")?.setAttribute("aria-expanded","true");
 openPanel("village-statistics-panel","center");
 requestAnimationFrame(()=>{const target=groupId?$("stats-"+groupId):grid;target?.scrollIntoView({behavior:"smooth",block:"start"});});
}
/* चार्टखालील बटण नेहमी त्याच सांख्यिकी पॅनेलला उघडते. */
document.addEventListener("click",event=>{
 const button=event.target.closest("#show-village-details");
 if(!button)return;
 event.preventDefault();
 showVillageDetails();
});
function renderVillageStatsEditor(){
 const editor=$("village-stats-editor");if(!editor)return;
 editor.replaceChildren();
 villageStatGroups.forEach(group=>{
  const section=document.createElement("section");section.className="village-stats-edit-group";
  const heading=document.createElement("h4");heading.textContent=group.title;section.append(heading);
  const fieldsWrap=document.createElement("div");fieldsWrap.className="village-stats-edit-fields";
  group.items.forEach(item=>{
   const label=document.createElement("label");label.textContent=item.label;
   const input=document.createElement("input");input.type="text";input.id="village-stat-"+item.id;input.value=siteContent.villageStats?.[item.id]||"";input.placeholder=item.type==="name"?"नाव लिहा":"संख्या लिहा";input.autocomplete="off";
   label.append(input);fieldsWrap.append(label);
  });
  section.append(fieldsWrap);editor.append(section);
 });
}
function renderContactDirectory(){
 const directory=siteContent.contactDirectory||{};
 const renderGroup=(group,targetId)=>{
  const target=$(targetId);if(!target)return;target.replaceChildren();
  const entries=contactRoster[group].filter(person=>{
   const item=directory[group]?.[person.id]||{};return String(item.name||"").trim()||String(item.phone||"").trim();
  });
  if(!entries.length){const empty=document.createElement("p");empty.className="contact-directory-empty";empty.textContent="माहिती लवकरच येथे उपलब्ध होईल.";target.append(empty);return;}
  entries.forEach(person=>{
   const item=directory[group]?.[person.id]||{};
   const card=document.createElement("article");card.className="contact-person-card";
   const role=document.createElement("span");role.className="contact-person-role";role.textContent=person.label;
   const name=document.createElement("h3");name.textContent=item.name||"नाव उपलब्ध नाही";
   card.append(role,name);
   if(item.phone){const link=document.createElement("a");link.className="contact-person-phone";link.href="tel:"+String(item.phone).replace(/[^0-9+]/g,"");link.textContent="☎ "+item.phone;card.append(link);}
   target.append(card);
  });
 };
 renderGroup("body","contact-body-list");renderGroup("staff","contact-staff-list");
}
function renderContactDirectoryEditor(){
 const directory=siteContent.contactDirectory||{};
 const renderGroup=(group,targetId)=>{
  const target=$(targetId);if(!target)return;target.replaceChildren();
  contactRoster[group].forEach(person=>{
   const current=directory[group]?.[person.id]||{};
   const wrap=document.createElement("div");wrap.className="contact-editor-person";
   const heading=document.createElement("strong");heading.textContent=person.label+(person.optional?" (असल्यास)":"");
   const nameLabel=document.createElement("label");nameLabel.textContent="नाव";
   const name=document.createElement("input");name.type="text";name.id="contact-"+group+"-"+person.id+"-name";name.value=current.name||"";name.autocomplete="off";name.placeholder="नाव भरा";nameLabel.append(name);
   const phoneLabel=document.createElement("label");phoneLabel.textContent="मोबाईल नंबर";
   const phone=document.createElement("input");phone.type="tel";phone.id="contact-"+group+"-"+person.id+"-phone";phone.value=current.phone||"";phone.autocomplete="off";phone.placeholder="मोबाईल नंबर भरा";phoneLabel.append(phone);
   wrap.append(heading,nameLabel,phoneLabel);target.append(wrap);
  });
 };
 renderGroup("body","contact-body-editor");renderGroup("staff","contact-staff-editor");
}
async function saveSiteContent(event){
 event.preventDefault();if(!isAdmin)return;
 const scope=event.submitter?.closest("[data-admin-pane]")?.dataset.adminPane||"content";
 const next={...siteContent,villageStats:{...(siteContent.villageStats||{})}};
 next.villageIdentity={...(siteContent.villageIdentity||{})};
 next.historyCulture={...(siteContent.historyCulture||{}),oldPhotos:[...(siteContent.historyCulture?.oldPhotos||[])]};
 if(scope==="content")for(const [input,key] of [["history-edit-temples","temples"],["history-edit-fairs","fairs"],["history-edit-places","places"],["history-edit-inscriptions","inscriptions"]]){
  next.historyCulture[key]=$(input)?.value.trim()||"";
 }
 if(scope==="content")for(const [input,key] of [["identity-name","name"],["identity-location","location"],["identity-area","area"],["identity-distances","distances"],["identity-transport","transport"],["identity-neighbors","neighbors"],["identity-wards","wards"],["identity-hamlets","hamlets"]]){
  next.villageIdentity[key]=$(input)?.value.trim()||"";
 }
 Object.entries(fields).forEach(([id,key])=>{const isStats=id==="edit-stats-chart-title";if((scope==="stats")===isStats&&(scope==="stats"||scope==="content"))next[key]=$(id).value.trim();});
 next.contactDirectory={body:{...(siteContent.contactDirectory?.body||{})},staff:{...(siteContent.contactDirectory?.staff||{})}};
 if(scope==="content")Object.entries(contactRoster).forEach(([group,people])=>people.forEach(person=>{
  const name=$("contact-"+group+"-"+person.id+"-name"),phone=$("contact-"+group+"-"+person.id+"-phone");
  next.contactDirectory[group][person.id]={name:name?.value.trim()||"",phone:phone?.value.trim()||""};
 }));
 if(scope==="stats")villageStatGroups.forEach(group=>group.items.forEach(item=>{const input=$("village-stat-"+item.id);if(input)next.villageStats[item.id]=input.value.trim();}));
 const photoScope=scope==="photos";
 const failed=[];let uploadedCount=0;
 const submitters=[...$("site-content-form").querySelectorAll('button[type="submit"]')];
 submitters.forEach(x=>x.disabled=true);
 try{
 for(const [input,key] of [["upload-logo","logoUrl"],["upload-hero","heroUrl"],["upload-about","aboutUrl"],["upload-works","worksUrl"]]){
   const file=photoScope?$(input).files[0]:null;if(file){const r=await uploadMany([file],key);if(r.urls[0]){next[key]=r.urls[0];uploadedCount++;}failed.push(...r.failed);}
 }
 const historyPhotoFiles=photoScope?[...($("history-upload-photos")?.files||[])]:[];
 if(photoScope)next.historyCulture.oldPhotos=next.historyCulture.oldPhotos.filter(u=>!removedPhotos.history.has(u));
 if(historyPhotoFiles.length){const r=await uploadMany(historyPhotoFiles,"history-old-photos");next.historyCulture.oldPhotos.push(...r.urls);uploadedCount+=r.urls.length;failed.push(...r.failed);}
 const slideFiles=photoScope?[...($("upload-slideshow")?.files||[])]:[];
 if(photoScope)next.slideshowUrls=(next.slideshowUrls||[]).filter(u=>!removedPhotos.slides.has(u));
 if(slideFiles.length){const r=await uploadMany(slideFiles,"slideshow");next.slideshowUrls.push(...r.urls);uploadedCount+=r.urls.length;failed.push(...r.failed);}
 $("content-status").textContent="माहिती जतन होत आहे...";
 const {error}=await supabaseClient.from("website_content").upsert({id:"main",content:next,updated_at:new Date().toISOString()});
 if(error){$("content-status").textContent="बदल जतन झाले नाहीत. SQL सेटअप तपासा: "+error.message;return;}
 siteContent=next;applyContent(next);
 const scopeName={content:"वेबसाईट मजकूर",stats:"आकडेवारी",photos:"फोटो"}[scope]||"";
 let msg="["+scopeName+"] बदल यशस्वीरीत्या जतन झाले."+(uploadedCount?" "+uploadedCount+" फोटो अपलोड झाले.":"");
 if(failed.length)msg+=" हे फोटो अपलोड झाले नाहीत: "+failed.join(", ")+".";
 $("content-status").textContent=msg;
 if(photoScope){$("site-content-form").querySelectorAll('input[type="file"]').forEach(x=>x.value="");removedPhotos.slides.clear();removedPhotos.history.clear();renderPhotoManagers();}
 dirtyPanes.delete(scope);
 }finally{submitters.forEach(x=>x.disabled=false);}
}
// ---- फोटो: लहान करणे, एकावेळी ३ अपलोड, पूर्वावलोकन व जुने फोटो काढणे ----
const removedPhotos={slides:new Set(),history:new Set()};
async function shrinkImage(file){
 try{
  if(!/^image\/(jpeg|webp|png)$/.test(file.type)||typeof createImageBitmap!=="function")return file;
  if(file.type==="image/png"&&file.size<1.5*1024*1024)return file;
  const bmp=await createImageBitmap(file,{imageOrientation:"from-image"});
  const max=1600,scale=Math.min(1,max/Math.max(bmp.width,bmp.height));
  if(scale===1&&file.size<800*1024){bmp.close&&bmp.close();return file;}
  const c=document.createElement("canvas");c.width=Math.round(bmp.width*scale);c.height=Math.round(bmp.height*scale);
  c.getContext("2d").drawImage(bmp,0,0,c.width,c.height);bmp.close&&bmp.close();
  const png=file.type==="image/png",type=png?"image/png":"image/jpeg";
  const blob=await new Promise(r=>c.toBlob(r,type,0.85));
  if(!blob||blob.size>=file.size)return file;
  return new File([blob],file.name.replace(/\.[^.]+$/,"")+(png?".png":".jpg"),{type});
 }catch(e){return file;}
}
async function uploadMany(files,key){
 const urls=[],failed=[];let done=0,i=0;const total=files.length;
 const worker=async()=>{
  while(i<total){
   const idx=i++,file=files[idx];
   const small=await shrinkImage(file);
   const url=await uploadImage(small,key);
   if(url)urls[idx]=url;else failed.push(file.name);
   done++;$("content-status").textContent="फोटो अपलोड होत आहेत: "+done+"/"+total;
  }
 };
 await Promise.all(Array.from({length:Math.min(3,total)},worker));
 return {urls:urls.filter(Boolean),failed};
}
function renderPhotoManager(boxId,inputId,existing,removed){
 const box=$(boxId);if(!box)return;box.textContent="";
 existing.forEach(url=>{
  const f=document.createElement("figure");f.className="photo-tile"+(removed.has(url)?" is-removed":"");
  const img=document.createElement("img");img.src=url;img.alt="";img.loading="lazy";
  const b=document.createElement("button");b.type="button";b.className="photo-remove";b.textContent=removed.has(url)?"↺":"✕";
  b.setAttribute("aria-label",removed.has(url)?"परत ठेवा":"फोटो काढा");
  b.addEventListener("click",()=>{removed.has(url)?removed.delete(url):removed.add(url);renderPhotoManagers();});
  const cap=document.createElement("figcaption");cap.textContent=removed.has(url)?"जतन केल्यावर काढला जाईल":"";
  f.append(img,b,cap);box.append(f);
 });
 [...($(inputId)?.files||[])].forEach(file=>{
  const f=document.createElement("figure");f.className="photo-tile is-new";
  const img=document.createElement("img");img.src=URL.createObjectURL(file);img.alt="";
  const cap=document.createElement("figcaption");cap.textContent="नवीन";
  f.append(img,cap);box.append(f);
 });
 if(!box.children.length)box.innerHTML='<p class="muted">अजून फोटो नाहीत.</p>';
}
function renderPhotoManagers(){
 renderPhotoManager("slideshow-manager","upload-slideshow",siteContent.slideshowUrls||[],removedPhotos.slides);
 renderPhotoManager("history-photos-manager","history-upload-photos",siteContent.historyCulture?.oldPhotos||[],removedPhotos.history);
}
["upload-slideshow","history-upload-photos"].forEach(id=>$(id)?.addEventListener("change",renderPhotoManagers));
// ---- Admin टॅब ----
const dirtyPanes=new Set();
document.querySelectorAll("[data-admin-pane]").forEach(p=>{
 const mark=()=>dirtyPanes.add(p.dataset.adminPane);
 p.addEventListener("input",mark);p.addEventListener("change",mark);
 p.addEventListener("click",e=>{if(e.target.closest(".photo-remove"))mark();});
});
function showAdminTab(name,force){
 const current=document.querySelector("[data-admin-pane]:not([hidden])")?.dataset.adminPane;
 if(!force&&current&&current!==name&&dirtyPanes.has(current)){
  if(!confirm("या विभागातील बदल अजून जतन केलेले नाहीत. तरीही दुसऱ्या विभागात जायचे?"))return;
  dirtyPanes.delete(current);
  if(current==="photos"){document.querySelectorAll('#site-content-form input[type="file"]').forEach(x=>x.value="");removedPhotos.slides.clear();removedPhotos.history.clear();}
  else if(current==="content"||current==="stats")fillEditor();
  else if(current==="menu"){menuDraft=currentMenuItems();renderMenuEditor();}
 }
 document.querySelectorAll("[data-admin-tab]").forEach(b=>{const on=b.dataset.adminTab===name;b.classList.toggle("active",on);b.setAttribute("aria-selected",on);});
 document.querySelectorAll("[data-admin-pane]").forEach(p=>{p.hidden=p.dataset.adminPane!==name;});
 if(name==="photos")renderPhotoManagers();
 if(name==="menu")renderMenuEditor();
 const st=$("content-status");if(st)st.textContent="";
}
document.querySelectorAll("[data-admin-tab]").forEach(b=>b.addEventListener("click",()=>showAdminTab(b.dataset.adminTab)));
new MutationObserver(()=>{
 const logged=!$("admin-tools").hidden;
 $("login-box").hidden=logged;
 if(logged){dirtyPanes.clear();showAdminTab("notices",true);}
}).observe($("admin-tools"),{attributes:true,attributeFilter:["hidden"]});
async function uploadImage(file,key){
 if(!file.type.startsWith("image/")){$("content-status").textContent="कृपया image फाईल निवडा.";return null;}
 if(file.size>5*1024*1024){$("content-status").textContent="फोटो ५ MB पेक्षा लहान असावा.";return null;}
 const safe=file.name.replace(/[^a-zA-Z0-9._-]/g,"-");
 const path=`${key}/${Date.now()}-${Math.random().toString(36).slice(2,7)}-${safe}`;
 const {error}=await supabaseClient.storage.from(STORAGE_BUCKET).upload(path,file,{upsert:true,contentType:file.type});
 if(error){$("content-status").textContent="फोटो अपलोड झाला नाही. village photos bucket व Storage Policies तपासा.";console.error(error);return null;}
 return supabaseClient.storage.from(STORAGE_BUCKET).getPublicUrl(path).data.publicUrl;
}
function renderHomeContact(){
 const list=$("home-contact-list");if(!list)return;
 list.replaceChildren();
 const phones=String(siteContent.contactPhone||"").split(/[\n,;]+/).map(x=>x.trim()).filter(Boolean);
 const entries=[];
 if(siteContent.contactName)entries.push(["व्यक्ती",siteContent.contactName]);
 if(siteContent.contactRole)entries.push(["पद",siteContent.contactRole]);
 phones.forEach((number,i)=>entries.push([phones.length>1?"संपर्क क्रमांक "+(i+1):"फोन नंबर",number]));
 entries.push(["ई-मेल","grap.pimparebk1952@gmail.com"]);
 entries.push(["पत्ता",siteContent.address||defaults.address]);
 if(siteContent.contactNote)entries.push(["माहिती",siteContent.contactNote]);
 entries.forEach(([label,value])=>{const row=document.createElement("div");row.className="home-contact-entry";const strong=document.createElement("strong");strong.textContent=label;const span=document.createElement("span");span.textContent=value;row.append(strong,span);list.append(row);});
 if(entries.length>1){[...list.children].forEach(node=>list.append(node.cloneNode(true)));list.classList.add("is-animated");list.style.setProperty("--feed-duration",Math.max(12,entries.length*3)+"s");}
}

/* मुख्य मेनूमधील विकासकामे ड्रॉपडाउनमधून संबंधित उपविभाग उघडा */
document.addEventListener("click",event=>{
 const categoryLink=event.target.closest(".main-nav [data-work-category]");
 if(!categoryLink)return;
 event.preventDefault();event.stopPropagation();
 const selected=categoryLink.dataset.workCategory;
 const section=document.querySelector("#works");
 section?.querySelectorAll(".works-category-panel").forEach(p=>{
  const active=p.id==="work-panel-"+selected;p.hidden=!active;p.classList.toggle("active",active);
 });
 document.querySelectorAll(".main-nav .nav-dropdown-menu").forEach(m=>m.hidden=true);
 document.querySelectorAll(".main-nav .nav-dropdown-toggle").forEach(t=>t.setAttribute("aria-expanded","false"));
 document.querySelectorAll(".main-nav .nav-dropdown").forEach(d=>d.classList.remove("is-open"));
 if(section)openPanel("works","center");
});

/* नागरिक सेवा ड्रॉपडाउनमधून स्वतंत्र सेवा पॅनेल उघडा */
document.addEventListener("click",event=>{
 const serviceLink=event.target.closest(".main-nav [data-service-category]");
 if(!serviceLink)return;
 event.preventDefault();event.stopPropagation();
 const selected=serviceLink.dataset.serviceCategory;
 document.querySelectorAll(".main-nav .nav-dropdown-menu").forEach(m=>m.hidden=true);
 document.querySelectorAll(".main-nav .nav-dropdown-toggle").forEach(t=>t.setAttribute("aria-expanded","false"));
 document.querySelectorAll(".main-nav .nav-dropdown").forEach(d=>d.classList.remove("is-open"));
 openPanel("service-"+selected,"center");
});

/* Login मेनूमधील नागरिक Login निवडल्यास तक्रार पॅनेलमधील लॉगिन फॉर्म उघडा */
document.addEventListener("click",event=>{
 const citizenLogin=event.target.closest(".main-nav [data-login-target='citizen']");
 if(!citizenLogin)return;
 event.preventDefault();event.stopPropagation();
 document.querySelectorAll(".main-nav .nav-dropdown-menu").forEach(m=>m.hidden=true);
 document.querySelectorAll(".main-nav .nav-dropdown-toggle").forEach(t=>t.setAttribute("aria-expanded","false"));
 document.querySelectorAll(".main-nav .nav-dropdown").forEach(d=>d.classList.remove("is-open"));
 openPanel("service-complaint","center");
 $("citizen-show-login")?.click();
});

async function loadPublishedWorks(){
 const list=$("published-works-list");if(!list||!supabaseClient)return;
 const {data,error}=await supabaseClient.from("development_works")
  .select("title,description,amount,status,image_path,created_at")
  .eq("published",true).order("created_at",{ascending:false}).limit(50);
 list.replaceChildren();
 if(error){
  const p=document.createElement("p");p.className="muted";
  p.textContent="विकासकामांची माहिती सध्या उपलब्ध नाही.";
  list.append(p);console.error("Published development works:",error.message);return;
 }
 if(!data?.length){
  const p=document.createElement("p");p.className="muted";
  p.textContent="सध्या प्रकाशित विकासकामे उपलब्ध नाहीत.";
  list.append(p);return;
 }
 data.forEach(item=>{
  const card=document.createElement("article");card.className="published-work-card";
  if(item.image_path){
   const image=document.createElement("img");image.src=item.image_path;
   image.alt=item.title||"विकासकामाचे छायाचित्र";image.loading="lazy";card.append(image);
  }
  const body=document.createElement("div");body.className="published-work-content";
  const title=document.createElement("h4");title.textContent=item.title||"विकासकाम";
  const description=document.createElement("p");description.textContent=item.description||"";
  const meta=document.createElement("div");meta.className="published-work-meta";
  const status=document.createElement("span");status.textContent=item.status||"माहिती उपलब्ध";
  meta.append(status);
  if(item.amount!==null&&item.amount!==undefined&&String(item.amount).trim()!==""){
   const amount=document.createElement("strong");amount.textContent="रक्कम: ₹"+Number(item.amount).toLocaleString("en-IN");meta.append(amount);
  }
  body.append(title,description,meta);card.append(body);list.append(card);
 });
}


let editingDevelopmentWorkId=null;
function resetDevelopmentWorkForm(){
 const form=$("development-work-form");if(!form)return;
 form.reset();$("development-work-id").value="";editingDevelopmentWorkId=null;
 $("development-work-published").checked=true;
 $("development-work-submit").textContent="विकासकाम जतन करा";
 $("development-work-status-message").textContent="";
}
async function loadAdminDevelopmentWorks(){
 const list=$("admin-development-works-list");if(!list||!isAdmin)return;
 const {data,error}=await supabaseClient.from("development_works")
  .select("id,title,description,amount,status,image_path,published,created_at")
  .order("created_at",{ascending:false}).limit(100);
 list.replaceChildren();
 if(error){list.textContent="विकासकामे लोड झाली नाहीत: "+error.message;return;}
 if(!data?.length){list.textContent="अद्याप विकासकामांची नोंद नाही.";return;}
 data.forEach(item=>{
  const card=document.createElement("article");card.className="admin-record-card";
  const title=document.createElement("h4");title.textContent=item.title||"विकासकाम";
  const meta=document.createElement("p");meta.className="muted";
  meta.textContent=(item.status||"स्थिती नाही")+" • "+(item.published?"प्रसिद्ध":"प्रसिद्ध नाही");
  const desc=document.createElement("p");desc.textContent=item.description||"";
  const actions=document.createElement("div");actions.className="admin-record-actions";
  const edit=document.createElement("button");edit.type="button";edit.textContent="संपादित करा";
  edit.addEventListener("click",()=>{
   editingDevelopmentWorkId=item.id;$("development-work-id").value=item.id;
   $("development-work-title").value=item.title||"";
   $("development-work-description").value=item.description||"";
   $("development-work-amount").value=item.amount??"";
   $("development-work-status").value=item.status||"प्रस्तावित";
   $("development-work-published").checked=!!item.published;
   $("development-work-status-message").textContent="संपादनासाठी नोंद निवडली आहे. नवीन फोटो दिल्यास जुना फोटो बदलला जाईल.";
   $("development-work-submit").textContent="बदल जतन करा";
   $("development-work-form").scrollIntoView({behavior:"smooth",block:"center"});
  });
  const del=document.createElement("button");del.type="button";del.className="secondary";del.textContent="हटवा";
  del.addEventListener("click",async()=>{
   if(!confirm("हे विकासकाम कायमचे हटवायचे आहे का?"))return;
   const {error:deleteError}=await supabaseClient.from("development_works").delete().eq("id",item.id);
   if(deleteError){$("development-work-status-message").textContent="हटवता आले नाही: "+deleteError.message;return;}
   loadAdminDevelopmentWorks();loadPublishedWorks();renderHomeWorks();
  });
  actions.append(edit,del);card.append(title,meta,desc,actions);list.append(card);
 });
}
$("development-work-form")?.addEventListener("submit",async event=>{
 event.preventDefault();if(!isAdmin)return;
 const message=$("development-work-status-message");message.textContent="जतन होत आहे...";
 const payload={
  title:$("development-work-title").value.trim(),
  description:$("development-work-description").value.trim(),
  amount:$("development-work-amount").value?Number($("development-work-amount").value):null,
  status:$("development-work-status").value,
  published:$("development-work-published").checked
 };
 if(!payload.title){message.textContent="कामाचे नाव भरा.";return;}
 const imageFile=$("development-work-image").files[0];
 if(imageFile){
  const imageUrl=await uploadImage(imageFile,"development-works");
  if(!imageUrl){message.textContent="फोटो अपलोड झाला नाही. Storage bucket व Policies तपासा.";return;}
  payload.image_path=imageUrl;
 }
 const id=editingDevelopmentWorkId;
 const query=id
  ?supabaseClient.from("development_works").update(payload).eq("id",id)
  :supabaseClient.from("development_works").insert(payload);
 const {error}=await query;
 if(error){message.textContent="विकासकाम जतन झाले नाही: "+error.message;return;}
 resetDevelopmentWorkForm();message.textContent="विकासकाम यशस्वीरीत्या जतन झाले.";
 loadAdminDevelopmentWorks();loadPublishedWorks();renderHomeWorks();
});
$("development-work-cancel")?.addEventListener("click",resetDevelopmentWorkForm);
async function loadAdminComplaints(){
 const list=$("admin-complaints-list");if(!list||!isAdmin)return;
 const {data,error}=await supabaseClient.from("complaints")
  .select("id,complainant_name,complainant_mobile,title,category,description,location,status,admin_reply,created_at")
  .order("created_at",{ascending:false}).limit(100);
 list.replaceChildren();
 if(error){list.textContent="तक्रारी लोड झाल्या नाहीत: "+error.message;return;}
 if(!data?.length){list.textContent="अद्याप कोणतीही तक्रार प्राप्त झालेली नाही.";return;}
 data.forEach(item=>{
  const card=document.createElement("article");card.className="admin-record-card";
  const title=document.createElement("h4");title.textContent=item.title||"तक्रार";
  const details=document.createElement("p");details.textContent=[item.complainant_name,item.complainant_mobile,item.category,item.location].filter(Boolean).join(" • ");
  const desc=document.createElement("p");desc.textContent=item.description||"";
  const date=document.createElement("small");date.className="muted";date.textContent=item.created_at?new Date(item.created_at).toLocaleString("mr-IN"):"";
  const statusLabel=document.createElement("label");statusLabel.textContent="तक्रारीची स्थिती";
  const status=document.createElement("select");
  ["प्राप्त झाली","प्रक्रियेत","पूर्ण झाली","नामंजूर"].forEach(value=>{const option=document.createElement("option");option.value=value;option.textContent=value;status.append(option);});
  status.value=item.status||"प्राप्त झाली";
  const replyLabel=document.createElement("label");replyLabel.textContent="प्रशासनाचे उत्तर";
  const reply=document.createElement("textarea");reply.rows=3;reply.maxLength=3000;reply.value=item.admin_reply||"";
  const save=document.createElement("button");save.type="button";save.textContent="उत्तर व स्थिती जतन करा";
  save.addEventListener("click",async()=>{
   save.disabled=true;const {error:updateError}=await supabaseClient.from("complaints")
    .update({status:status.value,admin_reply:reply.value.trim()}).eq("id",item.id);
   save.disabled=false;save.textContent=updateError?"पुन्हा प्रयत्न करा":"जतन झाले";
   if(updateError)console.error("Complaint update:",updateError.message);
  });
  card.append(title,details,desc,date,statusLabel,status,replyLabel,reply,save);list.append(card);
 });
}
function setCitizenAuthMessage(message,isError=false){
 const el=$("citizen-auth-status");if(!el)return;
 el.textContent=message;el.classList.toggle("error-text",isError);
}
async function loadCitizenComplaints(){
 const list=$("citizen-my-complaints");if(!list||!supabaseClient)return;
 const {data:{user}}=await supabaseClient.auth.getUser();
 if(!user||user.is_anonymous){list.textContent="तक्रारी पाहण्यासाठी नागरिक लॉगिन करा.";return;}
 list.textContent="तुमच्या तक्रारी लोड होत आहेत...";
 const {data,error}=await supabaseClient.from("complaints")
  .select("id,title,category,description,location,status,admin_reply,created_at")
  .eq("user_id",user.id).order("created_at",{ascending:false}).limit(100);
 list.replaceChildren();
 if(error){list.textContent="तक्रारी लोड झाल्या नाहीत. पुन्हा प्रयत्न करा.";console.error("Citizen complaints:",error.message);return;}
 if(!data?.length){list.textContent="तुम्ही अद्याप कोणतीही तक्रार नोंदवलेली नाही.";return;}
 data.forEach(item=>{
  const card=document.createElement("article");card.className="citizen-complaint-entry";
  const title=document.createElement("h4");title.textContent=item.title||"तक्रार";
  const ref=document.createElement("small");ref.textContent="संदर्भ क्रमांक: "+item.id.slice(0,8).toUpperCase();
  const status=document.createElement("strong");status.className="citizen-complaint-status";status.textContent="स्थिती: "+(item.status||"प्राप्त झाली");
  const date=document.createElement("small");date.textContent=item.created_at?new Date(item.created_at).toLocaleString("mr-IN"):"";
  const desc=document.createElement("p");desc.textContent=item.description||"";
  card.append(title,ref,status,date,desc);
  if(item.admin_reply){const reply=document.createElement("p");reply.className="citizen-admin-reply";reply.textContent="ग्रामपंचायतीचे उत्तर: "+item.admin_reply;card.append(reply);}
  list.append(card);
 });
}
async function refreshCitizenAccount(){
 if(!supabaseClient)return;
 const {data:{session}}=await supabaseClient.auth.getSession();
 if(session?.user?.is_anonymous){await supabaseClient.auth.signOut();return;}
 const active=Boolean(session?.user&&!isAdmin);
 $("citizen-auth-choice").hidden=active;
 $("citizen-auth-forms").hidden=true;
 $("citizen-signup-form").hidden=true;
 $("citizen-login-form").hidden=true;
 $("citizen-account-active").hidden=!active;
 $("complaint-form").hidden=!active;
 if(active){
  $("citizen-account-email").textContent="लॉगिन: "+session.user.email;
  await loadCitizenComplaints();
 }
}
$("citizen-show-signup")?.addEventListener("click",()=>{
 $("citizen-auth-choice").hidden=true;$("citizen-auth-forms").hidden=false;
 $("citizen-signup-form").hidden=false;$("citizen-login-form").hidden=true;
 setCitizenAuthMessage("");
});
$("citizen-show-login")?.addEventListener("click",()=>{
 $("citizen-auth-choice").hidden=true;$("citizen-auth-forms").hidden=false;
 $("citizen-signup-form").hidden=true;$("citizen-login-form").hidden=false;
 setCitizenAuthMessage("");
});
document.querySelectorAll("[data-citizen-auth-back]").forEach(button=>button.addEventListener("click",()=>{
 $("citizen-auth-forms").hidden=true;$("citizen-signup-form").hidden=true;$("citizen-login-form").hidden=true;
 $("citizen-auth-choice").hidden=false;setCitizenAuthMessage("");
}));
$("citizen-signup-form")?.addEventListener("submit",async e=>{
 e.preventDefault();if(!supabaseClient){setCitizenAuthMessage("लॉगिन सेवा उपलब्ध नाही.",true);return;}
 const email=$("citizen-signup-email").value.trim().toLowerCase();
 const password=$("citizen-signup-password").value;
 if(password!==$("citizen-signup-confirm").value){setCitizenAuthMessage("दोन्ही पासवर्ड जुळत नाहीत.",true);return;}
 const button=e.submitter;button.disabled=true;setCitizenAuthMessage("खाते तयार करत आहोत...");
 const {data,error}=await supabaseClient.auth.signUp({
  email,password,options:{
   data:{full_name:$("citizen-signup-name").value.trim()},
   emailRedirectTo:"https://pimpare-bk-website.pimparebk.workers.dev/"
  }
 });
 button.disabled=false;
 if(error){setCitizenAuthMessage("खाते तयार झाले नाही. ई-मेल तपासा किंवा पुन्हा प्रयत्न करा.",true);console.error("Citizen signup:",error.message);return;}
 if(data.session){setCitizenAuthMessage("खाते तयार झाले. तुम्ही लॉगिन झाला आहात.");await refreshCitizenAccount();}
 else setCitizenAuthMessage("खाते तयार झाले. Gmail उघडून Verification Link वर क्लिक करा. त्यानंतर लॉगिन करा.");
 $("citizen-signup-form").reset();
});
$("citizen-login-form")?.addEventListener("submit",async e=>{
 e.preventDefault();if(!supabaseClient){setCitizenAuthMessage("लॉगिन सेवा उपलब्ध नाही.",true);return;}
 const button=e.submitter;button.disabled=true;setCitizenAuthMessage("लॉगिन करत आहोत...");
 const {data,error}=await supabaseClient.auth.signInWithPassword({
  email:$("citizen-login-email").value.trim(),password:$("citizen-login-password").value
 });
 button.disabled=false;
 if(error){
  if(error.code==="email_not_confirmed"){
   const {error:resendError}=await supabaseClient.auth.resend({type:"signup",email:$("citizen-login-email").value.trim().toLowerCase(),options:{emailRedirectTo:"https://pimpare-bk-website.pimparebk.workers.dev/"}});
   setCitizenAuthMessage(resendError?"पडताळणी ई-मेल पुन्हा पाठवता आला नाही. थोड्या वेळाने प्रयत्न करा.":"तुमचे खाते अजून पडताळलेले नाही. नवीन Gmail Verification Link पाठवली आहे. जुनी लिंक वापरू नका.",Boolean(resendError));
   button.disabled=false;return;
  }
  setCitizenAuthMessage("लॉगिन झाले नाही. ई-मेल आणि पासवर्ड तपासा.",true);console.error("Citizen login:",error.message);return;
 }
 const {data:profile}=await supabaseClient.from("profiles").select("role").eq("id",data.user.id).maybeSingle();
 if(profile?.role==="admin"){
  await supabaseClient.auth.signOut();setCitizenAuthMessage("Admin खात्यासाठी Admin लॉगिन विभाग वापरा.",true);return;
 }
 setCitizenAuthMessage("लॉगिन यशस्वी.");await refreshCitizenAccount();
});
$("citizen-forgot-password")?.addEventListener("click",async()=>{
 const email=$("citizen-login-email").value.trim();
 if(!email){setCitizenAuthMessage("आधी तुमचा ई-मेल आयडी भरा.",true);return;}
 const {error}=await supabaseClient.auth.resetPasswordForEmail(email,{redirectTo:"https://pimpare-bk-website.pimparebk.workers.dev/"});
 setCitizenAuthMessage(error?"पासवर्ड रीसेट ई-मेल पाठवता आला नाही. पुन्हा प्रयत्न करा.":"पासवर्ड रीसेट करण्यासाठी ई-मेल पाठवला आहे.",Boolean(error));
});
$("citizen-refresh-complaints")?.addEventListener("click",loadCitizenComplaints);
$("citizen-logout")?.addEventListener("click",async()=>{
 await supabaseClient.auth.signOut();$("citizen-my-complaints").replaceChildren();setCitizenAuthMessage("लॉगआउट झाले.");await refreshCitizenAccount();
});
$("complaint-form")?.addEventListener("submit",async event=>{
 event.preventDefault();
 const status=$("complaint-status"),button=event.submitter;
 if(!supabaseClient){status.textContent="तक्रार सेवा सध्या उपलब्ध नाही.";return;}
 const {data:{session}}=await supabaseClient.auth.getSession();
 if(!session?.user||session.user.is_anonymous){status.textContent="तक्रार नोंदवण्यासाठी आधी नागरिक लॉगिन करा.";return;}
 button.disabled=true;status.textContent="तक्रार नोंदवत आहोत...";
 const payload={
  user_id:session.user.id,
  complainant_name:$("complainant-name").value.trim(),
  complainant_mobile:$("complainant-mobile").value.trim(),
  category:$("complaint-category").value,
  title:$("complaint-title").value.trim(),
  description:$("complaint-description").value.trim(),
  location:$("complaint-location").value.trim()||null
 };
 const {data,error}=await supabaseClient.from("complaints").insert(payload).select("id").single();
 button.disabled=false;
 if(error){status.textContent="तक्रार नोंदवता आली नाही. कृपया पुन्हा प्रयत्न करा.";console.error("Complaint submit:",error.message);return;}
 $("complaint-form").reset();
 status.textContent="तुमची तक्रार नोंदवली आहे. संदर्भ क्रमांक: "+data.id.slice(0,8).toUpperCase();
 await loadCitizenComplaints();
});
async function renderHomeWorks(){
 const list=$("home-works-list");if(!list||!supabaseClient)return;
 const {data,error}=await supabaseClient.from("development_works").select("title,description,status,created_at").eq("published",true).order("created_at",{ascending:false}).limit(30);
 list.replaceChildren();
 if(error||!data?.length){const p=document.createElement("p");p.className="home-feed-empty";p.textContent=error?"विकासकामांची माहिती सध्या उपलब्ध नाही.":"सध्या प्रकाशित विकासकामे नाहीत.";list.append(p);return;}
 const addItems=items=>items.forEach(item=>{const row=document.createElement("article");row.className="home-work-entry";const title=document.createElement("strong");title.textContent=item.title||"विकासकाम";const desc=document.createElement("p");desc.textContent=item.description||"";const status=document.createElement("small");status.textContent=item.status||"माहिती उपलब्ध";row.append(title,desc,status);list.append(row);});
 addItems(data);addItems(data.map(item=>({...item})));
 list.classList.add("is-animated");list.style.setProperty("--feed-duration",Math.max(14,data.length*4)+"s");
}
async function loadNotices(){
 if(!supabaseClient)return;
 const {data,error}=await supabaseClient.from("notices").select("id,title,content,created_at").order("created_at",{ascending:false}).limit(50);
 if(error){noticeList.innerHTML='<p class="muted">सूचना सध्या उपलब्ध नाहीत.</p>';const home=$("home-notice-list");if(home)home.innerHTML='<p class="home-notice-empty">सूचना सध्या उपलब्ध नाहीत.</p>';console.error(error.message);return;}
 noticeList.replaceChildren();
 const homeNoticeList=$("home-notice-list");
 if(homeNoticeList)homeNoticeList.replaceChildren();
 if(!data?.length){
  noticeList.innerHTML='<p class="muted">सध्या नवीन सूचना नाहीत.</p>';
  if(homeNoticeList)homeNoticeList.innerHTML='<p class="home-notice-empty">सध्या नवीन सूचना नाहीत.</p>';
  return;
 }
 const makeHomeItem=item=>{
  const article=document.createElement("article");article.className="home-notice-item";
  const p=document.createElement("p");p.textContent=item.content||"";
  article.append(p);return article;
 };
 const homeItems=data.map(makeHomeItem);
 if(homeNoticeList){
  homeItems.forEach(item=>homeNoticeList.append(item));
  homeItems.forEach(item=>homeNoticeList.append(item.cloneNode(true)));
  homeNoticeList.classList.add("is-animated");
  homeNoticeList.style.setProperty("--notice-duration",Math.max(7,homeItems.length*2.5)+"s");
 }
 for(const item of data){
  const article=document.createElement("article");article.className="notice";
  const h=document.createElement("h3");h.textContent=item.title||"सूचना";
  const p=document.createElement("p");p.textContent=item.content||"";
  const date=document.createElement("div");date.className="notice-date";date.textContent=item.created_at?new Date(item.created_at).toLocaleDateString("mr-IN"):"";
  article.append(h,p,date);
  if(isAdmin){const actions=document.createElement("div");actions.className="notice-actions";
   const edit=document.createElement("button");edit.type="button";edit.textContent="संपादित करा";edit.addEventListener("click",()=>editNotice(item));
   const del=document.createElement("button");del.type="button";del.className="secondary";del.textContent="हटवा";del.addEventListener("click",()=>deleteNotice(item.id));
   actions.append(edit,del);article.append(actions);}
  noticeList.append(article);
 }
}
async function editNotice(item){
 const title=prompt("सूचनेचे शीर्षक बदला:",item.title);if(title===null)return;
 const content=prompt("सूचनेची माहिती बदला:",item.content||"");if(content===null)return;
 const {error}=await supabaseClient.from("notices").update({title:title.trim(),content:content.trim()}).eq("id",item.id);
 if(error){statusEl.textContent="सूचना बदलता आली नाही: "+error.message;return;}statusEl.textContent="सूचना अपडेट झाली.";loadNotices();
}
async function deleteNotice(id){
 if(!confirm("ही सूचना कायमची हटवायची आहे का?"))return;
 const {error}=await supabaseClient.from("notices").delete().eq("id",id);
 if(error){statusEl.textContent="सूचना हटवता आली नाही: "+error.message;return;}statusEl.textContent="सूचना हटवली.";loadNotices();
}
$("login-form").addEventListener("submit",async e=>{
 e.preventDefault();if(!supabaseClient){statusEl.textContent="आधी Supabase सेटिंग पूर्ण करा.";return;}
 const {data,error}=await supabaseClient.auth.signInWithPassword({email:$("email").value.trim(),password:$("password").value});
 if(error){statusEl.textContent="लॉगिन झाले नाही. ई-मेल आणि पासवर्ड तपासा.";return;}
 const {data:profile,error:pe}=await supabaseClient.from("profiles").select("role").eq("id",data.user.id).single();
 if(pe||profile?.role!=="admin"){await supabaseClient.auth.signOut();statusEl.textContent="या खात्याला Admin परवानगी नाही.";return;}
 isAdmin=true;statusEl.textContent="एकमेव Admin लॉगिन यशस्वी.";
 $("admin-tools").hidden=false;fillEditor();loadNotices();loadAdminDevelopmentWorks();loadAdminComplaints();
});
$("notice-form").addEventListener("submit",async e=>{
 e.preventDefault();if(!isAdmin)return;
 const {data:{user}}=await supabaseClient.auth.getUser();
 const {error}=await supabaseClient.from("notices").insert({title:$("notice-title").value.trim(),content:$("notice-body").value.trim()});
 if(error){statusEl.textContent="सूचना जतन झाली नाही: "+error.message;return;}
 $("notice-form").reset();statusEl.textContent="सूचना जतन झाली.";loadNotices();
});
$("site-content-form").addEventListener("submit",saveSiteContent);
$("logout").addEventListener("click",async()=>{
 if(supabaseClient)await supabaseClient.auth.signOut();isAdmin=false;$("admin-tools").hidden=true;statusEl.textContent="लॉगआउट झाले.";loadNotices();
});

