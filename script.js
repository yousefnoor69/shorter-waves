/* Shorter Waves: all interactive parts
   - menu, wavelength bench, timeline, generation profiles,
     latency game, head to head, comparison table, flashcards */
(function () {
  "use strict";

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var rootStyle = getComputedStyle(document.documentElement);
  function hc(g) { return rootStyle.getPropertyValue("--h" + g).trim(); }
  var C = 299792458; // speed of light, m/s

  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;"); }
  function refLinks(list) { return (list || []).map(function (n) { return ' <a class="ref" href="#r' + n + '">[' + n + ']</a>'; }).join(""); }

  /* ---------- Menu ---------- */
  var menuBtn = document.querySelector(".menu-btn"), menu = document.getElementById("menu");
  menuBtn.addEventListener("click", function () {
    var open = menu.classList.toggle("open");
    menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
  });
  menu.addEventListener("click", function (e) {
    if (e.target.tagName === "A") { menu.classList.remove("open"); menuBtn.setAttribute("aria-expanded", "false"); }
  });

  /* ---------- Shared generation data ---------- */
  var G = {
    1: { name: "1G", year: 1979, launched: "1979", signal: "Analog FM", access: "FDMA", bands: "800 to 900 MHz", rep: 850e6,
         peak: null, peakLabel: "Voice only", lat: null, latLabel: "Not applicable", service: "Mobile voice calls", status: "Retired", kind: "measured",
         ranges: [[450e6, 470e6], [824e6, 960e6]] },
    2: { name: "2G", year: 1991, launched: "1991", signal: "Digital, GMSK", access: "TDMA (GSM), CDMA (IS-95)", bands: "900 and 1800 MHz", rep: 900e6,
         peak: 0.384, peakLabel: "384 kbps (EDGE)", lat: 600, latLabel: "300 to 1000 ms", service: "SMS, encrypted calls", status: "Being switched off", kind: "measured",
         ranges: [[850e6, 960e6], [1710e6, 1990e6]] },
    3: { name: "3G", year: 2001, launched: "2001", signal: "Digital, QPSK to 64QAM", access: "W-CDMA, CDMA2000", bands: "About 2.1 GHz", rep: 2.1e9,
         peak: 42, peakLabel: "42 Mbps (HSPA+)", lat: 150, latLabel: "100 to 200 ms", service: "Mobile internet, video calls", status: "Mostly switched off", kind: "measured",
         ranges: [[850e6, 960e6], [1850e6, 2170e6]] },
    4: { name: "4G", year: 2009, launched: "2009", signal: "OFDM, up to 256QAM", access: "OFDMA down, SC-FDMA up", bands: "0.7 to 2.6 GHz", rep: 1.8e9,
         peak: 1000, peakLabel: "1 Gbps (LTE-Advanced)", lat: 40, latLabel: "30 to 50 ms", service: "HD video, app economy", status: "In use worldwide", kind: "measured",
         ranges: [[700e6, 2690e6]] },
    5: { name: "5G", year: 2019, launched: "2019", signal: "OFDM with flexible spacing", access: "OFDMA plus beams (massive MIMO)", bands: "3.5 GHz, 24 to 71 GHz", rep: 3.5e9,
         peak: 20000, peakLabel: "20 Gbps (IMT-2020)", lat: 15, latLabel: "10 to 20 ms typical, 1 ms URLLC target", service: "IoT, low delay, network slicing", status: "In use and growing", kind: "measured",
         ranges: [[410e6, 7125e6], [24.25e9, 71e9]] },
    6: { name: "6G", year: 2030, launched: "About 2030 (expected)", signal: "To be decided", access: "To be decided in Release 21", bands: "7 to 15 GHz, above 100 GHz (candidates)", rep: 10e9,
         peak: 200000, peakLabel: "50 to 200 Gbps (target)", lat: 1, latLabel: "0.1 to 1 ms (target)", service: "Sensing, built-in AI, satellite coverage", status: "Target, in standardization", kind: "target",
         ranges: [[7.125e9, 15.35e9], [100e9, 300e9]] },
    7: { name: "7G", year: null, launched: "Unknown", signal: "Unknown", access: "Unknown", bands: "Terahertz, light? (guess)", rep: 1e12,
         peak: null, peakLabel: "No figures exist", lat: null, latLabel: "No figures exist", service: "Unknown", status: "Imagined, no standard", kind: "imagined",
         ranges: [[300e9, 1.2e12]] }
  };

  function fmtFreq(f) {
    if (f >= 1e12) return (f / 1e12).toFixed(2).replace(/\.?0+$/, "") + " THz";
    if (f >= 1e9) return (f / 1e9 >= 100 ? Math.round(f / 1e9) : (f / 1e9).toFixed(f / 1e9 >= 10 ? 1 : 2).replace(/\.?0+$/, "")) + " GHz";
    return Math.round(f / 1e6) + " MHz";
  }
  function fmtLen(m) {
    if (m >= 1) return m.toFixed(2) + " m";
    if (m >= 0.01) return (m * 100).toFixed(m >= 0.1 ? 0 : 1) + " cm";
    if (m >= 0.001) return (m * 1000).toFixed(1) + " mm";
    return (m * 1e6).toFixed(0) + " µm";
  }

  /* ---------- Wavelength bench ---------- */
  var FMIN = 4e8, FMAX = 1e12;
  var slider = document.getElementById("freqSlider");
  var benchCanvas = document.getElementById("benchWave");
  var bctx = benchCanvas.getContext("2d");
  var freq = 3.5e9, benchGen = 5, benchPhase = 0, benchVisible = true;
  var presets = { 1: 850e6, 2: 900e6, 3: 2.1e9, 4: 1.8e9, 5: 3.5e9, 6: 10e9, 7: 1e12 };
  var presetNotes = {
    1: "850 MHz is in the AMPS band used by 1G in the USA.",
    2: "900 MHz is the original GSM band.",
    3: "2.1 GHz is the main 3G band in most of the world.",
    4: "1.8 GHz is one of the most used 4G bands, including in India. 4G mostly reused older bands rather than climbing higher.",
    5: "3.5 GHz is the main 5G mid-band. Try sliding to 26 or 28 GHz to see 5G millimetre waves.",
    6: "10 GHz sits in the 7 to 15 GHz range proposed for 6G. Sub-terahertz bands above 100 GHz are also studied. These are candidates, not decisions.",
    7: "1 THz is a guess. No 7G band exists, and links this high would reach only a few metres."
  };
  function sliderToF(v) { return FMIN * Math.pow(FMAX / FMIN, v / 1000); }
  function fToSlider(f) { return Math.round(Math.log(f / FMIN) / Math.log(FMAX / FMIN) * 1000); }

  function sizeCanvas(c) {
    var r = c.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
    c.width = Math.max(1, Math.round(r.width * dpr)); c.height = Math.max(1, Math.round(r.height * dpr));
    return { w: r.width, h: r.height, dpr: dpr };
  }
  var bSize = sizeCanvas(benchCanvas);

  function usedBy(f) {
    var out = [];
    for (var g = 1; g <= 7; g++) {
      if (G[g].ranges.some(function (r) { return f >= r[0] && f <= r[1]; })) {
        out.push(G[g].name + (G[g].kind === "target" ? " (candidate)" : G[g].kind === "imagined" ? " (guess)" : ""));
      }
    }
    return out.length ? out.join(", ") : "No mobile generation uses this band";
  }

  function drawBench() {
    var w = bSize.w, h = bSize.h, c = bctx;
    c.setTransform(bSize.dpr, 0, 0, bSize.dpr, 0, 0);
    c.clearRect(0, 0, w, h);
    var lambda = C / freq;
    var cycles = 0.40 / lambda; // the box is 40 cm wide
    var mid = h / 2, amp = h * 0.36;
    var color = hc(benchGen);
    // 10 cm grid
    c.strokeStyle = "#1e1e1e"; c.lineWidth = 1;
    for (var i = 1; i < 4; i++) { c.beginPath(); c.moveTo(w * i / 4, 0); c.lineTo(w * i / 4, h); c.stroke(); }
    c.beginPath(); c.moveTo(0, mid); c.lineTo(w, mid); c.stroke();
    var kind = G[benchGen].kind;
    if (cycles > w / 4) {
      // too dense to draw as a line: show a solid band and say how many waves fit
      c.fillStyle = color; c.globalAlpha = 0.85;
      c.fillRect(0, mid - amp, w, amp * 2);
      c.globalAlpha = 1;
      c.fillStyle = "#000"; c.font = "700 14px Unbounded, Arial, sans-serif"; c.textAlign = "center";
      c.fillText(Math.round(cycles).toLocaleString("en-US") + " waves fit in 40 cm", w / 2, mid + 5);
      c.textAlign = "start";
      return;
    }
    c.strokeStyle = color; c.lineWidth = 2.4; c.lineCap = "round";
    c.setLineDash(kind === "target" ? [9, 6] : kind === "imagined" ? [1, 6] : []);
    c.beginPath();
    var steps = Math.max(400, Math.round(w * 2));
    for (var s = 0; s <= steps; s++) {
      var t = s / steps;
      var y = Math.sin(2 * Math.PI * (cycles * t - benchPhase));
      if (s === 0) c.moveTo(t * w, mid - y * amp); else c.lineTo(t * w, mid - y * amp);
    }
    c.stroke(); c.setLineDash([]);
    // mark one wavelength when it is wide enough to see
    var px = w / cycles;
    if (px > 40 && px < w) {
      c.strokeStyle = "#f2eee7"; c.fillStyle = "#f2eee7"; c.lineWidth = 1;
      var y0 = h - 10;
      c.beginPath(); c.moveTo(4, y0); c.lineTo(4 + px, y0); c.stroke();
      c.beginPath(); c.moveTo(4, y0 - 5); c.lineTo(4, y0 + 5); c.moveTo(4 + px, y0 - 5); c.lineTo(4 + px, y0 + 5); c.stroke();
      c.font = "600 12px Figtree, Arial, sans-serif";
      c.fillText("one wavelength, " + fmtLen(lambda), 10, y0 - 8);
    }
  }

  function updateBench(fromPreset) {
    var lambda = C / freq;
    document.getElementById("freqOut").textContent = fmtFreq(freq);
    document.getElementById("lambdaOut").textContent = fmtLen(lambda);
    document.getElementById("antOut").textContent = fmtLen(lambda / 4);
    document.getElementById("usedOut").textContent = usedBy(freq);
    var pct = Math.min(100, (lambda / 4) / 0.40 * 100);
    document.getElementById("antennaBar").style.width = Math.max(0.4, pct) + "%";
    if (!fromPreset) {
      // pick the colour of the newest generation that uses this frequency
      var gen = 0;
      for (var g = 1; g <= 7; g++) if (G[g].ranges.some(function (r) { return freq >= r[0] && freq <= r[1]; })) gen = g;
      benchGen = gen || benchGen;
      document.getElementById("benchNote").textContent = "c is the speed of light, about 300,000 km per second. λ = c / f, so doubling the frequency halves the wavelength.";
      document.querySelectorAll(".bench-presets button").forEach(function (b) { b.setAttribute("aria-checked", "false"); });
    }
    drawBench();
  }

  var presetBox = document.querySelector(".bench-presets");
  presetBox.querySelectorAll("button").forEach(function (b) {
    b.style.setProperty("--hc", "var(--h" + b.dataset.g + ")");
    b.addEventListener("click", function () {
      var g = Number(b.dataset.g);
      presetBox.querySelectorAll("button").forEach(function (x) { x.setAttribute("aria-checked", x === b ? "true" : "false"); });
      benchGen = g; freq = presets[g]; slider.value = fToSlider(freq);
      document.getElementById("benchNote").textContent = presetNotes[g];
      updateBench(true);
    });
  });
  slider.addEventListener("input", function () { freq = sliderToF(Number(slider.value)); updateBench(false); });
  slider.value = fToSlider(freq);
  document.getElementById("benchNote").textContent = presetNotes[5];
  updateBench(true);
  if (!reduce) {
    if ("IntersectionObserver" in window) new IntersectionObserver(function (e) { benchVisible = e[0].isIntersecting; }).observe(benchCanvas);
    (function tick() { if (benchVisible) { benchPhase += 0.01; drawBench(); } requestAnimationFrame(tick); })();
  }

  /* ---------- Timeline ---------- */
  var EVENTS = [
    [1979, 1, "w", "", "NTT launches the first commercial cellular network, in Tokyo."],
    [1981, 1, "w", "", "NMT opens in four Nordic countries and lets phones roam between them."],
    [1983, 1, "w", "", "AMPS service begins in Chicago, the first in the USA."],
    [1991, 2, "w", "", "Finland gets the first GSM network. Mobile calls become digital."],
    [1992, 2, "w", "", "The first SMS is sent. It says \"Merry Christmas\"."],
    [1995, 2, "i", "", "First mobile call in India, from Kolkata to New Delhi, on GSM."],
    [1998, 3, "w", "", "3GPP is formed to write one global 3G standard."],
    [2001, 3, "w", "", "NTT DoCoMo starts the first commercial 3G service, in Japan."],
    [2008, 3, "i", "", "India's first 3G service starts."],
    [2009, 4, "w", "", "The first LTE networks open in Stockholm and Oslo."],
    [2012, 4, "i", "", "India's first 4G service starts, in Kolkata."],
    [2016, 4, "i", "", "Reliance Jio's 4G launch makes mobile data cheap across India."],
    [2018, 5, "w", "", "3GPP finishes Release 15, the first 5G New Radio standard."],
    [2019, 5, "w", "", "5G phone services start in South Korea and the USA."],
    [2022, 5, "i", "", "5G launches in India on 1 October."],
    [2023, 6, "w", "", "The ITU approves IMT-2030, the framework for 6G."],
    [2023, 6, "i", "", "India publishes its Bharat 6G Vision."],
    [2024, 5, "w", "", "3GPP completes Release 18, the first 5G-Advanced release."],
    [2026, 6, "w", "", "3GPP fixes the timeline for Release 21, the first 6G release."],
    [2026, 6, "i", "", "India's Department of Telecommunications publishes a 6G spectrum roadmap."],
    [2029, 6, "w", "plan", "The first 6G specifications are planned to be complete."],
    [2030, 6, "w", "plan", "First commercial 6G networks are expected."],
    [2040, 7, "w", "guess", "A 7G might appear if the ten-year pattern continues. Nothing is planned."]
  ];
  var chain = document.getElementById("chain");
  var lastDecade = null, side = 0, html = "";
  EVENTS.forEach(function (e) {
    var dec = e[0] >= 2030 ? "2030s and later" : Math.floor(e[0] / 10) * 10 + "s";
    if (dec !== lastDecade) { html += '<div class="decade"><span>' + dec + '</span></div>'; lastDecade = dec; }
    var cls = "event" + (side++ % 2 ? " right" : "") + (e[2] === "i" ? " india" : "") + (e[3] === "plan" ? " planned" : "") + (e[3] === "guess" ? " guess" : "");
    var tag = e[3] === "plan" ? '<span class="tag tag-plan">Planned</span>' : e[3] === "guess" ? '<span class="tag tag-guess">Guess</span>' : e[2] === "i" ? '<span class="tag tag-india">India</span>' : "";
    html += '<div class="' + cls + '" style="--hc:var(--h' + e[1] + ')"><span class="event-year">' + (e[3] === "guess" ? "~" : "") + e[0] + '</span><span class="event-gen">' + e[1] + 'G</span><p>' + esc(e[4]) + '</p>' + tag + '</div>';
  });
  chain.innerHTML = html;
  function relayout() {
    var n = 0;
    chain.querySelectorAll(".event").forEach(function (ev) {
      var hidden = chain.classList.contains("no-india") && ev.classList.contains("india");
      if (!hidden) { ev.classList.toggle("right", n % 2 === 1); n++; }
    });
  }
  document.getElementById("indiaToggle").addEventListener("change", function (e) {
    chain.classList.toggle("no-india", !e.target.checked); relayout();
  });
  relayout();

  /* ---------- Generation profiles ---------- */
  var ART = {
    1: '<svg viewBox="0 0 160 200" role="img" aria-label="Line drawing of a large 1G brick phone"><rect class="art" x="48" y="44" width="64" height="148" rx="9"/><rect class="art" x="90" y="8" width="9" height="36" rx="3"/><rect class="art" x="58" y="56" width="44" height="20" rx="2"/><g class="art-fill"><circle cx="64" cy="94" r="4"/><circle cx="80" cy="94" r="4"/><circle cx="96" cy="94" r="4"/><circle cx="64" cy="110" r="4"/><circle cx="80" cy="110" r="4"/><circle cx="96" cy="110" r="4"/><circle cx="64" cy="126" r="4"/><circle cx="80" cy="126" r="4"/><circle cx="96" cy="126" r="4"/><circle cx="64" cy="142" r="4"/><circle cx="80" cy="142" r="4"/><circle cx="96" cy="142" r="4"/></g><path class="art-dim" d="M60 166h40M60 174h40M60 182h40"/></svg>',
    2: '<svg viewBox="0 0 160 200" role="img" aria-label="Line drawing of a 2G flip phone showing a text message"><rect class="art" x="46" y="14" width="68" height="84" rx="10"/><rect class="art" x="56" y="26" width="48" height="50" rx="3"/><path class="art" d="M64 40h32v20H64z M64 40l16 11 16-11"/><rect class="art" x="46" y="104" width="68" height="88" rx="10"/><path class="art-dim" d="M52 100h56"/><g class="art-fill"><rect x="58" y="118" width="12" height="8" rx="3"/><rect x="74" y="118" width="12" height="8" rx="3"/><rect x="90" y="118" width="12" height="8" rx="3"/><rect x="58" y="134" width="12" height="8" rx="3"/><rect x="74" y="134" width="12" height="8" rx="3"/><rect x="90" y="134" width="12" height="8" rx="3"/><rect x="58" y="150" width="12" height="8" rx="3"/><rect x="74" y="150" width="12" height="8" rx="3"/><rect x="90" y="150" width="12" height="8" rx="3"/><rect x="58" y="166" width="12" height="8" rx="3"/><rect x="74" y="166" width="12" height="8" rx="3"/><rect x="90" y="166" width="12" height="8" rx="3"/></g></svg>',
    3: '<svg viewBox="0 0 160 200" role="img" aria-label="Line drawing of a 3G phone with a small keyboard and a web page on screen"><rect class="art" x="36" y="16" width="88" height="174" rx="12"/><rect class="art" x="46" y="30" width="68" height="80" rx="3"/><path class="art-dim" d="M52 44h56M52 54h40M52 64h50M52 74h30"/><rect class="art" x="52" y="84" width="56" height="18" rx="2"/><g class="art-fill"><rect x="46" y="124" width="10" height="7" rx="2"/><rect x="60" y="124" width="10" height="7" rx="2"/><rect x="74" y="124" width="10" height="7" rx="2"/><rect x="88" y="124" width="10" height="7" rx="2"/><rect x="102" y="124" width="10" height="7" rx="2"/><rect x="46" y="136" width="10" height="7" rx="2"/><rect x="60" y="136" width="10" height="7" rx="2"/><rect x="74" y="136" width="10" height="7" rx="2"/><rect x="88" y="136" width="10" height="7" rx="2"/><rect x="102" y="136" width="10" height="7" rx="2"/><rect x="46" y="148" width="10" height="7" rx="2"/><rect x="60" y="148" width="10" height="7" rx="2"/><rect x="74" y="148" width="10" height="7" rx="2"/><rect x="88" y="148" width="10" height="7" rx="2"/><rect x="102" y="148" width="10" height="7" rx="2"/><rect x="60" y="162" width="38" height="8" rx="3"/></g></svg>',
    4: '<svg viewBox="0 0 160 200" role="img" aria-label="Line drawing of a 4G touchscreen phone playing a video"><rect class="art" x="40" y="10" width="80" height="182" rx="14"/><rect class="art" x="48" y="26" width="64" height="150" rx="4"/><rect class="art" x="54" y="36" width="52" height="34" rx="2"/><path class="art-fill" d="M74 44v18l14-9z"/><path class="art" d="M54 78h52"/><path class="art-fill" d="M54 76h30v4H54z"/><g class="art-dim"><rect x="54" y="92" width="14" height="14" rx="3"/><rect x="73" y="92" width="14" height="14" rx="3"/><rect x="92" y="92" width="14" height="14" rx="3"/><rect x="54" y="112" width="14" height="14" rx="3"/><rect x="73" y="112" width="14" height="14" rx="3"/><rect x="92" y="112" width="14" height="14" rx="3"/><rect x="54" y="132" width="14" height="14" rx="3"/><rect x="73" y="132" width="14" height="14" rx="3"/><rect x="92" y="132" width="14" height="14" rx="3"/></g><path class="art" d="M72 184h16"/></svg>',
    5: '<svg viewBox="0 0 160 200" role="img" aria-label="Line drawing of a 5G antenna array sending beams to a phone, a car and a watch"><rect class="art" x="8" y="60" width="26" height="76" rx="3"/><g class="art-fill"><circle cx="16" cy="70" r="2.5"/><circle cx="26" cy="70" r="2.5"/><circle cx="16" cy="82" r="2.5"/><circle cx="26" cy="82" r="2.5"/><circle cx="16" cy="94" r="2.5"/><circle cx="26" cy="94" r="2.5"/><circle cx="16" cy="106" r="2.5"/><circle cx="26" cy="106" r="2.5"/><circle cx="16" cy="118" r="2.5"/><circle cx="26" cy="118" r="2.5"/></g><path class="art" d="M21 136v58"/><path class="art" d="M36 92L118 34M36 92L124 46"/><path class="art" d="M36 100L118 104M36 100L118 114"/><path class="art" d="M36 108L108 166M36 108L100 174"/><rect class="art" x="122" y="18" width="24" height="40" rx="5"/><path class="art" d="M120 110h34M124 110l6-10h18l6 10M124 110v8M150 110v8"/><circle class="art" cx="113" cy="174" r="12"/><path class="art" d="M109 160h8M109 188h8"/></svg>',
    6: '<svg viewBox="0 0 160 200" role="img" aria-label="Line drawing of a projected 6G scene with a satellite, sensing waves around a drone, and XR glasses"><rect class="art" x="100" y="14" width="24" height="16" rx="2"/><path class="art" d="M80 22h18M126 22h18"/><path class="art-dash" d="M112 32L60 118"/><rect class="art" x="40" y="118" width="20" height="26" rx="3"/><path class="art" d="M50 144v50"/><path class="art" d="M92 70h20M102 64v12"/><circle class="art" cx="92" cy="70" r="4"/><circle class="art" cx="112" cy="70" r="4"/><path class="art-dash" d="M84 92a22 22 0 0 1 36 0M76 100a34 34 0 0 1 52 0"/><path class="art-dash" d="M62 130L104 160"/><path class="art" d="M98 166h48a6 6 0 0 1 6 6v6a8 8 0 0 1-8 8h-10l-6-6h-12l-6 6h-10a8 8 0 0 1-8-8v-6a6 6 0 0 1 6-6z"/></svg>',
    7: '<svg viewBox="0 0 160 200" role="img" aria-label="Abstract dotted network around a question mark, showing that 7G is unknown"><path class="art-dot" d="M30 40L80 100L134 36M24 166L80 100L140 170M80 20V100M10 100H150"/><circle class="art" cx="30" cy="40" r="7"/><circle class="art" cx="134" cy="36" r="6"/><circle class="art" cx="24" cy="166" r="6"/><circle class="art" cx="140" cy="170" r="8"/><circle class="art" cx="80" cy="20" r="5"/><circle class="art" cx="80" cy="100" r="28"/><text class="art-text" x="80" y="113" text-anchor="middle">?</text></svg>'
  };

  var PROFILES = {
    1: { title: "Talking without wires", sub: "Analog cellular, 1979 to the early 2000s", pill: "Retired", pillCls: "retired",
      glance: [["1979", "First network, Tokyo"], ["Voice only", "Data rate"], ["800 to 900 MHz", "Main band"], ["About 35 cm", "Wavelength"]],
      how: "A 1G phone turned the caller's voice into a radio wave whose frequency rose and fell with the sound. This is frequency modulation (FM). The network gave each call a private pair of channels, one for each direction, and kept them busy until the caller hung up. The real step forward was the cell. Many small low-power stations covered a city instead of one tall transmitter, so the same frequencies could be used again a few cells away.",
      art: "A 1G handset could weigh close to a kilogram.",
      sheet: [["First networks", "NTT, Tokyo, 1979. NMT, Nordic countries, 1981. AMPS, Chicago, 1983." + refLinks([9, 10])], ["Signal", "Analog FM"], ["Multiple access", "FDMA, with separate uplink and downlink bands (FDD)"], ["Frequencies", "AMPS: 824 to 894 MHz. NMT: 450 MHz, later 900 MHz"], ["Channel width", "30 kHz in AMPS"], ["Data", "None. Voice only"], ["Standards", "AMPS, NMT, TACS, NTT system"]],
      plus: ["First phone calls from cars and streets", "Calls passed from cell to cell while moving (handover)", "Frequency reuse carried far more calls than older mobile radio"],
      minus: ["No encryption, so a radio scanner could pick up calls", "Cloned phones ran up bills on other people's accounts", "Noise and fading on the analog signal", "Heavy handsets with short talk time", "Each country's system worked only in that country"],
      uses: ["Car phones", "Business calls", "Emergency services"],
      india: "India did not run a public 1G network. Mobile service started there in 1995 on 2G." },
    2: { title: "Voice goes digital", sub: "GSM and CDMA, 1991 to now", pill: "Being switched off", pillCls: "retired",
      glance: [["1991", "First GSM network, Finland"], ["384 kbps", "Peak with EDGE"], ["900 and 1800 MHz", "Main bands"], ["About 33 cm and 17 cm", "Wavelength"]],
      how: "A 2G phone samples the voice, compresses it into bits and sends the bits by radio. GSM puts the bits on the carrier with GMSK, a smooth form of frequency shifting. Each 200 kHz carrier is cut into eight time slots of about 0.577 ms, and each phone transmits only in its own slot, so eight conversations share one carrier. Digital bits can be encrypted and checked for errors, and short text messages can travel in the gaps.",
      art: "Phones became small enough for a pocket.",
      sheet: [["First network", "GSM, Radiolinja, Finland, 1991" + refLinks([4])], ["Signal", "Digital. GMSK in GSM, 8-PSK in EDGE"], ["Multiple access", "TDMA with FDMA in GSM. CDMA in IS-95"], ["Frequencies", "900 and 1800 MHz. 850 and 1900 MHz in the Americas"], ["Data rates", "9.6 kbps (GSM), about 114 kbps (GPRS, called 2.5G), 384 kbps (EDGE, called 2.75G)" + refLinks([11])], ["Standards", "GSM, IS-95 (cdmaOne), D-AMPS, PDC"]],
      plus: ["Encrypted calls and the SIM card", "SMS text messages, from 1992", "More calls in the same spectrum", "Small, cheap phones with long battery life", "GSM roaming across most of the world"],
      minus: ["Very slow data", "The original A5/1 cipher was later broken", "Calls cut off suddenly at the edge of coverage", "Packet data shared time slots with voice calls"],
      uses: ["SMS", "Voice calls", "Prepaid plans", "Ringtones", "WAP pages"],
      india: "India's first mobile call was made on 31 July 1995 over a GSM network, from Kolkata to New Delhi." },
    3: { title: "Data becomes the point", sub: "UMTS and CDMA2000, 2001 to the early 2020s", pill: "Mostly switched off", pillCls: "retired",
      glance: [["2001", "First network, Japan"], ["42 Mbps", "Peak with HSPA+"], ["2.1 GHz", "Main band"], ["About 14 cm", "Wavelength"]],
      how: "3G spreads each user's data across a wide 5 MHz channel with a personal code running at 3.84 million chips per second. All users transmit at the same time on the same frequency, and the receiver uses each code to pull out one user. This is code division multiple access (CDMA). The ITU's IMT-2000 rules asked for 2 Mbps indoors and 384 kbps for walking users, enough for the phone to browse the web properly for the first time.",
      art: "Early 3G phones paired a web browser with a small keyboard.",
      sheet: [["First network", "NTT DoCoMo FOMA, Japan, October 2001"], ["ITU family", "IMT-2000"], ["Signal", "QPSK, later 16QAM and 64QAM with HSPA"], ["Multiple access", "W-CDMA with 5 MHz carriers, CDMA2000 with 1.25 MHz carriers"], ["Frequencies", "Mainly 1920 to 2170 MHz, also 850, 900 and 1900 MHz"], ["Data rates", "384 kbps to 2 Mbps (UMTS), 14.4 Mbps (HSDPA), 42 Mbps (HSPA+)" + refLinks([11])]],
      plus: ["Real web browsing and email on the phone", "Video calls with a front camera", "Smartphones and app stores grew on 3G", "One global standards group, 3GPP, from 1998"],
      minus: ["3G spectrum licences cost operators huge sums", "Short battery life on early 3G phones", "Not fast enough for smooth HD video", "Delays often above 100 ms"],
      uses: ["Mobile web", "Email", "GPS maps", "Video calls", "App downloads"],
      india: "India's first 3G service started in December 2008." },
    4: { title: "Everything over IP", sub: "LTE and LTE-Advanced, 2009 to now", pill: "In use worldwide", pillCls: "",
      glance: [["2009", "First networks, Stockholm and Oslo"], ["1 Gbps", "Peak with LTE-Advanced"], ["0.7 to 2.6 GHz", "Main bands"], ["About 17 cm at 1.8 GHz", "Wavelength"]],
      how: "LTE splits its channel into many narrow subcarriers 15 kHz apart, a method called OFDM. A 20 MHz channel holds 1,200 of them. Every millisecond a scheduler in the base station gives blocks of subcarriers to the users who can use them best. This is OFDMA. Phones send with a related method, SC-FDMA, because it saves battery. LTE also carries voice as data (VoLTE), so the old circuit-switched voice network was no longer needed.",
      art: "Touchscreen phones made video the main use of mobile data.",
      sheet: [["First network", "TeliaSonera, Stockholm and Oslo, December 2009"], ["ITU family", "IMT-Advanced, met by LTE-Advanced"], ["Signal", "QPSK to 64QAM, later 256QAM"], ["Multiple access", "OFDMA down, SC-FDMA up, with MIMO antennas"], ["Frequencies", "700 MHz to 2.6 GHz. India uses 850, 1800, 2100 and 2300 MHz"], ["Channel width", "Up to 20 MHz, up to 100 MHz with carrier aggregation"], ["Data rates", "100 Mbps and more (LTE), 1 Gbps and more (LTE-Advanced)"]],
      plus: ["HD video streaming", "Fast and cheap mobile data", "Delay of about 30 to 50 ms in typical networks", "One all-IP core for voice and data"],
      minus: ["Speed drops in crowds", "Delay too long for remote-controlled machines", "Not designed for huge numbers of sensors", "Heavy use drains batteries"],
      uses: ["Streaming", "Social media", "Ride hailing", "UPI payments", "Online games"],
      india: "Airtel started India's first 4G service in Kolkata in April 2012. Reliance Jio's 4G launch in September 2016 cut data prices sharply." },
    5: { title: "Beams, slices and machines", sub: "5G New Radio, 2019 to now", pill: "In use and growing", pillCls: "",
      glance: [["2019", "First networks, South Korea and USA"], ["20 Gbps", "IMT-2020 peak"], ["3.5 GHz and 26 to 28 GHz", "Main bands"], ["8.6 cm and about 1.1 cm", "Wavelength"]],
      how: "5G New Radio keeps OFDM but lets the subcarrier spacing change from 15 to 120 kHz to suit each band. Its base stations use massive MIMO, arrays of 64 or more antennas that steer a separate narrow beam to each phone. Users in different directions can then reuse the same frequency at the same moment. 5G was planned for three jobs: faster broadband (eMBB), very reliable low-delay links (URLLC) and huge numbers of small devices (mMTC).",
      art: "One antenna array, many beams.",
      sheet: [["First networks", "South Korea and USA, April 2019. First specifications in 3GPP Release 15 (2018)"], ["ITU family", "IMT-2020" + refLinks([2])], ["Peak data rate", "20 Gbps down, 10 Gbps up (requirement)"], ["User experienced rate", "100 Mbps (requirement)"], ["Latency", "1 ms for URLLC, 4 ms for eMBB, over the radio link"], ["Connection density", "1 million devices per km²"], ["Frequencies", "FR1: 410 MHz to 7.125 GHz. FR2: 24.25 to 71 GHz. India: 700 MHz, 3.3 GHz, 26 GHz"], ["Key technologies", "Massive MIMO, beamforming, network slicing, edge computing"]],
      plus: ["High capacity in stadiums and city centres", "Short delay for vehicles and machines", "Network slicing for factories and hospitals", "Wireless home broadband"],
      minus: ["Millimetre waves are blocked by walls, leaves and even hands", "Needs many small cells and fibre links", "Costly to build", "Many early networks lean on a 4G core (non-standalone)", "Patchy coverage outside cities"],
      uses: ["Home broadband", "4K streaming", "Cloud gaming", "Smart factories", "Connected cars"],
      india: "5G services were launched in India on 1 October 2022 at the India Mobile Congress in New Delhi." + refLinks([12]) },
    6: { title: "Sensing, AI and coverage everywhere", sub: "IMT-2030, expected around 2030", pill: "Target, not built yet", pillCls: "target",
      glance: [["About 2030", "Expected launch"], ["50 to 200 Gbps", "Peak target"], ["7 to 15 GHz, above 100 GHz", "Candidate bands"], ["2 to 4 cm, under 3 mm", "Wavelength"]],
      how: "No 6G network exists yet. The ITU set the goals in its IMT-2030 framework in November 2023, and 3GPP is studying the radio in Release 20 before it writes the first 6G specifications in Release 21. The idea that gets the most attention is integrated sensing and communication (ISAC). The base station would read the echoes of its own signals, like a radar, to detect drones, track movement or map a room while it sends data. Other candidates include AI inside the radio, much larger antenna arrays and direct links to satellites.",
      art: "Projected: satellites, sensing and XR glasses.",
      sheet: [["Framework", "ITU-R M.2160 (IMT-2030), November 2023" + refLinks([1])], ["Peak data rate target", "50, 100 or 200 Gbps" + refLinks([15])], ["User experienced target", "300 or 500 Mbps"], ["Latency target", "0.1 to 1 ms"], ["Connection density target", "1 million to 100 million devices per km²"], ["Mobility target", "500 to 1,000 km/h"], ["Positioning target", "1 to 10 cm"], ["Candidate spectrum", "About 7 to 15 GHz, and sub-terahertz above 100 GHz"], ["Standards status", "Release 20 studies now. Release 21 specifications planned for 2028 to 2029" + refLinks([5, 6])]],
      plus: ["Far more capacity per square kilometre", "Positioning to the centimetre", "Coverage at sea and in remote areas through satellites", "Less energy for each bit sent"],
      minus: ["Sub-terahertz waves fade fast in air and rain", "Very high-frequency hardware uses a lot of power", "Spectrum still to be agreed at WRC-27", "Privacy, if the network can sense people", "Operators are still paying for 5G"],
      uses: ["Holographic calls", "XR glasses", "Digital twins", "Drone tracking", "Robot teams"],
      plusTitle: "Expected strengths", minusTitle: "Open problems", usesTitle: "Proposed uses",
      india: "India released its Bharat 6G Vision in March 2023 and set up the Bharat 6G Alliance. In 2026 the Department of Telecommunications published a 6G spectrum roadmap." + refLinks([13, 14]) },
    7: { title: "Nothing is decided", sub: "Perhaps around 2040, if the ten-year pattern holds", pill: "Imagined, no standard", pillCls: "imagined",
      glance: [["Unknown", "Launch"], ["No figures", "Data rate"], ["Terahertz? Light?", "Bands (guess)"], ["Under 1 mm?", "Wavelength (guess)"]],
      how: "7G has no framework, no standards work and no test results. Everything said about it comes from vision papers. Some researchers expect 6G to keep evolving for a long time, the way 5G became 5G-Advanced, and argue that a 7G would only be needed if 6G cannot stretch far enough.",
      art: "Speculation: nobody knows what 7G will be.",
      sheet: [["Standards body", "None has started work"], ["Data rate", "No figures exist"], ["Frequencies", "Guess: terahertz and optical links"], ["Ideas in papers", "AI-run networks, land, sea, air and space coverage, quantum-safe security, battery-free devices" + refLinks([15, 16])]],
      plus: ["Wireless links as fast as fibre", "Networks that repair themselves", "Coverage of the whole planet"],
      minus: ["Terahertz and light links reach only a few metres", "Will there be demand that 6G cannot meet?", "Energy and cost of building yet another network"],
      uses: ["Brain-computer links", "Sending touch", "Planet-scale digital twins"],
      plusTitle: "Hoped for", minusTitle: "Open questions", usesTitle: "Imagined uses",
      india: "" }
  };

  var tabs = document.getElementById("genTabs"), panel = document.getElementById("genPanel");
  for (var t = 1; t <= 7; t++) {
    var b = document.createElement("button");
    b.className = "gen-tab" + (G[t].kind === "target" ? " is-target" : G[t].kind === "imagined" ? " is-imagined" : "");
    b.setAttribute("role", "tab"); b.id = "tab" + t; b.setAttribute("aria-controls", "genPanel"); b.dataset.g = t;
    b.style.setProperty("--hc", "var(--h" + t + ")");
    b.innerHTML = "<b>" + t + "G</b><small>" + (G[t].year ? (t >= 6 ? "~" : "") + G[t].year : "?") + "</small>";
    tabs.appendChild(b);
  }
  function showGen(g, focusTab) {
    var P = PROFILES[g], D = G[g];
    tabs.querySelectorAll(".gen-tab").forEach(function (b) {
      var on = Number(b.dataset.g) === g;
      b.setAttribute("aria-selected", on ? "true" : "false"); b.tabIndex = on ? 0 : -1;
      if (on && focusTab) b.focus();
    });
    panel.setAttribute("aria-labelledby", "tab" + g);
    panel.className = "gen-panel " + D.kind;
    panel.style.setProperty("--hc", "var(--h" + g + ")");
    var h = '<div class="panel-top"><span class="panel-gen">' + g + 'G</span><div class="panel-title"><h3>' + P.title + '</h3><p>' + P.sub + '</p><span class="pill ' + P.pillCls + '">' + P.pill + '</span></div></div>';
    h += '<div class="glance">' + P.glance.map(function (x) { return '<div><strong>' + x[0] + '</strong><span>' + x[1] + '</span></div>'; }).join("") + '</div>';
    h += '<div class="panel-mid"><div><h4>How the radio works</h4><p>' + P.how + '</p></div><figure class="panel-art" style="margin:0">' + ART[g] + '<figcaption>' + P.art + '</figcaption></figure></div>';
    h += '<p class="sheet-title">Technical sheet</p><dl class="sheet">' + P.sheet.map(function (r) { return '<div><dt>' + r[0] + '</dt><dd>' + r[1] + '</dd></div>'; }).join("") + '</dl>';
    h += '<div class="pc"><div><h4>' + (P.plusTitle || "Strengths") + '</h4><ul class="plus">' + P.plus.map(function (x) { return "<li>" + x + "</li>"; }).join("") + '</ul></div>';
    h += '<div><h4>' + (P.minusTitle || "Weaknesses") + '</h4><ul class="minus">' + P.minus.map(function (x) { return "<li>" + x + "</li>"; }).join("") + '</ul></div></div>';
    h += '<p class="uses-title">' + (P.usesTitle || "What people used it for") + '</p><ul class="uses">' + P.uses.map(function (x) { return "<li>" + x + "</li>"; }).join("") + '</ul>';
    if (P.india) h += '<p class="india-note"><b>India:</b> ' + P.india + '</p>';
    h += '<div class="panel-nav"><button type="button" data-go="' + (g - 1) + '"' + (g === 1 ? " disabled" : "") + '>Previous: ' + (g > 1 ? (g - 1) + "G" : "none") + '</button><button type="button" data-go="' + (g + 1) + '"' + (g === 7 ? " disabled" : "") + '>Next: ' + (g < 7 ? (g + 1) + "G" : "none") + '</button></div>';
    panel.innerHTML = h;
  }
  tabs.addEventListener("click", function (e) { var b = e.target.closest(".gen-tab"); if (b) showGen(Number(b.dataset.g)); });
  tabs.addEventListener("keydown", function (e) {
    var cur = Number(document.activeElement.dataset && document.activeElement.dataset.g);
    if (!cur) return;
    var next = null;
    if (e.key === "ArrowDown" || e.key === "ArrowRight") next = cur === 7 ? 1 : cur + 1;
    if (e.key === "ArrowUp" || e.key === "ArrowLeft") next = cur === 1 ? 7 : cur - 1;
    if (e.key === "Home") next = 1;
    if (e.key === "End") next = 7;
    if (next) { e.preventDefault(); showGen(next, true); }
  });
  panel.addEventListener("click", function (e) {
    var b = e.target.closest("[data-go]");
    if (b && !b.disabled) { showGen(Number(b.dataset.go)); document.getElementById("profiles").scrollIntoView({ behavior: reduce ? "auto" : "smooth" }); }
  });
  showGen(1);

  /* ---------- Latency game ---------- */
  var pad = document.getElementById("gamePad"), best = null, last = null, state = "idle", timer = null, t0 = 0;
  var LAT = [[2, 600, "about 600 ms"], [3, 150, "about 150 ms"], [4, 40, "about 40 ms"], [5, 15, "about 15 ms"], [6, 1, "1 ms (target)"]];
  function drawLat() {
    var rows = [];
    rows.push({ name: "You", cls: "you", v: last, label: last ? last + " ms" : "Play to see" });
    LAT.forEach(function (r) { rows.push({ name: r[0] + "G", g: r[0], cls: r[0] === 6 ? "target" : "", v: r[1], label: r[2] }); });
    var lo = Math.log10(0.5), hi = Math.log10(2000);
    var ol = document.getElementById("latBars");
    ol.innerHTML = rows.map(function (r) {
      var style = r.g ? ' style="--hc:var(--h' + r.g + ')"' : "";
      return '<li class="' + r.cls + '"' + style + '><span class="lat-name">' + r.name + '</span><span class="lat-track"><span class="lat-fill" data-w="' + (r.v ? Math.max(1, (Math.log10(r.v) - lo) / (hi - lo) * 100) : 0) + '"></span></span><span class="lat-val">' + r.label + '</span></li>';
    }).join("");
    requestAnimationFrame(function () { requestAnimationFrame(function () {
      ol.querySelectorAll(".lat-fill").forEach(function (f) { f.style.width = f.dataset.w + "%"; });
    }); });
  }
  function setPad(cls, text) { pad.className = "game-pad " + cls; pad.textContent = text; }
  function press() {
    if (state === "idle" || state === "done" || state === "early") {
      state = "waiting"; setPad("waiting", "Wait for the light...");
      timer = setTimeout(function () { state = "go"; t0 = performance.now(); setPad("go", "Click now!"); }, 1500 + Math.random() * 2500);
    } else if (state === "waiting") {
      clearTimeout(timer); state = "early"; setPad("", "Too soon. Click to try again.");
    } else if (state === "go") {
      last = Math.round(performance.now() - t0);
      if (best === null || last < best) best = last;
      state = "done"; setPad("done", last + " ms. Click to play again.");
      var times4 = Math.round(last / 40), times5 = Math.round(last / 15);
      document.getElementById("gameBest").textContent = "Best time: " + best + " ms. A typical 4G network answers about " + times4 + " times faster than your last try, and 5G about " + times5 + " times faster.";
      drawLat();
    }
  }
  pad.addEventListener("pointerdown", function (e) { if (e.pointerType !== "mouse" || e.button === 0) { e.preventDefault(); press(); } });
  pad.addEventListener("keydown", function (e) { if ((e.key === "Enter" || e.key === " ") && !e.repeat) { e.preventDefault(); press(); } });
  drawLat();

  /* ---------- Head to head ---------- */
  var selA = document.getElementById("vsA"), selB = document.getElementById("vsB");
  for (var o = 1; o <= 7; o++) {
    selA.add(new Option(o + "G", o)); selB.add(new Option(o + "G", o));
  }
  selA.value = "4"; selB.value = "5";
  function ratioText(a, b) {
    var r = a / b;
    return r >= 10 ? Math.round(r).toLocaleString("en-US") : r.toFixed(1).replace(/\.0$/, "");
  }
  function renderVs() {
    var a = Number(selA.value), b = Number(selB.value), A = G[a], B = G[b];
    function col(X, g) {
      return '<div class="vs-col ' + X.kind + '" style="--hc:var(--h' + g + ')"><h3>' + X.name + '</h3><dl>' +
        '<div><dt>Launched</dt><dd>' + X.launched + '</dd></div>' +
        '<div><dt>Signal</dt><dd>' + X.signal + '</dd></div>' +
        '<div><dt>Multiple access</dt><dd>' + X.access + '</dd></div>' +
        '<div><dt>Bands</dt><dd>' + X.bands + '</dd></div>' +
        '<div><dt>Wavelength</dt><dd>' + (g === 7 ? "Under 1 mm? (guess)" : fmtLen(C / X.rep) + " at " + fmtFreq(X.rep)) + '</dd></div>' +
        '<div><dt>Peak data rate</dt><dd>' + X.peakLabel + '</dd></div>' +
        '<div><dt>Latency</dt><dd>' + X.latLabel + '</dd></div>' +
        '<div><dt>New service</dt><dd>' + X.service + '</dd></div>' +
        '<div><dt>Status</dt><dd>' + X.status + '</dd></div></dl></div>';
    }
    document.getElementById("vsOut").innerHTML = col(A, a) + col(B, b);
    var facts = [];
    if (a === b) facts.push("You picked the same generation twice. Choose two different ones.");
    else {
      var newer = a > b ? A : B, older = a > b ? B : A;
      var note = (newer.kind === "target" || older.kind === "target") ? " The 6G figure is a target, not a measurement." : "";
      if (newer.kind === "imagined" || older.kind === "imagined") facts.push("7G has no agreed figures, so no fair numeric comparison is possible.");
      else {
        if (newer.peak && older.peak) facts.push(newer.name + "'s peak data rate is about " + ratioText(newer.peak, older.peak) + " times " + older.name + "'s." + note);
        else if (newer.peak && !older.peak) facts.push(older.name + " carried no data at all, while " + newer.name + " peaks at " + newer.peakLabel + ".");
        if (newer.lat && older.lat) facts.push(newer.name + "'s latency is about " + ratioText(older.lat, newer.lat) + " times shorter than " + older.name + "'s." + note);
        if (newer.year && older.year) facts.push(newer.name + " " + (newer.kind === "target" ? "is expected" : "arrived") + " about " + (newer.year - older.year) + " years after " + older.name + ".");
        var la = C / newer.rep, lb = C / older.rep;
        if (la < lb) facts.push("At their typical bands, " + newer.name + "'s waves are about " + ratioText(lb, la) + " times shorter than " + older.name + "'s.");
        else facts.push(newer.name + " mostly reused bands as low as " + older.name + "'s, so the wavelength did not shrink much.");
      }
    }
    document.getElementById("vsFacts").innerHTML = facts.map(function (f) { return "<li>" + f + "</li>"; }).join("");
  }
  selA.addEventListener("change", renderVs); selB.addEventListener("change", renderVs);
  renderVs();

  // Full table
  document.getElementById("tableBody").innerHTML = [1, 2, 3, 4, 5, 6, 7].map(function (g) {
    var X = G[g];
    return '<tr class="' + X.kind + '" style="--hc:var(--h' + g + ')"><th scope="row">' + X.name + '</th><td>' + X.launched + '</td><td>' + X.signal + '</td><td>' + X.access + '</td><td>' + X.bands + '</td><td>' + X.peakLabel + '</td><td>' + X.latLabel + '</td><td>' + X.service + '</td><td>' + X.status + '</td></tr>';
  }).join("");

  /* ---------- Flashcards ---------- */
  var CARDS = [
    ["How did 1G share the radio spectrum between calls?", "FDMA. Every call got its own pair of frequency channels for as long as it lasted."],
    ["How many users share one GSM carrier, and how?", "Eight. Each phone sends in its own time slot of about 0.577 ms (TDMA)."],
    ["What chip rate and carrier width does W-CDMA use?", "3.84 million chips per second on a 5 MHz carrier."],
    ["Why does LTE use narrow 15 kHz subcarriers?", "Each one carries slow symbols, so echoes from buildings do less damage. 1,200 of them fill a 20 MHz channel."],
    ["What are the three 5G usage scenarios?", "eMBB (faster broadband), URLLC (reliable, very low delay) and mMTC (huge numbers of devices)."],
    ["What is the wavelength of a 28 GHz signal?", "λ = c / f = 3×10⁸ / 28×10⁹, about 1.07 cm."],
    ["Why do higher bands give more speed?", "They have much more free bandwidth, and Shannon's law C = B log₂(1 + SNR) says capacity grows with bandwidth B."],
    ["Which ITU document defines the 6G framework?", "Recommendation ITU-R M.2160, IMT-2030, approved in November 2023."],
    ["What is ISAC?", "Integrated sensing and communication: a proposed 6G feature where the network uses its own signals like a radar while sending data."],
    ["Is there a 7G standard?", "No. No standards body has started work. 7G exists only as research ideas."]
  ];
  var deck = document.getElementById("deck"), seen = {};
  deck.innerHTML = CARDS.map(function (c, i) {
    return '<button class="card" type="button" aria-pressed="false" data-i="' + i + '"><span class="card-inner"><span class="card-face card-front"><p>' + c[0] + '</p><span class="card-hint">Card ' + (i + 1) + ' of ' + CARDS.length + '. Tap to see the answer</span></span><span class="card-face card-back" aria-hidden="true"><p>' + c[1] + '</p><span class="card-hint">Tap to turn back</span></span></span></button>';
  }).join("");
  deck.addEventListener("click", function (e) {
    var card = e.target.closest(".card"); if (!card) return;
    var flipped = card.classList.toggle("flipped");
    card.setAttribute("aria-pressed", flipped ? "true" : "false");
    card.querySelector(".card-back").setAttribute("aria-hidden", flipped ? "false" : "true");
    card.querySelector(".card-front").setAttribute("aria-hidden", flipped ? "true" : "false");
    seen[card.dataset.i] = true;
    document.getElementById("deckCount").textContent = "Cards turned: " + Object.keys(seen).length + " of " + CARDS.length;
  });

  /* ---------- Resize ---------- */
  var rt;
  window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(function () { bSize = sizeCanvas(benchCanvas); drawBench(); }, 120); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(drawBench);
})();
