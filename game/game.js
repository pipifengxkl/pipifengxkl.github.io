(function () {
  'use strict';

  var SAVE_KEY = 'jhxxk_save';
  var SECTS = ['少林', '武当', '峨眉', '丐帮', '华山', '逍遥'];
  var DEFAULT_SAVE = { v: 1, name: '', sect: '', level: 1, exp: 0, hp: 100, silver: 20, log: [] };

  var state = null;
  var toastTimer = null;

  function $(id) { return document.getElementById(id); }

  function rand(min, max) { return min + Math.floor(Math.random() * (max - min + 1)); }

  function maxHp(level) { return 90 + level * 10; }
  function expNeeded(level) { return level * 30; }

  /* 读档时按默认值补齐缺失字段，旧/残缺存档也能正常进入游戏 */
  function normalize(raw) {
    var s = {};
    Object.keys(DEFAULT_SAVE).forEach(function (k) {
      s[k] = raw && raw[k] !== undefined ? raw[k] : DEFAULT_SAVE[k];
    });
    if (!Array.isArray(s.log)) s.log = [];
    s.level = Math.max(1, parseInt(s.level, 10) || 1);
    s.hp = Math.min(maxHp(s.level), Math.max(0, parseInt(s.hp, 10) || 0));
    return s;
  }

  function load() {
    try {
      var raw = JSON.parse(localStorage.getItem(SAVE_KEY));
      return raw && raw.name ? normalize(raw) : null;
    } catch (e) {
      return null;
    }
  }

  function save() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch (e) { /* 隐私模式等情况下忽略 */ }
  }

  function toast(msg, isError) {
    var el = $('toast');
    el.textContent = msg;
    el.classList.toggle('is-error', !!isError);
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.hidden = true; }, 2600);
  }

  function addLog(msg) {
    state.log.unshift(msg);
    state.log = state.log.slice(0, 6);
  }

  function gainExp(n) {
    state.exp += n;
    while (state.exp >= expNeeded(state.level)) {
      state.exp -= expNeeded(state.level);
      state.level += 1;
      state.hp = maxHp(state.level);
      addLog('功力大进！升至 ' + state.level + ' 级，气血回满。');
    }
  }

  var ACTIONS = {
    train: function () {
      if (state.hp < 10) return addLog('气血不足，先歇歇脚吧。');
      var exp = 6 + state.level * 2;
      state.hp -= 6;
      addLog('勤练' + state.sect + '武学，修为 +' + exp + '，气血 -6。');
      gainExp(exp);
    },
    adventure: function () {
      if (state.hp < 15) return addLog('气血不足，贸然闯荡恐有不测。');
      if (Math.random() < 0.7) {
        var silver = rand(5, 15) + state.level;
        var exp = rand(4, 10);
        state.silver += silver;
        state.hp -= rand(3, 8);
        addLog('路见不平拔刀相助，得银两 +' + silver + '，修为 +' + exp + '。');
        gainExp(exp);
      } else {
        var dmg = rand(8, 18);
        state.hp = Math.max(1, state.hp - dmg);
        addLog('误入山贼埋伏，气血 -' + dmg + '。');
      }
    },
    rest: function () {
      var cap = maxHp(state.level);
      if (state.hp >= cap) return addLog('精神饱满，无需歇脚。');
      if (state.silver >= 3) {
        state.silver -= 3;
        state.hp = cap;
        addLog('客栈歇脚，花费 3 两，气血回满。');
      } else {
        state.hp = Math.min(cap, state.hp + 20);
        addLog('囊中羞涩，破庙小憩，气血 +20。');
      }
    }
  };

  function renderMain() {
    $('hero-title').textContent = state.name;
    $('hero-sub').textContent = state.sect + '派弟子';
    $('stat-level').textContent = state.level;
    $('stat-hp').textContent = state.hp + '/' + maxHp(state.level);
    $('stat-silver').textContent = state.silver;
    var need = expNeeded(state.level);
    $('exp-fill').style.width = Math.min(100, (state.exp / need) * 100) + '%';
    $('exp-text').textContent = '修为 ' + state.exp + '/' + need;
    var log = $('log');
    log.innerHTML = '';
    state.log.forEach(function (msg) {
      var li = document.createElement('li');
      li.textContent = msg;
      log.appendChild(li);
    });
  }

  function showScreen(main) {
    $('create-screen').hidden = main;
    $('main-screen').hidden = !main;
    if (main) renderMain();
  }

  function initCreate() {
    var box = $('sect-options');
    SECTS.forEach(function (sect, i) {
      var label = document.createElement('label');
      label.className = 'sect-option';
      label.innerHTML = '<input type="radio" name="sect" value="' + sect + '"' + (i === 0 ? ' checked' : '') + '><span>' + sect + '</span>';
      box.appendChild(label);
    });
    $('create-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var name = $('hero-name').value.trim();
      if (!name) return toast('请先留下侠名', true);
      var sect = (new FormData(e.target)).get('sect') || SECTS[0];
      state = normalize({ name: name, sect: sect });
      addLog(name + '拜入' + sect + '，从此踏入江湖。');
      save();
      showScreen(true);
      fortune.refreshDot();
    });
  }

  function initMain() {
    document.querySelector('.actions').addEventListener('click', function (e) {
      var btn = e.target.closest('[data-action]');
      if (!btn || !state) return;
      ACTIONS[btn.getAttribute('data-action')]();
      save();
      renderMain();
    });
    $('reset').addEventListener('click', function () {
      if (!window.confirm('确定要重新开始吗？当前存档将被清除。')) return;
      try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* 忽略 */ }
      state = null;
      $('hero-name').value = '';
      showScreen(false);
    });
  }

  var fortune = window.JianghuFortune.init({
    getPlayer: function () { return state || {}; },
    toast: toast
  });

  initCreate();
  initMain();
  state = load();
  showScreen(!!state);
})();
