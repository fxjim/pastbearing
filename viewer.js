"use strict";
const byId = (id) => document.getElementById(id);
const wipe = byId("wipe");
const photo = wipe.parentElement;
function reveal(value) {
  const position = Number(value);
  wipe.value = position;
  wipe.setAttribute("aria-valuetext", position + "% of the frame shows 1889");
  photo.style.setProperty("--cut", position + "%");
  photo.querySelector(".year.left").hidden = position < 16;
  photo.querySelector(".year.right").hidden = position > 84;
  document.querySelectorAll("[data-cut]").forEach((button) => {
    button.setAttribute(
      "aria-pressed",
      Number(button.dataset.cut) === position,
    );
  });
}
wipe.addEventListener("input", () => reveal(wipe.value));
document
  .querySelectorAll("[data-cut]")
  .forEach((button) =>
    button.addEventListener("click", () => reveal(button.dataset.cut)),
  );
reveal(wipe.value);

const records = {
  card: [
    "auburndale-postcard.jpg",
    "Panoramic boating postcard. Tree trunks overlap the foreground dock on the far right.",
    "Rotograph Company, copyright 1905. The trees at the right edge overlap the dock. Water separates that dock from buildings farther away.",
    1024,
    337,
  ],
  atlas: [
    "bromley-plate-9.jpg",
    "1907 atlas detail showing two structures labeled Boat House across a small inlet.",
    "Bromley atlas of Newton, plate 9. Find the yellow Boat House on the Commonwealth Avenue shore, then the second Boat House at Norumbega Park across the inlet.",
    890,
    820,
  ],
};
document.querySelectorAll("[data-record]").forEach((button) =>
  button.addEventListener("click", () => {
    const [file, alt, caption, width, height] = records[button.dataset.record];
    const img = byId("recordImg");
    img.width = width;
    img.height = height;
    img.alt = alt;
    img.src = "assets/" + file;
    byId("recordCaption").textContent = caption;
    document
      .querySelectorAll("[data-record]")
      .forEach((b) => b.setAttribute("aria-pressed", b === button));
  }),
);

async function startInspector() {
  const response = await fetch("assets/readings.json");
  if (!response.ok) throw new Error("Reading data unavailable");
  const data = await response.json();
  const photos = [photo.querySelector(".earlyimg"), photo.querySelector("img")];
  await Promise.all(photos.map((img) => img.decode()));
  let group = "target";
  let index = 4;
  const labels = { W: "Woody crown", O: "Other surface", "?": "Unresolved" };
  function drawCrop(id, image, x, y) {
    const canvas = byId(id);
    const ctx = canvas.getContext("2d");
    const width = 82,
      height = (width * canvas.height) / canvas.width;
    const sx = image.naturalWidth / 600,
      sy = image.naturalHeight / 444;
    ctx.drawImage(
      image,
      (x - width / 2) * sx,
      (y - height / 2) * sy,
      width * sx,
      height * sy,
      0,
      0,
      canvas.width,
      canvas.height,
    );
    const cx = canvas.width / 2,
      cy = canvas.height / 2;
    ctx.beginPath();
    ctx.arc(cx, cy, (9 * canvas.width) / width, 0, 2 * Math.PI);
    ctx.strokeStyle = "#19261c";
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.strokeStyle = "#ffda79";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = "#ffda79";
    ctx.fillRect(cx - 2, cy - 2, 4, 4);
  }
  function render() {
    const point = data.observations[group][index];
    const [x, y] = point.xy,
      [a, b, tx, ty] = data.results.transform;
    drawCrop("earlyZoom", photos[0], x, y);
    drawCrop("lateZoom", photos[1], a * x - b * y + tx, b * x + a * y + ty);
    byId("pin").style.left = (x / 600) * 100 + "%";
    byId("pin").style.top = (y / 444) * 100 + "%";
    byId("earlyVerdict").textContent = labels[point.early];
    byId("lateVerdict").textContent = labels[point.registered];
    byId("earlyWhy").textContent = point.earlyReason;
    byId("lateWhy").textContent = point.lateReason;
    Array.from(byId("points").children).forEach((b, i) =>
      b.setAttribute("aria-pressed", i === index),
    );
  }
  function buildPoints() {
    byId("points").replaceChildren(
      ...data.observations[group].map((point, i) => {
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = String(i + 1);
        button.setAttribute(
          "aria-label",
          (group === "target" ? "Riverbank" : "Bare cliff") +
            " sample " +
            (i + 1),
        );
        button.addEventListener("click", () => {
          index = i;
          render();
        });
        return button;
      }),
    );
    render();
  }
  document.querySelectorAll("[data-group]").forEach((button) =>
    button.addEventListener("click", () => {
      group = button.dataset.group;
      index = 0;
      document
        .querySelectorAll("[data-group]")
        .forEach((b) => b.setAttribute("aria-pressed", b === button));
      buildPoints();
    }),
  );
  buildPoints();
}
startInspector().catch(() => {
  byId("earlyVerdict").textContent = "Detail unavailable";
  byId("lateVerdict").textContent = "Detail unavailable";
  byId("earlyWhy").textContent =
    "The full photographs and count ranges are available on this page.";
  byId("lateWhy").textContent =
    "Download the point readings under the alignment note.";
});

const glacierControls = document.querySelector(".glacier-controls");
glacierControls.hidden = false;
const iceFrames = document.getElementById("ice-frames");
glacierControls.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-glacier]");
  if (!button) return;
  const year = button.dataset.glacier;
  for (const frame of iceFrames.querySelectorAll("figure")) {
    frame.hidden = year !== "both" && frame.dataset.ice !== year;
  }
  for (const choice of glacierControls.querySelectorAll("button")) {
    choice.setAttribute("aria-pressed", String(choice === button));
  }
  iceFrames.classList.toggle("single", year !== "both");
});
