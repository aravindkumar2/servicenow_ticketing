document.addEventListener("DOMContentLoaded", async () => {

  let allRows = [];
  const ITIL_CATEGORIES = ["Software", "Hardware", "Network"];
  let filteredRows = [];

  const tableContainer = document.getElementById("tableContainer");
  const searchInput = document.getElementById("searchInput");
  const priorityFilter = document.getElementById("priorityFilter");
  const stateFilter = document.getElementById("stateFilter");
   const logoutBtn = document.getElementById("logoutBtn");

  const roleFilter = document.getElementById("roleFilter");
  const deptFilter = document.getElementById("deptFilter");
  const pageTitle = document.getElementById("pageTitle");
  /* ================= ROLE → DYNAMIC SECOND FILTER ================= */

function updateSecondFilterUI() {

  if (!roleFilter || !deptFilter) return;

  const r = roleFilter.value;

  // reset first
  deptFilter.innerHTML = "";
  deptFilter.style.display = "none";

  // ITIL → show categories
  if (r === "itil") {
    deptFilter.style.display = "";
    deptFilter.innerHTML = `
      <option value="">All Categories</option>
      <option value="Software">Software</option>
      <option value="Hardware">Hardware</option>
      <option value="Network">Network</option>
    `;
  }

  // End User → show departments (dynamic — will be filled later)
  else if (r === "end_user") {
    deptFilter.style.display = "";
    deptFilter.innerHTML = `<option value="">All Departments</option>`;
    populateDepartments(); // load from users table
  }

  // Admin or blank → hide second filter
  else {
    deptFilter.style.display = "none";
  }
}


  /* ================= MODE ================= */

  const params = new URLSearchParams(location.search);
  const mode = params.get("mode") || "all";

  if (mode === "users") {
    pageTitle.textContent = "Users";
    priorityFilter && (priorityFilter.style.display = "none");
    stateFilter && (stateFilter.style.display = "none");
    searchInput.placeholder = "Search by name or email";
  } else {
    pageTitle.textContent = "Tickets";
    roleFilter && (roleFilter.style.display = "none");
    deptFilter && (deptFilter.style.display = "none");
    searchInput.placeholder = "Search by ticket number or description";
  }

  /* ================= USER ================= */

  const localUser = JSON.parse(localStorage.getItem("loggedInUser"));
  if (!localUser) return location.href = "login.html";

  const { data: user } = await supabaseclient
    .from("users")
    .select("id,first_name,last_name,role,category,email,department")
    .eq("email", localUser.email)
    .single();

  const role = user.role.toLowerCase();
  const isManager =
    role === "end_user" &&
    (user.department || "").toLowerCase() === "manager";

  /* ===== PROFILE HEADER ===== */

  const usernameEl = document.getElementById("username");
  const avatarEl = document.getElementById("userAvatar");
  const roleEl = document.getElementById("userRole");
  const profileMenu = document.getElementById("profileMenu");
  const userInfo = document.querySelector(".user-info");
 

  const fullName =
    ((user.first_name || "") + " " + (user.last_name || "")).trim();

  usernameEl.textContent = fullName || user.email;
  avatarEl.textContent = (user.first_name || "U")[0].toUpperCase();

 let displayRole = "";
 userInfo?.addEventListener("click", (e) => {
  e.stopPropagation();
  profileMenu.classList.toggle("show");
});
 
document.addEventListener("click", () => {
  profileMenu.classList.remove("show");
});

if (role === "admin") {
  displayRole = "Admin";
} 
else if (role === "itil") {
  displayRole = "ITIL";
} 
else if (role === "end_user") {
  const dept = user.department || "";
  if (dept) {
    displayRole = dept.charAt(0).toUpperCase() + dept.slice(1);
  } else {
    displayRole = "End User";
  }
}
else {
  displayRole = role;
}

roleEl.textContent = displayRole;

 
/* ================= LOGOUT ================= */
 
logoutBtn?.addEventListener("click", (e) => {
  e.stopPropagation();
 
  if (confirm("Are you sure you want to logout?")) {
    localStorage.removeItem("loggedInUser");
    location.href = "employeelogin.html";
  }
});
 
 


  /* ================= WORKING HOURS ================= */

  const { data: whRows } =
    await supabaseclient.from("working_hours").select("*");

  const { data: holidayRows } =
    await supabaseclient.from("holidays").select("holiday_date");

  const HOLIDAYS = new Set(
    (holidayRows || []).map(h => h.holiday_date)
  );

  const WH = {};
  (whRows || []).forEach(r => WH[r.day_of_week] = r);

  function getDayCfg(d) {
    const dow = d.getDay() === 0 ? 7 : d.getDay();
    return WH[dow];
  }

  function isWorkingMinute(d) {
    const cfg = getDayCfg(d);
    if (!cfg || !cfg.is_working_day) return false;
    if (HOLIDAYS.has(d.toISOString().slice(0,10))) return false;
    if (!cfg.start_time || !cfg.end_time) return false;

    const [sh, sm] = cfg.start_time.split(":").map(Number);
    const [eh, em] = cfg.end_time.split(":").map(Number);

    const mins = d.getHours()*60 + d.getMinutes();
    const startM = sh*60 + sm;
    const endM = eh*60 + em;

    return mins >= startM && mins < endM;
  }

  function businessMinutesBetween(start, end) {
    if (end <= start) return 0;
    let cur = new Date(start);
    let mins = 0;
    while (cur < end) {
      if (isWorkingMinute(cur)) mins++;
      cur = new Date(cur.getTime() + 60000);
    }
    return mins;
  }

  /* ================= SLA ================= */
function getSLAProgress(t) {
  if (!t.sla_start_time || !t.sla_minutes) return 0;

  const endTime =
    (t.state === "Closed" || t.state === "Resolved")
      ? new Date(t.updated_at)
      : new Date();

  const used = businessMinutesBetween(
    new Date(t.sla_start_time),
    endTime
  );

  return Math.min((used / t.sla_minutes) * 100, 100);
}


function getSLARemaining(t) {
  if (!t.sla_minutes) return "-";

  if (t.state === "Closed" || t.state === "Resolved")
    return t.state;

  const used = businessMinutesBetween(
    new Date(t.sla_start_time),
    new Date()
  );

  const remain = t.sla_minutes - used;
  if (remain <= 0) return "Breached";

  return `${Math.floor(remain/60)}h ${remain%60}m`;
}


  function getSLAColor(p) {
    if (p < 50) return "#22c55e";
    if (p < 75) return "#f59e0b";
    return "#ef4444";
  }

  function formatDate(d) {
    if (!d) return "-";
    return new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      dateStyle: "short",
      timeStyle: "medium"
    }).format(new Date(d));
  }

  /* ================= LOAD USERS ================= */

  async function loadUsers() {

    const { data } = await supabaseclient
      .from("users")
      .select("*")
      .order("created_at", { ascending:false });

    allRows = data || [];
    filteredRows = [...allRows];

//     function loadDeptOptions() {
//   const depts = [...new Set(allRows.map(u => u.department).filter(Boolean))];

//   deptFilter.innerHTML =
//     `<option value="">All Departments</option>` +
//     depts.map(d => `<option value="${d}">${d}</option>`).join("");
// }
// function loadCategoryOptions() {
//   deptFilter.innerHTML =
//     `<option value="">All Categories</option>` +
//     ITIL_CATEGORIES.map(c =>
//       `<option value="${c}">${c}</option>`
//     ).join("");
// }


    renderUsers(filteredRows);
  }

  function populateDepartments() {
  const depts = [...new Set(allRows.map(u => u.department).filter(Boolean))];

  deptFilter.innerHTML =
    `<option value="">All Departments</option>` +
    depts.map(d => `<option value="${d}">${d}</option>`).join("");
}

  /* ================= LOAD TICKETS ================= */

  async function loadTickets() {

    let q = supabaseclient
      .from("tickets")
      .select(`*,assigned_user:users!tickets_assigned_to_fkey(first_name,last_name)`)
      .order("updated_at", { ascending:false });

    // ✅ FIXED: Use if-else-if to apply ONLY ONE mode filter (no mixing)
    if (mode === "assigned") {
      q = q.eq("assigned_to", user.id);
    } else if (mode === "self") {
      q = q.eq("requester_email", user.email);
    } else if (mode === "all") {
      if (!(role === "admin" || isManager)) {
        q = q.eq("requester_email", user.email);
      }
    }

    const { data } = await q;

    allRows = data || [];
    filteredRows = [...allRows];
    renderTickets(filteredRows);
  }

  /* ================= FILTER ================= */

  function applyFilters() {

    const s = (searchInput.value || "").toLowerCase();

    if (mode === "users") {

      const r = roleFilter?.value;
      const d = deptFilter?.value;

     filteredRows = allRows.filter(u =>
  (!s ||
    (u.first_name || "").toLowerCase().includes(s) ||
    (u.last_name || "").toLowerCase().includes(s) ||
    (u.email || "").toLowerCase().includes(s)) &&
  (!r || u.role === r) &&
  (
    !d ||
    (r === "itil" && u.category === d) ||
    (r === "end_user" && u.department === d)
  )
);


      renderUsers(filteredRows);
      return;
    }

    const p = priorityFilter?.value;
    const st = stateFilter?.value;

    filteredRows = allRows.filter(t =>
      (!s ||
        (t.ticket_number || "").toLowerCase().includes(s) ||
        (t.short_description || "").toLowerCase().includes(s)) &&
      (!p || t.priority === p) &&
      (!st || t.state === st)
    );

    renderTickets(filteredRows);
  }

  searchInput.oninput = applyFilters;
  priorityFilter && (priorityFilter.onchange = applyFilters);
  stateFilter && (stateFilter.onchange = applyFilters);
  if (roleFilter) {
  roleFilter.onchange = () => {
    updateSecondFilterUI();
    applyFilters();
  };
}

  deptFilter && (deptFilter.onchange = applyFilters);

  /* ================= USERS TABLE ================= */

  function renderUsers(rows) {

    if (!rows.length) {
      tableContainer.innerHTML = "<p>No users</p>";
      return;
    }

    let html = `<table class="ticket-table"><thead><tr>
      <th>First</th><th>Last</th><th>Email</th>
      <th>Role</th><th>Department</th>
      <th>Category</th><th>Created</th><th>Action</th>
      </tr></thead><tbody>`;

    rows.forEach(u => {

      html += `<tr>
        <td>${u.first_name}</td>
        <td>${u.last_name}</td>
        <td>${u.email}</td>
        <td>${u.role}</td>
        <td>${u.department || "Null"}</td>
        <td>${u.category || "Null"}</td>
        <td>${formatDate(u.created_at)}</td>
        <td>
          ${role === "admin"
            ? `<button class="delete-btn" onclick="deleteUser('${u.id}')">Delete</button>`
            : "-"}
        </td>
      </tr>`;
    });

    tableContainer.innerHTML = html + "</tbody></table>";
  }

  window.deleteUser = async function(id) {
    const user = allRows.find(u => u.id === id);
    if (!confirm(`Delete user with email: ${user.email}?`)) return;
    await supabaseclient.from("users").delete().eq("id", id);
    loadUsers();
    updateSecondFilterUI();
  };

  /* ================= TICKETS TABLE ================= */

  function renderTickets(rows) {

    if (!rows.length) {
      tableContainer.innerHTML = "<p>Number tickets</p>";
      return;
    }

    let html = `<table class="ticket-table"><thead><tr>
      <th>Number</th><th>Description</th><th>Category</th>
      <th>Priority</th><th>State</th>
      <th>Opened By</th><th>Assigned</th>
      <th>Created</th><th>Updated at</th><th>SLA</th>
      </tr></thead><tbody>`;

    rows.forEach(t => {

      const assigned =
        t.assigned_user
          ? t.assigned_user.first_name+" "+t.assigned_user.last_name
          : "Not Assigned";

      const isOwnTicket =
        (t.requester_email || "").toLowerCase() === user.email.toLowerCase();

      // ✅ FIXED — manager can edit all tickets
      const isCreator =
  (t.requester_email || "").toLowerCase() ===
  user.email.toLowerCase();

const canEdit =
  role === "admin" ||
  isManager ||
  (role === "itil" && t.assigned_to === user.id) ||
  isCreator;


      const ticketNo = canEdit
        ? `<a href="ticket-update.html?id=${t.id}&mode=${mode}">${t.ticket_number}</a>`
        : t.ticket_number;

      const prog = getSLAProgress(t);

      html += `<tr>
        <td>${ticketNo}</td>
        <td>${t.short_description}</td>
        <td>${t.category}</td>
        <td>${t.priority}</td>
        <td>${t.state}</td>
        <td>${t.opened_by}</td>
        <td>${assigned}</td>
        <td>${formatDate(t.created_at)}</td>
        <td>${formatDate(t.updated_at)}</td>
        
        <td>
          <div class="sla-bar-bg">
            <div class="sla-bar-fill"
              style="width:${prog}%;background:${getSLAColor(prog)}">
            </div>
          </div>
          <small>${prog.toFixed(1)}% | ${getSLARemaining(t)}</small>
        </td>
      </tr>`;
    });

    tableContainer.innerHTML = html + "</tbody></table>";
  }

  /* ================= INIT ================= */

  if (mode === "users") {

  if (!(role === "admin" || isManager)) {
    Swal.fire("Access Denied", "Not authorized", "error");
    location.href = "ticket-list.html";
    return;
  }

  await loadUsers();
}
else await loadTickets();
  updateSecondFilterUI();
  setInterval(() => {
    if (mode !== "users") renderTickets(filteredRows);
  }, 60000);

});



