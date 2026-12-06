import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.0/firebase-app.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js";

const firebaseConfig = {
    apiKey: "AIzaSyBqjpqxEUvu1HSedKow-_gtS25zMqb0aMA",
    authDomain: "craftie-2dab8.firebaseapp.com",
    projectId: "craftie-2dab8",
    storageBucket: "craftie-2dab8.firebasestorage.app",
    messagingSenderId: "198094658377",
    appId: "1:198094658377:web:5b55533cde7350e3f05898",
    measurementId: "G-KXJJTH625G"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

let firebaseUser = null;
let authChecked = false;

const SHIP_FEE = 25000;
const $ = id => document.getElementById(id);

function esc(s) {
    return String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
const maxQty = p => p.stock || 99;

/* Bỏ sản phẩm không còn tồn tại, giới hạn số lượng */
function cleanCart() {
    const cart = getCart().filter(i => products.some(p => p.id === i.id) && i.qty > 0);
    cart.forEach(i => {
        const p = products.find(x => x.id === i.id);
        if (i.qty > maxQty(p)) i.qty = maxQty(p);
    });
    saveCart(cart);
    return cart;
}

/* Tính tiền */
function calc(cart) {
    let qty = 0, sub = 0;
    cart.forEach(i => {
        const p = products.find(x => x.id === i.id);
        qty += i.qty;
        sub += p.price * i.qty;
    });
    const ship = cart.length === 0 ? 0 : SHIP_FEE;
    return { qty, sub, ship, total: sub + ship };
}

function setQty(id, qty) {
    const cart = getCart();
    const item = cart.find(i => i.id === id);
    if (!item) return;
    const p = products.find(x => x.id === id);
    if (qty < 1) qty = 1;
    if (qty > maxQty(p)) {
        qty = maxQty(p);
        showToast("Chỉ có thể mua tối đa " + qty + " sản phẩm này");
    }
    item.qty = qty;
    saveCart(cart);
    renderCart();
}

function renderCart() {
    const cart = cleanCart();
    updateCartCount();

    const isEmpty = cart.length === 0;
    $("emptyView").hidden = !isEmpty || !$("doneView").hidden;
    $("cartView").hidden = isEmpty;
    $("pageTitle").hidden = !$("doneView").hidden;
    if (isEmpty) return;

    $("cartRows").innerHTML = cart.map(i => {
        const p = products.find(x => x.id === i.id);
        return `
        <div class="cart-row" data-id="${p.id}">
            <div class="prod">
                <a href="SanPham.html?id=${p.id}" class="thumb" style="background:${p.bg};">${imgHTML(p)}</a>
                <div class="prod-info">
                    <a href="SanPham.html?id=${p.id}">${esc(p.name)}</a>
                    <small>${esc(categories[p.cat])}</small>
                    <span class="unit-price">${money(p.price)}${p.old ? `<s>${money(p.old)}</s>` : ""}</span>
                </div>
            </div>
            <div class="qty-box">
                <button type="button" data-act="minus" aria-label="Giảm">−</button>
                <input type="number" value="${i.qty}" min="1" max="${maxQty(p)}" data-act="input" aria-label="Số lượng">
                <button type="button" data-act="plus" aria-label="Tăng">+</button>
            </div>
            <div class="line-total">${money(p.price * i.qty)}</div>
            <button type="button" class="remove" data-act="remove" title="Xoá khỏi giỏ">✕</button>
        </div>`;
    }).join("");

    renderSummary(cart);
}

function renderSummary(cart) {
    const c = calc(cart);
    $("sumQty").textContent = c.qty;
    $("sumSub").textContent = money(c.sub);
    $("sumShip").textContent = money(c.ship);
    $("sumTotal").textContent = money(c.total);
}

/* Sự kiện tăng / giảm / xóa sản phẩm */
$("cartRows").addEventListener("click", e => {
    const btn = e.target.closest("[data-act]");
    if (!btn || btn.tagName === "INPUT") return;
    const id = Number(btn.closest(".cart-row").dataset.id);
    const item = getCart().find(i => i.id === id);
    if (!item) return;
    if (btn.dataset.act === "plus")  setQty(id, item.qty + 1);
    if (btn.dataset.act === "minus") setQty(id, item.qty - 1);
    if (btn.dataset.act === "remove") {
        saveCart(getCart().filter(i => i.id !== id));
        renderCart();
        showToast("Đã xoá sản phẩm khỏi giỏ");
    }
});

$("cartRows").addEventListener("change", e => {
    if (e.target.dataset.act === "input") {
        setQty(Number(e.target.closest(".cart-row").dataset.id), parseInt(e.target.value) || 1);
    }
});

$("clearBtn").addEventListener("click", () => {
    saveCart([]);
    renderCart();
});

$("checkoutForm").addEventListener("submit", e => e.preventDefault());

/* ========== LIÊN KẾT DỮ LIỆU TÀI KHOẢN FIREBASE ========== */
function prefillFromFirebase(user) {
    if (!user) return;
    // Lấy thông tin giao hàng đã lưu trước đó theo UID (nếu có)
    let savedShipping = {};
    try {
        savedShipping = JSON.parse(localStorage.getItem("crafti3_shipping_" + user.uid)) || {};
    } catch (e) {}

    if (!$("coName").value.trim()) {
        $("coName").value = savedShipping.name || user.displayName || "";
    }
    if (!$("coPhone").value.trim() && savedShipping.phone) {
        $("coPhone").value = savedShipping.phone;
    }
    if (!$("coAddr").value.trim() && savedShipping.addr) {
        $("coAddr").value = savedShipping.addr;
    }
}

function updateAuthUI(user) {
    const navLoginLink = document.querySelector('.nav a[href="login.html"]');
    const orderBtn = $("orderBtn");
    const authNotice = $("authNotice");

    if (user) {
        const shortName = user.displayName || user.email.split("@")[0];
        if (navLoginLink) navLoginLink.textContent = "👤 " + shortName;
        if (orderBtn) orderBtn.textContent = "Đặt hàng";
        if (authNotice) {
            authNotice.innerHTML = `Đang đặt hàng với tài khoản: <b>${esc(user.email)}</b>`;
        }
        prefillFromFirebase(user);
    } else {
        if (navLoginLink) navLoginLink.textContent = "Đăng nhập";
        if (orderBtn) orderBtn.textContent = "Đăng nhập để đặt hàng";
        if (authNotice) {
            authNotice.innerHTML = `Bạn cần <a href="login.html?redirect=GioHang.html" style="color:#54d8da; font-weight:bold;">đăng nhập</a> để hoàn tất thanh toán.`;
        }
    }
}

onAuthStateChanged(auth, (user) => {
    firebaseUser = user;
    authChecked = true;
    updateAuthUI(user);
});

/* ========== XỬ LÝ ĐẶT HÀNG ========== */
$("orderBtn").addEventListener("click", () => {
    if (cleanCart().length === 0) return renderCart();

    if (!authChecked) {
        showToast("Đang kiểm tra trạng thái đăng nhập...");
        return;
    }

    // Chưa đăng nhập -> chuyển sang login.html kèm tham số quay lại
    if (!firebaseUser) {
        showToast("Vui lòng đăng nhập để tiếp tục thanh toán!");
        setTimeout(() => {
            window.location.href = "login.html?redirect=GioHang.html";
        }, 700);
        return;
    }

    placeOrder();
});

function placeOrder() {
    const msg = $("formMsg");
    const name = $("coName").value.trim();
    const phone = $("coPhone").value.trim();
    const addr = $("coAddr").value.trim();
    const note = $("coNote").value.trim();

    let error = "";
    if (!name) error = "Vui lòng nhập họ và tên người nhận.";
    else if (!/^[0-9 +().-]{8,15}$/.test(phone)) error = "Số điện thoại không hợp lệ.";
    else if (addr.length < 10) error = "Vui lòng nhập địa chỉ nhận hàng đầy đủ.";

    if (error) {
        msg.textContent = error;
        msg.hidden = false;
        msg.scrollIntoView({ behavior: "smooth", block: "center" });
        return;
    }
    msg.hidden = true;

    const cart = cleanCart();
    if (cart.length === 0) return renderCart();
    const c = calc(cart);
    const code = "HC" + String(Date.now()).slice(-8);
    const pay = document.querySelector('input[name="pay"]:checked').value;
    const payText = { cod: "thanh toán khi nhận hàng", bank: "chuyển khoản ngân hàng", momo: "ví điện tử" }[pay];

    // Lưu lại thông tin giao hàng cho lần mua sau + lưu lịch sử đơn hàng theo tài khoản
    try {
        localStorage.setItem("crafti3_shipping_" + firebaseUser.uid, JSON.stringify({ name, phone, addr }));

        const orderKey = "crafti3_orders_" + firebaseUser.uid;
        const orders = JSON.parse(localStorage.getItem(orderKey)) || [];
        orders.unshift({
            code,
            date: new Date().toLocaleString("vi-VN"),
            items: cart,
            total: c.total,
            pay: payText,
            shipping: { name, phone, addr, note }
        });
        localStorage.setItem(orderKey, JSON.stringify(orders));
    } catch (e) {}

    // Xóa giỏ hàng và hiển thị màn hình hoàn tất
    saveCart([]);
    $("cartView").hidden = true;
    $("emptyView").hidden = true;
    $("pageTitle").hidden = true;
    $("doneView").hidden = false;
    $("doneCode").textContent = "Mã đơn hàng: #" + code;
    $("doneText").textContent = "Cảm ơn " + name + " (" + firebaseUser.email + ")! Đơn hàng " + money(c.total) + " (" + payText +
        ") sẽ được giao tới: " + addr;
    updateCartCount();
    window.scrollTo({ top: 0, behavior: "smooth" });
}

renderCart();
window.addEventListener("crafti3:auth-change", (e) => {
    const user = e.detail ? e.detail.user : null;
    firebaseUser = user;
    authChecked = true;
    updateAuthUI(user);
});
