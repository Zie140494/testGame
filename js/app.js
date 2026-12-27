/*!
 * app.js — точка входа: собираем движок и интерфейс.
 */
(function () {
  'use strict';

  var frames = (typeof MOVIE_FRAMES !== 'undefined' && MOVIE_FRAMES.length) ? MOVIE_FRAMES : [];

  if (!frames.length) {
    document.body.innerHTML = '<div style="padding:40px;font:16px/1.5 system-ui;color:#fff">' +
      'Список кадров пуст. Заполните массив MOVIE_FRAMES в js/data.js.</div>';
    return;
  }

  var settings = MovieUI.loadSettings();

  var engine = MovieGameEngine.createEngine(frames, {
    playerTimeMs: settings.time * 1000,
    passDelayMs: settings.pass * 1000,
    runClockDuringPass: settings.runClock
  });

  var ui = MovieUI.create(engine, frames, settings);
  ui.run();

  // первый клик/нажатие разблокирует звук в браузере
  ['pointerdown', 'keydown'].forEach(function (type) {
    document.addEventListener(type, function once() {
      GameSound.unlock();
      document.removeEventListener(type, once);
    }, { once: true });
  });
})();
