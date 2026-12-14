# Keuangan Rio

Aplikasi Android buat mantau keuangan dari sheet ASET di Google Sheets.

- Ringkasan: kekayaan dalam 4 versi (kotor atau bersih, dengan atau tanpa piutang) beserta grafiknya, Dana Aman, dan isi aset.
- Bagi komisi: saran pembagian uang yang baru masuk.
- Update: isi saldo mingguan di HP, nanti blok baru otomatis ditambah ke sheet.
- Piutang per orang dan jadwal cicilan.

## Download

Buka tab **Releases** di repo ini, unduh `KeuanganRio.apk` yang paling baru, lalu pasang. APK otomatis dibuild ulang tiap ada perubahan di branch `main`.

## Sambung ke sheet (sekali aja)

1. Buka sheet ASET di laptop, pilih **Ekstensi**, lalu **Apps Script**.
2. Hapus isinya, tempel seluruh isi file [`apps-script/Code.gs`](apps-script/Code.gs).
   Di baris `const TOKEN`, ganti `TEMPEL_KODE_DARI_APLIKASI` dengan kode rahasia dari aplikasi (menu pengaturan, tombol Salin kode), lalu simpan.
3. Klik **Deploy**, **New deployment**, pilih tipe **Web app**.
   - Execute as: **Me**
   - Who has access: **Anyone**
4. Klik Deploy, lalu izinkan aksesnya (pilih akun Google pemilik sheet; kalau muncul "Google hasn't verified this app", klik Advanced lalu Go to project).
5. Salin **Web app URL**, buka aplikasi, tekan tombol pengaturan, tempel URL-nya, lalu Simpan.

Kalau nanti `Code.gs` diubah, deploy ulang lewat **Deploy**, **Manage deployments**, ikon pensil, Version: **New version**. URL-nya tetap sama.

## Catatan

- Kode rahasia dibuat acak oleh aplikasi di HP kamu dan cuma kamu tempel di Apps Script, jadi aman walau repo ini publik. Web app URL jangan disebar.
- Aplikasi cuma bisa menambah blok baru. Kalau mau ngedit blok lama, edit langsung di sheet, lalu tekan muat ulang di aplikasi.
- Cicilan dan aturan pembagian disimpan di HP.
