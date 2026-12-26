"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { motion, MotionConfig } from "framer-motion";
import { Activity, BarChart3, LayoutDashboard, Moon, Star, Sun } from "lucide-react";
import Palette from "./palette";

const links = [{ href: "/", label: "Brief", Icon: LayoutDashboard }, { href: "/watchlist", label: "Watchlist", Icon: Star }, { href: "/insights", label: "Insights", Icon: BarChart3 }];

export default function Nav() {
  const path = usePathname();
  const [light, setLight] = useState(false);
  useEffect(() => {
    try { setLight(localStorage.getItem("theme") === "light"); } catch {}
    // Feeds the pointer position to the card under the cursor for its spotlight.
    const spot = (e: PointerEvent) => {
      const card = (e.target as Element).closest<HTMLElement>(".panel");
      if (!card) return;
      const box = card.getBoundingClientRect();
      card.style.setProperty("--x", `${e.clientX - box.left}px`);
      card.style.setProperty("--y", `${e.clientY - box.top}px`);
    };
    addEventListener("pointermove", spot);
    return () => removeEventListener("pointermove", spot);
  }, []);
  useEffect(() => { document.documentElement.classList.toggle("light", light); }, [light]);
  const toggle = () => {
    setLight(!light);
    try { localStorage.setItem("theme", light ? "dark" : "light"); } catch {}
  };
  return (
    <MotionConfig reducedMotion="user">
      <nav className="sticky top-0 z-10 flex flex-wrap items-center gap-1 border-b p-2 md:h-screen md:w-60 md:shrink-0 md:flex-col md:flex-nowrap md:items-stretch md:border-b-0 md:border-r md:p-4"
        style={{ borderColor: "var(--line)", background: "var(--panel)" }}>
        <p className="flex items-center gap-3 px-2 py-1 font-bold md:pb-8 md:pt-2">
          <span className="rounded-md p-2" style={{ background: "var(--ink)", color: "var(--bg)" }}><Activity size={18} /></span>
          <span className="hidden sm:inline">Mini Morning Brief</span>
        </p>
        <div className="order-last flex w-full gap-1 md:order-none md:flex-col">
          {links.map(({ href, label, Icon }) => (
            <Link key={href} href={href} aria-current={path === href ? "page" : undefined} className="relative flex flex-1 items-center justify-center gap-3 px-3 py-3 text-sm md:flex-none md:justify-start">
              {path === href && <motion.span layoutId="active" transition={{ type: "spring", stiffness: 400, damping: 32 }} className="absolute inset-0 rounded-lg border" style={{ borderColor: "var(--line)", background: "var(--glow)" }} />}
              <Icon size={17} aria-hidden /> {label}
            </Link>
          ))}
        </div>
        <div className="ml-auto flex items-center gap-2 md:ml-0 md:mt-auto md:flex-col md:items-stretch">
          <Palette onTheme={toggle} />
          <button onClick={toggle} className="field flex items-center justify-center gap-2" aria-label={`Use ${light ? "dark" : "light"} theme`}>
            <motion.span key={String(light)} initial={{ rotate: -90, scale: 0 }} animate={{ rotate: 0, scale: 1 }}>{light ? <Sun size={16} /> : <Moon size={16} />}</motion.span>
            <span className="hidden md:inline">{light ? "Light" : "Dark"} theme</span>
          </button>
        </div>
      </nav>
    </MotionConfig>
  );
}
