"use client";

import { useEffect, useRef, useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import Swal from "sweetalert2";
import { useAuth } from "../../context/AuthContext";

interface Category {
    id: string;
    name: string;
    description?: string | null;
    _count?: { courses: number };
}

interface Course {
    id: string;
    title: string;
    description?: string | null;
    price: number;
    isPublished: boolean;
    categoryId: string;
    thumbnail?: string | null;
    category?: { id: string; name: string } | null;
}

interface Lesson {
    id: string;
    title: string;
    description: string | null;
    videoUrl: string | null;
    duration: number;
    order: number;
    isPublished: boolean;
}

interface AdminUser {
    id: string;
    name: string;
    email: string;
    role: "STUDENT" | "ADMIN";
    createdAt: string;
}

interface Enrollment {
    id: string;
    status: "ACTIVE" | "COMPLETED" | "CANCELLED";
    enrolledAt: string;
    user: { id: string; name: string; email: string };
    course: { id: string; title: string };
}

interface Payment {
    id: string;
    amount: number | string;
    currency: string;
    status: "PENDING" | "SUCCESS" | "FAILED" | "REFUNDED";
    providerOrderId: string | null;
    providerPaymentId: string | null;
    createdAt: string;
    user: { id: string; name: string; email: string };
    course: { id: string; title: string };
}

interface Pagination {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
}

interface Option {
    id: string;
    name?: string;
    title?: string;
}

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000";
const MAX_THUMBNAIL_SIZE = 5 * 1024 * 1024;
const ALLOWED_THUMBNAIL_TYPES = ["image/jpeg", "image/png", "image/webp"];

function PaginationControls({
    pagination,
    onPageChange,
}: {
    pagination: Pagination;
    onPageChange: (page: number) => void;
}) {
    if (pagination.totalPages <= 1) return null;

    return (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#38BDF8]/30 bg-white px-4 py-3 dark:bg-[#0B1120]">
            <p className="text-sm text-[#475569] dark:text-[#CBD5E1]">
                Page {pagination.page} of {pagination.totalPages} · {pagination.total} results
            </p>
            <div className="flex gap-2">
                <button
                    type="button"
                    disabled={pagination.page <= 1}
                    onClick={() => onPageChange(pagination.page - 1)}
                    className="rounded-lg bg-[#E2E8F0] px-3 py-2 text-sm font-bold text-[#0B1120] disabled:opacity-50 dark:bg-[#172554] dark:text-[#F8FAFC]"
                >
                    Previous
                </button>
                <button
                    type="button"
                    disabled={pagination.page >= pagination.totalPages}
                    onClick={() => onPageChange(pagination.page + 1)}
                    className="rounded-lg bg-[#2563EB] px-3 py-2 text-sm font-bold text-white disabled:opacity-50"
                >
                    Next
                </button>
            </div>
        </div>
    );
}

const getErrorMessage = (data: { message?: unknown }, fallback: string) => {
    if (typeof data.message === "string") return data.message;
    if (Array.isArray(data.message)) return data.message.map(String).join(", ");
    return fallback;
};

export default function AdminDashboardPage() {
    const { user, token, loading: authLoading } = useAuth();
    const router = useRouter();

    const [activeTab, setActiveTab] = useState<"overview" | "categories" | "courses" | "users" | "enrollments" | "payments" | "lessons">("overview");
    const [categories, setCategories] = useState<Category[]>([]);
    const [courses, setCourses] = useState<Course[]>([]);
    const [users, setUsers] = useState<AdminUser[]>([]);
    const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
    const [payments, setPayments] = useState<Payment[]>([]);
    const [categoryOptions, setCategoryOptions] = useState<Option[]>([]);
    const [courseOptions, setCourseOptions] = useState<Option[]>([]);
    const [totalUsers, setTotalUsers] = useState(0);
    const [totalCourses, setTotalCourses] = useState(0);
    const [totalCategories, setTotalCategories] = useState(0);
    const [totalEnrollments, setTotalEnrollments] = useState(0);
    const [totalPayments, setTotalPayments] = useState(0);
    const [categoryPage, setCategoryPage] = useState(1);
    const [categorySearch, setCategorySearch] = useState("");
    const [categoryPagination, setCategoryPagination] = useState<Pagination>({ total: 0, page: 1, limit: 10, totalPages: 0 });
    const [coursePage, setCoursePage] = useState(1);
    const [courseSearch, setCourseSearch] = useState("");
    const [courseCategory, setCourseCategory] = useState("");
    const [courseSort, setCourseSort] = useState("newest");
    const [coursePagination, setCoursePagination] = useState<Pagination>({ total: 0, page: 1, limit: 10, totalPages: 0 });
    const [userPage, setUserPage] = useState(1);
    const [userSearch, setUserSearch] = useState("");
    const [userRole, setUserRole] = useState("");
    const [userPagination, setUserPagination] = useState<Pagination>({ total: 0, page: 1, limit: 10, totalPages: 0 });
    const [enrollmentPage, setEnrollmentPage] = useState(1);
    const [enrollmentSearch, setEnrollmentSearch] = useState("");
    const [enrollmentStatus, setEnrollmentStatus] = useState("");
    const [enrollmentPagination, setEnrollmentPagination] = useState<Pagination>({ total: 0, page: 1, limit: 10, totalPages: 0 });
    const [paymentPage, setPaymentPage] = useState(1);
    const [paymentSearch, setPaymentSearch] = useState("");
    const [paymentStatus, setPaymentStatus] = useState("");
    const [paymentPagination, setPaymentPagination] = useState<Pagination>({ total: 0, page: 1, limit: 10, totalPages: 0 });
    const [message, setMessage] = useState("");
    const [messageType, setMessageType] = useState<"success" | "error">("success");
    const [adminDataLoading, setAdminDataLoading] = useState(true);
    const [adminDataError, setAdminDataError] = useState("");
    const [savingCategory, setSavingCategory] = useState(false);
    const [deletingCategoryId, setDeletingCategoryId] = useState<string | null>(null);
    const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null);
    const [savingCourse, setSavingCourse] = useState(false);
    const [deletingCourseId, setDeletingCourseId] = useState<string | null>(null);
    const [publishingCourseId, setPublishingCourseId] = useState<string | null>(null);
    const [editingCourseId, setEditingCourseId] = useState<string | null>(null);

    // Category form
    const [catName, setCatName] = useState("");
    const [catDescription, setCatDescription] = useState("");

    // Course form
    const [courseTitle, setCourseTitle] = useState("");
    const [courseDesc, setCourseDesc] = useState("");
    const [coursePrice, setCoursePrice] = useState("0");
    const [courseThumbnail, setCourseThumbnail] = useState("");
    const [courseThumbnailFile, setCourseThumbnailFile] = useState<File | null>(null);
    const [courseThumbnailPreview, setCourseThumbnailPreview] = useState("");
    const [uploadingCourseThumbnail, setUploadingCourseThumbnail] = useState(false);
    const [courseCategoryId, setCourseCategoryId] = useState("");
    const courseThumbnailInputRef = useRef<HTMLInputElement>(null);

    // Lesson form
    const [selectedCourseId, setSelectedCourseId] = useState("");
    const [lessons, setLessons] = useState<Lesson[]>([]);
    const [lessonsLoading, setLessonsLoading] = useState(false);
    const [lessonError, setLessonError] = useState("");
    const [lessonSuccess, setLessonSuccess] = useState("");
    const [editingLessonId, setEditingLessonId] = useState<string | null>(null);
    const [lessonTitle, setLessonTitle] = useState("");
    const [lessonDescription, setLessonDescription] = useState("");
    const [lessonVideoUrl, setLessonVideoUrl] = useState("");
    const [lessonDuration, setLessonDuration] = useState("0");
    const [lessonOrder, setLessonOrder] = useState("1");
    const [lessonPublished, setLessonPublished] = useState(false);

    useEffect(() => {
        if (!authLoading && (!user || user.role !== "ADMIN")) {
            router.push(user ? "/dashboard" : "/login");
        }
    }, [authLoading, user, router]);

    useEffect(() => {
        return () => {
            if (courseThumbnailPreview.startsWith("blob:")) {
                URL.revokeObjectURL(courseThumbnailPreview);
            }
        };
    }, [courseThumbnailPreview]);

    const loadAdminData = async () => {
        if (!token) return;

        setAdminDataLoading(true);
        setAdminDataError("");
        try {
            const categoryParams = new URLSearchParams({ page: String(categoryPage), limit: "10", search: categorySearch });
            const courseParams = new URLSearchParams({ page: String(coursePage), limit: "10", search: courseSearch, sort: courseSort });
            const userParams = new URLSearchParams({ page: String(userPage), limit: "10", search: userSearch });
            const enrollmentParams = new URLSearchParams({ page: String(enrollmentPage), limit: "10", search: enrollmentSearch });
            const paymentParams = new URLSearchParams({ page: String(paymentPage), limit: "10", search: paymentSearch });
            if (courseCategory) courseParams.set("categoryId", courseCategory);
            if (userRole) userParams.set("role", userRole);
            if (enrollmentStatus) enrollmentParams.set("status", enrollmentStatus);
            if (paymentStatus) paymentParams.set("status", paymentStatus);

            const [catRes, courseRes, userRes, enrollRes, paymentRes, catOptionRes, courseOptionRes] = await Promise.all([
                fetch(`${API_URL}/categories?${categoryParams}`, { headers: { Authorization: `Bearer ${token}` } }),
                fetch(`${API_URL}/courses?${courseParams}`, { headers: { Authorization: `Bearer ${token}` } }),
                fetch(`${API_URL}/users?${userParams}`, { headers: { Authorization: `Bearer ${token}` } }),
                fetch(`${API_URL}/enrollments?${enrollmentParams}`, { headers: { Authorization: `Bearer ${token}` } }),
                fetch(`${API_URL}/payments?${paymentParams}`, { headers: { Authorization: `Bearer ${token}` } }),
                fetch(`${API_URL}/categories/options`, { headers: { Authorization: `Bearer ${token}` } }),
                fetch(`${API_URL}/courses/options`, { headers: { Authorization: `Bearer ${token}` } }),
            ]);

            const [catData, courseData, userData, enrollmentData, paymentData, catOptionData, courseOptionData] = await Promise.all([
                catRes.json(),
                courseRes.json(),
                userRes.json(),
                enrollRes.json(),
                paymentRes.json(),
                catOptionRes.json(),
                courseOptionRes.json(),
            ]);

            if (!catRes.ok) throw new Error(getErrorMessage(catData, "Failed to load categories."));
            if (!courseRes.ok) throw new Error(getErrorMessage(courseData, "Failed to load courses."));
            if (!userRes.ok) throw new Error(getErrorMessage(userData, "Failed to load users."));
            if (!enrollRes.ok) throw new Error(getErrorMessage(enrollmentData, "Failed to load enrollments."));
            if (!paymentRes.ok) throw new Error(getErrorMessage(paymentData, "Failed to load payments."));
            if (!catOptionRes.ok) throw new Error(getErrorMessage(catOptionData, "Failed to load category options."));
            if (!courseOptionRes.ok) throw new Error(getErrorMessage(courseOptionData, "Failed to load course options."));

            const cats = Array.isArray(catData) ? catData : catData.data || [];
            const crs = Array.isArray(courseData) ? courseData : courseData.data || [];
            const usr = Array.isArray(userData) ? userData : userData.data || [];
            const enr = Array.isArray(enrollmentData) ? enrollmentData : enrollmentData.data || [];
            const pay = Array.isArray(paymentData) ? paymentData : paymentData.data || [];
            setCategories(cats);
            setCourses(crs);
            setUsers(usr);
            setEnrollments(enr);
            setPayments(pay);
            setCategoryOptions(Array.isArray(catOptionData) ? catOptionData : []);
            setCourseOptions(Array.isArray(courseOptionData) ? courseOptionData : []);
            setCategoryPagination(catData.pagination || { total: cats.length, page: categoryPage, limit: 10, totalPages: 1 });
            setCoursePagination(courseData.pagination || { total: crs.length, page: coursePage, limit: 10, totalPages: 1 });
            setUserPagination(userData.pagination || { total: usr.length, page: userPage, limit: 10, totalPages: 1 });
            setEnrollmentPagination(enrollmentData.pagination || { total: enr.length, page: enrollmentPage, limit: 10, totalPages: 1 });
            setPaymentPagination(paymentData.pagination || { total: pay.length, page: paymentPage, limit: 10, totalPages: 1 });
            setTotalUsers(userData.pagination?.total ?? usr.length);
            setTotalCourses(courseData.pagination?.total ?? crs.length);
            setTotalCategories(catData.pagination?.total ?? cats.length);
            setTotalEnrollments(enrollmentData.pagination?.total ?? enr.length);
            setTotalPayments(paymentData.pagination?.total ?? pay.length);
        } catch (error) {
            setAdminDataError(error instanceof Error ? error.message : "Failed to load admin data.");
        } finally {
            setAdminDataLoading(false);
        }
    };

    useEffect(() => {
        if (token && user?.role === "ADMIN") {
            loadAdminData();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [
        token,
        user?.role,
        categoryPage,
        categorySearch,
        coursePage,
        courseSearch,
        courseCategory,
        courseSort,
        userPage,
        userSearch,
        userRole,
        enrollmentPage,
        enrollmentSearch,
        enrollmentStatus,
        paymentPage,
        paymentSearch,
        paymentStatus,
    ]);

    const resetCategoryForm = () => {
        setEditingCategoryId(null);
        setCatName("");
        setCatDescription("");
    };

    const handleEditCategory = (category: Category) => {
        setEditingCategoryId(category.id);
        setCatName(category.name);
        setCatDescription(category.description || "");
        setMessage("");
    };

    const handleSaveCategory = async (e: FormEvent) => {
        e.preventDefault();
        if (!token) return;
        setMessage("");
        setSavingCategory(true);

        try {
            const res = await fetch(
                editingCategoryId
                    ? `${API_URL}/categories/${editingCategoryId}`
                    : `${API_URL}/categories`,
                {
                    method: editingCategoryId ? "PATCH" : "POST",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`,
                    },
                    body: JSON.stringify({
                        name: catName.trim(),
                        description: catDescription.trim(),
                    }),
                }
            );
            const data = await res.json();

            if (!res.ok) throw new Error(getErrorMessage(data, "Failed to save category."));

            setMessage(editingCategoryId ? "Category updated successfully." : "Category created successfully.");
            setMessageType("success");
            resetCategoryForm();
            await loadAdminData();
        } catch (error) {
            setMessage(error instanceof Error ? error.message : "Failed to save category.");
            setMessageType("error");
        } finally {
            setSavingCategory(false);
        }
    };

    const handleDeleteCategory = async (category: Category) => {
        if (!token || adminDataLoading || adminDataError) return;
        const linkedCourseCount = courses.filter(
            (course) => course.categoryId === category.id || course.category?.id === category.id
        ).length;

        if (linkedCourseCount > 0) {
            setMessage(
                `Cannot delete "${category.name}" while ${linkedCourseCount} course${linkedCourseCount === 1 ? " is" : "s are"} assigned to it. Reassign or delete those courses first.`
            );
            setMessageType("error");
            return;
        }

        if (!window.confirm(`Delete category "${category.name}"? This cannot be undone.`)) return;

        setDeletingCategoryId(category.id);
        setMessage("");
        try {
            const res = await fetch(`${API_URL}/categories/${category.id}`, {
                method: "DELETE",
                headers: { Authorization: `Bearer ${token}` },
            });
            const data = await res.json();

            if (!res.ok) throw new Error(getErrorMessage(data, "Failed to delete category."));

            setMessage(`Category "${category.name}" deleted successfully.`);
            setMessageType("success");
            if (editingCategoryId === category.id) resetCategoryForm();
            await loadAdminData();
        } catch (error) {
            setMessage(error instanceof Error ? error.message : "Failed to delete category.");
            setMessageType("error");
        } finally {
            setDeletingCategoryId(null);
        }
    };

    const resetCourseForm = () => {
        setEditingCourseId(null);
        setCourseTitle("");
        setCourseDesc("");
        setCoursePrice("0");
        setCourseThumbnail("");
        setCourseThumbnailFile(null);
        setCourseThumbnailPreview("");
        setCourseCategoryId("");
        if (courseThumbnailInputRef.current) {
            courseThumbnailInputRef.current.value = "";
        }
    };

    const handleEditCourse = (course: Course) => {
        setEditingCourseId(course.id);
        setCourseTitle(course.title);
        setCourseDesc(course.description || "");
        setCoursePrice(String(course.price));
        setCourseThumbnail(course.thumbnail || "");
        setCourseThumbnailFile(null);
        setCourseThumbnailPreview(course.thumbnail || "");
        setCourseCategoryId(course.categoryId || course.category?.id || "");
        if (courseThumbnailInputRef.current) {
            courseThumbnailInputRef.current.value = "";
        }
        setMessage("");
    };

    const handleCourseThumbnailFileChange = (file: File | undefined) => {
        if (!file) return;

        if (!ALLOWED_THUMBNAIL_TYPES.includes(file.type)) {
            setMessage("Thumbnail must be a JPG, PNG, or WEBP image.");
            setMessageType("error");
            if (courseThumbnailInputRef.current) {
                courseThumbnailInputRef.current.value = "";
            }
            return;
        }

        if (file.size > MAX_THUMBNAIL_SIZE) {
            setMessage("Thumbnail must be 5 MB or smaller.");
            setMessageType("error");
            if (courseThumbnailInputRef.current) {
                courseThumbnailInputRef.current.value = "";
            }
            return;
        }

        setCourseThumbnailFile(file);
        setCourseThumbnailPreview(URL.createObjectURL(file));
        setMessage("");
    };

    const handleSaveCourse = async (e: FormEvent) => {
        e.preventDefault();
        if (!token) return;
        setMessage("");
        const price = Number(coursePrice);
        if (!courseTitle.trim() || courseTitle.trim().length > 150) {
            setMessage("Course title is required and must be 150 characters or fewer.");
            setMessageType("error");
            return;
        }
        if (courseDesc.length > 2000) {
            setMessage("Course description must be 2,000 characters or fewer.");
            setMessageType("error");
            return;
        }
        if (!Number.isFinite(price) || price < 0) {
            setMessage("Enter a valid non-negative course price.");
            setMessageType("error");
            return;
        }
        if (!courseCategoryId || !categoryOptions.some((category) => category.id === courseCategoryId)) {
            setMessage("Select a valid category for this course.");
            setMessageType("error");
            return;
        }
        if (courseThumbnail.trim().length > 500) {
            setMessage("Course thumbnail must be 500 characters or fewer.");
            setMessageType("error");
            return;
        }

        setSavingCourse(true);
        try {
            let thumbnail = courseThumbnail.trim();

            if (courseThumbnailFile) {
                setUploadingCourseThumbnail(true);
                const formData = new FormData();
                formData.append("thumbnail", courseThumbnailFile);

                const uploadRes = await fetch(`${API_URL}/courses/thumbnail`, {
                    method: "POST",
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                    body: formData,
                });
                const uploadData = await uploadRes.json();

                if (!uploadRes.ok) {
                    throw new Error(getErrorMessage(uploadData, "Failed to upload thumbnail."));
                }
                if (typeof uploadData.url !== "string" || !uploadData.url) {
                    throw new Error("Thumbnail upload did not return an image URL.");
                }

                thumbnail = uploadData.url;
                setCourseThumbnail(thumbnail);
                setCourseThumbnailPreview(thumbnail);
                setCourseThumbnailFile(null);
                if (courseThumbnailInputRef.current) {
                    courseThumbnailInputRef.current.value = "";
                }
            }

            const res = await fetch(
                editingCourseId
                    ? `${API_URL}/courses/${editingCourseId}`
                    : `${API_URL}/courses`,
                {
                    method: editingCourseId ? "PATCH" : "POST",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`,
                    },
                    body: JSON.stringify({
                        title: courseTitle.trim(),
                        description: courseDesc.trim(),
                        price,
                        thumbnail,
                        categoryId: courseCategoryId,
                    }),
                }
            );
            const data = await res.json();

            if (!res.ok) throw new Error(getErrorMessage(data, "Failed to save course."));

            setMessage(editingCourseId ? "Course updated successfully." : "Course created successfully.");
            setMessageType("success");
            resetCourseForm();
            await loadAdminData();
        } catch (error) {
            setMessage(error instanceof Error ? error.message : "Failed to save course.");
            setMessageType("error");
        } finally {
            setSavingCourse(false);
            setUploadingCourseThumbnail(false);
        }
    };

    const handleDeleteCourse = async (course: Course) => {
        if (!token) return;
        const confirmed = await Swal.fire({
            title: `Delete "${course.title}"?`,
            text: "Its lessons and enrollments will also be deleted. Existing payments or orders may prevent deletion.",
            icon: "warning",
            showCancelButton: true,
            confirmButtonColor: "#DC2626",
            cancelButtonColor: "#64748B",
            confirmButtonText: "Delete course",
            cancelButtonText: "Cancel",
        });
        if (!confirmed.isConfirmed) return;

        setDeletingCourseId(course.id);
        setMessage("");
        try {
            const res = await fetch(`${API_URL}/courses/${course.id}`, {
                method: "DELETE",
                headers: { Authorization: `Bearer ${token}` },
            });
            const data = await res.json();

            if (!res.ok) throw new Error(getErrorMessage(data, "Failed to delete course."));

            setMessage(`Course "${course.title}" deleted successfully.`);
            setMessageType("success");
            await Swal.fire({
                icon: "success",
                title: "Course deleted",
                text: `"${course.title}" was deleted successfully.`,
                confirmButtonColor: "#2563EB",
            });
            if (editingCourseId === course.id) resetCourseForm();
            if (selectedCourseId === course.id) handleSelectCourse("");
            await loadAdminData();
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : "Failed to delete course.";
            setMessage(errorMessage);
            setMessageType("error");
            await Swal.fire({
                icon: "error",
                title: "Unable to delete course",
                text: errorMessage,
                confirmButtonColor: "#2563EB",
            });
        } finally {
            setDeletingCourseId(null);
        }
    };

    const handleTogglePublish = async (course: Course) => {
        if (!token) return;
        setMessage("");
        setPublishingCourseId(course.id);

        try {
            const res = await fetch(`${API_URL}/courses/${course.id}`, {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({ isPublished: !course.isPublished }),
            });
            const data = await res.json();

            if (!res.ok) throw new Error(getErrorMessage(data, "Failed to update course status."));

            setMessage(`Course "${course.title}" is now ${!course.isPublished ? "Published" : "Draft"}.`);
            setMessageType("success");
            await Swal.fire({
                icon: "success",
                title: !course.isPublished ? "Course published" : "Course unpublished",
                text: `"${course.title}" is now ${!course.isPublished ? "published" : "a draft"}.`,
                confirmButtonColor: "#2563EB",
            });
            await loadAdminData();
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : "Failed to update course status.";
            setMessage(errorMessage);
            setMessageType("error");
            await Swal.fire({
                icon: "error",
                title: "Unable to update course",
                text: errorMessage,
                confirmButtonColor: "#2563EB",
            });
        } finally {
            setPublishingCourseId(null);
        }
    };

    const loadLessons = async (courseId: string) => {
        if (!token || !courseId) {
            setLessons([]);
            return;
        }

        setLessonsLoading(true);
        setLessonError("");
        setLessonSuccess("");

        try {
            const res = await fetch(`${API_URL}/lessons/course/${courseId}`, {
                headers: { Authorization: `Bearer ${token}` },
            });
            const data = await res.json();

            if (!res.ok) {
                throw new Error(data.message || "Failed to load lessons.");
            }

            const lessonList = Array.isArray(data) ? data : [];
            setLessons([...lessonList].sort((a, b) => a.order - b.order));
        } catch (error) {
            setLessons([]);
            setLessonError(error instanceof Error ? error.message : "Failed to load lessons.");
        } finally {
            setLessonsLoading(false);
        }
    };

    useEffect(() => {
        if (activeTab === "lessons" && selectedCourseId) {
            loadLessons(selectedCourseId);
        }
        // eslint-disable-next-line react-hooks-exhaustive-deps
    }, [activeTab, selectedCourseId, token]);

    const resetLessonForm = () => {
        setEditingLessonId(null);
        setLessonTitle("");
        setLessonDescription("");
        setLessonVideoUrl("");
        setLessonDuration("0");
        setLessonOrder(String(lessons.length + 1));
        setLessonPublished(false);
    };

    const handleSelectCourse = (courseId: string) => {
        setSelectedCourseId(courseId);
        resetLessonForm();
    };

    const handleEditLesson = (lesson: Lesson) => {
        setEditingLessonId(lesson.id);
        setLessonTitle(lesson.title);
        setLessonDescription(lesson.description || "");
        setLessonVideoUrl(lesson.videoUrl || "");
        setLessonDuration(String(lesson.duration ?? 0));
        setLessonOrder(String(lesson.order));
        setLessonPublished(Boolean(lesson.isPublished));
        setLessonError("");
        setLessonSuccess("");
    };

    const handleSaveLesson = async (e: FormEvent) => {
        e.preventDefault();
        if (!token || !selectedCourseId || !lessonTitle.trim()) return;

        setLessonError("");
        setLessonSuccess("");

        const payload = {
            title: lessonTitle.trim(),
            description: lessonDescription.trim() || undefined,
            videoUrl: lessonVideoUrl.trim() || undefined,
            duration: Number(lessonDuration),
            order: Number(lessonOrder),
            isPublished: lessonPublished,
        };

        try {
            const res = await fetch(
                editingLessonId
                    ? `${API_URL}/lessons/${editingLessonId}`
                    : `${API_URL}/lessons`,
                {
                    method: editingLessonId ? "PATCH" : "POST",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`,
                    },
                    body: JSON.stringify(
                        editingLessonId
                            ? payload
                            : { ...payload, courseId: selectedCourseId }
                    ),
                }
            );
            const data = await res.json();

            if (!res.ok) {
                throw new Error(data.message || "Failed to save lesson.");
            }

            setLessonSuccess(editingLessonId ? "Lesson updated successfully." : "Lesson created successfully.");
            resetLessonForm();
            await loadLessons(selectedCourseId);
        } catch (error) {
            setLessonError(error instanceof Error ? error.message : "Failed to save lesson.");
        }
    };

    const handleDeleteLesson = async (lesson: Lesson) => {
        if (!token) return;
        if (!window.confirm(`Delete lesson "${lesson.title}"? This action cannot be undone.`)) return;

        setLessonError("");
        setLessonSuccess("");

        try {
            const res = await fetch(`${API_URL}/lessons/${lesson.id}`, {
                method: "DELETE",
                headers: { Authorization: `Bearer ${token}` },
            });
            const data = await res.json();

            if (!res.ok) {
                throw new Error(data.message || "Failed to delete lesson.");
            }

            setLessonSuccess("Lesson deleted successfully.");
            resetLessonForm();
            await loadLessons(selectedCourseId);
        } catch (error) {
            setLessonError(error instanceof Error ? error.message : "Failed to delete lesson.");
        }
    };

    if (authLoading || !user || user.role !== "ADMIN") {
        return (
            <section style={{ padding: "3rem 5%", textAlign: "center", color: "#0D1C42" }}>
                <p>Loading Admin Panel...</p>
            </section>
        );
    }

    return (
        <section style={{ padding: "2.5rem 5%", maxWidth: "1200px", margin: "0 auto" }}>
            <div
                style={{
                    backgroundColor: "#010736",
                    color: "#FCF1D0",
                    padding: "1.75rem 2rem",
                    borderRadius: "12px",
                    marginBottom: "1.5rem",
                }}
            >
                <h1 style={{ margin: 0, fontSize: "1.75rem" }}>Admin Dashboard</h1>
                <p style={{ margin: "0.35rem 0 0", opacity: 0.85 }}>
                    Manage categories, courses, students, and enrollments
                </p>
            </div>

            {adminDataError && (
                <div role="alert" className="mb-5 rounded-xl bg-[#FEE2E2] px-4 py-3 font-semibold text-[#991B1B] dark:bg-[#450A0A] dark:text-[#FECACA]">
                    {adminDataError}
                </div>
            )}

            {message && (
                <div
                    role={messageType === "error" ? "alert" : "status"}
                    className={`mb-5 rounded-xl px-4 py-3 font-semibold ${
                        messageType === "error"
                            ? "bg-[#FEE2E2] text-[#991B1B] dark:bg-[#450A0A] dark:text-[#FECACA]"
                            : "bg-[#DCFCE7] text-[#166534] dark:bg-[#14532D] dark:text-[#DCFCE7]"
                    }`}
                >
                    {message}
                </div>
            )}

            {/* Tabs */}
            <div style={{ display: "flex", gap: "0.75rem", marginBottom: "1.5rem", flexWrap: "wrap" }}>
                {(["overview", "categories", "courses", "users", "enrollments", "payments", "lessons"] as const).map((tab) => (
                    <button
                        key={tab}
                        type="button"
                        onClick={() => setActiveTab(tab)}
                        style={{
                            padding: "0.65rem 1.25rem",
                            borderRadius: "8px",
                            border: "none",
                            cursor: "pointer",
                            fontWeight: 700,
                            textTransform: "capitalize",
                            backgroundColor: activeTab === tab ? "#22396F" : "#e2e8f0",
                            color: activeTab === tab ? "#FCF1D0" : "#0D1C42",
                        }}
                    >
                        {tab}
                    </button>
                ))}
            </div>

            {activeTab === "overview" && (
                <div
                    style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                        gap: "1.25rem",
                    }}
                >
                    {[
                        { label: "Total Users", value: totalUsers },
                        { label: "Total Courses", value: totalCourses },
                        { label: "Total Categories", value: totalCategories },
                        { label: "Total Enrollments", value: totalEnrollments },
                        { label: "Total Payments", value: totalPayments },
                    ].map((stat) => (
                        <div
                            key={stat.label}
                            style={{
                                backgroundColor: "#ffffff",
                                padding: "1.5rem",
                                borderRadius: "12px",
                                border: "1px solid rgba(34, 57, 111, 0.15)",
                                boxShadow: "0 4px 12px rgba(1, 7, 54, 0.06)",
                            }}
                        >
                            <p style={{ margin: 0, color: "#475569", fontSize: "0.95rem" }}>{stat.label}</p>
                            <h2 style={{ margin: "0.5rem 0 0", color: "#0D1C42", fontSize: "2rem" }}>
                                {stat.value}
                            </h2>
                        </div>
                    ))}
                </div>
            )}

            {activeTab === "categories" && (
                <div className="grid gap-6">
                    {adminDataLoading ? (
                        <div role="status" className="rounded-2xl bg-[#F8FAFC] p-8 text-center text-[#475569] dark:bg-[#172554] dark:text-[#F8FAFC]/70">
                            Loading categories...
                        </div>
                    ) : adminDataError ? (
                        <div role="alert" className="rounded-2xl bg-[#FEE2E2] p-5 font-semibold text-[#991B1B] dark:bg-[#450A0A] dark:text-[#FECACA]">
                            Categories are unavailable until the data can be loaded.
                        </div>
                    ) : (
                        <>
                            <form
                                onSubmit={handleSaveCategory}
                                className="grid gap-4 rounded-2xl border border-[#38BDF8]/30 bg-[#F8FAFC] p-5 shadow-sm dark:border-[#38BDF8]/20 dark:bg-[#172554] md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)_auto]"
                            >
                                <div>
                                    <label htmlFor="category-name" className="mb-1.5 block text-sm font-semibold text-[#0B1120] dark:text-[#F8FAFC]">
                                        Category name
                                    </label>
                                    <input
                                        id="category-name"
                                        type="text"
                                        required
                                        maxLength={100}
                                        value={catName}
                                        onChange={(e) => setCatName(e.target.value)}
                                        placeholder="e.g. Web Development"
                                        className="w-full rounded-xl border border-[#38BDF8]/40 bg-white px-3.5 py-2.5 text-sm text-[#0B1120] outline-none focus:ring-2 focus:ring-[#2563EB] dark:bg-[#0B1120] dark:text-[#F8FAFC]"
                                    />
                                </div>
                                <div>
                                    <label htmlFor="category-description" className="mb-1.5 block text-sm font-semibold text-[#0B1120] dark:text-[#F8FAFC]">
                                        Description
                                    </label>
                                    <input
                                        id="category-description"
                                        type="text"
                                        maxLength={500}
                                        value={catDescription}
                                        onChange={(e) => setCatDescription(e.target.value)}
                                        placeholder="Optional category description"
                                        className="w-full rounded-xl border border-[#38BDF8]/40 bg-white px-3.5 py-2.5 text-sm text-[#0B1120] outline-none focus:ring-2 focus:ring-[#2563EB] dark:bg-[#0B1120] dark:text-[#F8FAFC]"
                                    />
                                </div>
                                <div className="flex flex-wrap items-end gap-2">
                                    <button
                                        type="submit"
                                        disabled={savingCategory}
                                        className="rounded-xl bg-[#2563EB] px-5 py-2.5 font-bold text-white transition hover:bg-[#0B1120] disabled:cursor-not-allowed disabled:opacity-60"
                                    >
                                        {savingCategory ? "Saving..." : editingCategoryId ? "Save changes" : "Add category"}
                                    </button>
                                    {editingCategoryId && (
                                        <button
                                            type="button"
                                            onClick={resetCategoryForm}
                                            className="rounded-xl bg-[#E2E8F0] px-5 py-2.5 font-bold text-[#0B1120] transition hover:bg-[#CBD5E1] dark:bg-[#0B1120] dark:text-[#F8FAFC]"
                                        >
                                            Cancel
                                        </button>
                                    )}
                                </div>
                            </form>

                            <div className="rounded-2xl border border-[#38BDF8]/30 bg-[#F8FAFC] p-4 dark:border-[#38BDF8]/20 dark:bg-[#172554]">
                                <label htmlFor="category-search" className="mb-1.5 block text-sm font-semibold text-[#0B1120] dark:text-[#F8FAFC]">
                                    Search categories
                                </label>
                                <input
                                    id="category-search"
                                    type="search"
                                    value={categorySearch}
                                    onChange={(e) => {
                                        setCategorySearch(e.target.value);
                                        setCategoryPage(1);
                                    }}
                                    placeholder="Search by category name"
                                    className="w-full rounded-xl border border-[#38BDF8]/40 bg-white px-3.5 py-2.5 text-sm text-[#0B1120] outline-none focus:ring-2 focus:ring-[#2563EB] dark:bg-[#0B1120] dark:text-[#F8FAFC]"
                                />
                            </div>

                            {categories.length === 0 ? (
                                <div className="rounded-2xl border border-dashed border-[#38BDF8]/40 bg-[#F8FAFC] p-8 text-center text-[#475569] dark:bg-[#172554] dark:text-[#F8FAFC]/70">
                                    {categorySearch ? "No categories match your search." : "No categories yet. Add one above to get started."}
                                </div>
                            ) : (
                                <div className="grid gap-3">
                                    {categories.map((cat) => {
                                        const linkedCourseCount = cat._count?.courses ?? 0;

                                        return (
                                            <article
                                                key={cat.id}
                                                className="flex flex-col gap-4 rounded-2xl border border-[#38BDF8]/30 bg-[#F8FAFC] p-4 shadow-sm dark:border-[#38BDF8]/20 dark:bg-[#172554] sm:flex-row sm:items-center sm:justify-between"
                                            >
                                                <div className="min-w-0">
                                                    <h3 className="font-bold text-[#0B1120] dark:text-[#F8FAFC]">{cat.name}</h3>
                                                    <p className="mt-1 break-words text-sm text-[#475569] dark:text-[#F8FAFC]/70">
                                                        {cat.description || "No description"}
                                                    </p>
                                                    <p className="mt-1 text-xs text-[#475569] dark:text-[#F8FAFC]/60">
                                                        {linkedCourseCount} course{linkedCourseCount === 1 ? "" : "s"} assigned
                                                    </p>
                                                </div>
                                                <div className="flex flex-wrap gap-2">
                                                    <button
                                                        type="button"
                                                        onClick={() => handleEditCategory(cat)}
                                                        className="rounded-lg bg-[#2563EB] px-4 py-2 text-sm font-bold text-white transition hover:bg-[#0B1120]"
                                                    >
                                                        Edit
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => handleDeleteCategory(cat)}
                                                        disabled={linkedCourseCount > 0 || deletingCategoryId === cat.id || adminDataLoading || Boolean(adminDataError)}
                                                        title={linkedCourseCount > 0 ? "Reassign or delete its courses before deleting this category" : undefined}
                                                        className="rounded-lg bg-[#FEE2E2] px-4 py-2 text-sm font-bold text-[#991B1B] transition hover:bg-[#FECACA] disabled:cursor-not-allowed disabled:opacity-50 dark:bg-[#450A0A] dark:text-[#FECACA]"
                                                    >
                                                        {deletingCategoryId === cat.id ? "Deleting..." : "Delete"}
                                                    </button>
                                                </div>
                                            </article>
                                        );
                                    })}
                                </div>
                            )}
                            <PaginationControls pagination={categoryPagination} onPageChange={setCategoryPage} />
                        </>
                    )}
                </div>
            )}

            {activeTab === "courses" && (
                <div className="grid gap-6">
                    {adminDataLoading ? (
                        <div role="status" className="rounded-2xl bg-[#F8FAFC] p-8 text-center text-[#475569] dark:bg-[#172554] dark:text-[#F8FAFC]/70">
                            Loading courses...
                        </div>
                    ) : adminDataError ? (
                        <div role="alert" className="rounded-2xl bg-[#FEE2E2] p-5 font-semibold text-[#991B1B] dark:bg-[#450A0A] dark:text-[#FECACA]">
                            Courses are unavailable until the data can be loaded.
                        </div>
                    ) : (
                        <>
                            <form
                                onSubmit={handleSaveCourse}
                                className="grid gap-4 rounded-2xl border border-[#38BDF8]/30 bg-[#F8FAFC] p-5 shadow-sm dark:border-[#38BDF8]/20 dark:bg-[#172554]"
                            >
                                <h3 className="text-lg font-bold text-[#0B1120] dark:text-[#F8FAFC]">
                                    {editingCourseId ? "Edit Course" : "Create New Course"}
                                </h3>
                                <div>
                                    <label htmlFor="course-title" className="mb-1.5 block text-sm font-semibold text-[#0B1120] dark:text-[#F8FAFC]">
                                        Course title
                                    </label>
                                    <input
                                        id="course-title"
                                        type="text"
                                        required
                                        maxLength={150}
                                        value={courseTitle}
                                        onChange={(e) => setCourseTitle(e.target.value)}
                                        placeholder="Course title"
                                        className="w-full rounded-xl border border-[#38BDF8]/40 bg-white px-3.5 py-2.5 text-sm text-[#0B1120] outline-none focus:ring-2 focus:ring-[#2563EB] dark:bg-[#0B1120] dark:text-[#F8FAFC]"
                                    />
                                </div>
                                <div>
                                    <label htmlFor="course-description" className="mb-1.5 block text-sm font-semibold text-[#0B1120] dark:text-[#F8FAFC]">
                                        Description
                                    </label>
                                    <textarea
                                        id="course-description"
                                        maxLength={2000}
                                        value={courseDesc}
                                        onChange={(e) => setCourseDesc(e.target.value)}
                                        placeholder="Course description"
                                        rows={3}
                                        className="w-full rounded-xl border border-[#38BDF8]/40 bg-white px-3.5 py-2.5 text-sm text-[#0B1120] outline-none focus:ring-2 focus:ring-[#2563EB] dark:bg-[#0B1120] dark:text-[#F8FAFC]"
                                    />
                                </div>
                                <div>
                                    <label htmlFor="course-thumbnail" className="mb-1.5 block text-sm font-semibold text-[#0B1120] dark:text-[#F8FAFC]">
                                        Thumbnail
                                    </label>
                                    <input
                                        id="course-thumbnail"
                                        type="text"
                                        maxLength={500}
                                        value={courseThumbnail}
                                        onChange={(e) => {
                                            setCourseThumbnail(e.target.value);
                                            if (!courseThumbnailFile) {
                                                setCourseThumbnailPreview(e.target.value);
                                            }
                                        }}
                                        placeholder="Optional thumbnail URL"
                                        className="w-full rounded-xl border border-[#38BDF8]/40 bg-white px-3.5 py-2.5 text-sm text-[#0B1120] outline-none focus:ring-2 focus:ring-[#2563EB] dark:bg-[#0B1120] dark:text-[#F8FAFC]"
                                    />
                                    <div className="mt-3">
                                        <label htmlFor="course-thumbnail-file" className="mb-1.5 block text-sm font-semibold text-[#0B1120] dark:text-[#F8FAFC]">
                                            Upload image
                                        </label>
                                        <input
                                            ref={courseThumbnailInputRef}
                                            id="course-thumbnail-file"
                                            type="file"
                                            accept="image/jpeg,image/png,image/webp"
                                            disabled={savingCourse}
                                            onChange={(e) => handleCourseThumbnailFileChange(e.target.files?.[0])}
                                            className="w-full rounded-xl border border-[#38BDF8]/40 bg-white px-3.5 py-2.5 text-sm text-[#0B1120] outline-none focus:ring-2 focus:ring-[#2563EB] disabled:opacity-60 dark:bg-[#0B1120] dark:text-[#F8FAFC]"
                                        />
                                        <p className="mt-1 text-xs text-[#475569] dark:text-[#CBD5E1]">
                                            JPG, PNG, or WEBP. Maximum 5 MB.
                                        </p>
                                    </div>
                                    {courseThumbnailPreview && (
                                        <div className="mt-3 overflow-hidden rounded-xl border border-[#38BDF8]/30 bg-white">
                                            <img
                                                src={courseThumbnailPreview}
                                                alt="Course thumbnail preview"
                                                className="h-40 w-full object-cover"
                                            />
                                        </div>
                                    )}
                                </div>
                                <div className="grid gap-4 sm:grid-cols-2">
                                    <div>
                                        <label htmlFor="course-price" className="mb-1.5 block text-sm font-semibold text-[#0B1120] dark:text-[#F8FAFC]">
                                            Price (INR)
                                        </label>
                                        <input
                                            id="course-price"
                                            type="number"
                                            min="0"
                                            step="any"
                                            required
                                            value={coursePrice}
                                            onChange={(e) => setCoursePrice(e.target.value)}
                                            className="w-full rounded-xl border border-[#38BDF8]/40 bg-white px-3.5 py-2.5 text-sm text-[#0B1120] outline-none focus:ring-2 focus:ring-[#2563EB] dark:bg-[#0B1120] dark:text-[#F8FAFC]"
                                        />
                                    </div>
                                    <div>
                                        <label htmlFor="course-category" className="mb-1.5 block text-sm font-semibold text-[#0B1120] dark:text-[#F8FAFC]">
                                            Category
                                        </label>
                                        <select
                                            id="course-category"
                                            required
                                            value={courseCategoryId}
                                            onChange={(e) => setCourseCategoryId(e.target.value)}
                                            className="w-full rounded-xl border border-[#38BDF8]/40 bg-white px-3.5 py-2.5 text-sm text-[#0B1120] outline-none focus:ring-2 focus:ring-[#2563EB] dark:bg-[#0B1120] dark:text-[#F8FAFC]"
                                        >
                                            <option value="">Select a category</option>
                                            {categoryOptions.map((cat) => (
                                                <option key={cat.id} value={cat.id}>
                                                    {cat.name}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                </div>
                                {categoryOptions.length === 0 && (
                                    <p className="text-sm font-medium text-[#991B1B] dark:text-[#FECACA]">
                                        Create a category before adding or editing a course.
                                    </p>
                                )}
                                <div className="flex flex-wrap gap-3">
                                    <button
                                        type="submit"
                                        disabled={savingCourse || categories.length === 0}
                                        className="rounded-xl bg-[#2563EB] px-5 py-2.5 font-bold text-white transition hover:bg-[#0B1120] disabled:cursor-not-allowed disabled:opacity-60"
                                    >
                                        {savingCourse
                                            ? uploadingCourseThumbnail
                                                ? "Uploading thumbnail..."
                                                : "Saving..."
                                            : editingCourseId
                                                ? "Save changes"
                                                : "Create course"}
                                    </button>
                                    {editingCourseId && (
                                        <button
                                            type="button"
                                            onClick={resetCourseForm}
                                            className="rounded-xl bg-[#E2E8F0] px-5 py-2.5 font-bold text-[#0B1120] transition hover:bg-[#CBD5E1] dark:bg-[#0B1120] dark:text-[#F8FAFC]"
                                        >
                                            Cancel
                                        </button>
                                    )}
                                </div>
                            </form>

                            <div className="grid gap-3 rounded-2xl border border-[#38BDF8]/30 bg-[#F8FAFC] p-4 dark:border-[#38BDF8]/20 dark:bg-[#172554] sm:grid-cols-3">
                                <div>
                                    <label htmlFor="course-search" className="mb-1.5 block text-sm font-semibold text-[#0B1120] dark:text-[#F8FAFC]">
                                        Search courses
                                    </label>
                                    <input
                                        id="course-search"
                                        type="search"
                                        value={courseSearch}
                                        onChange={(e) => {
                                            setCourseSearch(e.target.value);
                                            setCoursePage(1);
                                        }}
                                        placeholder="Search by title"
                                        className="w-full rounded-xl border border-[#38BDF8]/40 bg-white px-3.5 py-2.5 text-sm text-[#0B1120] outline-none focus:ring-2 focus:ring-[#2563EB] dark:bg-[#0B1120] dark:text-[#F8FAFC]"
                                    />
                                </div>
                                <div>
                                    <label htmlFor="course-filter-category" className="mb-1.5 block text-sm font-semibold text-[#0B1120] dark:text-[#F8FAFC]">
                                        Category
                                    </label>
                                    <select
                                        id="course-filter-category"
                                        value={courseCategory}
                                        onChange={(e) => {
                                            setCourseCategory(e.target.value);
                                            setCoursePage(1);
                                        }}
                                        className="w-full rounded-xl border border-[#38BDF8]/40 bg-white px-3.5 py-2.5 text-sm text-[#0B1120] outline-none focus:ring-2 focus:ring-[#2563EB] dark:bg-[#0B1120] dark:text-[#F8FAFC]"
                                    >
                                        <option value="">All categories</option>
                                        {categoryOptions.map((category) => (
                                            <option key={category.id} value={category.id}>{category.name}</option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label htmlFor="course-sort" className="mb-1.5 block text-sm font-semibold text-[#0B1120] dark:text-[#F8FAFC]">
                                        Sort
                                    </label>
                                    <select
                                        id="course-sort"
                                        value={courseSort}
                                        onChange={(e) => {
                                            setCourseSort(e.target.value);
                                            setCoursePage(1);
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

                            {courses.length === 0 ? (
                                <div className="rounded-2xl border border-dashed border-[#38BDF8]/40 bg-[#F8FAFC] p-8 text-center text-[#475569] dark:bg-[#172554] dark:text-[#F8FAFC]/70">
                                    {courseSearch || courseCategory ? "No courses match your filters." : "No courses yet. Create one above to get started."}
                                </div>
                            ) : (
                                <div className="grid gap-3">
                                    {courses.map((course) => (
                                        <article
                                            key={course.id}
                                            className="flex flex-col gap-4 rounded-2xl border border-[#38BDF8]/30 bg-[#F8FAFC] p-4 shadow-sm dark:border-[#38BDF8]/20 dark:bg-[#172554] md:flex-row md:items-center md:justify-between"
                                        >
                                            <div className="min-w-0">
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <h3 className="font-bold text-[#0B1120] dark:text-[#F8FAFC]">{course.title}</h3>
                                                    <span
                                                        className={`rounded-full px-2.5 py-1 text-xs font-bold ${
                                                            course.isPublished
                                                                ? "bg-[#DCFCE7] text-[#166534] dark:bg-[#14532D] dark:text-[#DCFCE7]"
                                                                : "bg-[#E2E8F0] text-[#475569] dark:bg-[#0B1120] dark:text-[#F8FAFC]/70"
                                                        }`}
                                                    >
                                                        {course.isPublished ? "Published" : "Draft"}
                                                    </span>
                                                </div>
                                                <p className="mt-1 break-words text-sm text-[#475569] dark:text-[#F8FAFC]/70">
                                                    {course.category?.name || "Category unavailable"} · ₹{Number(course.price).toLocaleString("en-IN")}
                                                </p>
                                                {course.description && (
                                                    <p className="mt-1 line-clamp-2 text-sm text-[#475569] dark:text-[#F8FAFC]/60">
                                                        {course.description}
                                                    </p>
                                                )}
                                            </div>
                                            <div className="flex flex-wrap gap-2">
                                                <button
                                                    type="button"
                                                    onClick={() => handleEditCourse(course)}
                                                    className="rounded-lg bg-[#2563EB] px-3.5 py-2 text-sm font-bold text-white transition hover:bg-[#0B1120]"
                                                >
                                                    Edit
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => handleTogglePublish(course)}
                                                    disabled={publishingCourseId === course.id || deletingCourseId === course.id}
                                                    className={`rounded-lg px-3.5 py-2 text-sm font-bold transition disabled:cursor-not-allowed disabled:opacity-60 ${
                                                        course.isPublished
                                                            ? "bg-[#E2E8F0] text-[#475569] dark:bg-[#0B1120] dark:text-[#F8FAFC]"
                                                            : "bg-[#DCFCE7] text-[#166534] dark:bg-[#14532D] dark:text-[#DCFCE7]"
                                                    }`}
                                                >
                                                    {publishingCourseId === course.id
                                                        ? "Updating..."
                                                        : course.isPublished
                                                            ? "Unpublish"
                                                            : "Publish"}
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        handleSelectCourse(course.id);
                                                        setActiveTab("lessons");
                                                    }}
                                                    className="rounded-lg bg-[#0B1120] px-3.5 py-2 text-sm font-bold text-white transition hover:bg-[#22396F] dark:bg-[#38BDF8] dark:text-[#0B1120]"
                                                >
                                                    Manage lessons
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => handleDeleteCourse(course)}
                                                    disabled={deletingCourseId === course.id || publishingCourseId === course.id}
                                                    className="rounded-lg bg-[#FEE2E2] px-3.5 py-2 text-sm font-bold text-[#991B1B] transition hover:bg-[#FECACA] disabled:cursor-not-allowed disabled:opacity-60 dark:bg-[#450A0A] dark:text-[#FECACA]"
                                                >
                                                    {deletingCourseId === course.id ? "Deleting..." : "Delete"}
                                                </button>
                                            </div>
                                        </article>
                                    ))}
                                </div>
                            )}
                            <PaginationControls pagination={coursePagination} onPageChange={setCoursePage} />
                        </>
                    )}
                </div>
            )}

            {activeTab === "users" && (
                <div className="grid gap-4">
                    <div className="grid gap-3 rounded-2xl border border-[#38BDF8]/30 bg-[#F8FAFC] p-4 dark:border-[#38BDF8]/20 dark:bg-[#172554] sm:grid-cols-2">
                        <div>
                            <label htmlFor="user-search" className="mb-1.5 block text-sm font-semibold text-[#0B1120] dark:text-[#F8FAFC]">Search users</label>
                            <input
                                id="user-search"
                                type="search"
                                value={userSearch}
                                onChange={(e) => {
                                    setUserSearch(e.target.value);
                                    setUserPage(1);
                                }}
                                placeholder="Name or email"
                                className="w-full rounded-xl border border-[#38BDF8]/40 bg-white px-3.5 py-2.5 text-sm text-[#0B1120] outline-none focus:ring-2 focus:ring-[#2563EB] dark:bg-[#0B1120] dark:text-[#F8FAFC]"
                            />
                        </div>
                        <div>
                            <label htmlFor="user-role" className="mb-1.5 block text-sm font-semibold text-[#0B1120] dark:text-[#F8FAFC]">Role</label>
                            <select
                                id="user-role"
                                value={userRole}
                                onChange={(e) => {
                                    setUserRole(e.target.value);
                                    setUserPage(1);
                                }}
                                className="w-full rounded-xl border border-[#38BDF8]/40 bg-white px-3.5 py-2.5 text-sm text-[#0B1120] outline-none focus:ring-2 focus:ring-[#2563EB] dark:bg-[#0B1120] dark:text-[#F8FAFC]"
                            >
                                <option value="">All roles</option>
                                <option value="STUDENT">Student</option>
                                <option value="ADMIN">Admin</option>
                            </select>
                        </div>
                    </div>
                    {adminDataLoading ? (
                        <div role="status" className="rounded-2xl bg-[#F8FAFC] p-8 text-center text-[#475569] dark:bg-[#172554] dark:text-[#F8FAFC]/70">Loading users...</div>
                    ) : users.length === 0 ? (
                        <div className="rounded-2xl border border-dashed border-[#38BDF8]/40 p-8 text-center text-[#475569] dark:text-[#F8FAFC]/70">No users match your filters.</div>
                    ) : (
                        users.map((listedUser) => (
                            <article key={listedUser.id} className="rounded-2xl border border-[#38BDF8]/30 bg-[#F8FAFC] p-4 dark:border-[#38BDF8]/20 dark:bg-[#172554]">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div>
                                        <h3 className="font-bold text-[#0B1120] dark:text-[#F8FAFC]">{listedUser.name}</h3>
                                        <p className="text-sm text-[#475569] dark:text-[#CBD5E1]">{listedUser.email}</p>
                                    </div>
                                    <span className="rounded-full bg-[#38BDF8]/30 px-3 py-1 text-xs font-bold text-[#0B1120] dark:bg-[#0B1120] dark:text-[#38BDF8]">{listedUser.role}</span>
                                </div>
                            </article>
                        ))
                    )}
                    <PaginationControls pagination={userPagination} onPageChange={setUserPage} />
                </div>
            )}

            {activeTab === "enrollments" && (
                <div className="grid gap-4">
                    <div className="grid gap-3 rounded-2xl border border-[#38BDF8]/30 bg-[#F8FAFC] p-4 dark:border-[#38BDF8]/20 dark:bg-[#172554] sm:grid-cols-2">
                        <div>
                            <label htmlFor="enrollment-search" className="mb-1.5 block text-sm font-semibold text-[#0B1120] dark:text-[#F8FAFC]">Search enrollments</label>
                            <input
                                id="enrollment-search"
                                type="search"
                                value={enrollmentSearch}
                                onChange={(e) => {
                                    setEnrollmentSearch(e.target.value);
                                    setEnrollmentPage(1);
                                }}
                                placeholder="Student or course"
                                className="w-full rounded-xl border border-[#38BDF8]/40 bg-white px-3.5 py-2.5 text-sm text-[#0B1120] outline-none focus:ring-2 focus:ring-[#2563EB] dark:bg-[#0B1120] dark:text-[#F8FAFC]"
                            />
                        </div>
                        <div>
                            <label htmlFor="enrollment-status" className="mb-1.5 block text-sm font-semibold text-[#0B1120] dark:text-[#F8FAFC]">Status</label>
                            <select
                                id="enrollment-status"
                                value={enrollmentStatus}
                                onChange={(e) => {
                                    setEnrollmentStatus(e.target.value);
                                    setEnrollmentPage(1);
                                }}
                                className="w-full rounded-xl border border-[#38BDF8]/40 bg-white px-3.5 py-2.5 text-sm text-[#0B1120] outline-none focus:ring-2 focus:ring-[#2563EB] dark:bg-[#0B1120] dark:text-[#F8FAFC]"
                            >
                                <option value="">All statuses</option>
                                <option value="ACTIVE">Active</option>
                                <option value="COMPLETED">Completed</option>
                                <option value="CANCELLED">Cancelled</option>
                            </select>
                        </div>
                    </div>
                    {adminDataLoading ? (
                        <div role="status" className="rounded-2xl bg-[#F8FAFC] p-8 text-center text-[#475569] dark:bg-[#172554] dark:text-[#F8FAFC]/70">Loading enrollments...</div>
                    ) : enrollments.length === 0 ? (
                        <div className="rounded-2xl border border-dashed border-[#38BDF8]/40 p-8 text-center text-[#475569] dark:text-[#F8FAFC]/70">No enrollments match your filters.</div>
                    ) : (
                        enrollments.map((enrollment) => (
                            <article key={enrollment.id} className="rounded-2xl border border-[#38BDF8]/30 bg-[#F8FAFC] p-4 dark:border-[#38BDF8]/20 dark:bg-[#172554]">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div>
                                        <h3 className="font-bold text-[#0B1120] dark:text-[#F8FAFC]">{enrollment.course.title}</h3>
                                        <p className="text-sm text-[#475569] dark:text-[#CBD5E1]">{enrollment.user.name} · {enrollment.user.email}</p>
                                    </div>
                                    <span className="rounded-full bg-[#E2E8F0] px-3 py-1 text-xs font-bold text-[#475569] dark:bg-[#0B1120] dark:text-[#F8FAFC]">{enrollment.status}</span>
                                </div>
                            </article>
                        ))
                    )}
                    <PaginationControls pagination={enrollmentPagination} onPageChange={setEnrollmentPage} />
                </div>
            )}

            {activeTab === "payments" && (
                <div className="grid gap-4">
                    <div className="grid gap-3 rounded-2xl border border-[#38BDF8]/30 bg-[#F8FAFC] p-4 dark:border-[#38BDF8]/20 dark:bg-[#172554] sm:grid-cols-2">
                        <div>
                            <label htmlFor="payment-search" className="mb-1.5 block text-sm font-semibold text-[#0B1120] dark:text-[#F8FAFC]">Search payments</label>
                            <input
                                id="payment-search"
                                type="search"
                                value={paymentSearch}
                                onChange={(e) => {
                                    setPaymentSearch(e.target.value);
                                    setPaymentPage(1);
                                }}
                                placeholder="Student, course, or provider ID"
                                className="w-full rounded-xl border border-[#38BDF8]/40 bg-white px-3.5 py-2.5 text-sm text-[#0B1120] outline-none focus:ring-2 focus:ring-[#2563EB] dark:bg-[#0B1120] dark:text-[#F8FAFC]"
                            />
                        </div>
                        <div>
                            <label htmlFor="payment-status" className="mb-1.5 block text-sm font-semibold text-[#0B1120] dark:text-[#F8FAFC]">Status</label>
                            <select
                                id="payment-status"
                                value={paymentStatus}
                                onChange={(e) => {
                                    setPaymentStatus(e.target.value);
                                    setPaymentPage(1);
                                }}
                                className="w-full rounded-xl border border-[#38BDF8]/40 bg-white px-3.5 py-2.5 text-sm text-[#0B1120] outline-none focus:ring-2 focus:ring-[#2563EB] dark:bg-[#0B1120] dark:text-[#F8FAFC]"
                            >
                                <option value="">All statuses</option>
                                <option value="PENDING">Pending</option>
                                <option value="SUCCESS">Success</option>
                                <option value="FAILED">Failed</option>
                                <option value="REFUNDED">Refunded</option>
                            </select>
                        </div>
                    </div>
                    {adminDataLoading ? (
                        <div role="status" className="rounded-2xl bg-[#F8FAFC] p-8 text-center text-[#475569] dark:bg-[#172554] dark:text-[#F8FAFC]/70">Loading payments...</div>
                    ) : payments.length === 0 ? (
                        <div className="rounded-2xl border border-dashed border-[#38BDF8]/40 p-8 text-center text-[#475569] dark:text-[#F8FAFC]/70">No payments match your filters.</div>
                    ) : (
                        payments.map((payment) => (
                            <article key={payment.id} className="rounded-2xl border border-[#38BDF8]/30 bg-[#F8FAFC] p-4 dark:border-[#38BDF8]/20 dark:bg-[#172554]">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div>
                                        <h3 className="font-bold text-[#0B1120] dark:text-[#F8FAFC]">{payment.course.title}</h3>
                                        <p className="text-sm text-[#475569] dark:text-[#CBD5E1]">{payment.user.name} · {payment.user.email}</p>
                                        <p className="mt-1 text-sm font-bold text-[#2563EB] dark:text-[#38BDF8]">{payment.currency} {Number(payment.amount).toLocaleString("en-IN")}</p>
                                    </div>
                                    <span className="rounded-full bg-[#E2E8F0] px-3 py-1 text-xs font-bold text-[#475569] dark:bg-[#0B1120] dark:text-[#F8FAFC]">{payment.status}</span>
                                </div>
                            </article>
                        ))
                    )}
                    <PaginationControls pagination={paymentPagination} onPageChange={setPaymentPage} />
                </div>
            )}

            {activeTab === "lessons" && (
                <div style={{ display: "grid", gap: "1.5rem" }}>
                    <div
                        className="dark:bg-[#172554]"
                        style={{
                            backgroundColor: "#ffffff",
                            padding: "1.25rem",
                            borderRadius: "12px",
                            border: "1px solid #e2e8f0",
                        }}
                    >
                        <label
                            htmlFor="lesson-course"
                            style={{ display: "block", marginBottom: "0.5rem", color: "#0D1C42", fontWeight: 700 }}
                        >
                            Select Course
                        </label>
                        <select
                            id="lesson-course"
                            value={selectedCourseId}
                            onChange={(e) => handleSelectCourse(e.target.value)}
                            style={{
                                width: "100%",
                                padding: "0.75rem",
                                borderRadius: "8px",
                                border: "1px solid #cbd5e1",
                                color: "#0D1C42",
                                backgroundColor: "#ffffff",
                            }}
                        >
                            <option value="">Choose a course</option>
                            {courseOptions.map((course) => (
                                <option key={course.id} value={course.id}>
                                    {course.title}
                                </option>
                            ))}
                        </select>
                    </div>

                    {!selectedCourseId ? (
                        <div style={{ padding: "2rem", borderRadius: "12px", backgroundColor: "#e2e8f0", color: "#475569", textAlign: "center" }}>
                            Select a course to view and manage its lessons.
                        </div>
                    ) : (
                        <>
                            {lessonError && (
                                <div role="alert" style={{ padding: "0.75rem 1rem", borderRadius: "8px", backgroundColor: "#fee2e2", color: "#991b1b", fontWeight: 600 }}>
                                    {lessonError}
                                </div>
                            )}
                            {lessonSuccess && (
                                <div role="status" style={{ padding: "0.75rem 1rem", borderRadius: "8px", backgroundColor: "#dcfce7", color: "#166534", fontWeight: 600 }}>
                                    {lessonSuccess}
                                </div>
                            )}

                            <form
                                onSubmit={handleSaveLesson}
                                style={{
                                    backgroundColor: "#ffffff",
                                    padding: "1.5rem",
                                    borderRadius: "12px",
                                    border: "1px solid #e2e8f0",
                                    display: "grid",
                                    gap: "1rem",
                                }}
                            >
                                <h3 style={{ margin: 0, color: "#0D1C42" }}>
                                    {editingLessonId ? "Edit Lesson" : "Create Lesson"}
                                </h3>
                                <input
                                    type="text"
                                    required
                                    maxLength={150}
                                    value={lessonTitle}
                                    onChange={(e) => setLessonTitle(e.target.value)}
                                    placeholder="Lesson title"
                                    style={{ padding: "0.75rem", borderRadius: "8px", border: "1px solid #cbd5e1" }}
                                />
                                <textarea
                                    maxLength={2000}
                                    rows={3}
                                    value={lessonDescription}
                                    onChange={(e) => setLessonDescription(e.target.value)}
                                    placeholder="Lesson description"
                                    style={{ padding: "0.75rem", borderRadius: "8px", border: "1px solid #cbd5e1" }}
                                />
                                <input
                                    type="url"
                                    maxLength={1000}
                                    value={lessonVideoUrl}
                                    onChange={(e) => setLessonVideoUrl(e.target.value)}
                                    placeholder="Video URL"
                                    style={{ padding: "0.75rem", borderRadius: "8px", border: "1px solid #cbd5e1" }}
                                />
                                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: "1rem" }}>
                                    <div>
                                        <label style={{ display: "block", marginBottom: "0.4rem", color: "#475569", fontSize: "0.85rem", fontWeight: 600 }}>
                                            Duration (minutes)
                                        </label>
                                        <input
                                            type="number"
                                            min="0"
                                            value={lessonDuration}
                                            onChange={(e) => setLessonDuration(e.target.value)}
                                            style={{ width: "100%", boxSizing: "border-box", padding: "0.75rem", borderRadius: "8px", border: "1px solid #cbd5e1" }}
                                        />
                                    </div>
                                    <div>
                                        <label style={{ display: "block", marginBottom: "0.4rem", color: "#475569", fontSize: "0.85rem", fontWeight: 600 }}>
                                            Lesson order
                                        </label>
                                        <input
                                            type="number"
                                            min="1"
                                            required
                                            value={lessonOrder}
                                            onChange={(e) => setLessonOrder(e.target.value)}
                                            style={{ width: "100%", boxSizing: "border-box", padding: "0.75rem", borderRadius: "8px", border: "1px solid #cbd5e1" }}
                                        />
                                    </div>
                                </div>
                                <label style={{ display: "flex", alignItems: "center", gap: "0.5rem", color: "#0D1C42", fontWeight: 600 }}>
                                    <input
                                        type="checkbox"
                                        checked={lessonPublished}
                                        onChange={(e) => setLessonPublished(e.target.checked)}
                                    />
                                    Published
                                </label>
                                <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
                                    <button
                                        type="submit"
                                        style={{
                                            padding: "0.75rem 1.5rem",
                                            backgroundColor: "#22396F",
                                            color: "#FCF1D0",
                                            border: "none",
                                            borderRadius: "8px",
                                            fontWeight: 700,
                                            cursor: "pointer",
                                        }}
                                    >
                                        {editingLessonId ? "Save Changes" : "Create Lesson"}
                                    </button>
                                    {editingLessonId && (
                                        <button
                                            type="button"
                                            onClick={resetLessonForm}
                                            style={{
                                                padding: "0.75rem 1.5rem",
                                                backgroundColor: "#e2e8f0",
                                                color: "#0D1C42",
                                                border: "none",
                                                borderRadius: "8px",
                                                fontWeight: 700,
                                                cursor: "pointer",
                                            }}
                                        >
                                            Cancel
                                        </button>
                                    )}
                                </div>
                            </form>

                            {lessonsLoading ? (
                                <div style={{ padding: "2rem", borderRadius: "12px", backgroundColor: "#F8FAFC", color: "#475569", textAlign: "center" }}>
                                    Loading lessons...
                                </div>
                            ) : lessons.length === 0 ? (
                                <div style={{ padding: "2.5rem", borderRadius: "12px", backgroundColor: "#fef3c7", color: "#92400e", textAlign: "center" }}>
                                    No lessons found for this course.
                                </div>
                            ) : (
                                <div style={{ display: "grid", gap: "0.75rem" }}>
                                    {lessons.map((lesson) => (
                                        <div
                                            key={lesson.id}
                                            style={{
                                                backgroundColor: "#ffffff",
                                                padding: "1rem 1.25rem",
                                                borderRadius: "10px",
                                                border: "1px solid #e2e8f0",
                                                display: "grid",
                                                gridTemplateColumns: "minmax(0, 1fr) auto",
                                                alignItems: "center",
                                                gap: "1rem",
                                            }}
                                        >
                                            <div>
                                                <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
                                                    <strong style={{ color: "#0D1C42" }}>
                                                        {lesson.order}. {lesson.title}
                                                    </strong>
                                                    <span
                                                        style={{
                                                            padding: "0.2rem 0.55rem",
                                                            borderRadius: "999px",
                                                            fontSize: "0.72rem",
                                                            fontWeight: 700,
                                                            backgroundColor: lesson.isPublished ? "#dcfce7" : "#f1f5f9",
                                                            color: lesson.isPublished ? "#166534" : "#475569",
                                                        }}
                                                    >
                                                        {lesson.isPublished ? "Published" : "Draft"}
                                                    </span>
                                                </div>
                                                <p style={{ margin: "0.35rem 0 0", color: "#475569", fontSize: "0.85rem" }}>
                                                    {lesson.duration} minutes
                                                    {lesson.videoUrl ? " • Video configured" : " • No video URL"}
                                                </p>
                                            </div>
                                            <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", justifyContent: "flex-end" }}>
                                                <button
                                                    type="button"
                                                    onClick={() => handleEditLesson(lesson)}
                                                    style={{
                                                        padding: "0.45rem 0.85rem",
                                                        borderRadius: "8px",
                                                        border: "none",
                                                        backgroundColor: "#22396F",
                                                        color: "#FCF1D0",
                                                        fontWeight: 700,
                                                        cursor: "pointer",
                                                    }}
                                                >
                                                    Edit
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => handleDeleteLesson(lesson)}
                                                    style={{
                                                        padding: "0.45rem 0.85rem",
                                                        borderRadius: "8px",
                                                        border: "none",
                                                        backgroundColor: "#991b1b",
                                                        color: "#ffffff",
                                                        fontWeight: 700,
                                                        cursor: "pointer",
                                                    }}
                                                >
                                                    Delete
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </>
                    )}
                </div>
            )}
        </section>
    );
}
