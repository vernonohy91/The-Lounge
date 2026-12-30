import "./style.css";
const STORAGE_KEY = 'the-lounge-prototype-store-v1';
const MAX_MEMBERS = 30;
const MAX_POSTS = 500;
const MAX_BACKUP_BYTES = 2_000_000;
const CATEGORY = [
  { key: 'chitchat', zh: '吹水', en: 'Chit-chat', emoji: '💬' },
  { key: 'goodnews', zh: '好消息', en: 'Good news', emoji: '✨' },
  { key: 'support', zh: '心情 / 支持', en: 'Feelings', emoji: '🫂' },
  { key: 'plans', zh: '约出来', en: 'Plans', emoji: '🗓️' }
];
const REACTIONS = [
  { key: 'love', emoji: '🫶', zh: '暖到', en: 'Love' },
  { key: 'laugh', emoji: '😂', zh: '笑死', en: 'LOL' },
  { key: 'wow', emoji: '😮', zh: '真的假的', en: 'Really?' },
  { key: 'hug', emoji: '🫂', zh: '抱抱', en: 'Hug' }
];
const MOODS = ['😊', '😔', '😍', '😢', '😏', '🤯', '🥳', '☕'];
const PALETTE = {
  shirt: ['#4f86c6', '#b85c5c', '#3d7a80', '#6c5b9b', '#5e7153', '#c47a4b', '#8b6f9c'],
  pants: ['#2c4c6b', '#4a5a5e', '#52a875', '#4b6b7a', '#3e4a59', '#594a42'],
  skin: ['#e6b89c', '#f0c8ae', '#8c6248', '#e8bea3', '#f1cbb3'],
  hair: ['#3d2b1f', '#4a3222', '#1f1b18', '#2e2118', '#5a3825']
};

