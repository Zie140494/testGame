/*!
 * Тесты игровой логики. Запуск:  node test/engine.test.js
 */
'use strict';

var MovieGameEngine = require('../js/engine.js');

var passed = 0;
var failed = 0;

function ok(condition, message) {
  if (condition) {
    passed += 1;
    console.log('  ok   ' + message);
  } else {
    failed += 1;
    console.log('  FAIL ' + message);
  }
}

function section(name) { console.log('\n' + name); }

var FRAMES = [
  { title: 'Первый',  year: 2001, image: 'a.jpg' },
  { title: 'Второй',  year: 2002, image: 'b.jpg' },
  { title: 'Третий',  year: 2003, image: 'c.jpg' }
];

function makeEngine(options) {
  var cfg = { playerTimeMs: 60000, passDelayMs: 5000, maxDtMs: 600000 };
  if (options) { for (var k in options) cfg[k] = options[k]; }
  return MovieGameEngine.createEngine(FRAMES, cfg);
}

/* ── 1. Старт ────────────────────────────────────────────────────────── */
section('Старт игры');
(function () {
  var e = makeEngine();
  var s = e.start();
  ok(s.phase === 'running', 'фаза running');
  ok(s.players[0].timeLeft === 60000 && s.players[1].timeLeft === 60000, 'у обоих по 60 секунд');
  ok(s.active === 0, 'первым ходит игрок 1');
  ok(s.frameIndex === 0, 'показан первый кадр');
  ok(e.currentFrame().title === 'Первый', 'кадр соответствует индексу');
})();

/* ── 2. Верно (Enter) ────────────────────────────────────────────────── */
section('Верно — Enter');
(function () {
  var e = makeEngine();
  e.start();
  var result = e.correct();
  var s = e.getState();
  ok(result === true, 'correct() вернул true');
  ok(s.revealed && s.revealed.title === 'Первый' && s.revealed.by === 'correct', 'ответ показан');
  ok(s.players[0].guessed === 1, 'у игрока 1 зачитано угадывание');
  ok(s.active === 1, 'ход перешёл игроку 2');
  ok(s.frameIndex === 1, 'показан следующий кадр');
  ok(s.players[1].timeLeft === 60000, 'время игрока 2 не тикало');
})();

/* ── 3. Пас (Пробел) ─────────────────────────────────────────────────── */
section('Пас — Пробел');
(function () {
  var e = makeEngine();
  e.start();
  var result = e.pass();
  var s = e.getState();
  ok(result === true, 'pass() вернул true');
  ok(s.revealed && s.revealed.by === 'pass', 'ответ показан с пометкой «пас»');
  ok(s.phase === 'passWait', 'включена пауза после паса');
  ok(s.passRemaining === 5000, 'пауза 5 секунд');
  ok(s.active === 0, 'ход НЕ перешёл другому игроку');
  ok(s.frameIndex === 0, 'кадр ещё тот же');

  e.tick(3000);
  s = e.getState();
  ok(s.phase === 'passWait', 'через 3 с пауза ещё идёт');
  ok(s.passRemaining === 2000, 'осталось 2 секунды паузы');
  ok(s.players[0].timeLeft === 57000, 'таймер игрока тикал во время паузы');

  e.tick(2000);
  s = e.getState();
  ok(s.phase === 'running', 'пауза закончилась');
  ok(s.active === 0, 'ход всё ещё у игрока 1');
  ok(s.frameIndex === 1, 'показан новый кадр тому же игроку');
})();

/* ── 4. Таймер ───────────────────────────────────────────────────────── */
section('Таймер');
(function () {
  var e = makeEngine();
  e.start();
  e.tick(1000);
  var s = e.getState();
  ok(s.players[0].timeLeft === 59000, 'у активного игрока ушла 1 секунда');
  ok(s.players[1].timeLeft === 60000, 'у ожидающего время не тратится');

  e.correct();          // ход к игроку 2
  e.tick(2000);
  s = e.getState();
  ok(s.players[0].timeLeft === 59000, 'время игрока 1 заморожено');
  ok(s.players[1].timeLeft === 58000, 'теперь тикает игрок 2');
})();

/* ── 5. Проигрыш по времени ──────────────────────────────────────────── */
section('Конец игры по времени');
(function () {
  var e = makeEngine();
  e.start();
  e.tick(59000);
  e.tick(1000);
  var s = e.getState();
  ok(s.phase === 'over', 'игра окончена');
  ok(s.reason === 'timeout', 'причина — истекло время');
  ok(s.loser === 0, 'проиграл игрок 1');
  ok(s.winner === 1, 'выиграл игрок 2');
})();

/* ── 6. Кадры закончились ────────────────────────────────────────────── */
section('Кадры закончились');
(function () {
  var e = makeEngine();
  e.start();
  e.correct();   // кадр 2, ход игроку 2
  e.correct();   // кадр 3, ход игроку 1
  e.tick(5000);  // игрок 1 потратил 5 с
  e.correct();   // кадров больше нет
  var s = e.getState();
  ok(s.phase === 'over', 'игра окончена');
  ok(s.reason === 'frames-exhausted', 'причина — закончились кадры');
  ok(s.winner === 1, 'победил игрок с бо́льшим остатком времени');
  ok(s.loser === 0, 'проиграл игрок с меньшим остатком');
})();

/* ── 7. Пауза ────────────────────────────────────────────────────────── */
section('Пауза');
(function () {
  var e = makeEngine();
  e.start();
  e.pause();
  e.tick(5000);
  var s = e.getState();
  ok(s.phase === 'paused', 'фаза paused');
  ok(s.players[0].timeLeft === 60000, 'на паузе время не идёт');
  e.resume();
  e.tick(1000);
  s = e.getState();
  ok(s.phase === 'running', 'игра продолжена');
  ok(s.players[0].timeLeft === 59000, 'время снова идёт');
})();

/* ── 8. Настройка «таймер не идёт во время паса» ─────────────────────── */
section('Настройка таймера на паузе после паса');
(function () {
  var e = makeEngine({ runClockDuringPass: false });
  e.start();
  e.pass();
  e.tick(5000);
  var s = e.getState();
  ok(s.players[0].timeLeft === 60000, 'время не тратилось во время паузы');
  ok(s.phase === 'running', 'пауза завершилась');
  ok(s.frameIndex === 1, 'показан новый кадр');
  ok(s.active === 0, 'ход остался у того же игрока');
})();

/* ── 9. Пропуск кадра ────────────────────────────────────────────────── */
section('Пропуск кадра');
(function () {
  var e = makeEngine();
  e.start();
  e.skip();
  var s = e.getState();
  ok(s.frameIndex === 1, 'кадр пропущен');
  ok(s.revealed === null, 'ответ не раскрывался');
  ok(s.active === 0, 'ход не перешёл');
})();

/* ── 10. Защита от скачков времени ───────────────────────────────────── */
section('Защита от скачков времени');
(function () {
  var e = makeEngine({ maxDtMs: 250 });
  e.start();
  e.tick(60000);
  var s = e.getState();
  ok(s.players[0].timeLeft === 59750, 'один тик не может съесть больше 250 мс');
})();

/* ── Итог ────────────────────────────────────────────────────────────── */
console.log('\nПройдено: ' + passed + ', провалено: ' + failed);
process.exit(failed === 0 ? 0 : 1);
