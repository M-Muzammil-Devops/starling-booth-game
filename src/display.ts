import "@fontsource/fraunces/700.css";
import "@fontsource/ibm-plex-sans/400.css";
import "@fontsource/ibm-plex-sans/500.css";
import "@fontsource/ibm-plex-sans/600.css";
import "./styles.css";

import { dailyKey } from "./game/rng";
import { drawFrame } from "./game/render";
import { loadBoard, subscribeBoards } from "./game/storage";
import type { Mode } from "./game/types";

const canvasNode = document.querySelector("#arena");
const listNode = document.querySelector("#board-list");
const emptyNode = document.querySelector("#board-empty");
const boothNode = document.querySelector("#tab-booth");
const dailyNode = document.querySelector("#tab-daily");

if (!(canvasNode instanceof HTMLCanvasElement) || !(listNode instanceof HTMLOListElement) || !(emptyNode instanceof HTMLElement)) {
  throw new Error("Display markup is incomplete");
}
if (!(boothNode instanceof HTMLButtonElement) || !(dailyNode instanceof HTMLButtonElement)) {
  throw new Error("Display tabs are missing");
}

const canvas: HTMLCanvasElement = canvasNode;
const list: HTMLOListElement = listNode;
const empty: HTMLElement = emptyNode;
const boothTab: HTMLButtonElement = boothNode;
const dailyTab: HTMLButtonElement = dailyNode;

const context = canvas.getContext("2d");
if (!context) throw new Error("Canvas is not available");
const ctx: CanvasRenderingContext2D = context;

let mode: Mode = "booth";
let width = 0;
let height = 0;

boothTab.addEventListener("click", () => setMode("booth"));
dailyTab.addEventListener("click", () => setMode("daily"));
window.addEventListener("resize", resize);
subscribeBoards(renderBoard);

resize();
renderBoard();
requestAnimationFrame(paint);

function setMode(next: Mode): void {
  mode = next;
  boothTab.setAttribute("aria-pressed", String(mode === "booth"));
  dailyTab.setAttribute("aria-pressed", String(mode === "daily"));
  renderBoard();
}

function renderBoard(): void {
  const rows = loadBoard(mode);
  list.replaceChildren();
  empty.hidden = rows.length > 0;
  empty.textContent =
    mode === "daily" ? `No daily scores yet for ${dailyKey()}.` : "Waiting for the first booth score.";

  rows.forEach((row, index) => {
    const item = document.createElement("li");
    const place = document.createElement("span");
    const name = document.createElement("span");
    const score = document.createElement("span");
    place.className = "place";
    place.textContent = String(index + 1);
    name.textContent = row.initials;
    const meta = document.createElement("span");
    meta.className = "meta";
    meta.textContent = `  ${Math.round(row.accuracy * 100)}% · combo ${row.bestCombo}`;
    name.append(meta);
    score.textContent = String(row.score);
    item.append(place, name, score);
    list.append(item);
  });
}

function resize(): void {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  width = window.innerWidth;
  height = window.innerHeight;
  canvas.width = Math.floor(width * dpr);
  canvas.height = Math.floor(height * dpr);
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function paint(now: number): void {
  drawFrame(ctx, width, height, null, now / 1000, false);
  requestAnimationFrame(paint);
}
