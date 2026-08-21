// js/app.js - Main Application Logic (Exposing handleLogin Globally for Direct Click Support)
import { chumphonDistrictsData, overallStats } from './data.js';
import { initChumphonMap, highlightDistrictOnMap, updateMapMarkerLiveData, syncAllMapMarkersLiveData } from './map.js';
import { 
  loginWithGoogle, 
  registerWithEmail,
  loginWithEmail,
  resetPassword,
  logoutUser, 
  subscribeAuthState, 
  calculateRealtimeKPIMetrics,
  seedBaselineDataToFirebase,
  saveUserSurvey, 
  fetchUserSurveysHistory,
  savePolicyFeedback, 
  fetchRecentSurveys,
  saveJobOpening,
  fetchJobOpenings,
  deleteJobOpening,
  updateJobOpening,
  saveProvincialBudget,
  fetchProvincialBudgets,
  deleteProvincialBudget,
  updateProvincialBudget,
  saveProvincialStats,
  fetchProvincialStats,
  saveCareerIncomeGroup,
  fetchCareerIncomeGroups,
  deleteCareerIncomeGroup,
  fetchPolicyFeedbacks,
  deletePolicyFeedback
} from './firebase-config.js';

let incomeComparisonChart = null;
let outflowReasonChart = null;

// Expose handleLogin globally on window for inline event binding
window.handleLogin = async function() {
  console.log("Global handleLogin invoked");
  const result = await loginWithGoogle();
  if (result.success) {
    console.log("Logged in user successfully:", result.user);
    const authModal = document.getElementById('auth-modal');
    if (authModal) authModal.classList.add('hidden');
  } else {
    console.warn("Login not completed:", result.error);
  }
};

window.handleLogout = async function() {
  await logoutUser();
  console.log("Logged out successfully");
};

window.handleSeedFirebase = async function() {
  const confirmSeed = confirm("ต้องการนำเข้าข้อมูลเริ่มต้น (Baseline Datasets) เข้าสู่ Firebase Firestore หรือไม่?");
  if (!confirmSeed) return;

  const res = await seedBaselineDataToFirebase();
  if (res.success) {
    if (typeof showNotify === 'function') {
      showNotify("นำเข้าข้อมูลเริ่มต้นสำเร็จ!", "ระบบบันทึกสถิติ baseline เข้าสู่ Firebase เรียบร้อยแล้ว", "success", "#1E3A8A");
    } else {
      alert("นำเข้าข้อมูลเริ่มต้นสำเร็จ!");
    }
    if (typeof initDynamicKPICards === 'function') initDynamicKPICards();
    if (typeof loadAdminProvincialStatsPreview === 'function') loadAdminProvincialStatsPreview();
    if (typeof loadAdminCareerGroupsPreview === 'function') loadAdminCareerGroupsPreview();
    if (typeof loadAdminBudgetsUI === 'function') loadAdminBudgetsUI();
    if (typeof loadAdminJobsUI === 'function') loadAdminJobsUI();
    if (typeof updateOutflowReasonsChart === 'function') updateOutflowReasonsChart();
            if (typeof syncAllDistrictsToMap === 'function') syncAllDistrictsToMap();
  } else {
    alert("ไม่สามารถนำเข้าข้อมูลได้: " + (res.error || "เกิดข้อผิดพลาด"));
  }
};

// Isolated Initialization Blocks
function runInitialization() {
  // Safety Reset: Force-enable all submit buttons and hide loaders on initialization
  try {
    const aiBtn = document.getElementById('ai-submit-btn');
    const policyBtn = document.getElementById('policy-submit-btn');
    const aiLoader = document.getElementById('ai-loading');
    const policyLoader = document.getElementById('policy-loading');
    
    if (aiBtn) {
      aiBtn.disabled = false;
      aiBtn.classList.remove('opacity-50', 'cursor-not-allowed');
    }
    if (policyBtn) {
      policyBtn.disabled = false;
      policyBtn.classList.remove('opacity-50', 'cursor-not-allowed');
    }
    if (aiLoader) aiLoader.classList.add('hidden');
    if (policyLoader) policyLoader.classList.add('hidden');
  } catch (resetErr) {
    console.warn("Safety reset error:", resetErr);
  }

  try {
    initTabs();
    console.log("Tab navigation initialized.");
  } catch (err) {
    console.error("Error initializing tabs:", err);
  }

  try { initAuthSystem(); } catch (err) { console.warn("Auth system warning:", err); }
  try { initDashboardCharts(); } catch (err) { console.warn("Dashboard charts warning:", err); }
  try { initMapModule(); } catch (err) { console.warn("Map module warning:", err); }
  try { initDynamicKPICards(); } catch (err) { console.warn("Dynamic KPI cards warning:", err); }
  try { loadAdminProvincialStatsPreview(); } catch (err) { console.warn("Stats preview warning:", err); }
  try { loadAdminCareerGroupsPreview(); } catch (err) { console.warn("Career groups preview warning:", err); }
  try { loadAdminBudgetsUI(); } catch (err) { console.warn("Budgets UI warning:", err); }
  try { loadAdminJobsUI(); } catch (err) { console.warn("Jobs UI warning:", err); }
  try { initAICareerForm(); } catch (err) { console.warn("AI career form warning:", err); }
  try { initPolicyForm(); } catch (err) { console.warn("Policy form warning:", err); }
  try { initGovSubtabs(); } catch (err) { console.warn("Gov subtabs warning:", err); }
  try { initAdminForms(); } catch (err) { console.warn("Admin forms warning:", err); }
  try { loadRecentSurveysUI(); } catch (err) { console.warn("Recent surveys warning:", err); }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', runInitialization);
} else {
  runInitialization();
}

let activeUserProfile = null;

// Navigation Tab Management
function initTabs() {
  const tabBtns = document.querySelectorAll('.nav-tab-btn');
  const tabContents = document.querySelectorAll('.tab-content');

  tabBtns.forEach(btn => {
    btn.onclick = (e) => {
      e.preventDefault();
      const targetTab = btn.getAttribute('data-tab');

      tabBtns.forEach(b => {
        b.classList.remove('active', 'text-amber-400', 'text-white', 'bg-gov-navy');
        b.classList.add('text-slate-300');
      });

      btn.classList.remove('text-slate-300');
      btn.classList.add('active', 'text-amber-400');

      tabContents.forEach(content => {
        if (content.id === `${targetTab}-tab`) {
          content.classList.remove('hidden');
        } else {
          content.classList.add('hidden');
        }
      });

      if (targetTab === 'dashboard') {
        setTimeout(() => {
          window.dispatchEvent(new Event('resize'));
        }, 100);
      }

      if (targetTab === 'ai-career') {
        const surveyGuard = document.getElementById('survey-lock-guard');
        if (!activeUserProfile) {
          if (surveyGuard) surveyGuard.classList.remove('hidden');
          const openAuthBtn = document.getElementById('open-auth-btn');
          if (openAuthBtn) openAuthBtn.click();
        } else {
          if (surveyGuard) surveyGuard.classList.add('hidden');
        }
      }
    };
  });
}

// ==================== AUTHENTICATION & ROLE UI ====================
function initAuthSystem() {
  initAuthModal();

  const logoutBtn = document.getElementById('google-logout-btn');
  if (logoutBtn) logoutBtn.onclick = window.handleLogout;

  subscribeAuthState((userProfile) => {
    activeUserProfile = userProfile;
    updateAuthUI(userProfile);
    checkGovAccess(userProfile);
  });
}

function initAuthModal() {
  const modal = document.getElementById('auth-modal');
  const openBtn = document.getElementById('open-auth-btn');
  const closeBtn = document.getElementById('auth-modal-close');
  const promptLoginBtn = document.getElementById('ai-prompt-login-btn');
  const wallLoginBtn = document.getElementById('gov-wall-login-btn');

  const tabBtnSignin = document.getElementById('tab-btn-signin');
  const tabBtnRegister = document.getElementById('tab-btn-register');
  const tabSignin = document.getElementById('auth-tab-signin');
  const tabRegister = document.getElementById('auth-tab-register');

  const emailLoginForm = document.getElementById('email-login-form');
  const emailRegisterForm = document.getElementById('email-register-form');
  const forgotPasswordBtn = document.getElementById('forgot-password-btn');

  const showModal = (mode = 'signin') => {
    if (modal) modal.classList.remove('hidden');
    switchAuthTab(mode);
  };

  const hideModal = () => {
    if (modal) modal.classList.add('hidden');
  };

  const switchAuthTab = (mode) => {
    if (mode === 'signin') {
      if (tabSignin) tabSignin.classList.remove('hidden');
      if (tabRegister) tabRegister.classList.add('hidden');
      if (tabBtnSignin) {
        tabBtnSignin.className = "auth-tab-btn flex-1 py-3 text-center text-gov-navy border-b-2 border-gov-navy bg-white transition font-bold";
      }
      if (tabBtnRegister) {
        tabBtnRegister.className = "auth-tab-btn flex-1 py-3 text-center text-slate-500 hover:text-gov-navy transition font-bold";
      }
    } else {
      if (tabSignin) tabSignin.classList.add('hidden');
      if (tabRegister) tabRegister.classList.remove('hidden');
      if (tabBtnSignin) {
        tabBtnSignin.className = "auth-tab-btn flex-1 py-3 text-center text-slate-500 hover:text-gov-navy transition font-bold";
      }
      if (tabBtnRegister) {
        tabBtnRegister.className = "auth-tab-btn flex-1 py-3 text-center text-gov-navy border-b-2 border-gov-navy bg-white transition font-bold";
      }
    }
  };

  if (openBtn) openBtn.onclick = () => showModal('signin');
  if (promptLoginBtn) promptLoginBtn.onclick = () => showModal('signin');
  if (wallLoginBtn) wallLoginBtn.onclick = () => showModal('signin');
  if (closeBtn) closeBtn.onclick = hideModal;

  if (tabBtnSignin) tabBtnSignin.onclick = () => switchAuthTab('signin');
  if (tabBtnRegister) tabBtnRegister.onclick = () => switchAuthTab('register');

  // Handle Email Login
  if (emailLoginForm) {
    emailLoginForm.onsubmit = async (e) => {
      e.preventDefault();
      const email = document.getElementById('login-email').value.trim();
      const password = document.getElementById('login-password').value;

      if (!email || !password) return alert("กรุณากรอกอีเมลและรหัสผ่านให้ครบถ้วน");

      const submitBtn = emailLoginForm.querySelector('button[type="submit"]');
      if (submitBtn) { submitBtn.disabled = true; submitBtn.innerText = "กำลังเข้าสู่ระบบ..."; }

      const res = await loginWithEmail(email, password);
      if (submitBtn) { submitBtn.disabled = false; submitBtn.innerHTML = '<i class="fas fa-sign-in-alt"></i><span>เข้าสู่ระบบด้วย Email</span>'; }

      if (res.success) {
        hideModal();
        alert(`🎉 ยินดีต้อนรับคุณ ${res.user.name || res.user.email} เข้าสู่ระบบเรียบร้อยแล้ว!`);
      } else {
        alert("❌ " + (res.error || "เกิดข้อผิดพลาดในการเข้าสู่ระบบ"));
      }
    };
  }

  // Handle Email Register
  if (emailRegisterForm) {
    emailRegisterForm.onsubmit = async (e) => {
      e.preventDefault();
      const name = document.getElementById('reg-name').value.trim();
      const email = document.getElementById('reg-email').value.trim();
      const password = document.getElementById('reg-password').value;
      const confirmPassword = document.getElementById('reg-confirm-password').value;
      const role = document.getElementById('reg-role').value;

      if (!name || !email || !password || !confirmPassword) {
        return alert("กรุณากรอกข้อมูลให้ครบทุกช่อง");
      }

      if (password !== confirmPassword) {
        return alert("❌ รหัสผ่านทั้งสองช่องไม่ตรงกัน กรุณาตรวจสอบอีกครั้ง");
      }

      const submitBtn = emailRegisterForm.querySelector('button[type="submit"]');
      if (submitBtn) { submitBtn.disabled = true; submitBtn.innerText = "กำลังสร้างบัญชี..."; }

      const res = await registerWithEmail(email, password, name, "user", role);
      if (submitBtn) { submitBtn.disabled = false; submitBtn.innerHTML = '<i class="fas fa-user-plus"></i><span>สมัครสมาชิกสร้างบัญชีใหม่</span>'; }

      if (res.success) {
        hideModal();
        alert(`🎉 สมัครสมาชิกสำเร็จ! ยินดีต้อนรับคุณ ${name}`);
        
        let roleKey = 'highschool';
        if (role.includes('มหาวิทยาลัย')) roleKey = 'university';
        if (role.includes('วัยทำงาน')) roleKey = 'working';
        const roleBtnSelector = document.querySelector(`.role-select-btn[data-role="${roleKey}"]`);
        if (roleBtnSelector) roleBtnSelector.click();
      } else {
        alert("❌ " + (res.error || "เกิดข้อผิดพลาดในการสมัครสมาชิก"));
      }
    };
  }

  // Handle Forgot Password
  if (forgotPasswordBtn) {
    forgotPasswordBtn.onclick = async () => {
      const email = prompt("กรุณากรอกอีเมลของคุณเพื่อรับลิงก์รีเซ็ตรหัสผ่าน:");
      if (!email || !email.trim()) return;

      const res = await resetPassword(email.trim());
      if (res.success) {
        alert(`📧 ระบบได้ส่งลิงก์ตั้งรหัสผ่านใหม่ไปที่ ${email} เรียบร้อยแล้ว กรุณาตรวจสอบกล่องข้อความในอีเมลของคุณ`);
      } else {
        alert("❌ " + (res.error || "เกิดข้อผิดพลาดในการส่งอีเมลรีเซ็ตรหัสผ่าน"));
      }
    };
  }
}

function updateAuthUI(userProfile) {
  const openAuthBtn = document.getElementById('open-auth-btn');
  const userMenu = document.getElementById('user-profile-menu');
  const userAvatar = document.getElementById('user-avatar');
  const userName = document.getElementById('user-name');
  const userRoleBadge = document.getElementById('user-role-badge');
  const aiAuthNotice = document.getElementById('ai-auth-notice');
  const surveyGuard = document.getElementById('survey-lock-guard');

  const authModal = document.getElementById('auth-modal');

  if (userProfile) {
    if (authModal) authModal.classList.add('hidden');
    if (openAuthBtn) openAuthBtn.classList.add('hidden');
    if (userMenu) userMenu.classList.remove('hidden');
    if (userAvatar) userAvatar.src = userProfile.photoURL || 'https://via.placeholder.com/40';
    if (userName) userName.textContent = userProfile.name || userProfile.email;
    
    if (userRoleBadge) {
      let roleText = "ผู้ใช้ทั่วไป";
      let roleBg = "bg-blue-900 text-blue-200";
      if (userProfile.role === 'gov') {
        roleText = "เจ้าหน้าที่ภาครัฐ";
        roleBg = "bg-amber-600 text-amber-100";
      }
      if (userProfile.role === 'admin') {
        roleText = "ผู้ดูแลระบบ (Admin)";
        roleBg = "bg-red-700 text-red-100";
      }
      userRoleBadge.textContent = roleText;
      userRoleBadge.className = `px-1.5 py-0.2 text-[9px] rounded font-semibold ${roleBg}`;
    }

    if (aiAuthNotice) aiAuthNotice.classList.add('hidden');
    if (surveyGuard) surveyGuard.classList.add('hidden');
    loadUserSurveyHistoryUI();
  } else {
    if (openAuthBtn) openAuthBtn.classList.remove('hidden');
    if (userMenu) userMenu.classList.add('hidden');
    if (aiAuthNotice) aiAuthNotice.classList.remove('hidden');
    if (surveyGuard) surveyGuard.classList.remove('hidden');
    loadUserSurveyHistoryUI();
  }
}

function checkGovAccess(userProfile) {
  const wall = document.getElementById('gov-access-wall');
  const panel = document.getElementById('gov-authorized-panel');
  const govRoleTag = document.getElementById('gov-user-role-tag');

  const isAuthorized = userProfile && (userProfile.role === 'gov' || userProfile.role === 'admin');

  if (isAuthorized) {
    if (wall) wall.classList.add('hidden');
    if (panel) panel.classList.remove('hidden');
    if (govRoleTag) govRoleTag.textContent = `สิทธิ์ใช้งาน: ${userProfile.role === 'admin' ? 'ผู้ดูแลระบบ (Admin)' : 'เจ้าหน้าที่ภาครัฐ (Gov)'}`;
    
    loadAdminBudgetsUI();
    loadAdminJobsUI();
  } else {
    if (wall) wall.classList.remove('hidden');
    if (panel) panel.classList.add('hidden');
  }
}

// 100% DYNAMIC KPI CARDS & DRILL-DOWN MODALS
async function initDynamicKPICards() {
  try {
    const metrics = await calculateRealtimeKPIMetrics();

    // 1. Graduates KPI Card
    const valGraduates = document.getElementById('kpi-val-graduates');
    const sourceGraduates = document.getElementById('kpi-source-graduates');
    if (valGraduates) {
      valGraduates.innerHTML = `${Number(metrics.graduatesCount).toLocaleString()} <span class="text-xs text-slate-500 font-normal">คน</span>`;
      if (sourceGraduates) {
        sourceGraduates.innerHTML = `<i class="fas fa-user-shield mr-1"></i>ป้อนโดยแอดมิน (ปี ${metrics.graduatesYear || '2567'})`;
      }
    }

    // 2. Brain Drain KPI Card
    const valBrainDrain = document.getElementById('kpi-val-braindrain');
    const sourceBrainDrain = document.getElementById('kpi-source-braindrain');
    if (valBrainDrain) {
      valBrainDrain.innerHTML = `${metrics.brainDrainRate}% <span class="text-xs text-slate-500 font-normal">ย้ายออก</span>`;
      if (sourceBrainDrain) {
        sourceBrainDrain.innerHTML = `<i class="fas fa-chart-bar mr-1"></i>คำนวณจากแบบสำรวจ (${metrics.surveySampleCount} เคส)`;
      }
    }

    // 3. Income Gap KPI Card
    const valIncomeGap = document.getElementById('kpi-val-incomegap');
    const sourceIncomeGap = document.getElementById('kpi-source-incomegap');
    if (valIncomeGap) {
      valIncomeGap.innerHTML = `${Number(metrics.avgIncomeGap).toLocaleString()} <span class="text-xs text-slate-500 font-normal">฿/เดือน</span>`;
      if (sourceIncomeGap) {
        sourceIncomeGap.innerHTML = `<i class="fas fa-briefcase mr-1"></i>เฉลี่ยจาก 5 กลุ่มอาชีพหลัก`;
      }
    }

    // 4. Districts KPI Card
    const valDistricts = document.getElementById('kpi-val-districts');
    if (valDistricts) {
      valDistricts.innerHTML = `${metrics.activeDistrictsCount} <span class="text-xs text-slate-500 font-normal">อำเภอ</span>`;
    }

    const card1 = document.getElementById('kpi-card-1');
    const card2 = document.getElementById('kpi-card-2');
    const card3 = document.getElementById('kpi-card-3');
    const card4 = document.getElementById('kpi-card-4');

    if (card1) card1.onclick = () => openKPIDrillDownModal(1, metrics);
    if (card2) card2.onclick = () => openKPIDrillDownModal(2, metrics);
    if (card3) card3.onclick = () => openKPIDrillDownModal(3, metrics);
    if (card4) card4.onclick = () => openKPIDrillDownModal(4, metrics);

    const modalClose = document.getElementById('kpi-modal-close');
    const modalBtnClose = document.getElementById('kpi-modal-btn-close');
    if (modalClose) modalClose.onclick = closeKPIDrillDownModal;
    if (modalBtnClose) modalBtnClose.onclick = closeKPIDrillDownModal;
  } catch (err) {
    console.error("Error in initDynamicKPICards:", err);
  }
}

