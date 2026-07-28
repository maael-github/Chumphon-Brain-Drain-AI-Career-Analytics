// js/firebase-config.js - Bulletproof Firebase Setup with User-Friendly Domain & Popup Error Alerts
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { 
  getAuth, 
  GoogleAuthProvider, 
  signInWithPopup, 
  signOut, 
  onAuthStateChanged,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  updateProfile
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { 
  getFirestore, 
  collection, 
  addDoc, 
  getDocs, 
  getDoc,
  doc,
  setDoc,
  updateDoc,
  deleteDoc,
  query, 
  orderBy, 
  limit, 
  serverTimestamp 
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyAwFiI477w1nvPHITVWYxHp65FsoN7aQSc",
  authDomain: "chumphon-brain-drain.firebaseapp.com",
  projectId: "chumphon-brain-drain",
  storageBucket: "chumphon-brain-drain.firebasestorage.app",
  messagingSenderId: "9186726461",
  appId: "1:9186726461:web:dce670f789d5352c23d054"
};

// Safe Initialization
let app = null;
let auth = null;
let db = null;
let googleProvider = null;

try {
  app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = getFirestore(app);
  googleProvider = new GoogleAuthProvider();
  googleProvider.setCustomParameters({
    prompt: 'select_account'
  });
} catch (err) {
  console.warn("Firebase initialization warning (running in safe mode):", err);
}

let currentUserProfile = null;

// ==================== AUTHENTICATION FUNCTIONS ====================

export async function loginWithGoogle() {
  console.log("loginWithGoogle triggered...");
  if (!auth) {
    alert("⚠️ ระบบ Firebase Auth ยังไม่ได้รับการโหลด กรุณารีเฟรชหน้าเว็บแล้วลองใหม่อีกครั้ง");
    return { success: false, error: "Firebase Auth is not initialized" };
  }

  try {
    const result = await signInWithPopup(auth, googleProvider);
    const user = result.user;
    console.log("Firebase Auth Popup success:", user);
    
    if (db) {
      try {
        const userRef = doc(db, "users", user.uid);
        const userSnap = await getDoc(userRef);

        if (!userSnap.exists()) {
          const newProfile = {
            uid: user.uid,
            name: user.displayName,
            email: user.email,
            photoURL: user.photoURL,
            role: "user",
            createdAt: serverTimestamp()
          };
          await setDoc(userRef, newProfile);
          currentUserProfile = newProfile;
        } else {
          currentUserProfile = userSnap.data();
        }
      } catch (dbError) {
        console.warn("Firestore access restricted by security rules, using Auth profile:", dbError);
        currentUserProfile = {
          uid: user.uid,
          name: user.displayName,
          email: user.email,
          photoURL: user.photoURL,
          role: "user"
        };
      }
    } else {
      currentUserProfile = {
        uid: user.uid,
        name: user.displayName,
        email: user.email,
        photoURL: user.photoURL,
        role: "user"
      };
    }

    return { success: true, user: currentUserProfile };
  } catch (error) {
    console.error("Google Login Error details:", error);
    
    if (error.code === 'auth/unauthorized-domain') {
      alert(`⚠️ โดเมนปัจจุบัน "${window.location.hostname}" ยังไม่ได้อนุญาตใน Firebase Console\n\nวิธีเปิดอนุญาต:\n1. ไปที่ Firebase Console > Authentication > Settings > Authorized domains\n2. กด Add Domain แล้วใส่ทั้ง "127.0.0.1" และ "localhost"`);
    } else if (error.code === 'auth/popup-blocked') {
      alert("⚠️ เบราว์เซอร์ของคุณบล็อกหน้าต่างป๊อปอัป (Pop-up Blocked)\n\nโปรดสังเกตไอคอนป๊อปอัปมุมขวาบนแถบ URL ของเบราว์เซอร์ แล้วกด 'อนุญาตป๊อปอัปเสมอ' (Always allow popups)");
    } else if (error.code === 'auth/popup-closed-by-user') {
      console.log("User closed login popup window before completing auth.");
    } else {
      alert("เกิดข้อผิดพลาดในการล็อกอิน (" + (error.code || "unknown") + "): " + error.message);
    }
    return { success: false, error: error.message };
  }
}

export async function registerWithEmail(email, password, displayName, userRole = "user", preferredRole = "นักเรียน ม.ปลาย / ปวช.") {
  if (!auth) return { success: false, error: "Firebase Auth is not initialized" };
  try {
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    const user = userCredential.user;

    if (displayName) {
      try {
        await updateProfile(user, { displayName: displayName });
      } catch (err) {}
    }

    const newProfile = {
      uid: user.uid,
      name: displayName || email.split('@')[0],
      email: email,
      photoURL: `https://ui-avatars.com/api/?name=${encodeURIComponent(displayName || email)}&background=1E3A8A&color=fff`,
      role: userRole,
      preferredRole: preferredRole,
      createdAt: serverTimestamp()
    };

    if (db) {
      try {
        const userRef = doc(db, "users", user.uid);
        await setDoc(userRef, newProfile);
      } catch (dbErr) {
        console.warn("Firestore profile save fallback:", dbErr);
      }
    }

    currentUserProfile = newProfile;
    return { success: true, user: currentUserProfile };
  } catch (error) {
    console.error("Registration error:", error);
    let msg = error.message;
    if (error.code === 'auth/email-already-in-use') msg = "อีเมลนี้ถูกใช้งานในระบบแล้ว";
    if (error.code === 'auth/invalid-email') msg = "รูปแบบอีเมลไม่ถูกต้อง";
    if (error.code === 'auth/weak-password') msg = "รหัสผ่านต้องมีความยาวอย่างน้อย 6 ตัวอักษร";
    return { success: false, error: msg };
  }
}

export async function loginWithEmail(email, password) {
  if (!auth) return { success: false, error: "Firebase Auth is not initialized" };
  try {
    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    const user = userCredential.user;

    if (db) {
      try {
        const userRef = doc(db, "users", user.uid);
        const userSnap = await getDoc(userRef);
        if (userSnap.exists()) {
          currentUserProfile = userSnap.data();
        } else {
          currentUserProfile = {
            uid: user.uid,
            name: user.displayName || user.email.split('@')[0],
            email: user.email,
            photoURL: user.photoURL || `https://ui-avatars.com/api/?name=${encodeURIComponent(user.email)}&background=1E3A8A&color=fff`,
            role: "user"
          };
        }
      } catch (dbErr) {
        currentUserProfile = {
          uid: user.uid,
          name: user.displayName || user.email.split('@')[0],
          email: user.email,
          photoURL: user.photoURL || `https://ui-avatars.com/api/?name=${encodeURIComponent(user.email)}&background=1E3A8A&color=fff`,
          role: "user"
        };
      }
    }

    return { success: true, user: currentUserProfile };
  } catch (error) {
    console.error("Email login error:", error);
    let msg = error.message;
    if (error.code === 'auth/invalid-credential' || error.code === 'auth/wrong-password' || error.code === 'auth/user-not-found') {
      msg = "อีเมลหรือรหัสผ่านไม่ถูกต้อง";
    }
    return { success: false, error: msg };
  }
}

export async function resetPassword(email) {
  if (!auth) return { success: false, error: "Firebase Auth is not initialized" };
  try {
    await sendPasswordResetEmail(auth, email);
    return { success: true };
  } catch (error) {
    console.error("Password reset error:", error);
    let msg = error.message;
    if (error.code === 'auth/user-not-found' || error.code === 'auth/invalid-email') msg = "ไม่พบอีเมลนี้ในระบบ หรือรูปแบบอีเมลไม่ถูกต้อง";
    return { success: false, error: msg };
  }
}

export async function logoutUser() {
  if (!auth) return { success: true };
  try {
    await signOut(auth);
    currentUserProfile = null;
    return { success: true };
  } catch (error) {
    console.error("Logout Error:", error);
    return { success: false, error: error.message };
  }
}

export function subscribeAuthState(callback) {
  if (!auth) {
    callback(null);
    return;
  }
  try {
    onAuthStateChanged(auth, async (user) => {
      if (user) {
        if (db) {
          try {
            const userRef = doc(db, "users", user.uid);
            const userSnap = await getDoc(userRef);
            if (userSnap.exists()) {
              currentUserProfile = userSnap.data();
            } else {
              currentUserProfile = {
                uid: user.uid,
                name: user.displayName,
                email: user.email,
                photoURL: user.photoURL,
                role: "user"
              };
            }
          } catch (dbErr) {
            console.warn("Firestore profile sync fallback to Auth data:", dbErr);
            currentUserProfile = {
              uid: user.uid,
              name: user.displayName,
              email: user.email,
              photoURL: user.photoURL,
              role: "user"
            };
          }
        } else {
          currentUserProfile = {
            uid: user.uid,
            name: user.displayName,
            email: user.email,
            photoURL: user.photoURL,
            role: "user"
          };
        }
        callback(currentUserProfile);
      } else {
        currentUserProfile = null;
        callback(null);
      }
    });
  } catch (err) {
    console.warn("Auth state subscription warning:", err);
    callback(null);
  }
}

export function getCurrentUserProfile() {
  return currentUserProfile;
}

// ==================== IN-MEMORY FIRESTORE CACHE ====================
let _cache = {
  surveys: null,
  provincialStats: null,
  careerGroups: null,
  jobOpenings: null,
  provincialBudgets: null,
  policyFeedbacks: null
};

export function clearFirestoreCache(type = 'all') {
  if (type === 'all') {
    _cache = { surveys: null, provincialStats: null, careerGroups: null, jobOpenings: null, provincialBudgets: null, policyFeedbacks: null };
  } else if (_cache[type] !== undefined) {
    _cache[type] = null;
  }
}

// ==================== FIRESTORE DATA FUNCTIONS ====================

export async function saveUserSurvey(surveyData) {
  if (!db) return { success: false, error: "Database not connected" };
  try {
    const docRef = await addDoc(collection(db, "surveys"), {
      ...surveyData,
      userId: currentUserProfile ? currentUserProfile.uid : "guest",
      userEmail: currentUserProfile ? currentUserProfile.email : "anonymous",
      userName: currentUserProfile ? currentUserProfile.name : "ผู้ใช้งานทั่วไป",
      createdAt: serverTimestamp()
    });
    clearFirestoreCache('surveys');
    return { success: true, id: docRef.id };
  } catch (e) {
    console.error("Error saving survey:", e);
    return { success: false, error: e.message };
  }
}

export async function fetchRecentSurveys(limitCount = 200, forceRefresh = false) {
  if (_cache.surveys && !forceRefresh) {
    console.log("Serving surveys from Client In-Memory Cache (0 Firestore Reads)");
    return _cache.surveys;
  }
  if (!db) return [];
  try {
    const q = query(collection(db, "surveys"), orderBy("createdAt", "desc"), limit(limitCount));
    const querySnapshot = await getDocs(q);
    const surveys = [];
    querySnapshot.forEach((doc) => {
      surveys.push({ id: doc.id, ...doc.data() });
    });
    _cache.surveys = surveys;
    return surveys;
  } catch (e) {
    console.warn("Surveys orderBy query warning, fallback to direct fetch:", e);
    try {
      const querySnapshot = await getDocs(collection(db, "surveys"));
      const surveys = [];
      querySnapshot.forEach((doc) => {
        surveys.push({ id: doc.id, ...doc.data() });
      });
      _cache.surveys = surveys;
      return surveys;
    } catch (err2) {
      console.error("Error fetching surveys:", err2);
      return [];
    }
  }
}

export async function fetchUserSurveysHistory(userId) {
  if (!db || !userId) return [];
  try {
    const surveys = await fetchRecentSurveys(200);
    const history = surveys.filter(s => s.userId === userId);
    history.sort((a, b) => {
      const tA = a.createdAt ? (a.createdAt.seconds || 0) : 0;
      const tB = b.createdAt ? (b.createdAt.seconds || 0) : 0;
      return tB - tA;
    });
    return history;
  } catch (e) {
    console.error("Error fetching user survey history:", e);
    return [];
  }
}

export async function saveProvincialStats(statsData) {
  if (!db) return { success: false, error: "Database not connected" };
  try {
    const statsRef = doc(db, "provincial_stats", "general_baseline");
    await setDoc(statsRef, {
      ...statsData,
      updatedBy: currentUserProfile ? currentUserProfile.email : "admin",
      updatedAt: serverTimestamp()
    });
    clearFirestoreCache('provincialStats');
    return { success: true };
  } catch (e) {
    console.error("Error saving provincial stats:", e);
    return { success: false, error: e.message };
  }
}

export async function fetchProvincialStats(forceRefresh = false) {
  if (_cache.provincialStats && !forceRefresh) {
    console.log("Serving provincial stats from Client In-Memory Cache");
    return _cache.provincialStats;
  }
  if (!db) return null;
  try {
    const statsRef = doc(db, "provincial_stats", "general_baseline");
    const statsSnap = await getDoc(statsRef);
    if (statsSnap.exists()) {
      _cache.provincialStats = statsSnap.data();
      return _cache.provincialStats;
    }
    return null;
  } catch (e) {
    console.error("Error fetching provincial stats:", e);
    return null;
  }
}

export async function saveCareerIncomeGroup(careerData) {
  if (!db) return { success: false, error: "Database not connected" };
  try {
    const docRef = doc(db, "career_income_groups", careerData.categoryId);
    await setDoc(docRef, {
      ...careerData,
      incomeGap: Number(careerData.outflowIncome) - Number(careerData.localIncome),
      updatedBy: currentUserProfile ? currentUserProfile.email : "admin",
      updatedAt: serverTimestamp()
    });
    clearFirestoreCache('careerGroups');
    return { success: true };
  } catch (e) {
    console.error("Error saving career group income:", e);
    return { success: false, error: e.message };
  }
}

export async function fetchCareerIncomeGroups(forceRefresh = false) {
  if (_cache.careerGroups && !forceRefresh) {
    console.log("Serving career groups from Client In-Memory Cache");
    return _cache.careerGroups;
  }
  if (!db) return [];
  try {
    const querySnapshot = await getDocs(collection(db, "career_income_groups"));
    const groups = [];
    querySnapshot.forEach((doc) => {
      groups.push({ id: doc.id, ...doc.data() });
    });
    _cache.careerGroups = groups;
    return groups;
  } catch (e) {
    console.error("Error fetching career income groups:", e);
    return [];
  }
}

export async function saveJobOpening(jobData) {
  if (!db) return { success: false, error: "Database not connected" };
  try {
    const docRef = await addDoc(collection(db, "job_openings"), {
      ...jobData,
      createdBy: currentUserProfile ? currentUserProfile.email : "system",
      createdAt: serverTimestamp()
    });
    clearFirestoreCache('jobOpenings');
    return { success: true, id: docRef.id };
  } catch (e) {
    console.error("Error saving job opening:", e);
    return { success: false, error: e.message };
  }
}

export async function fetchJobOpenings(forceRefresh = false) {
  if (_cache.jobOpenings && !forceRefresh) {
    console.log("Serving job openings from Client In-Memory Cache");
    return _cache.jobOpenings;
  }
  if (!db) return [];
  try {
    const q = query(collection(db, "job_openings"), orderBy("createdAt", "desc"));
    const querySnapshot = await getDocs(q);
    const jobs = [];
    querySnapshot.forEach((doc) => {
      jobs.push({ id: doc.id, ...doc.data() });
    });
    _cache.jobOpenings = jobs;
    return jobs;
  } catch (e) {
    console.warn("Job openings orderBy query warning, fallback to direct fetch:", e);
    try {
      const querySnapshot = await getDocs(collection(db, "job_openings"));
      const jobs = [];
      querySnapshot.forEach((doc) => {
        jobs.push({ id: doc.id, ...doc.data() });
      });
      _cache.jobOpenings = jobs;
      return jobs;
    } catch (err2) {
      console.error("Error fetching job openings:", err2);
      return [];
    }
  }
}

export async function deleteJobOpening(jobId) {
  if (!db) return { success: false, error: "Database not connected" };
  try {
    await deleteDoc(doc(db, "job_openings", jobId));
    clearFirestoreCache('jobOpenings');
    return { success: true };
  } catch (e) {
    console.error("Error deleting job opening:", e);
    return { success: false, error: e.message };
  }
}

export async function updateJobOpening(jobId, jobData) {
  if (!db) return { success: false, error: "Database not connected" };
  try {
    await updateDoc(doc(db, "job_openings", jobId), {
      ...jobData,
      updatedBy: currentUserProfile ? currentUserProfile.email : "system",
      updatedAt: serverTimestamp()
    });
    clearFirestoreCache('jobOpenings');
    return { success: true };
  } catch (e) {
    console.error("Error updating job opening:", e);
    return { success: false, error: e.message };
  }
}

export async function saveProvincialBudget(budgetData) {
  if (!db) return { success: false, error: "Database not connected" };
  try {
    const docRef = await addDoc(collection(db, "provincial_budgets"), {
      ...budgetData,
      createdBy: currentUserProfile ? currentUserProfile.email : "system",
      createdAt: serverTimestamp()
    });
    clearFirestoreCache('provincialBudgets');
    return { success: true, id: docRef.id };
  } catch (e) {
    console.error("Error saving budget:", e);
    return { success: false, error: e.message };
  }
}

export async function deleteProvincialBudget(budgetId) {
  if (!db) return { success: false, error: "Database not connected" };
  try {
    await deleteDoc(doc(db, "provincial_budgets", budgetId));
    clearFirestoreCache('provincialBudgets');
    return { success: true };
  } catch (e) {
    console.error("Error deleting budget:", e);
    return { success: false, error: e.message };
  }
}

export async function updateProvincialBudget(budgetId, budgetData) {
  if (!db) return { success: false, error: "Database not connected" };
  try {
    await updateDoc(doc(db, "provincial_budgets", budgetId), {
      ...budgetData,
      updatedBy: currentUserProfile ? currentUserProfile.email : "system",
      updatedAt: serverTimestamp()
    });
    clearFirestoreCache('provincialBudgets');
    return { success: true };
  } catch (e) {
    console.error("Error updating budget:", e);
    return { success: false, error: e.message };
  }
}

export async function deleteCareerIncomeGroup(categoryId) {
  if (!db) return { success: false, error: "Database not connected" };
  try {
    await deleteDoc(doc(db, "career_income_groups", categoryId));
    clearFirestoreCache('careerGroups');
    return { success: true };
  } catch (e) {
    console.error("Error deleting career group:", e);
    return { success: false, error: e.message };
  }
}

export async function fetchProvincialBudgets(forceRefresh = false) {
  if (_cache.provincialBudgets && !forceRefresh) {
    console.log("Serving provincial budgets from Client In-Memory Cache");
    return _cache.provincialBudgets;
  }
  if (!db) return [];
  try {
    const q = query(collection(db, "provincial_budgets"), orderBy("createdAt", "desc"));
    const querySnapshot = await getDocs(q);
    const budgets = [];
    querySnapshot.forEach((doc) => {
      budgets.push({ id: doc.id, ...doc.data() });
    });
    _cache.provincialBudgets = budgets;
    return budgets;
  } catch (e) {
    console.warn("Provincial budgets orderBy query warning, fallback to direct fetch:", e);
    try {
      const querySnapshot = await getDocs(collection(db, "provincial_budgets"));
      const budgets = [];
      querySnapshot.forEach((doc) => {
        budgets.push({ id: doc.id, ...doc.data() });
      });
      _cache.provincialBudgets = budgets;
      return budgets;
    } catch (err2) {
      console.error("Error fetching budgets:", err2);
      return [];
    }
  }
}

export async function calculateRealtimeKPIMetrics() {
  let provincialStats = null;
  let surveys = [];
  let careerGroups = [];
  let jobs = [];
  let budgets = [];

  try { provincialStats = await fetchProvincialStats(); } catch(e) {}
  try { surveys = await fetchRecentSurveys(100); } catch(e) {}
  try { careerGroups = await fetchCareerIncomeGroups(); } catch(e) {}
  try { jobs = await fetchJobOpenings(); } catch(e) {}
  try { budgets = await fetchProvincialBudgets(); } catch(e) {}

  // Auto-seed if Firestore database is empty to ensure data is always present
  if (!provincialStats && careerGroups.length === 0 && jobs.length === 0 && budgets.length === 0) {
    console.log("Firestore empty: Auto-seeding baseline dataset...");
    await seedBaselineDataToFirebase();
    try { provincialStats = await fetchProvincialStats(); } catch(e) {}
    try { careerGroups = await fetchCareerIncomeGroups(); } catch(e) {}
    try { jobs = await fetchJobOpenings(); } catch(e) {}
    try { budgets = await fetchProvincialBudgets(); } catch(e) {}
  }

  // 1. Graduates Metric
  const isLiveGraduates = !!(provincialStats && (provincialStats.graduatesCount || provincialStats.graduatesCount === 0));
  const graduatesCount = isLiveGraduates ? Number(provincialStats.graduatesCount) : 0;
  const graduatesSource = isLiveGraduates ? (provincialStats.referenceSource || "สถิติสดจาก Firestore") : "รอแอดมินป้อนข้อมูล";
  const graduatesYear = isLiveGraduates ? (provincialStats.year || "2567") : "-";

  // 2. Brain Drain Rate Metric (Hybrid Model: Deduplicate 1 UID = 1 Voice using Latest Submission)
  let calculatedBrainDrainRate = null;
  if (surveys.length > 0) {
    const latestSurveysMap = new Map();
    surveys.forEach(s => {
      const uid = s.userId || s.id;
      if (!latestSurveysMap.has(uid)) {
        latestSurveysMap.set(uid, s);
      }
    });
    const deduplicatedSurveys = Array.from(latestSurveysMap.values());

    let totalRiskScore = 0;
    deduplicatedSurveys.forEach(s => {
      const summary = (s.aiRecommendationSummary || s.brainDrainRisk || "").trim();
      if (summary === "สูง") totalRiskScore += 0.80;
      else if (summary === "ปานกลาง") totalRiskScore += 0.50;
      else if (summary === "ต่ำ") totalRiskScore += 0.20;
      else if (s.returnIntent && (s.returnIntent.includes("ต่างจังหวัด") || s.returnIntent.includes("ย้าย"))) totalRiskScore += 0.80;
      else if (s.returnIntent && s.returnIntent.includes("ลังเล")) totalRiskScore += 0.50;
      else if (s.returnIntent && (s.returnIntent.includes("100%") || s.returnIntent.includes("ชุมพร"))) totalRiskScore += 0.20;
      else totalRiskScore += 0.50;
    });
    calculatedBrainDrainRate = Number(((totalRiskScore / deduplicatedSurveys.length) * 100).toFixed(1));
  }
  const isLiveBrainDrain = surveys.length > 0 && calculatedBrainDrainRate !== null;
  const brainDrainRate = isLiveBrainDrain ? calculatedBrainDrainRate : 0;

  // 3. Avg Income Gap Metric
  let calculatedAvgIncomeGap = null;
  if (careerGroups.length > 0) {
    const totalGap = careerGroups.reduce((acc, curr) => acc + (Number(curr.incomeGap) || 0), 0);
    calculatedAvgIncomeGap = Math.round(totalGap / careerGroups.length);
  }
  const isLiveIncomeGap = careerGroups.length > 0 && calculatedAvgIncomeGap !== null;
  const avgIncomeGap = isLiveIncomeGap ? calculatedAvgIncomeGap : 0;

  // 4. Districts Metric
  const activeDistrictsSet = new Set();
  jobs.forEach(j => { if (j.district) activeDistrictsSet.add(j.district); });
  budgets.forEach(b => { if (b.district && b.district !== "ทุกอำเภอในจังหวัดชุมพร") activeDistrictsSet.add(b.district); });
  const isLiveDistricts = activeDistrictsSet.size > 0;
  const activeDistrictsCount = isLiveDistricts ? activeDistrictsSet.size : 0;

  return {
    isLiveGraduates,
    graduatesCount,
    graduatesSource,
    graduatesYear,
    
    isLiveBrainDrain,
    brainDrainRate,
    surveySampleCount: surveys.length,
    
    isLiveIncomeGap,
    avgIncomeGap,
    careerGroups,
    
    isLiveDistricts,
    activeDistrictsCount,
    totalJobs: jobs.length,
    totalBudgets: budgets.length
  };
}

export async function seedBaselineDataToFirebase() {
  if (!db) return { success: false, error: "Database not connected" };
  
  try {
    // 1. Save Provincial Stats Baseline
    await saveProvincialStats({
      year: "2567",
      graduatesCount: 4800,
      referenceSource: "สถิติมูลฐานสถิติจังหวัดชุมพร & กระทรวงการอุดมศึกษาฯ"
    });

    // 2. Save 5 Career Income Groups
    const sampleCareerGroups = [
      { categoryId: "cat1", categoryName: "1. เทคโนโลยี ดิจิทัล และไอที (IT & Digital Tech)", localIncome: 19000, outflowIncome: 38000 },
      { categoryId: "cat2", categoryName: "2. เกษตรอุตสาหกรรม แปรรูป และสมาร์ตฟาร์มมิ่ง (Agri-Tech)", localIncome: 17500, outflowIncome: 31000 },
      { categoryId: "cat3", categoryName: "3. การท่องเที่ยว การบริการ และโรงแรม (Hospitality)", localIncome: 16000, outflowIncome: 29500 },
      { categoryId: "cat4", categoryName: "4. บริหารการค้า โลจิสติกส์ และการเงิน (Business & Trade)", localIncome: 18000, outflowIncome: 32500 },
      { categoryId: "cat5", categoryName: "5. วิชาชีพเฉพาะทาง สาธารณสุข และงานราชการ (Public Sector)", localIncome: 21000, outflowIncome: 34000 }
    ];

    for (const group of sampleCareerGroups) {
      await saveCareerIncomeGroup(group);
    }

    // 3. Save Sample Job Openings
    const sampleJobs = [
      { title: "นักการตลาดดิจิทัล / E-Commerce Specialist", company: "บจก. ชุมพรทุเรียนส่งออก", district: "อำเภอหลังสวน", salary: "22,000 - 30,000", skills: "Digital Marketing, Social Ads, English" },
      { title: "วิศวกรแปรรูปเกษตร & Smart Farming", company: "วิสาหกิจชุมชนเกษตรยั่งยืนชุมพร", district: "อำเภอเมืองชุมพร", salary: "25,000 - 35,000", skills: "IoT, Smart Farming, Quality Control" },
      { title: "ผู้จัดการโรงแรม & การท่องเที่ยวเชิงนิเวศ", company: "หาดทรายรี รีสอร์ท & สปา", district: "อำเภอปะทิว", salary: "20,000 - 28,000", skills: "Hospitality Management, Communication" }
    ];

    for (const job of sampleJobs) {
      await saveJobOpening(job);
    }

    // 4. Save Sample Provincial Budgets
    const sampleBudgets = [
      { strategy: "ยุทธศาสตร์การสร้างมูลค่าเพิ่มภาคเกษตรและเกษตรอุตสาหกรรม", title: "โครงการยกระดับ Smart Farming และแปรรูปทุเรียนเกรดพรีเมียม", amount: 4500000, district: "อำเภอหลังสวน" },
      { strategy: "ยุทธศาสตร์การพัฒนาทักษะแรงงาน เทคโนโลยี และเศรษฐกิจใหม่", title: "โครงการศูนย์ฝึกทักษะ AI & Digital Career for Chumphon Youth", amount: 3200000, district: "อำเภอเมืองชุมพร" },
      { strategy: "ยุทธศาสตร์การส่งเสริมการท่องเที่ยวเชิงนิเวศและวัฒนธรรมยั่งยืน", title: "โครงการพัฒนาชายหาดปะทิวสู่แหล่งท่องเที่ยวคาร์บอนต่ำ", amount: 2800000, district: "อำเภอปะทิว" }
    ];

    for (const budget of sampleBudgets) {
      await saveProvincialBudget(budget);
    }

    return { success: true };
  } catch (err) {
    console.error("Error seeding baseline data:", err);
    return { success: false, error: err.message };
  }
}

export async function savePolicyFeedback(feedbackData) {
  if (!db) return { success: false, error: "Database not connected" };
  try {
    const docRef = await addDoc(collection(db, "policy_feedbacks"), {
      ...feedbackData,
      createdBy: currentUserProfile ? currentUserProfile.email : "anonymous",
      createdAt: serverTimestamp()
    });
    return { success: true, id: docRef.id };
  } catch (e) {
    console.error("Error saving policy feedback:", e);
    return { success: false, error: e.message };
  }
}

export async function fetchPolicyFeedbacks(limitCount = 30) {
  if (!db) return [];
  try {
    const q = query(collection(db, "policy_feedbacks"), orderBy("createdAt", "desc"), limit(limitCount));
    const querySnapshot = await getDocs(q);
    const feedbacks = [];
    querySnapshot.forEach((doc) => {
      feedbacks.push({ id: doc.id, ...doc.data() });
    });
    return feedbacks;
  } catch (e) {
    console.warn("Policy feedbacks orderBy query warning, fallback to direct fetch:", e);
    try {
      const querySnapshot = await getDocs(collection(db, "policy_feedbacks"));
      const feedbacks = [];
      querySnapshot.forEach((doc) => {
        feedbacks.push({ id: doc.id, ...doc.data() });
      });
      feedbacks.sort((a, b) => {
        const tA = a.createdAt ? (a.createdAt.seconds || 0) : 0;
        const tB = b.createdAt ? (b.createdAt.seconds || 0) : 0;
        return tB - tA;
      });
      return feedbacks;
    } catch (err2) {
      console.error("Error fetching policy feedbacks:", err2);
      return [];
    }
  }
}

export async function deletePolicyFeedback(feedbackId) {
  if (!db) return { success: false, error: "Database not connected" };
  try {
    await deleteDoc(doc(db, "policy_feedbacks", feedbackId));
    return { success: true };
  } catch (e) {
    console.error("Error deleting policy feedback:", e);
    return { success: false, error: e.message };
  }
}

export { auth, db };


