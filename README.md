<div align="center">

# ▶️ YouTube Desktop Downloader
### دانلودر دسکتاپ یوتیوب

**A fast, beautiful, Persian-first desktop app for downloading YouTube videos and playlists.**
**یک برنامه دسکتاپ سریع، زیبا و فارسی برای دانلود ویدیو و پلی‌لیست یوتیوب.**

![Electron](https://img.shields.io/badge/Electron-39-47848F?logo=electron&logoColor=white)
![yt-dlp](https://img.shields.io/badge/engine-yt--dlp-FF0000?logo=youtube&logoColor=white)
![Node](https://img.shields.io/badge/Node.js-22%2B-339933?logo=node.js&logoColor=white)
![Platforms](https://img.shields.io/badge/Windows%20%7C%20macOS%20%7C%20Linux-lightgrey)
![RTL](https://img.shields.io/badge/UI-RTL%20%7C%20Dark%20%26%20Light-ff4d5e)

[English](#-english) · [فارسی](#-فارسی)

</div>

---

> ⚖️ **Use responsibly / مسئولانه استفاده کنید**
> Only download content you own or have permission to download, and respect YouTube's Terms of Service and copyright law.
> فقط محتوایی را دانلود کنید که مالک آن هستید یا اجازه دانلودش را دارید و قوانین یوتیوب و کپی‌رایت را رعایت کنید.

---

<img width="1920" height="1080" alt="image" src="https://github.com/user-attachments/assets/876803d2-3ef4-4836-9a33-c52ef32c3868" />
<br/>
<br/>
<img width="1920" height="1080" alt="image" src="https://github.com/user-attachments/assets/a960a220-6327-4169-9181-9ea1ad6cd9e0" />


# 🇬🇧 English

## ✨ Highlights

| | Feature |
|---|---|
| 🛡️ | **Automatic cookies from your browser**: fixes the *"Sign in to confirm you're not a bot"* error without manual cookie exports |
| ⏯️ | **Auto-resume after a block**: the queue pauses, counts down, and continues by itself with fresh cookies |
| 📋 | **Smart input**: paste several links at once, drag & drop a link, clipboard detection |
| 🎞️ | **Playlists made easy**: search, range selection, invert selection, a separate folder per playlist |
| 🎚️ | **Your format**: video or audio-only (MP3 / M4A / Opus), up to 4K, MP4 or MKV, embedded metadata and cover art |
| 📊 | **Accurate progress**: size, speed, ETA and a merge/processing stage |
| 💾 | **Resumable queue**: unfinished items survive an app restart; partial files continue from the `.part` file |
| 🕘 | **History**: reveal file in folder, download again |
| 🔔 | **Native touches**: desktop notifications and taskbar progress |
| 🌗 | **Dark & light themes**, RTL-first layout, Vazirmatn font |
| 🔤 | **Subtitles** per video (manual or auto-generated, SRT / VTT) |

## 🚀 Getting Started

### Requirements

- **Node.js 22+**
- **[yt-dlp](https://github.com/yt-dlp/yt-dlp)** and **[FFmpeg](https://ffmpeg.org/)** available in your `PATH` (or set their paths in *Settings*)

<details>
<summary>Install yt-dlp and FFmpeg</summary>

```bash
# Windows
winget install yt-dlp.yt-dlp
winget install Gyan.FFmpeg.Shared

# macOS
brew install yt-dlp ffmpeg

# Linux
sudo apt install ffmpeg
python3 -m pip install --user -U yt-dlp
```

</details>

### Run

```bash
npm install
npm start
```

### Build an installer

```bash
npm run dist     # Windows: NSIS + portable · macOS: dmg + zip · Linux: AppImage + deb
npm run pack     # unpacked build for quick testing
```

Output goes to the `release/` folder.

## 🛡️ Fixing the "you're a bot" error

YouTube invalidates exported cookie files quickly, which is why downloads stop after a few files. This app handles it in three layers:

1. **Cookies from your browser (recommended)**
   *Settings → Fix the bot check → From browser*. Fresh cookies are read on every download. Use **Test connection** to verify.
   - Be signed in to YouTube in the selected browser.
   - **Firefox** is the most reliable. On Windows, recent Chrome / Edge / Brave lock or encrypt their cookie database; close the browser completely or switch to Firefox if you see an error.
2. **Automatic cool-down & resume**
   If YouTube still throttles you, the queue pauses and resumes by itself after 2 → 4 → 8 … minutes (configurable), using fresh cookies.
3. **Gentler pacing**
   Delays between requests, random gaps between files, and a single download at a time by default.

> No method can *guarantee* that YouTube will never throttle you, but this combination makes it rare and self-healing. If it still happens: update yt-dlp from *Settings → Engine*, wait a few minutes, and open YouTube once in your browser.

## ⚙️ Settings overview

| Area | Options |
|---|---|
| **Cookies & blocks** | Source (browser / file / none), browser and profile, auto-resume, cool-down minutes, max attempts, request sleep |
| **Download** | Folder, default mode, quality, container, audio format, numbering, playlist folders, metadata, cover art |
| **Performance** | Parallel downloads (1–3), connections per file, delay range between files, rate limit (e.g. `2M`) |
| **Appearance** | Dark / light / system, notifications, clipboard detection |
| **Engine** | yt-dlp version & update, FFmpeg status and custom path |

## 🧱 Project structure

```text
main.js                  Electron main process, IPC, notifications, taskbar progress
preload.js               Safe bridge exposed to the renderer
services/
  ytDlpService.js        yt-dlp wrapper: info, formats, cookies, progress parsing, error classification
  downloadQueue.js       Scheduler, auto-resume after blocks, throttled progress, persistence
  settingsManager.js     Validated settings
  cookieManager.js       Cookie file import (Netscape / JSON)
  historyManager.js      Download history and saved queue
src/
  index.html  styles.css  renderer.js
```

## 🔒 Privacy & security

- Everything runs locally; no analytics, no servers.
- Cookies are like passwords: never share them or commit them to Git.
- The renderer runs sandboxed with `contextIsolation` and a strict Content-Security-Policy.

## 🩺 Troubleshooting

| Problem | Try this |
|---|---|
| *yt-dlp not found* | Install it, or set the path in *Settings → Engine* |
| *FFmpeg not found* | Install it, or choose its path in *Settings → Engine* |
| Bot check keeps coming back | Enable **From browser** cookies, use Firefox, update yt-dlp, raise the cool-down |
| *Could not copy cookie database* | Close the browser completely or switch to Firefox |
| Sudden 403 / format errors | Update yt-dlp from *Settings → Engine* |

---

<div dir="rtl" align="right">

# 🇮🇷 فارسی

## ✨ ویژگی‌ها

| | قابلیت |
|---|---|
| 🛡️ | **کوکی خودکار از مرورگر**: رفع خطای «ربات هستید؟» بدون export دستی کوکی |
| ⏯️ | **ادامه خودکار بعد از بلاک**: صف متوقف می‌شود، شمارش معکوس نشان می‌دهد و خودش با کوکی تازه ادامه می‌دهد |
| 📋 | **ورودی هوشمند**: چند لینک هم‌زمان، کشیدن‌ورها‌کردن لینک و تشخیص لینک در کلیپ‌بورد |
| 🎞️ | **پلی‌لیست راحت**: جستجو، انتخاب بازه، معکوس‌کردن انتخاب و پوشه جدا برای هر پلی‌لیست |
| 🎚️ | **فرمت دلخواه**: ویدیو یا فقط صدا (MP3 / M4A / Opus)، تا 4K، قالب MP4 یا MKV، درج متادیتا و کاور |
| 📊 | **پیشرفت دقیق**: حجم، سرعت، زمان باقی‌مانده و مرحله ترکیب/پردازش |
| 💾 | **صف ماندگار**: موارد ناتمام بعد از بستن برنامه می‌مانند و فایل نیمه‌کاره از همان `.part` ادامه می‌یابد |
| 🕘 | **تاریخچه**: نمایش فایل در پوشه و دانلود دوباره |
| 🔔 | **امکانات سیستم‌عامل**: اعلان دسکتاپ و نوار پیشرفت در Taskbar |
| 🌗 | **پوسته تیره و روشن**، چیدمان راست‌به‌چپ و فونت وزیرمتن |
| 🔤 | **زیرنویس** برای هر ویدیو (دستی یا خودکار، SRT / VTT) |

## 🚀 شروع سریع

### پیش‌نیازها

- **Node.js نسخه ۲۲ یا بالاتر**
- **[yt-dlp](https://github.com/yt-dlp/yt-dlp)** و **[FFmpeg](https://ffmpeg.org/)** در `PATH` (یا مسیر آن‌ها را در بخش *تنظیمات* بدهید)

<details>
<summary>نصب yt-dlp و FFmpeg</summary>

<div dir="ltr" align="left">

```bash
# Windows
winget install yt-dlp.yt-dlp
winget install Gyan.FFmpeg.Shared

# macOS
brew install yt-dlp ffmpeg

# Linux
sudo apt install ffmpeg
python3 -m pip install --user -U yt-dlp
```

</div>

</details>

### اجرا

<div dir="ltr" align="left">

```bash
npm install
npm start
```

</div>

### ساخت نصب‌کننده

<div dir="ltr" align="left">

```bash
npm run dist     # ویندوز: NSIS و Portable · مک: dmg و zip · لینوکس: AppImage و deb
npm run pack     # ساخت بدون بسته‌بندی برای تست سریع
```

</div>

خروجی در پوشه `release/` قرار می‌گیرد.

## 🛡️ رفع خطای «ربات هستید؟»

یوتیوب فایل‌های کوکیِ export‌شده را خیلی زود باطل می‌کند؛ برای همین بعد از چند فایل دانلود متوقف می‌شود. این برنامه مشکل را در سه لایه حل می‌کند:

1. **کوکی از مرورگر (پیشنهادی)**
   مسیر: *تنظیمات ← رفع خطای «ربات هستید؟» ← از مرورگر*. در هر دانلود، کوکی تازه خوانده می‌شود. با دکمه **تست اتصال** درستی آن را بررسی کنید.
   - در مرورگر انتخاب‌شده باید وارد یوتیوب شده باشید.
   - **Firefox** مطمئن‌ترین گزینه است. روی ویندوز، نسخه‌های جدید Chrome / Edge / Brave دیتابیس کوکی را قفل یا رمزنگاری می‌کنند؛ اگر خطا دیدید مرورگر را کامل ببندید یا Firefox را انتخاب کنید.
2. **استراحت و ادامه خودکار**
   اگر یوتیوب باز هم محدود کرد، صف متوقف می‌شود و بعد از ۲ ← ۴ ← ۸ … دقیقه (قابل‌تنظیم) با کوکی تازه خودکار ادامه می‌دهد.
3. **سرعت آرام‌تر**
   مکث بین درخواست‌ها، فاصله تصادفی بین فایل‌ها و یک دانلود هم‌زمان به‌صورت پیش‌فرض.

> هیچ روشی نمی‌تواند *تضمین* کند که یوتیوب هرگز محدودیت نگذارد؛ اما این ترکیب، مشکل را کمیاب و خودترمیم می‌کند. اگر باز هم رخ داد: yt-dlp را از *تنظیمات ← موتور دانلود* به‌روز کنید، چند دقیقه صبر کنید و یک‌بار یوتیوب را در مرورگرتان باز کنید.

## ⚙️ مرور تنظیمات

| بخش | گزینه‌ها |
|---|---|
| **کوکی و محدودیت** | منبع (مرورگر / فایل / بدون کوکی)، مرورگر و پروفایل، ادامه خودکار، دقیقه‌های استراحت، حداکثر تلاش، مکث بین درخواست‌ها |
| **دانلود** | پوشه، خروجی پیش‌فرض، کیفیت، قالب، فرمت صدا، شماره‌گذاری، پوشه پلی‌لیست، متادیتا، کاور |
| **سرعت و عملکرد** | دانلود هم‌زمان (۱ تا ۳)، اتصال موازی برای هر فایل، بازه فاصله بین فایل‌ها، محدودیت سرعت (مثلاً `2M`) |
| **ظاهر** | تیره / روشن / سیستم، اعلان‌ها، تشخیص کلیپ‌بورد |
| **موتور دانلود** | نسخه و به‌روزرسانی yt-dlp، وضعیت و مسیر FFmpeg |

## 🧱 ساختار پروژه

<div dir="ltr" align="left">

```text
main.js                  Electron main process, IPC, notifications, taskbar progress
preload.js               Safe bridge exposed to the renderer
services/
  ytDlpService.js        yt-dlp wrapper: info, formats, cookies, progress parsing, error classification
  downloadQueue.js       Scheduler, auto-resume after blocks, throttled progress, persistence
  settingsManager.js     Validated settings
  cookieManager.js       Cookie file import (Netscape / JSON)
  historyManager.js      Download history and saved queue
src/
  index.html  styles.css  renderer.js
```

</div>

## 🔒 حریم خصوصی و امنیت

- همه‌چیز روی سیستم خودتان اجرا می‌شود؛ بدون ردیاب و بدون سرور.
- کوکی‌ها مثل رمز عبور هستند؛ آن‌ها را به کسی ندهید و در Git قرار ندهید.
- رابط کاربری در محیط ایزوله (`sandbox` و `contextIsolation`) و با Content-Security-Policy سخت‌گیرانه اجرا می‌شود.

## 🩺 عیب‌یابی

| مشکل | راه‌حل |
|---|---|
| *yt-dlp پیدا نشد* | آن را نصب کنید یا مسیرش را در *تنظیمات ← موتور دانلود* بدهید |
| *FFmpeg پیدا نشد* | آن را نصب کنید یا مسیرش را در *تنظیمات ← موتور دانلود* انتخاب کنید |
| خطای ربات مدام برمی‌گردد | کوکی **از مرورگر** را فعال کنید، Firefox را امتحان کنید، yt-dlp را به‌روز کنید و استراحت را بیشتر کنید |
| *Could not copy cookie database* | مرورگر را کامل ببندید یا به Firefox تغییر دهید |
| خطای ناگهانی 403 یا فرمت | yt-dlp را از *تنظیمات ← موتور دانلود* به‌روز کنید |

</div>

---

<div align="center">

Made with ❤️ using Electron + yt-dlp · ساخته‌شده با ❤️ و Electron + yt-dlp

</div>
