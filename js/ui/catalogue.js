import { COPY } from './copy.js';
import { exchangeLines, orderProblem } from '../core/exchange.js';
import { festiveModule } from '../core/festive.js';
import { lightDemand } from '../core/lights.js';
import { FESTIVE_MODULES, FESTIVE_RESIDENTS, FROST_SPECIALS } from '../config.js';
import { cropIcon, cropName } from './garden.js';
import { node, pressButton, fill } from './svgkit.js';
import { snowflakeIcon } from './snowflake.js';
import { needText, effectsBlock } from './specialview.js';
import { companionRow } from './piecedetails.js';
import { needsLine } from './functiontext.js';
import { turnPage } from './pageturn.js';
import { exchangeCoverArt, snowyCornerArt, streetArt, burstArt } from './catalogueart.js';

// The Exchange as a winter catalogue (Run FL4): a cover, laid-out spreads, index tabs and an order card
const TILE_SEED_PX = 58; // plant on a seed packet
const CARD_SEED_PX = 170; // plant on the order card
const CARD_FLAKE_PX = 110; // snowflake on the gift tag's order card
// Spreads in order; a cover is page 1, every spread after it two pages
export const SPREADS = ['cover', 'headline', 'festive', 'special', 'street', 'back'];
const HEADLINE_SIDE = ['igloo', 'snowfence', 'icerink']; // things that do better in the snow
const FESTIVE_LEFT = [1, 2, 6]; // price tiers on the left page of the festive spread
const FESTIVE_RIGHT = [3, 4]; // and on the right
// Tags over the street picture: where the string hangs from, percent across and down
const STREET_TAGS = [['toystore', 10.8, 27], ['cocoastand', 25.4, 53], ['stringlights', 33.7, 33], ['hearth', 38.2, 58], ['treeplaza', 61.8, 58], ['gingerbreadhouse', 78.3, 45], ['postoffice', 92.3, 32]];
const ONE_COLUMN = '(max-width: 900px)'; // stacked pages do not turn
const button = (className, text, onClick) => pressButton(`plain ${className}`, text, onClick);

// A spread's left page number, as printed
export const pageOf = (spread) => (spread === 0 ? 1 : spread * 2);

// A line's name as the catalogue shows it
export function lineName(line) {
  if (line.kind === 'seed') return fill(COPY.exchangeSeed, { crop: cropName(line.crop) });
  if (line.kind === 'tag') return COPY.exchangeTag;
  return COPY.festiveModuleNames[line.fv] || line.fv;
}

// What a line is, in a sentence or two
export function lineText(line) {
  if (line.kind === 'seed') return (COPY.crops[line.crop] || {}).about || '';
  return fill(COPY.exchangeNotes[line.kind === 'tag' ? 'tag' : line.fv] || '', FESTIVE_MODULES[line.fv] || {});
}

// Footprint and floors of a piece
export function lineSize(line) {
  const own = festiveModule(line.fv);
  return own ? fill(own.h > 1 ? COPY.exchangeSizeFloors : COPY.exchangeSize, { size: own.fp.replace('x', ' x '), floors: own.h }) : '';
}

// What a line needs once placed, one entry per need
export function lineNeeds(line) {
  const own = festiveModule(line.fv);
  if (!own) return [];
  if (own.special) return [...FROST_SPECIALS[line.fv].running, ...FROST_SPECIALS[line.fv].full].map(needText);
  if (own.role === 'housing') return [COPY.exchangeNeedHome];
  const power = (own.power || 0) + (own.ownDemand ? 0 : lightDemand({ family: own.family, fv: line.fv }));
  if (power > 0) return [fill(COPY.exchangeNeedPower, { power })];
  return [needsLine(own.family) || COPY.needsNothing];
}

// A line's state: ready to order, owned, known, or short of snowflakes
export function lineState(line, view) {
  const problem = orderProblem(line, { open: !view.closed, balance: view.test ? Infinity : view.snowflakes || 0, snowMachine: !!view.snowMachine, seeds: view.seeds || [] });
  return ['owned', 'known', 'closed', 'short'].includes(problem) ? problem : 'ready';
}

