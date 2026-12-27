/*!
 * Смоук-тест интерфейса: поднимает index.html в jsdom, прогоняет игру
 * и проверяет, что DOM реагирует на клавиши ведущего.
 *
 * Запуск:  node test/ui.smoke.test.js   (нужен jsdom: npm i jsdom)
 */
'use strict';

var fs = require('fs');
var path = require('path');

var JSDOM;
try {
  JSDOM = require('jsdom').JSDOM;
} catch (e) {
  try { JSDOM = require('/tmp/uitest/node_modules/jsdom').JSDOM; }
  catch (e2) {
    console.log('jsdom не установлен — смоук-тест пропущен');
    process.exit(0);
  }
}

var ROOT = path.join(__dirname, '..');
var passed = 0;
var failed = 0;

function ok(condition, message) {
  if (condition) { passed += 1; console.log('  ok   ' + message); }
  else { failed += 1; console.log('  FAIL ' + message); }
}

var html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8')
  .replace(/<script src="[^"]*"><\/script>/g, '');

var dom = new JSDOM(html, {
  url: 'http://localhost/',
  runScripts: 'dangerously',
  pretendToBeVisual: true
});

var window = dom.window;
var document = window.document;

// jsdom не грузит картинки — это не мешает логике
window.HTMLImageElement.prototype.addEventListener = window.HTMLImageElement.prototype.addEventListener;

['js/data.js', 'js/packs.js', 'js/engine.js', 'js/sound.js'].forEach(function (file) {
  window.eval(fs.readFileSync(path.join(ROOT, file), 'utf8'));
});

// перехватываем движок, чтобы управлять временем из теста
var originalCreate = window.MovieGameEngine.createEngine;
window.MovieGameEngine.createEngine = function () {
  var engine = originalCreate.apply(this, arguments);
  window.__engine = engine;
  return engine;
};

['js/ui.js', 'js/app.js'].forEach(function (file) {
  window.eval(fs.readFileSync(path.join(ROOT, file), 'utf8'));
});

function key(k) {
  document.dispatchEvent(new window.KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));
}

function $(id) { return document.getElementById(id); }

// движок не даёт одному тику съесть больше 250 мс — гоним время порциями
function advance(ms) {
  var left = ms;
  while (left > 0) {
    var step = Math.min(250, left);
    window.__engine.tick(step);
    left -= step;
  }
}

function visible(id) { return !$(id).hidden; }

/* ── Стартовый экран ─────────────────────────────────────────────────── */
console.log('\nСтартовый экран');
ok(visible('startScreen'), 'стартовый экран виден');
ok(!visible('game'), 'игровое поле скрыто');
ok($('inpTime').value === '60', 'по умолчанию 60 секунд');
ok($('inpPass').value === '5', 'по умолчанию пауза 5 секунд');

/* ── Запуск игры ─────────────────────────────────────────────────────── */
console.log('\nЗапуск игры');
$('inpName1').value = 'Анна';
$('inpName2').value = 'Борис';
$('startForm').dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true }));

ok(!visible('startScreen'), 'стартовый экран скрылся');
ok(visible('game'), 'игровое поле показано');
ok($('frameCounter').textContent === '1 / 50', 'счётчик кадров 1 / 15');
ok($('name0').textContent === 'Анна' && $('name1').textContent === 'Борис', 'имена игроков подставлены');
ok($('player0').className.indexOf('is-active') >= 0, 'подсвечен активный игрок 1');
ok($('player1').className.indexOf('is-dim') >= 0, 'второй игрок приглушён');
ok($('time0').textContent === '1:00.0', 'таймер игрока 1 показывает 1:00.0');
ok(visible('answer') === false, 'ответ скрыт до действия ведущего');

/* ── Enter: игрок угадал ─────────────────────────────────────────────── */
console.log('\nEnter — угадал');
key('Enter');
ok(visible('answer'), 'ответ показан');
ok($('answerText').textContent === 'Титаник (1997)', 'ответ — «Титаник (1997)»');
ok($('answerTag').textContent === 'верно', 'пометка «верно»');
ok($('frameCounter').textContent === '2 / 50', 'показан второй кадр');
ok($('player1').className.indexOf('is-active') >= 0, 'ход перешёл игроку 2');
ok($('stats0').textContent.indexOf('✓ 1') >= 0, 'у игрока 1 зачитано угадывание');

/* ── Пробел: пас ─────────────────────────────────────────────────────── */
console.log('\nПробел — пас');
key(' ');
ok(visible('passOverlay'), 'показан отсчёт паузы');
ok($('passPlayer').textContent === 'Борис', 'ход остался у Бориса');
ok($('passSeconds').textContent === '5', 'отсчёт начинается с 5');
ok($('answerTag').textContent === 'пас', 'пометка «пас»');
ok($('player1').className.indexOf('is-active') >= 0, 'активен всё тот же игрок');

