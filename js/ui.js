/*!
 * ui.js — интерфейс: отрисовка, клавиши, кнопки, звук, тайминг.
 */
(function (root) {
  'use strict';

  var STORAGE_KEY = 'kinokadr.settings.v1';

  // за сколько секунд надпись с ответом плавно исчезает
  var ANSWER_FADE_MS = 5000;

  function $(id) { return document.getElementById(id); }

  function clamp01(v) { return v < 0 ? 0 : (v > 1 ? 1 : v); }

  function formatTime(ms) {
    var total = Math.max(0, Math.round(ms));
    var m = Math.floor(total / 60000);
    var s = Math.floor((total % 60000) / 1000);
    var d = Math.floor((total % 1000) / 100);
    return m + ':' + (s < 10 ? '0' : '') + s + '.' + d;
  }

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function loadSettings() {
    var def = { name1: 'Игрок 1', name2: 'Игрок 2', time: 60, pass: 5, runClock: true, muted: false, pack: 'movies' };
    try {
      var raw = root.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        for (var k in def) {
          if (Object.prototype.hasOwnProperty.call(parsed, k) && parsed[k] !== undefined) def[k] = parsed[k];
        }
      }
    } catch (e) { /* приватный режим — работаем с настройками по умолчанию */ }
    return def;
  }

  function saveSettings(settings) {
    try { root.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings)); } catch (e) {}
  }

  function create(engine, frames, initialSettings) {
    var settings = initialSettings || loadSettings();

    var els = {
      game: $('game'),
      frameCounter: $('frameCounter'),
      frameImage: $('frameImage'),
      frameMissing: $('frameMissing'),
      passOverlay: $('passOverlay'),
      passCount: $('passCount'),
      passPlayer: $('passPlayer'),
      passSeconds: $('passSeconds'),
      answer: $('answer'),
      answerTag: $('answerTag'),
      answerText: $('answerText'),
      players: [
        { root: $('player0'), name: $('name0'), time: $('time0'), bar: $('bar0'), stats: $('stats0') },
        { root: $('player1'), name: $('name1'), time: $('time1'), bar: $('bar1'), stats: $('stats1') }
      ],
      hostPanel: $('hostPanel'),
      hostList: $('hostList'),
      hostCurrent: $('hostCurrent'),
      startScreen: $('startScreen'),
      pauseScreen: $('pauseScreen'),
      endScreen: $('endScreen'),
      endTrophy: $('endTrophy'),
      endTitle: $('endTitle'),
      endText: $('endText'),
      endStats: $('endStats'),
      btnCorrect: $('btnCorrect'),
      btnPass: $('btnPass'),
      btnSkip: $('btnSkip'),
      btnPause: $('btnPause'),
      btnRestart: $('btnRestart'),
      btnHost: $('btnHost'),
      btnHostClose: $('btnHostClose'),
      btnSound: $('btnSound'),
      btnFull: $('btnFull'),
      btnResume: $('btnResume'),
      btnPauseMenu: $('btnPauseMenu'),
      btnAgain: $('btnAgain'),
      btnMenu: $('btnMenu'),
      form: $('startForm'),
      inpPack: $('inpPack'),
      inpName1: $('inpName1'),
      inpName2: $('inpName2'),
      inpTime: $('inpTime'),
      inpPass: $('inpPass'),
      inpRunClock: $('inpRunClock'),
      stageFrame: $('stageFrame'),
      packLabel: $('packLabel'),
      hostNote: $('hostNote')
    };

    var allPacks = (typeof PACKS !== 'undefined' && PACKS.length) ? PACKS : [];
    var currentPack = null;
    var activeFrames = frames;

    function findPack(id) {
      for (var i = 0; i < allPacks.length; i++) {
        if (allPacks[i].id === id) return allPacks[i];
      }
      return allPacks[0] || null;
    }

    var menuOpen = true;
    var hostOpen = false;
    var lastFrameIndex = -1;
    var preloaded = {};
    var rafId = null;
    var lastTs = 0;
    var lastBeepSecond = -1;

    /* ── Тема (набор карточек) ─────────────────────────────────────────── */
    function applyPack(pack) {
      currentPack = pack;
      activeFrames = pack ? pack.items : frames;
      // флаги и логотипы — SVG на прозрачном фоне, им нужна светлая подложка
      var first = activeFrames.length ? (activeFrames[0].image || '') : '';
      els.stageFrame.classList.toggle('is-svg', /\.svg$/i.test(first));
      if (els.packLabel) els.packLabel.textContent = pack ? pack.title : 'Кадр';
      if (els.hostNote) els.hostNote.textContent = pack ? pack.hint : 'Список идёт от лёгких ответов к сложным.';
      if (engine.setFrames) engine.setFrames(activeFrames);
      buildHostList();
    }

    function choosePack(id) {
      var pack = findPack(id);
      if (!pack) return;
      applyPack(pack);
      settings.pack = pack.id;
      saveSettings(settings);
    }

    function buildPackSelect() {
      if (!els.inpPack) return;
      els.inpPack.textContent = '';
      allPacks.forEach(function (pack) {
        var opt = document.createElement('option');
        opt.value = pack.id;
        opt.textContent = pack.title;
        els.inpPack.appendChild(opt);
      });
      els.inpPack.value = findPack(settings.pack).id;
    }

    /* ── Кадры ───────────────────────────────────────────────────────── */
    function frameSrc(index) {
      return index >= 0 && index < activeFrames.length ? activeFrames[index].image : null;
    }

    function preload(index) {
      var src = frameSrc(index);
      if (!src || preloaded[src]) return;
      preloaded[src] = true;
      var img = new Image();
      img.src = src;
    }

    function showFrame() {
      var s = engine.getState();
      var src = frameSrc(s.frameIndex);
      els.frameImage.classList.remove('is-fading');
      void els.frameImage.offsetWidth; // перезапуск анимации

      if (src) {
        els.frameMissing.hidden = true;
        els.frameImage.hidden = false;
        els.frameImage.src = src;
        els.frameImage.classList.add('is-fading');
      } else {
        els.frameImage.hidden = true;
        els.frameMissing.hidden = false;
      }
      preload(s.frameIndex + 1);
      preload(s.frameIndex + 2);
    }

    els.frameImage.addEventListener('error', function () {
      els.frameImage.hidden = true;
      els.frameMissing.hidden = false;
    });
    els.frameImage.addEventListener('animationend', function () {
      els.frameImage.classList.remove('is-fading');
    });

    /* ── Панель ведущего ─────────────────────────────────────────────── */
    function buildHostList() {
      els.hostList.textContent = '';
      activeFrames.forEach(function (frame, i) {
        var li = el('li', 'host__item');
        li.appendChild(el('span', 'host__num', String(i + 1)));
        li.appendChild(el('span', 'host__item-title', frame.title));
        li.appendChild(el('span', 'host__item-year', String(frame.year)));
        els.hostList.appendChild(li);
      });
    }

    function renderHost() {
      var s = engine.getState();
      if (!s) return;

      var items = els.hostList.children;
      for (var i = 0; i < items.length; i++) {
        items[i].classList.toggle('is-current', i === s.frameIndex && s.phase !== 'over');
        items[i].classList.toggle('is-done', i < s.frameIndex || (s.revealed && s.revealed.index === i));
      }
      var frame = activeFrames[s.frameIndex];
      els.hostCurrent.textContent = frame ? frame.title + ' (' + frame.year + ')' : '—';
    }

    /* ── Экраны ──────────────────────────────────────────────────────── */
    function updateScreens() {
      var s = engine.getState();
      var inGame = !!s && !menuOpen;
      els.startScreen.hidden = !menuOpen;
      els.game.hidden = !inGame;
      els.pauseScreen.hidden = !(inGame && s.phase === 'paused');
      els.endScreen.hidden = !(inGame && s.phase === 'over');
      els.hostPanel.hidden = !hostOpen;
    }

    function renderEnd() {
      var s = engine.getState();
      if (!s || s.phase !== 'over') return;

      var w = s.winner;
      var l = s.loser;

      if (s.reason === 'timeout') {
        els.endTrophy.textContent = '⏱';
        els.endTitle.textContent = s.players[w].name + ' побеждает';
        els.endText.textContent = 'У игрока ' + s.players[l].name + ' закончилось время.';
      } else if (w === null) {
        els.endTrophy.textContent = '🎬';
        els.endTitle.textContent = 'Ничья';
        els.endText.textContent = 'Кадры закончились, а время у игроков осталось одинаковым.';
      } else {
        els.endTrophy.textContent = '🏆';
        els.endTitle.textContent = s.players[w].name + ' побеждает';
        els.endText.textContent = 'Кадры закончились — у ' + s.players[w].name + ' осталось больше времени.';
      }

      els.endStats.textContent = '';
      s.players.forEach(function (p) {
        var row = el('div', 'end__row');
        row.appendChild(el('span', 'end__row-name', p.name));
        row.appendChild(el('span', 'end__row-val', '✓ ' + p.guessed + '   ⟲ ' + p.passed + '   ⏱ ' + formatTime(p.timeLeft)));
        els.endStats.appendChild(row);
      });
    }

    /* ── Ответ на экране ─────────────────────────────────────────────── */
    var answerTimer = null;

    function showAnswer() {
      var s = engine.getState();
      if (!s || !s.revealed) return;
      els.answerTag.textContent = s.revealed.by === 'correct' ? 'верно' : 'пас';
      els.answerTag.className = 'answer__tag ' + (s.revealed.by === 'correct' ? 'is-correct' : 'is-pass');
      els.answerText.textContent = s.revealed.title + ' (' + s.revealed.year + ')';

      els.answer.hidden = false;
      els.answer.classList.remove('is-visible');
      void els.answer.offsetWidth;   // перезапуск анимации
      els.answer.classList.add('is-visible');

      if (answerTimer) clearTimeout(answerTimer);
      answerTimer = setTimeout(function () {
        els.answer.hidden = true;
        els.answer.classList.remove('is-visible');
        answerTimer = null;
      }, ANSWER_FADE_MS + 120);
    }

    function hideAnswer() {
      if (answerTimer) { clearTimeout(answerTimer); answerTimer = null; }
      els.answer.hidden = true;
      els.answer.classList.remove('is-visible');
    }

    /* ── Отрисовка ───────────────────────────────────────────────────── */
    function render() {
      var s = engine.getState();
      if (!s) return;

      for (var i = 0; i < 2; i++) {
        var p = s.players[i];
        var elp = els.players[i];
        var playing = s.phase === 'running' || s.phase === 'passWait';
        var isActive = playing && s.active === i;

        elp.name.textContent = p.name;
        elp.time.textContent = formatTime(p.timeLeft);
        elp.bar.style.width = (clamp01(p.timeLeft / engine.config.playerTimeMs) * 100).toFixed(2) + '%';
        elp.bar.classList.toggle('is-low', p.timeLeft <= 10000);
        elp.root.classList.toggle('is-active', isActive);
        elp.root.classList.toggle('is-dim', !isActive && s.phase !== 'over');
        elp.root.classList.toggle('is-loser', s.phase === 'over' && s.loser === i);
        elp.root.classList.toggle('is-winner', s.phase === 'over' && s.winner === i);
        elp.stats.textContent = '✓ ' + p.guessed + '   ⟲ ' + p.passed;
      }

      if (s.frameIndex !== lastFrameIndex) {
        lastFrameIndex = s.frameIndex;
        showFrame();
      }
      els.frameCounter.textContent = Math.min(s.frameIndex + 1, s.totalFrames) + ' / ' + s.totalFrames;

      var showPass = s.phase === 'passWait';
      els.passOverlay.hidden = !showPass;
      if (showPass) {
        var secs = Math.max(0, Math.ceil(s.passRemaining / 1000));
        els.passCount.textContent = String(secs);
        els.passSeconds.textContent = String(secs);
        els.passPlayer.textContent = s.players[s.active].name;
      }

      var canAct = s.phase === 'running';
      els.btnCorrect.disabled = !canAct;
      els.btnPass.disabled = !canAct;
      els.btnSkip.disabled = !canAct;
      els.btnPause.textContent = s.phase === 'paused' ? '▶' : '⏸';
      els.btnPause.disabled = !(s.phase === 'running' || s.phase === 'passWait' || s.phase === 'paused');

      // тиканье последних десяти секунд
      if ((s.phase === 'running' || s.phase === 'passWait') && s.players[s.active].timeLeft <= 10000) {
        var sec = Math.ceil(s.players[s.active].timeLeft / 1000);
        if (sec > 0 && sec !== lastBeepSecond) {
          lastBeepSecond = sec;
          root.GameSound.tick();
        }
      } else {
        lastBeepSecond = -1;
      }

      renderHost();
      updateScreens();
    }

    /* ── Действия ────────────────────────────────────────────────────── */
    function readForm() {
      var name1 = (els.inpName1.value || '').trim() || 'Игрок 1';
      var name2 = (els.inpName2.value || '').trim() || 'Игрок 2';
      var time = parseInt(els.inpTime.value, 10);
      var pass = parseInt(els.inpPass.value, 10);
      if (!isFinite(time) || time < 10) time = 60;
      if (time > 600) time = 600;
      if (!isFinite(pass) || pass < 0) pass = 5;
      if (pass > 30) pass = 30;

      settings.name1 = name1;
      settings.name2 = name2;
      settings.time = time;
      settings.pass = pass;
      settings.runClock = !!els.inpRunClock.checked;
      settings.pack = currentPack ? currentPack.id : settings.pack;
      saveSettings(settings);
      return settings;
    }

    function startGame() {
      var cfg = readForm();
      if (els.inpPack) choosePack(els.inpPack.value);
      engine.configure({
        playerTimeMs: cfg.time * 1000,
        passDelayMs: cfg.pass * 1000,
        runClockDuringPass: cfg.runClock
      });
      engine.start();
      engine.setNames(cfg.name1, cfg.name2);
      lastFrameIndex = -1;
      lastBeepSecond = -1;
      menuOpen = false;
      root.GameSound.start();
      render();
    }

    function restart() {
      var s = engine.getState();
      if (!s) { menuOpen = false; startGame(); return; }
      engine.start();
      engine.setNames(s.players[0].name, s.players[1].name);
      lastFrameIndex = -1;
      lastBeepSecond = -1;
      menuOpen = false;
      root.GameSound.start();
      render();
    }

    function toggleHost() {
      hostOpen = !hostOpen;
      updateScreens();
    }

    function toggleFullscreen() {
      var doc = root.document;
      if (!doc.fullscreenElement && !doc.webkitFullscreenElement) {
        var target = doc.documentElement;
        var fn = target.requestFullscreen || target.webkitRequestFullscreen;
        if (fn) fn.call(target);
      } else {
        var exit = doc.exitFullscreen || doc.webkitExitFullscreen;
        if (exit) exit.call(doc);
      }
    }

    function toggleSound() {
      var next = !root.GameSound.isMuted();
      root.GameSound.setMuted(next);
      settings.muted = next;
      saveSettings(settings);
      els.btnSound.textContent = next ? '🔇' : '🔊';
    }

    function toggleMenu() {
      if (menuOpen) {
        menuOpen = false;
        if (engine.getState()) engine.resume();
      } else {
        menuOpen = true;
        if (engine.getState()) engine.pause();
      }
      render();
    }

    function doCorrect() {
      if (engine.correct()) root.GameSound.correct();
    }

    function doPass() {
      if (engine.pass()) root.GameSound.pass();
    }

    /* ── События движка ──────────────────────────────────────────────── */
    engine.subscribe(function (evt) {
      if (evt.type === 'start') {
        buildHostList();
        hideAnswer();
      } else if (evt.type === 'reveal') {
        showAnswer();
        if (evt.payload.by === 'correct') root.GameSound.correct();
        else root.GameSound.pass();
      } else if (evt.type === 'pass-end') {
        root.GameSound.passEnd();
      } else if (evt.type === 'over') {
        root.GameSound.timeUp();
        renderEnd();
      }
      render();
    });

    /* ── Кнопки ──────────────────────────────────────────────────────── */
    els.form.addEventListener('submit', function (e) { e.preventDefault(); startGame(); });
    els.btnCorrect.addEventListener('click', doCorrect);
    els.btnPass.addEventListener('click', doPass);
    els.btnSkip.addEventListener('click', function () { engine.skip(); });
    els.btnPause.addEventListener('click', function () { engine.togglePause(); render(); });
    els.btnRestart.addEventListener('click', restart);
    els.btnHost.addEventListener('click', toggleHost);
    els.btnHostClose.addEventListener('click', toggleHost);
    els.btnSound.addEventListener('click', toggleSound);
    els.btnFull.addEventListener('click', toggleFullscreen);
    els.btnResume.addEventListener('click', function () { engine.resume(); render(); });
    els.btnPauseMenu.addEventListener('click', toggleMenu);
    els.btnAgain.addEventListener('click', restart);
    els.btnMenu.addEventListener('click', toggleMenu);

    /* ── Клавиатура ──────────────────────────────────────────────────── */
    function isTyping(target) {
      if (!target) return false;
      var tag = target.tagName;
      return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
    }

    root.document.addEventListener('keydown', function (e) {
      if (isTyping(e.target)) {
        if (e.key === 'Enter' && !els.startScreen.hidden) {
          e.preventDefault();
          startGame();
        }
        return;
      }
      if (e.ctrlKey || e.altKey || e.metaKey) return;

      switch (e.key) {
        case 'Enter':
          e.preventDefault();
          doCorrect();
          break;
        case ' ':
        case 'Spacebar':
          e.preventDefault();
          doPass();
          break;
        case 'n': case 'N': case 'т': case 'Т':
          e.preventDefault();
          engine.skip();
          break;
        case 'p': case 'P': case 'з': case 'З':
          e.preventDefault();
          engine.togglePause();
          render();
          break;
        case 'r': case 'R': case 'к': case 'К':
          e.preventDefault();
          restart();
          break;
        case 'h': case 'H': case 'р': case 'Р':
          e.preventDefault();
          toggleHost();
          break;
        case 'f': case 'F': case 'а': case 'А':
          e.preventDefault();
          toggleFullscreen();
          break;
        case 'm': case 'M': case 'ь': case 'Ь':
          e.preventDefault();
          toggleSound();
          break;
        case 'Escape':
          e.preventDefault();
          toggleMenu();
          break;
        default:
          break;
      }
    });

    /* Свёрнутая вкладка — честная пауза. */
    root.document.addEventListener('visibilitychange', function () {
      if (root.document.hidden && engine.getState() && engine.getState().phase !== 'over') {
        engine.pause();
        render();
      }
    });

    /* ── Часы ────────────────────────────────────────────────────────── */
    function loop(ts) {
      rafId = root.requestAnimationFrame(loop);
      if (!lastTs) lastTs = ts;
      var dt = ts - lastTs;
      lastTs = ts;
      if (dt < 0) dt = 0;
      engine.tick(dt);
    }

    /* ── Старт ───────────────────────────────────────────────────────── */
    function run() {
      els.inpName1.value = settings.name1;
      els.inpName2.value = settings.name2;
      els.inpTime.value = settings.time;
      els.inpPass.value = settings.pass;
      els.inpRunClock.checked = !!settings.runClock;
      buildPackSelect();
      applyPack(findPack(settings.pack));
      if (els.inpPack) els.inpPack.addEventListener('change', function () { choosePack(els.inpPack.value); });
      root.GameSound.setMuted(!!settings.muted);
      els.btnSound.textContent = settings.muted ? '🔇' : '🔊';

      buildHostList();
      updateScreens();
      if (rafId === null) rafId = root.requestAnimationFrame(loop);
    }

    return {
      run: run,
      start: startGame,
      restart: restart,
      render: render,
      toggleHost: toggleHost,
      toggleMenu: toggleMenu
    };
  }

  root.MovieUI = { create: create, loadSettings: loadSettings, formatTime: formatTime };
})(typeof window !== 'undefined' ? window : this);
