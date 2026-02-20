document.addEventListener("DOMContentLoaded", async () => {
 
  let barChartInstance = null;
  let pieChartInstance = null;
 
  /* ================================
     GET LOGGED-IN USER
  ================================= */
  async function getLoggedInUser() {
    const localUser = JSON.parse(localStorage.getItem("loggedInUser"));
 
    if (!localUser || !localUser.email) {
      return { id: null, role: "guest", department: null };
    }
 
    const { data } = await supabaseclient
      .from("users")
      .select("id, role, department")
      .eq("email", localUser.email)
      .maybeSingle();
 
    return {
      id: data?.id || null,
      role: (data?.role || "end_user").toLowerCase(),
      department: (data?.department || "").toLowerCase()
    };
  }
 
  const user = await getLoggedInUser();
  console.log("👤 Reports user:", user);
 
  /* ================================
     LOAD REPORT DATA
  ================================= */
  async function loadReportTickets() {
 
    let query = supabaseclient
      .from("tickets")
      .select("state, priority, assigned_to");
 
    // ✅ ADMIN & MANAGER → ALL TICKETS
    if (user.role === "admin" || user.department === "manager") {
      console.log("👑 Admin / Manager → All tickets");
      // no filter
    }
 
    // ✅ ITIL → ONLY ASSIGNED TICKETS
    else if (user.role === "itil") {
      console.log("🛠 ITIL → Assigned tickets only");
      query = query.eq("assigned_to", user.id);
    }
 
    // ❌ END USER / OTHERS → NO REPORTS ACCESS
    else {
      console.log("🚫 End user → No reports access");
      clearDashboard();
      return;
    }
 
    const { data, error } = await query;
 
    if (error) {
      console.error("❌ Report fetch error:", error);
      clearDashboard();
      return;
    }
 
    buildReports(data || []);
  }
 
  /* ================================
     CLEAR DASHBOARD
  ================================= */
  function clearDashboard() {
    document.getElementById("total-tickets-count").textContent = "0";
 
    document.getElementById("status-open-count").textContent = "0";
    document.getElementById("status-inprogress-count").textContent = "0";
    document.getElementById("status-resolved-count").textContent = "0";
    document.getElementById("status-closed-count").textContent = "0";
 
    document.getElementById("priority-critical-count").textContent = "0";
    document.getElementById("priority-high-count").textContent = "0";
    document.getElementById("priority-medium-count").textContent = "0";
    document.getElementById("priority-low-count").textContent = "0";
  }
 
  /* ================================
     BUILD REPORT COUNTS
  ================================= */
  function buildReports(tickets) {
 
    document.getElementById("total-tickets-count").textContent = tickets.length;
 
    const status = {
      Open: 0,
      "In Progress": 0,
      Resolved: 0,
      Closed: 0
    };
 
    const priority = {
      Critical: 0,
      High: 0,
      Medium: 0,
      Low: 0
    };
 
    tickets.forEach(t => {
      if (status[t.state] !== undefined) {
        status[t.state]++;
      }
 
      if (priority[t.priority] !== undefined) {
        priority[t.priority]++;
      }
    });
 
    document.getElementById("status-open-count").textContent = status.Open;
    document.getElementById("status-inprogress-count").textContent = status["In Progress"];
    document.getElementById("status-resolved-count").textContent = status.Resolved;
    document.getElementById("status-closed-count").textContent = status.Closed;
 
    document.getElementById("priority-critical-count").textContent = priority.Critical;
    document.getElementById("priority-high-count").textContent = priority.High;
    document.getElementById("priority-medium-count").textContent = priority.Medium;
    document.getElementById("priority-low-count").textContent = priority.Low;
 
    renderCharts(status, priority);
  }
 
  /* ================================
     RENDER CHARTS
  ================================= */
  function renderCharts(status, priority) {
 
    if (barChartInstance) barChartInstance.destroy();
    if (pieChartInstance) pieChartInstance.destroy();
 
    // BAR CHART – STATUS
    barChartInstance = new Chart(document.getElementById("ChartBar"), {
      type: "bar",
      data: {
        labels: ["Open", "In Progress", "Resolved", "Closed"],
        datasets: [{
          label: "Tickets",
          data: [
            status.Open,
            status["In Progress"],
            status.Resolved,
            status.Closed
          ]
        }]
      },
      options: {
        responsive: true,
        plugins: {
          legend: { display: false }
        }
      }
    });
 
    // PIE CHART – PRIORITY
    pieChartInstance = new Chart(document.getElementById("PieChart"), {
      type: "pie",
      data: {
        labels: ["Critical", "High", "Medium", "Low"],
        datasets: [{
          data: [
            priority.Critical,
            priority.High,
            priority.Medium,
            priority.Low
          ]
        }]
      },
      options: {
        responsive: true
      }
    });
  }
 
  /* ================================
     INIT
  ================================= */
  loadReportTickets();
 
});
 
 