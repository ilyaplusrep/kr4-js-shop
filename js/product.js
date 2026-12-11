/* =========================================
   СТРАНИЦА ТОВАРА (product.html?id=N)
   Одна страница на все товары: id берётся из адреса,
   данные — из массива products.
   ========================================= */

function createSpecsRow(name, value) {
  const row = document.createElement('tr');
  row.classList.add('specs__row');

  const head = document.createElement('th');
  head.classList.add('specs__cell', 'specs__cell--title');
  head.scope = 'row';
  head.textContent = name;

  const cell = document.createElement('td');
  cell.classList.add('specs__cell');
  cell.textContent = value;

  row.append(head, cell);
  return row;
}

function renderProduct(product) {
  document.title = `${product.title} — RockRockRock`;
  document.querySelector('#product-breadcrumb').textContent = product.title;
  document.querySelector('#product-title').textContent = product.title;
  document.querySelector('#product-text').textContent = product.description;
  document.querySelector('#product-category').textContent = categories[product.category];
  document.querySelector('#product-rating').textContent = `★ ${product.rating.toFixed(1)} из 5`;

  // картинка: AVIF через <source>, WebP — запасной вариант в <img>
  const image = document.querySelector('#product-image');
  image.src = `images/${product.image}-lg.webp`;
  image.alt = product.alt;
  document.querySelector('#product-source').srcset = `images/${product.image}-lg.avif`;

  const badge = document.querySelector('#product-badge');
  badge.hidden = !product.badge;
  if (product.badge) {
    badge.className = `product__badge badge badge--${product.badge}`;
    badge.textContent = badges[product.badge];
  }

  const price = document.querySelector('#product-price');
  price.textContent = formatPrice(product.price);
  if (product.oldPrice) {
    const oldPrice = document.createElement('s');
    oldPrice.classList.add('product__old-price');
    oldPrice.textContent = formatPrice(product.oldPrice);
    price.append(' ', oldPrice);
  }

  const stock = document.querySelector('#product-stock');
  stock.textContent = product.isAvailable ? 'В наличии' : 'Нет в наличии';
  stock.classList.toggle('product__stock--out', !product.isAvailable);

  const button = document.querySelector('#product-add');
  button.disabled = !product.isAvailable;
  button.textContent = product.isAvailable ? 'Добавить в корзину' : 'Нет в наличии';
  button.addEventListener('click', () => addToCart(product.id));

  // характеристики
  const specs = document.querySelector('#product-specs');
  specs.replaceChildren(
    createSpecsRow('Вес', `${product.weight.toLocaleString('ru-RU')} г`),
    createSpecsRow('Твёрдость по Моосу', product.hardness),
    createSpecsRow('Категория', categories[product.category]),
    createSpecsRow('Уровень спокойствия', '10 из 10'),
    createSpecsRow('Полезность', '0'),
    createSpecsRow('Требует ухода', 'Нет'),
    createSpecsRow('Гарантия', 'Вечная — он камень'),
  );
}

function initProductPage() {
  const productPage = document.querySelector('#product');
  if (!productPage) return;

  const id = new URLSearchParams(window.location.search).get('id') ?? 1;
  const product = getProductById(id);

  if (!product) {
    // неизвестный id: показываем понятное сообщение вместо пустой страницы
    productPage.hidden = true;
    document.querySelector('#specs').hidden = true;
    document.querySelector('#product-not-found').hidden = false;
    document.querySelector('#product-breadcrumb').textContent = 'Товар не найден';
    document.title = 'Товар не найден — RockRockRock';
    return;
  }

  renderProduct(product);
}
