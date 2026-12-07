// --- Security & Domain Configuration ---
// เว้นว่าง [] = อนุญาตบัญชี Google ที่ยืนยันอีเมลแล้วทุกโดเมน
// ตัวอย่างการจำกัดโดเมน: ['dot.go.th'] (รับเฉพาะอีเมลที่ลงท้ายด้วย @dot.go.th)
const ALLOWED_EMAIL_DOMAINS = [];
const DEFAULT_AVATAR_URL = 'S__237256707.jpg';

// --- Firebase Configuration ---
// ใช้การตั้งค่าเดียวกันกับระบบหลัก โดยแยก Node ข้อมูลเป็น 'photographer_bookings'
const firebaseConfig = {
  apiKey: "AIzaSyAz5Mx6GdnyxxrgT1mRvshVw3jHs8ww7yQ",
  authDomain: "reserve-meeting-room-2a1af.firebaseapp.com",
  databaseURL: "https://reserve-meeting-room-2a1af-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "reserve-meeting-room-2a1af",
  storageBucket: "reserve-meeting-room-2a1af.firebasestorage.app",
  messagingSenderId: "487896334123",
  appId: "1:487896334123:web:effef836250854b9c40f6e",
  measurementId: "G-5WR0RSLTZT"
};

// Initialize Firebase
let database = null;
let auth = null;
if (typeof firebase !== 'undefined' && firebaseConfig.apiKey && firebaseConfig.apiKey !== "YOUR_API_KEY") {
    try {
        if (!firebase.apps || firebase.apps.length === 0) {
            firebase.initializeApp(firebaseConfig);
        }
        database = firebase.database();
        auth = firebase.auth();
    } catch (e) {
        console.error("Firebase initialization error:", e);
        if (firebase.apps && firebase.apps.length > 0) {
            database = firebase.database();
            auth = firebase.auth();
        }
    }
} else {
    console.warn("Firebase SDK or config is unavailable.");
}

// 3 Photographers Data
const photographers = [
    {
        id: 1,
        name: "ช่างภาพหนึ่ง",
        nickname: "หนึ่ง",
        category: "ภาพนิ่ง (Photo)",
        defaultService: "ภาพนิ่ง (Photo)",
        icon: "photo_camera",
        tag: "เชี่ยวชาญภาพนิ่ง",
        image: "https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=800&q=80"
    },
    {
        id: 2,
        name: "ช่างภาพสอง",
        nickname: "สอง",
        category: "วิดีโอ (Video)",
        defaultService: "วิดีโอ (Video)",
        icon: "videocam",
        tag: "เชี่ยวชาญวิดีโอ",
        image: "https://images.unsplash.com/photo-1574717024653-61fd2cf4d44d?auto=format&fit=crop&w=800&q=80"
    },
    {
        id: 3,
        name: "ช่างภาพสาม",
        nickname: "สาม",
        category: "ภาพนิ่งและวิดีโอ (Photo & Video)",
        defaultService: "ภาพนิ่งและวิดีโอ (Photo & Video)",
        icon: "video_camera_front",
        tag: "ครบวงจร ภาพ & วิดีโอ",
        image: "https://images.unsplash.com/photo-1533158307587-828f0a76ef46?auto=format&fit=crop&w=800&q=80"
    }
];

// Additional Services Data (Equipment & Studio)
const otherServices = [
    {
        id: "equipment",
        name: "จองอุปกรณ์",
        category: "ยืม-คืนอุปกรณ์",
        defaultService: "จองอุปกรณ์",
        icon: "inventory_2",
        tag: "อุปกรณ์โสตฯ",
        description: "จองยืมอุปกรณ์ถ่ายภาพ วิดีโอ ไมโครโฟน ขาตั้งกล้อง และไฟส่องสว่าง (โปรดระบุรายการอุปกรณ์ที่ต้องการ)",
        buttonText: "จองอุปกรณ์",
        image: "https://images.unsplash.com/photo-1516961642265-531546e84af2?auto=format&fit=crop&w=800&q=80"
    },
    {
        id: "studio",
        name: "ห้องสตูดิโอ",
        category: "สตูดิโอ",
        defaultService: "ห้องสตูดิโอ ทำสื่อประชาสัมพันธ์",
        icon: "photo_camera_front",
        tag: "ทำสื่อประชาสัมพันธ์",
        description: "จองห้องสตูดิโอสำหรับถ่ายภาพนิ่ง บันทึกวิดีโอ ไลฟ์สด และผลิตสื่อประชาสัมพันธ์ขององค์กร",
        buttonText: "จองห้องสตูดิโอ",
        image: "https://images.unsplash.com/photo-1598488035139-bdbb2231ce04?auto=format&fit=crop&w=800&q=80"
    }
];

// Global Bookings & Auth State
let bookings = [];
let searchQuery = "";
let selectedPhotographerFilter = "all";
let currentPage = 1;
const rowsPerPage = 10;
let hasInitializedRealtime = false;
let knownBookingKeys = new Set();
let currentUser = null;
let isAdmin = false;
let pendingCancelKey = null;
let preserveAuthErrorOnNextSignOut = false;

