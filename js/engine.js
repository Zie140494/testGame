/*!
 * engine.js — игровая логика «Кинокадр».
 *
 * Чистый модуль без DOM: его можно запускать и в браузере, и в Node
 * (см. test/engine.test.js). Весь интерфейс подписан на события движка.
 *
 * Правила, которые здесь зашиты:
 *   • у каждого игрока своё время (по умолчанию 60 с), тикает только у того,
 *     чей сейчас ход;
 *   • «верно» (Enter) — ответ показан, ход переходит другому игроку;
 *   • «пас» (Пробел) — ответ показан, пауза 5 с, ход ОСТАЁТСЯ тому же игроку;
 *   • как только время одного игрока кончилось — он проиграл.
 */
(function (root, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MovieGameEngine = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var DEFAULTS = {
    playerTimeMs: 60000,       // время одного игрока
    passDelayMs: 5000,         // пауза после «паса»
    runClockDuringPass: true,  // идёт ли таймер во время паузы после «паса»
    maxDtMs: 250               // защита от скачков времени (свёрнутая вкладка)
  };

  function clamp(value, min, max) {
    return value < min ? min : (value > max ? max : value);
  }

  function createEngine(frames, options) {
    var cfg = {};
    var key;
    for (key in DEFAULTS) { if (Object.prototype.hasOwnProperty.call(DEFAULTS, key)) cfg[key] = DEFAULTS[key]; }
    if (options) {
      for (key in options) {
        if (options[key] !== undefined && Object.prototype.hasOwnProperty.call(options, key)) cfg[key] = options[key];
      }
    }

    var list = (frames || []).slice();
    var listeners = [];
    var state = null;

    function emit(type, payload) {
      var evt = { type: type, payload: payload || null, state: state };
      for (var i = 0; i < listeners.length; i++) {
        try { listeners[i](evt); } catch (err) { /* слушатель не должен ронять игру */ }
      }
    }

    function currentFrame() {
      return state && state.frameIndex < list.length ? list[state.frameIndex] : null;
    }

    /* ── Завершение игры ─────────────────────────────────────────────── */
    function endGame(reason) {
      state.phase = 'over';
      state.reason = reason;
      if (reason === 'timeout') {
        state.loser = state.active;
        state.winner = 1 - state.active;
      } else {
        // кадры закончились — выигрывает тот, у кого осталось больше времени
        var a = state.players[0].timeLeft;
        var b = state.players[1].timeLeft;
        if (a === b) { state.winner = null; state.loser = null; }
        else if (a > b) { state.winner = 0; state.loser = 1; }
        else { state.winner = 1; state.loser = 0; }
      }
      emit('over', { reason: reason });
    }

    /* ── Следующий кадр ──────────────────────────────────────────────── */
    function advanceFrame() {
      state.frameIndex += 1;
      if (state.frameIndex >= list.length) {
        endGame('frames-exhausted');
        return false;
      }
      emit('frame', { index: state.frameIndex, frame: currentFrame() });
      return true;
    }

    /* ── Трата времени ───────────────────────────────────────────────── */
    function drain(index, dt) {
      var p = state.players[index];
      p.timeLeft = Math.max(0, p.timeLeft - dt);
      return p.timeLeft <= 0;
    }

    var api = {
      defaults: DEFAULTS,
      config: cfg,

      subscribe: function (fn) {
        listeners.push(fn);
        return function unsubscribe() {
          var i = listeners.indexOf(fn);
          if (i >= 0) listeners.splice(i, 1);
        };
      },

      getState: function () { return state; },
      getFrames: function () { return list.slice(); },
      currentFrame: currentFrame,

      /* Сменить набор (тему). Работает только когда игра не идёт —
         иначе номера кадров и счёт разъедутся. */
      setFrames: function (frames) {
        if (state && (state.phase === 'running' || state.phase === 'passWait')) return false;
        list = (frames || []).slice();
        emit('frames', { total: list.length });
        return true;
      },

      /* Новая игра. */
      start: function () {
        state = {
          phase: 'running',
          players: [
            { id: 0, name: 'Игрок 1', timeLeft: cfg.playerTimeMs, guessed: 0, passed: 0 },
            { id: 1, name: 'Игрок 2', timeLeft: cfg.playerTimeMs, guessed: 0, passed: 0 }
          ],
          active: 0,
          frameIndex: 0,
          totalFrames: list.length,
          revealed: null,
          passRemaining: 0,
          pausedFrom: null,
          winner: null,
          loser: null,
          reason: null,
          log: []
        };
        emit('start', null);
        emit('frame', { index: 0, frame: currentFrame() });
        return state;
      },

      /* Сменить настройки между играми. */
      configure: function (partial) {
        if (!partial) return cfg;
        for (var k in partial) {
          if (partial[k] !== undefined && Object.prototype.hasOwnProperty.call(partial, k)) cfg[k] = partial[k];
        }
        emit('config', { config: cfg });
        return cfg;
      },

      setNames: function (first, second) {
        if (!state) return;
        if (first) state.players[0].name = first;
        if (second) state.players[1].name = second;
        emit('names', null);
      },

      /* Тик часов. Вызывается из requestAnimationFrame. */
      tick: function (dt) {
        if (!state) return;
        if (state.phase !== 'running' && state.phase !== 'passWait') return;
        dt = clamp(Number(dt) || 0, 0, cfg.maxDtMs);
        if (dt === 0) return;

        var active = state.active;
        var clockRuns = state.phase === 'running' || cfg.runClockDuringPass;
        if (clockRuns && drain(active, dt)) {
          endGame('timeout');
          return;
        }

        if (state.phase === 'passWait') {
          state.passRemaining = Math.max(0, state.passRemaining - dt);
          if (state.passRemaining <= 0) {
            state.passRemaining = 0;
            state.phase = 'running';
            emit('pass-end', null);
            advanceFrame();
            return;
          }
        }
        emit('tick', null);
      },

      /* Enter — игрок угадал. */
      correct: function () {
        if (!state || state.phase !== 'running') return false;
        var frame = currentFrame();
        if (!frame) { endGame('frames-exhausted'); return false; }

        state.players[state.active].guessed += 1;
        state.revealed = {
          index: state.frameIndex,
          title: frame.title,
          year: frame.year,
          image: frame.image,
          by: 'correct',
          player: state.active
        };
        state.log.push({ frame: state.frameIndex, title: frame.title, by: 'correct', player: state.active });
        emit('reveal', { by: 'correct', player: state.active });

        state.active = 1 - state.active;   // ход переходит другому игроку
        advanceFrame();
        return true;
      },

      /* Пробел — пас. */
      pass: function () {
        if (!state || state.phase !== 'running') return false;
        var frame = currentFrame();
        if (!frame) { endGame('frames-exhausted'); return false; }

        state.players[state.active].passed += 1;
        state.revealed = {
          index: state.frameIndex,
          title: frame.title,
          year: frame.year,
          image: frame.image,
          by: 'pass',
          player: state.active
        };
        state.log.push({ frame: state.frameIndex, title: frame.title, by: 'pass', player: state.active });

        state.phase = 'passWait';
        state.passRemaining = cfg.passDelayMs;
        emit('reveal', { by: 'pass', player: state.active });
        emit('pass-start', { player: state.active, delay: cfg.passDelayMs });
        return true;
      },

      /* N — ведущий пропускает кадр, не раскрывая ответ. */
      skip: function () {
        if (!state || state.phase !== 'running') return false;
        emit('skip', { index: state.frameIndex });
        advanceFrame();
        return true;
      },

      pause: function () {
        if (!state) return false;
        if (state.phase !== 'running' && state.phase !== 'passWait') return false;
        state.pausedFrom = state.phase;
        state.phase = 'paused';
        emit('pause', null);
        return true;
      },

      resume: function () {
        if (!state || state.phase !== 'paused') return false;
        state.phase = state.pausedFrom || 'running';
        state.pausedFrom = null;
        emit('resume', null);
        return true;
      },

      togglePause: function () {
        if (!state) return false;
        return state.phase === 'paused' ? api.resume() : api.pause();
      }
    };

    return api;
  }

  return { createEngine: createEngine, DEFAULTS: DEFAULTS };
});
