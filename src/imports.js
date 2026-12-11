// Claude가 대신 정리한 설치사례를 홈페이지에 올리기
// - public/imports/manifest.json 에 적힌 묶음(batch)을 한 번만 가져옴
// - 사진은 저장소(R2)로 옮기고, 글은 DB에 넣음 → 관리자 화면에서 평소처럼 수정·삭제 가능
// - 누가 홈페이지를 처음 열 때 뒤에서 자동 실행 (방문자는 기다리지 않음)
import { kst, ensureSchema, CATS } from './util.js';
import { inferTags, packTags } from './tags.js';

let checkedAt = 0;
let doneSig = ''; // 이 서버에서 이미 '전부 끝남'을 확인한 manifest

async function loadManifest(request, env) {
  const origin = new URL(request.url).origin;
  const r = await env.ASSETS.fetch(new Request(origin + '/imports/manifest.json'));
  if (!r.ok) return null;
  try { return await r.json(); } catch { return null; }
}
const sigOf = (manifest) => (manifest.batches || []).map((b) => `${b.id}:${(b.cases || []).length}:${(b.remove || []).length}:${(b.retag || []).length}:${(b.edit || []).length}:${(b.addPhotos || []).length}`).join('|');

// 묶음#순서(예: 2024-05-a#0) 또는 글 번호 → 글 번호
async function caseIdOf(env, ref) {
  if (/^\d{1,7}$/.test(String(ref))) return Number(ref);
  const m = /^([\w-]{3,60})#(\d{1,3})$/.exec(String(ref || ''));
  if (!m) return null;
  const got = await env.DB.prepare('SELECT value FROM settings WHERE key = ?').bind(`import:${m[1]}:${Number(m[2])}`).first();
  try { const v = JSON.parse(got ? got.value : '{}'); return v.state === 'done' ? v.id : null; } catch { return null; }
}