// --- Security & Formatting Helpers ---
function escapeHtml(value) {
    if (value === null || value === undefined) return '';
    return String(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function isPermissionOrAuthError(error) {
    if (!error) return false;
    const code = String(error.code || '').toLowerCase();
    const message = String(error.message || '').toLowerCase();
    return (
        code.includes('permission_denied') ||
        code.includes('permission-denied') ||
        code.startsWith('auth/') ||
        code.includes('unauthenticated') ||
        code.includes('unauthorized') ||
        message.includes('permission_denied') ||
        message.includes('permission denied')
    );
}

function isInAppBrowser() {
    const ua = navigator.userAgent || navigator.vendor || '';
    const knownInApp = /(Line\/|FBAN|FBAV|Instagram|Twitter|MicroMessenger|KAKAOTALK|; wv\)|WebView)/i;
    const iosWebView = /(iPhone|iPod|iPad).*AppleWebKit(?!.*Safari)/i;
    return knownInApp.test(ua) || iosWebView.test(ua);
}

function isEmailAllowed(user) {
    if (!user || !user.email) return false;
    if (user.emailVerified === false) return false;
    if (!Array.isArray(ALLOWED_EMAIL_DOMAINS) || ALLOWED_EMAIL_DOMAINS.length === 0) {
        return true;
    }
    const parts = String(user.email).trim().toLowerCase().split('@');
    if (parts.length !== 2) return false;
    const userDomain = parts[1];
    return ALLOWED_EMAIL_DOMAINS.some((domain) => {
        const normalized = String(domain).trim().toLowerCase().replace(/^@/, '');
        return normalized.length > 0 && userDomain === normalized;
    });
}

function getLocalTodayStr() {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

function formatThaiDate(dateStr, monthStyle = 'short') {
    if (!dateStr) return 'เลือกวันที่ (วัน เดือน ปี)';
    const parts = String(dateStr).split('-');
    if (parts.length !== 3) return String(dateStr);
    const dateObj = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    if (Number.isNaN(dateObj.getTime())) return String(dateStr);
    return dateObj.toLocaleDateString('th-TH', { year: 'numeric', month: monthStyle, day: 'numeric' });
}

function updateBookingDateDisplay() {
    const dateInput = document.getElementById('booking-date');
    const dateDisplay = document.getElementById('booking-date-display');
    if (!dateInput || !dateDisplay) return;
    dateDisplay.textContent = dateInput.value
        ? formatThaiDate(dateInput.value, 'long')
        : 'เลือกวันที่ (วัน เดือน ปี)';
}

function canCancelBooking(booking) {
    if (!currentUser || !booking || !booking.key) return false;
    if (isAdmin === true) return true;
    return Boolean(booking.ownerUid && booking.ownerUid === currentUser.uid);
}

// DOM Elements
const authOverlay = document.getElementById('auth-overlay');
const authLoading = document.getElementById('auth-loading');
const authActions = document.getElementById('auth-actions');
const authError = document.getElementById('auth-error');
const authDomainHint = document.getElementById('auth-domain-hint');
const btnGoogleLogin = document.getElementById('btn-google-login');
const appContainer = document.getElementById('app-container');

const userProfile = document.getElementById('user-profile');
const userAvatar = document.getElementById('user-avatar');
const userNameEl = document.getElementById('user-name');
const userEmailEl = document.getElementById('user-email');
const userRoleBadge = document.getElementById('user-role-badge');
const btnLogout = document.getElementById('btn-logout');
const btnHeaderLogout = document.getElementById('btn-header-logout');
const btnAddBooking = document.getElementById('btn-add-booking');

const themeToggle = document.getElementById('theme-toggle');
const serviceGrid = document.getElementById('service-grid');
const otherServicesGrid = document.getElementById('other-services-grid');
const modalOverlay = document.getElementById('booking-modal');
const closeModalBtn = document.getElementById('close-modal');
const cancelBookingBtn = document.getElementById('cancel-booking');
const bookingForm = document.getElementById('booking-form');
const modalServiceName = document.getElementById('modal-service-name');
const modalServiceDesc = document.getElementById('modal-service-desc');

const cancelConfirmModal = document.getElementById('cancel-confirm-modal');
const closeCancelModalBtn = document.getElementById('close-cancel-modal');
const dismissCancelModalBtn = document.getElementById('dismiss-cancel-modal');
const confirmCancelBookingBtn = document.getElementById('confirm-cancel-booking-btn');
const cancelSummaryTitle = document.getElementById('cancel-summary-title');
const cancelSummaryTarget = document.getElementById('cancel-summary-target');
const cancelSummaryDatetime = document.getElementById('cancel-summary-datetime');

const toast = document.getElementById('toast');
const scheduleTbody = document.getElementById('schedule-tbody');
const globalSearch = document.getElementById('global-search');

// Views & Navigation
const navBook = document.getElementById('nav-book');
const navSchedule = document.getElementById('nav-schedule');
const viewBooking = document.getElementById('view-booking');
const viewSchedule = document.getElementById('view-schedule');

// Avatar fallback without inline onerror
if (userAvatar) {
    userAvatar.addEventListener('error', () => {
        if (!userAvatar.src.endsWith(DEFAULT_AVATAR_URL)) {
            userAvatar.src = DEFAULT_AVATAR_URL;
        }
    });
}

if (navBook && navSchedule && viewBooking && viewSchedule) {
    navBook.addEventListener('click', (e) => {
        e.preventDefault();
        navBook.classList.add('active');
        navSchedule.classList.remove('active');
        viewBooking.style.display = 'block';
        viewSchedule.style.display = 'none';
    });

    navSchedule.addEventListener('click', (e) => {
        e.preventDefault();
        navSchedule.classList.add('active');
        navBook.classList.remove('active');
        viewBooking.style.display = 'none';
        viewSchedule.style.display = 'block';
        renderSchedule();
    });
}

if (btnAddBooking) {
    btnAddBooking.addEventListener('click', () => {
        window.openBookingModal();
    });
}

// Theme Management
function toggleTheme() {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('theme', newTheme);
    if (themeToggle) {
        const icon = themeToggle.querySelector('.material-symbols-rounded');
        if (icon) icon.textContent = newTheme === 'dark' ? 'light_mode' : 'dark_mode';
    }
}

const savedTheme = localStorage.getItem('theme') || 'light';
document.documentElement.setAttribute('data-theme', savedTheme);
if (savedTheme === 'dark' && themeToggle) {
    const icon = themeToggle.querySelector('.material-symbols-rounded');
    if (icon) icon.textContent = 'light_mode';
}
if (themeToggle) {
    themeToggle.addEventListener('click', toggleTheme);
}

// --- Auth UI Helpers ---
function showAuthError(message) {
    if (!authError) return;
    authError.textContent = message;
    authError.style.display = 'block';
}

function clearAuthError() {
    if (!authError) return;
    authError.textContent = '';
    authError.style.display = 'none';
}

function setAuthLoading(loading) {
    if (authLoading) authLoading.style.display = loading ? 'inline-flex' : 'none';
    if (authActions) authActions.style.display = loading ? 'none' : 'flex';
}

function updateAuthDomainHint() {
    if (!authDomainHint) return;
    if (Array.isArray(ALLOWED_EMAIL_DOMAINS) && ALLOWED_EMAIL_DOMAINS.length > 0) {
        const formattedDomains = ALLOWED_EMAIL_DOMAINS
            .map(d => `@${String(d).trim().replace(/^@/, '')}`)
            .join(', ');
        authDomainHint.textContent = `จำกัดสิทธิ์เฉพาะบัญชีอีเมลองค์กร (${formattedDomains}) เท่านั้น`;
        authDomainHint.style.display = 'block';
    } else {
        authDomainHint.textContent = '';
        authDomainHint.style.display = 'none';
    }
}

function updateUserProfileUI(user, adminFlag) {
    if (userProfile) userProfile.style.display = 'flex';
    if (userAvatar) {
        userAvatar.src = (user && user.photoURL) ? user.photoURL : DEFAULT_AVATAR_URL;
    }
    if (userNameEl) {
        userNameEl.textContent = (user && (user.displayName || user.email)) || 'ผู้ใช้งาน';
    }
    if (userEmailEl) {
        userEmailEl.textContent = (user && user.email) ? user.email : '';
    }
    if (userRoleBadge) {
        userRoleBadge.textContent = adminFlag ? 'ผู้ดูแลระบบ' : 'ผู้ใช้งาน';
        userRoleBadge.classList.toggle('is-admin', Boolean(adminFlag));
    }
}

async function checkAdminStatus(uid) {
    if (!database || !uid) return false;
    try {
        const snapshot = await database.ref(`photographer_admins/${uid}`).once('value');
        return snapshot.val() === true;
    } catch (error) {
        console.warn('Unable to verify admin status, defaulting to standard user:', error);
        return false;
    }
}

function clearSessionAndDom() {
    if (database) {
        try {
            database.ref('photographer_bookings').off();
        } catch (e) {
            console.warn('Error detaching database listener:', e);
        }
    }

    bookings = [];
    knownBookingKeys.clear();
    hasInitializedRealtime = false;
    currentUser = null;
    isAdmin = false;
    pendingCancelKey = null;
    searchQuery = '';
    currentPage = 1;

    if (globalSearch) globalSearch.value = '';
    if (scheduleTbody) scheduleTbody.innerHTML = '';
    if (serviceGrid) serviceGrid.innerHTML = '';
    if (otherServicesGrid) otherServicesGrid.innerHTML = '';

    const paginationControls = document.getElementById('pagination-controls');
    if (paginationControls) paginationControls.innerHTML = '';

    const calendarEl = document.getElementById('sidebar-calendar');
    if (calendarEl) calendarEl.innerHTML = '';

    const resourceAlertEl = document.getElementById('resource-alert-indicator');
    if (resourceAlertEl) {
        resourceAlertEl.style.display = 'none';
        resourceAlertEl.innerHTML = '';
    }

    const statusIndicator = document.getElementById('booking-status-indicator');
    if (statusIndicator) {
        statusIndicator.innerHTML = `
            <span class="material-symbols-rounded indicator-icon">hourglass_empty</span>
            <span class="indicator-text">กำลังโหลดสถานะ...</span>
        `;
    }

    closeBookingModal();
    closeCancelConfirmModal();

    if (appContainer) appContainer.style.display = 'none';
    if (authOverlay) authOverlay.style.display = 'flex';
}

async function handleGoogleLogin() {
    if (!auth) {
        showAuthError('ระบบยืนยันตัวตน Firebase Auth ยังไม่พร้อมใช้งาน กรุณาตรวจสอบการเชื่อมต่ออินเทอร์เน็ต');
        return;
    }

    clearAuthError();

    if (isInAppBrowser()) {
        const inAppMsg = 'เบราว์เซอร์ภายในแอป (เช่น LINE หรือ Facebook) ไม่รองรับการเข้าสู่ระบบด้วย Google กรุณาคัดลอกลิงก์นี้ไปเปิดใน Chrome หรือ Safari แทนครับ';
        showAuthError(inAppMsg);
        showToast(inAppMsg, true);
        return;
    }

    const provider = new firebase.auth.GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });

    if (btnGoogleLogin) btnGoogleLogin.disabled = true;

    try {
        await auth.signInWithPopup(provider);
    } catch (error) {
        console.error('Google signInWithPopup error:', error);
        const code = error && error.code ? error.code : '';

        if (code === 'auth/popup-blocked') {
            showAuthError('เบราว์เซอร์บล็อกหน้าต่างป๊อปอัป กำลังเปลี่ยนเส้นทางเพื่อเข้าสู่ระบบด้วย Google...');
            try {
                await auth.signInWithRedirect(provider);
                return;
            } catch (redirectErr) {
                console.error('Google signInWithRedirect error:', redirectErr);
                showAuthError('ไม่สามารถเปลี่ยนเส้นทางเข้าสู่ระบบได้ กรุณาลองเปิดผ่าน Chrome หรือ Safari');
            }
        } else if (code === 'auth/operation-not-supported-in-this-environment') {
            const msg = 'สภาพแวดล้อมหรือเบราว์เซอร์นี้ไม่รองรับการเข้าสู่ระบบด้วย Google (เช่น เปิดจาก LINE/In-App Browser) กรุณาเปิดลิงก์ใน Chrome หรือ Safari';
            showAuthError(msg);
            showToast(msg, true);
        } else if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
            showAuthError('ยกเลิกหน้าต่างเข้าสู่ระบบ กรุณากดปุ่ม "เข้าสู่ระบบด้วย Google" เพื่อลองใหม่อีกครั้ง');
        } else if (code === 'auth/unauthorized-domain') {
            showAuthError('โดเมนของเว็บไซต์นี้ยังไม่ได้รับอนุญาตใน Firebase Authentication (Authorized Domains)');
        } else {
            showAuthError(`ไม่สามารถเข้าสู่ระบบได้ (${code || 'unknown-error'}) กรุณาลองใหม่อีกครั้ง`);
        }
    } finally {
        if (btnGoogleLogin) btnGoogleLogin.disabled = false;
    }
}