advance(3000);
ok($('passSeconds').textContent === '2', 'через 3 с осталось 2');

advance(2000);
ok(!visible('passOverlay'), 'пауза закончилась');
ok($('frameCounter').textContent === '3 / 50', 'показан новый кадр');
ok($('player1').className.indexOf('is-active') >= 0, 'ход всё ещё у Бориса');

/* ── Пауза и панель ведущего ─────────────────────────────────────────── */
console.log('\nПауза и панель ведущего');
key('p');
ok(visible('pauseScreen'), 'экран паузы показан');
var frozen = $('time1').textContent;
advance(5000);
ok($('time1').textContent === frozen, 'на паузе время не идёт');
key('p');
ok(!visible('pauseScreen'), 'пауза снята');

key('h');
ok(visible('hostPanel'), 'панель ведущего открыта');
ok($('hostList').children.length === 50, 'в панели 15 фильмов');
ok($('hostCurrent').textContent.indexOf('Крёстный отец') === 0, 'текущий ответ виден ведущему');
key('h');
ok(!visible('hostPanel'), 'панель ведущего закрыта');

/* ── Конец игры ──────────────────────────────────────────────────────── */
console.log('\nКонец игры');
var engine = window.__engine;
engine.getState().players[1].timeLeft = 1000;
advance(1000);
ok(visible('endScreen'), 'показан финальный экран');
ok($('endTitle').textContent.indexOf('Анна') >= 0, 'победителем объявлен Анна');
ok($('endText').textContent.indexOf('Борис') >= 0, 'в тексте указан проигравший');
ok($('endStats').children.length === 2, 'в статистике две строки');

/* ── Реванш ──────────────────────────────────────────────────────────── */
console.log('\nРеванш');
key('r');
ok(!visible('endScreen'), 'финальный экран закрыт');
ok($('frameCounter').textContent === '1 / 50', 'игра начата заново с первого кадра');
ok($('time0').textContent === '1:00.0', 'таймеры сброшены');

/* ── Ответ плавно исчезает за 5 секунд ──────────────────────────────── */
console.log('\nОтвет плавно исчезает за 5 секунд');
key('Enter');
ok(!$('answer').hidden, 'ответ показан');
ok($('answer').parentNode.className === 'answer-slot', 'ответ находится в верхнем слоте');
ok($('answer').className.indexOf('is-visible') >= 0, 'запущена анимация исчезновения');

setTimeout(function () {
  ok(!$('answer').hidden, 'через 2 секунды ответ ещё на экране (исчезает плавно)');
}, 2000);

setTimeout(function () {
  ok($('answer').hidden, 'ответ исчез через 5 секунд');

  /* ── Темы игры ──────────────────────────────────────────────────────── */
  console.log('\nТемы игры');
  var packs = window.PACKS;
  ok(Array.isArray(packs) && packs.length === 6, 'всего тем: 6');
  ok($('inpPack') && $('inpPack').children.length === 6, 'в списке выбора 6 тем');

  packs.forEach(function (pack) {
    ok(pack.items.length === 50, 'тема «' + pack.title + '»: 50 карточек');
    ok(pack.items.every(function (it) { return it.title && it.image; }), 'тема «' + pack.title + '»: у всех карточек есть ответ и картинка');
  });

  // меню -> выбор темы -> старт
  key('Escape');
  $('inpPack').value = 'flags';
  $('inpPack').dispatchEvent(new window.Event('change', { bubbles: true }));
  key('Escape');
  ok(!$('game').hidden, 'игра снова идёт');
  ok($('hostList').children.length === 50, 'в панели ведущего карточки новой темы');
  ok($('stageFrame').className.indexOf('is-svg') >= 0, 'сцена переключилась на светлую подложку для SVG');
  ok($('packLabel').textContent === 'Флаги', 'подпись темы на экране обновилась');
  ok(window.__engine.getFrames().length === 50, 'движок получил набор из 50 флагов');

  $('inpPack').value = 'apps';
  $('inpPack').dispatchEvent(new window.Event('change', { bubbles: true }));
  $('inpPack').value = 'landmarks';
  $('inpPack').dispatchEvent(new window.Event('change', { bubbles: true }));
  $('inpPack').value = 'animals';
  $('inpPack').dispatchEvent(new window.Event('change', { bubbles: true }));
  $('inpPack').value = 'food';
  $('inpPack').dispatchEvent(new window.Event('change', { bubbles: true }));
  $('inpPack').value = 'movies';
  $('inpPack').dispatchEvent(new window.Event('change', { bubbles: true }));
  ok($('stageFrame').className.indexOf('is-svg') < 0, 'для фототем подложка снова тёмная');

  console.log('\nПройдено: ' + passed + ', провалено: ' + failed);
  process.exit(failed === 0 ? 0 : 1);
}, 5400);
