// synthetic fixture — no sample data available from Action Planner
// Sample data for standalone/preview mode. In production, data comes from bridge.toolResult.
const SAMPLE_DATA = [
  { name: 'Dacia Cluj-Napoca Autoworld', address: 'Calea Turzii 247, Cluj-Napoca 400495', phone: '+40 264 123 456' },
  { name: 'Dacia Service Someseni', address: 'Strada Traian Vuia 208, Cluj-Napoca 400397', phone: '+40 264 987 654' },
];

// Brand palette from the action payload — darkened for card backgrounds via getThemedCardBg.
const PALETTE = ['#646b52', '#3860be'];
function getThemedCardBg(palette) {
  if (!palette || !palette[0]) return null;
  let hex = palette[0].replace('#', '');
  if (hex.length === 3) hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2];
  if (hex.length !== 6) return null;
  let [r, g, b] = [parseInt(hex.slice(0, 2), 16), parseInt(hex.slice(2, 4), 16), parseInt(hex.slice(4, 6), 16)];
  if (isNaN(r) || isNaN(g) || isNaN(b)) return null;
  const lum = (c) => { const s = c / 255; return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4); };
  const relLum = (r, g, b) => 0.2126 * lum(r) + 0.7152 * lum(g) + 0.0722 * lum(b);
  if (relLum(r, g, b) <= 0.12) return { bg: `#${hex}`, fg: '#ffffff' };
  let lo = 0, hi = 1;
  for (let i = 0; i < 20; i++) { const m = (lo + hi) / 2; if (relLum(Math.round(r * m), Math.round(g * m), Math.round(b * m)) > 0.12) hi = m; else lo = m; }
  const dr = Math.round(r * lo), dg = Math.round(g * lo), db = Math.round(b * lo);
  return { bg: `#${dr.toString(16).padStart(2, '0')}${dg.toString(16).padStart(2, '0')}${db.toString(16).padStart(2, '0')}`, fg: '#ffffff' };
}
const theme = getThemedCardBg(PALETTE);
const ACCENT = PALETTE[0] || '#646b52';

function pinIcon(color) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('width', '18');
  svg.setAttribute('height', '18');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', color);
  svg.setAttribute('stroke-width', '2');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  p.setAttribute('d', 'M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z');
  const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
  c.setAttribute('cx', '12'); c.setAttribute('cy', '10'); c.setAttribute('r', '3');
  svg.appendChild(p); svg.appendChild(c);
  return svg;
}

function renderResults(block, dealers, bridge) {
  const row = document.createElement('div');
  row.className = 'find-dealer-results';
  dealers.slice(0, 2).forEach((d) => {
    const card = document.createElement('div');
    card.className = 'find-dealer-card';
    card.style.cssText = `background:${theme?.bg ?? '#1a3a5c'};color:${theme?.fg ?? '#fff'}`;

    const pin = document.createElement('div');
    pin.className = 'find-dealer-pin';
    pin.appendChild(pinIcon(theme?.fg ?? '#fff'));
    card.appendChild(pin);

    const name = document.createElement('h3');
    name.className = 'find-dealer-name';
    name.textContent = d.name || 'Dacia Dealer';
    card.appendChild(name);

    const addr = document.createElement('p');
    addr.className = 'find-dealer-address';
    addr.textContent = d.address || '';
    card.appendChild(addr);

    if (d.phone) {
      const phone = document.createElement('p');
      phone.className = 'find-dealer-phone';
      phone.textContent = d.phone;
      card.appendChild(phone);
    }

    const btn = document.createElement('button');
    btn.className = 'find-dealer-contact';
    btn.textContent = 'Get details';
    if (bridge) {
      btn.addEventListener('click', () => bridge.sendMessage(`Give me directions and opening hours for ${d.name}`));
    }
    card.appendChild(btn);

    row.appendChild(card);
  });
  block.appendChild(row);
}

function renderSearch(block, bridge) {
  const card = document.createElement('div');
  card.className = 'find-dealer-search';
  card.style.cssText = `background:${theme?.bg ?? '#1a3a5c'};color:${theme?.fg ?? '#fff'}`;

  const pin = document.createElement('div');
  pin.className = 'find-dealer-search-pin';
  pin.appendChild(pinIcon(theme?.fg ?? '#fff'));
  card.appendChild(pin);

  const heading = document.createElement('h3');
  heading.className = 'find-dealer-heading';
  heading.textContent = 'Find a dealer near you';
  card.appendChild(heading);

  const input = document.createElement('input');
  input.className = 'find-dealer-input';
  input.type = 'text';
  input.placeholder = 'Enter city or postal code…';
  card.appendChild(input);

  const btn = document.createElement('button');
  btn.className = 'find-dealer-btn';
  btn.textContent = 'Find Dealer';
  btn.style.background = ACCENT;
  const submit = () => {
    const v = input.value.trim();
    if (bridge) bridge.sendMessage(`Find Dacia dealers near ${v || 'my location'}`);
  };
  btn.addEventListener('click', submit);
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') submit(); });
  card.appendChild(btn);

  block.appendChild(card);
}

export default async function decorate(block, bridge) {
  let dealers = [];

  if (bridge) {
    bridge.applyHostStyles();
    const isPreview = bridge.hostContext?.preview === true;
    if (isPreview) {
      dealers = SAMPLE_DATA;
    } else {
      const _result = await bridge.toolResult;
      const structuredContent = _result?.structuredContent || {};
      // structuredContent.dealers — bare array outputSchema; key derived from actionName "find_dealer"
      dealers = structuredContent?.dealers || [];
    }
  } else {
    dealers = SAMPLE_DATA;
  }

  block.textContent = '';
  if (dealers && dealers.length) {
    renderResults(block, dealers, bridge);
  } else {
    renderSearch(block, bridge);
  }

  if (bridge) {
    bridge.reportSize(block.offsetWidth, block.offsetHeight);
    let resizeTimer;
    const ro = new ResizeObserver(() => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => bridge.reportSize(block.offsetWidth, block.offsetHeight), 150);
    });
    ro.observe(block);
  }
}