async function handleLogout() {
    preserveAuthErrorOnNextSignOut = false;
    try {
        localStorage.removeItem('photographer_bookings_data');
    } catch (e) {
        console.warn('Unable to clear legacy localStorage cache:', e);
    }

    clearSessionAndDom();
    clearAuthError();
    setAuthLoading(false);

    if (auth) {
        try {
            await auth.signOut();
        } catch (error) {
            console.error('Sign out error:', error);
        }
    }

    showToast('ออกจากระบบเรียบร้อยแล้ว');
}

if (btnGoogleLogin) {
    btnGoogleLogin.addEventListener('click', handleGoogleLogin);
}
if (btnLogout) {
    btnLogout.addEventListener('click', handleLogout);
}
if (btnHeaderLogout) {
    btnHeaderLogout.addEventListener('click', handleLogout);
}

function initAuth() {
    updateAuthDomainHint();

    if (!auth) {
        setAuthLoading(false);
        showAuthError('ไม่สามารถโหลด Firebase Authentication ได้ กรุณารีเฟรชหน้าเว็บ');
        return;
    }

    setAuthLoading(true);

    // Handle redirect result if fallback signInWithRedirect was used
    auth.getRedirectResult().catch((error) => {
        console.error('Google redirect result error:', error);
        const code = error && error.code ? error.code : '';
        if (code === 'auth/operation-not-supported-in-this-environment') {
            showAuthError('เบราว์เซอร์ภายในแอปไม่รองรับการเข้าสู่ระบบด้วย Google กรุณาเปิดลิงก์ใน Chrome หรือ Safari');
        } else if (code) {
            showAuthError(`การเข้าสู่ระบบไม่สำเร็จ (${code}) กรุณาลองใหม่อีกครั้ง`);
        }
    });

    auth.onAuthStateChanged(async (user) => {
        if (!user) {
            clearSessionAndDom();
            setAuthLoading(false);
            if (!preserveAuthErrorOnNextSignOut) {
                clearAuthError();
                if (isInAppBrowser()) {
                    showAuthError('ตรวจพบว่าเปิดผ่านเบราว์เซอร์ภายในแอป (เช่น LINE/Facebook) ซึ่งอาจถูก Google บล็อกการเข้าสู่ระบบ แนะนำให้เปิดลิงก์ใน Chrome หรือ Safari ครับ');
                }
            }
            preserveAuthErrorOnNextSignOut = false;
            return;
        }

        if (!isEmailAllowed(user)) {
            const domainList = ALLOWED_EMAIL_DOMAINS
                .map(d => `@${String(d).trim().replace(/^@/, '')}`)
                .join(', ');
            const rejectMsg = domainList
                ? `บัญชีอีเมล "${user.email || '-'}" ไม่ได้รับอนุญาตให้เข้าใช้งานระบบ (อนุญาตเฉพาะ ${domainList})`
                : `บัญชีอีเมล "${user.email || '-'}" ยังไม่ได้ยืนยันอีเมล จึงไม่สามารถเข้าใช้งานระบบได้`;

            preserveAuthErrorOnNextSignOut = true;
            clearSessionAndDom();
            showAuthError(rejectMsg);
            showToast(rejectMsg, true);
            setAuthLoading(false);

            try {
                await auth.signOut();
            } catch (signOutErr) {
                console.error('Forced signOut error:', signOutErr);
            }
            return;
        }

        // Authenticated and allowed
        setAuthLoading(true);
        currentUser = user;
        isAdmin = await checkAdminStatus(user.uid);
        updateUserProfileUI(user, isAdmin);

        clearAuthError();
        if (authOverlay) authOverlay.style.display = 'none';
        if (appContainer) appContainer.style.display = '';

        renderPhotographers();
        renderOtherServices();
        renderCalendar();
        setupDatabaseListener();
    });
}

// Filter by Photographer Chips
function setupPhotographerFilters() {
    const filterContainer = document.getElementById('photographer-filter-bar');
    if (!filterContainer) return;

    filterContainer.addEventListener('click', (e) => {
        const chip = e.target.closest('.filter-chip');
        if (!chip) return;

        filterContainer.querySelectorAll('.filter-chip').forEach(c => c.classList.remove('active'));
        chip.classList.add('active');

        selectedPhotographerFilter = chip.dataset.photographer || 'all';
        currentPage = 1;
        renderSchedule();
    });
}

// Search Handling
if (globalSearch) {
    globalSearch.addEventListener('input', (e) => {
        searchQuery = e.target.value.trim().toLowerCase();
        currentPage = 1;
        if (searchQuery.length > 0 && viewBooking && viewBooking.style.display !== 'none' && navSchedule) {
            navSchedule.click();
        } else {
            renderSchedule();
        }
    });
}

// Event Delegation for Booking Cards (Photographers & Other Services)
function setupCardBookingDelegation() {
    const handleCardClick = (e) => {
        const btn = e.target.closest('.btn-book[data-booking-target]');
        if (!btn) return;
        const target = btn.dataset.bookingTarget;
        if (target) {
            window.openBookingModal(target);
        }
    };

    if (serviceGrid) serviceGrid.addEventListener('click', handleCardClick);
    if (otherServicesGrid) otherServicesGrid.addEventListener('click', handleCardClick);
}

