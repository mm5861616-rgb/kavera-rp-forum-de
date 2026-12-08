/* KAVERA Forum – lokaler API-Ersatz für GitHub Pages.
   Antwortet auf alle /api/...-Anfragen des Frontends und speichert alles im
   Browser (localStorage). Kein Server, keine Datenbank, keine Build-Schritte. */
(function () {
  'use strict';

  const STORE_KEY = 'kavera_forum_v1';
  const DAY = 86400000;

  /* ---------------- Speicher ---------------- */

  function storage() {
    try {
      const probe = '__kavera_probe__';
      window.localStorage.setItem(probe, '1');
      window.localStorage.removeItem(probe);
      return window.localStorage;
    } catch (err) {
      const map = new Map();
      return {
        getItem: key => (map.has(key) ? map.get(key) : null),
        setItem: (key, value) => map.set(key, String(value)),
        removeItem: key => map.delete(key)
      };
    }
  }

  const store = storage();
  let state = null;

  function save() {
    store.setItem(STORE_KEY, JSON.stringify(state));
  }

  function now() {
    return new Date().toISOString();
  }

  /* ---------------- Startdaten ---------------- */

  const ROLES = [
    { name: 'Projektinhaber', colors: ['#ff1f8e', '#ff8cc8', '#ffffff'], angle: 100, owner: true },
    { name: 'Administrator', colors: ['#ff3b5c', '#ffa14a', '#ffd166'], angle: 100, owner: false },
    { name: 'Teammitglied', colors: ['#4da3ff', '#7c5cff', '#c084fc'], angle: 100, owner: false },
    { name: 'Mitglied', colors: ['#9aa4b2', '#cbd5e1', '#9aa4b2'], angle: 100, owner: false }
  ];

  const CATEGORIES = [
    { id: 'news', section: 'KAVERA Roleplay', name: 'Ankündigungen', desc: 'Offizielle News und Updates der Serverleitung.', icon: 'megaphone', tint: 'red' },
    { id: 'rules', section: 'KAVERA Roleplay', name: 'Regelwerk', desc: 'Regeln und Richtlinien für Server und Forum.', icon: 'book', tint: 'gold' },
    { id: 'support', section: 'KAVERA Roleplay', name: 'Support', desc: 'Fragen, Hilfe und technische Probleme.', icon: 'lifebuoy', tint: 'blue' },
    { id: 'suggestions', section: 'KAVERA Roleplay', name: 'Vorschläge & Feedback', desc: 'Ideen und Verbesserungsvorschläge für den Server.', icon: 'lightbulb', tint: 'violet' },
    { id: 'complaints', section: 'Server #1 | DE', name: 'Beschwerden', desc: 'Meldungen über Regelverstöße und Entbannungsanträge.', icon: 'gavel', tint: 'red' },
    { id: 'applications', section: 'Server #1 | DE', name: 'Bewerbungen', desc: 'Bewerbungen als Teammitglied, Leader oder Fraktionsmitglied.', icon: 'file', tint: 'green' },
    { id: 'factions', section: 'Server #1 | DE', name: 'Fraktionen', desc: 'News und Dienstpläne der Fraktionen.', icon: 'shield', tint: 'blue' },
    { id: 'market', section: 'Server #1 | DE', name: 'Marktplatz', desc: 'Fahrzeuge, Immobilien und Dienstleistungen.', icon: 'store', tint: 'orange' },
    { id: 'rp', section: 'Community', name: 'Roleplay-Biografien', desc: 'Charaktervorstellungen und Biografien.', icon: 'users', tint: 'pink' },
    { id: 'media', section: 'Community', name: 'Screenshots & Medien', desc: 'Bilder und Videos aus dem Serveralltag.', icon: 'image', tint: 'violet' },
    { id: 'offtopic', section: 'Community', name: 'Off-Topic', desc: 'Themen abseits des Roleplays.', icon: 'coffee', tint: 'grey' }
  ];

  const SEED_THREADS = [
    {
      category: 'news',
      user: 'KAVERA Team',
      title: 'Willkommen im KAVERA Roleplay Forum',
      prefix: 'Info',
      pinned: true,
      content:
        'Willkommen in der Community von **KAVERA Roleplay**.\n\nHier findest du Ankündigungen, das Regelwerk, Support und die Bewerbungsbereiche.\n\n- Registriere dich oben rechts über **Anmelden**.\n- Lies zuerst das Regelwerk.\n- Bei Problemen nutze den Bereich **Support**.'
    },
    {
      category: 'rules',
      user: 'KAVERA Team',
      title: 'Regelwerk – die wichtigsten Punkte',
      prefix: 'Regeln',
      pinned: true,
      content:
        'Die wichtigsten Grundregeln in Kurzform:\n\n- Kein RDM und kein VDM.\n- Kein Power-RP und kein Metagaming.\n- Fahre realistisch und halte dich an die Verkehrsregeln.\n- Behandle jeden respektvoll, auch im OOC.\n\nDie vollständige Version wird hier laufend ergänzt.'
    },
    {
      category: 'support',
      user: 'KAVERA Team',
      title: 'Support – so bekommst du schnell Hilfe',
      prefix: 'Info',
      pinned: false,
      content:
        'Beschreibe dein Problem so genau wie möglich:\n\n- Was hast du gemacht?\n- Was ist passiert?\n- Welche Fehlermeldung erscheint?\n\nBilder oder Clips helfen zusätzlich.'
    }
  ];

  function seedState() {
    const created = now();
    const data = {
      v: 1,
      nextUserId: 1,
      nextRoleId: 1,
      nextThreadId: 1,
      nextPostId: 1,
      sessionUserId: null,
      roles: [],
      users: [],
      categories: [],
      threads: [],
      posts: [],
      likes: []
    };

    ROLES.forEach((role, index) => {
      data.roles.push({
        id: data.nextRoleId++,
        name: role.name,
        name_lower: role.name.toLowerCase(),
        colors: role.colors,
        angle: role.angle,
        is_owner: role.owner,
        sort_order: index + 1
      });
    });

    const ownerRole = data.roles[0];
    const team = {
      id: data.nextUserId++,
      username: 'KAVERA Team',
      username_lower: 'kavera team',
      password_hash: 'seed$' + Math.random().toString(16).slice(2),
      email: null,
      role_id: ownerRole.id,
      created_at: created
    };
    data.users.push(team);

    CATEGORIES.forEach((category, index) => {
      data.categories.push({
        id: category.id,
        section: category.section,
        name: category.name,
        description: category.desc,
        icon: category.icon,
        tint: category.tint,
        sort_order: index + 1
      });
    });

    SEED_THREADS.forEach(seed => {
      const threadId = data.nextThreadId++;
      data.threads.push({
        id: threadId,
        category_id: seed.category,
        user_id: team.id,
        title: seed.title,
        prefix: seed.prefix,
        pinned: !!seed.pinned,
        locked: false,
        views: 0,
        created_at: created
      });
      data.posts.push({
        id: data.nextPostId++,
        thread_id: threadId,
        user_id: team.id,
        content: seed.content,
        created_at: created
      });
    });

    return data;
  }

  function load() {
    if (state) return state;
    const raw = store.getItem(STORE_KEY);
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.v === 1 && Array.isArray(parsed.categories) && parsed.categories.length) {
          state = parsed;
          return state;
        }
      } catch (err) {
        /* defekter Speicherstand – neu aufbauen */
      }
    }
    state = seedState();
    save();
    return state;
  }

  /* ---------------- Helfer ---------------- */

  function fail(status, message) {
    const error = new Error(message);
    error.status = status;
    throw error;
  }

  function escapeRegExp(text) {
    return String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  async function digest(text) {
    const subtle = window.crypto && window.crypto.subtle;
    if (subtle && typeof TextEncoder !== 'undefined') {
      const buffer = await subtle.digest('SHA-256', new TextEncoder().encode(text));
      return Array.from(new Uint8Array(buffer))
        .map(byte => byte.toString(16).padStart(2, '0'))
        .join('');
    }
    let hash = 0x811c9dc5;
    for (let i = 0; i < text.length; i++) {
      hash ^= text.charCodeAt(i);
      hash = Math.imul(hash, 16777619) >>> 0;
    }
    return 'fnv' + hash.toString(16);
  }

  function randomHex(length) {
    const bytes = new Uint8Array(length);
    if (window.crypto && window.crypto.getRandomValues) window.crypto.getRandomValues(bytes);
    else for (let i = 0; i < length; i++) bytes[i] = Math.floor(Math.random() * 256);
    return Array.from(bytes).map(byte => byte.toString(16).padStart(2, '0')).join('');
  }

  async function hashPassword(password) {
    const salt = randomHex(16);
    return 'sha256$' + salt + '$' + (await digest(salt + ':' + password));
  }

  async function verifyPassword(password, stored) {
    const parts = String(stored || '').split('$');
    if (parts.length !== 3 || parts[0] !== 'sha256') return false;
    return parts[2] === (await digest(parts[1] + ':' + password));
  }

  function currentUser() {
    const data = load();
    if (!data.sessionUserId) return null;
    return data.users.find(user => user.id === data.sessionUserId) || null;
  }

  function roleOf(user) {
    const data = load();
    return data.roles.find(role => role.id === user.role_id) || data.roles[data.roles.length - 1];
  }

  function publicUser(user) {
    const role = roleOf(user);
    return {
      id: user.id,
      username: user.username,
      role: role ? role.name : 'Mitglied',
      roleId: user.role_id,
      roleColors: role ? role.colors : ['#9aa4b2', '#cbd5e1'],
      roleAngle: role ? role.angle : 100,
      isOwner: !!(role && role.is_owner),
      created_at: user.created_at
    };
  }

  function requireUser() {
    const user = currentUser();
    if (!user) fail(401, 'Bitte melde dich an.');
    return user;
  }

  function requireOwner() {
    const user = requireUser();
    if (!roleOf(user).is_owner) fail(403, 'Nur der Projektinhaber darf Ränge verwalten.');
    return user;
  }

  function parseId(value) {
    const id = Number(value);
    if (!Number.isInteger(id) || id < 1) fail(404, 'Nicht gefunden.');
    return id;
  }

  function userById(id) {
    return load().users.find(user => user.id === id) || null;
  }

  function usernameOf(id) {
    const user = userById(id);
    return user ? user.username : 'Unbekannt';
  }

  function categoryOf(id) {
    return load().categories.find(category => category.id === id) || null;
  }

  function byId(list) {
    const map = new Map();
    list.forEach(item => map.set(item.id, item));
    return map;
  }

  function timeOf(value) {
    const time = new Date(value).getTime();
    return Number.isFinite(time) ? time : 0;
  }

  function withRoleFields(row, user) {
    const role = user ? roleOf(user) : null;
    return {
      ...row,
      role: role ? role.name : 'Mitglied',
      role_colors: role ? role.colors : ['#9aa4b2', '#cbd5e1'],
      role_angle: role ? role.angle : 100,
      role_owner: !!(role && role.is_owner)
    };
  }

  /* ---------------- Datenabfragen ---------------- */

  function statsPayload() {
    const data = load();
    return {
      threads: data.threads.length,
      posts: data.posts.length,
      members: data.users.length
    };
  }

  function latestPosts(limit, withCategory) {
    const data = load();
    const posts = data.posts.slice().sort((a, b) => timeOf(b.created_at) - timeOf(a.created_at) || b.id - a.id);
    const result = [];
    for (const post of posts) {
      if (result.length >= limit) break;
      const thread = data.threads.find(item => item.id === post.thread_id);
      if (!thread) continue;
      const category = categoryOf(thread.category_id);
      result.push({
        id: post.id,
        created_at: post.created_at,
        content: post.content,
        thread_id: thread.id,
        title: thread.title,
        username: usernameOf(post.user_id),
        category: withCategory ? (category ? category.name : '') : (category ? category.name : '')
      });
    }
    return result;
  }

  function sidebarPayload() {
    const data = load();
    const newest = data.users.slice().sort((a, b) => b.id - a.id)[0] || null;
    return {
      stats: statsPayload(),
      latest: latestPosts(6, true),
      newestMember: newest ? { username: newest.username, created_at: newest.created_at } : null
    };
  }

  function homePayload() {
    const data = load();
    const categories = data.categories
      .slice()
      .sort((a, b) => a.sort_order - b.sort_order || a.name.localeCompare(b.name))
      .map(category => {
        const threads = data.threads.filter(thread => thread.category_id === category.id);
        const threadIds = new Set(threads.map(thread => thread.id));
        const posts = data.posts.filter(post => threadIds.has(post.thread_id));
        const lastPost = posts.slice().sort((a, b) => timeOf(b.created_at) - timeOf(a.created_at) || b.id - a.id)[0] || null;
        const lastThread = lastPost ? data.threads.find(thread => thread.id === lastPost.thread_id) : null;
        return {
          id: category.id,
          section: category.section,
          name: category.name,
          description: category.description,
          icon: category.icon,
          tint: category.tint,
          threadCount: threads.length,
          postCount: posts.length,
          last: lastPost
            ? {
                thread_id: lastThread.id,
                title: lastThread.title,
                username: usernameOf(lastPost.user_id),
                created_at: lastPost.created_at
              }
            : null
        };
      });

    return { categories, ...sidebarPayload() };
  }

  function categoryPayload(categoryId) {
    const data = load();
    const category = categoryOf(categoryId);
    if (!category) fail(404, 'Dieser Bereich existiert nicht.');

    const threads = data.threads
      .filter(thread => thread.category_id === category.id)
      .map(thread => {
        const posts = data.posts.filter(post => post.thread_id === thread.id);
        const lastPost = posts.slice().sort((a, b) => b.id - a.id)[0] || null;
        return {
          id: thread.id,
          title: thread.title,
          prefix: thread.prefix,
          pinned: !!thread.pinned,
          locked: !!thread.locked,
          views: thread.views,
          created_at: thread.created_at,
          username: usernameOf(thread.user_id),
          post_count: posts.length,
          last_at: lastPost ? lastPost.created_at : null,
          last_author: lastPost ? usernameOf(lastPost.user_id) : null
        };
      })
      .sort((a, b) => {
        if (!!b.pinned !== !!a.pinned) return b.pinned ? 1 : -1;
        return timeOf(b.last_at || b.created_at) - timeOf(a.last_at || a.created_at);
      });

    return {
      category: {
        id: category.id,
        section: category.section,
        name: category.name,
        description: category.description,
        icon: category.icon,
        tint: category.tint
      },
      threads
    };
  }

  function threadPayload(threadId) {
    const data = load();
    const thread = data.threads.find(item => item.id === threadId);
    if (!thread) fail(404, 'Dieses Thema existiert nicht.');

    thread.views = (thread.views || 0) + 1;
    save();

    const category = categoryOf(thread.category_id);
    const me = currentUser();
    const posts = data.posts
      .filter(post => post.thread_id === thread.id)
      .sort((a, b) => timeOf(a.created_at) - timeOf(b.created_at) || a.id - b.id)
      .map(post => {
        const author = userById(post.user_id);
        const likes = data.likes.filter(like => like[0] === post.id);
        return withRoleFields(
          {
            id: post.id,
            content: post.content,
            created_at: post.created_at,
            username: author ? author.username : 'Unbekannt',
            likes: likes.length,
            liked: !!(me && likes.some(like => like[1] === me.id))
          },
          author
        );
      });

    return {
      thread: {
        id: thread.id,
        title: thread.title,
        prefix: thread.prefix,
        pinned: !!thread.pinned,
        locked: !!thread.locked,
        views: thread.views,
        created_at: thread.created_at,
        username: usernameOf(thread.user_id),
        category_id: category ? category.id : '',
        category_name: category ? category.name : '',
        category_tint: category ? category.tint : 'grey'
      },
      posts
    };
  }

  function membersPayload() {
    const data = load();
    const members = data.users
      .map(user => {
        const posts = data.posts.filter(post => post.user_id === user.id).length;
        return withRoleFields(
          {
            id: user.id,
            username: user.username,
            role_id: user.role_id,
            created_at: user.created_at,
            posts
          },
          user
        );
      })
      .sort((a, b) => b.posts - a.posts || timeOf(a.created_at) - timeOf(b.created_at))
      .slice(0, 100);
    return { members };
  }

  function rolesPayload() {
    const roles = load()
      .roles.slice()
      .sort((a, b) => a.sort_order - b.sort_order || a.id - b.id)
      .map(role => ({
        id: role.id,
        name: role.name,
        colors: role.colors,
        angle: role.angle,
        isOwner: !!role.is_owner
      }));
    return { roles };
  }

  function searchPayload(term) {
    const data = load();
    if (term.length < 2) return { results: [], query: term };
    const pattern = new RegExp(escapeRegExp(term), 'i');
    const results = [];

    for (const thread of data.threads) {
      const posts = data.posts.filter(post => post.thread_id === thread.id);
      const hitPost = posts.find(post => pattern.test(post.content));
      if (!pattern.test(thread.title) && !hitPost) continue;
      const category = categoryOf(thread.category_id);
      results.push({
        id: thread.id,
        title: thread.title,
        created_at: thread.created_at,
        username: usernameOf(thread.user_id),
        category: category ? category.name : '',
        snippet: hitPost ? hitPost.content : ''
      });
    }

    results.sort((a, b) => timeOf(b.created_at) - timeOf(a.created_at));
    return { results: results.slice(0, 30), query: term };
  }

  /* ---------------- Aktionen ---------------- */

  async function register(body) {
    const data = load();
    const username = String(body.username || '').trim().replace(/\s+/g, ' ');
    const password = String(body.password || '');
    const email = String(body.email || '').trim().toLowerCase();

    if (!/^[A-Za-z0-9ÄÖÜäöüß._ -]{3,24}$/.test(username)) {
      fail(400, 'Der Name muss 3–24 Zeichen lang sein (Buchstaben, Zahlen, Leerzeichen, . _ -).');
    }
    if (password.length < 8 || password.length > 128) {
      fail(400, 'Das Passwort muss mindestens 8 Zeichen haben.');
    }
    if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
      fail(400, 'Bitte gib eine gültige E-Mail-Adresse ein.');
    }
    if (data.users.some(user => user.username_lower === username.toLowerCase())) {
      fail(409, 'Dieser Name ist bereits vergeben.');
    }
    if (email && data.users.some(user => user.email === email)) {
      fail(409, 'Diese E-Mail-Adresse wird bereits verwendet.');
    }

    const regular = data.roles.find(role => role.name_lower === 'mitglied') || data.roles[data.roles.length - 1];
    /* Das erste eigene Konto wird Projektinhaber. */
    const hasRealOwner = data.users.some(user => user.password_hash && !user.password_hash.startsWith('seed$') && roleOf(user).is_owner);
    const roleId = hasRealOwner ? regular.id : data.roles[0].id;

    const user = {
      id: data.nextUserId++,
      username,
      username_lower: username.toLowerCase(),
      password_hash: await hashPassword(password),
      email: email || null,
      role_id: roleId,
      created_at: now()
    };
    data.users.push(user);
    data.sessionUserId = user.id;
    save();
    return { user: publicUser(user) };
  }

  async function login(body) {
    const data = load();
    const identity = String(body.username || '').trim().replace(/\s+/g, ' ').toLowerCase();
    const password = String(body.password || '');
    const user = data.users.find(item => item.username_lower === identity || (item.email && item.email === identity));
    if (!user || !(await verifyPassword(password, user.password_hash))) {
      fail(401, 'Name bzw. E-Mail oder Passwort ist falsch.');
    }
    data.sessionUserId = user.id;
    save();
    return { user: publicUser(user) };
  }

  function logout() {
    const data = load();
    data.sessionUserId = null;
    save();
    return { ok: true };
  }

  function createThread(body) {
    const me = requireUser();
    const data = load();
    const categoryId = String(body.categoryId || '');
    const title = String(body.title || '').trim();
    const prefix = String(body.prefix || '').trim().slice(0, 24);
    const content = String(body.content || '').trim();

    if (title.length < 5 || title.length > 120) fail(400, 'Der Titel muss 5–120 Zeichen lang sein.');
    if (content.length < 5 || content.length > 20000) fail(400, 'Der Beitrag muss 5–20.000 Zeichen lang sein.');
    if (!categoryOf(categoryId)) fail(404, 'Dieser Bereich existiert nicht.');

    const thread = {
      id: data.nextThreadId++,
      category_id: categoryId,
      user_id: me.id,
      title,
      prefix,
      pinned: false,
      locked: false,
      views: 0,
      created_at: now()
    };
    data.threads.push(thread);
    data.posts.push({
      id: data.nextPostId++,
      thread_id: thread.id,
      user_id: me.id,
      content,
      created_at: thread.created_at
    });
    save();
    return { status: 201, body: { id: thread.id } };
  }

  function reply(body) {
    const me = requireUser();
    const data = load();
    const threadId = parseId(body.threadId);
    const content = String(body.content || '').trim();
    if (content.length < 2 || content.length > 20000) fail(400, 'Die Antwort muss 2–20.000 Zeichen lang sein.');

    const thread = data.threads.find(item => item.id === threadId);
    if (!thread) fail(404, 'Dieses Thema existiert nicht.');
    if (thread.locked) fail(403, 'Dieses Thema ist geschlossen.');

    const post = {
      id: data.nextPostId++,
      thread_id: threadId,
      user_id: me.id,
      content,
      created_at: now()
    };
    data.posts.push(post);
    save();
    return { status: 201, body: { id: post.id } };
  }

  function like(body) {
    const me = requireUser();
    const data = load();
    const postId = parseId(body.postId);
    if (!data.posts.some(post => post.id === postId)) fail(404, 'Dieser Beitrag existiert nicht.');

    const index = data.likes.findIndex(item => item[0] === postId && item[1] === me.id);
    let liked;
    if (index >= 0) {
      data.likes.splice(index, 1);
      liked = false;
    } else {
      data.likes.push([postId, me.id]);
      liked = true;
    }
    save();
    return { liked, likes: data.likes.filter(item => item[0] === postId).length };
  }

  function saveRole(body) {
    requireOwner();
    const data = load();
    const name = String(body.name || '').trim().replace(/\s+/g, ' ');
    if (!/^[A-Za-z0-9ÄÖÜäöüß ._-]{2,24}$/.test(name)) {
      fail(400, 'Der Rangname muss 2–24 Zeichen lang sein (Buchstaben, Zahlen, Leerzeichen, . _ -).');
    }
    const colors = (Array.isArray(body.colors) ? body.colors : [])
      .map(color => String(color).trim())
      .filter(color => /^#[0-9a-fA-F]{3,8}$/.test(color))
      .slice(0, 5);
    if (colors.length < 2) fail(400, 'Bitte mindestens zwei Farben für den Verlauf wählen.');
    const angle = Math.max(0, Math.min(360, Math.round(Number(body.angle) || 100)));
    const id = body.id ? parseId(body.id) : 0;
    const lower = name.toLowerCase();

    if (data.roles.some(role => role.name_lower === lower && role.id !== id)) {
      fail(409, 'Diesen Rang gibt es bereits.');
    }

    if (id) {
      const role = data.roles.find(item => item.id === id);
      if (!role) fail(404, 'Dieser Rang existiert nicht.');
      role.name = name;
      role.name_lower = lower;
      role.colors = colors;
      role.angle = angle;
    } else {
      const max = data.roles.reduce((best, role) => Math.max(best, role.sort_order || 0), 0);
      data.roles.push({
        id: data.nextRoleId++,
        name,
        name_lower: lower,
        colors,
        angle,
        is_owner: false,
        sort_order: max + 1
      });
    }
    save();
    return rolesPayload();
  }

  function deleteRole(body) {
    requireOwner();
    const data = load();
    const roleId = parseId(body.id);
    const role = data.roles.find(item => item.id === roleId);
    if (!role) fail(404, 'Dieser Rang existiert nicht.');
    if (role.is_owner) fail(400, 'Der Rang des Projektinhabers kann nicht gelöscht werden.');

    const fallback =
      data.roles.find(item => item.name_lower === 'mitglied' && item.id !== roleId) ||
      data.roles.find(item => item.id !== roleId);
    if (!fallback) fail(400, 'Mindestens ein Rang muss bestehen bleiben.');

    data.users.forEach(user => {
      if (user.role_id === roleId) user.role_id = fallback.id;
    });
    data.roles = data.roles.filter(item => item.id !== roleId);
    save();
    return { ok: true };
  }

  function memberRole(body) {
    requireOwner();
    const data = load();
    const userId = parseId(body.userId);
    const roleId = parseId(body.roleId);

    const target = data.users.find(user => user.id === userId);
    if (!target) fail(404, 'Dieses Mitglied existiert nicht.');
    if (roleOf(target).is_owner) fail(400, 'Der Projektinhaber behält seinen Rang.');

    const role = data.roles.find(item => item.id === roleId);
    if (!role) fail(404, 'Dieser Rang existiert nicht.');
    if (role.is_owner) fail(400, 'Der Rang des Projektinhabers kann nicht vergeben werden.');

    target.role_id = roleId;
    save();
    return { ok: true };
  }

  /* ---------------- Router ---------------- */

  async function handle(pathWithQuery, method, body) {
    const parsed = new URL(pathWithQuery, 'https://local.invalid');
    const segments = parsed.pathname.split('/').filter(Boolean);
    if (segments[0] !== 'api') return { status: 404, body: { error: 'Nicht gefunden.' } };
    const parts = segments.slice(1);
    const action = parsed.searchParams.get('action') || '';
    const verb = String(method || 'GET').toUpperCase();

    load();

    if (parts.length === 0 || parts[0] === 'health') {
      return { status: 200, body: { ok: true, database: true } };
    }

    if (parts[0] === 'auth') {
      if (action === 'me' && verb === 'GET') {
        const user = currentUser();
        return { status: 200, body: { user: user ? publicUser(user) : null } };
      }
      if (action === 'register' && verb === 'POST') {
        return { status: 200, body: await register(body || {}) };
      }
      if (action === 'login' && verb === 'POST') {
        return { status: 200, body: await login(body || {}) };
      }
      if (action === 'logout' && verb === 'POST') {
        return { status: 200, body: logout() };
      }
    }

    if (parts[0] === 'forum') {
      if (action === 'home' && verb === 'GET') return { status: 200, body: homePayload() };
      if (action === 'sidebar' && verb === 'GET') return { status: 200, body: sidebarPayload() };
      if (action === 'categories' && verb === 'GET') {
        const categories = load()
          .categories.slice()
          .sort((a, b) => a.sort_order - b.sort_order || a.name.localeCompare(b.name))
          .map(({ sort_order, ...rest }) => rest);
        return { status: 200, body: { categories } };
      }
      if (action === 'category' && verb === 'GET') {
        return { status: 200, body: categoryPayload(String(parsed.searchParams.get('id') || '')) };
      }
      if (action === 'thread' && verb === 'GET') {
        return { status: 200, body: threadPayload(parseId(parsed.searchParams.get('id'))) };
      }
      if (action === 'latest' && verb === 'GET') {
        return { status: 200, body: { posts: latestPosts(30, true) } };
      }
      if (action === 'members' && verb === 'GET') return { status: 200, body: membersPayload() };
      if (action === 'roles' && verb === 'GET') return { status: 200, body: rolesPayload() };
      if (action === 'search' && verb === 'GET') {
        return { status: 200, body: searchPayload(String(parsed.searchParams.get('q') || '').trim()) };
      }
      if (action === 'create-thread' && verb === 'POST') return createThread(body || {});
      if (action === 'reply' && verb === 'POST') return reply(body || {});
      if (action === 'like' && verb === 'POST') return { status: 200, body: like(body || {}) };
      if (action === 'role-save' && verb === 'POST') return { status: 200, body: saveRole(body || {}) };
      if (action === 'role-delete' && verb === 'POST') return { status: 200, body: deleteRole(body || {}) };
      if (action === 'member-role' && verb === 'POST') return { status: 200, body: memberRole(body || {}) };
    }

    return { status: 404, body: { error: 'Nicht gefunden.' } };
  }

  async function respond(pathWithQuery, method, body) {
    try {
      const result = await handle(pathWithQuery, method, body);
      return { status: result.status || 200, body: result.body };
    } catch (error) {
      if (error && error.status) return { status: error.status, body: { error: error.message } };
      console.error('[forum]', error);
      return { status: 500, body: { error: 'Die Anfrage konnte nicht verarbeitet werden.' } };
    }
  }

  /* ---------------- fetch-Abfangen ---------------- */

  if (typeof window !== 'undefined' && typeof window.fetch === 'function') {
    const realFetch = window.fetch.bind(window);

    window.fetch = function (input, init) {
      const url = typeof input === 'string' ? input : (input && input.url) || '';
      const method = (init && init.method) || (input && input.method) || 'GET';

      if (!/\/api(\/|$|\?)/.test(url)) return realFetch(input, init);

      let body = null;
      if (init && init.body) {
        try {
          body = typeof init.body === 'string' ? JSON.parse(init.body) : init.body;
        } catch (err) {
          body = null;
        }
      }

      const path = url.replace(/^.*?\/api/, '/api');
      return respond(path, method, body).then(result =>
        new Response(JSON.stringify(result.body), {
          status: result.status,
          headers: { 'Content-Type': 'application/json; charset=utf-8' }
        })
      );
    };
  }

  window.KaveraLocalApi = { handle, respond, reset: () => { state = null; store.removeItem(STORE_KEY); } };
  if (typeof module !== 'undefined' && module.exports) module.exports = { handle, respond };
})();
