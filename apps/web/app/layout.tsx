import "@fontsource-variable/inter";
import "@fontsource-variable/vazirmatn";
import "./style.css";
import "./desk.css";
export const metadata = {
  icons: { icon: "/academy/owl.webp" },
  title: "JQuiz • Your Exam, Your Rules.",
  description: "ساخت و برگزاری آزمون آنلاین | Online exams",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html className="dark" lang="fa" dir="rtl" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){var doc=document.documentElement;if(location.pathname.indexOf('/e/')===0 || new URLSearchParams(location.search).get('e'))doc.dataset.opening='exam';try{if(localStorage.getItem('jx3-theme')==='day')doc.classList.remove('dark')}catch{}
window.addEventListener('error',function(e){
 var el=e.target;
 if(doc.dataset.ready||!el||el.tagName!=='SCRIPT'||!el.src||el.noModule)return;
 doc.dataset.loadError='true';
 try{
 if(Date.now()-Number(sessionStorage.jqRetry||0)<60000)return;
 sessionStorage.jqRetry=String(Date.now());
 setTimeout(function(){if(!doc.dataset.ready)location.reload()},650)
 }catch{}
},true)
})()`,
          }}
        />
      </head>
      <body>
        <div className="boot-notice" role="status">
          <span>در حال باز کردن آزمون‌ساز…</span>
          <strong>بارگذاری کامل نشد.</strong>
          <a href="">تلاش دوباره</a>
        </div>
        {children}
      </body>
    </html>
  );
}
