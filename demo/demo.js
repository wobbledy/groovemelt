// Stands in for the server on the demo page. Everything lives in memory, so a reload puts it all back.
(() => {
  window.groovemeltDemo = true;
  const real = window.fetch.bind(window), DAY = 86400000, today = new Date();
  const iso = (ago) => { const d = new Date(today - ago * DAY); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
  let data, songs, plays, playlists, tags, nextId = 1000, nextMix = 0;

  const ready = real("data.json").then((r) => r.json()).then((loaded) => {
    data = loaded;
    tags = data.tags.map((t) => ({ ...t }));
    plays = data.plays.map(([ago, song]) => ({ day: iso(ago), song }));
    playlists = data.playlists;
    songs = new Map(data.songs.map((s) => [s.id, { album: "", thumb: null, yt_liked: 0, note: "", genre_is_mine: 0, ...s, favorite: Number(s.favorite) }]));
    recount();
  });
  function recount() {
    for (const s of songs.values()) Object.assign(s, { plays: 0, last_played: null, first_played: null });
    for (const p of plays) {
      const s = songs.get(p.song), at = `${p.day}T18:00:00Z`;
      if (!s) continue;
      s.plays++;
      if (!s.last_played || at > s.last_played) s.last_played = at;
      if (!s.first_played || at < s.first_played) s.first_played = at;
    }
  }

  // ---------- finding songs ----------
  const SORT = {
    plays: (a, b) => b.plays - a.plays, recent: (a, b) => (b.last_played || "").localeCompare(a.last_played || ""), forgotten: (a, b) => (a.last_played || "").localeCompare(b.last_played || ""),
    added: (a, b) => b.id - a.id, rating: (a, b) => b.rating - a.rating || b.plays - a.plays, title: (a, b) => a.title.localeCompare(b.title), artist: (a, b) => a.artist.localeCompare(b.artist),
    shuffle: (a, b) => (a.id * 7919) % 101 - (b.id * 7919) % 101,
  };
  function find(r = {}, sort = "plays") {
    const words = (r.q || "").toLowerCase().split(/\s+/).filter(Boolean), old = r.not_played_days && `${iso(r.not_played_days)}T00:00:00Z`;
    let found = [...songs.values()].filter((s) =>
      words.every((w) => `${s.title} ${s.artist}`.toLowerCase().includes(w)) && (!r.tags?.length || r.tags.some((t) => s.tags.includes(Number(t)))) && (!r.untagged || !s.tags.length)
      && (!r.genres?.length || r.genres.includes(s.genre || "(none)")) && (!r.min_rating || s.rating >= r.min_rating) && (!r.unrated || !s.rating) && (!r.favorite || s.favorite)
      && (!r.liked || s.yt_liked) && (!r.min_plays || s.plays >= r.min_plays) && (!old || !s.last_played || s.last_played < old) && (!r.artist_key || s.artist === r.artist_key));
    if (r.played_from && r.played_to) {
      const counts = count(r.played_from, r.played_to);
      found = found.filter((s) => counts.has(s.id)).map((s) => ({ ...s, period_plays: counts.get(s.id) }));
      if (sort === "plays") return found.sort((a, b) => b.period_plays - a.period_plays);
    }
    return found.sort(SORT[sort] || SORT.plays);
  }
  const count = (from, to) => plays.reduce((m, p) => (p.day >= from && p.day <= to && songs.has(p.song) ? m.set(p.song, (m.get(p.song) || 0) + 1) : m), new Map());
  const inList = (p) => p.kind === "smart" ? find(p.rules, p.rules.sort || "shuffle").slice(0, p.rules.limit || 100) : p.songs.map((id) => songs.get(id)).filter(Boolean);
  const card = (p) => { const s = inList(p); return { id: p.id, name: p.name, kind: p.kind, songs: s.length, seconds: s.reduce((n, x) => n + (x.duration || 0), 0), covers: s.slice(0, 4).map((x) => ({ thumb: x.thumb, video_id: x.video_id })) }; };
  const genres = () => Object.entries(Object.groupBy ? Object.groupBy(songs.values(), (s) => s.genre) : [...songs.values()].reduce((g, s) => ((g[s.genre] ||= []).push(s), g), {})).map(([name, list]) => ({ name, songs: list.length })).sort((a, b) => b.songs - a.songs);

  // ---------- discovery ----------
  const FINDS = [["T0RvPYRRRbE", "Sleepyhead", "Passion Pit", "Alternative", 170, "Kids"], ["LcNXG-6SqWA", "Cola", "CamelPhat, Elderbrook", "Electronic", 229, "Innerbloom"], ["jMxd04d2Yk8", "Amber", "311", "Rock", 213, "Closer to the Sun"],
    ["X572Mp_r46E", "Rest of My Life", "SOJA", "Reggae", 347, "World on Fire"], ["7xzU9Qqdqww", "Pursuit Of Happiness (feat. MGMT)", "Kid Cudi", "Hip hop", 284, "Kids"]];
  let discovering = false;
  function findMore() {
    const found = FINDS.splice(0);
    for (const [video_id, title, artist, genre, duration, because] of found) { const id = nextId++; songs.set(id, { id, video_id, title, artist, genre, duration, because, rating: 0, favorite: 0, tags: [], album: "", thumb: null, yt_liked: 0, note: "", genre_is_mine: 0, plays: 0, last_played: null, first_played: null }); }
    return { added: found.length };
  }
  function discovery() {
    const all = [...songs.values()].filter((s) => s.because), left = all.filter((s) => !s.rating && !s.favorite);
    return { on: discovering, songs: left, kept: all.filter((s) => s.rating >= 3 || s.favorite).length, looking: false, a_day: 10, holding: false };
  }

  function home() {
    const [latest, ...recent] = find({}, "recent"), crates = [{ key: "recent", name: "Played recently", songs: recent.slice(0, 12) }], month = count(iso(60), iso(0));
    crates.push({ key: "repeat", name: "On repeat", songs: find().sort((a, b) => (month.get(b.id) || 0) - (month.get(a.id) || 0)).slice(0, 12) });
    crates.push({ key: "loved", name: "Your favorites", songs: find({ min_rating: 4 }, "shuffle").slice(0, 12) });
    for (const g of genres()) if (g.songs >= 5) crates.push({ key: g.name, name: g.name, songs: find({ genres: [g.name] }, "shuffle") });
    return { latest, crates: crates.filter((c) => c.songs.length > 2) };
  }
  function stats(from = "0001-01-01", to = "9999-12-31") {
    const counts = count(from, to), total = (list) => list.reduce((n, s) => n + s.period_plays, 0), all = [...counts].map(([id, n]) => ({ ...songs.get(id), period_plays: n })).sort((a, b) => b.period_plays - a.period_plays);
    const group = (key) => { const g = new Map(); for (const s of all) g.set(s[key], [...(g.get(s[key]) || []), s]); return [...g].map(([name, list]) => ({ name, list, plays: total(list) })).sort((a, b) => b.plays - a.plays); };
    const length = Math.round((new Date(to) - new Date(from)) / DAY) + 1, back = (n) => new Date(new Date(from) - n * DAY).toISOString().slice(0, 10), first = plays.reduce((m, p) => (p.day < m ? p.day : m), "9999");
    const rated = (list) => { const r = list.filter((s) => s.rating); return r.length ? Math.round(r.reduce((n, s) => n + s.rating, 0) / r.length * 10) / 10 : null; };
    return {
      totals: { plays: total(all), songs: all.length, artists: group("artist").length, new_songs: all.filter((s) => s.first_played.slice(0, 10) >= from && s.first_played.slice(0, 10) <= to).length },
      previous: from > "0001-01-01" && back(length) >= first ? [...count(back(length), back(1)).values()].reduce((a, b) => a + b, 0) : null,
      artists: group("artist").slice(0, 10).map(({ name, list, plays: n }) => ({ artist_key: name, name, fallback: name, plays: n, songs: list.length, rating: rated(list), thumb: null, video_id: list[0].video_id })),
      songs: all.slice(0, 20), genres: group("genre").map(({ name, plays: n }) => ({ name, plays: n })),
    };
  }
  const QUEUES = { most_played: ["plays"], recent: ["recent"], liked: ["plays"], likely: ["plays"] };
  const listening = () => ({ songs: songs.size, studied: songs.size, heard: songs.size, read: songs.size, on: true, can_hear: true, problem: null });

  function edit(ids, change) {
    for (const s of ids.map((id) => songs.get(id)).filter(Boolean)) {
      if ("rating" in change) s.rating = change.rating;
      if ("favorite" in change) s.favorite = Number(change.favorite);
      if ("genre" in change) s.genre = change.genre;
      if ("skipped" in change) s.skipped = change.skipped;
      s.tags = [...new Set([...s.tags, ...(change.add_tags || [])])].filter((t) => !(change.remove_tags || []).includes(t));
    }
    return { changed: ids.length, song: ids.length === 1 ? songs.get(ids[0]) : null };
  }
  const gone = new Map();
  const no = () => { throw new Error("This part is switched off in the demo. Install Groovemelt to use it with your own music."); };

  // [method and path, what it answers]
  const ROUTES = [
    [/^GET session$/, () => ({ has_password: true, signed_in: true, same_computer: false })],
    [/^GET overview$/, () => ({ songs: songs.size, rated: find({ min_rating: 1 }).length, favorites: find({ favorite: 1 }).length, tags: tags.map((t) => ({ ...t, songs: find({ tags: [t.id] }).length })), genres: genres(),
      years: [...new Set(plays.map((p) => p.day.slice(0, 4)))].sort().reverse(), discovery: discovering, devices: [], youtube: { connected: false, last_sync: null, auto: true } })],
    [/^GET home$/, home],
    [/^POST songs\/search$/, (m, b) => { const all = find(b, b.sort); return { total: all.length, songs: all.slice(b.offset || 0, (b.offset || 0) + (b.limit || 100)) }; }],
    [/^PATCH songs$/, (m, b) => edit(b.ids, b.change)],
    [/^POST songs\/delete$/, (m, b) => { for (const id of b.ids) if (songs.has(id)) { gone.set(id, songs.get(id)); songs.delete(id); } return { deleted: b.ids }; }],
    [/^GET songs\/(\d+)\/feel$/, (m) => data.feel[m[1]] || {}],
    [/^PUT songs\/(\d+)\/details$/, (m, b) => { const s = songs.get(Number(m[1])); Object.assign(s, { title: b.title, artist: b.artist }); return { song: s, merged: false }; }],
    [/^POST artists\/genre$/, (m, b) => { const who = songs.get(b.song_id).artist, ids = find({ artist_key: who }).map((s) => s.id); edit(ids, { genre: b.genre }); return { changed: ids.length }; }],
    [/^GET deleted$/, () => ({ songs: [...gone.values()].map((s) => ({ id: s.id, title: s.title, artist: s.artist, deleted_at: today.toISOString() })), playlists: [] })],
    [/^POST deleted\/restore$/, (m, b) => { for (const id of b.songs || []) if (gone.has(id)) { songs.set(id, gone.get(id)); gone.delete(id); } return { ok: true }; }],
    [/^GET queue$/, (m, b, q) => { const left = find({ unrated: 1 }, (QUEUES[q.get("mode")] || ["plays"])[0]).filter((s) => !s.skipped); return { songs: left.slice(0, 12), left: left.length, rated: songs.size - left.length }; }],
    [/^GET playlists$/, () => playlists.map(card)],
    [/^GET playlists\/(\d+)$/, (m) => { const p = playlists.find((x) => x.id === Number(m[1])); if (!p) throw new Error("That playlist is gone."); return { ...p, songs: inList(p), sent: {} }; }],
    [/^POST playlists$/, (m, b) => { const from = playlists.find((p) => p.id === b.copy_of), p = { id: nextId++, name: b.name, kind: b.rules ? "smart" : "manual", rules: b.rules || {}, songs: b.songs || (from ? inList(from).map((s) => s.id) : []) }; playlists.push(p); return { id: p.id }; }],
    [/^PATCH playlists\/(\d+)$/, (m, b) => {
      const p = playlists.find((x) => x.id === Number(m[1])), fresh = (b.add || []).filter((id) => !p.songs.includes(id));
      if (b.name) p.name = b.name;
      if (b.rules) p.rules = b.rules;
      if (b.songs) p.songs = b.songs;
      p.songs = [...p.songs, ...fresh].filter((id) => !(b.remove || []).includes(id));
      return { added: fresh.length };
    }],
    [/^DELETE playlists\/(\d+)$/, (m) => { playlists = playlists.filter((p) => p.id !== Number(m[1])); return { ok: true }; }],
    [/^POST tags$/, (m, b) => { tags.push({ id: nextId++, name: b.name }); return { id: nextId - 1 }; }],
    [/^PATCH tags\/(\d+)$/, (m, b) => { tags.find((t) => t.id === Number(m[1])).name = b.name; return { ok: true }; }],
    [/^DELETE tags\/(\d+)$/, (m) => { tags = tags.filter((t) => t.id !== Number(m[1])); for (const s of songs.values()) s.tags = s.tags.filter((t) => t !== Number(m[1])); return { ok: true }; }],
    [/^GET discovery$/, discovery],
    [/^PATCH discovery$/, (m, b) => { discovering = b.on; return { ok: true }; }],
    [/^POST discovery\/find$/, findMore],
    [/^POST mix$/, (m, b) => {
      const list = (data.mixes[b.song_id] || Object.keys(data.feel).slice(0, 12).map((id) => ({ id: Number(id), score: 0.5, parts: { artists: 0.3, genre: 0.5, sound: 0.6, subject: null, together: 0, radio: 0 }, why: ["Sounds alike"] }))).filter((i) => songs.has(i.id)), turn = nextMix++ % 3; // a new mix starts from a different pick
      return { seed: songs.get(b.song_id), items: [...list.slice(turn), ...list.slice(0, turn)].map((i) => ({ ...i, new: false, song: songs.get(i.id) })), radio: false, listening: listening(), weights: data.weights };
    }],
    [/^POST mix\/save$/, (m, b) => { const p = { id: nextId++, name: b.name, kind: "manual", rules: {}, songs: b.songs.map((s) => s.id) }; playlists.push(p); return { id: p.id }; }],
    [/^POST plays$/, (m, b) => { const s = [...songs.values()].find((x) => x.video_id === b.video_id); if (s) { plays.push({ day: iso(0), song: s.id }); recount(); } return { song: s || null }; }],
    [/^GET alternates$/, () => ({ videos: [] })],
    [/^GET stats\/timeline$/, () => ({ days: [...plays.reduce((m, p) => m.set(p.day, (m.get(p.day) || 0) + 1), new Map())].sort(([a], [b]) => a.localeCompare(b)), today: iso(0) })],
    [/^GET stats$/, (m, b, q) => stats(q.get("start") || undefined, q.get("end") || undefined)],
    [/^(GET|PATCH) listening$/, listening],
    [/^GET job$/, () => ({ running: false, error: null, result: null })],
  ];
  window.fetch = async (url, options = {}) => {
    const path = String(url);
    if (!path.startsWith("api/")) return real(url, options);
    await ready;
    const [name, query] = path.slice(4).split("?"), key = `${options.method || "GET"} ${name}`;
    let body = null;
    try { body = JSON.parse(options.body); } catch { /* nothing sent */ }
    try {
      for (const [pattern, answer] of ROUTES) { const m = pattern.exec(key); if (m) return Response.json(structuredClone(answer(m, body, new URLSearchParams(query)) ?? {})); }
      no();
    } catch (error) { return Response.json({ error: error.message }, { status: 400 }); }
  };
  addEventListener("DOMContentLoaded", () => document.body.insertAdjacentHTML("beforeend",
    '<a id="demo-note" href="https://github.com/wobbledy/groovemelt" target="_blank" rel="noopener">Get the real app</a>'));
})();