const uid = (prefix = 'id') => `${prefix}_${crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}_${Math.random().toString(16).slice(2)}`}`;
const esc = (value = '') => String(value).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
const clampText = (value, max) => String(value ?? '').trim().slice(0, max);
const isHex = (value) => /^#[0-9a-fA-F]{6}$/.test(value || '');
const colorOr = (value, fallback) => isHex(value) ? value : fallback;
const dateKey = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
const plusDays = (date, count) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + count);
const mondayOf = (date) => plusDays(new Date(date.getFullYear(), date.getMonth(), date.getDate()), -((date.getDay() + 6) % 7));
const formatDate = (date) => date.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
const formatTime = (ts) => new Date(ts).toLocaleString([], { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
const randomFrom = (arr) => arr[Math.floor(Math.random() * arr.length)];

function nextSundayReset(from = new Date()) {
  const daysUntilSunday = (7 - from.getDay()) % 7;
  const day = plusDays(from, daysUntilSunday);
  day.setHours(23, 59, 59, 999);
  if (day.getTime() <= from.getTime()) day.setDate(day.getDate() + 7);
  return day.getTime();
}

function makeMember(id, name, bio, colors = {}) {
  return {
    id, name: clampText(name, 24), bio: clampText(bio, 70),
    shirt: colorOr(colors.shirt, randomFrom(PALETTE.shirt)),
    pants: colorOr(colors.pants, randomFrom(PALETTE.pants)),
    skin: colorOr(colors.skin, randomFrom(PALETTE.skin)),
    hair: colorOr(colors.hair, randomFrom(PALETTE.hair)),
    joinedAt: Date.now()
  };
}

function sampleCircle() {
  const members = [
    makeMember('joey', 'Joey Kor Kor', '火锅召集人 🍲', { shirt: '#4f86c6', pants: '#2c4c6b', skin: '#e6b89c', hair: '#3d2b1f' }),
    makeMember('chad', 'Chad', '随时喝茶 🧋', { shirt: '#b85c5c', pants: '#4a5a5e', skin: '#f0c8ae', hair: '#4a3222' }),
    makeMember('minmin', 'MinMin', '周五准时下班 👋', { shirt: '#3d7a80', pants: '#52a875', skin: '#8c6248', hair: '#1f1b18' }),
    makeMember('yang', 'Yang', '吃瓜第一线 🍉', { shirt: '#6c5b9b', pants: '#4b6b7a', skin: '#e8bea3', hair: '#2e2118' }),
    makeMember('kh', 'KH', '最近有点忙 😅', { shirt: '#5e7153', pants: '#3e4a59', skin: '#e6b89c', hair: '#2c221e' }),
    makeMember('me', 'Waison', 'KL 倒数中 ✨', { shirt: '#c47a4b', pants: '#594a42', skin: '#f1cbb3', hair: '#5a3825' })
  ];
  const now = Date.now();
  const posts = [
    { id: 'post_1', authorId: 'kh', category: 'goodnews', mood: '🥳', content: '终于把那个拖了很久的 project 交出去了。今晚可以安心吃饭！', createdAt: now - 2 * 3600_000, reactions: [{ memberId: 'me', key: 'love' }, { memberId: 'joey', key: 'laugh' }], replies: [] },
    { id: 'post_2', authorId: 'me', category: 'support', mood: '😔', content: '这星期有点累，想找个晚上出来吃东西、吹吹水。', createdAt: now - 5 * 3600_000, reactions: [{ memberId: 'joey', key: 'hug' }, { memberId: 'chad', key: 'hug' }], replies: [{ id: 'reply_1', authorId: 'joey', text: '没问题！周末一起吃宵夜。', createdAt: now - 4 * 3600_000 }] },
    { id: 'post_3', authorId: 'yang', category: 'chitchat', mood: '😏', content: '有人发现最近那家新 café 的蛋糕很不错吗？下次要不要一起去试？', createdAt: now - 14 * 3600_000, reactions: [{ memberId: 'me', key: 'wow' }], replies: [] },
    { id: 'post_4', authorId: 'joey', category: 'plans', mood: '🍜', content: '周六晚有谁有空？想去吃火锅。看一下出门时间表 👀', createdAt: now - 26 * 3600_000, reactions: [], replies: [{ id: 'reply_2', authorId: 'minmin', text: '我应该可以！', createdAt: now - 22 * 3600_000 }] }
  ];
  const postIds = new Set(posts.map((post) => post.id));
  if (postIds.size !== posts.length) throw new Error('A circle contains duplicate post IDs.');
  const availability = {};
  const monday = mondayOf(new Date());
  const presets = { joey: [5, 6], chad: [4, 5, 6], minmin: [5], yang: [6], kh: [1, 5, 6], me: [4, 5, 6] };
  for (const member of members) {
    for (const dayIndex of presets[member.id] || []) {
      availability[`${member.id}:${dateKey(plusDays(monday, dayIndex))}`] = true;
    }
  }
  return {
    id: 'circle_main', name: 'The Lounge', description: '熟人之间的小天地。来聊聊近况，也约个饭。',
    capacity: 15, wipeMode: 'sunday', nextResetAt: nextSundayReset(),
    members, currentMemberId: 'me', posts, notices: [
      { id: 'notice_1', title: '这里的规矩', body: '保持自在，也尊重彼此。私事留在圈内；有话好好说。', pinned: true, createdAt: now },
      { id: 'notice_2', title: '周末火锅局', body: '有兴趣的朋友记得在出门时间表打勾 🍲', pinned: false, createdAt: now }
    ], availability, archives: [], invites: []
  };
}

function freshStore() {
  const circle = sampleCircle();
  return { schemaVersion: 1, language: 'zh', activeCircleId: circle.id, circles: [circle], activeTab: 'feed', theme: 'day' };
}

function cleanMember(member) {
  if (!member || typeof member !== 'object' || typeof member.id !== 'string') return null;
  const id = clampText(member.id, 80);
  const name = clampText(member.name, 24);
  if (!id || !name) return null;
  return {
    id, name, bio: clampText(member.bio, 70),
    shirt: colorOr(member.shirt, '#4f86c6'), pants: colorOr(member.pants, '#2c4c6b'),
    skin: colorOr(member.skin, '#e6b89c'), hair: colorOr(member.hair, '#3d2b1f'),
    joinedAt: Number.isFinite(Number(member.joinedAt)) ? Number(member.joinedAt) : Date.now()
  };
}

function normalizeCircle(circle) {
  if (!circle || typeof circle !== 'object') throw new Error('A circle record is malformed.');
  if (!Array.isArray(circle.members) || circle.members.length === 0) throw new Error('Every circle needs at least one valid member.');
  if (circle.members.length > MAX_MEMBERS) throw new Error(`A circle cannot contain more than ${MAX_MEMBERS} members.`);
  const members = circle.members.map(cleanMember);
  if (members.some((member) => !member)) throw new Error('A circle contains an invalid member record.');
  const ids = new Set(members.map((m) => m.id));
  if (ids.size !== members.length) throw new Error('A circle contains duplicate member IDs.');
  const rawPosts = circle.posts ?? [];
  if (!Array.isArray(rawPosts) || rawPosts.length > MAX_POSTS) throw new Error(`A circle can contain at most ${MAX_POSTS} live posts.`);
  if (rawPosts.some((post) => !post || typeof post.id !== 'string' || !post.id.trim() || !ids.has(post.authorId) || typeof post.content !== 'string' || !post.content.trim())) throw new Error('A circle contains an invalid post or a post with an unknown author.');
  const posts = rawPosts.map((post) => ({
    id: clampText(post.id, 100), authorId: post.authorId,
    category: CATEGORY.some((c) => c.key === post.category) ? post.category : 'chitchat',
    mood: MOODS.includes(post.mood) ? post.mood : '😊', content: clampText(post.content, 1000),
    createdAt: Number.isFinite(Number(post.createdAt)) ? Number(post.createdAt) : Date.now(),
    reactions: Array.isArray(post.reactions) ? [...new Map(post.reactions.filter((r) => r && ids.has(r.memberId) && REACTIONS.some((x) => x.key === r.key)).map((r) => [`${r.memberId}:${r.key}`, { memberId: r.memberId, key: r.key }])).values()].slice(0, 500) : [],
    replies: Array.isArray(post.replies) ? post.replies.filter((r) => r && typeof r.id === 'string' && ids.has(r.authorId) && typeof r.text === 'string').slice(0, 100).map((r) => ({ id: clampText(r.id, 100), authorId: r.authorId, text: clampText(r.text, 500), createdAt: Number(r.createdAt) || Date.now() })) : []
  }));
  const postIds = new Set(posts.map((post) => post.id));
  if (postIds.size !== posts.length) throw new Error('A circle contains duplicate post IDs.');
  const availability = {};
  if (circle.availability && typeof circle.availability === 'object') {
    for (const [key, value] of Object.entries(circle.availability)) {
      if (/^[a-zA-Z0-9_-]{1,80}:\d{4}-\d{2}-\d{2}$/.test(key) && typeof value === 'boolean' && ids.has(key.split(':')[0])) availability[key] = value;
    }
  }
  const rawNotices = circle.notices ?? [];
  const rawArchives = circle.archives ?? [];
  if (!Array.isArray(rawNotices) || rawNotices.length > 100) throw new Error('A circle can contain at most 100 noticeboard items.');
  if (!Array.isArray(rawArchives) || rawArchives.length > 52) throw new Error('A circle can contain at most 52 memory capsules.');
  const notices = rawNotices.map((n) => {
    if (!n || typeof n.id !== 'string' || !n.id.trim() || typeof n.title !== 'string') throw new Error('A circle contains an invalid noticeboard item.');
    return { id: clampText(n.id, 100), title: clampText(n.title, 70), body: clampText(n.body, 500), pinned: Boolean(n.pinned), createdAt: Number(n.createdAt) || Date.now() };
  });
  const archives = rawArchives.map((a) => {
    if (!a || !Array.isArray(a.posts) || a.posts.length > MAX_POSTS) throw new Error('A memory capsule is malformed or too large.');
    return { id: clampText(a.id || uid('archive'), 100), weekLabel: clampText(a.weekLabel, 80), createdAt: Number(a.createdAt) || Date.now(), posts: a.posts.filter((post) => post && typeof post.content === 'string' && ids.has(post.authorId)).slice(0, MAX_POSTS) };
  });
  const rawInvites = circle.invites ?? [];
  if (!Array.isArray(rawInvites) || rawInvites.length > 100) throw new Error('A circle can contain at most 100 demo invitations.');
  const capacity = Math.min(MAX_MEMBERS, Math.max(members.length, 2, Number(circle.capacity) || 15));
  const currentMemberId = ids.has(circle.currentMemberId) ? circle.currentMemberId : members[0].id;
  return {
    id: clampText(circle.id, 80) || uid('circle'), name: clampText(circle.name, 40) || 'My Circle',
    description: clampText(circle.description, 140), capacity, wipeMode: circle.wipeMode === 'manual' ? 'manual' : 'sunday',
    nextResetAt: Number.isFinite(Number(circle.nextResetAt)) ? Number(circle.nextResetAt) : nextSundayReset(),
    members, currentMemberId, posts, notices, availability, archives,
    invites: rawInvites.filter((i) => i && typeof i.code === 'string').map((i) => ({ code: clampText(i.code, 80), createdAt: Number(i.createdAt) || Date.now() }))
  };
}

function normalizeStore(raw) {
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.circles) || !raw.circles.length) throw new Error('Backup does not contain any circles.');
  if (raw.schemaVersion !== 1) throw new Error('This backup version is not supported by this prototype.');
  if (raw.circles.length > 30) throw new Error('A backup can contain at most 30 circles.');
  const circles = raw.circles.map(normalizeCircle);
  if (new Set(circles.map((circle) => circle.id)).size !== circles.length) throw new Error('Backup contains duplicate circle IDs.');
  const activeCircleId = circles.some((c) => c.id === raw.activeCircleId) ? raw.activeCircleId : circles[0].id;
  return { schemaVersion: 1, language: raw.language === 'en' ? 'en' : 'zh', activeCircleId, circles, activeTab: ['feed', 'outing', 'archive'].includes(raw.activeTab) ? raw.activeTab : 'feed', theme: raw.theme === 'night' ? 'night' : 'day' };
}

let store;
let toastTimer;
let deferredInstallPrompt = null;
let searchQuery = '';
let activeFeedFilter = 'all';
let weekOffset = 0;
let replyOpenFor = null;
let speechRecognition = null;

function loadStore() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return freshStore();
    return normalizeStore(JSON.parse(saved));
  } catch (error) {
    console.warn('The Lounge local data could not be loaded:', error);
    return freshStore();
  }
}

function saveStore() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    return true;
  } catch (error) {
    console.error('The Lounge could not save local data:', error);
    toast('Storage is full or unavailable. Export a backup before continuing.');
    return false;
  }
}

function circleNow() { return store.circles.find((circle) => circle.id === store.activeCircleId) || store.circles[0]; }
function memberNow(circle = circleNow()) { return circle.members.find((member) => member.id === circle.currentMemberId) || circle.members[0]; }
function memberById(id, circle = circleNow()) { return circle.members.find((member) => member.id === id) || { name: 'Unknown member', shirt: '#4f86c6', pants: '#2c4c6b', skin: '#e6b89c', hair: '#3d2b1f' }; }
function tr(zh, en) { return store.language === 'zh' ? zh : en; }
function categoryLabel(key) { const item = CATEGORY.find((cat) => cat.key === key); return item ? tr(item.zh, item.en) : key; }
function toast(message) {
  const target = document.getElementById('toast');
  if (!target) return;
  target.textContent = message;
  target.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => target.classList.remove('show'), 2600);
}

function avatar(member, size = 48) {
  const m = member || {};
  const shirt = colorOr(m.shirt, '#4f86c6');
  const pants = colorOr(m.pants, '#2c4c6b');
  const skin = colorOr(m.skin, '#e6b89c');
  const hair = colorOr(m.hair, '#3d2b1f');
  return `<svg width="${size}" height="${Math.round(size * 1.12)}" viewBox="0 0 64 72" aria-hidden="true" focusable="false"><rect x="20" y="34" width="24" height="20" rx="7" fill="${shirt}"/><rect x="21" y="52" width="9" height="15" rx="4" fill="${pants}"/><rect x="34" y="52" width="9" height="15" rx="4" fill="${pants}"/><circle cx="32" cy="22" r="14" fill="${skin}"/><path d="M18 22 C18 7 46 7 46 22 C43 14 21 14 18 22Z" fill="${hair}"/><circle cx="27" cy="22" r="1.8" fill="#222"/><circle cx="37" cy="22" r="1.8" fill="#222"/><path d="M27 27 Q32 31 37 27" stroke="#222" stroke-width="1.6" fill="none" stroke-linecap="round"/></svg>`;
}

function maybeRunWeeklyReset(circle) {
  if (circle.wipeMode !== 'sunday' || Date.now() < circle.nextResetAt) return false;
  if (circle.posts.length) {
    circle.archives.unshift({ id: uid('archive'), weekLabel: `Week ending ${new Date(circle.nextResetAt).toLocaleDateString()}`, createdAt: Date.now(), posts: circle.posts.map((post) => ({ ...post, reactions: [...post.reactions], replies: [...post.replies] })) });
    circle.archives = circle.archives.slice(0, 52);
    circle.posts = [];
  }
  circle.nextResetAt = nextSundayReset();
  return true;
}

function renderHeader() {
  const circle = circleNow();
  const me = memberNow(circle);
  const installButton = deferredInstallPrompt ? `<button class="button button-ghost" data-action="install">⇩ <span>${tr('安装 App', 'Install App')}</span></button>` : '';
  return `
    <header class="topbar">
      <a class="brand" href="#home" aria-label="The Lounge home"><span class="brand-mark">L</span><span><strong>The Lounge</strong><small>小圈子 · a little place to belong</small></span></a>
      <div class="top-actions">
        <label class="circle-picker"><span class="sr-only">${tr('切换圈子', 'Switch circle')}</span><select id="circle-select" aria-label="${tr('切换圈子', 'Switch circle')}">${store.circles.map((c) => `<option value="${esc(c.id)}" ${c.id === circle.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label>
        <span class="member-count" title="${tr('圈内成员', 'Circle members')}">🔒 ${circle.members.length}/${circle.capacity}</span>
        <button class="button button-ghost language-button" data-action="language">${store.language === 'zh' ? 'EN' : '华语'}</button>
        <button class="button button-ghost theme-toggle" data-action="theme" aria-label="${store.theme === 'night' ? tr('切换日间模式', 'Switch to daytime mode') : tr('切换夜间模式', 'Switch to night mode')}" title="${store.theme === 'night' ? tr('日间模式', 'Day mode') : tr('夜间模式', 'Night mode')}">${store.theme === 'night' ? '☀️' : '🌙'} <span>${store.theme === 'night' ? tr('日间', 'Day') : tr('夜间', 'Night')}</span></button>
        ${installButton}
        <button class="avatar-button" data-action="profile" title="${esc(me.name)}">${avatar(me, 30)}</button>
      </div>
    </header>`;
}

function renderHero() {
  const circle = circleNow();
  const sorted = [...circle.members].sort((a, b) => a.name.localeCompare(b.name));
  const nextReset = circle.wipeMode === 'manual' ? tr('手动清空', 'Manual reset') : `${tr('本周重置', 'Resets')} ${formatCountdown(circle.nextResetAt - Date.now())}`;
  return `
    <section class="hero-card">
      <div class="hero-copy"><div class="eyebrow">INVITE ONLY · YOUR OWN LITTLE WORLD</div><h1>${esc(circle.name)}</h1><p>${esc(circle.description || tr('熟人之间的小天地。', 'A little place for your people.'))}</p><div class="hero-meta"><span>🔒 ${tr('封闭圈子', 'Private circle')}</span><span>◷ ${esc(nextReset)}</span><span>✦ ${circle.posts.length} ${tr('条本周动态', 'weekly posts')}</span></div></div>
      <div class="hero-people" aria-label="Circle members">${sorted.slice(0, 8).map((m) => `<button class="hero-person ${m.id === circle.currentMemberId ? 'is-me' : ''}" data-action="switch-member" data-id="${esc(m.id)}" title="${esc(m.name)}">${avatar(m, 43)}<span>${esc(m.name.split(' ')[0])}</span></button>`).join('')}${circle.members.length > 8 ? `<span class="more-members">+${circle.members.length - 8}</span>` : ''}</div>
    </section>`;
}

function renderTabs() {
  const tabs = [ ['feed', '☕', tr('动态', 'Feed')], ['outing', '🗓️', tr('出门计划', 'Outings')], ['archive', '📚', tr('回忆胶囊', 'Memories')] ];
  return `<nav class="tabs" aria-label="Main navigation">${tabs.map(([key, icon, label]) => `<button class="tab ${store.activeTab === key ? 'active' : ''}" data-action="tab" data-tab="${key}" aria-current="${store.activeTab === key ? 'page' : 'false'}">${icon} ${label}</button>`).join('')}<span class="tab-spacer"></span><button class="tab tab-secondary" data-action="new-circle">＋ ${tr('新建圈子', 'New circle')}</button><button class="tab tab-secondary" data-action="invite">↗ ${tr('邀请朋友', 'Invite')}</button><button class="tab tab-secondary" data-action="export">⇩ ${tr('备份', 'Backup')}</button><button class="tab tab-secondary" data-action="import">⇧ ${tr('导入', 'Import')}</button><input id="backup-file" type="file" accept="application/json,.json" hidden/></nav>`;
}

function renderComposer() {
  const circle = circleNow();
  const me = memberNow(circle);
  return `<section class="panel composer-panel"><div class="panel-title"><div class="mini-avatar">${avatar(me, 38)}</div><div><h2>${tr('分享近况', 'Share a little update')}</h2><p>${tr('好消息、烦恼或生活小事，都可以聊聊。', 'Good news, small wins, or just how your day went.')}</p></div></div>
    <form id="post-form"><div class="composer-row"><label class="field-label" for="author-select">${tr('以谁的身份发布', 'Posting as')}</label><select id="author-select">${circle.members.map((m) => `<option value="${esc(m.id)}" ${m.id === circle.currentMemberId ? 'selected' : ''}>${esc(m.name)}</option>`).join('')}</select></div>
    <textarea id="post-content" maxlength="1000" rows="4" placeholder="${tr('最近发生了什么事？', 'What has been happening lately?')}" required></textarea>
    <div class="composer-tools"><div class="select-tools"><select id="post-category" aria-label="${tr('动态类别', 'Post category')}">${CATEGORY.map((c) => `<option value="${c.key}">${c.emoji} ${tr(c.zh, c.en)}</option>`).join('')}</select><select id="post-mood" aria-label="${tr('心情', 'Mood')}">${MOODS.map((m) => `<option>${m}</option>`).join('')}</select></div><button class="button button-soft" type="button" data-action="voice">🎤 ${tr('语音输入', 'Voice')}</button><button class="button button-primary" type="submit">${tr('发布动态', 'Post update')} ↗</button></div><p class="voice-status" id="voice-status" aria-live="polite"></p></form></section>`;
}

function renderPost(post, circle) {
  const author = memberById(post.authorId, circle);
  const reactions = REACTIONS.map((reaction) => {
    const count = post.reactions.filter((item) => item.key === reaction.key).length;
    const active = post.reactions.some((item) => item.key === reaction.key && item.memberId === circle.currentMemberId);
    return `<button class="reaction ${active ? 'selected' : ''}" data-action="react" data-post="${esc(post.id)}" data-reaction="${reaction.key}" aria-pressed="${active}">${reaction.emoji} <span>${count || ''}</span></button>`;
  }).join('');
  const replies = post.replies.map((reply) => `<div class="reply"><span class="reply-author">${esc(memberById(reply.authorId, circle).name)}</span><span>${esc(reply.text)}</span><time>${esc(formatTime(reply.createdAt))}</time></div>`).join('');
  const isOpen = replyOpenFor === post.id;
  return `<article class="post-card" id="${esc(post.id)}"><div class="post-head"><div class="post-avatar">${avatar(author, 38)}</div><div class="post-byline"><strong>${esc(author.name)}</strong><span>${esc(formatTime(post.createdAt))}</span></div><span class="category-tag">${esc(categoryLabel(post.category))}</span></div><div class="post-content"><span class="post-mood">${esc(post.mood)}</span>${esc(post.content).replace(/\n/g, '<br>')}</div><div class="post-actions"><div class="reactions">${reactions}</div><button class="text-button" data-action="reply-toggle" data-post="${esc(post.id)}">${tr('回复', 'Reply')} · ${post.replies.length}</button>${post.authorId === circle.currentMemberId ? `<button class="icon-button" title="${tr('删除动态', 'Delete post')}" aria-label="${tr('删除动态', 'Delete post')}" data-action="delete-post" data-post="${esc(post.id)}">⋯</button>` : ''}</div>${(replies || isOpen) ? `<div class="reply-list">${replies}${isOpen ? `<form class="reply-form" data-form="reply" data-post="${esc(post.id)}"><input name="reply" maxlength="500" placeholder="${tr('写下回复…', 'Write a reply…')}" required aria-label="${tr('回复内容', 'Reply text')}"/><button type="submit">${tr('发送', 'Send')}</button></form>` : ''}</div>` : ''}</article>`;
}

function renderMembers(circle) {
  return `<section class="panel"><div class="section-head"><div><div class="eyebrow">YOUR PEOPLE</div><h2>${tr('圈内成员', 'Circle members')}</h2></div><button class="small-link" data-action="add-member">＋ ${tr('新增', 'Add')}</button></div><div class="member-list">${circle.members.map((m) => `<button class="member-row ${m.id === circle.currentMemberId ? 'current' : ''}" data-action="switch-member" data-id="${esc(m.id)}"><span class="member-avatar">${avatar(m, 34)}</span><span class="member-details"><strong>${esc(m.name)}</strong><small>${esc(m.bio || tr('圈内成员', 'Circle member'))}</small></span>${m.id === circle.currentMemberId ? '<span class="you-tag">YOU</span>' : '<span class="member-arrow">›</span>'}</button>`).join('')}</div><p class="fine-print">${tr('点击成员可切换体验身份。仅用于本机原型演示。', 'Tap a member to switch demo identity on this device.')}</p></section>`;
}

function renderNoticeboard(circle) {
  const notices = [...circle.notices].sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.createdAt - a.createdAt);
  return `<section class="panel"><div class="section-head"><div><div class="eyebrow">PINNED FOR THE CIRCLE</div><h2>${tr('留言板', 'Noticeboard')}</h2></div><button class="small-link" data-action="add-notice">＋ ${tr('新增', 'Add')}</button></div>${notices.length ? `<div class="notice-list">${notices.map((n) => `<article class="notice-item"><div class="notice-top"><strong>${n.pinned ? '📌 ' : '✦ '}${esc(n.title)}</strong>${n.pinned ? `<span>${tr('置顶', 'Pinned')}</span>` : ''}</div><p>${esc(n.body)}</p></article>`).join('')}</div>` : `<p class="empty-small">${tr('这里还没有留言。', 'Nothing on the board yet.')}</p>`}<p class="fine-print">${tr('留言板不会跟随每周动态一起清空。', 'Noticeboard items stay when the weekly feed resets.')}</p></section>`;
}