// force: 관리자 화면 "가져오기" 버튼 — 10초 제한·'전부 끝남' 표시를 무시하고 바로 실행
export async function runImports(request, env, force = false) {
  if (!env.DB || !env.PHOTOS || !env.ASSETS) return;
  if (!force && Date.now() - checkedAt < 10000) return; // 10초에 한 번만 확인
  checkedAt = Date.now();
  const started = Date.now();
  const origin = new URL(request.url).origin;
  const manifest = await loadManifest(request, env);
  if (!manifest) return;
  // manifest 내용이 같고 전부 끝났으면 DB를 전혀 읽지 않음 (읽기 한도 절약)
  const sig = sigOf(manifest);
  if (!force && sig === doneSig) return;
  await ensureSchema(env);
  const fin = await env.DB.prepare("SELECT value FROM settings WHERE key = 'import:all'").first();
  if (fin && fin.value === sig) { doneSig = sig; return; }
  let pending = false;
  // 8초 안에서 여러 건을 차례로 올림 (Cloudflare 무료 요금제의 뒤처리 시간 제한 안에 끝나도록)
  // 글 고치기·꼬리표·삭제처럼 가벼운 묶음을 먼저 처리 (글 수백 건 확인에 시간이 걸려 뒤쪽 묶음이 잘리는 것 방지)
  const batches = [...(manifest.batches || [])].sort((a, b) => ((a.cases || []).length ? 1 : 0) - ((b.cases || []).length ? 1 : 0));
  for (const batch of batches) {
    if (!/^[\w-]{3,60}$/.test(batch.id || '')) continue;
    const cases = batch.cases || [];
    // 이미 올린 글에서 일부 사진 빼기: 제목으로 글을 찾고, 정해진 순서(0부터)의 사진을 삭제
    if (batch.trim) {
      const key = `import:${batch.id}:trim`;
      const lock = await env.DB.prepare('INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)').bind(key, JSON.stringify({ at: kst() })).run();
      if (lock.meta && lock.meta.changes) {
        for (const t of batch.trim) {
          const row = await env.DB.prepare('SELECT id FROM cases WHERE title = ? ORDER BY id DESC LIMIT 1').bind(t.title).first();
          if (!row) continue;
          if (t.body != null) await env.DB.prepare('UPDATE cases SET body = ? WHERE id = ?').bind(String(t.body).slice(0, 5000), row.id).run();
          if (!Array.isArray(t.drop) || !t.drop.length) continue;
          const { results } = await env.DB.prepare('SELECT id, photo_key, sort FROM case_photos WHERE case_id = ? ORDER BY sort, id').bind(row.id).all();
          if (t.expect && results.length !== t.expect) continue; // 사진 수가 예상과 다르면 건드리지 않음
          const gone = results.filter((p, i) => t.drop.includes(i) && i > 0); // 대표 사진(0번)은 지우지 않음
          for (const p of gone) await env.PHOTOS.delete(p.photo_key);
          if (gone.length) await env.DB.batch(gone.map((p) => env.DB.prepare('DELETE FROM case_photos WHERE id = ?').bind(p.id)));
        }
      }
      continue;
    }
    // 이미 올린 글의 꼬리표 다시 붙이기 (한 번만): { ref: "2024-05-a#0" 또는 글번호, tags: [...] }
    if (batch.retag) {
      const key = `import:${batch.id}:retag`;
      const lock = await env.DB.prepare('INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)').bind(key, JSON.stringify({ at: kst() })).run();
      if (lock.meta && lock.meta.changes) {
        const stmts = [];
        for (const t of batch.retag) {
          const id = await caseIdOf(env, t.ref);
          if (id && Array.isArray(t.tags)) stmts.push(env.DB.prepare('UPDATE cases SET tags = ? WHERE id = ?').bind(packTags(t.tags), id));
        }
        for (let i = 0; i < stmts.length; i += 50) await env.DB.batch(stmts.slice(i, i + 50));
      }
      continue;
    }
    // 이미 올린 글의 제목·설명·꼬리표 고치기 (한 번만): { ref: "2026-10-a#0" 또는 글번호, title?, body?, tags? }
    // 사진·내부메모·날짜는 건드리지 않음. 다시 고치려면 새 id로.
    if (batch.edit) {
      const key = `import:${batch.id}:edit`;
      const lock = await env.DB.prepare('INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)').bind(key, JSON.stringify({ at: kst() })).run();
      if (lock.meta && lock.meta.changes) {
        const stmts = [];
        for (const t of batch.edit) {
          const id = await caseIdOf(env, t.ref);
          if (!id) continue;
          if (t.title) stmts.push(env.DB.prepare('UPDATE cases SET title = ? WHERE id = ?').bind(String(t.title).slice(0, 120), id));
          if (t.body != null) stmts.push(env.DB.prepare('UPDATE cases SET body = ? WHERE id = ?').bind(String(t.body).slice(0, 5000), id));
          if (Array.isArray(t.tags)) stmts.push(env.DB.prepare('UPDATE cases SET tags = ? WHERE id = ?').bind(packTags(t.tags), id));
        }
        for (let i = 0; i < stmts.length; i += 50) await env.DB.batch(stmts.slice(i, i + 50));
      }
      continue;
    }
    // 이미 올린 글에 사진 더하기 (한 번만, 새 사진만): { ref: "app-261111-04#0" 또는 글번호, photos: ["imports/app/…webp", …] }
    // 글의 제목·설명·꼬리표·공개 여부는 건드리지 않음. 한 글의 사진은 합쳐서 9장까지만. 같은 id 묶음은 다시 처리하지 않음.
    // 처리 결과(몇 장 더했는지·글이 공개 상태였는지)는 settings 'import:<묶음>:ap<순서>' 에 남아 관리자 가져오기 현황에 나옴.
    if (batch.addPhotos) {
      const list = batch.addPhotos;
      for (let j = 0; j < list.length; j++) {
        const key = `import:${batch.id}:ap${j}`;
        const got = await env.DB.prepare('SELECT value FROM settings WHERE key = ?').bind(key).first();
        let v = {};
        if (got) {
          try { v = JSON.parse(got.value); } catch {}
          if (v.state === 'done' || v.state === 'failed') continue;
          if (v.state === 'running' && Date.now() - (v.t || 0) < 120000) { pending = true; continue; }
          const tries = (v.tries || 0) + 1;
          if (tries > 3) { await env.DB.prepare('UPDATE settings SET value = ? WHERE key = ?').bind(JSON.stringify({ state: 'failed', at: kst() }), key).run(); continue; }
          const took = await env.DB.prepare('UPDATE settings SET value = ? WHERE key = ? AND value = ?').bind(JSON.stringify({ ...v, state: 'running', t: Date.now(), tries }), key, got.value).run();
          if (!took.meta || !took.meta.changes) { pending = true; continue; }
          v = { ...v, tries };
        } else {
          const lock = await env.DB.prepare('INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)').bind(key, JSON.stringify({ state: 'running', t: Date.now() })).run();
          if (!lock.meta || !lock.meta.changes) { pending = true; continue; }
        }
        try {
          const res = await addPhotosTo(env, origin, list[j], key, v);
          if (res === null) { // 글이 아직 안 올라옴 → 잠금을 풀고 다음 방문 때 다시
            pending = true;
            await env.DB.prepare('DELETE FROM settings WHERE key = ?').bind(key).run();
          } else {
            await env.DB.prepare('UPDATE settings SET value = ? WHERE key = ?').bind(JSON.stringify({ state: 'done', ...res, at: kst() }), key).run();
          }
        } catch (e) {
          console.error('addPhotos failed', key, e);
          pending = true;
          // 진행 상황(added)은 남기고 잠금만 풀림 표시 → 다음 방문 때 이어서
          const cur = await env.DB.prepare('SELECT value FROM settings WHERE key = ?').bind(key).first();
          let cv = {}; try { cv = JSON.parse(cur ? cur.value : '{}'); } catch {}
          await env.DB.prepare('UPDATE settings SET value = ? WHERE key = ?').bind(JSON.stringify({ ...cv, state: 'retry', t: 0 }), key).run();
        }
        checkedAt = 0;
        if (Date.now() - started > 8000) return;
      }
      continue;
    }
    // 설치사례 전체 삭제 (한 번만): 사진까지 지우고 기본 예시도 숨김
    if (batch.removeAll) {
      const key = `import:${batch.id}:reset`;
      const lock = await env.DB.prepare('INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)').bind(key, JSON.stringify({ at: kst() })).run();
      if (lock.meta && lock.meta.changes) {
        const { results } = await env.DB.prepare('SELECT photo_key FROM case_photos').all();
        const keys = results.map((r) => r.photo_key);
        for (let i = 0; i < keys.length; i += 500) await env.PHOTOS.delete(keys.slice(i, i + 500));
        await env.DB.batch([
          env.DB.prepare('DELETE FROM case_photos'),
          env.DB.prepare('DELETE FROM cases'),
          env.DB.prepare("INSERT INTO settings (key, value) VALUES ('hideSamples', 'true') ON CONFLICT(key) DO UPDATE SET value = 'true'"),
        ]);
        checkedAt = 0; // 새 글 올리기는 다음 방문 때
        return;
      }
    }
    // 글 지우기 (한 번만): { id, title } = 번호와 제목이 둘 다 맞을 때 / { ref: "묶음#순서", title } = 가져오기로 올린 그 글 (제목도 맞을 때)
    for (const rm of batch.remove || []) {
      const key = `import:${batch.id}:rm${rm.ref || rm.id}`;
      const lock = await env.DB.prepare('INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)').bind(key, JSON.stringify({ at: kst() })).run();
      if (!lock.meta || !lock.meta.changes) continue;
      const rid = rm.ref ? await caseIdOf(env, rm.ref) : rm.id;
      if (!rid) continue;
      const row = await env.DB.prepare('SELECT id FROM cases WHERE id = ? AND title = ?').bind(rid, rm.title).first();
      if (!row) continue;
      const { results } = await env.DB.prepare('SELECT photo_key FROM case_photos WHERE case_id = ?').bind(rid).all();
      for (const p of results) await env.PHOTOS.delete(p.photo_key);
      await env.DB.batch([env.DB.prepare('DELETE FROM case_photos WHERE case_id = ?').bind(rid), env.DB.prepare('DELETE FROM cases WHERE id = ?').bind(rid)]);
    }
    for (let i = 0; i < cases.length; i++) {
      const key = `import:${batch.id}:${i}`;
      const got = await env.DB.prepare('SELECT value FROM settings WHERE key = ?').bind(key).first();
      if (got) {
        let v = {};
        try { v = JSON.parse(got.value); } catch {}
        if (v.state === 'done' || v.state === 'failed') continue;
        // 2분 안의 "진행 중"은 다른 처리가 맡은 것 → 건너뛰고 다음 건으로
        if (v.state === 'running' && Date.now() - (v.t || 0) < 120000) { pending = true; continue; }
        // 세 번 넘게 끊긴 건은 포기하고 다음 건으로 (관리자 화면에서 직접 올릴 수 있음)
        const tries = (v.tries || 0) + 1;
        if (tries > 3) { await env.DB.prepare('UPDATE settings SET value = ? WHERE key = ?').bind(JSON.stringify({ state: 'failed', at: kst() }), key).run(); continue; }
        const took = await env.DB.prepare('UPDATE settings SET value = ? WHERE key = ? AND value = ?').bind(JSON.stringify({ state: 'running', t: Date.now(), tries }), key, got.value).run();
        if (!took.meta || !took.meta.changes) { pending = true; continue; }
      } else {
        const lock = await env.DB.prepare('INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)').bind(key, JSON.stringify({ state: 'running', t: Date.now() })).run();
        if (!lock.meta || !lock.meta.changes) { pending = true; continue; }
      }
      try {
        const id = await importCase(env, origin, cases[i]);
        await env.DB.prepare('UPDATE settings SET value = ? WHERE key = ?').bind(JSON.stringify({ state: 'done', id, at: kst() }), key).run();
      } catch (e) {
        console.error('import failed', key, e);
        pending = true;
        await env.DB.prepare('DELETE FROM settings WHERE key = ?').bind(key).run();
      }
      checkedAt = 0; // 남은 건은 다음 방문 때 바로 이어서
      if (Date.now() - started > 8000) return; // 시간이 남으면 한 건 더

    }
  }
  // 한 바퀴 돌았는데 남은 일이 없으면 '전부 끝남' 표시 → 다음부터는 한 줄만 읽고 끝
  if (!pending) {
    await env.DB.prepare("INSERT INTO settings (key, value) VALUES ('import:all', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value").bind(sig).run();
    doneSig = sig;
  }
}

