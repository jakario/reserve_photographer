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

// 3 Request Service Cards (Requesters choose service type; PR Staff assigns photographer)
const requestServices = [
    {
        id: "photographer",
        name: "รอมอบหมายช่างภาพ",
        displayTitle: "ขอจองช่างภาพ",
        category: "ช่างภาพ",
        defaultService: "ภาพนิ่ง (Photo)",
        icon: "photo_camera",
        description: "ส่งคำขอจองช่างภาพ (ภาพนิ่ง / วิดีโอ / ครบวงจร) กลุ่มประชาสัมพันธ์จะมอบหมายช่างภาพที่เหมาะสมให้",
        buttonText: "ส่งคำขอจองช่างภาพ",
        image: "https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=800&q=80"
    },
    {
        id: "equipment",
        name: "จองอุปกรณ์",
        displayTitle: "จองอุปกรณ์",
        category: "ยืม-คืนอุปกรณ์",
        defaultService: "จองอุปกรณ์",
        icon: "inventory_2",
        description: "ส่งคำขอยืมอุปกรณ์โสตฯ พร้อมระบุรายการอุปกรณ์ รอการยืนยันจากกลุ่มประชาสัมพันธ์",
        buttonText: "ส่งคำขอจองอุปกรณ์",
        image: "https://images.unsplash.com/photo-1516961642265-531546e84af2?auto=format&fit=crop&w=800&q=80"
    },
    {
        id: "studio",
        name: "ห้องสตูดิโอ",
        displayTitle: "จองห้องสตูดิโอ ทำสื่อประชาสัมพันธ์",
        category: "สตูดิโอ",
        defaultService: "ห้องสตูดิโอ ทำสื่อประชาสัมพันธ์",
        icon: "photo_camera_front",
        description: "ส่งคำขอใช้ห้องสตูดิโอสำหรับถ่ายภาพ บันทึกวิดีโอ และผลิตสื่อประชาสัมพันธ์ รอการยืนยันจากกลุ่มประชาสัมพันธ์",
        buttonText: "ส่งคำขอจองห้องสตูดิโอ",
        image: "https://images.unsplash.com/photo-1598488035139-bdbb2231ce04?auto=format&fit=crop&w=800&q=80"
    }
];

// Global Bookings & Auth State
let bookings = [];
let searchQuery = "";
let selectedPhotographerFilter = "all";
let selectedRequestStatusFilter = "pending";
let currentPage = 1;
const rowsPerPage = 10;
let hasInitializedRealtime = false;
let knownBookingKeys = new Set();
let previousBookingStates = new Map();
let currentUser = null;
let isAdmin = false;
let isPrStaff = false;
let pendingCancelKey = null;
let pendingReviewKey = null;
let pendingEditRoleUid = null;
let preserveAuthErrorOnNextSignOut = false;
let adminUsers = [];
let adminUidSet = new Set();
let prStaffUidSet = new Set();
let disabledUidSet = new Set();
let activityLogs = [];
let adminLogsError = '';
let adminUserSearchQuery = '';
let logFilterUser = '';
let logFilterEvent = '';
let logFilterFrom = '';
let logFilterTo = '';
let logsCurrentPage = 1;
const logsPerPage = 15;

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

function canManageQueue() {
    return isAdmin === true || isPrStaff === true;
}

function getBookingStatus(booking) {
    if (!booking || !booking.status) return 'approved';
    return booking.status;
}

function getApprovedBookings() {
    return bookings.filter(b => getBookingStatus(b) === 'approved');
}

function isPhotographerRequest(booking) {
    if (!booking) return false;
    if (booking.requestType === 'photographer') return true;
    const pName = booking.photographer || booking.photographerName || '';
    return pName === 'รอมอบหมายช่างภาพ' || photographers.some(p => p.name === pName);
}

function findOverlapForTarget(targetName, date, startTime, endTime, excludeKey = null) {
    if (!targetName || targetName === 'จองอุปกรณ์' || targetName === 'รอมอบหมายช่างภาพ') return null;
    return getApprovedBookings().find(b => {
        if (excludeKey && b.key === excludeKey) return false;
        const bPhotographer = b.photographer || b.photographerName || '';
        if (bPhotographer !== targetName) return false;
        if (b.date !== date) return false;
        return (startTime < b.endTime) && (endTime > b.startTime);
    }) || null;
}

