import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import {
  Volume2,
  Waves,
  ClipboardList,
  Mic,
  Images,
  Smile,
  Wind,
  Puzzle,
  MessageSquare,
  BarChart3,
  Sparkles,
  CheckCircle2,
  ArrowRight,
  Brain,
  ShieldCheck,
  Zap,
  HelpCircle,
  ChevronRight,
  Target
} from "lucide-react";
import aiishLogo from "@/assets/aiish-logo.png";
import hospitalHeroImg from "@/assets/hospital_hero.jpg";

// 8 Practice Modules in Our Platform
const practiceModules = [
  {
    id: "vowels",
    title: "ಸ್ವರಗಳ ಅಭ್ಯಾಸ 🎙️",
    sub: "Vowels Practice",
    desc: "ಅ, ಆ, ಇ, ಈ… ಮೂಲ ಸ್ವರಗಳನ್ನು ಕೇಳಿ ಮತ್ತು ಧ್ವನಿ ಮೂಲಕ ಅಭ್ಯಾಸ ಮಾಡಿ.",
    icon: Volume2,
    color: "from-teal-600 to-emerald-700",
    bg: "bg-teal-50 dark:bg-teal-950/40",
    border: "border-teal-200 dark:border-teal-800",
    badge: "ಧ್ವನಿ ಪರೀಕ್ಷೆ",
  },
  {
    id: "consonants",
    title: "ವ್ಯಂಜನಗಳ ಅಭ್ಯಾಸ 🌊",
    sub: "Consonants Practice",
    desc: "ಕ, ಖ, ಗ, ಘ… ಅಕ್ಷರಗಳ ಸ್ಪಷ್ಟ ಉಚ್ಚಾರಣೆ ಮತ್ತು ತಾಲೀಮು.",
    icon: Waves,
    color: "from-blue-600 to-indigo-700",
    bg: "bg-blue-50 dark:bg-blue-950/40",
    border: "border-blue-200 dark:border-blue-800",
    badge: "ಸ್ಪಷ್ಟ ಮಾತು",
  },
  {
    id: "words",
    title: "ದೈನಂದಿನ ಪದಗಳು 📝",
    sub: "Words Practice",
    desc: "ಮನೆ, ಊಟ, ನೀರು ಮುಂತಾದ ದಿನಬಳಕೆಯ ಸರಳ ಪದಗಳ ಅಭ್ಯಾಸ.",
    icon: ClipboardList,
    color: "from-amber-600 to-orange-700",
    bg: "bg-amber-50 dark:bg-amber-950/40",
    border: "border-amber-200 dark:border-amber-800",
    badge: "ಸರಳ ಪದಗಳು",
  },
  {
    id: "sentences",
    title: "ಸಣ್ಣ ವಾಕ್ಯಗಳು 🗣️",
    sub: "Sentences Practice",
    desc: "ದೈನಂದಿನ ಮಾತುಕತೆಗೆ ಬೇಕಾದ ಪೂರ್ಣ ವಾಕ್ಯಗಳನ್ನು ಸುಲಭವಾಗಿ ಮಾತನಾಡಿ.",
    icon: Mic,
    color: "from-purple-600 to-violet-700",
    bg: "bg-purple-50 dark:bg-purple-950/40",
    border: "border-purple-200 dark:border-purple-800",
    badge: "ಸರಾಗ ಮಾತು",
  },
  {
    id: "picture-naming",
    title: "ಚಿತ್ರ ನೋಡಿ ಹೇಳಿ 🖼️",
    sub: "Picture Naming",
    desc: "ಚಿತ್ರವನ್ನು ನೋಡಿ ಅದರ ಹೆಸರನ್ನು ನೆನಪಿಸಿಕೊಂಡು ಸ್ಪಷ್ಟವಾಗಿ ಹೇಳಿ.",
    icon: Images,
    color: "from-rose-600 to-pink-700",
    bg: "bg-rose-50 dark:bg-rose-950/40",
    border: "border-rose-200 dark:border-rose-800",
    badge: "ಜ್ಞಾಪಕ ಶಕ್ತಿ",
  },
  {
    id: "oral-motor",
    title: "ಮುಖ ಮತ್ತು ಬಾಯಿಯ ವ್ಯಾಯಾಮ 👄",
    sub: "Oral Motor Exercises",
    desc: "ನಾಲಿಗೆ, ತುಟಿ ಮತ್ತು ದವಡೆ ಸ್ನಾಯುಗಳನ್ನು ಬಲಪಡಿಸುವ ಸರಳ ವ್ಯಾಯಾಮಗಳು.",
    icon: Smile,
    color: "from-cyan-600 to-teal-700",
    bg: "bg-cyan-50 dark:bg-cyan-950/40",
    border: "border-cyan-200 dark:border-cyan-800",
    badge: "ಮುಖದ ವ್ಯಾಯಾಮ",
  },
  {
    id: "breathing",
    title: "ಉಸಿರಾಟದ ತಾಲೀಮು 🫁",
    sub: "Breathing Exercise",
    desc: "ಮಾತನಾಡುವಾಗ ಉಸಿರನ್ನು ನಿಯಂತ್ರಿಸಲು ಮತ್ತು ಆತಂಕ ಕಡಿಮೆ ಮಾಡಲು ಸರಳ ಗೈಡ್.",
    icon: Wind,
    color: "from-emerald-600 to-green-700",
    bg: "bg-emerald-50 dark:bg-emerald-950/40",
    border: "border-emerald-200 dark:border-emerald-800",
    badge: "ಶಾಂತ ಉಸಿರಾಟ",
  },
  {
    id: "matching",
    title: "ಪದ ಮತ್ತು ಚಿತ್ರ ಜೋಡಿ ಆಟ 🧩",
    sub: "Matching Game",
    desc: "ಶಬ್ದ ಕೇಳಿ ಸರಿಯಾದ ಚಿತ್ರವನ್ನು ಗುರುತಿಸುವ ಸುಲಭ ಆಟ.",
    icon: Puzzle,
    color: "from-indigo-600 to-blue-700",
    bg: "bg-indigo-50 dark:bg-indigo-950/40",
    border: "border-indigo-200 dark:border-indigo-800",
    badge: "ಮೋಜಿನ ಆಟ",
  },
];

