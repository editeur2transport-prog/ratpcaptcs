(() => {
  const cfg = window.APP_CONFIG || {};
  const configured = cfg.SUPABASE_URL?.startsWith("https://") && cfg.SUPABASE_ANON_KEY && !cfg.SUPABASE_ANON_KEY.startsWith("COLLE_");
  const $ = id => document.getElementById(id);
  const show = id => $(id).classList.remove("hidden");
  const hide = id => $(id).classList.add("hidden");
  if (!configured || !window.supabase) { show("setup"); return; }
  const db = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY);
  let profile = null;

  function view(which) {
    ["login","driver","admin","blocked"].forEach(x => hide(x));
    show(which);
    $("top-user").textContent = profile ? `${profile.display_name} · ${profile.matricule}` : "";
  }
  async function invoke(fn, body) {
    const { data, error } = await db.functions.invoke(fn, { body });
    if (error) throw error;
    if (data?.error) throw new Error(data.error);
    return data;
  }
  async function loadProfile() {
    const { data: { user } } = await db.auth.getUser();
    if (!user) { profile = null; view("login"); return; }
    const { data, error } = await db.from("profiles").select("*").eq("id", user.id).single();
    if (error || !data) { await db.auth.signOut(); view("login"); return; }
    profile = data;
    if (profile.status !== "active") { view("blocked"); return; }
    if (profile.role === "admin") { view("admin"); await loadUsers(); await loadAdminShifts(); }
    else { view("driver"); await loadDriverShifts(); }
  }
  $("login-form").addEventListener("submit", async e => {
    e.preventDefault(); $("login-error").textContent = "";
    const matricule = $("login-id").value.trim();
    const email = `${matricule}@login.ratpcaptcs.invalid`;
    const { error } = await db.auth.signInWithPassword({ email, password: $("login-pass").value });
    if (error) { $("login-error").textContent = "Matricule ou mot de passe incorrect."; return; }
    await loadProfile();
  });
  async function logout() { await db.auth.signOut(); profile = null; view("login"); }
  $("top-user").addEventListener("click", logout);
  async function loadUsers() {
    const { data, error } = await db.from("profiles").select("*").order("created_at",{ascending:false});
    if (error) { $("users-list").textContent = "Impossible de charger les comptes."; return; }
    $("users-list").innerHTML = `<table><thead><tr><th>Conducteur</th><th>Pseudo Roblox</th><th>Matricule</th><th>Statut</th><th>Actions</th></tr></thead><tbody>${data.filter(x=>x.role!=="admin").map(x=>`<tr><td>${esc(x.display_name)}</td><td>${esc(x.roblox_username)}</td><td>${esc(x.matricule)}</td><td><span class="status ${x.status}">${statusLabel(x.status)}</span></td><td><div class="actions">${x.status==="active"?`<button class="warning" data-action="suspend" data-id="${x.id}">Suspendre</button><button class="danger" data-action="dismiss" data-id="${x.id}">Licencier</button>`:`<button class="secondary" data-action="activate" data-id="${x.id}">Réactiver</button>`}</div></td></tr>`).join("")}</tbody></table>`;
    $("shift-driver").innerHTML = data.filter(x=>x.role==="driver" && x.status==="active").map(x=>`<option value="${x.id}">${esc(x.display_name)} (${esc(x.matricule)})</option>`).join("");
  }
  const esc = s => String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const statusLabel = s => ({active:"Actif",suspended:"Suspendu",dismissed:"Licencié"}[s]||s);
  $("create-form").addEventListener("submit", async e => {
    e.preventDefault(); $("create-message").textContent = "Création en cours…";
    try {
      await invoke("admin-create-user", {display_name:$("new-name").value.trim(),roblox_username:$("new-roblox").value.trim(),matricule:$("new-mat").value.trim(),password:$("new-pass").value});
      $("create-message").textContent = "Compte créé. Communique le matricule et le mot de passe au conducteur de façon privée.";
      e.target.reset(); await loadUsers();
    } catch(err) { $("create-message").textContent = "Erreur : " + err.message; }
  });
  $("users-list").addEventListener("click", async e => {
    const b=e.target.closest("button[data-action]"); if(!b)return;
    const action=b.dataset.action, id=b.dataset.id;
    let status=({suspend:"suspended",dismiss:"dismissed",activate:"active"})[action];
    if(!confirm(action==="dismiss"?"Confirmer le licenciement ? Le compte sera bloqué mais conservé dans les archives.":"Confirmer cette modification ?"))return;
    try { await invoke("admin-update-user",{user_id:id,status}); await loadUsers(); }
    catch(err){alert("Erreur : "+err.message);}
  });
  $("refresh-users").onclick=loadUsers;
  document.querySelectorAll(".tab").forEach(b=>b.onclick=()=>{
    document.querySelectorAll(".tab").forEach(x=>x.classList.toggle("active",x===b));
    ["accounts","planning"].forEach(t=>$("tab-"+t).classList.toggle("hidden",t!==b.dataset.tab));
    if(b.dataset.tab==="planning")loadAdminShifts();
  });
  $("shift-form").addEventListener("submit",async e=>{
    e.preventDefault(); $("shift-message").textContent="Publication…";
    const payload={driver_id:$("shift-driver").value,service_date:$("shift-date").value,line:$("shift-line").value.trim(),vehicle:$("shift-bus").value.trim(),start_time:$("shift-start").value,end_time:$("shift-end").value,notes:$("shift-notes").value.trim()};
    const {error}=await db.from("shifts").insert(payload);
    $("shift-message").textContent=error?"Erreur : "+error.message:"Service publié.";
    if(!error){e.target.reset();await loadAdminShifts();}
  });
  async function loadAdminShifts(){
    const {data,error}=await db.from("shifts").select("*,profiles(display_name,matricule)").order("service_date",{ascending:true});
    if(error){$("admin-shifts").textContent="Impossible de charger les services.";return;}
    $("admin-shifts").innerHTML=tableShifts(data,true);
  }
  async function loadDriverShifts(){
    $("driver-name").textContent=profile.display_name;$("driver-matricule").textContent=profile.matricule;
    $("driver-roblox").textContent=profile.roblox_username;$("driver-mat").textContent=profile.matricule;$("driver-status").textContent=statusLabel(profile.status);
    const {data,error}=await db.from("shifts").select("*").eq("driver_id",profile.id).order("service_date",{ascending:true});
    $("driver-shifts").innerHTML=error?"Impossible de charger les horaires.":tableShifts(data,false);
  }
  function tableShifts(rows,admin){
    if(!rows?.length)return "<p>Aucun service publié pour le moment.</p>";
    return `<table><thead><tr>${admin?"<th>Conducteur</th>":""}<th>Date</th><th>Ligne</th><th>Véhicule</th><th>Prise</th><th>Fin</th><th>Détails</th></tr></thead><tbody>${rows.map(r=>`<tr>${admin?`<td>${esc(r.profiles?.display_name)} (${esc(r.profiles?.matricule)})</td>`:""}<td>${esc(r.service_date)}</td><td>${esc(r.line)}</td><td>${esc(r.vehicle||"—")}</td><td>${esc(r.start_time)}</td><td>${esc(r.end_time)}</td><td>${esc(r.notes||"—")}</td></tr>`).join("")}</tbody></table>`;
  }
  $("refresh-shifts").onclick=loadAdminShifts;
  db.auth.onAuthStateChange((_event)=>{loadProfile();});
  loadProfile();
})();