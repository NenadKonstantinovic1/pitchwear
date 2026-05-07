const DATA_JSON_URL = "assets/data/data.json";
const KITS_PAGE_SIZE = 6;
const THEME_STORAGE_KEY = "pitchwear-theme";
const TOPBAR_ROTATE_MS = 3500;
const TOPBAR_FADE_MS = 220;
const CART_STORAGE_KEY = "pitchwear-cart";
const CART_ITEM_LIMIT = 5; //allowed amount for each product in the cart
const CART_TOTAL_ITEM_LIMIT = 10; //allowed total amount of products in the cart
const DISCOUNT_MIN_ITEMS = 3; //minmum amount of items required for a discount
const DISCOUNT_RATE = 0.3; //30% off
const FREE_SHIPPING_MIN_ITEMS = 5; //minmum amount of items required for free shipping
const SHIPPING_PER_KIT_EUR = 5; //shipping amount per kit (in euros)
const CHECKOUT_ETA_DAYS = 5;

let kitsSource = [];
let kitsCatalog = [];
let kitsVisibleCount = 0;
let topbarIntervalId = null;


//geting the image source for the kit card
function kitImageSrc(kit) {
  return `assets/img/kits/${kit.imageName}.jpg`;
}

//geting the sizes label for the kit card 
function sizesLabel(product) {
  let sizes = product.sizesInStock;
  if (sizes.length > 0) {
    return sizes.join(", ");
  }
  return "No sizes available";
}

//creating the kit card for each kit in the catalog
function createKitCard(kit) {
  let kitId = kit.id;
  let clubName = kit.club.name;
  let leagueName = kit.club.league.name;
  let product = kit.product;
  let kitType = product.kitType;
  let season = product.seasonLabel;
  let sizes = sizesLabel(product);
  let priceLabel = `${kit.price} EUR`;
  let inStock = kit.availability;
  let badgeClass = inStock ? "text-bg-success" : "text-bg-secondary";
  let badgeText = inStock ? "In stock" : "Not available";
  let kitTypeLabel =
    kitType.charAt(0).toUpperCase() + kitType.slice(1).toLowerCase();

  let article = document.createElement("article");
  article.className = "col-12 col-sm-6 col-lg-4";

  article.innerHTML = `
    <div class="card kit-card h-100 shadow-sm border-0">
      <div class="card-body d-flex flex-column">
        <div class="d-flex justify-content-between align-items-start gap-2 mb-2">
          <h2 class="h5 card-title mb-0">${clubName}</h2>
          <span class="badge ${badgeClass}">${badgeText}</span>
        </div>
        <p class="small mb-2">${leagueName}</p>
        <p class="mb-3"><span class="small text-secondary">${kitTypeLabel}</span>
          <span class="small"> - ${season}</span></p>
        <p class="small mb-3"><strong>Sizes:</strong> ${sizes}</p>
        <div class="mt-auto w-100 pt-2">
          <p class="h5 mb-3">${priceLabel}</p>
          ${inStock ? `<button type="button" class="btn btn-teal kit-add-to-cart-btn w-100" data-kit-id="${kitId}">
            Add to cart
          </button>` : `<button type="button" class="btn btn-teal kit-add-to-cart-btn w-100" disabled>
            Can't be added to cart
          </button>`}
        </div>
      </div>
    </div>
  `;

  let card = article.querySelector(".card");
  let cardImage = document.createElement("img");
  cardImage.className = "card-img-top kit-card-img";
  cardImage.src = kitImageSrc(kit);
  cardImage.alt = `${clubName} - ${kitType} - ${season}`;
  cardImage.width = 600;
  cardImage.height = 420;
  card.insertBefore(cardImage, card.firstChild);
  return article;
}

//adding the kit cards to the row
function appendKitsToRow(row, count) {
  let added = [];
  let end = Math.min(kitsVisibleCount + count, kitsCatalog.length);
  for(let i = kitsVisibleCount; i < end; i++) {
    let article = createKitCard(kitsCatalog[i]);
    added.push(article);
    row.appendChild(article);
  }
  kitsVisibleCount = end;
}

//populating the league filter
function populateLeagueFilter(kits) {
  let sel = document.getElementById("kitLeagueFilter");
  if (!sel) return;
  let previousValue = sel.value;
  let leagueNames = [];

  for(let i = 0; i < kits.length; i++) {
    let name = kits[i].club.league.name;
    if(name && !leagueNames.includes(name)) {
      leagueNames.push(name);
    }
  }

  leagueNames.sort((a, b) => a.localeCompare(b));
  sel.replaceChildren();
  sel.add(new Option("All leagues", "all"));
  for (let i = 0; i < leagueNames.length; i++) {
    sel.add(new Option(leagueNames[i], leagueNames[i]));
  }
  sel.value = leagueNames.includes(previousValue) ? previousValue : "all";
}

