const menuItems = [
    // BEVERAGE
    {
        id: 1,
        name: "Matcha Latte",
        category: "beverage",
        price: 65000,
        rating: 4.9,
        ratingCount: 20,
        bestseller: true,
        image: "img/matcha-latte.jpg"
    },
    {
        id: 2,
        name: "Ube Matcha",
        category: "beverage",
        price: 70000,
        rating: 4.8,
        ratingCount: 18,
        bestseller: false,
        image: "img/ube-matcha.jpg"
    },
    {
        id: 3,
        name: "Cornmilk Matcha",
        category: "beverage",
        price: 68000,
        rating: 4.8,
        ratingCount: 15,
        bestseller: false,
        image: "img/cornmilk-matcha.jpg"
    },
    {
        id: 4,
        name: "Strawberry Matcha",
        category: "beverage",
        price: 75000,
        rating: 4.9,
        ratingCount: 25,
        bestseller: true,
        image: "img/strawberry-matcha.jpg"
    },
    {
        id: 5,
        name: "Pure Matcha Signature",
        category: "beverage",
        price: 60000,
        rating: 5.0,
        ratingCount: 22,
        bestseller: true,
        image: "img/pure-matcha-signature.jpg"
    },

    // SWEETS
    {
        id: 6,
        name: "Matcha Strawberry Cake Roll",
        category: "sweets",
        price: 40000,
        rating: 4.9,
        ratingCount: 16,
        bestseller: false,
        image: "img/matcha-strawberry-cake-roll.jpg"
    },
    {
        id: 7,
        name: "Cheesecake Matcha",
        category: "sweets",
        price: 35000,
        rating: 4.9,
        ratingCount: 21,
        bestseller: true,
        image: "img/cheesecake-matcha.jpg"
    },
    {
        id: 8,
        name: "Matcha Cookies",
        category: "sweets",
        price: 23000,
        rating: 4.7,
        ratingCount: 14,
        bestseller: false,
        image: "img/matcha-cookies.jpg"
    },
    {
        id: 9,
        name: "Matcha Crepes",
        category: "sweets",
        price: 40000,
        rating: 4.8,
        ratingCount: 17,
        bestseller: false,
        image: "img/matcha-crepes.jpg"
    },
    {
        id: 10,
        name: "Strawberry Mochi Matcha",
        category: "sweets",
        price: 30000,
        rating: 4.9,
        ratingCount: 19,
        bestseller: false,
        image: "img/strawberry-mochi-matcha.jpg"
    },

    // ICEY
    {
        id: 11,
        name: "Matcha Soft Serve Ice Cream",
        category: "icey",
        price: 18000,
        rating: 4.8,
        ratingCount: 20,
        bestseller: false,
        image: "img/matcha-soft-serve.jpg"
    },
    {
        id: 12,
        name: "Matcha Bingsoo",
        category: "icey",
        price: 48000,
        rating: 4.9,
        ratingCount: 18,
        bestseller: false,
        image: "img/matcha-bingsoo.jpg"
    }
];

let cart = [];
let selectedProduct = null;
let currentModalQty = 1;
let currentCategoryFilter = "all";
let toastTimeout = null;
let pendingUserRatings = {};
let lastPurchasedProducts = [];
let paymentPollInterval = null;

function formatRupiah(angka) {
    return "Rp " + angka.toLocaleString("id-ID");
}

function getStarVisual(rating) {
    const fullStars = Math.round(rating);
    return "★".repeat(fullStars) + "☆".repeat(5 - fullStars);
}

function createProductCard(item) {
    return `
        <div class="product-card">
            ${item.bestseller ? '<span class="bestseller-ribbon">★ Best Seller</span>' : ''}
            <div class="product-img-wrap">
                <img src="${item.image}" alt="${item.name}">
            </div>
            <div class="product-body">
                <span class="product-cat">${item.category}</span>
                <h3 class="product-name">${item.name}</h3>
                <div class="product-rating">${getStarVisual(item.rating)} <span>(${item.rating.toFixed(1)})</span></div>
                <div class="product-price">${formatRupiah(item.price)}</div>
                <button class="btn-add-cart" onclick="openCustomModal(${item.id})">+ Add to Cart</button>
            </div>
        </div>
    `;
}

function renderBestSellers() {
    const grid = document.getElementById("bestSellersGrid");
    if (!grid) return;
    const bestItems = menuItems.filter(item => item.bestseller);
    grid.innerHTML = bestItems.map(createProductCard).join("");
}

