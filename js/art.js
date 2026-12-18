/* The Parthenon - SVG art helpers (cartoon Greek style, thick outlines). */
(function (global) {
  "use strict";
  var INK = "#1d1712";

  function shade(hex, amt) {
    var n = parseInt(hex.slice(1), 16), r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    function f(c) { return Math.max(0, Math.min(255, Math.round(amt < 0 ? c * (1 + amt) : c + (255 - c) * amt))); }
    return "#" + ((1 << 24) + (f(r) << 16) + (f(g) << 8) + f(b)).toString(16).slice(1);
  }

  /* A block-headed citizen. look = { toga, belt, boots, hat } of item ids.
     Drawn in a 120 x 170 box. */
  function citizen(look, opts) {
    look = look || {};
    opts = opts || {};
    var GS = global.GameState;
    var toga = GS.item(look.toga || "toga_white") || GS.item("toga_white");
    var boots = GS.item(look.boots || "sandals") || GS.item("sandals");
    var belt = look.belt ? GS.item(look.belt) : null;
    var hat = look.hat ? GS.item(look.hat) : null;
    var tc = toga.color, bc = boots.color;
    var sw = 'stroke="' + INK + '" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"';
    var s = [];
    s.push('<g class="citizen">');
    // hat behind head (laurel sits around head)
    if (hat && hat.id === "laurel") s.push(laurel());
    // legs
    s.push('<rect x="44" y="128" width="12" height="22" rx="4" fill="#f1b58c" ' + sw + '/>');
    s.push('<rect x="64" y="128" width="12" height="22" rx="4" fill="#f1b58c" ' + sw + '/>');
    // footwear
    s.push(footwear(boots, bc, sw));
    // arms
    s.push('<rect x="16" y="84" width="14" height="38" rx="7" fill="#f1b58c" ' + sw + '/>');
    s.push('<rect x="90" y="84" width="14" height="38" rx="7" fill="#f1b58c" ' + sw + '/>');
    // toga body
    s.push('<path d="M32 80 Q60 72 88 80 L94 134 Q60 142 26 134 Z" fill="' + tc + '" ' + sw + '/>');
    // folds
    s.push('<path d="M46 96 L42 134 M74 96 L78 134" stroke="' + shade(tc, -0.22) + '" stroke-width="3" fill="none" stroke-linecap="round"/>');
    // shoulder drape (over one shoulder)
    s.push('<path d="M30 82 Q44 74 60 80 L84 132 Q70 137 60 136 Z" fill="' + shade(tc, -0.08) + '" ' + sw + '/>');
    s.push('<path d="M36 84 Q60 92 84 82" stroke="' + shade(tc, -0.25) + '" stroke-width="3" fill="none"/>');
    // belt
    if (belt) {
      s.push('<path d="M29 112 Q60 118 91 112 L92 122 Q60 128 28 122 Z" fill="' + belt.color + '" ' + sw + '/>');
      if (belt.buckle) s.push('<rect x="53" y="111" width="14" height="13" rx="2" fill="' + belt.buckle + '" stroke="' + INK + '" stroke-width="3"/>');
    }
    // head
    s.push('<rect x="30" y="14" width="60" height="58" rx="9" fill="#f3b992" ' + sw + '/>');
    // hair hint
    s.push('<path d="M31 30 Q40 14 60 16 Q80 14 89 30 L89 24 Q80 12 60 13 Q40 12 31 24 Z" fill="#8a5a36" stroke="' + INK + '" stroke-width="3"/>');
    // eyes
    var eyes = opts.happy
      ? '<path d="M42 44 Q48 36 54 44 M66 44 Q72 36 78 44" stroke="' + INK + '" stroke-width="4" fill="none" stroke-linecap="round"/>'
      : '<circle cx="48" cy="43" r="4.2" fill="' + INK + '"/><circle cx="72" cy="43" r="4.2" fill="' + INK + '"/>';
    s.push(eyes);
    // mouth
    s.push(opts.happy ? '<path d="M50 54 Q60 66 70 54 Z" fill="#a3413a" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"/>'
                      : '<path d="M52 56 L68 56" stroke="' + INK + '" stroke-width="3.5" stroke-linecap="round"/>');
    // cheeks
    s.push('<circle cx="40" cy="53" r="3.5" fill="#ef8f7a" opacity=".55"/><circle cx="80" cy="53" r="3.5" fill="#ef8f7a" opacity=".55"/>');
    if (hat && hat.id !== "laurel") s.push(hatSvg(hat));
    s.push('</g>');
    return s.join("");
  }

  function footwear(boots, bc, sw) {
    if (boots.id === "sandals") {
      return '<path d="M38 146 L58 146 L58 153 L36 153 Z" fill="' + bc + '" ' + sw + '/>' +
             '<path d="M62 146 L82 146 L84 153 L62 153 Z" fill="' + bc + '" ' + sw + '/>' +
             '<path d="M44 146 L52 138 M70 146 L76 138" stroke="#6b4326" stroke-width="3"/>';
    }
    var wing = boots.wings ? '<path d="M36 140 Q22 132 24 124 Q32 128 38 134 Z" fill="#ffffff" ' + sw + '/><path d="M84 140 Q98 132 96 124 Q88 128 82 134 Z" fill="#ffffff" ' + sw + '/>' : "";
    return wing +
      '<path d="M42 130 L56 130 L56 146 L60 146 Q62 153 54 154 L36 154 Q34 148 42 144 Z" fill="' + bc + '" ' + sw + '/>' +
      '<path d="M64 130 L78 130 L78 144 Q86 148 84 154 L66 154 Q58 153 60 146 L64 146 Z" fill="' + bc + '" ' + sw + '/>' +
      '<path d="M43 137 L55 137 M65 137 L77 137" stroke="' + shade(bc, 0.45) + '" stroke-width="3"/>';
  }

  function laurel() {
    var leaves = "", sw = 'stroke="' + INK + '" stroke-width="2.5"';
    for (var i = 0; i < 6; i++) {
      var a = -160 + i * 22, r = (a * Math.PI) / 180;
      var x = 60 + Math.cos(r) * 36, y = 40 + Math.sin(r) * 34;
      leaves += '<ellipse cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" rx="8" ry="4" transform="rotate(' + (a + 90) + ' ' + x.toFixed(1) + ' ' + y.toFixed(1) + ')" fill="#d9b233" ' + sw + '/>';
      var a2 = -20 - i * 22, r2 = (a2 * Math.PI) / 180;
      var x2 = 60 + Math.cos(r2) * 36, y2 = 40 + Math.sin(r2) * 34;
      leaves += '<ellipse cx="' + x2.toFixed(1) + '" cy="' + y2.toFixed(1) + '" rx="8" ry="4" transform="rotate(' + (a2 + 90) + ' ' + x2.toFixed(1) + ' ' + y2.toFixed(1) + ')" fill="#e6c14a" ' + sw + '/>';
    }
    return leaves;
  }

  function hatSvg(hat) {
    var sw = 'stroke="' + INK + '" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"';
    switch (hat.id) {
      case "hat_cowboy":
        return '<path d="M40 18 Q40 -4 60 -4 Q80 -4 80 18 Z" fill="' + hat.color + '" ' + sw + '/>' +
          '<path d="M40 12 Q60 18 80 12 L80 18 Q60 23 40 18 Z" fill="#b8457f" stroke="' + INK + '" stroke-width="2.5"/>' +
          '<path d="M14 16 Q30 30 60 22 Q90 30 106 16 Q96 8 84 14 L36 14 Q24 8 14 16 Z" fill="' + hat.color + '" ' + sw + '/>';
      case "hat_straw":
        return '<path d="M38 18 Q40 0 60 0 Q80 0 82 18 Z" fill="' + hat.color + '" ' + sw + '/>' +
          '<path d="M38 12 L82 12 L82 18 L38 18 Z" fill="#b5453a" stroke="' + INK + '" stroke-width="2.5"/>' +
          '<ellipse cx="60" cy="19" rx="46" ry="8" fill="' + hat.color + '" ' + sw + '/>';
      case "helmet":
        return '<path d="M30 30 Q28 0 60 -2 Q92 0 90 30 L80 30 L80 18 L40 18 L40 30 Z" fill="' + hat.color + '" ' + sw + '/>' +
          '<path d="M56 30 L56 52 L64 52 L64 30 Z" fill="' + hat.color + '" ' + sw + '/>' +
          '<path d="M34 4 Q60 -30 86 4 Q74 -8 60 -8 Q46 -8 34 4 Z" fill="#c8322c" ' + sw + '/>' +
          '<path d="M28 -2 Q60 -34 92 -2" stroke="#e0483e" stroke-width="7" fill="none" stroke-linecap="round"/>' +
          '<path d="M28 -2 Q60 -34 92 -2" stroke="' + INK + '" stroke-width="2" fill="none" opacity="0"/>';
      case "hat_party":
        return '<path d="M38 20 L60 -16 L82 20 Z" fill="' + hat.color + '" ' + sw + '/>' +
          '<circle cx="60" cy="-17" r="6" fill="#f4d24a" ' + sw + '/>' +
          '<circle cx="54" cy="10" r="3" fill="#f08cc0"/><circle cx="66" cy="4" r="3" fill="#f4d24a"/><circle cx="62" cy="15" r="3" fill="#6fb4ee"/>';
      case "crown":
        return '<path d="M34 20 L32 -2 L46 10 L60 -8 L74 10 L88 -2 L86 20 Z" fill="' + hat.color + '" ' + sw + '/>' +
          '<circle cx="60" cy="12" r="3.5" fill="#d23b3b" stroke="' + INK + '" stroke-width="2"/><circle cx="44" cy="13" r="2.5" fill="#3a7bd5"/><circle cx="76" cy="13" r="2.5" fill="#3a7bd5"/>';
    }
    return "";
  }

  function citizenSvg(look, opts) {
    opts = opts || {};
    return '<svg viewBox="0 -36 120 206" xmlns="http://www.w3.org/2000/svg" class="citizen-svg' + (opts.cls ? " " + opts.cls : "") + '" aria-hidden="true">' + citizen(look, opts) + '</svg>';
  }

  /* Item icon for inventory / shop / market grids. */
  function itemIcon(id) {
    var it = global.GameState.item(id);
    if (!it) return "";
    var sw = 'stroke="' + INK + '" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"';
    var inner = "";
    if (it.slot === "toga") {
      var c = it.color;
      inner = '<path d="M30 22 L70 22 L76 30 L66 36 L66 82 L34 82 L34 36 L24 30 Z" fill="' + c + '" ' + sw + '/>' +
        '<path d="M40 26 Q50 40 62 26" fill="#f3b992" ' + sw + '/>' +
        '<path d="M34 34 L66 78" stroke="' + shade(c, -0.15) + '" stroke-width="6"/>' +
        '<path d="M30 22 L70 22 L76 30 L66 36 L66 82 L34 82 L34 36 L24 30 Z" fill="none" ' + sw + '/>';
    } else if (it.slot === "belt") {
      inner = '<path d="M14 40 Q50 30 86 40 L86 62 Q50 54 14 62 Z" fill="' + it.color + '" ' + sw + '/>' +
        '<rect x="40" y="36" width="22" height="24" rx="3" fill="' + (it.buckle || shade(it.color, 0.4)) + '" ' + sw + '/>' +
        '<path d="M51 40 L51 56" stroke="' + INK + '" stroke-width="3"/>';
    } else if (it.slot === "boots") {
      if (it.id === "sandals") {
        inner = '<path d="M20 66 L44 66 L44 76 L18 76 Z" fill="' + it.color + '" ' + sw + '/><path d="M56 66 L80 66 L82 76 L56 76 Z" fill="' + it.color + '" ' + sw + '/>' +
          '<path d="M26 66 L34 40 L40 66 M62 66 L70 40 L76 66" fill="none" stroke="#6b4326" stroke-width="5"/>';
      } else {
        var wing = it.wings ? '<path d="M24 50 Q4 40 6 26 Q20 32 28 42 Z" fill="#fff" ' + sw + '/><path d="M78 50 Q98 40 96 26 Q82 32 74 42 Z" fill="#fff" ' + sw + '/>' : "";
        inner = wing + '<path d="M22 26 L42 26 L42 60 L50 62 Q54 76 42 78 L18 78 Q14 68 22 62 Z" fill="' + it.color + '" ' + sw + '/>' +
          '<path d="M58 26 L78 26 L78 62 Q86 68 82 78 L58 78 Q46 76 50 62 L58 60 Z" fill="' + it.color + '" ' + sw + '/>' +
          '<path d="M24 40 L40 40 M60 40 L76 40" stroke="' + shade(it.color, 0.5) + '" stroke-width="4"/>';
      }
    } else if (it.slot === "hat") {
      inner = '<g transform="translate(-10 26)">' + (it.id === "laurel" ? '<g transform="translate(0 6)">' + laurel() + '</g>' : hatSvg(it)) + '</g>';
    }
    return '<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" class="item-icon" aria-hidden="true">' + inner + '</svg>';
  }

  function coin(cls) {
    return '<svg viewBox="0 0 40 40" class="coin-icon ' + (cls || "") + '" aria-hidden="true"><circle cx="20" cy="20" r="17" fill="#c9d0d8" stroke="' + INK + '" stroke-width="3.5"/>' +
      '<circle cx="20" cy="20" r="12" fill="none" stroke="#8e99a6" stroke-width="2"/>' +
      '<path d="M20 10 L23 16 L20 15 L17 16 Z M15 19 Q20 16 25 19 L24 27 L16 27 Z" fill="#7d8896"/>' +
      '<path d="M9 14 Q12 8 18 7" stroke="#fff" stroke-width="2.5" fill="none" stroke-linecap="round"/></svg>';
  }

  global.Art = { citizen: citizen, citizenSvg: citizenSvg, itemIcon: itemIcon, coin: coin, shade: shade, INK: INK };
})(window);