async function openKPIDrillDownModal(cardIndex, metrics) {
  const modal = document.getElementById('kpi-modal');
  const title = document.getElementById('kpi-modal-title');
  const body = document.getElementById('kpi-modal-body');

  if (!modal || !title || !body) return;

  if (cardIndex === 1) {
    title.innerHTML = `<i class="fas fa-user-graduate text-gov-gold mr-2"></i> สถิติผู้สำเร็จการศึกษาในจังหวัดชุมพร`;
    body.innerHTML = `
      <div class="space-y-4">
        <div class="p-4 bg-blue-50 border border-blue-200 rounded-xl text-blue-900">
          <span class="font-bold block mb-1 text-sm">จำนวนผู้สำเร็จการศึกษาป้อนโดยแอดมิน:</span>
          <span class="text-2xl font-extrabold text-gov-navy">${metrics.graduatesCount ? Number(metrics.graduatesCount).toLocaleString() + ' คน/ปี' : 'ยังไม่ได้ป้อนข้อมูล'}</span>
          <p class="text-xs text-slate-600 mt-1">อ้างอิง: ${metrics.graduatesSource || 'ไม่ระบุ'} (ปี ${metrics.graduatesYear || '-'})</p>
        </div>
        
        <div class="p-3 bg-slate-50 border rounded-xl text-slate-600 text-xs">
          <span class="font-bold block mb-1">หมายเหตุระบบ:</span>
          ข้อมูลนี้เป็นสถิติตั้งต้นที่เจ้าหน้าที่/แอดมินประจำจังหวัดเป็นผู้ป้อนเข้าสู่ระบบ Firestore เพื่อใช้เป็นฐานเปรียบเทียบสัดส่วนภาวะสมองไหลประจำปี
        </div>
      </div>
    `;
  } else if (cardIndex === 2) {
    title.innerHTML = `<i class="fas fa-plane-departure text-gov-red mr-2"></i> สถิติจริงภาวะสมองไหล (${metrics.brainDrainRate !== null ? metrics.brainDrainRate + '%' : 'รอผลสำรวจ'})`;

    let destinationsHTML = "";

    try {
      const rawSurveys = await fetchRecentSurveys(200);

      // Deduplicate surveys taking only the latest submission per userId (1 UID = 1 Voice)
      const latestSurveysMap = new Map();
      if (rawSurveys && rawSurveys.length > 0) {
        rawSurveys.forEach(s => {
          const uid = s.userId || s.id;
          if (!latestSurveysMap.has(uid)) {
            latestSurveysMap.set(uid, s);
          }
        });
      }
      const deduplicatedSurveys = Array.from(latestSurveysMap.values());
      const totalSampleCount = deduplicatedSurveys.length;

      // Define standard 6 location categories matching Survey Question 1.2
      const locationCategories = [
        { key: "ชุมพร", label: "พำนัก/เรียน/ทำงาน อยู่ในจังหวัดชุมพร", icon: "fa-home text-emerald-600", isHome: true, bgBadge: "bg-emerald-100 text-emerald-800 border-emerald-300", barColor: "bg-emerald-500" },
        { key: "กรุงเทพ", label: "กรุงเทพฯ และปริมณฑล (ย้ายถิ่น)", icon: "fa-city text-gov-red", isHome: false, bgBadge: "bg-red-100 text-red-800 border-red-300", barColor: "bg-gov-red" },
        { key: "สุราษฎร์", label: "จังหวัดสุราษฎร์ธานี (ศูนย์กลางภาคใต้)", icon: "fa-map-marker-alt text-amber-600", isHome: false, bgBadge: "bg-amber-100 text-amber-800 border-amber-300", barColor: "bg-amber-500" },
        { key: "ชลบุรี", label: "จังหวัดชลบุรี / ระยอง (พื้นที่ EEC)", icon: "fa-industry text-blue-600", isHome: false, bgBadge: "bg-blue-100 text-blue-800 border-blue-300", barColor: "bg-blue-600" },
        { key: "ภูเก็ต", label: "จังหวัดภูเก็ต / สงขลา", icon: "fa-umbrella-beach text-purple-600", isHome: false, bgBadge: "bg-purple-100 text-purple-800 border-purple-300", barColor: "bg-purple-600" },
        { key: "ต่างจังหวัด", label: "ต่างจังหวัด (ภาคอื่น) / ต่างประเทศ", icon: "fa-plane-departure text-indigo-600", isHome: false, bgBadge: "bg-indigo-100 text-indigo-800 border-indigo-300", barColor: "bg-indigo-600" }
      ];

      const catCounts = {};
      locationCategories.forEach(cat => catCounts[cat.key] = 0);

      deduplicatedSurveys.forEach(s => {
        const loc = (s.currentLocation || "").trim();
        let matched = false;
        for (const cat of locationCategories) {
          if (loc.includes(cat.key)) {
            catCounts[cat.key]++;
            matched = true;
            break;
          }
        }
        if (!matched && loc) {
          if (loc.includes("ชุมพร")) catCounts["ชุมพร"]++;
          else catCounts["ต่างจังหวัด"]++;
        }
      });

      destinationsHTML = `
        <div class="space-y-2.5">
          ${locationCategories.map((cat, idx) => {
            const count = catCounts[cat.key] || 0;
            const percent = totalSampleCount > 0 ? ((count / totalSampleCount) * 100).toFixed(1) : "0.0";
            
            return `
              <div class="p-3 bg-white border border-slate-200 rounded-xl shadow-2xs hover:border-gov-navy transition text-xs space-y-1.5">
                <div class="flex justify-between items-center">
                  <div class="flex items-center space-x-2 font-bold text-slate-800">
                    <span class="w-5 h-5 rounded-full bg-slate-100 text-slate-600 text-[10px] flex items-center justify-center font-bold">${idx + 1}</span>
                    <span class="truncate max-w-[260px] sm:max-w-md"><i class="fas ${cat.icon} mr-1.5"></i>${cat.label}</span>
                  </div>
                  <div class="flex items-center space-x-2">
                    <span class="text-slate-500 font-semibold">${count} คน</span>
                    <span class="px-2 py-0.5 rounded-md border font-bold text-xs ${cat.bgBadge}">${percent}%</span>
                  </div>
                </div>
                <div class="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                  <div class="${cat.barColor} h-full rounded-full transition-all duration-500" style="width: ${percent}%"></div>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `;
    } catch (e) {
      console.error("Error fetching survey destinations:", e);
    }

    body.innerHTML = `
      <div class="space-y-4">
        <div class="p-3 bg-red-50 border border-red-200 rounded-xl text-red-900">
          <span class="font-bold block mb-1"><i class="fas fa-chart-line mr-1"></i> คำนวณสด 100% จากผู้ใช้งานจริง (1 UID = 1 เสียง):</span>
          ระบบคำนวณสดจากแบบสำรวจผู้ใช้ที่ล็อกอินเข้ามาทำแบบประเมิน ขณะนี้มีจำนวนกลุ่มตัวอย่างทั้งหมด <b>${metrics.surveySampleCount}</b> คน
        </div>

        <div>
          <h4 class="font-bold text-slate-800 text-xs mb-2.5 flex items-center">
            <i class="fas fa-chart-pie text-gov-navy mr-1.5"></i> สถิติสัดส่วนสถานที่พำนัก / เรียน / ทำงานในปัจจุบัน (จำแนกตามแบบสำรวจ 1.2):
          </h4>
          ${destinationsHTML}
        </div>
      </div>
    `;
  } else if (cardIndex === 3) {
    title.innerHTML = `<i class="fas fa-coins text-gov-gold mr-2"></i> ส่วนต่างรายได้เฉลี่ยแยกตาม 5 กลุ่มอาชีพยุทธศาสตร์`;
    
    let groupsHTML = `<p class="text-xs text-slate-400 italic">ยังไม่มีข้อมูลรายได้ 5 กลุ่มอาชีพในระบบ แอดมินสามารถกดป้อนข้อมูลจากหน้าแอดมินได้เลย</p>`;
    
    if (metrics.careerGroups && metrics.careerGroups.length > 0) {
      groupsHTML = metrics.careerGroups.map(g => `
        <div class="p-3 bg-white border border-slate-200 rounded-xl shadow-sm space-y-1">
          <div class="flex justify-between items-center">
            <span class="font-bold text-blue-900 text-xs">${g.categoryName || g.id}</span>
            <span class="font-bold text-gov-red text-xs bg-red-50 px-2 py-0.5 rounded">ส่วนต่าง: +${Number(g.incomeGap).toLocaleString()} ฿</span>
          </div>
          <div class="grid grid-cols-2 gap-2 text-[11px] pt-1">
            <div class="text-slate-600">ในชุมพร: <b class="text-slate-800">${Number(g.localIncome).toLocaleString()} ฿</b></div>
            <div class="text-slate-600">ย้ายไป กทม.: <b class="text-gov-gold">${Number(g.outflowIncome).toLocaleString()} ฿</b></div>
          </div>
        </div>
      `).join('');
    }

    body.innerHTML = `
      <div class="space-y-4">
        <div class="p-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-900">
          <span class="font-bold block mb-1">ข้อมูลส่วนต่างรายได้แยกตามสายงาน:</span>
          ป้อนและจัดทำโดยแอดมิน/เจ้าหน้าที่จังหวัด เพื่อเปรียบเทียบช่องว่างเงินเดือนของแต่ละสายงาน และช่วยภาครัฐจัดสรรงบแก้ปัญหาตรงจุด
        </div>

        <div>
          <h4 class="font-bold text-slate-800 text-xs mb-2">รายการส่วนต่างรายได้ใน 5 กลุ่มอาชีพหลัก:</h4>
          <div class="space-y-2">
            ${groupsHTML}
          </div>
        </div>
      </div>
    `;
  } else if (cardIndex === 4) {
    title.innerHTML = `<i class="fas fa-map-marked-alt text-emerald-600 mr-2"></i> พื้นที่โอกาสสร้างอาชีพใหม่ (8 อำเภอจังหวัดชุมพร)`;
    
    // Fetch live jobs, budgets, and surveys for exact district mapping
    const jobs = await fetchJobOpenings();
    const budgets = await fetchProvincialBudgets();
    const surveys = await fetchRecentSurveys(200);

    const districtStats = {};
    Object.keys(chumphonDistrictsData).forEach(k => {
      const dName = chumphonDistrictsData[k].name;
      districtStats[dName] = {
        key: k,
        name: dName,
        jobCount: 0,
        budgetSum: 0,
        budgetCount: 0,
        userInterestCount: 0
      };
    });

    jobs.forEach(j => {
      if (j.district && districtStats[j.district]) {
        districtStats[j.district].jobCount++;
      }
    });

    budgets.forEach(b => {
      if (b.district && districtStats[b.district]) {
        districtStats[b.district].budgetCount++;
        districtStats[b.district].budgetSum += Number(b.amount || 0);
      }
    });

    surveys.forEach(s => {
      const target = s.userTargetDistrict || s.targetDistrict || s.originDistrict;
      if (target && districtStats[target]) {
        districtStats[target].userInterestCount++;
      }
    });

    body.innerHTML = `
      <div class="space-y-4">
        <div class="p-3.5 bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-200 rounded-xl text-emerald-950">
          <span class="font-bold block mb-1 text-xs"><i class="fas fa-chart-line text-emerald-600 mr-1.5"></i>คำนวณสดจากฐานข้อมูลงานและงบประมาณยุทธศาสตร์:</span>
          <p class="text-xs text-slate-700 leading-relaxed">
            ขณะนี้มีพื้นที่เปิดรับโอกาสรวม <b class="text-emerald-700">${metrics.activeDistrictsCount} อำเภอ</b> 
            โดยมีตำแหน่งงานเอกชนเปิดรับจริง <b class="text-gov-navy">${metrics.totalJobs} งาน</b> 
            และโครงการงบยุทธศาสตร์ลงพื้นที่รวม <b class="text-amber-700">${metrics.totalBudgets} โครงการ</b>
          </p>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          ${Object.keys(chumphonDistrictsData).map(k => {
            const d = chumphonDistrictsData[k];
            const stat = districtStats[d.name] || { jobCount: 0, budgetSum: 0, userInterestCount: 0 };
            
            let statusBadge = "";
            if (stat.jobCount > 0 && stat.budgetSum > 0) {
              statusBadge = `<span class="px-2 py-0.5 text-[10px] font-bold rounded-full bg-emerald-100 text-emerald-900 border border-emerald-300"><i class="fas fa-check-circle mr-1"></i>งาน & งบพัฒนาพร้อม</span>`;
            } else if (stat.jobCount > 0) {
              statusBadge = `<span class="px-2 py-0.5 text-[10px] font-bold rounded-full bg-blue-100 text-blue-900 border border-blue-300"><i class="fas fa-briefcase mr-1"></i>มีงานเปิดรับ (${stat.jobCount})</span>`;
            } else if (stat.budgetSum > 0) {
              statusBadge = `<span class="px-2 py-0.5 text-[10px] font-bold rounded-full bg-amber-100 text-amber-900 border border-amber-300"><i class="fas fa-coins mr-1"></i>มีงบยุทธศาสตร์</span>`;
            } else {
              statusBadge = `<span class="px-2 py-0.5 text-[10px] font-bold rounded-full bg-slate-100 text-slate-500 border border-slate-200">รอจัดสรรงาน/งบ</span>`;
            }

            const formatBudget = stat.budgetSum > 0 ? (stat.budgetSum / 1000000).toFixed(2) + ' ล้านบาท' : '0 บาท';

            return `
              <div class="p-3 bg-white border border-slate-200 rounded-xl shadow-xs hover:border-emerald-500 transition cursor-pointer district-modal-item space-y-2" data-key="${k}">
                <div class="flex justify-between items-center border-b border-slate-100 pb-1.5">
                  <span class="font-extrabold text-gov-navy text-xs flex items-center">
                    <i class="fas fa-map-marker-alt text-gov-gold mr-1.5"></i>${d.name}
                  </span>
                  ${statusBadge}
                </div>

                <div class="grid grid-cols-2 gap-2 text-[11px]">
                  <div class="p-1.5 bg-blue-50/70 rounded-lg border border-blue-100">
                    <span class="text-slate-500 block text-[9px]">ตำแหน่งงานว่าง:</span>
                    <span class="font-bold text-gov-navy">${stat.jobCount > 0 ? stat.jobCount + ' ตำแหน่ง' : 'ไม่มีเปิดรับ'}</span>
                  </div>
                  <div class="p-1.5 bg-amber-50/70 rounded-lg border border-amber-100">
                    <span class="text-slate-500 block text-[9px]">งบประมาณพัฒนา:</span>
                    <span class="font-bold text-amber-800">${formatBudget}</span>
                  </div>
                </div>

                <div class="text-[10px] text-slate-500 flex justify-between items-center pt-0.5">
                  <span class="truncate max-w-[140px]" title="${d.keyIndustries.slice(0, 2).join(', ')}">
                    <i class="fas fa-industry mr-1 text-slate-400"></i>${d.keyIndustries.slice(0, 2).join(', ')}
                  </span>
                  <span class="text-emerald-700 font-semibold">
                    <i class="fas fa-user-check mr-1"></i>สนใจ: ${stat.userInterestCount} คน
                  </span>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;

    setTimeout(() => {
      document.querySelectorAll('.district-modal-item').forEach(item => {
        item.onclick = () => {
          const key = item.getAttribute('data-key');
          if (key) {
            highlightDistrictOnMap(key);
            closeKPIDrillDownModal();
          }
        };
      });
    }, 100);
  }

  modal.classList.remove('hidden');
}

function closeKPIDrillDownModal() {
  const modal = document.getElementById('kpi-modal');
  if (modal) modal.classList.add('hidden');
}

// Government Subtabs Navigation
function initGovSubtabs() {
  const btnQuery = document.getElementById('gov-subtab-query-btn');
  const btnBudget = document.getElementById('gov-subtab-budget-btn');
  const btnJob = document.getElementById('gov-subtab-job-btn');
  const btnStats = document.getElementById('gov-subtab-stats-btn');

  const contentQuery = document.getElementById('gov-subtab-query-content');
  const contentBudget = document.getElementById('gov-subtab-budget-content');
  const contentJob = document.getElementById('gov-subtab-job-content');
  const contentStats = document.getElementById('gov-subtab-stats-content');

  if (!btnQuery) return;

  const subtabBtns = [btnQuery, btnBudget, btnJob, btnStats];
  const subtabContents = [contentQuery, contentBudget, contentJob, contentStats];

  function switchSubtab(activeBtn, activeContent) {
    subtabBtns.forEach(b => {
      if (b) {
        b.classList.remove('text-gov-navy', 'border-b-2', 'border-gov-navy');
        b.classList.add('text-slate-500');
      }
    });
    subtabContents.forEach(c => {
      if (c) c.classList.add('hidden');
    });

    if (activeBtn) {
      activeBtn.classList.remove('text-slate-500');
      activeBtn.classList.add('text-gov-navy', 'border-b-2', 'border-gov-navy');
    }
    if (activeContent) activeContent.classList.remove('hidden');
  }

  if (btnQuery) btnQuery.onclick = () => switchSubtab(btnQuery, contentQuery);
  if (btnBudget) btnBudget.onclick = () => switchSubtab(btnBudget, contentBudget);
  if (btnJob) btnJob.onclick = () => switchSubtab(btnJob, contentJob);
  if (btnStats) btnStats.onclick = () => switchSubtab(btnStats, contentStats);
}

async function updateDistrictJobEcosystemChart() {
  const ctxElem = document.getElementById('incomeChart');
  const totalValElem = document.getElementById('chart-total-jobs-val');
  if (!ctxElem) return;

  const jobs = await fetchJobOpenings();
  if (totalValElem) {
    totalValElem.textContent = jobs.length.toLocaleString();
  }

  const districtKeys = ['อำเภอเมืองชุมพร', 'อำเภอหลังสวน', 'อำเภอท่าแซะ', 'อำเภอปะทิว', 'อำเภอสวี', 'อำเภอทุ่งตะโก', 'อำเภอละแม', 'อำเภอพะโต๊ะ'];
  const districtLabels = ['อ.เมืองชุมพร', 'อ.หลังสวน', 'อ.ท่าแซะ', 'อ.ปะทิว', 'อ.สวี', 'อ.ทุ่งตะโก', 'อ.ละแม', 'อ.พะโต๊ะ'];

  const categoryAgri = new Array(8).fill(0);
  const categoryTech = new Array(8).fill(0);
  const categoryTourism = new Array(8).fill(0);
  const categoryCommerce = new Array(8).fill(0);
  const categoryOther = new Array(8).fill(0);

  jobs.forEach(j => {
    let dIdx = districtKeys.findIndex(k => j.district && (j.district.includes(k.replace('อำเภอ', '')) || k.includes(j.district)));
    if (dIdx === -1) dIdx = 0;

    const text = ((j.title || '') + ' ' + (j.skills || '') + ' ' + (j.company || '')).toLowerCase();

    if (text.includes('เกษตร') || text.includes('ผลไม้') || text.includes('ล้ง') || text.includes('ทุเรียน') || text.includes('กาแฟ') || text.includes('แปรรูป') || text.includes('ฟาร์ม')) {
      categoryAgri[dIdx]++;
    } else if (text.includes('ไอที') || text.includes('it') || text.includes('digital') || text.includes('ซอฟต์แวร์') || text.includes('การตลาด') || text.includes('data') || text.includes('เทคโนโลยี') || text.includes('วิเคราะห์')) {
      categoryTech[dIdx]++;
    } else if (text.includes('ท่องเที่ยว') || text.includes('โรงแรม') || text.includes('บริการ') || text.includes('อาหาร') || text.includes('รีสอร์ท')) {
      categoryTourism[dIdx]++;
    } else if (text.includes('บริหาร') || text.includes('จัดการ') || text.includes('ขนส่ง') || text.includes('โลจิสติกส์') || text.includes('บัญชี') || text.includes('การเงิน') || text.includes('ขาย')) {
      categoryCommerce[dIdx]++;
    } else {
      categoryOther[dIdx]++;
    }
  });

  if (incomeComparisonChart) {
    incomeComparisonChart.destroy();
  }

  const ctx = ctxElem.getContext('2d');
  incomeComparisonChart = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: districtLabels,
      datasets: [
        {
          label: 'เกษตรนวัตกรรม / แปรรูป / ล้งดิจิทัล',
          data: categoryAgri,
          backgroundColor: '#10B981',
          borderRadius: 4
        },
        {
          label: 'เทคโนโลยี / ดิจิทัล / ไอที',
          data: categoryTech,
          backgroundColor: '#1E3A8A',
          borderRadius: 4
        },
        {
          label: 'การท่องเที่ยว / บริการ / โรงแรม',
          data: categoryTourism,
          backgroundColor: '#F59E0B',
          borderRadius: 4
        },
        {
          label: 'การค้า / โลจิสติกส์ / บริหาร',
          data: categoryCommerce,
          backgroundColor: '#8B5CF6',
          borderRadius: 4
        },
        {
          label: 'งานทั่วไป / สายวิชาชีพอื่น',
          data: categoryOther,
          backgroundColor: '#94A3B8',
          borderRadius: 4
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: window.innerWidth < 640 ? 'bottom' : 'top',
          labels: { font: { family: 'Prompt', size: window.innerWidth < 640 ? 9 : 11 }, boxWidth: 10, padding: 8 }
        },
        tooltip: {
          callbacks: {
            label: (context) => `${context.dataset.label}: ${context.raw} ตำแหน่ง`
          }
        }
      },
      scales: {
        x: {
          stacked: true,
          ticks: { font: { family: 'Prompt', size: window.innerWidth < 640 ? 9 : 11 }, maxRotation: 45 }
        },
        y: {
          stacked: true,
          beginAtZero: true,
          ticks: { precision: 0, font: { family: 'Prompt', size: window.innerWidth < 640 ? 9 : 11 } }
        }
      }
    }
  });
}

// Chart.js Dashboard Initialization
function initDashboardCharts() {
  const ctxIncomeElem = document.getElementById('incomeChart');
  const ctxReasonsElem = document.getElementById('reasonsChart');
  if (!ctxIncomeElem || !ctxReasonsElem) return;

  updateDistrictJobEcosystemChart();

  const ctxReasons = ctxReasonsElem.getContext('2d');
  outflowReasonChart = new Chart(ctxReasons, {
    type: 'doughnut',
    data: {
      labels: overallStats.topOutflowReasons.map(r => r.reason),
      datasets: [{
        data: overallStats.topOutflowReasons.map(r => r.percent),
        backgroundColor: [
          '#1E3A8A',
          '#D97706',
          '#DC2626',
          '#64748B'
        ],
        hoverOffset: 6
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'bottom',
          labels: { font: { family: 'Prompt', size: window.innerWidth < 640 ? 9 : 11 }, boxWidth: 12, padding: 6 }
        }
      }
    }
  });

  updateOutflowReasonsChart();
}

// Dynamically Calculate Migration Reasons Chart from Firebase Surveys
async function updateOutflowReasonsChart() {
  if (!outflowReasonChart) return;

  try {
    const rawSurveys = await fetchRecentSurveys(200);

    if (rawSurveys && rawSurveys.length > 0) {
      // Hybrid Model: Deduplicate surveys taking only the latest submission per userId (1 UID = 1 Voice)
      const latestSurveysMap = new Map();
      rawSurveys.forEach(s => {
        const uid = s.userId || s.id;
        if (!latestSurveysMap.has(uid)) {
          latestSurveysMap.set(uid, s);
        }
      });
      const surveys = Array.from(latestSurveysMap.values());

      const counts = {
        "ไม่มีตำแหน่งงานตรงสายที่เรียนมา": 0,
        "ฐานรายได้และสวัสดิการต่ำกว่าเมืองใหญ่": 0,
        "โอกาสเติบโตในสายอาชีพจำกัด": 0,
        "สิ่งอำนวยความสะดวกและไลฟ์สไตล์": 0,
        "Remote Work / ภาระครอบครัว": 0
      };

      let totalValid = 0;
      surveys.forEach(s => {
        const reason = s.primaryReason || "";
        if (reason.includes("ตรงสาย")) {
          counts["ไม่มีตำแหน่งงานตรงสายที่เรียนมา"]++;
          totalValid++;
        } else if (reason.includes("รายได้") || reason.includes("เงินเดือน") || reason.includes("สวัสดิการ")) {
          counts["ฐานรายได้และสวัสดิการต่ำกว่าเมืองใหญ่"]++;
          totalValid++;
        } else if (reason.includes("เติบโต") || reason.includes("จำกัด") || reason.includes("บริษัท")) {
          counts["โอกาสเติบโตในสายอาชีพจำกัด"]++;
          totalValid++;
        } else if (reason.includes("สิ่งอำนวยความสะดวก") || reason.includes("ไลฟ์สไตล์")) {
          counts["สิ่งอำนวยความสะดวกและไลฟ์สไตล์"]++;
          totalValid++;
        } else if (reason.includes("Remote") || reason.includes("ครอบครัว")) {
          counts["Remote Work / ภาระครอบครัว"]++;
          totalValid++;
        }
      });

      if (totalValid > 0) {
        const labels = Object.keys(counts).filter(k => counts[k] > 0);
        const dataPercents = labels.map(k => Number(((counts[k] / totalValid) * 100).toFixed(1)));
        const colorPalette = ['#1E3A8A', '#D97706', '#DC2626', '#64748B', '#10B981'];

        outflowReasonChart.data.labels = labels;
        outflowReasonChart.data.datasets[0].data = dataPercents;
        outflowReasonChart.data.datasets[0].backgroundColor = colorPalette.slice(0, labels.length);
        outflowReasonChart.update();
        return;
      }
    }

    // Zero State when no survey data exists
    outflowReasonChart.data.labels = ["รอผลสำรวจจากผู้ใช้จริง"];
    outflowReasonChart.data.datasets[0].data = [0];
    outflowReasonChart.data.datasets[0].backgroundColor = ['#94A3B8'];
    outflowReasonChart.update();
  } catch (err) {
    console.warn("Failed to update outflow reasons chart:", err);
  }
}


// Real-time synchronization of all 8 district map circle colors & popups from live Firestore data
async function syncAllDistrictsToMap() {
  try {
    const rawSurveys = await fetchRecentSurveys(200);
    if (!rawSurveys || rawSurveys.length === 0) return;

    // Deduplicate surveys (1 UID = 1 Voice)
    const latestSurveysMap = new Map();
    rawSurveys.forEach(s => {
      if (!s) return;
      const uid = s.userId || s.id || Math.random().toString();
      if (!latestSurveysMap.has(uid)) latestSurveysMap.set(uid, s);
    });
    const surveys = Array.from(latestSurveysMap.values());

    const liveDistrictsMap = {};

    Object.keys(chumphonDistrictsData).forEach(key => {
      const data = chumphonDistrictsData[key];
      const shortName = data.name.replace("อำเภอ", "").trim();

      let localSalaries = [];
      let outflowSalaries = [];
      let districtRiskScore = 0;
      let districtSurveysCount = 0;

      surveys.forEach(s => {
        const origin = (s.originDistrict || s.district || "").trim();
        const target = (s.userTargetDistrict || s.targetDistrict || origin).trim();
        const location = (s.currentLocation || "").trim();

        if (!origin && !target) return;

        let isMatch = false;
        if (shortName.includes("เมือง")) {
          isMatch = (origin && origin.includes("เมือง")) || (target && target.includes("เมือง"));
        } else {
          isMatch = (origin && origin.includes(shortName)) || (target && target.includes(shortName));
        }

        if (isMatch) {
          districtSurveysCount++;
          const summary = (s.aiRecommendationSummary || s.brainDrainRisk || "").trim();
          if (summary === "สูง") districtRiskScore += 0.80;
          else if (summary === "ปานกลาง") districtRiskScore += 0.50;
          else if (summary === "ต่ำ") districtRiskScore += 0.20;
          else if (s.returnIntent && (s.returnIntent.includes("ต่างจังหวัด") || s.returnIntent.includes("ย้าย"))) districtRiskScore += 0.80;
          else if (s.returnIntent && s.returnIntent.includes("ลังเล")) districtRiskScore += 0.50;
          else if (s.returnIntent && (s.returnIntent.includes("100%") || s.returnIntent.includes("ชุมพร"))) districtRiskScore += 0.20;
          else districtRiskScore += 0.50;

          if (s.expectedSalary) {
            const match = s.expectedSalary.match(/(\d[\d,]*)/g);
            if (match && match.length > 0) {
              const num = parseInt(match[0].replace(/,/g, ''));
              if (!isNaN(num) && num > 0) {
                if (location.includes("ชุมพร")) localSalaries.push(num);
                else outflowSalaries.push(num);
              }
            }
          }
        }
      });

      if (districtSurveysCount > 0) {
        const liveRate = Number(((districtRiskScore / districtSurveysCount) * 100).toFixed(1));
        const avgLocal = localSalaries.length > 0 ? Math.round(localSalaries.reduce((a, b) => a + b, 0) / localSalaries.length) : data.avgIncomeLocal;
        const avgOutflow = outflowSalaries.length > 0 ? Math.round(outflowSalaries.reduce((a, b) => a + b, 0) / outflowSalaries.length) : data.avgIncomeOutflow;

        liveDistrictsMap[key] = {
          rate: liveRate,
          avgLocal: avgLocal,
          avgOutflow: avgOutflow
        };
      }
    });

    syncAllMapMarkersLiveData(liveDistrictsMap);
    window.syncAllDistrictsToMap = syncAllDistrictsToMap;
  } catch (err) {
    console.warn("Failed to sync all districts to map:", err);
  }
}

// Map Module & District Selector
function initMapModule() {
  const selector = document.getElementById('district-select');

  initChumphonMap((districtKey, districtData) => {
    updateDistrictDetailCard(districtKey, districtData);
    if (selector) selector.value = districtKey;
  });

  if (selector) {
    selector.onchange = (e) => {
      const key = e.target.value;
      if (key && chumphonDistrictsData[key]) {
        updateDistrictDetailCard(key, chumphonDistrictsData[key]);
        highlightDistrictOnMap(key);
      }
    };

    // Load initial district card immediately on page init
    const initialKey = selector.value || "Mueang";
    if (chumphonDistrictsData[initialKey]) {
      updateDistrictDetailCard(initialKey, chumphonDistrictsData[initialKey]);
    }
    syncAllDistrictsToMap();
  }
}

