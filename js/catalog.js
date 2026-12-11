/* =========================================
   КАТАЛОГ: карточки, поиск, фильтр, сортировка, избранное
   ========================================= */

const FAVORITES_KEY = 'rockrockrock-favorites';

// ---------- избранное (localStorage) ----------

function loadFavorites() {
  try {
    const saved = JSON.parse(localStorage.getItem(FAVORITES_KEY));
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

function isFavorite(productId) {
  return loadFavorites().includes(productId);
}

function toggleFavorite(productId) {
  const favorites = loadFavorites();
  const updated = favorites.includes(productId)
    ? favorites.filter((id) => id !== productId)
    : [...favorites, productId];
  localStorage.setItem(FAVORITES_KEY, JSON.stringify(updated));
  return updated.includes(productId);
}

// ---------- создание карточки ----------

// заголовок с подсветкой найденного фрагмента.
// Строим из текстовых узлов и <mark>, а не через innerHTML: запрос пишет пользователь
function createHighlightedText(text, query) {
  const fragment = document.createDocumentFragment();
  const start = query ? text.toLowerCase().indexOf(query.toLowerCase()) : -1;

  if (start === -1) {
    fragment.append(text);
    return fragment;
  }

  const mark = document.createElement('mark');
  mark.classList.add('highlight');
  mark.textContent = text.slice(start, start + query.length);

  fragment.append(text.slice(0, start), mark, text.slice(start + query.length));
  return fragment;
}

function createProductImage(product) {
  const picture = document.createElement('picture');
  picture.classList.add('product-card__media');

  const sizes = '(min-width: 1024px) 250px, (min-width: 768px) 30vw, (min-width: 480px) 45vw, 104px';
  const name = `images/${product.image}`;

  const source = document.createElement('source');
  source.type = 'image/avif';
  source.srcset = `${name}-sm.avif 320w, ${name}-lg.avif ${product.imageWidth}w`;
  source.sizes = sizes;

  const image = document.createElement('img');
  image.classList.add('product-card__image');
  image.src = `${name}-sm.webp`;
  image.srcset = `${name}-sm.webp 320w, ${name}-lg.webp ${product.imageWidth}w`;
  image.sizes = sizes;
  image.alt = product.alt;
  image.width = 320;
  image.height = 320;
  image.loading = 'lazy';

  picture.append(source, image);
  return picture;
}

function createProductCard(product, query = '') {
  const card = document.createElement('article');
  card.classList.add('product-card');
  card.dataset.id = product.id;
  if (!product.isAvailable) card.classList.add('product-card--soldout');

  // картинка — тоже ссылка на товар. tabindex=-1 и aria-hidden: с клавиатуры и для скринридера
  // хватает ссылки в названии, второй раз одно и то же не повторяем
  const imageLink = document.createElement('a');
  imageLink.classList.add('product-card__image-link');
  imageLink.href = `product.html?id=${product.id}`;
  imageLink.tabIndex = -1;
  imageLink.setAttribute('aria-hidden', 'true');
  imageLink.append(createProductImage(product));
  card.append(imageLink);

  if (product.badge) {
    const badge = document.createElement('span');
    badge.classList.add('product-card__badge', 'badge', `badge--${product.badge}`);
    badge.textContent = badges[product.badge];
    card.append(badge);
  }

  // кнопка «в избранное»: aria-pressed говорит скринридеру, нажата ли она
  const favorite = document.createElement('button');
  favorite.classList.add('product-card__favorite');
  favorite.type = 'button';
  favorite.dataset.action = 'favorite';
  favorite.setAttribute('aria-pressed', String(isFavorite(product.id)));
  favorite.setAttribute('aria-label', `В избранное: ${product.title}`);
  favorite.textContent = '♥';

  const price = document.createElement('p');
  price.classList.add('product-card__price');
  price.textContent = formatPrice(product.price);

  if (product.oldPrice) {
    const oldPrice = document.createElement('s');
    oldPrice.classList.add('product-card__old-price');
    oldPrice.textContent = formatPrice(product.oldPrice);
    price.append(' ', oldPrice);
  }

  // название — ссылка на страницу товара
  const title = document.createElement('h3');
  title.classList.add('product-card__title');
  const titleLink = document.createElement('a');
  titleLink.classList.add('product-card__title-link');
  titleLink.href = `product.html?id=${product.id}`;
  titleLink.append(createHighlightedText(product.title, query));
  title.append(titleLink);

  const meta = document.createElement('p');
  meta.classList.add('product-card__meta');
  const stock = product.isAvailable ? 'в наличии' : 'нет в наличии';
  meta.textContent = `${categories[product.category]} · ★ ${product.rating.toFixed(1)} · ${stock}`;

  const description = document.createElement('p');
  description.classList.add('product-card__description');
  description.textContent = product.description;

  const actions = document.createElement('div');
  actions.classList.add('product-card__actions');

  const link = document.createElement('a');
  link.classList.add('product-card__link');
  link.href = `product.html?id=${product.id}`;
  link.textContent = 'Подробнее';
  const linkHint = document.createElement('span');
  linkHint.classList.add('visually-hidden');
  linkHint.textContent = ` о товаре «${product.title}»`;
  link.append(linkHint);

  const button = document.createElement('button');
  button.classList.add('button', 'product-card__button');
  button.type = 'button';
  button.dataset.action = 'add-to-cart';
  if (product.isAvailable) {
    button.textContent = 'В корзину';
  } else {
    button.textContent = 'Нет в наличии';
    button.disabled = true;
  }

  actions.append(link, button);
  card.append(favorite, price, title, meta, description, actions);
  return card;
}

// клики по карточкам — один обработчик на весь контейнер (делегирование).
// Работает и для карточек, которые появятся позже при перерисовке
function handleCardClick(event, onFavoriteChange) {
  const button = event.target.closest('[data-action]');
  if (!button) return;

  const productId = Number(button.closest('.product-card').dataset.id);

  if (button.dataset.action === 'add-to-cart') {
    addToCart(productId);
  }

  if (button.dataset.action === 'favorite') {
    const nowFavorite = toggleFavorite(productId);
    button.setAttribute('aria-pressed', String(nowFavorite));
    showToast(nowFavorite ? 'Добавлено в избранное' : 'Убрано из избранного');
    onFavoriteChange?.();
  }
}


/* =========================================
   СТРАНИЦА КАТАЛОГА (catalog.html)
   ========================================= */

const sorters = {
  // default — исходный порядок из data.js
  default: () => 0,
  'price-asc': (a, b) => a.price - b.price,
  'price-desc': (a, b) => b.price - a.price,
  'title-asc': (a, b) => a.title.localeCompare(b.title, 'ru'),
  'rating-desc': (a, b) => b.rating - a.rating,
};

// текущее состояние фильтров берём прямо из полей формы
function getCatalogState() {
  const form = document.querySelector('#filters-panel');
  return {
    query: document.querySelector('#catalog-search').value.trim(),
    category: form.elements.category.value,
    onlyAvailable: form.elements.available.checked,
    onlyFavorites: form.elements.favorites.checked,
    sort: document.querySelector('#catalog-sort').value,
  };
}

function getVisibleProducts(state) {
  const favorites = loadFavorites();
  const query = state.query.toLowerCase();

  const filtered = products.filter((product) => {
    const matchesQuery = product.title.toLowerCase().includes(query);
    const matchesCategory = state.category === 'all' || product.category === state.category;
    const matchesStock = !state.onlyAvailable || product.isAvailable;
    const matchesFavorites = !state.onlyFavorites || favorites.includes(product.id);
    return matchesQuery && matchesCategory && matchesStock && matchesFavorites;
  });

  // сортируем копию: filter уже вернул новый массив, products не меняется
  return [...filtered].sort(sorters[state.sort]);
}

// подсказки в пустом состоянии: самые популярные товары в наличии
function renderEmptySuggestions(container) {
  const suggestions = [...products]
    .filter((product) => product.isAvailable)
    .sort(sorters['rating-desc'])
    .slice(0, 3);

  container.replaceChildren();
  suggestions.forEach((product) => {
    const chip = document.createElement('button');
    chip.classList.add('catalog-empty__chip');
    chip.type = 'button';
    chip.dataset.query = product.title;
    chip.textContent = product.title;
    container.append(chip);
  });
}

function renderCatalog() {
  const container = document.querySelector('#catalog-products');
  const count = document.querySelector('#catalog-count');
  const empty = document.querySelector('#catalog-empty');
  const state = getCatalogState();
  const visible = getVisibleProducts(state);

  // очищаем контейнер и выводим карточки заново
  container.replaceChildren();
  visible.forEach((product) => container.append(createProductCard(product, state.query)));

  count.textContent = `Найдено камней: ${visible.length} из ${products.length}`;
  empty.hidden = visible.length > 0;

  if (visible.length === 0) {
    const emptyText = document.querySelector('#catalog-empty-text');
    emptyText.textContent = state.query
      ? `По запросу «${state.query}» камней не нашлось.`
      : 'С такими фильтрами камней нет.';
    renderEmptySuggestions(document.querySelector('#catalog-empty-suggestions'));
  }

  // счётчик избранного в подписи фильтра
  document.querySelector('#favorites-count').textContent = loadFavorites().length;
}

// фильтры в исходное состояние: «Все» категории, флажки сняты
function resetFilters() {
  const form = document.querySelector('#filters-panel');
  form.elements.category.value = 'all';
  form.elements.available.checked = false;
  form.elements.favorites.checked = false;
}

function resetCatalog() {
  resetFilters();
  document.querySelector('#catalog-search').value = '';
  document.querySelector('#catalog-sort').value = 'default';
  renderCatalog();
}

function initCatalog() {
  const container = document.querySelector('#catalog-products');
  if (!container) return; // мы не на странице каталога

  const search = document.querySelector('#catalog-search');
  const sort = document.querySelector('#catalog-sort');
  const filtersForm = document.querySelector('#filters-panel');
  const filtersBlock = document.querySelector('.filters');
  const filtersToggle = document.querySelector('.filters__toggle');

  // поиск — на каждый ввод символа
  search.addEventListener('input', renderCatalog);
  // фильтр и сортировка — когда значение изменилось
  filtersForm.addEventListener('change', renderCatalog);
  sort.addEventListener('change', renderCatalog);

  // кнопка «Сбросить» в панели фильтров: отменяем стандартный сброс формы
  // и сбрасываем сами — заодно очищаются поиск и сортировка, они вне формы
  filtersForm.addEventListener('reset', (event) => {
    event.preventDefault();
    resetCatalog();
  });

  // поиск по Enter не должен перезагружать страницу
  document.querySelector('#catalog-search-form').addEventListener('submit', (event) => {
    event.preventDefault();
  });

  container.addEventListener('click', (event) => {
    // в режиме «только избранное» снятое сердечко убирает карточку — перерисовываем
    handleCardClick(event, () => {
      if (filtersForm.elements.favorites.checked) renderCatalog();
      document.querySelector('#favorites-count').textContent = loadFavorites().length;
    });
  });

  // пустое состояние: «сбросить всё» и подсказки
  document.querySelector('#catalog-empty-reset').addEventListener('click', () => {
    resetCatalog();
    search.focus();
  });

  document.querySelector('#catalog-empty-suggestions').addEventListener('click', (event) => {
    const chip = event.target.closest('[data-query]');
    if (!chip) return;
    resetFilters();
    search.value = chip.dataset.query;
    renderCatalog();
  });

  // кнопка «Показать / Скрыть» фильтры на телефоне и планшете
  filtersToggle.addEventListener('click', () => {
    const isOpen = filtersToggle.getAttribute('aria-expanded') === 'true';
    filtersToggle.setAttribute('aria-expanded', String(!isOpen));
    filtersToggle.textContent = isOpen ? 'Показать' : 'Скрыть';
    filtersBlock.classList.toggle('filters--open', !isOpen);
  });

  renderCatalog();
}


/* =========================================
   ХИТЫ НА ГЛАВНОЙ (index.html)
   ========================================= */

function initPopular() {
  const container = document.querySelector('#popular-products');
  if (!container) return;

  // три товара с самым высоким рейтингом
  [...products]
    .sort(sorters['rating-desc'])
    .slice(0, 3)
    .forEach((product) => container.append(createProductCard(product)));

  container.addEventListener('click', (event) => handleCardClick(event));
}