function canCancelBooking(booking) {
    if (!currentUser || !booking || !booking.key) return false;
    if (canManageQueue()) return true;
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
const photographerTeamSection = document.getElementById('photographer-team-section');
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
const navRequests = document.getElementById('nav-requests');
const navRequestsLabel = document.getElementById('nav-requests-label');
const navRequestsBadge = document.getElementById('nav-requests-badge');
const navSchedule = document.getElementById('nav-schedule');
const navAdminUsers = document.getElementById('nav-admin-users');
const navAdminLogs = document.getElementById('nav-admin-logs');
const viewBooking = document.getElementById('view-booking');
const viewRequests = document.getElementById('view-requests');
const viewSchedule = document.getElementById('view-schedule');
const viewAdminUsers = document.getElementById('view-admin-users');
const viewAdminLogs = document.getElementById('view-admin-logs');

const requestsViewTitle = document.getElementById('requests-view-title');
const requestsViewDesc = document.getElementById('requests-view-desc');
const requestsTbody = document.getElementById('requests-tbody');
const btnAddRequest = document.getElementById('btn-add-request');

const btnNotifications = document.getElementById('btn-notifications');
const notiBadge = document.getElementById('noti-badge');
const notiDropdown = document.getElementById('noti-dropdown');
const notiList = document.getElementById('noti-list');
const btnNotiOpenRequests = document.getElementById('btn-noti-open-requests');

const prReviewModal = document.getElementById('pr-review-modal');
const closePrReviewModalBtn = document.getElementById('close-pr-review-modal');
const dismissPrReviewModalBtn = document.getElementById('dismiss-pr-review-modal');
const prReviewModalTitle = document.getElementById('pr-review-modal-title');
const prReviewTitle = document.getElementById('pr-review-title');
const prReviewType = document.getElementById('pr-review-type');
const prReviewEquipmentRow = document.getElementById('pr-review-equipment-row');
const prReviewEquipment = document.getElementById('pr-review-equipment');
const prReviewDatetime = document.getElementById('pr-review-datetime');
const prReviewLocation = document.getElementById('pr-review-location');
const prReviewRequester = document.getElementById('pr-review-requester');
const prReviewNotesRow = document.getElementById('pr-review-notes-row');
const prReviewNotes = document.getElementById('pr-review-notes');
const prAssignGroup = document.getElementById('pr-assign-group');
const prAssignPhotographer = document.getElementById('pr-assign-photographer');
const prConflictWarning = document.getElementById('pr-conflict-warning');
const prCancelReason = document.getElementById('pr-cancel-reason');
const btnPrApprove = document.getElementById('btn-pr-approve');
const btnPrReject = document.getElementById('btn-pr-reject');

const adminUserSearch = document.getElementById('admin-user-search');
const adminStatsBadges = document.getElementById('admin-stats-badges');
const adminUsersTbody = document.getElementById('admin-users-tbody');
const adminLogsTbody = document.getElementById('admin-logs-tbody');

const logFilterUserInput = document.getElementById('log-filter-user');
const logFilterEventSelect = document.getElementById('log-filter-event');
const logFilterFromInput = document.getElementById('log-filter-from');
const logFilterToInput = document.getElementById('log-filter-to');
const btnLogFilterReset = document.getElementById('btn-log-filter-reset');
const btnExportLogsCsv = document.getElementById('btn-export-logs-csv');
const logsPaginationControls = document.getElementById('logs-pagination-controls');

const editRoleModal = document.getElementById('edit-role-modal');
const closeRoleModalBtn = document.getElementById('close-role-modal');
const dismissRoleModalBtn = document.getElementById('dismiss-role-modal');
const editRoleForm = document.getElementById('edit-role-form');
const editRoleTargetName = document.getElementById('edit-role-target-name');
const editRoleTargetEmail = document.getElementById('edit-role-target-email');
const editRoleSelect = document.getElementById('edit-role-select');
const editRoleActiveCheckbox = document.getElementById('edit-role-active');
const saveRoleBtn = document.getElementById('save-role-btn');

// Avatar fallback without inline onerror
if (userAvatar) {
    userAvatar.addEventListener('error', () => {
        if (!userAvatar.src.endsWith(DEFAULT_AVATAR_URL)) {
            userAvatar.src = DEFAULT_AVATAR_URL;
        }
    });
}

function switchView(viewName) {
    const isAdminView = viewName === 'admin-users' || viewName === 'admin-logs';
    const target = (isAdminView && !isAdmin) ? 'booking' : viewName;

    if (navBook) navBook.classList.toggle('active', target === 'booking');
    if (navRequests) navRequests.classList.toggle('active', target === 'requests');
    if (navSchedule) navSchedule.classList.toggle('active', target === 'schedule');
    if (navAdminUsers) navAdminUsers.classList.toggle('active', target === 'admin-users');
    if (navAdminLogs) navAdminLogs.classList.toggle('active', target === 'admin-logs');

    if (viewBooking) viewBooking.style.display = target === 'booking' ? 'block' : 'none';
    if (viewRequests) viewRequests.style.display = target === 'requests' ? 'block' : 'none';
    if (viewSchedule) viewSchedule.style.display = target === 'schedule' ? 'block' : 'none';
    if (viewAdminUsers) viewAdminUsers.style.display = target === 'admin-users' ? 'block' : 'none';
    if (viewAdminLogs) viewAdminLogs.style.display = target === 'admin-logs' ? 'block' : 'none';

    if (notiDropdown) notiDropdown.style.display = 'none';

    if (target === 'requests') renderRequests();
    if (target === 'schedule') renderSchedule();
    if (target === 'admin-users') renderAdminUsers();
    if (target === 'admin-logs') renderAdminLogs();
}

if (navBook && navSchedule && viewBooking && viewSchedule) {
    navBook.addEventListener('click', (e) => {
        e.preventDefault();
        switchView('booking');
    });

    navSchedule.addEventListener('click', (e) => {
        e.preventDefault();
        switchView('schedule');
    });
}

if (navRequests) {
    navRequests.addEventListener('click', (e) => {
        e.preventDefault();
        switchView('requests');
    });
}

if (btnAddRequest) {
    btnAddRequest.addEventListener('click', () => {
        window.openBookingModal('รอมอบหมายช่างภาพ');
    });
}

if (navAdminUsers) {
    navAdminUsers.addEventListener('click', (e) => {
        e.preventDefault();
        if (!isAdmin) {
            showToast('เฉพาะผู้ดูแลระบบเท่านั้นที่เข้าถึงหน้านี้ได้', true);
            return;
        }
        switchView('admin-users');
    });
}

if (navAdminLogs) {
    navAdminLogs.addEventListener('click', (e) => {
        e.preventDefault();
        if (!isAdmin) {
            showToast('เฉพาะผู้ดูแลระบบเท่านั้นที่เข้าถึงหน้านี้ได้', true);
            return;
        }
        switchView('admin-logs');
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

function updateUserProfileUI(user, adminFlag, prFlag) {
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
        if (adminFlag) {
            userRoleBadge.textContent = 'ผู้ดูแลระบบ';
        } else if (prFlag) {
            userRoleBadge.textContent = 'จนท. ประชาสัมพันธ์';
        } else {
            userRoleBadge.textContent = 'ผู้ใช้งาน';
        }
        userRoleBadge.classList.toggle('is-admin', Boolean(adminFlag));
        userRoleBadge.classList.toggle('is-pr', Boolean(!adminFlag && prFlag));
    }
    if (navAdminUsers) {
        navAdminUsers.style.display = adminFlag ? '' : 'none';
    }
    if (navAdminLogs) {
        navAdminLogs.style.display = adminFlag ? '' : 'none';
    }

    const isStaff = Boolean(adminFlag || prFlag);
    if (photographerTeamSection) {
        photographerTeamSection.style.display = isStaff ? 'block' : 'none';
    }
    if (navRequestsLabel) {
        navRequestsLabel.textContent = isStaff ? 'คิวรอมอบหมาย' : 'คำขอของฉัน';
    }
    if (requestsViewTitle) {
        requestsViewTitle.textContent = isStaff ? 'คิวคำขอรอมอบหมาย & พิจารณาอนุมัติ' : 'ติดตามสถานะคำขอของฉัน';
    }
    if (requestsViewDesc) {
        requestsViewDesc.textContent = isStaff
            ? 'ตรวจสอบคำขอจากผู้ใช้งาน เลือกมอบหมายช่างภาพ อนุมัติลงปฏิทินงาน หรือยกเลิกงานพร้อมระบุเหตุผล'
            : 'ติดตามสถานะคำขอจองที่ส่งไปยังกลุ่มประชาสัมพันธ์ (รอดำเนินการ / อนุมัติแล้ว / ยกเลิก)';
    }
}

async function syncCurrentUserProfile(user) {
    if (!database || !user || !user.uid || !user.email) return;
    try {
        await database.ref(`photographer_users/${user.uid}`).update({
            uid: user.uid,
            email: user.email,
            displayName: user.displayName || user.email,
            photoURL: user.photoURL || '',
            lastLoginAt: new Date().toISOString()
        });
    } catch (error) {
        console.warn('Unable to sync user profile (non-blocking):', error);
    }
}

function getDeviceSummary() {
    const ua = navigator.userAgent || '';
    let browser = 'Browser';
    if (/Line\//i.test(ua)) browser = 'LINE';
    else if (/SamsungBrowser\//i.test(ua)) browser = 'Samsung Internet';
    else if (/Edg\/|EdgiOS\/|EdgA\//i.test(ua)) browser = 'Edge';
    else if (/CriOS\/|Chrome\//i.test(ua)) browser = 'Chrome';
    else if (/FxiOS\/|Firefox\//i.test(ua)) browser = 'Firefox';
    else if (/Safari\//i.test(ua)) browser = 'Safari';

    let os = 'Unknown OS';
    if (/iPhone|iPad|iPod/i.test(ua)) os = 'iOS';
    else if (/Android/i.test(ua)) os = 'Android';
    else if (/Windows/i.test(ua)) os = 'Windows';
    else if (/Mac OS X/i.test(ua)) os = 'macOS';
    else if (/Linux/i.test(ua)) os = 'Linux';

    return `${browser} / ${os}`;
}

async function writeActivityLog(action, targetType, targetLabel, detail) {
    if (!database || !currentUser || !currentUser.uid || !currentUser.email) return false;
    const deviceTag = getDeviceSummary();
    const baseDetail = String(detail || '').trim();
    const combinedDetail = baseDetail
        ? `${baseDetail} [อุปกรณ์: ${deviceTag}]`
        : `[อุปกรณ์: ${deviceTag}]`;

    try {
        await database.ref('photographer_logs').push({
            action,
            targetType,
            targetLabel: String(targetLabel || '').slice(0, 200),
            detail: combinedDetail.slice(0, 500),
            actorUid: currentUser.uid,
            actorEmail: currentUser.email,
            actorName: String(currentUser.displayName || currentUser.email).slice(0, 150),
            createdAt: new Date().toISOString()
        });
        return true;
    } catch (error) {
        console.warn('Unable to write activity log (non-blocking):', error);
        return false;
    }
}

function parseLogDetailAndDevice(rawDetail) {
    const str = String(rawDetail || '');
    const match = str.match(/\s*\[อุปกรณ์:\s*([^\]]+)\]\s*$/);
    if (!match) {
        return { cleanDetail: str, device: '-' };
    }
    return {
        cleanDetail: str.slice(0, match.index).trim(),
        device: match[1].trim() || '-'
    };
}

function formatThaiDateTime(isoStr) {
    if (!isoStr) return '-';
    const d = new Date(isoStr);
    if (Number.isNaN(d.getTime())) return String(isoStr);
    return d.toLocaleString('th-TH', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
    });
}

function renderAdminUsers() {
    if (!adminUsersTbody) return;
    adminUsersTbody.innerHTML = '';

    const mergedMap = new Map();
    adminUsers.forEach((u) => {
        if (u && u.uid) mergedMap.set(u.uid, { ...u });
    });
    if (currentUser && currentUser.uid && !mergedMap.has(currentUser.uid)) {
        mergedMap.set(currentUser.uid, {
            uid: currentUser.uid,
            email: currentUser.email,
            displayName: currentUser.displayName || currentUser.email,
            photoURL: currentUser.photoURL || '',
            lastLoginAt: ''
        });
    }
    adminUidSet.forEach((uid) => {
        if (!mergedMap.has(uid)) {
            mergedMap.set(uid, {
                uid,
                email: `UID: ${uid}`,
                displayName: 'ผู้ดูแลระบบ (ยังไม่เคยล็อกอินหลังอัปเดต)',
                photoURL: '',
                lastLoginAt: ''
            });
        }
    });

    const allUsers = Array.from(mergedMap.values()).sort((a, b) => {
        const aRank = adminUidSet.has(a.uid) ? 2 : (prStaffUidSet.has(a.uid) ? 1 : 0);
        const bRank = adminUidSet.has(b.uid) ? 2 : (prStaffUidSet.has(b.uid) ? 1 : 0);
        if (aRank !== bRank) return bRank - aRank;
        return String(b.lastLoginAt || '').localeCompare(String(a.lastLoginAt || ''));
    });

    if (adminStatsBadges) {
        const totalAdmins = allUsers.filter(u => adminUidSet.has(u.uid)).length;
        const totalPrStaff = allUsers.filter(u => !adminUidSet.has(u.uid) && prStaffUidSet.has(u.uid)).length;
        const totalDisabled = allUsers.filter(u => disabledUidSet.has(u.uid)).length;
        adminStatsBadges.innerHTML = `
            <span class="badge-service">ผู้ใช้ทั้งหมด ${escapeHtml(allUsers.length)} คน</span>
            <span class="user-role-badge is-admin">ผู้ดูแลระบบ ${escapeHtml(totalAdmins)} คน</span>
            <span class="user-role-badge is-pr">จนท. ประชาสัมพันธ์ ${escapeHtml(totalPrStaff)} คน</span>
            ${totalDisabled > 0 ? `<span class="badge-log badge-account-disabled">ปิดใช้งาน ${escapeHtml(totalDisabled)} คน</span>` : ''}
        `;
    }

    const filteredUsers = adminUserSearchQuery
        ? allUsers.filter(u =>
            String(u.displayName || '').toLowerCase().includes(adminUserSearchQuery) ||
            String(u.email || '').toLowerCase().includes(adminUserSearchQuery) ||
            String(u.uid || '').toLowerCase().includes(adminUserSearchQuery)
        )
        : allUsers;

    if (filteredUsers.length === 0) {
        adminUsersTbody.innerHTML = `
            <tr>
                <td colspan="6" style="text-align: center; padding: 28px; color: var(--text-muted);">
                    ไม่พบรายชื่อผู้ใช้งานที่ตรงกับเงื่อนไข
                </td>
            </tr>
        `;
        return;
    }

    filteredUsers.forEach((u) => {
        const userIsAdmin = adminUidSet.has(u.uid);
        const userIsPr = !userIsAdmin && prStaffUidSet.has(u.uid);
        const userIsDisabled = disabledUidSet.has(u.uid);
        const isSelf = currentUser && u.uid === currentUser.uid;
        const safeUid = escapeHtml(u.uid);
        const safeName = escapeHtml(u.displayName || u.email || 'ผู้ใช้งาน');
        const safeEmail = escapeHtml(u.email || '-');
        const safeAvatar = escapeHtml(u.photoURL || DEFAULT_AVATAR_URL);
        const safeLastLogin = escapeHtml(formatThaiDateTime(u.lastLoginAt));

        let roleBadgeHTML = `<span class="user-role-badge">ผู้ใช้งาน</span>`;
        if (userIsAdmin) {
            roleBadgeHTML = `<span class="user-role-badge is-admin">ผู้ดูแลระบบ</span>`;
        } else if (userIsPr) {
            roleBadgeHTML = `<span class="user-role-badge is-pr">จนท. ประชาสัมพันธ์</span>`;
        }

        const statusBadgeHTML = userIsDisabled
            ? `<span class="badge-log badge-account-disabled">ปิดใช้งาน</span>`
            : `<span class="badge-log badge-account-active">เปิดใช้งาน</span>`;

        const actionHTML = isSelf
            ? `<span class="action-muted">บัญชีของคุณ</span>`
            : `<button type="button" class="btn-role-toggle btn-role-grant" data-edit-role-uid="${safeUid}"><span class="material-symbols-rounded" style="font-size: 16px;">tune</span><span>กำหนดสิทธิ์</span></button>`;

        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>
                <div class="admin-user-cell">
                    <img src="${safeAvatar}" alt="${safeName}" class="admin-user-avatar" referrerpolicy="no-referrer">
                    <div>
                        <div style="font-weight: 600; color: var(--text-main);">${safeName}</div>
                    </div>
                </div>
            </td>
            <td style="color: var(--text-muted);">${safeEmail}</td>
            <td style="white-space: nowrap; color: var(--text-muted); font-size: 0.85rem;">${safeLastLogin}</td>
            <td>${roleBadgeHTML}</td>
            <td>${statusBadgeHTML}</td>
            <td>${actionHTML}</td>
        `;
        adminUsersTbody.appendChild(tr);
    });
}

function getLogEventDisplay(action) {
    if (action === 'login') return { badgeClass: 'badge-log-login', label: 'เข้าสู่ระบบ' };
    if (action === 'logout') return { badgeClass: 'badge-account-disabled', label: 'ออกจากระบบ' };
    if (action === 'booking_created') return { badgeClass: 'badge-log-create', label: 'ส่งคำขอจอง' };
    if (action === 'booking_approved') return { badgeClass: 'badge-log-create', label: 'อนุมัติ / มอบหมายงาน' };
    if (action === 'booking_rejected') return { badgeClass: 'badge-log-cancel', label: 'ไม่อนุมัติ / ยกเลิกงาน' };
    if (action === 'booking_cancelled') return { badgeClass: 'badge-log-cancel', label: 'ลบคิวจอง' };
    if (action === 'role_updated' || action === 'admin_granted') return { badgeClass: 'badge-log-role', label: 'กำหนดสิทธิ์ผู้ใช้' };
    if (action === 'admin_revoked') return { badgeClass: 'badge-log-cancel', label: 'ถอดสิทธิ์ Admin' };
    if (action === 'export_csv') return { badgeClass: 'badge-log-login', label: 'ส่งออกไฟล์ CSV' };
    return { badgeClass: 'badge-log-create', label: 'ทำรายการ' };
}

function getFilteredLogs() {
    const sorted = [...activityLogs].sort((a, b) =>
        String(b.createdAt || '').localeCompare(String(a.createdAt || ''))
    );

    return sorted.filter((log) => {
        if (logFilterUser) {
            const hay = `${log.actorName || ''} ${log.actorEmail || ''} ${log.targetLabel || ''} ${log.detail || ''}`.toLowerCase();
            if (!hay.includes(logFilterUser)) return false;
        }
        if (logFilterEvent) {
            if (logFilterEvent === 'role_updated') {
                if (log.action !== 'role_updated' && log.action !== 'admin_granted' && log.action !== 'admin_revoked') return false;
            } else if (log.action !== logFilterEvent) {
                return false;
            }
        }
        if (logFilterFrom || logFilterTo) {
            const logDate = log.createdAt ? new Date(log.createdAt) : null;
            if (!logDate || Number.isNaN(logDate.getTime())) return false;
            const localDateStr = `${logDate.getFullYear()}-${String(logDate.getMonth() + 1).padStart(2, '0')}-${String(logDate.getDate()).padStart(2, '0')}`;
            if (logFilterFrom && localDateStr < logFilterFrom) return false;
            if (logFilterTo && localDateStr > logFilterTo) return false;
        }
        return true;
    });
}

function renderLogsPagination(totalPages) {
    if (!logsPaginationControls) return;
    logsPaginationControls.innerHTML = '';
    if (totalPages <= 1) return;

    const prevBtn = document.createElement('button');
    prevBtn.type = 'button';
    prevBtn.innerHTML = '<span class="material-symbols-rounded" style="font-size: 18px;">chevron_left</span>';
    prevBtn.style.cssText = `display: flex; align-items: center; justify-content: center; width: 34px; height: 34px; border: 1px solid var(--border); border-radius: 6px; background: var(--bg-main); color: var(--text-main); cursor: ${logsCurrentPage === 1 ? 'not-allowed' : 'pointer'}; opacity: ${logsCurrentPage === 1 ? '0.5' : '1'}; transition: background 0.2s;`;
    prevBtn.disabled = logsCurrentPage === 1;
    prevBtn.onclick = () => { if (logsCurrentPage > 1) { logsCurrentPage--; renderAdminLogs(); } };
    logsPaginationControls.appendChild(prevBtn);

    const pageIndicator = document.createElement('span');
    pageIndicator.textContent = `หน้า ${logsCurrentPage} / ${totalPages}`;
    pageIndicator.style.cssText = `font-size: 0.9rem; color: var(--text-muted); margin: 0 10px; font-weight: 500;`;
    logsPaginationControls.appendChild(pageIndicator);

    const nextBtn = document.createElement('button');
    nextBtn.type = 'button';
    nextBtn.innerHTML = '<span class="material-symbols-rounded" style="font-size: 18px;">chevron_right</span>';
    nextBtn.style.cssText = `display: flex; align-items: center; justify-content: center; width: 34px; height: 34px; border: 1px solid var(--border); border-radius: 6px; background: var(--bg-main); color: var(--text-main); cursor: ${logsCurrentPage === totalPages ? 'not-allowed' : 'pointer'}; opacity: ${logsCurrentPage === totalPages ? '0.5' : '1'}; transition: background 0.2s;`;
    nextBtn.disabled = logsCurrentPage === totalPages;
    nextBtn.onclick = () => { if (logsCurrentPage < totalPages) { logsCurrentPage++; renderAdminLogs(); } };
    logsPaginationControls.appendChild(nextBtn);
}

function renderAdminLogs() {
    if (!adminLogsTbody) return;
    adminLogsTbody.innerHTML = '';

    if (adminLogsError) {
        adminLogsTbody.innerHTML = `
            <tr>
                <td colspan="5" style="text-align: center; padding: 28px; color: #DC2626;">
                    ${escapeHtml(adminLogsError)}
                </td>
            </tr>
        `;
        if (logsPaginationControls) logsPaginationControls.innerHTML = '';
        return;
    }

    const filteredLogs = getFilteredLogs();
    if (filteredLogs.length === 0) {
        adminLogsTbody.innerHTML = `
            <tr>
                <td colspan="5" style="text-align: center; padding: 28px; color: var(--text-muted);">
                    ไม่พบประวัติการเข้าใช้งาน
                </td>
            </tr>
        `;
        if (logsPaginationControls) logsPaginationControls.innerHTML = '';
        return;
    }

    const totalPages = Math.ceil(filteredLogs.length / logsPerPage);
    if (logsCurrentPage > totalPages && totalPages > 0) logsCurrentPage = totalPages;

    const startIdx = (logsCurrentPage - 1) * logsPerPage;
    const pageLogs = filteredLogs.slice(startIdx, startIdx + logsPerPage);

    pageLogs.forEach((log) => {
        const eventInfo = getLogEventDisplay(log.action);
        const { cleanDetail, device } = parseLogDetailAndDevice(log.detail);
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td style="white-space: nowrap; font-size: 0.84rem; color: var(--text-muted); font-variant-numeric: tabular-nums;">${escapeHtml(formatThaiDateTime(log.createdAt))}</td>
            <td><span class="badge-log ${eventInfo.badgeClass}">${escapeHtml(eventInfo.label)}</span></td>
            <td>
                <div style="font-weight: 500; color: var(--primary);">${escapeHtml(log.actorName || '-')}</div>
                <div style="font-size: 0.78rem; color: var(--text-muted);">${escapeHtml(log.actorEmail || '')}</div>
            </td>
            <td style="white-space: nowrap; font-size: 0.82rem; color: var(--text-muted);">${escapeHtml(device)}</td>
            <td>
                <div style="font-weight: 600; color: var(--text-main);">${escapeHtml(log.targetLabel || '-')}</div>
                ${cleanDetail ? `<div style="font-size: 0.8rem; color: var(--text-muted); margin-top: 2px;">${escapeHtml(cleanDetail)}</div>` : ''}
            </td>
        `;
        adminLogsTbody.appendChild(tr);
    });

    renderLogsPagination(totalPages);
}

function escapeCsvCell(value) {
    let str = String(value === null || value === undefined ? '' : value);
    if (/^[=+\-@\t\r]/.test(str)) {
        str = `'${str}`;
    }
    return `"${str.replace(/"/g, '""')}"`;
}

function exportLogsCsv() {
    if (!isAdmin) return;
    const filteredLogs = getFilteredLogs();
    if (filteredLogs.length === 0) {
        showToast('ไม่มีข้อมูล Log สำหรับส่งออก CSV', true);
        return;
    }

    const headers = ['วัน-เวลา', 'เหตุการณ์', 'ผู้ดำเนินการ', 'อีเมล', 'อุปกรณ์ / เบราว์เซอร์', 'รายการ', 'รายละเอียด'];
    const rows = filteredLogs.map((log) => {
        const eventInfo = getLogEventDisplay(log.action);
        const { cleanDetail, device } = parseLogDetailAndDevice(log.detail);
        return [
            formatThaiDateTime(log.createdAt),
            eventInfo.label,
            log.actorName || '-',
            log.actorEmail || '',
            device,
            log.targetLabel || '-',
            cleanDetail
        ].map(escapeCsvCell).join(',');
    });

    const csvContent = '\uFEFF' + [headers.map(escapeCsvCell).join(','), ...rows].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `photographer-activity-logs-${getLocalTodayStr()}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    writeActivityLog('export_csv', 'log', 'ส่งออกประวัติการใช้งาน (CSV)', `จำนวน ${filteredLogs.length} รายการ`);
    showToast(`ส่งออกไฟล์ CSV จำนวน ${filteredLogs.length} รายการสำเร็จ`);
}

function openEditRoleModal(targetUid) {
    if (!isAdmin || !currentUser || !targetUid || targetUid === currentUser.uid) {
        showToast('ไม่สามารถแก้ไขสิทธิ์ของบัญชีตัวเองได้', true);
        return;
    }

    const targetUser = adminUsers.find(u => u.uid === targetUid) || { uid: targetUid, displayName: targetUid, email: '' };
    pendingEditRoleUid = targetUid;

    if (editRoleTargetName) editRoleTargetName.textContent = targetUser.displayName || targetUser.email || targetUid;
    if (editRoleTargetEmail) editRoleTargetEmail.textContent = targetUser.email || `UID: ${targetUid}`;
    if (editRoleSelect) {
        if (adminUidSet.has(targetUid)) editRoleSelect.value = 'admin';
        else if (prStaffUidSet.has(targetUid)) editRoleSelect.value = 'pr';
        else editRoleSelect.value = 'user';
    }
    if (editRoleActiveCheckbox) editRoleActiveCheckbox.checked = !disabledUidSet.has(targetUid);

    if (editRoleModal) editRoleModal.classList.add('active');
    document.body.style.overflow = 'hidden';
}

function closeEditRoleModal() {
    pendingEditRoleUid = null;
    if (editRoleModal) editRoleModal.classList.remove('active');
    document.body.style.overflow = 'auto';
}

async function handleSaveUserRole(e) {
    e.preventDefault();
    if (!database || !currentUser || !isAdmin || !pendingEditRoleUid) {
        closeEditRoleModal();
        return;
    }

    const targetUid = pendingEditRoleUid;
    if (targetUid === currentUser.uid) {
        showToast('ไม่สามารถปรับสิทธิ์ของบัญชีตัวเองได้', true);
        closeEditRoleModal();
        return;
    }

    const nextRole = editRoleSelect ? editRoleSelect.value : 'user';
    const nextIsActive = editRoleActiveCheckbox ? editRoleActiveCheckbox.checked : true;
    const grantAdmin = nextRole === 'admin';
    const grantPr = nextRole === 'pr';
    const roleLabelThai = grantAdmin ? 'ผู้ดูแลระบบ' : (grantPr ? 'จนท. ประชาสัมพันธ์' : 'ผู้ใช้งานทั่วไป');

    const targetUser = adminUsers.find(u => u.uid === targetUid);
    const targetLabel = targetUser
        ? `${targetUser.displayName || targetUser.email} (${targetUser.email || targetUid})`
        : targetUid;

    const originalHtml = saveRoleBtn ? saveRoleBtn.innerHTML : '';
    if (saveRoleBtn) {
        saveRoleBtn.disabled = true;
        saveRoleBtn.innerHTML = '<span class="material-symbols-rounded" style="font-size: 18px; vertical-align: middle; margin-right: 4px;">sync</span><span>กำลังบันทึก...</span>';
    }

    try {
        const logKey = database.ref('photographer_logs').push().key;
        const updates = {};
        updates[`photographer_admins/${targetUid}`] = grantAdmin ? true : null;
        updates[`photographer_pr_staff/${targetUid}`] = grantPr ? true : null;
        updates[`photographer_disabled/${targetUid}`] = nextIsActive ? null : true;

        if (logKey) {
            updates[`photographer_logs/${logKey}`] = {
                action: 'role_updated',
                targetType: 'user',
                targetLabel: String(targetLabel).slice(0, 200),
                detail: `บทบาท: ${roleLabelThai} • สถานะ: ${nextIsActive ? 'เปิดใช้งาน' : 'ปิดใช้งาน'} [อุปกรณ์: ${getDeviceSummary()}]`,
                actorUid: currentUser.uid,
                actorEmail: currentUser.email,
                actorName: String(currentUser.displayName || currentUser.email).slice(0, 150),
                createdAt: new Date().toISOString()
            };
        }

        await database.ref().update(updates);
        closeEditRoleModal();
        showToast(`บันทึกสิทธิ์ของ "${targetUser?.displayName || targetUid}" เรียบร้อยแล้ว`);
    } catch (error) {
        console.error('Save user role error:', error);
        if (isPermissionOrAuthError(error)) {
            showToast('ไม่สามารถบันทึกสิทธิ์ได้: ไม่มีสิทธิ์แก้ไข (PERMISSION_DENIED)', true);
        } else {
            showToast('เกิดข้อผิดพลาดในการบันทึกสิทธิ์ กรุณาลองใหม่อีกครั้ง', true);
        }
    } finally {
        if (saveRoleBtn) {
            saveRoleBtn.disabled = false;
            saveRoleBtn.innerHTML = originalHtml;
        }
    }
}

function setupAdminListeners() {
    if (!database || !currentUser || !isAdmin) return;

    const usersRef = database.ref('photographer_users');
    usersRef.off();
    usersRef.on('value', (snapshot) => {
        const data = snapshot.val();
        adminUsers = [];
        if (data) {
            Object.keys(data).forEach((uid) => {
                adminUsers.push({ ...data[uid], uid });
            });
        }
        renderAdminUsers();
    }, (error) => {
        console.warn('Admin users read error:', error);
    });

    const adminsRef = database.ref('photographer_admins');
    adminsRef.off();
    adminsRef.on('value', (snapshot) => {
        const data = snapshot.val();
        adminUidSet = new Set();
        if (data) {
            Object.keys(data).forEach((uid) => {
                if (data[uid] === true) adminUidSet.add(uid);
            });
        }
        renderAdminUsers();
    }, (error) => {
        console.warn('Admin list read error:', error);
    });

    const prStaffRef = database.ref('photographer_pr_staff');
    prStaffRef.off();
    prStaffRef.on('value', (snapshot) => {
        const data = snapshot.val();
        prStaffUidSet = new Set();
        if (data) {
            Object.keys(data).forEach((uid) => {
                if (data[uid] === true) prStaffUidSet.add(uid);
            });
        }
        renderAdminUsers();
    }, (error) => {
        console.warn('PR staff list read error:', error);
    });

    const disabledRef = database.ref('photographer_disabled');
    disabledRef.off();
    disabledRef.on('value', (snapshot) => {
        const data = snapshot.val();
        disabledUidSet = new Set();
        if (data) {
            Object.keys(data).forEach((uid) => {
                if (data[uid] === true) disabledUidSet.add(uid);
            });
        }
        renderAdminUsers();
    }, (error) => {
        console.warn('Disabled users read error:', error);
    });

    const logsRef = database.ref('photographer_logs').limitToLast(200);
    logsRef.off();
    adminLogsError = '';
    logsRef.on('value', (snapshot) => {
        adminLogsError = '';
        const data = snapshot.val();
        activityLogs = [];
        if (data) {
            Object.keys(data).forEach((key) => {
                activityLogs.push({ ...data[key], key });
            });
        }
        renderAdminLogs();
    }, (error) => {
        console.warn('Admin logs read error:', error);
        adminLogsError = isPermissionOrAuthError(error)
            ? 'ไม่สามารถอ่านข้อมูล Log ได้ (PERMISSION_DENIED) — กรุณาตรวจสอบว่าได้ Merge กฎของโหนด "photographer_logs" ใน Firebase Console > Realtime Database > Rules แล้ว'
            : 'เกิดข้อผิดพลาดในการโหลดประวัติการใช้งาน กรุณาลองรีเฟรชหน้าเว็บ';
        renderAdminLogs();
    });
}

function setupAdminManagementDelegation() {
    if (adminUserSearch) {
        adminUserSearch.addEventListener('input', (e) => {
            adminUserSearchQuery = e.target.value.trim().toLowerCase();
            renderAdminUsers();
        });
    }

    if (adminUsersTbody) {
        adminUsersTbody.addEventListener('error', (e) => {
            const img = e.target;
            if (img && img.tagName === 'IMG' && !img.src.endsWith(DEFAULT_AVATAR_URL)) {
                img.src = DEFAULT_AVATAR_URL;
            }
        }, true);

        adminUsersTbody.addEventListener('click', (e) => {
            const btn = e.target.closest('button[data-edit-role-uid]');
            if (!btn) return;
            openEditRoleModal(btn.dataset.editRoleUid);
        });
    }

    if (closeRoleModalBtn) closeRoleModalBtn.addEventListener('click', closeEditRoleModal);
    if (dismissRoleModalBtn) dismissRoleModalBtn.addEventListener('click', closeEditRoleModal);
    if (editRoleModal) {
        editRoleModal.addEventListener('click', (e) => {
            if (e.target === editRoleModal) closeEditRoleModal();
        });
    }
    if (editRoleForm) {
        editRoleForm.addEventListener('submit', handleSaveUserRole);
    }

    const onLogFilterChange = () => {
        logFilterUser = (logFilterUserInput?.value || '').trim().toLowerCase();
        logFilterEvent = logFilterEventSelect?.value || '';
        logFilterFrom = logFilterFromInput?.value || '';
        logFilterTo = logFilterToInput?.value || '';
        logsCurrentPage = 1;
        renderAdminLogs();
    };

    if (logFilterUserInput) logFilterUserInput.addEventListener('input', onLogFilterChange);
    if (logFilterEventSelect) logFilterEventSelect.addEventListener('change', onLogFilterChange);
    if (logFilterFromInput) logFilterFromInput.addEventListener('change', onLogFilterChange);
    if (logFilterToInput) logFilterToInput.addEventListener('change', onLogFilterChange);

    if (btnLogFilterReset) {
        btnLogFilterReset.addEventListener('click', () => {
            if (logFilterUserInput) logFilterUserInput.value = '';
            if (logFilterEventSelect) logFilterEventSelect.value = '';
            if (logFilterFromInput) logFilterFromInput.value = '';
            if (logFilterToInput) logFilterToInput.value = '';
            onLogFilterChange();
        });
    }

    if (btnExportLogsCsv) {
        btnExportLogsCsv.addEventListener('click', exportLogsCsv);
    }
}

async function checkUserDisabled(uid) {
    if (!database || !uid) return false;
    try {
        const snapshot = await database.ref(`photographer_disabled/${uid}`).once('value');
        return snapshot.val() === true;
    } catch (error) {
        console.warn('Unable to verify disabled status, defaulting to active:', error);
        return false;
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

async function checkPrStaffStatus(uid) {
    if (!database || !uid) return false;
    try {
        const snapshot = await database.ref(`photographer_pr_staff/${uid}`).once('value');
        return snapshot.val() === true;
    } catch (error) {
        console.warn('Unable to verify PR staff status, defaulting to false:', error);
        return false;
    }
}

function clearSessionAndDom() {
    if (database) {
        try {
            database.ref('photographer_bookings').off();
            database.ref('photographer_users').off();
            database.ref('photographer_admins').off();
            database.ref('photographer_pr_staff').off();
            database.ref('photographer_disabled').off();
            database.ref('photographer_logs').off();
        } catch (e) {
            console.warn('Error detaching database listener:', e);
        }
    }

    bookings = [];
    adminUsers = [];
    adminUidSet.clear();
    prStaffUidSet.clear();
    disabledUidSet.clear();
    activityLogs = [];
    adminLogsError = '';
    adminUserSearchQuery = '';
    logFilterUser = '';
    logFilterEvent = '';
    logFilterFrom = '';
    logFilterTo = '';
    logsCurrentPage = 1;
    knownBookingKeys.clear();
    previousBookingStates.clear();
    hasInitializedRealtime = false;
    currentUser = null;
    isAdmin = false;
    isPrStaff = false;
    pendingCancelKey = null;
    pendingReviewKey = null;
    pendingEditRoleUid = null;
    searchQuery = '';
    currentPage = 1;

    if (globalSearch) globalSearch.value = '';
    if (adminUserSearch) adminUserSearch.value = '';
    if (logFilterUserInput) logFilterUserInput.value = '';
    if (logFilterEventSelect) logFilterEventSelect.value = '';
    if (logFilterFromInput) logFilterFromInput.value = '';
    if (logFilterToInput) logFilterToInput.value = '';
    if (scheduleTbody) scheduleTbody.innerHTML = '';
    if (requestsTbody) requestsTbody.innerHTML = '';
    if (adminUsersTbody) adminUsersTbody.innerHTML = '';
    if (adminLogsTbody) adminLogsTbody.innerHTML = '';
    if (adminStatsBadges) adminStatsBadges.innerHTML = '';
    if (logsPaginationControls) logsPaginationControls.innerHTML = '';
    if (serviceGrid) serviceGrid.innerHTML = '';
    if (otherServicesGrid) otherServicesGrid.innerHTML = '';
    if (photographerTeamSection) photographerTeamSection.style.display = 'none';
    if (notiBadge) notiBadge.style.display = 'none';
    if (navRequestsBadge) navRequestsBadge.style.display = 'none';
    if (notiDropdown) notiDropdown.style.display = 'none';
    if (notiList) notiList.innerHTML = '';
    if (navAdminUsers) navAdminUsers.style.display = 'none';
    if (navAdminLogs) navAdminLogs.style.display = 'none';
    switchView('booking');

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
    closeEditRoleModal();
    closePrReviewModal();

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

    if (currentUser) {
        await writeActivityLog('logout', 'auth', currentUser.displayName || currentUser.email, `ออกจากระบบ: ${currentUser.email}`);
    }

    try {
        localStorage.removeItem('photographer_bookings_data');
        sessionStorage.removeItem('logged_session_uid');
    } catch (e) {
        console.warn('Unable to clear storage cache:', e);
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

        // Check if account has been disabled by Admin
        const isDisabled = await checkUserDisabled(user.uid);
        if (isDisabled) {
            const disabledMsg = 'บัญชีนี้ถูกปิดใช้งานชั่วคราว กรุณาติดต่อผู้ดูแลระบบ';
            preserveAuthErrorOnNextSignOut = true;
            clearSessionAndDom();
            showAuthError(disabledMsg);
            showToast(disabledMsg, true);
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
        const [adminResult, prResult] = await Promise.all([
            checkAdminStatus(user.uid),
            checkPrStaffStatus(user.uid)
        ]);
        isAdmin = adminResult;
        isPrStaff = prResult;
        selectedRequestStatusFilter = canManageQueue() ? 'pending' : 'all';
        syncRequestFilterChipsUI();
        updateUserProfileUI(user, isAdmin, isPrStaff);
        syncCurrentUserProfile(user);

        try {
            if (sessionStorage.getItem('logged_session_uid') !== user.uid) {
                const logged = await writeActivityLog('login', 'auth', user.displayName || user.email, `เข้าสู่ระบบด้วย ${user.email}`);
                if (logged) {
                    sessionStorage.setItem('logged_session_uid', user.uid);
                }
            }
        } catch (e) {
            // sessionStorage may be unavailable in restricted contexts
        }

        clearAuthError();
        if (authOverlay) authOverlay.style.display = 'none';
        if (appContainer) appContainer.style.display = '';

        renderPhotographers();
        renderOtherServices();
        renderCalendar();
        setupDatabaseListener();
        if (isAdmin) {
            setupAdminListeners();
        }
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

// Helper: Check if a photographer/service has approved jobs today
function getPhotographerTodayJobs(photographerName) {
    const todayStr = getLocalTodayStr();
    return getApprovedBookings().filter(b => (b.photographer === photographerName || b.photographerName === photographerName) && b.date === todayStr);
}

// Render 3 Service Request Cards (Photographer / Equipment / Studio)
function renderPhotographers() {
    if (!serviceGrid) return;
    serviceGrid.innerHTML = '';

    const todayStr = getLocalTodayStr();
    const pendingCount = bookings.filter(b => getBookingStatus(b) === 'pending').length;

    requestServices.forEach(s => {
        let statusClass = 'is-free';
        let statusText = 'ส่งคำขอได้ทันที';

        if (s.id === 'photographer') {
            const approvedToday = getApprovedBookings().filter(b =>
                photographers.some(p => p.name === (b.photographer || b.photographerName)) && b.date === todayStr
            ).length;
            statusText = approvedToday > 0 ? `งานอนุมัติวันนี้ (${approvedToday})` : 'ทีมพร้อมให้บริการ';
        } else if (s.id === 'studio') {
            const studioToday = getPhotographerTodayJobs('ห้องสตูดิโอ').length;
            statusClass = studioToday > 0 ? 'is-busy' : 'is-free';
            statusText = studioToday > 0 ? `อนุมัติวันนี้ (${studioToday})` : 'ว่างพร้อมใช้งาน';
        } else {
            const equipToday = getPhotographerTodayJobs('จองอุปกรณ์').length;
            statusText = equipToday > 0 ? `อนุมัติยืมวันนี้ (${equipToday})` : 'พร้อมให้บริการ';
        }

        const safeTarget = escapeHtml(s.name);
        const safeTitle = escapeHtml(s.displayTitle);
        const safeDesc = escapeHtml(s.description);
        const safeBtn = escapeHtml(s.buttonText);
        const safeImage = escapeHtml(s.image);

        const cardHTML = `
            <div class="room-card" data-id="${escapeHtml(s.id)}">
                <div class="room-image">
                    <img src="${safeImage}" alt="${safeTitle}" loading="lazy">
                </div>
                <div class="room-content">
                    <div class="card-meta-row" style="justify-content: space-between; align-items: center; gap: 8px; margin-bottom: 6px;">
                        <h4 class="room-title" style="margin: 0;">${safeTitle}</h4>
                        <span class="card-status ${statusClass}">
                            <span class="status-dot" aria-hidden="true"></span>
                            <span class="status-label">${escapeHtml(statusText)}</span>
                        </span>
                    </div>
                    <p class="room-desc">${safeDesc}</p>

                    <div class="room-footer">
                        <button type="button" class="btn-book" data-booking-target="${safeTarget}">
                            <span class="material-symbols-rounded" aria-hidden="true">send</span>
                            <span>${safeBtn}</span>
                        </button>
                    </div>
                </div>
            </div>
        `;
        serviceGrid.insertAdjacentHTML('beforeend', cardHTML);
    });

    if (canManageQueue() && pendingCount > 0) {
        updateNotifications();
    }
}

// Render Read-only Photographer Status Strip (PR & Admin only)
function renderOtherServices() {
    if (!otherServicesGrid) return;
    otherServicesGrid.innerHTML = '';

    if (!canManageQueue()) {
        if (photographerTeamSection) photographerTeamSection.style.display = 'none';
        return;
    }

    if (photographerTeamSection) photographerTeamSection.style.display = 'block';

    photographers.forEach(p => {
        const todayJobs = getPhotographerTodayJobs(p.name);
        const isBusyToday = todayJobs.length > 0;
        const statusClass = isBusyToday ? 'is-busy' : 'is-free';
        const statusText = isBusyToday
            ? `ติดคิวงานวันนี้ (${todayJobs.length})`
            : 'ว่างพร้อมรับงาน';

        const pillHTML = `
            <div class="photographer-status-pill">
                <div class="photographer-status-pill-left">
                    <div class="photographer-status-pill-icon">
                        <span class="material-symbols-rounded" aria-hidden="true">${escapeHtml(p.icon)}</span>
                    </div>
                    <strong style="font-size: 0.96rem;">${escapeHtml(p.name)}</strong>
                </div>
                <span class="card-status ${statusClass}">
                    <span class="status-dot" aria-hidden="true"></span>
                    <span class="status-label">${escapeHtml(statusText)}</span>
                </span>
            </div>
        `;
        otherServicesGrid.insertAdjacentHTML('beforeend', pillHTML);
    });
}

function syncRequestFilterChipsUI() {
    const bar = document.getElementById('request-status-filter-bar');
    if (!bar) return;
    bar.querySelectorAll('.filter-chip').forEach(c => {
        c.classList.toggle('active', c.dataset.status === selectedRequestStatusFilter);
    });
}

function renderRequests() {
    if (!requestsTbody) return;
    requestsTbody.innerHTML = '';

    const isStaff = canManageQueue();
    let list = isStaff
        ? [...bookings]
        : bookings.filter(b => currentUser && b.ownerUid === currentUser.uid);

    if (selectedRequestStatusFilter && selectedRequestStatusFilter !== 'all') {
        list = list.filter(b => getBookingStatus(b) === selectedRequestStatusFilter);
    }

    if (list.length === 0) {
        const emptyText = selectedRequestStatusFilter === 'pending'
            ? (isStaff ? 'ไม่มีคำขอรอดำเนินการในขณะนี้' : 'คุณยังไม่มีคำขอที่รอดำเนินการ')
            : 'ไม่พบรายการคำขอตามสถานะที่เลือก';
        requestsTbody.innerHTML = `
            <tr>
                <td colspan="8" style="text-align: center; padding: 32px; color: var(--text-muted);">
                    <span class="material-symbols-rounded" style="font-size: 32px; display: block; margin-bottom: 8px; opacity: 0.6;">inbox</span>
                    ${escapeHtml(emptyText)}
                </td>
            </tr>
        `;
        return;
    }

    list.sort((a, b) => {
        const aTime = a.createdAt || a.date || '';
        const bTime = b.createdAt || b.date || '';
        return String(bTime).localeCompare(String(aTime));
    });

    list.forEach(b => {
        const st = getBookingStatus(b);
        let statusBadge = `<span class="badge-status badge-req-approved">อนุมัติ / มอบหมายแล้ว</span>`;
        if (st === 'pending') {
            statusBadge = `<span class="badge-status badge-req-pending">รอดำเนินการ</span>`;
        } else if (st === 'cancelled') {
            statusBadge = `<span class="badge-status badge-req-cancelled">ยกเลิก / ไม่อนุมัติ</span>`;
        }

        const rawPhotographer = b.photographer || b.photographerName || 'รอมอบหมายช่างภาพ';
        let targetIcon = 'person';
        if (rawPhotographer === 'จองอุปกรณ์') targetIcon = 'inventory_2';
        else if (rawPhotographer === 'ห้องสตูดิโอ') targetIcon = 'photo_camera_front';
        else if (rawPhotographer === 'รอมอบหมายช่างภาพ') targetIcon = 'hourglass_top';

        let actionHTML = '';
        if (isStaff) {
            if (st === 'pending') {
                actionHTML = `<button type="button" class="btn-role-toggle btn-role-grant" data-review-key="${escapeHtml(b.key)}"><span class="material-symbols-rounded" style="font-size: 16px;">assignment_ind</span><span>มอบหมาย / อนุมัติ</span></button>`;
            } else if (st === 'approved') {
                actionHTML = `<button type="button" class="btn-role-toggle btn-role-grant" data-review-key="${escapeHtml(b.key)}"><span class="material-symbols-rounded" style="font-size: 16px;">edit</span><span>จัดการคิว</span></button>`;
            } else {
                actionHTML = `<button type="button" class="btn-cancel-booking" data-booking-key="${escapeHtml(b.key)}"><span class="material-symbols-rounded" style="font-size: 15px;">delete</span><span>ลบรายการ</span></button>`;
            }
        } else if (canCancelBooking(b) && st !== 'cancelled') {
            actionHTML = `<button type="button" class="btn-cancel-booking" data-booking-key="${escapeHtml(b.key)}"><span class="material-symbols-rounded" style="font-size: 15px;">delete</span><span>ยกเลิกคำขอ</span></button>`;
        } else {
            actionHTML = `<span class="action-muted">—</span>`;
        }

        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td style="font-weight: 500; white-space: nowrap;">${escapeHtml(formatThaiDate(b.date, 'short'))}</td>
            <td style="white-space: nowrap; font-variant-numeric: tabular-nums;">${escapeHtml(b.startTime || '')} - ${escapeHtml(b.endTime || '')}</td>
            <td>
                <span class="photographer-tag">
                    <span class="material-symbols-rounded" style="font-size: 15px;">${targetIcon}</span>
                    ${escapeHtml(rawPhotographer)}
                </span>
                ${b.serviceType ? `<div style="font-size: 0.76rem; color: var(--text-muted); margin-top: 3px;">${escapeHtml(b.serviceType)}</div>` : ''}
            </td>
            <td>
                <div style="font-weight: 600; color: var(--text-main);">${escapeHtml(b.title || '-')}</div>
                ${b.equipment ? `<div style="font-size: 0.78rem; color: var(--primary); margin-top: 2px;">อุปกรณ์: ${escapeHtml(b.equipment)}</div>` : ''}
                ${b.notes ? `<div style="font-size: 0.78rem; color: var(--text-muted); margin-top: 2px;">หมายเหตุ: ${escapeHtml(b.notes)}</div>` : ''}
                ${b.cancelReason ? `<div style="font-size: 0.78rem; color: #DC2626; margin-top: 2px;">เหตุผลที่ยกเลิก: ${escapeHtml(b.cancelReason)}</div>` : ''}
            </td>
            <td>${escapeHtml(b.location || 'ไม่ระบุสถานที่')}</td>
            <td>
                <div style="font-weight: 500; color: var(--primary);">${escapeHtml(b.bookedBy || '-')}</div>
                ${b.phone ? `<div style="font-size: 0.78rem; color: var(--text-muted);">${escapeHtml(b.phone)}</div>` : ''}
            </td>
            <td>
                ${statusBadge}
                ${b.assignedByName && st !== 'pending' ? `<div style="font-size: 0.72rem; color: var(--text-muted); margin-top: 3px;">โดย ${escapeHtml(b.assignedByName)}</div>` : ''}
            </td>
            <td>${actionHTML}</td>
        `;
        requestsTbody.appendChild(tr);
    });
}

function updateNotifications() {
    if (!currentUser) return;
    const isStaff = canManageQueue();
    const todayStr = getLocalTodayStr();

    let items = [];
    let badgeCount = 0;

    if (isStaff) {
        const pendingItems = bookings
            .filter(b => getBookingStatus(b) === 'pending')
            .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
        badgeCount = pendingItems.length;
        items = pendingItems.slice(0, 12).map(b => ({
            key: b.key,
            actionType: 'review',
            title: `คำขอใหม่: ${b.title || '-'}`,
            meta: `${b.bookedBy || '-'} • ${formatThaiDate(b.date, 'short')} ${b.startTime || ''}-${b.endTime || ''} น.`
        }));
    } else {
        const myRecent = bookings
            .filter(b => b.ownerUid === currentUser.uid && (getBookingStatus(b) === 'pending' || b.date >= todayStr))
            .sort((a, b) => String(b.assignedAt || b.createdAt || '').localeCompare(String(a.assignedAt || a.createdAt || '')));
        badgeCount = myRecent.filter(b => getBookingStatus(b) === 'pending').length;
        items = myRecent.slice(0, 12).map(b => {
            const st = getBookingStatus(b);
            const prefix = st === 'pending'
                ? 'รอดำเนินการ'
                : st === 'approved'
                    ? `อนุมัติแล้ว (${b.photographer || '-'})`
                    : 'ยกเลิก / ไม่อนุมัติ';
            return {
                key: b.key,
                actionType: 'requests',
                title: `[${prefix}] ${b.title || '-'}`,
                meta: `${formatThaiDate(b.date, 'short')} ${b.startTime || ''}-${b.endTime || ''} น.${b.cancelReason ? ` • ${b.cancelReason}` : ''}`
            };
        });
    }

    if (notiBadge) {
        notiBadge.textContent = badgeCount > 99 ? '99+' : String(badgeCount);
        notiBadge.style.display = badgeCount > 0 ? 'flex' : 'none';
    }
    if (navRequestsBadge) {
        navRequestsBadge.textContent = badgeCount > 99 ? '99+' : String(badgeCount);
        navRequestsBadge.style.display = badgeCount > 0 ? 'inline-flex' : 'none';
    }

    if (notiList) {
        if (items.length === 0) {
            notiList.innerHTML = `<div class="noti-empty">${isStaff ? 'ไม่มีคำขอรอดำเนินการ' : 'ยังไม่มีการแจ้งเตือนใหม่'}</div>`;
        } else {
            notiList.innerHTML = items.map(it => `
                <button type="button" class="noti-item" data-noti-action="${escapeHtml(it.actionType)}" data-noti-key="${escapeHtml(it.key)}">
                    <span class="noti-item-title">${escapeHtml(it.title)}</span>
                    <span class="noti-item-meta">${escapeHtml(it.meta)}</span>
                </button>
            `).join('');
        }
    }
}

function updatePrReviewConflictUI(booking) {
    if (!booking || !prConflictWarning) return;
    let targetName = booking.photographer || '';
    if (isPhotographerRequest(booking) && prAssignPhotographer) {
        targetName = prAssignPhotographer.value;
    }

    const overlap = findOverlapForTarget(targetName, booking.date, booking.startTime, booking.endTime, booking.key);
    if (overlap) {
        prConflictWarning.textContent = `คิวชนเวลา: "${targetName}" มีงานอนุมัติแล้ว "${overlap.title}" เวลา ${overlap.startTime}-${overlap.endTime} น. กรุณาเลือกช่างภาพท่านอื่น`;
        prConflictWarning.style.display = 'block';
        if (btnPrApprove) btnPrApprove.disabled = true;
    } else {
        prConflictWarning.textContent = '';
        prConflictWarning.style.display = 'none';
        if (btnPrApprove) btnPrApprove.disabled = false;
    }
}

function openPrReviewModal(bookingKey) {
    if (!canManageQueue()) {
        showToast('เฉพาะเจ้าหน้าที่ประชาสัมพันธ์หรือผู้ดูแลระบบเท่านั้น', true);
        return;
    }
    const booking = bookings.find(item => item.key === bookingKey);
    if (!booking) return;

    pendingReviewKey = bookingKey;
    const isPhotoReq = isPhotographerRequest(booking);

    if (prReviewModalTitle) {
        prReviewModalTitle.textContent = getBookingStatus(booking) === 'approved'
            ? 'จัดการคิวงาน / เปลี่ยนช่างภาพ'
            : 'พิจารณาคำขอ & มอบหมายงาน';
    }
    if (prReviewTitle) prReviewTitle.textContent = booking.title || '-';
    if (prReviewType) prReviewType.textContent = `${booking.photographer || 'ขอจองช่างภาพ'} (${booking.serviceType || '-'})`;
    if (prReviewDatetime) prReviewDatetime.textContent = `${formatThaiDate(booking.date, 'long')} เวลา ${booking.startTime || ''}-${booking.endTime || ''} น.`;
    if (prReviewLocation) prReviewLocation.textContent = booking.location || '-';
    if (prReviewRequester) prReviewRequester.textContent = `${booking.bookedBy || '-'}${booking.phone ? ` (${booking.phone})` : ''}`;

    if (prReviewEquipmentRow && prReviewEquipment) {
        if (booking.equipment) {
            prReviewEquipment.textContent = booking.equipment;
            prReviewEquipmentRow.style.display = 'flex';
        } else {
            prReviewEquipmentRow.style.display = 'none';
        }
    }
    if (prReviewNotesRow && prReviewNotes) {
        if (booking.notes) {
            prReviewNotes.textContent = booking.notes;
            prReviewNotesRow.style.display = 'flex';
        } else {
            prReviewNotesRow.style.display = 'none';
        }
    }
    if (prCancelReason) prCancelReason.value = booking.cancelReason || '';

    if (prAssignGroup && prAssignPhotographer) {
        if (isPhotoReq) {
            prAssignGroup.style.display = 'flex';
            prAssignPhotographer.innerHTML = '';
            let firstFreeName = '';
            photographers.forEach(p => {
                const conflict = findOverlapForTarget(p.name, booking.date, booking.startTime, booking.endTime, booking.key);
                const opt = document.createElement('option');
                opt.value = p.name;
                opt.textContent = conflict
                    ? `${p.name} (ติดคิว: ${conflict.title} ${conflict.startTime}-${conflict.endTime})`
                    : `${p.name} (ว่างในช่วงเวลานี้)`;
                prAssignPhotographer.appendChild(opt);
                if (!conflict && !firstFreeName) firstFreeName = p.name;
            });

            if (photographers.some(p => p.name === booking.photographer)) {
                prAssignPhotographer.value = booking.photographer;
            } else if (firstFreeName) {
                prAssignPhotographer.value = firstFreeName;
            }
        } else {
            prAssignGroup.style.display = 'none';
        }
    }

    updatePrReviewConflictUI(booking);

    if (prReviewModal) prReviewModal.classList.add('active');
    document.body.style.overflow = 'hidden';
}

function closePrReviewModal() {
    pendingReviewKey = null;
    if (prReviewModal) prReviewModal.classList.remove('active');
    document.body.style.overflow = 'auto';
}

async function handlePrApprove() {
    if (!pendingReviewKey || !currentUser || !canManageQueue() || !database) return;
    const booking = bookings.find(item => item.key === pendingReviewKey);
    if (!booking) return;

    const isPhotoReq = isPhotographerRequest(booking);
    const assignedTarget = isPhotoReq && prAssignPhotographer
        ? prAssignPhotographer.value
        : booking.photographer;

    const overlap = findOverlapForTarget(assignedTarget, booking.date, booking.startTime, booking.endTime, booking.key);
    if (overlap) {
        showToast(`ไม่สามารถอนุมัติได้ เนื่องจาก "${assignedTarget}" ติดคิวงาน "${overlap.title}" เวลา ${overlap.startTime}-${overlap.endTime} น.`, true);
        return;
    }

    if (btnPrApprove) btnPrApprove.disabled = true;
    if (btnPrReject) btnPrReject.disabled = true;

    try {
        await database.ref(`photographer_bookings/${booking.key}`).update({
            status: 'approved',
            photographer: assignedTarget,
            assignedByUid: currentUser.uid,
            assignedByName: String(currentUser.displayName || currentUser.email).slice(0, 150),
            assignedAt: new Date().toISOString(),
            cancelReason: ''
        });

        writeActivityLog(
            'booking_approved',
            'booking',
            `${booking.title || '-'} -> ${assignedTarget}`,
            `อนุมัติลงปฏิทินงาน วันที่ ${formatThaiDate(booking.date, 'short')} เวลา ${booking.startTime}-${booking.endTime} น.`
        );
        closePrReviewModal();
        showToast(`อนุมัติและมอบหมาย "${assignedTarget}" ลงปฏิทินงานเรียบร้อยแล้ว`);
    } catch (error) {
        console.error('PR approve error:', error);
        showToast(isPermissionOrAuthError(error)
            ? 'ไม่มีสิทธิ์อนุมัติรายการนี้ (PERMISSION_DENIED)'
            : 'เกิดข้อผิดพลาดในการอนุมัติ กรุณาลองใหม่อีกครั้ง', true);
    } finally {
        if (btnPrApprove) btnPrApprove.disabled = false;
        if (btnPrReject) btnPrReject.disabled = false;
    }
}

async function handlePrReject() {
    if (!pendingReviewKey || !currentUser || !canManageQueue() || !database) return;
    const booking = bookings.find(item => item.key === pendingReviewKey);
    if (!booking) return;

    const reason = (prCancelReason?.value || '').trim();
    if (!reason) {
        showToast('กรุณาระบุเหตุผลในการไม่อนุมัติ / ยกเลิกงาน', true);
        if (prCancelReason) prCancelReason.focus();
        return;
    }

    if (btnPrApprove) btnPrApprove.disabled = true;
    if (btnPrReject) btnPrReject.disabled = true;

    try {
        await database.ref(`photographer_bookings/${booking.key}`).update({
            status: 'cancelled',
            cancelReason: reason.slice(0, 300),
            assignedByUid: currentUser.uid,
            assignedByName: String(currentUser.displayName || currentUser.email).slice(0, 150),
            assignedAt: new Date().toISOString()
        });

        writeActivityLog(
            'booking_rejected',
            'booking',
            `${booking.title || '-'} (${booking.bookedBy || '-'})`,
            `ไม่อนุมัติ/ยกเลิกงาน วันที่ ${formatThaiDate(booking.date, 'short')} เหตุผล: ${reason}`
        );
        closePrReviewModal();
        showToast('ยกเลิก / ไม่อนุมัติคำขอเรียบร้อยแล้ว');
    } catch (error) {
        console.error('PR reject error:', error);
        showToast(isPermissionOrAuthError(error)
            ? 'ไม่มีสิทธิ์ยกเลิกรายการนี้ (PERMISSION_DENIED)'
            : 'เกิดข้อผิดพลาดในการยกเลิกคำขอ กรุณาลองใหม่อีกครั้ง', true);
    } finally {
        if (btnPrApprove) btnPrApprove.disabled = false;
        if (btnPrReject) btnPrReject.disabled = false;
    }
}

function setupPrDispatchAndNotifications() {
    const reqFilterBar = document.getElementById('request-status-filter-bar');
    if (reqFilterBar) {
        reqFilterBar.addEventListener('click', (e) => {
            const chip = e.target.closest('.filter-chip');
            if (!chip) return;
            selectedRequestStatusFilter = chip.dataset.status || 'all';
            syncRequestFilterChipsUI();
            renderRequests();
        });
    }

    if (requestsTbody) {
        requestsTbody.addEventListener('click', (e) => {
            const reviewBtn = e.target.closest('button[data-review-key]');
            if (reviewBtn) {
                openPrReviewModal(reviewBtn.dataset.reviewKey);
                return;
            }
            const cancelBtn = e.target.closest('.btn-cancel-booking[data-booking-key]');
            if (cancelBtn) {
                openCancelConfirmModal(cancelBtn.dataset.bookingKey);
            }
        });
    }

    if (prAssignPhotographer) {
        prAssignPhotographer.addEventListener('change', () => {
            const booking = bookings.find(item => item.key === pendingReviewKey);
            if (booking) updatePrReviewConflictUI(booking);
        });
    }

    if (closePrReviewModalBtn) closePrReviewModalBtn.addEventListener('click', closePrReviewModal);
    if (dismissPrReviewModalBtn) dismissPrReviewModalBtn.addEventListener('click', closePrReviewModal);
    if (btnPrApprove) btnPrApprove.addEventListener('click', handlePrApprove);
    if (btnPrReject) btnPrReject.addEventListener('click', handlePrReject);
    if (prReviewModal) {
        prReviewModal.addEventListener('click', (e) => {
            if (e.target === prReviewModal) closePrReviewModal();
        });
    }

    if (btnNotifications && notiDropdown) {
        btnNotifications.addEventListener('click', (e) => {
            e.stopPropagation();
            const isOpen = notiDropdown.style.display !== 'none';
            notiDropdown.style.display = isOpen ? 'none' : 'block';
        });
        document.addEventListener('click', (e) => {
            if (!e.target.closest('#noti-wrapper')) {
                notiDropdown.style.display = 'none';
            }
        });
    }

    if (btnNotiOpenRequests) {
        btnNotiOpenRequests.addEventListener('click', () => {
            switchView('requests');
        });
    }

    if (notiList) {
        notiList.addEventListener('click', (e) => {
            const itemBtn = e.target.closest('.noti-item');
            if (!itemBtn) return;
            if (notiDropdown) notiDropdown.style.display = 'none';
            const actionType = itemBtn.dataset.notiAction;
            const key = itemBtn.dataset.notiKey;
            if (actionType === 'review' && key && canManageQueue()) {
                switchView('requests');
                openPrReviewModal(key);
            } else {
                switchView('requests');
            }
        });
    }
}

// Render Schedule Table
function renderSchedule() {
    if (!scheduleTbody) return;
    scheduleTbody.innerHTML = '';
    const paginationControls = document.getElementById('pagination-controls');

    // Only show approved jobs in the main Schedule Table
    let filteredBookings = getApprovedBookings();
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

    const pendingRequests = bookings.filter(b => getBookingStatus(b) === 'pending');
    if (canManageQueue() && pendingRequests.length > 0) {
        alertEl.style.display = 'inline-flex';
        alertEl.innerHTML = `
            <span class="material-symbols-rounded indicator-icon" style="color: #D97706;">notifications_active</span>
            <span class="indicator-text">แจ้งเตือน PR: มีคำขอจองรอมอบหมาย/อนุมัติ ${escapeHtml(pendingRequests.length)} รายการ (คลิกพิจารณา)</span>
        `;
        alertEl.onclick = () => {
            switchView('requests');
        };
        return;
    }

    const resourceBookings = getApprovedBookings().filter(b =>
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

    // Calculate how many photographers have approved jobs today (exclude equipment/studio)
    const photographerNames = new Set(photographers.map(p => p.name));
    const busyTodayPhotographers = new Set();
    getApprovedBookings().filter(b => b.date === todayStr).forEach(b => {
        const name = b.photographer || b.photographerName || '';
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
            const nextStateMap = new Map();

            if (data) {
                for (let key in data) {
                    const item = { ...data[key], key };
                    const st = getBookingStatus(item);
                    nextBookings.push(item);
                    nextKeys.add(key);
                    nextStateMap.set(key, { status: st, photographer: item.photographer || '' });

                    if (hasInitializedRealtime) {
                        const prev = previousBookingStates.get(key);
                        if (!prev && st === 'pending' && canManageQueue() && item.ownerUid !== currentUser.uid) {
                            showToast(`คำขอใหม่: "${item.title}" โดย ${item.bookedBy || '-'} (${formatThaiDate(item.date, 'short')} ${item.startTime}-${item.endTime} น.)`);
                        } else if (prev && prev.status !== st && item.ownerUid === currentUser.uid) {
                            if (st === 'approved') {
                                showToast(`คำขอ "${item.title}" ได้รับอนุมัติแล้ว (${item.photographer || '-'})`);
                            } else if (st === 'cancelled') {
                                showToast(`คำขอ "${item.title}" ถูกยกเลิก/ไม่อนุมัติ${item.cancelReason ? `: ${item.cancelReason}` : ''}`, true);
                            }
                        }
                    }
                }
            }
            bookings = nextBookings;
            knownBookingKeys = nextKeys;
            previousBookingStates = nextStateMap;
            hasInitializedRealtime = true;

            renderPhotographers();
            renderOtherServices();
            renderRequests();
            renderSchedule();
            updateNotifications();
        }, (error) => {
            console.error("Firebase read error:", error);
            if (isPermissionOrAuthError(error)) {
                bookings = [];
                renderPhotographers();
                renderOtherServices();
                renderRequests();
                renderSchedule();
                updateNotifications();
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
    const s = requestServices.find(item => item.name === targetName) || requestServices[0];
    const serviceTypeSelect = document.getElementById('booking-service-type');
    const equipmentGroup = document.getElementById('booking-equipment-group');
    const equipmentInput = document.getElementById('booking-equipment');
    const locationInput = document.getElementById('booking-location');

    if (modalServiceName) modalServiceName.textContent = s.displayTitle;
    if (modalServiceDesc) modalServiceDesc.textContent = s.description;
    if (serviceTypeSelect) serviceTypeSelect.value = s.defaultService;

    if (s.name === 'จองอุปกรณ์') {
        if (equipmentGroup) equipmentGroup.style.display = 'block';
        if (equipmentInput) equipmentInput.required = true;
        if (locationInput && locationInput.value === 'ห้องสตูดิโอ (กลุ่มประชาสัมพันธ์)') {
            locationInput.value = '';
        }
    } else if (s.name === 'ห้องสตูดิโอ') {
        if (equipmentGroup) equipmentGroup.style.display = 'none';
        if (equipmentInput) equipmentInput.required = false;
        if (locationInput && !locationInput.value.trim()) {
            locationInput.value = 'ห้องสตูดิโอ (กลุ่มประชาสัมพันธ์)';
        }
    } else {
        if (equipmentGroup) equipmentGroup.style.display = 'none';
        if (equipmentInput) equipmentInput.required = false;
        if (locationInput && locationInput.value === 'ห้องสตูดิโอ (กลุ่มประชาสัมพันธ์)') {
            locationInput.value = '';
        }
    }
}

// Modal Management
window.openBookingModal = function(targetOrId) {
    if (!currentUser) {
        showToast('กรุณาเข้าสู่ระบบด้วย Google ก่อนทำการจอง', true);
        return;
    }

    let selectedTarget = "รอมอบหมายช่างภาพ";

    if (typeof targetOrId === 'string') {
        if (targetOrId === 'จองอุปกรณ์' || targetOrId === 'ห้องสตูดิโอ' || targetOrId === 'รอมอบหมายช่างภาพ') {
            selectedTarget = targetOrId;
        }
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
    const cancelledBooking = bookings.find(item => item.key === bookingKeyToRemove);
    const originalHtml = confirmCancelBookingBtn ? confirmCancelBookingBtn.innerHTML : '';

    if (confirmCancelBookingBtn) {
        confirmCancelBookingBtn.disabled = true;
        confirmCancelBookingBtn.innerHTML = '<span class="material-symbols-rounded" style="font-size: 18px; vertical-align: middle; margin-right: 4px;">sync</span><span>กำลังยกเลิกคิว...</span>';
    }

    try {
        await database.ref(`photographer_bookings/${bookingKeyToRemove}`).remove();
        if (cancelledBooking) {
            const targetLabel = `${cancelledBooking.title || '-'} (${cancelledBooking.photographer || '-'})`;
            const detail = `วันที่ ${formatThaiDate(cancelledBooking.date, 'short')} เวลา ${cancelledBooking.startTime || ''}-${cancelledBooking.endTime || ''} น. • ผู้จองเดิม: ${cancelledBooking.bookedBy || '-'}`;
            writeActivityLog('booking_cancelled', 'booking', targetLabel, detail);
        }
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

        // Only check studio overlap upfront against approved bookings; photographers are assigned by PR staff
        if (photographer === 'ห้องสตูดิโอ') {
            const overlappingStudio = findOverlapForTarget('ห้องสตูดิโอ', date, startTime, endTime);
            if (overlappingStudio) {
                showToast(`ไม่สามารถส่งคำขอได้ เนื่องจาก "ห้องสตูดิโอ" มีคิวอนุมัติแล้ว "${overlappingStudio.title}" เวลา ${overlappingStudio.startTime} - ${overlappingStudio.endTime} น.`, true);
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
            submitBtn.innerHTML = '<span class="material-symbols-rounded" style="font-size: 18px; vertical-align: middle;">sync</span> กำลังส่งคำขอ...';
            submitBtn.disabled = true;
        }

        const requestType = photographer === 'จองอุปกรณ์'
            ? 'equipment'
            : photographer === 'ห้องสตูดิโอ'
                ? 'studio'
                : 'photographer';

        const newBooking = {
            id: Date.now(),
            requestType,
            status: 'pending',
            photographer: requestType === 'photographer' ? 'รอมอบหมายช่างภาพ' : photographer,
            title,
            serviceType,
            equipment: requestType === 'equipment' ? equipment : '',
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

        const successMsg = requestType === 'photographer'
            ? `ส่งคำขอจองช่างภาพ วันที่ ${formatThaiDate(date, 'short')} เรียบร้อยแล้ว — รอกลุ่มประชาสัมพันธ์มอบหมายช่างภาพ`
            : requestType === 'equipment'
                ? `ส่งคำขอจองอุปกรณ์ (${equipment}) วันที่ ${formatThaiDate(date, 'short')} เรียบร้อยแล้ว — รอกลุ่มประชาสัมพันธ์อนุมัติ`
                : `ส่งคำขอจองห้องสตูดิโอ วันที่ ${formatThaiDate(date, 'short')} เรียบร้อยแล้ว — รอกลุ่มประชาสัมพันธ์อนุมัติ`;

        database.ref('photographer_bookings').push(newBooking)
            .then(() => {
                const logLabel = `${title} (${photographer})`;
                const logDetail = `วันที่ ${formatThaiDate(date, 'short')} เวลา ${startTime}-${endTime} น.${equipment ? ` • อุปกรณ์: ${equipment}` : ''}`;
                writeActivityLog('booking_created', 'booking', logLabel, logDetail);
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

    // Map date to approved bookings only
    const bookedDates = new Set(getApprovedBookings().map(b => b.date));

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
    setupAdminManagementDelegation();
    setupPrDispatchAndNotifications();
    setupCalendarDelegation();
    initAuth();
});
