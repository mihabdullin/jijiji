const repo = REPOSITORY.trim();
const API = 'https://my-json-server.typicode.com/' + repo;
const RAW_DB = 'https://raw.githubusercontent.com/' + repo + '/HEAD/db.json';
const source = document.querySelector('#source');
const productsGrid = document.querySelector('#products');
const price = n => Number(n).toLocaleString('en-US', {style: 'currency', currency: 'USD'});
let rawPromise;
let cart = {};
try { cart = JSON.parse(localStorage.getItem('robocode-cart-usd-v2') || '{}') || {}; } catch {}
async function getJSON(url) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 2500);
  try {
    const response = await fetch(url, {signal: controller.signal});
    if (!response.ok) throw new Error('HTTP ' + response.status);
    return await response.json();
  } finally { clearTimeout(timeout); }
}
function readPath(db, collection, id) {
  if (!Array.isArray(db[collection])) throw new Error('Invalid database');
  return id === undefined ? db[collection] : db[collection].find(item => String(item.id) === String(id)) || null;
}
async function request(collection, id) {
  if (repo) {
    try {
      const result = await getJSON(API + '/' + collection + (id === undefined ? '' : '/' + encodeURIComponent(id)));
      if (id === undefined ? !Array.isArray(result) : !result || String(result.id) !== String(id)) throw new Error('Invalid response');
      source.textContent = 'Source: your JSON API';
      return result;
    } catch {
      try {
        rawPromise ||= getJSON(RAW_DB);
        const result = readPath(await rawPromise, collection, id);
        source.textContent = 'Source: your GitHub JSON';
        return result;
      } catch {}
    }
  }
  const result = readPath(await getJSON('db.json'), collection, id);
  source.textContent = 'Source: local db.json';
  return result;
}
function element(tag, cls, text) {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (text !== undefined) el.textContent = text;
  return el;
}
function icon(name) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns,'svg');
  for (const [k,v] of Object.entries({viewBox:'0 0 24 24',width:'16',height:'16',fill:'none',stroke:'currentColor','stroke-width':'2','stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':'true'})) svg.setAttribute(k,v);
  const path = document.createElementNS(ns,'path');
  path.setAttribute('d',name === 'arrow' ? 'M7 7h10v10M7 17 17 7' : 'M18 6 6 18M6 6l12 12');
  svg.append(path); return svg;
}
function picture(url, name, cls) {
  const box = element('div', cls);
  const img = element('img');
  img.alt = name;
  img.loading = 'lazy';
  img.addEventListener('error', () => box.replaceChildren(element('span', '', 'Image unavailable')), {once:true});
  box.append(img);
  if (url) img.src = url; else box.textContent = 'Image unavailable';
  return box;
}
function renderProducts(products) {
  document.querySelector('#product-count').textContent = products.length + ' product' + (products.length === 1 ? '' : 's');
  productsGrid.replaceChildren();
  if (!products.length) productsGrid.append(element('p', 'empty', 'No products found.'));
  for (const product of products) {
    const card = element('article', 'product');
    const body = element('div', 'product-body');
    const link = element('a', 'seller-link', 'Seller profile');
    link.append(icon('arrow'));
    link.href = 'userProfile.html?id=' + encodeURIComponent(product.author_id);
    const button = element('button', 'buy', 'Add to cart');
    button.type = 'button';
    button.onclick = () => {
      const existing = cart[product.id];
      cart[product.id] = {id: product.id, name: product.name, price: Number(product.price), quantity: (existing?.quantity || 0) + 1};
      saveCart();
      button.textContent = 'Added';
      clearTimeout(button.resetTimer);
      button.resetTimer = setTimeout(() => button.textContent = 'Add to cart', 900);
    };
    body.append(element('h2', 'product-name', product.name), element('p', 'price', price(product.price)), element('p', 'description', product.description), link, button);
    card.append(picture(product.photo_url, product.name, 'product-photo'), body);
    productsGrid.append(card);
  }
}
function saveCart() {
  try { localStorage.setItem('robocode-cart-usd-v2', JSON.stringify(cart)); } catch {}
  renderCart();
}
function renderCart() {
  const items = Object.values(cart).filter(item => item.quantity > 0);
  document.querySelector('#cart-count').textContent = items.reduce((sum,item) => sum + item.quantity, 0);
  document.querySelector('#cart-total').textContent = price(items.reduce((sum,item) => sum + item.price * item.quantity, 0));
  const list = document.querySelector('#cart-items');
  list.replaceChildren();
  if (!items.length) list.append(element('p','empty','Your cart is empty.'));
  for (const item of items) {
    const row = element('div','cart-row');
    const info = element('div');
    info.append(element('strong','',item.name), element('span','muted small',price(item.price)));
    const controls = element('div','cart-controls');
    for (const delta of [-1,1]) {
      const btn = element('button','',delta === -1 ? '−' : '+');
      btn.type = 'button';
      btn.setAttribute('aria-label',(delta === -1 ? 'Remove one ' : 'Add one ') + item.name);
      btn.onclick = () => { item.quantity += delta; if (item.quantity <= 0) delete cart[item.id]; saveCart(); };
      if (delta === 1) controls.append(element('span','',item.quantity));
      controls.append(btn);
    }
    row.append(info,controls); list.append(row);
  }
}
const dialog = document.querySelector('#cart-dialog');
document.querySelector('#cart-open').onclick = () => { renderCart(); dialog.showModal(); };
document.querySelector('#cart-close').onclick = () => dialog.close();
renderCart();
async function initCatalog() {
  const products = await request('products');
  const search = document.querySelector('#search');
  const sort = document.querySelector('#sort');
  function update() {
    const query = search.value.trim().toLowerCase();
    const visible = products.filter(product => (product.name + ' ' + product.description).toLowerCase().includes(query));
    if (sort.value === 'low') visible.sort((a,b) => a.price-b.price);
    if (sort.value === 'high') visible.sort((a,b) => b.price-a.price);
    if (sort.value === 'name') visible.sort((a,b) => a.name.localeCompare(b.name));
    renderProducts(visible);
  }
  search.addEventListener('input', update);
  sort.addEventListener('change', update);
  update();
}
if (document.querySelector('#search')) initCatalog().catch(() => {productsGrid.textContent = 'Unable to load products. Open this project using Live Server and check db.json.';});