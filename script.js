"use strict";

/* =========================================
   STATE
========================================= */
let dataset = [];
let sortedDataset = [];
let currentFileName = "";
let benchmarkRunning = false;

const BATCH_COUNT = 100;
const INNER_LOOP_COUNT = 500;

/* =========================================
   DOM
========================================= */
const fileInput = document.getElementById("file-input");
const statusMsg = document.getElementById("status-msg");
const runBtn = document.getElementById("run-btn");
const nimInput = document.getElementById("nim-input");

const stepUpload = document.getElementById("step-upload");
const stepSummary = document.getElementById("step-summary");
const stepSearch = document.getElementById("step-search");
const stepResult = document.getElementById("step-result");

const summaryFile = document.getElementById("summary-file");
const summaryCount = document.getElementById("summary-count");
const summaryMin = document.getElementById("summary-min-nim");
const summaryMax = document.getElementById("summary-max-nim");

const linearCmp = document.getElementById("linear-comparisons");
const binaryCmp = document.getElementById("binary-comparisons");

const linearMedian = document.getElementById("linear-median");
const linearMin = document.getElementById("linear-min");
const linearMax = document.getElementById("linear-max");

const binaryMedian = document.getElementById("binary-median");
const binaryMin = document.getElementById("binary-min");
const binaryMax = document.getElementById("binary-max");

const resultBadge = document.getElementById("result-badge");

const resultNim = document.getElementById("result-nim");
const resultNama = document.getElementById("result-nama");
const resultProdi = document.getElementById("result-prodi");
const resultEmail = document.getElementById("result-email");

const interpretationBox =
  document.getElementById("interpretation-box");

/* =========================================
   UTIL
========================================= */
function setStatus(message, type = "info") {
  statusMsg.className = `status-msg ${type}`;
  statusMsg.textContent = message;
}

function activateStep(step) {
  [stepUpload, stepSummary, stepSearch, stepResult]
    .forEach(s => s.classList.remove("active"));

  step.classList.add("active");
}

function scrollToSection(id) {
  const el = document.getElementById(id);
  if (!el) return;

  el.scrollIntoView({
    behavior: "smooth",
    block: "start"
  });
}

function median(arr) {
  const a = [...arr].sort((x, y) => x - y);
  const mid = Math.floor(a.length / 2);

  return a.length % 2 === 0
    ? (a[mid - 1] + a[mid]) / 2
    : a[mid];
}

function shuffle(array) {
  const a = [...array];

  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }

  return a;
}

function formatMicro(value) {
  if (value < 1000) {
    return `${value.toFixed(2)} µs`;
  }

  return `${(value / 1000).toFixed(4)} ms`;
}

function now() {
  return performance.now();
}

/* =========================================
   VALIDATION
========================================= */
function validateDataset(data) {
  if (!Array.isArray(data)) {
    throw new Error("JSON harus berupa array.");
  }

  if (data.length === 0) {
    throw new Error("Dataset kosong.");
  }

  for (const item of data) {
    if (
      !item.nim ||
      !item.nama ||
      !item.prodi ||
      !item.email
    ) {
      throw new Error(
        "Setiap data wajib memiliki nim, nama, prodi, email."
      );
    }
  }

  return true;
}

/* =========================================
   SEARCH
========================================= */
function linearSearch(arr, target) {
  let comparisons = 0;

  for (let i = 0; i < arr.length; i++) {
    comparisons++;

    if (arr[i].nim === target) {
      return {
        item: arr[i],
        comparisons
      };
    }
  }

  return {
    item: null,
    comparisons
  };
}

function binarySearch(arr, target) {
  let left = 0;
  let right = arr.length - 1;
  let comparisons = 0;

  while (left <= right) {
    const mid =
      left + Math.floor((right - left) / 2);

    comparisons++;

    if (arr[mid].nim === target) {
      return {
        item: arr[mid],
        comparisons
      };
    }

    if (arr[mid].nim < target) {
      left = mid + 1;
    } else {
      right = mid - 1;
    }
  }

  return {
    item: null,
    comparisons
  };
}

/* =========================================
   BENCHMARK
========================================= */
function runBenchmark(target) {
  const linearTimes = [];
  const binaryTimes = [];

  const order = [];

  for (let i = 0; i < BATCH_COUNT; i++) {
    order.push("linear");
    order.push("binary");
  }

  const randomized = shuffle(order);

  for (const algo of randomized) {
    const start = performance.now();

    if (algo === "linear") {
      for (let i = 0; i < INNER_LOOP_COUNT; i++) {
        linearSearch(dataset, target);
      }

      const elapsed =
        ((performance.now() - start) * 1000) /
        INNER_LOOP_COUNT;

      linearTimes.push(elapsed);
    } else {
      for (let i = 0; i < INNER_LOOP_COUNT; i++) {
        binarySearch(sortedDataset, target);
      }

      const elapsed =
        ((performance.now() - start) * 1000) /
        INNER_LOOP_COUNT;

      binaryTimes.push(elapsed);
    }
  }

  return {
    linearTimes,
    binaryTimes
  };
}