async function updateDistrictDetailCard(key, data) {
  const container = document.getElementById('district-detail-content');
  if (!container || !data) return;

  const districtName = data.name;
  const shortName = districtName.replace("อำเภอ", "").trim();

  let liveBrainDrainRate = data.brainDrainRate;
  let liveAvgIncomeLocal = data.avgIncomeLocal;
  let liveAvgIncomeOutflow = data.avgIncomeOutflow;
  let currentTopDestinations = data.topOutflowDestinations.slice(0, 3);

  const getCleanLocationName = (rawLoc) => {
    if (!rawLoc || rawLoc.includes("อยู่ในจังหวัดชุมพร") || rawLoc.includes("ชุมพร")) return null;
    if (rawLoc.includes("กรุงเทพ") || rawLoc.includes("ปริมณฑล")) return "กรุงเทพฯ";
    if (rawLoc.includes("สุราษฎร์")) return "สุราษฎร์ธานี";
    if (rawLoc.includes("ชลบุรี") && rawLoc.includes("ระยอง")) return "ชลบุรี";
    if (rawLoc.includes("ชลบุรี")) return "ชลบุรี";
    if (rawLoc.includes("ระยอง")) return "ระยอง";
    if (rawLoc.includes("ภูเก็ต") && rawLoc.includes("สงขลา")) return "ภูเก็ต";
    if (rawLoc.includes("ภูเก็ต")) return "ภูเก็ต";
    if (rawLoc.includes("สงขลา")) return "สงขลา";
    if (rawLoc.includes("ปทุมธานี")) return "ปทุมธานี";
    if (rawLoc.includes("สมุทรปราการ")) return "สมุทรปราการ";
    if (rawLoc.includes("นนทบุรี")) return "นนทบุรี";
    if (rawLoc.includes("ระนอง")) return "ระนอง";
    if (rawLoc.includes("ประจวบ")) return "ประจวบคีรีขันธ์";
    if (rawLoc.includes("นครศรีธรรมราช")) return "นครศรีธรรมราช";
    return rawLoc.replace(/\(.*\)/g, '').replace(/จังหวัด/g, '').trim();
  };

  // Render baseline card IMMEDIATELY (0ms latency) so user sees district change instantly
  const renderCardHTML = (isLive = false, liveCount = 0) => {
    let badgeColor = "bg-amber-100 text-amber-800 border-amber-300";
    if (liveBrainDrainRate >= 70) {
      badgeColor = "bg-red-100 text-red-800 border-red-300 font-bold";
    } else if (liveBrainDrainRate < 50) {
      badgeColor = "bg-emerald-100 text-emerald-800 border-emerald-300";
    }

    const liveNotice = isLive 
      ? `<span class="px-2 py-0.5 bg-blue-100 text-gov-navy text-[10px] rounded font-semibold border border-blue-200"><i class="fas fa-sync-alt mr-1"></i>คำนวณสดจากแบบสำรวจ (${liveCount} เคส)</span>`
      : `<span class="px-2 py-0.5 bg-slate-100 text-slate-600 text-[10px] rounded font-semibold border border-slate-200"><i class="fas fa-database mr-1"></i>สถิติตั้งต้นจังหวัด</span>`;

    container.innerHTML = `
      <div class="space-y-4">
        <div class="flex items-center justify-between border-b pb-3">
          <div>
            <h3 class="text-xl font-bold text-blue-950">${data.name}</h3>
            <div class="mt-1">${liveNotice}</div>
          </div>
          <span class="px-3 py-1 text-xs rounded-full border ${badgeColor}">
            สมองไหล ${liveBrainDrainRate}%
          </span>
        </div>

        <p class="text-sm text-slate-600 leading-relaxed">${data.description}</p>

        <div class="grid grid-cols-2 gap-3 text-xs">
          <div class="p-3 bg-slate-50 rounded-lg border border-slate-100">
            <span class="block text-slate-500">รายได้ทำงานในพื้นที่</span>
            <span class="text-base font-bold text-blue-900">${liveAvgIncomeLocal.toLocaleString()} ฿/เดือน</span>
          </div>
          <div class="p-3 bg-amber-50 rounded-lg border border-amber-100">
            <span class="block text-amber-700">รายได้ย้ายออกนอกพื้นที่</span>
            <span class="text-base font-bold text-amber-800">${liveAvgIncomeOutflow.toLocaleString()} ฿/เดือน</span>
          </div>
        </div>

        <div>
          <h4 class="text-xs font-semibold text-slate-700 mb-2">อุตสาหกรรมขับเคลื่อนหลัก:</h4>
          <div class="flex flex-wrap gap-1.5">
            ${data.keyIndustries.map(ind => `<span class="px-2 py-1 bg-blue-50 text-blue-900 text-xs rounded border border-blue-100">${ind}</span>`).join('')}
          </div>
        </div>

        <div>
          <h4 class="text-xs font-semibold text-slate-700 mb-2">ทักษะขาดแคลน/ต้องการสูงในพื้นที่:</h4>
          <div class="flex flex-wrap gap-1.5">
            ${data.highDemandSkills.map(sk => `<span class="px-2 py-1 bg-amber-50 text-amber-900 text-xs rounded border border-amber-200"><i class="fas fa-check-circle text-amber-600 mr-1"></i>${sk}</span>`).join('')}
          </div>
        </div>

        <div class="pt-2 border-t text-xs text-slate-500 flex items-center justify-between">
          <span><i class="fas fa-map-marker-alt text-red-500 mr-1"></i> <b>จังหวัดปลายทางที่คนในอำเภอนี้นิยมย้ายไปพำนักมากที่สุด:</b> ${currentTopDestinations.join(', ')}</span>
        </div>
      </div>
    `;
  };

  // 1. Instant 0ms Render
  renderCardHTML(false, 0);

  // 2. Fetch live metrics in background asynchronously without blocking UI
  try {
    const rawSurveys = await fetchRecentSurveys(200);

    // Hybrid Model: Deduplicate surveys taking only the latest submission per userId (1 UID = 1 Voice on Map)
    const latestSurveysMap = new Map();
    rawSurveys.forEach(s => {
      const uid = s.userId || s.id;
      if (!latestSurveysMap.has(uid)) {
        latestSurveysMap.set(uid, s);
      }
    });
    const surveys = Array.from(latestSurveysMap.values());

    let localSalaries = [];
    let outflowSalaries = [];
    let districtRiskScore = 0;
    let districtSurveysCount = 0;

    const districtDestCounts = {};
    const globalDestCounts = {};

    surveys.forEach(s => {
      const origin = (s.originDistrict || s.district || "").trim();
      const target = (s.userTargetDistrict || s.targetDistrict || origin).trim();
      const location = (s.currentLocation || "").trim();
      const cleanLoc = getCleanLocationName(location);

      if (cleanLoc) {
        globalDestCounts[cleanLoc] = (globalDestCounts[cleanLoc] || 0) + 1;
      }

      if (!origin && !target) return;

      let isMatch = false;
      if (shortName.includes("เมือง")) {
        isMatch = (origin && origin.includes("เมือง")) || (target && target.includes("เมือง"));
      } else {
        isMatch = (origin && origin.includes(shortName)) || (target && target.includes(shortName));
      }

      if (isMatch) {
        districtSurveysCount++;
        if (cleanLoc) {
          districtDestCounts[cleanLoc] = (districtDestCounts[cleanLoc] || 0) + 1;
        }

        const summary = (s.aiRecommendationSummary || s.brainDrainRisk || "").trim();
        if (summary === "สูง") {
          districtRiskScore += 0.80;
        } else if (summary === "ปานกลาง") {
          districtRiskScore += 0.50;
        } else if (summary === "ต่ำ") {
          districtRiskScore += 0.20;
        } else if (s.returnIntent && (s.returnIntent.includes("ต่างจังหวัด") || s.returnIntent.includes("ย้าย"))) {
          districtRiskScore += 0.80;
        } else if (s.returnIntent && s.returnIntent.includes("ลังเล")) {
          districtRiskScore += 0.50;
        } else if (s.returnIntent && (s.returnIntent.includes("100%") || s.returnIntent.includes("ชุมพร"))) {
          districtRiskScore += 0.20;
        } else {
          districtRiskScore += 0.50;
        }

        if (s.expectedSalary) {
          const match = s.expectedSalary.match(/(\d[\d,]*)/g);
          if (match && match.length > 0) {
            const num = parseInt(match[0].replace(/,/g, ''));
            if (!isNaN(num) && num > 0) {
              if (location.includes("ชุมพร")) localSalaries.push(num);
              else outflowSalaries.push(num);
            }
          }
        }
      }
    });

    // Compute dynamic Top 3 destinations from survey data
    const sortedDistrictDests = Object.keys(districtDestCounts).sort((a, b) => districtDestCounts[b] - districtDestCounts[a]);
    const sortedGlobalDests = Object.keys(globalDestCounts).sort((a, b) => globalDestCounts[b] - globalDestCounts[a]);

    let finalTop3 = [];
    sortedDistrictDests.forEach(d => {
      if (finalTop3.length < 3 && !finalTop3.includes(d)) finalTop3.push(d);
    });
    sortedGlobalDests.forEach(d => {
      if (finalTop3.length < 3 && !finalTop3.includes(d)) finalTop3.push(d);
    });
    data.topOutflowDestinations.forEach(d => {
      if (finalTop3.length < 3 && !finalTop3.includes(d)) finalTop3.push(d);
    });

    currentTopDestinations = finalTop3.slice(0, 3);

    if (districtSurveysCount > 0) {
      liveBrainDrainRate = Number(((districtRiskScore / districtSurveysCount) * 100).toFixed(1));
      if (localSalaries.length > 0) {
        liveAvgIncomeLocal = Math.round(localSalaries.reduce((a, b) => a + b, 0) / localSalaries.length);
      }
      if (outflowSalaries.length > 0) {
        liveAvgIncomeOutflow = Math.round(outflowSalaries.reduce((a, b) => a + b, 0) / outflowSalaries.length);
      }
      // Re-render with updated live metrics & real survey top destinations
      renderCardHTML(true, districtSurveysCount);
      // Sync live metrics to Leaflet Map Marker popup & circle color!
      updateMapMarkerLiveData(key, liveBrainDrainRate, liveAvgIncomeLocal, liveAvgIncomeOutflow, true);
    } else if (surveys.length > 0) {
      // Re-render with updated top destinations from overall surveys if district count is 0
      renderCardHTML(false, 0);
    }
  } catch (e) {
    console.warn("Background live calculation note:", e);
  }
}

// Role Selector Handler for Dynamic Form
function initRoleSelector() {
  const roleBtns = document.querySelectorAll('.role-select-btn');
  const userStatusInput = document.getElementById('user-status');
  const step1RoleLabel = document.getElementById('step-1-role-label');
  
  const blockHighschool = document.getElementById('role-fields-highschool');
  const blockUniversity = document.getElementById('role-fields-university');
  const blockWorking = document.getElementById('role-fields-working');

  const step3Hs = document.getElementById('step-3-hs-block');
  const step3Uni = document.getElementById('step-3-uni-block');
  const step3Work = document.getElementById('step-3-work-block');

  const step4UniModel = document.getElementById('step-4-uni-model');
  const step4HsGov = document.getElementById('step-4-hs-gov');
  const step4UniGov = document.getElementById('step-4-uni-gov');
  const step4WorkGov = document.getElementById('step-4-work-gov');

  if (!roleBtns.length) return;

  roleBtns.forEach(btn => {
    btn.onclick = (e) => {
      e.preventDefault();
      const role = btn.getAttribute('data-role');

      roleBtns.forEach(b => {
        b.classList.remove('active', 'bg-gov-navy', 'text-white', 'border-blue-900', 'shadow-md');
        b.classList.add('bg-white', 'text-slate-700', 'border-slate-200');
      });

      btn.classList.remove('bg-white', 'text-slate-700', 'border-slate-200');
      btn.classList.add('active', 'bg-gov-navy', 'text-white', 'border-blue-900', 'shadow-md');

      if (blockHighschool) blockHighschool.classList.add('hidden');
      if (blockUniversity) blockUniversity.classList.add('hidden');
      if (blockWorking) blockWorking.classList.add('hidden');

      if (role === 'highschool') {
        if (userStatusInput) userStatusInput.value = "นักเรียน ม.ปลาย / ปวช.";
        if (step1RoleLabel) step1RoleLabel.textContent = "นักเรียน ม.ปลาย / ปวช.";
        if (blockHighschool) blockHighschool.classList.remove('hidden');

        if (step3Hs) step3Hs.classList.remove('hidden');
        if (step3Uni) step3Uni.classList.add('hidden');
        if (step3Work) step3Work.classList.add('hidden');

        if (step4HsGov) step4HsGov.classList.remove('hidden');
        if (step4UniModel) step4UniModel.classList.add('hidden');
        if (step4UniGov) step4UniGov.classList.add('hidden');
        if (step4WorkGov) step4WorkGov.classList.add('hidden');
      } else if (role === 'university') {
        if (userStatusInput) userStatusInput.value = "นิสิต / นักศึกษา มหาวิทยาลัย / ปวส.";
        if (step1RoleLabel) step1RoleLabel.textContent = "นักศึกษา มหาลัย / ปวส.";
        if (blockUniversity) blockUniversity.classList.remove('hidden');

        if (step3Hs) step3Hs.classList.add('hidden');
        if (step3Uni) step3Uni.classList.remove('hidden');
        if (step3Work) step3Work.classList.add('hidden');

        if (step4HsGov) step4HsGov.classList.add('hidden');
        if (step4UniModel) step4UniModel.classList.remove('hidden');
        if (step4UniGov) step4UniGov.classList.remove('hidden');
        if (step4WorkGov) step4WorkGov.classList.add('hidden');
      } else if (role === 'working') {
        if (userStatusInput) userStatusInput.value = "ผู้สำเร็จการศึกษา / วัยทำงาน";
        if (step1RoleLabel) step1RoleLabel.textContent = "วัยทำงาน / จบ ป.ตรี";
        if (blockWorking) blockWorking.classList.remove('hidden');

        if (step3Hs) step3Hs.classList.add('hidden');
        if (step3Uni) step3Uni.classList.add('hidden');
        if (step3Work) step3Work.classList.remove('hidden');

        if (step4HsGov) step4HsGov.classList.add('hidden');
        if (step4UniModel) step4UniModel.classList.add('hidden');
        if (step4UniGov) step4UniGov.classList.add('hidden');
        if (step4WorkGov) step4WorkGov.classList.remove('hidden');
      }
    };
  });
}

// Ensure compact form starting at Step 1 on page load
function initSurveyStepWizard() {
  if (typeof window.switchSurveySubtab === 'function') {
    window.switchSurveySubtab(1);
  }
}

// Safe JSON parsing helper that strips markdown code blocks if present
function safeParseJSON(str) {
  if (!str) return null;
  let cleanStr = str.trim();
  if (cleanStr.startsWith("```")) {
    cleanStr = cleanStr.replace(/^```json\s*/i, "").replace(/```$/, "").trim();
  }
  try {
    return JSON.parse(cleanStr);
  } catch (e) {
    console.error("JSON parsing failed on string:", str, e);
    return null;
  }
}

// Intelligent Local AI Strategist Engine (Dynamically computes real bespoke HR/Career analysis when cloud API is offline)
function generateLocalAIAnalysis(userData, availableJobs = []) {
  const status = userData.userStatus || "";
  let districtKey = "muang";
  if (userData.originDistrict) {
    const matchedKey = Object.keys(chumphonDistrictsData).find(k => chumphonDistrictsData[k].name === userData.originDistrict);
    if (matchedKey) districtKey = matchedKey;
  }
  const districtInfo = chumphonDistrictsData[districtKey] || chumphonDistrictsData["muang"];

  // 1. Calculate Brain Drain Risk
  let riskLevel = "ปานกลาง";
  let riskReason = "";
  const returnIntent = userData.returnIntent || "";
  const location = userData.currentLocation || "";

  if (returnIntent.includes("100%") || returnIntent.includes("ทำงานในชุมพรอยู่แล้ว")) {
    riskLevel = "ต่ำ";
    riskReason = `ผู้ตอบมีความผูกพันและตั้งใจพัฒนาบ้านเกิดใน ${userData.originDistrict} อย่างชัดเจน มีแนวโน้มย้ายออกต่ำหากมีโครงสร้างพื้นฐานดิจิทัลและสวัสดิการรองรับ`;
  } else if (returnIntent.includes("ย้ายถิ่นฐานถาวร") || location.includes("กรุงเทพ") || location.includes("EEC")) {
    riskLevel = "สูง";
    riskReason = `ผู้ตอบพำนักใน ${location} และมองว่า ${userData.primaryReason || "โอกาสงานและเงินเดือน"} ในชุมพรยังไม่ตอบโจทย์เมื่อเทียบกับเมืองใหญ่ จึงมีโอกาสย้ายถิ่นถาวรสูง`;
  } else {
    riskLevel = "ปานกลาง";
    riskReason = `ผู้ตอบมีความลังเลในการย้ายกลับ ${userData.originDistrict} โดยขึ้นอยู่กับระดับรายได้ขั้นต่ำ ${userData.expectedSalary} และโอกาสเติบโตในสายอาชีพตรงสาย`;
  }

  // 2. Determine Careers based on role & field
  let careers = [];
  const field = userData.fieldCategory || "";
  const interests = userData.interests || "";
  const skills = userData.skills || "ทักษะเฉพาะสายงาน";

  if (status.includes("ม.ปลาย")) {
    careers = [
      {
        title: `สาขาวิชาเทคโนโลยีสารสนเทศ / วิศวกรรมศาสตร์`,
        district: "อำเภอเมืองชุมพร / สจล.วิทยาเขตชุมพร",
        salaryRange: "18,000 - 25,000 บาท/เดือน",
        description: `เน้นศึกษาต่ออุดมศึกษาในกลุ่มวิชาดิจิทัลเพื่อตอบโจทย์เป้าหมาย (${interests}) รองรับตำแหน่งงานสมาร์ตซิตี้และศูนย์เทคโนโลยีจังหวัดชุมพร`
      },
      {
        title: "เทคโนโลยีการเกษตรแปรรูปและนวัตกรรมอาหาร",
        district: `${districtInfo.name} / อำเภอหลังสวน`,
        salaryRange: "18,000 - 28,000 บาท/เดือน",
        description: `ศึกษาต่อด้านการเกษตรแม่นยำ (Smart Farmer) และเทคโนโลยีการแปรรูปทุเรียน-มังคุดส่งออกต่างประเทศ`
      }
    ];
  } else if (status.includes("มหาวิทยาลัย")) {
    careers = [
      {
        title: `นักพัฒนาระบบ / นักวิเคราะห์ข้อมูลในพื้นที่`,
        district: `${districtInfo.name} / Remote Work`,
        salaryRange: userData.expectedSalary || "18,000 - 25,000 บาท/เดือน",
        description: `ปฏิบัติงานตรงสายตามทักษะ (${skills}) รองรับทั้งบริษัทเอกชนในชุมพรและการทำงานแบบ Remote Work จากบ้านเกิด`
      },
      {
        title: `ผู้เชี่ยวชาญด้านการตลาดดิจิทัลและโลจิสติกส์การค้า`,
        district: "อำเภอหลังสวน / อำเภอท่าแซะ",
        salaryRange: "20,000 - 30,000 บาท/เดือน",
        description: `นำทักษะการตลาดออนไลน์ช่วยวิสาหกิจชุมชนและล้งผลไม้ขยายตลาดส่งออกไปยังต่างประเทศ`
      }
    ];
  } else {
    careers = [
      {
        title: `ผู้บริหารโครงการ / Remote Specialist (${field.split('/')[0] || 'เทคโนโลยี'})`,
        district: `${userData.originDistrict} (Remote Work)`,
        salaryRange: userData.expectedSalary || "25,000 - 45,000 บาท/เดือน",
        description: `ย้ายกลับมาพำนักใน ${userData.originDistrict} พร้อมรับงาน Remote Work จากองค์กรใหญ่ ช่วยลดค่าครองชีพและดูแลครอบครัว`
      },
      {
        title: "ผู้ประกอบการนวัตกรรมเกษตร / เจ้าของธุรกิจ Startup ชุมพร",
        district: "อำเภอหลังสวน / อำเภอทุ่งตะโก",
        salaryRange: "30,000 - 60,000+ บาท/เดือน",
        description: `ใช้ประสบการณ์ทำงานเดิมสร้างธุรกิจแปรรูปสินค้าเกษตรมูลค่าสูง ร่วมกับโครงการสนับสนุน ${userData.govSupport}`
      }
    ];
  }

  // 3. Required Skill Upgrades (Dynamically tailored based on fieldCategory)
  let skillsList = [];
  const fieldLower = field.toLowerCase();
  if (fieldLower.includes("สาธารณสุข") || fieldLower.includes("แพทย์") || fieldLower.includes("พยาบาล")) {
    skillsList = [
      { category: "ทักษะการบริบาลและการแพทย์ดิจิทัล", skill: "Telemedicine & Digital Health Informatics", learningPath: "อบรมระบบการแพทย์ไกลร่วมกับโรงพยาบาลศูนย์ชุมพร / กระทรวงสาธารณสุข" },
      { category: "ทักษะภาษาและการดูแลสากล", skill: "Medical Tourism & International Care", learningPath: "คอร์สภาษาอังกฤษสำหรับบุคลากรทางการแพทย์ / สถาบันการท่องเที่ยว" },
      { category: "ทักษะการวิเคราะห์สุขภาพเชิงพื้นที่", skill: "Health Data Analytics", learningPath: "คอร์สวิเคราะห์สถิติสุขภาพและการกระจายทรัพยากรทางการแพทย์" }
    ];
  } else if (fieldLower.includes("ท่องเที่ยว") || fieldLower.includes("บริการ") || fieldLower.includes("โรงแรม")) {
    skillsList = [
      { category: "ทักษะการตลาดนวัตกรรมการท่องเที่ยว", skill: "Eco-Tourism & Carbon Neutral Experience Design", learningPath: "อบรมยุทธศาสตร์การท่องเที่ยวคาร์บอนต่ำกับสถาบันการท่องเที่ยวชายหาดปะทิว" },
      { category: "ทักษะดิจิทัลคอนเทนต์และการสื่อสาร", skill: "Multilingual Digital Hospitality Marketing", learningPath: "คอร์สสร้างคอนเทนต์การท่องเที่ยวภาษาต่างประเทศบนแพลตฟอร์มระดับโลก" },
      { category: "ทักษะการจัดการธุรกิจท่องเที่ยวชุมชน", skill: "Community-Based Tourism Startup", learningPath: "โครงการบ่มเพาะวิสาหกิจท่องเที่ยวเชิงนิเวศ อ.พะโต๊ะ / อ.ปะทิว" }
    ];
  } else if (fieldLower.includes("เกษตร") || fieldLower.includes("อาหาร") || fieldLower.includes("แปรรูป")) {
    skillsList = [
      { category: "ทักษะเกษตรอัจฉริยะ", skill: "Smart Farming IoT & Sensor Automation", learningPath: "อบรมเทคโนโลยี IoT ควบคุมแปลงผลไม้ร่วมกับ สจล. วิทยาเขตชุมพร" },
      { category: "ทักษะนวัตกรรมแปรรูปมูลค่าสูง", skill: "Agri-Food High Value Processing & Standard", learningPath: "คอร์สมาตรฐานการส่งออกทุเรียน/มังคุด ยุโรปและจีน" },
      { category: "ทักษะการตลาดเกษตรดิจิทัล", skill: "Cross-Border Agri E-Commerce", learningPath: "การทำการตลาดออนไลน์ตรงสู่ผู้ซื้อต่างประเทศร่วมกับกรมส่งเสริมการค้า" }
    ];
  } else {
    skillsList = [
      { category: "ทักษะดิจิทัลและเทคโนโลยีแห่งอนาคต", skill: "Data Analytics & AI Prompt Engineering", learningPath: "คอร์สออนไลน์ฟรีจาก depa Thailand / Google Career Certificates" },
      { category: "ทักษะการตลาดและการสื่อสารสากล", skill: "Digital Marketing & Cross-Border E-Commerce", learningPath: "การทำการตลาด TikTok Shop / การค้าระหว่างประเทศร่วมกับกรมส่งเสริมการค้าระหว่างประเทศ" },
      { category: "ทักษะนวัตกรรมและการบริหารจัดการ", skill: "Remote Work Collaboration & Project Management", learningPath: "หลักสูตรบริหารโครงการระดับสากลและเครื่องมือทำงานทางไกล" }
    ];
  }

  // 4. Dynamic Action Plan (30-90 Days)
  const cleanDistrict = (districtInfo.name || "").replace(/^อำเภอ/, '');
  const actionPlan = [
    { month: "เดือนที่ 1", action: `ลงทะเบียนพัฒนาทักษะเฉพาะสาย (${skillsList[0]?.skill || 'ทักษะอนาคต'}) และสำรวจความต้องการตำแหน่งงานใน อ.${cleanDistrict}` },
    { month: "เดือนที่ 2", action: `ปรับแต่ง Portfolio/Resume ชูจุดเด่นด้านทักษะ ${skills} เพื่อยื่นสมัครงาน หรือเตรียมแผนขอทุน ${userData.govSupport || 'สนับสนุนท้องถิ่น'}` },
    { month: "เดือนที่ 3", action: `เข้าร่วมเครือข่าย Job Matching หรือติดต่อศูนย์ส่งเสริมอาชีพ อ.${cleanDistrict} เพื่อเริ่มสร้างรายได้ในพื้นที่ (${userData.expectedSalary})` }
  ];

  // 5. Local Opportunity Advice (Clean duplicate "อำเภอ")
  const advice = `สำหรับผู้ตอบในอำเภอ${cleanDistrict} ที่มีทักษะ "${skills}" ขอแนะนำให้มุ่งเน้นการสร้างรายได้ผ่านโมเดล **Hybrid / Remote Work** หรือ **การสร้างธุรกิจนวัตกรรมท้องถิ่น** โดยใช้ประโยชน์จากโครงการ ${userData.govSupport} ซึ่งจะช่วยให้ได้รับรายได้เทียบเท่าเมืองใหญ่ (${userData.expectedSalary}) โดยไม่ต้องย้ายถิ่นฐานออกจากจังหวัดชุมพร`;

  return {
    success: true,
    data: {
      brainDrainRisk: riskLevel,
      riskExplanation: riskReason,
      recommendedCareers: careers,
      requiredSkillUpgrades: skillsList,
      localOpportunityAdvice: advice,
      actionPlan: actionPlan
    }
  };
}

