const cartKey = 'polka-studio-cart-v1';
const products = [...document.querySelectorAll('.product')];
const productLookup = new Map(products.map((product) => [product.dataset.id, product.dataset]));
const countBadges = document.querySelectorAll('.cart-count, .drawer-count');
const cartDrawer = document.querySelector('.cart-drawer');
const scrim = document.querySelector('.scrim');
const cartItems = document.querySelector('.cart-items');
const emptyCart = document.querySelector('.empty-cart');
const cartFooter = document.querySelector('.cart-footer');
const toast = document.querySelector('.toast');
let lastFocusedElement = null;
let toastTimer;

function readCart() {
  try {
    const saved = JSON.parse(localStorage.getItem(cartKey) || '{}');
    return Object.fromEntries(Object.entries(saved).filter(([id, quantity]) => productLookup.has(id) && Number.isInteger(quantity) && quantity > 0));
  } catch {
    return {};
  }
}

let cart = readCart();

function saveCart() {
  localStorage.setItem(cartKey, JSON.stringify(cart));
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add('show');
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove('show'), 2400);
}

function formatPrice(value) {
  return `${new Intl.NumberFormat('pl-PL').format(value)} zł`;
}

function renderCart() {
  const entries = Object.entries(cart);
  const quantityTotal = entries.reduce((sum, [, quantity]) => sum + quantity, 0);
  const amount = entries.reduce((sum, [id, quantity]) => sum + Number(productLookup.get(id).price) * quantity, 0);
  countBadges[0].textContent = quantityTotal;
  countBadges[1].textContent = `(${quantityTotal})`;
  emptyCart.classList.toggle('visible', entries.length === 0);
  cartFooter.hidden = entries.length === 0;
  cartItems.innerHTML = entries.map(([id, quantity]) => {
    const item = productLookup.get(id);
    return `<article class="cart-row" data-id="${id}">
      <div class="cart-thumb" style="background-image:url('${item.image}')"></div>
      <div><div class="cart-item-name">${item.name}</div><div class="cart-item-price">${formatPrice(Number(item.price))}</div>
        <div class="quantity"><button data-action="minus" aria-label="Zmniejsz ilość: ${item.name}">−</button><span>${quantity}</span><button data-action="plus" aria-label="Zwiększ ilość: ${item.name}">+</button></div>
        <button class="remove-item" data-action="remove">Usuń</button>
      </div><span class="cart-line-total">${formatPrice(Number(item.price) * quantity)}</span>
    </article>`;
  }).join('');
  document.querySelector('.subtotal strong').textContent = formatPrice(amount);
  const missing = Math.max(250 - amount, 0);
  document.querySelector('.shipping-message').innerHTML = missing > 0
    ? `Do darmowej dostawy brakuje <strong>${formatPrice(missing)}</strong>.`
    : 'Masz darmową dostawę. Miłego czekania na paczkę!';
  saveCart();
}

function openCart() {
  lastFocusedElement = document.activeElement;
  scrim.hidden = false;
  requestAnimationFrame(() => scrim.classList.add('visible'));
  cartDrawer.classList.add('open');
  cartDrawer.setAttribute('aria-hidden', 'false');
  document.body.classList.add('locked');
  document.querySelector('.close-cart').focus();
}

function closeCart() {
  scrim.classList.remove('visible');
  cartDrawer.classList.remove('open');
  cartDrawer.setAttribute('aria-hidden', 'true');
  document.body.classList.remove('locked');
  window.setTimeout(() => { scrim.hidden = true; }, 350);
  if (lastFocusedElement) lastFocusedElement.focus();
}

function addToCart(id) {
  cart[id] = (cart[id] || 0) + 1;
  renderCart();
  showToast(`${productLookup.get(id).name} dodany do koszyka`);
}

document.querySelectorAll('.quick-add').forEach((button) => {
  button.addEventListener('click', () => addToCart(button.closest('.product').dataset.id));
});

document.querySelector('.cart-trigger').addEventListener('click', openCart);
document.querySelector('.close-cart').addEventListener('click', closeCart);
scrim.addEventListener('click', closeCart);
document.querySelectorAll('.continue-shopping').forEach((button) => button.addEventListener('click', closeCart));

cartItems.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-action]');
  if (!button) return;
  const row = button.closest('.cart-row');
  const id = row.dataset.id;
  const action = button.dataset.action;
  if (action === 'plus') cart[id] += 1;
  if (action === 'minus') {
    cart[id] -= 1;
    if (cart[id] <= 0) delete cart[id];
  }
  if (action === 'remove') delete cart[id];
  renderCart();
});

document.querySelector('.checkout-button').addEventListener('click', () => {
  showToast('To podgląd sklepu — składanie zamówień nie jest podłączone.');
});

document.querySelectorAll('.filter').forEach((button) => {
  button.addEventListener('click', () => {
    document.querySelector('.filter.active').classList.remove('active');
    button.classList.add('active');
    const selected = button.dataset.filter;
    let visible = 0;
    products.forEach((product) => {
      const show = selected === 'all' || product.dataset.category === selected;
      product.hidden = !show;
      if (show) visible += 1;
    });
    const form = visible === 1 ? 'produkt' : (visible >= 2 && visible <= 4 ? 'produkty' : 'produktów');
    document.querySelector('.product-total').textContent = `${visible} ${form}`;
  });
});

const mobileMenu = document.querySelector('.mobile-menu');
const mainNav = document.querySelector('.main-nav');
mobileMenu.addEventListener('click', () => {
  const expanded = mobileMenu.getAttribute('aria-expanded') === 'true';
  mobileMenu.setAttribute('aria-expanded', String(!expanded));
  mobileMenu.setAttribute('aria-label', expanded ? 'Otwórz menu' : 'Zamknij menu');
  mainNav.classList.toggle('open', !expanded);
});
mainNav.querySelectorAll('a').forEach((link) => link.addEventListener('click', () => {
  mobileMenu.setAttribute('aria-expanded', 'false');
  mobileMenu.setAttribute('aria-label', 'Otwórz menu');
  mainNav.classList.remove('open');
}));

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    if (cartDrawer.classList.contains('open')) closeCart();
    if (mainNav.classList.contains('open')) {
      mainNav.classList.remove('open');
      mobileMenu.setAttribute('aria-expanded', 'false');
      mobileMenu.setAttribute('aria-label', 'Otwórz menu');
    }
  }
});

document.querySelector('.newsletter-form').addEventListener('submit', (event) => {
  event.preventDefault();
  showToast('Dzięki! To wersja demonstracyjna — formularz nie wysyła danych.');
  event.currentTarget.reset();
});

const revealTargets = document.querySelectorAll('.intro-strip, .shop-heading, .product, .maker-photo, .maker-copy, .newsletter');
revealTargets.forEach((element) => element.classList.add('reveal'));
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver((entries, currentObserver) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        currentObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1 });
  revealTargets.forEach((element) => observer.observe(element));
} else {
  revealTargets.forEach((element) => element.classList.add('is-visible'));
}

renderCart();
