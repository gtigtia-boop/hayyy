'use strict';
const $ = s => document.querySelector(s), E = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
if (!window.Z || !window.META) { document.body.innerHTML = '<p style="padding:24px">자료 파일(data/data.js)을 읽지 못했습니다. <b>자료_갱신.bat</b>을 더블클릭한 뒤 다시 열어 주세요.</p>'; throw new Error('no data'); }
const SG = ['', '후보지·예정', '구역 지정', '추진위원회', '조합설립', '사업시행인가', '관리처분·이주', '착공', '준공'];
const KN = ['재개발', '후보지', '모아타운'], KL = ['정비구역(공식 자료)', '신통·공공재개발 후보지', '모아타운·소규모 관리지역'];
const won = v => { if (v == null) return '-'; v = Math.round(v); if (v < 10000) return v.toLocaleString() + '만원'; const a = Math.floor(v / 10000), b = Math.round(v % 10000 / 100) * 100; return b === 10000 ? (a + 1).toLocaleString() + '억' : a.toLocaleString() + '억' + (b ? ' ' + b.toLocaleString() + '만' : ''); };
const man = v => v == null ? '-' : Math.round(v / 10) * 10 >= 10000 ? won(v) : (Math.round(v / 10) * 10).toLocaleString() + '만원';
const cm = v => v == null ? '-' : v.toLocaleString(), pc = v => v == null ? '-' : (v > 0 ? '+' : '') + (v * 100).toFixed(1) + '%';
const dt = n => { n = String(n); return n.slice(0, 4) + '.' + n.slice(4, 6) + '.' + n.slice(6); };
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('redev_' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('redev_' + k, JSON.stringify(v)); return true; } catch { return false; } } };
const fix = id => { if (Z.some(z => z.id === id)) return id; const [c, , ad] = id.split('|'); return Z.find(z => z.c === c && z.ad === ad)?.id || id; };   // 이름이 바뀐 구역의 관심·메모 이어받기
let favs = new Set(store.get('fav', []).map(fix)), memos = Object.fromEntries(Object.entries(store.get('memo', {})).map(([k, v]) => [fix(k), v])), sel = null, shown = [];
let cmp = store.get('cmp', []).map(fix).filter(id => Z.some(z => z.id === id)).slice(0, 4), cmpOn = false;
const apt = z => z.ty === '아파트 재건축', pr = z => P[z.c + '|' + z.d], val = z => apt(z) ? null : pr(z)?.lp, place = z => [z.c, z.gu, z.d].filter(Boolean).join(' ');
const lastD = z => (z.hist || []).map(h => h[1]).sort().pop() || '';
for (const [i, z] of Z.entries()) { z.i = i; z.ki = KN.indexOf(z.k); z.s = (z.nm + '/' + (z.al || '') + '/' + z.ad + place(z) + (z.tags || []).join('') + z.ty).replace(/\s/g, ''); z.ld = lastD(z); }
// 마지막 진행 기록이 자료 기준일에서 몇 달 지났는지 (기록이 없으면 null)
const ago = z => { const b = META.built.split('-'), d = z.ld.split('-'); return z.ld ? (b[0] - d[0]) * 12 + (parseInt(b[1]) - (d[1] || 1)) - (d[2] && parseInt(b[2]) < +d[2] ? 1 : 0) : null; };
const agoT = n => n == null ? '날짜 기록 없음' : n < 1 ? '1개월 안' : n < 12 ? n + '개월 전' : Math.floor(n / 12) + '년' + (n % 12 ? ' ' + n % 12 + '개월' : '') + ' 전';
$('#asof').textContent = `서울 ${META.seoul} · 경기 ${META.gg} · 후보지·모아타운 ${META.cand}까지 확인 · 빌라 계약일 ${dt(META.last)}까지`;