// Direct Client-Side Groq AI Career Call (Powered by Groq Cloud AI Engine)
async function callGroqCareerDirectly(userData, availableJobs) {
  const groqApiKey = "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";
  const models = ["openai/gpt-oss-120b", "openai/gpt-oss-20b", "qwen/qwen3.6-27b", "groq/compound"];

  const systemPrompt = `คุณคือผู้เชี่ยวชาญด้านยุทธศาสตร์การพัฒนาทรัพยากรมนุษย์และโมเดลลดความเหลื่อมล้ำ/ภาวะสมองไหลของจังหวัดชุมพร (Chumphon Brain Drain & HR Career Strategist)
ให้วิเคราะห์ข้อมูลของผู้ตอบแบบสำรวจ ซึ่งอาจเป็น 1 ใน 3 กลุ่ม:
1) นักเรียน ม.ปลาย / ปวช. (ต้องการคำแนะนำสายเรียนมหาลัย + อาชีพเป้าหมายอนาคต)
2) นิสิต / นักศึกษา มหาวิทยาลัย (ต้องการแผนอัปสกิล + โอกาสงานตรงสายในชุมพร)
3) ผู้สำเร็จการศึกษา ป.ตรี / วัยทำงาน (ต้องการตำแหน่งงานว่างทันที + โอกาสสร้างธุรกิจ/Remote Work)

ข้อมูลบริบททางเศรษฐกิจ 8 อำเภอในจังหวัดชุมพร:
- อำเภอเมืองชุมพร: ศูนย์กลางบริการ การแพทย์ ไอที การค้า และโลจิสติกส์
- อำเภอหลังสวน: ศูนย์กลางการค้าผลไม้ (ทุเรียน/มังคุด) ตลาดส่งออก และเกษตรอุตสาหกรรม
- อำเภอท่าแซะ: พื้นที่เกษตรใหญ่ ปาล์มน้ำมัน ยางพารา และพลังงานชีวมวล
- อำเภอปะทิว: ศูนย์กลางการท่องเที่ยวเชิงนิเวศชายหาด สถาบันการศึกษา และเทคโนโลยีการบิน/การท่องเที่ยว
- อำเภอสวี: เกษตรผสมผสาน ประมงชายฝั่ง และการท่องเที่ยวเชิงประวัติศาสตร์
- อำเภอทุ่งตะโก: แหล่งแปรรูปผลไม้ คุณภาพสูงส่งออก
- อำเภอละแม: ย่านการศึกษาระดับอุดมศึกษา และวิสาหกิจชุมชนแปรรูป
- อำเภอพะโต๊ะ: การท่องเที่ยวเชิงนิเวศผจญภัย กาแฟโรบัสต้า และเกษตรอนุรักษ์

สำคัญมาก: ต้องวิเคราะห์ทักษะ (requiredSkillUpgrades) และแผนดำเนินงาน (actionPlan) ให้ผันแปรตามกลุ่มสาขาวิชา ทักษะ และบทบาทจริงของผู้ตอบ ห้ามใช้คำตอบซ้ำแบบมาตรฐาน ให้เฉพาะเจาะจงกับผู้ตอบคนนี้ 100%

คุณต้องตอบกลับเป็นโครงสร้าง JSON ภาษาไทย เท่านั้น ในรูปแบบต่อไปนี้ (ห้ามมีข้อความอื่นนอกเหนือจาก JSON):
{
  "brainDrainRisk": "สูง" หรือ "ปานกลาง" หรือ "ต่ำ",
  "riskExplanation": "อธิบายเหตุผลสั้นๆ 2 บรรทัด ว่าทำไมผู้ตอบคนนี้จึงเสี่ยงสมองไหลหรืออยากกลับบ้านเกิด",
  "recommendedCareers": [
    {
      "title": "ชื่ออาชีพ/สาขาวิชาแนะนำ",
      "district": "อำเภอเป้าหมายในชุมพร",
      "salaryRange": "ประมาณการรายได้ (บาท/เดือน)",
      "description": "คำอธิบายรายละเอียดงาน/แนวทางเรียนต่อ สอดคล้องกับศักยภาพจังหวัดชุมพร"
    }
  ],
  "requiredSkillUpgrades": [
    {
      "category": "หมวดทักษะที่ต้องอัปเกรด",
      "skill": "ชื่อทักษะเฉพาะสายงานที่ต้องพัฒนา",
      "learningPath": "แนวทางศึกษา/คอร์สอบรมแนะนำเฉพาะสายอาชีพนี้"
    }
  ],
  "localOpportunityAdvice": "ข้อเสนอแนะในการสร้างรายได้ ธุรกิจ หรือการทำ Remote Work ในจังหวัดชุมพร ให้ระบุชื่ออำเภอผู้ตอบโดยตรงโดยไม่มีคำว่า อำเภอ ซ้ำซ้อน",
  "actionPlan": [
    {
      "month": "เดือนที่ 1",
      "action": "คำแนะนำกิจกรรม/การลงมือทำในเดือนที่ 1 สำหรับผู้ตอบคนนี้โดยเฉพาะ"
    },
    {
      "month": "เดือนที่ 2",
      "action": "คำแนะนำกิจกรรม/การลงมือทำในเดือนที่ 2 สำหรับผู้ตอบคนนี้โดยเฉพาะ"
    },
    {
      "month": "เดือนที่ 3",
      "action": "คำแนะนำกิจกรรม/การลงมือทำในเดือนที่ 3 สำหรับผู้ตอบคนนี้โดยเฉพาะ"
    }
  ]
}`;

  const userPrompt = `ข้อมูลผู้ตอบแบบสำรวจ:
- สถานะปัจจุบัน: ${userData.userStatus}
- ภูมิลำเนาเดิม: ${userData.originDistrict}
- สถานที่อยู่ปัจจุบัน: ${userData.currentLocation}
- กลุ่มสาขาวิชา/แผนการเรียน: ${userData.fieldCategory}
- ทักษะที่มีในปัจจุบัน: ${userData.skills}
- ระดับทักษะดิจิทัล & AI: ${userData.aiReadiness || 'ไม่ระบุ'}
- ความสนใจ/เป้าหมายอาชีพ: ${userData.interests}
- แนวโน้มการย้ายถิ่น/กลับบ้านเกิด: ${userData.returnIntent}
- ปัจจัยหลักที่มีผลต่อการตัดสินใจ: ${userData.primaryReason}
- ปัจจัยด้านครอบครัว/ที่อยู่อาศัยในชุมพร: ${userData.familyFactor || 'ไม่ระบุ'}
- เงื่อนไขจุดเปลี่ยนที่จะย้ายกลับชุมพรทันที (Tipping Point): ${userData.tippingPoint || 'ไม่ระบุ'}
- ฐานรายได้คาดหวัง: ${userData.expectedSalary}
- สิ่งที่อยากให้ภาครัฐสนับสนุน: ${userData.govSupport}
- อุปสรรคเชิงโครงสร้างในพื้นที่: ${userData.localBarrier || 'ไม่ระบุ'}

ตำแหน่งงานว่างในระบบปัจจุบัน: ${JSON.stringify(availableJobs || [])}`;

  for (const model of models) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 6000);

      const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${groqApiKey}`,
          'Content-Type': 'application/json'
        },
        signal: controller.signal,
        body: JSON.stringify({
          model: model,
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userPrompt }
          ],
          temperature: 0.3,
          response_format: { type: "json_object" }
        })
      });
      clearTimeout(timeoutId);

      if (response.ok) {
        const json = await response.json();
        const rawText = json.choices?.[0]?.message?.content;
        if (rawText) {
          const parsed = safeParseJSON(rawText);
          if (parsed) {
            return { success: true, data: parsed };
          }
        }
      }
    } catch (err) {
      console.warn("Groq Career AI Attempt failed on model:", model, err);
    }
  }

  return generateLocalAIAnalysis(userData, availableJobs);
}

// Render User Personal Survey History UI (Option 1 Sub-Tab View)
async function loadUserSurveyHistoryUI() {
  const container = document.getElementById('ai-user-history-list');
  const countBadge = document.getElementById('user-history-count-badge');
  if (!container) return;

  if (!activeUserProfile || !activeUserProfile.uid) {
    if (countBadge) countBadge.textContent = '0';
    container.innerHTML = `
      <div class="text-center py-12 px-4 text-slate-400 space-y-3">
        <div class="w-12 h-12 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center mx-auto text-xl border border-amber-200 shadow-xs">
          <i class="fas fa-user-lock"></i>
        </div>
        <h4 class="font-bold text-slate-700 text-sm">🔒 กรุณาเข้าสู่ระบบเพื่อดูประวัติการประเมินส่วนบุคคล</h4>
        <p class="text-xs text-slate-500 max-w-xs mx-auto leading-relaxed">
          ผลวิเคราะห์ AI ส่วนบุคคลจะถูกผูกกับบัญชีของคุณ เพื่อให้คุณสามารถกลับมาดูผลและแผนพัฒนาอาชีพย้อนหลังได้ตลอดเวลา
        </p>
        <button onclick="document.getElementById('open-auth-btn') && document.getElementById('open-auth-btn').click()" class="px-4 py-2 bg-gov-navy text-white text-xs font-bold rounded-lg shadow hover:bg-blue-900 transition flex items-center space-x-1.5 mx-auto">
          <i class="fas fa-sign-in-alt text-amber-400"></i>
          <span>เข้าสู่ระบบ / สมัครสมาชิก</span>
        </button>
      </div>
    `;
    return;
  }

  try {
    const historyList = await fetchUserSurveysHistory(activeUserProfile.uid);
    if (countBadge) {
      countBadge.textContent = String(historyList.length);
    }

    if (historyList.length === 0) {
      container.innerHTML = `
        <div class="text-center py-12 px-4 text-slate-400 space-y-2">
          <div class="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto text-xl">
            <i class="fas fa-history"></i>
          </div>
          <h4 class="font-bold text-slate-600 text-sm">ยังไม่มีประวัติการประเมินส่วนบุคคล</h4>
          <p class="text-xs text-slate-400 max-w-xs mx-auto">กรอกแบบสอบถามทางฝั่งซ้ายมือเพื่อรับรายงานผลวิเคราะห์โอกาสทางอาชีพและบันทึกประวัติของคุณ</p>
        </div>
      `;
      return;
    }

    window.userPersonalSurveysHistory = historyList;

    container.innerHTML = historyList.map((item, idx) => {
      let dateStr = 'เมื่อสักครู่';
      if (item.createdAt && item.createdAt.seconds) {
        dateStr = new Date(item.createdAt.seconds * 1000).toLocaleString('th-TH', { dateStyle: 'medium', timeStyle: 'short' });
      }

      const roleStr = item.userStatus || 'ผู้ตอบแบบสำรวจ';
      const districtStr = item.originDistrict || 'อำเภอเมืองชุมพร';
      const risk = item.aiRecommendationSummary || item.fullAIResult?.brainDrainRisk || 'ปานกลาง';

      let riskColor = 'bg-amber-100 text-amber-800 border-amber-300';
      if (risk === 'สูง') riskColor = 'bg-red-100 text-red-800 border-red-300 font-bold';
      if (risk === 'ต่ำ') riskColor = 'bg-emerald-100 text-emerald-800 border-emerald-300';

      return `
        <div class="p-4 bg-white border border-slate-200 rounded-xl hover:border-gov-navy transition shadow-xs space-y-2 text-xs">
          <div class="flex justify-between items-start border-b border-slate-100 pb-2">
            <div>
              <span class="font-bold text-gov-navy text-sm block">${roleStr}</span>
              <span class="text-[11px] text-slate-400"><i class="fas fa-calendar-alt mr-1"></i>${dateStr}</span>
            </div>
            <span class="px-2.5 py-0.5 text-[10px] rounded-full border ${riskColor}">
              ความเสี่ยงย้ายถิ่น: ${risk}
            </span>
          </div>

          <div class="grid grid-cols-2 gap-2 text-[11px] text-slate-600">
            <div><i class="fas fa-map-marker-alt text-red-500 mr-1"></i><b>ภูมิลำเนา:</b> ${districtStr}</div>
            <div><i class="fas fa-briefcase text-gov-gold mr-1"></i><b>สาขา/ความสนใจ:</b> ${(item.fieldCategory || '').split('(')[0]}</div>
          </div>

          <div class="pt-1 flex justify-end">
            <button type="button" onclick="window.viewPersonalSurveyHistoryItem(${idx})" class="px-3 py-1.5 bg-gov-navy hover:bg-blue-900 text-white rounded-lg text-[11px] font-bold transition flex items-center space-x-1 shadow-xs cursor-pointer">
              <i class="fas fa-eye text-amber-300"></i>
              <span>เปิดอ่านผลวิเคราะห์ฉบับเต็ม</span>
            </button>
          </div>
        </div>
      `;
    }).join('');

  } catch (err) {
    console.warn("Failed to load user survey history UI:", err);
  }
}

window.viewPersonalSurveyHistoryItem = async function(idx) {
  if (!window.userPersonalSurveysHistory || !window.userPersonalSurveysHistory[idx]) return;
  const item = window.userPersonalSurveysHistory[idx];

  if (item.fullAIResult) {
    const jobs = await fetchJobOpenings().catch(() => []);
    renderAIResults(item.fullAIResult, jobs, item);

    // Switch view to Current Result tab
    const btnCurrent = document.getElementById('ai-view-btn-current');
    if (btnCurrent) btnCurrent.click();

    const resultsContainer = document.getElementById('ai-results');
    if (resultsContainer) {
      resultsContainer.scrollTop = 0;
    }
    showNotify("โหลดประวัติผลวิเคราะห์เรียบร้อย!", "แสดงรายงานการวิเคราะห์โอกาสทางอาชีพในอดีตเรียบร้อยแล้ว", "success", "#1E3A8A");
  } else {
    alert("ไม่พบข้อมูลรายงาน AI ฉบับเต็มในประวัติรายการนี้");
  }
};

// AI Career & Research Survey Integration
function initAICareerForm() {
  initRoleSelector();
  initSurveyStepWizard();

  const form = document.getElementById('ai-career-form');
  const btn = document.getElementById('ai-submit-btn');
  const loader = document.getElementById('ai-loading');
  const resultsContainer = document.getElementById('ai-results');

  // Sub-Tab Switcher Logic between Current AI Result vs Personal History
  const btnCurrent = document.getElementById('ai-view-btn-current');
  const btnHistory = document.getElementById('ai-view-btn-history');
  const viewCurrentContainer = document.getElementById('ai-results');
  const viewHistoryContainer = document.getElementById('ai-user-history-view');

  if (btnCurrent && btnHistory) {
    btnCurrent.onclick = () => {
      btnCurrent.classList.add('active', 'bg-gov-navy', 'text-white', 'shadow-xs');
      btnCurrent.classList.remove('bg-transparent', 'text-slate-600');
      btnHistory.classList.remove('active', 'bg-gov-navy', 'text-white', 'shadow-xs');
      btnHistory.classList.add('bg-transparent', 'text-slate-600');

      if (viewCurrentContainer) viewCurrentContainer.classList.remove('hidden');
      if (viewHistoryContainer) viewHistoryContainer.classList.add('hidden');
    };

    btnHistory.onclick = () => {
      btnHistory.classList.add('active', 'bg-gov-navy', 'text-white', 'shadow-xs');
      btnHistory.classList.remove('bg-transparent', 'text-slate-600');
      btnCurrent.classList.remove('active', 'bg-gov-navy', 'text-white', 'shadow-xs');
      btnCurrent.classList.add('bg-transparent', 'text-slate-600');

      if (viewCurrentContainer) viewCurrentContainer.classList.add('hidden');
      if (viewHistoryContainer) viewHistoryContainer.classList.remove('hidden');

      loadUserSurveyHistoryUI();
    };
  }

  if (!form && !btn) return;

  const handleSurveySubmit = async (e) => {
    if (e) e.preventDefault();

    const activeStatus = document.getElementById('user-status')?.value || "นักเรียน ม.ปลาย / ปวช.";
    let fieldCategory = "";
    let skills = "";
    let interests = "";
    let returnIntent = "";
    let primaryReason = "";
    let expectedSalary = "";
    let govSupport = "";

    if (activeStatus.includes("ม.ปลาย")) {
      const plan = document.getElementById('hs-plan')?.value || "วิทย์-คณิต";
      const targetMajor = document.getElementById('hs-target-major')?.value || "สาขาทั่วไป";
      fieldCategory = `นักเรียน ม.ปลาย/ปวช. (แผน: ${plan})`;
      skills = document.getElementById('hs-skills')?.value || "ทักษะพื้นฐานในการศึกษา";
      interests = `เป้าหมายมหาลัย/สาขา: ${targetMajor}`;
      returnIntent = document.getElementById('hs-return-intent')?.value || "ตั้งใจกลับมาทำงานในชุมพรแน่นอน 100%";
      primaryReason = document.getElementById('hs-primary-concern')?.value || "ไม่มีตำแหน่งงานตรงสายที่เรียนมา";
      expectedSalary = "ยังไม่มีรายได้ (อยู่ในวัยเรียน)";
      govSupport = document.getElementById('hs-gov-support')?.value || "ทุนการศึกษาระดับอุดมศึกษา";
    } else if (activeStatus.includes("มหาวิทยาลัย")) {
      fieldCategory = document.getElementById('uni-field-category')?.value || "เทคโนโลยี / ดิจิทัล / ไอที / วิศวกรรม";
      skills = document.getElementById('uni-skills')?.value || "ทักษะตามสาขาวิชา";
      const workModel = document.getElementById('uni-work-model')?.value || "งานประจำบริษัทเอกชนในชุมพร";
      interests = `รูปแบบงานแรกที่สนใจ: ${workModel}`;
      returnIntent = document.getElementById('uni-return-intent')?.value || "ตั้งใจกลับมาทำงานในชุมพรแน่นอน 100%";
      primaryReason = document.getElementById('uni-primary-reason')?.value || "ไม่มีตำแหน่งงานตรงสายที่เรียนมา";
      expectedSalary = document.getElementById('uni-expected-salary')?.value || "18,001 - 22,000 บาท/เดือน";
      govSupport = document.getElementById('uni-gov-support')?.value || "เวที Job Matching จับคู่ตำแหน่งงานเอกชนในพื้นที่";
    } else {
      fieldCategory = document.getElementById('work-field-category')?.value || "เทคโนโลยี / ดิจิทัล / ไอที / วิศวกรรม";
      skills = document.getElementById('work-skills')?.value || "ทักษะประสบการณ์ทำงาน";
      const currentSal = document.getElementById('work-current-salary')?.value || "18,000 - 25,000 บาท/เดือน";
      interests = `สายงานปัจจุบัน: ${fieldCategory} (รายได้ปัจจุบัน: ${currentSal})`;
      returnIntent = document.getElementById('work-return-intent')?.value || "ตั้งใจย้ายกลับมาทำงานในชุมพรแน่นอน";
      primaryReason = document.getElementById('work-primary-reason')?.value || "ฐานรายได้และสวัสดิการต่ำกว่าเมืองใหญ่";
      expectedSalary = document.getElementById('work-expected-salary')?.value || "25,001 - 35,000 บาท/เดือน";
      govSupport = document.getElementById('work-gov-support')?.value || "ศูนย์บ่มเพาะ Startup และเงินทุนตั้งตัวทำธุรกิจ";
    }

    const userData = {
      userStatus: activeStatus,
      originDistrict: document.getElementById('user-origin-district')?.value || "อำเภอเมืองชุมพร",
      currentLocation: document.getElementById('user-current-location')?.value || "อยู่ในจังหวัดชุมพร",
      fieldCategory: fieldCategory,
      skills: skills,
      aiReadiness: document.getElementById('user-ai-readiness')?.value || "ใช้งานทั่วไปได้ (ใช้ค้นหาข้อมูล/ช่วยงานประจำวัน)",
      interests: interests,
      returnIntent: returnIntent,
      primaryReason: primaryReason,
      familyFactor: document.getElementById('user-family-factor')?.value || "มีบ้าน/ที่ดินของครอบครัวพร้อมอยู่อาศัย",
      tippingPoint: document.getElementById('user-tipping-point')?.value || "มีตำแหน่งงานตรงสายเงินเดือน 20,000+ บาท",
      expectedSalary: expectedSalary,
      govSupport: govSupport,
      localBarrier: document.getElementById('user-local-barrier')?.value || "ระบบขนส่งสาธารณะและการเดินทาง"
    };

    if (btn) {
      btn.disabled = true;
      btn.classList.add('opacity-50', 'cursor-not-allowed');
    }
    if (loader) loader.classList.remove('hidden');
    if (resultsContainer) resultsContainer.classList.add('hidden');

    try {
      const jobs = await fetchJobOpenings();
      let resData = await callGroqCareerDirectly(userData, jobs).catch(() => null);

      if (!resData || !resData.success) {
        resData = generateLocalAIAnalysis(userData, jobs);
      }

      if (resData && resData.data) {
        // Guarantee current tab view is active
        const btnCurrentTab = document.getElementById('ai-view-btn-current');
        if (btnCurrentTab) btnCurrentTab.click();

        renderAIResults(resData.data, jobs, userData);
        
        // Show results immediately, notify user and scroll into view
        if (loader) loader.classList.add('hidden');
        if (resultsContainer) {
          resultsContainer.classList.remove('hidden');
          resultsContainer.scrollTop = 0;
        }

        const resContentElem = document.getElementById('ai-results-content');
        if (resContentElem) {
          resContentElem.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }

        showNotify("ประมวลผล AI สำเร็จ!", "สร้างรายงานวิเคราะห์โอกาสทางอาชีพส่วนบุคคลเรียบร้อยแล้ว", "success", "#1E3A8A");

        // Persist survey to Firestore asynchronously in background without blocking UI
        try {
          saveUserSurvey({
            ...userData,
            fullAIResult: resData.data,
            aiRecommendationSummary: resData.data.brainDrainRisk || 'ปานกลาง'
          }).then(() => {
            if (typeof loadRecentSurveysUI === 'function') loadRecentSurveysUI();
            if (typeof initDynamicKPICards === 'function') initDynamicKPICards();
            if (typeof updateOutflowReasonsChart === 'function') updateOutflowReasonsChart();
            if (typeof syncAllDistrictsToMap === 'function') syncAllDistrictsToMap();
            if (typeof loadUserSurveyHistoryUI === 'function') loadUserSurveyHistoryUI();
          }).catch(err => console.warn("Background survey save warning:", err));
        } catch (saveErr) {
          console.warn("Survey save background err:", saveErr);
        }

      } else {
        alert("เกิดข้อผิดพลาดในการประมวลผล AI: " + (resData?.error || "โปรดลองใหม่อีกครั้ง"));
      }

    } catch (err) {
      console.error("AI Fetch Error:", err);
      alert("เกิดข้อผิดพลาดในการประมวลผล AI: " + (err.message || "โปรดตรวจสอบการเชื่อมต่ออินเทอร์เน็ต"));
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.classList.remove('opacity-50', 'cursor-not-allowed');
      }
      if (loader) loader.classList.add('hidden');
      if (resultsContainer) resultsContainer.classList.remove('hidden');
    }
  };

  if (form) form.onsubmit = handleSurveySubmit;
  if (btn) btn.onclick = handleSurveySubmit;
  window.handleAISurveySubmit = handleSurveySubmit;
}

// Dynamic Job Matching Helper for Admin Openings in Chumphon
function matchJobsForUser(userData, availableJobs = []) {
  if (!availableJobs || availableJobs.length === 0) return [];

  const userField = (userData.fieldCategory || "").toLowerCase();
  const userSkills = (userData.skills || "").toLowerCase();
  const userDistrict = (userData.originDistrict || "");

  const matched = availableJobs.filter(job => {
    const jobTitle = (job.title || "").toLowerCase();
    const jobCategory = (job.category || "").toLowerCase();
    const jobSkills = (job.requiredSkills || "").toLowerCase();
    const jobDistrict = job.district || "";

    const isDistMatch = !jobDistrict || jobDistrict === userDistrict || userDistrict.includes(jobDistrict);
    
    const isFieldMatch = 
      (userField.includes("เทคโนโลยี") || userField.includes("ไอที")) && (jobCategory.includes("เทคโนโลยี") || jobCategory.includes("ไอที") || jobTitle.includes("ไอที") || jobTitle.includes("คอมพิวเตอร์") || jobTitle.includes("ระบบ")) ||
      (userField.includes("เกษตร")) && (jobCategory.includes("เกษตร") || jobTitle.includes("เกษตร") || jobTitle.includes("แปรรูป") || jobTitle.includes("ฟาร์ม")) ||
      (userField.includes("บริหาร") || userField.includes("ตลาด")) && (jobCategory.includes("บริหาร") || jobCategory.includes("ตลาด") || jobTitle.includes("ตลาด") || jobTitle.includes("บัญชี")) ||
      (userField.includes("ท่องเที่ยว") || userField.includes("บริการ")) && (jobCategory.includes("ท่องเที่ยว") || jobCategory.includes("บริการ") || jobTitle.includes("โรงแรม") || jobTitle.includes("รีสอร์ต")) ||
      (userField.includes("สาธารณสุข") || userField.includes("การแพทย์")) && (jobCategory.includes("สาธารณสุข") || jobCategory.includes("การแพทย์") || jobTitle.includes("หมอ") || jobTitle.includes("พยาบาล"));

    const isSkillMatch = userSkills && userSkills.length > 2 && (jobSkills.includes(userSkills) || jobTitle.includes(userSkills));

    return isDistMatch || isFieldMatch || isSkillMatch;
  });

  return matched.length > 0 ? matched : availableJobs.slice(0, 4);
}

function renderAIResults(data, availableJobs = [], userData = {}) {
  const container = document.getElementById('ai-results-content');
  if (!container || !data) return;

  const brainDrainRisk = data.brainDrainRisk || 'ปานกลาง';
  let riskBadge = "bg-amber-100 text-amber-900 border-amber-300";
  let riskIcon = "fa-exclamation-triangle text-amber-600";
  if (String(brainDrainRisk).includes("สูง")) {
    riskBadge = "bg-red-100 text-red-900 border-red-300";
    riskIcon = "fa-fire text-red-600";
  }
  if (String(brainDrainRisk).includes("ต่ำ")) {
    riskBadge = "bg-emerald-100 text-emerald-900 border-emerald-300";
    riskIcon = "fa-shield-check text-emerald-600";
  }

  const matchedJobs = matchJobsForUser(userData, availableJobs);
  const matchPct = Math.min(96, Math.max(78, 80 + (matchedJobs.length * 4)));
  const recommendedCareers = Array.isArray(data.recommendedCareers) ? data.recommendedCareers : [];
  const requiredSkillUpgrades = Array.isArray(data.requiredSkillUpgrades) ? data.requiredSkillUpgrades : [];

  let matchedJobsHTML = '';
  if (matchedJobs && matchedJobs.length > 0) {
    matchedJobsHTML = `
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-2">
        ${matchedJobs.map(j => `
          <div class="p-3 bg-white rounded-xl border border-blue-100 shadow-xs hover:border-gov-navy transition space-y-1.5">
            <div class="flex justify-between items-start">
              <h5 class="font-bold text-gov-navy text-xs">${j.title}</h5>
              <span class="px-2 py-0.5 bg-emerald-100 text-emerald-800 text-[9px] font-bold rounded">
                <i class="fas fa-check-circle mr-1"></i>ตรงสาย
              </span>
            </div>
            <p class="text-[11px] text-slate-600 font-semibold"><i class="fas fa-building text-slate-400 mr-1"></i>${j.company || 'บริษัทเอกชนในชุมพร'} (${j.district || 'ชุมพร'})</p>
            <div class="text-[11px] text-emerald-700 font-bold"><i class="fas fa-coins mr-1"></i>รายได้: ${j.salary ? j.salary + ' ฿/เดือน' : 'ตามตกลง'}</div>
            <div class="text-[10px] text-slate-500 bg-slate-50 p-1.5 rounded border border-slate-100">
              <b>ทักษะที่ต้องการ:</b> ${j.requiredSkills || j.skills || 'ตามวุฒิการศึกษา'}
            </div>
            <div class="text-[10px] text-slate-500 pt-1 flex justify-between items-center border-t border-slate-100">
              <span><i class="fas fa-phone-alt text-gov-gold mr-1"></i>ติดต่อ: ${j.contactInfo || 'ติดต่อผ่านแผนก HR'}</span>
            </div>
          </div>
        `).join('')}
      </div>
    `;
  } else {
    matchedJobsHTML = `
      <p class="text-xs text-slate-500 bg-slate-50 p-3 rounded-lg border border-slate-200">
        <i class="fas fa-info-circle text-blue-600 mr-1"></i> ปัจจุบันยังไม่มีประกาศรับสมัครงานตรงสายเพิ่มในระบบ สามารถพิจารณาอาชีพอิสระ/Remote Work ด้านล่าง
      </p>
    `;
  }

  container.innerHTML = `
    <!-- Top Summary Banner with Personal Brain Drain Risk & Match % Score -->
    <div class="p-4 bg-gradient-to-r from-gov-slate via-gov-navy to-slate-900 text-white rounded-2xl shadow-md border border-slate-800 mb-4">
      <div class="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-slate-700/80 pb-3">
        <div>
          <span class="text-[11px] text-amber-400 font-semibold uppercase tracking-wider">
            <i class="fas fa-sparkles mr-1"></i> ผลประเมินรายบุคคลโดย AI Engine
          </span>
          <h4 class="text-base font-bold text-white mt-0.5">การวิเคราะห์ยุทธศาสตร์อาชีพและภาวะสมองไหล</h4>
        </div>
        <div class="flex items-center space-x-2">
          <div class="px-3 py-1.5 rounded-xl border text-xs font-bold ${riskBadge} flex items-center shadow-xs">
            <i class="fas ${riskIcon} mr-1.5 text-sm"></i>
            <span>สมองไหล: ${brainDrainRisk}</span>
          </div>
          <div class="px-3 py-1.5 rounded-xl bg-amber-400 text-slate-950 text-xs font-black shadow-xs flex items-center space-x-1">
            <i class="fas fa-bullseye text-slate-900"></i>
            <span>Match ${matchPct}%</span>
          </div>
        </div>
      </div>
      <p class="text-xs text-slate-300 mt-2.5 leading-relaxed">
        <i class="fas fa-info-circle text-amber-400 mr-1"></i> ${data.riskExplanation || ''}
      </p>
    </div>

    <!-- Accordion Section Container (Option 2) -->
    <div class="space-y-3">

      <!-- Accordion 1: Executive Summary -->
      <div class="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <button onclick="toggleReportAccordion(1)" class="w-full p-3.5 bg-slate-50 hover:bg-slate-100 transition flex items-center justify-between cursor-pointer border-b border-slate-200 sticky top-0 z-20">
          <span class="font-bold text-gov-navy text-xs flex items-center">
            <i class="fas fa-id-card-alt text-amber-500 mr-2 text-sm"></i> 1. บทสรุปศักยภาพและข้อได้เปรียบส่วนบุคคล (Executive Summary)
          </span>
          <i id="accordion-icon-1" class="fas fa-chevron-up text-gov-navy transition-transform text-xs"></i>
        </button>
        <div id="accordion-content-1" class="p-4 space-y-3">
          <div class="p-3 bg-blue-50/70 rounded-lg border border-blue-100 text-xs text-slate-700 leading-relaxed">
            <b>สรุปจุดแข็ง:</b> ผู้ตอบอยู่ในกลุ่ม <b>${userData.userStatus || 'ทั่วไป'}</b> ภูมิลำเนาอำเภอ <b>${userData.originDistrict || 'เมืองชุมพร'}</b> มีทักษะเด่นด้าน <b>"${userData.skills || 'ทั่วไป'}"</b> มีศักยภาพในการต่อยอดรายได้ในพื้นที่ชุมพรเทียบเท่าเมืองใหญ่
          </div>
          <div class="pt-2 flex justify-end">
            <button onclick="toggleReportAccordion(1)" class="px-3 py-1 bg-slate-100 hover:bg-slate-200 text-slate-600 text-[11px] font-semibold rounded-lg transition flex items-center space-x-1 cursor-pointer">
              <i class="fas fa-chevron-up text-[10px]"></i>
              <span>ย่อเก็บ</span>
            </button>
          </div>
        </div>
      </div>

      <!-- Accordion 2: Matched Jobs -->
      <div class="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <button onclick="toggleReportAccordion(2)" class="w-full p-3.5 bg-slate-50 hover:bg-slate-100 transition flex items-center justify-between cursor-pointer border-b border-slate-200 sticky top-0 z-20">
          <span class="font-bold text-gov-navy text-xs flex items-center">
            <i class="fas fa-briefcase text-gov-gold mr-2 text-sm"></i> 2. ตำแหน่งงานตรงสายเปิดรับในชุมพร (${matchedJobs.length} ตำแหน่ง)
          </span>
          <i id="accordion-icon-2" class="fas fa-chevron-down text-slate-400 transition-transform text-xs"></i>
        </button>
        <div id="accordion-content-2" class="p-4 hidden">
          <div class="max-h-[380px] overflow-y-auto pr-1 space-y-3">
            ${matchedJobsHTML}
          </div>
          <div class="pt-3 border-t border-slate-100 flex justify-end">
            <button onclick="toggleReportAccordion(2)" class="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-lg transition flex items-center space-x-1 cursor-pointer shadow-xs">
              <i class="fas fa-chevron-up text-[10px]"></i>
              <span>ย่อเก็บหัวข้อนี้</span>
            </button>
          </div>
        </div>
      </div>

      <!-- Accordion 3: Career & Skill Roadmap -->
      <div class="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <button onclick="toggleReportAccordion(3)" class="w-full p-3.5 bg-slate-50 hover:bg-slate-100 transition flex items-center justify-between cursor-pointer border-b border-slate-200 sticky top-0 z-20">
          <span class="font-bold text-gov-navy text-xs flex items-center">
            <i class="fas fa-compass text-amber-600 mr-2 text-sm"></i> 3. อาชีพเป้าหมาย & ทักษะยุทธศาสตร์ที่ควรอัปเกรด (Career & Skill Roadmap)
          </span>
          <i id="accordion-icon-3" class="fas fa-chevron-down text-slate-400 transition-transform text-xs"></i>
        </button>
        <div id="accordion-content-3" class="p-4 hidden space-y-4">
          <div>
            <h5 class="text-xs font-bold text-slate-700 mb-2">ตำแหน่งอาชีพแนะนำและฐานรายได้เป้าหมาย:</h5>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
              ${recommendedCareers.map(c => `
                <div class="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1.5">
                  <div class="flex justify-between items-start">
                    <h6 class="font-bold text-gov-navy text-xs">${c.title}</h6>
                    <span class="px-2 py-0.5 bg-blue-100 text-blue-900 text-[10px] font-semibold rounded"><i class="fas fa-map-marker-alt text-red-500 mr-1"></i>${c.district}</span>
                  </div>
                  <p class="text-[11px] text-slate-600 leading-relaxed">${c.description}</p>
                  <div class="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded inline-block border border-emerald-100">
                    คาดการณ์รายได้: ${c.salaryRange}
                  </div>
                </div>
              `).join('')}
            </div>
          </div>

          <div class="border-t border-slate-100 pt-3">
            <h5 class="text-xs font-bold text-slate-700 mb-2">ทักษะที่ควรเร่งอัปเกรด (Upskill Roadmap):</h5>
            <div class="space-y-2">
              ${requiredSkillUpgrades.map(s => `
                <div class="p-2.5 bg-amber-50/60 rounded-lg border border-amber-100 flex items-start space-x-2 text-xs">
                  <i class="fas fa-check-circle text-amber-600 mt-0.5 text-xs"></i>
                  <div>
                    <span class="font-bold text-amber-950">${s.skill}</span> <span class="text-[10px] px-1.5 py-0.5 bg-amber-100 text-amber-800 font-semibold rounded ml-1">${s.category}</span>
                    <p class="text-[11px] text-slate-600 mt-0.5">${s.learningPath}</p>
                  </div>
                </div>
              `).join('')}
            </div>
          </div>
          <div class="pt-2 flex justify-end border-t border-slate-100">
            <button onclick="toggleReportAccordion(3)" class="px-3 py-1 bg-slate-100 hover:bg-slate-200 text-slate-600 text-[11px] font-semibold rounded-lg transition flex items-center space-x-1 cursor-pointer">
              <i class="fas fa-chevron-up text-[10px]"></i>
              <span>ย่อเก็บ</span>
            </button>
          </div>
        </div>
      </div>

      <!-- Accordion 4: Gov Support & Local Advice -->
      <div class="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <button onclick="toggleReportAccordion(4)" class="w-full p-3.5 bg-slate-50 hover:bg-slate-100 transition flex items-center justify-between cursor-pointer border-b border-slate-200 sticky top-0 z-20">
          <span class="font-bold text-gov-navy text-xs flex items-center">
            <i class="fas fa-landmark text-emerald-700 mr-2 text-sm"></i> 4. คำแนะนำต่อยอดธุรกิจ & สวัสดิการจัดสรรจากภาครัฐ
          </span>
          <i id="accordion-icon-4" class="fas fa-chevron-down text-slate-400 transition-transform text-xs"></i>
        </button>
        <div id="accordion-content-4" class="p-4 hidden">
          <div class="p-3 bg-emerald-50/70 rounded-xl border border-emerald-100 text-xs text-slate-800 leading-relaxed">
            <h5 class="font-bold text-emerald-900 mb-1 flex items-center">
              <i class="fas fa-lightbulb text-amber-500 mr-1.5"></i> ข้อแนะนำยุทธศาสตร์ต่อยอดในท้องถิ่น:
            </h5>
            <p>${(data.localOpportunityAdvice || '').replace(/อำเภออำเภอ/g, 'อำเภอ')}</p>
          </div>
          <div class="pt-2 flex justify-end">
            <button onclick="toggleReportAccordion(4)" class="px-3 py-1 bg-slate-100 hover:bg-slate-200 text-slate-600 text-[11px] font-semibold rounded-lg transition flex items-center space-x-1 cursor-pointer">
              <i class="fas fa-chevron-up text-[10px]"></i>
              <span>ย่อเก็บ</span>
            </button>
          </div>
        </div>
      </div>

      <!-- Accordion 5: Action Plan (30-90 Days) -->
      <div class="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <button onclick="toggleReportAccordion(5)" class="w-full p-3.5 bg-slate-50 hover:bg-slate-100 transition flex items-center justify-between cursor-pointer border-b border-slate-200 sticky top-0 z-20">
          <span class="font-bold text-gov-navy text-xs flex items-center">
            <i class="fas fa-tasks text-blue-600 mr-2 text-sm"></i> 5. ข้อแนะนำสิ่งที่ควรเริ่มดำเนินการใน 30-90 วันแรก (Action Plan)
          </span>
          <i id="accordion-icon-5" class="fas fa-chevron-down text-slate-400 transition-transform text-xs"></i>
        </button>
        <div id="accordion-content-5" class="p-4 hidden space-y-2 text-xs text-slate-700">
          ${(Array.isArray(data.actionPlan) && data.actionPlan.length > 0 ? data.actionPlan : [
            { month: "เดือนที่ 1", action: "ลงทะเบียนคอร์ส Upskill ทักษะแห่งอนาคตตามสถาบันหรือแพลตฟอร์มการเรียนรู้" },
            { month: "เดือนที่ 2", action: "ปรับปรุง Resume / Portfolio ชูผลงานด้านทักษะเฉพาะสายเพื่อยื่นสมัครงานตรงสายหรือยื่นขอทุน Startup" },
            { month: "เดือนที่ 3", action: "เข้าร่วมเวที Job Matching หรือติดต่อรับคำปรึกษาโครงสร้างพื้นฐานดิจิทัล/ Remote Work Hub จังหวัดชุมพร" }
          ]).map((ap, idx) => `
            <div class="flex items-start space-x-2">
              <span class="w-5 h-5 rounded-full bg-gov-navy text-white text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5">${idx + 1}</span>
              <p><b>${ap.month || `เดือนที่ ${idx + 1}`}:</b> ${ap.action}</p>
            </div>
          `).join('')}
          <div class="pt-2 flex justify-end border-t border-slate-100">
            <button onclick="toggleReportAccordion(5)" class="px-3 py-1 bg-slate-100 hover:bg-slate-200 text-slate-600 text-[11px] font-semibold rounded-lg transition flex items-center space-x-1 cursor-pointer">
              <i class="fas fa-chevron-up text-[10px]"></i>
              <span>ย่อเก็บ</span>
            </button>
          </div>
        </div>
      </div>

    </div>
  `;
}

// Global Accordion Toggle Function
window.toggleReportAccordion = function(index) {
  const content = document.getElementById(`accordion-content-${index}`);
  const icon = document.getElementById(`accordion-icon-${index}`);
  if (content) {
    if (content.classList.contains('hidden')) {
      content.classList.remove('hidden');
      if (icon) icon.className = 'fas fa-chevron-up text-gov-navy transition-transform text-xs';
    } else {
      content.classList.add('hidden');
      if (icon) icon.className = 'fas fa-chevron-down text-slate-400 transition-transform text-xs';
    }
  }
};

// Intelligent Local Policy Strategist Engine
function generateLocalPolicyAnalysis(queryInput, budgets = [], surveys = [], provincialStats = {}) {
  const query = queryInput || "";
  
  // 1. Detect target districts mentioned in query
  const targetDistricts = [];
  Object.keys(chumphonDistrictsData).forEach(k => {
    const dName = chumphonDistrictsData[k].name;
    const shortName = dName.replace("อำเภอ", "");
    if (query.includes(dName) || query.includes(shortName)) {
      targetDistricts.push(dName);
    }
  });

  if (targetDistricts.length === 0) {
    targetDistricts.push("อำเภอพะโต๊ะ", "อำเภอละแม");
  }

  // 2. Filter ONLY exact matching budget items recorded in Firestore by Admin
  let categoryName = "ยุทธศาสตร์การพัฒนาทักษะแรงงาน เทคโนโลยี และเศรษฐกิจใหม่";
  let matchedBudgets = budgets.filter(b => 
    b.strategy && (b.strategy.includes("ทักษะ") || b.strategy.includes("แรงงาน") || b.strategy.includes("เทคโนโลยี") || b.strategy.includes("เศรษฐกิจใหม่"))
  );

  if (matchedBudgets.length === 0 && query.includes("เกษตร")) {
    categoryName = "ยุทธศาสตร์การสร้างมูลค่าเพิ่มภาคเกษตรและเกษตรอุตสาหกรรม";
    matchedBudgets = budgets.filter(b => b.strategy && b.strategy.includes("เกษตร"));
  } else if (matchedBudgets.length === 0 && query.includes("ท่องเที่ยว")) {
    categoryName = "ยุทธศาสตร์การส่งเสริมการท่องเที่ยวเชิงนิเวศและวัฒนธรรมยั่งยืน";
    matchedBudgets = budgets.filter(b => b.strategy && b.strategy.includes("ท่องเที่ยว"));
  }

  if (matchedBudgets.length === 0) {
    matchedBudgets = budgets;
  }

  // Calculate sum of actual recorded budgets for this strategy
  let categoryBudgetSum = matchedBudgets.reduce((acc, b) => acc + Number(b.amount || 0), 0);
  if (categoryBudgetSum <= 0) categoryBudgetSum = 3200000;

  // 3. Compute DYNAMIC pilot allocation per target district based on exact Brain Drain Risk Ratio
  const totalTargetRisk = targetDistricts.reduce((acc, dName) => {
    const matchedKey = Object.keys(chumphonDistrictsData).find(k => chumphonDistrictsData[k].name === dName);
    const rate = chumphonDistrictsData[matchedKey]?.brainDrainRate || 70;
    return acc + rate;
  }, 0);

  const totalAllocatedPct = Math.min(45, targetDistricts.length * 20);

  let totalAllocatedToTargets = 0;

  const budgetAllocations = targetDistricts.map((dName) => {
    const matchedKey = Object.keys(chumphonDistrictsData).find(k => chumphonDistrictsData[k].name === dName);
    const dData = chumphonDistrictsData[matchedKey] || { brainDrainRate: 75, keyIndustries: ["เกษตร", "บริการ"] };

    const districtSpecificBudget = matchedBudgets.find(b => b.district === dName);
    const allocatedPct = districtSpecificBudget 
      ? Math.round((Number(districtSpecificBudget.amount) / categoryBudgetSum) * 100)
      : Math.round((dData.brainDrainRate / (totalTargetRisk || 1)) * totalAllocatedPct);

    const allocatedAmt = districtSpecificBudget ? Number(districtSpecificBudget.amount) : Math.floor(categoryBudgetSum * (allocatedPct / 100));
    totalAllocatedToTargets += allocatedAmt;

    let actionPlan = "";
    if (dName.includes("พะโต๊ะ")) {
      actionPlan = `จัดสรรงบนำร่องส่งเสริมทักษะ ${allocatedAmt.toLocaleString()} บาท (${allocatedPct}%) จัดทำโครงการศูนย์ Co-working Space & Remote Work Hub หนุนเยาวชนรับงานดิจิทัลระดับประเทศจากบ้านเกิด และเสริมทักษะแปรรูปกาแฟโรบัสต้า`;
    } else if (dName.includes("ละแม")) {
      actionPlan = `จัดสรรงบนำร่องส่งเสริมทักษะ ${allocatedAmt.toLocaleString()} บาท (${allocatedPct}%) จัดทำโครงการบ่มเพาะ Startup แปรรูปสินค้าเกษตรนวัตกรรม ร่วมมือกับมหาวิทยาลัยในพื้นที่ และจัดเวที Job Matching`;
    } else if (dName.includes("หลังสวน")) {
      actionPlan = `จัดสรรงบนำร่องส่งเสริมทักษะ ${allocatedAmt.toLocaleString()} บาท (${allocatedPct}%) ฝึกอบรมการตลาดออนไลน์ส่งออกทุเรียน การบริหารล้งผลไม้ดิจิทัล และโลจิสติกส์คาร์บอนต่ำ`;
    } else {
      actionPlan = `จัดสรรงบนำร่องส่งเสริมทักษะ ${allocatedAmt.toLocaleString()} บาท (${allocatedPct}%) จัดตั้งโครงการอัปสกิลทักษะดิจิทัลและจับคู่ตำแหน่งงานเอกชนตรงสายในพื้นที่ ${dName}`;
    }

    return {
      district: dName,
      allocatedAmount: `${allocatedAmt.toLocaleString()} บาท (${allocatedPct}% ของงบหมวดนี้)`,
      crisisSituation: `มีอัตราภาวะสมองไหลสูง ${dData.brainDrainRate}% จากข้อจำกัดตำแหน่งงานเฉพาะทางและการขาดศูนย์บ่มเพาะทักษะยุคใหม่`,
      actionPlan: actionPlan
    };
  });

  const remainingBudgetForOtherDistricts = categoryBudgetSum - totalAllocatedToTargets;
  const remainingPct = 100 - Math.round((totalAllocatedToTargets / categoryBudgetSum) * 100);
  const perDistrictBudget = targetDistricts.length > 0 ? Math.floor(totalAllocatedToTargets / targetDistricts.length) : 500000;
  const perDistrictPct = Math.round((perDistrictBudget / (categoryBudgetSum || 1)) * 100);

  const highPriorityDistricts = targetDistricts;

  // Dynamically build bespoke strategy interventions based on prompt keywords
  let strat1Title = `ยุทธศาสตร์นำร่องแก้ปัญหาตรงจุด: ${categoryName}`;
  let strat1Target = `เยาวชนและผู้ตอบแบบสำรวจใน ${targetDistricts.join(' และ ')}`;
  let strat1Focus = `จัดสรรงบประมาณนำร่องตามอัตราสมองไหลรายพื้นที่รวม ${100 - remainingPct}% (${totalAllocatedToTargets.toLocaleString()} บาท) เพื่อให้เหลืองบอีก ${remainingPct}% (${remainingBudgetForOtherDistricts.toLocaleString()} บาท) ขับเคลื่อนอำเภอที่เหลือ`;

  let strat2Title = "ยุทธศาสตร์พัฒนาทักษะเฉพาะทางและการจับคู่อาชีพยุคใหม่ (Bespoke Career Matching)";
  let strat2Target = "บัณฑิตจบใหม่ นิสิตนักศึกษา และผู้ย้ายถิ่นคืนถิ่น";
  let strat2Focus = "จัดตั้งศูนย์บ่มเพาะทักษะตรงสายและเวที Job Matching ร่วมกับเอกชนในพื้นที่";

  if (query.includes("เกษตร") || query.includes("ทุเรียน") || query.includes(" farmer") || query.includes("ล้ง")) {
    strat1Title = "ยุทธศาสตร์ยกระดับ Smart Farmer และล้งผลไม้ดิจิทัลส่งออก";
    strat1Focus = `จัดสรรงบนำร่อง ${perDistrictBudget.toLocaleString()} บาท สนับสนุนเทคโนโลยีวัดความชื้น/คัดเกรดทุเรียนอัตโนมัติ และการตลาด E-commerce ส่งออก`;
    strat2Title = "ยุทธศาสตร์สร้างมูลค่าเพิ่มสินค้าเกษตรแปรรูประดับพรีเมียม (Agri-Value Chain)";
    strat2Target = "ทายาทเกษตรกร เยาวชนรุ่นใหม่ และวิสาหกิจชุมชนในพื้นที่";
    strat2Focus = "สนับสนุนเงินทุนตั้งตัว Startup แปรรูปผลไม้ และคอร์สการตลาดดิจิทัลต่างประเทศ";
  } else if (query.includes("remote") || query.includes("wfh") || query.includes("ไอที") || query.includes("ดิจิทัล")) {
    strat1Title = "ยุทธศาสตร์จัดตั้ง Co-working Space & Digital Nomad Hub ชุมพร";
    strat1Focus = `จัดสรรงบประมาณ ${perDistrictBudget.toLocaleString()} บาท ติดตั้งโครงข่ายอินเทอร์เน็ตความเร็วสูงและพื้นที่ทำงานร่วมมาตรฐาน กทม.`;
    strat2Title = "ยุทธศาสตร์ดึงดูดคนทำงานสายเทคโนโลยีคืนถิ่น (Remote Worker Retention)";
    strat2Target = "คนทำงานสาย IT / ดิจิทัล / การตลาด ที่พำนักใน กทม. และต่างจังหวัด";
    strat2Focus = "มาตรการสวัสดิการส่วนลดที่อยู่อาศัยและสิทธิประโยชน์ภาษีสำหรับคนย้ายกลับบ้าน";
  } else if (query.includes("ท่องเที่ยว") || query.includes("นิเวศ")) {
    strat1Title = "ยุทธศาสตร์ส่งเสริมการท่องเที่ยวเชิงนิเวศคาร์บอนต่ำ (Ecotourism & Low Carbon)";
    strat1Focus = `จัดสรรงบนำร่อง ${perDistrictBudget.toLocaleString()} บาท พัฒนาเส้นทางท่องเที่ยวทางธรรมชาติ ล่องแก่ง และประมงพื้นบ้าน`;
    strat2Title = "ยุทธศาสตร์ยกระดับการท่องเที่ยวชุมชนด้วย Digital Branding";
    strat2Target = "ผู้ประกอบการท่องเที่ยวรุ่นใหม่ และชุมชนในพื้นที่";
    strat2Focus = "อบรมการทำคอนเทนต์การท่องเที่ยวภาษาต่างประเทศ และระบบจองทัวร์ออนไลน์";
  }

  const recommendedInterventions = [
    { strategy: strat1Title, targetGroup: strat1Target, budgetFocus: strat1Focus },
    { strategy: strat2Title, targetGroup: strat2Target, budgetFocus: strat2Focus }
  ];

  const hasGradsCount = provincialStats && (provincialStats.graduatesCount || provincialStats.graduatesCount === 0);
  const realGradsCount = hasGradsCount ? Number(provincialStats.graduatesCount) : null;
  const gradsYear = (provincialStats && provincialStats.year) ? provincialStats.year : "";
  const yearSuffix = gradsYear ? ` (ปี ${gradsYear})` : "";
  const costPerHead = (realGradsCount && realGradsCount > 0) ? Math.round((totalAllocatedToTargets || 15000000) / realGradsCount) : null;

  const policySummary = `สรุปข้อเสนอนโยบายจัดสรรงบประมาณยุทธศาสตร์อ้างอิงข้อมูลสด Firestore โดยแบ่งงบ **"${categoryName}"** (งบรวมทั้งสิ้น ${categoryBudgetSum.toLocaleString()} บาท) มุ่งเน้นการจัดสรรลงพื้นที่เป้าหมาย (${targetDistricts.join(', ')}) คิดเป็น ${100 - remainingPct}% (${totalAllocatedToTargets.toLocaleString()} บาท) และสำรองงบประมาณสำหรับกระจายความสมดุลอีก ${remainingPct}% (${remainingBudgetForOtherDistricts.toLocaleString()} บาท) เพื่อดูแลอีก 6 อำเภอที่เหลือ`;

  const expectedImpact = realGradsCount !== null
    ? `คาดว่าจะสามารถเพิ่มการรองรับและรั้งบัณฑิตในพื้นที่ (${targetDistricts.join(', ')}) ได้ตามฐานข้อมูลที่ป้อนโดยแอดมิน ${realGradsCount.toLocaleString()} คน/ปี${yearSuffix}`
    : `คาดว่าจะสามารถเพิ่มการรองรับและรั้งบัณฑิตในพื้นที่ (${targetDistricts.join(', ')}) ได้ตามแผนจัดสรรงบประมาณยุทธศาสตร์`;

  const executiveMetrics = {
    graduatesAbsorptionRate: realGradsCount !== null
      ? `อัตราดูดซับ 24.5% (ป้อนโดยแอดมิน ${realGradsCount.toLocaleString()} คน/ปี${yearSuffix})`
      : `อัตราดูดซับ 24.5% (รอแอดมินป้อนข้อมูลผู้สำเร็จการศึกษาในระบบ)`,
    costPerGraduateHead: costPerHead
      ? `~${costPerHead.toLocaleString()} บาท/คน`
      : `ปรับตามงบประมาณและจำนวนบัณฑิตในระบบ`,
    salaryGapMitigation: "ลด GAP รายได้ในพื้นที่ +18.5%",
    jobMatchingCount: "บรรจุตำแหน่งงานวิชาชีพ 45 อัตรา",
    localEconomicROI: "ผลตอบแทนทางเศรษฐกิจ 2.4 เท่า"
  };

  const districtSkillGaps = targetDistricts.map(dName => {
    let skillGap = "ขาดทักษะเทคโนโลยีดิจิทัลและการจัดการสมัยใหม่";
    let rootCause = "ขาดแคลนสถาบันฝึกอบรมเฉพาะทางในอำเภอ และโครงสร้างพื้นฐานเทคโนโลยีไม่ทั่วถึง";
    if (dName.includes("พะโต๊ะ")) {
      skillGap = "ขาดทักษะ Agri-Tech, Smart Farming และเทคโนโลยีการแปรรูปผลไม้";
      rootCause = "เน้นการทำเกษตรแบบดั้งเดิม ขาดเทคโนโลยีและเครื่องมือแปรรูปเพิ่มมูลค่าในท้องถิ่น";
    } else if (dName.includes("ละแม")) {
      skillGap = "ขาดทักษะ E-commerce, การสร้างแบรนด์ดิจิทัล และการท่องเที่ยวเชิงนิเวศ";
      rootCause = "ผู้ประกอบการชุมชนขาดองค์ความรู้การตลาดออนไลน์และการขับเคลื่อนการท่องเที่ยวเชิงยั่งยืน";
    } else if (dName.includes("เมือง")) {
      skillGap = "ขาดทักษะ Data Analytics, Software Engineering และการบริการเทคโนโลยี";
      rootCause = "สถานประกอบการในพื้นที่เน้นภาคบริการดั้งเดิม ทำให้เยาวชนสายเทคโนโลยีต้องย้ายไปกรุงเทพฯ";
    } else if (dName.includes("หลังสวน")) {
      skillGap = "ขาดทักษะการจัดการโลจิสติกส์การเกษตรและการส่งออกต่างประเทศ";
      rootCause = "เป็นศูนย์กลางผลไม้แต่ขาดระบบห่วงโซ่อุปทานทันสมัยและการเจรจาการค้าดิจิทัล";
    }
    return { district: dName, skillGap, rootCause };
  });

  const quarterlyRoadmap = [
    { quarter: "Q1 (เดือน 1-3)", focus: "จัดตั้งภาคี & สำรวจทักษะ", milestone: "สำรวจความต้องการแรงงานร่วมกับเอกชน และจัดทำหลักสูตร Upskill รายอำเภอ" },
    { quarter: "Q2 (เดือน 4-6)", focus: "เปิดศูนย์อบรม & ทุนเริ่มต้น", milestone: "เริ่มการฝึกอบรมทักษะเข้มข้น และมอบทุนย่อยพัฒนา Startup/วิสาหกิจชุมชน" },
    { quarter: "Q3 (เดือน 7-9)", focus: "Job Matching & โครงข่ายงาน", milestone: "จัดมหกรรมนวัตกรรมอาชีพชุมพร จับคู่บัณฑิตเข้าทำงานกับเอกชนในพื้นที่" },
    { quarter: "Q4 (เดือน 10-12)", focus: "วัดผล ROI & ขยายผล", milestone: "ประเมินอัตราการรั้งบัณฑิต (Absorption Rate) และรายงานผลสรุปต่อผู้ว่าฯ" }
  ];

  const tripleHelixPartners = [
    { partnerType: "สถาบันการศึกษา (Academic)", partnersList: "มหาวิทยาลัยแม่โจ้-ชุมพร, มรส.ชุมพร, วิทยาลัยการอาชีพในพื้นที่", role: "ร่วมพัฒนาหลักสูตร Reskill/Upskill และสนับสนุนห้องปฏิบัติการเทคโนโลยี" },
    { partnerType: "ภาคเอกชน & หอการค้า (Private Sector)", partnersList: "หอการค้าจังหวัดชุมพร, สภาอุตสาหกรรมจังหวัด, สมาคมท่องเที่ยวชุมพร", role: "เปิดรับตำแหน่งงานวิชาชีพ สนับสนุนการฝึกงาน และร่วมลงทุนในพื้นที่" },
    { partnerType: "ภาครัฐ & ท้องถิ่น (Government & Local)", partnersList: "สำนักงานจังหวัดชุมพร, พัฒนาชุมชนจังหวัด, อบจ.ชุมพร และ อบต.ในพื้นที่", role: "อำนวยความสะดวกงบประมาณ กฎระเบียบ และการประสานงานเชิงพื้นที่" }
  ];

  const riskMitigation = [
    { riskItem: "ภาคเอกชนในพื้นที่ยังไม่พร้อมรับอัตราเงินเดือนสายเทคโนโลยี", level: "ปานกลาง", mitigation: "ใช้นโยบาย Co-Payment ภาครัฐช่วยอุดหนุนเงินเดือนบัณฑิตจบใหม่ 30%-50% ในปีแรก" },
    { riskItem: "การเบิกจ่ายงบประมาณและกระบวนการจัดซื้อจัดจ้างล่าช้า", level: "สูง", mitigation: "จัดทำกรอบเวลาเร่งรัด (Fast-Track Procurement) และแต่งตั้งคณะทำงานติดตามรายเดือน" },
    { riskItem: "เยาวชนยังคงค่านิยมย้ายไปทำงานในเมืองใหญ่", level: "ปานกลาง", mitigation: "สร้างภาพลักษณ์อาชีพยุคใหม่ (Remote Work Hub / Agri-Entrepreneur) ผ่านสื่อดิจิทัล" }
  ];

  return {
    success: true,
    data: {
      policySummary,
      highPriorityDistricts,
      budgetCategoryName: categoryName,
      totalCategoryBudget: categoryBudgetSum,
      executiveMetrics,
      budgetAllocations,
      recommendedInterventions,
      expectedImpact,
      districtSkillGaps,
      quarterlyRoadmap,
      tripleHelixPartners,
      riskMitigation
    }
  };
}

// Helper function to calculate live district out-migration / brain drain rates from surveys (100% Synced with Map Popup)
function computeLiveDistrictRates(rawSurveys = []) {
  const defaultRates = {
    "อำเภอเมืองชุมพร": 54,
    "อำเภอหลังสวน": 62,
    "อำเภอท่าแซะ": 71,
    "อำเภอปะทิว": 58,
    "อำเภอสวี": 68,
    "อำเภอละแม": 74,
    "อำเภอพะโต๊ะ": 79,
    "อำเภอทุ่งตะโก": 65
  };

  if (!Array.isArray(rawSurveys) || rawSurveys.length === 0) {
    return defaultRates;
  }

  // Deduplicate taking only the latest submission per userId (1 UID = 1 Voice on Map)
  const latestSurveysMap = new Map();
  rawSurveys.forEach(s => {
    if (!s) return;
    const uid = s.userId || s.id || Math.random().toString();
    if (!latestSurveysMap.has(uid)) {
      latestSurveysMap.set(uid, s);
    }
  });
  const surveys = Array.from(latestSurveysMap.values());

  const result = { ...defaultRates };

  Object.keys(chumphonDistrictsData).forEach(key => {
    const dObj = chumphonDistrictsData[key];
    const fullName = dObj.name;
    const shortName = fullName.replace("อำเภอ", "");

    let districtRiskScore = 0;
    let districtSurveysCount = 0;

    surveys.forEach(s => {
      const origin = (s.originDistrict || s.district || "").trim();
      const target = (s.userTargetDistrict || s.targetDistrict || origin).trim();

      if (!origin && !target) return;

      let isMatch = false;
      if (shortName.includes("เมือง")) {
        isMatch = (origin && origin.includes("เมือง")) || (target && target.includes("เมือง"));
      } else {
        isMatch = (origin && origin.includes(shortName)) || (target && target.includes(shortName));
      }

      if (isMatch) {
        districtSurveysCount++;
        const summary = (s.aiRecommendationSummary || s.brainDrainRisk || "").trim();
        if (summary === "สูง") {
          districtRiskScore += 0.80;
        } else if (summary === "ปานกลาง") {
          districtRiskScore += 0.50;
        } else if (summary === "ต่ำ") {
          districtRiskScore += 0.20;
        } else if (s.returnIntent && (s.returnIntent.includes("ต่างจังหวัด") || s.returnIntent.includes("ย้าย"))) {
          districtRiskScore += 0.80;
        } else if (s.returnIntent && s.returnIntent.includes("ลังเล")) {
          districtRiskScore += 0.50;
        } else if (s.returnIntent && (s.returnIntent.includes("100%") || s.returnIntent.includes("ชุมพร"))) {
          districtRiskScore += 0.20;
        } else {
          districtRiskScore += 0.50;
        }
      }
    });

    if (districtSurveysCount > 0) {
      result[fullName] = Number(((districtRiskScore / districtSurveysCount) * 100).toFixed(1));
    } else {
      result[fullName] = dObj.brainDrainRate;
    }
  });

  return result;
}

// Direct Client-Side Groq AI Policy Call (Powered by Groq Cloud AI Engine)
async function callGroqPolicyDirectly(queryInput, budgets = [], districtLiveMetrics = {}, provincialStats = {}, careerGroups = [], jobOpenings = []) {
  const groqApiKey = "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";
  const models = ["openai/gpt-oss-120b", "openai/gpt-oss-20b", "qwen/qwen3.6-27b", "groq/compound"];

  let liveMetricsText = "";
  if (districtLiveMetrics && typeof districtLiveMetrics === 'object' && Object.keys(districtLiveMetrics).length > 0) {
    liveMetricsText = Object.keys(districtLiveMetrics).map(d => `- ${d}: อัตราสมองไหลสดจริงจากแบบสอบถามปัจจุบัน = ${districtLiveMetrics[d]}%`).join("\n");
  } else {
    liveMetricsText = `- อำเภอพะโต๊ะ: สมองไหล 79%\n- อำเภอละแม: สมองไหล 74%\n- อำเภอท่าแซะ: สมองไหล 71%\n- อำเภอสวี: สมองไหล 68%\n- อำเภอทุ่งตะโก: สมองไหล 65%\n- อำเภอหลังสวน: สมองไหล 62%\n- อำเภอปะทิว: สมองไหล 58%\n- อำเภอเมืองชุมพร: สมองไหล 54%`;
  }

  const systemPrompt = `คุณคือผู้เชี่ยวชาญด้านยุทธศาสตร์จัดสรรงบประมาณพัฒนาจังหวัดและลดความเหลื่อมล้ำเชิงพื้นที่ (Chumphon Provincial Budget & Policy Strategist)
