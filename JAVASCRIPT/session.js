/* ================================================ */
/* SESSION MANAGEMENT - DIRECT LOGOUT (OPTIMIZED)   */
/* ================================================ */
 
// ================================================
// CONFIGURATION
// ================================================
const SESSION_CONFIG = {
  IDLE_TIMEOUT_MINUTES: 21,
  
  
   // TESTING
};
 
// ================================================
// SESSION STATE
// ================================================
let lastActivityTime = Date.now();
let sessionCheckInterval = null;
 
// ================================================
// INITIALIZE
// ================================================
function initializeSessionManager() {
  const loggedInUser = localStorage.getItem("loggedInUser");
  if (!loggedInUser) {
    console.log("No active session");
    return;
  }
 
  console.log("✅ Session Manager Started");
  setupActivityListeners();
  startSessionMonitor();
}
 
// ================================================
// ACTIVITY TRACKING
// ================================================
function setupActivityListeners() {
  const events = [
    "mousemove",
    "mousedown",
    "keydown",
    "scroll",
    "touchstart",
    "click",
    "input"
  ];
 
  events.forEach(event =>
    document.addEventListener(event, () => {
      lastActivityTime = Date.now();
    })
  );
}
 
// ================================================
// MONITOR SESSION
// ================================================
function startSessionMonitor() {
  const idleTimeoutMs = SESSION_CONFIG.IDLE_TIMEOUT_MINUTES * 60 * 1000;
 
  sessionCheckInterval = setInterval(() => {
    const idleTime = Date.now() - lastActivityTime;
 
    if (idleTime >= idleTimeoutMs) {
      logoutDueToInactivity();
    }
  }, 1000); // check once per second
 
  console.log(
    `⏱️ Session timeout set to ${SESSION_CONFIG.IDLE_TIMEOUT_MINUTES} minute(s)`
  );
}
 
// ================================================
// LOGOUT HANDLERS
// ================================================
function logoutDueToInactivity() {
  console.log("❌ Session expired - Logging out");
 
  cleanupSession();
  alert("Your session has expired due to inactivity. Please login again.");
  window.location.href = "employeelogin.html";
}
 
function logoutUser() {
  console.log("👋 User logged out");
 
  cleanupSession();
  window.location.href = "employeelogin.html";
}
 
// ================================================
// CLEANUP
// ================================================
function cleanupSession() {
  localStorage.removeItem("loggedInUser");
  localStorage.removeItem("sessionId");
 
  if (sessionCheckInterval) {
    clearInterval(sessionCheckInterval);
    sessionCheckInterval = null;
  }
}
 
// ================================================
// AUTO INIT
// ================================================
document.addEventListener("DOMContentLoaded", initializeSessionManager);
 
window.addEventListener("beforeunload", () => {
  if (sessionCheckInterval) clearInterval(sessionCheckInterval);
});
 
 