function renderFullMenu(category = currentCategoryFilter) {
    currentCategoryFilter = category;
    const grid = document.getElementById("fullMenuGrid");
    if (!grid) return;
    const filtered = category === "all" 
        ? menuItems 
        : menuItems.filter(item => item.category === category);
    grid.innerHTML = filtered.map(createProductCard).join("");
}

function filterMenu(category) {
    document.querySelectorAll(".tab-btn").forEach(btn => {
        btn.classList.toggle("active", btn.dataset.category === category);
    });
    renderFullMenu(category);
}

function showAddedToast(productName, qty) {
    const toast = document.getElementById("addedToast");
    const msg = document.getElementById("toastProductMsg");
    if (!toast || !msg) return;

    msg.textContent = `${qty}x ${productName} masuk keranjang. Klik ikon keranjang di atas untuk membayar.`;
    toast.classList.add("show");

    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => {
        toast.classList.remove("show");
    }, 3400);
}

function openCustomModal(productId) {
    selectedProduct = menuItems.find(item => item.id === productId);
    if (!selectedProduct) return;

    currentModalQty = 1;
    document.getElementById("modalQty").textContent = currentModalQty;
    document.getElementById("modalItemImg").src = selectedProduct.image;
    document.getElementById("modalItemCat").textContent = selectedProduct.category.toUpperCase();
    document.getElementById("modalItemName").textContent = selectedProduct.name;
    document.getElementById("modalItemBasePrice").textContent = formatRupiah(selectedProduct.price);

    const form = document.getElementById("customOrderForm");
    form.reset();

    const bevOptions = document.getElementById("beverageOptions");
    if (selectedProduct.category === "beverage") {
        bevOptions.style.display = "block";
    } else {
        bevOptions.style.display = "none";
    }

    updateModalTotal();
    document.getElementById("customModal").classList.add("active");
}

function updateModalTotal() {
    if (!selectedProduct) return;
    let extraPrice = 0;

    if (selectedProduct.category === "beverage") {
        document.querySelectorAll('input[name="topping"]:checked').forEach(cb => {
            extraPrice += parseInt(cb.dataset.price || 0, 10);
        });
    }

    const total = (selectedProduct.price + extraPrice) * currentModalQty;
    document.getElementById("modalTotalBtn").textContent = formatRupiah(total);
}

function closeCartAndBrowse() {
    document.getElementById("cartDrawerOverlay").classList.remove("active");
}

function updateCartUI() {
    const container = document.getElementById("cartItemsContainer");
    const badge = document.getElementById("cartBadge");
    const checkoutForm = document.getElementById("checkoutForm");
    const totalPriceEl = document.getElementById("cartTotalPrice");

    const totalItems = cart.reduce((sum, item) => sum + item.qty, 0);
    badge.textContent = totalItems;

    if (cart.length === 0) {
        container.style.flexGrow = "1";
        container.style.display = "flex";
        container.innerHTML = `
            <div class="empty-cart-bubble-wrap">
                <div class="empty-cart-bubble">
                    <div class="bubble-icon-circle">
                        <svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <circle cx="8" cy="21" r="1"/>
                            <circle cx="19" cy="21" r="1"/>
                            <path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12"/>
                        </svg>
                    </div>
                    <h4>Keranjang Masih Kosong</h4>
                    <p>Belum ada matcha pilihanmu di sini. Yuk jelajahi menu favoritmu sekarang!</p>
                    <a href="#shop" onclick="closeCartAndBrowse()" class="btn-bubble-shop">Pilih Menu Sekarang</a>
                </div>
            </div>
        `;
        checkoutForm.style.display = "none";
        totalPriceEl.textContent = "Rp 0";
        return;
    }

    container.style.flexGrow = "0";
    container.style.display = "block";
    checkoutForm.style.display = "block";
    let grandTotal = 0;

    container.innerHTML = cart.map((item, index) => {
        grandTotal += item.subtotal;
        return `
            <div class="cart-item-card">
                <div class="cart-item-info">
                    <h5>${item.name} (${item.qty}x)</h5>
                    ${item.details ? `<p class="cart-item-meta">${item.details}</p>` : ''}
                    <strong>${formatRupiah(item.subtotal)}</strong>
                </div>
                <button class="remove-item-btn" onclick="removeCartItem(${index})">Hapus</button>
            </div>
        `;
    }).join("");

    totalPriceEl.textContent = formatRupiah(grandTotal);
}

function removeCartItem(index) {
    cart.splice(index, 1);
    updateCartUI();
}

function setProductStarRating(productId, stars) {
    pendingUserRatings[productId] = stars;
    const starButtons = document.querySelectorAll(`.star-picker[data-product-id="${productId}"] .star-btn`);
    starButtons.forEach(btn => {
        const val = parseInt(btn.dataset.star, 10);
        btn.classList.toggle("active", val <= stars);
    });
}

