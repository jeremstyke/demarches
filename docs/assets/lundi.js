// Inscription à Lundi Entrepreneur (double confirmation par e-mail). Utilisé sur lundientrepreneur.fr et sur PDF Démarches.
(function () {
  var API = window.LUNDI_API || "https://txvrlvcxfnylnrpdrxtt.supabase.co/functions/v1/lundi";
  var ORIGINE = location.hostname.indexOf("pdfdemarches") >= 0 ? "pdfdemarches" : "site";
  document.querySelectorAll("form.form, form.lundi-form").forEach(function (f) {
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      var msg = f.querySelector(".msg"), btn = f.querySelector("button"), mail = f.querySelector("input[type=email]"), ok = f.querySelector("input[name=accord]");
      var dire = function (t, bon) { msg.textContent = t; msg.className = "msg " + (bon ? "bon" : "err"); };
      var v = (mail.value || "").trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) { dire("Vérifiez votre adresse e-mail.", false); mail.focus(); return; }
      if (!ok.checked) { dire("Cochez la case pour accepter de recevoir la lettre.", false); return; }
      btn.disabled = true;
      fetch(API, { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "abonner", email: v, accord: true, source: ORIGINE + ":" + (f.dataset.source || "") + ":" + location.pathname, site: (f.querySelector("input[name=site]") || {}).value || "" }) })
        .then(function (r) { return r.json(); })
        .then(function (j) {
          btn.disabled = false;
          if (j.ok) { f.reset(); dire(j.deja ? "Vous êtes déjà inscrit, merci !" : "Merci ! Confirmez votre inscription avec le lien reçu par e-mail.", true); }
          else dire(j.message || "Une erreur est survenue, réessayez dans un instant.", false);
        })
        .catch(function () { btn.disabled = false; dire("Connexion impossible, réessayez dans un instant.", false); });
    });
  });
})();
