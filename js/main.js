/* =========================================
   ОБЩАЯ ИНИЦИАЛИЗАЦИЯ
   Подключается последним. Здесь — то, что нужно на каждой странице
   (меню, уведомления, счётчик корзины), и запуск модулей.
   Каждая init-функция сама проверяет, есть ли на странице её элементы,
   поэтому на «чужой» странице ничего не падает.
   ========================================= */

// ---------- уведомления на странице вместо alert() ----------

let toastTimer = null;

function showToast(message) {
  let toast = document.querySelector('#toast');

  if (!toast) {
    toast = document.createElement('p');
    toast.id = 'toast';
    toast.classList.add('toast');
    // role="status": скринридер прочитает сообщение, не сбивая фокус
    toast.setAttribute('role', 'status');
    document.body.append(toast);
  }

  toast.textContent = message;
  toast.classList.add('toast--visible');

  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('toast--visible'), 3500);
}


// ---------- мобильное меню (бургер) ----------
// состояние хранится в aria-expanded — его же читает скринридер, и по нему CSS рисует крестик

function initMenu() {
  const navToggle = document.querySelector('.nav-toggle');
  const siteNav = document.querySelector('#site-nav');
  if (!navToggle || !siteNav) return;

  // та же граница, что в responsive.css: с 768px меню уже в строку
  const tabletQuery = window.matchMedia('(min-width: 768px)');

  const setMenuOpen = (isOpen) => {
    navToggle.setAttribute('aria-expanded', String(isOpen));
    siteNav.classList.toggle('site-nav--open', isOpen);
  };

  navToggle.addEventListener('click', () => {
    setMenuOpen(navToggle.getAttribute('aria-expanded') !== 'true');
  });

  // Esc закрывает меню и возвращает фокус на кнопку
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && siteNav.classList.contains('site-nav--open')) {
      setMenuOpen(false);
      navToggle.focus();
    }
  });

  // клик мимо меню — закрываем
  document.addEventListener('click', (event) => {
    if (!siteNav.contains(event.target) && !navToggle.contains(event.target)) {
      setMenuOpen(false);
    }
  });

  // растянули окно до планшета — сбрасываем открытое меню
  tabletQuery.addEventListener('change', () => setMenuOpen(false));
}


// ---------- запуск ----------

initMenu();
updateCartCounter();
initPopular();
initCatalog();
initProductPage();
initCartPage();
initModal();
initOrderForm();
initOtherForms();

// корзину поменяли в другой вкладке — обновляем счётчик и здесь
window.addEventListener('storage', (event) => {
  if (event.key === CART_KEY) updateCartCounter();
});
