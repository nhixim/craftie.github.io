/* ========== TRANG CHI TIẾT SẢN PHẨM ==========
   Dùng chung dữ liệu (products, categories) và giỏ hàng từ sanpham.js
   => trong SanPham.html phải nạp sanpham.js TRƯỚC chitiet.js
   Cách mở: SanPham.html?id=3 */

/* Mô tả theo danh mục (muốn mô tả riêng từng sản phẩm thì thêm trường desc vào products) */
const descByCat = {
    len:     "Sản phẩm được móc/đan hoàn toàn bằng tay từ sợi len mềm, giữ phom dáng bền lâu và thân thiện với người dùng.",
    gom:     "Gốm được nặn và vẽ tay tỉ mỉ, mỗi sản phẩm mang một nét độc bản riêng.",
    vongtay: "Vòng tay được xâu thủ công từ nguyên liệu tuyển chọn, có thể điều chỉnh kích cỡ theo yêu cầu.",
    pincai:  "Pin cài nhỏ xinh, hoàn thiện sắc nét, dễ phối với áo, balo hoặc nón.",
    thiep:   "Thiệp làm thủ công, phù hợp để gửi gắm lời chúc. Nhận thiết kế nội dung theo yêu cầu."
};

const detailBox  = document.getElementById("detail");
const relatedBox = document.getElementById("related");
const crumbName  = document.getElementById("crumbName");

const pid = Number(new URLSearchParams(location.search).get("id"));
const product = products.find(p => p.id === pid);

function renderDetail() {
    if (!detailBox) return;

    if (!product) {
        detailBox.innerHTML = `<div class="empty">😢 Không tìm thấy sản phẩm.
            <br><a href="CuaHang.html">← Quay lại cửa hàng</a></div>`;
        return;
    }

    document.title = product.name + " - Crafti3";
    if (crumbName) crumbName.textContent = product.name;

    const percent = product.old ? Math.round((1 - product.price / product.old) * 100) : 0;

    detailBox.innerHTML = `
        <div class="detail-img" style="background:${product.bg};">${imgHTML(product)}</div>
        <div class="detail-info">
            <div class="product-cat">${categories[product.cat]}</div>
            <h1>${product.name}</h1>
            <div class="stars">${"★".repeat(product.rate)}${"☆".repeat(5 - product.rate)}</div>
            <div class="detail-price">
                <span class="price-now">${money(product.price)}</span>
                ${product.old ? `<span class="price-old">${money(product.old)}</span>
                                 <span class="badge-inline">-${percent}%</span>` : ""}
            </div>
            <p class="detail-desc">${product.desc || descByCat[product.cat] || ""}</p>

            <div class="qty">
                <button type="button" id="qtyMinus">−</button>
                <input type="number" id="qtyInput" value="1" min="1" max="99">
                <button type="button" id="qtyPlus">+</button>
            </div>
            <button class="btn-add detail-add" id="addBtn">Thêm vào giỏ</button>
        </div>`;

    const qtyInput = document.getElementById("qtyInput");
    const getQty = () => Math.max(1, Math.min(99, parseInt(qtyInput.value) || 1));

    document.getElementById("qtyMinus").onclick = () => { qtyInput.value = Math.max(1, getQty() - 1); };
    document.getElementById("qtyPlus").onclick  = () => { qtyInput.value = Math.min(99, getQty() + 1); };
    qtyInput.onchange = () => { qtyInput.value = getQty(); };

    document.getElementById("addBtn").onclick = () => {
        const qty = getQty();
        const cart = getCart();
        const found = cart.find(i => i.id === product.id);
        if (found) found.qty += qty;
        else cart.push({ id: product.id, qty: qty });
        saveCart(cart);
        updateCartCount();
        showToast(`Đã thêm ${qty} "${product.name}" vào giỏ hàng`);
    };
}

/* Sản phẩm cùng danh mục */
function renderRelated() {
    if (!relatedBox || !product) return;
    const list = products.filter(p => p.cat === product.cat && p.id !== product.id);
    if (list.length === 0) { relatedBox.parentElement.style.display = "none"; return; }

    relatedBox.innerHTML = list.map(p => `
        <div class="product">
            <a href="SanPham.html?id=${p.id}" class="product-img" style="background:${p.bg};">${imgHTML(p)}</a>
            <div class="product-info">
                <h3><a href="SanPham.html?id=${p.id}">${p.name}</a></h3>
                <span class="price-now">${money(p.price)}</span>
            </div>
        </div>`).join("");
}

renderDetail();
renderRelated();