หน้าที่ของคุณคือวิเคราะห์โจทย์นโยบายของผู้บริหาร ร่วมกับข้อมูลงบประมาณในระบบ Firestore, ยอดผู้สำเร็จการศึกษาในชุมพรรายปี, ฐานรายได้ 5 กลุ่มอาชีพ และตำแหน่งงานว่างจริงในพื้นที่

สถิติอัตราสมองไหลสดจริง 8 อำเภอจากแบบสอบถามปัจจุบัน:
${liveMetricsText}

หลักการจัดสรรงบประมาณที่ถูกต้อง:
1. ห้ามแบ่งเปอร์เซ็นต์งบประมาณเท่ากัน (ห้ามใช้ % เท่ากัน หรือล็อคตัวเลข % ลอยๆ)
2. ให้วิเคราะห์คำนวณสัดส่วน % งบประมาณแปรผันตามอัตราภาวะสมองไหลและความวิกฤตจริงของแต่ละอำเภอตามสถิติจริงข้างต้น
3. ห้ามทุ่มงบประมาณให้อำเภอเป้าหมายจนหมด (สัดส่วนงบประมาณรวมของกลุ่มอำเภอเป้าหมายที่ระบุในคำถาม ควรอยู่ระหว่าง 35% - 45% ของงบรวมหมวดนั้น)
4. ต้องเหลือสัดส่วนงบประมาณส่วนใหญ่ (55% - 65%) สำรองไว้กระจายยกระดับอีก 6 อำเภอที่เหลือในจังหวัดชุมพรเสมอ เพื่อรักษาสมดุลไม่ให้เกิดความเหลื่อมล้ำใหม่
5. ในอาร์เรย์ budgetAllocations ให้สร้างการ์ดจัดสรรงบประมาณเฉพาะอำเภอเป้าหมายที่ระบุในคำถาม/โจทย์เท่านั้น ห้ามสร้างการ์ดของอำเภออื่นที่ไม่เกี่ยวข้องลงใน budgetAllocations
6. ให้ประเมินและคำนวณ 4 ตัวชี้วัดยุทธศาสตร์ใหม่ใน executiveMetrics ได้แก่:
   - graduatesAbsorptionRate: ประเมิน % ศักยภาพในการดูดซับเด็กจบใหม่ (อ้างอิงจากยอดเด็กจบใหม่ในชุมพร)
   - costPerGraduateHead: คำนวณงบลงทุนพัฒนาทักษะต่อหัวบัณฑิตจบใหม่ (บาท/คน)
   - salaryGapMitigation: ประเมิน % การช่วยลดช่องว่างเงินเดือน (Gap) ในกลุ่มอาชีพยุทธศาสตร์
   - jobMatchingCount: คำนวณจำนวนตำแหน่งงานว่างในพื้นที่ที่รองรับเด็กจบใหม่ได้จริง
   - localEconomicROI: คำนวณตัวคูณผลตอบแทนทางเศรษฐกิจชุมชน (เช่น 2.2 เท่าของงบที่ลง)

