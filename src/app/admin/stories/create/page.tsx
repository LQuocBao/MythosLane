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
import {
  ArrowLeft,
  Save,
  Upload,
  Search,
  ChevronDown,
  CheckCircle2,
  X,
} from "lucide-react";
import { showToast } from "@/components/ui/Toast";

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

  // Core fields
  const [featuredImageUrl, setFeaturedImageUrl] = useState(
    ""
  );
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("drama");
  const [tags, setTags] = useState("");
  const [prevChapter, setPrevChapter] = useState("");
  const [nextChapter, setNextChapter] = useState("");
  const [contentHtml, setContentHtml] = useState("");

  const [saved, setSaved] = useState(false);
  const [wordCount, setWordCount] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Load categories dynamically from DB and store
  useEffect(() => {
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
      .catch(() => {});
  }, [storyId]);

  // Load existing story data if editing
  useEffect(() => {
    if (storyId) {
      const applyStory = (found: Story) => {
        setExistingStory(found);
        setTitle(found.title);
        setSlug(found.slug);
        setSelectedCategory(found.categorySlug);
        setTags(found.tags ? found.tags.join(", ") : "");
        setFeaturedImageUrl(found.coverImage);
        if (found.prevChapter?.slug) setPrevChapter(found.prevChapter.slug);
        if (found.nextChapter?.slug) setNextChapter(found.nextChapter.slug);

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

  // Image Upload handler
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        if (reader.result) {
          setFeaturedImageUrl(reader.result as string);
        }
      };
      reader.readAsDataURL(file);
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
    if (!title.trim()) {
      showToast({
        type: "warning",
        title: "Validation Error",
        message: "Please enter a story title before saving.",
      });
      return;
    }

    const paragraphs = extractParagraphs(contentHtml);
    const categoryObj = categories.find((c) => c.slug === selectedCategory);

    const storyToSave: Story = {
      id: existingStory?.id || storyId || `story-${Date.now()}`,
      slug: slug.trim() || title.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      title: title.trim(),
      subtitle: existingStory?.subtitle || "",
      category: categoryObj?.name || (categories.find((c) => c.slug !== "all")?.name || "Drama"),
      categorySlug: selectedCategory,
      coverImage: featuredImageUrl,
      coverImageAlt: title,
      publishedDate:
        existingStory?.publishedDate ||
        new Date().toLocaleDateString("en-AU", {
          month: "long",
          day: "numeric",
          year: "numeric",
        }),
      publishedIso: existingStory?.publishedIso || new Date().toISOString(),
      excerpt:
        paragraphs[0]?.slice(0, 160) + (paragraphs[0]?.length > 160 ? "..." : "") ||
        "Captivating Australian story.",
      parts: [
        {
          partNumber: 1,
          partTitle: "Part 1",
          paragraphs: paragraphs.length > 0 ? paragraphs : ["Story content..."],
        },
      ],
      tags: tags.split(",").map((t) => t.trim()).filter(Boolean),
      viewsCount: existingStory?.viewsCount || 120,
      likesCount: existingStory?.likesCount || 15,
      sharesCount: existingStory?.sharesCount || 3,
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

    setTimeout(() => {
      router.push("/admin/stories");
    }, 700);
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
                Featured Image
              </label>

              <div className="bg-[#f8f9fa] border border-[#d8dce2] rounded-lg p-3.5 space-y-2.5">
                <input
                  type="text"
                  value={featuredImageUrl}
                  onChange={(e) => setFeaturedImageUrl(e.target.value)}
                  placeholder="Paste image URL here"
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
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full py-2 px-3 border border-dashed border-[#94a3b8] rounded-md bg-white hover:bg-neutral-50 text-xs font-medium text-[#475569] flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <Upload size={14} className="text-[#64748b]" />
                  <span>Upload local file</span>
                </button>

                {/* Image Preview */}
                <div className="relative w-full aspect-video rounded-md overflow-hidden bg-neutral-100 border border-[#e2e8f0]">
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
                  <span className="absolute bottom-2 right-2 bg-black/60 backdrop-blur-xs text-white text-[10px] font-bold px-2 py-0.5 rounded">
                    Aspect 16:9
                  </span>
                </div>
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
                    Tags (comma separated)
                  </label>
                  <input
                    type="text"
                    value={tags}
                    onChange={(e) => setTags(e.target.value)}
                    placeholder="Drama, Outback, Mystery"
                    className="w-full bg-white border border-[#cbd5e1] rounded-md px-3 py-2 text-xs text-[#1e293b] focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
              </div>

              {/* Chapter Sequencing Connections */}
              <div className="pt-2 border-t border-[#e2e8f0]">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#64748b] mb-2">
                  Chapter Sequencing (Optional)
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] text-[#64748b] mb-1">
                      Previous Chapter Slug
                    </label>
                    <input
                      type="text"
                      value={prevChapter}
                      onChange={(e) => setPrevChapter(e.target.value)}
                      placeholder="e.g. chapter-1-slug"
                      className="w-full bg-[#f8f9fa] border border-[#cbd5e1] rounded-md px-2.5 py-1.5 text-xs font-mono text-[#0f172a] focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#64748b] mb-1">
                      Next Chapter Slug
                    </label>
                    <input
                      type="text"
                      value={nextChapter}
                      onChange={(e) => setNextChapter(e.target.value)}
                      placeholder="e.g. chapter-3-slug"
                      className="w-full bg-[#f8f9fa] border border-[#cbd5e1] rounded-md px-2.5 py-1.5 text-xs font-mono text-[#0f172a] focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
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
