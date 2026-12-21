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
            __html: `(function(){var doc=document.documentElement;if(location.pathname.indexOf('/e/')===0 || new URLSearchParams(location.search).get('e'))doc.dataset.opening='exam';try{if(localStorage.getItem('jx3-theme')==='day')doc.classList.remove('dark')}catch{}})()`,
          }}
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
