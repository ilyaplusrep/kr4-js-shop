/* =========================================
   МОДАЛЬНОЕ ОКНО «БЫСТРЫЙ ЗАКАЗ» (index.html)
   <dialog> + showModal(): браузер сам держит фокус внутри окна
   и закрывает его по Esc. Мы добавляем закрытие по клику на фон
   и возврат фокуса на кнопку, которая открыла окно.
   ========================================= */

let modalTrigger = null;

function openModal(dialog, trigger) {
  modalTrigger = trigger;
  dialog.showModal();
}

function closeModal(dialog) {
  if (dialog.open) dialog.close();
}

function initModal() {
  const dialog = document.querySelector('#order-dialog');
  if (!dialog) return;

  const productInput = document.querySelector('#selected-product');
  const productName = document.querySelector('#order-dialog-product');

  // кнопки с data-open-dialog открывают окно; id товара — в data-product-id
  document.querySelectorAll('[data-open-dialog]').forEach((button) => {
    button.addEventListener('click', () => {
      const product = getProductById(button.dataset.productId);
      productInput.value = product.id;
      productName.textContent = `${product.title} — ${formatPrice(product.price)}`;
      openModal(dialog, button);
    });
  });

  document.querySelector('#close-order-dialog').addEventListener('click', () => closeModal(dialog));

  // клик по затемнённому фону: событие приходит на сам dialog, но мимо его рамки
  dialog.addEventListener('click', (event) => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    const isInside = event.clientX >= rect.left && event.clientX <= rect.right
      && event.clientY >= rect.top && event.clientY <= rect.bottom;
    if (!isInside) closeModal(dialog);
  });

  // окно закрылось любым способом — возвращаем фокус туда, откуда его открыли
  dialog.addEventListener('close', () => modalTrigger?.focus());
}
