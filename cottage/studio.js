// Shared bits for the Training Cottage pages: local storage, today's context, the confirmed-only activity log,
// per-pattern levels, the exercise ladders, and the voice queue. Plain script (no build step).
(function () {
  const S = {};
  S.store = { get(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
  S.today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };

  // ---------- today's context (studioContext) ----------
  // { date, place, space: tiny|small|room, floor, privacy, gear: [...], camera, energy: low|ok|good, body: normal|gentle, minutes }
  S.getContext = () => S.store.get("studioContext", null);
  S.contextIsToday = (c) => !!c && c.date === S.today();
  S.saveContext = (c) => S.store.set("studioContext", { ...c, date: S.today() });
  S.GEAR = { chair: "椅子", wall: "墙", desk: "稳的桌子", backpack: "能装书的背包", doorframe: "结实的门框", band: "弹力带" };
  S.contextLine = (c) => {
    if (!c) return "还没填今天的情况";
    const P = { home: "在家", office: "在办公室", outdoor: "在外面", other: "别处" }, SP = { tiny: "只能原地站", small: "能蹲、能退一步", room: "能伸开手脚" };
    return [P[c.place], SP[c.space], c.floor ? "能做地板动作" : "不做地板动作", (c.gear || []).map((g) => S.GEAR[g]).join("、") || "身边没东西", c.body === "gentle" ? "身体想轻一点" : { low: "有点累", ok: "精力还行", good: "状态不错" }[c.energy], c.minutes ? `${c.minutes} 分钟` : ""].filter(Boolean).join(" · ");
  };

  // ---------- confirmed-only log ----------
  S.log = () => S.store.get("studioLog", []);
  S.appendLog = (entry) => { const l = S.log().filter((x) => x.id !== entry.id); l.push(entry); S.store.set("studioLog", l); };
  // map any activity's move names to the six patterns
  const MOVE2P = { squat: "squat", sit: "squat", sitstand: "squat", wallpush: "push", deskpush: "push", hinge: "hinge", single: "single", push: "push", pull: "pull", core: "core", balance: null, calf: null, squeeze: null };
  S.weekSets = () => {
    const since = Date.now() - 7 * 864e5, out = { squat: 0, hinge: 0, single: 0, push: 0, pull: 0, core: 0 };
    S.log().forEach((e) => { if (new Date(e.at).getTime() < since) return; (e.moves || []).forEach((m) => { if (m.activityOnly) return; const p = m.pattern || MOVE2P[m.move]; if (p && out[p] != null) out[p] += m.sets || 1; }); });
    return out;
  };

  // ---------- stick-figure sketches (placeholders until Nova's art) ----------
  S.fig = (P, extra = "") => {
    const line = (a, b) => `<line x1="${P[a][0]}" y1="${P[a][1]}" x2="${P[b][0]}" y2="${P[b][1]}"/>`;
    return `<svg viewBox="0 0 120 160" width="104" height="139"><g stroke="#3b2f22" stroke-width="5" stroke-linecap="round" fill="none">${extra}${line("sh", "hip")}${line("hip", "kn")}${line("kn", "ft")}${P.kn2 ? line("hip", "kn2") + line("kn2", "ft2") : ""}${P.el ? line("sh", "el") + line("el", "hd") : line("sh", "hd")}</g><circle cx="${P.h[0]}" cy="${P.h[1]}" r="9" fill="#3b2f22"/><line x1="0" y1="152" x2="120" y2="152" stroke="#b9a68a" stroke-width="3"/></svg>`;
  };
  const F = S.fig, WALL = `<line x1="104" y1="10" x2="104" y2="152" stroke="#b9a68a" stroke-width="6"/>`, CHAIR = `<path d="M18 104 H52 M22 104 V150 M48 104 V150 M18 104 V62" stroke="#b9a68a" stroke-width="5"/>`,
    DESK = `<path d="M84 88 H120 M92 88 V150 M116 88 V150" stroke="#b9a68a" stroke-width="5"/>`, BAG = (x, y) => `<rect x="${x - 8}" y="${y - 8}" width="16" height="18" rx="4" fill="#c98b4f" stroke="none"/>`,
    DOOR = `<path d="M100 10 V152" stroke="#b9a68a" stroke-width="8"/>`, STAND = { h: [60, 22], sh: [60, 40], hip: [60, 86], kn: [56, 118], ft: [54, 150], kn2: [64, 118], ft2: [66, 150], hd: [60, 82] };

  // ---------- exercise ladders: easiest first. needs = gear, space = minimum space, floor = needs floor ----------
  // unit "reps" (tempo [down, up] seconds) or "sec" (hold). start = default level index for a beginner.
  S.PATTERNS = {
    squat: { name: "蹲", parts: "大腿前侧、臀部", start: 1, ladder: [
      { id: "sitstand", name: "坐站", needs: ["chair"], space: "small", unit: "reps", tempo: [2, 1], words: ["慢慢坐下", "站起来"], how: "坐在椅子前半部分，身体前倾站起来，再慢慢坐回去，屁股碰到椅子就起。", a: F({ h: [48, 44], sh: [50, 60], hip: [38, 100], kn: [68, 102], ft: [68, 150], hd: [86, 70] }, CHAIR), b: F({ h: [62, 22], sh: [62, 40], hip: [62, 86], kn: [64, 118], ft: [66, 150], hd: [62, 82] }, CHAIR) },
      { id: "squat", name: "徒手深蹲", needs: [], space: "small", unit: "reps", tempo: [2, 1], words: ["慢慢蹲下", "站起来"], how: "脚比肩稍宽，屁股往后坐，膝盖朝脚尖方向，脚掌踩实。蹲到舒服的深度就起。", a: F(STAND), b: F({ h: [52, 54], sh: [56, 70], hip: [36, 104], kn: [68, 114], ft: [62, 150], hd: [96, 76] }) },
      { id: "slowsquat", name: "慢下深蹲", needs: [], space: "small", unit: "reps", tempo: [3, 1], words: ["慢慢慢慢蹲", "站起来"], how: "和深蹲一样，但下去用 3 秒，越慢越练。", a: F(STAND), b: F({ h: [52, 54], sh: [56, 70], hip: [36, 104], kn: [68, 114], ft: [62, 150], hd: [96, 76] }) },
      { id: "bpsquat", name: "抱背包深蹲", needs: ["backpack"], space: "small", unit: "reps", tempo: [2, 1], words: ["抱紧，慢慢蹲", "站起来"], how: "把背包抱在胸前，其余和深蹲一样。先放几本书就好。", a: F({ ...STAND, el: [74, 58], hd: [62, 60] }, BAG(70, 60)), b: F({ h: [52, 54], sh: [56, 70], hip: [36, 104], kn: [68, 114], ft: [62, 150], el: [72, 84], hd: [64, 80] }, BAG(70, 82)) } ] },
    hinge: { name: "髋铰链", parts: "臀部、大腿后侧、腰背", start: 1, ladder: [
      { id: "hipwall", name: "扶墙臀部后推", needs: ["wall"], space: "tiny", unit: "reps", tempo: [2, 1], words: ["屁股往后推", "站直"], how: "背对墙站，脚跟离墙一脚长。膝盖微弯，屁股往后推去碰墙，背保持平，再站直。", a: F(STAND, WALL.replace("104", "8").replace("104", "8")), b: F({ h: [84, 52], sh: [72, 60], hip: [30, 84], kn: [36, 118], ft: [40, 150], hd: [80, 96] }, WALL.replace("104", "8").replace("104", "8")) },
      { id: "goodmorning", name: "早安式体前屈", needs: [], space: "tiny", unit: "reps", tempo: [2, 1], words: ["屁股往后，身体前倾", "站直"], how: "双手抱胸，膝盖微弯。屁股往后推，上身前倾到快和地面平行，背一直是平的，再站直。", a: F({ ...STAND, el: [70, 48], hd: [60, 50] }), b: F({ h: [92, 58], sh: [78, 62], hip: [36, 84], kn: [40, 118], ft: [42, 150], el: [80, 74], hd: [86, 66] }) },
      { id: "bpgoodmorning", name: "抱背包早安式", needs: ["backpack"], space: "tiny", unit: "reps", tempo: [2, 1], words: ["抱紧，往后推", "站直"], how: "背包抱在胸前，其余和早安式一样。背一定要平。", a: F({ ...STAND, el: [74, 58], hd: [62, 60] }, BAG(70, 60)), b: F({ h: [92, 58], sh: [78, 62], hip: [36, 84], kn: [40, 118], ft: [42, 150], el: [80, 76], hd: [86, 70] }, BAG(84, 74)) },
      { id: "glutebridge", name: "臀桥", needs: [], space: "room", floor: true, unit: "reps", tempo: [1, 2], words: ["抬起来，夹臀", "慢慢放下"], how: "躺下，膝盖弯，脚踩地。臀部往上抬到身体从肩到膝一条线，夹一下，再慢慢放下。", a: F({ h: [14, 140], sh: [30, 142], hip: [70, 142], kn: [92, 118], ft: [104, 150], hd: [40, 148] }), b: F({ h: [14, 140], sh: [30, 142], hip: [66, 116], kn: [92, 104], ft: [104, 150], hd: [40, 148] }) } ] },
    single: { name: "单腿", parts: "臀侧、大腿、稳定", start: 1, ladder: [
      { id: "kneehold", name: "扶椅单腿提膝", needs: ["chair"], space: "tiny", unit: "sec", hold: 20, sides: true, words: ["抬起一条腿，站稳"], how: "一只手扶椅背，抬起一侧膝盖站稳。晃也没关系。两边各一次。", a: F(STAND, CHAIR.replace(/18/g, "88").replace(/22/g, "92").replace(/48/g, "118").replace(/52/g, "120")), b: F({ ...STAND, kn2: [80, 104], ft2: [74, 128], hd: [92, 84] }) },
      { id: "revlungeassist", name: "扶椅后撤步", needs: ["chair"], space: "small", unit: "reps", tempo: [2, 1], sides: true, words: ["一条腿往后退，慢慢蹲", "回来"], how: "一只手扶椅背。一条腿往后退一大步，两膝都弯，再收回来。做完一边换另一边。", a: F(STAND), b: F({ h: [58, 40], sh: [58, 58], hip: [58, 100], kn: [80, 112], ft: [82, 150], kn2: [44, 134], ft2: [24, 150], hd: [88, 84] }) },
      { id: "revlunge", name: "后撤步", needs: [], space: "small", unit: "reps", tempo: [2, 1], sides: true, words: ["往后退，蹲", "回来"], how: "不扶东西，一条腿往后退一大步，两膝都弯，再收回来。站不稳就回到扶椅版。", a: F(STAND), b: F({ h: [58, 40], sh: [58, 58], hip: [58, 100], kn: [80, 112], ft: [82, 150], kn2: [44, 134], ft2: [24, 150], hd: [58, 98] }) },
      { id: "splitsquat", name: "分腿蹲", needs: [], space: "small", unit: "reps", tempo: [2, 1], sides: true, words: ["慢慢蹲下", "起来"], how: "前后分腿站好，脚不动，身体直上直下地蹲和起。做完一边换另一边。", a: F({ h: [58, 22], sh: [58, 40], hip: [58, 86], kn: [76, 118], ft: [80, 150], kn2: [44, 118], ft2: [28, 150], hd: [58, 82] }), b: F({ h: [58, 40], sh: [58, 58], hip: [58, 100], kn: [80, 112], ft: [82, 150], kn2: [44, 134], ft2: [24, 150], hd: [58, 98] }) } ] },
    push: { name: "推", parts: "胸、肩膀前侧、手臂后侧", start: 1, ladder: [
      { id: "wallpushnear", name: "扶墙推（站近）", needs: ["wall"], space: "tiny", unit: "reps", tempo: [2, 1], words: ["靠近墙", "推回来"], how: "离墙半臂远，手按在肩膀高度，弯手肘靠近墙，再推回来。", a: F({ h: [88, 30], sh: [86, 46], hip: [76, 96], kn: [72, 124], ft: [68, 150], hd: [104, 50] }, WALL), b: F({ h: [94, 34], sh: [92, 50], hip: [78, 96], kn: [72, 124], ft: [68, 150], el: [96, 70], hd: [104, 50] }, WALL) },
      { id: "wallpush", name: "扶墙推", needs: ["wall"], space: "tiny", unit: "reps", tempo: [2, 1], words: ["靠近墙", "推回来"], how: "离墙一臂远，身体一条直线，弯手肘让胸口靠近墙，再推回来。", a: F({ h: [84, 36], sh: [78, 50], hip: [60, 96], kn: [50, 124], ft: [40, 150], hd: [104, 52] }, WALL), b: F({ h: [94, 38], sh: [88, 54], hip: [66, 96], kn: [53, 124], ft: [40, 150], el: [92, 76], hd: [104, 52] }, WALL) },
      { id: "deskpush", name: "扶桌推", needs: ["desk"], space: "small", unit: "reps", tempo: [2, 1], words: ["靠近桌子", "推回来"], how: "双手扶稳桌沿，脚往后退，身体一条直线，胸口靠近桌子再推回来。桌子会滑就换扶墙。", a: F({ h: [64, 40], sh: [70, 54], hip: [52, 98], kn: [44, 126], ft: [36, 150], hd: [92, 86] }, DESK), b: F({ h: [78, 54], sh: [82, 66], hip: [58, 100], kn: [46, 126], ft: [36, 150], el: [84, 92], hd: [92, 86] }, DESK) },
      { id: "kneepushup", name: "跪姿俯卧撑", needs: [], space: "room", floor: true, unit: "reps", tempo: [2, 1], words: ["慢慢下", "推起来"], how: "跪在垫子上，手撑地比肩稍宽，从膝到头一条直线，胸口往下再推起来。", a: F({ h: [96, 96], sh: [86, 104], hip: [50, 122], kn: [30, 146], ft: [10, 146], hd: [88, 148] }), b: F({ h: [98, 120], sh: [86, 126], hip: [50, 134], kn: [30, 146], ft: [10, 146], el: [100, 138], hd: [88, 148] }) } ] },
    pull: { name: "拉", parts: "背、后肩、手臂前侧", start: 2, ladder: [
      { id: "squeeze", name: "夹背开胸", needs: [], space: "tiny", unit: "reps", tempo: [2, 1.5], activityOnly: true, words: ["手肘往后，夹背", "放松"], how: "双手抬到胸前，手肘往后拉，肩胛骨往中间夹一下再放松。这是活动，还不算真正的拉力训练。", a: F({ ...STAND, el: [86, 48], hd: [70, 40] }), b: F({ ...STAND, el: [40, 50], hd: [52, 42] }) },
      { id: "doorrow", name: "门框划船", needs: ["doorframe"], space: "tiny", unit: "reps", tempo: [2, 1], words: ["慢慢往后仰", "拉回来"], how: "双手抓稳结实的门框，脚靠近门框，身体往后仰，再用背把自己拉回来。脚离门框越近越简单。", a: F({ h: [80, 26], sh: [78, 42], hip: [72, 88], kn: [76, 120], ft: [80, 150], hd: [100, 44] }, DOOR), b: F({ h: [50, 34], sh: [54, 50], hip: [62, 92], kn: [72, 122], ft: [80, 150], hd: [100, 50] }, DOOR) },
      { id: "bprowone", name: "单手背包划船", needs: ["backpack", "chair"], space: "small", unit: "reps", tempo: [2, 1], sides: true, words: ["手肘往后拉", "慢慢放下"], how: "一只手撑在椅子上，上身前倾，背平。另一只手提背包，手肘贴着身体往后拉，再慢慢放下。做完一边换另一边。", a: F({ h: [94, 60], sh: [82, 64], hip: [40, 84], kn: [40, 118], ft: [40, 150], hd: [70, 104] }, CHAIR.replace(/18/g, "96").replace(/22/g, "98").replace(/48/g, "116").replace(/52/g, "118") + BAG(70, 110)), b: F({ h: [94, 60], sh: [82, 64], hip: [40, 84], kn: [40, 118], ft: [40, 150], el: [64, 72], hd: [70, 86] }, BAG(70, 90)) },
      { id: "bprowtwo", name: "俯身背包划船", needs: ["backpack"], space: "small", unit: "reps", tempo: [2, 1], words: ["拉到肚子", "慢慢放下"], how: "双手抓背包，屁股往后推、上身前倾，背平。把背包拉向肚子，再慢慢放下。", a: F({ h: [92, 58], sh: [78, 62], hip: [36, 84], kn: [40, 118], ft: [42, 150], hd: [76, 106] }, BAG(76, 112)), b: F({ h: [92, 58], sh: [78, 62], hip: [36, 84], kn: [40, 118], ft: [42, 150], el: [64, 74], hd: [72, 86] }, BAG(72, 90)) } ] },
    core: { name: "核心", parts: "腹部、躯干稳定", start: 1, ladder: [
      { id: "crossknee", name: "站姿交叉抬膝", needs: [], space: "tiny", unit: "reps", tempo: [1.5, 1.5], words: ["手肘碰对侧膝盖", "回来"], how: "站直，抬起一侧膝盖，用对侧手肘去碰它，左右交替。慢一点，肚子收紧。", a: F({ ...STAND, el: [76, 30], hd: [64, 22] }), b: F({ h: [60, 26], sh: [60, 44], hip: [60, 88], kn: [56, 118], ft: [54, 150], kn2: [74, 74], ft2: [70, 104], el: [70, 64], hd: [66, 74] }) },
      { id: "deskplank", name: "扶桌平板支撑", needs: ["desk"], space: "small", unit: "sec", hold: 20, words: ["收紧肚子，撑住"], how: "双手扶稳桌沿，脚往后退，身体从头到脚一条直线，肚子收紧，正常呼吸。", a: F({ h: [64, 40], sh: [70, 54], hip: [52, 98], kn: [44, 126], ft: [36, 150], hd: [92, 86] }, DESK), b: F({ h: [64, 40], sh: [70, 54], hip: [52, 98], kn: [44, 126], ft: [36, 150], hd: [92, 86] }, DESK) },
      { id: "wallplank", name: "扶墙平板支撑", needs: ["wall"], space: "tiny", unit: "sec", hold: 20, words: ["收紧肚子，撑住"], how: "前臂靠在墙上，脚往后退，身体一条直线，肚子收紧，正常呼吸。", a: F({ h: [88, 30], sh: [84, 46], hip: [64, 96], kn: [54, 124], ft: [44, 150], el: [100, 64], hd: [104, 44] }, WALL), b: F({ h: [88, 30], sh: [84, 46], hip: [64, 96], kn: [54, 124], ft: [44, 150], el: [100, 64], hd: [104, 44] }, WALL) },
      { id: "suitcase", name: "单手提背包站立", needs: ["backpack"], space: "tiny", unit: "sec", hold: 25, sides: true, words: ["站直，别被背包拉歪"], how: "一只手提背包站直，身体不要往背包那边歪。两边各一次。", a: F({ ...STAND, hd: [70, 96] }, BAG(70, 102)), b: F({ ...STAND, hd: [70, 96] }, BAG(70, 102)) },
      { id: "plank", name: "跪姿平板支撑", needs: [], space: "room", floor: true, unit: "sec", hold: 20, words: ["收紧肚子，撑住"], how: "前臂和膝盖撑地，从膝到头一条直线，肚子收紧，正常呼吸。", a: F({ h: [100, 112], sh: [88, 120], hip: [52, 128], kn: [30, 146], ft: [10, 146], el: [90, 146], hd: [104, 146] }), b: F({ h: [100, 112], sh: [88, 120], hip: [52, 128], kn: [30, 146], ft: [10, 146], el: [90, 146], hd: [104, 146] }) } ] },
  };
  const SPACE = { tiny: 0, small: 1, room: 2 };
  S.canDo = (v, ctx) => {
    if (!ctx) return !v.floor && (v.needs || []).length === 0;
    if (v.floor && !ctx.floor) return false;
    if (SPACE[v.space || "tiny"] > SPACE[ctx.space || "small"]) return false;
    return (v.needs || []).every((g) => (ctx.gear || []).includes(g));
  };
  // levels: { [pattern]: { lvl, reps, hold, easy: n, hard: n } }
  S.levels = () => S.store.get("cottageLevels", {});
  S.levelOf = (p) => { const L = S.levels()[p]; return L || { lvl: S.PATTERNS[p].start, reps: 8, hold: 20, easy: 0, hard: 0 }; };
  S.saveLevel = (p, v) => { const L = S.levels(); L[p] = v; S.store.set("cottageLevels", L); };
  // pick the version closest to her level that she can do today; prefer easier when the exact one isn't possible
  S.pickVersion = (p, ctx, wantLvl) => {
    const lad = S.PATTERNS[p].ladder; wantLvl = Math.max(0, Math.min(lad.length - 1, wantLvl));
    // only ever go easier (or skip): missing gear must never push her up to a harder version
    for (let down = wantLvl; down >= 0; down--) if (S.canDo(lad[down], ctx)) return { v: lad[down], idx: down };
    return null;
  };

  // ---------- voice queue: one line at a time; beats cut; each line has its own token and watchdog ----------
  let muted = false, zhVoice = null, vq = [], cur = null, vtok = 0;
  function loadVoices() { try { const vs = speechSynthesis.getVoices(); zhVoice = vs.find((v) => /zh[-_]CN/i.test(v.lang)) || vs.find((v) => /^zh/i.test(v.lang)) || null; } catch {} }
  try { speechSynthesis.onvoiceschanged = loadVoices; loadVoices(); } catch {}
  S.stopVoice = () => { vq = []; if (cur) { clearTimeout(cur.timer); cur = null; } try { speechSynthesis.cancel(); } catch {} };
  S.voiceIdle = () => !cur && !vq.length;
  function playLine(text) {
    const tok = ++vtok; cur = { tok, timer: null };
    const next = () => { const n = vq.shift(); if (n) playLine(n); };
    const done = () => { if (!cur || cur.tok !== tok) return; clearTimeout(cur.timer); cur = null; next(); };
    cur.timer = setTimeout(() => { if (!cur || cur.tok !== tok) return; cur = null; try { speechSynthesis.cancel(); } catch {} next(); }, 3000 + text.length * 400);
    if (!("speechSynthesis" in window)) return done();
    try { const u = new SpeechSynthesisUtterance(text); u.lang = "zh-CN"; if (zhVoice) u.voice = zhVoice; u.onend = done; u.onerror = done; speechSynthesis.speak(u); } catch { done(); }
  }
  S.say = (text, beat) => { if (muted || !text) return; if (beat) { S.stopVoice(); return playLine(text); } if (cur || vq.length) vq.push(text); else playLine(text); };
  S.setMuted = (m) => { muted = m; if (m) S.stopVoice(); };
  S.isMuted = () => muted;
  window.Studio = S;
})();

// Small version tag in the corner of every cottage page, so it's easy to tell whether the newest version loaded
(function () {
  const VERSION = "v12.10a";
  const tag = () => { if (document.getElementById("studioVersion")) return; const d = document.createElement("div"); d.id = "studioVersion"; d.textContent = VERSION;
    d.style.cssText = "position:fixed;left:6px;bottom:calc(env(safe-area-inset-bottom,0px) + 4px);font-size:11px;opacity:.45;z-index:9;pointer-events:none;color:#fff8ec;font-family:system-ui,sans-serif"; document.body.appendChild(d); };
  if (document.body) tag(); else document.addEventListener("DOMContentLoaded", tag);
  window.Studio && (window.Studio.VERSION = VERSION);
})();

// ---------- blocks + 今日组合 (chain) ----------
// Every block is a short, replayable page. A chain is a list of block ids played one after another.
(function () {
  const S = window.Studio; if (!S) return;
  const me = document.currentScript && document.currentScript.src;
  const ROOT = me ? new URL(".", me).href : new URL("./", location.href).href; // the cottage/ folder
  S.ROOT = ROOT;
  S.BLOCKS = [
    { id: "warm", name: "热身", href: "gentle/?m=warm", min: 2, kind: "warm", what: "踏步、绕肩、轻蹲" },
    { id: "boxing", name: "克里拳馆", href: "boxing/", min: 3, kind: "cardio", what: "跟节奏出拳" },
    { id: "dance", name: "克里跳操房", href: "dance/", min: 3, kind: "cardio", what: "原地踏步 + 跟节拍拍手、出拳、开合" },
    { id: "videos", name: "跟练视频", href: "videos/", min: 4, kind: "cardio", what: "挑一首博主的短跟练操" },
    { id: "squat", name: "吊木板（深蹲）", href: "play/", min: 3, kind: "strength", pattern: "squat", what: "慢蹲出金木板" },
    { id: "push", name: "敲钉子（扶墙推）", href: "play-push/", min: 3, kind: "strength", pattern: "push", needs: ["wall"], what: "慢靠近出金钉子" },
    { id: "cool", name: "放松", href: "gentle/?m=cool", min: 2, kind: "cool", what: "转体、拉伸、慢呼吸" },
  ];
  S.block = (id) => S.BLOCKS.find((b) => b.id === id);
  S.blockUrl = (b) => new URL(b.href, ROOT).href;
  S.chain = {
    get: () => S.store.get("studioChain", null),
    start(list) { const c = { list, i: 0, startedAt: Date.now(), date: S.today() }; S.store.set("studioChain", c); location.href = S.blockUrl(S.block(list[0])); },
    // the chain counts for this page only if it is today's chain and its current block is this one
    activeFor(id) { const c = S.chain.get(); return c && c.date === S.today() && c.list[c.i] === id && !c.done ? c : null; },
    stop() { const c = S.chain.get(); if (c) { c.done = true; S.store.set("studioChain", c); } },
    // call when a block finishes; draws a "next" box into the given element (or does nothing outside a chain)
    renderNext(el, id) {
      const c = S.chain.activeFor(id); if (!c || !el) return false;
      const last = c.i >= c.list.length - 1, nb = last ? null : S.block(c.list[c.i + 1]);
      const box = document.createElement("div");
      box.style.cssText = "text-align:left;background:#fffdf3;border:2px solid #c89c68;border-radius:16px;padding:10px 14px;margin:10px auto;font-size:15px;line-height:1.7;max-width:420px;width:100%;color:#60371f";
      box.innerHTML = `<b>今日组合 · 第 ${c.i + 1}/${c.list.length} 块完成</b><br>${last ? "全部做完了！" : `下一块：${nb.name}（约 ${nb.min} 分钟）<br><span style="opacity:.8;font-size:13px"><span data-n>8</span> 秒后自动开始</span>`}`;
      const mk = (t, ghost, fn) => { const b = document.createElement("button"); b.textContent = t; b.style.cssText = `display:block;width:100%;margin-top:8px;border-radius:999px;padding:11px;font-size:16px;font-family:inherit;${ghost ? "background:linear-gradient(#fff8e5,#f6ddb0);color:#60371f;border:2px solid #bb7b26" : "background:linear-gradient(#ffe887,#ffc43d);color:#60371f;border:2px solid #c78a1d;font-weight:800"}`; b.onclick = fn; box.appendChild(b); return b; };
      let timer = null;
      const go = () => { clearInterval(timer); c.i++; S.store.set("studioChain", c); location.href = S.blockUrl(nb); };
      const done = () => { clearInterval(timer); c.i++; c.done = true; S.store.set("studioChain", c); location.href = new URL("today/?done=1", ROOT).href; };
      if (last) mk("看今日总结", false, done);
      else {
        mk(`开始：${nb.name}`, false, go);
        mk("歇一会儿再开始", true, () => { clearInterval(timer); const n = box.querySelector("[data-n]"); if (n) n.parentElement.textContent = "歇好了点上面的按钮"; });
        mk("跳过下一块", true, () => { clearInterval(timer); c.i += 2; if (c.i >= c.list.length) { c.done = true; S.store.set("studioChain", c); location.href = new URL("today/?done=1", ROOT).href; } else { S.store.set("studioChain", c); location.href = S.blockUrl(S.block(c.list[c.i])); } });
        mk("今天就到这里", true, done);
        let n = 8; timer = setInterval(() => { n--; const e = box.querySelector("[data-n]"); if (e) e.textContent = n; if (n <= 0) go(); }, 1000);
      }
      el.appendChild(box); return true;
    },
  };
})();

// ---------- honest cardio: the game's clock is only an upper bound; she says how much she actually moved ----------
(function () {
  const S = window.Studio; if (!S) return;
  S.confirmCardio = (el, maxMin, done) => {
    maxMin = Math.max(0, Math.round(maxMin * 10) / 10);
    const box = document.createElement("div");
    box.style.cssText = "text-align:left;background:#fffdf3;border:2px solid #c89c68;border-radius:16px;padding:10px 14px;margin:10px auto;font-size:15px;line-height:1.6;max-width:420px;width:100%;color:#60371f";
    box.innerHTML = `<b>刚才实际跟着动了多少？</b><br><span style="font-size:13px;opacity:.8">游戏计了约 ${maxMin} 分钟，这是最多能记的。只记你确认的。</span>`;
    const btn = (t, ghost) => { const b = document.createElement("button"); b.textContent = t; b.style.cssText = `display:block;width:100%;margin-top:8px;border-radius:999px;padding:11px;font-size:16px;font-family:inherit;${ghost ? "background:linear-gradient(#fff8e5,#f6ddb0);color:#60371f;border:2px solid #bb7b26" : "background:linear-gradient(#ffe887,#ffc43d);color:#60371f;border:2px solid #c78a1d;font-weight:800"}`; box.appendChild(b); return b; };
    const finish = (m) => { box.innerHTML = m > 0 ? `<b>记下了：有氧约 ${m} 分钟</b>` : "<b>好，这次不算有氧。</b>"; done(m); };
    btn(`全程都跟着动了（约 ${maxMin} 分钟）`).onclick = () => finish(maxMin);
    btn("跟了一部分", true).onclick = () => {
      let v = Math.max(.5, Math.round(maxMin / 2 * 2) / 2);
      box.innerHTML = '<b>大概跟了几分钟？</b><div style="display:flex;align-items:center;justify-content:center;gap:16px;margin:8px 0"><button data-k="-">−</button><b data-v style="font-size:30px;color:#b06a1a;min-width:70px;text-align:center"></b><button data-k="+">＋</button></div>';
      box.querySelectorAll("[data-k]").forEach((b) => { b.style.cssText = "width:46px;height:46px;border-radius:50%;border:2px solid #c89c68;background:#fff8e5;color:#60371f;font-size:22px"; });
      const show = () => (box.querySelector("[data-v]").textContent = v + " 分");
      box.querySelector('[data-k="-"]').onclick = () => { v = Math.max(.5, v - .5); show(); };
      box.querySelector('[data-k="+"]').onclick = () => { v = Math.min(maxMin, v + .5); show(); };
      show(); btn("就这么多").onclick = () => finish(v);
    };
    btn("没怎么跟（不算有氧）", true).onclick = () => finish(0);
    el.appendChild(box);
  };
})();

// ---------- the training-room catalog: one list for the room's cards (and for Nova's island, if it wants to read it) ----------
// tags: cardio / leg / upper / core / balance / short / follow / course.  art: an image in cottage/img (or a placeholder tile).
(function () {
  const S = window.Studio; if (!S) return;
  S.CATALOG = [
    { id: "boxing", name: "克里拳馆", href: "boxing/", goal: "有氧 · 肩臂 · 核心转体", time: "一局约 2 分半", tags: ["cardio", "upper", "short"], emoji: "🥊", color: "#ff8a5c", gear: "不跳；镜头正面可选，不开就跟口令打。", steps: ["卡片落进框里那一下出拳", "节奏五档自己调，中途能暂停", "连击越高，场子越热闹"] },
    { id: "dance", name: "克里跳操房", href: "dance/", goal: "有氧 · 全身", time: "一首约 2 / 4 分钟", tags: ["cardio", "upper", "short"], emoji: "💃", color: "#b48cff", gear: "原地踏步不跳；镜头只拍上半身，可不开。", steps: ["克里小人示范，左蓝右橙", "暖身操：热身强度", "燃脂拳击操：会喘"] },
    { id: "videos", name: "跟练视频", href: "videos/", goal: "有氧 · 跟着博主练", time: "一首几分钟", tags: ["cardio", "follow", "short"], emoji: "📺", color: "#ff6f91", gear: "跟不上就原地踏步，量力而行。", steps: ["刘畊宏的暖身、肩颈、踢腿、慢节奏操", "也能加你自己找的视频", "跟完说实际跟了多少"] },
    { id: "squat", name: "吊木板", href: "play/", goal: "下肢 · 深蹲", time: "约 3 分钟", tags: ["leg"], emoji: "🪵", color: "#d79a5a", gear: "最好开镜头；身后可放椅子保护。", steps: ["蹲下钩子下去，站起来吊上墙", "慢慢蹲出金木板", "起太猛木板会歪"] },
    { id: "push", name: "敲钉子", href: "play-push/", goal: "上肢推 · 扶墙推", time: "约 3 分钟", tags: ["upper"], needs: ["wall"], emoji: "🔨", color: "#9aa7b8", gear: "需要一面空墙；跟着声音做。", steps: ["每推回来一次敲一颗钉子", "听到「慢动作」数 4 下靠近墙", "金钉子在等你"] },
    { id: "warm", name: "热身", href: "gentle/?m=warm", goal: "热身 · 关节活动", time: "约 2 分钟", tags: ["short"], emoji: "🌤️", color: "#ffc24a", gear: "原地就行。", steps: ["踏步、绕肩、髋部画圈", "轻轻半蹲", "身体暖起来再开练"] },
    { id: "cool", name: "放松", href: "gentle/?m=cool", goal: "放松 · 拉伸", time: "约 2 分钟", tags: ["short"], art: "rest", emoji: "🌙", color: "#7fc7d9", gear: "站着就能做。", steps: ["慢慢走，心跳降下来", "肩背、大腿前侧拉一拉", "呼气长一点"] },
    { id: "full", name: "全身基础课", href: "full-body/", goal: "力量 · 六类动作都练到", time: "5 / 10 / 20 分钟", tags: ["course", "leg", "upper", "core"], art: "full", emoji: "🏋️", color: "#6fbf73", gear: "按今天的情况自动换动作版本。", steps: ["蹲、髋铰链、单腿、推、拉、核心", "两两交替，一个练一个歇", "轻松了才加量"] },
    { id: "a", name: "小岛晨间配送", href: "../morning-delivery/", goal: "下肢 · 上肢推力", time: "8–12 分钟", tags: ["course", "leg", "upper"], needs: ["wall"], art: "delivery", emoji: "📦", color: "#e0a050", gear: "需要一面稳固的墙；坐站版另需稳固椅子。", steps: ["动作教学与热身", "深蹲或坐站、扶墙推", "按实际完成量确认"] },
    { id: "office", name: "办公室急件", href: "../office-quick/", goal: "短时身体活动", time: "2–3 分钟", tags: ["course", "short"], needs: ["chair", "desk"], art: "office", emoji: "✉️", color: "#7aa6d8", gear: "不用镜头；需要稳固椅子和桌子。", steps: ["看动作说明", "坐站、扶桌推、提踵、夹背", "按实际完成报数"] },
    { id: "forge", name: "金牌制造局", soon: true, goal: "下肢 · 推 · 动作质量", time: "—", tags: ["leg", "upper"], emoji: "🏅", color: "#e3b341", steps: ["吊木板和敲钉子合成一个工坊", "动作越稳成品越精"] },
    { id: "row", name: "划船赛", soon: true, goal: "上肢拉 · 背部", time: "—", tags: ["upper"], emoji: "🚣", color: "#4fb3bf", steps: ["配弹力带，跟着节奏划"] },
    { id: "wobble", name: "摇摇研究所", soon: true, goal: "平衡 · 身体控制", time: "—", tags: ["balance"], art: "balance", emoji: "⚖️", color: "#a08bd6", steps: ["单腿站，托盘别晃"] },
    { id: "corecore", name: "站着练腹（跳操房新曲）", soon: true, goal: "核心", time: "—", tags: ["core", "cardio"], art: "core", emoji: "🔥", color: "#f07a5a", steps: ["对侧膝盖碰手肘，不用趴地上"] },
  ];
  S.FILTERS = [["all", "全部"], ["cardio", "有氧"], ["leg", "下肢"], ["upper", "上肢"], ["core", "核心"], ["balance", "平衡"], ["short", "短"], ["follow", "跟练"], ["course", "整节课"]];
})();