// Event Delegation for Cancel Booking in Schedule Table
function setupScheduleActionDelegation() {
    if (!scheduleTbody) return;
    scheduleTbody.addEventListener('click', (e) => {
        const cancelBtn = e.target.closest('.btn-cancel-booking');
        if (!cancelBtn) return;
        const bookingKey = cancelBtn.dataset.bookingKey;
        if (bookingKey) {
            openCancelConfirmModal(bookingKey);
        }
    });
}

// Event Delegation for Sidebar Calendar Month Navigation
function setupCalendarDelegation() {
    const calendarEl = document.getElementById('sidebar-calendar');
    if (!calendarEl) return;
    calendarEl.addEventListener('click', (e) => {
        const navBtn = e.target.closest('button[data-cal-offset]');
        if (!navBtn) return;
        const offset = Number(navBtn.dataset.calOffset);
        if (!Number.isNaN(offset)) {
            window.changeCalendarMonth(offset);
        }
    });
}

// Helper: Check if a photographer/service has jobs today
function getPhotographerTodayJobs(photographerName) {
    const todayStr = getLocalTodayStr();
    return bookings.filter(b => (b.photographer === photographerName || b.photographerName === photographerName) && b.date === todayStr);
}

// Render 3 Photographers Cards
function renderPhotographers() {
    if (!serviceGrid) return;
    serviceGrid.innerHTML = '';

    photographers.forEach(p => {
        const todayJobs = getPhotographerTodayJobs(p.name);
        const isBusyToday = todayJobs.length > 0;

        const availabilityBadge = isBusyToday
            ? `<span class="photographer-avail-badge photographer-avail-busy"><span class="material-symbols-rounded" style="font-size: 14px;">event_busy</span> ติดคิวงานวันนี้ (${escapeHtml(todayJobs.length)})</span>`
            : `<span class="photographer-avail-badge photographer-avail-free"><span class="material-symbols-rounded" style="font-size: 14px;">check_circle</span> ว่างพร้อมรับงาน</span>`;

        const safeName = escapeHtml(p.name);
        const safeTag = escapeHtml(p.tag);
        const safeCategory = escapeHtml(p.category);
        const safeIcon = escapeHtml(p.icon);
        const safeImage = escapeHtml(p.image);

        const cardHTML = `
            <div class="room-card" data-id="${escapeHtml(p.id)}">
                <div class="room-image" style="position: relative;">
                    <img src="${safeImage}" alt="${safeName}" loading="lazy" style="height: 100%; width: 100%; object-fit: cover;">
                    <span class="service-badge">
                        <span class="material-symbols-rounded" style="font-size: 14px;">star</span> ${safeTag}
                    </span>
                    ${availabilityBadge}
                </div>
                <div class="room-content">
                    <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 6px;">
                        <span class="badge-service">
                            <span class="material-symbols-rounded" style="font-size: 14px;">${safeIcon}</span> ${safeCategory}
                        </span>
                    </div>
                    <h4 class="room-title">${safeName}</h4>

                    <div class="room-footer" style="justify-content: flex-end;">
                        <button type="button" class="btn-book" data-booking-target="${safeName}" style="display: inline-flex; align-items: center; gap: 6px;">
                            <span class="material-symbols-rounded" style="font-size: 17px;">event_available</span>
                            <span>จอง ${safeName}</span>
                        </button>
                    </div>
                </div>
            </div>
        `;
        serviceGrid.insertAdjacentHTML('beforeend', cardHTML);
    });
}

// Render Other Services Cards (Equipment & Studio)
function renderOtherServices() {
    if (!otherServicesGrid) return;
    otherServicesGrid.innerHTML = '';

    otherServices.forEach(s => {
        const todayJobs = getPhotographerTodayJobs(s.name);
        const isBusyToday = todayJobs.length > 0;

        let availabilityBadge = '';
        if (s.id === 'studio') {
            availabilityBadge = isBusyToday
                ? `<span class="photographer-avail-badge photographer-avail-busy"><span class="material-symbols-rounded" style="font-size: 14px;">event_busy</span> มีการจองวันนี้ (${escapeHtml(todayJobs.length)})</span>`
                : `<span class="photographer-avail-badge photographer-avail-free"><span class="material-symbols-rounded" style="font-size: 14px;">check_circle</span> ว่างพร้อมใช้งาน</span>`;
        } else {
            availabilityBadge = isBusyToday
                ? `<span class="photographer-avail-badge photographer-avail-busy"><span class="material-symbols-rounded" style="font-size: 14px;">inventory_2</span> มีรายการยืมวันนี้ (${escapeHtml(todayJobs.length)})</span>`
                : `<span class="photographer-avail-badge photographer-avail-free"><span class="material-symbols-rounded" style="font-size: 14px;">check_circle</span> พร้อมให้บริการ</span>`;
        }

        const safeName = escapeHtml(s.name);
        const safeDisplayTitle = escapeHtml(s.name === 'ห้องสตูดิโอ' ? 'จองห้องสตูดิโอ ทำสื่อประชาสัมพันธ์' : s.name);
        const safeTag = escapeHtml(s.tag);
        const safeCategory = escapeHtml(s.category);
        const safeIcon = escapeHtml(s.icon);
        const safeDesc = escapeHtml(s.description);
        const safeButtonText = escapeHtml(s.buttonText);
        const safeImage = escapeHtml(s.image);

        const cardHTML = `
            <div class="room-card" data-id="${escapeHtml(s.id)}">
                <div class="room-image" style="position: relative;">
                    <img src="${safeImage}" alt="${safeName}" loading="lazy" style="height: 100%; width: 100%; object-fit: cover;">
                    <span class="service-badge">
                        <span class="material-symbols-rounded" style="font-size: 14px;">${safeIcon}</span> ${safeTag}
                    </span>
                    ${availabilityBadge}
                </div>
                <div class="room-content">
                    <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 6px;">
                        <span class="badge-service">
                            <span class="material-symbols-rounded" style="font-size: 14px;">${safeIcon}</span> ${safeCategory}
                        </span>
                    </div>
                    <h4 class="room-title" style="font-size: 1.15rem; margin-bottom: 6px;">${safeDisplayTitle}</h4>
                    <p style="font-size: 0.88rem; color: var(--text-muted); line-height: 1.5; margin-bottom: 4px;">${safeDesc}</p>

                    <div class="room-footer" style="margin-top: 18px; justify-content: flex-end;">
                        <button type="button" class="btn-book" data-booking-target="${safeName}" style="display: inline-flex; align-items: center; gap: 6px;">
                            <span class="material-symbols-rounded" style="font-size: 18px;">event_available</span>
                            <span>${safeButtonText}</span>
                        </button>
                    </div>
                </div>
            </div>
        `;
        otherServicesGrid.insertAdjacentHTML('beforeend', cardHTML);
    });
}

