/* 二号梯 · 剧情内核
 * 不碰 DOM。浏览器里由 ui.js 渲染，node 里由 tools/verify.cjs 驱动。
 * 存档就是整个状态对象（JSON），剧本指针用“章节 + 路径 + 下标”记。
 */
(function (root) {
  'use strict';

  const SAVE_KEY = 'erhaoti.save.v1';
  const END_KEY = 'erhaoti.endings.v1';

  const E = {
    S: null,
    D: null,
    onChange: null, // ui 注册
    storage: null,
  };

  // ---------- 时间 ----------
  // 剧本里写 '00:22' 之类：12 点以前算 6 月 18 日，以后算 6 月 17 日；写全了就照写的来。
  function fullTime(v) {
    if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}(:\d{2})?$/.test(v)) return v.length === 16 ? v + ':00' : v;
    const hh = parseInt(v.slice(0, 2), 10);
    const day = hh < 12 ? '2026-06-18' : '2026-06-17';
    return day + ' ' + (v.length === 5 ? v + ':00' : v);
  }
  E.fullTime = fullTime;
  function addSec(t, n) {
    const d = new Date(t.replace(' ', 'T') + 'Z');
    d.setUTCSeconds(d.getUTCSeconds() + n);
    return d.toISOString().slice(0, 19).replace('T', ' ');
  }
  E.hm = (t) => t.slice(11, 16);
  E.day = (t) => t.slice(0, 10);

  function fresh() {
    return {
      v: 1,
      stack: [{ chap: 'prologue', path: [], i: 0 }],
      chapter: 'prologue',
      clock: '2026-06-17 20:00:00',
      flags: {},
      unlocked: {},
      seen: {},
      log: [],
      wait: null,
      solved: {},
      hintLv: {},
      tries: {},
      notes: [],
      alarms: [],
      call: null,
      ending: null,
      picks: {},
    };
  }

  // ---------- 剧本指针 ----------
  function nodesAt(fr) {
    let arr = E.D.script[fr.chap];
    if (!arr) throw new Error('没有这一章：' + fr.chap);
    for (const k of fr.path) arr = arr[k];
    return arr;
  }
  function nodeAt(chap, path) {
    let x = E.D.script[chap];
    for (const k of path) x = x[k];
    return x;
  }

  function push(entry) {
    entry.t = entry.t || E.S.clock;
    E.S.log.push(entry);
  }

  function has(id) {
    if (!id) return true;
    const S = E.S;
    if (Array.isArray(id)) return id.every(has);
    if (id[0] === '!') return !has(id.slice(1));
    return !!(S.flags[id] || S.unlocked[id] || S.solved[id]);
  }
  E.has = has;

  // 物件可见：gate 是标记/解锁名，after 是时间（今晚的时刻）
  E.visible = function (item) {
    if (!item) return false;
    if (item.gate && !has(item.gate)) return false;
    if (item.after && fullTime(item.after) > E.S.clock) return false;
    return true;
  };

  function exec(node, fr, path) {
    const S = E.S;
    if (node.at) S.clock = fullTime(node.at);
    switch (node.t) {
      case 'card': S.wait = { type: 'card', chap: fr.chap, path }; break;
      case 'next': S.wait = { type: 'next', label: node.label || '继续' }; break;
      case 'say': push({ k: 'say', who: node.who, to: node.to, text: node.text, cls: node.cls }); break;
      case 'sys': push({ k: 'sys', text: node.text, cls: node.cls }); break;
      case 'narr': push({ k: 'narr', text: node.text }); break;
      case 'time': S.clock = fullTime(node.v); push({ k: 'time' }); break;
      case 'call':
        if (S.call) S.heldCall = S.call;
        S.call = { who: node.who, dir: node.dir || 'out', label: node.label || '' };
        push({ k: 'call', who: node.who, dir: node.dir || 'out', label: node.label || '' });
        break;
      case 'hang':
        push({ k:'hang', who:S.call ? S.call.who : '', text:node.text || '' });
        S.call = S.heldCall || null;
        delete S.heldCall;
        if (node.closeAlarm) {
          const alarm = S.alarms.find(a => a.id === node.closeAlarm);
          if (alarm) alarm.state = 'done';
        }
        break;
      case 'unlock': {
        const ids = node.ids || [node.id];
        ids.forEach((id) => { S.unlocked[id] = true; });
        if (!node.quiet) push({ k: 'unlock', ids });
        break;
      }
      case 'note': if (!S.notes.includes(node.id)) S.notes.push(node.id); break;
      case 'set': S.flags[node.flag] = node.v === undefined ? true : node.v; break;
      case 'chapter':
        S.chapter = node.id;
        S.stack = [{ chap: node.id, path: [], i: 0 }];
        break;
      case 'choice': S.wait = { type: 'choice', chap: fr.chap, path }; break;
      case 'ask': {
        const p = E.D.puzzles[node.id];
        if (!p) throw new Error('没有这道题：' + node.id);
        push({ k: 'say', who: p.asker, text: p.prompt, cls: 'q' });
        S.wait = { type: 'ask', id: node.id };
        break;
      }
      case 'act': S.wait = { type: 'act', id: node.id, hint: node.hint || '' }; break;
      case 'alarm': S.alarms.push(Object.assign({ state: 'ring', at: S.clock }, node.alarm)); break;
      case 'alarmDone': S.alarms.forEach((a) => { if (a.id === node.id) a.state = 'done'; }); break;
      case 'if': {
        const ok = has(node.flag);
        const key = ok ? 'then' : 'else';
        if (node[key]) S.stack.push({ chap: fr.chap, path: path.concat([key]), i: 0 });
        break;
      }
      case 'goto': {
        const top = S.stack[0];
        const arr = E.D.script[top.chap];
        const idx = arr.findIndex((n) => n.label === node.label);
        if (idx < 0) throw new Error('找不到标签 ' + node.label);
        S.stack = [{ chap: top.chap, path: [], i: idx }];
        break;
      }
      case 'label': break;
      case 'checkpoint': E.checkpointAccuse(); break;
      case 'ending':
        S.ending = node.id;
        S.wait = { type: 'ending', id: node.id };
        rememberEnding(node.id);
        break;
      default: throw new Error('不认识的剧本节点：' + JSON.stringify(node));
    }
  }

  function run() {
    const S = E.S;
    let guard = 0;
    while (!S.wait && guard++ < 10000) {
      const fr = S.stack[S.stack.length - 1];
      const arr = nodesAt(fr);
      if (fr.i >= arr.length) {
        if (S.stack.length > 1) { S.stack.pop(); continue; }
        S.wait = { type: 'end' };
        break;
      }
      const node = arr[fr.i];
      const path = fr.path.concat([fr.i]);
      fr.i++;
      exec(node, fr, path);
    }
    save();
    if (E.onChange) E.onChange();
  }
  E.run = run;

  // ---------- 玩家操作 ----------
  E.cont = function () {
    const w = E.S.wait;
    if (!w || (w.type !== 'card' && w.type !== 'next')) return false;
    E.S.wait = null;
    run();
    return true;
  };

  E.currentNode = function () {
    const w = E.S.wait;
    if (!w || !w.path) return null;
    return nodeAt(w.chap, w.path);
  };

  E.choiceOpts = function () {
    const node = E.currentNode();
    if (!node || node.t !== 'choice') return [];
    return node.opts.map((o, i) => ({ i, label: o.label, show: !o.need || has(o.need) })).filter((o) => o.show);
  };

  E.choose = function (i) {
    const S = E.S;
    const w = S.wait;
    if (!w || w.type !== 'choice') return false;
    const node = nodeAt(w.chap, w.path);
    const opt = node.opts[i];
    if (!opt || (opt.need && !has(opt.need))) return false;
    if (!opt.silent) push({ k: 'say', who: '沈青', to: node.to, text: opt.say || opt.label });
    if (opt.set) [].concat(opt.set).forEach((f) => { S.flags[f] = true; });
    if (node.id) S.picks[node.id] = i;
    S.wait = null;
    if (opt.then) S.stack.push({ chap: w.chap, path: w.path.concat(['opts', i, 'then']), i: 0 });
    run();
    return true;
  };

  E.act = function (id) {
    const w = E.S.wait;
    if (w && w.type === 'act' && w.id === id) {
      E.S.wait = null;
      // 接起来的告警算“处理中”，等剧本里 alarmDone 再算处理完
      if (id.indexOf('answer:') === 0) E.S.alarms.forEach((a) => { if (a.id === id.slice(7) && a.state === 'ring') a.state = 'live'; });
      run();
      return true;
    }
    return false;
  };

  // ---------- 谜题 ----------
  function sameSet(a, b) {
    return Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((x) => b.includes(x));
  }
  E.check = function (p, vals) {
    return p.slots.every((sl) => {
      const want = p.answer[sl.key];
      const got = vals[sl.key];
      return sl.type === 'multi' ? sameSet(want, got) : got === want;
    });
  };

  function optLabel(sl, v) {
    const o = sl.options.find((x) => x.v === v);
    return o ? (o.say || o.label) : v;
  }
  E.sentence = function (p, vals) {
    let s = p.say;
    p.slots.forEach((sl) => {
      const v = vals[sl.key];
      const text = sl.type === 'multi' ? (v || []).map((x) => optLabel(sl, x)).join('、') : optLabel(sl, v);
      s = s.split('{' + sl.key + '}').join(text);
    });
    return s;
  };

  E.answer = function (id, vals) {
    const S = E.S;
    const p = E.D.puzzles[id];
    const w = S.wait;
    if (!p || !w || w.type !== 'ask' || w.id !== id) return null;
    for (const sl of p.slots) {
      const v = vals[sl.key];
      if (sl.type === 'multi' ? !(v && v.length) : !v) return { ok: false, incomplete: true };
    }
    const ok = E.check(p, vals);
    push({ k: 'say', who: '沈青', to: p.asker, text: E.sentence(p, vals) });
    S.tries[id] = (S.tries[id] || 0) + 1;
    if (ok) {
      delete S.answerDraft;
      S.solved[id] = vals;
      S.flags[id + '_ok'] = true;
      if (p.right) push({ k: 'say', who: p.asker, text: p.right });
      S.wait = null;
      run();
      return { ok: true };
    }
    if (p.oneShot) {
      delete S.answerDraft;
      S.flags[id + '_wrong'] = true;
      S.picks[id] = vals;
      S.wait = null;
      run();
      return { ok: false, final: true };
    }
    const wr = p.wrong || ['不对。'];
    push({ k: 'say', who: p.asker, text: wr[(S.tries[id] - 1) % wr.length] });
    save();
    if (E.onChange) E.onChange();
    return { ok: false };
  };

  E.hint = function (id) {
    const S = E.S;
    S.hintLv[id] = Math.min(3, (S.hintLv[id] || 0) + 1);
    save();
    if (E.onChange) E.onChange();
  };

  // 结局一之后“回到指认之前”
  E.retryAccuse = function () {
    const S = E.S;
    if (S.ending !== 'e1' || !S.flags.accuse_checkpoint) return false;
    const cp = JSON.parse(S.flags.accuse_checkpoint);
    E.S = cp;
    run();
    return true;
  };
  E.checkpointAccuse = function () {
    const copy = JSON.parse(JSON.stringify(E.S));
    delete copy.flags.accuse_checkpoint;
    E.S.flags.accuse_checkpoint = JSON.stringify(copy);
  };

  // 剧本之外的零碎对话（随手拨的电话之类），只进记录，不动指针
  E.aside = function (entries) {
    entries.forEach((x) => push(Object.assign({}, x)));
    save();
    if (E.onChange) E.onChange();
  };

  // ---------- 看过 ----------
  E.markSeen = function (id) {
    if (!E.S.seen[id]) { E.S.seen[id] = true; save(); }
  };

  // ---------- 电梯 ----------
  // 某部梯在 clock 时的状态。记录按时间排好。
  E.liftState = function (lift, clock) {
    clock = clock || E.S.clock;
    const evs = E.D.liftLog.filter((e) => e.lift === lift && e.t <= clock);
    const st = { floor: '1', status: '停靠', door: '关', load: 0, mode: '正常', fault: '', moving: null, last: null };
    for (const e of evs) {
      st.last = e;
      const arr = e.arr ? E.day(e.t) + ' ' + e.arr : null;
      switch (e.k) {
        case 'run':
          st.door = arr && clock >= arr && clock < addSec(arr, 20) ? '开' : '关';
          if (arr && clock < arr) { st.moving = { from: e.from, to: e.to }; st.load = e.load; }
          else {
            // 到站以后人走出去，二十秒后载重归零
            st.moving = null; st.floor = e.to;
            st.load = arr && clock >= addSec(arr, 20) ? 0 : e.load;
          }
          break;
        case 'seq': {
          const end = E.day(e.t) + ' ' + e.endT;
          st.door = clock >= end && clock < addSec(end, 20) ? '开' : '关';
          if (clock < end) { st.moving = { from: '1', to: e.mode === 'hidden' ? '--' : '12/14' }; st.load = e.load; }
          else { st.moving = null; st.floor = e.end; st.load = clock < addSec(end, 20) ? e.load : 0; }
          break;
        }
        case 'door': st.door = e.state; if (e.load !== undefined) st.load = e.load; break;
        case 'fault': st.fault = e.text; break;
        case 'restore': st.fault = ''; break;
        case 'offline': {
          const back = E.day(e.t) + ' ' + e.back;
          st.offline = clock < back;
          break;
        }
        case 'mode': st.mode = e.mode; break;
        default: break;
      }
    }
    if (st.offline) st.status = '通讯中断';
    else if (st.fault) st.status = '故障';
    else if (st.moving) st.status = '运行';
    else if (st.mode !== '正常') st.status = st.mode;
    else st.status = '停靠';
    return st;
  };

  // ---------- 存档 ----------
  function save() {
    if (!E.storage) return;
    try { E.storage.setItem(SAVE_KEY, JSON.stringify(E.S)); E.saveError=false; }
    catch { E.saveError=true; }
  }
  E.save = save;

  function rememberEnding(id) {
    if (!E.storage) return;
    try {
      const got = E.endingsSeen();
      if (!got.includes(id)) got.push(id);
      E.storage.setItem(END_KEY, JSON.stringify(got));
    } catch (e) { /* 忽略 */ }
  }
  E.endingsSeen = function () {
    if (!E.storage) return [];
    try { const ids=JSON.parse(E.storage.getItem(END_KEY) || '[]'); return Array.isArray(ids) ? ids.filter(id=>E.D.endings[id]) : []; } catch (e) { return []; }
  };

  E.hasSave = function () {
    if (!E.storage) return false;
    try { return !!E.storage.getItem(SAVE_KEY); } catch (e) { return false; }
  };

  function parseSave(text) {
    return JSON.parse(text, (key, value) => {
      if (key === '__proto__' || key === 'constructor' || key === 'prototype') throw Error('存档字段无效。');
      // 已有存档中的历史对话和指认检查点也使用新的角色名。
      if (typeof value === 'string') return value
        .replaceAll('陆一鸣', '陆文凯')
        .replaceAll('陆鸣', '陆凯')
        .replaceAll('阿鸣', '阿凯')
        .replaceAll('“鸣”', '“凯”')
        .replaceAll('——你——', '——哎——');
      return value;
    });
  }
  const record = value => value !== null && typeof value === 'object' && !Array.isArray(value);
  const timeString = value => typeof value === 'string' && /^\d{4}-\d\d-\d\d \d\d:\d\d:\d\d$/.test(value);
  const safePath = path => Array.isArray(path) && path.every(k => Number.isSafeInteger(k) && k >= 0 || ['opts','then','else'].includes(k));

  function validProgress(s, checkpoint = false) {
    if (!record(s) || s.v !== 1 || !Object.hasOwn(E.D.script,s.chapter) || !timeString(s.clock)) return false;
    if (!['flags','unlocked','seen','solved','picks','hintLv','tries'].every(key=>record(s[key]))) return false;
    if (s.chatReplies !== undefined && (!record(s.chatReplies) || !Object.entries(s.chatReplies).every(([id, entry]) =>
      record(entry) && timeString(entry.t) && entry.t <= s.clock && Number.isSafeInteger(entry.readyAt) &&
      entry.readyAt >= 0 && E.D.chats.some(c=>c.msgs.some(m=>m.reply?.id===id))))) return false;
    if (!Array.isArray(s.stack) || !s.stack.length || !s.stack.every(fr => {
      if (!record(fr) || fr.chap !== s.chapter || !safePath(fr.path)) return false;
      const nodes = nodesAt(fr);
      return Array.isArray(nodes) && Number.isInteger(fr.i) && fr.i >= 0 && fr.i <= nodes.length;
    })) return false;
    if (!Array.isArray(s.notes) || !s.notes.every(n=>typeof n==='string' && Object.hasOwn(E.D.notes,n))) return false;
    if (!Array.isArray(s.log) || !s.log.every(x=>record(x) && timeString(x.t) && typeof x.k === 'string')) return false;
    if (!Array.isArray(s.alarms) || !s.alarms.every(a=>record(a) && /^a_[a-z0-9_]+$/.test(a.id) &&
        ['ring','live','done'].includes(a.state) && timeString(a.at) && typeof a.type==='string' &&
        ['','cm','wjy','dh'].includes(a.bld))) return false;
    const validSelection = (id, values) => Object.hasOwn(E.D.puzzles,id) && record(values) &&
      Object.entries(values).every(([k,v]) => {
        const slot=E.D.puzzles[id].slots.find(item=>item.key===k);
        return slot && (slot.type === 'multi' ? Array.isArray(v) : typeof v==='string') &&
          [].concat(v).every(value=>slot.options.some(option=>option.v===value));
      });
    if (!Object.entries(s.solved).every(([id,v])=>validSelection(id,v) && E.check(E.D.puzzles[id],v))) return false;
    if (s.answerDraft && (!record(s.answerDraft) || !validSelection(s.answerDraft.id,s.answerDraft.values))) return false;
    const fr=s.stack[s.stack.length-1], node=nodesAt(fr)[fr.i-1], w=s.wait;
    if (checkpoint) return s.flags.accuse_checkpoint === undefined && !w && node?.t === 'checkpoint';
    if (!record(w) || !node || w.type !== node.t) return false;
    if (['choice','card'].includes(w.type) && (!safePath(w.path) || w.chap!==fr.chap || nodeAt(w.chap,w.path)!==node)) return false;
    if (['act','ask','ending'].includes(w.type) && w.id!==node.id) return false;
    if (!['card','next','choice','act','ask','ending'].includes(w.type)) return false;
    if (w.type === 'ending' && (s.ending !== w.id || !Object.hasOwn(E.D.endings,w.id))) return false;
    if (s.flags.accuse_checkpoint !== undefined && !validProgress(parseSave(s.flags.accuse_checkpoint), true)) return false;
    return true;
  }

  E.load = function () {
    try {
      const s=parseSave(E.storage.getItem(SAVE_KEY));
      if (!validProgress(s)) return false;
      E.S=s;
      return true;
    } catch { return false; }
  };

  const FILE_TYPE = 'erhaoti-progress';
  E.snapshot = function () {
    if (!E.S.wait) throw Error('请先签入二号席。');
    const endings=E.endingsSeen();
    if (E.S.ending && !endings.includes(E.S.ending)) endings.push(E.S.ending);
    return {game:FILE_TYPE, version:1, savedAt:new Date().toISOString(), endings, progress:E.S};
  };
  E.readSnapshot = function (text) {
    let item;
    try { item=parseSave(text); } catch { throw Error('文件无法读取，请选择完整的 JSON 存档。'); }
    if (item?.game!==FILE_TYPE) throw Error('请选择《二号梯》导出的存档。');
    if (item.version!==1) throw Error('此版本的存档暂时无法读取。');
    try {
      if (validProgress(item.progress) && typeof item.savedAt==='string' && Number.isFinite(Date.parse(item.savedAt)) &&
          Array.isArray(item.endings) && item.endings.every(id=>Object.hasOwn(E.D.endings,id))) return item;
    } catch { /* Invalid script path or checkpoint. */ }
    throw Error('存档中的进度不完整，当前进度已保留。');
  };
  const slotKey = slot => {
    if (![1,2,3].includes(slot)) throw Error('存档位不存在。');
    return 'erhaoti.slot.'+slot;
  };
  E.hasSlot = slot => E.storage?.getItem(slotKey(slot)) != null;
  E.readSlot = function (slot) {
    const text=E.storage?.getItem(slotKey(slot));
    return text ? E.readSnapshot(text) : null;
  };
  E.writeSlot = function (slot) {
    if (!E.storage) throw Error('浏览器无法保存，可用“导出当前进度”保存到文件。');
    const text=JSON.stringify(E.snapshot());
    try { E.storage.setItem(slotKey(slot),text); }
    catch { throw Error('写入失败，请检查浏览器存储空间，或导出存档。'); }
  };
  E.restoreSnapshot = function (item) {
    // Write the automatic save before replacing the active game. Manual slots stay independent.
    if (E.storage) {
      try { E.storage.setItem(SAVE_KEY,JSON.stringify(item.progress)); }
      catch { throw Error('无法写入自动存档，当前进度已保留。'); }
    }
    E.S=item.progress; E.saveError=!E.storage;
    for (const id of new Set([...item.endings,E.S.ending].filter(Boolean))) rememberEnding(id);
  };

  E.newGame = function () {
    E.S = fresh();
    run();
  };

  E.init = function (D, storage) {
    E.D = D;
    E.storage = storage || null;
    E.S = fresh();
  };

  root.Engine = E;
  if (typeof module !== 'undefined') module.exports = E;
})(typeof window !== 'undefined' ? window : globalThis);
