/* =========================================
   ВАЛИДАЦИЯ ФОРМ
   Одна система проверок для трёх форм: заявка (order.html),
   быстрый заказ в модальном окне (index.html), обратная связь (contacts.html).
   Правило выбирается по атрибуту name поля.
   Ошибки выводятся текстом под полем, alert() не используется.
   ========================================= */

const COMMENT_MAX_LENGTH = 300;

// сегодняшняя дата в формате поля date (YYYY-MM-DD) по местному времени
function getTodayValue() {
  const now = new Date();
  now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
  return now.toISOString().slice(0, 10);
}

// каждое правило получает значение поля и возвращает текст ошибки или '' (ошибки нет)
const validators = {
  name(value) {
    if (!value) return 'Введите имя.';
    if (value.length < 2) return 'Имя слишком короткое — минимум 2 буквы.';
    if (!/^[a-zа-яё\s-]+$/i.test(value)) return 'В имени могут быть только буквы, пробел и дефис.';
    return '';
  },

  email(value) {
    if (!value) return 'Введите e-mail.';
    // что-то@что-то.домен, без пробелов
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)) return 'E-mail выглядит неправильно. Пример: stone@mail.ru';
    return '';
  },

  phone(value) {
    if (!value) return 'Введите телефон.';
    const digits = value.replace(/\D/g, '');
    if (digits.length !== 11) return 'В номере должно быть 11 цифр: +7 (900) 000-00-00';
    return '';
  },

  product(value) {
    return value ? '' : 'Выберите камень.';
  },

  topic(value) {
    return value ? '' : 'Выберите тему заявки.';
  },

  date(value) {
    if (!value) return ''; // поле необязательное
    return value < getTodayValue() ? 'Камни не умеют путешествовать в прошлое. Выберите дату не раньше сегодняшней.' : '';
  },

  comment(value) {
    return value.length > COMMENT_MAX_LENGTH ? `Комментарий длиннее ${COMMENT_MAX_LENGTH} символов.` : '';
  },

  message(value) {
    if (!value) return 'Напишите сообщение.';
    if (value.length < 10) return 'Сообщение слишком короткое — минимум 10 символов.';
    return '';
  },

  agreement(checked) {
    return checked ? '' : 'Нужно согласие на обработку данных.';
  },
};

function getFieldValue(field) {
  return field.type === 'checkbox' ? field.checked : field.value.trim();
}

// подпись поля для сводки ошибок («Имя», «E-mail»…); data-label — короткая подпись для длинных label
function getFieldLabel(field) {
  return field.dataset.label ?? field.labels?.[0]?.textContent.trim() ?? field.name;
}

// ---------- вывод ошибки рядом с полем ----------

function createErrorElement(field) {
  const error = document.createElement('p');
  error.classList.add('order-form__error');
  error.id = `${field.id}-error`;
  error.hidden = true;

  // связываем ошибку с полем: скринридер прочитает её вместе с полем
  const describedBy = field.getAttribute('aria-describedby');
  field.setAttribute('aria-describedby', describedBy ? `${describedBy} ${error.id}` : error.id);

  field.closest('.order-form__field').append(error);
  return error;
}

function showFieldError(field, message) {
  const error = document.querySelector(`#${field.id}-error`);
  error.textContent = message;
  error.hidden = !message;

  if (message) {
    field.setAttribute('aria-invalid', 'true');
  } else {
    field.removeAttribute('aria-invalid');
  }
}

function validateField(field) {
  const message = validators[field.name](getFieldValue(field));
  showFieldError(field, message);
  return message === '';
}

// ---------- маска телефона ----------

// любые 10–11 цифр превращаются в +7 (900) 000-00-00
function formatPhone(value) {
  let digits = value.replace(/\D/g, '');
  if (!digits) return '';
  if (digits[0] === '8') digits = `7${digits.slice(1)}`;
  if (digits[0] !== '7') digits = `7${digits}`;
  digits = digits.slice(0, 11);

  let result = '+7';
  if (digits.length > 1) result += ` (${digits.slice(1, 4)}`;
  if (digits.length >= 4) result += ')';
  if (digits.length > 4) result += ` ${digits.slice(4, 7)}`;
  if (digits.length > 7) result += `-${digits.slice(7, 9)}`;
  if (digits.length > 9) result += `-${digits.slice(9, 11)}`;
  return result;
}

// ---------- имитация отправки ----------

// сервера у учебного магазина нет — изображаем запрос задержкой
function fakeSend(form) {
  const submitButton = form.querySelector('[type="submit"]');
  const buttonText = submitButton.textContent;

  submitButton.disabled = true;
  submitButton.textContent = 'Отправляем…';
  form.setAttribute('aria-busy', 'true');

  return new Promise((resolve) => {
    setTimeout(() => {
      submitButton.disabled = false;
      submitButton.textContent = buttonText;
      form.removeAttribute('aria-busy');
      resolve();
    }, 900);
  });
}

// ---------- подключение формы ----------