function finishReceiptAndOpenRating() {
    document.getElementById("receiptModal").classList.remove("active");

    if (lastPurchasedProducts.length > 0) {
        pendingUserRatings = {};
        const ratingBox = document.getElementById("postPurchaseRatingBox");
        ratingBox.innerHTML = `
            <p class="post-rating-title">Beri Bintang untuk Menu yang Kamu Pesan:</p>
            ${lastPurchasedProducts.map(prod => `
                <div class="rate-product-row">
                    <span>${prod.name}</span>
                    <div class="star-picker" data-product-id="${prod.id}">
                        ${[1, 2, 3, 4, 5].map(star => `
                            <button type="button" class="star-btn" data-star="${star}" onclick="setProductStarRating(${prod.id}, ${star})" aria-label="Beri ${star} bintang">★</button>
                        `).join("")}
                    </div>
                </div>
            `).join("")}
        `;
        document.getElementById("ratingModal").classList.add("active");
    }
}

function skipRatingModal() {
    pendingUserRatings = {};
    lastPurchasedProducts = [];
    document.getElementById("ratingModal").classList.remove("active");
}

function submitRatingModal() {
    Object.keys(pendingUserRatings).forEach(idStr => {
        const prodId = parseInt(idStr, 10);
        const givenStars = pendingUserRatings[prodId];
        const product = menuItems.find(m => m.id === prodId);
        if (product && givenStars >= 1 && givenStars <= 5) {
            const totalScore = product.rating * product.ratingCount + givenStars;
            product.ratingCount += 1;
            product.rating = Number((totalScore / product.ratingCount).toFixed(1));
        }
    });

    pendingUserRatings = {};
    lastPurchasedProducts = [];
    renderBestSellers();
    renderFullMenu(currentCategoryFilter);
    document.getElementById("ratingModal").classList.remove("active");
}