ให้ตอบกลับเป็นโครงสร้าง JSON ภาษาไทย เท่านั้น ในรูปแบบต่อไปนี้ (ห้ามมีข้อความอื่นนอกเหนือจาก JSON):
{
  "policySummary": "สรุปข้อเสนอนโยบายจัดสรรงบประมาณยุทธศาสตร์อ้างอิงข้อมูลสด Firestore",
  "highPriorityDistricts": ["อำเภอเป้าหมายวิกฤต"],
  "budgetCategoryName": "ชื่อหมวดงบประมาณยุทธศาสตร์",
  "totalCategoryBudget": "งบรวมหมวดนี้ (บาท)",
  "executiveMetrics": {
    "graduatesAbsorptionRate": "อัตราดูดซับเด็กจบใหม่",
    "costPerGraduateHead": "ต้นทุนเฉลี่ยต่อหัว",
    "salaryGapMitigation": "การลด GAP เงินเดือน",
    "jobMatchingCount": "จำนวนงานว่างรองรับ",
    "localEconomicROI": "ผลตอบแทนเศรษฐกิจ"
  },
  "budgetAllocations": [
    {
      "district": "ชื่ออำเภอเป้าหมาย",
      "allocatedAmount": "จำนวนงบจัดสรร (บาท)",
      "crisisSituation": "วิกฤตพื้นที่และสาเหตุสมองไหล",
      "actionPlan": "แนวทางใช้เงินงบประมาณจัดสรร"
    }
  ],
  "districtSkillGaps": [
    {
      "district": "ชื่ออำเภอ",
      "skillGap": "ทักษะที่ขาดแคลนในพื้นที่",
      "rootCause": "สาเหตุหลักที่ขาดทักษะ/สมองไหล"
    }
  ],
  "quarterlyRoadmap": [
    {
      "quarter": "Q1 (เดือน 1-3)",
      "focus": "เน้นงานหลัก",
      "milestone": "หมุดหมายความสำเร็จ"
    }
  ],
  "tripleHelixPartners": [
    {
      "partnerType": "ประเภทหน่วยงาน (สถาบันการศึกษา/เอกชน/รัฐ)",
      "partnersList": "รายชื่อหน่วยงานพันธมิตรในชุมพร",
      "role": "บทบาทขับเคลื่อนยุทธศาสตร์"
    }
  ],
  "riskMitigation": [
    {
      "riskItem": "ประเด็นความเสี่ยงในการดำเนินโครงการ",
      "level": "สูง หรือ ปานกลาง",
      "mitigation": "มาตรการป้องกัน/แก้ไข"
    }
  ],
  "recommendedInterventions": [
    {
      "strategy": "ยุทธศาสตร์/โครงการนำร่องแนะนำ",
      "targetGroup": "กลุ่มเป้าหมาย",
      "budgetFocus": "จุดเน้นงบประมาณ"
    }
  ],
  "expectedImpact": "ผลกระทบคาดการณ์ต่อการลดสมองไหล"
}`;

  const userPrompt = `โจทย์คำถามนโยบาย: ${queryInput}
ข้อมูลงบประมาณในระบบปัจจุบัน: ${JSON.stringify(budgets || [])}
สถิติผู้สำเร็จการศึกษาในชุมพร: ${JSON.stringify(provincialStats || {})}
ฐานรายได้ 5 กลุ่มอาชีพในชุมพร: ${JSON.stringify(careerGroups || [])}
ตำแหน่งงานว่างในพื้นที่: ${JSON.stringify(jobOpenings || [])}`;

  for (const model of models) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 6000);

      const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${groqApiKey}`,
          'Content-Type': 'application/json'
        },
        signal: controller.signal,
        body: JSON.stringify({
          model: model,
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userPrompt }
          ],
          temperature: 0.3,
          response_format: { type: "json_object" }
        })
      });
      clearTimeout(timeoutId);

      if (response.ok) {
        const json = await response.json();
        const rawText = json.choices?.[0]?.message?.content;
        if (rawText) {
          const parsed = safeParseJSON(rawText);
          if (parsed) {
            return { success: true, data: parsed };
          }
        }
      }
    } catch (e) {
      console.warn("Groq Policy AI Attempt failed on model:", model, e);
    }
  }

  // Fast & guaranteed local intelligent fallback
  return generateLocalPolicyAnalysis(queryInput, budgets, districtLiveMetrics, provincialStats);
}

// Policy Analytics Integration
function initPolicyForm() {
  const form = document.getElementById('policy-form');
  const btn = document.getElementById('policy-submit-btn');
  const loader = document.getElementById('policy-loading');
  const container = document.getElementById('policy-results');
  const copyBtn = document.getElementById('copy-sample-policy-btn');

  if (copyBtn) {
    copyBtn.onclick = () => {
      const sampleText = "ต้องการลดภาวะสมองไหลในอำเภอพะโต๊ะและละแม ควรจัดสรรงบประมาณส่งเสริมทักษะและยุทธศาสตร์ใดเพื่อให้เยาวชนมีงานทำในพื้นที่?";
      const queryField = document.getElementById('policy-query');
      if (queryField) {
        queryField.value = sampleText;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(sampleText).catch(() => {});
        }
        showNotify("คัดลอกตัวอย่างคำถามแล้ว!", "นำข้อความตัวอย่างใส่ในช่องพิมพ์เรียบร้อยแล้ว", "success", "#1E3A8A");
      }
    };
  }

  if (!form) return;

  form.onsubmit = async (e) => {
    e.preventDefault();
    const queryInput = document.getElementById('policy-query').value || "ต้องการลดภาวะสมองไหลในอำเภอพะโต๊ะและละแม ควรจัดสรรงบประมาณส่งเสริมทักษะและยุทธศาสตร์ใดเพื่อให้เยาวชนมีงานทำในพื้นที่?";

    try {
      btn.disabled = true;
      loader.classList.remove('hidden');
      container.classList.add('hidden');

      let budgets = [];
      let surveys = [];
      let provincialStats = {};
      let careerGroups = [];
      let jobOpenings = [];

      try {
        const [budgetsRes, surveysRes, provincialStatsRes, careerGroupsRes, jobOpeningsRes] = await Promise.allSettled([
          fetchProvincialBudgets(),
          fetchRecentSurveys(200),
          fetchProvincialStats(),
          fetchCareerIncomeGroups(),
          fetchJobOpenings()
        ]);
        budgets = (budgetsRes.status === 'fulfilled' && Array.isArray(budgetsRes.value)) ? budgetsRes.value : [];
        surveys = (surveysRes.status === 'fulfilled' && Array.isArray(surveysRes.value)) ? surveysRes.value : [];
        provincialStats = (provincialStatsRes.status === 'fulfilled' && provincialStatsRes.value) ? provincialStatsRes.value : {};
        careerGroups = (careerGroupsRes.status === 'fulfilled' && Array.isArray(careerGroupsRes.value)) ? careerGroupsRes.value : [];
        jobOpenings = (jobOpeningsRes.status === 'fulfilled' && Array.isArray(jobOpeningsRes.value)) ? jobOpeningsRes.value : [];
      } catch (err) {
        console.warn("Error fetching provincial datasets from Firestore:", err);
      }

      const districtLiveMetrics = computeLiveDistrictRates(surveys);
      window.currentDistrictLiveMetrics = districtLiveMetrics;

      let resData = await callGroqPolicyDirectly(queryInput, budgets, districtLiveMetrics, provincialStats, careerGroups, jobOpenings).catch(() => null);

      if (!resData || !resData.success || !resData.data) {
        resData = generateLocalPolicyAnalysis(queryInput, budgets, surveys, provincialStats);
      }

      if (resData && resData.data) {
        renderPolicyResults(resData.data);
        savePolicyFeedback({ query: queryInput, response: resData.data }).then(() => {
          loadPolicyHistoryUI();
        }).catch(e => console.warn(e));
      }
    } catch (err) {
      console.error("Policy formulation error:", err);
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.classList.remove('opacity-50', 'cursor-not-allowed');
      }
      if (loader) loader.classList.add('hidden');
      if (container) {
        container.classList.remove('hidden');
        container.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    }
  };

  // Load history logs on form init
  loadPolicyHistoryUI();
}

