const $ = id => document.getElementById(id);
const localZone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
let selectedZone = localZone;
let selectedPlace = 'Your local time';
const countries = {
  'America/New_York':'United States', 'America/Chicago':'United States', 'America/Denver':'United States', 'America/Los_Angeles':'United States', 'America/Anchorage':'United States', 'Pacific/Honolulu':'United States',
  'America/Toronto':'Canada', 'America/Vancouver':'Canada', 'America/Mexico_City':'Mexico', 'America/Sao_Paulo':'Brazil', 'America/Argentina/Buenos_Aires':'Argentina',
  'Europe/London':'United Kingdom', 'Europe/Paris':'France', 'Europe/Berlin':'Germany', 'Europe/Rome':'Italy', 'Europe/Madrid':'Spain', 'Europe/Amsterdam':'Netherlands', 'Europe/Athens':'Greece', 'Europe/Nicosia':'Cyprus', 'Asia/Nicosia':'Cyprus', 'Europe/Istanbul':'Turkey', 'Europe/Moscow':'Russia', 'Europe/Zurich':'Switzerland', 'Europe/Dublin':'Ireland', 'Europe/Lisbon':'Portugal', 'Europe/Stockholm':'Sweden', 'Europe/Warsaw':'Poland',
  'Asia/Tokyo':'Japan', 'Asia/Shanghai':'China', 'Asia/Hong_Kong':'Hong Kong', 'Asia/Singapore':'Singapore', 'Asia/Kolkata':'India', 'Asia/Dubai':'United Arab Emirates', 'Asia/Seoul':'South Korea', 'Asia/Bangkok':'Thailand', 'Asia/Jakarta':'Indonesia', 'Asia/Jerusalem':'Israel', 'Asia/Karachi':'Pakistan', 'Asia/Manila':'Philippines', 'Asia/Taipei':'Taiwan',
  'Australia/Sydney':'Australia', 'Australia/Melbourne':'Australia', 'Australia/Perth':'Australia', 'Pacific/Auckland':'New Zealand', 'Africa/Cairo':'Egypt', 'Africa/Johannesburg':'South Africa', 'Africa/Lagos':'Nigeria', 'Africa/Nairobi':'Kenya'
};
const fallback = Object.keys(countries);
const zones = [...new Set([localZone, 'UTC', ...(Intl.supportedValuesOf ? Intl.supportedValuesOf('timeZone') : fallback)])];
const entries = zones.map(zone => {
  const parts = zone.split('/');
  const city = parts[parts.length - 1].replaceAll('_', ' ');
  return { zone, city, country: countries[zone] || '', region: parts.slice(0, -1).join(' / ').replaceAll('_', ' ') };
});
const ticks = $('ticks');
for (let i = 0; i < 60; i++) {
  const tick = document.createElement('span');
  tick.className = 'tick' + (i % 5 === 0 ? ' major' : '');
  tick.style.transform = `rotate(${i * 6}deg)`;
  ticks.appendChild(tick);
}
function updateClock() {
  const now = new Date();
  const parts = new Intl.DateTimeFormat('en-GB', {timeZone:selectedZone, hour:'2-digit', minute:'2-digit', second:'2-digit', hourCycle:'h23'}).formatToParts(now);
  const value = type => Number(parts.find(part => part.type === type).value);
  const h = value('hour'), m = value('minute'), s = value('second');
  $('hour').style.transform = `rotate(${(h % 12) * 30 + m / 2}deg)`;
  $('minute').style.transform = `rotate(${m * 6 + s / 10}deg)`;
  $('second').style.transform = `rotate(${s * 6}deg)`;
  $('digital').textContent = new Intl.DateTimeFormat(undefined, {timeZone:selectedZone, hour:'numeric', minute:'2-digit'}).format(now);
  $('date').textContent = new Intl.DateTimeFormat(undefined, {timeZone:selectedZone, weekday:'long', month:'long', day:'numeric', year:'numeric'}).format(now);
  const offset = new Intl.DateTimeFormat('en', {timeZone:selectedZone, timeZoneName:'shortOffset'}).formatToParts(now).find(part => part.type === 'timeZoneName').value;
  $('offset').textContent = offset.replace('GMT', 'UTC');
  $('place').textContent = selectedPlace;
  $('zone-name').textContent = selectedZone.replaceAll('_', ' ');
  document.querySelector('.clock').setAttribute('aria-label', `Analog clock, ${$('digital').textContent} in ${selectedPlace}`);
}
const input = $('search'), options = $('options');
let matches = [], active = -1;
function closeOptions() { options.hidden = true; input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant'); active = -1; }
function renderOptions() {
  const query = input.value.trim().toLowerCase();
  matches = entries.filter(entry => `${entry.city} ${entry.country} ${entry.zone} ${entry.region}`.toLowerCase().includes(query)).slice(0, 30);
  options.replaceChildren(); active = -1;
  if (!matches.length) {
    const empty = document.createElement('li'); empty.textContent = 'No locations found'; empty.setAttribute('role', 'presentation'); options.appendChild(empty);
  }
  matches.forEach((entry, index) => {
    const item = document.createElement('li'); item.id = `option-${index}`; item.setAttribute('role', 'option'); item.setAttribute('aria-selected', 'false');
    const title = document.createElement('span'); title.textContent = entry.country ? `${entry.city}, ${entry.country}` : entry.city;
    const detail = document.createElement('small'); detail.textContent = entry.zone.replaceAll('_', ' ');
    item.append(title, detail); item.addEventListener('mousedown', event => event.preventDefault()); item.addEventListener('click', () => select(index)); options.appendChild(item);
  });
  options.hidden = false; input.setAttribute('aria-expanded', 'true');
}
function select(index) {
  const entry = matches[index]; if (!entry) return;
  selectedZone = entry.zone; selectedPlace = entry.country ? `${entry.city}, ${entry.country}` : entry.city;
  input.value = ''; closeOptions(); updateClock();
}
input.addEventListener('input', renderOptions);
input.addEventListener('focus', renderOptions);
input.addEventListener('keydown', event => {
  if (event.key === 'Escape') { closeOptions(); return; }
  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault(); if (options.hidden) renderOptions(); if (!matches.length) return;
    active = event.key === 'ArrowDown' ? (active + 1) % matches.length : (active <= 0 ? matches.length - 1 : active - 1);
    [...options.children].forEach((item, index) => item.setAttribute('aria-selected', String(index === active)));
    input.setAttribute('aria-activedescendant', `option-${active}`); options.children[active].scrollIntoView({block:'nearest'});
  } else if (event.key === 'Enter' && !options.hidden && active >= 0) { event.preventDefault(); select(active); }
});
$('clear').addEventListener('click', () => { input.value = ''; input.focus(); renderOptions(); });
document.addEventListener('click', event => { if (!event.target.closest('.search-area')) closeOptions(); });
updateClock(); setInterval(updateClock, 1000);