// Clinical Platform Pillars
const platformPillars = [
  {
    icon: Brain,
    title: "ತಜ್ಞ ಚಿಕಿತ್ಸಕರ ನೇರ ಮಾರ್ಗದರ್ಶನ 🩺",
    desc: "ನಮ್ಮ ವೇದಿಕೆಯಲ್ಲಿರುವ ಪ್ರಮಾಣೀಕೃತ ವಾಕ್ ಚಿಕಿತ್ಸಕರು ನಿಮ್ಮ ದಿನನಿತ್ಯದ ಅಭ್ಯಾಸವನ್ನು ಗಮನಿಸಿ ಸೂಕ್ತ ಸಲಹೆ ನೀಡುತ್ತಾರೆ.",
  },
  {
    icon: BarChart3,
    title: "ದಿನದ ಪ್ರಗತಿ ಮತ್ತು ಸ್ಕೋರ್ 📊",
    desc: "ಪ್ರತಿ ಅಭ್ಯಾಸ ಮುಗಿದ ನಂತರ ಎಷ್ಟು ಸರಿ ಹೇಳಿದ್ದೀರಿ, ಎಷ್ಟು ದಿನ ಸತತವಾಗಿ ಅಭ್ಯಾಸ ಮಾಡಿದ್ದೀರಿ ಎಂಬ ವಿವರ ಕಾಣಿಸುತ್ತದೆ.",
  },
  {
    icon: Target,
    title: "ಹಂತ ಹಂತದ ಕಲಿಕಾ ಮಾರ್ಗಸೂಚಿ 🎯",
    desc: "ನಿಮ್ಮ ಮಾತಿನ ಮಟ್ಟಕ್ಕೆ ತಕ್ಕಂತೆ ಸುಲಭವಾಗಿ ಕಲಿಯಲು ಹಂತ ಹಂತದ ಕ್ರಮಬದ್ಧ ಅಭ್ಯಾಸ ಪಥ.",
  },
  {
    icon: MessageSquare,
    title: "ಸುಲಭ ಸಂದೇಶ ವ್ಯವಸ್ಥೆ 💬",
    desc: "ಯಾವುದೇ ಸಂದೇಹವಿದ್ದರೂ ಚಿಕಿತ್ಸಕರಿಗೆ ನೇರವಾಗಿ ಸಂದೇಶ ಕಳುಹಿಸಿ ಪರಿಹಾರ ಪಡೆಯಬಹುದು.",
  },
];

// Platform Stats
const platformStats = [
  { num: "8", label: "ಅಭ್ಯಾಸ ವಿಭಾಗಗಳು 🎯", desc: "ಸ್ವರ, ವ್ಯಂಜನ, ಪದ ಮತ್ತು ವ್ಯಾಯಾಮ" },
  { num: "100%", label: "ಕನ್ನಡ ಭಾಷೆಯಲ್ಲಿದೆ 🇮🇳", desc: "ಸುಲಭ ಮತ್ತು ಸರಳ ಕನ್ನಡ" },
  { num: "24x7", label: "ಯಾವಾಗ ಬೇಕಾದರೂ ಅಭ್ಯಾಸ ⚡", desc: "ನಿಮ್ಮ ಬಿಡುವಿನ ವೇಳೆಯಲ್ಲಿ ಕಲಿಯಿರಿ" },
  { num: "AI", label: "ಧ್ವನಿ ಸ್ಕೋರಿಂಗ್ 🎙️", desc: "ಉಚ್ಚಾರಣೆ ನಿಖರತೆ ಪರಿಶೀಲನೆ" },
];

