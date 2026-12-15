"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type Course = {
  id: string;
  title: string;
  description: string | null;
  price: number;
  thumbnail: string | null;
  category?: {
    name: string;
  } | null;
};

type Pagination = {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
};

type CategoryOption = {
  id: string;
  name: string;
};

export default function PublishedCourses() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState<Pagination>({
    total: 0,
    page: 1,
    limit: 9,
    totalPages: 0,
  });
  const [categories, setCategories] = useState<CategoryOption[]>([]);

  useEffect(() => {
    const controller = new AbortController();

    async function fetchCategories() {
      try {
        const response = await fetch(
          `${process.env.NEXT_PUBLIC_API_URL}/courses/published/categories`,
          { signal: controller.signal }
        );
        if (!response.ok) return;
        const data: CategoryOption[] = await response.json();
        setCategories(data);
      } catch (err) {
        if (err instanceof Error && err.name !== "AbortError") {
          setError("Unable to load course categories.");
        }
      }
    }

    fetchCategories();

    return () => controller.abort();
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    async function fetchCourses() {
      setLoading(true);
      setError("");
      try {
        const params = new URLSearchParams({
          page: String(page),
          limit: "9",
          search,
          sort,
        });
        if (categoryId) params.set("categoryId", categoryId);

        const response = await fetch(
          `${process.env.NEXT_PUBLIC_API_URL}/courses/published?${params}`,
          { signal: controller.signal }
        );

        if (!response.ok) {
          throw new Error("Unable to load courses.");
        }

        const data: {
          data: Course[];
          pagination: Pagination;
        } = await response.json();
        setCourses(data.data);
        setPagination(data.pagination);
      } catch (err) {
        if (err instanceof Error && err.name !== "AbortError") {
          setError(err.message);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    fetchCourses();

    return () => controller.abort();
  }, [page, search, categoryId, sort]);

  return (
    <div className="grid gap-7">
      <div className="grid gap-3 rounded-2xl bg-[#F8FAFC] dark:bg-[#172554] p-5 shadow-sm sm:grid-cols-3">
        <div>
          <label htmlFor="course-discovery-search" className="mb-1.5 block text-sm font-bold text-[#0B1120] dark:text-[#F8FAFC]">
            Search courses
          </label>
          <input
            id="course-discovery-search"
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search by title"
            className="w-full rounded-xl border border-[#38BDF8]/40 bg-white px-3.5 py-2.5 text-sm text-[#0B1120] outline-none focus:ring-2 focus:ring-[#2563EB] dark:bg-[#0B1120] dark:text-[#F8FAFC]"
          />
        </div>
        <div>
          <label htmlFor="course-discovery-category" className="mb-1.5 block text-sm font-bold text-[#0B1120] dark:text-[#F8FAFC]">
            Category
          </label>
          <select
            id="course-discovery-category"
            value={categoryId}
            onChange={(e) => {
              setCategoryId(e.target.value);
              setPage(1);
            }}
            className="w-full rounded-xl border border-[#38BDF8]/40 bg-white px-3.5 py-2.5 text-sm text-[#0B1120] outline-none focus:ring-2 focus:ring-[#2563EB] dark:bg-[#0B1120] dark:text-[#F8FAFC]"
          >
            <option value="">All categories</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>{category.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="course-discovery-sort" className="mb-1.5 block text-sm font-bold text-[#0B1120] dark:text-[#F8FAFC]">
            Sort
          </label>
          <select
            id="course-discovery-sort"
            value={sort}
            onChange={(e) => {
              setSort(e.target.value);
              setPage(1);
            }}
            className="w-full rounded-xl border border-[#38BDF8]/40 bg-white px-3.5 py-2.5 text-sm text-[#0B1120] outline-none focus:ring-2 focus:ring-[#2563EB] dark:bg-[#0B1120] dark:text-[#F8FAFC]"
          >
            <option value="newest">Newest</option>
            <option value="priceAsc">Price: low to high</option>
            <option value="priceDesc">Price: high to low</option>
            <option value="titleAsc">Title: A to Z</option>
            <option value="titleDesc">Title: Z to A</option>
          </select>
        </div>
      </div>

      {loading ? (
        <p role="status" className="text-[#0B1120]/70 font-medium">Loading courses...</p>
      ) : error ? (
        <p role="alert" className="text-[#2563EB] font-semibold">{error}</p>
      ) : courses.length === 0 ? (
        <p className="text-[#0B1120]/70 font-medium">
          {search || categoryId ? "No courses match your filters." : "No published courses available yet."}
        </p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
      {courses.map((course, index) => (
        <Link
          href={`/courses/${course.id}`}
          key={course.id}
          className="group flex flex-col justify-between bg-[#F8FAFC] dark:bg-[#172554] rounded-2xl p-6 shadow-md hover:shadow-xl hover:-translate-y-1 transition-all duration-200"
        >
          <div>
            {course.thumbnail && (
              <div className="mb-5 overflow-hidden rounded-xl bg-[#38BDF8]/20 shadow-sm">
                <img
                  src={course.thumbnail}
                  alt={course.title}
                  className="w-full h-44 object-cover group-hover:scale-105 transition-transform duration-300"
                />
              </div>
            )}

            <div className="flex items-center justify-between gap-2 mb-3">
              <span className="inline-block px-3 py-1 rounded-full bg-[#38BDF8]/30 dark:bg-[#0B1120] text-[#0B1120] dark:text-[#38BDF8] text-xs font-bold tracking-wide">
                {course.category?.name ?? "CODES-PLATFORM"}
              </span>
              <span className="text-xs font-extrabold text-[#2563EB] dark:text-[#38BDF8]">
                {String(index + 1).padStart(2, "0")}
              </span>
            </div>

            <h3 className="text-xl font-bold text-[#0B1120] dark:text-[#F8FAFC] mb-2 group-hover:text-[#2563EB] dark:group-hover:text-[#38BDF8] transition-colors">
              {course.title}
            </h3>

            <p className="text-sm text-[#0B1120]/75 dark:text-[#F8FAFC]/80 leading-relaxed line-clamp-3 mb-6">
              {course.description ?? "Explore this course and start learning."}
            </p>
          </div>

          <div className="flex items-center justify-between pt-4 mt-auto">
            <span className="text-sm font-bold text-[#2563EB] dark:text-[#38BDF8] group-hover:translate-x-1 transition-transform">
              View Course →
            </span>
            <strong className="text-lg font-extrabold text-[#0B1120] dark:text-[#F8FAFC]">
              ₹{Number(course.price).toLocaleString("en-IN")}
            </strong>
          </div>
        </Link>
      ))}
        </div>
      )}

      {pagination.totalPages > 1 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#F8FAFC] dark:bg-[#172554] px-4 py-3">
          <p className="text-sm text-[#475569] dark:text-[#CBD5E1]">
            Page {pagination.page} of {pagination.totalPages} · {pagination.total} courses
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={pagination.page <= 1}
              onClick={() => setPage(pagination.page - 1)}
              className="rounded-lg bg-[#E2E8F0] px-3 py-2 text-sm font-bold text-[#0B1120] disabled:opacity-50 dark:bg-[#0B1120] dark:text-[#F8FAFC]"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => setPage(pagination.page + 1)}
              className="rounded-lg bg-[#2563EB] px-3 py-2 text-sm font-bold text-white disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
