/* Съёмка длинных скриншотов сайтов портфолио.
   Запускается на стороне GitHub, результат кладётся в images/portfolio/. */
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'images', 'portfolio');
const SITES = JSON.parse(fs.readFileSync(path.join(__dirname, 'sites.json'), 'utf8'));

const WIDTH = 1280;      // ширина окна, как в настольном Chrome
const SCALE = 2;         // снимаем вдвое крупнее, чтобы после сжатия было резко
const CARD_W = 960;      // карточка
const CARD_H = 600;
const TALL_MAX = 2000;   // длинный снимок обрезаем, иначе прокрутка слишком быстрая

const only = process.argv.slice(2).filter(a => !a.startsWith('-'));
const list = only.length ? SITES.filter(s => only.includes(s.slug)) : SITES;

async function shoot(page, site) {
  await page.goto(site.url, { waitUntil: 'load', timeout: 60000 });
  // прокручиваем до низа, чтобы подгрузились отложенные картинки и сработали появления
  await page.evaluate(async () => {
    await new Promise(res => {
      let y = 0;
      const step = () => {
        y += window.innerHeight;
        window.scrollTo(0, y);
        if (y < document.body.scrollHeight && y < 20000) setTimeout(step, 120);
        else { window.scrollTo(0, 0); setTimeout(res, 400); }
      };
      step();
    });
  });
  const host = new URL(page.url()).hostname;
  const ttl = await page.title();
  if (/vercel\.com$/.test(host) || /Log in to Vercel|Authentication Required/i.test(ttl)) {
    throw new Error('страница закрыта проверкой доступа: ' + ttl);
  }
  await page.waitForTimeout(1500);
  try { await page.waitForLoadState('networkidle', { timeout: 8000 }); } catch (e) {}
  return page.screenshot({ fullPage: true, type: 'png' });
}

async function tryShoot(page, site) {
  try {
    return await shoot(page, site);
  } catch (e) {
    await page.waitForTimeout(2000);
    return await shoot(page, site);
  }
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();
  const ctx = await browser.newContext({
    viewport: { width: WIDTH, height: 900 },
    deviceScaleFactor: SCALE,
    reducedMotion: 'reduce',
    locale: 'ru-RU',
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 ' +
               '(KHTML, like Gecko) Chrome/124.0 Safari/537.36'
  });
  const ok = [], bad = [];

  for (const site of list) {
    const page = await ctx.newPage();
    try {
      const png = await tryShoot(page, site);
      const img = sharp(png);
      const meta = await img.metadata();

      // длинный снимок под прокрутку: верх страницы, но не длиннее предела
      const tallH = Math.min(meta.height, Math.round(TALL_MAX * meta.width / CARD_W));
      await sharp(png)
        .extract({ left: 0, top: 0, width: meta.width, height: tallH })
        .resize({ width: CARD_W })
        .webp({ quality: 76, effort: 6 })
        .toFile(path.join(OUT, site.slug + '-full.webp'));

      // карточка: верх страницы в единой пропорции
      const cropH = Math.min(meta.height, Math.round(meta.width * CARD_H / CARD_W));
      const card = sharp(png).extract({ left: 0, top: 0, width: meta.width, height: cropH })
        .resize(CARD_W, CARD_H, { fit: 'cover', position: 'top' });
      await card.clone().webp({ quality: 82, effort: 6 })
        .toFile(path.join(OUT, site.slug + '.webp'));
      await card.clone().jpeg({ quality: 80, mozjpeg: true })
        .toFile(path.join(OUT, site.slug + '.jpg'));

      ok.push(site.slug);
      console.log('снято  ' + site.slug + '  (' + meta.width + 'x' + meta.height + ')');
    } catch (e) {
      bad.push(site.slug + ' — ' + String(e.message).split('\n')[0]);
      console.log('ОШИБКА ' + site.slug + ': ' + String(e.message).split('\n')[0]);
    }
    await page.close();
  }

  await browser.close();
  console.log('\nснято: ' + ok.length + ' из ' + list.length);
  if (bad.length) { console.log('не получилось:'); bad.forEach(b => console.log('  ' + b)); }
  fs.writeFileSync(path.join(__dirname, 'shots-report.json'),
    JSON.stringify({ ok: ok, bad: bad, date: new Date().toISOString() }, null, 1));
})();
