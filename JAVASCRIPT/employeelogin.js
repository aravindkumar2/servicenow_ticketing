let captchaText = "";
 
/* ================= FIELD VALIDATION ================= */
 
function showFieldValidation(fieldId) {
  const errorEl = document.getElementById(fieldId + "_error");
  if (errorEl) errorEl.textContent = "";
}
 
function validateField(fieldId) {
  const field = document.getElementById(fieldId);
  const errorEl = document.getElementById(fieldId + "_error");
 
  if (!field || !errorEl) return true;
 
  let errorMsg = "";
 
  if (fieldId === "email") {
    const value = field.value.trim();
    if (!value) errorMsg = "Email is required.";
    else if (!isValidEmail(value))
      errorMsg = "Use your company email address.";
  }
 
  if (fieldId === "password") {
    if (!field.value) errorMsg = "Password is required.";
  }
 
  if (fieldId === "captchaInput") {
    if (!field.value.trim()) errorMsg = "CAPTCHA is required.";
  }
 
  errorEl.textContent = errorMsg;
  return !errorMsg;
}
 
/* ================= EMAIL VALIDATION ================= */
 
function isValidEmail(email) {
  return /^[^\s@]+@mergencorp\.com$/.test(email);
}
 
/* ================= CAPTCHA ================= */
 
function generateRandomText(length = 5) {
  const chars =
    "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";
    result='';
    for(let i=1 ;i<=length;i++){
     
      result+= chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result
 
}
 
function getRandomColor() {
  return `rgb(${Math.floor(Math.random() * 255)},
              ${Math.floor(Math.random() * 255)},
              ${Math.floor(Math.random() * 255)})`;
}
 
function generateCaptcha() {
  const canvas = document.getElementById("captchaCanvas");
  if (!canvas) return;
 
  const ctx = canvas.getContext("2d");
  captchaText = generateRandomText();
 
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#f2f2f2";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
 
  for (let i = 0; i < 6; i++) {
    ctx.strokeStyle = getRandomColor();
    ctx.beginPath();
    ctx.moveTo(Math.random() * canvas.width, Math.random() * canvas.height);
    ctx.lineTo(Math.random() * canvas.width, Math.random() * canvas.height);
    ctx.stroke();
  }
 
  ctx.font = "28px Arial";
  ctx.fillStyle = getRandomColor();
  ctx.save();
  ctx.translate(30, 35);
  ctx.rotate((Math.random() - 0.5) * 0.4);
  ctx.fillText(captchaText, 0, 0);
  ctx.restore();
}
 
generateCaptcha();
 
/* ================= LOGIN ================= */
 
async function validateLogin() {
  const email = document.getElementById("email").value.trim();
  const password = document.getElementById("password").value;
  const captchaInputEl = document.getElementById("captchaInput");
  const captchaInput = captchaInputEl.value.trim();
  const captchaErrorEl = document.getElementById("captchaInput_error");
 
  if (
    !validateField("email") ||
    !validateField("password") ||
    !validateField("captchaInput")
  ) return;
 
  // ❌ CAPTCHA CHECK
  if (captchaInput !== captchaText) {
    captchaErrorEl.textContent = "CAPTCHA does not match.";
    captchaInputEl.value = "";
    generateCaptcha();
    return;
  }
 
  captchaErrorEl.textContent = "";
 
  try {
    const { data, error } = await window.supabaseclient
      .from("users")
      .select("*")
      .eq("email", email)
      .maybeSingle();
 
    if (error || !data) {
      alert("Invalid email or password");
      generateCaptcha();
      return;
    }
 
    /* 🔒 ACCOUNT LOCK CHECK */
    if (data.locked_until) {
      const lockedUntil = new Date(data.locked_until);
      if (lockedUntil > new Date()) {
        const minutesLeft = Math.ceil(
          (lockedUntil - new Date()) / 1000 / 60
        );
        alert(
          `Account locked due to multiple failed attempts. Try again in ${minutesLeft} minutes.`
        );
        generateCaptcha();
        return;
      }
    }
 
    /* ❌ PASSWORD CHECK */
    const decryptedPassword = decryptPassword(data.password);
 
    if (decryptedPassword !== password) {
      const failedAttempts = (data.failed_attempts || 0) + 1;
      let updateData = { failed_attempts: failedAttempts };
 
      // 🔐 LOCK AFTER 3 ATTEMPTS
      if (failedAttempts >= 3) {
        const lockUntil = new Date(
          Date.now() + 0.2* 60 * 60 * 1000
        ).toISOString();
        updateData.locked_until = lockUntil;
 
        await window.supabaseclient
          .from("users")
          .update(updateData)
          .eq("id", data.id);
 
        alert(
          "Account locked due to 3 failed attempts. Try again after 24 hours."
        );
      } else {
        await window.supabaseclient
          .from("users")
          .update(updateData)
          .eq("id", data.id);
 
        alert(
          `Invalid email or password. (${3 - failedAttempts} attempts remaining)`
        );
      }
 
      generateCaptcha();
      captchaInputEl.value = "";
      return;
    }
 
    /* ✅ LOGIN SUCCESS */
    await window.supabaseclient
      .from("users")
      .update({ failed_attempts: 0, locked_until: null })
      .eq("id", data.id);
 
    localStorage.setItem("loggedInUser", JSON.stringify(data));
    alert("✅ Login successful");
    sessionStorage.setItem("isAuthenticated", "true");
    window.location.href = "landing.html";
 
  } catch (err) {
    console.error(err);
    alert("Server error");
    generateCaptcha();
  }
}
 
 