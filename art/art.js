/* The Parthenon - SVG art helpers.
   Citizens are the approved front-facing artwork itself: the plain figure (and the
   warmer tan figure, for NPCs) cut out of the approved sheet with a transparent
   background, lines, shading, crosshatch and grain intact.
   Toga colours are the same pixels recoloured (folds, shading and texture kept).
   Belts, boots and hats are drawn on top in the artwork's own style, in the
   artwork's pixel coordinates (190 x 388 crop). The laurel wreath and the pink
   cowboy hat are cut straight from the approved sheet.
   Everything is placed in the same 120 x 206 box as before (viewBox 0 -36 120 206). */
(function (global) {
  "use strict";
  var INK = "#2a2320";       // thin charcoal outline
  var DETAIL = "#3a312b";    // inner detail lines
  var uid = 0;
  var DIR = "assets/chars/";
  var S = 0.43, OX = 18.2, OY = -0.3;           // crop pixels -> drawing box
  var TOGAS = { toga_sky: 1, toga_rose: 1, toga_crimson: 1, toga_olive: 1, toga_purple: 1, toga_gold: 1 };

  function shade(hex, amt) {
    var n = parseInt(hex.slice(1), 16), r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    function f(c) { return Math.max(0, Math.min(255, Math.round(amt < 0 ? c * (1 + amt) : c + (255 - c) * amt))); }
    return "#" + ((1 << 24) + (f(r) << 16) + (f(g) << 8) + f(b)).toString(16).slice(1);
  }
  // pull a colour toward a muted warm grey so cosmetics sit in the approved palette
  function mute(hex, t) {
    var n = parseInt(hex.slice(1), 16), r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    var l = 0.3 * r + 0.59 * g + 0.11 * b;
    function f(c) { c = c + (l - c) * t; c = c + (150 - c) * t * 0.25; return Math.max(0, Math.min(255, Math.round(c))); }
    return "#" + ((1 << 24) + (f(r) << 16) + (f(g) << 8) + f(b)).toString(16).slice(1);
  }

  var SW = 'stroke="' + INK + '" stroke-width="3.4" stroke-linejoin="round" stroke-linecap="round"';
  var SWT = 'stroke="' + INK + '" stroke-width="2.8" stroke-linejoin="round" stroke-linecap="round"';

  function img(src) {
    return '<image href="' + DIR + src + '" x="0" y="0" width="190" height="388" preserveAspectRatio="none"/>';
  }

  function baseSrc(skin, togaId) {
    var s = skin === "tan" ? "tan" : "plain";
    return "citizen_" + s + (TOGAS[togaId] ? "_" + togaId : "") + ".png";
  }

  /* A block-headed citizen. look = { toga, belt, boots, hat, skin } of item ids.
     look.skin (optional) = "light" (default) or "tan", the two tones in the approved sheet. */
  function citizen(look, opts) {
    look = look || {};
    opts = opts || {};
    var GS = global.GameState;
    var toga = GS.item(look.toga || "toga_white") || GS.item("toga_white");
    var boots = GS.item(look.boots || "sandals") || GS.item("sandals");
    var belt = look.belt ? GS.item(look.belt) : null;
    var hat = look.hat ? GS.item(look.hat) : null;
    var id = "cz" + (++uid);
    var s = [];

    s.push('<g class="citizen">');
    s.push('<defs>' +
      '<pattern id="' + id + 'h" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(38)">' +
        '<line x1="0" y1="0" x2="0" y2="5" stroke="#4a3d34" stroke-width="0.9"/></pattern>' +
      '<filter id="' + id + 'g" x="0" y="0" width="100%" height="100%">' +
        '<feTurbulence type="fractalNoise" baseFrequency="0.55" numOctaves="2" seed="7" result="n"/>' +
        '<feColorMatrix in="n" type="matrix" values="0 0 0 0 0.25  0 0 0 0 0.2  0 0 0 0 0.17  0 0 0 0.6 0"/>' +
        '<feComposite operator="in" in2="SourceGraphic"/></filter>' +
      '</defs>');

    s.push('<g transform="translate(' + OX + ' ' + OY + ') scale(' + S + ')">');
    // the approved artwork (ground shadow included), toga recoloured when needed
    s.push(img(baseSrc(look.skin, toga.id)));

    // footwear: the artwork already wears its sandals
    if (boots.id !== "sandals") s.push(footwear(boots, id));

    // belt / sash laid over the rope belt of the artwork
    if (belt) s.push(beltSvg(belt, id));

    if (hat) s.push(hatSvg(hat, id));
    s.push('</g>');
    s.push('</g>');
    return s.join("");
  }

  function grain(d, id, op) {
    return '<path d="' + d + '" fill="#000" filter="url(#' + id + 'g)" opacity="' + (op || ".22") + '"/>';
  }

  // leg / foot geometry of the artwork (crop pixels)
  var LEGS = [
    { x0: 44, x1: 81, fx0: 37, fx1: 83 },    // viewer's left
    { x0: 109, x1: 146, fx0: 107, fx1: 156 } // viewer's right
  ];

  function footwear(boots, id) {
    var bc = mute(boots.color || "#8a5a33", 0.2);
    var hi = shade(bc, 0.3), lo = shade(bc, -0.28);
    var out = "";
    if (boots.wings) {
      // Winged sandals: the drawn sandals stay, small feathered wings sprout at the ankles
      function wing(m) {
        var w = '<path d="M46 341 Q30 339 20 326 Q28 326 34 329 Q27 321 27 312 Q34 318 39 326 Q37 315 41 309 Q46 320 49 333 Z" fill="#f1eee6" ' + SWT + '/>' +
          '<path d="M27 320 Q34 327 42 334 M32 315 Q37 324 44 332 M42 314 Q44 323 46 331" stroke="#a9a194" stroke-width="1.1" fill="none"/>' +
          '<path d="M44 340 Q52 337 54 331 L55 342 Q50 345 45 344 Z" fill="' + mute("#d8a33a", 0.15) + '" ' + SWT + '/>';
        return m ? '<g transform="translate(190 0) scale(-1 1)">' + w + '</g>' : w;
      }
      out += wing(false) + wing(true);
      // golden straps across the sandals
      var g = mute("#d8a33a", 0.15);
      out += '<path d="M45 352 Q60 346 76 352 L76 356 Q60 350 45 356 Z" fill="' + g + '" stroke="' + INK + '" stroke-width="1.6"/>' +
        '<path d="M114 352 Q130 346 145 352 L145 356 Q130 350 114 356 Z" fill="' + g + '" stroke="' + INK + '" stroke-width="1.6"/>';
      return out;
    }
    LEGS.forEach(function (L) {
      var top = 314;
      var d = "M" + L.x0 + " " + top + " L" + L.x1 + " " + top + " L" + L.x1 + " 346 " +
        "Q" + (L.fx1 + 1) + " 349 " + L.fx1 + " 360 Q" + (L.fx1 - 1) + " 377 " + (L.fx1 - 9) + " 378.5 " +
        "L" + (L.fx0 + 8) + " 378.5 Q" + (L.fx0 - 1) + " 377 " + L.fx0 + " 361 Q" + (L.fx0 - 1) + " 349 " + L.x0 + " 346 Z";
      out += '<path d="' + d + '" fill="' + bc + '" ' + SW + '/>';
      out += grain(d, id, ".24");
      // cuff at the top, shading on the inner side, sole
      out += '<path d="M' + L.x0 + ' ' + top + ' L' + L.x1 + ' ' + top + ' L' + L.x1 + ' ' + (top + 8) + ' L' + L.x0 + ' ' + (top + 8) + ' Z" fill="' + hi + '" opacity=".55"/>';
      out += '<path d="M' + L.x0 + ' ' + (top + 8) + ' L' + L.x1 + ' ' + (top + 8) + '" stroke="' + DETAIL + '" stroke-width="1.6"/>';
      out += '<path d="M' + (L.x1 - 6) + ' ' + (top + 9) + ' L' + (L.x1 - 1) + ' ' + (top + 9) + ' L' + (L.x1 - 1) + ' 347 L' + (L.x1 - 6) + ' 347 Z" fill="' + lo + '" opacity=".5"/>';
      out += '<path d="M' + (L.fx0 + 1) + ' 369 Q' + ((L.fx0 + L.fx1) / 2) + ' 373 ' + (L.fx1 - 1) + ' 369 L' + (L.fx1 - 2) + ' 376 Q' + ((L.fx0 + L.fx1) / 2) + ' 379.5 ' + (L.fx0 + 2) + ' 376 Z" fill="' + lo + '" opacity=".7"/>';
      // light hatching on the shaft
      out += '<g stroke="' + lo + '" stroke-width="1.1" opacity=".6"><path d="M' + (L.x0 + 7) + ' 328 L' + (L.x0 + 7) + ' 343 M' + (L.x0 + 13) + ' 328 L' + (L.x0 + 13) + ' 344"/></g>';
    });
    return out;
  }

  function beltSvg(belt, id) {
    var c = mute(belt.color, 0.2);
    // follows the rope belt of the artwork, a touch taller so it covers it
    var band = "M37 236.5 Q95 244.5 153 236.5 L153.5 257 Q95 265 36.5 257 Z";
    var out = '<path d="' + band + '" fill="' + c + '" ' + SW + '/>';
    out += '<clipPath id="' + id + 'b"><path d="' + band + '"/></clipPath>';
    out += '<g clip-path="url(#' + id + 'b)">' + grain(band, id, ".24") +
      '<path d="M36 241.5 Q95 249.5 154 241.5" stroke="' + shade(c, 0.3) + '" stroke-width="2" fill="none" opacity=".7"/>' +
      '<path d="M36 253 Q95 261 154 253 L154 266 L36 266 Z" fill="' + shade(c, -0.25) + '" opacity=".55"/>' +
      '<g stroke="' + shade(c, -0.3) + '" stroke-width="1" opacity=".55"><path d="M48 240 L50 258 M60 241 L62 260 M128 241 L126 260 M140 240 L138 258"/></g></g>';
    if (belt.id === "belt_blue" || belt.id === "belt_red") {
      // sash: a knot with two short hanging ends on the viewer's left
      out += '<path d="M52 240 Q44 236 40 242 Q44 250 53 247 Z" fill="' + shade(c, -0.05) + '" ' + SWT + '/>' +
        '<path d="M46 247 Q42 262 40 276 L47 275 Q49 262 51 249 Z" fill="' + c + '" ' + SWT + '/>' +
        '<path d="M52 248 Q53 262 56 272 L62 270 Q59 260 57 247 Z" fill="' + shade(c, -0.12) + '" ' + SWT + '/>';
    }
    if (belt.id === "belt_silver") {
      out += '<path d="M42 243 L45 252 M64 245 L67 255 M76 246 L79 256 M110 246 L113 256 M122 245 L125 255 M134 243 L137 253" stroke="' + shade(c, -0.4) + '" stroke-width="1.4"/>' +
        '<path d="M42 248 L134 251" stroke="' + shade(c, 0.35) + '" stroke-width="1" opacity=".6"/>';
    }
    if (belt.buckle) {
      var bk = mute(belt.buckle, 0.15);
      out += '<rect x="86" y="238" width="19" height="19" rx="2.5" fill="' + bk + '" ' + SWT + '/>' +
        '<rect x="90" y="242" width="11" height="11" rx="1.2" fill="' + c + '" stroke="' + DETAIL + '" stroke-width="1.2"/>' +
        '<path d="M95.5 239 L95.5 256" stroke="' + DETAIL + '" stroke-width="1.6"/>';
    }
    return out;
  }

  function hatSvg(hat, id) {
    if (hat.id === "laurel") return img("hat_laurel.png");
    if (hat.id === "hat_cowboy") return img("hat_cowboy.png");
    var c = mute(hat.color || "#cccccc", 0.22);
    switch (hat.id) {
      case "hat_straw": {
        var crown = "M50 14 Q49 -30 94 -33 Q140 -30 139 14 Z";
        return '<path d="' + crown + '" fill="' + c + '" ' + SW + '/>' + grain(crown, id) +
          '<path d="M50 2 Q94 11 139 2 L139 13 Q94 22 50 13 Z" fill="#9c4a40" ' + SWT + '/>' +
          '<ellipse cx="94" cy="16" rx="90" ry="14" fill="' + c + '" ' + SW + '/>' +
          '<path d="M16 20 Q94 36 172 20" stroke="' + shade(c, -0.28) + '" stroke-width="1.6" fill="none"/>' +
          '<path d="M30 12 Q94 27 158 12" stroke="' + shade(c, -0.18) + '" stroke-width="1.1" fill="none" opacity=".7"/>' +
          '<g stroke="' + shade(c, -0.22) + '" stroke-width="1.1" opacity=".8"><path d="M70 -28 L70 2 M94 -32 L94 3 M118 -28 L118 2"/></g>' +
          '<g stroke="' + shade(c, -0.2) + '" stroke-width="1" opacity=".7"><path d="M22 17 L28 24 M40 21 L45 28 M150 21 L145 28 M166 16 L161 23"/></g>';
      }
      case "helmet": {
        var hc = mute(hat.color, 0.18), crest = "#a8433a";
        var dome = "M8 62 Q6 -2 94 -6 Q182 -2 180 62 L150 62 L150 40 L111 40 L111 116 L94 124 L77 116 L77 40 L38 40 L38 62 Z";
        return '<path d="M22 4 Q30 -52 94 -58 Q158 -52 166 4 Q130 -20 94 -20 Q58 -20 22 4 Z" fill="' + crest + '" ' + SW + '/>' +
          '<path d="M16 -3 Q94 -70 172 -3" stroke="' + shade(crest, 0.18) + '" stroke-width="8" fill="none" stroke-linecap="round"/>' +
          '<g stroke="' + shade(crest, -0.3) + '" stroke-width="1.2"><path d="M44 -20 L46 -34 M58 -30 L60 -44 M74 -36 L75 -50 M94 -39 L94 -53 M114 -36 L113 -50 M130 -30 L128 -44 M144 -20 L142 -34"/></g>' +
          '<path d="' + dome + '" fill="' + hc + '" ' + SW + '/>' + grain(dome, id, ".26") +
          '<path d="M150 0 Q170 10 171 60 L160 60 Q160 16 144 6 Z" fill="' + shade(hc, -0.25) + '" opacity=".6"/>' +
          '<path d="M14 50 Q94 34 174 50" stroke="' + shade(hc, 0.35) + '" stroke-width="2" fill="none"/>' +
          '<path d="M98 44 L98 118" stroke="' + shade(hc, -0.3) + '" stroke-width="1.4"/>' +
          '<g stroke="' + shade(hc, -0.3) + '" stroke-width="1" opacity=".5"><path d="M24 20 L28 40 M32 12 L36 36 M156 14 L152 38"/></g>';
      }
      case "hat_party": {
        var cone = "M56 14 L94 -64 L132 14 Q94 26 56 14 Z";
        return '<path d="' + cone + '" fill="' + c + '" ' + SW + '/>' + grain(cone, id) +
          '<path d="M72 -18 L116 -18 M64 0 L124 0" stroke="' + shade(c, -0.28) + '" stroke-width="3"/>' +
          '<circle cx="94" cy="-66" r="8" fill="#e2c36a" ' + SWT + '/>' +
          '<circle cx="84" cy="-2" r="3.4" fill="#d98fb0"/><circle cx="104" cy="-30" r="3.4" fill="#e2c36a"/>' +
          '<path d="M100 -50 L112 -44" stroke="' + shade(c, -0.25) + '" stroke-width="1.1"/>';
      }
      case "crown": {
        var cr = "M50 16 L47 -26 L72 -6 L94 -40 L116 -6 L141 -26 L138 16 Q94 25 50 16 Z";
        return '<path d="' + cr + '" fill="' + c + '" ' + SW + '/>' + grain(cr, id) +
          '<path d="M52 9 Q94 18 136 9" stroke="' + shade(c, -0.3) + '" stroke-width="1.8" fill="none"/>' +
          '<circle cx="94" cy="3" r="5" fill="#a8433a" stroke="' + INK + '" stroke-width="1.6"/>' +
          '<circle cx="66" cy="4" r="3.8" fill="#4f6f9e" stroke="' + INK + '" stroke-width="1.2"/><circle cx="122" cy="4" r="3.8" fill="#4f6f9e" stroke="' + INK + '" stroke-width="1.2"/>';
      }
    }
    return "";
  }

  function laurel() {
    // kept for item icons: small drawn wreath in the old icon coordinates
    var sw = 'stroke="' + INK + '" stroke-width="0.9" stroke-linejoin="round"';
    var g1 = "#8f9a5c", g2 = "#7f8b4e";
    function lf(x, y, a, c) {
      return '<ellipse cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" rx="4.6" ry="2.1" transform="rotate(' + a.toFixed(0) + ' ' + x.toFixed(1) + ' ' + y.toFixed(1) + ')" fill="' + c + '" ' + sw + '/>';
    }
    var out = "";
    var L = [[24.2, 22, -100], [23.4, 15.5, -75], [25.2, 9.5, -45], [29.5, 4.8, -15], [35.5, 2.4, 10], [41.5, 2.2, 25]];
    var R = [[95.8, 22, 280], [96.6, 15.5, 255], [94.8, 9.5, 225], [90.5, 4.8, 195], [84.5, 2.4, 170], [78.5, 2.2, 155]];
    L.forEach(function (p, i) { out += lf(p[0], p[1], p[2], i % 2 ? g2 : g1); });
    R.forEach(function (p, i) { out += lf(p[0], p[1], p[2], i % 2 ? g1 : g2); });
    return out;
  }

  function citizenSvg(look, opts) {
    opts = opts || {};
    return '<svg viewBox="0 -36 120 206" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" class="citizen-svg' + (opts.cls ? " " + opts.cls : "") + '" aria-hidden="true">' + citizen(look, opts) + '</svg>';
  }

  /* Item icon for inventory / shop / market grids. */
  function itemIcon(id) {
    var it = global.GameState.item(id);
    if (!it) return "";
    var sw = 'stroke="' + INK + '" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"';
    var inner = "";
    if (it.slot === "toga") {
      var c = mute(it.color, 0.22);
      inner = '<path d="M30 22 L70 22 L76 30 L66 36 L66 82 L34 82 L34 36 L24 30 Z" fill="' + c + '" ' + sw + '/>' +
        '<path d="M40 26 Q50 40 62 26" fill="#f3b992" ' + sw + '/>' +
        '<path d="M34 34 L66 78" stroke="' + shade(c, -0.15) + '" stroke-width="5"/>' +
        '<path d="M30 22 L70 22 L76 30 L66 36 L66 82 L34 82 L34 36 L24 30 Z" fill="none" ' + sw + '/>';
    } else if (it.slot === "belt") {
      inner = '<path d="M14 40 Q50 30 86 40 L86 62 Q50 54 14 62 Z" fill="' + mute(it.color, 0.2) + '" ' + sw + '/>' +
        '<rect x="40" y="36" width="22" height="24" rx="3" fill="' + (it.buckle ? mute(it.buckle, 0.15) : shade(it.color, 0.4)) + '" ' + sw + '/>' +
        '<path d="M51 40 L51 56" stroke="' + INK + '" stroke-width="2.5"/>';
    } else if (it.slot === "boots") {
      if (it.id === "sandals") {
        inner = '<path d="M20 66 L44 66 L44 76 L18 76 Z" fill="#6e4a30" ' + sw + '/><path d="M56 66 L80 66 L82 76 L56 76 Z" fill="#6e4a30" ' + sw + '/>' +
          '<path d="M26 66 L34 40 L40 66 M62 66 L70 40 L76 66" fill="none" stroke="#8a6444" stroke-width="5"/>';
      } else {
        var bc = mute(it.color, 0.2);
        var wing = it.wings ? '<path d="M24 50 Q4 40 6 26 Q20 32 28 42 Z" fill="#f1eee6" ' + sw + '/><path d="M78 50 Q98 40 96 26 Q82 32 74 42 Z" fill="#f1eee6" ' + sw + '/>' : "";
        inner = wing + '<path d="M22 26 L42 26 L42 60 L50 62 Q54 76 42 78 L18 78 Q14 68 22 62 Z" fill="' + bc + '" ' + sw + '/>' +
          '<path d="M58 26 L78 26 L78 62 Q86 68 82 78 L58 78 Q46 76 50 62 L58 60 Z" fill="' + bc + '" ' + sw + '/>' +
          '<path d="M24 40 L40 40 M60 40 L76 40" stroke="' + shade(bc, 0.4) + '" stroke-width="3"/>';
      }
    } else if (it.slot === "hat") {
      if (it.id === "laurel" || it.id === "hat_cowboy") {
        // show the hat cut from the sheet sitting on the artwork's head
        inner = '<svg x="2" y="0" width="96" height="100" viewBox="0 -8 190 196" preserveAspectRatio="xMidYMid meet">' +
          '<image href="' + DIR + 'citizen_plain.png" width="190" height="388"/>' + img(it.id === "laurel" ? "hat_laurel.png" : "hat_cowboy.png") + '</svg>';
      } else {
        inner = '<g transform="translate(50 62) scale(0.5) translate(-94 0)">' + hatSvg(it, "ic" + (++uid)) + '</g>';
      }
    }
    return '<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" class="item-icon" aria-hidden="true"><defs>' +
      '<filter id="icg' + uid + '"><feTurbulence type="fractalNoise" baseFrequency="0.55" numOctaves="2" seed="7"/><feColorMatrix type="matrix" values="0 0 0 0 0.25  0 0 0 0 0.2  0 0 0 0 0.17  0 0 0 0.6 0"/><feComposite operator="in" in2="SourceGraphic"/></filter></defs>' +
      inner.replace(/url\(#ic[^")]*g\)/g, "url(#icg" + uid + ")") + '</svg>';
  }

  function coin(cls) {
    return '<svg viewBox="0 0 40 40" class="coin-icon ' + (cls || "") + '" aria-hidden="true"><circle cx="20" cy="20" r="17" fill="#c9d0d8" stroke="#1d1712" stroke-width="3.5"/>' +
      '<circle cx="20" cy="20" r="12" fill="none" stroke="#8e99a6" stroke-width="2"/>' +
      '<path d="M20 10 L23 16 L20 15 L17 16 Z M15 19 Q20 16 25 19 L24 27 L16 27 Z" fill="#7d8896"/>' +
      '<path d="M9 14 Q12 8 18 7" stroke="#fff" stroke-width="2.5" fill="none" stroke-linecap="round"/></svg>';
  }

  global.Art = { citizen: citizen, citizenSvg: citizenSvg, itemIcon: itemIcon, coin: coin, shade: shade, INK: INK };
})(window);
