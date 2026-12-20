// Board overview for the ICARM rank lower bounds. Layout and calculations adapted from the
// Kaggle leaderboard page of arc-explainer (MIT, Copyright (c) 2025-2026 Mark Barney and contributors).
// The feed keeps one record per rational isomorphism class, so past states are rebuilt from the
// records that are still kept: a superseded record no longer counts on its original date.
window.createRankOverview = function ({esc, num, time, record}) {
  const DAY = 864e5, CUTS = [10, 100, 1000], WATCH_MAX = 6, KEY = 'qtrace:ranks:watch'
  const LINE = {top:'#192f3b', 10:'#c9971c', 100:'#0f8a7a', 1000:'#8b95a7'}
  const WATCH_COLORS = ['#2f6fb0','#c8433f','#7b4fb5','#d07a12','#11806a','#b0408a']
  const cutName = k => '상위 '+num(k)+' 컷'
  const day = ms => new Date(ms).toISOString().slice(0,10)
  const short = ms => day(ms).slice(5).replace('-','/')
  const sgn = v => (v>0?'+':v<0?'−':'±')+num(Math.abs(v))
  let cache = null, raceRange = 90, watch = []
  try { watch = JSON.parse(localStorage.getItem(KEY)) || [] } catch {}
  if (!Array.isArray(watch)) watch = []
  watch = watch.filter(n => typeof n === 'string').slice(0, WATCH_MAX)
  const watched = name => watch.includes(name)
  function toggle(name) {
    watch = watched(name) ? watch.filter(n => n !== name) : [...watch, name].slice(-WATCH_MAX)
    try { localStorage.setItem(KEY, JSON.stringify(watch)) } catch {}
  }
  const star = name => `<button type="button" class="qo-star${watched(name)?' on':''}" data-qo-watch="${esc(name)}" aria-pressed="${watched(name)}" title="${watched(name)?'관심 제출자에서 빼기':'관심 제출자에 추가'}">${watched(name)?'★':'☆'}</button>`

  function kth(cnt, k) {
    let seen = 0
    for (let b = cnt.length-1; b >= 0; b--) { seen += cnt[b]; if (seen >= k) return b }
    return null
  }
  function model(data) {
    const key = data.at+'|'+data.rows.length
    if (cache?.key === key) return cache
    const now = Date.parse(data.at)
    const recs = data.rows.map(([id,b,d,u]) => ({id, b, u, t:Date.parse(d.replace(' ','T')+'Z')}))
    const byT = recs.slice().sort((a,b) => a.t-b.t || a.id-b.id)
    const top = Math.max(...recs.map(r => r.b))
    const snaps = [], cnt = new Array(top+1).fill(0)
    let i = 0, n = 0
    for (let end = Math.floor(byT[0].t/DAY)*DAY+DAY; ; end += DAY) {
      const t = Math.min(end, now)
      let added = 0
      while (i < byT.length && byT[i].t <= t) { cnt[byT[i].b]++; n++; i++; added++ }
      let max = top; while (max > 0 && !cnt[max]) max--
      snaps.push({t, n, added, max, cuts:CUTS.map(k => kth(cnt, k))})
      if (t >= now) break
    }
    const at = ms => { let lo = 0; for (let j = 0; j < snaps.length; j++) if (snaps[j].t <= ms) lo = j; return snaps[lo] }
    const people = new Map()
    for (const r of byT) {
      if (!people.has(r.u)) people.set(r.u, {name:r.u, recs:[]})
      people.get(r.u).recs.push(r)
    }
    for (const p of people.values()) {
      p.n = p.recs.length
      p.first = p.recs[0].t
      p.last = p.recs[p.n-1].t
      p.best = Math.max(...p.recs.map(r => r.b))
      p.atBest = p.recs.filter(r => r.b === p.best).length
      p.bestRec = p.recs.filter(r => r.b === p.best).sort((a,b) => a.t-b.t)[0]
      p.since = ms => p.recs.filter(r => r.t > ms).length
      p.bestAt = ms => { let b = -1; for (const r of p.recs) if (r.t <= ms && r.b > b) b = r.b; return b }
    }
    const order = [...people.values()].sort((a,b) => b.best-a.best || b.atBest-a.atBest || b.n-a.n || a.name.localeCompare(b.name))
    order.forEach((p, j) => { p.place = j && order[j-1].best === p.best && order[j-1].atBest === p.atBest && order[j-1].n === p.n ? order[j-1].place : j+1 })
    const firstTop = Math.min(...recs.filter(r => r.b === top).map(r => r.t))
    return cache = {key, now, recs, byT, top, snaps, at, people, order, firstTop, last:snaps[snaps.length-1]}
  }

  function box(title, note, body, extra='') {
    return `<section class="qo"${extra}><h3>${title}</h3>${note?`<p class="qo-note">${note}</p>`:''}${body}</section>`
  }
  function tiles(m) {
    const week = m.at(m.now-7*DAY), active = m.order.filter(p => p.last > m.now-30*DAY).length
    const held = Math.floor((m.now-m.firstTop)/DAY)
    const tile = (label, value, sub, cls='') => `<div class="qo-tile ${cls}"><span>${label}</span><strong>${value}</strong><small>${sub}</small></div>`
    return `<div class="qo-tiles">
      ${tile('최고 하한', '≥ '+m.top, num(m.recs.filter(r => r.b === m.top).length)+'개 곡선 · '+num(held)+'일째 최고', 'qo-t-top')}
      ${CUTS.map((k, j) => tile(cutName(k), m.last.cuts[j] === null ? '—' : '≥ '+m.last.cuts[j],
        week.cuts[j] === m.last.cuts[j] ? '1주 동안 그대로' : '1주 전 ≥ '+(week.cuts[j] ?? '—'), 'qo-t-'+k)).join('')}
      ${tile('수록 곡선', num(m.last.n), '1주 '+sgn(m.last.n-week.n)+'개')}
      ${tile('활동 제출자', num(active)+'명', '최근 30일 · 전체 '+num(m.people.size)+'명')}
    </div>`
  }
  function spark(p, m) {
    const from = m.now-90*DAY, W = 150, H = 30, pts = []
    const base = p.recs.filter(r => r.t <= from).length
    let c = base
    pts.push([from, c])
    for (const r of p.recs) if (r.t > from) pts.push([r.t, ++c])
    pts.push([m.now, c])
    const max = Math.max(c, base+1), min = base
    const x = t => ((t-from)/(m.now-from)*W).toFixed(1), y = v => (H-2-(v-min)/(max-min||1)*(H-4)).toFixed(1)
    let d = '', prev = null
    for (const [t, v] of pts) { d += prev === null ? `M${x(t)},${y(v)}` : `H${x(t)}V${y(v)}`; prev = v }
    return `<svg class="qo-spark" viewBox="0 0 ${W} ${H}" aria-hidden="true"><path d="${d}" fill="none" stroke="#0f8a7a" stroke-width="1.6"/></svg>`
  }
  function cards(m) {
    const pick = [...m.order.slice(0, 6), ...watch.map(n => m.people.get(n)).filter(p => p && !m.order.slice(0, 6).includes(p))]
    const missing = watch.filter(n => !m.people.has(n))
    return `<div class="qo-cards">${pick.map(p => {
      const w = p.since(m.now-7*DAY)
      return `<div class="qo-card${watched(p.name)?' watched':''}">
        <div class="qo-card-head"><span>#${num(p.place)}</span>${star(p.name)}</div>
        <button type="button" class="qo-name" data-qo-search="${esc(p.name)}" title="이 제출자의 곡선 보기">${esc(p.name)}</button>
        <strong>≥ ${p.best}<small> × ${num(p.atBest)}</small></strong>
        <p>곡선 ${num(p.n)}개 · 1주 ${w?'+'+num(w):'신규 없음'}</p>${spark(p, m)}
      </div>`}).join('')}</div>
      ${missing.length?`<p class="qo-note">지금 피드에 없는 관심 제출자: ${missing.map(esc).join(', ')}</p>`:''}`
  }
  function spread(m) {
    const since = m.now-30*DAY, W = 640, H = 210, L = 44, R = 10, T = 12, B = 30
    const old = new Array(m.top+1).fill(0), fresh = new Array(m.top+1).fill(0)
    for (const r of m.recs) (r.t > since ? fresh : old)[r.b]++
    const max = Math.max(...old.map((v, b) => v+fresh[b]))
    const bw = (W-L-R)/(m.top+1), y = v => T+(1-v/max)*(H-T-B)
    const step = max > 500 ? 200 : max > 200 ? 100 : 50
    const grid = []; for (let v = 0; v <= max; v += step) grid.push(v)
    const bars = old.map((v, b) => {
      const x = L+b*bw+1, f = fresh[b], tip = `하한 ${b}: ${num(v+f)}개 (최근 30일 ${num(f)}개)`
      return `<g><title>${tip}</title><rect x="${x.toFixed(1)}" y="${y(v).toFixed(1)}" width="${(bw-2).toFixed(1)}" height="${(H-B-y(v)).toFixed(1)}" fill="#c3d3d6"/>
        ${f?`<rect x="${x.toFixed(1)}" y="${y(v+f).toFixed(1)}" width="${(bw-2).toFixed(1)}" height="${(y(v)-y(v+f)).toFixed(1)}" fill="#0f8a7a"/>`:''}</g>`
    }).join('')
    const cuts = CUTS.map((k, j) => m.last.cuts[j]).map((b, j) => b === null ? '' : `<line x1="${(L+b*bw).toFixed(1)}" x2="${(L+b*bw).toFixed(1)}" y1="${T}" y2="${H-B}" stroke="${LINE[CUTS[j]]}" stroke-dasharray="4 3"/>`).join('')
    const ticks = [...Array(m.top+1).keys()].filter(b => b%4 === 0 || b === m.top).map(b => `<text x="${(L+b*bw+bw/2).toFixed(1)}" y="${H-12}" text-anchor="middle">${b}</text>`).join('')
    const recent = fresh.reduce((a, v) => a+v, 0), hi = fresh.reduce((a, v, b) => v ? b : a, -1)
    return `<div class="qo-legend"><span><i style="background:#c3d3d6"></i>30일 전까지</span><span><i style="background:#0f8a7a"></i>최근 30일 등록</span>${CUTS.map(k => `<span><i class="dash" style="border-color:${LINE[k]}"></i>${cutName(k)}</span>`).join('')}</div>
      <svg class="qo-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="하한별 곡선 수">
      ${grid.map(v => `<line x1="${L}" x2="${W-R}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}" stroke="#e6ecef"/><text x="${L-6}" y="${(y(v)+4).toFixed(1)}" text-anchor="end">${num(v)}</text>`).join('')}
      ${bars}${cuts}${ticks}<text x="${W-R}" y="${H-1}" text-anchor="end">랭크 하한</text></svg>
      <p class="qo-note">최근 30일에 ${num(recent)}개가 새로 등록됐고 그중 가장 높은 하한은 ${hi < 0 ? '—' : '≥ '+hi}입니다. 가장 많은 곡선이 몰린 하한은 ${old.map((v, b) => [v+fresh[b], b]).sort((a, b) => b[0]-a[0])[0][1]}입니다.</p>`
  }
  function lineChart(m, series, {from, yMin, yMax, label}) {
    const W = 640, H = 230, L = 40, R = 104, T = 12, B = 26
    const x = t => L+(t-from)/(m.now-from)*(W-L-R), y = v => T+(1-(v-yMin)/(yMax-yMin||1))*(H-T-B)
    const ticks = []; const span = yMax-yMin, st = span > 20 ? 5 : span > 8 ? 2 : 1
    for (let v = Math.ceil(yMin/st)*st; v <= yMax; v += st) ticks.push(v)
    const dates = [from, from+(m.now-from)/2, m.now]
    const ends = []
    const paths = series.map(s => {
      let d = '', last = null
      for (const [t, v] of s.pts) {
        if (v === null || v < yMin) continue
        const px = x(Math.max(t, from)).toFixed(1), py = y(v).toFixed(1)
        d += last === null ? `M${px},${py}` : `H${px}V${py}`
        last = v
      }
      if (last === null) return ''
      d += `H${x(m.now).toFixed(1)}`
      ends.push({y:y(last), text:s.label+' '+last, color:s.color})
      return `<path d="${d}" fill="none" stroke="${s.color}" stroke-width="${s.width||2}"${s.dash?' stroke-dasharray="5 4"':''}/>`
    }).join('')
    ends.sort((a, b) => a.y-b.y)
    for (let j = 1; j < ends.length; j++) if (ends[j].y-ends[j-1].y < 12) ends[j].y = ends[j-1].y+12
    return `<svg class="qo-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}">
      ${ticks.map(v => `<line x1="${L}" x2="${W-R}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}" stroke="#e6ecef"/><text x="${L-6}" y="${(y(v)+4).toFixed(1)}" text-anchor="end">${v}</text>`).join('')}
      ${dates.map((t, j) => `<text x="${x(t).toFixed(1)}" y="${H-6}" text-anchor="${['start','middle','end'][j]}">${short(t)}</text>`).join('')}
      ${paths}${ends.map(e => `<text class="qo-end" x="${W-R+6}" y="${(e.y+4).toFixed(1)}" fill="${e.color}">${esc(e.text)}</text>`).join('')}</svg>`
  }
  function race(m) {
    const from = raceRange ? m.now-raceRange*DAY : m.snaps[0].t
    const vis = m.snaps.filter(s => s.t >= from)
    const before = m.at(from)
    const pts = f => [[from, f(before)], ...vis.map(s => [s.t, f(s)])]
    const series = [{label:'최고', color:LINE.top, pts:pts(s => s.max)},
      ...CUTS.map((k, j) => ({label:cutName(k).replace(' 컷',''), color:LINE[k], pts:pts(s => s.cuts[j])}))]
    const vals = series.flatMap(s => s.pts.map(p => p[1])).filter(v => v !== null)
    const yMin = Math.max(0, Math.min(...vals)-1), yMax = Math.max(...vals)+1
    const toggle = `<div class="qo-seg" role="group" aria-label="기간">${[[30,'최근 30일'],[90,'최근 90일'],[0,'전체']].map(([d, l]) => `<button type="button" data-qo-range="${d}" aria-pressed="${raceRange===d}">${l}</button>`).join('')}</div>`
    const added = vis.reduce((a, s) => a+s.added, 0)
    const bw = 640
    const maxAdd = Math.max(1, ...vis.map(s => s.added))
    const days = vis.length, w = (bw-40-104)/Math.max(1, days)
    const bars = `<svg class="qo-chart qo-bars" viewBox="0 0 ${bw} 70" role="img" aria-label="일별 등록 곡선 수">${vis.map((s, j) => `<rect x="${(40+j*w).toFixed(1)}" y="${(64-s.added/maxAdd*56).toFixed(1)}" width="${Math.max(1, w-1).toFixed(1)}" height="${(s.added/maxAdd*56).toFixed(1)}" fill="#9fc9c1"><title>${day(s.t-1)} UTC: ${num(s.added)}개</title></rect>`).join('')}<text x="${bw-98}" y="14">하루 최대 ${num(maxAdd)}개</text><text x="${bw-98}" y="30">기간 합계 ${num(added)}개</text></svg>`
    return toggle+lineChart(m, series, {from, yMin, yMax, label:'최고 하한과 상위 컷 추이'})+`<p class="qo-sub">일별 등록 곡선 수 (UTC)</p>`+bars
  }
  function watchChart(m) {
    const list = watch.map(n => m.people.get(n)).filter(Boolean)
    if (!list.length) return '<p class="qo-empty">카드나 제출자 표의 ☆를 누르면 이 브라우저에 최대 6명까지 저장되고, 여기에서 최고 하한 추이를 비교합니다.</p>'
    const from = raceRange ? m.now-raceRange*DAY : m.snaps[0].t
    const series = [{label:'최고', color:LINE.top, dash:true, width:1.5, pts:[[from, m.at(from).max], ...m.snaps.filter(s => s.t >= from).map(s => [s.t, s.max])]},
      ...list.map((p, j) => {
        let b = p.bestAt(from), pts = [[from, b < 0 ? null : b]]
        for (const r of p.recs) if (r.t > from && r.b > b) { b = r.b; pts.push([r.t, b]) }
        return {label:p.name.length > 10 ? p.name.slice(0, 9)+'…' : p.name, color:WATCH_COLORS[j%WATCH_COLORS.length], pts}
      })]
    const vals = series.flatMap(s => s.pts.map(p => p[1])).filter(v => v !== null)
    return lineChart(m, series, {from, yMin:Math.max(0, Math.min(...vals)-1), yMax:Math.max(...vals)+1, label:'관심 제출자의 최고 하한'})+
      `<p class="qo-sub">${list.map((p, j) => `<span style="color:${WATCH_COLORS[j%WATCH_COLORS.length]}">●</span> ${esc(p.name)} ${star(p.name)}`).join(' ')}</p>`
  }
  function stories(m) {
    const w1 = m.now-7*DAY, w2 = m.now-14*DAY, d30 = m.now-30*DAY
    const cut100 = m.last.cuts[1] ?? 0
    const thisWeek = m.recs.filter(r => r.t > w1).length, lastWeek = m.recs.filter(r => r.t > w2 && r.t <= w1).length
    const strong = m.recs.filter(r => r.t > d30 && r.b >= cut100).length
    const activeWeek = m.order.filter(p => p.last > w1).length
    const held = Math.floor((m.now-m.firstTop)/DAY)
    const facts = [
      ['≥ '+m.top, '최고 하한이 처음 등록된 지 '+num(held)+'일 · '+day(m.firstTop)+' UTC'],
      [num(thisWeek)+'개', '최근 7일 신규 곡선 · 그 전 7일 '+num(lastWeek)+'개'],
      [num(strong)+'개', '최근 30일 신규 중 상위 100 컷(≥ '+cut100+') 이상'],
      [num(activeWeek)+'명', '최근 7일에 등록한 제출자']
    ]
    const L = 5
    const who = (p, side) => `<li><div><button type="button" class="qo-name" data-qo-search="${esc(p.name)}">${esc(p.name)}</button><small>${side}</small></div>`
    const lists = []
    const busy = m.order.map(p => ({p, k:p.since(w1), best:Math.max(-1, ...p.recs.filter(r => r.t > w1).map(r => r.b))})).filter(x => x.k).sort((a, b) => b.k-a.k || b.best-a.best).slice(0, L)
    lists.push(['가장 활발한 제출자', '최근 7일 등록 곡선 수', busy.map(x => who(x.p, '이번 주 최고 ≥ '+x.best)+`<b>${num(x.k)}개</b></li>`)])
    const high = m.recs.filter(r => r.t > d30).sort((a, b) => b.b-a.b || b.t-a.t).slice(0, L)
    lists.push(['높은 하한 신규 등록', '최근 30일 등록 곡선 중 하한이 높은 순', high.map(r => `<li><div>${record(r.id)}<small>${esc(r.u)} · ${day(r.t)}</small></div><b>≥ ${r.b}</b></li>`)])
    const up = m.order.map(p => ({p, a:p.bestAt(d30), b:p.best})).filter(x => x.a >= 0 && x.b > x.a).sort((a, b) => b.b-a.b || (b.b-b.a)-(a.b-a.a)).slice(0, L)
    lists.push(['최고 하한을 올린 제출자', '30일 전에도 등록 기록이 있던 제출자 중 자기 최고 하한을 올린 경우', up.map(x => who(x.p, '≥ '+x.a+' → ≥ '+x.b)+`<b>+${x.b-x.a}</b></li>`)])
    const fresh = m.order.filter(p => p.first > d30).slice(0, L)
    lists.push(['새 제출자', '최근 30일 안에 처음 등록한 제출자', fresh.map(p => who(p, '곡선 '+num(p.n)+'개 · 첫 등록 '+day(p.first))+`<b>≥ ${p.best}</b></li>`)])
    const steady = m.order.map(p => ({p, d:new Set(p.recs.map(r => day(r.t)).filter(x => x > day(d30))).size})).filter(x => x.d > 1).sort((a, b) => b.d-a.d || b.p.best-a.p.best).slice(0, L)
    lists.push(['꾸준한 제출', '최근 30일(UTC 날짜) 중 등록한 날이 많은 제출자', steady.map(x => who(x.p, '최고 ≥ '+x.p.best+' · 곡선 '+num(x.p.n)+'개')+`<b>${x.d}일</b></li>`)])
    const near = m.recs.filter(r => r.b === m.top-1).sort((a, b) => b.t-a.t).slice(0, L)
    lists.push(['최고 하한 바로 아래', '하한 '+(m.top-1)+'인 곡선 중 최근 등록 순. 한 단계만 오르면 최고 기록과 같아집니다.', near.map(r => `<li><div>${record(r.id)}<small>${esc(r.u)} · ${day(r.t)}</small></div><b>≥ ${r.b}</b></li>`)])
    return `<div class="qo-facts">${facts.map(([v, t]) => `<div><strong>${v}</strong><span>${t}</span></div>`).join('')}</div>
      <div class="qo-stories">${lists.map(([h, n, items]) => `<div><h4>${h}</h4><p class="qo-note">${n}</p><ol>${items.join('')||'<li class="qo-empty">해당 기록 없음</li>'}</ol></div>`).join('')}</div>`
  }
  function recent(m) {
    const d1 = m.now-DAY, d2 = m.now-2*DAY
    const now = m.recs.filter(r => r.t > d1), prev = m.recs.filter(r => r.t > d2 && r.t <= d1)
    const users = new Set(now.map(r => r.u)), top = now.slice().sort((a, b) => b.b-a.b || b.t-a.t).slice(0, 5)
    const stat = (v, t) => `<div><strong>${v}</strong><span>${t}</span></div>`
    return `<p class="qo-note">기준 ${esc(time(new Date(d1).toISOString()))} → ${esc(time(new Date(m.now).toISOString()))}</p>
      <div class="qo-recent">${stat(num(now.length)+'개', '신규 곡선 · 그 전 24시간 '+num(prev.length)+'개')}${stat(num(users.size)+'명', '등록한 제출자')}${stat(now.length ? '≥ '+Math.max(...now.map(r => r.b)) : '—', '신규 중 최고 하한')}</div>
      <ol class="qo-list">${top.map(r => `<li><div>${record(r.id)}<small>${esc(r.u)} · ${esc(time(new Date(r.t).toISOString()))}</small></div><b>≥ ${r.b}</b></li>`).join('')||'<li class="qo-empty">최근 24시간 등록 없음</li>'}</ol>`
  }

  function html(data) {
    const m = model(data)
    return `<div id="qr-overview">
      ${tiles(m)}
      ${box('상위 제출자와 관심 제출자', '최고 하한, 그 하한의 곡선 수, 전체 곡선 수 순입니다. 이름을 누르면 그 제출자의 곡선만 봅니다. 그래프는 최근 90일 누적 곡선 수입니다. 제출자는 ICARM 계정 이름이며 발견자와 다를 수 있습니다.', cards(m))}
      ${box('이번 주 흐름', '모든 항목은 ICARM 피드에서 자동으로 계산합니다.', stories(m))}
      <div class="qo-grid">
        ${box('하한별 곡선 수', '각 하한에 등록된 곡선 수입니다. 진한 부분은 최근 30일에 등록된 곡선입니다.', spread(m))}
        ${box('최근 24시간', '피드 기준 시각부터 24시간 동안 등록된 곡선입니다.', recent(m))}
      </div>
      ${box('기록 추이', '날마다(UTC) 최고 하한과 상위 10·100·1,000번째 곡선의 하한입니다. 피드에는 동형류마다 지금 남아 있는 기록 하나만 있어서, 나중에 더 높은 기록으로 바뀐 곡선은 과거 시점에서 빠집니다.', race(m), ' id="qr-history"')}
      ${box('관심 제출자', '', watchChart(m))}
    </div>`
  }
  function wire(root, {redraw, search}) {
    for (const b of root.querySelectorAll('[data-qo-watch]')) b.onclick = () => { toggle(b.dataset.qoWatch); redraw() }
    for (const b of root.querySelectorAll('[data-qo-range]')) b.onclick = () => { raceRange = Number(b.dataset.qoRange); redraw() }
    for (const b of root.querySelectorAll('[data-qo-search]')) b.onclick = () => search(b.dataset.qoSearch)
  }
  return {html, wire, star, watched}
}
