const KEY = 'cekKondisiProfile';
const HISTORY = 'cekKondisiHistory';

const $ = selector => document.querySelector(selector);

// MENGAMBIL DATA DIRI
function getProfile() {
    try {
        return JSON.parse(localStorage.getItem(KEY)) || {};
    } catch {
        return {};
    }
}

// MENYIMPAN DATA DIRI
function saveProfile(data) {
    localStorage.setItem(KEY, JSON.stringify(data));
}

// MENGAMBIL RIWAYAT
function getHistory() {
    try {
        return JSON.parse(localStorage.getItem(HISTORY)) || [];
    } catch {
        return [];
    }
}

// MENYIMPAN RIWAYAT
function saveHistory(rows) {
    localStorage.setItem(HISTORY, JSON.stringify(rows));
}

// MENGAMANKAN TEKS
function esc(value = '') {
    return String(value).replace(/[&<>"']/g, char => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    }[char]));
}

// PINDAH HALAMAN
function showView(name) {

    document.querySelectorAll('.view').forEach(view => {
        view.classList.toggle(
            'active',
            view.id === 'view-' + name
        );
    });

    document.querySelectorAll('.nav-link').forEach(button => {
        button.classList.toggle(
            'active',
            button.dataset.view === name
        );
    });

    const title =
        document.querySelector('#view-' + name)?.dataset.title
        || 'Beranda';

    $('#breadcrumb').textContent = 'Dashboard / ' + title;

    if (name === 'home') renderHome();
    if (name === 'history') renderHistory();
    if (name === 'check') updateCheckName();

    window.scrollTo({
        top: 0,
        behavior: 'smooth'
    });
}

// PENGATURAN NAVIGASI
function setupShell() {

    const profile = getProfile();

    $('#profileName').textContent =
        profile.name || 'Pengguna';

    // MODE TEMA
    if (localStorage.getItem('cekTheme') === 'light') {
        document.body.classList.add('light');
    }

    $('#themeBtn').addEventListener('click', () => {

        document.body.classList.toggle('light');

        localStorage.setItem(
            'cekTheme',
            document.body.classList.contains('light')
                ? 'light'
                : 'dark'
        );
    });

    // MENU SIDEBAR
    document.querySelectorAll('.nav-link').forEach(button => {

        button.addEventListener('click', () => {

            if (button.dataset.view !== 'check') {
                stopCamera();
            }

            showView(button.dataset.view);
        });
    });

    // LOGO KEMBALI KE BERANDA
    $('[data-home]').addEventListener('click', event => {

        event.preventDefault();

        showView('home');
    });

    // TOMBOL PINDAH HALAMAN
    document.querySelectorAll('[data-go]').forEach(button => {

        button.addEventListener('click', () => {

            showView(button.dataset.go);
        });
    });
}

// FORM DATA DIRI
function renderProfileForm() {

    const form = $('#profileForm');
    const profile = getProfile();

    ['name', 'city', 'age'].forEach(key => {

        if (form.elements[key]) {
            form.elements[key].value = profile[key] || '';
        }
    });

    form.addEventListener('submit', event => {

        event.preventDefault();

        const data = {
            name: form.elements.name.value.trim(),
            city: form.elements.city.value.trim(),
            age: form.elements.age.value
        };

        if (!data.name || !data.age) {

            alert('Isi nama dan umur terlebih dahulu.');
            return;
        }

        saveProfile(data);

        $('#saveMessage').textContent =
            'Data diri berhasil disimpan!';

        $('#profileName').textContent = data.name;

        renderHome();
        updateCheckName();
    });
}

// MENAMPILKAN DATA DI BERANDA
function renderHome() {

    const profile = getProfile();

    $('#helloName').textContent =
        profile.name || 'teman';

    $('#homeAge').textContent =
        profile.age
            ? profile.age + ' tahun'
            : 'Belum diisi';

    $('#homeCity').textContent =
        profile.city || 'Belum diisi';

    const latest = getHistory()[0];
    const box = $('#latestCheck');

    if (!latest) {

        box.className = 'empty';
        box.textContent = 'Belum ada catatan pemeriksaan.';

        return;
    }

    box.className = '';

    box.innerHTML = `
        <strong>${esc(latest.date)}</strong>

        <p class="muted">
            Air putih: ${esc(latest.water)} liter
            · Tidur: ${esc(latest.sleep)}
            · Aktivitas: ${esc(latest.activity)}
        </p>

        <p class="muted">
            Keluhan:
            ${esc((latest.symptoms || []).join(', ') || 'Tidak diisi')}
        </p>
    `;
}

// NAMA PENGGUNA DI HALAMAN KESEHATAN
function updateCheckName() {

    $('#checkWho').textContent =
        getProfile().name || 'Pengguna';
}

// =================================
// FITUR KAMERA
// =================================

let cameraStream = null;

// MENYALAKAN KAMERA
async function startCamera() {

    if (!navigator.mediaDevices?.getUserMedia) {

        alert(
            'Browser tidak mendukung kamera. ' +
            'Jalankan melalui Live Server (localhost) atau HTTPS.'
        );

        return;
    }

    try {

        cameraStream =
            await navigator.mediaDevices.getUserMedia({

                video: {
                    facingMode: 'user'
                },

                audio: false
            });

        const video = $('#cameraVideo');

        video.srcObject = cameraStream;
        video.hidden = false;

        $('#cameraPlaceholder').hidden = true;

        $('#startCamera').disabled = true;
        $('#stopCamera').disabled = false;

        $('#cameraStatus').textContent = 'Kamera aktif';

        $('#cameraStatus').classList.add('active');

        await video.play();

    } catch (error) {

        alert(
            'Kamera tidak dapat diakses. ' +
            'Periksa izin kamera pada browser dan pastikan kamera ' +
            'tidak sedang dipakai aplikasi lain.'
        );
    }
}

// MEMATIKAN KAMERA
function stopCamera() {

    if (cameraStream) {

        cameraStream.getTracks().forEach(track => {
            track.stop();
        });

        cameraStream = null;
    }

    const video = $('#cameraVideo');

    if (video) {

        video.pause();
        video.srcObject = null;
        video.hidden = true;
    }

    const placeholder = $('#cameraPlaceholder');

    if (placeholder) {
        placeholder.hidden = false;
    }

    const start = $('#startCamera');
    const stop = $('#stopCamera');

    if (start) start.disabled = false;
    if (stop) stop.disabled = true;

    const status = $('#cameraStatus');

    if (status) {

        status.textContent = 'Kamera mati';

        status.classList.remove('active');
    }
}

// =================================
// RINGKASAN PEMERIKSAAN
// =================================

function makeScreeningSummary(record) {

    const symptoms = record.symptoms || [];

    const hasNoComplaint =
        symptoms.includes('Tidak ada keluhan');

    const selectedSymptoms =
        symptoms.filter(item => item !== 'Tidak ada keluhan');

    let message = 'Catatan berhasil disimpan. ';

    if (hasNoComplaint && selectedSymptoms.length === 0) {

        message +=
            'Kamu memilih tidak ada keluhan. ' +
            'Tetap jaga pola minum, tidur, dan aktivitas.';

    } else if (selectedSymptoms.length > 0) {

        message +=
            'Kamu mencatat keluhan: ' +
            selectedSymptoms.join(', ') +
            '. Perhatikan kondisi tubuh dan beri tahu orang tua/wali ' +
            'jika keluhan berlanjut atau memburuk.';

    } else {

        message += 'Belum ada keluhan yang dipilih.';
    }

    const lowWater =
        record.water === 'Kurang dari 0,5' ||
        record.water === '0,5';

    if (lowWater) {

        message +=
            ' Asupan air yang kamu catat masih sedikit; ' +
            'minumlah secara berkala sesuai rasa haus dan kebutuhan aktivitas.';
    }

    if (
        selectedSymptoms.includes('Pusing') ||
        selectedSymptoms.includes('Lemas')
    ) {

        message +=
            ' Jika pusing atau lemas terasa berat, memburuk, ' +
            'atau disertai kondisi mengkhawatirkan, segera minta ' +
            'bantuan orang dewasa dan tenaga kesehatan.';
    }

    return message;
}

// FORM PEMERIKSAAN KESEHATAN
function renderCheck() {

    updateCheckName();

    $('#startCamera').addEventListener(
        'click',
        startCamera
    );

    $('#stopCamera').addEventListener(
        'click',
        stopCamera
    );

    $('#checkForm').addEventListener('submit', event => {

        event.preventDefault();

        const form = event.currentTarget;

        const data = new FormData(form);

        const record = {

            water: data.get('water'),

            sleep: data.get('sleep'),

            activity: data.get('activity'),

            symptoms: data.getAll('symptoms'),

            date: new Date().toLocaleString('id-ID')
        };

        // SIMPAN RIWAYAT
        const rows = getHistory();

        rows.unshift(record);

        saveHistory(rows.slice(0, 50));

        // TAMPILKAN HASIL
        $('#checkMessage').textContent =
            'Catatan berhasil disimpan.';

        $('#screeningText').textContent =
            makeScreeningSummary(record);

        $('#screeningResult').hidden = false;

        // KOSONGKAN FORM
        form.reset();

        renderHome();
        renderHistory();
    });
}

// =================================
// HALAMAN RIWAYAT
// =================================

function renderHistory() {

    const body = $('#historyRows');

    if (!body) return;

    const rows = getHistory();

    if (rows.length === 0) {

        body.innerHTML = `
            <tr>
                <td colspan="5" class="empty">
                    Belum ada riwayat.
                </td>
            </tr>
        `;

    } else {

        body.innerHTML = rows.map(row => `

            <tr>

                <td>${esc(row.date)}</td>

                <td>${esc(row.water || '-')} liter</td>

                <td>${esc(row.sleep || '-')}</td>

                <td>${esc(row.activity || '-')}</td>

                <td>
                    ${esc((row.symptoms || []).join(', ') || '-')}
                </td>

            </tr>

        `).join('');
    }

    // HAPUS RIWAYAT
    const clear = $('#clearHistory');

    if (!clear.dataset.ready) {

        clear.dataset.ready = '1';

        clear.addEventListener('click', () => {

            if (confirm('Hapus semua riwayat?')) {

                saveHistory([]);

                renderHistory();
                renderHome();
            }
        });
    }
}

// =================================
// MENJALANKAN WEBSITE
// =================================

document.addEventListener('DOMContentLoaded', () => {

    setupShell();

    renderProfileForm();

    renderCheck();

    renderHome();

    renderHistory();

    showView('home');

    window.addEventListener('beforeunload', stopCamera);
});