// ── 조건
const SEO = new Set(Object.entries(REG).filter(([k]) => k < '2').map(([, r]) => r.n)), cities = [...new Set(Z.map(z => z.c))];
const cnt = f => Z.filter(f).length, by = (a, b) => a.localeCompare(b, 'ko');
const live = z => z.sg < 8;
$('#city').innerHTML = `<option value="">서울·경기 전체</option><option value="S">서울 전체</option><option value="G">경기 전체</option><optgroup label="서울">${cities.filter(c => SEO.has(c)).sort(by).map(c => `<option>${c}</option>`).join('')}</optgroup><optgroup label="경기">${cities.filter(c => !SEO.has(c)).sort(by).map(c => `<option>${c}</option>`).join('')}</optgroup>`;
const KF = { sin: ['신속통합기획 (재개발)', z => /^신통/.test(z.ty) || (z.tags || []).includes('신통기획')], moa: ['모아타운·소규모 관리지역', z => z.k === '모아타운'], gong: ['공공재개발·공공 시행', z => z.ty === '공공재개발' || (z.tags || []).some(t => /공공/.test(t))], jaechok: ['재정비촉진(뉴타운)', z => (z.tags || []).includes('재정비촉진(뉴타운)')], re: ['재건축 전체', z => /재건축/.test(z.ty)], re1: ['단독주택 재건축', z => z.ty === '단독주택 재건축'], home: ['주택 재개발 구역', z => z.ty === '주택 재개발'], city: ['도심(상업지역) 재개발', z => z.ty === '도심 재개발'] };
$('#kind').innerHTML = '<option value="">사업 종류 전체</option>' + Object.entries(KF).map(([k, v]) => `<option value="${k}">${v[0]}</option>`).join('');
$('#stage').innerHTML = '<option value="">추진 중 전체</option>' + SG.slice(1).map((s, i) => `<option value="${i + 1}">${s}${i === 7 ? '(경기만)' : ''}</option>`).join('') + '<option value="all">준공 포함 전체</option>';
let mine = false, fav = false;
function pass(z, noStage) {
  const q = $('#q').value.replace(/\s/g, ''), c = $('#city').value, k = $('#kind').value, s = $('#stage').value, p = $('#price').value;
  if (q && !z.s.includes(q) && !(/\d구역$/.test(q) && new RegExp(q.slice(0, -2).replace(/[^가-힣\w]/g, '\\$&') + '(?![\\d-])').test(z.s))) return false;
  if (c === 'S' ? !SEO.has(z.c) : c === 'G' ? SEO.has(z.c) : c && z.c !== c) return false;
  if (k && !KF[k][1](z)) return false;
  if (!noStage && (s === '' ? !fav && !live(z) : s !== 'all' && z.sg !== +s)) return false;
  if (p) { const v = val(z), [a, b] = p.split('-'); if (v == null || v < +a || v >= +b) return false; }
  const mv = +$('#move').value; if (mv) { const n = ago(z); if (n == null || (mv > 0 ? n >= mv : n < -mv)) return false; }
  if (mine && !(z.c === '동작구' && ['사당동', '동작동', '상도동', '흑석동'].includes(z.d) || z.c === '서초구' && ['방배동', '반포동', '양재동'].includes(z.d) || z.c === '관악구' && z.d === '남현동')) return false;
  return !fav || favs.has(z.id);
}
const SO = { late: (a, b) => (b.sg % 8) - (a.sg % 8) || b.ld.localeCompare(a.ld), early: (a, b) => a.sg - b.sg, new: (a, b) => b.ld.localeCompare(a.ld), lpa: (a, b) => (val(a) ?? 1e9) - (val(b) ?? 1e9), lpd: (a, b) => (val(b) ?? -1) - (val(a) ?? -1), name: (a, b) => a.nm.localeCompare(b.nm, 'ko', { numeric: true }), pl: (a, b) => (b.pl || 0) - (a.pl || 0) };
function apply(keep) {
  shown = Z.filter(z => pass(z)).sort(SO[$('#sort').value]);
  $('#cnt').textContent = shown.length.toLocaleString() + '곳';
  $('#list').innerHTML = shown.length ? shown.map(z => { const p = pr(z); return `<button class="row${z === sel ? ' on' : ''}" data-id="${E(z.id)}"><span><i class="dot k${z.ki}"></i><b>${E(z.nm)}</b> ${favs.has(z.id) ? '★' : ''}</span><span><b>${E(z.st)}</b></span><span><small>${E(place(z))} · ${E(z.ty)}${z.pl ? ' · 계획 ' + cm(z.pl) + '세대' : ''}</small></span><span><small>${apt(z) ? z.me?.[3] ? '이 아파트 3.3㎡ ' + man(z.me[3]) : '가격 자료 부족' : p?.lp ? '빌라 땅 3.3㎡ ' + man(p.lp) : '가격 자료 부족'}</small></span></button>`; }).join('') : `<p class="note" style="padding:12px">${fav && !favs.size ? '아직 관심 구역이 없습니다. 구역을 열고 ☆ 관심 추가를 눌러 주세요.' : '조건에 맞는 구역이 없습니다. 조건을 줄여 보세요.'}</p>`;
  dots(); if (!sel && !keep) cmpOn ? compare() : home();
}

