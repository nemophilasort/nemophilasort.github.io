import { ALBUMS, buildSongList } from "./songlist.js";
import { SongSort } from "./sort.js";

const els = {
  phaseSelect: document.getElementById("phase-select"),
  phaseSort: document.getElementById("phase-sort"),
  phaseResults: document.getElementById("phase-results"),
  albumGrid: document.getElementById("albumGrid"),
  selectAll: document.getElementById("selectAll"),
  startBtn: document.getElementById("startBtn"),
  battle: document.getElementById("battle"),
  progressBar: document.getElementById("progressBar"),
  progressPct: document.getElementById("progressPct"),
  leftCard: document.getElementById("leftCard"),
  rightCard: document.getElementById("rightCard"),
  tieBtn: document.getElementById("tieBtn"),
  undoBtn: document.getElementById("undoBtn"),
  restartSortBtn: document.getElementById("restartSortBtn"),
  podium: document.getElementById("podium"),
  resultsList: document.getElementById("resultsList"),
  resultsCard: document.getElementById("resultsCard"),
  viewToggle: document.querySelector("#phase-results .btn-group"),
  sortToggle: document.getElementById("sortToggle"),
  selectionCount: document.getElementById("selectionCount"),
  restartBtn: document.getElementById("restartBtn"),
};

let sort = null;
let albumSort = "desc";

const SINGLES = ALBUMS.filter((a) => a.isSingle);
const COVERS = ALBUMS.filter((a) => a.isCover);
const REGULAR_ALBUMS = ALBUMS.filter((a) => !a.isSingle && !a.isCover);
const SINGLES_TILE_ID = "__singles__";
const COVERS_TILE_ID = "__covers__";

const SINGLES_TILE =
  SINGLES.length === 0
    ? null
    : {
        id: SINGLES_TILE_ID,
        title: "Singles",
        cover: "img/bandphoto.jpg",
        songs: SINGLES.flatMap((s) => s.songs),
      };

const COVERS_TILE =
  COVERS.length === 0
    ? null
    : {
        id: COVERS_TILE_ID,
        title: "Covers",
        cover: "img/bandphoto.jpg",
        songs: COVERS.flatMap((s) => s.songs),
      };

function gridEntries() {
  const albums = albumSort === "desc" ? [...REGULAR_ALBUMS].reverse() : REGULAR_ALBUMS;
  return [
    ...albums,
    ...(SINGLES_TILE ? [SINGLES_TILE] : []),
    ...(COVERS_TILE ? [COVERS_TILE] : []),
  ];
}

function showPhase(name) {
  els.phaseSelect.hidden = name !== "select";
  els.phaseSort.hidden = name !== "sort";
  els.phaseResults.hidden = name !== "results";
}

function fullSongTitle(item) {
  return item.translation ? `${item.title} (${item.translation})` : item.title;
}

function renderAlbumGrid() {
  const prevChecked = new Map();
  for (const cb of els.albumGrid.querySelectorAll('input[name="album"]')) {
    prevChecked.set(cb.value, cb.checked);
  }

  els.albumGrid.replaceChildren();

  for (const entry of gridEntries()) {
    const wrap = document.createElement("div");
    wrap.className = "col";

    const card = document.createElement("div");
    card.className = "card h-100 bg-dark border-secondary text-start";

    const label = document.createElement("label");
    label.className = "d-flex flex-column text-start";

    const cb = document.createElement("input");
    cb.type = "checkbox";
    cb.name = "album";
    cb.value = entry.id;
    cb.checked = prevChecked.has(entry.id) ? prevChecked.get(entry.id) : true;
    cb.className = "visually-hidden";
    if (!cb.checked) card.classList.add("opacity-50");

    const img = document.createElement("img");
    img.src = entry.cover;
    img.alt = entry.title;
    img.style.aspectRatio = "1 / 1";
    img.className = "card-img-top object-fit-cover";

    const albumInfo = document.createElement("div");
    albumInfo.className = "card-body p-3 text-start";

    const albumTitle = document.createElement("span");
    albumTitle.className = "d-block text-white fw-semibold mb-1";
    albumTitle.textContent = entry.title;
    albumInfo.append(albumTitle);

    const albumMetadata = [];
    if (entry.year != null) albumMetadata.push(String(entry.year));
    const songCount = entry.songs?.length ?? entry.songCount ?? 0;
    if (songCount > 0) albumMetadata.push(songCount === 1 ? "1 song" : `${songCount} songs`);
    if (albumMetadata.length > 0) {
      const text = document.createElement("span");
      text.className = "d-block text-white small";
      text.textContent = albumMetadata.join(" · ");
      albumInfo.append(text);
    }

    cb.addEventListener("change", () => {
      card.classList.toggle("opacity-50", !cb.checked);
      updateSelectAllLabel();
      updateSelectionCount();
    });

    label.append(cb, img, albumInfo);
    card.appendChild(label);
    wrap.appendChild(card);

    els.albumGrid.appendChild(wrap);
  }

  updateSelectionCount();
}