// Simple Kannada FAQs
const faqs = [
  {
    q: "1. ಅಭ್ಯಾಸವನ್ನು ಹೇಗೆ ಆರಂಭಿಸುವುದು? 🚀",
    a: "'ರೋಗಿ ಲಾಗಿನ್' ಬಟನ್ ಒತ್ತಿ ಉಚಿತವಾಗಿ ಸೈನ್ ಅಪ್ ಆಗಿ. ನಂತರ ಸ್ವರ, ಪದ, ವಾಕ್ಯ ಅಥವಾ ಮುಖದ ವ್ಯಾಯಾಮಗಳನ್ನು ತಕ್ಷಣವೇ ಆರಂಭಿಸಬಹುದು.",
  },
  {
    q: "2. ಚಿಕಿತ್ಸಕರು ನನ್ನ ಪ್ರಗತಿಯನ್ನು ಹೇಗೆ ಗಮನಿಸುತ್ತಾರೆ? 👨‍⚕️",
    a: "ನಮ್ಮ ವೇದಿಕೆಯಲ್ಲಿರುವ ಚಿಕಿತ್ಸಕರು ತಮ್ಮ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್‌ನಲ್ಲಿ ನಿಮ್ಮ ಅಭ್ಯಾಸದ ಅಂಕಗಳು, ರೆಕಾರ್ಡಿಂಗ್‌ಗಳು ಮತ್ತು ದೈನಂದಿನ ಚೇತರಿಕೆಯನ್ನು ನೋಡಿ ಸಲಹೆ ನೀಡುತ್ತಾರೆ.",
  },
  {
    q: "3. ಉಚ್ಚಾರಣೆಯ ಸ್ಕೋರ್ ಹೇಗೆ ತಿಳಿಯುತ್ತದೆ? 📊",
    a: "ಪ್ರತಿ ಬಾರಿ ಮೈಕ್ರೋಫೋನ್ ಮೂಲಕ ಮಾತನಾಡಿ ರೆಕಾರ್ಡ್ ಮಾಡಿದಾಗ ನಿಮ್ಮ ಸ್ಕೋರ್ ಮತ್ತು ಸರಿಯಾದ ಉಚ್ಚಾರಣೆ ತಕ್ಷಣವೇ ಸ್ಕ್ರೀನ್ ಮೇಲೆ ಕಾಣಿಸುತ್ತದೆ.",
  },
  {
    q: "4. ಯಾರೆಲ್ಲಾ ಈ ವೇದಿಕೆಯನ್ನು ಬಳಸಬಹುದು? 👥",
    a: "ಪಾರ್ಶ್ವವಾಯು (Stroke) ನಂತರ ಮಾತು ಕಳೆದುಕೊಂಡವರು, ಮಾತು ತಡವಾಗಿ ಬರುವ ಮಕ್ಕಳು, ತೊದಲುವಿಕೆ ಇರುವವರು ಅಥವಾ ಸ್ಪಷ್ಟ ಕನ್ನಡ ಉಚ್ಚಾರಣೆ ಕಲಿಯಲು ಬಯಸುವ ಯಾರಾದರೂ ಬಳಸಬಹುದು.",
  },
  {
    q: "5. ದಿನಕ್ಕೆ ಎಷ್ಟು ಸಮಯ ಅಭ್ಯಾಸ ಮಾಡುವುದು ಒಳ್ಳೆಯದು? ⏱️",
    a: "ದಿನಕ್ಕೆ ಕನಿಷ್ಠ 15 ರಿಂದ 20 ನಿಮಿಷಗಳ ಕಾಲ ನಿಯಮಿತವಾಗಿ ಅಭ್ಯಾಸ ಮಾಡುವುದು ಉತ್ತಮ ಮತ್ತು ವೇಗದ ಫಲಿತಾಂಶ ನೀಡುತ್ತದೆ.",
  },
  {
    q: "6. ಅಭ್ಯಾಸ ಮಾಡಲು ಪ್ರತ್ಯೇಕ ಮೈಕ್ರೋಫೋನ್ ಅಥವಾ ಹೆಡ್‌ಫೋನ್ ಬೇಕೇ? 🎧",
    a: "ಇಲ್ಲ, ನಿಮ್ಮ ಮೊಬೈಲ್ ಅಥವಾ ಲ್ಯಾಪ್‌ಟಾಪ್‌ನಲ್ಲಿರುವ ಸಾಮಾನ್ಯ ಮೈಕ್ರೋಫೋನ್ ಸಾಕು. ಶಬ್ದವಿಲ್ಲದ ಶಾಂತ ವಾತಾವರಣದಲ್ಲಿ ಅಭ್ಯಾಸ ಮಾಡುವುದು ಒಳ್ಳೆಯದು.",
  },
  {
    q: "7. ಚಿಕಿತ್ಸಕರು ನನಗೆ ಹೊಸ ಪದಗಳನ್ನು ನೀಡಬಹುದೇ? 📝",
    a: "ಹೌದು, ಚಿಕಿತ್ಸಕರು ನಿಮ್ಮ ಅಗತ್ಯಕ್ಕೆ ತಕ್ಕಂತೆ ಹೊಸ ಪದಗಳನ್ನು ನಿಮ್ಮ ಖಾತೆಗೆ ಸೇರಿಸಬಹುದು ಮತ್ತು ನೀವು ಅವುಗಳನ್ನು ಅಭ್ಯಾಸ ಮಾಡಬಹುದು.",
  },
  {
    q: "8. ನನ್ನ ಧ್ವನಿ ರೆಕಾರ್ಡಿಂಗ್ ಮತ್ತು ಮಾಹಿತಿ ಸುರಕ್ಷಿತವೇ? 🔒",
    a: "ಹೌದು, ನಿಮ್ಮ ಎಲ್ಲಾ ಧ್ವನಿ ರೆಕಾರ್ಡಿಂಗ್ ಮತ್ತು ಅಭ್ಯಾಸದ ವಿವರಗಳು ಕೇವಲ ನೀವು ಮತ್ತು ನಿಮ್ಮ ಚಿಕಿತ್ಸಕರಿಗೆ ಮಾತ್ರ ಲಭ್ಯವಿರುವಂತೆ ಸಂಪೂರ್ಣ ಸುರಕ್ಷಿತವಾಗಿರುತ್ತವೆ.",
  },
  {
    q: "9. ಇದು ಮೊಬೈಲ್ ಮತ್ತು ಕಂಪ್ಯೂಟರ್ ಎರಡರಲ್ಲೂ ಕೆಲಸ ಮಾಡುತ್ತದೆಯೇ? 💻",
    a: "ಹೌದು, ನಿಮ್ಮ ಯಾವುದೇ ಆಂಡ್ರಾಯ್ಡ್ ಮೊಬೈಲ್, ಐಫೋನ್, ಟ್ಯಾಬ್ಲೆಟ್ ಅಥವಾ ಲ್ಯಾಪ್‌ಟಾಪ್‌ನಲ್ಲಿ ಯಾವುದೇ ಹೆಚ್ಚುವರಿ ಆ್ಯಪ್ ಇಲ್ಲದೆ ನೇರವಾಗಿ ಕೆಲಸ ಮಾಡುತ್ತದೆ.",
  },
];

