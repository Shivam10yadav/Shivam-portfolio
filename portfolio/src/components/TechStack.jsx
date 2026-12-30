"use client";

import React, { useEffect, useState } from "react";
import {
  FaReact, FaNodeJs, FaHtml5, FaPython, FaServer, FaShieldAlt,
} from "react-icons/fa";
import {
  SiJavascript, SiTailwindcss, SiRedux, SiReactrouter, SiFramer, SiExpress,
  SiSocketdotio, SiAxios, SiMongodb, SiMysql, SiFirebase, SiVercel, SiRender,
  SiGit, SiGithub, SiGithubactions, SiDocker,
} from "react-icons/si";
import IconFolder from "./IconFolder";

const item = (name, Icon, bg, fg = "#fff") => ({ name, Icon, bg, fg });

const GROUPS = [
  {
    title: "Frontend",
    items: [
      item("React", FaReact, "#20232A", "#61DAFB"),
      item("JavaScript", SiJavascript, "#F7DF1E", "#111111"),
      item("HTML & CSS", FaHtml5, "#E34F26"),
      item("Tailwind", SiTailwindcss, "#0F172A", "#38BDF8"),
      item("Redux", SiRedux, "#764ABC"),
      item("Router", SiReactrouter, "#CA4245"),
      item("Framer", SiFramer, "#0055FF"),
    ],
  },
  {
    title: "Backend",
    items: [
      item("Node.js", FaNodeJs, "#3C873A"),
      item("Express", SiExpress, "#111111"),
      item("Python", FaPython, "#306998", "#FFD43B"),
      item("REST API", FaServer, "#6366F1"),
      item("JWT Auth", FaShieldAlt, "#0F766E"),
      item("Socket.io", SiSocketdotio, "#010101"),
      item("Axios", SiAxios, "#5A29E4"),
    ],
  },
  {
    title: "Database & Cloud",
    items: [
      item("MongoDB", SiMongodb, "#13AA52"),
      item("MySQL", SiMysql, "#00618A"),
      item("Firebase", SiFirebase, "#2B2B2B", "#FFCA28"),
      item("Vercel", SiVercel, "#000000"),
      item("Render", SiRender, "#0B0B0B", "#46E3B7"),
    ],
  },
  {
    title: "Tools & DevOps",
    items: [
      item("Git", SiGit, "#F05032"),
      item("GitHub", SiGithub, "#181717"),
      item("GH Actions", SiGithubactions, "#2088FF"),
      item("Docker", SiDocker, "#2496ED"),
    ],
  },
];

// Follows Tailwind's `dark` class on <html>.
function useTheme() {
  const [theme, setTheme] = useState("dark");
  useEffect(() => {
    const root = document.documentElement;
    const read = () => setTheme(root.classList.contains("dark") ? "dark" : "light");
    read();
    const mo = new MutationObserver(read);
    mo.observe(root, { attributes: true, attributeFilter: ["class"] });
    return () => mo.disconnect();
  }, []);
  return theme;
}

export default function TechStack() {
  const theme = useTheme();
  return (
    // Breaks out of the narrow column so two folders fit side by side.
    <div className="relative left-1/2 w-[min(92vw,54rem)] -translate-x-1/2">
      <div className="grid grid-cols-1 gap-x-6 gap-y-10 py-4 md:grid-cols-2">
        {GROUPS.map((group) => (
          <IconFolder key={group.title} {...group} theme={theme} />
        ))}
      </div>
    </div>
  );
}