function updateSelectAllLabel() {
  const checkboxes = els.albumGrid.querySelectorAll('input[name="album"]');
  const allChecked = [...checkboxes].every((cb) => cb.checked);
  els.selectAll.textContent = allChecked ? "Deselect all" : "Select all";
}

function selectedAlbumIds() {
  const ids = new Set();
  for (const c of els.albumGrid.querySelectorAll('input[name="album"]:checked')) {
    if (c.value === SINGLES_TILE_ID) {
      for (const s of SINGLES) ids.add(s.id);
    } else if (c.value === COVERS_TILE_ID) {
      for (const c of COVERS) ids.add(c.id);
    } else {
      ids.add(c.value);
    }
  }
  return ids;
}

function updateSelectionCount() {
  const songs = buildSongList(selectedAlbumIds());
  const n = songs.length;
  let label;
  if (n === 0) label = "No albums selected";
  else if (n === 1) label = "1 song";
  else label = `${n} songs`;
  els.selectionCount.textContent = label;
  els.startBtn.disabled = n < 2;
}

function setupSelectionPhase() {
  els.selectAll.addEventListener("click", () => {
    const checkboxes = [...els.albumGrid.querySelectorAll('input[name="album"]')];
    const allChecked = checkboxes.every((cb) => cb.checked);
    const next = !allChecked;
    for (const cb of checkboxes) {
      cb.checked = next;
      cb.closest(".card").classList.toggle("opacity-50", !next);
    }
    updateSelectAllLabel();
    updateSelectionCount();
  });

  els.sortToggle.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-sort]");
    if (!btn || btn.dataset.sort === albumSort) return;
    for (const b of els.sortToggle.querySelectorAll("[data-sort]")) {
      const active = b === btn;
      b.classList.toggle("btn-primary", active);
      b.classList.toggle("btn-outline-secondary", !active);
      b.setAttribute("aria-pressed", String(active));
    }
    albumSort = btn.dataset.sort;
    renderAlbumGrid();
  });

  els.startBtn.addEventListener("click", startSorting);
}

function startSorting() {
  const selected = selectedAlbumIds();
  if (selected.size === 0) {
    alert("Please pick at least one album.");
    return;
  }

  const songs = buildSongList(selected);
  if (songs.length < 2) {
    alert("Need at least two songs to start.");
    return;
  }

  sort = new SongSort(songs);
  showPhase("sort");
  renderComparison();
}

function cardContent(card, item) {
  card.replaceChildren();
  const img = document.createElement("img");
  img.src = item.album.cover;
  img.alt = item.album.title;
  img.style.aspectRatio = "1 / 1";
  img.className = "card-img-top object-fit-cover";
  const text = document.createElement("div");
  text.className = "card-body d-flex flex-column gap-1 text-center";
  text.style.minHeight = "7rem";
  const title = document.createElement("span");
  title.className = "card-title fs-5 text-white";
  title.style.minHeight = "3rem";
  title.style.display = "-webkit-box";
  title.style.webkitLineClamp = "2";
  title.style.webkitBoxOrient = "vertical";
  title.style.overflow = "hidden";
  title.textContent = item.title;
  text.append(title);
  const translation = document.createElement("span");
  translation.className = "text-white small";
  translation.textContent = item.translation || " ";
  text.append(translation);
  const album = document.createElement("span");
  album.className = "text-white small";
  album.textContent = item.album.title;
  text.append(album);
  card.append(img, text);
}

