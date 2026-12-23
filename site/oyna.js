const $ = (id) => document.getElementById(id);
const TUSLAR = {
  'up arrow': ['ArrowUp', '↑', 'Yukarı'], 'down arrow': ['ArrowDown', '↓', 'Aşağı'],
  'left arrow': ['ArrowLeft', '←', 'Sol'], 'right arrow': ['ArrowRight', '→', 'Sağ'],
  space: [' ', 'Boşluk', 'Boşluk'], enter: ['Enter', 'Enter', 'Enter'], any: [' ', 'Boşluk', 'Boşluk'],
};

function hata(mesaj) {
  $('durum').textContent = mesaj;
  $('perde').disabled = true;
}

function tusEkle(vm, tuslar) {
  const eklenen = new Set();
  for (const t of tuslar) {
    const [key, yazi, ad] = TUSLAR[t] || [t, t.toLocaleUpperCase('tr'), t];
    if (eklenen.has(key)) continue;
    eklenen.add(key);
    const b = document.createElement('button');
    b.className = 'tus';
    b.textContent = yazi;
    b.setAttribute('aria-label', `${ad} tuşu`);
    if (key.startsWith('Arrow')) b.dataset.yon = key;
    const gonder = (isDown) => vm.postIOData('keyboard', { key, isDown });
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.setPointerCapture(e.pointerId); gonder(true); });
    for (const olay of ['pointerup', 'pointercancel']) b.addEventListener(olay, () => gonder(false));
    b.addEventListener('contextmenu', (e) => e.preventDefault());
    $('tuslar').append(b);
  }
}

async function ac() {
  const [oid, gid] = (new URLSearchParams(location.search).get('oyun') || '').split('/');
  const liste = await (await fetch('liste.json', { cache: 'no-cache' })).json();
  const ogr = liste.find((o) => o.id === oid);
  const oyun = ogr && ogr.oyunlar.find((g) => g.id === gid);
  if (!oyun) return hata('Bu oyun bulunamadı.');

  document.title = `${oyun.ad} | ${ogr.ad}`;
  $('ad').textContent = oyun.ad;
  $('geri').textContent = `${ogr.ad} oyunları`;
  $('geri').href = `./#${ogr.id}`;
  const yol = `oyunlar/${ogr.id}/${oyun.id}.sb3`;
  Object.assign($('indir'), { href: yol, download: oyun.dosya, hidden: false });

  const s = new Scaffolding.Scaffolding();
  s.setup();
  s.appendTo($('oyun'));
  const cevap = await fetch(yol, { cache: 'no-cache' });
  if (!cevap.ok) throw new Error(cevap.status);
  await s.loadProject(await cevap.arrayBuffer());
  window.oynatici = s;

  const baslat = () => { $('perde').hidden = true; s.greenFlag(); };
  $('perde').onclick = baslat;
  $('baslat').onclick = (e) => { e.currentTarget.blur(); baslat(); };
  $('dur').onclick = (e) => { e.currentTarget.blur(); s.stopAll(); };
  for (const id of ['perde', 'baslat', 'dur']) $(id).disabled = false;
  $('durum').textContent = 'Başlamak için dokun';
  tusEkle(s.vm, oyun.tuslar);
  new ResizeObserver(() => s.relayout()).observe($('sahne'));
}

$('tam').onclick = async (e) => {
  e.currentTarget.blur();
  const c = $('cerceve');
  if (document.fullscreenElement) return document.exitFullscreen();
  if (c.classList.contains('tam')) return tamYap(false);
  // iPhone öğe tam ekranını desteklemez; orada sayfayı kaplatırız.
  try { await c.requestFullscreen(); } catch { tamYap(true); }
};
function tamYap(acik) {
  $('cerceve').classList.toggle('tam', acik);
  $('tam').textContent = acik ? 'Küçült' : 'Tam ekran';
}
document.addEventListener('fullscreenchange', () => tamYap(Boolean(document.fullscreenElement)));

ac().catch((h) => { console.error(h); hata('Oyun açılamadı. Dosyayı indirip PictoBlox ile açabilirsin.'); });
