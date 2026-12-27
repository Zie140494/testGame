/* =========================================================================
 * data.js — кадры для игры.
 *
 * Порядок в массиве = порядок игры: от САМОГО ПОПУЛЯРНОГО фильма
 * к менее популярному. Первый кадр — самый лёгкий, последний — самый сложный.
 *
 * Как заменить кадр:
 *   1. Положите картинку в папку assets/frames/ (например, 16-moya.jpg).
 *   2. Добавьте объект в массив (или поменяйте существующий) и укажите путь
 *      в поле image.
 * Поля title и year — это ответ, который увидит ведущий и игроки.
 * ========================================================================= */

var MOVIE_FRAMES = [
  { rank: 1,  title: 'Титаник',                                      year: 1997, image: 'assets/frames/01-titanic.jpg' },
  { rank: 2,  title: 'Матрица',                                      year: 1999, image: 'assets/frames/02-matrica.jpg' },
  { rank: 3,  title: 'Крёстный отец',                                year: 1972, image: 'assets/frames/03-krestnyj-otec.jpg' },
  { rank: 4,  title: 'Форрест Гамп',                                 year: 1994, image: 'assets/frames/04-forrest-gamp.jpg' },
  { rank: 5,  title: 'Ирония судьбы, или С лёгким паром!',           year: 1975, image: 'assets/frames/05-ironiya-sudby.jpg' },
  { rank: 6,  title: 'Брат',                                         year: 1997, image: 'assets/frames/06-brat.jpg' },
  { rank: 7,  title: 'Кавказская пленница, или Новые приключения Шурика', year: 1967, image: 'assets/frames/07-kavkazskaya-plennica.jpg' },
  { rank: 8,  title: 'Операция «Ы» и другие приключения Шурика',     year: 1965, image: 'assets/frames/08-operaciya-y.jpg' },
  { rank: 9,  title: 'Начало',                                       year: 2010, image: 'assets/frames/09-nachalo.jpg' },
  { rank: 10, title: 'Интерстеллар',                                 year: 2014, image: 'assets/frames/10-interstellar.jpg' },
  { rank: 11, title: 'Побег из Шоушенка',                            year: 1994, image: 'assets/frames/11-pobeg-iz-shoushenka.jpg' },
  { rank: 12, title: 'Джокер',                                       year: 2019, image: 'assets/frames/12-dzhoker.jpg' },
  { rank: 13, title: 'Волк с Уолл-стрит',                            year: 2013, image: 'assets/frames/13-volk-s-uoll-strit.jpg' },
  { rank: 14, title: '1+1 (Неприкасаемые)',                          year: 2011, image: 'assets/frames/14-1-1.jpg' },
  { rank: 15, title: 'Легенда №17',                                  year: 2013, image: 'assets/frames/15-legenda-17.jpg' }
];
