import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-app.js";
import { getDatabase, ref, push } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-database.js";
import { firebaseConfig } from "./env.js";

// Initialize Backend Engine Reference Links
const app = initializeApp(firebaseConfig);
const db = getDatabase(app);

// Application State Management Engine
// Change this line from: let shoppingCart = {};
// To this:
let shoppingCart = JSON.parse(localStorage.getItem("wristwatch_cart")) || {};
let productsData = [];
let activeImageIndices = {}; // Track image sliders by product ID

// Component References Cache Map
const domProductsGrid = document.getElementById("products-container");
const domCartDrawer = document.getElementById("cart-drawer");
const domCartOverlay = document.getElementById("cart-overlay");
const domCartItems = document.getElementById("cart-items-container");
const domCartTotal = document.getElementById("cart-total-price");
const domCartBadge = document.getElementById("cart-count-badge");
const domDrawerCount = document.getElementById("drawer-count");
const domCheckoutBtn = document.getElementById("checkout-trigger-btn");

const domGlobalModal = document.getElementById("global-modal");
const domModalTitle = document.getElementById("modal-title");
const domModalContent = document.getElementById("modal-content");

// Initialize Application Context
// Update this section so it syncs your layout on launch
document.addEventListener("DOMContentLoaded", () => {
  initializeEventListeners();
  fetchCatalogMatrix().then(() => {
    // Run through every product in the cart and restore its counter buttons
    Object.keys(shoppingCart).forEach(productId => {
      synchronizeInterfaceState(productId);
    });
  });
});

function initializeEventListeners() {
  document.getElementById("open-cart-btn").addEventListener("click", toggleCartDrawer);
  document.getElementById("close-cart-btn").addEventListener("click", toggleCartDrawer);
  domCartOverlay.addEventListener("click", toggleCartDrawer);
  document.getElementById("close-modal-btn").addEventListener("click", closeModalWindow);
  domCheckoutBtn.addEventListener("click", displayCheckoutFormModal);
}

// Fetch Catalog Matrix Matrix from Static JSON Asset
async function fetchCatalogMatrix() {
  try {
    const response = await fetch("products.json");
    productsData = await response.json();
    renderProductGrid();
  } catch (err) {
    domProductsGrid.innerHTML = `<div class="error">Failed loading product inventory.</div>`;
  }
}

// Render Core Interface Layout
function renderProductGrid() {
  domProductsGrid.innerHTML = "";
  
  productsData.forEach(product => {
    activeImageIndices[product.id] = 0; // Initialize image index tracking
    const priceToDisplay = product.discountPrice ? product.discountPrice : product.normalPrice;
    const saveDifference = product.discountPrice ? product.normalPrice - product.discountPrice : 0;
    
    const cardElement = document.createElement("div");
    cardElement.className = "product-card";
    cardElement.innerHTML = `
      ${product.discountPrice ? `<span class="discount-tag">Save ₦${saveDifference.toLocaleString()}</span>` : ''}
      <button class="info-icon-btn" data-id="${product.id}"><i class="fas fa-info-circle"></i></button>
      
      <div class="image-slider-box" id="slider-${product.id}">
        <img src="${product.images[0]}" alt="${product.name}" id="img-${product.id}">
        ${product.images.length > 1 ? `
          <div class="slider-nav">
            <button class="nav-arrow prev" data-id="${product.id}"><i class="fas fa-chevron-left"></i></button>
            <button class="nav-arrow next" data-id="${product.id}"><i class="fas fa-chevron-right"></i></button>
          </div>
        ` : ''}
      </div>

      <div class="prod-info-wrap">
        <h3 class="prod-name">${product.name}</h3>
        <div class="price-row">
          <span class="cur-price">₦${priceToDisplay.toLocaleString()}</span>
          ${product.discountPrice ? `<span class="old-price">₦${product.normalPrice.toLocaleString()}</span>` : ''}
        </div>
      </div>

      <div class="action-area" id="action-box-${product.id}">
        <button class="init-add-btn" data-id="${product.id}">Add To Cart</button>
      </div>
    `;
    domProductsGrid.appendChild(cardElement);
  });

  registerDynamicCardListeners();
}

