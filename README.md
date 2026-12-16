<div dir="rtl">

# 🎬 دانلودر دسکتاپ یوتیوب | YouTube Desktop Downloader

یک برنامه دسکتاپ فارسی و متن‌باز برای دریافت ویدیو و پلی‌لیست‌های YouTube با استفاده از Electron و موتور قدرتمند `yt-dlp`.

<p align="center">
  <a href="https://mahdimohammadi-dev.github.io/Youtube-Downloader/"><strong>🌐 مشاهده وب‌سایت و راهنمای پروژه</strong></a>
  ·
  <a href="https://github.com/MahdiMohammadi-dev/Youtube-Downloader/releases"><strong>⬇️ دریافت نسخه‌ها</strong></a>
  ·
  <a href="https://github.com/MahdiMohammadi-dev/Youtube-Downloader/issues"><strong>🐛 گزارش مشکل</strong></a>
</p>

---

## ✨ معرفی

YouTube Downloader یک ابزار دسکتاپ است که فرایند دریافت ویدیو، صدا و پلی‌لیست را در یک رابط کاربری فارسی و راست‌چین ساده می‌کند. برنامه با Electron ساخته شده و برای استخراج اطلاعات و دانلود رسانه از `yt-dlp` استفاده می‌کند. `FFmpeg` نیز برای ادغام و پردازش جریان‌های صوتی و تصویری به کار می‌رود.

**نکته:** این پروژه یک نرم‌افزار دسکتاپ است. GitHub Pages فقط وب‌سایت معرفی و مستندات آن را میزبانی می‌کند و محل اجرای برنامه Electron نیست.

## 🚀 قابلیت‌ها

| قابلیت | توضیحات |
|---|---|
| دریافت لینک | افزودن یک یا چند لینک، چسباندن لینک و پشتیبانی از Drag & Drop و تشخیص لینک کلیپ‌بورد |
| پلی‌لیست | دریافت اطلاعات پلی‌لیست، جستجو، انتخاب بازه، انتخاب معکوس و دانلود همه یا موارد انتخاب‌شده |
| مدیریت صف | نمایش وضعیت دانلودها، توقف و لغو، تلاش مجدد و نگهداری کارهای ناتمام پس از راه‌اندازی مجدد برنامه |
| پیشرفت زنده | نمایش درصد پیشرفت، حجم، سرعت، زمان تخمینی باقی‌مانده و مرحله ادغام/پردازش |
| انتخاب کیفیت | انتخاب کیفیت ویدیویی تا 4K و قالب خروجی MP4 یا MKV |
| دانلود صوت | خروجی صوتی MP3، M4A یا Opus |
| زیرنویس | دریافت زیرنویس دستی یا خودکار با فرمت SRT یا VTT |
| کوکی‌ها | دریافت کوکی از مرورگر یا استفاده از فایل کوکی برای مدیریت محدودیت‌های دسترسی |
| ادامه خودکار | مکث و تلاش مجدد خودکار صف با فاصله‌های افزایشی هنگام مواجهه با محدودیت‌های موقت |
| تاریخچه | مشاهده دانلودهای قبلی، باز کردن محل ذخیره و دانلود مجدد |
| تنظیمات | انتخاب پوشه ذخیره، کیفیت پیش‌فرض، تعداد دانلود هم‌زمان، فاصله درخواست‌ها و محدودیت سرعت |
| ظاهر | رابط راست‌چین، فونت Vazirmatn و پوسته روشن، تاریک یا سیستمی |
| اعلان‌ها | اعلان دسکتاپ و نمایش پیشرفت در Taskbar سیستم‌عامل |

> رفتار دقیق هر قابلیت به نسخه فعلی برنامه، نسخه yt-dlp و محدودیت‌های سمت YouTube وابسته است. هیچ روشی نمی‌تواند دسترسی دائمی یا عبور همیشگی از محدودیت‌های YouTube را تضمین کند.

## 🧰 فناوری‌ها

- **Electron 39** — ساخت برنامه دسکتاپ چندسکویی
- **Node.js 22+** — اجرای کد سمت برنامه
- **yt-dlp** — استخراج اطلاعات و دانلود رسانه
- **FFmpeg** — ادغام و پردازش صوت و تصویر
- **HTML / CSS / JavaScript** — رابط کاربری
- **Vazirmatn** — فونت فارسی
- **electron-builder** — ساخت خروجی نصب و انتشار