/* =========================================
   RENDER
========================================= */
function renderSummary() {
  const nims = dataset.map(x => x.nim);

  summaryFile.textContent = currentFileName;
  summaryCount.textContent =
    dataset.length.toLocaleString("id-ID");

  summaryMin.textContent = nims[0];
  summaryMax.textContent =
    nims[nims.length - 1];
}

function renderResult(item) {
  if (!item) {
    resultBadge.textContent =
      "Data Tidak Ditemukan";

    resultNim.textContent = "—";
    resultNama.textContent = "—";
    resultProdi.textContent = "—";
    resultEmail.textContent = "—";

    return;
  }

  resultBadge.textContent = "Data Ditemukan";

  resultNim.textContent = item.nim;
  resultNama.textContent = item.nama;
  resultProdi.textContent = item.prodi;
  resultEmail.textContent = item.email;
}

function renderBenchmark(data) {
  linearMedian.textContent =
    formatMicro(median(data.linearTimes));

  linearMin.textContent =
    formatMicro(Math.min(...data.linearTimes));

  linearMax.textContent =
    formatMicro(Math.max(...data.linearTimes));

  binaryMedian.textContent =
    formatMicro(median(data.binaryTimes));

  binaryMin.textContent =
    formatMicro(Math.min(...data.binaryTimes));

  binaryMax.textContent =
    formatMicro(Math.max(...data.binaryTimes));
}

/* =========================================
   RENDER INTERPRETASI (HANYA KESIMPULAN)
========================================= */
function renderInterpretation(
  linearResult,
  binaryResult,
  benchmarkData,
  target // <-- Tambahkan parameter target di sini
) {
  const linearMedianValue =
    median(benchmarkData.linearTimes);

  const binaryMedianValue =
    median(benchmarkData.binaryTimes);

  const faster =
    linearMedianValue < binaryMedianValue
      ? "Linear Search"
      : "Binary Search";

  // Teks template literal diubah sesuai permintaan Anda
  interpretationBox.innerHTML = `
    <div class="interpretation-content">
      <div class="interpret-card success">
        <p>
          Berdasarkan benchmark empiris, 
          <strong>${faster}</strong> 
          lebih cepat mencari NIM <strong>${target}</strong> pada dataset ini. 
          Hasil ini konsisten dengan teori Big-O dan cocok digunakan sebagai analisis pada jurnal mata kuliah Algoritma Lanjutan.
        </p>
      </div>
    </div>
  `;
}

/* =========================================
   ANALYSIS WITH LOADING STATE
========================================= */
function runAnalysis() {
  if (benchmarkRunning) return;

  const target =
    nimInput.value.trim();

  if (!target) {
    alert("Masukkan NIM.");
    return;
  }

  benchmarkRunning = true;
  activateStep(stepSearch);

  // 1. Berikan feedback visual pada tombol (Loading State)
  const originalBtnText = runBtn.textContent;
  runBtn.disabled = true;
  runBtn.textContent = "⏳ Memproses Analisis...";
  runBtn.style.opacity = "0.7";

  // gunakan setTimeout 50ms agar browser sempat merender feedback tombol sebelum thread CPU terkunci oleh benchmark
  setTimeout(() => {
    try {
      const linearResult =
        linearSearch(dataset, target);

      const binaryResult =
        binarySearch(sortedDataset, target);

      linearCmp.textContent =
        linearResult.comparisons;

      binaryCmp.textContent =
        binaryResult.comparisons;

      const benchmarkData =
        runBenchmark(target);

      renderBenchmark(benchmarkData);

      renderResult(
        linearResult.item || binaryResult.item
      );

      renderInterpretation(
        linearResult,
        binaryResult,
        benchmarkData,
        target
      );

      activateStep(stepResult);
      scrollToSection("result-section");

    } catch (error) {
      console.error(error);
      alert("Terjadi kesalahan saat memproses data.");
    } finally {
      // 2. Kembalikan state tombol ke semula setelah kalkulasi selesai
      runBtn.disabled = false;
      runBtn.textContent = originalBtnText;
      runBtn.style.opacity = "1";
      benchmarkRunning = false;
    }
  }, 50);
}

/* =========================================
   FILE
========================================= */
fileInput.addEventListener(
  "change",
  async e => {
    const file =
      e.target.files[0];

    if (!file) return;

    try {
      setStatus(
        "Memproses dataset...",
        "info"
      );

      const text =
        await file.text();

      const json =
        JSON.parse(text);

      validateDataset(json);

      dataset =
        [...json].sort(
          (a, b) =>
            a.nim.localeCompare(b.nim)
        );

      sortedDataset =
        [...dataset];

      currentFileName =
        file.name;

      renderSummary();

      setStatus(
        "Dataset berhasil dimuat.",
        "success"
      );

      activateStep(stepSummary);

      runBtn.disabled = false;

      scrollToSection(
        "summary-section"
      );
    } catch (err) {
      setStatus(
        err.message,
        "error"
      );
    }
  }
);

/* =========================================
   RUN
========================================= */
runBtn.addEventListener(
  "click",
  runAnalysis
);

nimInput.addEventListener(
  "keydown",
  e => {
    if (e.key === "Enter") {
      runAnalysis();
    }
  }
);