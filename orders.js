// Set to the deployed Google Apps Script web app's HTTPS /exec URL.
const orderEndpoint = 'https://script.google.com/macros/s/AKfycbzlIAgL2QZRwjA6ueTjqdu9WXV18Wyima4Go-rkkSWjeQ_uhXXrjYSv-jnD-xEzmr_T/exec';
const orderDialog = document.getElementById('orderDialog');
const orderForm = document.getElementById('orderForm');
const orderClose = document.getElementById('orderClose');
const orderStatus = document.getElementById('orderStatus');
const orderQuantity = orderForm.elements.quantity;
const orderEmail = orderForm.elements.email;
const orderSubmit = orderForm.querySelector('button[type="submit"]');
const currency = new Intl.NumberFormat('zh-TW', { maximumFractionDigits: 0 });

let selectedProduct;
let pendingOrder;

function formatOrderAmount(amount) {
  return 'NT$ ' + currency.format(amount);
}

function updateOrderEstimate() {
  document.getElementById('orderEstimate').textContent = orderQuantity.validity.valid
    ? formatOrderAmount(selectedProduct.price * orderQuantity.valueAsNumber)
    : '—';
}

document.getElementById('productGrid').addEventListener('click', (event) => {
  const button = event.target.closest('.order-button');
  if (!button) return;

  const card = button.closest('[data-sku]');
  selectedProduct = {
    sku: card.dataset.sku,
    price: Number(card.dataset.price.replace(/[^0-9]/g, '')),
  };
  document.getElementById('orderProduct').textContent =
    card.dataset.name + ' · ' + formatOrderAmount(selectedProduct.price);
  document.getElementById('orderPending').hidden = Boolean(orderEndpoint);
  orderForm.reset();
  orderForm.hidden = !orderEndpoint;
  orderStatus.textContent = '';
  updateOrderEstimate();
  orderDialog.showModal();
});

orderQuantity.addEventListener('input', updateOrderEstimate);
orderDialog.addEventListener('cancel', (event) => {
  if (orderSubmit.disabled) event.preventDefault();
});

orderForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!orderEndpoint || !selectedProduct || orderSubmit.disabled) return;

  const details = {
    sku: selectedProduct.sku,
    quantity: orderQuantity.valueAsNumber,
    email: orderEmail.value.trim(),
  };
  const key = JSON.stringify(details);
  if (pendingOrder?.key !== key) {
    pendingOrder = { key, requestId: crypto.randomUUID() };
  }

  orderSubmit.disabled = orderClose.disabled = orderQuantity.disabled = orderEmail.disabled = true;
  orderStatus.textContent = '正在送出訂單…';
  try {
    // text/plain keeps the cross-origin POST a simple request.
    const response = await fetch(orderEndpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
      body: JSON.stringify({ ...details, requestId: pendingOrder.requestId }),
      signal: AbortSignal.timeout(20000),
    });
    if (!response.ok) throw new Error('Order endpoint unavailable');
    const result = await response.json();
    if (!result.ok) {
      orderStatus.textContent = result.message || '訂單未能儲存，請稍後重試。';
      return;
    }
    orderStatus.textContent = '已收到訂單 ' + result.orderId + '，金額 ' + formatOrderAmount(result.total) + '。';
    orderForm.hidden = true;
    pendingOrder = undefined;
  } catch {
    orderStatus.textContent = '暫時無法確認是否送達。請保持資料相同，再點一次送出以查詢或重試。';
  } finally {
    orderSubmit.disabled = orderClose.disabled = orderQuantity.disabled = orderEmail.disabled = false;
    if (orderForm.hidden) orderClose.focus();
  }
});