## 📦 پیش‌نیازها

قبل از اجرای پروژه از سورس، موارد زیر را نصب کنید:

1. **Node.js نسخه 22 یا بالاتر**  
   دریافت از [nodejs.org](https://nodejs.org/)

2. **yt-dlp**  
   راهنمای رسمی: [github.com/yt-dlp/yt-dlp](https://github.com/yt-dlp/yt-dlp)

3. **FFmpeg**  
   وب‌سایت رسمی: [ffmpeg.org](https://ffmpeg.org/)

برنامه باید بتواند فایل‌های اجرایی `yt-dlp` و `ffmpeg` را از متغیر محیطی `PATH` پیدا کند یا مسیر آن‌ها از بخش تنظیمات برنامه تعیین شده باشد.

### نصب ابزارها در ویندوز

در PowerShell یا Windows Terminal:

```powershell
winget install yt-dlp.yt-dlp
winget install Gyan.FFmpeg.Shared
```

پس از نصب، یک ترمینال جدید باز کنید و صحت نصب را بررسی کنید:

```powershell
node -v
npm -v
yt-dlp --version
ffmpeg -version
```

### نصب در macOS

```bash
brew install yt-dlp ffmpeg
```

### نصب در Ubuntu / Debian

```bash
sudo apt update
sudo apt install ffmpeg
python3 -m pip install --user -U yt-dlp
```

اگر دستور `yt-dlp` در ترمینال شناخته نشد، مسیر نصب آن را به `PATH` اضافه کنید یا مسیر کامل فایل اجرایی را در تنظیمات برنامه وارد کنید.

## ▶️ اجرای پروژه از سورس

### ۱. کلون کردن Repository

```bash
git clone https://github.com/MahdiMohammadi-dev/Youtube-Downloader.git
```

### ۲. ورود به پوشه اصلی

```bash
cd Youtube-Downloader
```

### ۳. نصب وابستگی‌ها

```bash
npm install
```

### ۴. اجرای برنامه

```bash
npm start
```

پس از اجرای دستور، پنجره برنامه Electron باز می‌شود.

### دستورات کاربردی

| دستور | کاربرد |
|---|---|
| `npm install` | نصب وابستگی‌های پروژه |
| `npm start` | اجرای برنامه در حالت توسعه |
| `npm run pack` | ساخت خروجی unpacked برای تست |
| `npm run dist` | ساخت نصب‌کننده و خروجی قابل انتشار |

خروجی‌های `electron-builder` در پوشه `release/` قرار می‌گیرند.

## 🏗️ ساختار پروژه و توضیح فایل‌ها

```text
Youtube-Downloader/
│
├── .github/
│   └── workflows/
│       └── deploy-pages.yml
│
├── services/
│   ├── cookieManager.js
│   ├── downloadQueue.js
│   ├── historyManager.js
│   ├── settingsManager.js
│   └── ytDlpService.js
│
├── src/
│   ├── index.html
│   ├── renderer.js
│   └── styles.css
│
├── website/
│   ├── public/
│   └── src/
│       ├── App.jsx
│       ├── main.jsx
│       └── styles.css
│
├── main.js
├── preload.js
├── package.json
├── package-lock.json
├── README.md
└── LICENSE
```

### فایل‌های ریشه

| فایل | مسئولیت |
|---|---|
| `main.js` | نقطه ورود Electron؛ ساخت پنجره، مدیریت چرخه عمر برنامه، IPC، اعلان‌ها، دسترسی به فایل‌ها و هماهنگی سرویس‌ها |
| `preload.js` | ایجاد پل امن و محدود بین فرایند اصلی و رابط کاربری؛ APIهای مجاز از طریق `contextBridge` در اختیار Renderer قرار می‌گیرند |
| `package.json` | مشخصات پروژه، وابستگی‌ها، اسکریپت‌های اجرا و تنظیمات `electron-builder` |
| `package-lock.json` | ثبت نسخه دقیق وابستگی‌ها برای نصب تکرارپذیر |
| `README.md` | مستندات، راه‌اندازی، ساختار و راهنمای عیب‌یابی |
| `LICENSE` | مجوز استفاده و توزیع MIT |

### پوشه `services/`

| فایل | مسئولیت |
|---|---|
| `ytDlpService.js` | ارتباط با yt-dlp، دریافت اطلاعات و فرمت‌ها، مدیریت پارامترها و کوکی، خواندن خروجی فرایند و تشخیص خطا |
| `downloadQueue.js` | زمان‌بندی و مدیریت صف، کنترل اجرای دانلودها، گزارش پیشرفت، تلاش مجدد و نگهداری وضعیت صف |
| `cookieManager.js` | مدیریت فایل کوکی و آماده‌سازی آن برای استفاده موتور دانلود |
| `settingsManager.js` | خواندن، اعتبارسنجی و ذخیره تنظیمات برنامه |
| `historyManager.js` | نگهداری تاریخچه دانلودها و اطلاعات موردنیاز برای بازیابی صف |

### پوشه `src/`

| فایل | مسئولیت |
|---|---|
| `index.html` | ساختار HTML اولیه رابط کاربری |
| `renderer.js` | منطق رابط کاربری، تعامل با API امن preload و به‌روزرسانی نمایش |
| `styles.css` | استایل‌ها، چیدمان راست‌چین، پوسته روشن/تاریک و واکنش‌گرایی |

### پوشه `website/`

این پوشه وب‌سایت معرفی و مستندات است و از برنامه Electron مستقل نگهداری می‌شود.

| فایل | مسئولیت |
|---|---|
| `website/src/App.jsx` | بخش‌های صفحه، قابلیت‌ها، راهنمای نصب، عیب‌یابی و FAQ |
| `website/src/main.jsx` | نقطه ورود React و بارگذاری فونت و استایل |
| `website/src/styles.css` | طراحی واکنش‌گرا، پوسته روشن/تاریک، انیمیشن‌ها و اجزای بصری |
| `website/package.json` | وابستگی‌ها و اسکریپت‌های توسعه و Build سایت |
| `website/vite.config.js` | تنظیم مسیر پایه برای انتشار در GitHub Pages |

### گردش کلی اجرای برنامه

1. Electron فایل `main.js` را اجرا می‌کند.
2. فرایند اصلی پنجره برنامه را ایجاد و سرویس‌های موردنیاز را مقداردهی می‌کند.
3. `preload.js` فقط APIهای مجاز را به Renderer ارائه می‌دهد.
4. رابط کاربری درخواست‌های کاربر را از طریق پل امن ارسال می‌کند.
5. سرویس صف، دانلودها را زمان‌بندی و وضعیت آن‌ها را مدیریت می‌کند.
6. `ytDlpService.js` فرایند yt-dlp را اجرا و خروجی و پیشرفت را تحلیل می‌کند.
7. FFmpeg در عملیات لازم، مانند ادغام جریان صوتی و تصویری، استفاده می‌شود.
8. تاریخچه و وضعیت صف برای بازیابی بعدی نگهداری می‌شوند.

## ⚙️ راهنمای کوکی و خطای بررسی ربات

گاهی YouTube خطای زیر را نمایش می‌دهد:

```text
Sign in to confirm you're not a bot
```

این خطا می‌تواند به محدودیت درخواست‌ها، وضعیت حساب، IP، کوکی یا تغییرات سمت YouTube مربوط باشد.

### روش پیشنهادی: کوکی مرورگر

1. در مرورگر موردنظر وارد حساب YouTube شوید.
2. در برنامه به تنظیمات بروید.
3. بخش مربوط به رفع خطای بررسی ربات را باز کنید.
4. گزینه دریافت کوکی از مرورگر را انتخاب کنید.
5. مرورگر و در صورت نیاز پروفایل را مشخص کنید.
6. با گزینه تست اتصال، وضعیت را بررسی کنید.

**نکته ویندوز:** بعضی نسخه‌های Chrome، Edge و Brave ممکن است دیتابیس کوکی را قفل یا رمزنگاری کنند. مرورگر را کاملاً ببندید یا Firefox را امتحان کنید.

### مکث و ادامه خودکار

در صورت فعال بودن قابلیت مربوطه، برنامه می‌تواند هنگام مواجهه با محدودیت، صف را متوقف کند و پس از فاصله زمانی افزایشی دوباره تلاش کند. زمان استراحت، تعداد تلاش و فاصله درخواست‌ها از تنظیمات قابل کنترل هستند.

### هشدار امنیتی کوکی

کوکی مرورگر می‌تواند دسترسی حساب شما را فراهم کند و مانند رمز عبور باید محرمانه بماند:

- فایل کوکی را در GitHub منتشر نکنید.
- آن را برای افراد دیگر ارسال نکنید.
- آن را در Issue یا Log عمومی قرار ندهید.
- در صورت افشای ناخواسته، نشست‌های حساب خود را مدیریت و از حساب خارج شوید.

## 🧹 به‌روزرسانی، پاک‌سازی و نصب مجدد yt-dlp و FFmpeg

### ویندوز با winget

برای به‌روزرسانی:

```powershell
winget upgrade yt-dlp.yt-dlp
winget upgrade Gyan.FFmpeg.Shared
```

برای حذف:

```powershell
winget uninstall yt-dlp.yt-dlp
winget uninstall Gyan.FFmpeg.Shared
```

برای نصب مجدد:

```powershell
winget install yt-dlp.yt-dlp
winget install Gyan.FFmpeg.Shared
```

بعد از نصب مجدد، ترمینال جدید باز کنید و مسیرها را بررسی کنید:

```powershell
where.exe yt-dlp
where.exe ffmpeg
yt-dlp --version
ffmpeg -version
```

اگر ابزارها با روش دیگری نصب شده‌اند، آن‌ها را از همان روش مدیریت کنید. قبل از حذف نسخه‌ای که به‌صورت دستی نصب شده، محل فایل اجرایی و تنظیمات مسیر برنامه را بررسی کنید.

### macOS با Homebrew

```bash
brew update
brew upgrade yt-dlp ffmpeg
brew uninstall yt-dlp ffmpeg
brew install yt-dlp ffmpeg
```

### Ubuntu / Debian

```bash
sudo apt update
sudo apt upgrade ffmpeg
python3 -m pip install --user -U yt-dlp
```

برای حذف نسخه نصب‌شده با pip:

```bash
python3 -m pip uninstall yt-dlp
```

سپس مطابق روش نصب سیستم خود دوباره نصب کنید.

### نصب مجدد وابستگی‌های Node.js پروژه

ابتدا در پوشه اصلی پروژه:

```bash
npm ci
```

`npm ci` وابستگی‌ها را بر اساس `package-lock.json` نصب می‌کند. اگر نصب تمیز لازم شد، پس از اطمینان از اینکه تغییر مهمی در فایل‌های محلی ندارید، پوشه `node_modules` را حذف و اجرا کنید:

```bash
npm install
```

فایل `package-lock.json` را بی‌دلیل حذف نکنید؛ این فایل برای نصب تکرارپذیر استفاده می‌شود.

## 🩺 عیب‌یابی خطاهای متداول

| خطا / نشانه | علت احتمالی | راهکار |
|---|---|---|
| `node is not recognized` | Node.js نصب نیست یا PATH به‌روز نشده | Node.js 22+ را نصب و ترمینال را دوباره باز کنید |
| `npm is not recognized` | نصب یا PATH مربوط به Node.js مشکل دارد | نصب Node.js را Repair کنید و `node -v` را بررسی کنید |
| `yt-dlp not found` | موتور دانلود در PATH نیست | نصب را بررسی یا مسیر فایل اجرایی را در تنظیمات وارد کنید |
| `FFmpeg not found` | FFmpeg در PATH نیست | FFmpeg را نصب و `ffmpeg -version` را بررسی کنید |
| `Sign in to confirm you're not a bot` | محدودیت یا نیاز به احراز هویت | کوکی تازه مرورگر، Firefox، استراحت و به‌روزرسانی yt-dlp |
| `Could not copy cookie database` | فایل کوکی مرورگر قفل است | مرورگر را کاملاً ببندید یا Firefox را انتخاب کنید |
| `HTTP Error 403` | محدودیت دسترسی یا تغییرات YouTube | yt-dlp را به‌روز کنید، کوکی را بررسی و بعداً دوباره تلاش کنید |
| فرمت یا کیفیت موردنظر پیدا نمی‌شود | فرمت در دسترس نیست یا استخراج اطلاعات ناموفق است | اطلاعات ویدیو را دوباره دریافت و yt-dlp را به‌روز کنید |
| فایل صوتی و تصویری ادغام نمی‌شود | FFmpeg پیدا نمی‌شود یا مسیر آن اشتباه است | مسیر FFmpeg را در تنظیمات موتور دانلود اصلاح کنید |
| `npm install` شکست می‌خورد | نسخه Node.js، شبکه یا دسترسی پوشه | Node.js 22+، اتصال اینترنت و مجوز نوشتن را بررسی کنید |

## 🌐 وب‌سایت پروژه و GitHub Pages

وب‌سایت معرفی در مسیر `website/` قرار دارد و با React و Vite ساخته شده است.

### اجرای محلی وب‌سایت

```bash
cd website
npm install
npm run dev
```

ساخت نسخه نهایی:

```bash
npm run build
```

پیش‌نمایش Build:

```bash
npm run preview
```

### انتشار در GitHub Pages

Workflow زیر به‌صورت خودکار وب‌سایت را با هر Push مرتبط به شاخه `main` منتشر می‌کند:

```text
.github/workflows/deploy-pages.yml
```

برای فعال‌سازی:

1. وارد Repository در GitHub شوید.
2. به مسیر **Settings → Pages** بروید.
3. در قسمت **Build and deployment**، گزینه **GitHub Actions** را به‌عنوان Source انتخاب کنید.
4. فایل‌ها را به شاخه `main` Push کنید.
5. از تب **Actions** اجرای Workflow را بررسی کنید.

آدرس سایت:

**https://mahdimohammadi-dev.github.io/Youtube-Downloader/**

اگر نام Repository یا نام کاربری GitHub تغییر کرد، مقدار `base` در `website/vite.config.js` و آدرس‌های README را نیز اصلاح کنید.

## 🔐 حریم خصوصی

- پردازش دانلود در سیستم خود کاربر انجام می‌شود.
- برنامه برای اجرای اصلی دانلود به سرور اختصاصی این پروژه متکی نیست.
- کوکی‌ها و اطلاعات نشست باید محرمانه نگهداری شوند.
- فایل‌های محرمانه، کوکی و اطلاعات شخصی را Commit نکنید.
- Renderer از پل preload برای دسترسی کنترل‌شده به قابلیت‌های فرایند اصلی استفاده می‌کند.

## ⚖️ استفاده مسئولانه

این پروژه برای استفاده شخصی و مجاز ارائه شده است. فقط محتوایی را دانلود کنید که مالک آن هستید، مجوز دریافت آن را دارید یا دانلود آن طبق قوانین محل استفاده شما مجاز است. مسئولیت رعایت قوانین کپی‌رایت و شرایط استفاده YouTube بر عهده کاربر است.

## 📄 مجوز

این پروژه تحت مجوز **MIT** منتشر شده است. برای جزئیات فایل [`LICENSE`](./LICENSE) را ببینید.

## 🤝 مشارکت

برای گزارش خطا، پیشنهاد قابلیت یا مشارکت در توسعه:

1. ابتدا Issueهای باز را بررسی کنید.
2. یک Issue با توضیح دقیق مشکل یا پیشنهاد ثبت کنید.
3. در صورت ارسال Pull Request، تغییرات را کوچک و قابل بررسی نگه دارید.

---

ساخته‌شده با ❤️ و Electron، Node.js و yt-dlp

</div>

---

<div dir="ltr">

## English

A Persian-first desktop application for downloading YouTube videos and playlists. Built with Electron and powered by `yt-dlp`, with FFmpeg for media processing.

### Quick start

Requirements: Node.js 22+, yt-dlp and FFmpeg available in `PATH` or configured in the app settings.

```bash
git clone https://github.com/MahdiMohammadi-dev/Youtube-Downloader.git
cd Youtube-Downloader
npm install
npm start
```

### Build

```bash
npm run pack
npm run dist
```

Build output is written to `release/`.

### Main features

- Single video and playlist metadata
- Playlist search, range selection, invert selection and per-playlist folders
- Video up to 4K; MP4 / MKV
- Audio-only output: MP3 / M4A / Opus
- Subtitles: manual or auto-generated, SRT / VTT
- Live progress, size, speed, ETA and merge stage
- Persistent download queue and retry/resume support
- Browser/file cookies and automatic cool-down attempts
- Download history, desktop notifications and taskbar progress
- RTL Persian interface, Vazirmatn font and light/dark themes

### Website

The documentation website lives in `website/` and is deployed to GitHub Pages through `.github/workflows/deploy-pages.yml`.

```bash
cd website
npm install
npm run dev
npm run build
```

### License

MIT. See [LICENSE](./LICENSE).

Only download content you own or have permission to download. Respect YouTube's Terms of Service and applicable copyright laws.

</div>
