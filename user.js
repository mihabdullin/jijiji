async function initSeller() {
  const id = new URLSearchParams(window.location.search).get('id');
  const seller = document.querySelector('#seller');
  if (!id || !/^\d+$/.test(id)) { seller.textContent = 'Seller not found.'; renderProducts([]); return; }
  const [user, products] = await Promise.all([request('users', id), request('products')]);
  if (!user) { seller.textContent = 'Seller not found.'; renderProducts([]); return; }
  const profile = element('div','profile');
  const name = user.name + ' ' + user.sirname;
  const info = element('div');
  info.append(element('p','eyebrow','SELLER PROFILE'), element('h1','',name), element('p','muted','Balance: ' + price(user.balance)));
  profile.append(picture(user.photo_url, name, 'profile-photo'), info);
  seller.replaceChildren(profile);
  renderProducts(products.filter(product => String(product.author_id) === String(id)));
  document.title = name + ' — Robocode Marketplace';
}
initSeller().catch(() => document.querySelector('#seller').textContent = 'Unable to load seller.');