//populating the filtered and sorted list of kits
function populateFilteredSortedList() {
  let searchEl = document.getElementById("kitSearchInput");
  let sortEl = document.getElementById("kitSortSelect");
  let typeEl = document.getElementById("kitTypeFilter");
  let leagueEl = document.getElementById("kitLeagueFilter");
  let inStockOnlyEl = document.getElementById("kitInStockOnly");
  let recommendsBtn = document.getElementById("recommendsBtn");

  let searchVal = searchEl.value.trim().toLowerCase();
  let sortVal = sortEl.value;
  let typeFilter = typeEl.value;
  let leagueFilter = leagueEl.value;
  let inStockOnly = inStockOnlyEl && inStockOnlyEl.checked;
  let adminsChoiceOnly =
    recommendsBtn && recommendsBtn.getAttribute("aria-pressed") === "true";

  let list = kitsSource.filter(kit => {
    if (adminsChoiceOnly && kit.adminsChoice !== true) {
      return false;
    }
    if (inStockOnly && !kit.availability) {
      return false;
    }
    if (typeFilter !== "all") {
      let kt = kit.product.kitType.toLowerCase();
      if (kt !== typeFilter) {
        return false;
      }
    }
    if (leagueFilter !== "all") {
      if (kit.club.league.name !== leagueFilter) {
        return false;
      }
    }
    if (searchVal) {
      let club = kit.club.name.toLowerCase();
      let league = kit.club.league.name.toLowerCase();
      let kitType = kit.product.kitType.toLowerCase();
      if (!club.includes(searchVal) && !league.includes(searchVal) && !kitType.includes(searchVal)) {
        return false;
      }
    }
    return true;
  });

  let sorted = list.slice();
  if (sortVal === "price-asc") {
    sorted.sort((a, b) => {
      return a.price - b.price;
    });
  } else if (sortVal === "price-desc") {
    sorted.sort((a, b) => {
      return b.price - a.price;
    });
  } else if (sortVal === "club-az") {
    sorted.sort((a, b) => {
      return a.club.name.localeCompare(b.club.name);
    });
  } else if (sortVal === "club-za") {
    sorted.sort((a, b) => {
      return b.club.name.localeCompare(a.club.name);
    });
  }
  return sorted;
}

//rendering the kits
function renderKits() {
  let row = document.getElementById("kitsCatalogRow");
  if (!row) {
    return;
  }

  row.replaceChildren();
  kitsVisibleCount = 0;
  kitsCatalog = populateFilteredSortedList();

  if (kitsCatalog.length === 0) {
    row.innerHTML =
      '<p class="col-12 text-center no-kits-message">No kits match your filters.</p>';
    updateKitsLoadMore();
    updateKitsDisplayedCount();
    return;
  }

  appendKitsToRow(row, KITS_PAGE_SIZE);
  updateKitsLoadMore();
  updateKitsDisplayedCount();
}

//resets the catalog controls when the "clear" button is clicked
function resetCatalogControls() {
  let search = document.getElementById("kitSearchInput");
  if (search) {
    search.value = "";
  }
  let sort = document.getElementById("kitSortSelect");
  if (sort) {
    sort.value = "default";
  }
  let type = document.getElementById("kitTypeFilter");
  if (type) {
    type.value = "all";
  }
  let league = document.getElementById("kitLeagueFilter");
  if (league) {
    league.value = "all";
  }
  let inStockOnly = document.getElementById("kitInStockOnly");
  if (inStockOnly) {
    inStockOnly.checked = false;
  }
  let recommendsBtn = document.getElementById("recommendsBtn");
  if (recommendsBtn) {
    recommendsBtn.setAttribute("aria-pressed", "false");
    recommendsBtn.textContent = "Show our recommendations";
  }
  renderKits();
}