function initFormValidation(form, onSuccess) {
  const fields = Array.from(form.elements).filter((field) => validators[field.name]);
  fields.forEach(createErrorElement);

  // сводка ошибок над кнопками: видна после неудачной отправки
  const summary = document.createElement('p');
  summary.classList.add('form-summary');
  summary.setAttribute('role', 'alert');
  summary.hidden = true;
  form.querySelector('.order-form__actions').before(summary);

  // ушли с поля — проверяем его (а не на каждую букву, чтобы не ругаться раньше времени)
  form.addEventListener('focusout', (event) => {
    if (validators[event.target.name] && event.target.value !== '') {
      validateField(event.target);
    }
  });

  // поле уже с ошибкой — перепроверяем на каждый ввод, чтобы ошибка ушла сразу после исправления
  form.addEventListener('input', (event) => {
    const field = event.target;

    if (field.type === 'tel' && !event.inputType?.startsWith('delete')) {
      field.value = formatPhone(field.value);
    }

    if (field.getAttribute('aria-invalid') === 'true') validateField(field);
  });

  form.addEventListener('change', (event) => {
    const field = event.target;
    if (field.type === 'checkbox' || field.tagName === 'SELECT') {
      if (validators[field.name]) validateField(field);
    }
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault(); // страница не перезагружается, данные обрабатываем сами

    const invalidFields = fields.filter((field) => !validateField(field));

    if (invalidFields.length > 0) {
      const names = invalidFields.map(getFieldLabel).join(', ');
      summary.textContent = `Проверьте поля: ${names}.`;
      summary.hidden = false;
      invalidFields[0].focus();
      return;
    }

    summary.hidden = true;
    const data = Object.fromEntries(new FormData(form));
    await fakeSend(form);
    onSuccess(data, form);
  });

  form.addEventListener('reset', () => {
    fields.forEach((field) => showFieldError(field, ''));
    summary.hidden = true;
    // reset меняет значения уже после события — обновляем счётчик на следующем шаге
    setTimeout(() => form.dispatchEvent(new Event('form-cleared')));
  });
}


/* =========================================
   ФОРМА ЗАЯВКИ (order.html)
   ========================================= */

// список камней в select строится из data.js; товары не в наличии не показываем
function fillProductSelect(select) {
  const cartCount = getCartCount();
  select.replaceChildren();

  const placeholder = document.createElement('option');
  placeholder.value = '';
  placeholder.textContent = 'Выберите камень';
  select.append(placeholder);

  if (cartCount > 0) {
    const cartOption = document.createElement('option');
    cartOption.value = 'cart';
    cartOption.textContent = `Всё из корзины: ${cartCount} шт. на ${formatPrice(getCartTotals().total)}`;
    select.append(cartOption);
  }

  products
    .filter((product) => product.isAvailable)
    .forEach((product) => {
      const option = document.createElement('option');
      option.value = product.id;
      option.textContent = `${product.title} — ${formatPrice(product.price)}`;
      select.append(option);
    });

  // пришли из корзины или со страницы товара — выбираем нужный вариант сразу
  const fromUrl = new URLSearchParams(window.location.search).get('product');
  if (fromUrl && select.querySelector(`option[value="${CSS.escape(fromUrl)}"]`)) {
    select.value = fromUrl;
  }
}

function describeOrder(productValue) {
  if (productValue === 'cart') {
    const items = getCartItems().map((item) => `${item.title} × ${item.quantity}`).join(', ');
    return { what: items, total: getCartTotals().total };
  }
  const product = getProductById(productValue);
  return { what: product.title, total: product.price };
}

function createResultRow(list, name, value) {
  const term = document.createElement('dt');
  term.textContent = name;
  const description = document.createElement('dd');
  description.textContent = value; // данные формы — только через textContent
  list.append(term, description);
}

function showOrderResult(data) {
  const result = document.querySelector('#order-result');
  const list = document.querySelector('#order-result-list');
  const order = describeOrder(data.product);
  const number = Math.floor(1000 + Math.random() * 9000);

  document.querySelector('#order-result-title').textContent = `Заявка №${number} подготовлена`;
  list.replaceChildren();
  createResultRow(list, 'Имя', data.name);
  createResultRow(list, 'Камни', order.what);
  createResultRow(list, 'Сумма', formatPrice(order.total));
  createResultRow(list, 'Связь', `${data.email}, ${data.phone}`);
  if (data.date) createResultRow(list, 'Доставка', new Date(data.date).toLocaleDateString('ru-RU'));

  result.hidden = false;
  result.focus();
}

function initOrderForm() {
  const form = document.querySelector('#order-page-form');
  if (!form) return;

  const select = form.elements.product;
  const comment = form.elements.comment;
  const counter = document.querySelector('#order-comment-counter');

  fillProductSelect(select);

  // нельзя выбрать дату доставки в прошлом
  form.elements.date.min = getTodayValue();

  const updateCounter = () => {
    counter.textContent = `${comment.value.length} / ${COMMENT_MAX_LENGTH}`;
    counter.classList.toggle('order-form__hint--error', comment.value.length > COMMENT_MAX_LENGTH);
  };
  comment.addEventListener('input', updateCounter);
  form.addEventListener('form-cleared', updateCounter);

  initFormValidation(form, (data) => {
    showOrderResult(data);
    if (data.product === 'cart') clearCart();
    form.reset();
    fillProductSelect(select);
    showToast('Заявка подготовлена');
  });

  document.querySelector('#order-result-close').addEventListener('click', () => {
    document.querySelector('#order-result').hidden = true;
    select.focus();
  });
}


/* =========================================
   ОБРАТНАЯ СВЯЗЬ (contacts.html) И БЫСТРЫЙ ЗАКАЗ (index.html)
   ========================================= */

function initOtherForms() {
  const feedbackForm = document.querySelector('#feedback-form');
  if (feedbackForm) {
    initFormValidation(feedbackForm, (data) => {
      feedbackForm.reset();
      showToast(`${data.name}, сообщение отправлено. Ответим за геологическую эпоху (обычно за день).`);
    });
  }

  const quickForm = document.querySelector('#quick-order-form');
  if (quickForm) {
    initFormValidation(quickForm, (data) => {
      const product = getProductById(data['selected-product']);
      quickForm.reset();
      closeModal(document.querySelector('#order-dialog'));
      showToast(`${data.name}, заявка на «${product.title}» подготовлена!`);
    });
  }
}
