// ================================================================
//  GeoFS — NO SPEED LIMIT v5.0
//  Basé sur le vrai code source de geofs-overpowered-engines
//
//  INSTRUCTIONS :
//  1. Ouvre geo-fs.com/geofs.php
//  2. Attends que l'avion soit COMPLETEMENT chargé (terrain visible)
//  3. F12 → Console
//  4. Si Chrome affiche "allow pasting" → tape ces mots + Entrée
//  5. Colle CE code → Entrée
//  6. Appuie sur Q pour activer/désactiver
// ================================================================

(function () {

  // ── Paramètres ────────────────────────────────────────────────
  var THRUST_MULTIPLIER = 8;        // Poussée ×8
  var DRAG_MULTIPLIER   = 0.02;     // Traînée réduite (facteur direct)
  var MAX_ALTITUDE      = 300000;   // Plafond moteur en pieds (défaut ~40 000)

  // ── État ──────────────────────────────────────────────────────
  var isON = false;
  var lastAircraftID = null;
  var saved = { thrust: {}, zeroThrustAlt: null, zeroRPMAlt: null, drag: [] };

  // ────────────────────────────────────────────────────────────────
  //  SAUVEGARDE des valeurs originales
  // ────────────────────────────────────────────────────────────────
  function saveOriginals() {
    saved = { thrust: {}, zeroThrustAlt: null, zeroRPMAlt: null, drag: [] };
    var inst = geofs.aircraft.instance;
    var def  = inst.definition;

    // Altitude plafond
    if (def.zeroThrustAltitude !== undefined) saved.zeroThrustAlt = def.zeroThrustAltitude;
    if (def.zeroRPMAltitude    !== undefined) saved.zeroRPMAlt    = def.zeroRPMAltitude;

    // Thrust de chaque part
    var parts = inst.parts;
    for (var name in parts) {
      var p = parts[name];
      if (p && p.thrust !== undefined) {
        saved.thrust[name] = {
          thrust:           p.thrust,
          afterBurnerThrust: p.afterBurnerThrust !== undefined ? p.afterBurnerThrust : null,
          reverseThrust:     p.reverseThrust     !== undefined ? p.reverseThrust     : null
        };
      }
    }

    // Drag des airfoils
    if (def.airfoils) {
      def.airfoils.forEach(function (af) {
        saved.drag.push({ drag: af.drag, lift: af.lift });
      });
    }

    console.log('[NSL] Valeurs originales sauvegardées :', saved);
  }

  // ────────────────────────────────────────────────────────────────
  //  APPLIQUE les modifications
  // ────────────────────────────────────────────────────────────────
  function applyBoost() {
    var inst = geofs.aircraft.instance;
    var def  = inst.definition;

    // 1. Relève le plafond d'altitude des moteurs
    def.zeroThrustAltitude = MAX_ALTITUDE;
    def.zeroRPMAltitude    = MAX_ALTITUDE;

    // 2. Multiplie la poussée de chaque moteur (via parts)
    var parts = inst.parts;
    for (var name in parts) {
      var p = parts[name];
      if (!p || p.thrust === undefined) continue;

      var orig = saved.thrust[name];
      if (!orig) continue;

      p.thrust = orig.thrust * THRUST_MULTIPLIER;

      if (p.afterBurnerThrust !== undefined && orig.afterBurnerThrust !== null)
        p.afterBurnerThrust = orig.afterBurnerThrust * THRUST_MULTIPLIER;

      if (p.reverseThrust !== undefined && orig.reverseThrust !== null)
        p.reverseThrust = orig.reverseThrust * THRUST_MULTIPLIER;
    }

    // 3. Réduit la traînée des surfaces portantes
    if (def.airfoils) {
      def.airfoils.forEach(function (af) {
        if (af.drag !== undefined) af.drag = DRAG_MULTIPLIER;
      });
    }

    // 4. Réduit la traînée du fuselage
    if (def.fuselage && def.fuselage.drag !== undefined)
      def.fuselage.drag = DRAG_MULTIPLIER;

    // 5. Réduit la traînée des surfaces de contrôle
    if (def.controlSurfaces) {
      def.controlSurfaces.forEach(function (cs) {
        if (cs.drag !== undefined) cs.drag = DRAG_MULTIPLIER;
      });
    }

    isON = true;
    updateUI();
    console.log('%c[NSL] ⚡ ACTIVÉ — Poussée ×' + THRUST_MULTIPLIER + ' | Traînée réduite', 'color:#0f0;font-weight:bold');
  }

  // ────────────────────────────────────────────────────────────────
  //  RESTORE les valeurs originales
  // ────────────────────────────────────────────────────────────────
  function restoreNormal() {
    var inst = geofs.aircraft.instance;
    var def  = inst.definition;

    // Altitude plafond
    if (saved.zeroThrustAlt !== null) def.zeroThrustAltitude = saved.zeroThrustAlt;
    if (saved.zeroRPMAlt    !== null) def.zeroRPMAltitude    = saved.zeroRPMAlt;

    // Thrust
    var parts = inst.parts;
    for (var name in saved.thrust) {
      var p = parts[name];
      if (!p) continue;
      p.thrust = saved.thrust[name].thrust;
      if (p.afterBurnerThrust !== undefined && saved.thrust[name].afterBurnerThrust !== null)
        p.afterBurnerThrust = saved.thrust[name].afterBurnerThrust;
      if (p.reverseThrust !== undefined && saved.thrust[name].reverseThrust !== null)
        p.reverseThrust = saved.thrust[name].reverseThrust;
    }

    // Drag airfoils
    if (def.airfoils) {
      def.airfoils.forEach(function (af, i) {
        if (saved.drag[i]) {
          af.drag = saved.drag[i].drag;
          af.lift = saved.drag[i].lift;
        }
      });
    }

    isON = false;
    updateUI();
    console.log('%c[NSL] Désactivé — valeurs normales restaurées', 'color:#f84;font-weight:bold');
  }

  // ────────────────────────────────────────────────────────────────
  //  TOGGLE principal
  // ────────────────────────────────────────────────────────────────
  function toggle() {
    if (!geofs || !geofs.aircraft || !geofs.aircraft.instance) {
      console.warn('[NSL] GeoFS non prêt !');
      return;
    }

    if (isON) {
      restoreNormal();
    } else {
      saveOriginals();
      applyBoost();
    }
  }

  // ────────────────────────────────────────────────────────────────
  //  SURVEILLANCE changement d'avion
  // ────────────────────────────────────────────────────────────────
  setInterval(function () {
    var id = geofs?.aircraft?.instance?.aircraftRecord?.id || null;
    if (id !== null && id !== lastAircraftID) {
      console.log('[NSL] Changement d\'avion détecté, réinitialisation...');
      saved = { thrust: {}, zeroThrustAlt: null, zeroRPMAlt: null, drag: [] };
      isON = false;
      lastAircraftID = id;
      updateUI();
    }
  }, 500);

  // ────────────────────────────────────────────────────────────────
  //  UI
  // ────────────────────────────────────────────────────────────────
  function buildUI() {
    // Supprime l'ancienne UI si elle existe
    var old = document.getElementById('nsl5');
    if (old) old.remove();

    var s = document.createElement('style');
    s.textContent = `
      #nsl5 {
        position: fixed; top: 58px; right: 12px;
        z-index: 999999; font-family: monospace;
        background: rgba(0,0,0,0.92);
        border: 1.5px solid #0af;
        border-radius: 10px;
        overflow: hidden;
        min-width: 200px;
        box-shadow: 0 0 18px rgba(0,180,255,0.25);
      }
      #nsl5-head {
        padding: 9px 14px;
        background: rgba(0,80,160,0.4);
        color: #0af;
        font-weight: bold;
        letter-spacing: 1px;
        cursor: pointer;
        display: flex; align-items: center; gap: 8px;
        border-bottom: 1px solid #0af;
        font-size: 13px;
      }
      #nsl5-head:hover { background: rgba(0,100,200,0.5); }
      #nsl5-dot {
        width: 9px; height: 9px;
        border-radius: 50%;
        background: #f44;
        box-shadow: 0 0 6px #f44;
        transition: all .3s;
      }
      #nsl5-dot.on { background: #0f0; box-shadow: 0 0 8px #0f0; animation: blink 1.2s infinite; }
      @keyframes blink { 0%,100%{opacity:1} 50%{opacity:.4} }
      #nsl5-body { padding: 12px 14px; display: none; }
      #nsl5-status {
        text-align: center; padding: 6px;
        border-radius: 6px; margin-bottom: 10px;
        font-size: 13px; font-weight: bold;
        background: rgba(255,68,68,0.15);
        color: #f66; border: 1px solid #f44;
        transition: all .3s;
      }
      #nsl5-status.on {
        background: rgba(0,255,80,0.12);
        color: #0f0; border-color: #0f0;
      }
      .nsl5-row {
        display: flex; align-items: center;
        justify-content: space-between;
        margin: 7px 0; color: #8cf; font-size: 12px;
      }
      .nsl5-row input[type=range] {
        width: 85px; accent-color: #0af; cursor: pointer;
      }
      .nsl5-row span { color: #0af; font-size: 12px; min-width: 35px; text-align: right; }
      #nsl5-qbtn {
        width: 100%; padding: 8px; margin-top: 6px;
        background: rgba(0,180,255,0.1);
        border: 1px solid #0af; border-radius: 6px;
        color: #0af; font-family: monospace;
        font-weight: bold; font-size: 13px;
        cursor: pointer; letter-spacing: 1px;
        transition: all .15s;
      }
      #nsl5-qbtn:hover { background: rgba(0,180,255,0.25); }
      #nsl5-tel {
        display: grid; grid-template-columns: 1fr 1fr 1fr;
        gap: 5px; margin-top: 10px;
        border-top: 1px solid #024; padding-top: 8px;
      }
      .nsl5-m {
        text-align: center; background: rgba(0,150,255,0.06);
        border: 1px solid #013; border-radius: 4px; padding: 5px 2px;
      }
      .nsl5-m b { display: block; color: #0af; font-size: 14px; }
      .nsl5-m small { color: #357; font-size: 9px; }
      #nsl5-hint { text-align: center; font-size: 10px; color: #246; margin-top: 8px; }
      #nsl5-hint b { color: #0af; }
    `;
    document.head.appendChild(s);

    var d = document.createElement('div');
    d.id = 'nsl5';
    d.innerHTML = `
      <div id="nsl5-head">
        <span id="nsl5-dot"></span>
        ⚡ NO SPEED LIMIT
      </div>
      <div id="nsl5-body">
        <div id="nsl5-status">● DÉSACTIVÉ</div>

        <div class="nsl5-row">
          <label>Poussée</label>
          <input type="range" id="nsl5-thr" min="2" max="30" step="1" value="8">
          <span id="nsl5-thrv">×8</span>
        </div>
        <div class="nsl5-row">
          <label>Traînée</label>
          <input type="range" id="nsl5-drg" min="1" max="50" step="1" value="5">
          <span id="nsl5-drgv">÷50</span>
        </div>

        <button id="nsl5-qbtn">⚡ ON/OFF  [Touche Q]</button>

        <div id="nsl5-tel">
          <div class="nsl5-m"><b id="nsl5-ias">--</b><small>kt IAS</small></div>
          <div class="nsl5-m"><b id="nsl5-alt">--</b><small>ft ALT</small></div>
          <div class="nsl5-m"><b id="nsl5-vs">--</b><small>fpm VS</small></div>
        </div>
        <div id="nsl5-hint">Raccourci : touche <b>Q</b></div>
      </div>
    `;
    document.body.appendChild(d);

    // Expand/collapse
    document.getElementById('nsl5-head').addEventListener('click', function () {
      var b = document.getElementById('nsl5-body');
      b.style.display = b.style.display === 'block' ? 'none' : 'block';
    });

    // Slider poussée
    document.getElementById('nsl5-thr').addEventListener('input', function (e) {
      THRUST_MULTIPLIER = parseInt(e.target.value);
      document.getElementById('nsl5-thrv').textContent = '×' + THRUST_MULTIPLIER;
      if (isON) { saveOriginals(); applyBoost(); }
    });

    // Slider traînée
    document.getElementById('nsl5-drg').addEventListener('input', function (e) {
      DRAG_MULTIPLIER = 1 / parseInt(e.target.value);
      document.getElementById('nsl5-drgv').textContent = '÷' + parseInt(e.target.value);
      if (isON) applyBoost();
    });

    // Bouton toggle
    document.getElementById('nsl5-qbtn').addEventListener('click', toggle);
  }

  function updateUI() {
    var dot    = document.getElementById('nsl5-dot');
    var status = document.getElementById('nsl5-status');
    if (dot) {
      dot.className = isON ? 'on' : '';
    }
    if (status) {
      status.textContent = isON ? '● ACTIVÉ' : '● DÉSACTIVÉ';
      status.className   = isON ? 'on' : '';
    }
  }

  // Télémétrie live
  setInterval(function () {
    var inst = geofs?.aircraft?.instance;
    if (!inst) return;
    var av  = inst.animationValue || {};
    var set = function (id, v) {
      var el = document.getElementById(id);
      if (el) el.textContent = v != null ? Math.round(v) : '--';
    };
    set('nsl5-ias', av.ias);
    set('nsl5-alt', av.altitude);
    set('nsl5-vs',  av.verticalSpeed);
  }, 400);

  // ────────────────────────────────────────────────────────────────
  //  RACCOURCI CLAVIER : touche Q
  // ────────────────────────────────────────────────────────────────
  document.addEventListener('keydown', function (e) {
    if (e.key.toLowerCase() === 'q' && !e.ctrlKey && !e.altKey && !e.metaKey) {
      toggle();
    }
  });

  // ────────────────────────────────────────────────────────────────
  //  DÉMARRAGE — attente que GeoFS soit prêt
  // ────────────────────────────────────────────────────────────────
  var waitTimer = setInterval(function () {
    if (
      typeof geofs !== 'undefined' &&
      geofs.aircraft &&
      geofs.aircraft.instance &&
      geofs.aircraft.instance.parts &&
      geofs.aircraft.instance.definition
    ) {
      clearInterval(waitTimer);
      // Petit délai pour s'assurer que tout est bien chargé
      setTimeout(function () {
        lastAircraftID = geofs?.aircraft?.instance?.aircraftRecord?.id || null;
        buildUI();
        console.log('%c[NSL v5] ✅ Prêt ! Appuie sur Q pour activer.', 'color:#0af;font-weight:bold;font-size:14px');
        console.log('%c[NSL] Panneau ⚡ visible en haut à droite — clique pour ouvrir.', 'color:#08f');
      }, 800);
    }
  }, 200);

})();