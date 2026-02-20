/* ================= ROLE TOGGLE ================= */
function toggleFields() {
  const role = document.getElementById("role").value;
  document.getElementById("deptDiv").style.display =
    role === "end_user" ? "block" : "none";
  document.getElementById("catDiv").style.display =
    role === "itil" ? "block" : "none";
}
 
/* ================= CLEAR ERROR ON FOCUS ================= */
function showFieldValidation(fieldId) {
  const errorEl = document.getElementById(fieldId + "_error");
  if (errorEl) errorEl.textContent = "";
 
  if (fieldId === "password") {
    document.getElementById("password-rules").style.display = "block";
  }
}
 
/* ================= FIELD VALIDATION ================= */
function validateField(fieldId) {
  const field = document.getElementById(fieldId);
  const errorEl = document.getElementById(fieldId + "_error");
  let errorMsg = "";
 
  if (fieldId === "first_name" || fieldId === "last_name") {
    const value = field.value.trim();
    if (!value) {
      errorMsg = `${fieldId === "first_name" ? "First" : "Last"} name is required.`;
    } else if (value.length < 3) {
      errorMsg = `${fieldId === "first_name" ? "First" : "Last"} name must be at least 3 characters.`;
    } else if (!/^[A-Za-z]+$/.test(value)) {
      errorMsg = "Only letters allowed (no spaces).";
    }
  }
 
  if (fieldId === "email") {
    const value = field.value.trim();
    if (!value) errorMsg = "Email is required.";
    else if (!/^[^\s@]+@mergencorp\.com$/.test(value))
      errorMsg = "Use your company email address.";
  }
 
  if (fieldId === "password") {
    const value = field.value;
    if (!value) errorMsg = "Password is required.";
    else if (!isStrongPassword(value))
      errorMsg = "Password does not meet rules.";
 
    document.getElementById("password-rules").style.display = "none";
  }
 
  errorEl.textContent = errorMsg;
  errorEl.style.color = "red";
  return errorMsg === "";
}
 
/* ================= VALIDATE ALL ================= */
function validateAllFields() {
  let valid = true;
  ["first_name", "last_name", "email", "password"].forEach(id => {
    if (!validateField(id)) valid = false;
  });
  return valid;
}
 
/* ================= PASSWORD RULES ================= */
function checkPasswordStrength() {
  const pwd = document.getElementById("password").value;
  updateRule("len", pwd.length >= 8);
  updateRule("upper", /[A-Z]/.test(pwd));
  updateRule("lower", /[a-z]/.test(pwd));
  updateRule("number", /\d/.test(pwd));
  updateRule("special", /[@$!%*?&]/.test(pwd));
}
 
function updateRule(id, ok) {
  const el = document.getElementById(id);
  el.classList.toggle("valid", ok);
  el.innerHTML = (ok ? "✔ " : "✖ ") + el.textContent.slice(2);
}
 
function isStrongPassword(pwd) {
  return /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&]).{8,}$/.test(pwd);
}
 
/* ================= REGISTER EMPLOYEE ================= */
async function registerEmployee() {
  const msg = document.getElementById("msg");
  msg.style.color = "red";
  msg.textContent = "";
 
  if (!validateAllFields()) {
    msg.textContent = "Please fix the highlighted errors.";
    return;
  }
 
  if (!window.supabaseclient) {
    msg.textContent = "❌ Supabase not initialized";
    return;
  }
 
  const role = document.getElementById("role").value;
  if (!role) {
    msg.textContent = "Please select a role.";
    return;
  }
 
  let department = null;
  let category = null;
 
  if (role === "end_user") {
    department = document.getElementById("department").value;
    if (!department) {
      msg.textContent = "Please select a department.";
      return;
    }
  }
 
  if (role === "itil") {
    category = document.getElementById("category").value;
    if (!category) {
      msg.textContent = "Please select a category.";
      return;
    }
  }
 
  const first_name = document.getElementById("first_name").value.trim();
  const last_name  = document.getElementById("last_name").value.trim();
  const email      = document.getElementById("email").value.trim();
  const password   = document.getElementById("password").value;
 
  // 🔒 ENCRYPT PASSWORD BEFORE STORING
  const encryptedPassword = encryptPassword(password);
 
  try {
    /* ✅ DUPLICATE EMAIL CHECK */
    const { data: users, error: checkError } =
      await window.supabaseclient
        .from("users")
        .select("id")
        .eq("email", email);
 
    if (checkError) {
      msg.textContent = checkError.message;
      return;
    }
 
    if (users.length > 0) {
      msg.textContent = "User already exists.";
      return;
    }
 
    /* ✅ INSERT USER */
    const { error } =
      await window.supabaseclient
        .from("users")
        .insert([
          {
            first_name,
            last_name,
            email,
            password: encryptedPassword,
            role,
            department,
            category
          }
        ]);
 
    if (error) {
      msg.textContent = error.message;
      return;
    }
 
    msg.style.color = "green";
    msg.textContent = "✅ User registered successfully!";
    setTimeout(() => {
      window.location.href = "employeelogin.html";
    }, 1500);
 
  } catch (err) {
    console.error(err);
    msg.textContent = "❌ Server error.";
  }
}
 
 