function renderFeed(circle) {
  return `<div class="feed-layout"><div class="feed-main">${renderComposer()}<section class="feed-section">${renderFeedContents(circle, activeFeedFilter)}</section></div><aside class="feed-aside">${renderMembers(circle)}${renderNoticeboard(circle)}<section class="weekly-card"><div class="eyebrow">A LITTLE RESET</div><h3>${tr('每周重新开始', 'A fresh start each week')}</h3><p>${tr('动态会进入回忆胶囊，再从主页面清空。留言板和圈子成员会保留。', 'Posts move into Memories before the live feed clears. Noticeboard and members stay.')}</p><button class="button button-soft full-width" data-action="reset-week">${tr('现在整理本周动态', 'Make this week’s capsule')}</button></section></aside></div>`;
}

function getWeekDays(offset) {
  const monday = plusDays(mondayOf(new Date()), offset * 7);
  return Array.from({ length: 7 }, (_, i) => plusDays(monday, i));
}

function renderOuting(circle) {
  const days = getWeekDays(weekOffset);
  const dayLabels = store.language === 'zh' ? ['周一', '周二', '周三', '周四', '周五', '周六', '周日'] : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const me = memberNow(circle);
  const counts = days.map((day) => circle.members.filter((member) => circle.availability[`${member.id}:${dateKey(day)}`]).length);
  const best = Math.max(0, ...counts);
  return `<section class="panel outing-panel"><div class="section-head outing-title"><div><div class="eyebrow">MAKE IT HAPPEN</div><h2>${tr('本周出门时间表', 'Weekly outing planner')}</h2><p>${tr('打个勾，让朋友知道哪天比较方便。', 'Tick the days you are free. Keep it easy.')}</p></div><div class="week-controls"><button class="icon-button" data-action="week-prev" aria-label="Previous week">‹</button><strong>${formatDate(days[0])} — ${formatDate(days[6])}</strong><button class="icon-button" data-action="week-next" aria-label="Next week">›</button></div></div><div class="best-day">✨ ${tr('最多人有空', 'Most available')}: <strong>${counts.indexOf(best) >= 0 && best > 0 ? `${dayLabels[counts.indexOf(best)]} · ${best}/${circle.members.length}` : tr('暂时还没有人打勾', 'No one has ticked yet')}</strong></div><div class="outing-grid"><div class="outing-label head">${tr('成员', 'Members')}</div>${days.map((day, index) => `<div class="outing-day ${dateKey(day) === dateKey(new Date()) ? 'today' : ''}"><strong>${dayLabels[index]}</strong><small>${formatDate(day)}</small></div>`).join('')}${circle.members.map((member) => `<div class="outing-label"><span class="member-avatar small">${avatar(member, 27)}</span><strong>${esc(member.name)}</strong>${member.id === circle.currentMemberId ? '<small>YOU</small>' : ''}</div>${days.map((day) => { const key = `${member.id}:${dateKey(day)}`; const active = Boolean(circle.availability[key]); const canEdit = member.id === circle.currentMemberId; return `<div class="outing-cell"><button class="availability-dot ${active ? 'on' : ''}" data-action="availability" data-member="${esc(member.id)}" data-date="${dateKey(day)}" ${canEdit ? '' : 'disabled'} aria-label="${esc(member.name)} ${dateKey(day)} ${active ? 'available' : 'not marked'}" aria-pressed="${active}">${active ? '✓' : '＋'}</button></div>`; }).join('')}`).join('')}</div><p class="fine-print">${tr('原型模式：你只能编辑当前体验身份的时间。成员的其他空档是示例数据。', 'Prototype mode: you can edit the current demo identity only. Other members’ availability is sample data.')}</p><div class="outing-actions"><button class="button button-soft" data-action="reset-my-availability">${tr('清除我的本周选择', 'Clear my selections')}</button><button class="button button-primary" data-action="add-event">＋ ${tr('新增活动', 'Suggest a get-together')}</button></div><div class="event-list">${circle.notices.filter((n) => n.title.startsWith('活动：')).map((n) => `<div class="event-item"><span>📍</span><div><strong>${esc(n.title.replace('活动：', ''))}</strong><p>${esc(n.body)}</p></div></div>`).join('')}</div></section>`;
}

