/* =========================================
   КОРЗИНА
   Состояние корзины — массив [{ id, quantity }] в localStorage.
   Храним только id и количество: цену и название всегда берём
   из data.js, чтобы в корзине не оказалась устаревшая цена.
   ========================================= */

const CART_KEY = 'rockrockrock-cart';
const PROMO_KEY = 'rockrockrock-promo';

// промокод → скидка в процентах
const promoCodes = {
  KAMEN10: 10,
  ROCK20: 20,
};

// ---------- чтение и запись ----------

function loadCart() {
  try {
    const saved = JSON.parse(localStorage.getItem(CART_KEY));
    // в localStorage могли руками записать что угодно — оставляем только корректные позиции
    if (!Array.isArray(saved)) return [];
    return saved.filter((item) => getProductById(item.id) && item.quantity > 0);
  } catch {
    return [];
  }
}

function saveCart(cart) {
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
  updateCartCounter();
}

// ---------- действия с корзиной ----------

function addToCart(productId) {
  const product = getProductById(productId);
  if (!product || !product.isAvailable) return;

  const cart = loadCart();
  const item = cart.find((cartItem) => cartItem.id === product.id);

  if (item) {
    item.quantity += 1;
  } else {
    cart.push({ id: product.id, quantity: 1 });
  }

  saveCart(cart);
  showToast(`«${product.title}» в корзине`);
}

function changeQuantity(productId, delta) {
  const cart = loadCart();
  const item = cart.find((cartItem) => cartItem.id === Number(productId));
  if (!item) return;

  item.quantity += delta;
  // уменьшили до нуля — убираем позицию целиком
  saveCart(item.quantity > 0 ? cart : cart.filter((cartItem) => cartItem !== item));
}

function removeFromCart(productId) {
  saveCart(loadCart().filter((item) => item.id !== Number(productId)));
}

function clearCart() {
  saveCart([]);
  localStorage.removeItem(PROMO_KEY);
}

// ---------- расчёты (reduce) ----------

// позиции корзины вместе с данными товара
function getCartItems() {
  return loadCart().map((item) => ({
    ...getProductById(item.id),
    quantity: item.quantity,
  }));
}

function getCartCount() {
  return loadCart().reduce((sum, item) => sum + item.quantity, 0);
}

function getCartSubtotal() {
  return getCartItems().reduce((sum, item) => sum + item.price * item.quantity, 0);
}

function getActivePromo() {
  const code = localStorage.getItem(PROMO_KEY);
  return code && promoCodes[code] ? { code, percent: promoCodes[code] } : null;
}

// итог: сумма, скидка по промокоду и сумма к оплате
function getCartTotals() {
  const subtotal = getCartSubtotal();
  const promo = getActivePromo();
  const discount = promo ? Math.round((subtotal * promo.percent) / 100) : 0;
  return { subtotal, discount, total: subtotal - discount, promo };
}

// счётчик в шапке — есть на каждой странице
function updateCartCounter() {
  const count = getCartCount();
  document.querySelectorAll('[data-cart-count]').forEach((counter) => {
    counter.textContent = count;
    counter.classList.toggle('header-cart__count--empty', count === 0);
  });
}


/* =========================================
   СТРАНИЦА КОРЗИНЫ (cart.html)
   ========================================= */

