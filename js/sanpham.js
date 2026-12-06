
        /* ========== DỮ LIỆU SẢN PHẨM ==========
           Muốn thêm sản phẩm: copy một dòng và sửa thông tin.
           img: emoji tạm thời (sau này đổi thành đường dẫn ảnh thật)
           old: giá gốc (để 0 nếu không giảm giá) */
        const categories = {
            len: "Đồ len",
            gom: "Gốm",
            vongtay: "Vòng tay",
            pincai: "Pin cài",
            thiep: "Thiệp",
            khac: "Khác"
        };

        const products = [     
            { id: 1,  name: "Khan đan tay",        cat: "len",     price: 150000, old: 180000, img: "https://i.etsystatic.com/18114422/r/il/22a4b4/6268130487/il_1588xN.6268130487_jlhs.jpg"},
            { id: 2,  name: "Cargigan",            cat: "len",     price: 200000, old: 0,      img: "https://i.etsystatic.com/7558906/r/il/d50489/4296733538/il_1588xN.4296733538_6p7c.jpg"},
            { id: 3,  name: "Mũ len sọc",          cat: "len",     price: 120000, old: 150000, img: "https://i.etsystatic.com/47965657/r/il/911e5d/8753423310/il_1588xN.8753423310_8djq.jpg"},
            { id: 4,  name: "Ly gốm",              cat: "gom",     price: 90000, old: 0,       img: "https://i.etsystatic.com/50972150/r/il/c9a82c/6963195634/il_510x638.6963195634_7di2.jpg"},
            { id: 5,  name: "Đĩa gốm handmade",    cat: "gom",     price: 130000, old: 160000, img: "https://i.etsystatic.com/25587111/r/il/0eb3ac/8337452562/il_1588xN.8337452562_et1j.jpg"},
            { id: 6,  name: "Chậu gốm mini",       cat: "gom",     price: 95000,  old: 0,      img: "https://i.etsystatic.com/6792355/r/il/fbea38/8889217650/il_1588xN.8889217650_bxla.jpg"},
            { id: 7,  name: "Vòng tay XM",         cat: "vongtay", price: 150000, old: 0,      img: "https://pos.nvncdn.com/cba2a3-7534/ps/A-844-Vong-tay-XM-S2-26103861-2.jpg?v=1796119165"},
            { id: 8,  name: "Khăn len móc tay",    cat: "len",     price: 140000, old: 0,      img: "https://i.etsystatic.com/68120572/r/il/329f41/8751152333/il_1588xN.8751152333_ai5q.jpg"},
            { id: 9,  name: "Nến thơm",            cat: "khac",    price: 80000,  old: 0,      img: "https://i.etsystatic.com/63000452/r/il/e49074/7419128934/il_600x600.7419128934_t1b3.jpg"},
            { id: 10, name: "Pin cài áo",          cat: "pincai",  price: 25000,  old: 35000,  img: "https://pos.nvncdn.com/cba2a3-7534/ps/A-880-Huy-hieu-VN-FOO-26043287.jpg?v=1777478199"},
            { id: 11, name: "Thiệp handmade",      cat: "thiep",   price: 35000,  old: 0,      img: "https://pos.nvncdn.com/cba2a3-7534/ps/B-033-Thiep-VN-APP-ANM-1010-26104608.jpg?v=1795687726"},
            { id: 12, name: "Sổ tay bánh mì Việt Nam",cat: "khac", price: 90000,  old: 120000,  img: "https://thecrafthouse.vn/cdn/shop/files/7_c537081445e44911810013d62723a095_7a9b27c0-5edf-485c-923b-669af08f0209.png?v=1737524977&width=800"}
        ];

        /* ========== TRẠNG THÁI BỘ LỌC ========== */
        let currentCat = "all";    // danh mục đang chọn
        let currentPrice = "all";  // mức giá đang chọn
        let currentSort = "default";
        let keyword = "";          // từ khoá tìm kiếm

        // Lấy phần tử trên trang
        const grid = document.getElementById("productGrid");
        const catFilter = document.getElementById("catFilter");
        const resultText = document.getElementById("resultText");
        const cartCount = document.getElementById("cartCount");

        /* Định dạng số thành tiền: 120000 -> 120.000đ */
        function money(n) {
            return n.toLocaleString("vi-VN") + "đ";
        }
        function imgHTML(p) {
            const isUrl = /^(https?:)?\/\//i.test(p.img) || /\.(jpe?g|png|webp|gif|svg)$/i.test(p.img);
            return isUrl ? `<img src="${p.img}" alt="${p.name}">` : p.img;
        }
        /* Bỏ dấu tiếng Việt để tìm kiếm "len" cũng ra "Đồ len", "gom" ra "Gốm" */
        function noAccent(str) {
            return str.normalize("NFD").replace(/[\u0300-\u036f]/g, "")
                      .replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase();
        }

        /*  VẼ DANH MỤC Ở SIDEBAR*/
        function renderCategories() {
            if (!catFilter) return;   // trang chi tiết không có sidebar
            let html = `<label><input type="radio" name="cat" value="all" ${currentCat === "all" ? "checked" : ""}>
                        Tất cả <span class="count">(${products.length})</span></label>`;
            for (const key in categories) {
                const n = products.filter(p => p.cat === key).length;
                html += `<label><input type="radio" name="cat" value="${key}" ${currentCat === key ? "checked" : ""}>
                         ${categories[key]} <span class="count">(${n})</span></label>`;
            }
            catFilter.innerHTML = html;
        }

        /* ========== LỌC + SẮP XẾP + VẼ SẢN PHẨM ========== */
        function render() {
            if (!grid) return;        // trang chi tiết không có lưới sản phẩm
            let list = products.slice();   // sao chép mảng để không làm hỏng dữ liệu gốc

            // 1. Lọc theo danh mục
            if (currentCat !== "all") list = list.filter(p => p.cat === currentCat);

            // 2. Lọc theo mức giá
            if (currentPrice !== "all") {
                const [min, max] = currentPrice.split("-").map(Number);
                list = list.filter(p => p.price >= min && p.price <= max);
            }

            // 3. Lọc theo từ khoá tìm kiếm
            if (keyword) {
                const k = noAccent(keyword);
                list = list.filter(p => noAccent(p.name).includes(k) || noAccent(categories[p.cat]).includes(k));
            }

            // 4. Sắp xếp
            if (currentSort === "price-asc")  list.sort((a, b) => a.price - b.price);
            if (currentSort === "price-desc") list.sort((a, b) => b.price - a.price);
            if (currentSort === "name")       list.sort((a, b) => a.name.localeCompare(b.name, "vi"));
            if (currentSort === "sale")       list.sort((a, b) => (b.old > 0) - (a.old > 0));

            // 5. Hiển thị
            if (resultText) resultText.textContent = `Hiển thị ${list.length} sản phẩm`;

            if (list.length === 0) {
                grid.innerHTML = `<div class="empty">😢 Không tìm thấy sản phẩm phù hợp.</div>`;
                return;
            }

            grid.innerHTML = list.map(p => {
                const percent = p.old ? Math.round((1 - p.price / p.old) * 100) : 0;
                return `
                <div class="product">
                    ${p.old ? `<span class="badge">-${percent}%</span>` : ""}
                    <a href="SanPham.html?id=${p.id}" class="product-img" style="background:${p.bg};">${imgHTML(p)}</a>
                    <div class="product-info">
                        <div class="product-cat">${categories[p.cat]}</div>
                        <h3><a href="SanPham.html?id=${p.id}">${p.name}</a></h3>
                        <div class="stars">${"★".repeat(p.rate)}${"☆".repeat(5 - p.rate)}</div>
                        <div class="price">
                            <span class="price-now">${money(p.price)}</span>
                            ${p.old ? `<span class="price-old">${money(p.old)}</span>` : ""}
                        </div>
                        <button class="btn-add" onclick="addToCart(${p.id})">Thêm vào giỏ</button>
                    </div>
                </div>`;
            }).join("");
        }

        /* ========== GIỎ HÀNG (lưu trong localStorage) ========== */
        function getCart() {
            try { return JSON.parse(localStorage.getItem("cart")) || []; }
            catch (e) { return []; }
        }
        function saveCart(cart) {
            try { localStorage.setItem("cart", JSON.stringify(cart)); } catch (e) {}
        }
        function updateCartCount() {
            const total = getCart().reduce((sum, item) => sum + item.qty, 0);
            if (cartCount) cartCount.textContent = total;
        }
        function addToCart(id) {
            const cart = getCart();
            const found = cart.find(i => i.id === id);
            if (found) found.qty++;
            else cart.push({ id: id, qty: 1 });
            saveCart(cart);
            updateCartCount();
            const p = products.find(x => x.id === id);
            showToast(`Đã thêm "${p.name}" vào giỏ hàng`);
        }

        /* ========== THÔNG BÁO NHỎ ========== */
        let toastTimer;
        function showToast(msg) {
            const t = document.getElementById("toast");
            if (!t) return;
            t.textContent = msg;
            t.classList.add("show");
            clearTimeout(toastTimer);
            toastTimer = setTimeout(() => t.classList.remove("show"), 2000);
        }

        /* ========== BẮT SỰ KIỆN ========== */
        // Chọn danh mục (dùng ủy quyền sự kiện vì danh mục được tạo bằng JS)
        if (catFilter) catFilter.addEventListener("change", e => {
            currentCat = e.target.value;
            render();
        });

        // Chọn mức giá
        document.querySelectorAll('input[name="price"]').forEach(r => {
            r.addEventListener("change", e => { currentPrice = e.target.value; render(); });
        });

        // Chọn cách sắp xếp
        const sortSelect = document.getElementById("sortSelect");
        if (sortSelect) sortSelect.addEventListener("change", e => {
            currentSort = e.target.value;
            render();
        });

        // Gõ vào ô tìm kiếm
        const searchInput = document.getElementById("searchInput");
        if (searchInput) searchInput.addEventListener("input", e => {
            keyword = e.target.value.trim();
            render();
        });

        /* ========== KHỞI TẠO ========== */
        // Nếu đường dẫn có ?cat=len thì chọn sẵn danh mục đó (từ menu con)
        const urlCat = new URLSearchParams(location.search).get("cat");
        if (urlCat && categories[urlCat]) currentCat = urlCat;

        renderCategories();
        render();
        updateCartCount();