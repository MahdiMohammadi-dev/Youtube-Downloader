import { useEffect, useState } from "react";
import {
  ArrowDown, ArrowLeft, ArrowUpLeft, AudioLines, Check, ChevronDown,
  CircleHelp, Clipboard, Code2, Download, ExternalLink, FileVideo,
  FolderOpen, Github, HardDrive, History, ListVideo, Menu, Moon,
  Play, RefreshCw, ShieldCheck, SlidersHorizontal, Sparkles, Sun,
  Subtitles, Zap, X
} from "lucide-react";

const REPO = "https://github.com/MahdiMohammadi-dev/Youtube-Downloader";
const RELEASES = `${REPO}/releases`;
const commands = [
  { title: "۱. دریافت کد پروژه", code: "git clone https://github.com/MahdiMohammadi-dev/Youtube-Downloader.git" },
  { title: "۲. ورود به پوشه پروژه", code: "cd Youtube-Downloader" },
  { title: "۳. نصب وابستگی‌ها", code: "npm install" },
  { title: "۴. اجرای برنامه", code: "npm start" },
];

const features = [
  { icon: ListVideo, title: "مدیریت هوشمند پلی‌لیست", desc: "مشاهده اطلاعات پلی‌لیست، جستجو، انتخاب بازه، انتخاب معکوس و دانلود همه یا موارد انتخاب‌شده؛ با پوشه جداگانه برای هر پلی‌لیست." },
  { icon: SlidersHorizontal, title: "کنترل کامل کیفیت و فرمت", desc: "انتخاب کیفیت ویدیو تا 4K، خروجی MP4 یا MKV و دریافت صدا به‌صورت MP3، M4A یا Opus." },
  { icon: Zap, title: "صف دانلود قابل بازیابی", desc: "نمایش پیشرفت، سرعت و زمان باقی‌مانده؛ نگهداری کارهای ناتمام پس از بستن برنامه و ادامه از فایل موقت در صورت امکان." },
  { icon: ShieldCheck, title: "مدیریت کوکی و محدودیت یوتیوب", desc: "استفاده از کوکی مرورگر یا فایل کوکی، تست اتصال و مکث/ادامه خودکار صف هنگام مواجهه با محدودیت." },
  { icon: AudioLines, title: "زیرنویس و فایل صوتی", desc: "دریافت زیرنویس دستی یا خودکار با فرمت SRT و VTT و امکان دانلود صوت به‌صورت مستقل." },
  { icon: History, title: "تاریخچه دانلودها", desc: "دسترسی به دانلودهای قبلی، باز کردن محل ذخیره فایل و اجرای دوباره دانلود." },
  { icon: FolderOpen, title: "تنظیمات ذخیره و عملکرد", desc: "انتخاب پوشه خروجی، تعداد دانلود هم‌زمان، فاصله بین درخواست‌ها و محدودیت سرعت." },
  { icon: Sun, title: "تجربه کاربری فارسی", desc: "رابط راست‌چین با فونت وزیرمتن، پوسته روشن و تاریک، اعلان دسکتاپ و نوار پیشرفت Taskbar." },
];

const faqs = [
  ["برای اجرای پروژه به چه نسخه‌ای از Node.js نیاز دارم؟", "نسخه ۲۲ یا جدیدتر Node.js توصیه و در مستندات پروژه به‌عنوان پیش‌نیاز اعلام شده است. پس از نصب، با node -v نسخه را بررسی کنید."],
  ["آیا نصب FFmpeg و yt-dlp الزامی است؟", "بله، برنامه برای دریافت و پردازش رسانه به yt-dlp و برای ادغام جریان‌های صوتی/تصویری و برخی تبدیل‌ها به FFmpeg نیاز دارد. آن‌ها باید در PATH سیستم باشند یا مسیرشان در تنظیمات برنامه مشخص شود."],
  ["چرا خطای Sign in to confirm you're not a bot می‌بینم؟", "در تنظیمات، بخش رفع خطای بررسی ربات، گزینه استفاده از کوکی مرورگر را فعال کنید؛ در مرورگر انتخابی وارد YouTube باشید. Firefox معمولاً گزینه مطمئن‌تری است. هیچ روشی رفع دائمی محدودیت را تضمین نمی‌کند."],
  ["چرا برنامه مرورگر را برای خواندن کوکی باز نمی‌کند؟", "مرورگر را کاملاً ببندید و دوباره تست کنید. بعضی نسخه‌های Chrome، Edge و Brave دیتابیس کوکی را قفل یا رمزنگاری می‌کنند؛ در صورت تداوم مشکل Firefox را امتحان کنید."],
  ["چطور yt-dlp یا FFmpeg را به‌روزرسانی کنم؟", "ابتدا از بخش تنظیمات ← موتور دانلود، وضعیت و نسخه ابزار را بررسی کنید و در صورت پشتیبانی از گزینه Update استفاده کنید. در غیر این صورت ابزار را از روش نصب سیستم‌عامل خود به‌روزرسانی و مسیر آن را دوباره بررسی کنید."],
  ["چرا دانلود با خطای 403 یا خطای فرمت متوقف می‌شود؟", "نسخه yt-dlp را به‌روز کنید، چند دقیقه بعد دوباره امتحان کنید و در صورت نیاز کوکی تازه مرورگر را فعال کنید. تغییرات سمت YouTube ممکن است موقتاً روی استخراج فرمت‌ها اثر بگذارد."],
  ["آیا برنامه روی macOS و Linux هم قابل اجراست؟", "پروژه با تنظیمات بسته‌بندی Windows، macOS و Linux تعریف شده است؛ با این حال نصب و دسترسی به yt-dlp و FFmpeg در هر سیستم‌عامل باید جداگانه بررسی شود."],
];

