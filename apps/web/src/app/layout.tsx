import "./globals.css";
import Nav from "./nav";

export const metadata = { title: "Mini Morning Brief" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="md:flex">
        <Nav />
        <main className="mx-auto w-full max-w-5xl p-5 md:p-10">{children}</main>
      </body>
    </html>
  );
}
