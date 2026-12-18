"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { DataTable, Column } from "@/components/admin/DataTable";
import { ConfirmModal } from "@/components/admin/ConfirmModal";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Badge } from "@/components/ui/Badge";
import { Story } from "@/types/story";
import { getStoredStories, deleteStory, saveStory, getStoredCategories } from "@/lib/store";
import { AdminCategory } from "@/types/admin";
import { Plus, Search, Edit3, Trash2, Eye, Link2, Check } from "lucide-react";
import { showToast } from "@/components/ui/Toast";

export default function AdminStoriesPage() {
  const [stories, setStories] = useState<Story[]>([]);
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<Story | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [togglingStatusId, setTogglingStatusId] = useState<string | null>(null);

  const handlePageChange = (page: number) => {
    const safePage = Math.max(1, page);
    setCurrentPage(safePage);
    if (typeof window !== "undefined") {
      try {
        sessionStorage.setItem("admin_stories_page", String(safePage));
      } catch { }
      const url = new URL(window.location.href);
      if (safePage > 1) {
        url.searchParams.set("page", String(safePage));
      } else {
        url.searchParams.delete("page");
      }
      window.history.replaceState(null, "", url.toString());
    }
  };

  // Load from store & database on mount
  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const urlPage = parseInt(params.get("page") || "", 10);
      const savedPage = parseInt(sessionStorage.getItem("admin_stories_page") || "", 10);
      const initial = !isNaN(urlPage) && urlPage > 0 ? urlPage : !isNaN(savedPage) && savedPage > 0 ? savedPage : 1;
      if (initial > 1) {
        setCurrentPage(initial);
      }
    }

    const local = getStoredStories();
    setStories(local);
    const storedCats = getStoredCategories();
    if (storedCats && storedCats.length > 0) setCategories(storedCats);

    fetch("/api/stories?limit=100")
      .then((res) => res.json())
      .then((data) => {
        if (data?.success && Array.isArray(data.stories) && data.stories.length > 0) {
          setStories((prev) => {
            const dbIds = new Set(data.stories.map((s: Story) => s.id));
            const uniqueLocal = prev.filter((s) => !dbIds.has(s.id));
            return [...data.stories, ...uniqueLocal];
          });
        }
      })
      .catch(() => { });

    fetch("/api/categories")
      .then((res) => res.json())
      .then((data) => {
        if (data?.success && Array.isArray(data.categories) && data.categories.length > 0) {
          setCategories(data.categories);
        }
      })
      .catch(() => { });
  }, []);

  const filteredStories = stories.filter((s) => {
    if (
      categoryFilter &&
      s.categorySlug.toLowerCase() !== categoryFilter.toLowerCase() &&
      categoryFilter !== "all"
    )
      return false;
    if (statusFilter === "featured" && !s.featured) return false;
    if (statusFilter === "published" && s.featured) return false;
    if (typeFilter === "series" && !s.seriesId) return false;
    if (typeFilter === "standalone" && s.seriesId) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return (
        s.title.toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const handleToggleStatus = async (story: Story) => {
    if (togglingStatusId) return;
    const nextFeatured = !story.featured;
    setTogglingStatusId(story.id);
    const updatedStory: Story = { ...story, featured: nextFeatured };

    setStories((prev) => prev.map((s) => (s.id === story.id ? updatedStory : s)));
    saveStory(updatedStory);

    try {
      const res = await fetch(`/api/stories/${story.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ featured: nextFeatured }),
      });
      if (!res.ok) throw new Error("Failed to update status");
      showToast({
        type: "success",
        title: "Status Updated",
        message: `"${story.title}" is now ${nextFeatured ? "Featured" : "Published"}.`,
      });
    } catch {
      setStories((prev) => prev.map((s) => (s.id === story.id ? story : s)));
      saveStory(story);
      showToast({
        type: "error",
        title: "Update Failed",
        message: "Could not update story status. Please try again.",
      });
    } finally {
      setTogglingStatusId(null);
    }
  };

  const handleDelete = async () => {
    if (deleteTarget) {
      const target = deleteTarget;
      deleteStory(target.id);
      if (target.slug) deleteStory(target.slug);

      setStories((prev) => prev.filter((s) => s.id !== target.id && s.slug !== target.slug));
      setDeleteTarget(null);

      try {
        await fetch(`/api/stories/${target.id}`, { method: "DELETE" });
      } catch (err) {
        console.warn("Failed to sync delete with DB:", err);
      }

      showToast({
        type: "success",
        title: "Story Deleted",
        message: `"${target.title}" has been deleted successfully.`,
      });
    }
  };

  const handleCopyLink = (story: Story) => {
    const url = `${window.location.origin}/story/${story.slug}`;
    navigator.clipboard.writeText(url).then(() => {
      setCopiedId(story.id);
      setTimeout(() => setCopiedId(null), 2000);
    });
  };

  const columns: Column<Story>[] = [
    {
      key: "title",
      header: "Story Details",
      sortValue: (story) => story.title,
      render: (story) => (
        <div className="flex items-center gap-3">
          <div className="relative w-12 h-14 rounded-haven-sm overflow-hidden bg-haven-muted shrink-0 border border-haven-border flex items-center justify-center">
            {story.coverImage ? (
              <Image
                src={story.coverImage}
                alt={story.coverImageAlt || story.title}
                fill
                className="object-cover"
                sizes="48px"
              />
            ) : (
              <span className="text-[9px] font-bold text-haven-text-muted uppercase">
                No Img
              </span>
            )}
          </div>
          <div className="min-w-0 max-w-sm">
            <h4 className="font-bold text-xs sm:text-sm text-haven-primary truncate leading-snug">
              {story.title}
            </h4>
            {story.subtitle && (
              <p className="text-[11px] text-haven-text-muted italic truncate mt-0.5">
                &ldquo;{story.subtitle}&rdquo;
              </p>
            )}
          </div>
        </div>
      ),
    },
    {
      key: "category",
      header: "Category & Tags",
      hideOnMobile: true,
      sortValue: (story) => story.category,
      render: (story) => (
        <div className="space-y-1">
          <span className="text-xs font-semibold text-haven-primary block">
            {story.category}
          </span>
          <div className="flex flex-wrap gap-1">
            {story.tags?.slice(0, 2).map((tag) => (
              <span
                key={tag}
                className="text-[10px] bg-haven-muted px-1.5 py-0.5 rounded-sm text-haven-text-muted font-medium"
              >
                {tag}
              </span>
            ))}
          </div>
        </div>
      ),
    },
    {
      key: "parts",
      header: "Length",
      align: "center",
      sortValue: (story) => story.parts?.length || 1,
      render: (story) => (
        <div>
          <span className="font-bold text-xs text-haven-primary block">
            {story.parts?.length || 1} parts
          </span>
        </div>
      ),
    },
    {
      key: "viewsCount",
      header: "Engagement",
      align: "center",
      hideOnMobile: true,
      sortValue: (story) => story.viewsCount || 0,
      render: (story) => (
        <div className="text-xs">
          <span className="font-semibold text-haven-primary block">
            {(story.viewsCount || 0).toLocaleString()} reads
          </span>
          <span className="text-[11px] text-haven-text-muted">
            {(story.likesCount || 0).toLocaleString()} likes
          </span>
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      align: "center",
      sortValue: (story) => (story.featured ? "Featured" : "Published"),
      render: (story) => (
        <button
          type="button"
          onClick={() => handleToggleStatus(story)}
          disabled={togglingStatusId === story.id}
          title="Click to switch between Published and Featured"
          className="inline-flex items-center cursor-pointer hover:opacity-80 transition disabled:opacity-50"
        >
          <Badge variant={story.featured ? "accent" : "success"} size="sm">
            {story.featured ? "Featured" : "Published"}
          </Badge>
        </button>
      ),
    },
    {
      key: "publishedDate",
      header: "Published",
      align: "center",
      hideOnMobile: true,
      sortValue: (story) => story.publishedIso || story.publishedDate,
      render: (story) => (
        <span className="text-haven-text-muted text-xs">
          {story.publishedDate}
        </span>
      ),
    },
  ];

  return (
    <AdminLayout
      title="Stories Management"
      subtitle="Publish, edit, and organize serialized fiction and viral drama stories."
    >
      <div className="space-y-6">
        {/* Actions Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2.5 flex-1">
            <div className="w-full sm:max-w-xs">
              <Input
                placeholder="Search by title or category..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  handlePageChange(1);
                }}
                icon={<Search size={15} />}
              />
            </div>
            <select
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                handlePageChange(1);
              }}
              className="bg-haven-muted border border-haven-border rounded-haven-md px-3 py-2 text-xs text-haven-text focus:outline-none focus:border-haven-primary cursor-pointer"
            >
              <option value="">All Categories</option>
              {categories.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </select>
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                handlePageChange(1);
              }}
              className="bg-haven-muted border border-haven-border rounded-haven-md px-3 py-2 text-xs text-haven-text focus:outline-none focus:border-haven-primary cursor-pointer"
            >
              <option value="">All Statuses</option>
              <option value="published">Published</option>
              <option value="featured">Featured</option>
            </select>
            <select
              value={typeFilter}
              onChange={(e) => {
                setTypeFilter(e.target.value);
                handlePageChange(1);
              }}
              className="bg-haven-muted border border-haven-border rounded-haven-md px-3 py-2 text-xs text-haven-text focus:outline-none focus:border-haven-primary cursor-pointer"
            >
              <option value="">All Formats</option>
              <option value="series">In a Series</option>
              <option value="standalone">Standalone</option>
            </select>
          </div>

          <Link href="/admin/stories/create">
            <Button size="sm">
              <Plus size={15} />
              <span>Create New Story</span>
            </Button>
          </Link>
        </div>

        {/* Data Table */}
        <DataTable
          columns={columns}
          data={filteredStories}
          keyExtractor={(s) => s.id}
          currentPage={currentPage}
          onPageChange={handlePageChange}
          actions={(story) => (
            <div className="flex items-center justify-end gap-1.5">
              {/* Copy Link */}
              <button
                onClick={() => handleCopyLink(story)}
                className={`relative p-1.5 rounded-haven-sm transition-haven cursor-pointer ${copiedId === story.id
                    ? "text-emerald-600 bg-emerald-50"
                    : "text-haven-text-muted hover:text-blue-600 hover:bg-blue-50"
                  }`}
                title="Copy story link (for Facebook/social sharing)"
              >
                {copiedId === story.id ? (
                  <Check size={15} />
                ) : (
                  <Link2 size={15} />
                )}
                {copiedId === story.id && (
                  <span className="absolute -top-7 left-1/2 -translate-x-1/2 bg-emerald-700 text-white text-[10px] font-bold px-2 py-0.5 rounded whitespace-nowrap pointer-events-none">
                    Copied!
                  </span>
                )}
              </button>

              <Link
                href={`/story/${story.slug}`}
                target="_blank"
                className="p-1.5 text-haven-text-muted hover:text-haven-primary hover:bg-haven-muted rounded-haven-sm transition-haven"
                title="View live story"
              >
                <Eye size={15} />
              </Link>
              <Link
                href={`/admin/stories/create?id=${story.id}`}
                className="p-1.5 text-haven-text-muted hover:text-haven-primary hover:bg-haven-muted rounded-haven-sm transition-haven"
                title="Edit story"
              >
                <Edit3 size={15} />
              </Link>
              <button
                onClick={() => setDeleteTarget(story)}
                className="p-1.5 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-haven-sm transition-haven cursor-pointer"
                title="Delete story"
              >
                <Trash2 size={15} />
              </button>
            </div>
          )}
        />

        {/* Delete Confirmation Modal */}
        <ConfirmModal
          isOpen={!!deleteTarget}
          onClose={() => setDeleteTarget(null)}
          onConfirm={handleDelete}
          title="Delete Story"
          message={`Are you sure you want to delete "${deleteTarget?.title}"? This action cannot be undone.`}
          confirmLabel="Delete Story"
        />
      </div>
    </AdminLayout>
  );
}