function createCartRow(item) {
  const row = document.createElement('li');
  row.classList.add('cart-item');
  row.dataset.id = item.id;

  const image = document.createElement('img');
  image.classList.add('cart-item__image');
  image.src = `images/${item.image}-sm.webp`;
  image.alt = item.alt;
  image.width = 80;
  image.height = 80;

  const info = document.createElement('div');
  info.classList.add('cart-item__info');

  const title = document.createElement('a');
  title.classList.add('cart-item__title');
  title.href = `product.html?id=${item.id}`;
  title.textContent = item.title;

  const price = document.createElement('p');
  price.classList.add('cart-item__price');
  price.textContent = `${formatPrice(item.price)} за шт.`;

  info.append(title, price);

  // − количество +
  const quantity = document.createElement('div');
  quantity.classList.add('cart-item__quantity');

  const minus = document.createElement('button');
  minus.classList.add('cart-item__step');
  minus.type = 'button';
  minus.dataset.action = 'decrease';
  minus.textContent = '−';
  minus.setAttribute('aria-label', `Уменьшить количество: ${item.title}`);

  const value = document.createElement('span');
  value.classList.add('cart-item__count');
  value.textContent = item.quantity;

  const plus = document.createElement('button');
  plus.classList.add('cart-item__step');
  plus.type = 'button';
  plus.dataset.action = 'increase';
  plus.textContent = '+';
  plus.setAttribute('aria-label', `Увеличить количество: ${item.title}`);

  quantity.append(minus, value, plus);

  const sum = document.createElement('p');
  sum.classList.add('cart-item__sum');
  sum.textContent = formatPrice(item.price * item.quantity);

  const remove = document.createElement('button');
  remove.classList.add('cart-item__remove');
  remove.type = 'button';
  remove.dataset.action = 'remove';
  remove.textContent = 'Удалить';
  remove.setAttribute('aria-label', `Удалить из корзины: ${item.title}`);

  row.append(image, info, quantity, sum, remove);
  return row;
}

function renderCartPage() {
  const list = document.querySelector('#cart-list');
  const content = document.querySelector('#cart-content');
  const empty = document.querySelector('#cart-empty');
  const items = getCartItems();

  // пустая корзина — свой экран
  content.hidden = items.length === 0;
  empty.hidden = items.length > 0;

  list.replaceChildren();
  items.forEach((item) => list.append(createCartRow(item)));

  const { subtotal, discount, total, promo } = getCartTotals();
  document.querySelector('#cart-count').textContent = getCartCount();
  document.querySelector('#cart-subtotal').textContent = formatPrice(subtotal);
  document.querySelector('#cart-total').textContent = formatPrice(total);

  const discountRow = document.querySelector('#cart-discount-row');
  discountRow.hidden = !promo;
  if (promo) {
    document.querySelector('#cart-discount-label').textContent = `Скидка ${promo.percent}% (${promo.code})`;
    document.querySelector('#cart-discount').textContent = `−${formatPrice(discount)}`;
  }
}

function initCartPage() {
  const list = document.querySelector('#cart-list');
  if (!list) return; // мы не на странице корзины

  // делегирование: один обработчик на весь список, а не на каждую кнопку
  list.addEventListener('click', (event) => {
    const button = event.target.closest('[data-action]');
    if (!button) return;

    const { id } = button.closest('.cart-item').dataset;
    const { action } = button.dataset;

    if (action === 'increase') changeQuantity(id, 1);
    if (action === 'decrease') changeQuantity(id, -1);
    if (action === 'remove') {
      removeFromCart(id);
      showToast('Камень убран из корзины');
    }

    renderCartPage();
    // после перерисовки кнопки новые — возвращаем фокус туда же, где был
    list.querySelector(`[data-id="${id}"] [data-action="${action}"]`)?.focus();
  });

  document.querySelector('#cart-clear').addEventListener('click', () => {
    clearCart();
    renderCartPage();
    showToast('Корзина очищена');
  });

  // промокод
  const promoForm = document.querySelector('#promo-form');
  const promoInput = document.querySelector('#promo-code');
  const promoMessage = document.querySelector('#promo-message');

  promoForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const code = promoInput.value.trim().toUpperCase();

    promoMessage.classList.remove('promo-form__message--error', 'promo-form__message--success');

    if (!code) {
      promoMessage.textContent = 'Введите промокод.';
      promoMessage.classList.add('promo-form__message--error');
    } else if (!promoCodes[code]) {
      // textContent: введённый текст выводится как текст, даже если там HTML
      promoMessage.textContent = `Промокода «${code}» нет. Камни не обманешь.`;
      promoMessage.classList.add('promo-form__message--error');
    } else {
      localStorage.setItem(PROMO_KEY, code);
      promoMessage.textContent = `Промокод ${code} применён: скидка ${promoCodes[code]}%.`;
      promoMessage.classList.add('promo-form__message--success');
      promoInput.value = '';
      renderCartPage();
    }
  });

  renderCartPage();
}
