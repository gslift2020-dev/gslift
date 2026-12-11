// 하루 한 번 점검 — 업무앱 알림센터에 「3일 넘게 안 본 문의」·「사진 저장 공간 80%」를 알린다 (2026-12-11 과장 「남은 것들 모두」)
//  언제: wrangler.jsonc 의 cron (매일 한국시간 09:17). 방문자 요청과 무관 — 방문 1번당 DB 읽기·쓰기는 늘지 않는다.
//  D1 읽기 하루 1번: 문의 표에서 「신규」인 채 3일 지난 줄(최대 10건, 번호·접수 시각만). 쓰기 없음.
//  R2: 사진 목록(1000개씩)을 훑어 크기 합계만 계산 — 사진 1만 장이면 하루 10번 목록 조회(무료 한도 월 100만 번 안).
//  업무앱으로 보내는 것: 문의 번호·며칠째·사진 사용 비율뿐. 이름·전화·업체명·금액은 보내지 않는다(연결 약속 2번).
//  같은 알림이 반복돼도 업무앱 DB 가 번호·단계마다 한 번만 줄을 만든다(web_alert_signal, 0184).
import { kst } from './util.js';
import { erpConfigured, sendToErp, ERP_PAYLOAD_VERSION } from './erp.js';

export const STALE_DAYS = 3;
const QUOTA_BYTES = 10e9;   // R2 무료 10GB (1GB=10억 바이트로 잡아 조금 일찍 알림)
const PAGE = 1000;

export function alertPayload(alert, data) {
  return { v: ERP_PAYLOAD_VERSION, kind: 'alert', source: 'gslift.kr', alert, ...data };
}

// 「신규」인 채 3일 넘은 문의 → 알릴 목록 (days = 접수 뒤 지난 날수)
export function staleItems(rows, nowMs = Date.now()) {
  return (rows || []).map((r) => {
    const t = Date.parse(String(r.created_at).replace(' ', 'T') + '+09:00');
    return { inquiry_no: r.id, days: Number.isFinite(t) ? Math.max(STALE_DAYS, Math.floor((nowMs - t) / 86400e3)) : STALE_DAYS };
  });
}

export async function photoBytes(bucket) {
  let total = 0, count = 0, cursor;
  for (let i = 0; i < 200; i++) {                       // 최대 20만 장
    const l = await bucket.list({ limit: PAGE, cursor });
    for (const o of l.objects) { total += o.size || 0; count++; }
    if (!l.truncated) return { total, count, complete: true };
    cursor = l.cursor;
  }
  return { total, count, complete: false };
}

export async function runAlerts(env, nowMs = Date.now()) {
  const out = { stale: 0, quota: null, sent: [] };
  if (!erpConfigured(env)) return { ...out, skip: true };
  try {
    const { results } = await env.DB.prepare("SELECT id, created_at FROM inquiries WHERE status = 'new' AND created_at < ? ORDER BY id LIMIT 10")
      .bind(kst(-STALE_DAYS * 86400e3)).all();
    const items = staleItems(results, nowMs);
    out.stale = items.length;
    if (items.length) out.sent.push(['stale_inquiry', await sendToErp(env, alertPayload('stale_inquiry', { items }))]);
  } catch (e) { console.error('alerts stale', e); }
  try {
    if (env.PHOTOS) {
      const p = await photoBytes(env.PHOTOS);
      const percent = Math.round((p.total / QUOTA_BYTES) * 1000) / 10;
      out.quota = { percent, photos: p.count, complete: p.complete };
      if (percent >= 80) out.sent.push(['photo_quota', await sendToErp(env, alertPayload('photo_quota', { percent, used_gb: Math.round(p.total / 1e8) / 10 }))]);
    }
  } catch (e) { console.error('alerts photos', e); }
  return out;
}
