document.addEventListener("DOMContentLoaded", function () {
 
  /* ================= USER ================= */
 
  function getLoggedInUser() {
    const u = JSON.parse(localStorage.getItem("loggedInUser"));
    if (!u) return { name: "Guest", email: "", role: "", category: "", department: "" };
 
    return {
      name: ((u.first_name || "") + " " + (u.last_name || "")).trim(),
      email: u.email,
      role: u.role,
      category: u.category,
      department: u.department
    };
  }
 
  const loggedInUser = getLoggedInUser();

   
  /* ================= PROFILE (UPDATED) ================= */
 
  const usernameEl = document.getElementById("username");
  const logoEl = document.getElementById("userLogo");
  const roleEl = document.getElementById("userRole");
 
  usernameEl.textContent = loggedInUser.name;
  logoEl.textContent = loggedInUser.name.charAt(0).toUpperCase();
 
  // ✅ NEW: show role + department

  let displayRole = "";

if (loggedInUser.role === "admin") {
  displayRole = "Admin";
} 
else if (loggedInUser.role === "itil") {
  displayRole = "ITIL";
} 
else if (loggedInUser.role === "end_user") {
  if (loggedInUser.department) {
    displayRole = loggedInUser.department.charAt(0).toUpperCase() + loggedInUser.department.slice(1);
  } else {
    displayRole = "End User";
  }
} 
else {
  displayRole = loggedInUser.role;
}

  roleEl.textContent = displayRole;
 
 
  // document.getElementById("username").textContent = loggedInUser.name;
  // document.getElementById("userLogo").textContent =
  //   loggedInUser.name.charAt(0).toUpperCase();
 
  /* ================= ELEMENTS ================= */
 
  const contactTypeEl = document.getElementById("contactType");
  const otherUserFields = document.getElementById("otherUserFields");
 
 
  const nameInput = document.getElementById("name");
  const emailInput = document.getElementById("email");
  const suggestionBox = document.getElementById("emailSuggestions");
 
  const shortDescriptionInput = document.getElementById("shortDescription");
  const descriptionInput = document.getElementById("description");
  const categorySelect = document.getElementById("category");
  const prioritySelect = document.getElementById("priority");
const ticketForm = document.getElementById("ticketForm");
const submitBtn = ticketForm?.querySelector("button[type='submit']");
let isSubmitting = false;
  let selectedUser = null;
 
  /* ================= SHORT DESCRIPTION VALIDATION ================= */
  const shortDescError = document.getElementById("shortDescError");
 
shortDescriptionInput.addEventListener("input", () => {
  if (shortDescriptionInput.value.trim().length < 8) {
    shortDescriptionInput.setCustomValidity(
      "Minimum 8 characters required"
    );
  } else {
    shortDescriptionInput.setCustomValidity("");
  }
});
 
 
 
  /* ================= REQUESTED BY ================= */
 
  function toggleRequested() {
    if (contactTypeEl.value === "MySelf") {
      otherUserFields.style.display = "none";
      nameInput.value = "";
      emailInput.value = "";
      suggestionBox.innerHTML = "";
      selectedUser = null;
    } else {
      otherUserFields.style.display = "block";
    }
  }
 
  toggleRequested();
  contactTypeEl.addEventListener("change", toggleRequested);
 
  /* ================= EMAIL AUTOCOMPLETE ================= */
 
  let searchTimer;
 
  emailInput?.addEventListener("input", () => {
 
    clearTimeout(searchTimer);
 
    searchTimer = setTimeout(async () => {
 
      if (contactTypeEl.value !== "Others") return;
 
      const q = emailInput.value.trim();
      suggestionBox.innerHTML = "";
      selectedUser = null;
 
      if (q.length < 2) return;
 
      const { data, error } = await window.supabaseclient
        .from("users")
        .select("id,email,first_name,last_name")
        .ilike("email", `%${q}%`)
        .neq("email", loggedInUser.email)
        .limit(6);
 
      if (error) {
        console.error("User search error:", error);
        return;
      }
 
      if (!data || data.length === 0) {
        suggestionBox.innerHTML =
          `<div class="list-group-item text-muted">No users found</div>`;
        return;
      }
 
      data.forEach(u => {
 
        const item = document.createElement("div");
        item.className = "list-group-item list-group-item-action";
        item.style.cursor = "pointer";
 
        item.innerHTML = `
          <strong>${u.email}</strong><br>
          <small>${u.first_name} ${u.last_name}</small>
        `;
 
        item.onclick = () => {
          emailInput.value = u.email;
          nameInput.value = `${u.first_name} ${u.last_name}`.trim();
          suggestionBox.innerHTML = "";
          selectedUser = u;
        };
 
        suggestionBox.appendChild(item);
      });
 
    }, 250);
 
  });
 
  document.addEventListener("click", (e) => {
    if (!suggestionBox.contains(e.target) && e.target !== emailInput) {
      suggestionBox.innerHTML = "";
    }
  });
 
 /* ================= ATTACHMENT (UPDATED) ================= */
 
  let attachmentFile = null;
 
  const attachmentInput = document.getElementById("attachmentInput");
  const attachmentInfo = document.getElementById("attachmentInfo");
  const attachmentName = document.getElementById("attachmentName");
  const removeAttachmentBtn = document.getElementById("removeAttachment");
 
  attachmentInput?.addEventListener("change", function () {
 
    if (!this.files?.length) return;
 
    const file = this.files[0];
    const max = 2 * 1024 * 1024;
 
    if (file.size > max) {
      alert("Max 2MB allowed");
      this.value = "";
      return;
    }
 
    attachmentFile = file;
 
    // ✅ updated UI display
    attachmentName.textContent = `✔ Attached: ${file.name}`;
    attachmentInfo.style.display = "block";
  });
 
  window.openAttachmentPicker = () => attachmentInput?.click();
 
  // ✅ NEW: remove attachment
  removeAttachmentBtn?.addEventListener("click", function (e) {
    e.preventDefault();
    attachmentFile = null;
    attachmentInput.value = "";
    attachmentInfo.style.display = "none";
    attachmentName.textContent = "";
  });
 
 

 
  /* ================= SLA LOOKUP ================= */
 
  async function getSLAMinutes(priorityLabel) {
 
    const { data, error } = await window.supabaseclient
      .from("sla_config")
      .select("sla_minutes")
      .ilike("priority", priorityLabel)
      .single();
 
    if (error || !data) {
      console.warn("SLA lookup failed — fallback 1440 used");
      return 1440;
    }
 
    return data.sla_minutes;
  }
 
  /* ================= SUBMIT ================= */
 
 async function submitTicket(e) {
  e.preventDefault();
 
  // 🚫 prevent double submit
  if (isSubmitting) return;
 
  isSubmitting = true;
 
  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.innerText = "Creating...";
  }
 
  try {
 
    const shortDescription = shortDescriptionInput.value.trim();
    const description = descriptionInput.value.trim();
    const category = categorySelect.value;
    const priority = prioritySelect.value;
 
    if (!shortDescription) throw new Error("Short Description required");
    if (!category) throw new Error("Category required");
    if (!priority) throw new Error("Priority required");
 
    if (contactTypeEl.value === "Others" && !selectedUser) {
      throw new Error("Please select a valid user from suggestions");
    }
 
    const mins = await getSLAMinutes(priority);
    let attachmentPath = null;

if (attachmentFile) {

 const path =
  `tickets/${Date.now()}_${Math.random().toString(36).slice(2)}_${attachmentFile.name}`;


  const { error: uploadError } =
    await window.supabaseclient
      .storage
      .from("attachments")
      .upload(path, attachmentFile);

  if (uploadError) throw uploadError;

  attachmentPath = path;
}

    const start = new Date();
    const due = new Date(start.getTime() + mins * 60000);
 
    const ticketData = {
      short_description: shortDescription,
      description,
      category,
      priority,
      state: "Open",
      opened_by: loggedInUser.name,
 
      requester_name:
        contactTypeEl.value === "MySelf"
          ? loggedInUser.name
          : `${selectedUser.first_name} ${selectedUser.last_name}`.trim(),
 
      requester_email:
        contactTypeEl.value === "MySelf"
          ? loggedInUser.email
          : selectedUser.email,
 
      attachment: attachmentPath,

      department: loggedInUser.department,
 
      sla_minutes: mins,
      sla_start_time: start.toISOString(),
      sla_due_time: due.toISOString()
    };
 
    const { error } = await window.supabaseclient
      .from("tickets")
      .insert([ticketData]);
 
    if (error) throw error;
 
    alert("✅ Ticket created");
    window.location.href = "landing.html";
 
  } catch (err) {
 
    alert(err.message || "Create failed");
 
    // 🔓 re-enable if failed
    isSubmitting = false;
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.innerText = "Submit Ticket";
    }
  }
}
 
  document.getElementById("ticketForm")
    ?.addEventListener("submit", submitTicket);
 
});
 
 
 
 