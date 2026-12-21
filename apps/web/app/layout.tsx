import "@fontsource-variable/inter";
import "@fontsource-variable/vazirmatn";
import "./style.css";
import "./desk.css";
export const metadata = {
  icons: { icon: "/jx3/dusk-cat.svg" },
  title: "JQuiz • Your Exam, Your Rules.",
  description: "ساخت و برگزاری آزمون آنلاین | Online exams",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html className="dark" lang="fa" dir="rtl">
      <body>{children}</body>
    </html>
  );
}
