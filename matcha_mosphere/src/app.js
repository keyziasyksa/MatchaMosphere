/**
 * MatchaMosphere Application Helper & UX Enhancements
 * Menangani penutupan modal/drawer saat area luar diklik atau tombol Escape ditekan.
 */
document.addEventListener("DOMContentLoaded", () => {
    const customModal = document.getElementById("customModal");
    const cartDrawerOverlay = document.getElementById("cartDrawerOverlay");
    const receiptModal = document.getElementById("receiptModal");

    if (customModal) {
        customModal.addEventListener("click", (e) => {
            if (e.target === customModal) {
                customModal.classList.remove("active");
            }
        });
    }

    if (cartDrawerOverlay) {
        cartDrawerOverlay.addEventListener("click", (e) => {
            if (e.target === cartDrawerOverlay) {
                cartDrawerOverlay.classList.remove("active");
            }
        });
    }

    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") {
            if (customModal && customModal.classList.contains("active")) {
                customModal.classList.remove("active");
            }
            if (cartDrawerOverlay && cartDrawerOverlay.classList.contains("active")) {
                cartDrawerOverlay.classList.remove("active");
            }
            if (receiptModal && receiptModal.classList.contains("active")) {
                closeReceipt();
            }
        }
    });
});