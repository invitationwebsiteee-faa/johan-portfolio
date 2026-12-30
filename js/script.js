const calmMode = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const canHover = window.matchMedia("(hover: hover)").matches;

/* ===== 1. MENU HP ===== */
const menuBtn = document.getElementById("menuBtn");
const nav = document.getElementById("nav");

function setMenu(open) {
  nav.classList.toggle("open", open);
  menuBtn.setAttribute("aria-expanded", open);
}
menuBtn.addEventListener("click", () => setMenu(!nav.classList.contains("open")));
nav.addEventListener("click", () => setMenu(false));

/* ===== 2. SHOWREEL & GARIS TIMELINE ===== */
const showreel = document.getElementById("showreel");
const playhead = document.getElementById("playhead");

if (calmMode) {
  showreel.removeAttribute("autoplay");
  showreel.pause();
  showreel.controls = true;
  playhead.style.left = "30%";
} else {
  const movePlayhead = (now) => {
    // Ikut waktu video. Kalau video belum ada, jalan sendiri 30 detik.
    const progress = showreel.duration
      ? showreel.currentTime / showreel.duration
      : (now / 30000) % 1;
    playhead.style.left = `calc(14px + (100% - 28px) * ${progress})`;
    requestAnimationFrame(movePlayhead);
  };
  requestAnimationFrame(movePlayhead);
}

const soundBtn = document.getElementById("soundBtn");
soundBtn.addEventListener("click", () => {
  showreel.muted = !showreel.muted;
  if (!showreel.muted) showreel.currentTime = 0; // mulai dari awal supaya suaranya utuh
  showreel.play().catch(() => {});
  soundBtn.textContent = showreel.muted ? "Sound on" : "Sound off";
});

/* ===== 3. FILTER KARYA ===== */
const grid = document.getElementById("workGrid");
const cards = document.querySelectorAll(".card");
const filters = document.querySelectorAll(".filter");

filters.forEach((button) => {
  button.addEventListener("click", () => {
    const chosen = button.dataset.filter;
    grid.dataset.filter = chosen;
    filters.forEach((item) => {
      item.classList.toggle("active", item === button);
      item.setAttribute("aria-pressed", item === button);
    });
    cards.forEach((card) => {
      card.classList.toggle("hidden", chosen !== "all" && card.dataset.category !== chosen);
    });
  });
});

/* ===== 4. CUPLIKAN 3 DETIK ===== */
const PREVIEW_SECONDS = 3;

function startPreview(card) {
  if (calmMode || !card.dataset.video || card.querySelector("video")) return;
  const video = document.createElement("video");
  video.muted = true;
  video.playsInline = true;
  video.src = card.dataset.video;
  video.addEventListener("timeupdate", () => {
    if (video.currentTime >= PREVIEW_SECONDS) video.currentTime = 0;
  });
  video.addEventListener("ended", () => video.play().catch(() => {}));
  video.addEventListener("error", () => video.remove()); // file belum ada: gambar tetap tampil
  card.querySelector(".card-media").append(video);
  video.play().catch(() => {});
}
function stopPreview(card) {
  card.querySelector("video")?.remove();
}

if (canHover) {
  cards.forEach((card) => {
    const button = card.querySelector(".card-open");
    button.addEventListener("mouseenter", () => startPreview(card));
    button.addEventListener("mouseleave", () => stopPreview(card));
    button.addEventListener("focus", () => startPreview(card));
    button.addEventListener("blur", () => stopPreview(card));
  });
} else {
  // HP tidak punya kursor: cuplikan jalan saat kartu ada di tengah layar
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) startPreview(entry.target);
      else stopPreview(entry.target);
    });
  }, { rootMargin: "-35% 0px -35% 0px" });
  cards.forEach((card) => observer.observe(card));
}

/* ===== 5. POP-UP CASE STUDY ===== */
const modal = document.getElementById("modal");
const modalMedia = document.getElementById("modalMedia");

function openModal(card) {
  stopPreview(card);
  showreel.muted = true; // jangan sampai dua suara bertabrakan
  soundBtn.textContent = "Sound on";
  document.getElementById("modalTitle").textContent = card.querySelector(".card-title").textContent;
  document.getElementById("modalTag").textContent = card.querySelector(".card-tag").textContent;
  document.getElementById("modalCase").innerHTML = card.querySelector(".case").innerHTML;
  modal.classList.toggle("is-vertical", card.classList.contains("vertical"));

  const poster = card.querySelector("img").cloneNode();
  modalMedia.replaceChildren(poster);

  if (card.dataset.youtube) {
    const frame = document.createElement("iframe");
    frame.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(card.dataset.youtube)}`;
    frame.title = card.querySelector(".card-title").textContent;
    frame.allow = "autoplay; encrypted-media; picture-in-picture";
    frame.referrerPolicy = "strict-origin-when-cross-origin";
    frame.allowFullscreen = true;
    modalMedia.replaceChildren(frame);
  } else if (card.dataset.video) {
    const video = document.createElement("video");
    video.controls = true;
    video.playsInline = true;
    video.addEventListener("error", () => video.remove());
    video.addEventListener("loadedmetadata", () => poster.remove());
    video.src = card.dataset.video;
    modalMedia.append(video);
  }
  modal.showModal();
  modal.scrollTop = 0;
}

cards.forEach((card) => {
  card.querySelector(".card-open").addEventListener("click", () => openModal(card));
});
document.getElementById("modalClose").addEventListener("click", () => modal.close());
modal.addEventListener("click", (event) => {
  if (event.target !== modal) return;
  const box = modal.getBoundingClientRect();
  const inside = event.clientX >= box.left && event.clientX <= box.right &&
                 event.clientY >= box.top && event.clientY <= box.bottom;
  if (!inside) modal.close(); // klik area gelap di luar kotak
});
modal.addEventListener("close", () => modalMedia.replaceChildren()); // hentikan video

/* ===== 6. DISCORD: SALIN USERNAME ===== */
const discordBtn = document.getElementById("discordBtn");
discordBtn.addEventListener("click", async () => {
  const name = discordBtn.dataset.username;
  const note = document.getElementById("discordNote");
  try {
    await navigator.clipboard.writeText(name);
    note.textContent = `Copied ${name}. Paste it into Discord's Add Friend box.`;
  } catch {
    note.textContent = `Add ${name} on Discord.`;
  }
});

/* ===== 7. FORM: BUKA APLIKASI EMAIL ===== */
const form = document.getElementById("contactForm");
form.addEventListener("submit", (event) => {
  event.preventDefault();
  const data = new FormData(form);
  const address = document.getElementById("emailLink").getAttribute("href");
  const subject = `${data.get("project")} inquiry from ${data.get("name")}`;
  const body = `${data.get("message")}\n\n${data.get("name")}\n${data.get("email")}`;
  window.location.href = `${address}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  document.getElementById("formNote").textContent = "Check your email app, then press send there.";
});
