const profile = document.getElementById("profile");
const profileMenu = document.getElementById("profileMenu");
const logoutBtn = document.getElementById("logoutBtn");
const usernameEl = document.getElementById("username");
const roleEl = document.getElementById("role");

/* ================= USER STORAGE ================= */

function getUser() {
  return JSON.parse(localStorage.getItem("loggedInUser"));
}

/* ================= ROLE LABEL DISPLAY ================= */

function formatRoleLabel(user) {

  const role = (user.role || "").toLowerCase();
  const dept = (user.department || "").trim();

  if (role === "admin") return "Admin";
  if (role === "itil") return "ITIL";

  if (role === "end_user") {
    if (dept) {
      return dept.charAt(0).toUpperCase() + dept.slice(1);
    }
    return "End User";
  }

  return role;
}

/* ================= LOAD PROFILE ================= */

function loadUserProfile() {

  const user = getUser();

  if (!user) {
    location.href = "employeelogin.html";
    return;
  }

  const fullName =
    ((user.first_name || "") + " " + (user.last_name || "")).trim();

  usernameEl.textContent = fullName || "User";
  roleEl.textContent = formatRoleLabel(user);

  applyRoleTiles(user);
}

loadUserProfile();

/* ================= TILE VISIBILITY ================= */

function applyRoleTiles(user) {

  const role = (user.role || "").toLowerCase();
  const dept = (user.department || "").toLowerCase();

  // ✅ Manager rule = end_user + department=manager
  const isManager = role === "end_user" && dept === "manager";

  const allow = new Set();

  // ---------- ADMIN ----------
  if (role === "admin") {
    allow.add("create");
    allow.add("all");
    allow.add("self");
    allow.add("reports");
    allow.add("users");
  }

  // ---------- MANAGER ----------
  else if (isManager) {
    allow.add("create");
    allow.add("all");
    allow.add("self");
    allow.add("reports");
    allow.add("users");
  }

  // ---------- ITIL ----------
  else if (role === "itil") {
    allow.add("create");
    allow.add("self");
    allow.add("reports");
    allow.add("assigned");
  }

  // ---------- END USER ----------
  else {
    allow.add("create");
    allow.add("self");
    allow.add("about");
  }

  document.querySelectorAll("[data-tile]").forEach(tile => {
    tile.style.display =
      allow.has(tile.dataset.tile) ? "flex" : "none";
  });
}

/* ================= PROFILE MENU ================= */

profile?.addEventListener("click", (e) => {
  e.stopPropagation();
  profileMenu?.classList.toggle("show");
});

document.addEventListener("click", () => {
  profileMenu?.classList.remove("show");
});

/* ================= LOGOUT ================= */

logoutBtn?.addEventListener("click", (e) => {
  e.stopPropagation();
  localStorage.removeItem("loggedInUser");
  location.href = "employeelogin.html";
});

/* ================= NAVIGATION ================= */

function go(page) {
  location.href = page;
}

window.go = go;
