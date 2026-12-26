// Netlify her yüklemede bunu çalıştırır: "oyunlar" klasörünü tarar, "yayin" klasörünü hazırlar.
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const KOK = __dirname;
const OYUNLAR = path.join(KOK, 'oyunlar');
const YAYIN = path.join(KOK, 'yayin');

const slug = (s) => s.toLocaleLowerCase('tr')
  .replace(/ı/g, 'i').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'oyun';

const benzersiz = (ad, kullanilan) => {
  let s = ad;
  for (let i = 2; kullanilan.has(s); i++) s = `${ad}-${i}`;
  kullanilan.add(s);
  return s;
};

const baslik = (s) => s.replace(/(\p{Ll})(\p{Lu})/gu, '$1 $2').replace(/[_-]+/g, ' ').replace(/[\s.]+$/, '').trim()
  .split(/\s+/).map((k) => k[0].toLocaleUpperCase('tr') + k.slice(1).toLocaleLowerCase('tr')).join(' ');

// "oyunlarımCansu" gibi klasör adlarından yalnızca "Cansu" kalır.
const ogrenciAdi = (s) => baslik(s.trim().replace(/^oyunlar([ıi]m)?[\s_-]*/iu, '') || s);

const klasorOku = (p) => fs.readdirSync(p, { withFileTypes: true }).filter((e) => !e.name.startsWith('.'));

function zipAc(buf) {
  let son = buf.length - 22;
  while (son >= 0 && buf.readUInt32LE(son) !== 0x06054b50) son--;
  if (son < 0) throw new Error('geçerli bir .sb3 dosyası değil');
  const dosyalar = {};
  let p = buf.readUInt32LE(son + 16);
  for (let i = buf.readUInt16LE(son + 10); i > 0; i--) {
    const yontem = buf.readUInt16LE(p + 10);
    const boyut = buf.readUInt32LE(p + 20);
    const adUz = buf.readUInt16LE(p + 28);
    const yer = buf.readUInt32LE(p + 42);
    dosyalar[buf.toString('utf8', p + 46, p + 46 + adUz)] = () => {
      const bas = yer + 30 + buf.readUInt16LE(yer + 26) + buf.readUInt16LE(yer + 28);
      const veri = buf.subarray(bas, bas + boyut);
      return yontem === 8 ? zlib.inflateRawSync(veri) : veri;
    };
    p += 46 + adUz + buf.readUInt16LE(p + 30) + buf.readUInt16LE(p + 32);
  }
  return dosyalar;
}

// Kapak: sahnenin kaydedildiği andaki görüntüsü.
function kapakCiz(proje, dosyalar) {
  const turler = { svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', bmp: 'image/bmp' };
  const parcalar = proje.targets
    .filter((t) => t.isStage || t.visible)
    .sort((a, b) => (b.isStage - a.isStage) || (a.layerOrder - b.layerOrder))
    .map((t) => {
      const k = t.costumes[t.currentCostume] || t.costumes[0];
      const oku = k && dosyalar[k.md5ext || `${k.assetId}.${k.dataFormat}`];
      const tur = k && turler[k.dataFormat];
      if (!oku || !tur) return '';
      const olcek = (t.isStage ? 1 : t.size / 100) / (k.bitmapResolution || 1);
      let donus = '';
      if (!t.isStage && t.rotationStyle === 'all around') donus = `rotate(${t.direction - 90})`;
      if (!t.isStage && t.rotationStyle === 'left-right' && t.direction < 0) donus = 'scale(-1 1)';
      return `<image transform="translate(${240 + (t.isStage ? 0 : t.x)} ${180 - (t.isStage ? 0 : t.y)}) ${donus} scale(${olcek}) translate(${-k.rotationCenterX} ${-k.rotationCenterY})" href="data:${tur};base64,${oku().toString('base64')}"/>`;
    });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 360" width="480" height="360"><rect width="480" height="360" fill="#fff"/>${parcalar.join('')}</svg>`;
}

function tuslariBul(proje) {
  const tuslar = new Set();
  for (const t of proje.targets)
    for (const b of Object.values(t.blocks))
      if (b.fields && b.fields.KEY_OPTION) tuslar.add(b.fields.KEY_OPTION[0]);
  return [...tuslar];
}

fs.rmSync(YAYIN, { recursive: true, force: true });
fs.cpSync(path.join(KOK, 'site'), YAYIN, { recursive: true });

const ogrenciSluglari = new Set();
const ogrenciler = [];
for (const klasor of klasorOku(OYUNLAR).filter((e) => e.isDirectory())) {
  const ad = ogrenciAdi(klasor.name.normalize('NFC'));
  const id = benzersiz(slug(ad), ogrenciSluglari);
  const hedef = path.join(YAYIN, 'oyunlar', id);
  fs.mkdirSync(hedef, { recursive: true });
  const oyunSluglari = new Set();
  const oyunlar = [];
  // Yalnızca klasörün içindeki .sb3 dosyaları; "yedek" gibi alt klasörler alınmaz.
  for (const e of klasorOku(path.join(OYUNLAR, klasor.name)).filter((d) => d.isFile() && /\.sb3$/i.test(d.name))) {
    const dosya = e.name.normalize('NFC');
    const isim = dosya.replace(/\.sb3$/i, '');
    const buf = fs.readFileSync(path.join(OYUNLAR, klasor.name, e.name));
    const oid = benzersiz(slug(baslik(isim)), oyunSluglari);
    // Aynı adlı ikinci oyun "Balon 2" olur.
    const sira = oid.slice(slug(baslik(isim)).length + 1);
    const oyun = { id: oid, ad: sira ? `${baslik(isim)} ${sira}` : baslik(isim), kapak: 0, tuslar: [] };
    try {
      const icerik = zipAc(buf);
      const proje = JSON.parse(icerik['project.json']().toString('utf8'));
      oyun.tuslar = tuslariBul(proje);
      const cizim = kapakCiz(proje, icerik);
      fs.writeFileSync(path.join(hedef, `${oid}.svg`), cizim);
      oyun.kapak = cizim.length;
    } catch (h) {
      console.warn(`UYARI: ${klasor.name}/${dosya} okunamadı: ${h.message}`);
    }
    fs.writeFileSync(path.join(hedef, `${oid}.sb3`), buf);
    oyunlar.push(oyun);
  }
  oyunlar.sort((a, b) => a.ad.localeCompare(b.ad, 'tr'));
  if (oyunlar.length) ogrenciler.push({ id, ad, oyunlar });
}
ogrenciler.sort((a, b) => a.ad.localeCompare(b.ad, 'tr'));
fs.writeFileSync(path.join(YAYIN, 'liste.json'), JSON.stringify(ogrenciler));
console.log(`${ogrenciler.length} öğrenci, ${ogrenciler.reduce((n, o) => n + o.oyunlar.length, 0)} oyun hazırlandı.`);