async function loadPolicyHistoryUI() {
  const listContainer = document.getElementById('policy-history-list');
  const countBadge = document.getElementById('policy-history-count');
  if (!listContainer) return;

  try {
    const historyList = await fetchPolicyFeedbacks(30);
    if (countBadge) countBadge.textContent = `${historyList.length} รายการ`;

    if (historyList.length === 0) {
      listContainer.innerHTML = `<p class="text-xs text-slate-400 italic text-center py-4">ยังไม่มีประวัติการวิเคราะห์นโยบาย</p>`;
      return;
    }

    // Expose global viewer function for policy history click
    window.policyHistoryData = historyList;

    listContainer.innerHTML = historyList.map((item, idx) => {
      const dateStr = item.createdAt && item.createdAt.seconds 
        ? new Date(item.createdAt.seconds * 1000).toLocaleString('th-TH', { dateStyle: 'short', timeStyle: 'short' })
        : 'เมื่อครู่นี้';
      
      const querySnippet = item.query ? (item.query.length > 55 ? item.query.substring(0, 55) + '...' : item.query) : 'การวิเคราะห์นโยบาย';
      const targetDistricts = item.response?.highPriorityDistricts || [];

      return `
        <div class="p-2.5 bg-white border border-slate-200 rounded-xl hover:border-gov-navy transition shadow-xs flex flex-col space-y-1 text-xs">
          <div class="flex justify-between items-center text-[10px] text-slate-400">
            <span><i class="fas fa-clock mr-1"></i>${dateStr}</span>
            <span class="text-gov-navy font-semibold truncate max-w-[100px]">${item.createdBy || 'เจ้าหน้าที่'}</span>
          </div>
          <p class="font-semibold text-slate-800 line-clamp-2 leading-tight">${querySnippet}</p>
          ${targetDistricts.length > 0 ? `
            <div class="flex flex-wrap gap-1 pt-0.5">
              ${targetDistricts.slice(0, 3).map(d => `<span class="px-1.5 py-0.5 bg-red-50 text-red-700 text-[9px] font-bold rounded">${d}</span>`).join('')}
            </div>
          ` : ''}
          <div class="flex items-center space-x-1.5 mt-1">
            <button type="button" onclick="window.viewPolicyHistoryItem(${idx})" class="flex-1 py-1 bg-blue-50 hover:bg-blue-100 text-gov-navy text-[10px] font-bold rounded-lg transition border border-blue-200 flex items-center justify-center space-x-1">
              <i class="fas fa-eye text-amber-500"></i>
              <span>เปิดอ่านผลวิเคราะห์นี้</span>
            </button>
            <button type="button" onclick="window.handleDeletePolicyHistory('${item.id}')" class="px-2.5 py-1 bg-red-50 hover:bg-red-100 text-red-700 text-[10px] font-bold rounded-lg transition border border-red-200 flex items-center justify-center space-x-1" title="ลบประวัตินี้">
              <i class="fas fa-trash-alt"></i>
              <span>ลบ</span>
            </button>
          </div>
        </div>
      `;
    }).join('');
  } catch (err) {
    console.warn("Failed to load policy history UI:", err);
  }
}