// Every line's id by the spread that shows it first; anything new lands in its price tier or the back pages
export function spreadLines(lines = exchangeLines()) {
  const spreads = SPREADS.map(() => []);
  for (const line of lines) {
    if (line.kind !== 'piece') spreads[5].push(line.id);
    else if (line.group === 'headline' || HEADLINE_SIDE.includes(line.fv)) spreads[1].push(line.id);
    else if (line.group === 'special') spreads[3].push(line.id);
    else spreads[2].push(line.id);
  }
  return spreads;
}

// The cover drawing with its real page numbers and prices
export function coverArt(lines = exchangeLines()) {
  const price = (id) => lines.find((line) => line.id === id).price;
  return exchangeCoverArt({ pages: { headline: pageOf(1), specials: pageOf(3) }, prices: { machine: price('snowmachine'), least: Math.min(...lines.map((line) => line.price)) } });
}

// view: {snowflakes, snowMachine, seeds, test, closed} or {signedOut} or {error}; order(line) settles to {ok, test, data, error}
// picture(line, large) and portrait(kind) settle to a picture's address or null; owned(line): copies the player has; head(view): lines under the magazine
export function mountExchange(container, view, { order, head = () => [], picture = async () => null, portrait = async () => null, owned = () => 0, still = true }) {
  const lines = exchangeLines();
  const byId = Object.fromEntries(lines.map((line) => [line.id, line]));
  const bought = {};
  const pictures = new Map();
  let spread = 0;
  let card = null;
  let status = null;
  let busy = false;
  let opener = null;
  let open = null; // the spread on show

  const readable = () => !view.signedOut && (!view.error || view.error === 'closed');
  const shown = () => (view.closed || view.error === 'closed' ? { ...view, closed: true } : view);
  const copies = (line) => owned(line) + (bought[line.id] || 0);

  // A picture that fills in when its drawing is ready
  function image(key, className, load) {
    const element = node('img', className);
    element.alt = '';
    if (pictures.has(key)) element.src = pictures.get(key);
    else Promise.resolve().then(load).catch(() => null).then((address) => {
      if (!address) return;
      pictures.set(key, address);
      element.src = address;
    });
    return element;
  }
  function shot(line, large = false) {
    if (line.kind === 'seed') return cropIcon(line.crop, large ? CARD_SEED_PX : TILE_SEED_PX);
    if (line.kind === 'tag') return snowflakeIcon(large ? CARD_FLAKE_PX : 40, 'cat-tag-flake');
    return image(`${line.id}:${large}`, 'cat-shot', () => picture(line, large));
  }

  // The price on a paper tag; greyed with what is missing when the player cannot afford it
  function priceTag(line) {
    const state = lineState(line, shown());
    const tag = node('span', `cat-price is-tier-${line.price}${state === 'short' ? ' is-short' : ''}`);
    tag.setAttribute('aria-label', state === 'short' ? fill(COPY.exchangePriceShort, { price: line.price, more: line.price - (view.snowflakes || 0) }) : fill(COPY.exchangePriceLabel, { price: line.price }));
    tag.append(node('span', 'cat-price-number', String(line.price)), snowflakeIcon(13));
    if (state === 'short') tag.append(node('span', 'cat-price-more', fill(COPY.exchangeMore, { more: line.price - (view.snowflakes || 0) })));
    return tag;
  }
  function sticker(line) {
    const count = copies(line);
    if (line.kind === 'seed' && (view.seeds || []).includes(line.crop)) return node('span', 'cat-sticker', COPY.exchangeKnown);
    const least = line.fv === 'snowmachine' && view.snowMachine ? Math.max(1, count) : count;
    return least > 0 ? node('span', 'cat-sticker', fill(COPY.exchangeOwnedCount, { count: least })) : null;
  }

  // One listing: picture, words and price; anywhere on it opens the order card
  function listing(line, { className = '', note = '', size = false } = {}) {
    const press = button(`cat-item frost-line is-${lineState(line, shown())}${className ? ` ${className}` : ''}`, undefined, () => openCard(line, press));
    press.dataset.line = line.id;
    const frame = node('span', 'cat-frame');
    frame.append(shot(line));
    const words = node('span', 'cat-words');
    words.append(node('strong', 'cat-name', lineName(line)));
    if (size) words.append(node('span', 'cat-size', lineSize(line)));
    if (note) words.append(node('span', 'cat-note', note));
    words.append(priceTag(line));
    press.append(frame, words);
    const mark = sticker(line);
    // On the picture, or after the words where the picture is too small; never over text
    if (mark) (line.kind === 'tag' ? words : frame).append(mark);
    return press;
  }
  function page(className, number, ...inside) {
    const sheet = node('div', `mag-page ${className}`);
    sheet.append(...inside, node('span', 'cat-folio', String(number)));
    return sheet;
  }
  const heading = (text, line = null) => {
    const box = node('header', 'cat-head');
    box.append(node('h4', 'cat-title', text));
    if (line) box.append(node('p', 'cat-line', line));
    return box;
  };

  function headlineSpread(first) {
    const machine = byId.snowmachine;
    const hero = node('div', 'cat-hero');
    hero.append(snowyCornerArt(), image('snowmachine:true', 'cat-hero-shot', () => picture(machine, true)));
    const price = node('span', 'cat-hero-burst');
    price.setAttribute('role', 'img');
    price.setAttribute('aria-label', fill(COPY.exchangePriceLabel, { price: machine.price }));
    price.append(burstArt(machine.price));
    const blurb = node('div', `cat-blurb frost-line is-${lineState(machine, shown())}`);
    blurb.dataset.line = machine.id;
    const go = button('frost-order-button', COPY.exchangeOrder, () => openCard(machine, go));
    const row = node('div', 'cat-blurb-foot');
    row.append(go);
    const mark = sticker(machine);
    if (mark) row.append(mark);
    else if (lineState(machine, shown()) === 'short') row.append(priceTag(machine));
    blurb.append(node('h4', 'cat-title', lineName(machine)), node('p', 'cat-text', lineText(machine)), row);
    const grid = node('div', 'cat-snow-grid');
    for (const fv of HEADLINE_SIDE) grid.append(listing(byId[fv], { className: 'is-card', note: COPY.exchangeSnowNotes[fv] }));
    // The snowman is company, not a line on the form
    const guest = node('div', 'cat-item is-card is-guest');
    const frame = node('span', 'cat-frame');
    frame.append(image('resident:snowman', 'cat-shot', () => portrait('snowman')));
    const words = node('span', 'cat-words');
    words.append(node('strong', 'cat-name', COPY.exchangeSnowman), node('span', 'cat-note', COPY.exchangeSnowNotes.snowman), node('span', 'cat-free', COPY.exchangeNotForSale));
    guest.append(frame, words);
    grid.append(guest);
    return [page('is-hero', first, hero, price, blurb), page('is-snow', first + 1, heading(COPY.exchangeSnowTitle, COPY.exchangeSnowLine), grid)];
  }

  // One price band and its tiles
  function tier(price, entries) {
    const box = node('section', `cat-tier is-tier-${price}`);
    const band = node('h4', 'cat-band');
    band.append(node('span', 'cat-band-price', String(price)), snowflakeIcon(17), node('span', 'cat-band-name', COPY.exchangeTiers[price] || ''));
    const grid = node('div', `cat-tiles is-of-${entries.length}`);
    for (const line of entries) grid.append(listing(line, { className: 'is-tile', size: true }));
    box.append(band, grid);
    return box;
  }
  function festiveSpread(first) {
    const mine = spreadLines(lines)[2].map((id) => byId[id]);
    const side = (prices) => prices.map((price) => [price, mine.filter((line) => line.price === price)]).filter(([, list]) => list.length > 0).map(([price, list]) => tier(price, list));
    const others = [...new Set(mine.map((line) => line.price))].filter((price) => ![...FESTIVE_LEFT, ...FESTIVE_RIGHT].includes(price));
    return [page('is-tiers', first, heading(COPY.exchangeFestiveTitle), ...side(FESTIVE_LEFT)), page('is-tiers', first + 1, ...side([...FESTIVE_RIGHT, ...others]))];
  }

  function specialSpread(first) {
    const big = byId.workshop;
    const fold = node('div', 'cat-centrefold');
    const recipe = node('aside', 'cat-recipe');
    const list = node('ul', 'cat-recipe-list');
    for (const need of lineNeeds(big)) list.append(node('li', '', need));
    recipe.append(node('h5', 'cat-recipe-title', COPY.exchangeRecipe), node('p', 'cat-recipe-serves', lineSize(big)), list);
    const frame = node('div', 'cat-fold-frame');
    frame.append(image('workshop:true', 'cat-fold-shot', () => picture(big, true)));
    fold.append(frame, recipe);
    const foot = node('div', `cat-fold-foot frost-line is-${lineState(big, shown())}`);
    foot.dataset.line = big.id;
    const go = button('frost-order-button', COPY.exchangeOrder, () => openCard(big, go));
    foot.append(node('p', 'cat-text', lineText(big)), go, priceTag(big));
    const mark = sticker(big);
    if (mark) foot.append(mark);
    const others = node('div', 'cat-specials');
    for (const line of lines.filter((entry) => entry.group === 'special' && entry !== big)) others.append(listing(line, { className: 'is-row', note: lineNeeds(line)[0] }));
    return [page('is-fold', first, heading(lineName(big), COPY.exchangeBigLine), fold, foot), page('is-specials', first + 1, heading(COPY.exchangeSpecialTitle, COPY.exchangeSpecialLine), others)];
  }

  function streetSpread(first) {
    const scene = node('div', 'cat-street-scene');
    const title = heading(COPY.exchangeStreetTitle, COPY.exchangeStreetLine);
    scene.append(streetArt(), title);
    for (const [fv, x, y] of STREET_TAGS) {
      const line = byId[fv];
      const tag = button(`cat-hang frost-line is-${lineState(line, shown())}`, undefined, () => openCard(line, tag));
      tag.dataset.line = line.id;
      tag.style.setProperty('--x', `${x}%`);
      tag.style.setProperty('--y', `${y}%`);
      tag.append(node('span', 'cat-hang-name', lineName(line)), priceTag(line));
      scene.append(tag);
    }
    return [scene, node('span', 'cat-folio is-left', String(first)), node('span', 'cat-folio', String(first + 1))];
  }

  function backSpread(first) {
    const ads = node('div', 'cat-ads');
    for (const [kind, spec] of Object.entries(FESTIVE_RESIDENTS)) {
      const ad = node('article', 'cat-ad');
      const face = node('span', 'cat-ad-face');
      face.append(image(`resident:${kind}`, 'cat-shot', () => portrait(kind)));
      ad.append(face, node('strong', 'cat-ad-name', spec.label), node('p', 'cat-ad-text', COPY.exchangeAds[kind]), node('span', 'cat-ad-price', COPY.exchangeAdPrices[kind]));
      ads.append(ad);
    }
    const seeds = node('div', 'cat-packets');
    for (const line of lines.filter((entry) => entry.kind === 'seed')) seeds.append(listing(line, { className: 'is-packet' }));
    const tag = listing(byId.tag, { className: 'is-gift-tag', note: lineText(byId.tag) });
    return [page('is-ads', first, heading(COPY.exchangeAdsTitle, COPY.exchangeAdsLine), ads), page('is-seeds', first + 1, heading(COPY.exchangeSeedsTitle), seeds, tag, node('p', 'cat-small', COPY.exchangeSmallPrint))];
  }

  // Index tabs down the magazine's edge
  function tabs() {
    const bar = node('nav', 'mag-tabs');
    bar.setAttribute('aria-label', COPY.exchangeIndex);
    SPREADS.forEach((name, index) => {
      const tab = button(`mag-tab is-${name}${index === spread ? ' is-current' : ''}`, COPY.exchangeTabs[name], () => goTo(index));
      if (index === spread) tab.setAttribute('aria-current', 'true');
      bar.append(tab);
    });
    return bar;
  }
  // The page numbers as printed on a spread
  const pagesText = (index) => (index === 0 ? COPY.exchangeTabs.cover : fill(COPY.exchangePages, { first: pageOf(index), last: pageOf(index) + 1 }));
  let landed = 0; // the spread last read flat, named under the magazine until a turn lands
  function turner() {
    const bar = node('div', 'mag-turner');
    const back = button('mag-turn is-back', COPY.exchangePrevious, () => goTo(spread - 1));
    const on = button('mag-turn is-on', COPY.exchangeNext, () => goTo(spread + 1));
    back.disabled = spread === 0;
    on.disabled = spread === SPREADS.length - 1;
    const middle = node('div', 'mag-foot');
    const count = node('span', 'mag-count', pagesText(spread));
    count.setAttribute('aria-live', 'polite');
    middle.append(count, ...head(shown()));
    bar.append(back, middle, on);
    return bar;
  }

  function coverPage() {
    const front = button('cat-cover', undefined, () => goTo(1));
    front.setAttribute('aria-label', COPY.exchangeOpenCover);
    front.append(coverArt(lines));
    return [front];
  }
  const DRAWN = { cover: coverPage, headline: headlineSpread, festive: festiveSpread, special: specialSpread, street: streetSpread, back: backSpread };

  function draw(turn = 0) {
    if (!readable()) return container.replaceChildren(...head(view), node('p', 'frost-placeholder', view.signedOut ? COPY.exchangeSignIn : COPY.exchangeFailed));
    const name = SPREADS[spread];
    const sheets = node('div', `mag-spread is-${name}`);
    sheets.append(...DRAWN[name](pageOf(spread)));
    if (shown().closed) sheets.append(node('p', 'frost-stamp', COPY.exchangeClosed));
    const magazine = node('div', 'magazine');
    magazine.append(sheets, tabs());
    container.replaceChildren(magazine, turner(), ...(shown().closed ? [node('p', 'frost-placeholder', COPY.exchangeClosedNote)] : []));
    if (card) sheets.append(orderCard(card));
    const before = open;
    open = sheets;
    if (turn && before && !still && !globalThis.matchMedia?.(ONE_COLUMN).matches) {
      const count = container.querySelector('.mag-count');
      count.textContent = pagesText(landed);
      const target = spread;
      turnPage(magazine, before, sheets, turn > 0, { onLand() {
        landed = target;
        count.textContent = pagesText(target);
      } });
    } else landed = spread;
  }

  // The order card: a large picture, what it is, what it needs and what it costs
  function orderCard(line) {
    const state = lineState(line, shown());
    const layer = node('div', 'cat-order-layer');
    const box = node('div', `cat-order is-${state}`);
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-label', lineName(line));
    box.dataset.line = line.id;
    const frame = node('div', `cat-order-shot is-${line.kind}`);
    frame.append(shot(line, true));
    const mark = sticker(line);
    if (mark) frame.append(mark);
    const words = node('div', 'cat-order-words');
    words.append(node('p', 'cat-order-kicker', line.kind === 'piece' ? lineSize(line) : COPY.exchangeTabs.back), node('h4', 'cat-order-name', lineName(line)), node('p', 'cat-text', lineText(line)));
    const needs = lineNeeds(line);
    if (needs.length > 0) {
      const list = node('ul', 'cat-order-needs');
      for (const need of needs) list.append(node('li', '', need));
      words.append(node('p', 'cat-order-label', COPY.needs), list);
    }
    // What a special gives at each level, or a companion beside a Full Workshop (Run B1)
    if (festiveModule(line.fv) && festiveModule(line.fv).special) words.append(effectsBlock(line.fv));
    const beside = companionRow(line.fv);
    if (beside) words.append(node('p', 'cat-note', beside.effect));
    if (line.serves) words.append(node('p', 'cat-note', fill(COPY.exchangeServes, { specials: line.serves.map((fv) => COPY.festiveModuleNames[fv] || fv).join(', ') })));
    const sums = node('div', 'cat-order-sums');
    const mine = node('p', 'cat-order-mine');
    mine.append(node('span', '', COPY.exchangeYours), view.test ? node('strong', '', COPY.snowflakesTest) : node('strong', '', String(view.snowflakes || 0)));
    sums.append(priceTag(line), mine);
    const acts = node('div', 'cat-order-acts');
    const yes = button('frost-confirm-yes', state === 'known' ? COPY.exchangeKnown : state === 'owned' ? COPY.exchangeOwned : COPY.exchangeYes, () => place(line));
    yes.disabled = state !== 'ready' || busy;
    acts.append(yes, button('frost-confirm-no', status && status.ok ? COPY.frostClose : COPY.exchangeNo, () => closeCard()));
    words.append(sums, acts);
    if (status) {
      const note = node('p', `frost-status${status.ok ? '' : ' is-refused'}`, status.text);
      note.setAttribute('role', 'status');
      words.append(note);
    }
    box.append(frame, words);
    layer.append(box);
    layer.addEventListener('click', (event) => {
      if (event.target === layer) closeCard();
    });
    return layer;
  }
  function openCard(line, from) {
    if (busy) return;
    card = line;
    opener = from.dataset.line || line.id;
    status = null;
    draw();
    const yes = container.querySelector('.frost-confirm-yes');
    const next = yes && !yes.disabled ? yes : container.querySelector('.frost-confirm-no');
    if (next) next.focus();
  }
  // True when a card was open
  function closeCard() {
    if (!card || busy) return !!card;
    card = null;
    status = null;
    draw();
    const back = container.querySelector(`[data-line="${opener}"]`);
    const target = back && (back.tagName === 'BUTTON' ? back : back.querySelector('button'));
    if (target) target.focus();
    return true;
  }

  async function place(line) {
    if (busy) return;
    busy = true;
    const result = await Promise.resolve(order(line)).catch(() => ({ ok: false, error: 'offline' }));
    busy = false;
    if (result && result.ok && result.test) status = { ok: true, text: COPY.exchangeTestDone };
    else if (result && result.ok) {
      if (line.kind !== 'seed') bought[line.id] = (bought[line.id] || 0) + 1;
      view = { ...view, snowflakes: result.data.snowflakes, ...(line.fv === 'snowmachine' ? { snowMachine: true } : {}), ...(line.kind === 'seed' ? { seeds: [...(view.seeds || []), line.crop] } : {}) };
      status = { ok: true, text: line.kind === 'seed' ? fill(COPY.exchangeSeedDone, { crop: cropName(line.crop) }) : line.kind === 'tag' ? COPY.exchangeTagDone : fill(COPY.exchangeDone, { item: lineName(line) }) };
    } else {
      const error = result ? result.error : 'offline';
      if (error === 'event-closed') view = { ...view, closed: true };
      status = { ok: false, text: COPY.exchangeErrors[error] || COPY.exchangeFailed };
    }
    draw();
  }

  // A spread by number, or the one a line first shows on
  function goTo(target) {
    const next = typeof target === 'number' ? target : spreadLines(lines).findIndex((ids) => ids.includes(target));
    if (next < 0 || next >= SPREADS.length || next === spread || busy) return;
    const turn = next > spread ? 1 : -1;
    spread = next;
    card = null;
    status = null;
    draw(turn);
    // Stacked pages start at their top
    if (globalThis.matchMedia?.(ONE_COLUMN).matches) container.closest('.desk-view')?.scrollTo(0, 0);
  }

  draw();
  return { draw, goTo, closeCard, page: () => spread, step: (by) => readable() && !card && goTo(spread + by), view: () => view };
}
