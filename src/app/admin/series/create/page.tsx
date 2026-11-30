"use client";

import React, { useState, useRef, useEffect, Suspense } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { Button } from "@/components/ui/Button";
import { getStoredStories, getStoredSeries, getSeriesById, saveSeries, getStoredCategories } from "@/lib/store";
import { Series, Story } from "@/types/story";
import { AdminCategory } from "@/types/admin";
import { compressImage, uploadCompressedImage } from "@/lib/imageCompressor";
import {
  ArrowLeft,
  Save,
  Upload,
  Layers,
  Plus,
  Trash2,
  CheckCircle2,
  X,
  BookOpen,
  ArrowRight,
} from "lucide-react";
import { showToast } from "@/components/ui/Toast";

function SeriesFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const seriesId = searchParams.get("id");
  const isEditing = Boolean(seriesId);

  const [existingSeries, setExistingSeries] = useState<Series | null>(null);
  const [availableStories, setAvailableStories] = useState<Story[]>([]);
  const [categories, setCategories] = useState<AdminCategory[]>([]);

  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [categorySlug, setCategorySlug] = useState("");
  const [status, setStatus] = useState<"Ongoing" | "Completed">("Ongoing");
  const [coverImage, setCoverImage] = useState(
    ""
  );
  const [selectedChapterIds, setSelectedChapterIds] = useState<string[]>([]);

  const [saved, setSaved] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Load categories dynamically from DB and store
  useEffect(() => {
    const stored = getStoredCategories();
    if (stored && stored.length > 0) {
      setCategories(stored);
      const valid = stored.filter((c) => c.slug !== "all");
      if (valid.length > 0 && !seriesId) {
        setCategorySlug(valid[0].slug);
      }
    }
    fetch("/api/categories")
      .then((res) => res.json())
      .then((data) => {
        if (data?.success && Array.isArray(data.categories) && data.categories.length > 0) {
          setCategories(data.categories);
          const valid = data.categories.filter((c: AdminCategory) => c.slug !== "all");
          if (valid.length > 0 && !seriesId) {
            setCategorySlug((curr) =>
              valid.some((c: AdminCategory) => c.slug === curr) ? curr : valid[0].slug
            );
          }
        }
      })
      .catch(() => { });
  }, [seriesId]);

  // Load available stories & existing series on mount
  useEffect(() => {
    const allStories = getStoredStories();
    setAvailableStories(allStories);

    // Fetch from API to ensure newly added stories appear in dropdown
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

    const applySeries = (found: Series) => {
      setExistingSeries(found);
      setTitle(found.title);
      setSlug(found.slug);
      setDescription(found.description);
      setCategorySlug(found.categorySlug);
      setStatus(found.status);
      setCoverImage(found.coverImage);
      if (found.chapters && found.chapters.length > 0) {
        setSelectedChapterIds(found.chapters.map((ch) => ch.id));
      }
    };

    if (seriesId) {
      const found = getSeriesById(seriesId);
      if (found) {
        applySeries(found);
      } else {
        fetch(`/api/series/${seriesId}`)
          .then((res) => res.json())
          .then((data) => {
            if (data?.success && data.series) {
              applySeries(data.series);
            }
          })
          .catch(() => { });
      }
    }
  }, [seriesId]);

  const handleTitleChange = (val: string) => {
    setTitle(val);
    if (!isEditing && (!slug || slug === title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, ""))) {
      setSlug(val.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, ""));
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      try {
        const compressed = await compressImage(file);
        const uploadedUrl = await uploadCompressedImage(compressed, "series");
        setCoverImage(uploadedUrl);
      } catch (err) {
        console.error("Series cover compression error:", err);
      }
    }
  };

  const handleAddChapter = (storyId: string) => {
    if (!storyId || selectedChapterIds.includes(storyId)) return;
    setSelectedChapterIds([...selectedChapterIds, storyId]);
  };

  const handleRemoveChapter = (storyId: string) => {
    setSelectedChapterIds(selectedChapterIds.filter((id) => id !== storyId));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      showToast({
        type: "warning",
        title: "Validation Error",
        message: "Please enter a series title before saving.",
      });
      return;
    }

    let finalCoverImage = coverImage;
    if (coverImage.startsWith("data:image")) {
      const compressed = await compressImage(coverImage);
      finalCoverImage = await uploadCompressedImage(compressed, "series");
    }

    const catObj = categories.find((c) => c.slug === categorySlug);

    // Build chapter sequence objects
    const chapters = selectedChapterIds
      .map((chId, idx) => {
        const found = availableStories.find((s) => s.id === chId);
        if (!found) return null;
        return {
          id: found.id,
          slug: found.slug,
          title: found.title,
          chapterNumber: idx + 1,
        };
      })
      .filter(Boolean) as { id: string; slug: string; title: string; chapterNumber: number }[];

    const seriesToSave: Series = {
      id: existingSeries?.id || seriesId || `series-${Date.now()}`,
      slug: slug.trim() || title.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      title: title.trim(),
      description: description.trim(),
      coverImage: finalCoverImage,
      category: catObj?.name || (categories.find((c) => c.slug !== "all")?.name || "Drama"),
      categorySlug,
      totalChapters: chapters?.length || 1,
      viewsCount: existingSeries?.viewsCount || 0,
      status,
      chapters,
    };

    saveSeries(seriesToSave);
    setSaved(true);

    try {
      if (isEditing && (existingSeries?.id || seriesId)) {
        const targetId = existingSeries?.id || seriesId;
        await fetch(`/api/series/${targetId}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(seriesToSave),
        });
      } else {
        await fetch("/api/series", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(seriesToSave),
        });
      }
    } catch (err) {
      console.warn("Failed to sync series to DB:", err);
    }

    showToast({
      type: "success",
      title: isEditing ? "Series Updated" : "Series Created",
      message: `"${seriesToSave.title}" has been saved successfully.`,
    });

    setTimeout(() => {
      router.push("/admin/series");
    }, 700);
  };

  return (
    <AdminLayout
      title={isEditing ? `Edit Series: ${title || "Loading..."}` : "Create New Series"}
      subtitle={
        isEditing
          ? "Update series overview, cover art, and sequence ordering of attached story chapters."
          : "Group related story entries into a sequential fiction saga with next/previous chapter navigation."
      }
    >
      <form onSubmit={handleSubmit} className="space-y-6 max-w-5xl pb-16">
        {/* Top Action Bar */}
        <div className="flex items-center justify-between">
          <Link
            href="/admin/series"
            className="flex items-center gap-1.5 text-xs font-semibold text-haven-text-muted hover:text-haven-primary transition-haven"
          >
            <ArrowLeft size={16} />
            <span>Back to Series</span>
          </Link>
          <div className="flex items-center gap-3">
            <Link href="/admin/series">
              <Button variant="outline" size="sm">
                Cancel
              </Button>
            </Link>
            <Button type="submit" size="sm" className="shadow-haven-sm">
              <Save size={15} />
              <span>{saved ? "Saving..." : isEditing ? "Save & Update Series" : "Save Series"}</span>
            </Button>
          </div>
        </div>

        {saved && (
          <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-lg flex items-center gap-2 text-emerald-800 text-xs font-semibold animate-fadeIn">
            <CheckCircle2 size={16} />
            <span>{isEditing ? "Series updated successfully!" : "Series saved successfully!"} Redirecting...</span>
          </div>
        )}

        {/* 1. Series Information */}
        <div className="bg-white border border-[#cfd6dd] rounded-xl p-6 shadow-xs space-y-5">
          <h3 className="text-sm font-bold uppercase tracking-wider text-[#1e293b] border-b border-neutral-200 pb-3 flex items-center gap-2">
            <Layers size={16} className="text-haven-accent" />
            <span>Series General Details</span>
          </h3>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left Cover Image */}
            <div className="lg:col-span-5 space-y-2">
              <label className="block text-xs font-semibold text-[#1e293b]">
                Series Cover Image
              </label>

              <div className="bg-[#f8f9fa] border border-[#d8dce2] rounded-lg p-3.5 space-y-2.5">
                <input
                  type="text"
                  value={coverImage}
                  onChange={(e) => setCoverImage(e.target.value)}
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
                  <span>Upload local cover</span>
                </button>

                <div className="relative w-full aspect-3/4 rounded-md overflow-hidden bg-neutral-100 border border-[#e2e8f0]">
                  <Image
                    src={coverImage}
                    alt="Cover Preview"
                    fill
                    className="object-cover"
                    sizes="320px"
                  />
                </div>
              </div>
            </div>

            {/* Right Meta Info */}
            <div className="lg:col-span-7 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#1e293b] mb-1.5">
                  Series Title *
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => handleTitleChange(e.target.value)}
                  placeholder="e.g. The Darling Downs Farm Saga"
                  className="w-full bg-white border border-[#cbd5e1] rounded-md px-3.5 py-2.5 text-xs sm:text-sm font-bold text-[#0f172a] focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1e293b] mb-1.5">
                  URL Slug
                </label>
                <div className="flex items-center">
                  <span className="bg-[#f1f5f9] border border-r-0 border-[#cbd5e1] rounded-l-md px-3 py-2 text-xs text-[#64748b] font-mono">
                    /series/
                  </span>
                  <input
                    type="text"
                    value={slug}
                    onChange={(e) => setSlug(e.target.value)}
                    placeholder="the-darling-downs-farm-saga"
                    className="w-full bg-white border border-[#cbd5e1] rounded-r-md px-3 py-2 text-xs font-mono text-[#0f172a] focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1e293b] mb-1.5">
                  Synopsis / Description
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Brief summary of the entire saga arc..."
                  className="w-full bg-white border border-[#cbd5e1] rounded-md p-3 text-xs text-[#1e293b] focus:outline-none focus:ring-1 focus:ring-blue-500 font-sans"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#1e293b] mb-1.5">
                    Category
                  </label>
                  <select
                    value={categorySlug}
                    onChange={(e) => setCategorySlug(e.target.value)}
                    className="w-full bg-white border border-[#cbd5e1] rounded-md px-3 py-2 text-xs text-[#1e293b] focus:outline-none focus:ring-1 focus:ring-blue-500"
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
                    value={status}
                    onChange={(e) => setStatus(e.target.value as "Ongoing" | "Completed")}
                    className="w-full bg-white border border-[#cbd5e1] rounded-md px-3 py-2 text-xs text-[#1e293b] focus:outline-none focus:ring-1 focus:ring-blue-500"
                  >
                    <option value="Ongoing">Ongoing (More chapters planned)</option>
                    <option value="Completed">Completed (Full saga concluded)</option>
                  </select>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 2. Chapter Sequencing Management */}
        <div className="bg-white border border-[#cfd6dd] rounded-xl p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-neutral-200 pb-3">
            <div>
              <h3 className="text-sm font-bold uppercase tracking-wider text-[#1e293b] flex items-center gap-2">
                <BookOpen size={16} className="text-haven-accent" />
                <span>Chapter Progression Sequence</span>
              </h3>
              <p className="text-xs text-[#64748b] mt-0.5">
                Add stories in the exact order they should be read by users.
              </p>
            </div>
            <span className="text-xs font-bold text-blue-700 bg-blue-50 px-2.5 py-1 rounded-full border border-blue-200">
              {selectedChapterIds.length} Chapters Attached
            </span>
          </div>

          {/* Add story dropdown */}
          <div className="flex items-center gap-2 pt-1">
            <select
              id="storySelectPicker"
              className="flex-1 bg-[#f8f9fa] border border-[#cbd5e1] rounded-md px-3 py-2 text-xs text-[#1e293b] focus:outline-none focus:ring-1 focus:ring-blue-500"
              defaultValue=""
            >
              <option value="" disabled>
                Select a published story to attach as next chapter...
              </option>
              {availableStories
                .filter((s) => !selectedChapterIds.includes(s.id))
                .map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.title} ({s.category})
                  </option>
                ))}
            </select>
            <Button
              type="button"
              size="sm"
              onClick={() => {
                const el = document.getElementById("storySelectPicker") as HTMLSelectElement;
                if (el && el.value) {
                  handleAddChapter(el.value);
                  el.value = "";
                }
              }}
            >
              <Plus size={14} />
              <span>Attach Chapter</span>
            </Button>
          </div>

          {/* Chapters List */}
          <div className="space-y-2 pt-2">
            {selectedChapterIds.map((chId, idx) => {
              const story = availableStories.find((s) => s.id === chId);
              return (
                <div
                  key={chId}
                  className="flex items-center justify-between p-3 bg-[#f8f9fa] border border-[#e2e8f0] rounded-lg text-xs"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-6 h-6 rounded-full bg-blue-600 text-white font-bold flex items-center justify-center text-[11px] shrink-0">
                      {idx + 1}
                    </span>
                    <div className="truncate">
                      <span className="font-bold text-[#0f172a] block truncate">
                        {story?.title || chId}
                      </span>
                      <span className="text-[10px] text-[#64748b] font-mono">
                        /story/{story?.slug}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleRemoveChapter(chId)}
                      className="p-1.5 text-red-500 hover:text-red-700 hover:bg-red-50 rounded transition-colors cursor-pointer"
                      title="Detach chapter from series"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </form>
    </AdminLayout>
  );
}

export default function CreateSeriesPage() {
  return (
    <Suspense
      fallback={
        <AdminLayout title="Loading Series..." subtitle="Please wait...">
          <div className="p-12 text-center text-xs text-neutral-400">
            Loading series editor...
          </div>
        </AdminLayout>
      }
    >
      <SeriesFormContent />
    </Suspense>
  );
}
