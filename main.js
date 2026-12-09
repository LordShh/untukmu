(() => {
  const C = window.CONFIG, $ = (s) => document.querySelector(s);
  const pad = (n) => String(n).padStart(2, "0");
  const PIN = pad(C.birth.day) + pad(C.birth.month) + String(C.birth.year).slice(-2);
  const now = new Date();
  const age = now.getFullYear() - C.birth.year -
    ((now.getMonth() + 1 < C.birth.month || (now.getMonth() + 1 === C.birth.month && now.getDate() < C.birth.day)) ? 1 : 0);

  /* ---------- halaman ---------- */
  C.photos.forEach((p, i) => {
    const s = document.createElement("section");
    s.className = "page"; s.id = "p-photo" + i;
    s.innerHTML = `<div class="polaroid ${i % 2 ? "alt" : ""}"><div class="frame" data-ph="foto ${i + 1}">
      <img src="${p.file}" alt="" onerror="this.parentNode.classList.add('ph')"></div><span class="tag">${(p.tag || "{nick}, {age}").replace("{age}", age).replace("{nick}", C.nick)}</span></div>
      <p class="say">${p.caption}</p><button class="btn" data-next>lanjut</button>`;
    $("#pages").append(s);
  });
  Object.entries(C.gifs || {}).forEach(([id, src]) => {
    const s = $("#p-" + id); if (!s) return;
    const g = document.createElement("div"); g.className = "gif";
    g.innerHTML = `<img src="${src}" alt="" onerror="this.parentNode.remove()">`;
    s.prepend(g);
  });
  const order = ["lock", "welcome", "ready", "intro", ...C.photos.map((_, i) => "photo" + i), "about", "music", "letter"];
  let at = 0;
  const go = (id) => {
    document.querySelectorAll(".page.on").forEach((p) => p.classList.remove("on"));
    $("#p-" + id).classList.add("on");
    if (order.includes(id)) at = order.indexOf(id);
    document.body.classList.toggle("dark", id === "music");
    document.body.classList.toggle("royal", id === "letter");
    window.scrollTo(0, 0);
    if (id === "letter") typeLetter();
  };
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-next],[data-go]"); if (!b) return;
    go(b.dataset.go || order[at + 1]);
  });

  /* ---------- PIN ---------- */
  let typed = "";
  $("#clue").textContent = C.clue;
  $("#hello").textContent = `Hai, ${C.nick}!`;
  $("#age").textContent = age;
  $("#dots").innerHTML = "<i></i>".repeat(PIN.length);
  $("#keypad").innerHTML = [1, 2, 3, 4, 5, 6, 7, 8, 9, "", 0, "\u232B"]
    .map((k) => k === "" ? "<span></span>" : `<button class="key" data-k="${k}" aria-label="${k}">${k}</button>`).join("");
  const paint = () => document.querySelectorAll("#dots i").forEach((d, i) => d.classList.toggle("f", i < typed.length));
  const press = (k) => {
    if (!$("#p-lock").classList.contains("on")) return;
    if (k === "\u232B") typed = typed.slice(0, -1);
    else if (typed.length < PIN.length) typed += k;
    paint();
    if (typed.length === PIN.length) check();
  };
  const check = () => {
    if (typed === PIN) { $("#mbtn").hidden = false; go("welcome"); startBg(); return; }
    const d = $("#dots"); d.classList.add("shake");
    setTimeout(() => { d.classList.remove("shake"); typed = ""; paint(); }, 450);
  };
  $("#keypad").addEventListener("click", (e) => { const b = e.target.closest("[data-k]"); if (b) press(b.dataset.k); });
  document.addEventListener("keydown", (e) => {
    if (/^\d$/.test(e.key)) press(e.key); else if (e.key === "Backspace") press("\u232B");
  });

  /* ---------- musik ---------- */
  // bg = intro HBD (sound latar, TERPISAH dari 3 lagu, ga muncul di player).
  // au = player 3 lagu. Lagu diputar -> bg jeda. Lagu dijeda/ditutup -> bg lanjut dari posisi terakhir. bg habis = selesai, ga diulang.
  const au = new Audio(), bg = new Audio(C.introSong.file);
  bg.loop = false;
  let cur = 0, toastT, started = false, bgDone = false, held = false, last = "bg", syncT;
  const toast = (m) => { const t = $("#toast"); t.textContent = m; t.classList.add("on"); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("on"), 3200); };
  const ICON = { play: "M8 5v14l11-7z", pause: "M6 5h4v14H6zM14 5h4v14h-4z" };
  const ico = (d, s = 28) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}"><path fill="currentColor" d="${d}"/></svg>`;
  $("#prev").innerHTML = ico("M6 6h2v12H6zM9.5 12l8.5 6V6z"); $("#next").innerHTML = ico("M16 6h2v12h-2zM6 18l8.5-6L6 6z");
  const fmt = (t) => (isFinite(t) ? Math.floor(t / 60) + ":" + pad(Math.floor(t % 60)) : "0:00");
  const cover = $("#cover"); cover.src = C.cover;
  cover.onerror = () => $("#disc").classList.add("ph");
  $("#tracks").innerHTML = C.songs.map((s, i) => `<button class="track" data-t="${i}"><em>${i + 1}</em><div><b>${s.title}</b><small>${s.artist}</small></div></button>`).join("");
  const render = () => {
    const s = C.songs[cur], on = !au.paused;
    $("#np").textContent = s.title; $("#npa").textContent = s.artist;
    $("#play").innerHTML = ico(on ? ICON.pause : ICON.play, 30);
    $("#micon").setAttribute("d", (on || !bg.paused) ? ICON.pause : ICON.play);
    $("#disc").classList.toggle("spin", on);
    document.querySelectorAll(".track").forEach((t, i) => t.classList.toggle("on", i === cur));
    const y = $("#yt"); y.hidden = !s.link; y.href = s.link || "#";
  };
  // atur siapa yang boleh bunyi: lagu menang, bg lanjut kalau lagu diam
  const sync = () => {
    clearTimeout(syncT);
    syncT = setTimeout(() => {
      if (started && !bgDone) {
        if (!au.paused || held) bg.pause();
        else bg.play().catch(() => {});
      }
      render();
    }, 150);
  };
  const startBg = () => { started = true; held = false; last = "bg"; bg.play().then(render).catch(() => toast("File intro belum ada di assets/music/")); };
  const load = (i) => { cur = (i + C.songs.length) % C.songs.length; au.src = C.songs[cur].file; $("#seek").value = 0; render(); };
  const play = () => { held = false; last = "song"; return au.play().then(render).catch(() => { render(); toast("File lagu belum ada di assets/music/"); }); };
  const toggle = () => (au.paused ? play() : au.pause());
  const toggleAll = () => {          // tombol musik melayang: jeda / lanjut semuanya
    if (!au.paused || !bg.paused) { held = true; au.pause(); bg.pause(); render(); return; }
    held = false;
    if (last === "song" || bgDone) play(); else bg.play().then(render).catch(() => {});
  };
  bg.onplay = au.onplay = au.onpause = bg.onpause = sync;
  bg.onended = () => { bgDone = true; render(); };
  bg.onerror = () => toast("File intro belum ada di assets/music/");
  au.onended = () => { load(cur + 1); play(); };
  au.onerror = () => toast("File lagu belum ada di assets/music/");
  au.ontimeupdate = () => { if (au.duration) $("#seek").value = (au.currentTime / au.duration) * 100; $("#cur").textContent = fmt(au.currentTime); };
  au.onloadedmetadata = () => { $("#dur").textContent = fmt(au.duration); };
  $("#seek").oninput = (e) => { if (au.duration) au.currentTime = (e.target.value / 100) * au.duration; };
  $("#play").onclick = toggle; $("#mbtn").onclick = toggleAll;
  $("#prev").onclick = () => { load(cur - 1); play(); };
  $("#next").onclick = () => { load(cur + 1); play(); };
  $("#tracks").addEventListener("click", (e) => { const b = e.target.closest("[data-t]"); if (b) { load(+b.dataset.t); play(); } });
  load(0);

  /* ---------- surat ---------- */
  let typing = null;
  function typeLetter() {
    const box = $("#letter"); clearInterval(typing);
    box.textContent = ""; box.classList.add("typing"); $("#again").hidden = true;
    let i = 0; petals(true);
    const done = () => { clearInterval(typing); box.textContent = C.letter; box.classList.remove("typing"); $("#again").hidden = false; petals(false); };
    typing = setInterval(() => {
      box.textContent += C.letter[i++]; box.scrollTop = box.scrollHeight;
      if (i >= C.letter.length) done();
    }, 32);
    box.onclick = done;
  }
  $("#again").onclick = () => { au.pause(); bg.pause(); location.reload(); };

  /* ---------- kelopak ungu ---------- */
  const cv = $("#petals"), cx = cv.getContext("2d"); let ps = [], spawn = false, raf = 0;
  const size = () => { cv.width = innerWidth; cv.height = innerHeight; };
  size(); addEventListener("resize", size);
  const cols = ["#9b5cf6", "#d9c6ff", "#ff9fd6", "#ffe9a8", "#7c3aed"];
  function petals(on) { spawn = on; if (on && !raf) raf = requestAnimationFrame(tick); }
  function tick() {
    cx.clearRect(0, 0, cv.width, cv.height);
    if (spawn && ps.length < 60 && Math.random() < 0.35)
      ps.push({ x: Math.random() * cv.width, y: -20, r: 6 + Math.random() * 8, a: Math.random() * 6, v: 1 + Math.random() * 1.6, w: Math.random() * 2 - 1, c: cols[(Math.random() * cols.length) | 0] });
    ps = ps.filter((p) => p.y < cv.height + 30);
    ps.forEach((p) => {
      p.y += p.v; p.x += Math.sin(p.y / 40) * 0.8 + p.w * 0.3; p.a += 0.03;
      cx.save(); cx.translate(p.x, p.y); cx.rotate(p.a); cx.fillStyle = p.c;
      cx.beginPath(); cx.ellipse(0, 0, p.r * 0.55, p.r, 0, 0, 6.283); cx.fill(); cx.restore();
    });
    raf = (spawn || ps.length) ? requestAnimationFrame(tick) : 0;
  }

  go("lock");
})();
