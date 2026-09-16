"use client";

import React, { useState, useEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Clock,
  Flag,
  X,
  Check,
  Volume2,
  VolumeX,
  Pause,
  Play,
  Bookmark,
  BookmarkCheck,
  Share2,
  Heart,
  Type,
  Layers,
} from "lucide-react";
import { STORIES } from "@/data/stories";
import type { Story } from "@/types/story";
import { DemoAdSlot } from "@/components/ads/DemoAdSlot";
import { FloatingStickyAd } from "@/components/ads/FloatingStickyAd";
import {
  getStoredComments,
  saveComment,
  saveReport,
  getStoryLikes,
  toggleStoryLike,
  isStoryBookmarked,
  toggleStoryBookmark,
} from "@/lib/store";
import { AdminComment } from "@/types/admin";

interface StoryReaderProps {
  story: Story;
}

export default function StoryReader({ story }: StoryReaderProps) {
  const router = useRouter();



  // Reading appearance preferences
  const [fontSize, setFontSize] = useState<"sm" | "md" | "lg">("md");
  const [fontFamily, setFontFamily] = useState<"serif" | "sans">("serif");

  // TTS Speech Synthesis State
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [isAudioPaused, setIsAudioPaused] = useState(false);
  const speechUtteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  // Likes & Bookmarks State
  const [likesCount, setLikesCount] = useState(story.likesCount || 0);
  const [isLiked, setIsLiked] = useState(false);
  const [isBookmarked, setIsBookmarked] = useState(false);

  // Cover image orientation — detected from real image dimensions
  const [coverOrientation, setCoverOrientation] = useState<"landscape" | "portrait">("landscape");

  // Detect cover orientation on mount
  useEffect(() => {
    if (!story.coverImage || typeof window === "undefined") return;
    // Skip detection for plain URLs with known dimensions (they'll just render)
    const img = new window.Image();
    img.onload = () => {
      if (img.naturalHeight > img.naturalWidth) {
        setCoverOrientation("portrait");
      } else {
        setCoverOrientation("landscape");
      }
    };
    img.src = story.coverImage;
  }, [story.coverImage]);

  // Comments state
  const [comments, setComments] = useState<AdminComment[]>([]);
  const [commentText, setCommentText] = useState("");
  const [guestName, setGuestName] = useState("Guest");
  const [isChangingName, setIsChangingName] = useState(false);
  const [nameInput, setNameInput] = useState("");

  // Report modal state
  const [isReportOpen, setIsReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState("Inappropriate content");
  const [reportSubmitted, setReportSubmitted] = useState(false);

  // Notification toast
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 2500);
  };

  // Find next story for seamless continuous reading
  const currentStoryIndex = STORIES.findIndex((s) => s.id === story.id);
  const nextStory =
    currentStoryIndex !== -1 && currentStoryIndex < STORIES.length - 1
      ? STORIES[currentStoryIndex + 1]
      : STORIES[0];

  // Load persisted user preferences and data on mount
  useEffect(() => {
    try {
      const savedName = localStorage.getItem("aussie_guest_name");
      if (savedName) {
        setGuestName(savedName);
        setNameInput(savedName);
      } else {
        setNameInput("Guest");
      }

      // Load comments for this story
      const storedComments = getStoredComments(story.slug);
      setComments(storedComments);

      // Load likes status
      const likes = getStoryLikes(story.id, story.likesCount || 0);
      setLikesCount(likes.count);
      setIsLiked(likes.userLiked);

      // Load bookmark status
      setIsBookmarked(isStoryBookmarked(story.slug));

      // Record live page view in database
      fetch("/api/analytics/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ storyId: story.id, slug: story.slug }),
      }).catch(() => {});
    } catch {
      // ignore
    }
  }, [story.id, story.slug, story.likesCount]);

  // Clean up speech synthesis on component unmount
  useEffect(() => {
    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  // Web Speech API Narrator Handler
  const handleToggleAudio = () => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      showToast("Speech synthesis is not supported on this browser.");
      return;
    }

    const synth = window.speechSynthesis;

    if (isPlayingAudio) {
      if (isAudioPaused) {
        synth.resume();
        setIsAudioPaused(false);
      } else {
        synth.pause();
        setIsAudioPaused(true);
      }
    } else {
      synth.cancel();

      // Collect text from story parts and strip any HTML tags for clean narration
      const rawText = story.parts
        .map((p) => (p.paragraphs || []).join(" "))
        .join(" ");
      const textToRead = rawText.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();

      const utterance = new SpeechSynthesisUtterance(
        `${story.title}. ${textToRead}`
      );
      utterance.rate = 0.95;
      utterance.pitch = 1.0;

      // Select natural English voice if available
      const voices = synth.getVoices();
      const enVoice =
        voices.find((v) => v.lang.includes("en-AU")) ||
        voices.find((v) => v.lang.includes("en-GB")) ||
        voices.find((v) => v.lang.includes("en-US"));
      if (enVoice) {
        utterance.voice = enVoice;
      }

      utterance.onend = () => {
        setIsPlayingAudio(false);
        setIsAudioPaused(false);
      };

      utterance.onerror = () => {
        setIsPlayingAudio(false);
        setIsAudioPaused(false);
      };

      speechUtteranceRef.current = utterance;
      synth.speak(utterance);
      setIsPlayingAudio(true);
      setIsAudioPaused(false);
      showToast("Audio narration started.");
    }
  };

  const handleStopAudio = () => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setIsPlayingAudio(false);
    setIsAudioPaused(false);
  };

  const handleLikeStory = () => {
    const res = toggleStoryLike(story.id, story.likesCount || 0);
    setLikesCount(res.count);
    setIsLiked(res.userLiked);
    if (res.userLiked) {
      showToast("Liked! Thank you for supporting Australian writers.");
    }
  };

  const handleToggleBookmark = () => {
    const bookmarked = toggleStoryBookmark(story.slug);
    setIsBookmarked(bookmarked);
    showToast(bookmarked ? "Story saved to your reading list!" : "Removed from reading list.");
  };

  const handleShare = async () => {
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({
          title: story.title,
          text: story.excerpt,
          url: window.location.href,
        });
      } catch {
        // User dismissed
      }
    } else if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href);
      showToast("Story link copied to clipboard!");
    }
  };

  const cycleFontSize = () => {
    if (fontSize === "sm") setFontSize("md");
    else if (fontSize === "md") setFontSize("lg");
    else setFontSize("sm");
  };



  const handleSaveName = () => {
    const trimmed = nameInput.trim() || "Guest";
    setGuestName(trimmed);
    setIsChangingName(false);
    try {
      localStorage.setItem("aussie_guest_name", trimmed);
    } catch {
      // ignore
    }
  };

  const handlePostComment = () => {
    if (!commentText.trim()) return;

    const commentData = {
      text: commentText.trim(),
      storySlug: story.slug,
      storyTitle: story.title,
      author: guestName,
      status: "Approved" as const,
    };

    const newComment = saveComment(commentData);
    setComments([newComment, ...comments]);
    setCommentText("");
    showToast("Comment posted!");

    fetch("/api/comments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(commentData),
    }).catch(() => {});
  };

  const handleSendReport = (e: React.FormEvent) => {
    e.preventDefault();

    const reportData = {
      storySlug: story.slug,
      storyTitle: story.title,
      reason: reportReason,
      reporterName: guestName,
      status: "Open" as const,
      priority: "Medium" as const,
    };

    saveReport(reportData);

    fetch("/api/reports", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(reportData),
    }).catch(() => {});

    setReportSubmitted(true);
    setTimeout(() => {
      setIsReportOpen(false);
      setReportSubmitted(false);
      showToast("Report submitted to editorial team.");
    }, 1500);
  };

  // All story parts displayed continuously
  const displayedParts = story.parts;

  // Font size styling
  const fontClass =
    fontSize === "sm"
      ? "text-[15px] leading-[1.75]"
      : fontSize === "lg"
      ? "text-[19px] leading-[1.85]"
      : "text-[17px] leading-[1.8]";

  const familyClass = fontFamily === "serif" ? "font-serif-reading" : "font-sans";

  return (
    <div className="w-full min-h-screen bg-[#fbf9f5]">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-5 left-5 z-50 bg-[#18181b]/95 backdrop-blur-md text-white text-xs px-4 py-2.5 rounded-haven-lg shadow-haven-lg animate-fadeIn flex items-center gap-2 border border-white/10">
          <Check className="w-3.5 h-3.5 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Top Bar with Feed Navigation & Integrated Reading Controls */}
      <header className="sticky top-0 z-30 bg-[#fbf9f5]/95 backdrop-blur-xs border-b border-[#ece7de]">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 h-13 flex items-center justify-between">
          {/* Left: Feed link */}
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm text-[#221f1d] hover:opacity-75 font-normal transition-opacity"
          >
            <ArrowLeft className="w-4 h-4 stroke-[2]" />
            <span>Feed</span>
          </Link>

          {/* Right: Functional Reading Controls */}
          <div className="flex items-center gap-2 sm:gap-2.5 text-xs text-[#78716c]">
            {/* Audio Narrator Button */}
            <div className="flex items-center">
              <button
                type="button"
                onClick={handleToggleAudio}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border text-xs font-semibold transition-all cursor-pointer ${
                  isPlayingAudio
                    ? "border-blue-500 text-blue-600 bg-blue-50"
                    : "border-[#dcd6cb] text-[#221f1d] hover:bg-neutral-100"
                }`}
                title={isPlayingAudio ? (isAudioPaused ? "Resume audio narration" : "Pause audio narration") : "Listen to audio narration"}
              >
                {isPlayingAudio ? (
                  isAudioPaused ? (
                    <Play className="w-3.5 h-3.5 text-blue-600" />
                  ) : (
                    <Volume2 className="w-3.5 h-3.5 animate-pulse text-blue-600" />
                  )
                ) : (
                  <VolumeX className="w-3.5 h-3.5" />
                )}
                <span className="hidden xs:inline">
                  {isPlayingAudio
                    ? isAudioPaused
                      ? "Paused"
                      : "Listening"
                    : story.audioLength || "6 min audio"}
                </span>
              </button>

              {isPlayingAudio && (
                <button
                  type="button"
                  onClick={handleStopAudio}
                  className="ml-1 p-1 text-neutral-400 hover:text-neutral-700 cursor-pointer"
                  title="Stop audio"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Font Size Toggle */}
            <button
              type="button"
              onClick={cycleFontSize}
              className="p-1.5 rounded-md hover:bg-black/5 text-[#221f1d] transition-colors flex items-center gap-0.5 cursor-pointer"
              title={`Reading font size: ${fontSize.toUpperCase()}. Click to cycle.`}
            >
              <Type className="w-3.5 h-3.5" />
              <span className="text-[10px] font-bold uppercase">{fontSize}</span>
            </button>

            {/* Font Family (Serif vs Sans) */}
            <button
              type="button"
              onClick={() => setFontFamily(fontFamily === "serif" ? "sans" : "serif")}
              className="px-2 py-1 rounded-md text-[11px] font-semibold border border-[#dcd6cb] text-[#221f1d] hover:bg-neutral-100 transition-colors cursor-pointer"
              title="Toggle Serif / Sans reading typeface"
            >
              {fontFamily === "serif" ? "Serif" : "Sans"}
            </button>

            {/* Bookmark */}
            <button
              type="button"
              onClick={handleToggleBookmark}
              className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                isBookmarked
                  ? "text-blue-600"
                  : "text-[#78716c] hover:bg-black/5 hover:text-[#221f1d]"
              }`}
              title={isBookmarked ? "Saved to reading list" : "Bookmark this story"}
            >
              {isBookmarked ? (
                <BookmarkCheck className="w-4 h-4 fill-current text-blue-600" />
              ) : (
                <Bookmark className="w-4 h-4" />
              )}
            </button>

            {/* Share */}
            <button
              type="button"
              onClick={handleShare}
              className="p-1.5 rounded-md hover:bg-black/5 text-[#78716c] hover:text-[#221f1d] transition-colors cursor-pointer"
              title="Share story"
            >
              <Share2 className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="max-w-3xl mx-auto px-4 sm:px-6 pt-6 sm:pt-8 pb-16">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="mb-4">
          <ol className="flex items-center gap-1.5 text-xs text-[#78716c]">
            <li>
              <Link href="/" className="hover:underline text-[#78716c]">
                Home
              </Link>
            </li>
            <li>/</li>
            {story.seriesTitle && story.seriesSlug && (
              <>
                <li>
                  <Link href={`/series/${story.seriesSlug}`} className="hover:underline text-blue-700">
                    {story.seriesTitle}
                  </Link>
                </li>
                <li>/</li>
              </>
            )}
            <li className="truncate max-w-[240px] sm:max-w-md uppercase font-normal text-[#78716c]">
              {story.title}
            </li>
          </ol>
        </nav>

        {/* Series Interactive Badge */}
        {story.seriesTitle && (
          <div className="mb-3">
            <Link
              href={`/series/${story.seriesSlug || "the-darling-downs-farm-saga"}`}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-800 text-xs font-bold shadow-2xs hover:bg-blue-100 transition-colors group"
            >
              <Layers className="w-3.5 h-3.5 text-blue-600 group-hover:scale-110 transition-transform" />
              <span>Series: {story.seriesTitle}</span>
              {story.chapterNumber && (
                <span className="bg-blue-600 text-white text-[10px] px-2 py-0.5 rounded-full font-bold">
                  Chapter {story.chapterNumber}
                </span>
              )}
              <span className="text-blue-500 font-normal">→</span>
            </Link>
          </div>
        )}

        {/* Title */}
        <h1 className="text-2xl sm:text-3xl md:text-[32px] font-black text-[#18181b] uppercase tracking-tight leading-[1.2] mb-3">
          {story.title}
        </h1>

        {/* Subtitle quote */}
        {story.subtitle && (
          <p className="text-base sm:text-lg text-[#52525b] italic font-normal leading-relaxed mb-5 font-serif">
            &ldquo;{story.subtitle}&rdquo;
          </p>
        )}

        {/* Divider */}
        <hr className="border-t border-[#e5e0d8] my-5" />

        {/* Meta Row: Date + Likes */}
        <div className="flex items-center justify-between text-xs text-[#71717a] mb-6">
          <div className="flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 shrink-0" />
            <span>Posted {story.publishedDate}</span>
          </div>

          {/* Interactive Likes button in meta row */}
          <button
            type="button"
            onClick={handleLikeStory}
            className={`flex items-center gap-1.5 px-3 py-1 rounded-full border transition-colors cursor-pointer ${
              isLiked
                ? "border-pink-300 bg-pink-50 text-pink-700 font-bold"
                : "border-[#dcd6cb] bg-white text-[#52525b] hover:border-neutral-400"
            }`}
          >
            <Heart
              className={`w-3.5 h-3.5 ${
                isLiked ? "fill-current text-pink-600 animate-pulse" : "text-neutral-500"
              }`}
            />
            <span>{likesCount.toLocaleString()} Likes</span>
          </button>
        </div>

        {/* Top In-Article Banner Ad Demo */}
        <DemoAdSlot
          format="in-article-banner"
          slotId="top-in-article"
          className="mb-6"
        />

        {/* Featured Cover Image — aspect ratio adapts to portrait or landscape */}
        <div
          className={`relative w-full rounded-2xl overflow-hidden mb-8 bg-[#eee8df] ${
            coverOrientation === "portrait" ? "aspect-[4/5] max-w-sm mx-auto" : "aspect-video"
          }`}
        >
          <Image
            src={story.coverImage}
            alt={story.coverImageAlt}
            fill
            priority
            sizes={coverOrientation === "portrait" ? "(max-width: 768px) 80vw, 384px" : "(max-width: 768px) 100vw, 768px"}
            className="object-cover"
          />
        </div>

        {/* Story Body Paragraphs */}
        <article
          className={`space-y-6 text-[#221f1d] ${familyClass} ${fontClass}`}
        >
          {displayedParts.map((part, partIdx) => (
            <div key={part.partNumber || partIdx} className="space-y-6">
              {/* If continuing past part 1, show ad slot & clean part header */}
              {partIdx > 0 && (
                <div className="pt-4 pb-2">
                  <DemoAdSlot
                    format="shopping-feed"
                    slotId={`between-parts-${part.partNumber}`}
                  />
                  <div className="pt-4 pb-1 text-xs font-bold uppercase tracking-wider text-neutral-400">
                    Part {part.partNumber}
                  </div>
                </div>
              )}

              {part.paragraphs.map((paragraph, pIdx) => {
                const isHtml = typeof paragraph === "string" && paragraph.trim().startsWith("<");
                return (
                  <React.Fragment key={pIdx}>
                    {isHtml ? (
                      <div
                        className="story-html-content leading-relaxed"
                        dangerouslySetInnerHTML={{ __html: paragraph }}
                      />
                    ) : (
                      <p>{paragraph}</p>
                    )}
                    {/* Shopping carousel ad inserted after paragraph 1 */}
                    {pIdx === 0 && (
                      <DemoAdSlot
                        format="shopping-feed"
                        slotId={`part-${part.partNumber}-p1-shopping`}
                      />
                    )}
                    {/* In-article display banner inserted after paragraph 3 */}
                    {pIdx === 2 && (
                      <DemoAdSlot
                        format="in-article-banner"
                        slotId={`part-${part.partNumber}-p3-banner`}
                      />
                    )}
                  </React.Fragment>
                );
              })}
            </div>
          ))}
        </article>



        {/* Next / Previous Chapter Navigation Bar & Series Finale */}
        {(story.nextChapter || story.prevChapter || story.seriesTitle) && (
          <div className="my-8 space-y-4">
            {story.nextChapter ? (
              <div className="p-5 bg-gradient-to-r from-blue-900 via-indigo-950 to-blue-900 rounded-2xl text-white shadow-xl flex flex-col sm:flex-row items-center justify-between gap-4 border border-blue-800 animate-fadeIn">
                <div className="space-y-1 text-center sm:text-left">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-blue-300 bg-blue-800/60 px-2.5 py-0.5 rounded-full inline-block">
                    Next in Series • Chapter {story.nextChapter.chapterNumber || 2}
                  </span>
                  <h4 className="text-sm sm:text-base font-extrabold text-white leading-snug">
                    {story.nextChapter.title}
                  </h4>
                </div>
                <Link
                  href={`/story/${story.nextChapter.slug}`}
                  className="shrink-0 bg-blue-500 hover:bg-blue-400 text-white font-black text-xs px-6 py-3 rounded-full shadow-lg transition-all active:scale-95 flex items-center gap-2 uppercase tracking-wider"
                >
                  <span>READ NEXT CHAPTER</span>
                  <span>→</span>
                </Link>
              </div>
            ) : story.seriesTitle ? (
              <div className="p-5 bg-gradient-to-r from-emerald-900 via-slate-900 to-emerald-950 rounded-2xl text-white shadow-xl flex flex-col sm:flex-row items-center justify-between gap-4 border border-emerald-700/60 animate-fadeIn">
                <div className="space-y-1 text-center sm:text-left">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-emerald-300 bg-emerald-800/60 px-2.5 py-0.5 rounded-full inline-block">
                    Series Concluded • Latest Chapter
                  </span>
                  <h4 className="text-sm sm:text-base font-extrabold text-white leading-snug">
                    You have finished the latest chapter of &ldquo;{story.seriesTitle}&rdquo;!
                  </h4>
                  <p className="text-xs text-neutral-300">
                    Explore more serialized sagas or return to the series overview.
                  </p>
                </div>
                <div className="flex items-center gap-2.5 shrink-0">
                  {story.seriesSlug && (
                    <Link
                      href={`/series/${story.seriesSlug}`}
                      className="bg-white/10 hover:bg-white/20 text-white text-xs font-bold px-4 py-2.5 rounded-full transition-colors border border-white/20"
                    >
                      Series Index
                    </Link>
                  )}
                  <Link
                    href="/series"
                    className="bg-emerald-500 hover:bg-emerald-400 text-white font-black text-xs px-5 py-2.5 rounded-full shadow-lg transition-all active:scale-95 flex items-center gap-1.5 uppercase tracking-wider"
                  >
                    <span>More Series</span>
                    <span>→</span>
                  </Link>
                </div>
              </div>
            ) : null}

            {story.prevChapter && (
              <div className="flex justify-start">
                <Link
                  href={`/story/${story.prevChapter.slug}`}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-neutral-600 hover:text-blue-600 bg-white border border-neutral-300 rounded-lg px-4 py-2 shadow-2xs hover:shadow-xs transition-all"
                >
                  <span>← Previous Chapter: {story.prevChapter.title}</span>
                </Link>
              </div>
            )}
          </div>
        )}

        {/* Divider matching screenshot */}
        <hr className="border-t border-[#e2ddd5] my-8" />

        {/* Pre-Comments Shopping Ad Slot */}
        <DemoAdSlot
          format="shopping-feed"
          slotId="pre-comments-shopping"
          className="mb-8"
        />

        {/* Report Button on the right matching screenshot */}
        <div className="flex justify-end mb-3">
          <button
            type="button"
            onClick={() => setIsReportOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs text-neutral-500 bg-white border border-[#dcd6cb] hover:border-neutral-400 hover:text-neutral-700 rounded-md transition-colors shadow-2xs cursor-pointer"
            title="Report this story"
          >
            <Flag className="w-3.5 h-3.5 stroke-[1.75]" />
            <span>Report</span>
          </button>
        </div>

        {/* COMMENTS Card matching screenshot */}
        <div className="bg-white rounded-xl border border-[#e2ddd5] p-5 sm:p-6 shadow-2xs">
          {/* Header */}
          <h3 className="font-black text-base sm:text-lg text-[#0f172a] uppercase tracking-tight">
            COMMENTS ({comments.length})
          </h3>

          {/* Comments list */}
          {comments.length === 0 ? (
            <p className="text-sm text-neutral-500 my-4 font-normal">
              No comments yet. Be the first to share your thoughts!
            </p>
          ) : (
            <div className="my-4 space-y-3">
              {comments.map((c) => (
                <div
                  key={c.id}
                  className="p-3 bg-[#faf8f5] rounded-lg border border-[#eee7dc] text-xs text-[#221f1d]"
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-bold text-[#0f172a]">{c.author}</span>
                    <span className="text-[11px] text-neutral-400">{c.date}</span>
                  </div>
                  <p className="text-neutral-700 leading-relaxed">{c.text}</p>
                </div>
              ))}
            </div>
          )}

          <hr className="border-t border-neutral-100 my-4" />

          {/* Identity row: Posting as Guest Change name */}
          <div className="text-xs text-neutral-600 mb-2 flex items-center flex-wrap gap-1">
            <span>Posting as </span>
            <strong className="text-neutral-900 font-bold">{guestName}</strong>
            <button
              type="button"
              onClick={() => setIsChangingName(!isChangingName)}
              className="text-blue-600 hover:underline cursor-pointer ml-1 font-medium"
            >
              Change name
            </button>
          </div>

          {/* Inline Change Name Box */}
          {isChangingName && (
            <div className="flex items-center gap-2 mb-3">
              <input
                type="text"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                placeholder="Enter your name"
                className="px-2.5 py-1 text-xs border border-neutral-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
              <button
                type="button"
                onClick={handleSaveName}
                className="px-3 py-1 bg-[#221f1d] text-white text-xs font-semibold rounded-md hover:opacity-90 cursor-pointer"
              >
                Save
              </button>
            </div>
          )}

          {/* Textarea */}
          <textarea
            rows={4}
            value={commentText}
            onChange={(e) => setCommentText(e.target.value)}
            placeholder="Write a comment..."
            className="w-full p-3 text-sm bg-white border border-neutral-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-y text-[#221f1d] placeholder:text-neutral-400 font-sans"
          />

          {/* Post comment button */}
          <div className="mt-3">
            <button
              type="button"
              onClick={handlePostComment}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-md transition-colors shadow-2xs cursor-pointer"
            >
              Post comment
            </button>
          </div>
        </div>

        {/* Sponsored Native Recommendations Grid below Comments */}
        <DemoAdSlot
          format="native-recommendations"
          slotId="post-comments-native"
          className="mt-8"
        />
      </main>

      {/* Floating Sticky Video/Display Demo Ad */}
      <FloatingStickyAd />

      {/* Report Modal */}
      {isReportOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-2xs p-4">
          <div className="bg-white rounded-xl max-w-sm w-full p-5 shadow-xl border border-neutral-200 relative">
            <button
              onClick={() => setIsReportOpen(false)}
              className="absolute top-3.5 right-3.5 text-neutral-400 hover:text-neutral-700 p-1"
            >
              <X className="w-4 h-4" />
            </button>

            {reportSubmitted ? (
              <div className="py-6 text-center">
                <div className="w-10 h-10 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto mb-2.5">
                  <Check className="w-5 h-5" />
                </div>
                <h4 className="font-bold text-sm text-neutral-900">
                  Report Received
                </h4>
                <p className="text-xs text-neutral-500 mt-1">
                  Thank you for helping keep our reading community safe.
                </p>
              </div>
            ) : (
              <form onSubmit={handleSendReport}>
                <h4 className="font-bold text-sm text-neutral-900 mb-3 flex items-center gap-1.5">
                  <Flag className="w-4 h-4 text-red-500" />
                  <span>Report Story</span>
                </h4>
                <p className="text-xs text-neutral-500 mb-3">
                  Please select why you are reporting this story:
                </p>

                <div className="space-y-2 mb-4 text-xs">
                  {[
                    "Inappropriate content",
                    "Copyright infringement",
                    "Misinformation or harmful content",
                    "Spam or broken text",
                  ].map((reason) => (
                    <label
                      key={reason}
                      className="flex items-center gap-2 p-2 rounded-lg border border-neutral-200 hover:bg-neutral-50 cursor-pointer"
                    >
                      <input
                        type="radio"
                        name="reportReason"
                        value={reason}
                        checked={reportReason === reason}
                        onChange={(e) => setReportReason(e.target.value)}
                        className="text-blue-600 focus:ring-blue-500"
                      />
                      <span>{reason}</span>
                    </label>
                  ))}
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setIsReportOpen(false)}
                    className="flex-1 py-2 text-xs font-semibold text-neutral-600 bg-neutral-100 hover:bg-neutral-200 rounded-md transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-2 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-md transition-colors cursor-pointer shadow-2xs"
                  >
                    Submit Report
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
