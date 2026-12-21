"use client";

import React, { useState, useEffect, useRef } from "react";
import { Play, Pause, RotateCcw, RotateCw, Volume2, VolumeX, Sparkles } from "lucide-react";

function formatClock(sec) {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${String(rem).padStart(2, "0")}`;
}

export default function DailyAudioBriefing({ articles = [], lang = "hi" }) {
  const topHeadlines = (articles || []).slice(0, 6);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);

  const isPlayingRef = useRef(false);
  const mutedRef = useRef(false);
  const timerRef = useRef(null);

  const estimatedTotalSec = Math.max(30, topHeadlines.length * 14);

  useEffect(() => {
    mutedRef.current = isMuted;
  }, [isMuted]);

  const stopSpeech = () => {
    isPlayingRef.current = false;
    setIsPlaying(false);
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      try {
        window.speechSynthesis.cancel();
      } catch { }
    }
  };

  useEffect(() => {
    return () => stopSpeech();
  }, []);

  // Stop if language changes so user gets fresh language voice on next play
  useEffect(() => {
    stopSpeech();
    setCurrentIdx(0);
    setElapsedSec(0);
  }, [lang]);

  const speakAtIndex = (idx) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    if (idx >= topHeadlines.length) {
      stopSpeech();
      setCurrentIdx(0);
      setElapsedSec(0);
      return;
    }

    const art = topHeadlines[idx];
    const intro =
      idx === 0
        ? lang === "hi"
          ? "स्वर मीडिया के दैनिक समाचार बुलेटिन में आपका स्वागत है। पहली बड़ी खबर: "
          : "Welcome to The Swar Media Daily Audio Briefing. Top story: "
        : lang === "hi"
          ? `अगली खबर: `
          : `Next story: `;

    const summaryText = art.excerpt && art.excerpt !== art.title ? `. ${art.excerpt}` : "";
    const text = `${intro}${art.title}${summaryText}`;

    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      const voices = window.speechSynthesis.getVoices() || [];
      if (lang === "hi") {
        utterance.lang = "hi-IN";
        const hiVoice = voices.find((v) => /hi[-_]?IN/i.test(v.lang));
        if (hiVoice) utterance.voice = hiVoice;
      } else {
        utterance.lang = "en-IN";
        const enVoice = voices.find((v) => /en[-_]?(IN|US|GB)/i.test(v.lang));
        if (enVoice) utterance.voice = enVoice;
      }
      utterance.rate = 0.98;
      utterance.volume = mutedRef.current ? 0 : 1;

      utterance.onend = () => {
        if (!isPlayingRef.current) return;
        const next = idx + 1;
        if (next < topHeadlines.length) {
          setCurrentIdx(next);
          speakAtIndex(next);
        } else {
          stopSpeech();
          setCurrentIdx(0);
          setElapsedSec(0);
        }
      };

      utterance.onerror = () => {
        if (isPlayingRef.current) stopSpeech();
      };

      window.speechSynthesis.speak(utterance);
    } catch {
      stopSpeech();
    }
  };

  const handleTogglePlay = () => {
    if (topHeadlines.length === 0) return;

    if (isPlaying) {
      stopSpeech();
      return;
    }

    isPlayingRef.current = true;
    setIsPlaying(true);
    speakAtIndex(currentIdx);

    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      setElapsedSec((prev) => Math.min(estimatedTotalSec, prev + 1));
    }, 1000);
  };

  const handlePrev = () => {
    const prevIdx = Math.max(0, currentIdx - 1);
    setCurrentIdx(prevIdx);
    setElapsedSec(Math.round((prevIdx / Math.max(1, topHeadlines.length)) * estimatedTotalSec));
    if (isPlayingRef.current) {
      speakAtIndex(prevIdx);
    }
  };

  const handleNext = () => {
    const nextIdx = (currentIdx + 1) % Math.max(1, topHeadlines.length);
    setCurrentIdx(nextIdx);
    setElapsedSec(Math.round((nextIdx / Math.max(1, topHeadlines.length)) * estimatedTotalSec));
    if (isPlayingRef.current) {
      speakAtIndex(nextIdx);
    }
  };

  const handleToggleMute = () => {
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    mutedRef.current = nextMuted;
    if (isPlayingRef.current) {
      speakAtIndex(currentIdx);
    }
  };

  if (topHeadlines.length === 0) return null;

  const progressPct = Math.min(
    100,
    Math.max(
      0,
      isPlaying
        ? Math.round((elapsedSec / estimatedTotalSec) * 100)
        : Math.round((currentIdx / topHeadlines.length) * 100)
    )
  );

  return (
    <div className="my-4 p-4 sm:p-5 rounded-2xl bg-rose-50/90 dark:bg-slate-900 border border-rose-200/80 dark:border-rose-900/50 shadow-xs space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white tracking-tight">
            {lang === "hi"
              ? "दैनिक समाचार ऑडियो बुलेटिन - आज की बड़ी खबरें"
              : "Top News Audio Briefing - Daily Edition"}
          </h3>
          {isPlaying && topHeadlines[currentIdx] && (
            <p className="text-[11px] font-semibold text-rose-700 dark:text-rose-300 truncate mt-0.5">
              {lang === "hi" ? `खबर ${currentIdx + 1}/${topHeadlines.length}: ` : `Story ${currentIdx + 1}/${topHeadlines.length}: `}
              {topHeadlines[currentIdx].title}
            </p>
          )}
        </div>
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-100 dark:bg-rose-950/70 text-rose-700 dark:text-rose-300 text-[10px] font-black uppercase tracking-wider shrink-0">
          <Sparkles className="w-3 h-3" />
          <span>AI Audio</span>
        </span>
      </div>

      {/* Player Controls Row */}
      <div className="flex items-center gap-2.5 sm:gap-3">
        <button
          type="button"
          onClick={handlePrev}
          aria-label="Previous story"
          title={lang === "hi" ? "पिछली खबर" : "Previous story"}
          className="p-1.5 text-slate-700 dark:text-slate-300 hover:text-rose-600 transition-colors cursor-pointer shrink-0"
        >
          <RotateCcw className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
        </button>

        <button
          type="button"
          onClick={handleTogglePlay}
          aria-label={isPlaying ? "Pause audio briefing" : "Play audio briefing"}
          className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-[#c81e46] hover:bg-[#a61638] text-white flex items-center justify-center shadow-md transition-transform active:scale-95 cursor-pointer shrink-0"
        >
          {isPlaying ? (
            <Pause className="w-4 h-4 sm:w-5 sm:h-5 fill-current" />
          ) : (
            <Play className="w-4 h-4 sm:w-5 sm:h-5 fill-current ml-0.5" />
          )}
        </button>

        <button
          type="button"
          onClick={handleNext}
          aria-label="Next story"
          title={lang === "hi" ? "अगली खबर" : "Next story"}
          className="p-1.5 text-slate-700 dark:text-slate-300 hover:text-rose-600 transition-colors cursor-pointer shrink-0"
        >
          <RotateCw className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
        </button>

        <button
          type="button"
          onClick={handleToggleMute}
          aria-label={isMuted ? "Unmute" : "Mute"}
          className="p-1.5 text-slate-700 dark:text-slate-300 hover:text-rose-600 transition-colors cursor-pointer shrink-0"
        >
          {isMuted ? (
            <VolumeX className="w-4 h-4 sm:w-4.5 sm:h-4.5 text-rose-600" />
          ) : (
            <Volume2 className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
          )}
        </button>

        <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 tabular-nums shrink-0">
          {formatClock(elapsedSec)}
        </span>

        {/* Progress Track */}
        <div
          onClick={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
            const targetIdx = Math.min(
              topHeadlines.length - 1,
              Math.floor(ratio * topHeadlines.length)
            );
            setCurrentIdx(targetIdx);
            setElapsedSec(Math.round(ratio * estimatedTotalSec));
            if (isPlayingRef.current) speakAtIndex(targetIdx);
          }}
          className="flex-1 h-1.5 sm:h-2 rounded-full bg-rose-200 dark:bg-slate-700 overflow-hidden cursor-pointer relative"
        >
          <div
            className="h-full bg-[#c81e46] rounded-full transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 tabular-nums shrink-0">
          {formatClock(estimatedTotalSec)}
        </span>
      </div>
    </div>
  );
}
