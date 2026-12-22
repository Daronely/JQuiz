import { owl } from "./assets";
import "@fontsource-variable/inter";
import "@fontsource-variable/vazirmatn";
import "./style.css";
import "./desk.css";
export const metadata = {
  icons: { icon: owl },
  title: "JQuiz • Your Exam, Your Rules.",
  description: "ساخت و برگزاری آزمون آنلاین | Online exams",
};

// The initial loader must be readable even if the browser cannot parse Next.
const boot = `(function(){
 var doc=document.documentElement;
 var compatible=!!document.querySelector('meta[name="jq-compatible"]');
 var attempted=false;
 if(location.pathname.indexOf('/e/')===0 || /[?&]e=/.test(location.search))doc.dataset.opening='exam';
 try{if(localStorage.getItem('jx3-theme')==='day')doc.classList.remove('dark')}catch(ignore){}
 function recover(){
   if(doc.dataset.ready||attempted)return;
   doc.dataset.loadError='true';
   if(compatible||/[?&]compat=1(&|$)/.test(location.search)||navigator.onLine===false)return;
   attempted=true;
   var url=new URL(location.href);
   url.searchParams.set('compat','1');
   location.replace(url.href);
 }
 window.addEventListener('error',function(e){
   var el=e.target;
   var resource=el&&((el.tagName==='SCRIPT'&&el.src&&!el.noModule)||(el.tagName==='LINK'&&el.rel==='stylesheet'));
   if(!doc.dataset.ready&&(resource||e.filename))setTimeout(recover,350);
 },true);
 window.addEventListener('unhandledrejection',function(){if(!doc.dataset.ready)setTimeout(recover,500)});
 window.addEventListener('online',function(){if(doc.dataset.loadError&&!doc.dataset.ready)location.reload()});
 // Never abandon a slow but healthy transfer to start a second download.
 window.addEventListener('load',function(){setTimeout(recover,5000)});
 setTimeout(function(){if(!doc.dataset.ready)doc.dataset.slow='true'},12000);
 document.addEventListener('DOMContentLoaded',function(){
   var retry=document.getElementById('jq-retry');
   if(retry)retry.href=location.href;
 });
})()`;

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html className="dark" lang="fa" dir="rtl" suppressHydrationWarning>
      <head>
        <script id="jq-start" dangerouslySetInnerHTML={{ __html: boot }} />
      </head>
      <body>
        <div className="boot-notice" role="status">
          <span>در حال باز کردن آزمون‌ساز…</span>
          <small>
            دریافت فایل‌ها طول کشیده. با اتصال اینترنت، این صفحه را باز نگه
            دارید.
          </small>
          <strong>بارگذاری کامل نشد. اتصال اینترنت را بررسی کنید.</strong>
          <a id="jq-retry" suppressHydrationWarning href="">
            تلاش دوباره
          </a>
          <noscript>
            برای اجرای آزمون، جاوااسکریپت مرورگر را فعال کنید.
          </noscript>
        </div>
        {children}
      </body>
    </html>
  );
}
