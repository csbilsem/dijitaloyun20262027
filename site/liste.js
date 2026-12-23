const icerik = document.getElementById('icerik');

function oge(etiket, ozellik = {}, ...cocuk) {
  const e = document.createElement(etiket);
  for (const [k, v] of Object.entries(ozellik)) e.setAttribute(k, v);
  e.append(...cocuk);
  return e;
}
const kapak = (ogr, oyun) => oyun.kapak
  ? oge('img', { src: `oyunlar/${ogr.id}/${oyun.id}.svg`, alt: '', width: 480, height: 360, loading: 'lazy' })
  : oge('span', { class: 'kapaksiz' });

// Kartta boş sahneler yerine en ayrıntılı üç kapak öne çıkar.
const enDolu = (oyunlar) => [...oyunlar].sort((a, b) => b.kapak - a.kapak).slice(0, 3);

function anaSayfa(liste) {
  document.title = 'PictoBlox Oyunlarımız';
  if (!liste.length) return [oge('p', { class: 'bilgi' }, 'Henüz oyun eklenmedi.')];
  return [
    oge('h1', {}, 'Kimin oyununu oynamak istersin?'),
    oge('div', { class: 'ogrenciler' }, ...liste.map((o, i) =>
      oge('a', { class: `ogrenci renk${i % 6}`, href: `#${o.id}` },
        oge('span', { class: 'yelpaze' }, ...enDolu(o.oyunlar).map((g) => kapak(o, g))),
        oge('strong', {}, o.ad),
        oge('span', {}, `${o.oyunlar.length} oyun`)))),
  ];
}

function ogrenciSayfasi(o, i) {
  document.title = `${o.ad} | PictoBlox Oyunlarımız`;
  return [
    oge('a', { class: 'geri', href: '#' }, 'Tüm öğrenciler'),
    oge('h1', {}, o.ad),
    oge('div', { class: 'oyunlar' }, ...o.oyunlar.map((g) => {
      const git = `oyna.html?oyun=${o.id}/${g.id}`;
      return oge('article', { class: `oyun renk${i % 6}` },
        oge('a', { href: git, tabindex: '-1', 'aria-hidden': 'true' }, kapak(o, g)),
        oge('h2', {}, g.ad),
        oge('div', { class: 'dugmeler' },
          oge('a', { class: 'dugme ana', href: git, 'aria-label': `${g.ad} oyna` }, 'Oyna'),
          oge('a', { class: 'dugme', href: `oyunlar/${o.id}/${g.id}.sb3`, download: g.dosya, 'aria-label': `${g.ad} indir` }, 'İndir')));
    })),
  ];
}

fetch('liste.json', { cache: 'no-cache' })
  .then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
  .then((liste) => {
    const goster = () => {
      const i = liste.findIndex((o) => o.id === location.hash.slice(1));
      icerik.replaceChildren(...(i < 0 ? anaSayfa(liste) : ogrenciSayfasi(liste[i], i)));
      scrollTo(0, 0);
    };
    addEventListener('hashchange', goster);
    goster();
  })
  .catch(() => icerik.replaceChildren(oge('p', { class: 'bilgi' }, 'Oyun listesi açılamadı. Sayfayı yenileyip tekrar dene.')));