// ── 지도
const sv = $('#map'), NS = 'http://www.w3.org/2000/svg';
sv.innerHTML = '<g>' + Object.values(REG).map(r => `<path d="${r.d}"/>`).join('') + '</g><g id="lb"></g><g id="dt"></g>';
let vw = { x: 0, y: 0, k: 1 };
const box = () => sv.getBoundingClientRect();
function fit(x0, y0, x1, y1) { const b = box(), k = Math.min(b.width / (x1 - x0), b.height / (y1 - y0)) || 1; vw = { k, x: (x0 + x1) / 2 - b.width / 2 / k, y: (y0 + y1) / 2 - b.height / 2 / k }; view(); }
function view() {
  const b = box(); if (!b.width) return;
  sv.setAttribute('viewBox', `${vw.x} ${vw.y} ${b.width / vw.k} ${b.height / vw.k}`);
  $('#lb').innerHTML = Object.entries(REG).filter(([c]) => c < '2' ? vw.k > 2.6 : vw.k > .9).map(([, r]) => `<text x="${r.c[0]}" y="${r.c[1]}" font-size="${11 / vw.k}">${r.n.split(' ').pop()}</text>`).join('');
  const r = Math.min(7, 3.6 + vw.k * .5) / vw.k; for (const c of $('#dt').children) c.setAttribute('r', c.classList.contains('on') ? r * 1.5 : r);
}
function dots() { $('#dt').innerHTML = shown.filter(z => z !== sel).concat(sel ? [sel] : []).map(z => `<circle class="k${z.ki}${z === sel ? ' on' : ''}" cx="${z.x}" cy="${z.y}" data-i="${z.i}"/>`).join(''); view(); }
function zoom(f, px, py) { const k = Math.max(.4, Math.min(40, vw.k * f)); vw.x += px / vw.k - px / k; vw.y += py / vw.k - py / k; vw.k = k; view(); }
const seoul = () => fit(325, 520, 545, 725), all = () => fit(90, 0, 900, 1145);
$('#zoom').onclick = e => { const z = e.target.dataset.z, b = box(); if (z) zoom(+z, b.width / 2, b.height / 2); };
$('#zseoul').onclick = seoul; $('#zall').onclick = all;
sv.addEventListener('wheel', e => { e.preventDefault(); const b = box(); zoom(e.deltaY < 0 ? 1.25 : .8, e.clientX - b.left, e.clientY - b.top); }, { passive: false });
const ptr = new Map(); let moved = 0;
sv.onpointerdown = e => { ptr.set(e.pointerId, [e.clientX, e.clientY]); if (ptr.size === 1) moved = 0; };
sv.onpointermove = e => {
  const o = ptr.get(e.pointerId), tip = $('#tip');
  if (!o) { const i = e.target.dataset?.i; tip.hidden = i == null; if (i != null) { const z = Z[i], b = box(); tip.innerHTML = `<b>${E(z.nm)}</b><br>${E(place(z))}<br>${E(z.st)}${val(z) ? ' · 땅 3.3㎡ ' + man(val(z)) : apt(z) && z.me?.[3] ? ' · 3.3㎡ ' + man(z.me[3]) : ''}`; tip.style.left = Math.max(4, Math.min(e.clientX - b.left + 12, b.width - 200)) + 'px'; tip.style.top = Math.min(e.clientY - b.top + 12, b.height - 80) + 'px'; } return; }
  const n = [e.clientX, e.clientY];
  if (ptr.size === 2) { const m = [...ptr.entries()].find(([k]) => k !== e.pointerId)[1], b = box(), d0 = Math.hypot(o[0] - m[0], o[1] - m[1]), d1 = Math.hypot(n[0] - m[0], n[1] - m[1]); if (d0 > 0) zoom(d1 / d0, (n[0] + m[0]) / 2 - b.left, (n[1] + m[1]) / 2 - b.top); moved = 9; }
  else { moved += Math.hypot(n[0] - o[0], n[1] - o[1]); if (moved > 4) { sv.setPointerCapture(e.pointerId); vw.x -= (n[0] - o[0]) / vw.k; vw.y -= (n[1] - o[1]) / vw.k; view(); } }
  ptr.set(e.pointerId, n);
};
sv.onpointerup = e => { ptr.delete(e.pointerId); const i = e.target.dataset?.i; if (moved <= 4 && i != null) open(Z[i]); };
sv.onpointercancel = e => ptr.delete(e.pointerId); sv.onpointerleave = () => { $('#tip').hidden = true; };
$('#legend').innerHTML = KL.map((k, i) => `<span><i class="dot k${i}"></i>${k}</span>`).join('');

