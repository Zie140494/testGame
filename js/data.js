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
  { rank: 15, title: 'Легенда №17',                                  year: 2013, image: 'assets/frames/15-legenda-17.jpg' },
  { rank: 16, title: 'Назад в будущее',                               year: 1985, image: 'assets/frames/16-nazad-v-budushee.jpg' },
  { rank: 17, title: 'Гарри Поттер и философский камень',             year: 2001, image: 'assets/frames/17-garri-potter.jpg' },
  { rank: 18, title: 'Властелин колец: Братство кольца',              year: 2001, image: 'assets/frames/18-vlastelin-kolec.jpg' },
  { rank: 19, title: 'Король Лев',                                    year: 1994, image: 'assets/frames/19-korol-lev.jpg' },
  { rank: 20, title: 'Шрэк',                                          year: 2001, image: 'assets/frames/20-shrek.jpg' },
  { rank: 21, title: 'Пираты Карибского моря: Проклятие Чёрной жемчужины', year: 2003, image: 'assets/frames/21-piraty-karibskogo-morya.jpg' },
  { rank: 22, title: 'Служебный роман',                               year: 1977, image: 'assets/frames/22-sluzhebnyj-roman.jpg' },
  { rank: 23, title: 'Москва слезам не верит',                        year: 1979, image: 'assets/frames/23-moskva-slezam-ne-verit.jpg' },
  { rank: 24, title: 'Кин-дза-дза!',                                  year: 1986, image: 'assets/frames/24-kin-dza-dza.jpg' },
  { rank: 25, title: 'Брат 2',                                        year: 2000, image: 'assets/frames/25-brat-2.jpg' },
  { rank: 26, title: '9 рота',                                        year: 2005, image: 'assets/frames/26-9-rota.jpg' },
  { rank: 27, title: 'Движение вверх',                                year: 2017, image: 'assets/frames/27-dvizhenie-vverh.jpg' },
  { rank: 28, title: 'Достать ножи',                                  year: 2019, image: 'assets/frames/28-dostat-nozhi.jpg' },
  { rank: 29, title: 'Одержимость',                                   year: 2014, image: 'assets/frames/29-oderzhimost.jpg' },
  { rank: 30, title: 'Прибытие',                                      year: 2016, image: 'assets/frames/30-pribytie.jpg' },
  { rank: 31, title: 'Иван Васильевич меняет профессию',               year: 1973, image: 'assets/frames/31-ivan-vasil-evich.jpg' },
  { rank: 32, title: 'Терминатор 2: Судный день',                     year: 1991, image: 'assets/frames/32-terminator-2.jpg' },
  { rank: 33, title: 'Мстители',                                      year: 2012, image: 'assets/frames/33-mstiteli.jpg' },
  { rank: 34, title: 'Карты, деньги, два ствола',                     year: 1998, image: 'assets/frames/34-karty-dengi-dva-stovla.jpg' },
  { rank: 35, title: 'О чём говорят мужчины',                         year: 2010, image: 'assets/frames/35-o-chyom-govoryat-muzhchiny.jpg' },
  { rank: 36, title: 'Барби',                                         year: 2023, image: 'assets/frames/36-barbi.jpg' },
  { rank: 37, title: 'Оппенгеймер',                                   year: 2023, image: 'assets/frames/37-oppengejmer.jpg' },
  { rank: 38, title: 'Индиана Джонс: В поисках утраченного ковчега',  year: 1981, image: 'assets/frames/38-indiana-jons.jpg' },
  { rank: 39, title: 'Безумный Макс: Дорога ярости',                  year: 2015, image: 'assets/frames/39-bezumnyj-maks.jpg' },
  { rank: 40, title: 'Джон Уик',                                      year: 2014, image: 'assets/frames/40-dzhon-uik.jpg' },
  { rank: 41, title: 'Гравитация',                                    year: 2013, image: 'assets/frames/41-gravitaciya.jpg' },
  { rank: 42, title: 'Марсианин',                                     year: 2015, image: 'assets/frames/42-martsianin.jpg' },
  { rank: 43, title: 'Тот самый Мюнхгаузен',                          year: 1979, image: 'assets/frames/43-tot-samyj-myunkhgauzen.jpg' },
  { rank: 44, title: 'Д’Артаньян и три мушкетёра',                    year: 1978, image: 'assets/frames/44-dartanan.jpg' },
  { rank: 45, title: 'Салют-7',                                       year: 2017, image: 'assets/frames/45-salyut-7.jpg' },
  { rank: 46, title: 'Т-34',                                          year: 2019, image: 'assets/frames/46-t-34.jpg' },
  { rank: 47, title: 'Довод',                                         year: 2020, image: 'assets/frames/47-dovod.jpg' },
  { rank: 48, title: 'Дюна',                                          year: 2021, image: 'assets/frames/48-dyuna.jpg' },
  { rank: 49, title: 'Паразиты',                                      year: 2019, image: 'assets/frames/49-parazity.jpg' },
  { rank: 50, title: '1917',                                          year: 2019, image: 'assets/frames/50-1917.jpg' }
];
