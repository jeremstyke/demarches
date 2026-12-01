/* PDF Démarches (30 nov 2026) : garder son CV ou sa lettre de motivation dans le compte PDF Démarches.
   La copie est chiffrée sur l'appareil avec la clé secrète (comme les lettres IA) : le serveur ne peut pas la lire.
   Elle se retrouve dans « Mon compte », sur tous les appareils, et le CV se rouvre dans le créateur d'un toucher. */
(function () {
  "use strict";
  function ls(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function J(k) { try { return JSON.parse(ls(k) || "null"); } catch (e) { return null; } }
  var cv = location.pathname.indexOf("creer-un-cv") > -1;
  function donnees() {
    if (cv) {
      var c = J("cvlibre.v1"); if (!c) return null;
      c = JSON.parse(JSON.stringify(c)); if (c.photo && c.photo.length > 200000) c.photo = "";
      return ["cv", { titre: (c.name || "Mon CV") + (c.title ? " - " + c.title : ""), cv: c }];
    }
    var L = J("cvlibre.letter"); if (!L || !L.body) return null;
    return ["lettre", { titre: "Lettre de motivation" + (L.job ? " - " + L.job : "") + (L.company ? " (" + L.company + ")" : ""), objet: L.subject || "", texte: L.body }];
  }
  function msg(el, html) { if (el) el.innerHTML = html; }
  var OFFRE = 'Avec votre <a href="/compte/">compte PDF Démarches gratuit</a>, vos CV et vos lettres sont sauvegardés, chiffrés avec votre clé secrète, et vous les retrouvez sur tous vos appareils.';
  function garder(btn, out) {
    var d = donnees();
    if (!d) { msg(out, cv ? "Remplissez d'abord votre CV." : "Rédigez d'abord votre lettre."); return; }
    if (!ls("dm_s") || !ls("dm_k") || !ls("dm_abo") || !window.dmLoadDMC) { msg(out, OFFRE); return; }
    btn.disabled = true; msg(out, "⏳ Enregistrement chiffré...");
    window.dmLoadDMC().then(function (D) { return D ? D.garder(d[0], d[1]) : false; }).then(function (ok) {
      btn.disabled = false;
      msg(out, ok ? '✓ Gardé dans <a href="/compte/">votre compte</a>, chiffré. Vous le retrouvez sur tous vos appareils.' : "L'enregistrement n'a pas pu se faire. Vérifiez que votre clé secrète est bien entrée dans Mon compte.");
      try { window.dmHit && window.dmHit("pdf", (cv ? "cv" : "lm") + ":garder:" + (ok ? "ok" : "erreur")); } catch (e) {}
    }).catch(function () { btn.disabled = false; msg(out, "L'enregistrement n'a pas pu se faire, réessayez."); });
  }
  function boot() {
    if (cv) {
      var menu = document.querySelector(".tbm-menu"); if (!menu) return;
      var b = document.createElement("button"); b.type = "button"; b.className = "tbm-item"; b.textContent = "💾 Garder dans mon compte";
      menu.insertBefore(b, menu.firstChild);
      var out = document.createElement("p"); out.className = "hint"; out.id = "dm-garder-msg"; out.setAttribute("role", "status");
      out.style.cssText = "position:fixed;left:12px;right:12px;bottom:12px;max-width:560px;margin:0 auto;background:#fff;border:1px solid #d5dbe6;border-radius:12px;padding:12px 14px;box-shadow:0 6px 24px rgba(0,0,0,.15);z-index:50;display:none";
      document.body.appendChild(out);
      b.onclick = function () { out.style.display = ""; garder(b, out); var m = document.getElementById("more"); if (m) m.open = false; setTimeout(function () { out.style.display = "none"; }, 9000); };
      // Un CV rouvert depuis « Mon compte » : la page relit simplement le CV posé sur l'appareil.
    } else {
      var old = document.getElementById("lt-save"); if (!old) return;
      var nb = old.cloneNode(true); nb.textContent = "💾 Garder dans mon compte"; old.parentNode.replaceChild(nb, old);
      var m2 = document.getElementById("lt-save-msg"); if (m2) m2.innerHTML = "Le téléchargement est libre. " + OFFRE;
      nb.onclick = function () { garder(nb, m2); };
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
