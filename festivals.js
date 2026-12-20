// ═══════════════════════════════════════════
// PATEL STORES — Festival looks for the shop
// The right look switches on by itself for each date below and the normal look
// returns afterwards. Admin → Settings can turn looks off or choose one by hand.
// All pictures are drawn here in code, so they load instantly on slow phones.
// ═══════════════════════════════════════════
const FEST = (() => {
    // ── Dates ──
    // These move every year. Source: drikpanchang.com (New Delhi). Add later years here.
    const MOVING = {
        holi:     { 2027: '03-22', 2028: '03-11', 2029: '03-01', 2030: '03-20' },
        raksha:   { 2027: '08-17', 2028: '08-05', 2029: '08-23', 2030: '08-13' },
        ganesh:   { 2027: '09-04', 2028: '08-23', 2029: '09-11', 2030: '09-01' },
        navratri: { 2027: '09-30', 2028: '09-19', 2029: '10-08', 2030: '09-28' },
        dussehra: { 2027: '10-09', 2028: '09-27', 2029: '10-16', 2030: '10-06' },
        diwali:   { 2027: '10-29', 2028: '10-17', 2029: '11-05', 2030: '10-26' }
    };
    const day = (y, md) => new Date(`${y}-${md}T00:00:00Z`);
    const plus = (d, n) => new Date(d.getTime() + n * 864e5);
    const iso = d => d.toISOString().slice(0, 10);
    const todayStr = () => new Intl.DateTimeFormat('en-CA', { timeZone: STORE_TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());

    function easter(y) {
        const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4,
            g = Math.floor((8 * b + 13) / 25), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4,
            l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), n = h + l - 7 * m + 114;
        return new Date(Date.UTC(y, Math.floor(n / 31) - 1, n % 31 + 1));
    }
    function umuganura(y) { // first Friday of August
        const d = day(y, '08-01');
        return plus(d, (5 - d.getUTCDay() + 7) % 7);
    }

    /** Every festival of a year as [id, first day, last day]. Where two overlap, the earlier line wins. */
    function yearList(y) {
        const on = (id, d, before, after) => d && [id, iso(plus(d, -before)), iso(plus(d, after))];
        const mv = id => MOVING[id][y] && day(y, MOVING[id][y]);
        return [
            ['kwibuka', `${y}-04-07`, `${y}-04-13`], // week of mourning: no celebration, whatever else is on
            on('gandhi', day(y, '10-02'), 0, 0),
            on('indiaday', day(y, '08-15'), 1, 0),
            on('republic', day(y, '01-26'), 2, 0),
            on('heroes', day(y, '02-01'), 2, 0),
            on('labour', day(y, '05-01'), 1, 0),
            on('rwandaday', day(y, '07-01'), 3, 0),
            on('liberation', day(y, '07-04'), 2, 1),
            on('umuganura', umuganura(y), 4, 0),
            on('sankranti', day(y, '01-14'), 3, 1),
            on('holi', mv('holi'), 5, 1),
            on('easter', easter(y), 4, 1),
            on('raksha', mv('raksha'), 4, 0),
            on('ganesh', mv('ganesh'), 3, 1),
            mv('navratri') && ['navratri', iso(plus(mv('navratri'), -2)), iso(mv('dussehra'))],
            on('diwali', mv('diwali'), 14, 2),
            ['christmas', `${y}-12-01`, `${y}-12-26`],
            ['newyear', `${y}-12-27`, `${y + 1}-01-02`]
        ].filter(Boolean);
    }

    // ── Drawing helpers (a 700 × 380 picture; ground starts near y = 320) ──
    const each = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
    const dot = (x, y, r, c, o = 1) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"${o < 1 ? ` opacity="${o}"` : ''}/>`;
    const ground = (c, y = 320) => `<path d="M-1800 ${y + 14}Q-900 ${y - 46} 0 ${y + 6}T900 ${y}T2600 ${y}V1200H-1800Z" fill="${c}"/>`;
    const hills = (a, b, c) => `<path d="M-1800 290Q-1300 180-800 280T0 262Q170 168 330 250T640 220Q900 130 1200 250T2600 240V1200H-1800Z" fill="${a}"/><path d="M-1800 320Q-900 250-100 312Q130 226 350 296T800 270T2600 300V1200H-1800Z" fill="${b}"/>${c ? ground(c, 335) : ''}`;
    const at = (x, y, s, body, r = 0) => `<g transform="translate(${x} ${y}) scale(${s}) rotate(${r})">${body}</g>`;

    const star = (x, y, r, c) => `<path transform="translate(${x} ${y})" fill="${c}" d="M${each(10, i => { const a = Math.PI * (i / 5 - .5), q = i % 2 ? r * .42 : r; return `${(q * Math.cos(a)).toFixed(1)} ${(q * Math.sin(a)).toFixed(1)} `; })}Z"/>`;
    const petals = (n, r, len, w, c) => each(n, i => `<ellipse cy="${-r}" rx="${w}" ry="${len}" fill="${c}" transform="rotate(${i * 360 / n})"/>`);
    const rangoli = (x, y, r, c) => at(x, y, r / 100, petals(24, 88, 13, 8, c[0]) + dot(0, 0, 84, c[1]) + petals(16, 64, 18, 11, c[2]) + dot(0, 0, 58, c[3]) + petals(12, 38, 18, 9, c[0]) + dot(0, 0, 32, c[1]) + petals(8, 17, 14, 7, c[4]) + dot(0, 0, 8, c[0]) + each(16, i => `<g transform="rotate(${i * 22.5 + 11.25})">${dot(0, -75, 3.5, c[4])}</g>`));
    const marigold = (x, y, s, c = '#FF9D1E', d = '#E06A00') => at(x, y, s, petals(12, 11, 7, 5, c) + petals(9, 6, 6, 4.5, d) + dot(0, 0, 4, c));
    const diya = (x, y, s) => at(x, y, s, `<g class="fx-flame">${dot(0, -34, 34, '#FFB938', .22)}<path d="M0-58C15-36 13-20 0-17C-13-20-15-36 0-58" fill="#FF9A1A"/><path d="M0-44C7-32 6-22 0-20C-6-22-7-32 0-44" fill="#FFF0B0"/></g><path d="M-44-16Q0-2 44-16Q38 22 0 22T-44-16" fill="#C4491B"/><ellipse cy="-16" rx="44" ry="8" fill="#8E2F0D"/><path d="M-32 4Q0 17 32 4" stroke="#FFC845" stroke-width="4" stroke-dasharray="1 9" stroke-linecap="round" fill="none"/>`);
    const burst = (x, y, r, c) => `<g transform="translate(${x} ${y})" stroke="${c}" stroke-width="3" stroke-linecap="round">${each(14, i => `<path d="M0 ${-r * .35}V${-r * (i % 2 ? .78 : 1)}" transform="rotate(${i * 360 / 14})"/>`)}</g>`;
    const kite = (x, y, s, a, b, r) => at(x, y, s, `<path d="M0 60Q26 130-14 190T4 420" stroke="${b}" stroke-width="1.6" fill="none" opacity=".7"/><path d="M0-62L48 0L0 60L-48 0Z" fill="${a}"/><path d="M0-62L48 0H0ZM0 60L-48 0H0Z" fill="${b}"/><path d="M-13 78L0 60L13 78Z" fill="${a}"/>`, r);
    const snow = n => each(n, i => dot((i * 617) % 1000 - 40, (i * i * 37) % 307, 2 + i % 3, '#fff', .75));
    const skyStars = n => each(n, i => dot((i * 223) % 1900 - 1000, (i * 61) % 200, 1.2 + i % 2, '#fff', .7));

    const fir = (x, y, s, c, d) => at(x, y, s, `<rect x="-9" y="-12" width="18" height="18" fill="#6B3F22"/>${[[0, 78, 84], [-52, 64, 76], [-100, 48, 66]].map(([b, w, h], i) => `<path d="M0 ${b - h - 10}L${w} ${b - 10}Q${w / 2} ${b + 4} 0 ${b - 4}T${-w} ${b - 10}Z" fill="${i % 2 ? d : c}"/>`).join('')}`);
    const gift = (x, y, w, h, c, r) => `<g transform="translate(${x} ${y})"><rect width="${w}" height="${h}" y="${-h}" rx="4" fill="${c}"/><rect x="${w / 2 - 6}" y="${-h}" width="12" height="${h}" fill="${r}"/><rect x="-4" y="${-h - 4}" width="${w + 8}" height="15" rx="4" fill="${c}"/><rect x="${w / 2 - 6}" y="${-h - 4}" width="12" height="15" fill="${r}"/><path d="M${w / 2} ${-h - 4}c-30-30-36 2 0 0c36 2 30-30 0 0" fill="none" stroke="${r}" stroke-width="6"/></g>`;
    const egg = (x, y, s, c, d, r) => at(x, y, s, `<path d="M0-66C34-66 48-18 48 10C48 44 26 60 0 60S-48 44-48 10C-48-18-34-66 0-66" fill="${c}"/><path d="M-46-4l15-13 15 13 16-13 16 13 15-13 15 13" stroke="${d}" stroke-width="8" fill="none" stroke-linejoin="round"/>${each(5, i => dot(-32 + i * 16, 22, 5, d))}`, r);
    const heap = (x, y, s, c) => at(x, y, s, `<path d="M-50-18Q-14-70 0-72T50-18Z" fill="${c}"/><path d="M-60-20H60Q52 26 0 26T-60-20" fill="#B9772E"/><rect x="-63" y="-25" width="126" height="9" rx="4" fill="#D99A48"/>`);
    const cloud = (x, y, s, c) => at(x, y, s, `<g fill="${c}">${[[0, 0, 56], [-50, 14, 38], [48, 20, 42], [-18, -42, 36], [34, -34, 32], [-74, -22, 14], [84, -18, 12], [10, -88, 10], [-52, -62, 8], [70, -64, 9], [-96, 30, 8]].map(([a, b, r]) => `<circle cx="${a}" cy="${b}" r="${r}"/>`).join('')}</g>`);
    const modak = (x, y, s) => at(x, y, s, `<path d="M0-52C5-30 40-24 40 2Q40 24 0 24T-40 2C-40-24-5-30 0-52" fill="#FFF1D2"/><path d="M0-50V24M-3-32Q-24-14-21 21M3-32Q24-14 21 21" stroke="#E0BD86" stroke-width="3" fill="none"/>`);
    const sorghum = (x, y, s, r) => at(x, y, s, `<path d="M0 0Q8-110 0-190" stroke="#6E8F2E" stroke-width="7" fill="none"/><path d="M3-60Q52-92 74-58Q36-74 3-46M2-100Q-46-134-68-98Q-32-112 2-86" fill="#7FA238"/>${each(22, i => dot((i % 4 - 1.5) * (13 - Math.abs(i - 11) * .55), -184 - i * 3.6, 7, i % 3 ? '#C4532A' : '#E3803F'))}`, r);
    const basket = (x, y, s) => at(x, y, s, `<path d="M-74-92L-58 0Q0 18 58 0L74-92Q0-72-74-92" fill="#F4E4C1"/><path d="M-69-62l14-18 14 22 14-20 14 22 13-20 14 20 14-22 14 22 14-20 13 16M-63-28l13-18 13 20 12-18 13 20 12-20 13 20 12-20 13 18 12-18 13 16" stroke="#3A1D12" stroke-width="7" fill="none" stroke-linejoin="round"/><path d="M-80-92L-6-206H6L80-92Q0-70-80-92" fill="#E9D2A0"/><path d="M-52-120l15-14 15 16 15-16 14 16 15-16 15 16 15-14M-30-158l10-10 10 12 10-12 10 12 10-12 10 10" stroke="#9E2B18" stroke-width="7" fill="none" stroke-linejoin="round"/><circle cy="-210" r="9" fill="#3A1D12"/>`);
    const lantern = (x, len, s, c) => `<path d="M${x} ${x < 350 ? 8 : 16}V${len}" stroke="#E9C46A" stroke-width="2.5"/>` + at(x, len, s, `<path d="M-20 12Q0-18 20 12Z" fill="#E9C46A"/><path d="M-26 12H26L34 56L20 96H-20L-34 56Z" fill="${c}"/><path d="M0 12V96M-26 12L-12 56L-20 96M26 12L12 56L20 96" stroke="#E9C46A" stroke-width="4" fill="none"/><g class="fx-flame">${dot(0, 58, 13, '#FFF0B0')}</g><rect x="-22" y="94" width="44" height="9" rx="3" fill="#E9C46A"/>`);
    // Imigongo: the Rwandan zigzag pattern
    const imigongo = y => `<rect x="-1800" y="${y}" width="4400" height="900" fill="#1C1512"/>${each(56, i => `<path transform="translate(${-1800 + i * 80} ${y})" d="M0 48L40 8L80 48V62L40 22L0 62Z" fill="#F6EFE2"/><path transform="translate(${-1800 + i * 80} ${y})" d="M18 62L40 40L62 62Z" fill="#A8321C"/>`)}`;
    const sun = (x, y, r, c) => dot(x, y, r, c) + `<g fill="${c}">${each(20, i => `<path transform="translate(${x} ${y}) rotate(${i * 18})" d="M-7 ${-r - 12}L0 ${-r - 44}L7 ${-r - 12}Z"/>`)}</g>`;
    const tea = each(9, i => `<path d="M${-40 + i * 100} 380Q${0 + i * 90} 330 ${70 + i * 72} 305" stroke="#0A6B35" stroke-width="9" stroke-dasharray="14 5" stroke-linecap="round" fill="none"/>`);
    const FIRE = ['#FF5A1F', '#FFC531', '#E3127E', '#FFF3DC', '#6B1B8C'];
    const TRI = ['#FF8A1E', '#FFFFFF', '#158443', '#FFF6E8', '#FF8A1E'];

    const SCENES = {
        christmas: () => snow(60) + ground('#A9CDD3', 290) + fir(40, 320, .9, '#1C6B4E', '#23805C') + fir(650, 322, 1.05, '#1C6B4E', '#23805C') + fir(140, 330, .6, '#2A8F68', '#1F7856') + ground('#DCEDF1', 322)
            + fir(350, 344, 1.75, '#178451', '#1F9A60') + star(350, 34, 26, '#FFC531')
            + `<g class="fx-twinkle">${[[350, 92, 0], [320, 128, 1], [382, 140, 2], [292, 190, 2], [348, 178, 3], [402, 196, 0], [270, 236, 1], [326, 238, 0], [384, 244, 1], [432, 238, 3], [244, 300, 3], [300, 296, 2], [356, 302, 1], [412, 298, 0], [460, 298, 2]].map(([x, y, c]) => dot(x, y, 8.5, ['#E8352B', '#FFC531', '#FFFFFF', '#63C7F2'][c])).join('')}</g>`
            + gift(206, 350, 74, 52, '#D7263D', '#FFE08A') + gift(436, 352, 88, 66, '#FFB71B', '#C21E32') + gift(292, 362, 58, 36, '#2B86C5', '#fff'),
        diwali: () => skyStars(40) + burst(90, 110, 56, '#FFD45E') + burst(610, 100, 66, '#FF7AB8') + burst(520, 40, 34, '#7FE3FF')
            + rangoli(350, 318, 232, ['#FF7A1A', '#7A1B86', '#FFC531', '#D61C73', '#FFF3DC']) + ground('#22082F', 326)
            + diya(350, 338, 1.6) + diya(210, 346, 1.05) + diya(490, 346, 1.05) + diya(90, 350, .8) + diya(610, 350, .8) + each(9, i => diya(-60 - i * 110, 352, .6)) + each(9, i => diya(740 + i * 110, 352, .6)),
        newyear: () => skyStars(50) + burst(130, 120, 74, '#FFC531') + burst(350, 84, 92, '#FF6B8A') + burst(580, 126, 78, '#6FE0FF') + burst(240, 40, 40, '#fff') + burst(480, 36, 36, '#FFE08A') + hills('#16305E', '#0F2349')
            + `<clipPath id="fx-dome"><path d="M232 304A118 100 0 0 1 468 304Z"/></clipPath><g clip-path="url(#fx-dome)"><rect x="220" y="190" width="260" height="130" fill="#243F78"/>${each(9, i => `<path d="M${180 + i * 34} 320Q${240 + i * 34} 250 ${250 + i * 34} 190" stroke="${['#FFC531', '#FF6B8A', '#6FE0FF'][i % 3]}" stroke-width="9" fill="none"/>`)}</g>` + ground('#0A1735', 312)
            + `<g class="fx-twinkle">${each(46, i => dot((i * 181) % 1800 - 900, 322 + (i * 37) % 48, 2.6, '#FFD97A'))}</g>`,
        sankranti: () => sun(560, 78, 40, '#FFD04A') + kite(130, 120, 1, '#E8352B', '#FFC531', -14) + kite(330, 96, 1.3, '#FFC531', '#E3127E', 12) + kite(520, 190, .9, '#22A45D', '#fff', -8) + kite(236, 216, .6, '#fff', '#FF7A1A', 20) + kite(650, 110, .55, '#E3127E', '#FFC531', 18) + hills('#3E9C50', '#2B8441', '#1D6C33'),
        india: () => rangoli(350, 322, 218, TRI) + kite(86, 110, .75, '#FF8A1E', '#fff', -14) + kite(622, 104, .8, '#1F9A52', '#fff', 14) + ground('#0F6B38', 326) + each(22, i => marigold((i * 171) % 1900 - 900, 346 + (i * 23) % 30, .9)),
        rwanda: () => sun(350, 170, 92, '#FFD21F') + hills('#1F9A55', '#14804A') + tea + imigongo(330),
        heroes: () => dot(350, 190, 118, '#FFB84A', .35) + dot(350, 190, 88, '#FFD21F') + hills('#1C6A5C', '#114F48') + imigongo(330),
        umuganura: () => dot(350, 190, 150, '#FFC24A') + hills('#A8551C', '#8A4016') + sorghum(170, 350, 1.05, -10) + sorghum(225, 350, 1.2, -2) + sorghum(475, 350, 1.2, 4) + sorghum(535, 350, 1.05, 12) + basket(350, 344, 1.25) + imigongo(340),
        holi: () => cloud(120, 160, 1.15, '#FF3D8B') + cloud(300, 100, 1.05, '#FFC400') + cloud(470, 170, 1.2, '#16B5E8') + cloud(620, 90, .95, '#7ED321') + cloud(330, 220, .8, '#9B3DDB') + ground('#FBD9A0', 330) + heap(110, 344, .95, '#E3127E') + heap(240, 352, 1.05, '#FFB400') + heap(380, 346, 1.1, '#0C9BD3') + heap(516, 352, 1.05, '#4DAF1C') + heap(636, 344, .9, '#8A2BD0'),
        easter: () => sun(580, 80, 40, '#FFC93C') + hills('#8FD07A', '#6DBB5A') + egg(190, 282, .95, '#FF8FB4', '#fff', -12) + egg(340, 258, 1.35, '#FFD04A', '#E8552B', 4) + egg(500, 282, 1, '#7C6BE0', '#FFE27A', 12) + ground('#4FA343', 332) + each(26, i => marigold((i * 163) % 1900 - 900, 346 + (i * 29) % 34, .75, i % 2 ? '#fff' : '#FFE27A', i % 2 ? '#FFC93C' : '#FF8FB4')),
        raksha: () => `<path d="M-1600 190Q-800 110-100 200T350 190T800 180T2400 190" stroke="#E33B2E" stroke-width="13" fill="none"/><path d="M-1600 190Q-800 110-100 200T350 190T800 180T2400 190" stroke="#FFC531" stroke-width="4" stroke-dasharray="14 12" fill="none"/>` + [130, 190, 510, 570].map(x => dot(x, x < 350 ? 203 : 180, 13, '#FFC531')).join('') + rangoli(350, 190, 148, ['#FFC531', '#C41E3A', '#FFF3DC', '#FF7A1A', '#FFC531']) + marigold(60, 324, 1.7) + marigold(640, 320, 1.7),
        ganesh: () => rangoli(350, 310, 225, ['#FFC531', '#C8361B', '#FFF3DC', '#FF8A14', '#FFC531']) + ground('#5E1708', 330) + [[290, 322], [350, 322], [410, 322], [320, 278], [380, 278], [350, 234]].map(([x, y]) => modak(x, y, .85)).join('') + `<path d="M210 340H490Q470 372 350 372T210 340" fill="#FFC531"/>` + diya(140, 350, 1) + diya(560, 350, 1),
        navratri: () => rangoli(350, 300, 238, ['#FFC531', '#35105C', '#17A398', '#E3127E', '#FFF3DC']) + ground('#3A0A34', 330)
            + [[-1, 130], [1, 570]].map(([k, x]) => `<g transform="translate(${x} 220)">${[-32, 32].map((r, i) => `<g transform="rotate(${r})"><rect x="-9" y="-112" width="18" height="224" rx="9" fill="${i ? '#FFC531' : '#FF5A1F'}"/>${each(6, j => `<rect x="-9" y="${-92 + j * 34}" width="18" height="12" fill="${i ? '#E3127E' : '#17A398'}"/>`)}</g>`).join('')}</g>`).join('')
            + `<path d="M276 270Q276 214 320 206L314 184H386L380 206Q424 214 424 270Q424 350 350 350T276 270" fill="#B7431A"/><ellipse cx="350" cy="184" rx="38" ry="9" fill="#7A260B"/><g class="fx-twinkle" fill="#FFE27A">${each(21, i => `<circle cx="${296 + (i % 7) * 18}" cy="${242 + Math.floor(i / 7) * 32}" r="5.5"/>`)}</g>` + diya(350, 190, .8),
        gandhi: () => dot(350, 190, 158, '#F7D9A0') + ground('#C9B58C', 330) + `<g stroke="#7A4A22" fill="none" stroke-linecap="round"><circle cx="300" cy="206" r="104" stroke-width="12"/><circle cx="300" cy="206" r="16" stroke-width="10"/>${each(8, i => `<path d="M300 186V104" stroke-width="8" transform="rotate(${i * 45} 300 206)"/>`)}<path d="M210 334H560M300 222L262 334M300 222L338 334M520 334V226" stroke-width="13"/><path d="M304 102L520 222M296 310L520 238" stroke-width="3" stroke="#fff"/></g><ellipse cx="520" cy="228" rx="34" ry="14" fill="#fff"/>`,
        eid: () => skyStars(40) + `<path d="M-1800 10Q-900 60 0 10T700 10T2600 10" stroke="#E9C46A" stroke-width="2.5" fill="none"/>` + `<path d="M392 60A118 118 0 1 0 452 250A96 96 0 1 1 392 60" fill="#FFD97A"/>` + star(440, 140, 24, '#FFD97A') + lantern(110, 90, 1.15, '#1FA08F') + lantern(200, 30, .85, '#E06B4C') + lantern(560, 50, 1, '#E06B4C') + lantern(640, 130, 1.1, '#1FA08F') + hills('#0F5566', '#0A4150')
    };

    // ── Strip that hangs under the header ──
    const uri = (w, h, body) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`)}")`;
    const STRIPS = {
        lights: () => uri(160, 40, `<path d="M0 3Q80 34 160 3" stroke="#0A2A20" stroke-width="3" fill="none"/>${[[14, 9, '#FFC531'], [47, 17, '#E8352B'], [80, 20, '#63C7F2'], [113, 17, '#FFFFFF'], [146, 9, '#52C26A']].map(([x, y, c]) => `<rect x="${x - 3}" y="${y - 3}" width="6" height="6" fill="#0A2A20"/><ellipse cx="${x}" cy="${y + 9}" rx="6" ry="8.5" fill="${c}"/>`).join('')}`),
        flowers: () => uri(168, 40, `${each(8, i => { const x = 10.5 + i * 21; return marigold(x, 5 + 15 * Math.sin(Math.PI * x / 168), .62, i % 2 ? '#FFC531' : '#FF8A14', i % 2 ? '#EFA100' : '#D85A00'); })}<path d="M0 8q-9 14 0 28q9-14 0-28M168 8q-9 14 0 28q9-14 0-28" fill="#2F8F3B"/>`),
        flags: c => uri(c.length * 34, 40, `<path d="M0 2H${c.length * 34}" stroke="#fff" stroke-width="3"/>${c.map((k, i) => `<path d="M${i * 34 + 3} 2H${i * 34 + 31}L${i * 34 + 17} 32Z" fill="${k}"/>`).join('')}`),
        imigongo: () => uri(48, 40, `<rect width="48" height="26" fill="#1C1512"/><path d="M0 22L24 2L48 22V26H42L24 11L6 26H0Z" fill="#F6EFE2"/><path d="M14 26L24 17L34 26Z" fill="#A8321C"/>`)
    };

    // ── The looks. head/head2 = header colours, bg/ink = banner, page = page background ──
    const C = { sweets: 'sweets-chocolate-candy', pooja: 'pooja-prayer-spiritual-fastival-decoration-items', rangoli: 'rangoli-holi-fastivals-colours', spices: 'indian-spices', flour: 'indian-flour-atta-whole-wheat-baking-cake-flour-maize-casava-etc', nuts: 'indian-dry-fruits-nuts-and-seeds', dairy: 'dairy', snacks: 'snacks', juices: 'juices', bakery: 'bakery', rice: 'indian-lentils-and-rice', drinks: 'beverages', tea: 'tea-coffee-drinking-chocolate-cocoa-powder-creams', meat: 'meat', fruit: 'fruits-veg', grains: 'grains', beans: 'indian-beans-and-pulse-protin-beans' };
    const RW = [C.tea, C.fruit, C.beans, C.drinks], INDIA = [C.spices, C.rice, C.flour, C.snacks];
    const LOOKS = {
        christmas: { name: 'Christmas', title: 'Merry Christmas from Patel Stores', text: 'Chocolates, bakes, juice and everything for Christmas lunch.', btn: 'Shop sweets and chocolate', cats: [C.sweets, C.juices, C.bakery, C.meat], row: 'For your Christmas table', scene: 'christmas', strip: 'lights', head: '#8E1520', head2: '#6E0E18', bg: '#0E4A3A', ink: '#fff', page: '#EAF0EC' },
        newyear: { name: 'New Year', title: y => `Happy New Year ${y}`, text: 'Thank you for shopping with us. Snacks, sweets and drinks for the party.', btn: 'Shop snacks', cats: [C.snacks, C.juices, C.sweets, C.drinks], row: 'For the New Year party', scene: 'newyear', strip: 'lights', head: '#12224A', head2: '#1D3265', bg: '#152B5E', ink: '#fff', page: '#E9ECF4' },
        sankranti: { name: 'Uttarayan and Makar Sankranti', title: 'Happy Uttarayan', text: 'Sesame, jaggery, peanuts and everything for the harvest festival.', btn: 'Shop nuts and seeds', cats: [C.nuts, C.sweets, C.rice, C.flour], row: 'For your Uttarayan kitchen', scene: 'sankranti', strip: 'flowers', head: '#0F4C81', head2: '#1A6099', bg: '#1C6FB0', ink: '#fff', page: '#E8F0F5' },
        republic: { name: 'India Republic Day', title: 'Happy Republic Day, India', text: 'Cook a taste of home today, with delivery across Kigali.', btn: 'Shop Indian spices', cats: INDIA, row: 'A taste of India', scene: 'india', strip: ['#FF8A1E', '#FFFFFF', '#1F9A52'], head: '#0B5A34', head2: '#14713F', bg: '#14306B', ink: '#fff', page: '#EDF1EC' },
        heroes: { name: 'Rwanda Heroes’ Day', title: 'Heroes’ Day', text: 'Today we honour the heroes of Rwanda.', btn: 'Shop all products', cats: RW, scene: 'heroes', strip: 'imigongo', head: '#0E3F3A', head2: '#175650', bg: '#1B4F63', ink: '#fff', page: '#E8EEEC' },
        holi: { name: 'Holi', title: 'Happy Holi', text: 'Holi colours, sweets and snacks for everyone.', btn: 'Shop Holi colours', cats: [C.rangoli, C.sweets, C.snacks, C.dairy], row: 'Ready for Holi', scene: 'holi', strip: ['#FF3D8B', '#FFC400', '#16B5E8', '#7ED321', '#9B3DDB'], head: '#6A1B9A', head2: '#82279F', bg: '#FFF1CC', ink: '#151816', page: '#F6EEF5' },
        easter: { name: 'Easter', title: 'Happy Easter', text: 'Chocolate, baking and everything for the family lunch.', btn: 'Shop sweets and chocolate', cats: [C.sweets, C.bakery, C.dairy, C.meat], row: 'For your Easter table', scene: 'easter', strip: ['#FF8FB4', '#FFD04A', '#FFFFFF', '#7C6BE0'], head: '#46378F', head2: '#5848A6', bg: '#CBE8F6', ink: '#151816', page: '#EEF2EA' },
        kwibuka: { name: 'Kwibuka, week of remembrance', quiet: 'Kwibuka. We remember the victims of the 1994 Genocide against the Tutsi.', head: '#2B2F33', head2: '#3A3F44', page: '#E9EAEB' },
        labour: { name: 'Labour Day', title: 'Happy Labour Day', text: 'Thank you to everyone who keeps Kigali working.', btn: 'Shop tea and coffee', cats: RW, scene: 'rwanda', strip: ['#FFD21F', '#1F9A55', '#2AA6DE'], head: '#0B5A34', head2: '#14713F', bg: '#0E6C9E', ink: '#fff', page: '#E8F0EC' },
        rwandaday: { name: 'Rwanda Independence Day', title: 'Happy Independence Day, Rwanda', text: 'Celebrating with our neighbours and customers across Kigali.', btn: 'Shop all products', cats: RW, row: 'For the holiday', scene: 'rwanda', strip: 'imigongo', head: '#0B4F7A', head2: '#14638F', bg: '#0E6C9E', ink: '#fff', page: '#E7EFF2' },
        liberation: { name: 'Rwanda Liberation Day', title: 'Happy Liberation Day', text: 'Proud to have served Kigali since 2004.', btn: 'Shop all products', cats: RW, row: 'For the holiday', scene: 'rwanda', strip: ['#2AA6DE', '#FFD21F', '#1F9A55'], head: '#0B5A34', head2: '#14713F', bg: '#14618A', ink: '#fff', page: '#E8F0EC' },
        umuganura: { name: 'Umuganura', title: 'Umuganura Mwiza', text: 'Celebrating the harvest, with food to share around the table.', btn: 'Shop fruit and vegetables', cats: [C.fruit, C.beans, C.grains, C.flour], row: 'For the harvest table', scene: 'umuganura', strip: 'imigongo', head: '#6B2A12', head2: '#86381A', bg: '#7C2D12', ink: '#fff', page: '#F3EDE4' },
        raksha: { name: 'Raksha Bandhan', title: 'Happy Raksha Bandhan', text: 'Sweets, chocolate and festival items for brothers and sisters.', btn: 'Shop sweets', cats: [C.sweets, C.pooja, C.nuts], row: 'For Raksha Bandhan', scene: 'raksha', strip: 'flowers', head: '#7A1540', head2: '#94204F', bg: '#8A1C4A', ink: '#fff', page: '#F5EBEE' },
        indiaday: { name: 'India Independence Day', title: 'Happy Independence Day, India', text: 'Cook a taste of home today, with delivery across Kigali.', btn: 'Shop Indian spices', cats: INDIA, row: 'A taste of India', scene: 'india', strip: ['#FF8A1E', '#FFFFFF', '#1F9A52'], head: '#0B5A34', head2: '#14713F', bg: '#14306B', ink: '#fff', page: '#EDF1EC' },
        ganesh: { name: 'Ganesh Chaturthi', title: 'Happy Ganesh Chaturthi', text: 'Pooja items, flour, jaggery and ghee for making modak.', btn: 'Shop pooja items', cats: [C.pooja, C.flour, C.sweets, C.dairy], row: 'For Ganesh Chaturthi', scene: 'ganesh', strip: 'flowers', head: '#7C2410', head2: '#97301A', bg: '#8F2B12', ink: '#fff', page: '#F6EEE4' },
        navratri: { name: 'Navratri and Dussehra', title: 'Happy Navratri', late: 'Happy Navratri and Dussehra', text: 'Pooja items, fasting flours and sweets for nine nights.', btn: 'Shop pooja items', cats: [C.pooja, C.flour, C.nuts, C.sweets], row: 'For Navratri', scene: 'navratri', strip: 'flowers', head: '#5E1047', head2: '#77185B', bg: '#741348', ink: '#fff', page: '#F5EBF0' },
        gandhi: { name: 'Gandhi Jayanti', title: 'Gandhi Jayanti', text: 'Remembering Mahatma Gandhi on his birthday.', btn: 'Shop all products', cats: INDIA, scene: 'gandhi', strip: 'flowers', head: '#5A3D20', head2: '#6F4E2C', bg: '#EDE3CC', ink: '#151816', page: '#F1ECE1' },
        diwali: { name: 'Diwali', title: 'Happy Diwali from Patel Stores', text: 'Diyas, rangoli colours, sweets and ghee for the festival of lights.', btn: 'Shop Diwali items', cats: [C.pooja, C.rangoli, C.sweets, C.nuts], row: 'Get your home ready for Diwali', skip: /holi/i, scene: 'diwali', strip: 'flowers', head: '#4A1259', head2: '#601C72', bg: '#3D1153', ink: '#fff', page: '#F5EDF3' },
        eid: { name: 'Eid', byHand: true, title: 'Eid Mubarak', text: 'Rice, spices, nuts and sweets for the Eid table.', btn: 'Shop spices', cats: [C.spices, C.rice, C.nuts, C.sweets], row: 'For your Eid table', scene: 'eid', strip: ['#1FA08F', '#FFD97A', '#E06B4C'], head: '#0B4450', head2: '#125766', bg: '#0C4A5A', ink: '#fff', page: '#E8F0F0' }
    };

    // Try any look on your own screen only: add ?festival=diwali to the website address
    const preview = new URLSearchParams(location.search).get('festival');

    /** What the calendar says for a day: { id, until } or null. */
    function onDay(d) {
        const y = +d.slice(0, 4);
        const hit = [...yearList(y), ...yearList(y - 1)].find(([, a, b]) => d >= a && d <= b);
        return hit ? { id: hit[0], until: hit[2] } : null;
    }
    /** What the shop shows now. Admin setting: 'off', 'diwali|2027-01-05' (by hand until a date) or empty (automatic). */
    function now() {
        if (preview === 'off') return null;
        if (preview && Object.hasOwn(LOOKS, preview)) return { id: preview };
        const set = Store.getFestivalSetting();
        if (set === 'off') return null;
        const [id, until] = set.split('|');
        if (Object.hasOwn(LOOKS, id) && until >= todayStr()) return { id, until, byHand: true };
        return onDay(todayStr());
    }
    /** The next festivals by date, for the admin screen. */
    function next(n) {
        const t = todayStr(), y = +t.slice(0, 4);
        return [...yearList(y), ...yearList(y + 1)].filter(([, , b]) => b >= t).sort((a, b) => a[1] < b[1] ? -1 : 1).slice(0, n);
    }

    const title = (id) => {
        const l = LOOKS[id], t = todayStr();
        if (typeof l.title === 'function') return l.title(t.slice(5, 7) === '12' ? +t.slice(0, 4) + 1 : t.slice(0, 4));
        return l.late && t >= `${t.slice(0, 4)}-${MOVING.dussehra[t.slice(0, 4)]}` ? l.late : l.title;
    };
    const art = id => `<svg class="bn-art" viewBox="0 0 700 380" preserveAspectRatio="xMidYMax meet" aria-hidden="true">${SCENES[LOOKS[id].scene]()}</svg>`;
    const strip = id => { const s = LOOKS[id].strip; return s ? Array.isArray(s) ? STRIPS.flags(s) : STRIPS[s]() : ''; };

    /** Colour the page. Runs on every screen change, so the normal colours come back by themselves. */
    function paint(isShop) {
        const cur = isShop ? now() : null, l = cur && LOOKS[cur.id], css = document.body.style;
        [['--head', 'head'], ['--head-2', 'head2'], ['--page', 'page']].forEach(([v, k]) => l ? css.setProperty(v, l[k]) : css.removeProperty(v));
        document.querySelector('meta[name="theme-color"]')?.setAttribute('content', l ? l.head : '#0F3A2B');
    }

    /** Up to 12 products that suit the festival, taking turns between its categories. */
    function products(id) {
        const lists = LOOKS[id].cats.map(c => Store.getProducts().filter(p => p.category === c && !LOOKS[id].skip?.test(p.name) && _images(p).length && _isAvailable(p)));
        const out = [];
        for (let i = 0; out.length < 12 && lists.some(l => l[i]); i++) lists.forEach(l => { if (l[i] && out.length < 12) out.push(l[i]); });
        return out;
    }

    return { LOOKS, now, next, onDay, title, art, strip, paint, products, yearList };
})();
