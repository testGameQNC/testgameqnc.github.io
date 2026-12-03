/* 二号梯 · 界面 */
(function () {
  'use strict';
  const E = window.Engine;
  const D = window.D;
  const $ = (s, el) => (el || document).querySelector(s);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const br = (s) => esc(s).replace(/\n/g, '<br>');

  const UI = {
    tab: 'desk',
    mobilePane: 'work',
    queueFilter: 'all',
    ticket: null,
    arch: 'handover',
    app: 'stream',
    profile: false,
    thread: null,
    chat: null,
    frame: null,
    rec: null,
    logLift: '2#',
    logDay: '2026-06-17',
    bld: 'cm',
    draft: {},
    shownLog: 0,
    talkFilter: 'all',
    photo: null,
    photoZoom: false,
    scrollPositions: {},
    menu: false,
    saves: null,
    title: true,
    search: '',
    endSeen: false,
  };
  window.UI = UI;

  const TABS = [
    ['desk', '接警受理'], ['monitor', '设备监控'], ['logs', '运行记录'], ['archive', '业务档案'],
    ['rec', '通话录音'], ['phone', '手机'], ['notes', '值班笔记'],
  ];
  const shortTabs = {desk:'受理', monitor:'监控', logs:'记录', archive:'档案', rec:'录音', phone:'手机', notes:'笔记'};
  const GROUPS = ['业务工作台', '资料查询', '个人工具'];
  const ICONS = {
    desk: 'M3 6h18v11H3z M7 21h10 M12 17v4 M6 12h3l2-4 2 7 2-4h3',
    monitor: 'M4 3h16v18H4z M8 17V8m-2 2 2-2 2 2m6-4v9m-2-2 2 2 2-2',
    logs: 'M4 4h16v16H4z M8 8h1m3 0h5m-9 4h1m3 0h5m-9 4h1m3 0h5',
    archive: 'M3 7V5h6l2 2h10v13H3z M3 10h18',
    rec: 'M3 10v4m4-7v10m5-14v18m5-15v12m4-8v4',
    phone: 'M7 2h10a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1z M10 18h4',
    notes: 'M5 3h14v18H5z M3 7h4m-4 5h4m-4 5h4 M10 8h6m-6 4h6',
    stream:'M3 5h18v14H3z M10 8l5 4-5 4z', forum:'M3 4h18v13H9l-5 4v-4H3z M7 8h10m-10 4h7', chat:'M3 4h14v10H8l-4 3v-3H3z M17 9h4v10h-2v2l-4-2h-4v-3',
    headset: 'M3 14v-3a9 9 0 0 1 18 0v6a4 4 0 0 1-4 4h-4 M3 12h4v6H3z M17 12h4v6h-4z',
    line: 'M5 3l4 3-2 4a14 14 0 0 0 7 7l4-2 3 4-2 2C11 23 1 13 3 5z',
    chevron: 'M9 5l7 7-7 7', inbox: 'M3 14l3-9h12l3 9v5H3z M3 14h5l2 2h4l2-2h5',
    weather: 'M4 13h13a4 4 0 0 0 0-8 6 6 0 0 0-11 2 3 3 0 0 0-2 6z M7 16l-1 3m6-3-1 3m6-3-1 3',
    clock: 'M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18z M12 6v6l4 2',
    user: 'M12 3a4 4 0 1 1 0 8 4 4 0 0 1 0-8z M4 21v-2a8 6 0 0 1 16 0v2',
    building: 'M4 21V3h13v18 M2 21h20 M8 7h1m3 0h1m-5 4h1m3 0h1m-5 4h1m3 0h1 M17 10h3v11',
    sun:'M12 3v2m0 14v2M3 12h2m14 0h2M5.6 5.6 7 7m10 10 1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
    moon:'M20 14a8 8 0 0 1-10-10 8.6 8.6 0 1 0 10 10z',
    arrow: 'M4 12h15m-5-5 5 5-5 5'
  };
  function icon(id) {
    return '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + ICONS[id] + '"/></svg>';
  }
  let cueEnabled=true, audioCtx, weatherAudio, tones=[], pageActive=true;
  const weatherEnabled={rain:false, thunder:false};
  const weatherNames={rain:'雨声', thunder:'雷声'};
  const previewRequest={rain:0, thunder:0};
  try { cueEnabled=localStorage.getItem('erhaoti.cue')!=='off'; } catch {}
  for (const kind of Object.keys(weatherEnabled)) {
    try { weatherEnabled[kind]=localStorage.getItem('erhaoti.weather.'+kind)==='on'; } catch {}
  }
  async function armAudio(force=false) {
    if (!force && !cueEnabled && !weatherEnabled.rain && !weatherEnabled.thunder) return false;
    try {
      if (!audioCtx) {
        const Context=window.AudioContext || window.webkitAudioContext;
        audioCtx=new Context();
        weatherAudio=window.createWeatherAudio(audioCtx);
        audioCtx.addEventListener('statechange',syncWeather);
      }
      if (audioCtx.state!=='running') await audioCtx.resume();
      syncWeather();
      return audioCtx.state==='running';
    } catch { return false; }
  }
  function stormStrength(st) {
    if (st.clock<E.fullTime('23:40') || st.clock>=E.fullTime('05:10') || st.chapter==='epilogue') return 0;
    return st.clock>=E.fullTime('03:00') || st.chapter==='ch4' ? .5 : 1;
  }
  function syncWeather() {
    if (!weatherAudio) return;
    const active=pageActive && !UI.title;
    const strength=active ? stormStrength(S()) : 0;
    weatherAudio.sync(weatherEnabled.rain ? .40*strength : 0, weatherEnabled.thunder ? .43*strength : 0,
      active && !document.hidden && audioCtx.state==='running' && UI.menu && !UI.saves);
  }
  function weatherControls() {
    const rows=Object.entries(weatherNames).map(([kind,label])=>
      `<div class="weatherRow"><span>${label}</span><button type="button" data-weather-preview="${kind}" aria-label="试听${label}">试听</button><button type="button" data-weather="${kind}" aria-label="${label}" aria-pressed="${weatherEnabled[kind]}">${weatherEnabled[kind]?'已开启':'已关闭'}</button></div>`).join('');
    return `<fieldset class="weatherControls"><legend>天气音效</legend>${rows}<small>开启后随天气播放。</small></fieldset>`;
  }
  document.addEventListener('visibilitychange',()=>{
    syncWeather();
    if (!document.hidden && pageActive && !UI.title && audioCtx && audioCtx.state!=='running') armAudio();
  });
  window.addEventListener('pagehide',()=>{pageActive=false; syncWeather();});
  window.addEventListener('pageshow',()=>{pageActive=true; syncWeather();});
  document.addEventListener('click',()=>{ if (!UI.title && audioCtx && audioCtx.state!=='running') armAudio(); },true);
  function stopCue() { for(const osc of tones){try{osc.stop();}catch{}} tones=[]; }
  function cueIncoming(a) {
    stopCue();
    if(!cueEnabled||audioCtx?.state!=='running')return;
    const start=audioCtx.currentTime+.02, phone=a.kind==='phone'||a.type.includes('一键报警');
    const pulses=phone?[0,.23,1.1,1.33]:[0,.28];
    pulses.forEach((offset,i)=>{
      const osc=audioCtx.createOscillator(), gain=audioCtx.createGain(), t=start+offset;
      osc.frequency.value=phone?(i%2?525:440):(i?560:420);
      gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(.035,t+.015);gain.gain.linearRampToValueAtTime(0,t+.17);
      osc.connect(gain);gain.connect(audioCtx.destination);osc.start(t);osc.stop(t+.18);
      osc.onended=()=>{osc.disconnect();gain.disconnect()};tones.push(osc);
    });
  }

  // ---------- 小工具 ----------
  const S = () => E.S;
  const has = (x) => E.has(x);
  function seenN(k) { return S().seen[k] || 0; }
  function setSeen(k, n) { if ((S().seen[k] || 0) !== n) { S().seen[k] = n; E.save(); } }
  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('on');
    clearTimeout(toast._t);
    toast._t = setTimeout(() => t.classList.remove('on'), 2200);
  }
  function dateLabel(t) {
    const d = t.slice(0, 10);
    const map = { '2026-06-17': '6月17日 周三', '2026-06-18': '6月18日 周四', '2026-06-24': '6月24日 周三' };
    return map[d] || d;
  }

  // ---------- 可见内容 ----------
  function visRecs() { return D.recs.filter((r) => E.visible(r)); }
  function visThreads() { return D.forum.filter((t) => E.visible(t)); }
  function visPosts(t) { return t.posts.filter((p) => E.visible(p) && E.fullTime(p.t) <= S().clock); }
  function visChats() { return D.chats.filter((c) => E.visible(c)); }
  let deliveryState, deliveryTimer;
  const pendingMessages = new Map();
  let knownMessages = new Set();

  function messageKey(m) { return m.replyKey || m; }
  function chatMessages(c) {
    const messages = [];
    for (const m of c.msgs) {
      if (!E.visible(m) || E.fullTime(m.t) > S().clock) continue;
      messages.push(m);
      const sent = m.reply && S().chatReplies?.[m.reply.id];
      if (sent) {
        messages.push({from:'沈青', t:sent.t, text:m.reply.send, replyKey:m.reply.id+'-out'});
        messages.push({from:c.name, t:sent.t, text:m.reply.answer, replyKey:m.reply.id+'-in', readyAt:sent.readyAt});
      }
    }
    return messages.sort((a,b)=>E.fullTime(a.t).localeCompare(E.fullTime(b.t)));
  }
  function visMsgs(c) {
    return chatMessages(c).filter(m=>!pendingMessages.has(messageKey(m)));
  }
  function typingDelay(text) { return Math.min(1800, 800 + 32 * Array.from(text).length); }
  function syncDeliveries() {
    const fresh = deliveryState !== S(), now = Date.now();
    clearTimeout(deliveryTimer);
    if (fresh) { deliveryState=S(); pendingMessages.clear(); }
    const current = new Set();
    for (const c of visChats()) {
      let lastDue=now;
      for (const m of chatMessages(c)) {
        const key=messageKey(m);
        current.add(key);
        const queued=pendingMessages.get(key);
        if (queued && queued.due<=now) pendingMessages.delete(key);
        else if (queued) lastDue=Math.max(lastDue,queued.due);
        else if ((fresh || !knownMessages.has(key)) && m.from!=='沈青') {
          // Existing transcripts are immediate. A reply saved while typing keeps its original deadline.
          let due=lastDue;
          if (m.readyAt !== undefined) due=Math.max(lastDue, Math.min(m.readyAt,now+typingDelay(m.text)));
          else if (!fresh && m.text) due+=typingDelay(m.text);
          if (due>now) {
            pendingMessages.set(key,{chat:c.id,from:m.from,due});
            lastDue=due;
          }
        }
      }
    }
    knownMessages=current;
    if (pendingMessages.size) {
      const next=Math.min(...Array.from(pendingMessages.values(),m=>m.due));
      deliveryTimer=setTimeout(refreshDeliveries,Math.max(0,next-Date.now()));
    }
  }
  function refreshDeliveries() {
    syncDeliveries();
    if (UI.title) return;
    if (UI.tab!=='phone') { renderRail(); return; }
    const page=$('.app-chat'), follow=page && page.scrollHeight-page.clientHeight-page.scrollTop<32;
    if (UI.app==='chat') {
      const focused=document.activeElement, button=focused?.closest('#main button');
      renderMain();
      if (follow && UI.chat) { const body=$('.app-chat'); body.scrollTop=body.scrollHeight; }
      const key=button && Object.keys(button.dataset)[0];
      if (key) Array.from($('#main').querySelectorAll('button')).find(b=>b.dataset[key]===button.dataset[key])?.focus({preventScroll:true});
    } else {
      const nav=$('.pnav [data-app=chat]');
      if (nav && appBadge('chat') && !nav.querySelector('.dot')) nav.insertAdjacentHTML('beforeend','<i class="dot"></i>');
      renderRail();
    }
  }
  function availableReply(c, messages) {
    const last=messages[messages.length-1];
    return last?.reply && !S().chatReplies?.[last.reply.id] && S().clock<E.fullTime(last.reply.until) &&
      !Array.from(pendingMessages.values()).some(m=>m.chat===c.id) ? last.reply : null;
  }
  function sendChatReply(id) {
    const c=visChats().find(c=>c.id===UI.chat);
    if (!c || UI.tab!=='phone' || UI.app!=='chat') return;
    const reply=availableReply(c,visMsgs(c));
    if (!reply || reply.id!==id) return;
    S().chatReplies ||= {};
    S().chatReplies[id]={t:S().clock,readyAt:Date.now()+typingDelay(reply.answer)};
    E.save();
    syncDeliveries(); renderMain();
    const page=$('.app-chat'); page.scrollTop=page.scrollHeight;
  }
  function visFrames() {
    if (has('replay')) return D.stream;
    return D.stream.filter((f) => E.fullTime(f.t) <= S().clock);
  }
  function recLines(r) {
    if (r.lines === 'call2309') return D.dyn.call2309(has).map(([s, text]) => ({ s, text }));
    return r.lines;
  }

  // ---------- 角标 ----------
  function appBadge(id) {
    const st = S();
    if (id === 'stream') return (st.unlocked.stream && !st.seen['app:stream'] && st.clock >= E.fullTime('22:00')) || (has('replay') && !st.seen.replay);
    if (id === 'chat') return visChats().some(c => visMsgs(c).length > seenN('chat:' + c.id));
    return id === 'forum' && has('qihui_post') && !st.seen['forum:qihui'];
  }

  function badge(tab) {
    const st = S();
    switch (tab) {
      case 'desk': return st.alarms.some((a) => a.state === 'ring');
      case 'archive':
        if (st.unlocked.handover && !st.seen['arch:handover']) return true;
        if (has('ask2016') && !st.seen['arch:o2016']) return true;
        return false;
      case 'rec': return visRecs().some((r) => !st.seen['rec:' + r.id]);
      case 'phone': return ['stream','forum','chat'].some(appBadge);
      case 'notes': return st.wait && st.wait.type === 'ask';
      default: return false;
    }
  }

  // ---------- 顶栏、侧栏 ----------
  function seatStatus(){
  if (S().call) return ['busy','通话中'];
  if (S().alarms.some(a=>a.state==='ring')) return ['ringing','待受理'];
  if (S().alarms.some(a=>a.state==='live')) return ['working','处置中'];
  return ['ready','值守中'];
}

  function renderTop() {
  const st=S(), c=st.clock;
  const [kind,label]=seatStatus();
  const strength=stormStrength(st);
  const wx=c>='2026-06-24'?'晴':strength===1?'暴雨 · 老城区内涝':strength?'小雨':c>=E.fullTime('23:40')?'雨停':'暴雨橙色预警';
  $('#clock').innerHTML=`<span>${esc(c.slice(0,10).replace(/-/g,'.'))}</span><b>${esc(E.hm(c))}</b>`;
  $('#wx').innerHTML=(wx.startsWith('暴雨')?icon('weather'):'')+esc(wx);
  $('#status').innerHTML=`<span class="sig ${kind}"><i></i>二号席 · ${label}</span><span>值班员　沈青</span><span class="statusEnd">业务日期　${esc(dateLabel(c))}</span>`;
  $('#app').dataset.mobile=UI.mobilePane;
  $('#mobileSwitch').innerHTML=`<button type="button" data-mobile="work" aria-pressed="${UI.mobilePane==='work'}">${icon('desk')}业务工作区</button><button type="button" data-mobile="talk" aria-pressed="${UI.mobilePane==='talk'}">${icon('headset')}值班记录${st.wait && ['ask','choice','act','next'].includes(st.wait.type)?'<i class="dot"></i>':''}</button>`;
}

  function renderRail(){
  const groups=[TABS.slice(0,2),TABS.slice(2,5),TABS.slice(5)];
  $('#rail').innerHTML=groups.map((items,i)=>`<div class="railGroup"><small>${GROUPS[i]}</small>${items.map(([id,name])=>`<button type="button" class="rb${UI.tab===id?' on':''}" data-tab="${id}" aria-label="${name}" aria-current="${UI.tab===id?'page':'false'}">${icon(id)}<span class="fullName">${name}</span><span class="shortName">${shortTabs[id]}</span>${badge(id)?'<i class="dot" aria-label="待查看"></i>':''}</button>`).join('')}</div>`).join('')+
  `<div class="railSeat">${icon('headset')}<div><b>沈青</b><small>接警员 · 二号席</small></div></div>`;
}

  // ---------- 主面板 ----------
  function renderMain() {
    const main = $('#main');
    const keep = UI.scrollPositions;
    main.querySelectorAll('[data-keep]').forEach((el) => { if (el.clientHeight) keep[el.dataset.keep] = el.scrollTop; });
    const fn = { desk: vDesk, monitor: vMonitor, logs: vLogs, archive: vArchive, rec: vRec, phone: vPhone, notes: vNotes }[UI.tab];
    const tab = TABS.find(([id]) => UI.tab === id);
    main.innerHTML = (UI.tab === 'desk' ? '' : `<header class="moduleHead">${icon(tab[0])}<h1>${esc(tab[1])}</h1></header>`) + fn();
    main.querySelectorAll('[data-keep]').forEach((el) => {
      if (keep[el.dataset.keep] !== undefined) el.scrollTop = keep[el.dataset.keep];
      else if (el.matches('.app-chat') && UI.chat) el.scrollTop=el.scrollHeight;
    });
    afterMain();
  }

  // 进入某些页面时，顺手完成剧本在等的“去看一眼”
  function afterMain() {
    const st = S();
    const w = st.wait;
    if (UI.title || UI.menu || UI.saves || !$('#main').getClientRects().length) { renderRail(); return; }
    let readAction = '';
    const offerRead = (id, label) => {
      if (w?.type === 'act' && w.id === id) readAction = label;
    };
    if (UI.tab === 'archive' && UI.arch === 'handover' && st.unlocked.handover) {
      E.markSeen('arch:handover');
      offerRead('open:handover', '读完交接本，回到值班记录');
    }
    if (UI.tab === 'archive' && UI.arch === 'orders' && has('ask2016')) {
      E.markSeen('arch:o2016');
      offerRead('open:order:o2016', '核对完工单，回到通话');
    }
    if (UI.tab === 'phone' && UI.app === 'stream' && !UI.profile && st.clock >= E.fullTime('22:00')) {
      E.markSeen('app:stream');
      if (has('replay')) E.markSeen('replay');
      offerRead('open:stream', '看完直播画面，回到值班记录');
    }
    if (UI.tab === 'phone' && UI.app === 'forum' && UI.thread === 'orig' && has('qihui_post')) {
      if (!st.seen['forum:qihui']) {
        const thread = $('#main .app-forum');
        if (thread) thread.scrollTop = thread.scrollHeight;
      }
      E.markSeen('forum:qihui');
      offerRead('open:forum:orig', '读完帖子，回到通话');
    }
    if (UI.tab === 'phone' && UI.app === 'chat' && UI.chat) {
      const c = D.chats.find((x) => x.id === UI.chat);
      if (c) setSeen('chat:' + c.id, visMsgs(c).length);
    }
    if (UI.tab === 'rec' && UI.rec) {
      E.markSeen('rec:' + UI.rec);
      if (UI.rec === 'r2016') offerRead('play:r2016', '读完转写，回到通话');
    }
    if (UI.tab === 'phone') {
      $('#main').querySelectorAll('.pnav .dot').forEach(dot => {
        if (!appBadge(dot.closest('button').dataset.app)) dot.remove();
      });
    }
    if (readAction) $('#main').insertAdjacentHTML('beforeend', `<footer class="readAck"><button type="button" class="btn primary" data-read="${esc(w.id)}">${readAction} ${icon('arrow')}</button></footer>`);
    renderRail();
  }

  // —— 接警台 ——
  const deviceCodes = {cm:{'1#':'160871','2#':'160872','3#':'160873'}, wjy:{'1#':'174206'}, dh:{'2#':'181342'}, jb:{'2#':'152302'}};
  const jobRecordings = {a_xu:['r2309'], a_fault:['r0023','r0024','r0028']};
  function jobsOfShift(){return S().alarms.filter(a=>S().clock<'2026-06-24'||a.at>='2026-06-24');}

  function jobNumber(a){const n=S().alarms.filter(x=>(x.at<'2026-06-24')===(a.at<'2026-06-24')).indexOf(a)+1;return a.at.slice(5,10).replace('-','')+'-'+String(n).padStart(3,'0');}

  function jobState(a){
  if(a.state==='done' && S().call?.dir==='in'){
    const start=S().log.slice().reverse().find(x=>x.k==='call');
    if(start?.t===a.at)return 'live';
  }
  return a.state;
}

  function siteUnits(bld){
  if(bld==='cm')return D.lifts.map(name=>[name,E.liftState(name)]);
  if (bld === 'dh') {
    const traveling = S().clock < '2026-06-24 23:09';
    return [['2#', {status:traveling?'运行':'停靠', floor:traveling?'12':'14', door:traveling?'关':'开',
      load:21, moving:traveling?{from:'12',to:'14'}:null}]];
  }
  if (bld === 'wjy' && S().clock >= '2026-06-24') {
    return [['1#', {status:'运行', floor:'12', door:'关', load:58, moving:{from:'12',to:'14'}}]];
  }
  const done=S().alarms.some(a=>a.id==='a_wjy'&&a.state==='done');
  return [['1#',done?{status:'停靠',floor:'9',door:'开',load:0,moving:null}:{status:'故障停梯',floor:'8—9 层间',door:'关',load:86,moving:null}]];
}

  function ticketCard(a){
  if(!a)return '';
  const status=jobState(a),external=a.kind==='phone',device=a.bld||(a.id==='a_jb'?'jb':'');
  const code=deviceCodes[device]?.[a.lift];
  const fields=[['进线时间',a.at],['受理席位','二号席 · 沈青'],[external?'来电显示':'设备位置',external?a.type:a.place+' '+a.lift],['事件类型',external?'外线来电':a.type]];
  if(code)fields.push(['设备识别码',code]);
  if(device==='cm')fields.push(['登记地址',D.registry.rows[0][1]],['维保单位','临江安达电梯维保有限公司']);
  const summary=a.id==='a_fault'&&has('remark_done')?D.remarks[Object.keys(D.remarks).find(k=>has(k))]:a.id==='a_wjy'&&status==='done'?'21:39　维保到场，已放人。':'';
  const recordings=visRecs().filter(r=>(jobRecordings[a.id]||[]).includes(r.id));
  const nav=a.bld?`<button type="button" class="btn" data-unit="${a.bld}">${icon('monitor')} 设备监控</button>`:'';
  return `<section class="panel ticketCard"><div class="ticketTitle"><h3>受理单 <span>${jobNumber(a)}</span></h3><button type="button" data-ticket="">收起</button></div><div class="ticketState ${status}"><i></i>${{ring:'等待二号席受理',live:'二号席正在处置',done:'本次受理已结束'}[status]}</div><dl>${fields.map(([k,v])=>`<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>${summary?`<p class="jobRemark"><b>处置记录</b>${esc(summary)}</p>`:''}
    <div class="ticketTools">${status==='ring'?`<button type="button" class="take" data-answer="${a.id}">${external||a.type.includes('一键报警')?'接听来电':'受理告警'}</button>`:''}${nav}${device==='cm'?'<button type="button" class="btn" data-jobarchive="1">设备档案</button>':''}${recordings.map(r=>`<button type="button" class="btn" data-jobrec="${r.id}">${esc(r.t.slice(11,16))} 通话转写</button>`).join('')}</div></section>`;
}

  function sectionHead(id,title,tail=''){return `<header class="sectionHead"><h3>${icon(id)}${title}</h3>${tail}</header>`;}

  function vDesk() {
  const st=S();
  const shift=jobsOfShift();
  const counts={ring:0,live:0,done:0};
  shift.forEach(a=>counts[jobState(a)]++);
  const filters=[['all','全部',shift.length],['ring','待受理',counts.ring],['live','处置中',counts.live],['done','已处理',counts.done]];
  const items=shift.filter(a=>UI.queueFilter==='all'||jobState(a)===UI.queueFilter).slice().reverse();
  const queue=items.map(a=>{
    const state=jobState(a);
    const source=a.kind==='phone'?'外线来电':a.type.includes('一键报警')?'轿厢报警':'设备告警';
    const id=jobNumber(a);
    const where=a.kind==='phone'?a.type:a.place;
    return `<tr class="state-${state}"><td class="seqNo"><button type="button" class="jobLink" data-ticket="${esc(a.id)}" aria-label="打开受理单 ${id}">${id}</button><small>${esc(a.at.slice(11,19))}</small></td><td><b>${esc(where)} ${esc(a.lift)}</b><small>${a.kind==='phone'?source:esc(a.type)}</small></td><td>${state==='ring'?`<button type="button" class="take" data-answer="${esc(a.id)}">${a.kind==='phone'||a.type.includes('一键报警')?'接听':'受理'}</button>`:`<span class="stateTag ${state}">${state==='live'?'处置中':'已处理'}</span>`}</td></tr>`;
  }).join('');
  const cons=D.contacts.filter(c=>E.visible(c));
  const consult = c => st.call && st.wait?.type==='act' && st.wait.id==='dial:'+c.id;
  const contacts=cons.map(c=>`<div class="contact">${icon(c.id.startsWith('car')?'monitor':c.id==='duty'||c.id==='donghu'?'building':'user')}<div><b>${esc(c.name)}</b><small>${esc(c.sub)}</small></div><button type="button" class="dial" data-dial="${c.id}" ${st.call&&!consult(c)?'disabled title="当前线路占用"':st.wait?.type==='card'?'disabled title="请先确认值班记录"':''} aria-label="呼叫${esc(c.name)}">${icon('line')}${consult(c)?'保留并外呼':'呼叫'}</button></div>`).join('');
  const ticket=shift.find(a=>a.id===UI.ticket);
  const site=ticket ? ticket.bld : (st.clock>='2026-06-24'?'dh':'cm');
  const bld=BLDS.find(b=>b.id===site)?.name;
  const equip=site?siteUnits(site):[];
  const units=equip.map(([lift,s])=>`<button type="button" class="unit" data-unit="${site}"><span>${icon('monitor')}<b>${esc(lift)}</b><i class="${['故障','通讯中断','故障停梯'].includes(s.status)?'fault':''}">${esc(s.status)}</i></span><strong>${esc(s.moving?s.moving.from+'→'+s.moving.to:s.floor)}${s.floor.includes('层')?'':'<small> 层</small>'}</strong><small>门${esc(s.door)}　·　${esc(s.load)} kg</small></button>`).join('');
  return `<div class="desk" data-keep="desk">
    <header class="deskTitle"><h1>接警受理</h1><span>${icon('clock')} ${esc(dateLabel(st.clock))} · 夜班</span></header>
    ${ticketCard(shift.find(a=>a.id===UI.ticket))}
    <section class="queuePanel panel">${sectionHead('inbox','本班受理队列',`<span class="panelMeta">共 ${shift.length} 条</span>`)}
      <div class="queueFilters">${filters.map(([k,n,num])=>`<button type="button" data-queue="${k}" aria-pressed="${UI.queueFilter===k}">${n}<b>${num}</b></button>`).join('')}</div>
      <table class="queueTable"><thead><tr><th>受理编号 / 时间</th><th>来电来源 / 事件</th><th>办理状态</th></tr></thead><tbody>${queue}</tbody></table>
      ${queue?'':`<div class="queueEmpty">${icon('inbox')}<b>${UI.queueFilter==='all'?'暂无受理记录':'暂无'+filters.find(f=>f[0]===UI.queueFilter)[1]+'记录'}</b>${UI.queueFilter==='all'?'<small>来电和设备告警会显示在这里</small>':''}</div>`}
    </section>
    ${site?`<section class="panel">${sectionHead('monitor','设备遥测',`<span class="panelMeta">${bld}</span>`)}<div class="unitList">${units}</div></section>`:''}
    <section class="panel">${sectionHead('line','值班通讯录',`<span class="panelMeta">${cons.length} 个联络端</span>`)}<div class="directory">${contacts}</div></section>
  </div>`;
}

  // —— 监控 ——
  const BLDS = [
    { id: 'cm', name: '长明大厦', sub: '老城区长明路 88 号' },
    { id: 'wjy', name: '望江苑 6 栋', sub: '江北', gate: 'a_wjy_seen' },
    { id: 'dh', name: '东湖新村 12 栋', sub: '江北', gate: 'epi_started' },
  ];
  function vMonitor() {
    const st = S();
    const blds = BLDS.filter((b) => b.id === 'cm' || (b.id === 'wjy' ? st.alarms.some((a) => a.id === 'a_wjy') : has(b.gate)));
    if (!blds.find((b) => b.id === UI.bld)) UI.bld = 'cm';
    const nav = blds.map((b) => `<button type="button" class="sb${UI.bld === b.id ? ' on' : ''}" data-bld="${b.id}"><b>${esc(b.name)}</b><span>${esc(b.sub)}</span></button>`).join('');
    let body = '';
    if (UI.bld === 'wjy') body = vWjy();
    else if (UI.bld === 'dh') body = vDonghu();
    else body = vChangming();
    return `<div class="mon"><div class="subnav">${nav}</div><div class="monBody" data-keep="mon">${body}</div></div>`;
  }

  function shaftHTML(name, floors, carRows, st, extra) {
    return `
      <div class="shaft">
        <div class="shHead"><b>${esc(name)}</b><span>${esc(deviceCodes[UI.bld]?.[name] || '')}</span></div>
        <div class="col">
          ${floors.map((f) => `<div class="fl${carRows.includes(f) ? ' car' + (st.moving ? ' mv' : '') : ''}${f === '--' ? ' hid' : ''}${f === '8-9' ? ' gap' : ''}"><span>${f === '8-9' ? '' : esc(f)}</span></div>`).join('')}
        </div>
        <dl class="st">
          <dt>状态</dt><dd class="s-${esc(st.status)}">${esc(st.status)}</dd>
          <dt>楼层</dt><dd>${st.moving ? esc(st.moving.from) + ' → ' + esc(st.moving.to) : esc(st.floor)}</dd>
          <dt>门</dt><dd>${esc(st.door)}</dd>
          <dt>载重</dt><dd>${esc(st.load)} kg</dd>
          ${extra || ''}
        </dl>
      </div>`;
  }

  function vChangming() {
    const st = S();
    if (st.clock >= '2026-06-24') {
      return `<div class="bldHead"><b>长明大厦</b><span>老城区长明路 88 号</span></div>
        <div class="gone">采集装置离线。<br>备注：6月24日起拆除，设备已注销。</div>
        <div class="city">
          <h4>全市　23:05 起在 12 ↔ 14 层之间往返的电梯：41 部</h4>
          <ul>
            <li>东湖新村 12 栋 2#　12 → 14 → 12 → 14 ……　21 kg</li>
            <li>江滨小区 3 栋 1#　12 → 14 → 12 ……　64 kg</li>
            <li>解放路 17 号 2#　14 → 12 → 14 ……　133 kg</li>
            <li>望江苑 6 栋 1#　12 → 14 ……　58 kg</li>
            <li>临江大学 9 号楼 3#　12 → 14 → 12 ……　212 kg</li>
            <li>……</li>
          </ul>
        </div>`;
    }
    const shafts = siteUnits('cm').map(([l, s]) => {
      const rows = s.moving ? [s.moving.to === '12/14' ? '14' : s.moving.to] : [s.floor];
      return shaftHTML(l, D.floors, rows, s);
    }).join('');
    const recent = D.liftLog.filter((e) => e.t <= st.clock && e.t.slice(0, 10) >= '2026-06-17' && e.t >= '2026-06-17 20:00:00').slice(-10).reverse();
    return `
      <div class="bldHead"><b>长明大厦</b><span>老城区长明路 88 号 · 28 层（13 层为设备转换层）· 3 部电梯</span></div>
      <div class="shafts">${shafts}</div>
      <h4 class="recentH">最近事件</h4>
      <table class="tbl small">${recent.map((e) => rowHTML(e, true)).join('') || '<tr><td>今晚还没有事件。</td></tr>'}</table>`;
  }

  function vWjy() {
    const done = S().alarms.some((a) => a.id === 'a_wjy' && a.state === 'done');
    const floors = ['18', '17', '16', '15', '14', '13', '12', '11', '10', '9', '8-9', '8', '7', '6', '5', '4', '3', '2', '1'];
    const st = siteUnits('wjy')[0][1];
    return `<div class="bldHead"><b>望江苑 6 栋</b><span>江北 · 18 层 · 1 部电梯</span></div>
      <div class="shafts">${shaftHTML('1#', floors, [st.moving?.to || (done ? '9' : '8-9')], st)}</div>`;
  }

  function vDonghu() {
    const floors = ['18', '17', '16', '15', '14', '13', '12', '11', '10', '9', '8', '7', '6', '5', '4', '3', '2', '1'];
    const st = siteUnits('dh')[0][1];
    return `<div class="bldHead"><b>东湖新村 12 栋</b><span>江北 · 18 层 · 2 部电梯</span></div>
      <div class="shafts">${shaftHTML('2#', floors, ['14'], st)}</div>
      <p class="tip">${st.moving ? '23:05 起，轿厢内交替选择 12、14 层。' : '23:05 起，内选 12、14 交替 14 次，逐次停靠开门。23:09 停 14 层。'}</p>`;
  }

  // —— 运行记录 ——
  function rowHTML(e, withLift) {
    const st = S();
    const hm = e.t.slice(11, 19);
    let ev = '', fl = '', ld = '', note = '';
    const pending = (endHM) => E.day(e.t) + ' ' + endHM > st.clock;
    switch (e.k) {
      case 'run':
        ev = e.note || '运行'; fl = `${e.from} → ${e.to}`; ld = e.load + ' kg';
        note = (e.call ? e.call + '；' : '') + (pending(e.arr) ? '运行中' : e.arr + ' 到达');
        break;
      case 'seq':
        ev = '内选'; fl = `12、14 交替 ${e.n} 次`; ld = e.load + ' kg';
        if (pending(e.endT)) note = '运行中';
        else note = e.mode === 'hidden' ? `未在 12、14 层停靠；${e.endT} 停靠 --，开门` : `在 12、14 层之间往返，逐次停靠开门；${e.endT} 停 ${e.end} 层`;
        break;
      case 'door': ev = e.state === '开' ? '开门' : '关门'; ld = e.load !== undefined ? e.load + ' kg' : ''; break;
      case 'fault': ev = '故障'; note = e.text; break;
      case 'restore': ev = '恢复'; note = e.text; break;
      case 'offline': ev = '通讯中断'; note = pending(e.back) ? '控制柜无响应' : `控制柜无响应，${e.back} 恢复`; break;
      case 'alarm': ev = '一键报警'; note = `接警：${e.who}` + (pending(e.end) ? '，通话中' : `，${e.end} 结束`); break;
      case 'talk': ev = '坐席呼出'; note = e.who + (pending(e.end) ? '，通话中' : `，${e.end} 结束`); break;
      case 'mode': ev = '钥匙开关'; note = '切换为' + e.mode; break;
      default: ev = e.k;
    }
    const cls = e.k === 'fault' || e.k === 'offline' ? ' class="bad"' : (fl.includes('--') || note.includes('--') ? ' class="hid"' : '');
    return `<tr${cls}><td class="m">${esc(hm)}</td>${withLift ? `<td class="m">${esc(e.lift)}</td>` : ''}<td>${esc(ev)}</td><td class="m">${esc(fl)}</td><td class="m r">${esc(ld)}</td><td>${esc(note)}</td></tr>`;
  }

  function vLogs() {
    const st = S();
    const days = D.logDays.filter((d) => d + ' 00:00:00' <= st.clock);
    if (!days.includes(UI.logDay)) UI.logDay = days[days.length - 1];
    const lifts = ['1#', '2#', '3#', '全部'];
    const rows = D.liftLog.filter((e) => E.day(e.t) === UI.logDay && e.t <= st.clock && (UI.logLift === '全部' || e.lift === UI.logLift));
    const dlab = (d) => d.slice(5).replace('-', '月').replace(/^0/, '') + '日';
    return `
      <div class="logs">
        <div class="bldHead"><b>长明大厦</b><span>物联网采集记录 · 保留 90 天</span></div>
        <div class="filters">
          <div class="seg">${lifts.map((l) => `<button type="button" class="${UI.logLift === l ? 'on' : ''}" data-loglift="${l}">${l}</button>`).join('')}</div>
          <div class="seg">${days.map((d) => `<button type="button" class="${UI.logDay === d ? 'on' : ''}" data-logday="${d}">${dlab(d)}</button>`).join('')}</div>
        </div>
        <div class="tblWrap" data-keep="logs-${UI.logLift}-${UI.logDay}">
          <table class="tbl">
            <thead><tr><th>时间</th>${UI.logLift === '全部' ? '<th>梯</th>' : ''}<th>事件</th><th>楼层</th><th class="r">载重</th><th>说明</th></tr></thead>
            <tbody>${rows.map((e) => rowHTML(e, UI.logLift === '全部')).join('') || '<tr><td colspan="6" class="empty">这一天没有记录。</td></tr>'}</tbody>
          </table>
        </div>
        <p class="tip">“--”表示该停靠层没有楼层按钮。空梯载重为 0 公斤。</p>
      </div>`;
  }

  // —— 档案 ——
  function vArchive() {
    const st = S();
    const subs = [['handover', '交接本'], ['registry', '长明大厦档案'], ['orders', '长明历史工单'], ['tonight', '本班受理记录'], ['weather', '气象记录']];
    const nav = subs.map(([id, n]) => `<button type="button" class="sb${UI.arch === id ? ' on' : ''}" data-arch="${id}"><b>${n}</b></button>`).join('');
    let body = '';
    if (UI.arch === 'handover') {
      body = `<div class="paper"><div class="paperMeta">临江 96333　｜　交班记录</div><h3>${esc(D.handover.title)}</h3>${D.handover.lines.map((l) => `<p>${esc(l)}</p>`).join('')}</div>`;
    } else if (UI.arch === 'registry') {
      const r = D.registry;
      body = `<h3>${esc(r.name)}</h3>
        <table class="tbl kv">${r.rows.map(([k, v]) => `<tr><th>${esc(k)}</th><td>${esc(v)}</td></tr>`).join('')}</table>
        <h4>使用单位与联系人（历次登记）</h4>
        <table class="tbl"><thead><tr><th>登记日期</th><th>使用单位</th><th>负责人</th><th>应急联系人</th></tr></thead>
        <tbody>${r.contacts.map((c) => `<tr>${c.map((x) => `<td>${esc(x)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
    } else if (UI.arch === 'orders') {
      const rows = D.orders.filter((o) => E.visible(o));
      body = `<h3>长明大厦 · 历史工单</h3><div class="orders">${rows.map((o) => {
        let text = o.text;
        if (o.id === 'o0022') {
          const k = Object.keys(D.remarks).find((x) => has(x));
          text = k ? D.remarks[k] : '';
        }
        return `<div class="od${o.id === 'o2016' ? ' old' : ''}"><div class="odT">${esc(o.t)}</div><div class="odL">${esc(o.lift)}</div><div class="odB"><b>${esc(o.type)}</b><p>${esc(text)}</p>${o.extra ? `<p class="ex">${esc(o.extra)}</p>` : ''}</div><div class="odW">${esc(o.who)}</div></div>`;
      }).join('')}</div>`;
    } else if (UI.arch === 'tonight') {
      body = `<h3>本班受理记录</h3><table class="tbl"><thead><tr><th>编号</th><th>时间</th><th>来源</th><th>事件</th><th>状态</th></tr></thead><tbody>${jobsOfShift().map((a) => `<tr><td><button class="jobLink" type="button" data-ticket="${a.id}">${jobNumber(a)}</button></td><td class="m">${esc(E.hm(a.at))}</td><td>${esc(a.place)} ${esc(a.lift)}</td><td>${esc(a.type)}</td><td>${jobState(a) === 'ring' ? '待受理' : jobState(a) === 'live' ? '处置中' : '已处理'}</td></tr>`).join('') || '<tr><td colspan="5">暂无本班记录</td></tr>'}</tbody></table>`;
    } else {
      body = `<h3>气象记录 · 临江</h3><table class="tbl kv">${D.weather.filter((w) => !w[2] || E.fullTime(w[2]) <= st.clock).map(([k, v]) => `<tr><th>${esc(k)}</th><td>${esc(v)}</td></tr>`).join('')}</table>`;
    }
    return `<div class="arch"><div class="subnav">${nav}</div><div class="archBody" data-keep="arch-${UI.arch}">${body}</div></div>`;
  }

  // —— 录音 ——
  function vRec() {
    const st = S();
    const recs = visRecs();
    const groups = [
      ['今晚', recs.filter((r) => r.t >= '2026-06-17')],
      ['长明 2# · 历史', recs.filter((r) => r.t < '2026-06-17' && r.id !== 'r2016')],
      ['光盘', recs.filter((r) => r.id === 'r2016')],
    ].filter((g) => g[1].length);
    if (UI.rec && !recs.find((r) => r.id === UI.rec)) UI.rec = null;
    const cur = recs.find((r) => r.id === UI.rec);
    const w = st.wait;
    const sendable = cur && w && w.type === 'act' && w.id === 'send:' + cur.id;
    return `
      <div class="recs">
        <div class="subnav list">${groups.map(([g, rs]) => `<h5>${esc(g)}</h5>` + rs.map((r) =>
          `<button type="button" class="sb${UI.rec === r.id ? ' on' : ''}" data-rec="${r.id}"><b>${esc(r.title)}</b><span>${esc(r.t)}　${esc(r.dur)}${st.seen['rec:' + r.id] ? '' : '　<i class="new">新</i>'}</span></button>`).join('')).join('')}</div>
        <div class="recBody" data-keep="rec-${UI.rec || ''}">
          ${cur ? `
            <div class="recHead"><b>${esc(cur.title)}</b><span>${esc(cur.t)}　时长 ${esc(cur.dur)}　坐席：${esc(cur.who)}</span>
              ${sendable ? `<button type="button" class="btn red" data-send="${cur.id}">发给罗卫东</button>` : ''}</div>
            <div class="transBar">${icon('rec')} 通话转写</div>
            <div class="trans">${recLines(cur).map((l) => l.s ? `<p><b>${esc(l.s)}</b>${esc(l.text)}</p>` : `<p class="snd">${esc(l.text)}</p>`).join('')}</div>`
          : '<p class="empty">选择录音可查看通话文字，方括号内为现场声音。</p>'}
        </div>
      </div>`;
  }

  // —— 手机 ——
  function vPhone() {
    const st = S();
    const apps = [['stream', '直播'], ['forum', '论坛'], ['chat', '微信']];
    let body = '';
    if (UI.app === 'stream') body = UI.profile ? appProfile() : appStream();
    else if (UI.app === 'forum') body = appForum();
    else body = appChat();
    return `
      <div class="phoneWrap">
        <div class="phone">
          <div class="pbar"><span>${esc(E.hm(st.clock))}</span><span class="phoneIndicators">4G <i aria-hidden="true"></i></span></div>
          <div class="pbody app-${UI.app}" data-keep="phone-${UI.app}-${UI.app === 'forum' ? UI.thread || 'list' : UI.app === 'chat' ? UI.chat || 'list' : UI.profile ? 'profile' : 'channel'}">${body}</div>
          <div class="pnav">${apps.map(([id, n]) => `<button type="button" class="${UI.app === id ? 'on' : ''}" data-app="${id}" aria-pressed="${UI.app===id}">${icon(id)}<span>${n}</span>${appBadge(id) ? '<i class="dot"></i>' : ''}</button>`).join('')}</div>
        </div>
      </div>`;
  }

  function frameAudio(f) {
    if (f.audio === 'call2309') {
      return D.dyn.call2309(has).map(([s, t]) => s === '沈青' ? `轿厢喇叭里的女声：“${t}”` : s ? `${s}：“${t}”` : t);
    }
    return f.audio;
  }

  function frameHTML(f, live) {
    const banned = f.t === '01:05:00';
    const slate = f.t === '00:15:52';
    return `
      <div class="screen${banned ? ' streamClosed' : ''}">
        <div class="scTop"><span class="${live ? 'live' : 'rep'}">${banned ? '直播结束' : live ? '● 直播中' : '录屏'}</span><span>${esc(f.t)}</span><span>${f.view !== '——' ? '在线 ' + esc(f.view) : ''}</span></div>
        ${banned ? '' : `<div class="scCam">${esc(f.cam)}</div>`}
        ${banned ? '' : slate ? '<div class="videoSlate">夜游神<br><b>独自夜探 23–28F</b></div>' : `<div class="frameStill"${f.lighting ? ` data-lighting="${esc(f.lighting)}"` : ''}><img class="framePic" src="assets/${f.t.replace(/:/g,'')}.jpg" alt="${esc(f.cam)}"></div>`}
        <div class="scDesc">${esc(f.desc)}</div>
        ${frameAudio(f).map((a) => `<div class="scAud">${esc(a)}</div>`).join('')}
      </div>
      ${f.dm.length ? `<div class="dm"><h4>弹幕</h4>${f.dm.map((d) => `<p class="${d.startsWith('房管') ? 'adm' : d.startsWith('［') ? 'sysm' : ''}">${esc(d)}</p>`).join('')}</div>` : ''}`;
  }

  function appStream() {
    const frames = visFrames();
    const head = `<header class="sHead"><i class="streamAvatar" aria-hidden="true">夜</i><div><b>${esc(D.profile.name)}</b><small>${esc(D.profile.fans)} 粉丝</small></div><button type="button" class="lnk" data-profile="1">主播主页</button></header>`;
    const title = `<h2 class="streamTitle">${esc(D.streamTitle)}</h2>`;
    if (!frames.length) {
      return head + `<section class="streamStandby"><div>直播预告</div><time datetime="2026-06-17T22:00">22:00</time><p>6 月 17 日开播</p></section>` + title +
        `<section class="channelArchive"><h3>往期视频</h3><button type="button" data-profile="1"><img src="assets/video-1.jpg" alt=""><span><b>${esc(D.profile.video.title)}</b><small>${esc(D.profile.video.date)} · ${esc(D.profile.video.plays)}次播放</small></span>${icon('chevron')}</button></section>`;
    }
    if (!has('replay')) {
      const frame = frames[frames.length - 1];
      const live = frame.t !== '01:05:00';
      return head + title + frameHTML(frame, live);
    }
    if (!Number.isInteger(UI.frame) || UI.frame < 0 || UI.frame >= frames.length) UI.frame = 0;
    const options = frames.map((f, i) => `<option value="${i}" ${i===UI.frame?'selected':''}>${esc(f.t)}　${esc(f.cam === '——' ? '直播结束' : f.cam)}</option>`).join('');
    return head + title + `<div class="repBar">赵宇的录屏 · 共 ${frames.length} 段</div>
      <div class="replayControls"><button type="button" data-frame="${UI.frame - 1}" ${UI.frame === 0 ? 'disabled' : ''} aria-label="上一段">‹</button><select id="frameSelect" aria-label="跳至录屏片段">${options}</select><button type="button" data-frame="${UI.frame + 1}" ${UI.frame === frames.length - 1 ? 'disabled' : ''} aria-label="下一段">›</button></div>` + frameHTML(frames[UI.frame], false);
  }

  function appProfile() {
    const p = D.profile;
    return `<div class="sHead profileHead"><button type="button" class="lnk" data-profile="0">‹ 直播间</button><b>主播主页</b></div>
      <div class="prof"><div class="avatar">夜</div><b>${esc(p.name)}</b><span>粉丝 ${esc(p.fans)}</span><p>${esc(p.bio)}</p></div>
      <div class="vid"><h4>${esc(p.video.title)}</h4><span>${esc(p.video.date)}　播放 ${esc(p.video.plays)}</span>
        ${p.video.frames.map((x,i) => `<div class="screen mini"><img class="framePic" loading="lazy" src="assets/video-${i+1}.jpg" alt="往期视频第 ${i+1} 帧"><div class="scDesc">${esc(x)}</div></div>`).join('')}
        <h5>热门评论</h5>${p.video.comments.map((c) => `<p class="cm">${esc(c)}</p>`).join('')}</div>`;
  }

  function appForum() {
    const threads = visThreads();
    if (UI.thread) {
      const t = threads.find((x) => x.id === UI.thread);
      if (t) {
        const posts = visPosts(t);
        return `<div class="fHead"><button type="button" class="lnk" data-thread="">← 鬼话连篇</button></div>
          <div class="fThread"><h3>${esc(t.title)}</h3>
          ${posts.map((p, i) => `<div class="fp${p.del ? ' del' : ''}${p.user === '七回' ? ' op' : ''}"><div class="fpH"><b>${esc(p.user || '　')}</b><span>${i + 1} 楼　${esc(p.t)}</span></div><div class="fpB">${br(p.text)}</div></div>`).join('')}
          </div>`;
      }
      UI.thread = null;
    }
    const fold = s => s.normalize('NFKC').replace(/\s+/g,'').toLowerCase();
    const q = fold(UI.search);
    const last = (t) => { const ps = visPosts(t); return ps[ps.length - 1]?.t || t.t; };
    let list = threads.slice().sort((a, b) => (last(a) < last(b) ? 1 : -1));
    if (q) list = list.filter((t) => fold(t.title).includes(q) || visPosts(t).some((p) => fold(p.text).includes(q) || fold(p.user || '').includes(q)));
    return `<div class="fTop"><b>临江论坛</b><span>社区版块 › 鬼话连篇</span></div>
      <div class="fSearch"><input id="fq" type="search" aria-label="搜索帖子、回复或用户名" placeholder="搜帖子、回复、用户名" value="${esc(UI.search)}"><button type="button" class="btn" data-fsearch="1">搜索</button></div>
      <div class="fList">${list.map((t) => `<button type="button" class="ft" data-thread="${t.id}"><b>${esc(t.title)}</b><span>${esc(t.author)}　回复 ${visPosts(t).length - 1}　最后 ${esc(last(t).slice(0, 16))}</span></button>`).join('') || '<p class="empty forumEmpty">没找到相关帖子。<button type="button" class="lnk" data-clearsearch="1">查看全部帖子</button></p>'}</div>`;
  }

  const contactsAvatars = {'罗卫东':'luo','赵宇':'zhao','何玉芬':'he','沈青':'shen','值班长 韩露':'han','维保调度':'maintenance'};
  function chatAvatar(from, group=false) {
    if (group) return '<span class="chatAvatar groupAvatar">'+['han','maintenance','shen','zhao'].map(n=>'<img src="assets/avatar-'+n+'.jpg" alt="">').join('')+'</span>';
    return '<img class="chatAvatar" src="assets/avatar-'+contactsAvatars[from]+'.jpg" alt="">';
  }
  function appChat() {
    const chats = visChats();
    if (UI.chat) {
      const c = chats.find((x) => x.id === UI.chat);
      if (c) {
        const ms = visMsgs(c);
        const typing=Array.from(pendingMessages.values()).find(m=>m.chat===c.id);
        const reply=availableReply(c,ms);
        return `<div class="cHead"><button type="button" class="lnk" data-chat="" aria-label="返回微信会话列表">‹</button><b>${esc(c.name)}</b></div>
          <div class="cMsgs">${ms.map((m,i) => {
            const mine = m.from === '沈青';
            const minute = t => Date.parse(E.fullTime(t).replace(' ','T')+'Z') / 60000;
            const stamp = !i || minute(m.t) - minute(ms[i-1].t) >= 5 || E.fullTime(m.t).slice(0,10)!==E.fullTime(ms[i-1].t).slice(0,10);
            let inner = '';
            if (m.text) inner = esc(m.text);
            else if (m.photo) inner = `<button type="button" class="ph phThumb" data-photo="${m.photo}"><img loading="lazy" src="assets/${m.photo}.jpg" alt=""><span>${esc(D.photos[m.photo].title)}</span></button>`;
            else if (m.block) inner = `<pre>${esc(D.blocks[m.block])}</pre>`;
            else if (m.file) inner = `<button type="button" class="ph fileMsg" data-openreplay="1">${icon('rec')}<span>${esc(m.file)}<small>视频文件 · MP4</small></span></button>`;
            const tt = m.t.length > 5 ? m.t.slice(5, 16) : m.t;
            return `<div class="msg${mine ? ' mine' : ''}">${stamp?`<time class="messageTime">${esc(tt)}</time>`:''}<div class="bubbleRow">${chatAvatar(m.from)}<div class="messageContent">${c.id==='group'?`<span class="mt">${esc(m.from)}</span>`:''}<div class="bub${m.photo?' pictureBubble':''}">${inner}</div></div></div></div>`;
          }).join('')}${typing?`<div class="msg typingMessage" role="status" aria-label="${esc(typing.from)}正在输入">${c.id==='group'?`<span class="typingName">${esc(typing.from)}</span>`:''}<div class="bubbleRow">${chatAvatar(typing.from)}<div class="bub typingDots" aria-hidden="true"><i></i><i></i><i></i></div></div></div>`:''}</div>
          ${reply?`<div class="chatReply"><button type="button" data-chat-reply="${esc(reply.id)}"><small>回复</small>${esc(reply.send)}</button></div>`:''}`;
      }
      UI.chat = null;
    }
    return `<div class="cTop"><b>微信</b></div><div class="cList">${chats.slice().sort((a,b)=>{const last=c=>visMsgs(c).slice(-1)[0];const stamp=c=>last(c)?E.fullTime(last(c).t):'';return stamp(b).localeCompare(stamp(a));}).map((c) => {
      const ms = visMsgs(c);
      const lastM = ms[ms.length - 1];
      const unread = ms.length - seenN('chat:' + c.id);
      const prev = lastM ? (lastM.text || (lastM.photo ? '［照片］' : lastM.block ? '［转发］大堂监控' : '［文件］')) : '';
      return `<button type="button" class="cl" data-chat="${c.id}">${chatAvatar(c.name,c.id==='group')}<div class="conversation"><b>${esc(c.name)}</b><span>${esc(prev)}</span></div><time>${lastM?esc(E.hm(E.fullTime(lastM.t))):''}</time>${unread > 0 ? `<i class="cnt">${unread}</i>` : ''}</button>`;
    }).join('')}</div>`;
  }

  // —— 笔记 ——
  function vNotes() {
    const st = S();
    const w = st.wait;
    let q = '';
    if (w && w.type === 'ask') {
      const p = D.puzzles[w.id];
      const lv = st.hintLv[w.id] || 0;
      q = `<section class="nq"><h3>当前问题</h3><p class="qq"><b>${esc(p.asker)}：</b>${esc(p.prompt)}</p>
        <ol class="hints">${p.hints.slice(0, lv).map((h, i) => `<li><em>${['方向', '材料', '答案'][i]}</em>${esc(h)}</li>`).join('')}</ol>
        ${lv < 3 ? `<button type="button" class="btn" data-hint="${w.id}">${lv === 0 ? '查看提示' : lv === 1 ? '查看相关材料' : '直接看答案'}</button>` : ''}</section>`;
    }
    const facts = st.notes.map((id) => `<li>${esc(D.notes[id] || id)}</li>`).join('');
    const said = Object.keys(st.solved).filter((id) => id !== 't0').map((id) => `<li><b>${esc(D.puzzles[id].title)}</b>${esc(E.sentence(D.puzzles[id], st.solved[id]))}</li>`).join('');
    return `<div class="notes" data-keep="notes">${q}
      <section><h3>记下的事</h3><ul class="facts">${facts || '<li class="empty">还没有。</li>'}</ul></section>
      <section><h3>我的回答</h3><ul class="facts said">${said || '<li class="empty">还没有。</li>'}</ul></section></div>`;
  }

  // ---------- 右侧通话/记录 ----------
  function speechPlace(person, line) {
    if (person === '赵宇' && line?.who !== '赵宇') return '邻座';
    return line ? '电话里' : '身旁';
  }

  function replyPrompt(person) {
    if (!person) return '';
    const place = speechPlace(person, S().call);
    const text = place === '电话里' ? '电话' : '值班室';
    const channel = place === '电话里' ? 'phone' : 'room';
    const view = UI.talkFilter !== 'all' && UI.talkFilter !== channel
      ? `<button type="button" data-talk-filter="${channel}">查看对话</button>` : '';
    return `<div class="replyPrompt" data-channel="${channel}">${icon(place === '电话里' ? 'line' : 'user')}${esc(text)}${view}</div>`;
  }

  function transcriptHTML(entries, filter) {
    const lines = [], blocks = [];
    let nearby = '', previousRecipient = '', lastTime = '', block;
    function add(channel, index, html, newBlock = false) {
      if (channel !== block?.channel || newBlock) {
        block = {channel, rows:[]};
        blocks.push(block);
      }
      block.rows.push(html.replace('>', ' data-log-index="' + index + '">'));
    }
    entries.forEach((x, i) => {
      const line = lines.at(-1);
      if (x.k === 'call') {
        lines.push({who:x.who, peer:x.who});
        add('phone', i, `<div class="ln callh"><span>${x.dir === 'in' ? '来电' : '呼出'}</span>${esc(x.who)}</div>`, true);
      } else if (x.k === 'hang') {
        lines.pop();
        add('phone', i, `<div class="ln hang">通话结束${x.text ? '　' + esc(x.text) : ''}</div>`);
        block = null; // A held call can resume after this line closes.
      } else if (x.k === 'say') {
        const mine = x.who === '沈青', prev = entries[i-1], next = entries[i+1];
        // Recover the addressee of replies written before saves included the “to” field.
        const answeringZhao = prev?.k === 'say' && prev.who === '赵宇' &&
          (prev.cls === 'q' || (next?.k === 'say' && next.who === '赵宇'));
        const to = x.to || (answeringZhao ? '赵宇' : line?.peer || nearby);
        const place = speechPlace(mine ? to : x.who, line);
        const channel = place === '电话里' ? 'phone' : 'room';
        if (!mine && line && channel === 'phone') line.peer = x.who;
        if (!mine && channel === 'room') nearby = x.who;
        const recipient = mine ? to : '';
        const continuation = block?.channel === channel && prev?.k === 'say' && prev.who === x.who && prev.t === x.t && previousRecipient === recipient;
        previousRecipient = recipient;
        const speaker = `<div class="speaker"><b>${esc(x.who)}</b><time>${esc(E.hm(x.t))}</time></div>`;
        add(channel, i, `<div class="ln say${continuation ? ' continuation' : ''}${mine ? ' me' : ''}${x.cls === 'q' ? ' q' : ''}">${continuation ? '' : speaker}<p>${esc(x.text)}</p></div>`);
      } else if (x.k === 'time') {
        lastTime = x.t;
        add('other', i, `<div class="tdiv"><span>${esc(E.hm(x.t))}</span></div>`);
      } else if (x.k === 'sys' || x.k === 'narr') {
        const prefix = E.hm(x.t) + '　';
        const text = x.k === 'sys' && x.t === lastTime && x.text.startsWith(prefix) ? x.text.slice(prefix.length) : x.text;
        add(x.k === 'narr' && line ? 'phone' : 'other', i, `<div class="ln ${x.k}">${esc(text)}</div>`);
      }
    });
    return blocks.filter(b=>filter === 'all' || filter === b.channel).map(b=>{
      const rows = b.rows.join('');
      if (b.channel === 'other') return rows;
      const phone = b.channel === 'phone', title = phone ? '电话通话' : '值班室交谈';
      return `<section class="speechBlock" data-channel="${b.channel}" aria-label="${title}"><h3>${icon(phone ? 'line' : 'user')}${title}</h3>${rows}</section>`;
    }).join('');
  }

  function renderTalk() {
    const st = S();
    const [kind,label] = seatStatus();
    const pending = st.alarms.find(a => a.state === 'ring');
    const channel = st.call ? ((st.call.dir === 'in' ? '呼入　' : '呼出　') + st.call.who) : pending ? pending.place + '　' + (pending.lift || pending.type) : '二号席 · 沈青';
    const filters = [['all','全部'],['phone','电话'],['room','值班室']].map(([id,name])=>
      `<button type="button" data-talk-filter="${id}" aria-pressed="${UI.talkFilter===id}">${name}</button>`).join('');
    $('#talkHead').innerHTML = `<div class="logHeading">${icon('headset')}<strong>值班记录</strong><span class="sig ${kind}"><i></i>${label}</span></div><div class="channelLine"><span>${st.call ? '当前通话' : pending ? '等待受理' : '当前席位'}</span><b>${esc(channel)}</b>${pending?`<button type="button" class="channelTake" data-ticket="${pending.id}">受理单 ${icon('chevron')}</button>`:''}</div><div class="talkFilters" role="group" aria-label="筛选值班记录">${filters}</div>`;
    const log = $('#talkLog');
    const note = st.wait?.type==='card' ? E.currentNode() : null;
    const noteText = note ? `<article class="shiftNote"><header>沈青的值班手记</header><h2>${esc(note.title)}</h2><small>${esc(note.sub||'')}</small>${(note.text||[]).map(t=>`<p>${esc(t)}</p>`).join('')}</article>` : '';
    // 记录没变就不重画，免得切页时滚动条被拽回底部
    const sameLog = UI._logRef === st.log;
    const sameView = sameLog && UI._logFilter === UI.talkFilter;
    const previousLength = sameView ? UI._logLen : null;
    if (UI._logCard===note && sameView && UI._logLen === st.log.length && UI.shownLog === st.log.length) { renderCtl(); positionTalk(); return; }
    UI._logRef = st.log;
    UI._logLen = st.log.length;
    UI._logCard=note;
    UI._logFilter = UI.talkFilter;
    const history = transcriptHTML(st.log, UI.talkFilter);
    const empty = UI.talkFilter==='phone' ? '暂无通话记录。' : '暂无值班室对话。';
    log.innerHTML = history + noteText || (UI.talkFilter==='all' ? '' : `<p class="empty">${empty}</p>`);
    UI.shownLog = st.log.length;
    const rows = Array.from(log.querySelectorAll('[data-log-index]'));
    UI.pendingLog = note ? log.lastElementChild : previousLength===null ? rows.at(-1) : rows.find(row=>Number(row.dataset.logIndex)>=previousLength);
    renderCtl();
    positionTalk();
  }

  function positionTalk() {
    const log = $('#talkLog'), row = UI.pendingLog;
    if (UI.title || !row || !log.clientHeight) return;
    const heading = row.closest('.speechBlock')?.querySelector('h3');
    log.scrollTop += row.getBoundingClientRect().top - log.getBoundingClientRect().top - (heading?.offsetHeight || 0) - 10;
    UI.pendingLog = null;
  }

  function renderCtl() {
    const st = S();
    const w = st.wait;
    const ctl = $('#talkCtl');
    let html = '';
    if (!w) html = '';
    else if (w.type === 'card') html = `<button type="button" class="btn wide" data-cont="1">${esc(E.currentNode().btn||'继续值班')}</button>`;
    else if (w.type === 'next') html = `<button type="button" class="btn wide" data-cont="1">${esc(w.label)}</button>`;
    else if (w.type === 'choice') html = replyPrompt(E.currentNode().to) + E.choiceOpts().map((o) => `<button type="button" class="btn opt" data-choice="${o.i}">${esc(o.label)}</button>`).join('');
    else if (w.type === 'act') {
      const label = w.id.startsWith('answer:') ? '查看待受理来电' : w.id.startsWith('dial:') ? '打开通讯录' : w.id.includes('handover') ? '查看交接本' : w.id.includes('order') ? '查看历史工单' : w.id.startsWith('send:') || w.id.startsWith('play:') ? '打开通话录音' : '打开手机';
      html = `<div class="actH"><small>待办事项</small>${esc(w.hint)}</div><button type="button" class="btn actionBtn" data-goact="${esc(w.id)}">${label}${icon('arrow')}</button>`;
    }
    else if (w.type === 'ask') html = composer(w.id);
    else if (w.type === 'end') html = '<div class="actH">（完）</div>';
    if (html !== UI._ctlHTML) {
      UI._ctlHTML = html;
      ctl.innerHTML = html;
    }
  }

  function composer(id) {
    const p = D.puzzles[id];
    const st = S();
    const dr = UI.draft[id] || (UI.draft[id] = st.answerDraft?.id === id ? st.answerDraft.values : {});
    const lv = st.hintLv[id] || 0;
    return `<div class="ask">
      ${replyPrompt(p.asker)}
      <div class="askT">${esc(p.title)}${p.oneShot ? '<em>只能说一次</em>' : ''}</div>
      ${p.slots.map((sl) => `<div class="slot"><div class="slL">${esc(sl.label)}</div><div class="chips">${sl.options.map((o) => {
        const on = sl.type === 'multi' ? (dr[sl.key] || []).includes(o.v) : dr[sl.key] === o.v;
        return `<button type="button" class="chip${on ? ' on' : ''}" aria-pressed="${on}" data-slot="${esc(id)}|${esc(sl.key)}|${esc(o.v)}|${sl.type}">${esc(o.label)}</button>`;
      }).join('')}</div></div>`).join('')}
      <div class="askBtns"><button type="button" class="btn primary" data-submit="${esc(id)}">说出来</button>
        ${lv < 3 ? `<button type="button" class="btn ghost" data-hint="${esc(id)}">提示</button>` : ''}</div>
      ${lv ? `<ol class="hints">${p.hints.slice(0, lv).map((h, i) => `<li><em>${['方向', '材料', '答案'][i]}</em>${esc(h)}</li>`).join('')}</ol>` : ''}
    </div>`;
  }

  function syncThemeButtons() {
    const day = document.documentElement.dataset.theme === 'day';
    const label = day ? '切换到夜间模式' : '切换到日间模式';
    document.querySelectorAll('[data-theme-toggle]').forEach(btn => {
      btn.innerHTML=icon(day ? 'moon' : 'sun') + (btn.hasAttribute('data-show-label') ? (day?'夜间模式':'日间模式') : '');
      btn.setAttribute('aria-label',label); btn.title=label;
    });
  }
  function toggleTheme() {
    const mode=document.documentElement.dataset.theme === 'day' ? 'night' : 'day';
    document.documentElement.dataset.theme=mode;
    document.querySelector('meta[name="theme-color"]').content=mode==='day'?'#f5f6f7':'#191a1c';
    try { localStorage.setItem('erhaoti.theme',mode); } catch {}
    syncThemeButtons();
  }

  function savePanelHTML() {
    const canSave=!!S().wait;
    const rows=[1,2,3].map(slot=>{
      let item, damaged=false;
      try { item=E.readSlot(slot); } catch { damaged=true; }
      const subtitle=item ? esc(D.chapters[item.progress.chapter])+' · '+esc(item.progress.clock.slice(5,16)) : damaged ? '无法读取' : '空存档位';
      return `<div class="saveRow"><div><strong>存档 ${slot}</strong><small>${subtitle}</small></div><div class="slotButtons">
        <button type="button" class="btn" data-slot-save="${slot}" ${canSave && E.storage?'':'disabled'}>${item||damaged?'覆盖':'保存'}</button>
        <button type="button" class="btn" data-slot-load="${slot}" ${item?'':'disabled'}>读取</button>
        ${item?`<button type="button" class="btn" data-slot-export="${slot}">导出</button>`:''}</div></div>`;
    }).join('');
    return `<section class="ovCard savePanel"><header><h2>值班存档</h2><button type="button" class="btn" data-save-close>返回</button></header>
      <p class="saveLead">${canSave ? '当前进度　'+esc(D.chapters[S().chapter])+' · '+esc(S().clock.slice(5,16)) : '可读取手动存档，或从文件恢复值班。'}</p>
      ${rows}<div class="fileActions"><button type="button" class="btn primary" data-save-export ${canSave?'':'disabled'}>导出当前进度</button><button type="button" class="btn" data-save-import>导入存档</button></div>
      <p class="saveHint">手动存档保存在此浏览器。导出的 JSON 文件可在其他设备导入。</p>
      <p class="saveNotice" role="status">${esc(UI.saves.message)}</p></section>`;
  }
  function saveNotice(message) {
    if (!UI.saves) return;
    UI.saves.message=message;
    const el=$('.saveNotice'); if(el) el.textContent=message;
  }
  function restore(item) {
    const info=D.chapters[item.progress.chapter]+' · '+item.progress.clock.slice(5,16);
    if (S().wait && !confirm('读取「'+info+'」并替换当前自动进度？')) return;
    E.restoreSnapshot(item);
    resetShiftView();
    UI.title=false; UI.shownLog=S().log.length; UI.endSeen=!!S().ending;
    armAudio(); render();
    toast(E.storage?'已恢复值班进度。':'已恢复到当前页面，退出前请导出存档。');
  }
  function downloadSave(item, source) {
    const stamp=new Date(item.savedAt).toISOString().replace(/[-:]/g,'').replace('T','_').slice(0,15);
    const url=URL.createObjectURL(new Blob([JSON.stringify(item)],{type:'application/json'}));
    const link=document.createElement('a');
    link.href=url; link.download='二号梯_'+source+'_'+stamp+'.json';
    document.body.append(link);link.click();link.remove();
    setTimeout(()=>URL.revokeObjectURL(url),10000);
    saveNotice('已发起存档下载。');
  }
  $('#saveFile').addEventListener('change', async ev=>{
    const file=ev.target.files[0], panel=UI.saves;
    ev.target.value='';
    if (!file || !panel) return;
    try {
      const item=E.readSnapshot(await file.text());
      if (UI.saves===panel) restore(item);
    } catch(err) { if (UI.saves===panel) saveNotice(err.message); }
  });

  // ---------- 浮层 ----------
  function renderOverlay() {
    const st = S();
    const ov = $('#overlay');
    let html = '';
    if (UI.saves) {
      html=savePanelHTML();
    } else if (UI.title) {
      const hasSave = E.hasSave() && !!st.wait;
      const t=hasSave ? st.clock : '2026-06-17 20:00:00';
      html = `<div class="signShell"><div class="signTop"><img class="stationMark" src="assets/service-center.png" width="34" height="34" alt=""><span>临江市电梯应急处置服务中心</span><b>96333</b></div>
        <div class="signBody"><figure class="signPhoto"><img src="assets/duty-room.jpg" alt="临江应急处置中心的值班大厅，二号席桌上放着通话耳机"><figcaption><span>临江市 · 新区</span><strong>接警值班大厅</strong></figcaption></figure>
        <section class="signForm"><div class="terminalCode"><i></i> 96333 / CTI-02</div><h1>坐席签入</h1><p>${E.storage && !E.saveError ? '电梯应急接警调度系统' : '此浏览器无法保存进度，关闭页面后需重新值班。'}</p>
        <dl><div><dt>值班人员</dt><dd>沈青 <small>接警员</small></dd></div><div><dt>受理席位</dt><dd>二号席</dd></div><div><dt>${hasSave?'上次值班':'排班时段'}</dt><dd class="signTime">${hasSave?esc(t.slice(0,16)):'20:00 — 次日 08:00'}</dd></div></dl>
        <button type="button" class="signBtn" data-title="${hasSave?'cont':'new'}">${icon('headset')}${hasSave?'恢复上次值班':'签入二号席'}${icon('arrow')}</button>${hasSave?'<button type="button" class="restartLink" data-title="new">重新开始值班</button>':''}</section></div>
        <div class="signFoot"><b>二号梯</b><button class="themeSwitch" type="button" data-theme-toggle data-show-label></button><button type="button" class="signSave" data-saves>存档管理</button><time>${esc(t.slice(0,10).replace(/-/g,'.'))}</time></div></div>`;
    } else if (UI.menu) {
      const got = E.endingsSeen();
      html = `<div class="ovCard"><h2>席位菜单</h2>${E.saveError || !E.storage ? '<p>当前进度未能保存，请保持页面打开。</p>' : ''}<div class="menuSound"><span>显示模式</span><button type="button" class="themeSwitch" data-theme-toggle data-show-label></button></div><div class="menuSound"><span>来电提示音</span><button type="button" data-sound="1" aria-pressed="${cueEnabled}">${cueEnabled?'已开启':'已关闭'}</button></div>
        ${weatherControls()}
        <p>已见结局　${['e1', 'e2', 'e3'].map((e) => got.includes(e) ? esc(D.endings[e].title) : '？？？').join('　')}</p>
        <div class="ovBtns col"><button type="button" class="btn" data-saves>存档管理</button><button type="button" class="btn" data-menu="close">回到值班</button><button type="button" class="btn" data-menu="signout">返回签入页</button></div></div>`;
    } else if (UI.photo) {
      const ph = D.photos[UI.photo];
      html = `<div class="ovCard photo"><div class="dialogBar"><span>微信 · 图片附件</span><button type="button" data-photozoom="1" class="zoomPic" aria-pressed="${UI.photoZoom}">${UI.photoZoom?'适应窗口':'放大原图'}</button><button type="button" class="closePic" data-closephoto="1" aria-label="关闭图片">×</button></div><div class="photoBody"><h2>${esc(ph.title)}</h2><div class="photoViewport${UI.photoZoom?' zoomed':''}"><img class="original" src="assets/${esc(UI.photo)}.jpg" alt="${esc(ph.title)}"></div><p class="phD">${br(ph.desc)}</p></div></div>`;
    } else if (st.wait && st.wait.type === 'ending' && UI.endSeen) {
      html = endingHTML(st.wait.id);
    }
    const wasOpen = ov.classList.contains('on');
    const app = $('#app');
    if (html && !wasOpen) {
      UI.returnFocus = document.activeElement;
      if (UI.photo) UI.returnSelector = '[data-photo="'+UI.photo+'"]';
      else if (UI.menu) UI.returnSelector = '#menuBtn';
      else UI.returnSelector = '';
    }
    ov.innerHTML = html;
    syncThemeButtons();
    app.inert = !!html;
    ov.setAttribute('aria-label', UI.saves ? '值班存档' : UI.title ? '坐席签入' : UI.photo ? '现场照片' : UI.menu ? '席位菜单' : '夜班值守记录');
    if (html) { ov.classList.add('on'); ov.querySelector('button')?.focus({preventScroll:true}); }
    else if (wasOpen) {
      const back = UI.returnFocus?.isConnected ? UI.returnFocus : UI.returnSelector ? $(UI.returnSelector) : null;
      (back || $('#talkCtl button') || $('#menuBtn')).focus({preventScroll:true});
    }
    ov.classList.toggle('on', !!html);
    syncWeather();
  }

  function endingHTML(id) {
    const st = S();
    const en = D.endings[id];
    const k = Object.keys(D.remarks).find((x) => has(x));
    const accused = st.picks.accuse ? (D.puzzles.accuse.slots[0].options.find((o) => o.v === st.picks.accuse.who) || {}).label : '';
    const accusation = st.picks.accuse?.who === 'lu'
      ? '罗卫东把陆文凯带回去问话。你判断的路线和电梯记录对不上。'
      : '天亮以后，罗卫东照你说的，把' + accused + '带走了。';
    const fill = (t) => t.replace('{remark}', k ? D.remarks[k] : '').replace('{accusation}', accusation);
    const got = E.endingsSeen();
    return `<div class="ovCard ending"><h2>${esc(en.title)}</h2>${en.text.map((t) => `<p>${esc(fill(t))}</p>`).join('')}
      <hr>${D.finale.map((t) => t ? `<p class="fin">${esc(t)}</p>` : '<p class="gap"></p>').join('')}
      <p class="fine">已见结局 ${got.length} / 3</p>
      <div class="ovBtns"><button type="button" class="btn" data-saves>存档管理</button>${id === 'e1' ? '<button type="button" class="btn red" data-retry="1">回到指认之前</button>' : ''}<button type="button" class="btn" data-menu="restart">从头开始</button></div></div>`;
  }

  // ---------- 总渲染 ----------
  function render() {
    syncDeliveries();
    const chapter=S().wait?.type==='card'?E.currentNode():null;
    if(!UI.title && chapter && UI.lastChapter!==chapter){UI.lastChapter=chapter;UI.mobilePane='talk';}
    if(!chapter)UI.lastChapter=null;
    const incoming = S().alarms.find(a=>a.state==='ring');
    if (!UI.title && !UI.menu && incoming && UI.lastIncoming!==incoming.id) {
      UI.lastIncoming=incoming.id; UI.ticket=incoming.id; UI.queueFilter='all'; UI.tab='desk'; UI.mobilePane='work';
      cueIncoming(incoming);
    } else if (!incoming) { UI.lastIncoming=null; stopCue(); }
    renderTop();
    renderMain();
    renderTalk();
    renderOverlay();
    const st = S();
    if (!UI.title && !UI.menu && st.wait && st.wait.type === 'ending' && !UI.endSeen && !render._et) {
      // 结局等对话放完再出
      clearTimeout(render._et);
      render._et = setTimeout(() => { render._et=null; if (S().wait?.type==='ending') { UI.endSeen = true; renderOverlay(); } }, 2200);
    }
  }
  UI.render = render;

  // ---------- 去做（act 指路） ----------
  function goAct(id) {
    UI.mobilePane='work';
    const [k, a, b] = id.split(':');
    if (k==='answer') { UI.queueFilter='ring'; UI.ticket=a; }
    if (k === 'answer' || k === 'dial') UI.tab = 'desk';
    else if (k === 'open' && a === 'handover') { UI.tab = 'archive'; UI.arch = 'handover'; }
    else if (k === 'open' && a === 'stream') { UI.tab = 'phone'; UI.app = 'stream'; UI.profile = false; }
    else if (k === 'open' && a === 'forum') { UI.tab = 'phone'; UI.app = 'forum'; UI.thread = null; UI.search = ''; }
    else if (k === 'open' && a === 'order') { UI.tab = 'archive'; UI.arch = 'orders'; }
    else if (k === 'send' || k === 'play') { UI.tab = 'rec'; if (k === 'play') UI.rec = null; }
    void b;
    render();
    if (k==='dial'||k==='answer') {
      const target=$('#main').querySelector(k==='dial'?'[data-dial="'+a+'"]':'[data-answer="'+a+'"]');
      target?.scrollIntoView({block:'nearest'}); target?.focus({preventScroll:true});
    }
  }

  // ---------- 拨号 ----------
  function dial(id) {
    const st = S();
    if (E.act('dial:' + id)) return;
    if (st.call) { toast('正在通话中。'); return; }
    if (st.wait && (st.wait.type === 'card' || st.wait.type === 'ending')) return;
    const c = D.contacts.find((x) => x.id === id);
    const lines = D.dialDefault(id, st, has);
    const entries = [{ k: 'call', who: c.name, dir: 'out' }];
    lines.forEach(([s, t]) => entries.push(s ? { k: 'say', who: s, text: t } : { k: 'narr', text: t }));
    entries.push({ k: 'hang', who: c.name, text: '' });
    E.aside(entries);
  }

  function resetShiftView() {
    clearTimeout(render._et); render._et=null;
    Object.assign(UI, {mobilePane:'talk', tab:'desk', arch:'handover', bld:'cm', app:'stream', profile:false,
      logLift:'2#', logDay:'2026-06-17', rec:null, thread:null, chat:null, frame:null, search:'',
      endSeen:false, menu:false, saves:null, photo:null, ticket:null, lastIncoming:null, lastChapter:null, queueFilter:'all',
      shownLog:0, talkFilter:'all', draft:{}, scrollPositions:{}, pendingLog:null});
    $('#main').replaceChildren();
  }
  function startShift() {
    resetShiftView();
    E.newGame();
  }
  // ---------- 事件 ----------
  document.addEventListener('click', (ev) => {
    const el = ev.target.closest('button, [data-skip]');
    if (!el) return;
    const d = el.dataset;
    const st = S();
    if (d.talkFilter) {
      UI.talkFilter=d.talkFilter; renderTalk();
      $('#talkHead [aria-pressed="true"]').focus({preventScroll:true});
      return;
    }
    if ('themeToggle' in d) { toggleTheme(); return; }
    if ('saves' in d) { UI.saves={message:''}; renderOverlay(); return; }
    if ('saveClose' in d) { UI.saves=null; renderOverlay(); return; }
    if ('saveImport' in d) { $('#saveFile').click(); return; }
    if (UI.saves && (d.slotSave || d.slotLoad || d.slotExport || 'saveExport' in d)) {
      try {
        if (d.slotSave) {
          const slot=Number(d.slotSave);
          if (E.hasSlot(slot) && !confirm('覆盖存档 '+slot+' 的原有进度？')) return;
          E.writeSlot(slot);
          UI.saves.message='已保存到存档 '+slot+'。'; renderOverlay();
          $('#overlay [data-slot-save="'+slot+'"]')?.focus({preventScroll:true});
        } else if (d.slotLoad || d.slotExport) {
          const slot=Number(d.slotLoad || d.slotExport), item=E.readSlot(slot);
          if (!item) { renderOverlay(); saveNotice('该存档位为空。'); return; }
          if (d.slotLoad) restore(item);
          else downloadSave(item,'存档'+slot);
        } else downloadSave(E.snapshot(),'当前进度');
      } catch(err) { saveNotice(err.message); }
      return;
    }
    if (d.weather || d.weatherPreview) {
      const kind=d.weather || d.weatherPreview;
      if (!Object.hasOwn(weatherEnabled,kind)) return;
      const request=++previewRequest[kind];
      if (d.weather) {
        weatherEnabled[kind]=!weatherEnabled[kind];
        try { localStorage.setItem('erhaoti.weather.'+kind,weatherEnabled[kind]?'on':'off'); } catch {}
        el.setAttribute('aria-pressed',String(weatherEnabled[kind]));
        el.textContent=weatherEnabled[kind]?'已开启':'已关闭';
        if (weatherEnabled[kind]) armAudio();
        else weatherAudio?.cancelPreview(kind);
        syncWeather();
      } else {
        armAudio(true).then(ready=>{
          if (request!==previewRequest[kind] || !el.isConnected || !UI.menu || UI.saves || !pageActive || document.hidden) return;
          if (!ready || !weatherAudio.preview(kind)) toast('当前无法播放，请检查浏览器的声音权限后重试。');
        });
      }
      return;
    }
    if(d.sound){cueEnabled=!cueEnabled;try{localStorage.setItem('erhaoti.cue',cueEnabled?'on':'off')}catch{} if(cueEnabled)armAudio();else stopCue();renderOverlay();return;}
    if (d.mobile) { UI.mobilePane = d.mobile; render(); return; }
    if (d.read) { UI.mobilePane='talk'; E.act(d.read); return; }
    if (d.queue) { UI.queueFilter = d.queue; renderMain(); return; }
    if (d.ticket!==undefined) { UI.ticket=d.ticket||null; UI.tab='desk'; UI.mobilePane='work'; render(); $('#main .desk')?.scrollTo(0,0); return; }
    if (d.jobarchive) { UI.arch='registry'; UI.tab='archive'; render(); return; }
    if (d.jobrec) { UI.rec=d.jobrec; UI.tab='rec'; render(); return; }
    if (d.unit) { UI.bld=d.unit; UI.tab='monitor'; render(); return; }
    if (d.tab) { UI.tab = d.tab; UI.mobilePane = 'work'; render(); return; }
    if (d.title) {
      if (d.title === 'new' && E.hasSave() && st.wait && !confirm('重新开始值班会覆盖当前进度，继续吗？')) return;
      armAudio(); UI.title = false;
      if (d.title === 'new') startShift();
      else { UI.shownLog = st.log.length; UI.mobilePane='talk'; render(); }
      return;
    }
    if (d.menu) {
      if (d.menu === 'close') { UI.menu = false; render(); }
      if (d.menu === 'signout') { UI.menu=false; UI.title=true; stopCue(); render(); }
      if (d.menu === 'restart') {
        if (!confirm('从头开始？当前存档会被覆盖。')) return;
        startShift();
      }
      return;
    }
    if (d.retry) {
      UI.endSeen = false;
      // 回到存档点：之前的对话直接摆着，只有罗队重新问的那一句淡入
      try { UI.shownLog = JSON.parse(st.flags.accuse_checkpoint).log.length; } catch (e) { UI.shownLog = 0; }
      UI.draft.accuse = {};
      E.retryAccuse();
      return;
    }
    if (d.cont) { E.cont(); return; }
    if (d.choice !== undefined) { E.choose(+d.choice); return; }
    if (d.goact) { goAct(d.goact); return; }
    if (d.answer) { UI.ticket=d.answer; UI.tab='desk'; UI.mobilePane='talk'; UI.queueFilter='all'; if (d.answer === 'a_wjy') st.flags.a_wjy_seen = true; E.act('answer:' + d.answer); return; }
    if (d.dial) { UI.mobilePane='talk'; dial(d.dial); return; }
    if (d.bld) { UI.bld = d.bld; render(); return; }
    if (d.loglift) { UI.logLift = d.loglift; render(); return; }
    if (d.logday) { UI.logDay = d.logday; render(); return; }
    if (d.arch) { UI.arch = d.arch; render(); return; }
    if (d.rec) { UI.rec = d.rec; render(); return; }
    if (d.send) { UI.mobilePane='talk'; E.act('send:' + d.send); return; }
    if (d.app) { UI.app = d.app; UI.profile = false; render(); return; }
    if (d.profile !== undefined) { UI.profile = d.profile === '1'; render(); return; }
    if (d.frame !== undefined) { showFrame(+d.frame, d.frame < UI.frame ? '上一段' : '下一段'); return; }
    if (d.thread !== undefined) {
      if (d.thread === 'orig' && st.wait?.id === 'open:forum:orig') {
        UI.scrollPositions['phone-forum-orig'] = 0;
      }
      UI.thread = d.thread || null; render();
      if (d.thread === 'orig' && st.wait?.id === 'open:forum:orig') {
        const page = $('#main .app-forum'); page.scrollTop = page.scrollHeight;
      }
      return;
    }
    if (d.clearsearch) { UI.search=''; renderMain(); $('#fq')?.focus(); return; }
    if (d.fsearch) { UI.search = ($('#fq') || {}).value || ''; render(); return; }
    if (d.chatReply) { sendChatReply(d.chatReply); return; }
    if (d.chat !== undefined) { UI.chat = d.chat || null; render(); return; }
    if (d.photozoom) { UI.photoZoom=!UI.photoZoom; renderOverlay(); return; }
    if (d.photo) { UI.photoZoom=false; UI.photo = d.photo; renderOverlay(); return; }
    if (d.closephoto) { UI.photo = null; renderOverlay(); return; }
    if (d.openreplay) { UI.app = 'stream'; UI.profile = false; render(); return; }
    if (d.hint) { E.hint(d.hint); return; }
    if (d.slot) {
      const [pid, key, v, type] = d.slot.split('|');
      const dr = UI.draft[pid] || (UI.draft[pid] = {});
      if (type === 'multi') {
        const arr = dr[key] || [];
        dr[key] = arr.includes(v) ? arr.filter((x) => x !== v) : arr.concat([v]);
      } else dr[key] = v;
      st.answerDraft = {id:pid, values:dr}; E.save();
      renderCtl();
      Array.from($('#talkCtl').querySelectorAll('[data-slot]')).find(b=>b.dataset.slot===d.slot)?.focus({preventScroll:true});
      return;
    }
    if (d.submit) {
      const p = D.puzzles[d.submit];
      const draft = UI.draft[d.submit] || {};
      if (p.slots.some(s => s.type === 'multi' ? !draft[s.key]?.length : !draft[s.key])) { toast('还没选完。'); return; }
      if (p.oneShot && !confirm('想好了吗？说出去就收不回来了。')) return;
     
      const r = E.answer(d.submit, UI.draft[d.submit] || {});
      if (r && r.incomplete) toast('还没选完。');
      return;
    }
  });
  window.matchMedia('(max-width:900px)').addEventListener('change', render);
  function showFrame(i, control) {
    if (!Number.isInteger(i) || i < 0 || i >= visFrames().length) return;
    UI.frame = i;
    renderMain();
    const target = control ? $('#main [aria-label="'+control+'"]:not(:disabled)') : null;
    (target || $('#frameSelect'))?.focus({preventScroll:true});
  }
  document.addEventListener('change', (ev) => {
    if (ev.target.id === 'frameSelect') showFrame(Number(ev.target.value));
  });
  document.addEventListener('keydown', (ev) => {
    if (ev.key === 'Enter' && ev.target.id === 'fq') { UI.search = ev.target.value; render(); }
    if (ev.key === 'Escape' && UI.saves) { UI.saves=null; renderOverlay(); return; }
    if (ev.key === 'Escape' && UI.menu) { UI.menu=false; renderOverlay(); }
    if (ev.key === 'Escape' && UI.photo) { UI.photo = null; renderOverlay(); }
  });
  $('#menuBtn').addEventListener('click', () => { if (!UI.title) { UI.menu = true; renderOverlay(); } });
})();

