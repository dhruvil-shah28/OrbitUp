const form = document.getElementById("loginForm");

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const formData = {
    email: form.email.value,
    password: form.password.value,
  };

  try {
    const res = await fetch("http://localhost:5000/api/auth/login", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(formData),
});

    const data = await res.json();
    if (res.ok) {
      localStorage.setItem("token", data.token);
      localStorage.setItem("role", data.user.role);

      // Redirect based on role
      if (data.user.role === "student") window.location.href = "dashboard/student.html";
      else if (data.user.role === "college") window.location.href = "dashboard/college.html";
      else if (data.user.role === "company") window.location.href = "dashboard/company.html";
    } else {
      alert(data.message || "Login failed");
    }
  } catch (err) {
    alert("Error connecting to server");
  }
});
