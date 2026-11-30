// ============================================================
// KONFIGURASI GITHUB
// ============================================================
const GITHUB_USER = "aab-coder"; 
const GITHUB_REPO = "web-musik"; 

// ⚠️ TEMPEL TOKEN BARU KAMU DI SINI ⚠️
// JANGAN PERNAH MEMBAGIKAN TOKEN INI KE SIAPAPUN!
const GITHUB_TOKEN = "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"; 

const DATA_JSON = "data/musik.json"; 
const coverEl    = document.getElementById("cover");
const judulEl    = document.getElementById("judul");
const artisEl    = document.getElementById("artis");
const audioEl    = document.getElementById("audio");
const playlistEl = document.getElementById("playlist");

let daftarLagu   = [];
let currentIndex = -1;

// ============================================================
// LOAD DATA
// ============================================================
async function ambilDataMusik() {
  try {
    const res = await fetch(DATA_JSON + "?t=" + Date.now());
    if (!res.ok) throw new Error("HTTP " + res.status);
    const data = await res.json();
    daftarLagu = data.lagu;
    renderPlaylist();
  } catch (err) {
    console.warn("Fetch gagal, menggunakan fallback...", err.message);
    muatFallbackScript();
  }
}

function muatFallbackScript() {
  const script = document.createElement("script");
  script.src = "data/musik.js?t=" + Date.now(); 
  script.onload = () => {
    if (window.MUSIK_DATA && window.MUSIK_DATA.lagu) {
      daftarLagu = window.MUSIK_DATA.lagu;
      renderPlaylist();
    } else {
      playlistEl.innerHTML = `<p style="color:#f66;text-align:center">Data musik kosong.</p>`;
    }
  };
  script.onerror = () => {
    playlistEl.innerHTML = `<p style="color:#f66;text-align:center;font-size:13px">⚠️ Gagal memuat data.</p>`;
  };
  document.body.appendChild(script);
}

// ============================================================
// RENDER & PUTAR
// ============================================================
function renderPlaylist() {
  if (!daftarLagu.length) {
    playlistEl.innerHTML = `<p style="text-align:center;color:#aaa">Belum ada lagu.</p>`;
    return;
  }
  playlistEl.innerHTML = "";
  daftarLagu.forEach((lagu, index) => {
    const item = document.createElement("div");
    item.className = "song-item";
    item.innerHTML = `
      <img src="${lagu.cover}" alt="${lagu.judul}" onerror="this.src='https://picsum.photos/100/100?random=${index}'">
      <div class="song-info">
        <h3>${lagu.judul}</h3>
        <p>${lagu.artis}</p>
      </div>
    `;
    item.addEventListener("click", () => putarLagu(index));
    playlistEl.appendChild(item);
  });
}

function putarLagu(index) {
  const lagu = daftarLagu[index];
  if (!lagu) return;

  currentIndex = index;
  coverEl.src = lagu.cover;
  judulEl.textContent = lagu.judul;
  artisEl.textContent = lagu.artis;
  audioEl.src = lagu.audio;
  audioEl.play().catch(e => console.warn("Autoplay diblokir:", e.message));

  document.querySelectorAll(".song-item").forEach((el, i) => {
    el.classList.toggle("active", i === index);
  });
}

audioEl.addEventListener("ended", () => {
  if (!daftarLagu.length) return;
  putarLagu((currentIndex + 1) % daftarLagu.length);
});

// ============================================================
// FITUR ADMIN (KIRIM KE GITHUB ISSUES)
// ============================================================
function bukaTab(tab) {
  document.getElementById('halaman-player').style.display = 'none';
  document.getElementById('halaman-admin').style.display = 'none';
  document.getElementById('tab-player').classList.remove('active');
  document.getElementById('tab-admin').classList.remove('active');

  if (tab === 'player') {
    document.getElementById('halaman-player').style.display = 'block';
    document.getElementById('tab-player').classList.add('active');
    ambilDataMusik(); 
  } else {
    document.getElementById('halaman-admin').style.display = 'block';
    document.getElementById('tab-admin').classList.add('active');
  }
}

async function simpanLagu() {
  const judul = document.getElementById('input-judul').value;
  const artis = document.getElementById('input-artis').value;
  const fileAudio = document.getElementById('input-audio').files[0];
  const fileCover = document.getElementById('input-cover').files[0];

  if (!judul || !artis || !fileAudio) {
    alert("Judul, Artis, dan File MP3 wajib diisi!");
    return;
  }

  const btn = document.getElementById('btn-simpan');
  btn.textContent = "Memproses file...";
  btn.disabled = true;

  try {
    const toBase64 = file => new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result);
      reader.onerror = error => reject(error);
    });

    const audioBase64 = await toBase64(fileAudio);
    let coverBase64 = null;
    if (fileCover) coverBase64 = await toBase64(fileCover);

    btn.textContent = "Mengirim ke GitHub...";

    const issueTitle = `[TAMBAH_LAGU] ${judul} | ${artis}`;
    const issueBody = `
### Detail Lagu
- **Judul**: ${judul}
- **Artis**: ${artis}

### File Audio (Base64)
\`\`\`base64
${audioBase64}
\`\`\`

### File Cover (Base64)
\`\`\`base64
${coverBase64 || "TIDAK ADA"}
\`\`\`
    `;

    // PROSES FETCH DENGAN TOKEN AUTENTIKASI
    const response = await fetch(`https://api.github.com/repos/${GITHUB_USER}/${GITHUB_REPO}/issues`, {
      method: 'POST',
      headers: {
        'Accept': 'application/vnd.github+json',
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${GITHUB_TOKEN}` // <--- Token dimasukkan ke sini
      },
      body: JSON.stringify({
        title: issueTitle,
        body: issueBody
      })
    });

    if (response.ok) {
      alert("✅ Lagu berhasil dikirim ke GitHub!\n\nTunggu sekitar 30-60 detik, lalu refresh halaman ini. Lagu akan otomatis muncul.");
      document.getElementById('input-judul').value = '';
      document.getElementById('input-artis').value = '';
      document.getElementById('input-audio').value = '';
      document.getElementById('input-cover').value = '';
    } else {
      const err = await response.json();
      alert("❌ Gagal mengirim: " + err.message);
    }
  } catch (error) {
    console.error(error);
    alert("❌ Terjadi kesalahan jaringan.");
  } finally {
    btn.textContent = "Kirim ke GitHub";
    btn.disabled = false;
  }
}

// JALANKAN
ambilDataMusik();