//initializes the catalog toolbar, then resets the catalog when the changes are made to the controls
function initCatalogToolbar() {
  let toolbar = document.getElementById("kitsCatalogToolbar");
  if (!toolbar) {
    return;
  }

  let search = document.getElementById("kitSearchInput");
  let sort = document.getElementById("kitSortSelect");
  let type = document.getElementById("kitTypeFilter");
  let league = document.getElementById("kitLeagueFilter");
  let clearBtn = document.getElementById("kitClearFiltersBtn");
  let inStockOnly = document.getElementById("kitInStockOnly");
  let recommendsBtn = document.getElementById("recommendsBtn");

  if (search) {
    search.addEventListener("input", renderKits);
  }
  if (sort) {
    sort.addEventListener("change", renderKits);
  }
  if (type) {
    type.addEventListener("change", renderKits);
  }
  if (league) {
    league.addEventListener("change", renderKits);
  }
  if (inStockOnly) {
    inStockOnly.addEventListener("change", renderKits);
  }
  if (recommendsBtn) {
    recommendsBtn.addEventListener("click", () => {
      let next = recommendsBtn.getAttribute("aria-pressed") === "true" ? false : true;
      recommendsBtn.setAttribute("aria-pressed", next ? "true" : "false");
      recommendsBtn.textContent = next ? "Hide our recommendations" : "Show our recommendations";
      renderKits();
    });
  }
  if (clearBtn) {
    clearBtn.addEventListener("click", resetCatalogControls);
  }
}

//updating the load more button after its been clicked (if there are more kits to load)
function updateKitsLoadMore() {
  let wrap = document.getElementById("kitsLoadMoreWrap");
  if (!wrap) {
    return;
  }
  if (kitsVisibleCount < kitsCatalog.length) {
    wrap.classList.remove("d-none");
    wrap.setAttribute("aria-hidden", "false");
  } else {
    wrap.classList.add("d-none");
    wrap.setAttribute("aria-hidden", "true");
  }
}

//updating the count of kits displayed
function updateKitsDisplayedCount() {
  let el = document.getElementById("kitsDisplayedCount");
  if (!el) {
    return;
  }
  let total = kitsCatalog.length;
  let shown = kitsVisibleCount;
  if (total === 0) {
    el.textContent = "0 kits displayed";
    return;
  }
  if (shown < total) {
    el.textContent = `Showing ${shown} of ${total} kits`;
  } else {
    el.textContent = `${total} kit${total === 1 ? "" : "s"} displayed`;
  }
}

//showing the error message when the kits data is not loaded
function showKitsError(message) {
  let row = document.getElementById("kitsCatalogRow");
  if (!row) {
    return;
  }
  kitsSource = [];
  kitsCatalog = [];
  kitsVisibleCount = 0;
  let wrap = document.getElementById("kitsLoadMoreWrap");
  if (wrap) {
    wrap.classList.add("d-none");
    wrap.setAttribute("aria-hidden", "true");
  }
  row.innerHTML = "";
  let alertDiv = document.createElement("div");
  alertDiv.className = "col-12 alert alert-danger";
  // alertDiv.setAttribute("role", "alert");
  alertDiv.textContent = message || "Could not load kits data.";
  row.appendChild(alertDiv);
  updateKitsDisplayedCount();
}

//getting the cart from localstorage
function getCart() {
  try {
    let data = localStorage.getItem(CART_STORAGE_KEY);
    let cartData = data ? JSON.parse(data) : {};
    if (!cartData || typeof cartData !== "object") {
      return {};
    }
    return cartData;
  } catch {
    return {};
  }
}

//saving the cart to localstorage
function saveCart(cart) {
  localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
}

//adding a kit to the cart, after a user clicks the "Add to cart" button
function addKitToCart(kitId) {
  if (kitId == null) {
    return;
  }
  let totalItems = getCartItemsCount();
  if (totalItems >= CART_TOTAL_ITEM_LIMIT) {
    return;
  }
  let key = String(kitId);
  let cart = getCart();
  let currentQty = Number(cart[key] ?? 0);
  if (currentQty >= CART_ITEM_LIMIT) {
    return;
  }
  cart[key] = currentQty + 1;
  saveCart(cart);
}

//removing one kit from the cart
function removeOneFromCart(kitId) {
  if (kitId == null) {
    return;
  }
  let key = String(kitId);
  let cart = getCart();
  let currentQty = Number(cart[key] ?? 0);
  if (currentQty <= 1) {
    delete cart[key];
  } else {
    cart[key] = currentQty - 1;
  }
  saveCart(cart);
}

//removing all kits from the cart
function removeAllFromCart(kitId) {
  if (kitId == null) {
    return;
  }
  let key = String(kitId);
  let cart = getCart();
  if (key in cart) {
    delete cart[key];
    saveCart(cart);
  }
}

//geting the count of items in the cart
function getCartItemsCount() {
  let cart = getCart();
  return Object.values(cart).reduce((sum, qty) => sum + Math.max(0, Number(qty) || 0), 0);
}

//formating the value to euro
function formatEuro(value) {
  let n = Number(value ?? 0);
  return `${n.toFixed(2)} EUR`;
}