// ── 첫 화면
const CAUTION = `<div class="warn"><p><b>사기 전에 꼭 확인하세요</b></p><ul><li><b>권리산정기준일</b>: 이날 이후 새로 지었거나 쪼갠 빌라는 새 아파트를 못 받고 현금으로 정산될 수 있습니다.</li><li><b>토지거래허가구역</b>: 신통기획 후보지는 허가구역으로 지정됩니다. 허가 없이 맺은 계약은 효력이 없습니다.</li><li><b>조합원 지위 양도 제한</b>: 규제지역에서는 단계에 따라 집을 사도 조합원이 되지 못할 수 있습니다.</li><li><b>후보지 취소</b>: 반대가 많으면 취소되기도 합니다. 구청 정비사업 부서에 현재 상태를 물어보세요.</li></ul></div>`;
function home() {
  const F = Z.filter(z => pass(z, true)), n = f => F.filter(f).length, S = SG.map((_, i) => n(z => z.sg === i)), mx = Math.max(...S, 1);
  const cs = Object.entries(CP).filter(([c, p]) => p.lp && F.some(z => z.c === c && live(z))).map(([c, p]) => [c, p, F.filter(z => z.c === c && live(z)).length]).sort((a, b) => b[1].lp - a[1].lp);
  $('#detail').innerHTML = `<h2>한눈에 보기</h2><p class="sub">왼쪽 지도나 목록에서 구역을 누르면 단계, 가격, 주변 시세가 나옵니다. 숫자는 위에서 고른 조건을 따릅니다.</p>
  <div class="tiles">${[['추진 중인 곳', n(live), '준공 제외'], ['신속통합기획', n(z => live(z) && KF.sin[1](z)), '재개발 후보지 포함'], ['모아타운·관리지역', n(z => z.k === '모아타운'), '소규모 묶음 정비'], ['관리처분·착공', n(z => z.sg === 6 || z.sg === 7), '이주·공사 단계']].map(t => `<div class="tile"><span>${t[0]}</span><b>${cm(t[1])}곳</b><small>${t[2]}</small></div>`).join('')}</div>
  <h3>진행 단계별 구역 수</h3>${SG.slice(1).map((s, i) => `<button class="bar" data-sg="${i + 1}" title="${s} 구역만 보기"><span>${s}</span><u><em style="width:${S[i + 1] / mx * 82}%"></em>${S[i + 1]}</u></button>`).join('')}
  <p class="note">막대를 누르면 그 단계만 봅니다. 서울 공식 자료에는 준공 구역이 없어 준공은 경기만 셉니다. 건축심의는 조합설립에 넣었습니다.</p>
  <h3>지역별 오래된 빌라 땅값</h3><p class="note">최근 1년 매매, 지은 지 20년 넘은 연립·다세대의 대지지분 3.3㎡당 중간값입니다. 구역 안팎을 모두 포함한 시·구 전체 값입니다.</p>
  ${cs.length ? `<div class="scroll"><table><thead><tr><th>지역</th><th>땅 3.3㎡당</th><th>1년 변화</th><th>거래</th><th>추진 구역</th></tr></thead><tbody>${cs.map(([c, p, k]) => `<tr><td><button data-city="${c}">${c}</button></td><td>${man(p.lp)}</td><td>${pc(p.ch)}</td><td>${cm(p.ln)}건</td><td>${k}곳</td></tr>`).join('')}</tbody></table></div>` : '<p class="note">조건에 맞는 가격 자료가 없습니다.</p>'}
  ${CAUTION}
  <h3>사업 종류 쉽게 보기</h3><ul><li><b>주택 재개발</b>: 낡은 주택가를 헐고 아파트 단지와 도로·공원을 함께 짓습니다. 조합을 만들어 추진합니다.</li><li><b>재건축</b>: 도로 같은 기반시설이 괜찮은 곳의 낡은 아파트나 단독주택을 다시 짓습니다. 방배5·13·14·15구역은 단독주택 재건축입니다. 재개발과 달리 조합 설립에 동의한 사람만 조합원이 됩니다.</li><li><b>신속통합기획</b>: 서울시가 계획 단계부터 도와 구역 지정을 2년 안에 끝내려는 방식입니다. 후보지 선정 → 기획 확정 → 구역 지정 순으로 갑니다.</li><li><b>공공재개발</b>: LH나 SH가 시행에 참여합니다. 용적률을 더 주고 일부를 공공임대로 냅니다.</li><li><b>모아타운</b>: 10만㎡ 안쪽의 빌라촌을 묶고, 그 안에서 작은 단위(모아주택)로 나눠 짓습니다. 추진위와 관리처분 단계가 없어 절차가 짧습니다.</li><li><b>재정비촉진(뉴타운)</b>: 넓은 지역을 여러 구역으로 나눠 함께 정비합니다.</li></ul>
  <h3>이 자료에 없는 것</h3><ul><li>서울시 발표 기준 모아타운은 137곳(2026년 8월)인데 이 화면에는 원문에서 확인한 ${META.nmoa}곳만 있습니다.</li><li>신통기획 후보지는 보도자료로 확인한 ${META.nsin}곳입니다. 발표 뒤 취소된 곳이 남아 있을 수 있습니다.</li><li>취소를 확인한 곳은 뺐습니다: 수유동 170-1, 남가좌동 337-8, 금호동 1109, 연건동 305(재개발), 도림동 247-48, 신당동 122-3(모아타운).</li><li>경기도 소규모 관리지역은 11곳 중 부천 4곳만 있습니다. 주거환경개선사업은 넣지 않았습니다.</li><li>재건축은 서울시·경기도 공식 현황에 있는 곳만 있습니다. 추진위 전 단계에서 자문만 받는 아파트는 빠져 있습니다.</li><li>매물 호가, 감정가, 조합원 분담금은 없습니다.</li></ul>`;
}

