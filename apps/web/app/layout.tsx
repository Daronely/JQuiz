import "@fontsource-variable/inter";
import "@fontsource-variable/vazirmatn";
import "./style.css";
export const metadata = {
  title: "JQuiz • Your Exam, Your Rules.",
  description: "ساخت و برگزاری آزمون آنلاین | Online exams",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fa" dir="rtl">
      <body>{children}</body>
    </html>
  );
}