function renderArchive(circle) {
  const capsules = [...circle.archives].sort((a, b) => b.createdAt - a.createdAt);
  return `<section class="panel archive-panel"><div class="section-head"><div><div class="eyebrow">LITTLE MOMENTS, KEPT</div><h2>${tr('回忆胶囊', 'Memory capsules')}</h2><p>${tr('主动态会每周整理一次；值得留下的东西，可以在这里回看。', 'The live feed resets weekly. Older moments stay here for your circle.')}</p></div><button class="button button-soft" data-action="reset-week">${tr('整理本周', 'Archive this week')}</button></div>${capsules.length ? `<div class="capsule-list">${capsules.map((capsule) => `<article class="capsule-card"><div class="capsule-date"><span>📚</span><div><strong>${esc(capsule.weekLabel)}</strong><small>${capsule.posts.length} ${tr('条动态', 'posts')} · ${esc(new Date(capsule.createdAt).toLocaleDateString())}</small></div></div><div class="capsule-posts">${capsule.posts.slice(0, 5).map((post) => `<p><strong>${esc(memberById(post.authorId, circle).name)}:</strong> ${esc(post.content)}</p>`).join('')}${capsule.posts.length > 5 ? `<small>＋ ${capsule.posts.length - 5} ${tr('条更多', 'more')}</small>` : ''}</div></article>`).join('')}</div>` : `<div class="empty-state"><span>📖</span><strong>${tr('还没有回忆胶囊', 'No memories just yet')}</strong><p>${tr('整理本周动态后，大家的片段会出现在这里。', 'Archive a week to keep its little moments here.')}</p></div>`}</section>`;
}

