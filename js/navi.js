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

const NAV_ITEMS = [
    { label: "Tin tức", href: "tintuc.html" },
    { label: "Giới thiệu", href: "about.html" },
    {
        label: "Sản phẩm",
        href: "CuaHang.html",
        children: [
            { label: "Đồ len", href: "CuaHang.html?cat=len" },
            { label: "Gốm", href: "CuaHang.html?cat=gom" },
            { label: "Vòng tay", href: "CuaHang.html?cat=vongtay" },
            { label: "Pin cài", href: "CuaHang.html?cat=pincai" },
            { label: "Thiệp", href: "CuaHang.html?cat=thiep" },
            { label: "Khác", href: "CuaHang.html?cat=khac" }
        ]
    },
    { label: "Tuyển dụng", href: "tuyendung.html" },
    { label: "Điều khoản", href: "dieukhoan.html" },
    { label: "Bảo mật", href: "baomat.html" },
    { label: "Liên hệ", href: "index.html#lh" },
    { label: "Đăng nhập", href: "login.html", isAuthLink: true }
];

function getCurrentPage() {
    const path = window.location.pathname.split("/").pop();
    return path || "index.html";
}

function renderUnifiedNav() {
    const navEl = document.querySelector("header.menu .nav");
    if (!navEl) return;

    const currentPage = getCurrentPage();

    navEl.innerHTML = NAV_ITEMS.map(item => {
        const isActive = currentPage.toLowerCase() === item.href.toLowerCase();
        const activeClass = isActive ? ` class="active"` : "";
        const authAttr = item.isAuthLink ? ` data-auth-link="true"` : "";

        if (item.children && item.children.length) {
            const subHtml = item.children
                .map(sub => `<li><a href="${sub.href}">${sub.label}</a></li>`)
                .join("");
            return `<li><a href="${item.href}"${activeClass}>${item.label}</a><ul>${subHtml}</ul></li>`;
        }

        return `<li><a href="${item.href}"${activeClass}${authAttr}>${item.label}</a></li>`;
    }).join("");

    // Chuẩn hóa logo: mở trang chủ cùng tab cho nhất quán
    const logoEl = document.querySelector("header.menu .logo");
    if (logoEl) {
        logoEl.setAttribute("href", "index.html");
        logoEl.removeAttribute("target");
    }
}

function syncCartBadge() {
    const badge = document.getElementById("cartCount");
    if (!badge) return;
    try {
        const cart = JSON.parse(localStorage.getItem("cart")) || [];
        const total = cart.reduce((sum, item) => sum + (Number(item.qty) || 0), 0);
        badge.textContent = total;
    } catch (e) {
        badge.textContent = "0";
    }
}

function updateAuthNavState(user) {
    const authLink = document.querySelector('header.menu .nav a[data-auth-link="true"]');
    if (!authLink) return;

    const currentPage = getCurrentPage();
    if (user) {
        const displayName = user.displayName || (user.email ? user.email.split("@")[0] : "Tài khoản");
        authLink.textContent = `👤 ${displayName}`;
        authLink.title = `Đã đăng nhập (${user.email || displayName}) - Xem trang cá nhân`;
        authLink.href = "login.html";
    } else {
        authLink.textContent = "Đăng nhập";
        authLink.title = "Đăng nhập hoặc đăng ký tài khoản";
        authLink.href = currentPage.toLowerCase() === "giohang.html"
            ? "login.html?redirect=GioHang.html"
            : "login.html";
    }

    // Phát sự kiện để các trang như GioHang.html phản ứng ngay khi trạng thái auth đổi
    window.dispatchEvent(new CustomEvent("crafti3:auth-change", { detail: { user } }));
}

renderUnifiedNav();
syncCartBadge();
window.addEventListener("storage", syncCartBadge);

onAuthStateChanged(auth, (user) => {
    updateAuthNavState(user);
});