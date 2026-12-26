# AIR CHORD STUDIO

Instrumen musik virtual yang dimainkan dengan menunjuk sektor chord di depan webcam.
React + Vite + MediaPipe Hand Landmarker + Tone.js, berjalan seluruhnya di browser (tanpa backend).

## Instalasi dan menjalankan

Butuh Node.js 22.12 atau lebih baru.

```bash
npm install
npm run dev        # buka http://localhost:5173
npm test           # tes logika
npm run build      # hasil di dist/
npm run preview
```

`npm run dev` dan `npm run build` otomatis menyalin WASM MediaPipe dan mengunduh model
`hand_landmarker.task` resmi ke `public/models/`. Bila unduhan gagal, aplikasi mencoba
URL resmi Google saat runtime.

Kamera hanya bisa dipakai di `localhost` atau HTTPS. Membuka dari HP lewat `http://192.168.x.x` tidak akan berfungsi.

## Cara bermain

1. Tekan **Enable Audio**, lalu **Start Camera** dan izinkan kamera.
2. Pilih instrumen.
3. Arahkan ujung telunjuk ke salah satu dari 12 sektor.
4. **Kepalkan tangan untuk menghentikan suara.** Buka tangan, tunjuk chord, lalu suara berbunyi lagi.
5. Lingkaran tengah (REST) tidak memutus suara: chord berlanjut sesuai sustain. Tangan yang hilang lebih dari 5 detik menghentikan suara.
6. Bunyikan ulang chord yang sama dengan cubit (ibu jari + telunjuk), atau lewat REST lalu masuk lagi.

## Preset chord

Menu **Preset Chord**: buat preset, lalu **Add Chord** (pilih nada dasar dan jenis: triad, sus, 6/add, 7, 9, 11, 13).
Satu preset berisi maksimal 16 chord. Pilih preset aktif dari Studio. Roda hanya menampilkan chord di preset itu.

## Layar besar saat rekaman

Di halaman **Recording**, tekan **Perbesar layar** untuk tampilan roda dan kamera 50:50 (atas-bawah di HP).
Yang direkam adalah chord yang dimainkan (bisa diekspor WAV/MIDI), bukan video.

Jika sektor bawah sulit dijangkau, kecilkan **Detection Area** atau jalankan **Hand Calibration** di Settings.
Gunakan pencahayaan yang cukup.

## Deploy ke GitHub Pages

1. Buat repository baru di GitHub.
2. Dari folder proyek:
   ```bash
   git init
   git add .
   git commit -m "AIR CHORD STUDIO"
   git branch -M main
   git remote add origin https://github.com/USERNAME/NAMA-REPO.git
   git push -u origin main
   ```
3. Di GitHub: **Settings → Pages → Source → GitHub Actions**.
4. Di tab **Actions**, tunggu workflow selesai (jalankan ulang bila push pertama terjadi sebelum langkah 3).
5. Buka `https://USERNAME.github.io/NAMA-REPO/`.

Base path diatur otomatis dari nama repository. Sertakan `package-lock.json` karena workflow memakai `npm ci`.
Jika folder `.github` tidak ikut terunggah (misalnya unggah lewat browser), workflow tidak akan berjalan.

## Struktur dan fungsi komponen

| Lokasi | Fungsi |
|---|---|
| `components/CameraView.jsx` | Video, roda chord, canvas landmark, status |
| `components/ChordWheel.jsx` | 12 sektor radial (SVG) |
| `components/InstrumentSelector.jsx` | Empat kartu instrumen |
| `components/AudioControlPanel.jsx` | Kontrol suara per instrumen |
| `components/ControlPanel.jsx` | Kamera, audio, reset, sensitivitas, volume |
| `components/Metronome.jsx` | Metronome, tidak ikut terekam |
| `components/GestureSettings.jsx` | Sensitivitas, smoothing, debounce, area, mirror |
| `pages/` | Dashboard, Chord Library, Progression, Recording, Settings |
| `hooks/useCamera.js` | getUserMedia dan penanganan error |
| `hooks/useHandTracking.js` | Loop deteksi: landmark → ujung jari → sektor |
| `services/handTracking.js` | Pemuatan MediaPipe dan model |
| `services/instrumentEngine.js` | Empat instrumen dan rantai efek |
| `services/audioEngine.js` | Engine tunggal, sampel, pergantian instrumen |
| `services/recordingEngine.js` | Perekam, export MIDI dan WAV |
| `services/playback.js` | Playback dan render offline |
| `utils/` | Koordinat, sektor polar, hysteresis, smoothing |
| `data/` | Chord, instrumen, preset |

Alur: `Webcam → MediaPipe → landmark 8 → EMA → sudut polar → hysteresis + debounce → instrumen → output`.

**Menambah jenis chord:** tambahkan baris di `TYPE_TABLE` pada `src/data/chords.js`.

## Offline

Kunjungan pertama membutuhkan internet. Tidak ada service worker, sehingga ketersediaan offline sesudahnya
hanya bergantung pada cache browser dan tidak dijamin. Jika sampel gagal dimuat, dipakai suara sintesis cadangan.
Jika model gagal dimuat, muncul pesan dan tombol **Coba lagi**.

## Privasi dan lisensi

- Video diproses di perangkat dan tidak diunggah. MediaPipe Tasks dapat mengirim data penggunaan teknis ke Google
  (lihat https://goo.gle/mediapipe-privacy).
- Sampel piano dan gitar: [tonejs-instruments](https://github.com/nbrosowsky/tonejs-instruments), CC BY 3.0.
- Preferensi dan rekaman tersimpan di localStorage browser.

## Status pengujian

Sudah diuji (Chrome headless Linux, kamera simulasi berisi foto tangan):
- 12/12 sektor terpicu dengan chord yang benar, serta tangan hilang.
- Ganti instrumen tanpa restart kamera, rekam, playback, export WAV dan MIDI.
- Progression, metronome, Chord Library, kalibrasi, penyimpanan setelah reload.
- Pesan error kamera, model gagal, sampel gagal.
- Lebar layar 390 px dan 768 px tanpa overflow horizontal.

**Belum diuji:** webcam dan tangan sungguhan, penilaian suara oleh telinga manusia, latensi/FPS pada perangkat nyata,
Firefox, Safari, HP fisik, dan deployment GitHub Pages yang sebenarnya.

### Checklist uji di perangkat Anda
- [ ] Sektor mengikuti posisi jari, baik mirror aktif maupun tidak
- [ ] Chord tidak berkedip di perbatasan sektor
- [ ] Jeda antara gerakan dan suara terasa nyaman
- [ ] Keempat instrumen terdengar baik
- [ ] Cubit membunyikan ulang tanpa sering terpicu sendiri
