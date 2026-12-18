/* The Parthenon - hub map (SVG scene). Hotspots are HTML buttons placed over it. */
(function (global) {
  "use strict";
  var INK = "#1d1712";
  var S = 'stroke="' + INK + '" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"';
  var S3 = 'stroke="' + INK + '" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"';

  function txt(x, y, t, size, fill, extra) {
    return '<text x="' + x + '" y="' + y + '" text-anchor="middle" font-family="Lilita One, Trebuchet MS, sans-serif" font-size="' + size + '" fill="' + (fill || "#3b2a1a") + '" ' + (extra || "") + '>' + t + '</text>';
  }

  function cloud(x, y, s) {
    return '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')" fill="#fff" opacity=".95"><ellipse cx="0" cy="0" rx="46" ry="20"/><ellipse cx="30" cy="-12" rx="30" ry="20"/><ellipse cx="-28" cy="-8" rx="26" ry="17"/></g>';
  }
  function cypress(x, y, s) {
    return '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')"><rect x="-5" y="-10" width="10" height="16" fill="#6b4326"/>' +
      '<path d="M0 -120 Q22 -80 16 -30 Q14 -6 0 -4 Q-14 -6 -16 -30 Q-22 -80 0 -120Z" fill="#2f6b3a" ' + S3 + '/>' +
      '<path d="M-4 -100 Q-10 -60 -6 -20" stroke="#4b8d4f" stroke-width="4" fill="none"/></g>';
  }
  function column(x, y, h, w) {
    w = w || 34;
    return '<g transform="translate(' + x + ' ' + y + ')">' +
      '<rect x="' + (-w / 2 - 6) + '" y="' + (-h) + '" width="' + (w + 12) + '" height="12" rx="2" fill="#efe9dc" ' + S3 + '/>' +
      '<rect x="' + (-w / 2) + '" y="' + (-h + 12) + '" width="' + w + '" height="' + (h - 22) + '" fill="#e6e0d2" ' + S3 + '/>' +
      '<path d="M' + (-w / 6) + ' ' + (-h + 18) + ' L' + (-w / 6) + ' -14 M' + (w / 6) + ' ' + (-h + 18) + ' L' + (w / 6) + ' -14" stroke="#bdb5a4" stroke-width="3"/>' +
      '<rect x="' + (-w / 2 - 6) + '" y="-12" width="' + (w + 12) + '" height="12" rx="2" fill="#efe9dc" ' + S3 + '/></g>';
  }
  function oliveTree(x, y, s) {
    var leaves = "";
    return '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')">' +
      '<path d="M-8 0 Q-4 -40 0 -60 Q6 -40 10 0Z" fill="#7a5433" ' + S3 + '/>' +
      '<circle cx="-26" cy="-70" r="30" fill="#7fa34a" ' + S3 + '/><circle cx="26" cy="-72" r="30" fill="#86ab50" ' + S3 + '/><circle cx="0" cy="-96" r="34" fill="#93b85a" ' + S3 + '/>' +
      '<circle cx="-10" cy="-80" r="3" fill="#3b3a2a"/><circle cx="14" cy="-66" r="3" fill="#3b3a2a"/><circle cx="4" cy="-104" r="3" fill="#3b3a2a"/></g>';
  }
  function npc(x, y, s, look, flip) {
    return '<g transform="translate(' + x + ' ' + y + ') scale(' + (flip ? -s : s) + ' ' + s + ') translate(-60 -150)">' + global.Art.citizen(look) + '</g>';
  }
  function coinPile(x, y, s) {
    var out = '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')">';
    var rows = [[-60, 0], [-30, 0], [0, 0], [30, 0], [60, 0], [-45, -16], [-15, -16], [15, -16], [45, -16], [-30, -32], [0, -32], [30, -32], [-15, -48], [15, -48], [0, -64]];
    rows.forEach(function (p) {
      out += '<ellipse cx="' + p[0] + '" cy="' + p[1] + '" rx="17" ry="9" fill="#b9c2cc" ' + S3 + '/>' +
        '<ellipse cx="' + p[0] + '" cy="' + (p[1] - 3) + '" rx="17" ry="9" fill="#d5dbe1" ' + S3 + '/>' +
        '<ellipse cx="' + p[0] + '" cy="' + (p[1] - 3) + '" rx="9" ry="4.5" fill="none" stroke="#98a3af" stroke-width="2"/>';
    });
    out += '</g>';
    return out;
  }
  function sign(x, y, w, h, lines, opts) {
    opts = opts || {};
    var out = '<g transform="translate(' + x + ' ' + y + ')' + (opts.rot ? ' rotate(' + opts.rot + ')' : '') + '">';
    if (opts.post !== false) out += '<rect x="' + (-w / 2 + 14) + '" y="' + h + '" width="8" height="26" fill="#7a5433" ' + S3 + '/><rect x="' + (w / 2 - 22) + '" y="' + h + '" width="8" height="26" fill="#7a5433" ' + S3 + '/>';
    out += '<rect x="' + (-w / 2) + '" y="0" width="' + w + '" height="' + h + '" rx="5" fill="' + (opts.fill || "#c89a62") + '" ' + S + '/>';
    out += '<path d="M' + (-w / 2 + 8) + ' ' + (h / 2) + ' L' + (-w / 2 + 30) + ' ' + (h / 2) + ' M' + (w / 2 - 30) + ' ' + (h * 0.7) + ' L' + (w / 2 - 8) + ' ' + (h * 0.7) + '" stroke="#9c7244" stroke-width="3"/>';
    var lh = (opts.size || 22) * 1.05;
    var startY = h / 2 - ((lines.length - 1) * lh) / 2 + (opts.size || 22) * 0.36;
    lines.forEach(function (l, i) { out += txt(0, startY + i * lh, l, opts.size || 22, opts.color || "#4a2f18"); });
    out += '</g>';
    return out;
  }
  function stripes(x, y, w, h, id) {
    return '<clipPath id="' + id + '"><path d="M' + x + ' ' + (y + h) + ' Q' + (x + w / 2) + ' ' + (y - h * 0.9) + ' ' + (x + w) + ' ' + (y + h) + ' Z"/></clipPath>';
  }

  function zeus(x, y, s) {
    var out = '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')">';
    // body
    out += '<path d="M-46 20 Q0 6 46 20 L54 110 Q0 122 -54 110 Z" fill="#f4f1ea" ' + S + '/>';
    out += '<path d="M-44 22 Q-20 14 0 24 L40 112 Q10 118 -20 116 Z" fill="#8a4fc4" ' + S + '/>';
    out += '<path d="M-50 78 Q0 88 50 78 L51 90 Q0 100 -51 90 Z" fill="#e0ad2e" ' + S3 + '/>';
    // arms
    out += '<path d="M-46 30 Q-80 40 -86 70" stroke="#e8b48a" stroke-width="16" fill="none" stroke-linecap="round"/>';
    out += '<path d="M-46 30 Q-80 40 -86 70" stroke="' + INK + '" stroke-width="3" fill="none" opacity="0"/>';
    out += '<path d="M46 30 Q84 30 100 8" stroke="#e8b48a" stroke-width="16" fill="none" stroke-linecap="round"/>';
    out += '<circle cx="104" cy="4" r="11" fill="#e8b48a" ' + S3 + '/>';
    // mic
    out += '<rect x="-94" y="52" width="12" height="40" rx="5" fill="#2b2b2f" ' + S3 + ' transform="rotate(20 -88 72)"/>';
    out += '<circle cx="-96" cy="50" r="15" fill="#4a4f59" ' + S3 + '/><path d="M-106 46 H-86 M-108 52 H-84 M-104 58 H-88" stroke="#9aa3ad" stroke-width="2"/>';
    // hair back
    out += '<path d="M-52 -30 Q-70 40 -50 70 Q-40 50 -40 20Z M52 -30 Q70 40 50 70 Q40 50 40 20Z" fill="#dfe3e8" ' + S3 + '/>';
    // head
    out += '<ellipse cx="0" cy="-20" rx="46" ry="44" fill="#efbf98" ' + S + '/>';
    // beard
    out += '<path d="M-44 -12 Q-50 50 -26 70 Q-14 86 0 72 Q14 86 26 70 Q50 50 44 -12 Q30 6 0 4 Q-30 6 -44 -12Z" fill="#eef1f4" ' + S + '/>';
    out += '<path d="M-20 30 Q-16 56 -22 66 M20 30 Q16 56 22 66 M0 36 L0 66" stroke="#c3cad2" stroke-width="3" fill="none"/>';
    // moustache
    out += '<path d="M-28 -2 Q-10 -12 0 -2 Q10 -12 28 -2 Q14 10 0 4 Q-14 10 -28 -2Z" fill="#f4f6f8" ' + S3 + '/>';
    // nose
    out += '<path d="M-4 -18 Q0 -4 7 -10" stroke="' + INK + '" stroke-width="3" fill="none"/>';
    // eyes + brows
    out += '<ellipse cx="-17" cy="-26" rx="11" ry="12" fill="#fff" ' + S3 + '/><ellipse cx="17" cy="-26" rx="11" ry="12" fill="#fff" ' + S3 + '/>';
    out += '<circle cx="-15" cy="-25" r="5" fill="' + INK + '"/><circle cx="19" cy="-25" r="5" fill="' + INK + '"/>';
    out += '<path d="M-32 -42 Q-18 -50 -6 -42 M6 -42 Q18 -50 32 -42" stroke="#dfe3e8" stroke-width="8" fill="none" stroke-linecap="round"/>';
    // hair top
    out += '<path d="M-46 -34 Q-50 -66 -20 -64 Q0 -76 20 -64 Q50 -66 46 -34 Q30 -52 0 -50 Q-30 -52 -46 -34Z" fill="#e6eaee" ' + S + '/>';
    // laurel
    for (var i = 0; i < 5; i++) {
      out += '<ellipse cx="' + (-50 + i * 6) + '" cy="' + (-44 - i * 5) + '" rx="10" ry="5" transform="rotate(' + (-40 - i * 12) + ' ' + (-50 + i * 6) + ' ' + (-44 - i * 5) + ')" fill="#d9b233" ' + S3 + '/>';
      out += '<ellipse cx="' + (50 - i * 6) + '" cy="' + (-44 - i * 5) + '" rx="10" ry="5" transform="rotate(' + (40 + i * 12) + ' ' + (50 - i * 6) + ' ' + (-44 - i * 5) + ')" fill="#e6c14a" ' + S3 + '/>';
    }
    out += '</g>';
    return out;
  }

  function tent(x, y, s) {
    var out = '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')">';
    out += '<path d="M-150 0 L-130 -150 L130 -150 L150 0 Z" fill="#f3dda0" ' + S + '/>';
    out += '<rect x="-95" y="-110" width="190" height="110" fill="#6b4a2c" ' + S3 + '/>';
    // canopy with stripes
    out += '<defs><clipPath id="canopyClip"><path d="M-170 -140 L-140 -215 L140 -215 L170 -140 Q150 -122 128 -140 Q106 -122 84 -140 Q62 -122 40 -140 Q18 -122 -4 -140 Q-26 -122 -48 -140 Q-70 -122 -92 -140 Q-114 -122 -136 -140 Q-154 -124 -170 -140Z"/></clipPath></defs>';
    out += '<g clip-path="url(#canopyClip)"><rect x="-180" y="-220" width="360" height="110" fill="#f1d98a"/>';
    for (var i = -180; i < 180; i += 44) out += '<rect x="' + i + '" y="-220" width="22" height="110" fill="#cf3b34"/>';
    out += '</g>';
    out += '<path d="M-170 -140 L-140 -215 L140 -215 L170 -140 Q150 -122 128 -140 Q106 -122 84 -140 Q62 -122 40 -140 Q18 -122 -4 -140 Q-26 -122 -48 -140 Q-70 -122 -92 -140 Q-114 -122 -136 -140 Q-154 -124 -170 -140Z" fill="none" ' + S + '/>';
    out += '<path d="M-140 -215 L0 -250 L140 -215 Z" fill="#cf3b34" ' + S + '/>';
    for (var k = -3; k <= 3; k++) out += '<path d="M' + (k * 36) + ' -215 L' + (k * 10) + ' -246" stroke="#f1d98a" stroke-width="8"/>';
    out += '<path d="M-140 -215 L0 -250 L140 -215 Z" fill="none" ' + S + '/>';
    // counter
    out += '<rect x="-120" y="-30" width="240" height="34" rx="3" fill="#a8743f" ' + S + '/>';
    out += '<rect x="-112" y="4" width="224" height="10" fill="#8a5a2b"/>';
    out += '</g>';
    return out;
  }

  function stall(x, y, w, canopyA, canopyB) {
    var out = '<g transform="translate(' + x + ' ' + y + ')">';
    // posts
    out += '<rect x="' + (-w / 2) + '" y="-150" width="12" height="150" fill="#7a5433" ' + S3 + '/>';
    out += '<rect x="' + (w / 2 - 12) + '" y="-150" width="12" height="150" fill="#7a5433" ' + S3 + '/>';
    // back wall
    out += '<rect x="' + (-w / 2 + 8) + '" y="-120" width="' + (w - 16) + '" height="80" fill="#7d5836" ' + S3 + '/>';
    // counter
    out += '<rect x="' + (-w / 2 - 10) + '" y="-46" width="' + (w + 20) + '" height="46" fill="#a8743f" ' + S + '/>';
    out += '<path d="M' + (-w / 2) + ' -30 L' + (w / 2) + ' -30" stroke="#8a5a2b" stroke-width="3"/>';
    // canopy
    var cw = w + 40, n = 8, sw = cw / n;
    var d = 'M' + (-cw / 2) + ' -140 L' + (-cw / 2 + 16) + ' -186 L' + (cw / 2 - 16) + ' -186 L' + (cw / 2) + ' -140';
    for (var i = n; i > 0; i--) { var xa = -cw / 2 + (i - 1) * sw; d += ' Q' + (xa + sw / 2) + ' -122 ' + xa + ' -140'; }
    d += 'Z';
    var cid = 'stall' + Math.round(x);
    out += '<defs><clipPath id="' + cid + '"><path d="' + d + '"/></clipPath></defs>';
    out += '<g clip-path="url(#' + cid + ')"><rect x="' + (-cw / 2) + '" y="-190" width="' + cw + '" height="70" fill="' + canopyA + '"/>';
    for (var j = 0; j < n; j += 2) out += '<rect x="' + (-cw / 2 + j * sw) + '" y="-190" width="' + sw + '" height="70" fill="' + canopyB + '"/>';
    out += '</g><path d="' + d + '" fill="none" ' + S + '/>';
    out += '</g>';
    return out;
  }

  function plinkoBoardArt(x, y, s) {
    var out = '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')">';
    out += '<rect x="-80" y="-190" width="160" height="190" rx="8" fill="#6d4a86" ' + S + '/>';
    out += '<rect x="-68" y="-178" width="136" height="150" rx="4" fill="#8a63a6" stroke="#4d3363" stroke-width="3"/>';
    for (var r = 0; r < 7; r++) {
      var cnt = r + 3;
      for (var c = 0; c < cnt; c++) {
        var px = (c - (cnt - 1) / 2) * 15, py = -168 + r * 19;
        out += '<circle cx="' + px + '" cy="' + py + '" r="3.6" fill="#f3d36a" stroke="' + INK + '" stroke-width="1.5"/>';
      }
    }
    var cols = ["#d8413a", "#e98b2e", "#e9c33a", "#9cc24a", "#5fb56a", "#9cc24a", "#e9c33a", "#e98b2e", "#d8413a"];
    for (var k = 0; k < 9; k++) out += '<rect x="' + (-66 + k * 14.7) + '" y="-26" width="13" height="20" fill="' + cols[k] + '" stroke="' + INK + '" stroke-width="2"/>';
    out += '<circle cx="0" cy="-150" r="6" fill="#f4c542" stroke="' + INK + '" stroke-width="2"/>';
    out += '</g>';
    return out;
  }

  function prizeWheel(x, y, s) {
    var out = '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')">';
    out += '<path d="M-40 70 L-16 20 L16 20 L40 70 Z" fill="#8a5a2b" ' + S + '/>';
    var cols = ["#f1cc3f", "#d8567f", "#c9a063", "#e9c24a", "#d8567f", "#b98b55", "#f1cc3f", "#d8567f"];
    out += '<circle cx="0" cy="-10" r="70" fill="#8a5a2b" ' + S + '/>';
    for (var i = 0; i < 8; i++) {
      var a0 = (i * 45 - 90) * Math.PI / 180, a1 = ((i + 1) * 45 - 90) * Math.PI / 180;
      out += '<path d="M0 -10 L' + (Math.cos(a0) * 62).toFixed(1) + ' ' + (-10 + Math.sin(a0) * 62).toFixed(1) + ' A62 62 0 0 1 ' + (Math.cos(a1) * 62).toFixed(1) + ' ' + (-10 + Math.sin(a1) * 62).toFixed(1) + ' Z" fill="' + cols[i] + '" stroke="' + INK + '" stroke-width="2.5"/>';
    }
    for (var j = 0; j < 12; j++) { var a = j * 30 * Math.PI / 180; out += '<circle cx="' + (Math.cos(a) * 66).toFixed(1) + '" cy="' + (-10 + Math.sin(a) * 66).toFixed(1) + '" r="3" fill="#f7f1df"/>'; }
    out += '<circle cx="0" cy="-10" r="10" fill="#e0ad2e" ' + S3 + '/>';
    out += '<path d="M0 -88 L-10 -104 L10 -104 Z" fill="#e0ad2e" ' + S3 + '/>';
    out += '</g>';
    return out;
  }

  function scene() {
    var o = [];
    o.push('<svg id="hub-svg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg">');
    o.push('<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7cc3ee"/><stop offset="1" stop-color="#bfe4f7"/></linearGradient>' +
      '<linearGradient id="grass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fbf55"/><stop offset="1" stop-color="#6ea443"/></linearGradient></defs>');
    // sky
    o.push('<rect width="1600" height="900" fill="url(#sky)"/>');
    o.push(cloud(180, 90, 1.1), cloud(760, 60, 0.8), cloud(1430, 80, 1));
    // far hills & sea
    o.push('<path d="M0 250 Q200 170 420 240 T900 230 T1400 220 T1600 240 L1600 330 L0 330Z" fill="#9fb7c9" stroke="' + INK + '" stroke-width="3"/>');
    o.push('<rect x="0" y="300" width="1600" height="60" fill="#5aa6d8"/>');
    // far temple on hill (left)
    o.push('<g transform="translate(120 200) scale(.7)"><path d="M-90 40 L0 -10 L90 40Z" fill="#e9e3d6" ' + S3 + '/>' + column(-60, 110, 70, 16) + column(-20, 110, 70, 16) + column(20, 110, 70, 16) + column(60, 110, 70, 16) + '<rect x="-90" y="110" width="180" height="12" fill="#e9e3d6" ' + S3 + '/></g>');
    // ground
    o.push('<path d="M0 340 Q400 320 800 340 T1600 335 L1600 900 L0 900Z" fill="url(#grass)" stroke="' + INK + '" stroke-width="3"/>');
    // dirt paths
    o.push('<path d="M700 470 Q760 600 720 900 L980 900 Q900 620 860 470Z" fill="#dcc08a"/>');
    o.push('<path d="M60 720 Q500 640 1000 720 T1600 700 L1600 800 Q1100 760 600 820 T60 800Z" fill="#dcc08a"/>');
    // stone tiles
    for (var i = 0; i < 16; i++) { var sx = 40 + (i * 97) % 1500, sy = 560 + ((i * 53) % 300); o.push('<ellipse cx="' + sx + '" cy="' + sy + '" rx="22" ry="9" fill="#cdbf9f" opacity=".55"/>'); }

    // ===== Parthenon at top center =====
    o.push('<g id="temple">');
    o.push('<rect x="470" y="120" width="640" height="150" fill="#d8d0c0"/>');
    o.push('<rect x="520" y="130" width="480" height="140" fill="#bfb6a4"/>');
    for (var c = 0; c < 8; c++) o.push(column(520 + c * 77, 300, 170, 40));
    o.push('<rect x="470" y="118" width="640" height="34" fill="#ece6d8" ' + S + '/>');
    o.push('<path d="M450 120 L790 20 L1130 120 Z" fill="#e9e2d2" ' + S + '/>');
    o.push('<path d="M520 108 L790 44 L1060 108 Z" fill="#d6cdbb" ' + S3 + '/>');
    o.push('<rect x="440" y="300" width="700" height="24" fill="#e6e0d2" ' + S + '/>');
    o.push('<rect x="420" y="324" width="740" height="24" fill="#ddd6c6" ' + S + '/>');
    o.push('<rect x="400" y="348" width="780" height="26" fill="#d4ccba" ' + S + '/>');
    o.push(zeus(790, 160, 1.15));
    o.push(sign(690, 300, 200, 44, ["THE HOST"], { post: false, size: 30, fill: "#efe3c4" }));
    o.push('</g>');
    o.push(cypress(400, 330, 1), cypress(1180, 330, 1.05), cypress(1240, 350, 0.8));

    // background citizens on steps
    o.push(npc(600, 372, 0.42, { toga: "toga_white", boots: "sandals" }));
    o.push(npc(1010, 372, 0.42, { toga: "toga_sky", boots: "sandals", hat: "laurel" }, true));

    // ===== olive grove (left) =====
    o.push(oliveTree(80, 450, 1.1), oliveTree(190, 425, 0.85));
    // cart
    o.push('<g transform="translate(150 640)"><rect x="-70" y="-50" width="130" height="44" rx="4" fill="#9a6a3c" ' + S + '/><path d="M60 -40 L120 -60" stroke="#7a5433" stroke-width="8" stroke-linecap="round"/>' +
      '<circle cx="-40" cy="4" r="22" fill="#b98a52" ' + S + '/><circle cx="-40" cy="4" r="6" fill="#6b4326"/><circle cx="36" cy="4" r="22" fill="#b98a52" ' + S + '/><circle cx="36" cy="4" r="6" fill="#6b4326"/>' +
      '<ellipse cx="-20" cy="-56" rx="22" ry="14" fill="#8fae4e" ' + S3 + '/><ellipse cx="20" cy="-58" rx="22" ry="14" fill="#9bbb58" ' + S3 + '/></g>');

    // ===== coin pile + earn sign =====
    o.push('<g class="glow"><ellipse cx="600" cy="480" rx="130" ry="80" fill="#fff6b0" opacity=".45"/></g>');
    o.push(coinPile(600, 500, 1));
    o.push(sign(505, 508, 190, 44, ["EARN DRACHMA"], { post: false, size: 24, fill: "#efe3c4", rot: -3 }));

    // ===== Agora: shop stall =====
    o.push(sign(110, 560, 170, 80, ["SPEND IN", "THE AGORA"], { size: 24, fill: "#efe3c4", rot: -4 }));
    o.push(stall(470, 800, 300, "#f4efe2", "#5b8fd6"));
    o.push(sign(340, 548, 260, 76, ["ZEUS'S", "ZANY ACCESSORIES"], { post: false, size: 28 }));
    // hanging goods
    o.push('<g transform="translate(350 690)"><path d="M-10 -12 Q0 20 14 -6 Q8 12 -6 6Z" fill="#6b4326" ' + S3 + '/></g>');
    o.push('<g transform="translate(590 686) scale(.55) translate(-50 -50)">' + global.Art.itemIcon("hat_cowboy").replace(/<\/?svg[^>]*>/g, "") + '</g>');
    o.push('<g transform="translate(380 684) scale(.45) translate(-50 -50)">' + global.Art.itemIcon("boots_blue").replace(/<\/?svg[^>]*>/g, "") + '</g>');
    o.push(npc(470, 790, 0.62, { toga: "toga_white", belt: "belt_red", boots: "sandals", hat: "laurel" }));

    // ===== player market stalls =====
    o.push(stall(840, 830, 230, "#f4efe2", "#c9503f"));
    o.push(sign(740, 600, 200, 50, ["AGORA MARKET"], { post: false, size: 26 }));
    o.push(npc(800, 820, 0.55, global.GameState.npcs[0].look));
    o.push(npc(900, 824, 0.55, global.GameState.npcs[1].look, true));
    o.push('<g transform="translate(840 790)"><rect x="-40" y="-10" width="80" height="10" fill="#efe3c4" ' + S3 + '/></g>');

    // ===== daily amphora + oracle =====
    o.push('<g transform="translate(1300 525)"><path d="M-26 -70 Q-40 -30 -30 0 L30 0 Q40 -30 26 -70 Z" fill="#c9743c" ' + S + '/><ellipse cx="0" cy="-70" rx="28" ry="9" fill="#e08c4e" ' + S3 + '/><path d="M-26 -62 Q-50 -50 -30 -30 M26 -62 Q50 -50 30 -30" fill="none" ' + S + '/><path d="M-28 -40 Q0 -30 28 -40" stroke="#f1d27a" stroke-width="5" fill="none"/></g>');
    o.push(sign(1235, 532, 130, 40, ["DAILY GIFT"], { post: false, size: 22, fill: "#efe3c4" }));

    // ===== gambling tents =====
    o.push(tent(1290, 830, 1));
    o.push(sign(1175, 470, 230, 52, ["GAMBLING TENTS"], { post: false, size: 28 }));
    o.push(npc(1280, 822, 0.62, { toga: "toga_white", belt: "belt_red", boots: "sandals", hat: "hat_cowboy" }));
    o.push('<g transform="translate(1250 800)"><rect x="-38" y="-14" width="76" height="20" rx="3" fill="#c89a62" ' + S3 + '/>' + txt(0, 2, "PLINKO", 15) + '</g>');
    o.push(plinkoBoardArt(1500, 870, 1));
    o.push(prizeWheel(1090, 800, 0.75));
    o.push(coinPile(1130, 880, 0.8));

    // well / decor
    o.push('<g transform="translate(1000 520)"><ellipse cx="0" cy="0" rx="40" ry="14" fill="#bdb5a4" ' + S3 + '/><rect x="-40" y="-30" width="80" height="30" fill="#cfc7b6" ' + S3 + '/><ellipse cx="0" cy="-30" rx="40" ry="14" fill="#5b6b78" ' + S3 + '/></g>');

    // foreground citizens
    o.push('<g id="player-avatar-hub"></g>');
    o.push(npc(640, 880, 0.7, { toga: "toga_white", boots: "sandals" }));
    o.push(npc(980, 890, 0.68, { toga: "toga_olive", boots: "boots_brown" }, true));

    o.push('</svg>');
    return o.join("");
  }

  global.Hub = { scene: scene };
})(window);
