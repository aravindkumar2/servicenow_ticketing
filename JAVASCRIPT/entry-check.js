                                      document.addEventListener("DOMContentLoaded", function () {
 
  const isAuthenticated = sessionStorage.getItem("isAuthenticated");
 
  // 🔒 If NOT logged in
  if (!isAuthenticated || isAuthenticated !== "true") {
 
    // Small delay ensures alert shows properly
    setTimeout(function () {
 
      alert("⚠ Unauthorized Access! Please login first.");
 
      window.location.href = "employeelogin.html";
 
    }, 100);
 
    return;
  }
 
  // 🔒 Prevent back button after logout
  window.history.pushState(null, null, window.location.href);
  window.onpopstate = function () {
    window.history.go(1);
  };
 
});
 
 