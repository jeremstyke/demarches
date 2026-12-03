/* Lettre de motivation : rédaction par l'IA, aperçu A4, PDF, enregistrement dans le compte. */
(function () {
  "use strict";
  var AI = "https://cvlibre-ai-production.up.railway.app", KEY = "cvlibre.letter", IDK = "cvlibre.letterid";
  var $ = function (s) { return document.querySelector(s); };
  var F = ["job", "company", "ad", "profile", "tone", "name", "contact", "rcpt", "city", "subject", "body", "title"];
  var S = {}, curId = null, cvs = [], user = null;
  try { S = JSON.parse(localStorage.getItem(KEY) || "{}") || {}; curId = localStorage.getItem(IDK) || null; } catch (e) { S = {}; }
  function store() { try { localStorage.setItem(KEY, JSON.stringify(S)); if (curId) localStorage.setItem(IDK, curId); else localStorage.removeItem(IDK); } catch (e) {} }
  function el(id) { return $("#lt-" + id); }
  function fillFields() { F.forEach(function (id) { var e = el(id); if (e) e.value = S[id] || (id === "tone" ? "classique" : ""); }); }
  F.forEach(function (id) { var e = el(id); if (e) e.addEventListener("input", function () { S[id] = e.value; store(); paint(); }); });
  fillFields();
  /* Arrivée depuis une offre d'emploi (/offres-emploi/) : poste, entreprise et annonce pré-remplis. */
  var FROM = null;
  if (/[?&]offre=1/.test(location.search)) {
    try { FROM = JSON.parse(localStorage.getItem("cvlibre.offre") || "null"); } catch (e) {}
    if (FROM && Date.now() - (FROM.at || 0) < 864e5) {
      S.job = String(FROM.titre || "").slice(0, 100); S.company = String(FROM.entreprise || "").slice(0, 100); S.ad = String(FROM.ad || "").slice(0, 4000);
      if (S.company && !(S.rcpt || "").trim()) S.rcpt = S.company;
      S.subject = ""; S.body = ""; curId = null; store(); fillFields();
      setTimeout(function () { var m = $("#lt-msg"); if (m) m.textContent = "L'offre « " + S.job + " » est déjà remplie. Décrivez votre parcours en quelques lignes (ou choisissez un de vos CV), puis cliquez sur Rédiger ma lettre."; var pr = $("#lt-profile"); if (pr) pr.focus(); }, 300);
    } else FROM = null;
  }

  /* aperçu */
  var sheet = $("#lt-sheet"), box = $("#lt-box");
  function node(tag, cls, txt) { var n = document.createElement(tag); if (cls) n.className = cls; if (txt != null) n.textContent = txt; return n; }
  function lines(txt, cls) { var d = node("div", cls); String(txt || "").split("\n").forEach(function (l) { if (l.trim()) d.appendChild(node("div", "", l.trim())); }); return d; }
  function today() { return new Date().toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" }); }
  function paint() {
    sheet.textContent = "";
    var from = node("div", "lt-from"); if ((S.name || "").trim()) from.appendChild(node("div", "lt-name", S.name.trim())); lines(S.contact).childNodes.forEach(function (c) { from.appendChild(c.cloneNode(true)); });
    sheet.appendChild(from);
    sheet.appendChild(lines(S.rcpt, "lt-to"));
    sheet.appendChild(node("div", "lt-date", ((S.city || "").trim() ? "Fait à " + S.city.trim() + ", le " : "Le ") + today()));
    if ((S.subject || "").trim()) { var o = node("div", "lt-obj"); o.appendChild(node("strong", "", "Objet : ")); o.appendChild(document.createTextNode(S.subject.trim())); sheet.appendChild(o); }
    String(S.body || "").split(/\n\s*\n/).forEach(function (p) { if (p.trim()) sheet.appendChild(node("p", "lt-p", p.trim().replace(/\n/g, " "))); });
    if ((S.name || "").trim()) sheet.appendChild(node("div", "lt-sign", S.name.trim()));
    fit();
  }
  function fit() {
    var w = box.clientWidth || 360, k = Math.min(1, w / 794);
    sheet.style.transform = "scale(" + k + ")"; box.style.height = Math.ceil(Math.max(sheet.offsetHeight, 1123) * k) + "px";
  }
  window.addEventListener("resize", fit);
  window.addEventListener("beforeprint", function () { sheet.style.transform = "none"; box.style.height = "auto"; });
  window.addEventListener("afterprint", fit);

  /* IA */
  var gen = $("#lt-gen"), msg = $("#lt-msg");
  var ERR = {
    pass: "Le service IA est momentanément indisponible. Réessayez dans un instant.",
    limit: "Vos 5 aides IA gratuites du jour sont utilisées.",
    busy: "Le service est très demandé. Réessayez dans quelques minutes.",
    net: "Connexion impossible. Vérifiez votre connexion et réessayez.",
    parse: "L'IA n'a pas réussi cette fois. Réessayez, cette utilisation n'est pas décomptée.",
    api: "L'IA n'a pas réussi cette fois. Réessayez, cette utilisation n'est pas décomptée."
  };
  /* 1 dec 2026 (Jeremy) : limite IA du jour atteinte, message clair avec l'offre du compte */
  function iaLimite(after) {
    if (window.CVP && window.CVP.paid && window.CVP.paid()) return;
    var old = document.getElementById("ia-up"); if (old) old.remove();
    var d = document.createElement("div"); d.id = "ia-up";
    d.style.cssText = "margin:12px 0;padding:16px;border:2px solid #E9C46A;border-radius:12px;background:#FFF8E6;color:#162033;line-height:1.45";
    d.innerHTML = '<b style="font-size:1.05em">Vos 5 aides IA gratuites du jour sont utilisées.</b>' +
      '<p style="margin:8px 0">Avec le compte PDF Démarches, continuez tout de suite : jusqu\'à 50 aides IA par jour pour votre CV, vos lettres et vos courriers, sans publicité, et vos documents gardés en sécurité.</p>' +
      '<a href="/compte/?src=ia-limite" style="display:inline-block;background:#1d4ed8;color:#fff;font-weight:700;padding:12px 18px;border-radius:10px;text-decoration:none">' + (Date.now() < Date.parse('2027-01-01T00:00:00+01:00') ? 'Prendre 1 an pour 4,99 € (offre spéciale)' : 'Prendre 1 an pour 9,99 €') + '</a>' +
      '<p style="margin:8px 0 0;font-size:.9em;color:#475569">Payé une seule fois, sans abonnement ni renouvellement automatique. Ou revenez demain pour 5 nouvelles aides gratuites.</p>';
    after.insertAdjacentElement("afterend", d);
    try { if (window.dmHit) window.dmHit("lead", "ia-limite"); } catch (e) {}
  }
  function passKey() { try { var o = JSON.parse(localStorage.getItem("cvlibre.pass")); return o && o.key ? o.key : ""; } catch (e) { return ""; } }
  function compact(d) {
    if (!d) return null;
    var c = { name: d.name, title: d.title, summary: d.summary, skills: d.skills, exp: (d.exp || []).slice(0, 6).map(function (x) { return { role: x.role, company: x.company, from: x.from, to: x.to, desc: x.desc }; }), edu: (d.edu || []).slice(0, 4).map(function (x) { return { degree: x.degree, school: x.school }; }), langs: d.langs };
    return JSON.stringify(c).slice(0, 4000);
  }
  function selCv() { var id = $("#lt-cv").value; for (var i = 0; i < cvs.length; i++) if (cvs[i].id === id) return cvs[i]; return null; }
  var P = window.CVPASS, lock = $("#lt-lock");
  function needPass(txt) { if (P && P.paid()) return false; if (txt) { msg.textContent = txt; } lock.hidden = false; var b = $("#pass-btn"); if (b) b.focus({ preventScroll: true }); lock.scrollIntoView({ behavior: "smooth", block: "center" }); return true; }
  function syncLock() { lock.hidden = !!(P && P.paid()); }
  if (P) { P.onChange(syncLock); } syncLock();
  gen.addEventListener("click", function () {
    if (needPass("La rédaction par l'IA est réservée au Pass 1 an.")) return;
    var job = (S.job || "").trim();
    if (!job) { msg.textContent = "Indiquez d'abord le poste visé."; el("job").focus(); return; }
    var cv = selCv();
    if (!cv && (S.profile || "").trim().length < 20) { msg.textContent = "Décrivez votre parcours en quelques lignes, ou partez d'un de vos CV."; el("profile").focus(); return; }
    gen.disabled = true; gen.textContent = "Rédaction en cours..."; msg.textContent = "";
    var payload = { job: { title: job, company: (S.company || "").trim(), ad: (S.ad || "").slice(0, 4000) }, tone: S.tone || "classique", profile: (S.profile || "").slice(0, 2500), cv: cv ? compact(cv.data) : null };
    var k = (window.CVP && window.CVP.tok()) || (P && P.key()) || passKey(); if (k) payload.key = k;
    fetch(AI + "/letter", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(payload) })
      .then(function (r) { return r.json().catch(function () { return {}; }); }).catch(function () { return { error: "net" }; })
      .then(function (j) {
        gen.disabled = false; gen.textContent = "Rédiger ma lettre avec l'IA";
        if (j.error === "pass") { needPass(); }
        if (j.error === "limit") iaLimite(msg);
        if (j.error || !j.letter) { msg.textContent = ERR[j.error] || ERR.api; return; }
        S.subject = j.letter.subject || S.subject || ""; S.body = j.letter.body || "";
        if (!(S.rcpt || "").trim() && (S.company || "").trim()) S.rcpt = S.company.trim();
        if (cv && cv.data) {
          if (!(S.name || "").trim()) S.name = cv.data.name || "";
          if (!(S.contact || "").trim()) S.contact = [cv.data.city, cv.data.phone, cv.data.email].filter(Boolean).join("\n");
          if (!(S.city || "").trim()) S.city = cv.data.city || "";
        }
        fillFields(); store(); paint();
        msg.textContent = "Votre lettre est prête. Relisez-la et corrigez-la : l'IA peut se tromper." + (typeof j.left === "number" ? " Il vous reste " + j.left + " utilisation" + (j.left > 1 ? "s" : "") + " aujourd'hui." : "");
        $("#lt-result").scrollIntoView({ behavior: "smooth", block: "start" });
      });
  });

  /* compte : PDF, enregistrement, CV */
  var sm = $("#lt-save-msg"), A = window.CVAUTH;
  function say(t) { sm.textContent = t; }
  function save(asNew) {
    if (needPass("L'enregistrement des lettres est réservé au Pass 1 an.")) return;
    if (!A || !A.user()) { say("Connectez-vous pour enregistrer."); if (A) A.open(); return; }
    var title = (S.title || "").trim().slice(0, 60) || ("Lettre " + ((S.company || S.job || "").trim() || "sans nom")).slice(0, 60);
    S.title = title; el("title").value = title; store();
    var data = {}; F.forEach(function (id) { data[id] = S[id] || ""; });
    var u = A.user(), t = A.sb.from("letters");
    if (!curId || asNew) {
      var mx = window.CVPASS && window.CVPASS.plan() === "pro" ? 200 : 30;
      t.select("id", { count: "exact", head: true }).then(function (c) {
        if (!c.error && (c.count || 0) >= mx) { say("Vous avez atteint la limite de " + mx + " lettres. Supprimez-en une dans Mon espace."); return; }
        write_(title, data, asNew);
      });
      return;
    }
    write_(title, data, asNew);
  }
  function write_(title, data, asNew) {
    var u = A.user(), t = A.sb.from("letters");
    var q = (curId && !asNew) ? t.update({ title: title, data: data }).eq("id", curId).select("id") : t.insert({ user_id: u.id, title: title, data: data }).select("id");
    q.then(function (r) {
      if (r.error) { say(/letter_limit/.test(r.error.message) ? "Vous avez atteint la limite de lettres. Supprimez-en une dans Mon espace." : "Enregistrement impossible. Réessayez."); return; }
      if (!r.data || !r.data.length) { curId = null; save(true); return; }
      curId = r.data[0].id; store(); say("Lettre enregistrée dans Mon espace.");
    });
  }
  $("#lt-save").addEventListener("click", function () { save(false); });
  $("#lt-new").addEventListener("click", function () {
    if (!confirm_()) return; S = { tone: "classique" }; curId = null; store(); fillFields(); paint(); say("Nouvelle lettre."); window.scrollTo({ top: 0, behavior: "smooth" });
  });
  function confirm_() { var b = $("#lt-new"); if (b.dataset.arm === "1") { b.dataset.arm = ""; b.textContent = "Nouvelle lettre"; return true; } b.dataset.arm = "1"; b.textContent = "Confirmer : tout effacer"; setTimeout(function () { b.dataset.arm = ""; b.textContent = "Nouvelle lettre"; }, 4000); return false; }
  $("#lt-print").addEventListener("click", function () {
    try { window.dmHit && window.dmHit("pdf", "lettre:clic"); } catch (e) {}
    if (needPass("Le téléchargement des lettres est réservé au Pass 1 an.")) return;
    if (!(S.body || "").trim()) { say("Rédigez ou écrivez d'abord votre lettre."); return; }
    if (!A || !A.user()) { A && A.open(); return; }
    var old = document.title; document.title = "Lettre de motivation" + ((S.name || "").trim() ? " " + S.name.trim() : "");
    try { window.dmHit && window.dmHit("pdf", "lettre:telecharge"); } catch (e) {}
    window.print(); setTimeout(function () { document.title = old; }, 500);
  });
  function loadCvs() {
    A.sb.from("cvs").select("id,title,data").order("updated_at", { ascending: false }).then(function (r) {
      if (r.error || !r.data) return; cvs = r.data; var s = $("#lt-cv"); s.length = 1;
      cvs.forEach(function (c) { var o = document.createElement("option"); o.value = c.id; o.textContent = c.title || "CV"; s.appendChild(o); });
      $("#lt-cvrow").hidden = !cvs.length;
    });
  }
  function loadLetter(id) {
    A.sb.from("letters").select("title,data").eq("id", id).single().then(function (r) {
      if (r.error || !r.data) { say("Cette lettre est introuvable."); return; }
      S = r.data.data || {}; S.title = r.data.title || S.title || ""; curId = id; store(); fillFields(); paint(); say("Lettre ouverte.");
    });
  }
  if (A) A.on(function (u) {
    var was = user; user = u; if (!u) { cvs = []; $("#lt-cvrow").hidden = true; return; }
    if (was) return;
    loadCvs();
    if (P && !P.paid()) A.sb.rpc("my_pass").then(function (r) { if (!r.error && r.data) P.activate(r.data); });
    var m = /[?&]l=([0-9a-f-]{36})/.exec(location.search);
    if (m) { loadLetter(m[1]); try { history.replaceState(null, "", location.pathname); } catch (e) {} }
  });
  paint();
})();
