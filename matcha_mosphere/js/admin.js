let supabaseClient = null;
let accessToken = null;
let pollingTimer = null;
let isLoadingOrders = false;
let ordersAbortController = null;

function formatRupiah(angka) {
    return "Rp " + Number(angka || 0).toLocaleString("id-ID");
}

function formatWaktu(isoString) {
    const d = new Date(isoString);
    return d.toLocaleString("id-ID", {
        day: "2-digit",
        month: "short",
        hour: "2-digit",
        minute: "2-digit"
    });
}

async function refreshAccessToken() {
    if (!supabaseClient) return null;
    const { data: { session } } = await supabaseClient.auth.getSession();
    accessToken = session?.access_token || null;
    return accessToken;
}

async function initSupabase() {
    const res = await fetch("/api/get-config", { cache: "no-store" });
    const cfg = await res.json();
    supabaseClient = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey);

    supabaseClient.auth.onAuthStateChange((_event, session) => {
        accessToken = session?.access_token || null;
    });

    const { data: { session } } = await supabaseClient.auth.getSession();
    if (session) {
        accessToken = session.access_token;
        showDashboard();
    }
}

function showDashboard() {
    document.getElementById("adminLoginSection").style.display = "none";
    document.getElementById("adminDashboardSection").style.display = "block";
    document.getElementById("adminLogoutBtn").style.display = "inline-block";
    loadOrders();
    clearInterval(pollingTimer);
    pollingTimer = setInterval(loadOrders, 4000);
}