function isValidCheckoutName(value) {
  return /^[\p{L}][\p{L}\s'-]{1,49}$/u.test(value);
}

function formatKitTypeLabel(value) {
  let raw = String(value ?? "").trim().toLowerCase();
  if (!raw) {
    return "";
  }
  return raw.charAt(0).toUpperCase() + raw.slice(1);
}

//building the cart rows
function buildCartRows() {
  let cart = getCart();
  let entries = Object.entries(cart)
    .map(([id, qty]) => ({ id: Number(id), qty: Number(qty) }))
    .filter((entry) => Number.isFinite(entry.id) && Number.isFinite(entry.qty) && entry.qty > 0);

  return entries
    .map((entry) => {
      let kit = kitsSource.find((k) => Number(k.id) === entry.id);
      if (!kit) {
        return null;
      }
      let unitPrice = Number(kit.price ?? 0);
      let quantity = Math.min(entry.qty, CART_ITEM_LIMIT);
      let lineTotal = unitPrice * quantity;
      return {
        id: entry.id,
        name: kit.club?.name ?? `Kit ${entry.id}`,
        type: kit.product?.kitType ?? "",
        season: kit.product?.seasonLabel ?? "",
        quantity,
        unitPrice,
        lineTotal,
      };
    })
    .filter(Boolean);
}

//rendering the cart
function renderCart() {
  let emptyState = document.getElementById("cartEmptyState");
  let body = document.getElementById("cartItemsBody");
  let subtotalEl = document.getElementById("cartSubtotal");
  let totalEl = document.getElementById("cartTotal");
  let shippingEl = document.getElementById("cartShipping");
  let discountEl = document.getElementById("cartDiscount");
  let checkoutBtn = document.getElementById("checkoutBtn");
  let checkoutHint = document.getElementById("checkoutHint");
  let checkoutWrap = document.getElementById("checkoutFormWrap");
  let checkoutSuccess = document.getElementById("checkoutFormSuccess");
  let checkoutErrors = document.getElementById("checkoutFormErrors");

  if (!body || !subtotalEl || !totalEl || !shippingEl || !discountEl || !checkoutBtn) {
    return;
  }

  let rows = buildCartRows();
  let subtotal = rows.reduce((sum, row) => sum + row.lineTotal, 0);
  let itemCount = rows.reduce((sum, row) => sum + row.quantity, 0);
  let discount = itemCount >= DISCOUNT_MIN_ITEMS ? subtotal * DISCOUNT_RATE : 0;
  let shipping = itemCount >= FREE_SHIPPING_MIN_ITEMS ? 0 : itemCount * SHIPPING_PER_KIT_EUR;
  let total = subtotal - discount + shipping;

  body.replaceChildren();

  if (rows.length === 0) {
    if (emptyState) {
      emptyState.classList.remove("d-none");
    }
    body.classList.add("d-none");
    subtotalEl.textContent = formatEuro(0);
    totalEl.textContent = formatEuro(0);
    shippingEl.textContent = "-";
    discountEl.textContent = "-";
    checkoutBtn.disabled = true;
    checkoutBtn.classList.remove("text-white");
    if (checkoutHint) {
      checkoutHint.classList.remove("d-none");
    }
    if (checkoutWrap) {
      checkoutWrap.classList.add("d-none");
    }
    if (checkoutSuccess) {
      checkoutSuccess.classList.add("d-none");
    }
    if (checkoutErrors) {
      checkoutErrors.classList.add("d-none");
      checkoutErrors.innerHTML = "";
    }
    updateCartBadge();
    return;
  }

  if (emptyState) {
    emptyState.classList.add("d-none");
  }
  body.classList.remove("d-none");

  rows.forEach((row) => {
    let addOneDisabled = row.quantity >= CART_ITEM_LIMIT || itemCount >= CART_TOTAL_ITEM_LIMIT;
    let line = document.createElement("div");
    line.className = "border rounded p-3 mb-3";
    line.innerHTML = `
      <div class="d-flex justify-content-between align-items-start gap-3">
        <div>
          <h3 class="h6 mb-1">${row.name}</h3>
          <p class="small mb-0">${formatKitTypeLabel(row.type)} - ${row.season}</p>
        </div>
        <div class="text-end">
          <p class="small mb-1">Qty: ${row.quantity} / ${CART_ITEM_LIMIT}</p>
          <p class="small mb-0">${formatEuro(row.unitPrice)} each</p>
          <p class="fw-semibold mb-0">${formatEuro(row.lineTotal)}</p>
          <div class="mt-2 d-flex flex-wrap gap-2 justify-content-end">
            <button type="button" class="btn btn-sm btn-teal"${
              addOneDisabled ? " disabled" : ""
            } data-cart-add-one="${row.id}">
              Add one
            </button>
            <button type="button" class="btn btn-sm btn-outline-secondary" data-cart-remove-one="${row.id}">
              Remove one
            </button>
            <button type="button" class="btn btn-sm btn-outline-danger" data-cart-remove-all="${row.id}">
              Remove all
            </button>
          </div>
        </div>
      </div>
    `;
    body.appendChild(line);
  });

  subtotalEl.textContent = formatEuro(subtotal);
  totalEl.textContent = formatEuro(total);
  shippingEl.textContent =
    shipping <= 0 ? "Free" : formatEuro(shipping);
  discountEl.textContent = formatEuro(discount);
  checkoutBtn.disabled = false;
  if (checkoutHint) {
    checkoutHint.classList.add("d-none");
  }
  updateCartBadge();
}

//displays the checkout errors (if there are any)
function showCheckoutErrors(messages) {
  let box = document.getElementById("checkoutFormErrors");
  if (!box) {
    return;
  }
  if (!messages.length) {
    box.classList.add("d-none");
    box.innerHTML = "";
    return;
  }
  box.classList.remove("d-none");
  box.innerHTML =
    "<ul class=\"mb-0 ps-3\">" +
    messages.map((m) => `<li>${escapeHtml(m)}</li>`).join("") +
    "</ul>";
}

//initializes the checkout form
function initCheckoutForm() {
  let checkoutBtn = document.getElementById("checkoutBtn");
  let wrap = document.getElementById("checkoutFormWrap");
  let form = document.getElementById("checkoutForm");
  let clearBtn = document.getElementById("clearCheckoutBtn");
  let success = document.getElementById("checkoutFormSuccess");
  if (!checkoutBtn || !wrap || !form || form.dataset.bound === "1") {
    return;
  }
  form.dataset.bound = "1";

  checkoutBtn.addEventListener("click", () => {
    if (checkoutBtn.disabled) {
      return;
    }
    wrap.classList.remove("d-none");
    showCheckoutErrors([]);
    if (success) {
      success.classList.add("d-none");
    }
    wrap.scrollIntoView({ behavior: "smooth", block: "nearest" });
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    let name = (form.querySelector("#checkoutName").value ?? "").trim();
    let surname = (form.querySelector("#checkoutSurname").value ?? "").trim();
    let address = (form.querySelector("#checkoutAddress").value ?? "").trim();
    let country = (form.querySelector("#checkoutCountry").value ?? "").trim();
    let city = (form.querySelector("#checkoutCity").value ?? "").trim();
    let postalCode = (form.querySelector("#checkoutPostalCode").value ?? "").trim();
    let cardType = form.querySelector('input[name="checkoutCardType"]:checked')?.value ?? "";
    let cardNumberRaw = (form.querySelector("#checkoutCardNumber").value ?? "").trim();
    let cardNumber = cardNumberRaw.replace(/\s+/g, "");
    let cardCvc = (form.querySelector("#checkoutCardCvc").value ?? "").trim();
    let errors = [];

    if (!isValidCheckoutName(name)) {
      errors.push("Enter a valid name (2-50 letters).");
    }
    if (!isValidCheckoutName(surname)) {
      errors.push("Enter a valid surname (2-50 letters).");
    }
    if (address.length < 5 || address.length > 120) {
      errors.push("Enter a valid address (5-120 characters).");
    }
    if (country.length < 2 || country.length > 60) {
      errors.push("Enter a valid country.");
    }
    if (city.length < 2 || city.length > 60) {
      errors.push("Enter a valid city.");
    }
    if (!/^[A-Za-z0-9 -]{3,12}$/.test(postalCode)) {
      errors.push("Enter a valid postal code.");
    }
    if (!cardType) {
      errors.push("Select a card type.");
    }
    if (!/^\d{13,19}$/.test(cardNumber)) {
      errors.push("Enter a valid card number (13-19 digits).");
    }
    if (!/^\d{3,4}$/.test(cardCvc)) {
      errors.push("Enter a valid CVC (3-4 digits).");
    }

    showCheckoutErrors(errors);
    if (errors.length > 0) {
      if (success) {
        success.classList.add("d-none");
      }
      return;
    }

    if (success) {
      success.textContent = `Checkout submitted successfully. Estimated arrival: ${CHECKOUT_ETA_DAYS} days.`;
      success.classList.remove("d-none");
    }
    form.reset();
  });

  if (clearBtn) {
    clearBtn.addEventListener("click", () => {
      form.reset();
      showCheckoutErrors([]);
      if (success) {
        success.classList.add("d-none");
      }
    });
  }
}

//initializing the cart actions, whenever a user clicks on a button in the cart
function initCartActions() {
  if (document.body.dataset.cartActionsBound === "1") {
    return;
  }
  document.body.dataset.cartActionsBound = "1";

  function findActionButton(startNode) {
    let node = startNode;
    while (node && node !== document.body) {
      if (
        node.nodeType === 1 &&
        node.tagName === "BUTTON" &&
        (
          node.classList.contains("kit-add-to-cart-btn") ||
          node.hasAttribute("data-cart-add-one") ||
          node.hasAttribute("data-cart-remove-one") ||
          node.hasAttribute("data-cart-remove-all")
        )
      ) {
        return node;
      }
      node = node.parentElement;
    }
    return null;
  }

  document.body.addEventListener("click", (event) => {
    let actionBtn = findActionButton(event.target);
    if (!actionBtn) {
      return;
    }

    if (actionBtn.classList.contains("kit-add-to-cart-btn") && actionBtn.dataset.kitId) {
      addKitToCart(actionBtn.dataset.kitId);
      updateCartBadge();
      if (currentPageFilename() === "cart.html") {
        renderCart();
      }
      return;
    }

    if (actionBtn.dataset.cartAddOne && !actionBtn.disabled) {
      addKitToCart(actionBtn.dataset.cartAddOne);
      updateCartBadge();
      renderCart();
      return;
    }

    if (actionBtn.dataset.cartRemoveOne) {
      removeOneFromCart(actionBtn.dataset.cartRemoveOne);
      updateCartBadge();
      renderCart();
      return;
    }

    if (actionBtn.dataset.cartRemoveAll) {
      removeAllFromCart(actionBtn.dataset.cartRemoveAll);
      updateCartBadge();
      renderCart();
    }
  });
}

//geting the current page filename
function currentPageFilename() {
  let segment = window.location.pathname.split("/").pop();
  if (!segment || segment === "") {
    return "index.html";
  }
  return segment;
}

//geting the href for the navigation item
function navigationHref(entry) {
  let base = entry.filename;
  let ext = entry.extension;
  return `${base}${ext}`;
}

//rendering the navigation
function renderNavigation(navigationItems) {
  let ul = document.getElementById("siteNavbarNav");
  if (!ul) {
    return;
  }

  ul.replaceChildren();

  let page = currentPageFilename();
  let items = navigationItems;

  items.forEach(entry => {
    let href = navigationHref(entry);
    let li = document.createElement("li");
    li.className = "nav-item";
    if (href === page) {
      li.classList.add("active");
    }
    let a = document.createElement("a");
    a.className = "nav-link";
    a.href = href;
    a.textContent = entry.name;
    li.appendChild(a);
    ul.appendChild(li);
  });

  let cartLi = document.createElement("li");
  cartLi.className = "nav-item";
  if (page === "cart.html") {
    cartLi.classList.add("active");
  }
  let cartA = document.createElement("a");
  cartA.className = "nav-link position-relative";
  cartA.href = "cart.html";
  let cartIcon = document.createElement("i");
  cartIcon.className = "fas fa-shopping-cart";
  cartIcon.setAttribute("aria-hidden", "true");
  let cartCount = document.createElement("span");
  cartCount.id = "cartCountBadge";
  cartCount.className = "cart-count-badge d-none";
  cartCount.textContent = "0";
  cartA.appendChild(cartIcon);
  cartA.appendChild(document.createTextNode(" Cart"));
  cartA.appendChild(cartCount);
  cartLi.appendChild(cartA);
  ul.appendChild(cartLi);

  let toggleLi = document.createElement("li");
  toggleLi.className = "nav-item d-flex align-items-center";
  let toggleBtn = document.createElement("button");
  toggleBtn.type = "button";
  toggleBtn.id = "themeToggleBtn";
  toggleBtn.className = "btn btn-sm btn-teal";
  toggleBtn.setAttribute("aria-label", "Toggle dark mode");
  toggleBtn.textContent = "Dark mode";
  toggleBtn.addEventListener("click", toggleTheme);
  toggleLi.appendChild(toggleBtn);
  ul.appendChild(toggleLi);

  updateThemeToggleLabel();
  updateCartBadge();
}

//updating the cart badge
function updateCartBadge() {
  let badge = document.getElementById("cartCountBadge");
  if (!badge) {
    return;
  }
  let count = getCartItemsCount();
  badge.textContent = String(count);
  if (count > 0) {
    badge.classList.remove("d-none");
  } else {
    badge.classList.add("d-none");
  }
}

//geting the line for the topbar
function topbarLine(item) {
  let label = item.type;
  let value = item.content;
  if (!label && !value) {
    return "";
  }
  if (!label) {
    return value;
  }
  if (!value) {
    return label;
  }
  return `${label}: ${value}`;
}

//rendering the topbar
function renderTopBar(topbarItems) {
  let topBarContent = document.getElementById("topBarContent");
  if (!topBarContent) {
    return;
  }

  if (topbarIntervalId !== null) {
    window.clearInterval(topbarIntervalId);
    topbarIntervalId = null;
  }

  topBarContent.replaceChildren();
  topBarContent.classList.add("top-bar-content");
  let items = topbarItems;
  if (items.length === 0) {
    return;
  }


  let arrowLeft = document.createElement("i");
  arrowLeft.className = "fas fa-caret-left top-bar-arrow arrows";
  arrowLeft.setAttribute("aria-hidden", "true");
  topBarContent.appendChild(arrowLeft);


  let line = document.createElement("p");
  line.className = "top-bar-text text-center text-white mb-0";
  topBarContent.appendChild(line);

  let arrowRight = document.createElement("i");
  arrowRight.className = "fas fa-caret-right top-bar-arrow arrows";
  arrowRight.setAttribute("aria-hidden", "true");
  topBarContent.appendChild(arrowRight);

  let index = 0;
  let fadeTimeoutId = null;

  function renderIndex(nextIndex, withFade) {
    if (fadeTimeoutId !== null) {
      window.clearTimeout(fadeTimeoutId);
      fadeTimeoutId = null;
    }
    let normalized = (nextIndex + items.length) % items.length;
    if (!withFade) {
      index = normalized;
      line.textContent = topbarLine(items[index]);
      line.classList.remove("top-bar-text-fade");
      return;
    }
    line.classList.add("top-bar-text-fade");
    fadeTimeoutId = window.setTimeout(() => {
      fadeTimeoutId = null;
      index = normalized;
      line.textContent = topbarLine(items[index]);
      line.classList.remove("top-bar-text-fade");
    }, TOPBAR_FADE_MS);
  }

  function restartTopbarRotation() {
    if (topbarIntervalId !== null) {
      window.clearInterval(topbarIntervalId);
      topbarIntervalId = null;
    }
    if (items.length > 1) {
      topbarIntervalId = window.setInterval(() => {
        renderIndex(index + 1, true);
      }, TOPBAR_ROTATE_MS);
    }
  }

  arrowLeft.addEventListener("click", () => {
    renderIndex(index - 1, true);
    restartTopbarRotation();
  });
  arrowRight.addEventListener("click", () => {
    renderIndex(index + 1, true);
    restartTopbarRotation();
  });

  renderIndex(0, false);
  restartTopbarRotation();
}

//loading the site data from the data.json file
function loadSiteData() {
  fetch(DATA_JSON_URL)
    .then((response) => {
      if (!response.ok) {
        throw new Error("Could not load site data (" + response.status + ").");
      }
      return response.json();
    })
    .then((data) => {
      kitsSource = data.kits;
      populateLeagueFilter(kitsSource);
      renderTopBar(data.topbar);
      renderNavigation(data.navigation);
      renderSocials(data.socials);
      renderKits();
      renderCart();
    })
    .catch((err) => {
      console.error(err);
      showKitsError(err.message);
      renderSocials([]);
    });
}

//initializing the kits load more button
function initKitsLoadMore() {
  let btn = document.getElementById("kitsLoadMoreBtn");
  if (!btn) {
    return;
  }
  btn.setAttribute("style", "width: 200px;");
  btn.addEventListener("click", () => {
    let row = document.getElementById("kitsCatalogRow");
    if (!row) {
      return;
    }
    appendKitsToRow(row, KITS_PAGE_SIZE);
    updateKitsLoadMore();
    updateKitsDisplayedCount();
  });
}

function getStoredTheme() {
  return localStorage.getItem(THEME_STORAGE_KEY);
}

//applying the theme
function applyTheme(theme) {
  let root = document.documentElement;
  let nextTheme = theme === "dark" ? "dark" : "light";
  root.classList.remove("dark", "light");
  root.classList.add(nextTheme);
  localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
  updateThemeToggleLabel();
}

//toggling the theme
function toggleTheme() {
  let current = document.documentElement.classList.contains("dark")
    ? "dark"
    : "light";
  applyTheme(current === "dark" ? "light" : "dark");
}

//updating the theme toggle label
function updateThemeToggleLabel() {
  let btn = document.getElementById("themeToggleBtn");
  if (!btn) {
    return;
  }
  let current = document.documentElement.classList.contains("dark")
    ? "dark"
    : "light";
  btn.textContent = current === "dark" ? "Light mode" : "Dark mode";
}

//initializing the theme
function initTheme() {
  let stored = getStoredTheme();
  applyTheme(stored === "dark" ? "dark" : "light");
}

//syncing the main offset with the header, because the header is fixed
function syncMainOffsetWithHeader() {
  let header = document.querySelector(".site-header");
  let main = document.querySelector("main");
  if (!header || !main) {
    return;
  }
  main.style.paddingTop = `${header.offsetHeight + 8}px`;
}

//creates social media icons in the footer area
function renderSocials(socials) {
  let container = document.getElementById("socials");
  if (!container) {
    return;
  }

  container.replaceChildren();
  container.classList.add("social-media-icons");

  let items = socials;
  items.forEach((entry) => {
    let link = document.createElement("a");
    link.href = entry.url;
    link.setAttribute("aria-label", entry.name);
    let icon = document.createElement("i");
    icon.className = entry.icon;
    icon.setAttribute("aria-hidden", "true");
    link.appendChild(icon);
    container.appendChild(link);
  });
}

const CONTACT_NAME_REGEX = /^[\p{L}][\p{L}\s'-]{1,49}$/u;
const CONTACT_EMAIL_REGEX =  /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
const CONTACT_DETAILS_REGEX =  /^(?!\s*$)[\s\S]{10,2000}$/;

function escapeHtml(text) {
  let div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

//showing the contact form errors
function showContactFormErrors(messages) {
  let box = document.getElementById("contactFormErrors");
  if (!box) {
    return;
  }
  if (!messages.length) {
    box.classList.add("d-none");
    box.innerHTML = "";
    return;
  }
  box.classList.remove("d-none");
  box.innerHTML =
    "<ul class=\"mb-0 ps-3\">" +
    messages.map(function line(m) {
      return `<li>${escapeHtml(m)}</li>`;
    }).join("") +
    "</ul>";
}

//validating the contact form using regex
function validateContactForm(form) {
  let errors = [];
  let firstName = (form.querySelector("#contactFirstName").value ?? "").trim();
  let lastName = (form.querySelector("#contactLastName").value ?? "").trim();
  let email = (form.querySelector("#contactEmail").value ?? "").trim();
  let reason = form.querySelector("#contactReason").value ?? "";
  let details = form.querySelector("#contactDetails").value ?? "";
  let purchased = form.querySelector('input[name="purchasedBefore"]:checked');

  if (!CONTACT_NAME_REGEX.test(firstName)) {
    errors.push(
      "First name must be between 2 and 50 characters (letters, spaces, hyphens and apostrophes are allowed)."
    );
  }
  if (!CONTACT_NAME_REGEX.test(lastName)) {
    errors.push(
      "Last name must be between 2 and 50 characters (letters, spaces, hyphens and apostrophes are allowed)."
    );
  }
  if (!CONTACT_EMAIL_REGEX.test(email)) {
    errors.push("Enter a valid email address.");
  }
  if (!reason) {
    errors.push("Select a reason for contact.");
  }
  if (!CONTACT_DETAILS_REGEX.test(details)) {
    errors.push("Details must be between 10 and 2000 characters and cannot be only spaces.");
  }
  if (!purchased) {
    errors.push('Please answer whether you have bought from us before (Yes / No).');
  }
  return errors;
}

//initializing the contact form
function initContactForm() {
  let form = document.getElementById("contactForm");
  if (!form || form.dataset.bound === "1") {
    return;
  }
  form.dataset.bound = "1";

  form.addEventListener("submit", function onContactSubmit(event) {
    event.preventDefault();
    let successEl = document.getElementById("contactFormSuccess");
    let errors = validateContactForm(form);
    showContactFormErrors(errors);
    if (errors.length > 0) {
      if (successEl) {
        successEl.classList.add("d-none");
      }
      return;
    }
    if (successEl) {
      successEl.classList.remove("d-none");
    }
    form.reset();
  });
}

//initializing the back to top button
function initBackToTop() {
  let button = document.getElementById("backToTopBtn");
  if (!button) {
    return;
  }
  
  function syncVisibility() {
    if (window.scrollY > 260) {
      button.classList.add("is-visible");
    } else {
      button.classList.remove("is-visible");
    }
  }

  button.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  window.addEventListener("scroll", syncVisibility, { passive: true });
  syncVisibility();
}

//initializing the main script when the DOM is loaded
document.addEventListener("DOMContentLoaded", () => {
  initTheme();
  initCatalogToolbar();
  initKitsLoadMore();
  initBackToTop();
  initCartActions();
  initCheckoutForm();
  initContactForm();
  syncMainOffsetWithHeader();
  window.addEventListener("resize", syncMainOffsetWithHeader);
  loadSiteData();
});