function renderMain() {
  const circle = circleNow();
  document.documentElement.dataset.theme = store.theme === 'night' ? 'night' : 'day';
  const ambience = '<div class="ambient-scene" aria-hidden="true"><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span></div>';
  const content = store.activeTab === 'outing' ? renderOuting(circle) : store.activeTab === 'archive' ? renderArchive(circle) : renderFeed(circle);
  document.getElementById('app').innerHTML = `${ambience}${renderHeader()}<main class="app-main">${renderHero()}${renderTabs()}${content}<footer class="app-footer"><span>THE LOUNGE · ${tr('小圈子的舒服角落', 'A quiet corner for your circle')}</span><span>${tr('原型数据只保存在此设备', 'Prototype data stays on this device')}</span></footer></main><div id="toast" class="toast" role="status" aria-live="polite"></div><dialog id="app-dialog" class="app-dialog" aria-labelledby="dialog-title"><div id="dialog-content"></div></dialog>`;
}

function renderAll() {
  renderMain();
  saveStore();
}

function openDialog(title, body) {
  const dialog = document.getElementById('app-dialog');
  document.getElementById('dialog-content').innerHTML = `<div class="dialog-head"><div><div class="eyebrow">THE LOUNGE</div><h2 id="dialog-title">${esc(title)}</h2></div><button class="icon-button" type="button" data-action="close-dialog" aria-label="Close">×</button></div>${body}`;
  dialog.showModal();
}

function closeDialog() {
  document.getElementById('app-dialog')?.close();
}

function openInviteDialog() {
  const circle = circleNow();
  const code = `LOUNGE-${crypto.getRandomValues(new Uint32Array(1))[0].toString(36).toUpperCase().slice(0, 7)}`;
  circle.invites.unshift({ id: uid('invite'), code, createdAt: Date.now(), expiresAt: Date.now() + 7 * 86400_000, used: false });
  circle.invites = circle.invites.slice(0, 100);
  saveStore();
  openDialog(tr('邀请朋友', 'Invite friends'), `<div class="invite-note"><span class="invite-icon">🔒</span><div><strong>${tr('只邀请你信任的人', 'Only invite people you trust')}</strong><p>${tr('这个代码是本机原型演示用，不是真正的跨设备邀请。', 'This code is for the local prototype only. It does not invite people across devices.')}</p></div></div><label class="field-label" for="invite-code">${tr('演示邀请码', 'Demo invite code')}</label><div class="copy-field"><input id="invite-code" value="${code}" readonly/><button class="button button-primary" data-action="copy-invite">${tr('复制', 'Copy')}</button></div><p class="fine-print">${tr('正式版本会由服务器生成一次性邀请链接，支持过期、撤销和使用次数限制。', 'The production version will generate server-backed, single-use links with expiry, revocation, and usage limits.')}</p><div class="dialog-actions"><button class="button button-soft" data-action="close-dialog">${tr('完成', 'Done')}</button></div>`);
}