document.addEventListener("DOMContentLoaded", () => {
    renderBestSellers();
    renderFullMenu("all");
    updateCartUI();

    document.querySelectorAll(".tab-btn").forEach(btn => {
        btn.addEventListener("click", () => {
            filterMenu(btn.dataset.category);
        });
    });

    document.getElementById("closeCustomModal").addEventListener("click", () => {
        document.getElementById("customModal").classList.remove("active");
    });

    document.querySelectorAll('input[name="topping"]').forEach(cb => {
        cb.addEventListener("change", updateModalTotal);
    });

    document.getElementById("decreaseQty").addEventListener("click", () => {
        if (currentModalQty > 1) {
            currentModalQty--;
            document.getElementById("modalQty").textContent = currentModalQty;
            updateModalTotal();
        }
    });

    document.getElementById("increaseQty").addEventListener("click", () => {
        currentModalQty++;
        document.getElementById("modalQty").textContent = currentModalQty;
        updateModalTotal();
    });

    document.getElementById("customOrderForm").addEventListener("submit", (e) => {
        e.preventDefault();
        if (!selectedProduct) return;

        let extraPrice = 0;
        let detailParts = [];

        if (selectedProduct.category === "beverage") {
            const sugar = document.querySelector('input[name="sugar"]:checked')?.value || "Normal Sugar";
            const ice = document.querySelector('input[name="ice"]:checked')?.value || "Normal Ice";
            detailParts.push(sugar, ice);

            const toppings = [];
            document.querySelectorAll('input[name="topping"]:checked').forEach(cb => {
                toppings.push(cb.value);
                extraPrice += parseInt(cb.dataset.price || 0, 10);
            });

            if (toppings.length > 0) {
                detailParts.push("Topping: " + toppings.join(", "));
            }
        }

        const unitPrice = selectedProduct.price + extraPrice;
        const subtotal = unitPrice * currentModalQty;

        cart.push({
            id: selectedProduct.id,
            name: selectedProduct.name,
            qty: currentModalQty,
            unitPrice: unitPrice,
            subtotal: subtotal,
            details: detailParts.join(" • ")
        });

        const addedName = selectedProduct.name;
        const addedQty = currentModalQty;

        updateCartUI();
        document.getElementById("customModal").classList.remove("active");
        showAddedToast(addedName, addedQty);
    });

    document.getElementById("openCartBtn").addEventListener("click", () => {
        updateCartUI();
        document.getElementById("cartDrawerOverlay").classList.add("active");
    });

    document.getElementById("closeCartBtn").addEventListener("click", () => {
        document.getElementById("cartDrawerOverlay").classList.remove("active");
    });

    const tableGroup = document.getElementById("tableNumberGroup");
    const tableInput = document.getElementById("tableNumber");
    document.querySelectorAll('input[name="orderType"]').forEach(radio => {
        radio.addEventListener("change", (e) => {
            if (e.target.value === "Dine In") {
                tableGroup.style.display = "block";
                tableInput.required = true;
            } else {
                tableGroup.style.display = "none";
                tableInput.required = false;
                tableInput.value = "";
            }
        });
    });

    tableInput.addEventListener("input", () => {
        let val = tableInput.value.replace(/\D/g, "");
        if (val !== "") {
            let num = parseInt(val, 10);
            if (num === 0) {
                val = "";
            } else if (num > 500) {
                val = val.slice(0, -1);
                if (parseInt(val, 10) > 500) val = "500";
            } else {
                val = String(num);
            }
        }
        tableInput.value = val;
    });

    const customerNameInput = document.getElementById("customerName");
    customerNameInput.addEventListener("input", () => {
        let cleaned = customerNameInput.value.replace(/[^a-zA-Z\s]/g, "");
        let letterCount = 0;
        let result = "";
        for (const ch of cleaned) {
            if (/[a-zA-Z]/.test(ch)) {
                if (letterCount >= 15) break;
                letterCount++;
            }
            result += ch;
        }
        customerNameInput.value = result;
    });

    const customerPhoneInput = document.getElementById("customerPhone");
    customerPhoneInput.addEventListener("input", () => {
        let digits = customerPhoneInput.value.replace(/\D/g, "").slice(0, 15);
        if (digits.length === 1 && digits !== "0") {
            digits = "08";
        } else if (digits.length >= 2 && !digits.startsWith("08")) {
            digits = ("08" + digits.replace(/^0+/, "")).slice(0, 15);
        }
        customerPhoneInput.value = digits;
    });

    document.getElementById("checkoutForm").addEventListener("submit", async (e) => {
        e.preventDefault();
        if (cart.length === 0) return;

        const orderType = document.querySelector('input[name="orderType"]:checked')?.value || "Dine In";
        const tableVal = tableInput.value.trim();
        const nameVal = customerNameInput.value.trim();
        const phoneVal = customerPhoneInput.value.trim();

        if (orderType === "Dine In") {
            const tableNum = parseInt(tableVal, 10);
            if (!tableVal || isNaN(tableNum) || tableNum < 1 || tableNum > 500) {
                tableInput.focus();
                return;
            }
        }

        const totalLetters = (nameVal.match(/[a-zA-Z]/g) || []).length;
        if (!/^[a-zA-Z\s]+$/.test(nameVal) || totalLetters < 1 || totalLetters > 15) {
            customerNameInput.focus();
            return;
        }

        if (!/^08\d{6,13}$/.test(phoneVal)) {
            customerPhoneInput.focus();
            return;
        }

        const total = cart.reduce((sum, item) => sum + item.subtotal, 0);
        const orderId = "MM-" + Date.now().toString().slice(-6);
        const purchasedSnapshot = [...cart];

        const submitBtn = e.target.querySelector('button[type="submit"]');
        submitBtn.disabled = true;
        submitBtn.textContent = "Membuat Tagihan QRIS...";

        try {
            const response = await fetch("/api/create-order", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    orderId,
                    customerName: nameVal,
                    customerPhone: phoneVal,
                    orderType,
                    tableNumber: orderType === "Dine In" ? tableVal : null,
                    items: purchasedSnapshot,
                    totalAmount: total
                })
            });

            if (!response.ok) {
                throw new Error("Gagal membuat pesanan");
            }

            document.getElementById("waitOrderId").textContent = orderId;
            document.getElementById("waitOrderTotal").textContent = formatRupiah(total);
            document.getElementById("waitingStatusText").textContent = "Menunggu konfirmasi pembayaran masuk ke sistem QRIS...";
            document.getElementById("cartDrawerOverlay").classList.remove("active");
            document.getElementById("waitingPaymentModal").classList.add("active");

            clearInterval(paymentPollInterval);
            paymentPollInterval = setInterval(async () => {
                try {
                    const statusRes = await fetch(`/api/check-status?orderId=${encodeURIComponent(orderId)}`);
                    if (!statusRes.ok) return;
                    const statusData = await statusRes.json();

                    if (statusData.payment_status === "PAID") {
                        clearInterval(paymentPollInterval);
                        document.getElementById("waitingPaymentModal").classList.remove("active");

                        const itemsListHtml = purchasedSnapshot.map(item =>
                            `• ${item.name} (${item.qty}x) — ${formatRupiah(item.subtotal)}`
                        ).join("<br>");

                        const tableInfoRow = orderType === "Dine In"
                            ? `<strong>Nomor Meja:</strong> Meja ${tableVal}<br>`
                            : "";

                        document.getElementById("receiptDetails").innerHTML = `
                            <strong>ID Pesanan:</strong> ${orderId}<br>
                            <strong>Tipe Layanan:</strong> ${orderType}<br>
                            ${tableInfoRow}
                            <strong>Nama Pemesan:</strong> ${nameVal}<br>
                            <strong>No. WhatsApp:</strong> ${phoneVal}<br>
                            <strong>Metode Bayar:</strong> QRIS (LUNAS)<br>
                            <hr style="margin: 8px 0; border-color: #CFE1B9;">
                            <strong>Detail Pesanan:</strong><br>
                            ${itemsListHtml}<br>
                            <hr style="margin: 8px 0; border-color: #CFE1B9;">
                            <strong>Total Dibayar:</strong> ${formatRupiah(total)}
                        `;

                        lastPurchasedProducts = [];
                        const seenIds = new Set();
                        purchasedSnapshot.forEach(item => {
                            if (!seenIds.has(item.id)) {
                                seenIds.add(item.id);
                                lastPurchasedProducts.push({ id: item.id, name: item.name });
                            }
                        });

                        cart = [];
                        updateCartUI();
                        e.target.reset();
                        tableGroup.style.display = "block";
                        tableInput.required = true;

                        document.getElementById("receiptModal").classList.add("active");
                    } else if (statusData.payment_status === "DITOLAK") {
                        clearInterval(paymentPollInterval);
                        document.getElementById("waitingStatusText").textContent = "Pembayaran ditolak atau dibatalkan oleh admin.";
                    }
                } catch (_) {}
            }, 3000);
        } catch (err) {
            alert("Terjadi gangguan koneksi ke server. Pastikan website sudah dijalankan melalui Vercel.");
        } finally {
            submitBtn.disabled = false;
            submitBtn.textContent = "Konfirmasi & Bayar Sekarang";
        }
    });

    const mobileMenuBtn = document.getElementById("mobileMenuBtn");
    const navLinks = document.getElementById("navLinks");
    if (mobileMenuBtn && navLinks) {
        mobileMenuBtn.addEventListener("click", () => {
            navLinks.classList.toggle("show");
        });
    }

    // FITUR DEVELOPED BY (OVERLAY DARI MENU GARIS TIGA & FOOTER)
    const devOverlay = document.getElementById("developedByOverlay");
    const openDevTriggers = [
        document.getElementById("openDevByNav"),
        document.getElementById("openDevByFooter")
    ];
    const closeDevTriggers = [
        document.getElementById("closeDevByTopBtn"),
        document.getElementById("backToHomeFromDev")
    ];

    openDevTriggers.forEach(trigger => {
        if (!trigger) return;
        trigger.addEventListener("click", (e) => {
            e.preventDefault();
            if (navLinks) navLinks.classList.remove("show");
            if (devOverlay) {
                devOverlay.classList.add("active");
                document.body.style.overflow = "hidden";
            }
        });
    });

    closeDevTriggers.forEach(trigger => {
        if (!trigger) return;
        trigger.addEventListener("click", () => {
            if (devOverlay) {
                devOverlay.classList.remove("active");
                document.body.style.overflow = "";
            }
            const homeSec = document.getElementById("home");
            if (homeSec) homeSec.scrollIntoView({ behavior: "smooth" });
        });
    });

    // Tutup menu garis tiga otomatis saat item navigasi lainnya diklik
    document.querySelectorAll(".nav-links .nav-item:not(#openDevByNav)").forEach(link => {
        link.addEventListener("click", () => {
            if (navLinks) navLinks.classList.remove("show");
        });
    });

    const sections = document.querySelectorAll(".scroll-section");
    const navItems = document.querySelectorAll(".nav-item:not(#openDevByNav)");

    window.addEventListener("scroll", () => {
        let current = "";
        sections.forEach(sec => {
            const top = sec.offsetTop - 140;
            if (window.scrollY >= top) {
                current = sec.getAttribute("id");
            }
        });

        navItems.forEach(link => {
            link.classList.remove("active");
            if (link.getAttribute("href") === "#" + current) {
                link.classList.add("active");
            }
        });
    });

    const revealElements = document.querySelectorAll(".reveal-on-scroll");
    const revealObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add("is-visible");
            }
        });
    }, { threshold: 0.1 });

    revealElements.forEach(el => revealObserver.observe(el));
});