function renderComparison() {
  if (sort.isDone()) {
    showResults();
    return;
  }
  cardContent(els.leftCard, sort.currentLeft());
  cardContent(els.rightCard, sort.currentRight());
  els.battle.textContent = sort.battle;
  const progress = sort.progress();
  els.progressBar.value = progress;
  els.progressPct.textContent = progress;
  els.undoBtn.disabled = sort.history.length === 0;
}

function setupSortPhase() {
  els.leftCard.addEventListener("click", () => {
    sort.choose(-1);
    renderComparison();
  });
  els.rightCard.addEventListener("click", () => {
    sort.choose(1);
    renderComparison();
  });
  els.tieBtn.addEventListener("click", () => {
    sort.choose(0);
    renderComparison();
  });
  els.undoBtn.addEventListener("click", () => {
    if (sort.undo()) renderComparison();
  });
  els.restartSortBtn.addEventListener("click", () => {
    if (confirm("Discard current sort and pick albums again?")) location.reload();
  });
}

function buildTopThreeCard({ rank, item }) {
  const card = document.createElement("div");
  card.className = "col";
  const panel = document.createElement("div");
  panel.className = "card h-100 bg-dark border-secondary text-center";
  const img = document.createElement("img");
  img.className = "card-img-top object-fit-cover";
  img.src = item.album.cover;
  img.alt = item.album.title;
  const body = document.createElement("div");
  body.className = "card-body d-flex flex-column align-items-center gap-1 px-1 py-2";
  const badge = document.createElement("span");
  badge.className = "badge text-bg-light mb-1";
  badge.textContent = rank;
  const title = document.createElement("span");
  title.className = "card-title fs-6 mb-0 text-white";
  title.textContent = item.title;
  body.append(badge, title);
  if (item.translation) {
    const translation = document.createElement("span");
    translation.className = "text-white small";
    translation.textContent = item.translation;
    body.append(translation);
  }
  const album = document.createElement("span");
  album.className = "text-white small";
  album.textContent = item.album.title;
  body.append(album);
  panel.append(img, body);
  card.append(panel);
  return card;
}
function buildOtherResultCard({ rank, item }) {
  const li = document.createElement("li");
  li.className = "col";
  const cell = document.createElement("div");
  cell.className = "card card-body bg-dark border-secondary h-100 d-flex flex-row align-items-center gap-2 py-1 px-0";

  const rankEl = document.createElement("span");
  rankEl.className = "fw-bold text-white text-center small";
  rankEl.textContent = rank;

  const img = document.createElement("img");
  img.className = "rounded object-fit-cover flex-shrink-0";
  img.width = 44;
  img.height = 44;
  img.src = item.album.cover;
  img.alt = "";
  img.loading = "lazy";

  const text = document.createElement("div");
  text.className = "flex-grow-1 overflow-hidden d-flex flex-column justify-content-center";
  text.style.fontSize = "0.75rem";
  const title = document.createElement("span");
  title.className = "fw-semibold text-truncate d-block small text-white";
  title.textContent = item.title;
  text.append(title);
  const translation = document.createElement("span");
  translation.className = "small text-white text-truncate d-block";
  translation.textContent = item.translation || "\u00a0";
  text.append(translation);
  const album = document.createElement("span");
  album.className = "small text-white text-truncate d-block";
  album.dataset.role = "album";
  album.textContent = item.album.title;
  text.append(album);

  cell.append(rankEl, img, text);
  li.append(cell);
  return li;
}

function showResults() {
  const ranked = sort.results();

  els.podium.replaceChildren();
  ranked.slice(0, 3).forEach((entry) => {
    els.podium.appendChild(buildTopThreeCard(entry));
  });

  els.resultsList.replaceChildren();
  for (const entry of ranked.slice(3)) {
    els.resultsList.appendChild(buildOtherResultCard(entry));
  }

  showPhase("results");
}

function setupResultsPhase() {
  els.restartBtn.addEventListener("click", () => location.reload());
}

renderAlbumGrid();
updateSelectAllLabel();
setupSelectionPhase();
setupSortPhase();
setupResultsPhase();
showPhase("select");