function App() {
  const [theme, setTheme] = useState(() => localStorage.getItem("yd-theme") || "dark");
  const [menuOpen, setMenuOpen] = useState(false);
  const [copied, setCopied] = useState("");
  const [openFaq, setOpenFaq] = useState(0);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("yd-theme", theme);
  }, [theme]);

  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    document.querySelectorAll(".reveal").forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  async function copyCommand(value) {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(value);
      window.setTimeout(() => setCopied(""), 1600);
    } catch {
      setCopied("");
    }
  }

  const nav = [
    ["#features", "قابلیت‌ها"],
    ["#onboarding", "شروع سریع"],
    ["#tools", "ابزارهای موردنیاز"],
    ["#troubleshooting", "عیب‌یابی"],
    ["#faq", "سؤالات متداول"],
  ];

  return (
    <div className="app-shell">
      <div className="ambient ambient-one" />
      <div className="ambient ambient-two" />
      <header className="site-header">
        <a className="brand" href="#top" aria-label="صفحه اصلی">
          <span className="brand-mark"><Download size={21} /></span>
          <span><b>YouTube Downloader</b><small>دانلودر دسکتاپ یوتیوب</small></span>
        </a>
        <button className="mobile-menu" onClick={() => setMenuOpen(!menuOpen)} aria-label="باز کردن منو">
          {menuOpen ? <X /> : <Menu />}
        </button>
        <nav className={menuOpen ? "nav-links open" : "nav-links"}>
          {nav.map(([href, label]) => <a key={href} href={href} onClick={() => setMenuOpen(false)}>{label}</a>)}
        </nav>
        <div className="header-actions">
          <button className="icon-button" onClick={() => setTheme(theme === "dark" ? "light" : "dark")} aria-label="تغییر پوسته">
            {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          <a className="github-button" href={REPO} target="_blank" rel="noreferrer"><Github size={17} /> مشاهده سورس</a>
        </div>
      </header>

      <main id="top">
        <section className="hero section-wrap">
          <div className="hero-copy reveal">
            <div className="eyebrow"><span className="pulse-dot" /> متن‌باز · دسکتاپ · فارسی‌محور</div>
            <h1>دانلود ویدیوها،<br /><span className="gradient-text">بدون دردسر اضافه.</span></h1>
            <p className="hero-description">
              یک دانلودر دسکتاپ برای YouTube؛ از یک ویدیو تا یک پلی‌لیست کامل.
              صف هوشمند، کنترل کیفیت، زیرنویس و تنظیمات حرفه‌ای، در یک رابط فارسی و ساده.
            </p>
            <div className="hero-actions">
              <a className="primary-button" href={RELEASES} target="_blank" rel="noreferrer"><Download size={18} /> دریافت نسخه‌ها <ArrowLeft size={17} /></a>
              <a className="secondary-button" href="#onboarding"><Code2 size={18} /> اجرا از سورس</a>
            </div>
            <div className="hero-meta"><span><ShieldCheck size={15} /> اجرای محلی</span><span><Code2 size={15} /> متن‌باز</span><span><Sparkles size={15} /> رابط RTL</span></div>
          </div>

          <div className="product-visual reveal">
            <div className="visual-glow" />
            <div className="app-window">
              <div className="window-top"><div className="window-dots"><i /><i /><i /></div><span>دانلودر یوتیوب</span><span className="window-status">آماده دانلود</span></div>
              <div className="window-body">
                <div className="mock-sidebar"><div className="mock-logo"><Play size={16} fill="currentColor" /></div><span className="active"><Download size={16} /></span><span><ListVideo size={16} /></span><span><History size={16} /></span><span><SlidersHorizontal size={16} /></span></div>
                <div className="mock-content">
                  <div className="mock-heading"><div><small>مدیریت دانلودها</small><strong>صف دانلود</strong></div><span className="mock-add">+ افزودن لینک</span></div>
                  <div className="mock-input"><span>https://youtube.com/watch?v=...</span><span className="mock-paste">افزودن</span></div>
                  <div className="mock-download-card">
                    <div className="mock-thumb"><Play size={22} fill="white" /></div>
                    <div className="mock-file"><b>آموزش توسعه نرم‌افزار</b><small>MP4 · کیفیت 1080p</small><div className="progress-track"><i /></div><small className="progress-caption">در حال دانلود · ۷۲٪</small></div>
                    <strong className="mock-percent">72%</strong>
                  </div>
                  <div className="mock-download-card second">
                    <div className="mock-thumb audio"><AudioLines size={22} /></div>
                    <div className="mock-file"><b>پلی‌لیست برنامه‌نویسی</b><small>۱۲ ویدیو · در صف انتظار</small><div className="progress-track muted"><i /></div><small className="progress-caption">در انتظار نوبت</small></div>
                    <span className="queued">در صف</span>
                  </div>
                  <div className="mock-footer"><span><HardDrive size={13} /> ۱٫۴ GB دانلود شده</span><span>سرعت 4.8 MB/s</span></div>
                </div>
              </div>
            </div>
            <div className="floating-chip chip-top"><Zap size={15} /> صف هوشمند</div>
            <div className="floating-chip chip-bottom"><ShieldCheck size={15} /> ادامه خودکار</div>
          </div>
        </section>

        <section className="stats-strip section-wrap reveal">
          <div><strong>4K</strong><span>پشتیبانی از کیفیت بالا</span></div>
          <div><strong>MP4 / MKV</strong><span>قالب ویدیویی</span></div>
          <div><strong>MP3 / M4A</strong><span>خروجی صوتی</span></div>
          <div><strong>RTL</strong><span>رابط فارسی و راست‌چین</span></div>
        </section>

        <section id="features" className="section-wrap content-section">
          <div className="section-heading reveal"><span className="section-kicker">امکانات برنامه</span><h2>همه‌چیز برای یک دانلود <span className="gradient-text">کنترل‌شده</span></h2><p>از انتخاب ویدیو تا مدیریت صف و فایل خروجی؛ جزئیات مهم در دسترس شماست.</p></div>
          <div className="feature-grid">
            {features.map(({ icon: Icon, title, desc }, index) => <article className="feature-card reveal" key={title} style={{ "--delay": `${index * 55}ms` }}><div className="feature-icon"><Icon size={21} /></div><h3>{title}</h3><p>{desc}</p><span className="card-index">۰{index + 1}</span></article>)}
          </div>
        </section>

        <section id="onboarding" className="section-wrap content-section onboarding-section">
          <div className="section-heading reveal"><span className="section-kicker">شروع به کار</span><h2>در چند قدم، <span className="gradient-text">آماده اجرا</span></h2><p>برای اجرای نسخه توسعه، Node.js و ابزارهای رسانه‌ای موردنیاز را نصب کنید.</p></div>
          <div className="onboarding-layout">
            <div className="steps-list reveal">
              {["پیش‌نیازها را نصب کنید", "مخزن را دریافت کنید", "وابستگی‌های Node.js را نصب کنید", "برنامه را اجرا کنید"].map((item, i) => <div className="step-item" key={item}><span className="step-number">۰{i + 1}</span><div><b>{item}</b><small>{["Node.js 22+، yt-dlp و FFmpeg","کلون کردن Repository از GitHub","اجرای npm install در ریشه پروژه","اجرای npm start برای باز شدن برنامه"][i]}</small></div><Check size={17} /></div>)}
            </div>
            <div className="terminal-card reveal">
              <div className="terminal-head"><div className="window-dots"><i /><i /><i /></div><span>Terminal · PowerShell</span><span className="terminal-live">دستورات اجرا</span></div>
              <div className="terminal-body">
                {commands.map((cmd, i) => <div className="command-block" key={cmd.code}><div className="command-title">{cmd.title}</div><div className="command-line"><code>{cmd.code}</code><button onClick={() => copyCommand(cmd.code)} aria-label="کپی دستور">{copied === cmd.code ? <Check size={16} /> : <Clipboard size={16} />}</button></div></div>)}
              </div>
              <div className="terminal-foot"><span><span className="green-dot" /> آماده اجرا</span><small>دستورات را به‌ترتیب اجرا کنید</small></div>
            </div>
          </div>
          <div className="note-box reveal"><CircleHelp size={20} /><p><b>نکته:</b> دستورهای بالا را در پوشه اصلی پروژه اجرا کنید؛ همان پوشه‌ای که فایل <code>package.json</code> برنامه دسکتاپ قرار دارد. وب‌سایت در پوشه جداگانه <code>website/</code> قرار می‌گیرد و وابستگی‌های مستقل دارد.</p></div>
        </section>

        <section id="tools" className="section-wrap content-section">
          <div className="section-heading reveal"><span className="section-kicker">موتورهای دانلود</span><h2>نقش <span className="gradient-text">yt-dlp و FFmpeg</span> چیست؟</h2><p>این دو ابزار بخش اصلی پردازش رسانه را بر عهده دارند؛ برنامه دسکتاپ رابط گرافیکی و مدیریت صف را فراهم می‌کند.</p></div>
          <div className="tool-grid">
            <article className="tool-card reveal"><div className="tool-symbol ytdlp">yt</div><div><h3>yt-dlp</h3><p>ابزار خط فرمان برای استخراج اطلاعات و دریافت ویدیو، صدا، فرمت‌ها و زیرنویس از YouTube. برنامه از طریق فرایندهای سیستم‌عامل آن را اجرا می‌کند.</p><a href="https://github.com/yt-dlp/yt-dlp" target="_blank" rel="noreferrer">مستندات و دریافت yt-dlp <ExternalLink size={14} /></a></div></article>
            <article className="tool-card reveal"><div className="tool-symbol ffmpeg">ff</div><div><h3>FFmpeg</h3><p>مجموعه ابزار پردازش چندرسانه‌ای برای ادغام جریان‌های جداگانه صوت و تصویر، تبدیل فرمت و عملیات مرتبط با خروجی.</p><a href="https://ffmpeg.org/download.html" target="_blank" rel="noreferrer">دریافت FFmpeg <ExternalLink size={14} /></a></div></article>
          </div>
          <div className="install-panel reveal"><div><b>نصب سریع در ویندوز</b><small>در صورت نصب بودن winget، این دستورات را در ترمینال اجرا کنید.</small></div><div className="install-commands"><code>winget install yt-dlp.yt-dlp</code><code>winget install Gyan.FFmpeg.Shared</code></div></div>
          <div className="install-panel secondary-install reveal"><div><b>macOS و Linux</b><small>روش نصب به توزیع و package manager شما بستگی دارد.</small></div><div className="install-commands"><code>brew install yt-dlp ffmpeg</code><code>sudo apt install ffmpeg</code><code>python3 -m pip install --user -U yt-dlp</code></div></div>
        </section>

        <section id="troubleshooting" className="section-wrap content-section">
          <div className="section-heading reveal"><span className="section-kicker">راهنمای رفع مشکل</span><h2>اگر چیزی درست پیش نرفت، <span className="gradient-text">از اینجا شروع کن</span></h2><p>بیشتر خطاهای زمان اجرا به نصب ابزارها، مسیر فایل‌ها یا محدودیت‌های موقت YouTube مربوط‌اند.</p></div>
          <div className="trouble-table reveal">
            {[
              ["yt-dlp پیدا نمی‌شود", "در تنظیمات ← موتور دانلود مسیر yt-dlp را مشخص کنید یا مطمئن شوید در PATH قرار دارد. سپس نسخه و وضعیت ابزار را بررسی کنید."],
              ["FFmpeg پیدا نمی‌شود", "FFmpeg را نصب کنید یا مسیر فایل اجرایی آن را در تنظیمات موتور دانلود وارد کنید. دستور ffmpeg -version باید در ترمینال پاسخ دهد."],
              ["Sign in to confirm you're not a bot", "در تنظیمات از کوکی مرورگر استفاده کنید؛ در مرورگر انتخاب‌شده وارد YouTube باشید. Firefox را امتحان کنید و در صورت نیاز کمی صبر کنید."],
              ["Could not copy cookie database", "مرورگر را کاملاً ببندید تا دیتابیس کوکی آزاد شود؛ اگر مشکل ادامه داشت از Firefox یا فایل کوکی معتبر استفاده کنید."],
              ["خطای 403 یا خطای استخراج فرمت", "yt-dlp را به‌روزرسانی کنید، اتصال را بررسی کنید و در صورت نیاز کوکی تازه بگیرید. این خطا ممکن است به تغییرات سمت YouTube مربوط باشد."],
              ["npm install با خطا متوقف می‌شود", "نسخه Node.js را با node -v بررسی کنید (نسخه ۲۲ یا جدیدتر)، اتصال اینترنت و دسترسی پوشه را بررسی و سپس npm install را دوباره اجرا کنید."],
            ].map(([problem, solution]) => <div className="trouble-row" key={problem}><b><CircleHelp size={17} />{problem}</b><p>{solution}</p></div>)}
          </div>
          <div className="cleanup-card reveal"><div className="cleanup-icon"><RefreshCw size={22} /></div><div><h3>پاک‌سازی و نصب مجدد ابزارها</h3><p>اگر نصب yt-dlp یا FFmpeg خراب شده یا نسخه قدیمی مشکل ایجاد می‌کند، ابتدا برنامه را ببندید. ابزار را از همان روشی که نصب کرده‌اید حذف و دوباره نصب کنید؛ سپس مسیر آن را در تنظیمات بررسی کنید. برای نصب مجدد وابستگی‌های Node.js نیز پوشه <code>node_modules</code> و فایل <code>package-lock.json</code> را بدون دلیل حذف نکنید؛ ابتدا <code>npm ci</code> را امتحان کنید. در صورت نیاز به نصب کاملاً تازه، پس از تهیه نسخه پشتیبان از تغییرات، <code>node_modules</code> را حذف و <code>npm install</code> را اجرا کنید.</p></div></div>
        </section>

        <section id="faq" className="section-wrap content-section faq-section">
          <div className="section-heading reveal"><span className="section-kicker">سؤالات پرتکرار</span><h2>پاسخ سؤال‌های <span className="gradient-text">مهم</span></h2></div>
          <div className="faq-list reveal">
            {faqs.map(([question, answer], i) => <div className={openFaq === i ? "faq-item expanded" : "faq-item"} key={question}><button onClick={() => setOpenFaq(openFaq === i ? -1 : i)}><span>{question}</span><ChevronDown size={18} /></button>{openFaq === i && <p>{answer}</p>}</div>)}
          </div>
        </section>

        <section className="final-cta section-wrap reveal">
          <div className="cta-orb"><Download size={28} /></div>
          <span className="section-kicker">آماده‌ای شروع کنی؟</span>
          <h2>کد را بررسی کن، اجرا کن،<br /><span className="gradient-text">و مشارکت کن.</span></h2>
          <p>پروژه متن‌باز است. سورس را ببین، نسخه‌های منتشرشده را بررسی کن یا برای گزارش مشکل و پیشنهاد قابلیت جدید Issue ثبت کن.</p>
          <div className="hero-actions centered"><a className="primary-button" href={REPO} target="_blank" rel="noreferrer"><Github size={18} /> مشاهده Repository <ArrowLeft size={17} /></a><a className="secondary-button" href={`${REPO}/issues`} target="_blank" rel="noreferrer">گزارش مشکل <ExternalLink size={16} /></a></div>
        </section>
      </main>

      <footer className="site-footer section-wrap"><a className="brand footer-brand" href="#top"><span className="brand-mark"><Download size={19} /></span><span><b>YouTube Downloader</b><small>ساخته‌شده با Electron و yt-dlp</small></span></a><p>فقط محتوایی را دانلود کنید که مالک آن هستید یا اجازه دانلودش را دارید؛ قوانین YouTube و کپی‌رایت را رعایت کنید.</p><div><a href={REPO} target="_blank" rel="noreferrer"><Github size={17} /> GitHub</a><a href={`${REPO}/blob/main/LICENSE`} target="_blank" rel="noreferrer">مجوز MIT</a><a href="#top"><ArrowUpLeft size={17} /> بازگشت به بالا</a></div><small className="copyright">© {new Date().getFullYear()} Mahdi Mohammadi · متن‌باز تحت مجوز MIT</small></footer>
    </div>
  );
}

export default App;