function registerDynamicCardListeners() {
  // Description modal trigger clicks
  document.querySelectorAll(".info-icon-btn").forEach(btn => {
    btn.addEventListener("click", (e) => {
      const pid = e.currentTarget.dataset.id;
      const targetItem = productsData.find(p => p.id === pid);
      openModalWindow(targetItem.name, `<p style="line-height:1.6; color:#333;">${targetItem.description}</p>`);
    });
  });

  // Base Add To Cart clicks
  document.querySelectorAll(".init-add-btn").forEach(btn => {
    btn.addEventListener("click", (e) => {
      const pid = e.currentTarget.dataset.id;
      updateCartQuantity(pid, 1);
    });
  });

  // Mult-image carousel navigation slider button listeners
  document.querySelectorAll(".nav-arrow").forEach(arrow => {
    arrow.addEventListener("click", (e) => {
      e.stopPropagation();
      const pid = e.currentTarget.dataset.id;
      const targetItem = productsData.find(p => p.id === pid);
      const isNext = e.currentTarget.classList.contains("next");
      
      if(isNext) {
        activeImageIndices[pid] = (activeImageIndices[pid] + 1) % targetItem.images.length;
      } else {
        activeImageIndices[pid] = (activeImageIndices[pid] - 1 + targetItem.images.length) % targetItem.images.length;
      }
      document.getElementById(`img-${pid}`).src = targetItem.images[activeImageIndices[pid]];
    });
  });
}

// Update Cart Quantity Engine
function updateCartQuantity(productId, dynamicStep) {
  const targetItem = productsData.find(p => p.id === productId);
  const activeCount = shoppingCart[productId] ? shoppingCart[productId].quantity : 0;
  const targetCount = activeCount + dynamicStep;

  if (targetCount <= 0) {
    delete shoppingCart[productId];
  } else {
    shoppingCart[productId] = {
      name: targetItem.name,
      price: targetItem.discountPrice ? targetItem.discountPrice : targetItem.normalPrice,
      image: targetItem.images[0],
      quantity: targetCount
    };
  }

  // 🔥 ADD THIS LINE: Save the updated cart state to local storage
  localStorage.setItem("wristwatch_cart", JSON.stringify(shoppingCart));

  synchronizeInterfaceState(productId);
}

// State Synchronization Sync Logic
function synchronizeInterfaceState(productId) {
  const currentQuantity = shoppingCart[productId] ? shoppingCart[productId].quantity : 0;
  const targetActionArea = document.getElementById(`action-box-${productId}`);

  // Sync state controls inside grid cells
  if (targetActionArea) {
    if (currentQuantity > 0) {
      targetActionArea.innerHTML = `
        <div class="counter-engine">
          <button class="step-btn minus" data-id="${productId}">-</button>
          <span class="qty-readout">${currentQuantity}</span>
          <button class="step-btn plus" data-id="${productId}">+</button>
        </div>
      `;
      // Attach click events to the counter controls instantly
      targetActionArea.querySelector(".minus").addEventListener("click", () => updateCartQuantity(productId, -1));
      targetActionArea.querySelector(".plus").addEventListener("click", () => updateCartQuantity(productId, 1));
    } else {
      targetActionArea.innerHTML = `<button class="init-add-btn" data-id="${productId}">Add To Cart</button>`;
      targetActionArea.querySelector(".init-add-btn").addEventListener("click", () => updateCartQuantity(productId, 1));
    }
  }

  // Calculate totals
  let totalCount = 0;
  let runningTotalPrice = 0;
  Object.values(shoppingCart).forEach(entry => {
    totalCount += entry.quantity;
    runningTotalPrice += (entry.price * entry.quantity);
  });

  // Update DOM components
  domCartBadge.innerText = totalCount;
  domDrawerCount.innerText = totalCount;
  domCartTotal.innerText = `₦${runningTotalPrice.toLocaleString()}`;
  domCheckoutBtn.disabled = totalCount === 0;

  renderCartDrawerItems();
}