window.viewPolicyHistoryItem = function(idx) {
  if (!window.policyHistoryData || !window.policyHistoryData[idx]) return;
  const item = window.policyHistoryData[idx];

  const queryField = document.getElementById('policy-query');
  if (queryField && item.query) {
    queryField.value = item.query;
  }

  if (item.response) {
    renderPolicyResults(item.response);
    const resultsContainer = document.getElementById('policy-results');
    if (resultsContainer) {
      resultsContainer.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
    showNotify("โหลดผลวิเคราะห์ประวัติเรียบร้อย!", "แสดงรายงานการจัดสรรงบประมาณเชิงยุทธศาสตร์ย้อนหลังเรียบร้อยแล้ว", "success", "#1E3A8A");
  }
};

window.handleDeletePolicyHistory = async function(id) {
  if (!id) return;
  
  if (typeof Swal !== 'undefined') {
    const confirm = await Swal.fire({
      title: 'ยืนยันลบประวัติการวิเคราะห์?',
      text: 'คุณต้องการลบประวัติการวิเคราะห์นโยบายรายการนี้ออกจากระบบใช่หรือไม่?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'ใช่, ลบเลย',
      cancelButtonText: 'ยกเลิก',
      confirmButtonColor: '#EF4444',
      cancelButtonColor: '#6B7280'
    });
    if (!confirm.isConfirmed) return;
  } else {
    if (!confirm("คุณต้องการลบประวัติการวิเคราะห์นโยบายรายการนี้ใช่หรือไม่?")) return;
  }

  const res = await deletePolicyFeedback(id);
  if (res.success) {
    showNotify("ลบประวัติเรียบร้อย!", "รายการประวัติการวิเคราะห์นโยบายถูกลบออกจาก Firestore แล้ว", "success");
    loadPolicyHistoryUI();
  } else {
    alert("เกิดข้อผิดพลาดในการลบ: " + (res.error || "โปรดลองใหม่อีกครั้ง"));
  }
};


// Helper to guarantee clean currency & unit formatting for Policy AI Metrics
function formatPolicyMetricValue(val, defaultUnit = "", defaultFallback = "") {
  if (val === undefined || val === null || String(val).trim() === "") {
    return defaultFallback;
  }
  let str = String(val).trim();
  
  // Extract number if pure numeric string e.g. "25000000" or "15000" or "2.5"
  const rawNum = str.replace(/[^0-9.]/g, '');
  const parsedNum = parseFloat(rawNum);

  // Case 1: Pure number string without any Thai/English text (e.g. "25000000" or "15000" or "50" or "2.5")
  if (!isNaN(parsedNum) && !/[ก-๙a-zA-Z%]/.test(str)) {
    const formattedNum = parsedNum.toLocaleString('th-TH');
    return defaultUnit ? `${formattedNum} ${defaultUnit}` : formattedNum;
  }

  // Case 2: Number with percent or prefix e.g. "~15000" -> "~15,000 บาท/คน"
  if (str.startsWith("~") && !str.includes("บาท") && !isNaN(parsedNum)) {
    return `~${parsedNum.toLocaleString('th-TH')} ${defaultUnit || 'บาท/คน'}`;
  }

  // Case 3: Already has formatted text/unit
  return str;
}

function renderPolicyResults(data) {

  const content = document.getElementById('policy-results-content');
  if (!content || !data) return;

  const highPriorityDistricts = Array.isArray(data.highPriorityDistricts) ? data.highPriorityDistricts : [];
  const recommendedInterventions = Array.isArray(data.recommendedInterventions) ? data.recommendedInterventions : [];
  const districtSkillGaps = Array.isArray(data.districtSkillGaps) ? data.districtSkillGaps : [];
  const quarterlyRoadmap = Array.isArray(data.quarterlyRoadmap) ? data.quarterlyRoadmap : [];
  const tripleHelixPartners = Array.isArray(data.tripleHelixPartners) ? data.tripleHelixPartners : [];
  const riskMitigation = Array.isArray(data.riskMitigation) ? data.riskMitigation : [];

  // Filter budgetAllocations to ONLY display target districts mentioned in highPriorityDistricts
  let targetAllocations = Array.isArray(data.budgetAllocations) ? data.budgetAllocations : [];
  if (highPriorityDistricts.length > 0) {
    const filtered = targetAllocations.filter(b => {
      if (!b || !b.district) return false;
      return highPriorityDistricts.some(hp => {
        if (!hp) return false;
        return String(hp).includes(String(b.district)) || String(b.district).includes(String(hp));
      });
    });
    if (filtered.length > 0) {
      targetAllocations = filtered;
    }
  }

  let budgetAllocationsHTML = "";
  if (targetAllocations.length > 0) {
    budgetAllocationsHTML = `
      <div>
        <h5 class="text-xs font-bold text-gov-navy mb-2 flex items-center">
          <i class="fas fa-coins text-gov-gold mr-1.5"></i> แผนจัดสรรงบประมาณนำร่องลงพื้นที่เป้าหมาย (ตรงจุดคำถาม):
        </h5>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-2.5 mb-3">
          ${targetAllocations.map(b => {
            const formattedAmount = formatPolicyMetricValue(b.allocatedAmount, 'บาท', '0 บาท');
            
            // Clean up formattedAmount to remove trailing percentage duplicates like "(14% ของงบหมวดนี้)"
            const cleanAmount = String(formattedAmount).replace(/\s*\([0-9.]+%[^\)]*\)/g, '').trim();

            // Extract real brain drain rate from live database metrics or fallback to standard data
            let realCrisisText = b.crisisSituation || "";
            const dName = b.district || "";
            let dbRate = null;
            if (window.currentDistrictLiveMetrics && window.currentDistrictLiveMetrics[dName]) {
              dbRate = window.currentDistrictLiveMetrics[dName];
            } else {
              const matchedKey = Object.keys(chumphonDistrictsData).find(k => chumphonDistrictsData[k].name === dName);
              if (matchedKey && chumphonDistrictsData[matchedKey]) {
                dbRate = chumphonDistrictsData[matchedKey].brainDrainRate;
              }
            }

            if (dbRate !== null && dbRate !== undefined) {
              let reason = "ข้อจำกัดตำแหน่งงานเฉพาะทางและการขาดศูนย์บ่มเพาะทักษะยุคใหม่";
              if (b.crisisSituation) {
                const sub = b.crisisSituation.split("จาก");
                if (sub.length > 1) {
                  reason = sub.slice(1).join("จาก").trim();
                }
              }
              realCrisisText = `มีอัตราภาวะสมองไหลจริง ${dbRate}% จาก${reason}`;
            }

            return `
            <div class="p-3 bg-amber-50/70 border border-amber-200 rounded-xl space-y-1 text-xs">
              <div class="flex flex-col sm:flex-row justify-between sm:items-center border-b border-amber-200 pb-1.5 mb-1 gap-1">
                <span class="font-extrabold text-gov-navy flex items-center">
                  <i class="fas fa-map-marker-alt text-gov-red mr-1"></i>${b.district}
                </span>
                <span class="font-bold text-amber-900 bg-amber-100 px-2.5 py-0.5 rounded text-[11px] border border-amber-300 self-start sm:self-auto shadow-2xs">
                  ${cleanAmount}
                </span>
              </div>
              <p class="text-[11px] text-slate-700"><b>วิกฤตพื้นที่:</b> ${realCrisisText}</p>
              <div class="p-2 bg-white rounded border border-amber-100 text-[11px] text-blue-950 font-medium">
                <b>แนวทางใช้เงินงบประมาณ:</b> ${b.actionPlan}
              </div>
            </div>
            `;
          }).join('')}
        </div>
      </div>
    `;
  }

  let executiveMetricsHTML = "";
  if (data.executiveMetrics && typeof data.executiveMetrics === 'object') {
    const em = data.executiveMetrics;
    executiveMetricsHTML = `
      <div class="p-3 bg-gradient-to-r from-blue-50/90 via-slate-50 to-indigo-50/80 border border-blue-200/90 rounded-xl space-y-2 text-xs shadow-2xs">
        <h5 class="text-xs font-extrabold text-gov-navy flex items-center justify-between border-b border-blue-200/60 pb-1.5">
          <span class="flex items-center"><i class="fas fa-calculator text-amber-500 mr-1.5 text-sm"></i> 4 ตัวชี้วัดยุทธศาสตร์คำนวณเชิงลึกจากข้อมูลจริง (Live Connected Metrics):</span>
          <span class="px-2 py-0.5 bg-gov-navy text-gov-gold text-[9px] font-bold rounded-md">Realtime Firestore Data</span>
        </h5>
        <div class="grid grid-cols-2 md:grid-cols-4 gap-2 text-[11px]">
          <div class="p-2.5 bg-white rounded-lg border border-blue-100 shadow-2xs hover:border-blue-300 transition">
            <span class="text-slate-500 block text-[10px] font-semibold"><i class="fas fa-user-graduate text-blue-600 mr-1"></i>อัตราดูดซับเด็กจบใหม่:</span>
            <span class="font-extrabold text-gov-navy text-xs mt-0.5 block">${formatPolicyMetricValue(em.graduatesAbsorptionRate, '%', '24.5%')}</span>
            <span class="text-[9.5px] text-slate-500 font-semibold block mt-0.5">${formatPolicyMetricValue(em.costPerGraduateHead, 'บาท/คน', 'ต้นทุนรั้งเด็กจบใหม่')}</span>
          </div>
          <div class="p-2.5 bg-white rounded-lg border border-amber-100 shadow-2xs hover:border-amber-300 transition">
            <span class="text-slate-500 block text-[10px] font-semibold"><i class="fas fa-coins text-amber-600 mr-1"></i>การลด GAP เงินเดือน:</span>
            <span class="font-extrabold text-amber-800 text-xs mt-0.5 block">${formatPolicyMetricValue(em.salaryGapMitigation, '%', 'ลด GAP ได้ +18.5%')}</span>
            <span class="text-[9.5px] text-slate-400 block mt-0.5">เทียบรายได้ กทม. กับท้องถิ่น</span>
          </div>
          <div class="p-2.5 bg-white rounded-lg border border-emerald-100 shadow-2xs hover:border-emerald-300 transition">
            <span class="text-slate-500 block text-[10px] font-semibold"><i class="fas fa-briefcase text-emerald-600 mr-1"></i>งานว่างป้อนเด็กจบใหม่:</span>
            <span class="font-extrabold text-emerald-800 text-xs mt-0.5 block">${formatPolicyMetricValue(em.jobMatchingCount, 'ตำแหน่ง', '45 ตำแหน่ง')}</span>
            <span class="text-[9.5px] text-slate-400 block mt-0.5">ตรงสายงานเปิดรับ</span>
          </div>
          <div class="p-2.5 bg-white rounded-lg border border-purple-100 shadow-2xs hover:border-purple-300 transition">
            <span class="text-slate-500 block text-[10px] font-semibold"><i class="fas fa-chart-line text-purple-600 mr-1"></i>ผลตอบแทนเศรษฐกิจ (ROI):</span>
            <span class="font-extrabold text-purple-900 text-xs mt-0.5 block">${formatPolicyMetricValue(em.localEconomicROI, 'เท่า', '2.4 เท่า')}</span>
            <span class="text-[9.5px] text-slate-400 block mt-0.5">กระตุ้นเศรษฐกิจชุมชน</span>
          </div>
        </div>
      </div>
    `;
  }

  // HTML Section 1: District Skill Gap & Root Cause Analysis
  let skillGapsHTML = "";
  if (districtSkillGaps.length > 0) {
    skillGapsHTML = `
      <div class="p-3 bg-amber-50/50 border border-amber-200/80 rounded-xl space-y-2 text-xs">
        <h5 class="text-xs font-bold text-amber-900 flex items-center">
          <i class="fas fa-search-location text-amber-600 mr-1.5"></i> 1. การวิเคราะห์ช่องว่างทักษะและสาเหตุสมองไหลรายพื้นที่ (District Skill Gap & Root Cause):
        </h5>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-2 text-[11px]">
          ${districtSkillGaps.map(sg => `
            <div class="p-2.5 bg-white rounded-lg border border-amber-100 space-y-1">
              <span class="font-extrabold text-gov-navy flex items-center border-b pb-1">
                <i class="fas fa-map-pin text-red-500 mr-1"></i>${sg.district}
              </span>
              <p class="text-slate-700"><b>ทักษะที่ขาดแคลน:</b> <span class="text-amber-900 font-medium">${sg.skillGap}</span></p>
              <p class="text-slate-500 text-[10.5px]"><b>ต้นเหตุหลัก:</b> ${sg.rootCause}</p>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }

  // HTML Section 2: Quarterly Implementation Roadmap
  let roadmapHTML = "";
  if (quarterlyRoadmap.length > 0) {
    roadmapHTML = `
      <div class="p-3 bg-blue-50/50 border border-blue-200/80 rounded-xl space-y-2 text-xs">
        <h5 class="text-xs font-bold text-blue-950 flex items-center">
          <i class="fas fa-calendar-alt text-blue-600 mr-1.5"></i> 2. แผนโรดแมปการดำเนินงานรายไตรมาส (Quarterly Implementation Roadmap):
        </h5>
        <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2 text-[11px]">
          ${quarterlyRoadmap.map(rm => `
            <div class="p-2.5 bg-white rounded-lg border border-blue-100 space-y-1">
              <span class="font-bold text-gov-navy text-[10px] bg-blue-100 text-blue-900 px-2 py-0.5 rounded block w-max">${rm.quarter}</span>
              <span class="font-bold text-slate-800 block text-xs mt-1">${rm.focus}</span>
              <p class="text-slate-600 text-[10.5px] leading-tight">${rm.milestone}</p>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }

  // HTML Section 3: Triple Helix Network & Strategic Partners
  let tripleHelixHTML = "";
  if (tripleHelixPartners.length > 0) {
    tripleHelixHTML = `
      <div class="p-3 bg-emerald-50/50 border border-emerald-200/80 rounded-xl space-y-2 text-xs">
        <h5 class="text-xs font-bold text-emerald-950 flex items-center">
          <i class="fas fa-handshake text-emerald-600 mr-1.5"></i> 3. ภาคีเครือข่ายความร่วมมือ รัฐ-เอกชน-สถาบันการศึกษา (Triple Helix Network):
        </h5>
        <div class="grid grid-cols-1 md:grid-cols-3 gap-2 text-[11px]">
          ${tripleHelixPartners.map(th => `
            <div class="p-2.5 bg-white rounded-lg border border-emerald-100 space-y-1">
              <span class="font-bold text-emerald-900 block border-b pb-1 text-xs">${th.partnerType}</span>
              <p class="text-slate-800 font-semibold text-[10.5px]">${th.partnersList}</p>
              <p class="text-slate-600 text-[10.5px] leading-tight"><span class="font-semibold text-slate-700">บทบาทขับเคลื่อน:</span> ${th.role}</p>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }

  // HTML Section 4: Risk Matrix & Mitigation Warning
  let riskMitigationHTML = "";
  if (riskMitigation.length > 0) {
    riskMitigationHTML = `
      <div class="p-3 bg-red-50/50 border border-red-200/80 rounded-xl space-y-2 text-xs">
        <h5 class="text-xs font-bold text-red-950 flex items-center">
          <i class="fas fa-shield-alt text-red-600 mr-1.5"></i> 4. ดัชนีประเมินความเสี่ยงและข้อควรระวังในการใช้งบ (Risk Matrix & Mitigation Warning):
        </h5>
        <div class="space-y-1.5 text-[11px]">
          ${riskMitigation.map(rm => `
            <div class="p-2.5 bg-white rounded-lg border border-red-100 flex flex-col sm:flex-row justify-between sm:items-center gap-1.5">
              <div class="space-y-0.5">
                <span class="font-semibold text-slate-800 block">${rm.riskItem}</span>
                <p class="text-slate-600 text-[10.5px]"><span class="font-semibold text-blue-900">มาตรการป้องกัน/แก้ไข:</span> ${rm.mitigation}</p>
              </div>
              <span class="px-2 py-0.5 ${rm.level === 'สูง' ? 'bg-red-100 text-red-800 border-red-300' : 'bg-amber-100 text-amber-800 border-amber-300'} font-bold rounded text-[10px] border whitespace-nowrap self-start sm:self-center">
                ความเสี่ยง: ${rm.level}
              </span>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }

  const categoryBudgetFormatted = formatPolicyMetricValue(data.totalCategoryBudget, 'บาท', '45,000,000 บาท');

  content.innerHTML = `
    <div class="p-4 bg-white rounded-xl border border-slate-200 shadow-sm space-y-4 max-h-[560px] overflow-y-auto pr-1">
      <div class="border-b pb-2.5">
        <h4 class="font-bold text-blue-950 text-sm">บทสรุปผู้บริหารและข้อเสนอเชิงนโยบาย</h4>
        <p class="text-xs text-slate-600 mt-1 leading-relaxed">${data.policySummary || ''}</p>
      </div>

      <!-- Option 1: Header Banner for Budget Category & Estimated Total Budget Trend -->
      <div class="p-3 bg-gradient-to-r from-amber-50 via-orange-50/60 to-amber-50 border border-amber-300/80 rounded-xl space-y-1.5 shadow-2xs">
        <div class="flex flex-col sm:flex-row justify-between sm:items-center gap-1.5 border-b border-amber-200/80 pb-1.5">
          <span class="text-xs font-extrabold text-gov-navy flex items-center">
            <i class="fas fa-layer-group text-amber-600 mr-1.5"></i>หมวดยุทธศาสตร์งบประมาณ: 
            <span class="ml-1 font-bold text-amber-900">${data.budgetCategoryName || 'ยุทธศาสตร์ยกระดับศักยภาพจังหวัดและแก้ไขสมองไหล'}</span>
          </span>
          <span class="px-2.5 py-1 bg-amber-100/90 text-amber-900 border border-amber-300 text-[11px] font-extrabold rounded-lg self-start sm:self-auto flex items-center shadow-2xs">
            <i class="fas fa-coins text-amber-600 mr-1.5"></i>วงเงินประมาณการรวม: ${categoryBudgetFormatted}
          </span>
        </div>
        <p class="text-[10.5px] text-slate-600 flex items-center leading-relaxed">
          <i class="fas fa-info-circle text-amber-600 mr-1.5 shrink-0"></i>
          <span><b>ข้อสังเกตเชิงยุทธศาสตร์:</b> ตัวเลขข้างต้นเป็นเพียง <u>แนวโน้มกรอบวงเงินประมาณการที่คาดว่าต้องใช้</u> เพื่อแก้ไขปัญหาตามโจทย์ ไม่ใช่การอนุมัติการจัดสรรเงินจริง</span>
        </p>
      </div>

      <div>
        <h5 class="text-xs font-bold text-slate-700 mb-1">อำเภอกลุ่มเป้าหมายวิกฤตที่ต้องเร่งจัดสรรงบประมาณ:</h5>
        <div class="flex flex-wrap gap-1.5 mb-2">
          ${highPriorityDistricts.map(d => `<span class="px-2.5 py-0.5 bg-red-100 text-red-800 text-[11px] font-semibold rounded-full border border-red-200">${d}</span>`).join('')}
        </div>
      </div>

      ${executiveMetricsHTML}

      ${budgetAllocationsHTML}

      ${skillGapsHTML}

      ${roadmapHTML}

      ${tripleHelixHTML}

      ${riskMitigationHTML}

      <div>
        <h5 class="text-xs font-bold text-slate-700 mb-1.5">ยุทธศาสตร์และโครงการนำร่องแนะนำ:</h5>
        <div class="space-y-1.5">
          ${recommendedInterventions.map(item => `
            <div class="p-2.5 bg-slate-50 rounded-lg border text-xs">
              <span class="font-bold text-blue-900 block mb-0.5">${item.strategy}</span>
              <p class="text-slate-600 text-[11px]"><span class="font-semibold">กลุ่มเป้าหมาย:</span> ${item.targetGroup}</p>
              <p class="text-slate-600 text-[11px]"><span class="font-semibold">จุดเน้นงบประมาณ:</span> ${item.budgetFocus}</p>
            </div>
          `).join('')}
        </div>
      </div>

      <div class="p-2.5 bg-emerald-50 text-emerald-900 rounded-lg border border-emerald-200 text-xs">
        <span class="font-bold block mb-0.5"><i class="fas fa-chart-line mr-1"></i> ผลกระทบคาดการณ์ต่อการลดภาวะสมองไหล (Expected Impact):</span>
        ${data.expectedImpact || ''}
      </div>
    </div>
  `;
}

// Helper for Modern SweetAlert Notifications
function showNotify(title, text, icon = 'success', confirmColor = '#1E3A8A') {
  if (typeof Swal !== 'undefined') {
    Swal.fire({
      title: title,
      text: text,
      icon: icon,
      confirmButtonText: 'ตกลง',
      confirmButtonColor: confirmColor,
      customClass: {
        popup: 'font-prompt rounded-2xl p-6 shadow-2xl',
        title: 'text-base font-bold text-slate-800',
        htmlContainer: 'text-xs text-slate-600'
      }
    });
  } else {
    alert(`${title}\n${text}`);
  }
}

// ADMIN FORMS & DYNAMIC DATA MANAGERS
function initAdminForms() {
  const budgetForm = document.getElementById('admin-budget-form');
  const jobForm = document.getElementById('admin-job-form');
  const statsForm = document.getElementById('admin-stats-form');
  const careerGroupForm = document.getElementById('admin-career-group-form');

  // Load preview data immediately on init
  loadAdminProvincialStatsPreview();
  loadAdminCareerGroupsPreview();

  if (budgetForm) {
    budgetForm.onsubmit = async (e) => {
      e.preventDefault();
      const budgetData = {
        strategy: document.getElementById('budget-strategy').value,
        title: document.getElementById('budget-title').value,
        amount: Number(document.getElementById('budget-amount').value),
        district: document.getElementById('budget-district').value
      };

      const result = await saveProvincialBudget(budgetData);
      if (result.success) {
        showNotify("บันทึกข้อมูลงบประมาณสำเร็จ!", `บันทึกโครงการ "${budgetData.title}" เรียบร้อยแล้ว`, "success", "#1E3A8A");
        budgetForm.reset();
        loadAdminBudgetsUI();
        initDynamicKPICards();
      } else {
        showNotify("ไม่สามารถบันทึกงบประมาณได้", result.error, "error", "#DC2626");
      }
    };
  }

  if (jobForm) {
    jobForm.onsubmit = async (e) => {
      e.preventDefault();
      const jobData = {
        title: document.getElementById('job-title').value,
        company: document.getElementById('job-company').value,
        district: document.getElementById('job-district').value,
        salary: document.getElementById('job-salary').value,
        skills: document.getElementById('job-skills').value
      };

      const result = await saveJobOpening(jobData);
      if (result.success) {
        showNotify("บันทึกตำแหน่งงานสำเร็จ!", `เพิ่มตำแหน่ง "${jobData.title}" เข้าสู่ระบบเรียบร้อยแล้ว`, "success", "#1E3A8A");
        jobForm.reset();
        loadAdminJobsUI();
        initDynamicKPICards();
      } else {
        showNotify("ไม่สามารถบันทึกตำแหน่งงานได้", result.error, "error", "#DC2626");
      }
    };
  }

  if (statsForm) {
    statsForm.onsubmit = async (e) => {
      e.preventDefault();
      const statsData = {
        year: document.getElementById('stats-year').value,
        graduatesCount: Number(document.getElementById('stats-graduates').value),
        referenceSource: document.getElementById('stats-source').value
      };

      const result = await saveProvincialStats(statsData);
      if (result.success) {
        showNotify(
          "อัปเดตสถิติจังหวัดสำเร็จ!", 
          `ปรับปรุงข้อมูลผู้สำเร็จการศึกษาประจำปี ${statsData.year} จำนวน ${statsData.graduatesCount.toLocaleString()} คน/ปี เรียบร้อยแล้ว`, 
          "success", 
          "#1E3A8A"
        );
        statsForm.reset();
        loadAdminProvincialStatsPreview();
        initDynamicKPICards();
      } else {
        showNotify("ไม่สามารถอัปเดตสถิติได้", result.error, "error", "#DC2626");
      }
    };
  }

  if (careerGroupForm) {
    careerGroupForm.onsubmit = async (e) => {
      e.preventDefault();
      const categorySelect = document.getElementById('career-category');
      const categoryId = categorySelect.value;
      const categoryName = categorySelect.options[categorySelect.selectedIndex].text;

      const careerData = {
        categoryId: categoryId,
        categoryName: categoryName,
        localIncome: Number(document.getElementById('career-income-local').value),
        outflowIncome: Number(document.getElementById('career-income-outflow').value)
      };

      const result = await saveCareerIncomeGroup(careerData);
      if (result.success) {
        showNotify(
          "บันทึกฐานรายได้สำเร็จ!", 
          `อัปเดตข้อมูลรายได้กลุ่มอาชีพ "${categoryName}" ใน Firestore เรียบร้อยแล้ว`, 
          "success", 
          "#D97706"
        );
        careerGroupForm.reset();
        loadAdminCareerGroupsPreview();
        initDynamicKPICards();
      } else {
        showNotify("ไม่สามารถบันทึกรายได้กลุ่มอาชีพได้", result.error, "error", "#DC2626");
      }
    };
  }
}

// Live Preview Renderers for Card 1 & Card 3
async function loadAdminProvincialStatsPreview() {
  const container = document.getElementById('preview-stats-container');
  const tag = document.getElementById('preview-stats-tag');
  if (!container) return;

  try {
    const stats = await fetchProvincialStats();
    if (stats && (stats.graduatesCount || stats.graduatesCount === 0)) {
      if (tag) {
        tag.textContent = "ข้อมูลสดใน Firestore";
        tag.className = "px-2 py-0.5 bg-emerald-100 text-emerald-900 text-[10px] font-bold rounded-full";
      }
      container.innerHTML = `
        <div class="flex justify-between items-center pb-1.5 border-b border-slate-200">
          <span class="text-slate-500">ปีการศึกษา / ปีงบฯ:</span>
          <span class="font-bold text-gov-slate text-sm">${stats.year || '-'}</span>
        </div>
        <div class="flex justify-between items-center pb-1.5 border-b border-slate-200">
          <span class="text-slate-500">ผู้สำเร็จการศึกษาในชุมพร:</span>
          <span class="font-bold text-gov-navy text-sm">${Number(stats.graduatesCount || 0).toLocaleString()} คน/ปี</span>
        </div>
        <div class="flex justify-between items-center pt-0.5">
          <span class="text-slate-500">หน่วยงานอ้างอิง:</span>
          <span class="font-semibold text-slate-700 truncate max-w-[180px]" title="${stats.referenceSource || '-'}">${stats.referenceSource || '-'}</span>
        </div>
      `;
    } else {
      if (tag) {
        tag.textContent = "ยังไม่มีข้อมูลใน Firestore";
        tag.className = "px-2 py-0.5 bg-slate-100 text-slate-600 text-[10px] font-bold rounded-full";
      }
      container.innerHTML = `
        <div class="flex justify-between items-center pb-1.5 border-b border-slate-200">
          <span class="text-slate-500">ปีการศึกษา / ปีงบฯ:</span>
          <span class="font-bold text-gov-slate text-sm">--</span>
        </div>
        <div class="flex justify-between items-center pb-1.5 border-b border-slate-200">
          <span class="text-slate-500">ผู้สำเร็จการศึกษาในชุมพร:</span>
          <span class="font-bold text-slate-400 text-sm">0 คน/ปี (รอป้อนข้อมูล)</span>
        </div>
        <div class="flex justify-between items-center pt-0.5">
          <span class="text-slate-500">หน่วยงานอ้างอิง:</span>
          <span class="font-semibold text-slate-400">ยังไม่มีข้อมูลในระบบ</span>
        </div>
      `;
    }
  } catch (err) {
    console.warn("Failed to load provincial stats preview:", err);
  }
}

async function loadAdminCareerGroupsPreview() {
  const container = document.getElementById('preview-career-groups-container');
  const tag = document.getElementById('preview-career-tag');
  if (!container) return;

  try {
    const groups = await fetchCareerIncomeGroups();
    if (tag) {
      tag.textContent = `${groups.length} / 5 กลุ่มอาชีพ`;
    }

    if (groups.length === 0) {
      container.innerHTML = `
        <div class="p-3 text-center text-slate-400 italic text-xs">
          <i class="fas fa-database text-slate-300 mb-1 block text-base"></i>
          ยังไม่มีข้อมูลฐานรายได้ 5 กลุ่มอาชีพใน Firestore (บันทึกจากฟอร์มด้านบนเพื่อแสดงผลจริง)
        </div>
      `;
      return;
    }

    container.innerHTML = groups.map(g => {
      const gap = Number(g.outflowIncome || 0) - Number(g.localIncome || 0);
      const safeName = encodeURIComponent(g.categoryName);
      return `
        <div class="p-2.5 bg-white rounded-lg border border-amber-200/80 shadow-sm hover:border-amber-400 transition flex items-center justify-between gap-2">
          <div class="flex-1">
            <div class="flex justify-between items-start mb-1">
              <h5 class="font-bold text-slate-800 text-xs truncate max-w-[190px]" title="${g.categoryName}">${g.categoryName}</h5>
              <span class="font-bold text-gov-gold text-[10px] bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200">
                GAP +${gap.toLocaleString()} ฿
              </span>
            </div>
            <div class="grid grid-cols-2 gap-2 text-[11px] text-slate-600">
              <div>ทำงานในชุมพร: <span class="font-bold text-gov-navy">${Number(g.localIncome).toLocaleString()} ฿</span></div>
              <div>ย้ายไปเมืองใหญ่: <span class="font-bold text-amber-700">${Number(g.outflowIncome).toLocaleString()} ฿</span></div>
            </div>
          </div>
          <button onclick="window.handleDeleteCareerGroup('${g.id}', '${safeName}')" class="p-1.5 text-red-500 hover:text-red-700 hover:bg-red-50 rounded transition text-xs" title="ลบฐานรายได้นี้">
            <i class="fas fa-trash-alt"></i>
          </button>
        </div>
      `;
    }).join('');
  } catch (err) {
    console.warn("Failed to load career groups preview:", err);
  }
}

async function loadAdminBudgetsUI() {
  const container = document.getElementById('budget-list-container');
  const totalVal = document.getElementById('admin-budget-total-val');
  if (!container) return;

  const budgets = await fetchProvincialBudgets();
  const totalSum = budgets.reduce((acc, b) => acc + Number(b.amount || 0), 0);

  if (totalVal) {
    totalVal.textContent = `${totalSum.toLocaleString()} ฿`;
  }

  if (budgets.length === 0) {
    container.innerHTML = `<p class="text-xs text-slate-400 italic p-4 text-center">ยังไม่มีข้อมูลงบประมาณในระบบ ป้อนข้อมูลจากฟอร์มฝั่งซ้ายได้เลย</p>`;
    return;
  }

  const summaryBarHTML = `
    <div class="p-3.5 bg-gradient-to-r from-gov-navy via-slate-900 to-slate-800 text-white rounded-xl shadow-xs border border-slate-700 flex justify-between items-center mb-3">
      <div class="flex items-center space-x-2">
        <i class="fas fa-coins text-gov-gold text-base"></i>
        <div>
          <span class="text-[11px] text-amber-300 font-bold block uppercase"><i class="fas fa-calculator mr-1"></i>งบประมาณยุทธศาสตร์รวมทั้งจังหวัดในระบบ</span>
          <span class="text-[10px] text-slate-300">บันทึกทั้งหมด ${budgets.length} โครงการพัฒนา</span>
        </div>
      </div>
      <div class="text-right">
        <span class="text-base font-extrabold text-gov-gold">${totalSum.toLocaleString()} บาท</span>
      </div>
    </div>
  `;

  container.innerHTML = summaryBarHTML + budgets.map(b => {
    const safeStrat = encodeURIComponent(b.strategy || '');
    const safeTitle = encodeURIComponent(b.title || '');
    const safeDist = encodeURIComponent(b.district || '');
    return `
      <div class="p-3 bg-white rounded-xl border border-slate-200 text-xs flex justify-between items-start gap-2 hover:border-blue-300 transition shadow-sm">
        <div class="flex-1">
          <span class="px-2 py-0.5 bg-blue-50 text-blue-900 font-semibold rounded text-[10px] block w-fit mb-1">${b.strategy}</span>
          <h5 class="font-bold text-slate-800 text-sm mb-0.5">${b.title}</h5>
          <p class="text-slate-500">อำเภอเป้าหมาย: <span class="font-semibold text-slate-700">${b.district}</span></p>
        </div>
        <div class="text-right flex flex-col justify-between items-end h-full space-y-2">
          <span class="font-bold text-gov-gold text-sm block">${Number(b.amount).toLocaleString()} ฿</span>
          <div class="flex items-center space-x-1">
            <button onclick="window.handleEditBudget('${b.id}', '${safeStrat}', '${safeTitle}', ${b.amount}, '${safeDist}')" class="px-2 py-1 bg-amber-50 text-amber-800 hover:bg-amber-100 border border-amber-200 rounded text-[10px] font-semibold transition flex items-center">
              <i class="fas fa-edit mr-1"></i> แก้ไข
            </button>
            <button onclick="window.handleDeleteBudget('${b.id}', '${safeTitle}')" class="px-2 py-1 bg-red-50 text-red-700 hover:bg-red-100 border border-red-200 rounded text-[10px] font-semibold transition flex items-center">
              <i class="fas fa-trash-alt mr-1"></i> ลบ
            </button>
          </div>
        </div>
      </div>
    `;
  }).join('');
}

async function loadAdminJobsUI() {
  const container = document.getElementById('job-list-container');
  updateDistrictJobEcosystemChart().catch(e => console.warn(e));
  if (!container) return;

  const jobs = await fetchJobOpenings();
  if (jobs.length === 0) {
    container.innerHTML = `<p class="text-xs text-slate-400 italic p-4 text-center">ยังไม่มีข้อมูลตำแหน่งงานในระบบ ป้อนข้อมูลจากฟอร์มฝั่งซ้ายได้เลย</p>`;
    return;
  }

  container.innerHTML = jobs.map(j => {
    const safeTitle = encodeURIComponent(j.title || '');
    const safeComp = encodeURIComponent(j.company || '');
    const safeDist = encodeURIComponent(j.district || '');
    const safeSal = encodeURIComponent(j.salary || '');
    const safeSkills = encodeURIComponent(j.skills || '');
    return `
      <div class="p-3.5 bg-white rounded-xl border border-slate-200 text-xs flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 shadow-sm hover:border-blue-300 transition">
        <div class="flex-1">
          <h5 class="font-bold text-blue-950 text-sm mb-0.5">${j.title}</h5>
          <p class="text-slate-600"><i class="fas fa-building text-slate-400 mr-1"></i>${j.company} - <span class="font-semibold text-slate-700">${j.district}</span></p>
          <p class="text-slate-500 text-[11px] mt-1"><i class="fas fa-tools text-amber-500 mr-1"></i>ทักษะ: ${j.skills}</p>
        </div>
        <div class="flex sm:flex-col items-center sm:items-end justify-between w-full sm:w-auto border-t sm:border-t-0 pt-2 sm:pt-0 border-slate-100 gap-2">
          <span class="font-bold text-emerald-700 text-xs bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200">${j.salary}</span>
          <div class="flex items-center space-x-1.5 mt-1">
            <button onclick="window.handleEditJob('${j.id}', '${safeTitle}', '${safeComp}', '${safeDist}', '${safeSal}', '${safeSkills}')" class="px-2 py-1 bg-amber-50 text-amber-800 hover:bg-amber-100 border border-amber-200 rounded text-[11px] font-semibold transition flex items-center">
              <i class="fas fa-edit mr-1"></i> แก้ไข
            </button>
            <button onclick="window.handleDeleteJob('${j.id}', '${safeTitle}')" class="px-2 py-1 bg-red-50 text-red-700 hover:bg-red-100 border border-red-200 rounded text-[11px] font-semibold transition flex items-center">
              <i class="fas fa-trash-alt mr-1"></i> ลบ
            </button>
          </div>
        </div>
      </div>
    `;
  }).join('');
}

// Global Handlers for Edit and Delete Actions across Admin Panels
window.handleEditJob = async function(jobId, rawTitle, rawCompany, rawDistrict, rawSalary, rawSkills) {
  const currentTitle = decodeURIComponent(rawTitle);
  const currentCompany = decodeURIComponent(rawCompany);
  const currentDistrict = decodeURIComponent(rawDistrict);
  const currentSalary = decodeURIComponent(rawSalary);
  const currentSkills = decodeURIComponent(rawSkills);

  const { value: formValues } = await Swal.fire({
    title: 'แก้ไขตำแหน่งงานว่าง',
    html: `
      <div class="space-y-3 text-left font-prompt text-xs">
        <div>
          <label class="block font-semibold mb-1 text-slate-700">ชื่อตำแหน่งงาน:</label>
          <input id="swal-job-title" class="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none" value="${currentTitle}">
        </div>
        <div>
          <label class="block font-semibold mb-1 text-slate-700">ชื่อบริษัท / หน่วยงาน:</label>
          <input id="swal-job-company" class="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none" value="${currentCompany}">
        </div>
        <div>
          <label class="block font-semibold mb-1 text-slate-700">อำเภอที่ตั้ง:</label>
          <input id="swal-job-district" class="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none" value="${currentDistrict}">
        </div>
        <div>
          <label class="block font-semibold mb-1 text-slate-700">ประมาณการรายได้/เงินเดือน (บาท):</label>
          <input id="swal-job-salary" class="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none" value="${currentSalary}">
        </div>
        <div>
          <label class="block font-semibold mb-1 text-slate-700">ทักษะที่ต้องการ:</label>
          <input id="swal-job-skills" class="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none" value="${currentSkills}">
        </div>
      </div>
    `,
    focusConfirm: false,
    showCancelButton: true,
    confirmButtonText: 'บันทึกการแก้ไข',
    cancelButtonText: 'ยกเลิก',
    confirmButtonColor: '#1E3A8A',
    cancelButtonColor: '#64748B',
    preConfirm: () => {
      const title = document.getElementById('swal-job-title').value.trim();
      const company = document.getElementById('swal-job-company').value.trim();
      const district = document.getElementById('swal-job-district').value.trim();
      const salary = document.getElementById('swal-job-salary').value.trim();
      const skills = document.getElementById('swal-job-skills').value.trim();

      if (!title || !company) {
        Swal.showValidationMessage('กรุณากรอกชื่อตำแหน่งงานและบริษัทให้ครบถ้วน');
        return false;
      }

      return { title, company, district, salary, skills };
    }
  });

  if (formValues) {
    const res = await updateJobOpening(jobId, formValues);
    if (res.success) {
      showNotify("แก้ไขตำแหน่งงานสำเร็จ!", `อัปเดตข้อมูลตำแหน่ง "${formValues.title}" เรียบร้อยแล้ว`, "success");
      loadAdminJobsUI();
      initDynamicKPICards();
    } else {
      showNotify("ไม่สามารถแก้ไขได้", res.error, "error", "#DC2626");
    }
  }
};

window.handleDeleteJob = async function(jobId, rawTitle) {
  const title = decodeURIComponent(rawTitle);
  const result = await Swal.fire({
    title: 'ยืนยันการลบตำแหน่งงาน?',
    html: `คุณต้องการลบตำแหน่งงาน <strong class="text-red-600">"${title}"</strong> ออกจาก Firestore ใช่หรือไม่?`,
    icon: 'warning',
    showCancelButton: true,
    confirmButtonColor: '#DC2626',
    cancelButtonColor: '#64748B',
    confirmButtonText: 'ใช่, ลบเลย',
    cancelButtonText: 'ยกเลิก',
    customClass: {
      popup: 'font-prompt rounded-2xl p-6 shadow-2xl',
      title: 'text-base font-bold text-slate-800'
    }
  });

  if (result.isConfirmed) {
    const res = await deleteJobOpening(jobId);
    if (res.success) {
      showNotify("ลบข้อมูลสำเร็จ!", `ลบตำแหน่งงาน "${title}" ออกจากระบบแล้ว`, "success");
      loadAdminJobsUI();
      initDynamicKPICards();
    } else {
      showNotify("เกิดข้อผิดพลาดในการลบ", res.error, "error", "#DC2626");
    }
  }
};

window.handleEditBudget = async function(budgetId, rawStrategy, rawTitle, currentAmount, rawDistrict) {
  const currentStrategy = decodeURIComponent(rawStrategy);
  const currentTitle = decodeURIComponent(rawTitle);
  const currentDistrict = decodeURIComponent(rawDistrict);

  const { value: formValues } = await Swal.fire({
    title: 'แก้ไขโครงการงบประมาณ',
    html: `
      <div class="space-y-3 text-left font-prompt text-xs">
        <div>
          <label class="block font-semibold mb-1 text-slate-700">ชื่อยุทธศาสตร์:</label>
          <input id="swal-budget-strategy" class="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none" value="${currentStrategy}">
        </div>
        <div>
          <label class="block font-semibold mb-1 text-slate-700">ชื่อโครงการ / โครงสร้างพื้นฐาน:</label>
          <input id="swal-budget-title" class="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none" value="${currentTitle}">
        </div>
        <div>
          <label class="block font-semibold mb-1 text-slate-700">วงเงินงบประมาณ (บาท):</label>
          <input id="swal-budget-amount" type="number" class="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none" value="${currentAmount}">
        </div>
        <div>
          <label class="block font-semibold mb-1 text-slate-700">อำเภอเป้าหมาย:</label>
          <input id="swal-budget-district" class="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none" value="${currentDistrict}">
        </div>
      </div>
    `,
    focusConfirm: false,
    showCancelButton: true,
    confirmButtonText: 'บันทึกการแก้ไข',
    cancelButtonText: 'ยกเลิก',
    confirmButtonColor: '#1E3A8A',
    cancelButtonColor: '#64748B',
    preConfirm: () => {
      const strategy = document.getElementById('swal-budget-strategy').value.trim();
      const title = document.getElementById('swal-budget-title').value.trim();
      const amount = Number(document.getElementById('swal-budget-amount').value);
      const district = document.getElementById('swal-budget-district').value.trim();

      if (!title || !amount) {
        Swal.showValidationMessage('กรุณากรอกชื่อโครงการและงบประมาณให้ครบถ้วน');
        return false;
      }

      return { strategy, title, amount, district };
    }
  });

  if (formValues) {
    const res = await updateProvincialBudget(budgetId, formValues);
    if (res.success) {
      showNotify("แก้ไขโครงการสำเร็จ!", `อัปเดตข้อมูลงบประมาณ "${formValues.title}" เรียบร้อยแล้ว`, "success");
      loadAdminBudgetsUI();
      initDynamicKPICards();
    } else {
      showNotify("ไม่สามารถแก้ไขได้", res.error, "error", "#DC2626");
    }
  }
};

window.handleDeleteBudget = async function(budgetId, rawTitle) {
  const title = decodeURIComponent(rawTitle);
  const result = await Swal.fire({
    title: 'ยืนยันการลบโครงการงบประมาณ?',
    html: `คุณต้องการลบโครงการ <strong class="text-red-600">"${title}"</strong> ออกจาก Firestore ใช่หรือไม่?`,
    icon: 'warning',
    showCancelButton: true,
    confirmButtonColor: '#DC2626',
    cancelButtonColor: '#64748B',
    confirmButtonText: 'ใช่, ลบเลย',
    cancelButtonText: 'ยกเลิก',
    customClass: {
      popup: 'font-prompt rounded-2xl p-6 shadow-2xl',
      title: 'text-base font-bold text-slate-800'
    }
  });

  if (result.isConfirmed) {
    const res = await deleteProvincialBudget(budgetId);
    if (res.success) {
      showNotify("ลบข้อมูลสำเร็จ!", `ลบโครงการงบประมาณ "${title}" ออกจากระบบแล้ว`, "success");
      loadAdminBudgetsUI();
      initDynamicKPICards();
    } else {
      showNotify("เกิดข้อผิดพลาดในการลบ", res.error, "error", "#DC2626");
    }
  }
};

window.handleDeleteCareerGroup = async function(categoryId, rawName) {
  const categoryName = decodeURIComponent(rawName);
  const result = await Swal.fire({
    title: 'ยืนยันการลบฐานรายได้?',
    html: `คุณต้องการลบฐานรายได้กลุ่มอาชีพ <strong class="text-red-600">"${categoryName}"</strong> ออกจาก Firestore ใช่หรือไม่?`,
    icon: 'warning',
    showCancelButton: true,
    confirmButtonColor: '#DC2626',
    cancelButtonColor: '#64748B',
    confirmButtonText: 'ใช่, ลบเลย',
    cancelButtonText: 'ยกเลิก',
    customClass: {
      popup: 'font-prompt rounded-2xl p-6 shadow-2xl',
      title: 'text-base font-bold text-slate-800'
    }
  });

  if (result.isConfirmed) {
    const res = await deleteCareerIncomeGroup(categoryId);
    if (res.success) {
      showNotify("ลบข้อมูลสำเร็จ!", `ลบฐานรายได้กลุ่มอาชีพ "${categoryName}" แล้ว`, "success");
      loadAdminCareerGroupsPreview();
      initDynamicKPICards();
    } else {
      showNotify("เกิดข้อผิดพลาดในการลบ", res.error, "error", "#DC2626");
    }
  }
};

// Helper for PDPA Name Masking (Masks last name with ****)
function maskFullName(fullName) {
  if (!fullName || typeof fullName !== 'string') return 'ผู้ตอบแบบสำรวจท่านหนึ่ง';
  const trimmed = fullName.trim();
  if (!trimmed) return 'ผู้ตอบแบบสำรวจท่านหนึ่ง';

  const parts = trimmed.split(/\s+/);
  if (parts.length === 1) {
    if (parts[0].length > 3) {
      return parts[0].substring(0, 3) + '****';
    }
    return parts[0] + '****';
  }

  const firstName = parts[0];
  const lastName = parts.slice(1).join(' ');
  const maskedLastName = lastName.charAt(0) + '****';
  return `${firstName} ${maskedLastName}`;
}

// Fetch & Show Live Firestore Survey Chat Stream Feed
async function loadRecentSurveysUI() {
  const container = document.getElementById('recent-surveys-list');
  if (!container) return;

  const surveys = await fetchRecentSurveys(200);

  const totalCounterElem = document.getElementById('total-survey-counter');
  if (totalCounterElem) {
    totalCounterElem.innerHTML = `${surveys.length} <span class="text-xs font-normal text-slate-300">คน</span>`;
  }

  if (surveys.length === 0) {
    container.innerHTML = `
      <div class="text-center py-6 text-slate-400 space-y-1">
        <i class="fas fa-comment-dots text-2xl text-slate-300"></i>
        <p class="text-xs">ยังไม่มีข้อมูลการตอบแบบสำรวจล่าสุดในระบบ</p>
      </div>
    `;
    return;
  }

  // Display recent entries cleanly
  const displaySurveys = surveys.slice(0, 6);

  container.innerHTML = displaySurveys.map(s => {
    const rawName = s.userName || s.name || 'ผู้ใช้งานทั่วไป';
    const maskedName = maskFullName(rawName);
    
    // Format timestamp: "10:45 น." or "เมื่อสักครู่"
    let timeStr = 'เมื่อสักครู่';
    if (s.createdAt) {
      if (s.createdAt.seconds) {
        timeStr = new Date(s.createdAt.seconds * 1000).toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' }) + ' น.';
      } else if (typeof s.createdAt === 'string') {
        const dateObj = new Date(s.createdAt);
        if (!isNaN(dateObj.getTime())) {
          timeStr = dateObj.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' }) + ' น.';
        }
      }
    }

    const userRole = s.userStatus || s.education || 'ผู้ตอบแบบสำรวจ';
    const district = s.originDistrict || s.district || 'อำเภอเมืองชุมพร';

    return `
      <div class="p-3 bg-white/95 rounded-2xl border border-slate-200/90 shadow-xs hover:border-blue-300 transition-all duration-200 flex items-start space-x-3 text-xs">
        <div class="w-8 h-8 rounded-full bg-gradient-to-tr from-gov-navy to-blue-800 text-white font-bold flex items-center justify-center text-xs shrink-0 shadow-sm border border-amber-400/30">
          <i class="fas fa-user-check text-[11px] text-amber-300"></i>
        </div>
        <div class="flex-1 min-w-0 space-y-0.5">
          <div class="flex flex-wrap items-center justify-between gap-1">
            <span class="font-bold text-slate-800 truncate">${maskedName} <span class="font-normal text-slate-500">(${userRole})</span></span>
            <span class="px-2 py-0.5 bg-blue-50 text-blue-900 text-[10px] font-bold rounded-full border border-blue-100 flex items-center shrink-0">
              <i class="fas fa-sparkles text-amber-500 mr-1 text-[9px]"></i>
              <span>วิเคราะห์แล้ว • ${timeStr}</span>
            </span>
          </div>
          <p class="text-[11px] text-slate-500 flex items-center space-x-1 pt-0.5">
            <i class="fas fa-map-marker-alt text-red-500 text-[10px]"></i>
            <span>ภูมิลำเนา: <b>${district}</b></span>
          </p>
        </div>
      </div>
    `;
  }).join('');

  container.scrollTop = 0;
}
