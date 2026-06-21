// ==UserScript==
// @name         GeoFS — 🇦🇪 DC-10-40 UAE Livery
// @namespace    https://geo-fs.com/
// @version      1.0
// @description  Applique automatiquement la livrée UAE Air Force sur le DC-10-40 (ID 17)
// @author       Monster
// @match        https://www.geo-fs.com/geofs.php*
// @match        https://geo-fs.com/geofs.php*
// @match        https://beta.geo-fs.com/geofs.php*
// @run-at       document-idle
// @grant        none
// ==/UserScript==

// ================================================================
//  ⚠️  AVANT D'UTILISER :
//  1. Upload UAEAF_DC10_texture.png sur GitHub
//  2. Remplace DC10_TEXTURE_URL par ton URL raw GitHub
// ================================================================

var DC10_TEXTURE_URL = 'https://raw.githubusercontent.com/Monsterindev/UAEAF-with-perssonal-DC-10-40/refs/heads/main/UAEAF_DC10_texture.png';

(function () {
  'use strict';

  var DC10_ID       = '17';
  var lastID        = null;
  var liveryApplied = false;

  // ════════════════════════════════════════════════════════════
  //  APPLICATION DE LA LIVRÉE
  // ════════════════════════════════════════════════════════════
  function applyLivery() {
    var inst = geofs && geofs.aircraft && geofs.aircraft.instance;
    if (!inst) return;

    // Méthode 1 — API officielle GeoFS
    if (inst.livery) {
      try {
        if (typeof inst.livery.load === 'function') {
          inst.livery.load(0, DC10_TEXTURE_URL);
          liveryApplied = true;
          updateUI();
          console.error('[DC10] ✅ Livrée UAE appliquée (méthode 1)');
          return;
        }
        if (inst.livery[0] && typeof inst.livery[0].load === 'function') {
          inst.livery[0].load(DC10_TEXTURE_URL);
          liveryApplied = true;
          updateUI();
          console.error('[DC10] ✅ Livrée UAE appliquée (méthode 1b)');
          return;
        }
      } catch(e) {}
    }

    // Méthode 2 — THREE.js TextureLoader direct sur le mesh DC10
    if (typeof THREE !== 'undefined') {
      try {
        var loader = new THREE.TextureLoader();
        loader.crossOrigin = 'anonymous';
        loader.load(
          DC10_TEXTURE_URL,
          function(tex) {
            tex.flipY = false;
            tex.needsUpdate = true;
            inst.object3d && inst.object3d.traverse && inst.object3d.traverse(function(obj) {
              if (obj.isMesh && obj.material) {
                var mats = Array.isArray(obj.material) ? obj.material : [obj.material];
                mats.forEach(function(mat) {
                  if (mat.name === 'main' || (mat.map && mat.map.image)) {
                    mat.map = tex;
                    mat.needsUpdate = true;
                  }
                });
              }
            });
            liveryApplied = true;
            updateUI();
            console.error('[DC10] ✅ Livrée UAE appliquée (THREE.js)');
          },
          undefined,
          function(err) {
            console.error('[DC10] ❌ Erreur texture:', DC10_TEXTURE_URL);
            setStatus('❌ Erreur — vérifie l\'URL GitHub', false);
          }
        );
      } catch(e) {
        console.error('[DC10] Erreur THREE:', e);
      }
      return;
    }

    console.error('[DC10] ⚠️ Aucune méthode disponible');
  }

  // ════════════════════════════════════════════════════════════
  //  SURVEILLANCE CHANGEMENT D'AVION
  // ════════════════════════════════════════════════════════════
  setInterval(function() {
    try {
      var id = String(geofs.aircraft.instance.aircraftRecord.id);
      if (id === lastID) return;
      lastID        = id;
      liveryApplied = false;
      updateUI();

      if (id === DC10_ID) {
        setStatus('🇦🇪 DC-10 détecté — application...', false);
        setTimeout(applyLivery, 1500);
      }
    } catch(e) {}
  }, 500);

  // ════════════════════════════════════════════════════════════
  //  UI
  // ════════════════════════════════════════════════════════════
  function buildUI() {
    if (document.getElementById('_dc10_panel')) return;

    var s = document.createElement('style');
    s.textContent = `
      #_dc10_panel {
        position: fixed; top: 56px; right: 10px;
        z-index: 2147483647; font-family: monospace;
        background: rgba(0,0,0,0.93);
        border: 1.5px solid #c8a227;
        border-radius: 10px; overflow: hidden;
        min-width: 230px;
        box-shadow: 0 0 20px rgba(200,162,39,0.2);
      }
      #_dc10_head {
        padding: 9px 14px;
        background: rgba(80,50,0,0.6);
        color: #c8a227; font-weight: bold;
        letter-spacing: 1px; font-size: 13px;
        cursor: pointer;
        display: flex; align-items: center; gap: 8px;
        border-bottom: 1px solid #c8a227;
      }
      #_dc10_head:hover { background: rgba(110,70,0,0.7); }
      #_dc10_body { padding: 12px 14px; }
      #_dc10_status {
        text-align: center; padding: 6px 8px;
        border-radius: 5px; font-size: 12px; font-weight: bold;
        margin-bottom: 8px;
        background: rgba(200,162,39,0.08);
        color: #c8a227; border: 1px solid #5a3d00;
        transition: all .3s;
      }
      #_dc10_status.ok {
        background: rgba(0,255,80,0.08);
        color: #0f5; border-color: #0f5;
      }
      #_dc10_status.err {
        background: rgba(255,50,50,0.08);
        color: #f55; border-color: #f44;
      }
      #_dc10_btn {
        width: 100%; padding: 8px; border-radius: 5px;
        border: 1.5px solid #c8a227;
        background: rgba(200,162,39,0.08);
        color: #c8a227; font-family: monospace;
        font-size: 12px; font-weight: bold;
        cursor: pointer; transition: background .15s;
      }
      #_dc10_btn:hover { background: rgba(200,162,39,0.25); }
      #_dc10_info {
        font-size: 10px; color: #3a2800;
        text-align: center; margin-top: 8px;
        padding-top: 6px; border-top: 1px solid #1a0e00;
        line-height: 1.5;
      }
    `;
    document.head.appendChild(s);

    var el = document.createElement('div');
    el.id = '_dc10_panel';
    el.innerHTML =
      '<div id="_dc10_head">🇦🇪 DC-10-40 UAE LIVERY</div>' +
      '<div id="_dc10_body">' +
        '<div id="_dc10_status">En attente du DC-10-40...</div>' +
        '<button id="_dc10_btn">🎨 Appliquer livrée UAE</button>' +
        '<div id="_dc10_info">Charge le DC-10-40 (AIRCRAFT)<br>La livrée s\'applique automatiquement</div>' +
      '</div>';
    document.body.appendChild(el);

    document.getElementById('_dc10_head').onclick = function() {
      var b = document.getElementById('_dc10_body');
      b.style.display = b.style.display === 'none' ? 'block' : 'none';
    };

    document.getElementById('_dc10_btn').onclick = function() {
      try {
        var id = String(geofs.aircraft.instance.aircraftRecord.id);
        if (id !== DC10_ID) {
          setStatus('⚠️ Charge d\'abord le DC-10-40 !', false);
          return;
        }
        liveryApplied = false;
        setStatus('🇦🇪 Application...', false);
        applyLivery();
      } catch(e) {
        setStatus('❌ GeoFS non prêt', false);
      }
    };
  }

  function setStatus(msg, ok) {
    var el = document.getElementById('_dc10_status');
    if (!el) return;
    el.textContent = msg;
    el.className   = ok === true ? 'ok' : ok === false ? '' : '';
  }

  function updateUI() {
    var el = document.getElementById('_dc10_status');
    if (!el) return;
    try {
      var id = String(geofs.aircraft.instance.aircraftRecord.id);
      if (id !== DC10_ID) {
        el.textContent = 'En attente du DC-10-40...';
        el.className   = '';
      } else if (liveryApplied) {
        el.textContent = '✅ Livrée UAE appliquée !';
        el.className   = 'ok';
      } else {
        el.textContent = '🇦🇪 DC-10 chargé — prêt';
        el.className   = '';
      }
    } catch(e) {}
  }

  // ════════════════════════════════════════════════════════════
  //  DÉMARRAGE
  // ════════════════════════════════════════════════════════════
  var attempts = 0;
  function checkReady() {
    attempts++;
    var ok = (
      typeof geofs !== 'undefined' &&
      geofs.aircraft &&
      geofs.aircraft.instance &&
      geofs.aircraft.instance.parts &&
      geofs.aircraft.instance.definition
    );
    if (ok) {
      try { lastID = String(geofs.aircraft.instance.aircraftRecord.id); } catch(e) {}
      buildUI();
      console.error('[DC10] ✅ Prêt ! Charge le DC-10-40 pour la livrée UAE.');
    } else if (attempts < 90) {
      setTimeout(checkReady, 1000);
    } else {
      console.error('[DC10] ❌ Timeout. Recharge la page.');
    }
  }
  setTimeout(checkReady, 3000);

})();
