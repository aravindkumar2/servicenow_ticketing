document.addEventListener("DOMContentLoaded", async () => {
 
  const params = new URLSearchParams(window.location.search);
  const ticketId = params.get("id");
  const backMode = params.get("mode") || "all";   // ✅ ADDED — preserve list mode
 
  if (!ticketId) {
    Swal.fire("Error", "Invalid ticket", "error");
    return;
  }
 
  /* ================= USER ================= */
 
  const localUser = JSON.parse(localStorage.getItem("loggedInUser"));
 
  const { data: me } = await supabaseclient
    .from("users")
    .select("id,role,department,email,first_name,last_name")
    .eq("email", localUser.email)
    .single();


     const role = (me.role || "").toLowerCase();
const dept = (me.department || "").toLowerCase();

    // ===== PROFILE LOAD (NEW) =====
  const usernameEl = document.getElementById("username");
  const roleEl = document.getElementById("role");

  const fullName =
    ((me.first_name || "") + " " + (me.last_name || "")).trim();
    
    
    const displayName =
    ((me.first_name || "") + " " + (me.last_name || "")).trim() || me.email;
    
    usernameEl.textContent = ((me.first_name || "") + " " + (me.last_name || "")).trim() || me.email;

    let displayRole = "";

if (role === "admin") {
  displayRole = "Admin";
} 
else if (role === "itil") {
  displayRole = "ITIL";
} 
else if (role === "end_user") {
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

const isAdmin = role === "admin";

const isManager =
  role === "end_user" &&
  dept === "manager";


const isEmployeeEndUser = role === "end_user" && dept === "employee";

// const canEditCoreFields =
//   isAdmin ||
//   isManager ||
//   isAssignedItil;


// everyone except end_user + employee

 
  /* ================= FETCH TICKET ================= */
 
  const { data: ticket, error } = await supabaseclient
    .from("tickets")
    .select(`*, assigned_user:users!tickets_assigned_to_fkey(id,first_name,last_name,email)`)
    .eq("id", ticketId)
    .single();
 
  if (error || !ticket) {
    Swal.fire("Error", "Ticket not found", "error");
    return;
  }

  /* ===== PERMISSION CHECK (UPDATED — ADMIN / MANAGER / ASSIGNED ITIL) ===== */

const isItil = role === "itil";

const isAssignedItil =
  isItil &&
  ticket.assigned_to === me.id;

const canEditCoreFields =
  isAdmin ||
  isManager ||
  isAssignedItil;


 
  let currentState = ticket.state;
  const isCreator =
  (ticket.requester_email || "").toLowerCase() ===
  me.email.toLowerCase();

// const isManager =
  // role === "end_user" && dept === "manager";

// const isAdmin = role === "admin";

 
  const resField = document.getElementById("resolutionField");
  const resBox = document.getElementById("resolutionNotes");
  const assignedInput = document.getElementById("assignedTo");
 
  /* ================= CANCEL BUTTON ================= */
  // ✅ FIXED: Ensure cancel button redirects with mode parameter
  const cancelBtn = document.getElementById("cancelBtn");
  if (cancelBtn) {
    cancelBtn.addEventListener("click", (e) => {
      e.preventDefault();
      location.href = `ticket-list.html?mode=${backMode}`;
    });
  }
 
  /* ================= FILL ================= */
 
  ticketNumber.textContent = ticket.ticket_number;
  shortDescription.value = ticket.short_description;
  description.value = ticket.description || "";
  openedBy.value = ticket.opened_by;
  priority.value = ticket.priority;
  category.value = ticket.category;
  role.value = ticket.role;
 
  assignedInput.value = ticket.assigned_user
    ? ticket.assigned_user.first_name + " " + ticket.assigned_user.last_name
    : "";
 
  createdAt.value =
    new Date(ticket.created_at).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });
 
  resBox.value = ticket.resolution_notes || "";
  /* ================= FIELD PERMISSIONS ================= */

if (!canEditCoreFields) {

  // employee end_user → only Activity & Notes allowed

  shortDescription.disabled = true;
  description.disabled = true;
  assignedInput.disabled = true;
  resBox.disabled = true;

  // disable state buttons
  document.querySelectorAll(".pill").forEach(b => b.disabled = true);

  // prevent submit updates except notes
  updateForm.querySelector("button[type=submit]").disabled = true;

} else {

  // everyone else → full edit access
  shortDescription.disabled = false;
  description.disabled = false;
  assignedInput.disabled = false;
  resBox.disabled = false;

  document.querySelectorAll(".pill").forEach(b => b.disabled = false);

}

 
 
  updateStateUI(currentState);
 
  if (currentState === "Resolved") resField.style.display = "block";
  renderLogs();

 
  /* ================= ATTACHMENT PREVIEW MODAL ================= */
 
 if (ticket.attachment) {

  const isWorker = ticket.assigned_to === me.id;

  if (isCreator || isWorker || isManager || isAdmin) {

    const { data } = await supabaseclient
      .storage
      .from("attachments")
      .createSignedUrl(ticket.attachment, 120);

    if (data?.signedUrl) {

      const box = document.createElement("div");
      box.style.marginTop = "8px";

      box.innerHTML = `<br>
        📎 Attachment:
        <a href="${data.signedUrl}" download
           class="btn secondary" target="_blank">
           Download File
        </a>
      `;

      description.parentElement.appendChild(box);
    }
  }
}

 
  /* ================= MANAGER ASSIGNED AUTOCOMPLETE ================= */
 
  let selectedAssignee = ticket.assigned_user || null;
 
  if (canEditCoreFields) {
 
    assignedInput.disabled = false;
 
    const suggestionBox = document.createElement("div");
    suggestionBox.className = "list-group";
    suggestionBox.style.position = "absolute";
    suggestionBox.style.zIndex = "999";
    suggestionBox.style.background = "#fff";
    suggestionBox.style.width = assignedInput.offsetWidth + "px";
 
    assignedInput.parentElement.appendChild(suggestionBox);
 
    let timer;
 
    assignedInput.addEventListener("input", () => {
 
      clearTimeout(timer);
 
      timer = setTimeout(async () => {
 
        const q = assignedInput.value.trim();
        suggestionBox.innerHTML = "";
        selectedAssignee = null;
 
        if (q.length < 1) return;
 
        const { data } = await supabaseclient
          .from("users")
          .select("id,email,first_name,last_name")
          .eq("role", "itil")
          .eq("category", ticket.category)
          .ilike("email", `%${q}%`)
          .limit(6);
 
        if (!data || data.length === 0) {
          suggestionBox.innerHTML =
            `<div class="list-group-item">No ITIL user found</div>`;
          return;
        }
 
        data.forEach(u => {
 
          const item = document.createElement("div");
          item.className = "list-group-item";
          item.style.cursor = "pointer";
 
          item.innerHTML = `
            <strong>${u.email}</strong><br>
            <small>${u.first_name} ${u.last_name}</small>
          `;
 
          item.onclick = () => {
            assignedInput.value =
              u.first_name + " " + u.last_name;
            selectedAssignee = u;
            suggestionBox.innerHTML = "";
          };
 
          suggestionBox.appendChild(item);
 
        });
 
      }, 250);
 
    });
 
    document.addEventListener("click", e => {
      if (!suggestionBox.contains(e.target) && e.target !== assignedInput) {
        suggestionBox.innerHTML = "";
      }
    });
  }
 
  /* ================= CLOSED LOCK ================= */
 
  if (ticket.state === "Closed") lockTicketUI();
 
  function lockTicketUI() {
    document.querySelectorAll("input, textarea").forEach(el => el.disabled = true);
    document.querySelectorAll(".pill").forEach(b => b.disabled = true);
    updateForm.querySelector("button[type=submit]").disabled = true;
    addNoteBtn.disabled = true;
  }
 
  /* ================= STATE RULES ================= */
 
  const originalState = ticket.state;
 
  const allowedNext = {
  "Open": ["Open","In Progress"],

  "In Progress": ["In Progress","Resolved"],

  "Resolved": ["Resolved","Closed"],

  "Closed": ["Closed"]
};

 
  document.querySelectorAll(".pill").forEach(btn => {
 
    btn.addEventListener("click", () => {
 
      const next = btn.dataset.state;
 
      if (!allowedNext[originalState].includes(next)) {
        Swal.fire(
          "Not Allowed",
          `Cannot move ${originalState} → ${next}`,
          "warning"
        );
        return;
      }
 
      currentState = next;
      resField.style.display = next === "Resolved" ? "block" : "none";
      updateStateUI(currentState);
    });
 
  });
 
  function updateStateUI(state) {
    document.querySelectorAll(".pill").forEach(b => b.classList.remove("active"));
    document.querySelector(`[data-state="${state}"]`).classList.add("active");
    // stateBadge.textContent = state;
  }
 
  /* ================= UPDATE ================= */
 
  updateForm.addEventListener("submit", async (e) => {
    e.preventDefault();
 
    if (ticket.state === "Closed") {
      Swal.fire("Locked", "Closed tickets cannot be edited", "warning");
      return;
    }
 
    if (currentState === "Resolved" && !resBox.value.trim()) {
      Swal.fire("Required", "Resolution note required", "warning");
      return;
    }
 
    if (currentState === "Closed") {
      const ok = await Swal.fire({
        title: "Close ticket?",
        text: "This will lock all edits. Are you sure you want to close this ticket?",
        icon: "warning",
        showCancelButton: true
      });
      if (!ok.isConfirmed) return;
    }
 
    let updateData = {};
 
if (!canEditCoreFields) {
  Swal.fire(
    "Not Allowed",
    "Only Admin or Manager can edit ticket fields. You can add notes only.",
    "warning"
  );
  return;
}

else {
  // normal update flow
  updateData = {
    short_description: shortDescription.value.trim(),
    description: description.value.trim(),
    state: currentState,
    resolution_notes: resBox.value.trim()
  };
 
  if (selectedAssignee) {
    updateData.assigned_to = selectedAssignee.id;
    updateData.assigned_to_email = selectedAssignee.email;
  }
}
 
    const { error } = await supabaseclient
      .from("tickets")
      .update(updateData)
      .eq("id", ticketId);
 
    if (error) {
      Swal.fire("Error", "Update failed", "error");
      return;
    }

    if (ticket.state !== currentState) {
  await addActivity(
    `State changed from ${ticket.state} → ${currentState}`,
    "state_change"
  );
}

if (selectedAssignee && selectedAssignee.id !== ticket.assigned_to) {
  await addActivity(
    `Assigned to ${selectedAssignee.first_name} ${selectedAssignee.last_name}`,
    "assignment"
  );
}
 
    Swal.fire("Success", "Ticket updated", "success")
      .then(() => location.href = `ticket-list.html?mode=${backMode}`);  // ✅ EDITED
  });
 

  /* ================= ACTIVITY ================= */
 
async function addActivity(note, type = "note") {

  await supabaseclient
    .from("ticket_activity")
    .insert({
      ticket_id: ticketId,
      user_id: me.id,
      user_name: displayName,
      user_email: me.email,
      note,
      activity_type: type
    });

  renderLogs();
}

async function renderLogs() {

  const { data } = await supabaseclient
    .from("ticket_activity")
    .select("*")
    .eq("ticket_id", ticketId)
    .order("created_at", { ascending: false });

  activityLog.innerHTML = "";

  if (!data) return;

  data.reverse().forEach(l => {
    const div = document.createElement("div");
    div.className = "log";

    div.innerHTML = `
      <strong>${l.user_name || "System"}</strong><br>
      ${new Date(l.created_at)
        .toLocaleString('en-IN',{timeZone:'Asia/Kolkata'})}<br>
      ${l.note}
    `;

    activityLog.appendChild(div);
  });
  activityLog.scrollTop = activityLog.scrollHeight;

}

 
addNoteBtn.onclick = async () => {
  if (ticket.state === "Closed") return;

  const note = noteText.value.trim();
  if (!note) return;

  await addActivity(note, "note");
  noteText.value = "";
};

});
 
 