/* 二号梯 · 启动 */
(function () {
  'use strict';
  let store = null;
  try { store = window.localStorage; store.setItem('erhaoti.t', '1'); store.removeItem('erhaoti.t'); } catch (e) { store = null; }
  Engine.init(window.D, store);
  Engine.load();
  UI.shownLog = Engine.S.log.length; // 读档时旧记录直接摆出来，不逐条淡入
  Engine.onChange = () => UI.render();
  UI.render();
})();
