// Vinivex Studio - script.js
const WEB_APP_URL = "https://script.google.com/macros/s/AKfycbxJMANqilhLUkSXSsgX81cIVlsGE0Fvr_XsPW3SXTh3NkCSb7gpv8Tqbml4oUce94q7IA/exec";

// --- Year ---
const yearEl = document.getElementById("year");
if (yearEl) yearEl.textContent = new Date().getFullYear();

// --- Toast ---
const toastEl = document.getElementById("toast");
let toastTimer;
function showToast(msg) {
  if (!toastEl) return;
  toastEl.textContent = msg;
  toastEl.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove("show"), 3000);
}

// --- Copy email ---
const copyBtn = document.getElementById("copy-email");
const emailDisplay = document.getElementById("email-display");
if (copyBtn && emailDisplay) {
  copyBtn.addEventListener("click", async () => {
    const email = emailDisplay.textContent.trim();
    try {
      await navigator.clipboard.writeText(email);
      showToast("Email copied!");
    } catch (e) {
      const ta = document.createElement("textarea");
      ta.value = email;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
      showToast("Email copied!");
    }
  });
}

// --- Reveal on scroll ---
const revealEls = document.querySelectorAll(".reveal");
const io = new IntersectionObserver((entries) => {
  entries.forEach((en) => {
    if (en.isIntersecting) {
      en.target.classList.add("visible");
      io.unobserve(en.target);
    }
  });
}, { threshold: 0.12 });
revealEls.forEach((el) => io.observe(el));

// --- Enquiry Form + OTP + Google Sheets ---
const form = document.getElementById("enquiry-form");
const emailInput = document.getElementById("enquiry-email");
const otpInput = document.getElementById("enquiry-otp");
const sendOtpBtn = document.getElementById("send-otp-btn");
const otpNote = document.getElementById("otp-note");
const fileInput = document.getElementById("reference-files");
const fileNote = document.getElementById("file-note");
const statusEl = document.getElementById("form-status");

let resendTimer = null;
let resendSeconds = 60;

function setStatus(msg) {
  if (statusEl) statusEl.textContent = msg;
}

function startResendTimer() {
  if (!sendOtpBtn) return;
  clearInterval(resendTimer);
  resendSeconds = 60;
  sendOtpBtn.disabled = true;
  sendOtpBtn.textContent = `Resend in ${resendSeconds}s`;
  resendTimer = setInterval(() => {
    resendSeconds--;
    if (resendSeconds <= 0) {
      clearInterval(resendTimer);
      sendOtpBtn.disabled = false;
      sendOtpBtn.textContent = "Resend OTP";
    } else {
      sendOtpBtn.textContent = `Resend in ${resendSeconds}s`;
    }
  }, 1000);
}

async function postToScript(payload) {
  const res = await fetch(WEB_APP_URL, {
    method: "POST",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify(payload),
  });
  return res.json();
}

if (sendOtpBtn && emailInput) {
  sendOtpBtn.addEventListener("click", async () => {
    const email = emailInput.value.trim();
    if (!email || !email.includes("@")) {
      setStatus("Please enter a valid email first.");
      if (otpNote) otpNote.textContent = "Please enter a valid email first.";
      emailInput.focus();
      return;
    }
    sendOtpBtn.disabled = true;
    sendOtpBtn.textContent = "Sending...";
    setStatus("Sending OTP to your email...");
    try {
      const data = await postToScript({ action: "sendOTP", email });
      if (data.success) {
        if (otpNote) otpNote.textContent = "OTP sent! Check your inbox / spam. It expires in 5 minutes.";
        setStatus("OTP sent! Enter the 6-digit code.");
        showToast("OTP sent to your email");
        if (otpInput) otpInput.focus();
        startResendTimer();
      } else {
        setStatus("Could not send OTP. Please try again.");
        sendOtpBtn.disabled = false;
        sendOtpBtn.textContent = "Send OTP";
      }
    } catch (err) {
      console.error(err);
      setStatus("Could not send OTP. Check your connection and try again.");
      sendOtpBtn.disabled = false;
      sendOtpBtn.textContent = "Send OTP";
    }
  });
}

if (fileInput && fileNote) {
  fileInput.addEventListener("change", () => {
    const count = fileInput.files.length;
    if (count === 0) {
      fileNote.textContent = "Files will be uploaded securely with your enquiry.";
    } else {
      const names = Array.from(fileInput.files).map(f => f.name).join(", ");
      fileNote.textContent = `${count} file(s) selected: ${names}`;
    }
  });
}

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const base64 = reader.result.split(",")[1];
      resolve({ name: file.name, type: file.type || "application/octet-stream", data: base64 });
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

if (form) {
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const submitBtn = form.querySelector('button[type="submit"]');
    const formData = new FormData(form);
    const name = (formData.get("name") || "").toString().trim();
    const email = (formData.get("email") || "").toString().trim();
    const otp = (formData.get("otp") || "").toString().trim();
    const service = (formData.get("service") || "").toString();
    const description = (formData.get("description") || "").toString().trim();
    const phone = (formData.get("phone") || "").toString().trim();

    if (!name || !email || !otp || !service || !description) {
      setStatus("Please fill all required fields.");
      return;
    }
    if (otp.length !== 6) {
      setStatus("Please enter the 6-digit OTP.");
      return;
    }

    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = "Verifying & Submitting...";
    }
    setStatus("Verifying OTP and submitting your enquiry...");

    try {
      let files = [];
      if (fileInput && fileInput.files.length > 0) {
        files = await Promise.all(Array.from(fileInput.files).map(fileToBase64));
      }

      const data = await postToScript({
        action: "verifyAndSubmit",
        name, email, otp, service, description, phone, files
      });

      if (data.success) {
        setStatus("Thank you! Your enquiry has been submitted. We'll get back to you soon.");
        showToast("Enquiry submitted successfully!");
        form.reset();
        if (fileNote) fileNote.textContent = "Files will be uploaded securely with your enquiry.";
        if (otpNote) otpNote.textContent = "Click Send OTP to verify your email.";
        if (sendOtpBtn) {
          clearInterval(resendTimer);
          sendOtpBtn.disabled = false;
          sendOtpBtn.textContent = "Send OTP";
        }
      } else {
        setStatus(data.message || "Invalid or expired OTP. Please request a new OTP.");
        showToast("OTP verification failed");
      }
    } catch (err) {
      console.error(err);
      setStatus("Something went wrong. Please try again.");
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.innerHTML = 'Verify & Submit Enquiry <span>↗</span>';
      }
    }
  });
}
