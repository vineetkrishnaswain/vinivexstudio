// Vinivex Studio — vanilla JavaScript interactions
// OTP + Google Sheets version (no more mailto)
const BUSINESS_EMAIL = "vineetkrishnaswain@gmail.com";
const API_URL = "YOUR_WEB_APP_URL"; // <-- Paste your Apps Script Web App URL here

const menuToggle = document.querySelector(".menu-toggle");
const navLinks = document.querySelector(".nav-links");
if (menuToggle && navLinks) {
  menuToggle.addEventListener("click", () => {
    const isOpen = menuToggle.getAttribute("aria-expanded") === "true";
    menuToggle.setAttribute("aria-expanded", String(!isOpen));
    navLinks.classList.toggle("open", !isOpen);
  });
  navLinks.querySelectorAll("a").forEach(link => link.addEventListener("click", () => {
    navLinks.classList.remove("open");
    menuToggle.setAttribute("aria-expanded", "false");
  }));
}

const yearEl = document.querySelector("#year");
if (yearEl) yearEl.textContent = new Date().getFullYear();

const emailDisplay = document.querySelector("#email-display");
if (emailDisplay) {
  emailDisplay.textContent = BUSINESS_EMAIL;
  emailDisplay.href = `mailto:${BUSINESS_EMAIL}`;
}

const toast = document.querySelector("#toast");
let toastTimer;
function showToast(message) {
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2600);
}

document.querySelector("#copy-email")?.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(BUSINESS_EMAIL);
    showToast("Email address copied.");
  } catch {
    showToast(`Email: ${BUSINESS_EMAIL}`);
  }
});

// --- File input note (new text, no mailto mention) ---
const fileInput = document.querySelector("#reference-files");
const fileNote = document.querySelector("#file-note");
fileInput?.addEventListener("change", () => {
  const count = fileInput.files.length;
  if (!fileNote) return;
  fileNote.textContent = count
    ? `${count} file(s) selected. Files will be uploaded securely with your enquiry.`
    : "Files will be uploaded securely with your enquiry.";
});

// --- OTP ---
let otpCooldown = null;
const sendOtpBtn = document.querySelector("#send-otp-btn");
sendOtpBtn?.addEventListener("click", async () => {
  const emailInput = document.querySelector("#enquiry-email");
  const status = document.querySelector("#form-status");
  const note = document.querySelector("#otp-note");
  const email = emailInput?.value.trim() || "";
  if (!email || !email.includes("@")) {
    if (status) status.textContent = "Please enter a valid email first.";
    return;
  }
  if (API_URL === "YOUR_WEB_APP_URL") {
    if (status) status.textContent = "Setup required: paste your Apps Script Web App URL in script.js (API_URL).";
    showToast("Setup required: paste Web App URL in script.js");
    return;
  }
  sendOtpBtn.disabled = true;
  if (status) status.textContent = "Sending OTP...";
  try {
    await fetch(API_URL, { method: "POST", body: JSON.stringify({ action: "sendOTP", email }) });
    if (status) status.textContent = "OTP sent to " + email + ". Check inbox / spam.";
    showToast("OTP sent to your email.");
    let s = 60;
    clearInterval(otpCooldown);
    otpCooldown = setInterval(() => {
      if (note) note.textContent = "Resend OTP in " + s + "s";
      sendOtpBtn.textContent = "Resend OTP (" + s + ")";
      if (s-- <= 0) {
        clearInterval(otpCooldown);
        if (note) note.textContent = "Didn't get it? Click Resend OTP.";
        sendOtpBtn.textContent = "Resend OTP";
        sendOtpBtn.disabled = false;
      }
    }, 1000);
  } catch {
    if (status) status.textContent = "Failed to send OTP. Try again.";
    sendOtpBtn.disabled = false;
  }
});

// --- Submit: Verify OTP -> Save to Google Sheets ---
const enquiryForm = document.querySelector("#enquiry-form");
enquiryForm?.addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  if (!form.reportValidity()) return;
  const status = document.querySelector("#form-status");

  if (API_URL === "YOUR_WEB_APP_URL") {
    showToast("Please set API_URL in script.js first.");
    if (status) status.textContent = "Setup required: paste your Apps Script Web App URL in script.js (API_URL).";
    return;
  }

  if (status) status.textContent = "Verifying OTP & submitting...";

  // Read files as base64 for Drive upload
  const files = document.querySelector("#reference-files")?.files || [];
  const fileData = [];
  for (let f of files) {
    const b64 = await new Promise(res => {
      const r = new FileReader();
      r.onload = () => res(r.result.split(",")[1]);
      r.readAsDataURL(f);
    });
    fileData.push({ name: f.name, type: f.type, data: b64 });
  }

  const data = new FormData(form);
  const payload = {
    action: "verifyAndSubmit",
    name: data.get("name"),
    email: data.get("email"),
    service: data.get("service"),
    description: data.get("description"),
    phone: data.get("phone") || "",
    otp: data.get("otp"),
    files: fileData,
  };

  try {
    const res = await fetch(API_URL, { method: "POST", body: JSON.stringify(payload) });
    const result = await res.json();
    if (result.success) {
      if (status) status.textContent = "✅ Verified & Submitted! We'll get back to you soon.";
      showToast("Enquiry submitted.");
      form.reset();
      if (fileNote) fileNote.textContent = "Files will be uploaded securely with your enquiry.";
    } else {
      if (status) status.textContent = "❌ " + (result.message || "OTP failed. Try again.");
    }
  } catch {
    if (status) status.textContent = "Something went wrong. Try again.";
  }
});

// Smooth reveal on scroll, with a reduced-motion fallback.
const revealItems = document.querySelectorAll(".reveal");
if ("IntersectionObserver" in window && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });
  revealItems.forEach(item => observer.observe(item));
} else {
  revealItems.forEach(item => item.classList.add("visible"));
}
