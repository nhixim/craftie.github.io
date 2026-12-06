const SHIP_FEE = 25000;

const $ = id => document.getElementById(id);
function esc(s) {
    return String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
const maxQty = p => p.stock || 99;   // sản phẩm chưa có trường stock thì tối đa 99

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

/*điền sãn thông tin*/
function prefillFromAccount() {
    try {
        const email = localStorage.getItem("hc_current");
        const user = (JSON.parse(localStorage.getItem("hc_users")) || {})[email];
        if (!user) return;
        const addr = (user.addresses || []).find(a => a.def) || (user.addresses || [])[0];
        $("coName").value = addr ? addr.name : user.name;
        $("coPhone").value = addr ? addr.phone : (user.phone || "");
        if (addr) $("coAddr").value = addr.address;
    } catch (e) {}
}

$("orderBtn").addEventListener("click", () => {
    if (cleanCart().length === 0) return renderCart();
    if (!currentUser()) { openAuth(); return; }
    placeOrder();
});

function placeOrder() {
    const msg = $("formMsg");
    const name = $("coName").value.trim();
    const phone = $("coPhone").value.trim();
    const addr = $("coAddr").value.trim();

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

    // Demo: chưa gửi đơn lên máy chủ. Chỉ xoá giỏ và hiện thông báo.
    saveCart([]);
    $("cartView").hidden = true;
    $("emptyView").hidden = true;
    $("pageTitle").hidden = true;
    $("doneView").hidden = false;
    $("doneCode").textContent = "Mã đơn hàng: #" + code;
    $("doneText").textContent = "Cảm ơn " + name + "! Đơn hàng " + money(c.total) + " (" + payText +
        ") sẽ được giao tới: " + addr;
    updateCartCount();
    window.scrollTo({ top: 0, behavior: "smooth" });
}

///---------------------------
function loadUsers() {
    try { return JSON.parse(localStorage.getItem("hc_users")) || {}; } catch (e) { return {}; }
}
function saveUsers(u) { try { localStorage.setItem("hc_users", JSON.stringify(u)); } catch (e) {} }
function setCurrentEmail(email) { try { localStorage.setItem("hc_current", email); } catch (e) {} }
function currentUser() {
    try { return loadUsers()[localStorage.getItem("hc_current")] || null; } catch (e) { return null; }
}

async function hashPass(pass) {
    try {
        const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("hc:" + pass));
        return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, "0")).join("");
    } catch (e) {
        return "b64:" + btoa(unescape(encodeURIComponent("hc:" + pass)));
    }
}
function showErr(el, text) { el.textContent = text; el.hidden = false; }

function openAuth() {
    $("authModal").hidden = false;
    switchTab("login");
    $("loginEmail").focus();
}
function closeAuth() { $("authModal").hidden = true; }
function switchTab(which) {
    const isLogin = which === "login";
    $("tabLogin").classList.toggle("active", isLogin);
    $("tabRegister").classList.toggle("active", !isLogin);
    $("loginForm").hidden = !isLogin;
    $("registerForm").hidden = isLogin;
}
$("tabLogin").addEventListener("click", () => switchTab("login"));
$("tabRegister").addEventListener("click", () => switchTab("register"));
$("authClose").addEventListener("click", closeAuth);
$("authModal").addEventListener("click", e => { if (e.target.id === "authModal") closeAuth(); });   // bấm nền để đóng
document.addEventListener("keydown", e => { if (e.key === "Escape") closeAuth(); });

function afterAuth(user) {
    closeAuth();
    const addr = (user.addresses || []).find(a => a.def) || (user.addresses || [])[0];
    if (!$("coName").value.trim())  $("coName").value  = addr ? addr.name  : user.name;
    if (!$("coPhone").value.trim()) $("coPhone").value = addr ? addr.phone : (user.phone || "");
    if (!$("coAddr").value.trim() && addr) $("coAddr").value = addr.address;
    showToast("Xin chào " + user.name + "!");
    placeOrder();
}

$("loginForm").addEventListener("submit", async e => {
    e.preventDefault();
    const msg = $("loginMsg");
    const email = $("loginEmail").value.trim().toLowerCase();
    const pass = $("loginPass").value;
    if (!email || !pass) return showErr(msg, "Vui lòng nhập email và mật khẩu.");
    const user = loadUsers()[email];
    if (!user || user.passHash !== await hashPass(pass)) return showErr(msg, "Email hoặc mật khẩu không đúng.");
    setCurrentEmail(email);
    e.target.reset(); msg.hidden = true;
    afterAuth(user);
});

$("registerForm").addEventListener("submit", async e => {
    e.preventDefault();
    const msg = $("registerMsg");
    const name = $("regName").value.trim();
    const email = $("regEmail").value.trim().toLowerCase();
    const pass = $("regPass").value, pass2 = $("regPass2").value;
    if (!name) return showErr(msg, "Vui lòng nhập họ và tên.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return showErr(msg, "Email không hợp lệ.");
    if (pass.length < 6) return showErr(msg, "Mật khẩu phải có ít nhất 6 ký tự.");
    if (pass !== pass2) return showErr(msg, "Hai mật khẩu nhập lại không khớp.");
    const users = loadUsers();
    if (users[email]) return showErr(msg, "Email này đã được đăng ký. Hãy chuyển sang tab Đăng nhập.");
    users[email] = { name: name, email: email, passHash: await hashPass(pass), phone: "", birthday: "", gender: "", addresses: [] };
    saveUsers(users);
    setCurrentEmail(email);
    e.target.reset(); msg.hidden = true;
    afterAuth(users[email]);
});

renderCart();
prefillFromAccount();