// ── 비교
function cmpBtn() { $('#cmp').textContent = '구역 비교' + (cmp.length ? ` (${cmp.length})` : ''); $('#cmp').setAttribute('aria-pressed', cmpOn); }
function setCmp(id) { cmp = cmp.includes(id) ? cmp.filter(i => i !== id) : cmp.length < 4 ? [...cmp, id] : cmp; store.set('cmp', cmp); cmpBtn(); }
function compare() {
  sel = null; cmpOn = true; cmpBtn(); const C = cmp.map(id => Z.find(z => z.id === id)), D = $('#detail');
  const stars = [...favs].map(id => Z.find(z => z.id === id)).filter(z => z && !cmp.includes(z.id));
  const hu = (z, k) => z[k] ? cm(z[k]) : '-', R = [
    ['위치', z => place(z)], ['사업 종류', z => z.ty], ['현재 단계', z => z.st], ['마지막 기록', z => z.ld ? z.ld.replace(/-/g, '.') + ' (' + agoT(ago(z)) + ')' : agoT(null)],
    ['기존 세대', z => hu(z, 'old')], ['계획 세대', z => hu(z, 'pl')], ['토지등소유자', z => hu(z, 'own')], ['조합원', z => hu(z, 'mem')], ['계획 용적률', z => z.fn || '-'],
    ['권리산정기준일', z => z.right || '확인 못 함'], ['동 전체 빌라 땅 3.3㎡당', z => apt(z) ? '해당 없음' : man(pr(z)?.lp)], ['빌라 땅값 1년 변화', z => apt(z) ? '해당 없음' : pc(pr(z)?.ch)],
    ['동 전체 빌라 매매가', z => apt(z) ? '해당 없음' : won(pr(z)?.p)], ['이 아파트 3.3㎡당', z => apt(z) ? man(z.me?.[3] || null) : '해당 없음'], ['주변 새 아파트 3.3㎡당', z => man(z.am)], ['내 메모', z => memos[z.id] || '-']];
  D.innerHTML = `<div class="top"><h2>구역 비교</h2><div>${C.length ? '<button id="cclr">모두 빼기</button> ' : ''}<button id="cback">한눈에 보기</button></div></div>
  ${C.length ? `<div class="scroll"><table class="cmp"><thead><tr><th>항목</th>${C.map(z => `<th><button class="lk" data-id="${E(z.id)}">${E(z.nm)}</button><br><button class="out" data-out="${E(z.id)}" aria-label="${E(z.nm)} 비교에서 빼기">빼기</button></th>`).join('')}</tr></thead><tbody>${R.map(([n, f]) => `<tr><td>${n}</td>${C.map(z => `<td>${E(f(z))}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
  <p class="note">빌라 가격은 구역 안이 아니라 동 전체 거래입니다. 같은 동의 구역끼리는 값이 같습니다. 빌라 땅값은 대지지분, 아파트는 전용면적 기준이라 서로 바로 비교할 수 없습니다.</p>` : '<p>아직 담은 구역이 없습니다. 구역을 열고 <b>+ 비교에 담기</b>를 누르세요. 네 곳까지 담을 수 있습니다.</p>'}
  ${stars.length && C.length < 4 ? `<h3>관심 구역에서 담기</h3><div class="links">${stars.map(z => `<button data-add="${E(z.id)}">+ ${E(z.nm)}</button>`).join('')}</div>` : ''}`;
  document.querySelectorAll('.row.on').forEach(r => r.classList.remove('on')); dots();
}

// ── 상세
function open(z, keep) {
  cmpOn = false; cmpBtn();
  sel = z; const p = apt(z) ? null : pr(z), m = z.me, D = $('#detail'), moa = z.k === '모아타운';
  const steps = moa ? ['대상지 선정', '관리계획 통과', '조합설립', '사업시행', '착공'] : SG.slice(1), now = moa ? Math.min(z.sg, 2) : z.sg;
  const own = p?.rec.filter(r => z.j && r[6].split('-')[0] === z.j.split('-')[0]).length;
  const facts = [['위치', z.ad], ['구역 면적', z.ar && cm(z.ar) + '㎡'], ['기존 세대(가구)', z.old && cm(z.old)], ['계획 세대', z.pl && cm(z.pl)], [SEO.has(z.c) ? '분양' : '일반분양', z.sale && cm(z.sale)], ['임대', z.rent && cm(z.rent)], ['토지등소유자', z.own && cm(z.own) + '명'], ['조합원', z.mem && cm(z.mem) + '명'], ['기존 용적률', z.fo], ['계획 용적률', z.fn], ['권리산정기준일', z.right], ['담당 부서 전화', z.tel]].filter(f => f[1]);
  const q = encodeURIComponent, area = `${z.c} ${z.d || ''} ${z.nm.replace(/\(.*?\)/g, '')}`, sib = Z.filter(o => o !== z && o.d && o.d === z.d && o.c === z.c && live(o));
  const srcs = { S: ['서울시 정비사업 추진현황(' + META.seoul + ')', 'https://data.seoul.go.kr/dataList/OA-22856/F/1/datasetView.do'], G: ['경기도 정비사업 추진 현황(' + META.gg + ')', 'https://www.gg.go.kr/opendata/openDataBoard.do?boardIdx=wXB'], C: ['선정·심의 발표 원문', z.u] }[z.src];
  D.innerHTML = `<div class="top"><div><h2>${E(z.nm)}</h2><p class="sub">${E(place(z))}${z.al ? ' · 다른 이름: ' + E(z.al) : ''}</p></div><div><button id="fv" aria-pressed="${favs.has(z.id)}">${favs.has(z.id) ? '★ 관심 해제' : '☆ 관심 추가'}</button> <button id="cadd" aria-pressed="${cmp.includes(z.id)}"${cmp.length > 3 && !cmp.includes(z.id) ? ' disabled title="네 곳까지 담을 수 있습니다"' : ''}>${cmp.includes(z.id) ? '비교에서 빼기' : cmp.length > 3 ? '비교 가득 참 (4곳)' : '+ 비교에 담기'}</button> <button id="back">한눈에 보기</button> <button id="tolist" class="phone">↑ 목록으로</button></div></div>
  <span class="tag">${E(z.ty)}</span>${(z.tags || []).map(t => `<span class="tag">${E(t)}</span>`).join('')}
  <ol class="steps">${steps.map((s, i) => `<li class="${i + 1 < now ? 'did' : i + 1 === now ? 'now' : ''}">${s}</li>`).join('')}</ol>
  <p><b>현재: ${E(z.st)}</b>${z.memo ? ` <span class="sub">${E(z.memo)}</span>` : ''}</p>
  ${live(z) && ago(z) >= 36 ? `<div class="warn"><p><b>마지막 진행 기록이 ${agoT(ago(z))}입니다.</b> 이 자료에 그 뒤 기록이 없습니다. 사업이 멈췄는지 구청이나 조합에 물어보세요.</p></div>` : ''}
  ${apt(z) ? `<div class="tiles">
   <div class="tile"><span>이 아파트 3.3㎡당</span><b>${man(m?.[3] || null)}</b><small>${m?.[3] ? `최근 1년 ${m[7]}건 중간값` : '최근 1년 거래 없음'}</small></div>
   <div class="tile"><span>1년 변화</span><b>${pc(m?.[6])}</b><small>${m?.[6] != null ? '매매 기준' : '비교할 거래 부족'}</small></div>
   <div class="tile"><span>대표 매매가</span><b>${won(m?.[5] || null)}</b><small>${m?.[5] ? `전용 ${m[4]}㎡` : '거래 없음'}</small></div>
   <div class="tile"><span>주변 새 아파트 3.3㎡당</span><b>${man(z.am)}</b><small>${z.am ? '1.5km 안, 10년 이내 준공' : '1.5km 안 비교 단지 부족'}</small></div></div>
  <p class="note">${m ? `같은 번지의 <b>${E(m[0])}</b>(${m[1]}년 준공, ${cm(m[2])}세대) 기준입니다. 구역에 다른 단지가 함께 있으면 그 가격은 빠져 있습니다.` : '아파트 시세 프로그램에서 같은 번지의 단지를 찾지 못했습니다.'} 가격은 전용면적 기준입니다.</p>` : `<div class="tiles">
   <div class="tile"><span>${E(z.d || z.c)} 빌라 땅 3.3㎡당</span><b>${man(p?.lp)}</b><small>${p?.lp ? `20년 넘은 빌라 ${p.ln}건 중간값` : '최근 1년 거래 5건 미만'}</small></div>
   <div class="tile"><span>1년 변화</span><b>${pc(p?.ch)}</b><small>${p?.ch != null ? '땅 3.3㎡당 기준' : '비교할 거래 부족'}</small></div>
   <div class="tile"><span>빌라 매매가</span><b>${won(p?.p)}</b><small>${p?.n ? `최근 1년 ${cm(p.n)}건 중간값` : '최근 1년 거래 없음'}</small></div>
   <div class="tile"><span>주변 새 아파트 3.3㎡당</span><b>${man(z.am)}</b><small>${z.am ? '1.5km 안, 10년 이내 준공' : '1.5km 안 비교 단지 부족'}</small></div></div>
  <p class="note">가격은 구역 안이 아니라 <b>${E(z.d || '해당 동')} 전체</b> 거래입니다. 공개 자료에 구역 경계가 없기 때문입니다. 새 아파트는 전용면적 기준이라 빌라 땅값과 바로 비교할 수 없습니다.</p>`}
  ${z.right ? `<div class="warn"><p><b>권리산정기준일 ${E(z.right)}</b></p><p>이날 이후 새로 짓거나 나눈 빌라는 새 아파트를 못 받을 수 있습니다. 건물 준공일과 등기일을 확인하세요.</p></div>` : z.sg <= 2 ? '<div class="warn"><p><b>권리산정기준일을 확인하지 못했습니다.</b> 계약 전에 구청에 물어보세요.</p></div>' : ''}
  <h3>구역 정보</h3><dl>${facts.map(f => `<div><dt>${f[0]}</dt><dd>${E(f[1])}</dd></div>`).join('')}</dl>
  ${z.hist?.length ? `<h3>진행 기록</h3><div class="scroll"><table><tbody>${z.hist.map(h => `<tr><td>${E(h[0])}</td><td>${h[1].replace(/-/g, '.')}</td></tr>`).join('')}</tbody></table></div><p class="note">후보지·모아타운의 확정·통과 날짜는 발표일입니다.</p>` : ''}
  ${p?.q.some(c => c[1]) ? `<h3>${E(z.d)} 빌라 땅값 흐름</h3><p class="note">20년 넘은 빌라, 대지지분 3.3㎡당 분기별 중간값(3건 이상인 분기만)</p><div id="chart"></div>` : ''}
  ${p?.rec.length ? `<h3>${E(z.d)} 최근 빌라 매매</h3><div class="scroll"><table><thead><tr><th>계약일</th><th>가격</th><th>전용</th><th>대지지분</th><th>땅 3.3㎡당</th><th>층</th><th>준공</th><th>번지</th></tr></thead><tbody>${p.rec.map(r => `<tr><td>${dt(r[0])}${r[7] ? ' 직거래' : ''}</td><td>${won(r[1])}</td><td>${r[2].toFixed(1)}㎡</td><td>${r[3] ? r[3].toFixed(1) + '㎡' : '-'}</td><td>${r[3] >= 5 ? man(r[1] / (r[3] / 3.305785)) : '-'}</td><td>${r[4]}</td><td>${r[5] || '-'}</td><td>${E(r[6])}</td></tr>`).join('')}</tbody></table></div><p class="note">${own ? `이 중 ${own}건은 구역 대표 번지와 본번이 같습니다. ` : ''}신고 기한이 30일이라 최근 거래는 더 늘거나 취소될 수 있습니다.</p>` : ''}
  ${z.ap?.length ? `<h3>주변 새 아파트</h3><div class="scroll"><table><thead><tr><th>단지</th><th>거리</th><th>준공</th><th>세대</th><th>3.3㎡당</th><th>대표 매매가</th></tr></thead><tbody>${z.ap.map(a => `<tr><td>${E(a[0])}</td><td>약 ${a[6]}km</td><td>${a[1]}</td><td>${cm(a[2])}</td><td>${man(a[3])}</td><td>${a[5] ? `${won(a[5])} (${a[4]}㎡)` : '-'}</td></tr>`).join('')}</tbody></table></div><p class="note">거리는 ${z.lo === 1 ? '대표 번지 근처' : '동 가운데'}에서 잰 대략값입니다.</p>` : ''}
  ${sib.length ? `<h3>${E(z.d)}의 다른 구역</h3><ul>${sib.map(o => `<li><button class="lk" data-id="${E(o.id)}">${E(o.nm)}</button> ${E(o.ty)}, ${E(o.st)}</li>`).join('')}</ul>` : ''}
  <h3>더 확인하기</h3><div class="links"><a href="${E(srcs[1])}" target="_blank" rel="noopener">${E(srcs[0])}</a>${z.u2 ? `<a href="${E(z.u2)}" target="_blank" rel="noopener">신통·공공재개발 발표</a>` : ''}<a href="https://search.naver.com/search.naver?where=news&query=${q(area + (/재건축/.test(z.ty) ? ' 재건축' : ' 재개발'))}" target="_blank" rel="noopener">뉴스 찾기</a><a href="https://map.naver.com/p/search/${q(z.c + ' ' + (z.d || '') + ' ' + (z.j || ''))}" target="_blank" rel="noopener">지도에서 보기</a>${SEO.has(z.c) ? '<a href="https://cleanup.seoul.go.kr/" target="_blank" rel="noopener">정비사업 정보몽땅</a>' : '<a href="https://www.gg.go.kr/onnuri/index.do" target="_blank" rel="noopener">경기도 정비사업 온누리</a>'}</div>
  ${z.lo > 1 ? `<p class="note">지도 위치는 ${z.lo === 2 ? '동' : '시·구'} 단위로 추정한 자리입니다.</p>` : '<p class="note">지도 위치는 대표 번지 근처로 추정한 자리입니다.</p>'}
  <h3>내 메모</h3><textarea id="memo" aria-label="내 메모" placeholder="방문 느낌, 중개사에게 들은 말, 확인할 점">${E(memos[z.id] || '')}</textarea><p class="note" id="ms">이 컴퓨터의 이 브라우저에만 저장됩니다.</p>`;
  if ($('#chart')) chart(p.q);
  $('#fv').onclick = () => { favs.has(z.id) ? favs.delete(z.id) : favs.add(z.id); store.set('fav', [...favs]); apply(true); open(z, true); };
  $('#cadd').onclick = () => { setCmp(z.id); open(z, true); };
  $('#tolist').onclick = () => $('#left').scrollIntoView();
  $('#back').onclick = () => { sel = null; apply(); D.scrollTop = 0; };
  $('#memo').oninput = e => { if (e.target.value.trim()) memos[z.id] = e.target.value; else delete memos[z.id]; $('#ms').textContent = store.set('memo', memos) ? '저장했습니다.' : '저장하지 못했습니다. 브라우저 설정을 확인해 주세요.'; };
  document.querySelectorAll('.row').forEach(r => r.classList.toggle('on', r.dataset.id === z.id)); dots();
  if (!keep) { D.scrollTop = 0; if (innerWidth <= 860) D.scrollIntoView(); }
}
function chart(q) {
  const W = 640, H = 210, L = 64, R = 14, T = 12, B = 26, v = q.map(c => c[1]).filter(Boolean), top = Math.max(...v), st = [200, 500, 1000, 2000, 5000, 10000, 20000].find(s => top / s <= 4.5) || 50000, mx = Math.ceil(top / st) * st;
  const x = i => L + (W - L - R) * i / (q.length - 1), y = n => T + (H - T - B) * (1 - n / mx); let d = '', pen = false;
  q.forEach((c, i) => { if (c[1]) { d += (pen ? 'L' : 'M') + x(i).toFixed(1) + ',' + y(c[1]).toFixed(1); pen = true; } else pen = false; });
  let g = ''; for (let n = 0; n <= mx; n += st) g += `<line x1="${L}" x2="${W - R}" y1="${y(n)}" y2="${y(n)}" stroke="var(--line)"/><text x="${L - 8}" y="${y(n) + 4}" text-anchor="end">${n ? n >= 10000 ? n / 10000 + '억' : n.toLocaleString() + '만' : 0}</text>`;
  const C = $('#chart');
  C.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="분기별 빌라 땅값 선 그래프" font-size="12" fill="var(--t2)">${g}${q.map((c, i) => i % 2 ? '' : `<text x="${x(i)}" y="${H - 6}" text-anchor="middle">${c[0].slice(2)}분기</text>`).join('')}<line id="cx" y1="${T}" y2="${H - B}" stroke="var(--t2)" visibility="hidden"/><path d="${d}" fill="none" stroke="var(--c1)" stroke-width="2"/>${q.map((c, i) => c[1] ? `<circle cx="${x(i)}" cy="${y(c[1])}" r="4" fill="var(--c1)" stroke="var(--s)" stroke-width="2"/>` : '').join('')}</svg><div class="ctip" hidden></div><details><summary>표로 보기</summary><table><thead><tr><th>분기</th><th>땅 3.3㎡당</th><th>거래</th></tr></thead><tbody>${q.map(c => `<tr><td>${c[0]}분기</td><td>${man(c[1])}</td><td>${c[2]}건</td></tr>`).join('')}</tbody></table></details>`;
  const s = C.querySelector('svg'), t = C.querySelector('.ctip'), cx = C.querySelector('#cx');
  s.onpointermove = e => { const b = s.getBoundingClientRect(), i = Math.max(0, Math.min(q.length - 1, Math.round(((e.clientX - b.left) / b.width * W - L) / (W - L - R) * (q.length - 1)))), c = q[i]; cx.setAttribute('x1', x(i)); cx.setAttribute('x2', x(i)); cx.setAttribute('visibility', 'visible'); t.hidden = false; t.innerHTML = `${c[0]}분기<br><b>${c[1] ? man(c[1]) : '거래 부족'}</b> (${c[2]}건)`; t.style.left = Math.min(x(i) / W * b.width + 10, b.width - 140) + 'px'; t.style.top = '8px'; };
  s.onpointerleave = () => { t.hidden = true; cx.setAttribute('visibility', 'hidden'); };
}

// ── 연결
const go = id => { const z = Z.find(z => z.id === id); if (z) open(z); };
$('#list').onclick = e => { const r = e.target.closest('.row'); if (r) go(r.dataset.id); };
$('#detail').onclick = e => {
  const t = e.target.closest('#cclr,#cback,[data-out],[data-add]');
  if (t) { if (t.id === 'cback') { cmpOn = false; cmpBtn(); home(); } else { if (t.id === 'cclr') { cmp = []; store.set('cmp', cmp); } else setCmp(t.dataset.out || t.dataset.add); compare(); } return; }
  const b = e.target.closest('[data-id],[data-sg],[data-city]'); if (!b) return; if (b.dataset.id) go(b.dataset.id); else { if (b.dataset.sg) $('#stage').value = b.dataset.sg; else $('#city').value = b.dataset.city; change(); } };
function change() { sel = null; cmpOn = false; cmpBtn(); apply(); const c = $('#city').value, L = c && c.length > 1 ? Object.values(REG).filter(r => r.n.split(' ')[0] === c) : []; if (c === 'S') seoul(); else if (c === 'G' || !c) return; else if (L.length) { const n = L.flatMap(r => r.d.match(/-?[\d.]+,-?[\d.]+/g).map(s => s.split(',').map(Number))), X = n.map(a => a[0]), Y = n.map(a => a[1]); fit(Math.min(...X) - 3, Math.min(...Y) - 3, Math.max(...X) + 3, Math.max(...Y) + 3); } }
for (const i of ['city', 'kind', 'stage', 'price', 'move']) $('#' + i).onchange = change;
$('#q').oninput = () => {
  sel = null; cmpOn = false; cmpBtn(); apply();
  if ($('#q').value.trim() && shown.length && shown.length <= 40) { const X = shown.map(z => z.x), Y = shown.map(z => z.y); fit(Math.min(...X) - 15, Math.min(...Y) - 15, Math.max(...X) + 15, Math.max(...Y) + 15); }   // 찾은 구역으로 지도 이동
}; $('#sort').onchange = () => apply(true);
$('#mine').onclick = e => { mine = !mine; e.target.setAttribute('aria-pressed', mine); change(); if (mine) fit(385, 635, 455, 685); };
$('#fav').onclick = e => { fav = !fav; e.target.setAttribute('aria-pressed', fav); change(); };
$('#reset').onclick = () => { for (const i of ['q', 'city', 'kind', 'stage', 'price', 'move']) $('#' + i).value = ''; mine = fav = false; $('#mine').setAttribute('aria-pressed', false); $('#fav').setAttribute('aria-pressed', false); change(); seoul(); };
$('#cmp').onclick = () => { if (cmpOn) { cmpOn = false; cmpBtn(); home(); } else { compare(); $('#detail').scrollTop = 0; if (innerWidth <= 860) $('#detail').scrollIntoView(); } };
const safe = v => { v = String(v ?? ''); return /^[=+\-@]/.test(v) && isNaN(v) ? "'" + v : v; };      // 엑셀이 수식으로 읽지 않게
const rows = () => {
  const H = ['이름', '지역', '사업 종류', '특징', '단계', '최근 기록일', '주소', '면적(㎡)', '기존 세대', '계획 세대', '권리산정기준일', '동 빌라 땅 3.3㎡당(만원)', '1년 변화', '동 빌라 매매 중간값(만원)', '재건축 단지 3.3㎡당(만원)', '주변 새 아파트 3.3㎡당(만원)', '내 메모'];
  return [H, ...shown.map(z => { const p = pr(z) || {}; return [z.nm, place(z), z.ty, (z.tags || []).join(', '), z.st, z.ld, z.ad, z.ar, z.old, z.pl, z.right, val(z), apt(z) || p.ch == null ? '' : (p.ch * 100).toFixed(1) + '%', apt(z) ? '' : p.p, z.me?.[3], z.am, memos[z.id]].map(v => v === 0 ? '' : v); })];
};
$('#csv').onclick = () => {
  const c = v => '"' + safe(v).replace(/"/g, '""') + '"', t = rows().map(r => r.map(c).join(',')).join('\r\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + t], { type: 'text/csv' })); a.download = `재개발현황_${META.built.slice(0, 10)}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
};
addEventListener('resize', view);
$('#copy').onclick = async e => {     // 엑셀에 바로 붙여 넣을 수 있게 탭으로 나눔
  const b = e.target, n = shown.length, t = rows().map(r => r.map(v => safe(v).replace(/\s+/g, ' ')).join('\t')).join('\n');
  try { await navigator.clipboard.writeText(t); b.textContent = n.toLocaleString() + '곳 복사됨'; } catch { b.textContent = '복사하지 못했습니다'; }
  setTimeout(() => { b.textContent = '표 복사'; }, 2500);
};
if (location.protocol !== 'file:') $('#csv').hidden = true;      // Claude 앱 안에서는 파일 저장이 막혀 있음
cmpBtn(); seoul(); apply();
// Claude에서 새 판이 올라와 화면이 다시 열려도 보던 조건·구역·메모를 되살림
{
  const F = ['q', 'city', 'kind', 'stage', 'price', 'sort', 'move'], hot = window.claude?.hot;
  hot?.snapshot?.(() => ({ f: F.map(i => $('#' + i).value), mine, fav, favs: [...favs], memos, cmp, cmpOn, sel: sel?.id }));
  hot?.ready?.(d => {
    if (!d?.f) return;
    F.forEach((i, n) => { $('#' + i).value = d.f[n] ?? ''; }); favs = new Set(d.favs); memos = d.memos || memos; mine = !!d.mine; fav = !!d.fav;
    $('#mine').setAttribute('aria-pressed', mine); $('#fav').setAttribute('aria-pressed', fav); cmp = d.cmp || cmp; const on = d.cmpOn; change(); if (d.sel) go(d.sel); else if (on) compare();
  });
}
