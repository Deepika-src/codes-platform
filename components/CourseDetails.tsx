
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "../context/AuthContext";

type Lesson = {
  id: string;
  title: string;
  description: string | null;
  duration: number | null;
  order: number;
};

type Course = {
  id: string;
  title: string;
  description: string | null;
  price: number;
  thumbnail: string | null;
  category: {
    name: string;
  } | null;
  lessons: Lesson[];
};

type PublicReview = {
  id: string;
  rating: number;
  comment: string | null;
  createdAt: string;
  user: { name: string };
};

type ReviewSummary = {
  averageRating: number;
  reviewCount: number;
  reviews: PublicReview[];
};

type MyReview = {
  id: string;
  rating: number;
  comment: string | null;
};

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000";

async function parseJsonOrNull<T>(response: Response): Promise<T | null> {
  const text = await response.text();
  return text ? (JSON.parse(text) as T) : null;
}

export default function CourseDetails({
  courseId,
}: {
  courseId: string;
}) {
  const { user, token } = useAuth();
  const router = useRouter();
  const [course, setCourse] = useState<Course | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [isEnrolled, setIsEnrolled] = useState(false);
  const [enrolling, setEnrolling] = useState(false);
  const [enrollMessage, setEnrollMessage] = useState("");
  const [reviewSummary, setReviewSummary] = useState<ReviewSummary>({
    averageRating: 0,
    reviewCount: 0,
    reviews: [],
  });
  const [myReview, setMyReview] = useState<MyReview | null>(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");
  const [reviewSaving, setReviewSaving] = useState(false);
  const [reviewMessage, setReviewMessage] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function fetchCourse() {
      try {
        const response = await fetch(
          `${API_URL}/courses/published/${courseId}`,
          { signal: controller.signal }
        );

        if (response.status === 404) {
          throw new Error("This course is unavailable.");
        }

        if (!response.ok) {
          throw new Error("Unable to load course details.");
        }

        const data: Course = await response.json();
        setCourse(data);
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

    fetchCourse();

    return () => controller.abort();
  }, [courseId]);

  useEffect(() => {
    if (!token || !courseId) return;

    async function checkEnrollment() {
      try {
        const res = await fetch(
          `${API_URL}/enrollments/my-courses`,
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );
        if (!res.ok) return;
        const enrollments: Array<{ courseId: string }> = await res.json();
        const enrolled = enrollments.some((e) => e.courseId === courseId);
        setIsEnrolled(enrolled);
      } catch {
        // ignore silent check error
      }
    }

    checkEnrollment();
  }, [token, courseId]);

  useEffect(() => {
    if (!courseId) return;

    async function fetchReviews() {
      try {
        const response = await fetch(
          `${API_URL}/course-reviews/public/course/${courseId}`
        );
        if (!response.ok) return;
        const data: ReviewSummary = await response.json();
        setReviewSummary(data);
      } catch {
        setReviewMessage("Unable to load course reviews.");
      }
    }

    fetchReviews();
  }, [courseId]);

  useEffect(() => {
    if (
      !token ||
      !courseId ||
      user?.role !== "STUDENT" ||
      !isEnrolled
    ) {
      return;
    }

    async function fetchMyReview() {
      try {
        const response = await fetch(
          `${API_URL}/course-reviews/course/${courseId}/my-review`,
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );
        if (!response.ok) return;
        const data = await parseJsonOrNull<MyReview>(response);
        setMyReview(data);
        if (data) {
          setReviewRating(data.rating);
          setReviewComment(data.comment ?? "");
        }
      } catch {
        setReviewMessage("Unable to load your review.");
      }
    }

    fetchMyReview();
  }, [token, courseId, user?.role, isEnrolled]);

  const handleEnrollClick = async () => {
    if (!course) return;
    setEnrollMessage("");

    if (!user || !token) {
      router.push("/login");
      return;
    }

    if (isEnrolled) {
      router.push(`/courses/${course.id}/learn`);
      return;
    }

    // Paid course -> go to checkout with courseId
    if (Number(course.price) > 0) {
      router.push(`/checkout?courseId=${course.id}`);
      return;
    }

    // Free course -> enroll directly
    setEnrolling(true);
    try {
      const res = await fetch(`${API_URL}/enrollments`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ courseId: course.id }),
      });

      const data = await res.json();
      if (!res.ok) {
        setEnrollMessage(data.message || "Enrollment failed.");
      } else {
        setIsEnrolled(true);
        setEnrollMessage("Enrolled successfully!");
      }
    } catch {
      setEnrollMessage("Network error while enrolling.");
    } finally {
      setEnrolling(false);
    }
  };

  const loadPublicReviews = async () => {
    const response = await fetch(
      `${API_URL}/course-reviews/public/course/${courseId}`
    );
    if (response.ok) {
      setReviewSummary(await response.json());
    }
  };

  const handleReviewSubmit = async () => {
    if (!token || !course || user?.role !== "STUDENT") return;

    setReviewSaving(true);
    setReviewMessage("");
    try {
      const response = await fetch(
        myReview
          ? `${API_URL}/course-reviews/${myReview.id}`
          : `${API_URL}/course-reviews`,
        {
          method: myReview ? "PATCH" : "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            ...(myReview ? {} : { courseId: course.id }),
            rating: reviewRating,
            comment: reviewComment.trim() || undefined,
          }),
        }
      );
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || "Unable to save review.");
      }
      setMyReview(data);
      setReviewMessage(myReview ? "Review updated." : "Review submitted.");
      await loadPublicReviews();
    } catch (err) {
      setReviewMessage(
        err instanceof Error ? err.message : "Unable to save review."
      );
    } finally {
      setReviewSaving(false);
    }
  };

  const handleReviewDelete = async () => {
    if (!token || !myReview) return;

    setReviewSaving(true);
    setReviewMessage("");
    try {
      const response = await fetch(
        `${API_URL}/course-reviews/${myReview.id}`,
        {
          method: "DELETE",
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      if (!response.ok) {
        throw new Error("Unable to delete review.");
      }
      setMyReview(null);
      setReviewRating(5);
      setReviewComment("");
      setReviewMessage("Review deleted.");
      await loadPublicReviews();
    } catch (err) {
      setReviewMessage(
        err instanceof Error ? err.message : "Unable to delete review."
      );
    } finally {
      setReviewSaving(false);
    }
  };

  if (loading) {
    return <main className="course-details-page"><p>Loading course details...</p></main>;
  }

  if (error || !course) {
    return (
      <main className="max-w-7xl mx-auto px-6 py-16 text-center text-[#2563EB] font-semibold">
        <p role="alert">{error || "Course not found."}</p>
      </main>
    );
  }

  return (
    <main className="bg-[#F8FAFC] dark:bg-[#0B1120] text-[#0B1120] dark:text-[#F8FAFC] transition-colors">
      <section className="max-w-7xl mx-auto px-6 py-12 md:py-16 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        <div className="lg:col-span-7">
          <span className="inline-block px-3.5 py-1 rounded-full bg-[#38BDF8]/30 dark:bg-[#172554] text-[#0B1120] dark:text-[#38BDF8] text-xs font-extrabold tracking-wide mb-4 shadow-sm">
            {course.category?.name ?? "CODES-PLATFORM"}
          </span>

          <h1 className="text-3xl md:text-5xl font-extrabold text-[#0B1120] dark:text-[#F8FAFC] leading-tight mb-4">
            {course.title}
          </h1>

          <p className="text-base md:text-lg text-[#0B1120]/80 dark:text-[#F8FAFC]/80 leading-relaxed mb-8">
            {course.description ?? "Explore this course and start learning."}
          </p>

          <a
            href="#curriculum"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#38BDF8]/30 dark:bg-[#172554] text-[#0B1120] dark:text-[#F8FAFC] font-bold text-sm shadow-md hover:shadow-lg transition"
          >
            Explore Curriculum →
          </a>
        </div>

        <div className="lg:col-span-5 bg-[#F8FAFC] dark:bg-[#172554] rounded-2xl overflow-hidden shadow-xl">
          {course.thumbnail ? (
            <img
              src={course.thumbnail}
              alt={course.title}
              className="w-full h-56 object-cover"
            />
          ) : (
            <div className="w-full h-56 bg-[#2563EB] text-[#F8FAFC] flex items-center justify-center font-extrabold text-lg tracking-wider">
              CODES-PLATFORM
            </div>
          )}

          <div className="p-6">
            <span className="block text-xs font-bold uppercase tracking-wider text-[#0B1120]/60">
              Course Price
            </span>
            <strong className="block text-3xl font-extrabold text-[#0B1120] mt-1">
              ₹{Number(course.price).toLocaleString("en-IN")}
            </strong>
            <p className="text-sm text-[#0B1120]/75 mt-1">
              {course.lessons.length} published lessons
            </p>

            <button
              type="button"
              onClick={handleEnrollClick}
              disabled={enrolling}
              className="w-full mt-5 py-3.5 rounded-xl bg-[#2563EB] text-[#F8FAFC] font-bold text-base shadow-md hover:shadow-lg hover:bg-[#0B1120] transition cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {enrolling
                ? "Enrolling..."
                : isEnrolled
                ? "Go to Course →"
                : Number(course.price) > 0
                ? "Buy Now & Enroll →"
                : "Enroll for Free →"}
            </button>

            {enrollMessage && (
              <p
                className={`mt-3 text-sm font-semibold ${
                  isEnrolled ? "text-[#2563EB]" : "text-[#0B1120]"
                }`}
              >
                {enrollMessage}
              </p>
            )}
          </div>
        </div>
      </section>

      <section className="max-w-5xl mx-auto px-6 py-12 md:py-16" id="curriculum">
        <span className="inline-block px-3.5 py-1 rounded-full bg-[#38BDF8] text-[#0B1120] text-xs font-extrabold tracking-widest uppercase mb-3 shadow-sm">
          START LEARNING
        </span>
        <h2 className="text-2xl md:text-3xl font-extrabold text-[#0B1120] mb-2">
          Course Curriculum
        </h2>
        <p className="text-[#0B1120]/75 mb-8">
          Explore the lessons included in this course.
        </p>

        {course.lessons.length === 0 ? (
          <div className="p-8 rounded-2xl bg-[#38BDF8]/40 text-center shadow-md">
            <h3 className="text-lg font-bold text-[#0B1120] mb-2">Lessons coming soon!</h3>
            <p className="text-sm text-[#0B1120]/75">
              The instructor is preparing the course lessons. Please check back later.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {course.lessons.map((lesson, index) => (
              <details
                className="group bg-[#F8FAFC] rounded-2xl p-5 shadow-md hover:shadow-lg transition"
                key={lesson.id}
              >
                <summary className="flex items-center justify-between cursor-pointer font-bold text-[#0B1120] list-none">
                  <span>
                    {String(index + 1).padStart(2, "0")}. {lesson.title}
                  </span>
                  <span className="text-[#2563EB] text-lg font-extrabold group-open:rotate-45 transition-transform">
                    +
                  </span>
                </summary>

                <div className="mt-3 pt-3 text-sm text-[#0B1120]/80 space-y-2">
                  <p>
                    {lesson.description ?? "No lesson description available."}
                  </p>
                  {lesson.duration !== null && (
                    <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#38BDF8] text-[#0B1120] text-xs font-semibold">
                      {lesson.duration} minutes
                    </span>
                  )}
                </div>
              </details>
            ))}
          </div>
        )}
      </section>

      <section className="max-w-5xl mx-auto px-6 py-12 md:py-16">
        <h2 className="text-2xl md:text-3xl font-extrabold text-[#0B1120] mb-2">
          Course Reviews
        </h2>
        <p className="text-[#0B1120]/75 mb-6">
          {reviewSummary.reviewCount > 0
            ? `${reviewSummary.averageRating.toFixed(1)} average from ${reviewSummary.reviewCount} review${reviewSummary.reviewCount === 1 ? "" : "s"}`
            : "No reviews yet."}
        </p>

        {reviewSummary.reviews.length > 0 && (
          <div className="space-y-3 mb-8">
            {reviewSummary.reviews.map((review) => (
              <article key={review.id} className="bg-[#F8FAFC] rounded-2xl p-5 shadow-md">
                <div className="font-bold text-[#0B1120]">
                  {review.user.name} — {review.rating}/5
                </div>
                {review.comment && (
                  <p className="mt-2 text-[#0B1120]/75">{review.comment}</p>
                )}
              </article>
            ))}
          </div>
        )}

        {user?.role === "STUDENT" && isEnrolled && (
          <div className="bg-[#F8FAFC] rounded-2xl p-6 shadow-md">
            <h3 className="text-lg font-bold text-[#0B1120] mb-4">
              {myReview ? "Update your review" : "Write a review"}
            </h3>
            <label className="block text-sm font-semibold text-[#0B1120] mb-2">
              Rating
              <select
                value={reviewRating}
                onChange={(event) => setReviewRating(Number(event.target.value))}
                className="block mt-1 w-full p-3 rounded-xl border border-[#2563EB]/30"
              >
                {[5, 4, 3, 2, 1].map((rating) => (
                  <option key={rating} value={rating}>
                    {rating} / 5
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-sm font-semibold text-[#0B1120] mt-4 mb-2">
              Comment
              <textarea
                value={reviewComment}
                onChange={(event) => setReviewComment(event.target.value)}
                maxLength={2000}
                rows={4}
                className="block mt-1 w-full p-3 rounded-xl border border-[#2563EB]/30"
              />
            </label>
            <div className="flex gap-3 flex-wrap mt-4">
              <button
                type="button"
                disabled={reviewSaving}
                onClick={handleReviewSubmit}
                className="px-5 py-3 rounded-xl bg-[#2563EB] text-[#F8FAFC] font-bold disabled:opacity-60"
              >
                {reviewSaving ? "Saving..." : myReview ? "Update Review" : "Submit Review"}
              </button>
              {myReview && (
                <button
                  type="button"
                  disabled={reviewSaving}
                  onClick={handleReviewDelete}
                  className="px-5 py-3 rounded-xl bg-[#0B1120] text-[#F8FAFC] font-bold disabled:opacity-60"
                >
                  Delete Review
                </button>
              )}
            </div>
            {reviewMessage && (
              <p className="mt-3 text-sm font-semibold text-[#2563EB]">
                {reviewMessage}
              </p>
            )}
          </div>
        )}
      </section>
    </main>
  );
}
