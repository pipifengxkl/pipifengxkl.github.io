/* 每日江湖签：按「日期 + 侠名 + 门派」确定性生成，同一天结果一致，不读写游戏存档数值。 */
(function () {
  'use strict';

  var GAME_NAME = '江湖小侠客';
  var SEEN_KEY = 'jhxxk_fortune_seen';

  var LEVELS = [
    { name: '上上签', weight: 8, tier: 'high', mottos: [
      '一剑霜寒十四州，今日出手必有回响。',
      '东风已到，扬帆正当时。',
      '龙吟九霄，所求皆有回音。'
    ] },
    { name: '上吉', weight: 22, tier: 'high', mottos: [
      '酒逢知己千杯少，路遇贵人一步高。',
      '剑未出鞘，气势已成。',
      '山重水复，转角便是桃花源。'
    ] },
    { name: '中吉', weight: 28, tier: 'mid', mottos: [
      '稳扎马步，方能后发先至。',
      '小酌怡情，切磋长进。',
      '今日之功，明日之名。'
    ] },
    { name: '中平', weight: 30, tier: 'mid', mottos: [
      '风平浪静，宜守不宜攻。',
      '刀在鞘中，心在掌中。',
      '江湖路远，且行且看。'
    ] },
    { name: '下平', weight: 12, tier: 'low', mottos: [
      '乌云遮月终会散，今日且收锋芒。',
      '退一步海阔天空，忍一时风平浪静。',
      '欲速则不达，静坐亦是修行。'
    ] }
  ];

  var GOOD = ['拜师访友', '闭关练功', '温酒论剑', '行侠仗义', '整理行囊', '读剑谱', '结交侠客', '采药炼丹', '登高望远', '指点后辈'];
  var BAD = ['独闯山寨', '赊账喝酒', '夜走荒林', '与人赌斗', '轻信路人', '贪功冒进', '口出狂言', '涉水渡河', '露财于市', '熬夜比武'];
  var SECT_GOOD = {
    '少林': '晨钟诵经', '武当': '打坐吐纳', '峨眉': '月下练剑',
    '丐帮': '打狗棒法', '华山': '论剑华山', '逍遥': '抚琴对弈'
  };
  var DIRECTIONS = ['正东', '东南', '正南', '西南', '正西', '西北', '正北', '东北'];
  var WEAPONS = ['青锋剑', '鬼头刀', '红缨枪', '流星锤', '袖里箭', '判官笔', '铁扇', '九节鞭'];
  var SECT_WEAPON = {
    '少林': '降魔杵', '武当': '真武剑', '峨眉': '峨眉刺',
    '丐帮': '打狗棒', '华山': '君子剑', '逍遥': '玉箫'
  };

  function hashString(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function createRng(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function pick(rng, list) {
    return list[Math.floor(rng() * list.length)];
  }

  function pickMany(rng, list, count, exclude) {
    var pool = list.filter(function (x) { return exclude.indexOf(x) === -1; });
    var out = [];
    while (out.length < count && pool.length) {
      out.push(pool.splice(Math.floor(rng() * pool.length), 1)[0]);
    }
    return out;
  }

  function pickLevel(rng) {
    var total = LEVELS.reduce(function (s, l) { return s + l.weight; }, 0);
    var r = rng() * total;
    for (var i = 0; i < LEVELS.length; i++) {
      r -= LEVELS[i].weight;
      if (r < 0) return LEVELS[i];
    }
    return LEVELS[LEVELS.length - 1];
  }

  function pad(n) { return (n < 10 ? '0' : '') + n; }

  function dateKey(date) {
    return date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate());
  }

  function generate(date, player) {
    player = player || {};
    var name = player.name || '';
    var sect = player.sect || '';
    var key = dateKey(date);
    var rng = createRng(hashString(key + '|' + name + '|' + sect));

    var level = pickLevel(rng);
    var motto = pick(rng, level.mottos);
    var goodPool = SECT_GOOD[sect] ? GOOD.concat(SECT_GOOD[sect]) : GOOD;
    var good = pickMany(rng, goodPool, 2, []);
    var bad = pickMany(rng, BAD, 2, good);
    var weaponPool = SECT_WEAPON[sect] ? WEAPONS.concat(SECT_WEAPON[sect], SECT_WEAPON[sect]) : WEAPONS;

    return {
      dateKey: key,
      dateText: date.getFullYear() + '年' + (date.getMonth() + 1) + '月' + date.getDate() + '日 · 星期' + '日一二三四五六'.charAt(date.getDay()),
      level: level.name,
      tier: level.tier,
      motto: motto,
      good: good,
      bad: bad,
      direction: pick(rng, DIRECTIONS),
      weapon: pick(rng, weaponPool),
      player: { name: name, sect: sect, level: player.level }
    };
  }

  function shareText(f) {
    var lines = [
      '【每日江湖签】' + f.dateText.split(' · ')[0] + '，我在《' + GAME_NAME + '》求得「' + f.level + '」：',
      '“' + f.motto + '”',
      '宜：' + f.good.join('、') + '　忌：' + f.bad.join('、'),
      '幸运方位：' + f.direction + '　幸运兵器：' + f.weapon
    ];
    if (/^https?:$/.test(location.protocol)) lines.push(location.origin + location.pathname);
    lines.push('#江湖小侠客 #每日江湖签');
    return lines.join('\n');
  }

  function legacyCopy(text) {
    var prevFocus = document.activeElement;
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '-1000px';
    document.body.appendChild(ta);
    ta.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    document.body.removeChild(ta);
    if (prevFocus && prevFocus.focus) prevFocus.focus();
    return ok;
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(
        function () { return true; },
        function () { return legacyCopy(text); }
      );
    }
    return Promise.resolve(legacyCopy(text));
  }

  function init(options) {
    var getPlayer = options.getPlayer;
    var toast = options.toast;
    var opener = document.getElementById('fortune-open');
    var dot = document.getElementById('fortune-dot');
    var modal = document.getElementById('fortune-modal');
    var card = modal.querySelector('.fortune-card');
    var closeBtn = modal.querySelector('.modal-close');
    var copyBtn = document.getElementById('fortune-copy');
    var fallback = document.getElementById('fortune-fallback');
    var current = null;
    var closeTimer = null;

    function $(id) { return document.getElementById(id); }

    function storageGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
    function storageSet(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* 忽略 */ } }

    function refreshDot() {
      dot.hidden = storageGet(SEEN_KEY) === dateKey(new Date());
    }

    function render(f) {
      $('fortune-date').textContent = f.dateText;
      $('fortune-level').textContent = f.level;
      $('fortune-level').setAttribute('data-tier', f.tier);
      $('fortune-motto').textContent = f.motto;
      $('fortune-good').textContent = f.good.join('、');
      $('fortune-bad').textContent = f.bad.join('、');
      $('fortune-dir').textContent = f.direction;
      $('fortune-weapon').textContent = f.weapon;
      var p = f.player;
      $('fortune-for').textContent = p.name
        ? '此签赠：' + (p.sect ? p.sect + '派 · ' : '') + p.name + (p.level ? '（' + p.level + '级）' : '')
        : '';
    }

    function open() {
      current = generate(new Date(), getPlayer());
      render(current);
      fallback.hidden = true;
      clearTimeout(closeTimer);
      modal.hidden = false;
      document.body.classList.add('modal-open');
      void modal.offsetWidth;
      modal.classList.add('is-open');
      closeBtn.focus();
      storageSet(SEEN_KEY, current.dateKey);
      refreshDot();
    }

    function close() {
      if (modal.hidden) return;
      modal.classList.remove('is-open');
      document.body.classList.remove('modal-open');
      var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      closeTimer = setTimeout(function () { modal.hidden = true; }, reduce ? 0 : 200);
      opener.focus();
    }

    opener.addEventListener('click', open);
    modal.addEventListener('click', function (e) {
      if (e.target.closest('[data-close]')) close();
    });
    document.addEventListener('keydown', function (e) {
      if (modal.hidden) return;
      if (e.key === 'Escape') { close(); return; }
      if (e.key === 'Tab') {
        var items = Array.prototype.filter.call(
          card.querySelectorAll('button, textarea'),
          function (el) { return !el.hidden; }
        );
        var first = items[0];
        var last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });

    copyBtn.addEventListener('click', function () {
      if (!current) return;
      var text = shareText(current);
      copyText(text).then(function (ok) {
        if (ok) {
          fallback.hidden = true;
          toast('分享文案已复制，快去 X 上晒签吧！');
        } else {
          fallback.value = text;
          fallback.hidden = false;
          fallback.focus();
          fallback.select();
          toast('剪贴板不可用，请长按或手动复制下方文案', true);
        }
      });
    });

    refreshDot();
    return { open: open, close: close, refreshDot: refreshDot };
  }

  window.JianghuFortune = {
    generate: generate,
    shareText: shareText,
    dateKey: dateKey,
    init: init
  };
})();