async function loadOrders() {
    if (isLoadingOrders) return;

    const token = accessToken || await refreshAccessToken();
    if (!token) return;

    const refreshBtn = document.getElementById("refreshOrdersBtn");
    isLoadingOrders = true;
    if (refreshBtn) {
        refreshBtn.disabled = true;
        refreshBtn.textContent = "Memuat...";
    }

    ordersAbortController?.abort();
    ordersAbortController = new AbortController();

    try {
        let res = await fetch("/api/confirm-payment", {
            method: "POST",
            cache: "no-store",
            signal: ordersAbortController.signal,
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`
            },
            body: JSON.stringify({ action: "LIST" })
        });

        if (res.status === 401) {
            const freshToken = await refreshAccessToken();
            if (freshToken) {
                res = await fetch("/api/confirm-payment", {
                    method: "POST",
                    cache: "no-store",
                    signal: ordersAbortController.signal,
                    headers: {
                        "Content-Type": "application/json",
                        "Authorization": `Bearer ${freshToken}`
                    },
                    body: JSON.stringify({ action: "LIST" })
                });
            }
        }

        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
            console.error("Gagal memuat pesanan:", res.status, data.error);
            return;
        }

        const orders = data.orders || [];
        renderStats(orders);
        renderOrders(orders);
    } catch (err) {
        if (err.name !== "AbortError") {
            console.error("Error loadOrders:", err);
        }
    } finally {
        isLoadingOrders = false;
        if (refreshBtn) {
            refreshBtn.disabled = false;
            refreshBtn.textContent = "Refresh Data";
        }
    }
}

function renderStats(orders) {
    const pendingCount = orders.filter(o => o.payment_status === "PENDING").length;
    const processCount = orders.filter(o => o.payment_status === "PAID" && o.order_status === "DIPROSES").length;
    const doneCount = orders.filter(o => o.order_status === "SELESAI").length;
    const revenue = orders
        .filter(o => o.payment_status === "PAID")
        .reduce((sum, o) => sum + Number(o.total_amount || 0), 0);

    document.getElementById("statPending").textContent = pendingCount;
    document.getElementById("statProcess").textContent = processCount;
    document.getElementById("statDone").textContent = doneCount;
    document.getElementById("statRevenue").textContent = formatRupiah(revenue);
}

function renderOrders(orders) {
    const container = document.getElementById("adminOrdersList");
    if (orders.length === 0) {
        container.innerHTML = `<div class="admin-empty-box">Belum ada pesanan masuk hari ini.</div>`;
        return;
    }

    container.innerHTML = orders.map(order => {
        const itemsHtml = (order.items || []).map(item => `
            <li>
                <strong>${item.name} (${item.qty}x)</strong> — ${formatRupiah(item.subtotal)}
                ${item.details ? `<br><small>${item.details}</small>` : ""}
            </li>
        `).join("");

        let badgeClass = "badge-pending";
        let badgeLabel = "MENUNGGU VERIFIKASI QRIS";
        if (order.payment_status === "PAID" && order.order_status === "DIPROSES") {
            badgeClass = "badge-process";
            badgeLabel = "LUNAS • SEDANG DIPROSES";
        } else if (order.order_status === "SELESAI") {
            badgeClass = "badge-done";
            badgeLabel = "SELESAI";
        } else if (order.payment_status === "DITOLAK") {
            badgeClass = "badge-reject";
            badgeLabel = "DITOLAK / BATAL";
        }

        let actionButtons = "";
        if (order.payment_status === "PENDING") {
            actionButtons = `
                <button class="btn-primary" onclick="updateOrderStatus('CONFIRM_PAID', '${order.order_id}')">Konfirmasi Lunas (Uang Masuk)</button>
                <button class="remove-item-btn" onclick="updateOrderStatus('REJECT_ORDER', '${order.order_id}')">Tolak</button>
            `;
        } else if (order.payment_status === "PAID" && order.order_status === "DIPROSES") {
            actionButtons = `
                <button class="btn-small" onclick="updateOrderStatus('COMPLETE_ORDER', '${order.order_id}')">Tandai Pesanan Selesai</button>
            `;
        }

        const serviceInfo = order.order_type === "Dine In"
            ? `Dine In • Meja ${order.table_number}`
            : `Pick Up`;

        return `
            <div class="admin-order-card">
                <div class="admin-order-top">
                    <div>
                        <span class="order-code-tag">${order.order_id}</span>
                        <span class="order-time-text">${formatWaktu(order.created_at)}</span>
                        <h4>${order.customer_name} <small>(${order.customer_phone})</small></h4>
                        <p class="service-pill-text">${serviceInfo}</p>
                    </div>
                    <div class="admin-order-right">
                        <span class="status-badge ${badgeClass}">${badgeLabel}</span>
                        <strong class="admin-order-total">${formatRupiah(order.total_amount)}</strong>
                    </div>
                </div>
                <ul class="admin-items-list">${itemsHtml}</ul>
                <div class="admin-order-actions">${actionButtons}</div>
            </div>
        `;
    }).join("");
}

async function updateOrderStatus(action, orderId) {
    const token = accessToken || await refreshAccessToken();
    const res = await fetch("/api/confirm-payment", {
        method: "POST",
        cache: "no-store",
        headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({ action, orderId })
    });
    if (!res.ok) return;
    loadOrders();
}

document.addEventListener("DOMContentLoaded", () => {
    initSupabase();

    document.getElementById("adminLoginForm").addEventListener("submit", async (e) => {
        e.preventDefault();
        const email = document.getElementById("adminEmail").value.trim();
        const password = document.getElementById("adminPassword").value;
        const errEl = document.getElementById("adminLoginError");
        errEl.textContent = "";

        const { data, error } = await supabaseClient.auth.signInWithPassword({ email, password });
        if (error) {
            errEl.textContent = "Email atau password admin salah.";
            return;
        }
        accessToken = data.session.access_token;
        showDashboard();
    });

    document.getElementById("adminLogoutBtn").addEventListener("click", async () => {
        await supabaseClient.auth.signOut();
        clearInterval(pollingTimer);
        ordersAbortController?.abort();
        accessToken = null;
        document.getElementById("adminDashboardSection").style.display = "none";
        document.getElementById("adminLogoutBtn").style.display = "none";
        document.getElementById("adminLoginSection").style.display = "flex";
    });

    document.getElementById("refreshOrdersBtn").addEventListener("click", loadOrders);
});