function openNewCircleDialog() {
  if (store.circles.length >= 30) return toast(tr('最多可在本机建立 30 个圈子。', 'You can create up to 30 local circles.'));
  openDialog(tr('建立一个新圈子', 'Create a new circle'), `<form data-form="new-circle" class="dialog-form"><label class="field-label" for="circle-name">${tr('圈子名称', 'Circle name')}</label><input id="circle-name" name="name" maxlength="40" placeholder="${tr('例如：周末饭友', 'e.g. Weekend Crew')}" required/><label class="field-label" for="circle-description">${tr('一句介绍', 'A short description')}</label><textarea id="circle-description" name="description" maxlength="140" rows="3" placeholder="${tr('这里是我们的小天地…', 'A little place for our people…')}"></textarea><label class="field-label" for="circle-capacity">${tr('人数上限', 'Member limit')}</label><select id="circle-capacity" name="capacity"><option>10</option><option selected>15</option><option>20</option><option>30</option></select><div class="dialog-actions"><button type="button" class="button button-soft" data-action="close-dialog">${tr('取消', 'Cancel')}</button><button class="button button-primary" type="submit">${tr('建立圈子', 'Create circle')}</button></div></form>`);
}

function openAddMemberDialog() {
  const circle = circleNow();
  if (circle.members.length >= circle.capacity || circle.members.length >= MAX_MEMBERS) return toast(tr('圈子人数已满。', 'This circle is full.'));
  openDialog(tr('新增体验成员', 'Add a demo member'), `<div class="demo-warning">⚠️ ${tr('只供本机原型测试。真实版本必须由受邀用户自行加入，不能由你代建账号。', 'Local demo only. In the real app, invited people create their own accounts.')}</div><form data-form="add-member" class="dialog-form"><label class="field-label" for="member-name">${tr('昵称', 'Display name')}</label><input id="member-name" name="name" maxlength="24" required/><label class="field-label" for="member-bio">${tr('个人简介（可选）', 'Bio (optional)')}</label><input id="member-bio" name="bio" maxlength="70"/><div class="dialog-actions"><button type="button" class="button button-soft" data-action="close-dialog">${tr('取消', 'Cancel')}</button><button type="submit" class="button button-primary">${tr('加入演示圈子', 'Add demo member')}</button></div></form>`);
}

function openNoticeDialog() {
  openDialog(tr('新增留言', 'Add a notice'), `<form data-form="notice" class="dialog-form"><label class="field-label" for="notice-title">${tr('标题', 'Title')}</label><input id="notice-title" name="title" maxlength="70" required/><label class="field-label" for="notice-body">${tr('内容', 'Message')}</label><textarea id="notice-body" name="body" maxlength="500" rows="4" required></textarea><label class="checkbox-line"><input type="checkbox" name="pinned" checked/> ${tr('置顶这条留言', 'Pin this notice')}</label><div class="dialog-actions"><button type="button" class="button button-soft" data-action="close-dialog">${tr('取消', 'Cancel')}</button><button type="submit" class="button button-primary">${tr('保存', 'Save')}</button></div></form>`);
}

function openEventDialog() {
  openDialog(tr('建议一起做的事', 'Suggest a get-together'), `<form data-form="event" class="dialog-form"><label class="field-label" for="event-name">${tr('活动 / 地点', 'Activity / place')}</label><input id="event-name" name="title" maxlength="60" required placeholder="${tr('例如：周六吃火锅', 'e.g. Hotpot this Saturday')}"/><label class="field-label" for="event-detail">${tr('补充说明', 'Details')}</label><textarea id="event-detail" name="body" maxlength="300" rows="3"></textarea><div class="dialog-actions"><button type="button" class="button button-soft" data-action="close-dialog">${tr('取消', 'Cancel')}</button><button type="submit" class="button button-primary">${tr('发布建议', 'Post suggestion')}</button></div></form>`);
}

function openProfileDialog() {
  const circle = circleNow();
  const me = memberNow(circle);
  openDialog(tr('我的资料', 'My profile'), `<form data-form="profile" class="dialog-form"><label class="field-label" for="profile-name">${tr('昵称', 'Display name')}</label><input id="profile-name" name="name" maxlength="24" value="${esc(me.name)}" required/><label class="field-label" for="profile-bio">${tr('个人简介', 'Bio')}</label><input id="profile-bio" name="bio" maxlength="70" value="${esc(me.bio)}"/><div class="color-grid">${[['shirt', '衣服 / Shirt'], ['pants', '裤子 / Pants'], ['skin', '肤色 / Skin'], ['hair', '发色 / Hair']].map(([key, label]) => `<label>${label}<input type="color" name="${key}" value="${colorOr(me[key], '#4f86c6')}"/></label>`).join('')}</div><div class="dialog-actions"><button type="button" class="button button-soft" data-action="close-dialog">${tr('取消', 'Cancel')}</button><button type="submit" class="button button-primary">${tr('保存资料', 'Save profile')}</button></div></form>`);
}

function confirmResetDialog() {
  const circle = circleNow();
  if (!circle.posts.length) return toast(tr('本周已经没有动态了。', 'The feed is already clear.'));
  openDialog(tr('整理本周动态？', 'Make this week’s capsule?'), `<p class="dialog-copy">${tr('当前动态会存入回忆胶囊，然后从主动态移除。留言板、成员和出门时间表会保留。', 'Current posts will move into Memories and disappear from the live feed. Members, noticeboard, and outing availability stay.')}</p><div class="dialog-actions"><button class="button button-soft" data-action="close-dialog">${tr('再想想', 'Cancel')}</button><button class="button button-danger" data-action="confirm-reset">${tr('整理并清空动态', 'Archive and clear feed')}</button></div>`);
}

function resetWeek(circle) {
  if (!circle.posts.length) return false;
  circle.archives.unshift({ id: uid('archive'), weekLabel: `Week of ${new Date().toLocaleDateString()}`, createdAt: Date.now(), posts: circle.posts.map((post) => ({ ...post, reactions: [...post.reactions], replies: [...post.replies] })) });
  circle.archives = circle.archives.slice(0, 52);
  circle.posts = [];
  circle.nextResetAt = nextSundayReset();
  return true;
}