export default function Home() {
  const navigate = useNavigate();
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 via-white to-teal-50/30 text-slate-900 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 dark:text-slate-100 font-sans selection:bg-teal-500 selection:text-white">
      
      {/* 1. TOP STATUS BAR */}
      <div className="bg-gradient-to-r from-teal-900 via-sky-900 to-indigo-950 text-white text-xs sm:text-sm py-2 px-3 sm:px-6 shadow-sm border-b border-teal-800/40">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
          
          <div className="flex items-center gap-3 sm:gap-6 flex-wrap">
            <div className="inline-flex items-center gap-2 font-bold text-amber-300">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
              <span>ಸ್ವರವಾಣಿ — ಕನ್ನಡ ಮಾತು ಚೇತರಿಕೆ ವೇದಿಕೆ 🎙️</span>
            </div>

            <div className="hidden md:flex items-center gap-2 text-teal-100 text-xs">
              <Sparkles className="h-3.5 w-3.5 text-teal-300" />
              <span>ದಿನನಿತ್ಯದ ಸರಳ ಅಭ್ಯಾಸ ಮತ್ತು ತಜ್ಞರ ಮಾರ್ಗದರ್ಶನ</span>
            </div>
          </div>

          {/* Quick Login Links */}
          <div className="flex items-center gap-2 ml-auto text-xs">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate("/login?role=patient")}
              className="h-7 text-xs font-bold text-white hover:bg-white/15 px-3 rounded-lg"
            >
              👤 ರೋಗಿ ಲಾಗಿನ್ (Patient)
            </Button>
            <Button
              size="sm"
              onClick={() => navigate("/login?role=therapist")}
              className="h-7 text-xs font-bold bg-amber-400 hover:bg-amber-500 text-slate-950 px-3.5 rounded-lg shadow-sm"
            >
              👨‍⚕️ ಚಿಕಿತ್ಸಕರ ಲಾಗಿನ್ (Therapist)
            </Button>
          </div>
        </div>
      </div>

      {/* 2. MAIN HEADER */}
      <header className="sticky top-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 shadow-sm transition-all">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
          
          {/* Logo */}
          <div 
            onClick={() => navigate("/")} 
            className="flex items-center gap-3 cursor-pointer group"
          >
            <div className="p-1 bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 group-hover:scale-105 transition-transform">
              <img
                src={aiishLogo}
                alt="Logo"
                className="h-10 w-10 sm:h-12 sm:w-12 object-contain"
              />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-lg sm:text-2xl font-black tracking-tight text-teal-700 dark:text-teal-400 font-heading">
                  ಸ್ವರವಾಣಿ
                </span>
                <span className="hidden sm:inline-block bg-teal-100 dark:bg-teal-950 text-teal-800 dark:text-teal-300 text-[10px] font-bold px-2 py-0.5 rounded-full border border-teal-300 dark:border-teal-700">
                  ಆನ್‌ಲೈನ್ ವೇದಿಕೆ ✨
                </span>
              </div>
              <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 font-medium">
                ಸ್ಪಷ್ಟ ಕನ್ನಡ ಮಾತನಾಡಲು ಸುಲಭ ಡಿಜಿಟಲ್ ತರಬೇತಿ 🎯
              </p>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-semibold text-slate-700 dark:text-slate-200">
            <a href="#modules" className="hover:text-teal-600 transition-colors flex items-center gap-1">
              <span>🎯 ಅಭ್ಯಾಸ ವಿಭಾಗಗಳು</span>
            </a>
            <a href="#supervision" className="hover:text-teal-600 transition-colors flex items-center gap-1">
              <span>👨‍⚕️ ಚಿಕಿತ್ಸಕರ ಬೆಂಬಲ</span>
            </a>
            <a href="#faq" className="hover:text-teal-600 transition-colors flex items-center gap-1">
              <span>❓ ಪ್ರಶ್ನೋತ್ತರ</span>
            </a>
          </nav>

          {/* Action CTA */}
          <div className="flex items-center gap-2 sm:gap-3">
            <Button
              onClick={() => navigate("/login?role=patient")}
              className="bg-teal-600 hover:bg-teal-700 text-white font-bold px-4 sm:px-5 py-2 rounded-xl shadow-md hover:shadow-lg transition-all text-xs sm:text-sm flex items-center gap-1.5"
            >
              <span>ಅಭ್ಯಾಸ ಆರಂಭಿಸಿ</span>
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </header>

      {/* 3. HERO SECTION WITH IMAGE & CLEAN QUICK TABS */}
      <section className="relative overflow-hidden pt-6 pb-12 sm:pb-16 bg-gradient-to-b from-teal-100/50 via-sky-50/40 to-slate-50 dark:from-slate-900 dark:via-slate-900 dark:to-slate-950">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center pb-8">
            
            {/* Left: Headline & Easy Intro */}
            <motion.div 
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5 }}
              className="lg:col-span-7 space-y-4"
            >
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-teal-100 dark:bg-teal-950 text-teal-900 dark:text-teal-200 text-xs sm:text-sm font-bold border border-teal-300 dark:border-teal-700 shadow-sm">
                <Sparkles className="h-4 w-4 text-amber-500 fill-amber-400" />
                <span>ಕನ್ನಡ ಮಾತು ತರಬೇತಿ ವೇದಿಕೆ 🏆</span>
              </div>

              <h1 className="text-3xl sm:text-4xl md:text-5xl font-black text-slate-900 dark:text-white leading-[1.2] font-heading">
                ಸ್ಪಷ್ಟವಾಗಿ ಮಾತನಾಡಲು <br />
                <span className="bg-gradient-to-r from-teal-600 via-sky-600 to-indigo-600 bg-clip-text text-transparent">
                  ನಿಮ್ಮ ದಿನನಿತ್ಯದ ಸರಳ ವೇದಿಕೆ 🎙️
                </span>
              </h1>

              <p className="text-slate-600 dark:text-slate-300 text-sm sm:text-base leading-relaxed max-w-2xl font-normal">
                ಸ್ವರಗಳು, ಪದಗಳು, ವಾಕ್ಯಗಳು, ಚಿತ್ರ ನೋಡಿ ಹೇಳುವುದು ಮತ್ತು ಮುಖದ ಸರಳ ವ್ಯಾಯಾಮಗಳನ್ನು ಸುಲಭವಾಗಿ ಅಭ್ಯಾಸ ಮಾಡಿ. ನಿಮ್ಮ ಪ್ರಗತಿಯನ್ನು ಚಿಕಿತ್ಸಕರು ಪರಿಶೀಲಿಸುತ್ತಾರೆ.
              </p>

              {/* Feature Pills */}
              <div className="flex flex-wrap items-center gap-2.5 pt-2">
                <div className="flex items-center gap-2 bg-white dark:bg-slate-800 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm text-xs font-bold text-slate-800 dark:text-slate-200">
                  <CheckCircle2 className="h-4 w-4 text-teal-600" />
                  <span>8 ಸರಳ ಅಭ್ಯಾಸ ವಿಭಾಗಗಳು 🎯</span>
                </div>
                <div className="flex items-center gap-2 bg-white dark:bg-slate-800 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm text-xs font-bold text-slate-800 dark:text-slate-200">
                  <ShieldCheck className="h-4 w-4 text-blue-600" />
                  <span>ಚಿಕಿತ್ಸಕರ ನೇರ ಸಹಾಯ 👨‍⚕️</span>
                </div>
                <div className="flex items-center gap-2 bg-white dark:bg-slate-800 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm text-xs font-bold text-slate-800 dark:text-slate-200">
                  <Zap className="h-4 w-4 text-amber-500" />
                  <span>ಧ್ವನಿ ಸ್ಕೋರಿಂಗ್ ⚡</span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-3 pt-3">
                <Button
                  size="lg"
                  onClick={() => navigate("/login?role=patient")}
                  className="bg-teal-600 hover:bg-teal-700 text-white font-extrabold px-6 py-3 rounded-xl shadow-lg shadow-teal-600/25 flex items-center gap-2 text-sm sm:text-base group"
                >
                  <span>ಈಗಲೇ ಆರಂಭಿಸಿ</span>
                  <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
                </Button>
              </div>
            </motion.div>

            {/* Right: Illustration / Photo */}
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="lg:col-span-5 relative"
            >
              <div className="relative rounded-3xl overflow-hidden shadow-2xl border-4 border-white dark:border-slate-800 group">
                <img
                  src={hospitalHeroImg}
                  alt="Kannada Speech Therapy Practice"
                  className="w-full h-[280px] sm:h-[360px] object-cover object-center group-hover:scale-105 transition-transform duration-700"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/20 to-transparent" />
                
                <div className="absolute bottom-4 left-4 right-4 p-4 rounded-2xl bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border border-white/40 dark:border-slate-700 shadow-lg">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs font-bold text-teal-700 dark:text-teal-400">ಸುಲಭ ಡಿಜಿಟಲ್ ತಾಲೀಮು</p>
                      <h4 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
                        ನಿಮ್ಮ ಧ್ವನಿ ರೆಕಾರ್ಡ್ ಮಾಡಿ ಮತ್ತು ಕಲಿಯಿರಿ 🎧
                      </h4>
                    </div>
                    <span className="flex h-3 w-3 relative">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-teal-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-3 w-3 bg-teal-500"></span>
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-1">
                    ಮೈಕ್ರೋಫೋನ್ ಬಳಸಿ ಮಾತನಾಡಿ, ನಿಮ್ಮ ಉಚ್ಚಾರಣೆ ಎಷ್ಟು ಸರಿಯಾಗಿದೆ ಎಂದು ತಿಳಿಯಿರಿ.
                  </p>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* 5. 8 PRACTICE MODULES (NO BUTTONS ON CARDS, NON-CLICKABLE CARDS, SINGLE CENTRAL BUTTON) */}
      <section id="modules" className="py-16 sm:py-20 bg-white dark:bg-slate-900/60 border-t border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          
          {/* Section Header */}
          <div className="text-center max-w-3xl mx-auto mb-12">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-100 dark:bg-teal-950 text-teal-800 dark:text-teal-300 text-xs font-bold mb-3">
              <ClipboardList className="h-3.5 w-3.5" />
              <span>ಅಭ್ಯಾಸ ವಿಭಾಗಗಳು</span>
            </div>
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-black text-slate-900 dark:text-white font-heading">
              8 ಮುಖ್ಯ ಅಭ್ಯಾಸ ವಿಭಾಗಗಳು 🎯
            </h2>
            <p className="mt-2 text-slate-600 dark:text-slate-300 text-sm sm:text-base">
              ಪ್ರತಿದಿನ ಸುಲಭವಾಗಿ ಅಭ್ಯಾಸ ಮಾಡಲು ಇರುವ ಮುಖ್ಯ ವಿಭಾಗಗಳು
            </p>
          </div>

          {/* Module Cards Grid (Static informative cards, no individual buttons) */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {practiceModules.map((mod) => {
              const IconComp = mod.icon;
              return (
                <div
                  key={mod.id}
                  className={`rounded-3xl p-5 border ${mod.border} ${mod.bg} shadow-sm flex flex-col justify-between`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <div className={`h-11 w-11 rounded-2xl bg-gradient-to-br ${mod.color} text-white flex items-center justify-center shadow-md`}>
                        <IconComp className="h-5 w-5" />
                      </div>
                      <span className="text-[10px] font-extrabold px-2.5 py-0.5 rounded-full bg-white/80 dark:bg-slate-900/80 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700">
                        {mod.badge}
                      </span>
                    </div>

                    <h3 className="text-base font-extrabold text-slate-900 dark:text-white font-heading">
                      {mod.title}
                    </h3>
                    <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mt-0.5 mb-2">
                      {mod.sub}
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {mod.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 6. CLINICAL SUPERVISION PILLARS */}
      <section id="supervision" className="py-16 sm:py-20 bg-slate-50 dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          
          <div className="text-center max-w-3xl mx-auto mb-12">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-100 dark:bg-teal-950 text-teal-800 dark:text-teal-300 text-xs font-bold mb-3">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>ತಜ್ಞರ ಮಾರ್ಗದರ್ಶನ</span>
            </div>
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-black text-slate-900 dark:text-white font-heading">
              ತಜ್ಞ ಚಿಕಿತ್ಸಕರ ನೇರ ಸಹಾಯ 👨‍⚕️
            </h2>
            <p className="mt-2 text-slate-600 dark:text-slate-300 text-sm sm:text-base">
              ನಮ್ಮ ವೇದಿಕೆಯಲ್ಲಿರುವ ಪ್ರಮಾಣೀಕೃತ ಚಿಕಿತ್ಸಕರು ನಿಮ್ಮ ಅಭ್ಯಾಸವನ್ನು ಗಮನಿಸಿ ಸೂಕ್ತ ಸಲಹೆ ನೀಡುತ್ತಾರೆ.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {platformPillars.map((pil, idx) => {
              const IconComp = pil.icon;
              return (
                <div
                  key={idx}
                  className="p-5 rounded-3xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-sm flex items-start gap-4"
                >
                  <div className="h-11 w-11 rounded-2xl bg-teal-600 text-white flex items-center justify-center shrink-0 shadow-md">
                    <IconComp className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-extrabold text-base text-slate-900 dark:text-white font-heading">
                      {pil.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                      {pil.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Therapist Portal Banner */}
          <div className="mt-10 p-6 sm:p-7 rounded-3xl bg-gradient-to-r from-teal-700 via-sky-800 to-indigo-900 text-white flex flex-col sm:flex-row items-center justify-between gap-5 shadow-xl">
            <div className="space-y-1 text-center sm:text-left">
              <h3 className="text-lg sm:text-xl font-black font-heading">
                ನೀವು ವಾಕ್ ಚಿಕಿತ್ಸಕರೇ? (Speech Therapist) 🩺
              </h3>
              <p className="text-xs sm:text-sm text-teal-100">
                ರೋಗಿಗಳನ್ನು ಗಮನಿಸಲು ಮತ್ತು ಸಲಹೆ ನೀಡಲು ಚಿಕಿತ್ಸಕರಾಗಿ ಲಾಗಿನ್ ಆಗಿ.
              </p>
            </div>
            <Button
              onClick={() => navigate("/login?role=therapist")}
              className="bg-amber-400 hover:bg-amber-500 text-slate-950 font-black px-5 py-2.5 rounded-xl shadow-lg shrink-0 text-xs sm:text-sm"
            >
              👨‍⚕️ ಚಿಕಿತ್ಸಕರ ಲಾಗಿನ್
            </Button>
          </div>
        </div>
      </section>

      {/* 7. PLATFORM STATS */}
      <section className="py-10 bg-gradient-to-r from-teal-800 via-sky-900 to-indigo-950 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
            {platformStats.map((st, i) => (
              <div key={i} className="p-4 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15">
                <h3 className="text-2xl sm:text-3xl font-black font-heading text-amber-300">
                  {st.num}
                </h3>
                <p className="text-xs sm:text-sm font-bold mt-1 text-white">
                  {st.label}
                </p>
                <p className="text-[11px] text-teal-100 mt-0.5">
                  {st.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 8. SIMPLE FAQS */}
      <section id="faq" className="py-14 sm:py-18 bg-white dark:bg-slate-900/60 border-t border-slate-200 dark:border-slate-800">
        <div className="max-w-3xl mx-auto px-4 sm:px-6">
          
          <div className="text-center mb-8">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-100 dark:bg-teal-950 text-teal-800 dark:text-teal-300 text-xs font-bold mb-3">
              <HelpCircle className="h-3.5 w-3.5" />
              <span>ಪ್ರಶ್ನೋತ್ತರ</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white font-heading">
              ಸಾಮಾನ್ಯ ಪ್ರಶ್ನೋತ್ತರಗಳು (FAQ) ❓
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-slate-600 dark:text-slate-400">
              ವೇದಿಕೆಯನ್ನು ಬಳಸುವ ಬಗ್ಗೆ ಸರಳ ವಿವರಣೆಗಳು.
            </p>
          </div>

          <div className="space-y-3">
            {faqs.map((faq, i) => {
              const isOpen = openFaq === i;
              return (
                <div
                  key={i}
                  className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 overflow-hidden shadow-sm"
                >
                  <button
                    onClick={() => setOpenFaq(isOpen ? null : i)}
                    className="w-full text-left p-4 sm:p-4.5 flex items-center justify-between gap-3 font-bold text-sm sm:text-base text-slate-900 dark:text-white"
                  >
                    <span>{faq.q}</span>
                    <ChevronRight
                      className={`h-5 w-5 text-teal-600 shrink-0 transition-transform duration-200 ${
                        isOpen ? "rotate-90" : ""
                      }`}
                    />
                  </button>

                  {isOpen && (
                    <div className="px-4 pb-4 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed border-t border-slate-200/60 dark:border-slate-700/60 pt-2.5">
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 9. BOTTOM CTA */}
      <section className="py-12 bg-gradient-to-br from-teal-700 via-sky-800 to-indigo-900 text-white relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 text-center">
          <h2 className="text-2xl sm:text-3xl md:text-4xl font-black font-heading max-w-2xl mx-auto leading-tight">
            ಇಂದೇ ಕನ್ನಡ ಮಾತು ಅಭ್ಯಾಸ ಆರಂಭಿಸಿ 🎙️
          </h2>

          <p className="mt-3 text-teal-100 text-sm max-w-xl mx-auto leading-relaxed">
            ನಿಮ್ಮ ಮೊಬೈಲ್ ಅಥವಾ ಕಂಪ್ಯೂಟರ್‌ನಲ್ಲಿ ದಿನನಿತ್ಯ ಸುಲಭವಾಗಿ ಅಭ್ಯಾಸ ಮಾಡಿ.
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Button
              size="lg"
              onClick={() => navigate("/login?role=patient")}
              className="bg-amber-400 hover:bg-amber-500 text-slate-950 font-black px-7 py-3 rounded-2xl shadow-xl text-sm sm:text-base flex items-center gap-2"
            >
              <span>ಖಾತೆ ತೆರೆಯಿರಿ / ಲಾಗಿನ್ ಆಗಿ 🚀</span>
            </Button>
          </div>
        </div>
      </section>

      {/* 10. CLEAN FOOTER */}
      <footer className="bg-slate-950 text-slate-300 text-xs sm:text-sm pt-12 pb-8 border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 pb-8 border-b border-slate-800">
            
            {/* Brand */}
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <img
                  src={aiishLogo}
                  alt="Logo"
                  className="h-10 w-10 object-contain bg-white rounded-xl p-1"
                />
                <div>
                  <h3 className="text-base font-black text-white font-heading">
                    ಸ್ವರವಾಣಿ
                  </h3>
                  <p className="text-[11px] text-teal-400">
                    ಕನ್ನಡ ಮಾತು ಅಭ್ಯಾಸ ವೇದಿಕೆ 🎙️
                  </p>
                </div>
              </div>

              <p className="text-xs text-slate-400 leading-relaxed">
                ಸ್ಪಷ್ಟ ಧ್ವನಿ ಮತ್ತು ಸುಲಲಿತ ಕನ್ನಡ ಮಾತಿಗೆ ಸುಲಭ ತರಬೇತಿ ವೇದಿಕೆ.
              </p>
            </div>

            {/* Modules */}
            <div>
              <h4 className="font-extrabold text-white text-sm mb-3 border-l-2 border-teal-500 pl-2">
                ಅಭ್ಯಾಸ ವಿಭಾಗಗಳು 🎯
              </h4>
              <ul className="space-y-2 text-xs text-slate-400">
                <li>• ಸ್ವರ ಮತ್ತು ವ್ಯಂಜನಗಳ ಅಭ್ಯಾಸ</li>
                <li>• ದಿನಬಳಕೆಯ ಪದಗಳು & ವಾಕ್ಯಗಳು</li>
                <li>• ಚಿತ್ರ ನೋಡಿ ಹೇಳುವ ಆಟ</li>
                <li>• ಮುಖ ಮತ್ತು ಬಾಯಿಯ ವ್ಯಾಯಾಮ</li>
                <li>• ಉಸಿರಾಟದ ತಾಲೀಮು</li>
              </ul>
            </div>

            {/* Features */}
            <div>
              <h4 className="font-extrabold text-white text-sm mb-3 border-l-2 border-teal-500 pl-2">
                ವೇದಿಕೆಯ ಸೌಲಭ್ಯಗಳು ⚙️
              </h4>
              <ul className="space-y-2 text-xs text-slate-400">
                <li>• ಧ್ವನಿ ರೆಕಾರ್ಡಿಂಗ್ & ಸ್ಕೋರಿಂಗ್</li>
                <li>• ಚಿಕಿತ್ಸಕರ ನೇರ ಮಾರ್ಗದರ್ಶನ</li>
                <li>• ದೈನಂದಿನ ಪ್ರಗತಿ ವರದಿ</li>
                <li>• ಸುರಕ್ಷಿತ ಸಂದೇಶ ವ್ಯವಸ್ಥೆ</li>
              </ul>
            </div>

            {/* Quick Links */}
            <div>
              <h4 className="font-extrabold text-white text-sm mb-3 border-l-2 border-teal-500 pl-2">
                ತ್ವರಿತ ಪ್ರವೇಶ 🔑
              </h4>
              <div className="space-y-2 text-xs text-slate-400">
                <p>
                  <button onClick={() => navigate("/login?role=patient")} className="hover:text-teal-400 font-bold">
                    👤 ರೋಗಿ ಲಾಗಿನ್
                  </button>
                </p>
                <p>
                  <button onClick={() => navigate("/login?role=therapist")} className="hover:text-amber-400 font-bold">
                    👨‍⚕️ ಚಿಕಿತ್ಸಕರ ಲಾಗಿನ್
                  </button>
                </p>
              </div>
            </div>
          </div>

          <div className="pt-6 text-center text-xs text-slate-500">
            © {new Date().getFullYear()} ಸ್ವರವಾಣಿ. ಸರ್ವ ಹಕ್ಕುಗಳನ್ನು ಕಾಯ್ದಿರಿಸಲಾಗಿದೆ.
          </div>
        </div>
      </footer>
    </div>
  );
}