// Render Schedule Table
function renderSchedule() {
    if (!scheduleTbody) return;
    scheduleTbody.innerHTML = '';
    const paginationControls = document.getElementById('pagination-controls');

    // Filter by photographer filter
    let filteredBookings = [...bookings];
    if (selectedPhotographerFilter && selectedPhotographerFilter !== "all") {
        filteredBookings = filteredBookings.filter(b =>
            (b.photographer === selectedPhotographerFilter) ||
            (b.photographerName === selectedPhotographerFilter)
        );
    }

    // Filter by search query if any
    if (searchQuery) {
        filteredBookings = filteredBookings.filter(b =>
            (b.title && String(b.title).toLowerCase().includes(searchQuery)) ||
            (b.photographer && String(b.photographer).toLowerCase().includes(searchQuery)) ||
            (b.bookedBy && String(b.bookedBy).toLowerCase().includes(searchQuery)) ||
            (b.location && String(b.location).toLowerCase().includes(searchQuery)) ||
            (b.serviceType && String(b.serviceType).toLowerCase().includes(searchQuery)) ||
            (b.equipment && String(b.equipment).toLowerCase().includes(searchQuery)) ||
            (b.phone && String(b.phone).toLowerCase().includes(searchQuery))
        );
    }

    if (filteredBookings.length === 0) {
        let emptyMsg = "ยังไม่มีข้อมูลคิวงานช่างภาพในระบบ";
        if (searchQuery) {
            emptyMsg = `ไม่พบคิวงานที่ตรงกับคำค้นหา "${searchQuery}"`;
        } else if (selectedPhotographerFilter !== "all") {
            emptyMsg = `ยังไม่มีคิวงานของ "${selectedPhotographerFilter}"`;
        }

        scheduleTbody.innerHTML = `
            <tr>
                <td colspan="9" style="text-align: center; padding: 32px; color: var(--text-muted);">
                    <span class="material-symbols-rounded" style="font-size: 32px; display: block; margin-bottom: 8px; opacity: 0.6;">calendar_today</span>
                    ${escapeHtml(emptyMsg)}
                </td>
            </tr>
        `;
        if (paginationControls) paginationControls.innerHTML = '';
        updateBookingStatus();
        renderCalendar();
        return;
    }

    // Sort bookings by date descending, then start time
    const sortedBookings = [...filteredBookings].sort((a, b) => {
        if (a.date !== b.date) return new Date(b.date) - new Date(a.date);
        return String(a.startTime || '').localeCompare(String(b.startTime || ''));
    });

    const totalPages = Math.ceil(sortedBookings.length / rowsPerPage);
    if (currentPage > totalPages && totalPages > 0) currentPage = totalPages;

    const startIndex = (currentPage - 1) * rowsPerPage;
    const paginatedBookings = sortedBookings.slice(startIndex, startIndex + rowsPerPage);

    const todayStr = getLocalTodayStr();

    paginatedBookings.forEach(b => {
        // Format Thai Date (วัน เดือน ปี)
        const formattedDate = escapeHtml(formatThaiDate(b.date, 'short'));

        // Determine status tag
        let statusBadge = '';
        if (b.date === todayStr) {
            statusBadge = `<span class="badge-status badge-today"><span class="material-symbols-rounded" style="font-size: 14px;">lens</span> วันนี้</span>`;
        } else if (b.date > todayStr) {
            statusBadge = `<span class="badge-status badge-upcoming"><span class="material-symbols-rounded" style="font-size: 14px;">schedule</span> กำลังมาถึง</span>`;
        } else {
            statusBadge = `<span class="badge-status badge-past"><span class="material-symbols-rounded" style="font-size: 14px;">check_circle</span> เสร็จสิ้น</span>`;
        }

        const rawPhotographerName = b.photographer || b.photographerName || 'ช่างภาพหนึ่ง';
        let targetIcon = 'person';
        if (rawPhotographerName === 'จองอุปกรณ์') targetIcon = 'inventory_2';
        else if (rawPhotographerName === 'ห้องสตูดิโอ') targetIcon = 'photo_camera_front';

        const safePhotographer = escapeHtml(rawPhotographerName);
        const safeStartTime = escapeHtml(b.startTime || '');
        const safeEndTime = escapeHtml(b.endTime || '');
        const safeTitle = escapeHtml(b.title || '');
        const safeEquipment = b.equipment ? escapeHtml(b.equipment) : '';
        const safeNotes = b.notes ? escapeHtml(b.notes) : '';
        const safeServiceType = escapeHtml(b.serviceType || 'ภาพนิ่ง (Photo)');
        const safeLocation = escapeHtml(b.location || 'ไม่ระบุสถานที่');
        const safeBookedBy = escapeHtml(b.bookedBy || '');
        const safePhone = b.phone ? escapeHtml(b.phone) : '';

        const actionCellHTML = canCancelBooking(b)
            ? `<button type="button" class="btn-cancel-booking" data-booking-key="${escapeHtml(b.key)}"><span class="material-symbols-rounded" style="font-size: 15px;">delete</span><span>ยกเลิกคิว</span></button>`
            : `<span class="action-muted">—</span>`;

        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td style="font-weight: 500; white-space: nowrap;">${formattedDate}</td>
            <td style="white-space: nowrap; font-variant-numeric: tabular-nums;">
                <span class="material-symbols-rounded" style="font-size: 15px; vertical-align: text-bottom; color: var(--text-muted);">schedule</span>
                ${safeStartTime} - ${safeEndTime}
            </td>
            <td>
                <span class="photographer-tag">
                    <span class="material-symbols-rounded" style="font-size: 15px;">${targetIcon}</span>
                    ${safePhotographer}
                </span>
            </td>
            <td>
                <div style="font-weight: 600; color: var(--text-main);">${safeTitle}</div>
                ${safeEquipment ? `<div style="font-size: 0.78rem; color: var(--primary); margin-top: 2px;">อุปกรณ์: ${safeEquipment}</div>` : ''}
                ${safeNotes ? `<div style="font-size: 0.78rem; color: var(--text-muted); margin-top: 2px;">หมายเหตุ: ${safeNotes}</div>` : ''}
            </td>
            <td>
                <span class="badge-service">
                    ${safeServiceType}
                </span>
            </td>
            <td>
                <div style="display: flex; align-items: center; gap: 4px; font-size: 0.88rem;">
                    <span class="material-symbols-rounded" style="font-size: 16px; color: var(--text-muted);">location_on</span>
                    ${safeLocation}
                </div>
            </td>
            <td>
                <div style="font-weight: 500; color: var(--primary);">${safeBookedBy}</div>
                ${safePhone ? `<div style="font-size: 0.78rem; color: var(--text-muted);"><span class="material-symbols-rounded" style="font-size: 13px; vertical-align: middle;">call</span> ${safePhone}</div>` : ''}
            </td>
            <td>${statusBadge}</td>
            <td>${actionCellHTML}</td>
        `;
        scheduleTbody.appendChild(tr);
    });

    renderPagination(totalPages);
    updateBookingStatus();
    renderCalendar();
}

function renderPagination(totalPages) {
    const paginationControls = document.getElementById('pagination-controls');
    if (!paginationControls) return;

    paginationControls.innerHTML = '';
    if (totalPages <= 1) return;

    // Prev Button
    const prevBtn = document.createElement('button');
    prevBtn.type = 'button';
    prevBtn.innerHTML = '<span class="material-symbols-rounded" style="font-size: 18px;">chevron_left</span>';
    prevBtn.style.cssText = `display: flex; align-items: center; justify-content: center; width: 34px; height: 34px; border: 1px solid var(--border); border-radius: 6px; background: var(--bg-main); color: var(--text-main); cursor: ${currentPage === 1 ? 'not-allowed' : 'pointer'}; opacity: ${currentPage === 1 ? '0.5' : '1'}; transition: background 0.2s;`;
    prevBtn.disabled = currentPage === 1;
    prevBtn.onclick = () => { if (currentPage > 1) { currentPage--; renderSchedule(); } };
    paginationControls.appendChild(prevBtn);

    // Page Numbers
    const pageIndicator = document.createElement('span');
    pageIndicator.textContent = `หน้า ${currentPage} / ${totalPages}`;
    pageIndicator.style.cssText = `font-size: 0.9rem; color: var(--text-muted); margin: 0 10px; font-weight: 500;`;
    paginationControls.appendChild(pageIndicator);

    // Next Button
    const nextBtn = document.createElement('button');
    nextBtn.type = 'button';
    nextBtn.innerHTML = '<span class="material-symbols-rounded" style="font-size: 18px;">chevron_right</span>';
    nextBtn.style.cssText = `display: flex; align-items: center; justify-content: center; width: 34px; height: 34px; border: 1px solid var(--border); border-radius: 6px; background: var(--bg-main); color: var(--text-main); cursor: ${currentPage === totalPages ? 'not-allowed' : 'pointer'}; opacity: ${currentPage === totalPages ? '0.5' : '1'}; transition: background 0.2s;`;
    nextBtn.disabled = currentPage === totalPages;
    nextBtn.onclick = () => { if (currentPage < totalPages) { currentPage++; renderSchedule(); } };
    paginationControls.appendChild(nextBtn);
}

function updateResourceAlertBanner(todayStr) {
    const alertEl = document.getElementById('resource-alert-indicator');
    if (!alertEl) return;

    const resourceBookings = bookings.filter(b =>
        (b.photographer === 'จองอุปกรณ์' || b.photographer === 'ห้องสตูดิโอ') &&
        b.date >= todayStr
    );

    if (resourceBookings.length === 0) {
        alertEl.style.display = 'none';
        alertEl.innerHTML = '';
        return;
    }

    const todayEquipment = resourceBookings.filter(b => b.date === todayStr && b.photographer === 'จองอุปกรณ์').length;
    const todayStudio = resourceBookings.filter(b => b.date === todayStr && b.photographer === 'ห้องสตูดิโอ').length;
    const upcomingCount = resourceBookings.filter(b => b.date > todayStr).length;

    const parts = [];
    if (todayEquipment > 0) parts.push(`จองอุปกรณ์วันนี้ ${todayEquipment} รายการ`);
    if (todayStudio > 0) parts.push(`ห้องสตูดิโอวันนี้ ${todayStudio} รายการ`);
    if (parts.length === 0 && upcomingCount > 0) parts.push(`มีคิวจองอุปกรณ์/ห้องสตูดิโอที่กำลังจะมาถึง ${upcomingCount} รายการ`);
    else if (upcomingCount > 0) parts.push(`กำลังจะมาถึงอีก ${upcomingCount} รายการ`);

    alertEl.style.display = 'inline-flex';
    alertEl.innerHTML = `
        <span class="material-symbols-rounded indicator-icon" style="color: #D97706;">notifications_active</span>
        <span class="indicator-text">แจ้งเตือน: ${escapeHtml(parts.join(' • '))} (คลิกดูตารางคิว)</span>
    `;
    alertEl.onclick = () => {
        if (navSchedule) navSchedule.click();
    };
}

function updateBookingStatus() {
    const statusIndicator = document.getElementById('booking-status-indicator');
    if (!statusIndicator) return;

    const todayStr = getLocalTodayStr();
    updateResourceAlertBanner(todayStr);

    // Calculate how many photographers have jobs today (exclude equipment/studio)
    const photographerNames = new Set(photographers.map(p => p.name));
    const busyTodayPhotographers = new Set();
    bookings.filter(b => b.date === todayStr).forEach(b => {
        const name = b.photographer || b.photographerName || 'ช่างภาพหนึ่ง';
        if (photographerNames.has(name)) {
            busyTodayPhotographers.add(name);
        }
    });

    const freeCount = photographers.length - busyTodayPhotographers.size;

    if (busyTodayPhotographers.size === 0) {
        statusIndicator.innerHTML = `
            <span class="material-symbols-rounded indicator-icon" style="color: #10B981;">check_circle</span>
            <span class="indicator-text" style="color: #10B981;">ช่างภาพทุกคนว่างพร้อมรับงานวันนี้ (3 ท่าน)</span>
        `;
        return;
    }

    if (freeCount > 0) {
        const busyNames = escapeHtml(Array.from(busyTodayPhotographers).join(', '));
        statusIndicator.innerHTML = `
            <span class="material-symbols-rounded indicator-icon" style="color: #F59E0B;">info</span>
            <span class="indicator-text" style="color: #D97706;">วันนี้มีคิวงาน: ${busyNames} (ยังว่างอีก ${escapeHtml(freeCount)} ท่าน)</span>
        `;
    } else {
        statusIndicator.innerHTML = `
            <span class="material-symbols-rounded indicator-icon" style="color: #EF4444;">event_busy</span>
            <span class="indicator-text" style="color: #EF4444;">วันนี้ช่างภาพทุกคนติดคิวงานเต็มทุกท่าน</span>
        `;
    }
}

// Real-time Database Listener (Only runs after authenticated)
function setupDatabaseListener() {
    if (!currentUser) return;

    if (database) {
        const bookingsRef = database.ref('photographer_bookings');
        bookingsRef.off();

        bookingsRef.on('value', (snapshot) => {
            const data = snapshot.val();
            const nextBookings = [];
            const nextKeys = new Set();
            if (data) {
                for (let key in data) {
                    const item = { ...data[key], key };
                    nextBookings.push(item);
                    nextKeys.add(key);

                    if (hasInitializedRealtime && !knownBookingKeys.has(key)) {
                        if (item.photographer === 'จองอุปกรณ์') {
                            showToast(`แจ้งเตือนใหม่: มีการจองอุปกรณ์ (${item.equipment || item.title}) วันที่ ${formatThaiDate(item.date, 'short')} เวลา ${item.startTime}-${item.endTime} น.`);
                        } else if (item.photographer === 'ห้องสตูดิโอ') {
                            showToast(`แจ้งเตือนใหม่: มีการจองห้องสตูดิโอ (${item.title}) วันที่ ${formatThaiDate(item.date, 'short')} เวลา ${item.startTime}-${item.endTime} น.`);
                        }
                    }
                }
            }
            bookings = nextBookings;
            knownBookingKeys = nextKeys;
            hasInitializedRealtime = true;

            renderPhotographers();
            renderOtherServices();
            renderSchedule();
        }, (error) => {
            console.error("Firebase read error:", error);
            if (isPermissionOrAuthError(error)) {
                bookings = [];
                renderPhotographers();
                renderOtherServices();
                renderSchedule();
                showToast('ไม่สามารถโหลดตารางคิวได้: ไม่มีสิทธิ์เข้าถึงข้อมูล (PERMISSION_DENIED) กรุณาเข้าสู่ระบบใหม่หรือตรวจสอบสิทธิ์กับผู้ดูแลระบบ', true);
                return;
            }
            showToast('ไม่สามารถเชื่อมต่อฐานข้อมูล Firebase ได้ชั่วคราว กรุณาลองรีเฟรชหน้าเว็บ', true);
        });
    } else {
        showToast('ไม่พบการเชื่อมต่อฐานข้อมูล Firebase', true);
    }
}

function syncModalFieldsForTarget(targetName) {
    const p = photographers.find(item => item.name === targetName);
    const s = otherServices.find(item => item.name === targetName);
    const serviceTypeSelect = document.getElementById('booking-service-type');
    const equipmentGroup = document.getElementById('booking-equipment-group');
    const equipmentInput = document.getElementById('booking-equipment');
    const locationInput = document.getElementById('booking-location');

    if (p) {
        if (modalServiceName) modalServiceName.textContent = `จองคิว: ${p.name}`;
        if (modalServiceDesc) modalServiceDesc.textContent = `${p.category} | กรอกข้อมูลรายละเอียดงาน สถานที่ และเวลาที่ต้องการ`;
        if (serviceTypeSelect) serviceTypeSelect.value = p.defaultService;
        if (equipmentGroup) equipmentGroup.style.display = 'none';
        if (equipmentInput) equipmentInput.required = false;
        if (locationInput && locationInput.value === 'ห้องสตูดิโอ (กลุ่มประชาสัมพันธ์)') {
            locationInput.value = '';
        }
    } else if (s) {
        const displayTitle = s.name === 'ห้องสตูดิโอ' ? 'จองห้องสตูดิโอ ทำสื่อประชาสัมพันธ์' : s.name;
        if (modalServiceName) modalServiceName.textContent = displayTitle;
        if (modalServiceDesc) modalServiceDesc.textContent = s.description;
        if (serviceTypeSelect) serviceTypeSelect.value = s.defaultService;

        if (s.name === 'จองอุปกรณ์') {
            if (equipmentGroup) equipmentGroup.style.display = 'block';
            if (equipmentInput) equipmentInput.required = true;
            if (locationInput && locationInput.value === 'ห้องสตูดิโอ (กลุ่มประชาสัมพันธ์)') {
                locationInput.value = '';
            }
        } else {
            if (equipmentGroup) equipmentGroup.style.display = 'none';
            if (equipmentInput) equipmentInput.required = false;
            if (locationInput && !locationInput.value.trim()) {
                locationInput.value = 'ห้องสตูดิโอ (กลุ่มประชาสัมพันธ์)';
            }
        }
    }
}

// Modal Management
window.openBookingModal = function(targetOrId) {
    if (!currentUser) {
        showToast('กรุณาเข้าสู่ระบบด้วย Google ก่อนทำการจอง', true);
        return;
    }

    let selectedTarget = "ช่างภาพหนึ่ง";

    if (typeof targetOrId === 'string') {
        if (targetOrId === 'จองอุปกรณ์' || targetOrId === 'ห้องสตูดิโอ' || targetOrId.includes('ช่างภาพ')) {
            selectedTarget = targetOrId;
        }
    } else if (typeof targetOrId === 'number') {
        const p = photographers.find(item => item.id === targetOrId);
        if (p) selectedTarget = p.name;
    }

    const photographerSelect = document.getElementById('booking-photographer');
    if (photographerSelect) {
        photographerSelect.value = selectedTarget;
    }

    syncModalFieldsForTarget(selectedTarget);

    // Auto-fill requester name from Google displayName (still editable)
    const bookingByInput = document.getElementById('booking-by');
    if (bookingByInput && !bookingByInput.value.trim() && currentUser.displayName) {
        bookingByInput.value = currentUser.displayName;
    }

    const dateInput = document.getElementById('booking-date');
    if (dateInput) {
        dateInput.value = getLocalTodayStr();
        updateBookingDateDisplay();
    }

    if (modalOverlay) modalOverlay.classList.add('active');
    document.body.style.overflow = 'hidden';
};

const modalDateInput = document.getElementById('booking-date');
if (modalDateInput) {
    modalDateInput.addEventListener('change', updateBookingDateDisplay);
    modalDateInput.addEventListener('input', updateBookingDateDisplay);
}

// When user switches photographer/service in modal dropdown, update defaults & fields
const modalPhotographerSelect = document.getElementById('booking-photographer');
if (modalPhotographerSelect) {
    modalPhotographerSelect.addEventListener('change', (e) => {
        syncModalFieldsForTarget(e.target.value);
    });
}

function closeBookingModal() {
    if (modalOverlay) modalOverlay.classList.remove('active');
    document.body.style.overflow = 'auto';
    if (bookingForm) bookingForm.reset();
    updateBookingDateDisplay();
    const equipmentGroup = document.getElementById('booking-equipment-group');
    const equipmentInput = document.getElementById('booking-equipment');
    if (equipmentGroup) equipmentGroup.style.display = 'none';
    if (equipmentInput) equipmentInput.required = false;
}

if (closeModalBtn) closeModalBtn.addEventListener('click', closeBookingModal);
if (cancelBookingBtn) cancelBookingBtn.addEventListener('click', closeBookingModal);
if (modalOverlay) {
    modalOverlay.addEventListener('click', (e) => {
        if (e.target === modalOverlay) closeBookingModal();
    });
}

// --- Cancel Confirmation Modal Management ---
function openCancelConfirmModal(bookingKey) {
    const booking = bookings.find(item => item.key === bookingKey);
    if (!booking || !canCancelBooking(booking)) {
        showToast('คุณไม่มีสิทธิ์ยกเลิกคิวจองรายการนี้', true);
        return;
    }

    pendingCancelKey = bookingKey;
    if (cancelSummaryTitle) cancelSummaryTitle.textContent = booking.title || '-';
    if (cancelSummaryTarget) cancelSummaryTarget.textContent = booking.photographer || booking.photographerName || '-';
    if (cancelSummaryDatetime) {
        cancelSummaryDatetime.textContent = `${formatThaiDate(booking.date, 'long')} เวลา ${booking.startTime || ''} - ${booking.endTime || ''} น.`;
    }

    if (cancelConfirmModal) cancelConfirmModal.classList.add('active');
    document.body.style.overflow = 'hidden';
}

function closeCancelConfirmModal() {
    pendingCancelKey = null;
    if (cancelConfirmModal) cancelConfirmModal.classList.remove('active');
    document.body.style.overflow = 'auto';
}

async function confirmCancelBooking() {
    if (!pendingCancelKey || !currentUser || !database) {
        closeCancelConfirmModal();
        return;
    }

    const bookingKeyToRemove = pendingCancelKey;
    const originalHtml = confirmCancelBookingBtn ? confirmCancelBookingBtn.innerHTML : '';

    if (confirmCancelBookingBtn) {
        confirmCancelBookingBtn.disabled = true;
        confirmCancelBookingBtn.innerHTML = '<span class="material-symbols-rounded" style="font-size: 18px; vertical-align: middle; margin-right: 4px;">sync</span><span>กำลังยกเลิกคิว...</span>';
    }

    try {
        await database.ref(`photographer_bookings/${bookingKeyToRemove}`).remove();
        closeCancelConfirmModal();
        showToast('ยกเลิกคิวจองเรียบร้อยแล้ว');
    } catch (error) {
        console.error('Firebase remove booking error:', error);
        if (isPermissionOrAuthError(error)) {
            showToast('ไม่สามารถยกเลิกคิวได้: คุณไม่มีสิทธิ์ลบรายการนี้ (PERMISSION_DENIED)', true);
        } else {
            showToast('เกิดข้อผิดพลาดในการยกเลิกคิว กรุณาลองใหม่อีกครั้ง', true);
        }
    } finally {
        if (confirmCancelBookingBtn) {
            confirmCancelBookingBtn.disabled = false;
            confirmCancelBookingBtn.innerHTML = originalHtml;
        }
    }
}

if (closeCancelModalBtn) closeCancelModalBtn.addEventListener('click', closeCancelConfirmModal);
if (dismissCancelModalBtn) dismissCancelModalBtn.addEventListener('click', closeCancelConfirmModal);
if (confirmCancelBookingBtn) confirmCancelBookingBtn.addEventListener('click', confirmCancelBooking);
if (cancelConfirmModal) {
    cancelConfirmModal.addEventListener('click', (e) => {
        if (e.target === cancelConfirmModal) closeCancelConfirmModal();
    });
}

// Toast Notification (Strictly textContent to prevent XSS)
let toastTimer = null;
function showToast(message, isError = false) {
    if (!toast) return;
    const toastMessage = document.getElementById('toast-message');
    const toastIcon = document.getElementById('toast-icon');

    if (toastMessage) toastMessage.textContent = String(message || '');

    if (isError) {
        toast.style.borderLeftColor = '#EF4444';
        if (toastIcon) {
            toastIcon.textContent = 'error';
            toastIcon.style.color = '#EF4444';
        }
    } else {
        toast.style.borderLeftColor = '#10B981';
        if (toastIcon) {
            toastIcon.textContent = 'check_circle';
            toastIcon.style.color = '#10B981';
        }
    }

    toast.classList.add('show');

    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
        toast.classList.remove('show');
    }, 4200);
}

// Handle Form Submission with Overlap Check per Photographer/Studio
if (bookingForm) {
    bookingForm.addEventListener('submit', (e) => {
        e.preventDefault();

        if (!currentUser) {
            showToast('กรุณาเข้าสู่ระบบก่อนทำการจอง', true);
            return;
        }

        const photographer = document.getElementById('booking-photographer').value;
        const serviceType = document.getElementById('booking-service-type').value;
        const equipment = (document.getElementById('booking-equipment')?.value || '').trim();
        const title = document.getElementById('booking-title').value.trim();
        const bookedBy = document.getElementById('booking-by').value.trim();
        const phone = document.getElementById('booking-phone').value.trim();
        const date = document.getElementById('booking-date').value;
        const location = document.getElementById('booking-location').value.trim();
        const startTime = document.getElementById('booking-time-start').value;
        const endTime = document.getElementById('booking-time-end').value;
        const purpose = document.getElementById('booking-purpose').value;
        const notes = document.getElementById('booking-notes').value.trim();

        if (photographer === 'จองอุปกรณ์' && !equipment) {
            showToast('กรุณาระบุอุปกรณ์ที่ต้องการจอง', true);
            return;
        }

        if (!startTime || !endTime) {
            showToast('กรุณาระบุเวลาเริ่มและเวลาสิ้นสุดงาน', true);
            return;
        }

        if (startTime >= endTime) {
            showToast('เวลาสิ้นสุดงานต้องมากกว่าเวลาเริ่มต้น', true);
            return;
        }

        // Overlap condition: check per photographer or studio room (allow concurrent equipment bookings)
        if (photographer !== 'จองอุปกรณ์') {
            const overlappingJob = bookings.find(b => {
                const bPhotographer = b.photographer || b.photographerName || 'ช่างภาพหนึ่ง';
                if (bPhotographer !== photographer) return false;
                if (b.date !== date) return false;
                return (startTime < b.endTime) && (endTime > b.startTime);
            });

            if (overlappingJob) {
                showToast(`ไม่สามารถจองได้ เนื่องจาก "${photographer}" มีคิวงาน "${overlappingJob.title}" เวลา ${overlappingJob.startTime} - ${overlappingJob.endTime} น. แล้ว`, true);
                return;
            }
        }

        if (!database) {
            showToast('ไม่สามารถบันทึกข้อมูลได้ เนื่องจากไม่ได้เชื่อมต่อฐานข้อมูล Firebase', true);
            return;
        }

        const submitBtn = document.getElementById('btn-submit-booking') || bookingForm.querySelector('button[type="submit"]');
        const originalContent = submitBtn ? submitBtn.innerHTML : '';
        if (submitBtn) {
            submitBtn.innerHTML = '<span class="material-symbols-rounded" style="font-size: 18px; vertical-align: middle;">sync</span> กำลังบันทึกข้อมูล...';
            submitBtn.disabled = true;
        }

        const newBooking = {
            id: Date.now(),
            photographer,
            title,
            serviceType,
            equipment: photographer === 'จองอุปกรณ์' ? equipment : '',
            bookedBy,
            phone,
            date,
            location,
            startTime,
            endTime,
            purpose,
            notes,
            ownerUid: currentUser.uid,
            ownerEmail: currentUser.email,
            ownerName: currentUser.displayName || bookedBy,
            createdAt: new Date().toISOString()
        };

        const successMsg = photographer === 'จองอุปกรณ์'
            ? `แจ้งเตือนการจองอุปกรณ์ (${equipment}) วันที่ ${formatThaiDate(date, 'short')} เวลา ${startTime}-${endTime} น. สำเร็จ!`
            : photographer === 'ห้องสตูดิโอ'
                ? `แจ้งเตือนการจองห้องสตูดิโอ วันที่ ${formatThaiDate(date, 'short')} เวลา ${startTime}-${endTime} น. สำเร็จ!`
                : `จองคิว "${photographer}" วันที่ ${formatThaiDate(date, 'short')} สำเร็จแล้ว!`;

        database.ref('photographer_bookings').push(newBooking)
            .then(() => {
                closeBookingModal();
                showToast(successMsg);
            })
            .catch((error) => {
                console.error("Firebase push error:", error);
                if (isPermissionOrAuthError(error)) {
                    showToast('ไม่สามารถบันทึกการจองได้: ไม่มีสิทธิ์เข้าถึงหรือข้อมูลไม่ผ่านเงื่อนไขระบบ (PERMISSION_DENIED)', true);
                } else {
                    showToast('บันทึกการจองไม่สำเร็จ กรุณาตรวจสอบการเชื่อมต่ออินเทอร์เน็ตแล้วลองใหม่อีกครั้ง', true);
                }
            })
            .finally(() => {
                if (submitBtn) {
                    submitBtn.innerHTML = originalContent;
                    submitBtn.disabled = false;
                }
            });
    });
}

// Calendar State
let currentCalendarMonth = new Date().getMonth();
let currentCalendarYear = new Date().getFullYear();

window.changeCalendarMonth = function(offset) {
    currentCalendarMonth += offset;
    if (currentCalendarMonth < 0) {
        currentCalendarMonth = 11;
        currentCalendarYear--;
    } else if (currentCalendarMonth > 11) {
        currentCalendarMonth = 0;
        currentCalendarYear++;
    }
    renderCalendar();
};

// Render Calendar
function renderCalendar() {
    const calendarEl = document.getElementById('sidebar-calendar');
    if (!calendarEl) return;

    const year = currentCalendarYear;
    const month = currentCalendarMonth;

    const monthNames = ["มกราคม", "กุมภาพันธ์", "มีนาคม", "เมษายน", "พฤษภาคม", "มิถุนายน", "กรกฎาคม", "สิงหาคม", "กันยายน", "ตุลาคม", "พฤศจิกายน", "ธันวาคม"];

    const firstDay = new Date(year, month, 1).getDay(); // 0 = Sunday
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    let html = `
        <div class="calendar-header" style="display: flex; justify-content: space-between; align-items: center;">
            <button type="button" data-cal-offset="-1" style="background:none; border:none; cursor:pointer; color:var(--text-muted); display:flex; align-items:center; padding: 4px; border-radius: 4px;" aria-label="Previous month"><span class="material-symbols-rounded" style="font-size: 20px;">chevron_left</span></button>
            <span style="font-weight: 600;">${escapeHtml(monthNames[month])} ${escapeHtml(year + 543)}</span>
            <button type="button" data-cal-offset="1" style="background:none; border:none; cursor:pointer; color:var(--text-muted); display:flex; align-items:center; padding: 4px; border-radius: 4px;" aria-label="Next month"><span class="material-symbols-rounded" style="font-size: 20px;">chevron_right</span></button>
        </div>
        <div class="calendar-grid">
            <div class="calendar-day-name">อา</div>
            <div class="calendar-day-name">จ</div>
            <div class="calendar-day-name">อ</div>
            <div class="calendar-day-name">พ</div>
            <div class="calendar-day-name">พฤ</div>
            <div class="calendar-day-name">ศ</div>
            <div class="calendar-day-name">ส</div>
    `;

    for (let i = 0; i < firstDay; i++) {
        html += `<div class="calendar-day empty"></div>`;
    }

    const now = new Date();
    const isCurrentMonthYear = (year === now.getFullYear() && month === now.getMonth());
    const todayDate = now.getDate();

    // Map date to booked set
    const bookedDates = new Set(bookings.map(b => b.date));

    for (let i = 1; i <= daysInMonth; i++) {
        const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(i).padStart(2, '0')}`;
        const isToday = (isCurrentMonthYear && i === todayDate);
        const isBooked = bookedDates.has(dateStr);

        let classes = 'calendar-day';
        if (isToday) classes += ' today';
        if (isBooked) classes += ' booked';

        html += `<div class="${classes}" title="${isBooked ? 'มีคิวงานช่างภาพ' : ''}">${i}</div>`;
    }

    html += `</div>`;
    calendarEl.innerHTML = html;
}

// Initialize Application (Auth Gate runs first; DB listener starts only after sign-in)
document.addEventListener('DOMContentLoaded', () => {
    setupPhotographerFilters();
    setupCardBookingDelegation();
    setupScheduleActionDelegation();
    setupCalendarDelegation();
    initAuth();
});