async function importCase(env, origin, c) {
  // 이전 시도가 글은 넣고 끊긴 경우 → 같은 글이 이미 있으면 그 번호를 그대로 씀 (중복 방지)
  const date0 = /^\d{4}-\d{2}$/.test(c.date || '') ? c.date + '-01' : null;
  const dup = await env.DB.prepare('SELECT id FROM cases WHERE title = ? AND site = ? AND body = ? AND IFNULL(taken_at, \'\') = ? ORDER BY id LIMIT 1')
    .bind(String(c.title).slice(0, 120), String(c.site || '').slice(0, 80), String(c.body || '').slice(0, 5000), date0 || '').first();
  if (dup) return dup.id;
  const keys = [];
  for (const p of c.photos || []) {
    const res = await env.ASSETS.fetch(new Request(origin + '/' + String(p).replace(/^\/+/, '')));
    if (!res.ok) throw new Error('photo missing: ' + p);
    const bytes = new Uint8Array(await res.arrayBuffer());
    const key = `cases/${Date.now()}-${crypto.randomUUID().slice(0, 8)}.webp`;
    await env.PHOTOS.put(key, bytes, { httpMetadata: { contentType: 'image/webp', cacheControl: 'public, max-age=31536000, immutable' } });
    keys.push(key);
  }
  if (!keys.length) throw new Error('no photos');
  const cat = CATS[c.category] ? c.category : 'fl';
  const date = /^\d{4}-\d{2}$/.test(c.date || '') ? c.date + '-01' : null;
  // 꼬리표: manifest에 tags가 있으면 그대로, 없으면 글로 추측
  const tags = packTags(Array.isArray(c.tags) ? c.tags : inferTags([c.title, c.site, c.body].join(' '), cat));
  // sink: 목록 맨 뒤로 (날짜·현장 기록이 없는 제품 사진 등) → pinned = -1
  const row = await env.DB.prepare('INSERT INTO cases (created_at, title, sub, site, body, note, category, photo_key, taken_at, visible, tags, pinned) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
    .bind(kst(), String(c.title).slice(0, 120), '', String(c.site || '').slice(0, 80), String(c.body || '').slice(0, 5000), c.note ? String(c.note).slice(0, 300) : null, cat, keys[0], date, c.visible === false ? 0 : 1, tags, c.sink ? -1 : 0).run();
  const id = row.meta.last_row_id;
  await env.DB.batch(keys.map((k, i) => env.DB.prepare('INSERT INTO case_photos (case_id, photo_key, sort) VALUES (?, ?, ?)').bind(id, k, i)));
  return id;
}

const MAX_CASE_PHOTOS = 9;
// 이미 올린 글 하나에 사진을 더함. 글이 없으면 null. 끊겨도 같은 사진을 두 번 더하지 않도록 더한 파일 목록(added)을 매번 남김.
async function addPhotosTo(env, origin, t, key, prev) {
  const id = await caseIdOf(env, t.ref);
  if (!id) return null;
  const row = await env.DB.prepare('SELECT id, visible, title FROM cases WHERE id = ?').bind(id).first();
  if (!row) return null;
  const added = Array.isArray(prev.added) ? prev.added.slice() : [];
  const have = await env.DB.prepare('SELECT COUNT(*) n, IFNULL(MAX(sort), -1) m FROM case_photos WHERE case_id = ?').bind(id).first();
  let count = have.n, sort = have.m;
  let skippedFull = 0;
  for (const p of t.photos || []) {
    if (added.includes(p)) continue;
    if (count >= MAX_CASE_PHOTOS) { skippedFull++; continue; }
    const res = await env.ASSETS.fetch(new Request(origin + '/' + String(p).replace(/^\/+/, '')));
    if (!res.ok) throw new Error('photo missing: ' + p);
    const bytes = new Uint8Array(await res.arrayBuffer());
    const k = `cases/${Date.now()}-${crypto.randomUUID().slice(0, 8)}.webp`;
    await env.PHOTOS.put(k, bytes, { httpMetadata: { contentType: 'image/webp', cacheControl: 'public, max-age=31536000, immutable' } });
    sort++; count++;
    await env.DB.prepare('INSERT INTO case_photos (case_id, photo_key, sort) VALUES (?, ?, ?)').bind(id, k, sort).run();
    added.push(p);
    await env.DB.prepare('UPDATE settings SET value = ? WHERE key = ?').bind(JSON.stringify({ state: 'running', t: Date.now(), added }), key).run();
  }
  return { id, added, n: added.length, visible: row.visible ? 1 : 0, full: skippedFull };
}

// 관리자 화면용: 준비된 설치사례가 몇 건 올라갔는지
export async function importStatus(request, env) {
  const manifest = await loadManifest(request, env);
  const st = { total: 0, done: 0, failed: 0, waiting: 0, batches: [] };
  if (!manifest) return st;
  await ensureSchema(env);
  const { results } = await env.DB.prepare("SELECT key, value FROM settings WHERE key LIKE 'import:%'").all();
  const map = {};
  for (const r of results) map[r.key] = r.value;
  for (const b of manifest.batches || []) {
    const n = (b.cases || []).length;
    if (!n) continue;
    let left = 0;
    for (let i = 0; i < n; i++) {
      let v = {};
      try { v = JSON.parse(map[`import:${b.id}:${i}`] || '{}'); } catch {}
      st.total++;
      if (v.state === 'done') st.done++;
      else if (v.state === 'failed') st.failed++;
      else { st.waiting++; left++; }
    }
    if (left) st.batches.push(b.id + ' (' + left + '건)');
  }
  // 이미 올린 글에 사진 더하기 현황 (공개 글에 더한 것은 따로 알림)
  st.photoAdds = [];
  for (const b of manifest.batches || []) {
    const list = b.addPhotos || [];
    for (let j = 0; j < list.length; j++) {
      let v = {};
      try { v = JSON.parse(map[`import:${b.id}:ap${j}`] || '{}'); } catch {}
      st.total++;
      if (v.state === 'done') { st.done++; st.photoAdds.push({ ref: list[j].ref, n: v.n || 0, visible: !!v.visible }); }
      else if (v.state === 'failed') st.failed++;
      else { st.waiting++; st.batches.push(b.id + ' (사진 더하기)'); }
    }
  }
  return st;
}

// 관리자 버튼: 약 8초 동안 올릴 수 있는 만큼 올리고 현황을 돌려줌 (화면이 남은 게 없을 때까지 반복 호출)
export async function runImportsNow(request, env) {
  await runImports(request, env, true);
  return importStatus(request, env);
}
