# Panduan Instal KuyMase

Unduhan tersedia di halaman [Releases](https://github.com/pupungardi/Kuymase/releases).

## Android (HP & tablet)

1. Unduh `KuyMase-android-debug.apk`.
2. Buka file APK tersebut. Jika muncul peringatan, aktifkan
   **Instal aplikasi tidak dikenal** (*Install unknown apps*) untuk browser atau
   aplikasi pengelola file yang Anda pakai.
3. Ketuk **Instal**.

`KuyMase-android-release-unsigned.apk` **belum ditandatangani**, jadi tidak bisa
langsung dipasang. File itu hanya untuk didistribusikan setelah di-sign dengan
keystore rilis. File `.aab` untuk diunggah ke Google Play (Play Console akan
menandatanganinya).

## Windows

- **Installer**: jalankan `KuyMase-windows-setup.exe`, lalu ikuti langkahnya.
- **Portable**: jalankan `KuyMase-windows-portable.exe` tanpa instalasi.

EXE belum ditandatangani secara digital, sehingga **SmartScreen** bisa
menampilkan peringatan. Klik **More info** → **Run anyway**.

## macOS

1. Buka `KuyMase-macos-universal.dmg`.
2. Seret **KuyMase** ke folder **Applications**.
3. Saat pertama dibuka, **klik kanan aplikasi → Open** (jangan klik dua kali),
   lalu pilih **Open** lagi.

Jika tetap diblokir, buka **System Settings → Privacy & Security** dan klik
**Open Anyway**. Aplikasi belum di-sign/notarized, jadi Gatekeeper akan
memperingatkannya. Untuk menghapus tanda karantina lewat Terminal:

```bash
xattr -dr com.apple.quarantine /Applications/KuyMase.app
```

## iOS / iPadOS

File `KuyMase-ios-unsigned.ipa` **belum ditandatangani**, jadi **tidak bisa
langsung dipasang** di iPhone/iPad. IPA harus di-sign ulang dengan sertifikat
Apple Anda, misalnya memakai:

- **Sideloadly** (Windows/macOS)
- **AltStore**
- **Xcode** dengan akun Apple Developer

Setelah di-sign, pasang IPA tersebut lewat alat yang sama. Tanpa sertifikat
Apple, aplikasi tidak dapat diinstal di perangkat biasa.

## Linux

- **AppImage**:
  ```bash
  chmod +x KuyMase_1.0.0_amd64.AppImage
  ./KuyMase_1.0.0_amd64.AppImage
  ```
- **Debian/Ubuntu**:
  ```bash
  sudo apt install ./KuyMase_1.0.0_amd64.deb
  ```

## Login admin

Login admin diverifikasi oleh server KuyMase. Di aplikasi Android/iOS/desktop,
login admin hanya aktif jika build dibuat dengan `VITE_API_BASE_URL` yang
mengarah ke server yang sudah di-deploy. Tanpa itu, aplikasi hanya mendukung
login pembaca.
