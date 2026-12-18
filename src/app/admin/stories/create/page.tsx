"use client";

import React, { useState, useRef, useEffect, Suspense } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { RichTextEditor } from "@/components/admin/RichTextEditor";
import { Button } from "@/components/ui/Button";
import { getStoryById, saveStory, getStoredStories, getStoredCategories } from "@/lib/store";
import { Story } from "@/types/story";
import { AdminCategory } from "@/types/admin";
import { compressImage, uploadCompressedImage } from "@/lib/imageCompressor";
import {
  ArrowLeft,
  Save,
  Upload,
  Search,
  ChevronDown,
  CheckCircle2,
  X,
  Copy,
  Check,
  ExternalLink,
  Link2,
} from "lucide-react";
import { showToast } from "@/components/ui/Toast";
import { stripHtml } from "@/lib/textUtils";

function extractParagraphs(html: string): string[] {
  if (!html || !html.trim()) return [""];
  if (typeof document === "undefined") {
    return [html];
  }
  // Extract paragraphs or block elements while preserving HTML formatting (bold, italic, links, colors)
  const div = document.createElement("div");
  div.innerHTML = html;

  // Find all top-level blocks or paragraphs
  const blocks = div.querySelectorAll("p, blockquote, h2, h3, h4, h5, ul, ol, div");
  if (blocks.length > 0) {
    const list: string[] = [];
    blocks.forEach((el) => {
      // Check if this element is a direct child of div to avoid nested duplications
      if (el.parentElement === div) {
        const content = el.outerHTML.trim();
        if (el.textContent?.trim()) {
          list.push(content);
        }
      }
    });
    if (list.length > 0) return list;
  }

  // If no structured blocks, split by newline or keep full HTML
  const rawClean = html.trim();
  return rawClean ? [rawClean] : [""];
}

function StoryFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const storyId = searchParams.get("id");
  const isEditing = Boolean(storyId);

  const [existingStory, setExistingStory] = useState<Story | null>(null);
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [availableStories, setAvailableStories] = useState<Story[]>([]);

  // Core fields
  const [featuredImageUrl, setFeaturedImageUrl] = useState("");
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("drama");
  const [isFeatured, setIsFeatured] = useState(false);
  const [tags, setTags] = useState("");
  const [prevChapter, setPrevChapter] = useState("");
  const [nextChapter, setNextChapter] = useState("");
  const [contentHtml, setContentHtml] = useState("");

  const [saved, setSaved] = useState(false);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [wordCount, setWordCount] = useState(0);
  const [imageOrientation, setImageOrientation] = useState<"landscape" | "portrait">("landscape");
  const [compressedSizeKB, setCompressedSizeKB] = useState<number | null>(null);
  const [savedStoryModal, setSavedStoryModal] = useState<Story | null>(null);
  const [linkCopied, setLinkCopied] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const getPublicUrl = (sSlug: string) => {
    if (typeof window !== "undefined") {
      return `${window.location.origin}/story/${sSlug}`;
    }
    return `/story/${sSlug}`;
  };

  const POPULAR_TAGS = [
    "Drama",
    "Outback",
    "Family",
    "Emotional",
    "Mystery",
    "Heartwarming",
    "Rural Life",
    "Inspiring",
    "Australian",
  ];

  const handleAddTag = (tagToAdd: string) => {
    const currentTags = tags
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);
    if (!currentTags.includes(tagToAdd)) {
      const updated = [...currentTags, tagToAdd].join(", ");
      setTags(updated);
    }
  };

  const handleAutoGenerateTags = () => {
    const catObj = categories.find((c) => c.slug === selectedCategory);
    const autoList: string[] = [];
    if (catObj?.name) autoList.push(catObj.name);
    if (title.trim()) {
      const words = title
        .replace(/[^a-zA-Z0-9\s]/g, "")
        .split(/\s+/)
        .filter((w) => w.length > 3)
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase());
      words.slice(0, 3).forEach((w) => {
        if (!autoList.includes(w)) autoList.push(w);
      });
    }
    if (!autoList.includes("Australian")) autoList.push("Australian");
    setTags(autoList.join(", "));
  };

  // Load categories and available stories dynamically
  useEffect(() => {
    const storedStories = getStoredStories();
    setAvailableStories(storedStories);
    fetch("/api/stories?limit=100")
      .then((res) => res.json())
      .then((data) => {
        if (data?.success && Array.isArray(data.stories) && data.stories.length > 0) {
          setAvailableStories((prev) => {
            const dbIds = new Set(data.stories.map((s: Story) => s.id));
            const uniqueLocal = prev.filter((s) => !dbIds.has(s.id));
            return [...data.stories, ...uniqueLocal];
          });
        }
      })
      .catch(() => { });

    const stored = getStoredCategories();
    if (stored && stored.length > 0) {
      setCategories(stored);
      const valid = stored.filter((c) => c.slug !== "all");
      if (valid.length > 0 && !storyId) {
        setSelectedCategory(valid[0].slug);
      }
    }
    fetch("/api/categories")
      .then((res) => res.json())
      .then((data) => {
        if (data?.success && Array.isArray(data.categories) && data.categories.length > 0) {
          setCategories(data.categories);
          const valid = data.categories.filter((c: AdminCategory) => c.slug !== "all");
          if (valid.length > 0 && !storyId) {
            setSelectedCategory((curr) =>
              valid.some((c: AdminCategory) => c.slug === curr) ? curr : valid[0].slug
            );
          }
        }
      })
      .catch(() => { });
  }, [storyId]);

  // Load existing story data if editing
  useEffect(() => {
    if (storyId) {
      const applyStory = (found: Story) => {
        setExistingStory(found);
        setTitle(found.title);
        setSlug(found.slug);
        setSelectedCategory(found.categorySlug);
        setIsFeatured(Boolean(found.featured));
        setTags(found.tags ? found.tags.join(", ") : "");
        setFeaturedImageUrl(found.coverImage);
        if (found.prevChapter?.slug) setPrevChapter(found.prevChapter.slug);
        if (found.nextChapter?.slug) setNextChapter(found.nextChapter.slug);

        // Auto-detect orientation of existing cover image
        if (found.coverImage && typeof window !== "undefined") {
          const imgEl = new window.Image();
          imgEl.onload = () => {
            setImageOrientation(imgEl.naturalHeight > imgEl.naturalWidth ? "portrait" : "landscape");
          };
          imgEl.src = found.coverImage;
        }

        // Convert parts to HTML
        const html = found.parts
          ? found.parts
            .map((p) => (p.paragraphs || []).map((para) => `<p>${para}</p>`).join(""))
            .join("")
          : "";
        setContentHtml(html);
        const allText = found.parts
          ? found.parts.flatMap((p) => p.paragraphs || []).join(" ")
          : "";
        const words = allText.trim().split(/\s+/).filter(Boolean).length;
        setWordCount(words);
      };

      const found = getStoryById(storyId);
      if (found) {
        applyStory(found);
      } else {
        // Fallback to database API if not found in local store
        fetch(`/api/stories/${storyId}`)
          .then((res) => res.json())
          .then((data) => {
            if (data?.success && data.story) {
              applyStory(data.story);
            }
          })
          .catch((err) => console.error("Error fetching story for edit:", err));
      }
    }
  }, [storyId]);

  // Auto-generate slug when title changes
  const handleTitleChange = (val: string) => {
    setTitle(val);
    if (!isEditing && (!slug || slug === title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, ""))) {
      setSlug(val.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, ""));
    }
  };

  // Image Upload handler with auto-compression & safe loading state
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingImage(true);
    try {
      // Auto-detect orientation from image dimensions
      const detectOrientation = (): Promise<"landscape" | "portrait"> =>
        new Promise((res) => {
          const url = URL.createObjectURL(file);
          const img = new window.Image();
          img.onload = () => {
            res(img.naturalHeight > img.naturalWidth ? "portrait" : "landscape");
            URL.revokeObjectURL(url);
          };
          img.onerror = () => {
            URL.revokeObjectURL(url);
            res("landscape");
          };
          img.src = url;
        });
      const detectedOrientation = await detectOrientation();
      setImageOrientation(detectedOrientation);

      const compressed = await compressImage(file);
      if (!compressed || !compressed.startsWith("data:image")) {
        showToast({
          type: "error",
          title: "Image Processing Failed",
          message: "Could not read this image file. Please try a standard JPG, PNG, or WebP image.",
        });
        return;
      }

      // Calculate compressed size
      const base64 = compressed.substring(compressed.indexOf(",") + 1);
      const bytes = Math.round((base64.length * 3) / 4);
      setCompressedSizeKB(Math.round(bytes / 1024));

      // Upload compressed image to server disk (/uploads/...) when available
      const uploadedUrl = await uploadCompressedImage(compressed, "story");
      setFeaturedImageUrl(uploadedUrl);
    } catch (err) {
      console.error("Image compression error:", err);
      showToast({
        type: "error",
        title: "Image Upload Error",
        message: "Failed to upload cover image. Please try again.",
      });
    } finally {
      setIsUploadingImage(false);
      e.target.value = "";
    }
  };

  const handleContentChange = (content: string) => {
    setContentHtml(content);
    if (typeof document !== "undefined") {
      const div = document.createElement("div");
      div.innerHTML = content;
      const text = div.innerText || div.textContent || "";
      const words = text.trim().split(/\s+/).filter(Boolean).length;
      setWordCount(words);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isUploadingImage) {
      showToast({
        type: "warning",
        title: "Image Still Uploading",
        message: "Please wait a moment for the cover image to finish uploading.",
      });
      return;
    }

    if (!featuredImageUrl.trim()) {
      showToast({
        type: "warning",
        title: "Cover Image Required",
        message: "Please upload or paste a cover image before saving this story.",
      });
      return;
    }

    if (!title.trim()) {
      showToast({
        type: "warning",
        title: "Validation Error",
        message: "Please enter a story title before saving.",
      });
      return;
    }

    // Ensure cover image is lightweight and stored as a file URL when supported
    let finalCoverImage = featuredImageUrl.trim();
    if (finalCoverImage.startsWith("data:image")) {
      const compressed = await compressImage(finalCoverImage);
      finalCoverImage = await uploadCompressedImage(compressed, "story");
    }

    if (!finalCoverImage || !finalCoverImage.trim()) {
      showToast({
        type: "error",
        title: "Cover Image Required",
        message: "Cover image could not be processed. Please upload or paste a valid image.",
      });
      return;
    }

    const paragraphs = extractParagraphs(contentHtml);
    const categoryObj = categories.find((c) => c.slug === selectedCategory);

    const parsedTags = tags
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);
    const finalTags =
      parsedTags.length > 0
        ? parsedTags
        : [categoryObj?.name || (categories.find((c) => c.slug !== "all")?.name || "Drama")];

    const firstParaClean = stripHtml(paragraphs[0] || "");
    const excerptText =
      firstParaClean.slice(0, 160) + (firstParaClean.length > 160 ? "..." : "") ||
      "Captivating Australian story.";

    const storyToSave: Story = {
      id: existingStory?.id || storyId || `story-${Date.now()}`,
      slug: slug.trim() || title.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      title: title.trim(),
      subtitle: existingStory?.subtitle || "",
      category: categoryObj?.name || (categories.find((c) => c.slug !== "all")?.name || "Drama"),
      categorySlug: selectedCategory,
      coverImage: finalCoverImage,
      coverImageAlt: title,
      publishedDate:
        existingStory?.publishedDate ||
        new Date().toLocaleDateString("en-AU", {
          month: "long",
          day: "numeric",
          year: "numeric",
        }),
      publishedIso: existingStory?.publishedIso || new Date().toISOString(),
      excerpt: excerptText,
      parts: [
        {
          partNumber: 1,
          partTitle: "Part 1",
          paragraphs: paragraphs.length > 0 ? paragraphs : ["Story content..."],
        },
      ],
      tags: finalTags,
      viewsCount: existingStory?.viewsCount || 0,
      likesCount: existingStory?.likesCount || 0,
      sharesCount: existingStory?.sharesCount || 0,
      featured: isFeatured,
      author: existingStory?.author || {
        name: "Editorial Staff",
        avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120",
        role: "Senior Fiction Editor",
      },
      seriesId: existingStory?.seriesId,
      seriesTitle: existingStory?.seriesTitle,
      seriesSlug: existingStory?.seriesSlug,
      chapterNumber: existingStory?.chapterNumber,
      prevChapter: prevChapter
        ? { id: "prev", slug: prevChapter, title: "Previous Chapter" }
        : undefined,
      nextChapter: nextChapter
        ? { id: "next", slug: nextChapter, title: "Next Chapter" }
        : undefined,
    };

    saveStory(storyToSave);
    setSaved(true);

    try {
      if (isEditing && (existingStory?.id || storyId)) {
        const targetId = existingStory?.id || storyId;
        await fetch(`/api/stories/${targetId}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(storyToSave),
        });
      } else {
        await fetch("/api/stories", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(storyToSave),
        });
      }
    } catch (err) {
      console.warn("Saved to local store, API sync:", err);
    }

    showToast({
      type: "success",
      title: isEditing ? "Story Updated" : "Story Saved",
      message: `"${storyToSave.title}" has been saved successfully.`,
    });

    setSavedStoryModal(storyToSave);
  };

  return (
    <AdminLayout
      title={isEditing ? `Edit Story: ${title || "Loading..."}` : "Add New Story"}
      subtitle={
        isEditing
          ? "Update the post content, featured image, taxonomy, and chapter sequence."
          : "Complete the post content, featured image, taxonomy, and chapter sequence."
      }
    >
      <form onSubmit={handleSubmit} className="space-y-6 max-w-6xl pb-16">
        {/* Top Action Bar */}
        <div className="flex items-center justify-between">
          <Link
            href="/admin/stories"
            className="flex items-center gap-1.5 text-xs font-semibold text-haven-text-muted hover:text-haven-primary transition-haven"
          >
            <ArrowLeft size={16} />
            <span>Back to Stories</span>
          </Link>
          <div className="flex items-center gap-3">
            <Link href="/admin/stories">
              <Button variant="outline" size="sm">
                Cancel
              </Button>
            </Link>
            <Button type="submit" size="sm" className="shadow-haven-sm">
              <Save size={15} />
              <span>{saved ? "Saving..." : isEditing ? "Save & Update Story" : "Save & Publish Story"}</span>
            </Button>
          </div>
        </div>

        {saved && (
          <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-lg flex items-center gap-2 text-emerald-800 text-xs font-semibold animate-fadeIn">
            <CheckCircle2 size={16} />
            <span>{isEditing ? "Story updated successfully!" : "Story published successfully!"} Redirecting to stories list...</span>
          </div>
        )}

        {/* MAIN CARD CONTAINER */}
        <div className="bg-white border border-[#cfd6dd] rounded-xl p-6 shadow-xs space-y-6">
          {/* Top Row: Featured Image + Story Meta */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left: Featured Image Box */}
            <div className="lg:col-span-5 space-y-2">
              <label className="block text-xs font-semibold text-[#1e293b]">
                Featured Image <span className="text-red-500">*</span>
              </label>

              <div className="bg-[#f8f9fa] border border-[#d8dce2] rounded-lg p-3.5 space-y-2.5">
                <input
                  type="text"
                  required
                  value={featuredImageUrl}
                  onChange={(e) => setFeaturedImageUrl(e.target.value)}
                  placeholder="Paste image URL here (required)"
                  className="w-full bg-white border border-[#cbd5e1] rounded-md px-3 py-2 text-xs text-[#1e293b] placeholder:text-neutral-400 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                />

                <div className="relative flex items-center justify-center my-1.5">
                  <div className="border-t border-[#e2e8f0] w-full" />
                  <span className="bg-[#f8f9fa] px-2 text-[10px] font-bold text-neutral-400 uppercase tracking-wider relative">
                    OR
                  </span>
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileUpload}
                  className="hidden"
                />

                {/* Upload button + orientation toggle */}
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={isUploadingImage}
                    onClick={() => fileInputRef.current?.click()}
                    className="flex-1 py-2 px-3 border border-dashed border-[#94a3b8] rounded-md bg-white hover:bg-neutral-50 text-xs font-medium text-[#475569] flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
                  >
                    <Upload size={14} className="text-[#64748b]" />
                    <span>{isUploadingImage ? "Uploading image..." : "Upload local file"}</span>
                  </button>

                  {/* Orientation toggle */}
                  <div className="flex rounded-md overflow-hidden border border-[#cbd5e1] shrink-0">
                    <button
                      type="button"
                      onClick={() => setImageOrientation("landscape")}
                      title="Landscape (16:9)"
                      className={`px-2.5 py-2 text-[10px] font-bold transition-colors cursor-pointer ${imageOrientation === "landscape"
                          ? "bg-blue-600 text-white"
                          : "bg-white text-[#64748b] hover:bg-neutral-50"
                        }`}
                    >
                      ▬
                    </button>
                    <button
                      type="button"
                      onClick={() => setImageOrientation("portrait")}
                      title="Portrait (4:5)"
                      className={`px-2.5 py-2 text-[10px] font-bold border-l border-[#cbd5e1] transition-colors cursor-pointer ${imageOrientation === "portrait"
                          ? "bg-blue-600 text-white"
                          : "bg-white text-[#64748b] hover:bg-neutral-50"
                        }`}
                    >
                      ▮
                    </button>
                  </div>
                </div>

                {/* Image Preview — aspect ratio matches chosen orientation */}
                <div
                  className={`relative w-full rounded-md overflow-hidden bg-neutral-100 border border-[#e2e8f0] ${imageOrientation === "portrait" ? "aspect-[4/5]" : "aspect-video"
                    }`}
                >
                  {featuredImageUrl ? (
                    <Image
                      src={featuredImageUrl}
                      alt="Featured Image Preview"
                      fill
                      className="object-cover"
                      sizes="400px"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-xs text-neutral-400">
                      Paste an image URL or upload a file to preview
                    </div>
                  )}
                  <div className="absolute bottom-2 right-2 flex items-center gap-1.5">
                    {compressedSizeKB !== null && (
                      <span className="bg-emerald-600/90 backdrop-blur-xs text-white text-[10px] font-bold px-2 py-0.5 rounded">
                        {compressedSizeKB} KB
                      </span>
                    )}
                    <span className="bg-black/60 backdrop-blur-xs text-white text-[10px] font-bold px-2 py-0.5 rounded">
                      {imageOrientation === "portrait" ? "4:5" : "16:9"}
                    </span>
                  </div>
                </div>

                <p className="text-[10px] text-[#94a3b8] text-center">
                  Auto-detected orientation · Images compressed to WebP ≤200 KB
                </p>
              </div>
            </div>

            {/* Right: Metadata fields */}
            <div className="lg:col-span-7 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#1e293b] mb-1.5">
                  Story Title *
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => handleTitleChange(e.target.value)}
                  placeholder="e.g. IT HURT, SO HE STOPPED. THEN THE MOUNTAIN REVEALED..."
                  className="w-full bg-white border border-[#cbd5e1] rounded-md px-3.5 py-2.5 text-xs sm:text-sm font-bold uppercase text-[#0f172a] placeholder:text-neutral-400 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1e293b] mb-1.5">
                  URL Slug
                </label>
                <div className="flex items-center">
                  <span className="bg-[#f1f5f9] border border-r-0 border-[#cbd5e1] rounded-l-md px-3 py-2 text-xs text-[#64748b] font-mono">
                    /story/
                  </span>
                  <input
                    type="text"
                    value={slug}
                    onChange={(e) => setSlug(e.target.value)}
                    placeholder="it-hurt-so-he-stopped"
                    className="w-full bg-white border border-[#cbd5e1] rounded-r-md px-3 py-2 text-xs font-mono text-[#0f172a] focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#1e293b] mb-1.5">
                    Category *
                  </label>
                  <select
                    value={selectedCategory}
                    onChange={(e) => setSelectedCategory(e.target.value)}
                    className="w-full bg-white border border-[#cbd5e1] rounded-md px-3 py-2 text-xs text-[#1e293b] focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                  >
                    {categories
                      .filter((c) => c.slug !== "all")
                      .map((c) => (
                        <option key={c.slug} value={c.slug}>
                          {c.name}
                        </option>
                      ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#1e293b] mb-1.5">
                    Status
                  </label>
                  <select
                    value={isFeatured ? "featured" : "published"}
                    onChange={(e) => setIsFeatured(e.target.value === "featured")}
                    className="w-full bg-white border border-[#cbd5e1] rounded-md px-3 py-2 text-xs text-[#1e293b] focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                  >
                    <option value="published">Published (Standard)</option>
                    <option value="featured">Featured (Highlighted)</option>
                  </select>
                </div>
              </div>

              <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-xs font-semibold text-[#1e293b]">
                      Tags (Optional)
                    </label>
                    <button
                      type="button"
                      onClick={handleAutoGenerateTags}
                      className="text-[11px] font-bold text-blue-600 hover:text-blue-800 flex items-center gap-1 hover:underline cursor-pointer"
                      title="Auto-generate tags based on Category and Title"
                    >
                      <span>⚡ Auto Generate</span>
                    </button>
                  </div>
                  <input
                    type="text"
                    value={tags}
                    onChange={(e) => setTags(e.target.value)}
                    placeholder="e.g. Drama, Outback, Mystery"
                    className="w-full bg-white border border-[#cbd5e1] rounded-md px-3 py-2 text-xs text-[#1e293b] focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                  />
                  {/* Tag Suggestions pills */}
                  <div className="flex flex-wrap items-center gap-1.5 mt-2">
                    <span className="text-[10px] text-[#94a3b8] font-medium">Suggestions:</span>
                    {POPULAR_TAGS.map((tag) => (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => handleAddTag(tag)}
                        className="px-2 py-0.5 rounded text-[10px] font-semibold bg-[#f1f5f9] hover:bg-blue-50 text-[#475569] hover:text-blue-600 border border-[#e2e8f0] transition-colors cursor-pointer"
                      >
                        + {tag}
                      </button>
                    ))}
                  </div>
                </div>

              {/* Chapter Sequencing Connections */}
              <div className="pt-2 border-t border-[#e2e8f0]">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#64748b]">
                    Chapter Sequencing (Optional)
                  </p>
                  <span className="text-[10px] text-[#94a3b8]">
                    Only for multi-part series
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-[#475569] mb-1">
                      Previous Chapter
                    </label>
                    <select
                      value={prevChapter}
                      onChange={(e) => setPrevChapter(e.target.value)}
                      className="w-full bg-white border border-[#cbd5e1] rounded-md px-2.5 py-1.5 text-xs text-[#0f172a] focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer truncate"
                    >
                      <option value="">None (Standalone story / No previous chapter)</option>
                      {availableStories
                        .filter((s) => s.id !== (existingStory?.id || storyId))
                        .map((s) => (
                          <option key={s.id} value={s.slug}>
                            {s.title} ({s.category})
                          </option>
                        ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#475569] mb-1">
                      Next Chapter
                    </label>
                    <select
                      value={nextChapter}
                      onChange={(e) => setNextChapter(e.target.value)}
                      className="w-full bg-white border border-[#cbd5e1] rounded-md px-2.5 py-1.5 text-xs text-[#0f172a] focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer truncate"
                    >
                      <option value="">None (Standalone story / No next chapter)</option>
                      {availableStories
                        .filter((s) => s.id !== (existingStory?.id || storyId))
                        .map((s) => (
                          <option key={s.id} value={s.slug}>
                            {s.title} ({s.category})
                          </option>
                        ))}
                    </select>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Row: Story Content Editor */}
          <div className="space-y-2 pt-2 border-t border-[#e2e8f0]">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-semibold text-[#1e293b]">
                Story Content (Advanced Rich Text)
              </label>
              <span className="text-[11px] text-[#64748b] font-medium">
                {wordCount} words
              </span>
            </div>

            <RichTextEditor
              value={contentHtml}
              onChange={handleContentChange}
              placeholder="Write or paste your story content here..."
              minHeight="380px"
            />
          </div>
        </div>
      </form>

      {/* Success Details Popup Modal */}
      {savedStoryModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-xs p-4 animate-fadeIn">
          <div className="bg-white border border-[#cbd5e1] rounded-2xl max-w-xl w-full p-6 shadow-2xl space-y-5 relative">
            {/* Close button */}
            <button
              type="button"
              onClick={() => router.push("/admin/stories")}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <X size={20} />
            </button>

            {/* Header */}
            <div className="flex items-center gap-3 border-b border-slate-100 pb-4 pr-8">
              <div className="w-10 h-10 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
                <CheckCircle2 size={24} />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {isEditing ? "Story Updated Successfully!" : "Story Published Successfully!"}
                </h3>
                <p className="text-xs text-slate-500">
                  Story details are ready. You can copy the public link below to share immediately.
                </p>
              </div>
            </div>

            {/* Story Details Card */}
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex gap-4">
              {/* Thumbnail */}
              {savedStoryModal.coverImage && (
                <div className="relative w-24 h-28 rounded-lg overflow-hidden shrink-0 border border-slate-200 bg-slate-200">
                  <Image
                    src={savedStoryModal.coverImage}
                    alt={savedStoryModal.title}
                    fill
                    className="object-cover"
                    sizes="100px"
                  />
                </div>
              )}

              {/* Story Details */}
              <div className="space-y-1.5 flex-1 min-w-0">
                <h4 className="text-sm font-bold text-slate-900 line-clamp-2 uppercase">
                  {savedStoryModal.title}
                </h4>

                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
                  <span className="px-2 py-0.5 rounded bg-blue-100 text-blue-700 font-semibold text-[11px]">
                    {savedStoryModal.category}
                  </span>
                  <span className="text-slate-400">·</span>
                  <span className="text-slate-500 font-medium">{savedStoryModal.publishedDate}</span>
                </div>

                {savedStoryModal.tags && savedStoryModal.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1 pt-0.5">
                    {savedStoryModal.tags.slice(0, 4).map((t) => (
                      <span
                        key={t}
                        className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-slate-200 text-slate-700"
                      >
                        #{t}
                      </span>
                    ))}
                  </div>
                )}

                {savedStoryModal.excerpt && (
                  <p className="text-xs text-slate-500 line-clamp-2 pt-0.5">
                    {savedStoryModal.excerpt}
                  </p>
                )}
              </div>
            </div>

            {/* Quick Copy Link Section */}
            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-700">
                Story Link (Share on Facebook, Social, Ads...):
              </label>
              <div className="flex items-center gap-2 bg-slate-50 border border-slate-300 rounded-lg p-1.5 pl-3">
                <Link2 size={16} className="text-slate-400 shrink-0" />
                <input
                  type="text"
                  readOnly
                  value={getPublicUrl(savedStoryModal.slug)}
                  className="flex-1 bg-transparent text-xs font-mono text-slate-800 focus:outline-none select-all overflow-x-auto"
                />
                <button
                  type="button"
                  onClick={() => {
                    const url = getPublicUrl(savedStoryModal.slug);
                    navigator.clipboard.writeText(url);
                    setLinkCopied(true);
                    setTimeout(() => setLinkCopied(false), 2000);
                  }}
                  className={`px-3.5 py-2 rounded-md text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shrink-0 ${linkCopied
                      ? "bg-emerald-600 text-white shadow-xs"
                      : "bg-blue-600 hover:bg-blue-700 text-white shadow-xs"
                    }`}
                >
                  {linkCopied ? (
                    <>
                      <Check size={14} />
                      <span>Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy size={14} />
                      <span>Copy Link</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Footer Actions */}
            <div className="flex items-center justify-between pt-3 border-t border-slate-100 gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => setSavedStoryModal(null)}
                className="px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
              >
                Continue Editing
              </button>

              <div className="flex items-center gap-2">
                <a
                  href={`/story/${savedStoryModal.slug}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-2 border border-slate-300 hover:bg-slate-50 text-slate-700 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors"
                >
                  <ExternalLink size={14} />
                  <span>View Story</span>
                </a>

                <button
                  type="button"
                  onClick={() => router.push("/admin/stories")}
                  className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-semibold transition-colors cursor-pointer"
                >
                  Back to Stories
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}

export default function CreateStoryPage() {
  return (
    <Suspense
      fallback={
        <AdminLayout title="Loading Story Editor..." subtitle="Please wait...">
          <div className="p-12 text-center text-xs text-neutral-400">
            Loading editor...
          </div>
        </AdminLayout>
      }
    >
      <StoryFormContent />
    </Suspense>
  );
}