function exportBackup() {
  const payload = JSON.stringify({ ...store, exportedAt: new Date().toISOString(), exportFormat: 'the-lounge-backup' }, null, 2);
  const blob = new Blob([payload], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `the-lounge-backup-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.append(link); link.click(); link.remove(); URL.revokeObjectURL(url);
  toast(tr('备份已导出。', 'Backup exported.'));
}

async function importBackup(file) {
  if (!file) return;
  if (file.size > MAX_BACKUP_BYTES) return toast(tr('备份文件太大（上限 2 MB）。', 'Backup is too large (2 MB limit).'));
  try {
    const raw = JSON.parse(await file.text());
    if (raw.exportFormat !== 'the-lounge-backup') throw new Error('This does not look like a The Lounge backup.');
    const candidate = normalizeStore(raw);
    if (!confirm(tr('导入会取代这台设备目前的原型数据。建议先导出备份。确定继续？', 'Importing will replace this device’s current prototype data. Export a backup first. Continue?'))) return;
    store = candidate;
    renderAll();
    toast(tr('备份已导入。', 'Backup imported.'));
  } catch (error) {
    toast(error.message || tr('无法读取备份。', 'Could not read backup.'));
  }
}

function formatCountdown(ms) {
  if (!Number.isFinite(ms) || ms <= 0) return tr('即将重置', 'soon');
  const hours = Math.floor(ms / 3600_000);
  const days = Math.floor(hours / 24);
  return days > 0 ? `${days}${tr('天', 'd')} ${hours % 24}${tr('小时', 'h')}` : `${hours}${tr('小时', 'h')}`;
}

function handleClick(event) {
  const button = event.target.closest('[data-action]');
  if (!button) return;
  const action = button.dataset.action;
  const circle = circleNow();
  if (action === 'language') { store.language = store.language === 'zh' ? 'en' : 'zh'; renderAll(); }
  else if (action === 'theme') { store.theme = store.theme === 'night' ? 'day' : 'night'; renderAll(); toast(store.language === 'zh' ? (store.theme === 'night' ? '夜间模式已开启。' : '日间模式已开启。') : (store.theme === 'night' ? 'Night mode is on.' : 'Day mode is on.')); }
  else if (action === 'tab') { store.activeTab = button.dataset.tab; replyOpenFor = null; renderAll(); }
  else if (action === 'switch-member') { if (circle.members.some((m) => m.id === button.dataset.id)) { circle.currentMemberId = button.dataset.id; renderAll(); } }
  else if (action === 'invite') openInviteDialog();
  else if (action === 'export') exportBackup();
  else if (action === 'import') document.getElementById('backup-file')?.click();
  else if (action === 'new-circle') openNewCircleDialog();
  else if (action === 'add-member') openAddMemberDialog();
  else if (action === 'profile') openProfileDialog();
  else if (action === 'add-notice') openNoticeDialog();
  else if (action === 'add-event') openEventDialog();
  else if (action === 'close-dialog') closeDialog();
  else if (action === 'copy-invite') {
    const input = document.getElementById('invite-code');
    if (navigator.clipboard?.writeText) { navigator.clipboard.writeText(input.value).then(() => toast(tr('邀请码已复制。', 'Invite code copied.'))).catch(() => { input.select(); document.execCommand('copy'); toast(tr('邀请码已复制。', 'Invite code copied.')); }); }
    else { input.select(); try { document.execCommand('copy'); } catch {} toast(tr('邀请码已复制。', 'Invite code copied.')); }
  }
  else if (action === 'reset-week') confirmResetDialog();
  else if (action === 'confirm-reset') { const changed = resetWeek(circle); closeDialog(); if (changed) { store.activeTab = 'archive'; renderAll(); toast(tr('本周动态已存入回忆胶囊。', 'This week is now in Memories.')); } }
  else if (action === 'react') {
    const post = circle.posts.find((p) => p.id === button.dataset.post);
    if (!post) return;
    const existing = post.reactions.findIndex((r) => r.memberId === circle.currentMemberId && r.key === button.dataset.reaction);
    if (existing >= 0) post.reactions.splice(existing, 1); else post.reactions.push({ memberId: circle.currentMemberId, key: button.dataset.reaction });
    renderAll();
  }
  else if (action === 'reply-toggle') { replyOpenFor = replyOpenFor === button.dataset.post ? null : button.dataset.post; renderAll(); }
  else if (action === 'delete-post') { const post = circle.posts.find((p) => p.id === button.dataset.post); if (post && post.authorId === circle.currentMemberId && confirm(tr('确定删除这条动态？', 'Delete this post?'))) { circle.posts = circle.posts.filter((p) => p.id !== post.id); renderAll(); } }
  else if (action === 'week-prev') { weekOffset -= 1; renderAll(); }
  else if (action === 'week-next') { weekOffset += 1; renderAll(); }
  else if (action === 'availability') {
    const member = button.dataset.member;
    if (member !== circle.currentMemberId) return;
    const key = `${member}:${button.dataset.date}`;
    circle.availability[key] = !circle.availability[key];
    if (!circle.availability[key]) delete circle.availability[key];
    renderAll();
  }
  else if (action === 'reset-my-availability') { for (const key of Object.keys(circle.availability)) if (key.startsWith(`${circle.currentMemberId}:`)) delete circle.availability[key]; renderAll(); toast(tr('已清除你的选择。', 'Your availability was cleared.')); }
  else if (action === 'voice') startVoiceInput();
  else if (action === 'install') installApp();
}

function handleSubmit(event) {
  const form = event.target.closest('form[data-form], #post-form');
  if (!form) return;
  event.preventDefault();
  const circle = circleNow();
  const data = new FormData(form);
  if (form.id === 'post-form') {
    const content = clampText(document.getElementById('post-content').value, 1000);
    if (!content) return toast(tr('先写点内容再发布。', 'Write something before posting.'));
    const authorId = document.getElementById('author-select').value;
    if (!circle.members.some((m) => m.id === authorId)) return toast(tr('发布身份无效。', 'Invalid posting identity.'));
    if (circle.posts.length >= MAX_POSTS) return toast(tr('本周动态太多了，请先整理回忆胶囊。', 'The feed is full. Archive this week first.'));
    circle.currentMemberId = authorId;
    circle.posts.unshift({ id: uid('post'), authorId, category: document.getElementById('post-category').value, mood: document.getElementById('post-mood').value, content, createdAt: Date.now(), reactions: [], replies: [] });
    searchQuery = ''; activeFeedFilter = 'all'; replyOpenFor = null; renderAll(); toast(tr('已发布到小圈子。', 'Posted to your circle.'));
  } else if (form.dataset.form === 'reply') {
    const post = circle.posts.find((p) => p.id === form.dataset.post);
    const text = clampText(data.get('reply'), 500);
    if (!post || !text) return;
    post.replies.push({ id: uid('reply'), authorId: circle.currentMemberId, text, createdAt: Date.now() });
    replyOpenFor = post.id; renderAll();
  } else if (form.dataset.form === 'new-circle') {
    const name = clampText(data.get('name'), 40);
    if (!name) return toast(tr('请填写圈子名称。', 'Give your circle a name.'));
    const member = makeMember(uid('member'), 'You', tr('圈子创建者', 'Circle owner'));
    const newCircle = { id: uid('circle'), name, description: clampText(data.get('description'), 140), capacity: Math.min(30, Math.max(2, Number(data.get('capacity')) || 15)), wipeMode: 'sunday', nextResetAt: nextSundayReset(), members: [member], currentMemberId: member.id, posts: [], notices: [], availability: {}, archives: [], invites: [] };
    store.circles.unshift(newCircle); store.activeCircleId = newCircle.id; store.activeTab = 'feed'; activeFeedFilter = 'all'; searchQuery = ''; closeDialog(); renderAll(); toast(tr('新圈子建立好了。', 'Your new circle is ready.'));
  } else if (form.dataset.form === 'add-member') {
    if (circle.members.length >= circle.capacity || circle.members.length >= MAX_MEMBERS) return toast(tr('圈子人数已满。', 'This circle is full.'));
    const name = clampText(data.get('name'), 24);
    if (!name) return toast(tr('请填写昵称。', 'Enter a display name.'));
    const member = makeMember(uid('member'), name, clampText(data.get('bio'), 70));
    circle.members.push(member); circle.currentMemberId = member.id; closeDialog(); renderAll(); toast(tr('演示成员已加入。', 'Demo member added.'));
  } else if (form.dataset.form === 'notice' || form.dataset.form === 'event') {
    const isEvent = form.dataset.form === 'event';
    const title = clampText(data.get('title'), isEvent ? 60 : 70);
    const body = clampText(data.get('body'), isEvent ? 300 : 500);
    if (!title) return toast(tr('请填写标题。', 'A title is required.'));
    circle.notices.unshift({ id: uid(isEvent ? 'event' : 'notice'), title: isEvent ? `活动：${title}` : title, body, pinned: isEvent ? false : data.get('pinned') === 'on', createdAt: Date.now() });
    closeDialog(); renderAll(); toast(tr('已加入留言板。', 'Added to the noticeboard.'));
  } else if (form.dataset.form === 'profile') {
    const me = memberNow(circle);
    const name = clampText(data.get('name'), 24);
    if (!name) return toast(tr('昵称不能为空。', 'Display name cannot be empty.'));
    me.name = name; me.bio = clampText(data.get('bio'), 70);
    for (const key of ['shirt', 'pants', 'skin', 'hair']) me[key] = colorOr(data.get(key), me[key]);
    closeDialog(); renderAll(); toast(tr('个人资料已更新。', 'Profile updated.'));
  }
}

function handleChange(event) {
  if (event.target.id === 'circle-select') {
    if (store.circles.some((circle) => circle.id === event.target.value)) { store.activeCircleId = event.target.value; store.activeTab = 'feed'; activeFeedFilter = 'all'; replyOpenFor = null; searchQuery = ''; renderAll(); }
  } else if (event.target.id === 'author-select') {
    const circle = circleNow();
    if (circle.members.some((member) => member.id === event.target.value)) { circle.currentMemberId = event.target.value; renderAll(); }
  } else if (event.target.id === 'feed-filter') {
    activeFeedFilter = event.target.value;
    const section = document.querySelector('.feed-section');
    if (section) section.innerHTML = renderFeedContents(circleNow(), activeFeedFilter);
  } else if (event.target.id === 'backup-file' && event.target.files?.[0]) {
    importBackup(event.target.files[0]);
    event.target.value = '';
  }
}

function renderFeedContents(circle, filter = activeFeedFilter) {
  const posts = [...circle.posts].filter((post) => (filter === 'all' || post.category === filter) && (!searchQuery || `${post.content} ${memberById(post.authorId, circle).name}`.toLocaleLowerCase().includes(searchQuery.toLocaleLowerCase()))).sort((a, b) => b.createdAt - a.createdAt);
  return `<div class="feed-heading"><div><div class="eyebrow">THE LATEST</div><h2>${tr('圈内动态', 'Latest updates')} <span class="count-pill">${circle.posts.length}</span></h2></div><input id="feed-search" class="search-input" type="search" value="${esc(searchQuery)}" placeholder="${tr('搜索动态…', 'Search posts…')}" aria-label="${tr('搜索动态', 'Search posts')}" /></div><div class="filter-row"><select id="feed-filter" aria-label="${tr('筛选类别', 'Filter category')}"><option value="all" ${filter === 'all' ? 'selected' : ''}>${tr('全部类别', 'All categories')}</option>${CATEGORY.map((c) => `<option value="${c.key}" ${filter === c.key ? 'selected' : ''}>${tr(c.zh, c.en)}</option>`).join('')}</select><span class="feed-hint">${tr('没有算法推荐，只有你的小圈子。', 'No algorithm. Just your circle.')}</span></div><div class="post-list">${posts.length ? posts.map((post) => renderPost(post, circle)).join('') : `<div class="empty-state"><span>☕</span><strong>${tr('这里暂时很安静', 'A quiet moment')}</strong><p>${tr('发一条近况，开启今天的聊天。', 'Share an update to get the conversation going.')}</p></div>`}</div>`;
}

function handleInput(event) {
  if (event.target.id === 'feed-search') {
    const cursor = event.target.selectionStart;
    searchQuery = event.target.value;
    const section = document.querySelector('.feed-section');
    if (section) {
      section.innerHTML = renderFeedContents(circleNow(), activeFeedFilter);
      const next = document.getElementById('feed-search');
      next?.focus(); next?.setSelectionRange(cursor, cursor);
    }
  }
}

function startVoiceInput() {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) return toast(tr('这台设备或浏览器不支持语音输入。', 'Voice input is not supported by this browser.'));
  if (speechRecognition) { speechRecognition.stop(); speechRecognition = null; return; }
  speechRecognition = new SpeechRecognition();
  speechRecognition.lang = store.language === 'zh' ? 'zh-CN' : 'en-US';
  speechRecognition.interimResults = false;
  speechRecognition.maxAlternatives = 1;
  const status = document.getElementById('voice-status');
  const textarea = document.getElementById('post-content');
  status.textContent = tr('正在聆听…请说话。', 'Listening… speak now.');
  speechRecognition.onresult = (event) => { textarea.value = `${textarea.value}${textarea.value ? ' ' : ''}${event.results[0][0].transcript}`.slice(0, 1000); status.textContent = tr('语音已转成文字。', 'Voice converted to text.'); };
  speechRecognition.onerror = () => { status.textContent = tr('语音识别失败或未获麦克风权限。', 'Voice recognition failed or microphone permission was denied.'); };
  speechRecognition.onend = () => { speechRecognition = null; };
  try { speechRecognition.start(); } catch { speechRecognition = null; status.textContent = tr('无法启动语音输入。', 'Could not start voice input.'); }
}

async function installApp() {
  if (!deferredInstallPrompt) return toast(tr('请使用浏览器菜单中的「安装应用」或「加入主画面」。', 'Use your browser menu to install or add to Home screen.'));
  deferredInstallPrompt.prompt();
  await deferredInstallPrompt.userChoice;
  deferredInstallPrompt = null;
  renderAll();
}

function registerPwa() {
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    navigator.serviceWorker.register('./sw.js').catch((error) => console.warn('Service worker registration failed:', error));
  }
  window.addEventListener('beforeinstallprompt', (event) => { event.preventDefault(); deferredInstallPrompt = event; renderAll(); });
  window.addEventListener('appinstalled', () => { deferredInstallPrompt = null; toast(tr('The Lounge 已安装。', 'The Lounge was installed.')); renderAll(); });
}

function boot() {
  store = loadStore();
  let resetOccurred = false;
  for (const circle of store.circles) resetOccurred = maybeRunWeeklyReset(circle) || resetOccurred;
  document.addEventListener('click', handleClick);
  document.addEventListener('submit', handleSubmit);
  document.addEventListener('change', handleChange);
  document.addEventListener('input', handleInput);
  renderAll();
  registerPwa();
  if (resetOccurred) toast(tr('新的一周开始了，旧动态已放进回忆胶囊。', 'A new week has begun. Previous posts moved to Memories.'));
  setInterval(() => {
    const circle = circleNow();
    if (maybeRunWeeklyReset(circle)) { renderAll(); toast(tr('本周动态已自动整理。', 'The weekly feed has been archived.')); }
    else {
      const meta = document.querySelector('.hero-meta span:nth-child(2)');
      if (meta && circle.wipeMode === 'sunday') meta.textContent = `◷ ${tr('本周重置', 'Resets')} ${formatCountdown(circle.nextResetAt - Date.now())}`;
    }
  }, 60_000);
}

boot();