// Render items mapping inside checkout sidebar drawer 
function renderCartDrawerItems() {
  domCartItems.innerHTML = "";
  const entries = Object.entries(shoppingCart);

  if (entries.length === 0) {
    domCartItems.innerHTML = `<div style="text-align:center; padding:40px 0; color:#75757a;"><i class="fas fa-shopping-basket" style="font-size:32px; margin-bottom:8px;"></i><p>Your cart is empty</p></div>`;
    return;
  }

  entries.forEach(([id, item]) => {
    const itemRow = document.createElement("div");
    itemRow.className = "drawer-item-row";
    itemRow.innerHTML = `
      <img src="${item.image}" alt="${item.name}">
      <div class="drawer-item-details">
        <antity} × ₦${item.price.toLocaleString()}</span>
      </div>
      <span style="font-weight:bold; font-size:13px;">₦${(item.price * item.quantity).toLocaleString()}</span>
    `;
    domCartItems.appendChild(itemRow);
  });
}

function toggleCartDrawer() {
  domCartDrawer.classList.toggle("open");
  domCartOverlay.classList.toggle("open");
}

// Global Custom Modals Subsystems Engine
function openModalWindow(title, markupContent) {
  domModalTitle.innerText = title;
  domModalContent.innerHTML = markupContent;
  domGlobalModal.classList.add("open");
}

function closeModalWindow() {
  domGlobalModal.classList.remove("open");
}

// Construct and Inject Form Layout inside Shared Modal
function displayCheckoutFormModal() {
  toggleCartDrawer(); // Hide sidebar drawer

  const checkoutFormHTML = `
    <form class="checkout-form" id="order-submission-form">
      <div class="form-group">
        <label for="cust-name">Full Name</label>
        <input type="text" id="cust-name" placeholder="e.g. John Doe" required>
      </div>
      <div class="form-group">
        <label for="cust-phone">Phone Number</label>
        <input type="tel" id="cust-phone" placeholder="e.g. 08012345678" required>
      </div>
      <div class="form-group">
        <label for="cust-address">Delivery Address</label>
        <textarea id="cust-address" rows="3" placeholder="Street Name, City, State" required></textarea>
      </div>
      <button type="submit" class="form-submit-btn">Place Order Now</button>
    </form>
  `;
  openModalWindow("Delivery Details", checkoutFormHTML);

  // Hook submit process interceptor link
  document.getElementById("order-submission-form").addEventListener("submit", handleOrderCheckoutProcessing);
}

// Process data payload out directly to Firebase database reference node endpoint
async function handleOrderCheckoutProcessing(e) {
  e.preventDefault();
  
  const submitButton = e.target.querySelector(".form-submit-btn");
  submitButton.innerText = "Processing order...";
  submitButton.disabled = true;

  let grandTotal = 0;
  const clearItemsPayload = Object.entries(shoppingCart).map(([id, data]) => {
    grandTotal += (data.price * data.quantity);
    return {
      productId: id,
      name: data.name,
      price: data.price,
      quantity: data.quantity
    };
  });

    const completeOrderPayload = {
    customer: {
        fullName: document.getElementById("cust-name").value.trim(),
        phone: document.getElementById("cust-phone").value.trim(),
        address: document.getElementById("cust-address").value.trim()
    },
    items: clearItemsPayload,
    grandTotal: grandTotal,
    status: "pending", // <-- Added state tracking field
    timestamp: Date.now()
    };

  try {
    // Write out the payload object structured mapping data directly via Firebase push rules
    // Inside your successful checkout logic:
    await push(ref(db, 'orders'), completeOrderPayload);

    // 🔥 ADD THIS LINE: Wipe browser local storage since the order is complete
    localStorage.removeItem("wristwatch_cart");

    Object.keys(shoppingCart).forEach(id => {
    delete shoppingCart[id];
    synchronizeInterfaceState(id);
    });

    openModalWindow("Order Success", `
      <div style="text-align:center; padding:10px 0;">
        <i class="fas fa-check-circle" style="color:#4caf50; font-size:48px; margin-bottom:12px;"></i>
        <p style="font-size:16px; font-weight:bold; margin-bottom:6px;">Thank you for your order!</p>
        <p style="color:#75757a; font-size:13px;">Your order has been routed instantly to our admin processing dashboard queue log pipeline.</p>
      </div>
    `);
  } catch (error) {
    alert("Transaction delivery failed. Check network connection paths configuration parameters.");
    submitButton.innerText = "Place Order Now";
    submitButton.disabled = false;
  }
}