// सार्वजनिक Supabase प्रकल्प माहिती खाली भरा. service_role key कधीही येथे ठेवू नका.
const SUPABASE_URL = "https://ypcmnqordusuyaoxwzyr.supabase.co/rest/v1/";
const SUPABASE_ANON_KEY = "sb_publishable_7DnwSOpdU-mf6Ay8Cb0HTg_uB7FkDU5";

let supabaseClient = null;
const statusEl = document.getElementById("admin-status");
const noticeList = document.getElementById("notice-list");
document.getElementById("year").textContent = new Date().getFullYear();

function configured() {
  return SUPABASE_URL.startsWith("https://") &&
    !SUPABASE_URL.includes("PASTE_") &&
    !SUPABASE_ANON_KEY.includes("PASTE_") &&
    typeof window.supabase !== "undefined";
}
if (configured()) {
  supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  loadNotices();
} else {
  noticeList.innerHTML = '<p class="muted">सूचना लवकरच येथे प्रसिद्ध होतील.</p>';
  statusEl.textContent = "Admin सुविधा सुरू करण्यासाठी Supabase Project URL आणि anon key सेट करणे बाकी आहे.";
}

async function loadNotices() {
  if (!supabaseClient) return;
  const { data, error } = await supabaseClient.from("notices")
    .select("id,title,content,created_at")
    .order("created_at", { ascending: false }).limit(20);
  if (error) {
    noticeList.innerHTML = '<p class="muted">सूचना सध्या उपलब्ध नाहीत. कृपया नंतर प्रयत्न करा.</p>';
    console.error("Notice load error:", error.message);
    return;
  }
  if (!data || data.length === 0) {
    noticeList.innerHTML = '<p class="muted">सध्या नवीन सूचना नाहीत.</p>';
    return;
  }
  noticeList.replaceChildren();
  for (const item of data) {
    const article = document.createElement("article");
    article.className = "notice";
    const title = document.createElement("h3");
    title.textContent = item.title || "सूचना";
    const body = document.createElement("p");
    body.textContent = item.content || "";
    const date = document.createElement("div");
    date.className = "notice-date";
    date.textContent = item.created_at ? new Date(item.created_at).toLocaleDateString("mr-IN") : "";
    article.append(title, body, date);
    noticeList.append(article);
  }
}

document.getElementById("login-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!supabaseClient) {
    statusEl.textContent = "Supabase सेटिंग पूर्ण झाल्यावर लॉगिन सुरू होईल.";
    return;
  }
  const email = document.getElementById("email").value.trim();
  const password = document.getElementById("password").value;
  const { data, error } = await supabaseClient.auth.signInWithPassword({ email, password });
  if (error) {
    statusEl.textContent = "लॉगिन झाले नाही. ई-मेल आणि पासवर्ड तपासा.";
    return;
  }
  const { data: profile, error: profileError } = await supabaseClient
    .from("profiles").select("role").eq("id", data.user.id).single();
  if (profileError || profile?.role !== "admin") {
    await supabaseClient.auth.signOut();
    statusEl.textContent = "या खात्याला Admin परवानगी नाही.";
    return;
  }
  statusEl.textContent = "Admin लॉगिन यशस्वी.";
  document.getElementById("admin-tools").hidden = false;
});

document.getElementById("notice-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!supabaseClient) return;
  const title = document.getElementById("notice-title").value.trim();
  const content = document.getElementById("notice-body").value.trim();
  const { data: authData } = await supabaseClient.auth.getUser();
  if (!authData.user) {
    statusEl.textContent = "कृपया पुन्हा Admin लॉगिन करा.";
    return;
  }
  const { error } = await supabaseClient.from("notices").insert({
    title, content, created_by: authData.user.id
  });
  if (error) {
    statusEl.textContent = "सूचना जतन झाली नाही. डेटाबेसमधील कॉलम/परवानग्या तपासाव्या लागतील.";
    console.error("Notice insert error:", error.message);
    return;
  }
  document.getElementById("notice-form").reset();
  statusEl.textContent = "सूचना जतन झाली.";
  loadNotices();
});

document.getElementById("logout").addEventListener("click", async () => {
  if (supabaseClient) await supabaseClient.auth.signOut();
  document.getElementById("admin-tools").hidden = true;
  statusEl.textContent = "लॉगआउट झाले.";
});
