const GITHUB = 'https://github.com/sdr-enthusiasts/plane-alert-db';
const CMPG = { Mil: 'Military', Civ: 'Civil', Gov: 'Government', Pol: 'Police' };

// Minimal CSV parser: commas, quoted fields, "" escapes.
function parseCSV(text) {
  const out = [];
  let row = [], field = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') { row.push(field); field = ''; }
    else if (c === '\n') { row.push(field); out.push(row); row = []; field = ''; }
    else if (c !== '\r') field += c;
  }
  if (field || row.length) { row.push(field); out.push(row); }
  return out;
}

const fmt = n => n.toLocaleString('en-US');

// Distinct values of a column, most common first, as [value, count].
function countBy(rows, col) {
  const counts = new Map();
  for (const r of rows) if (r[col]) counts.set(r[col], (counts.get(r[col]) || 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1]);
}

// One bar split into Military/Civil/Government/Police, with a legend under it.
function splitBar(planes) {
  const box = document.getElementById('cmpg');
  const bar = document.createElement('div');
  bar.className = 'bar';
  const legend = document.createElement('p');
  legend.className = 'legend';
  countBy(planes, 5).forEach(([k, n], i) => {
    const seg = document.createElement('span');
    seg.className = `s${i}`;
    seg.style.flexGrow = n;
    seg.title = `${CMPG[k] || k}: ${fmt(n)}`;
    bar.append(seg);
    const item = document.createElement('span');
    item.innerHTML = `<i class="s${i}"></i>`;
    item.append(`${CMPG[k] || k} ${fmt(n)}`);
    legend.append(item);
  });
  box.append(bar, legend);
}

async function load() {
  try {
    const v = await (await fetch('data/version.json')).json();
    const dataCommit = document.getElementById('data-commit');
    dataCommit.textContent = v.sha.slice(0, 7);
    dataCommit.href = `${GITHUB}/commit/${v.sha}`;

    const r = await fetch('data/plane-alert-db.csv');
    if (!r.ok) throw new Error(`plane-alert-db.csv: ${r.status}`);
    const planes = parseCSV(await r.text()).slice(1).filter(row => row[0]);

    document.getElementById('n-hero').textContent = fmt(planes.length);
    document.getElementById('n-aircraft').textContent = fmt(planes.length);
    document.getElementById('n-categories').textContent = countBy(planes, 9).length;
    document.getElementById('n-operators').textContent = fmt(countBy(planes, 2).length);
    splitBar(planes);
  } catch (e) {
    // The page still works without numbers; the hero keeps its "over 17,000".
    document.getElementById('numbers').hidden = true;
    console.error(e);
  }
}

// A different real alert on every visit: [file, width, height, what it shows].
const ALERTS = [
  ['c40', 695, 916, 'a USAF C-40 (Boeing 737) first seen over Virginia'],
  ['f16', 684, 947, 'a Top Aces F-16 aggressor first seen over Arizona'],
  ['q4', 710, 978, 'a US Navy MQ-4C Triton drone first seen over Maryland'],
  ['b1', 701, 932, 'a USAF B-1B bomber first seen over Maryland'],
  ['f15', 672, 959, 'a USAF F-15E first seen over England'],
  ['typhoon', 682, 971, 'an RAF Typhoon first seen over Lincolnshire'],
  ['rc135', 695, 980, 'an RAF RC-135 first seen over Lincolnshire'],
  ['e3', 684, 847, 'a NATO E-3A Sentry seen near Alborea, Spain'],
  ['pl737', 681, 802, 'a Polish Air Force government Boeing 737 seen near Villasur de Herreros, Spain'],
];
const [file, width, height, what] = ALERTS[Math.floor(Math.random() * ALERTS.length)];
const alertImg = document.getElementById('alert');
alertImg.src = `img/alert-${file}.webp`;
alertImg.width = width;
alertImg.height = height;
alertImg.alt = `A Plane-Alert post on Discord: ${what}`;

load();
