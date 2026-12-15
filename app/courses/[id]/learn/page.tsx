"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useAuth } from "../../../../context/AuthContext";

interface Lesson {
    id: string;
    title: string;
    description: string | null;
    videoUrl: string | null;
    duration: number | null;
    order: number;
}

interface Course {
    id: string;
    title: string;
    lessons: Lesson[];
}

interface LessonProgress {
    completedLessonIds: string[];
    completedCount: number;
    totalCount: number;
    percentage: number;
}

interface CourseCompletionStatus {
    isCompleted: boolean;
    completedAt: string | null;
    completedCount: number;
    totalCount: number;
    percentage: number;
}

interface CourseCertificate {
    id: string;
    certificateCode: string;
    issuedAt: string;
}

interface CourseResource {
    id: string;
    title: string;
    description: string | null;
    fileUrl: string;
    fileName: string;
    mimeType: string;
    sizeBytes: number;
}

interface QuizSummary {
    id: string;
    title: string;
    description: string | null;
    passingScore: number;
    _count: { questions: number };
}

interface QuizOption {
    id: string;
    text: string;
}

interface QuizQuestion {
    id: string;
    text: string;
    points: number;
    order: number;
    options: QuizOption[];
}

interface QuizDetail {
    id: string;
    title: string;
    description: string | null;
    passingScore: number;
    questions: QuizQuestion[];
}

interface QuizAttempt {
    id: string;
    score: number;
    maxScore: number;
    passed: boolean;
    submittedAt: string;
}

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000";

async function parseJsonOrNull<T>(response: Response): Promise<T | null> {
    const text = await response.text();
    return text ? (JSON.parse(text) as T) : null;
}

function CourseLearnContent() {
    const params = useParams<{ id: string }>();
    const courseId = params?.id;
    const { user, token, loading: authLoading, logout } = useAuth();
    const router = useRouter();

    const [course, setCourse] = useState<Course | null>(null);
    const [activeIndex, setActiveIndex] = useState(0);
    const [authorized, setAuthorized] = useState<boolean | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [completedLessonIds, setCompletedLessonIds] = useState<Set<string>>(new Set());
    const [progress, setProgress] = useState<LessonProgress | null>(null);
    const [courseCompletion, setCourseCompletion] = useState<CourseCompletionStatus | null>(null);
    const [certificate, setCertificate] = useState<CourseCertificate | null>(null);
    const [resources, setResources] = useState<CourseResource[]>([]);
    const [quizzes, setQuizzes] = useState<QuizSummary[]>([]);
    const [quizDetail, setQuizDetail] = useState<QuizDetail | null>(null);
    const [quizAttempts, setQuizAttempts] = useState<QuizAttempt[]>([]);
    const [quizAnswers, setQuizAnswers] = useState<Record<string, string>>({});
    const [quizResult, setQuizResult] = useState<QuizAttempt | null>(null);
    const [quizLoading, setQuizLoading] = useState(false);
    const [quizSubmitting, setQuizSubmitting] = useState(false);
    const [certificateSaving, setCertificateSaving] = useState(false);
    const [completionSaving, setCompletionSaving] = useState(false);

    useEffect(() => {
        if (!authLoading && (!user || !token)) {
            router.replace("/login");
        }
    }, [authLoading, user, token, router]);

    useEffect(() => {
        if (authLoading || !user || !token || !courseId) return;

        const controller = new AbortController();

        async function loadCourseAndAccess() {
            setLoading(true);
            setError("");
            setAuthorized(null);
            try {
                const [courseRes, lessonsRes, progressRes, resourcesRes, certificateRes, completionRes, quizzesRes] = await Promise.all([
                    fetch(`${API_URL}/courses/published/${courseId}`, {
                        signal: controller.signal,
                    }),
                    fetch(`${API_URL}/lessons/course/${courseId}`, {
                        headers: { Authorization: `Bearer ${token}` },
                        signal: controller.signal,
                    }),
                    user?.role === "STUDENT"
                        ? fetch(`${API_URL}/lessons/course/${courseId}/progress`, {
                            headers: { Authorization: `Bearer ${token}` },
                            signal: controller.signal,
                        })
                        : Promise.resolve(null),
                    fetch(`${API_URL}/course-resources/course/${courseId}`, {
                        headers: { Authorization: `Bearer ${token}` },
                        signal: controller.signal,
                    }),
                    user?.role === "STUDENT"
                        ? fetch(`${API_URL}/course-certificates/course/${courseId}`, {
                            headers: { Authorization: `Bearer ${token}` },
                            signal: controller.signal,
                        })
                        : Promise.resolve(null),
                    user?.role === "STUDENT"
                        ? fetch(`${API_URL}/course-completions/course/${courseId}`, {
                            headers: { Authorization: `Bearer ${token}` },
                            signal: controller.signal,
                        })
                        : Promise.resolve(null),
                    fetch(`${API_URL}/quizzes/course/${courseId}`, {
                        headers: { Authorization: `Bearer ${token}` },
                        signal: controller.signal,
                    }),
                ]);

                if (lessonsRes.status === 401) {
                    logout();
                    router.replace("/login");
                    return;
                }

                if (lessonsRes.status === 403) {
                    setAuthorized(false);
                    return;
                }

                if (
                    !courseRes.ok ||
                    !lessonsRes.ok ||
                    (progressRes && !progressRes.ok) ||
                    (completionRes && !completionRes.ok) ||
                    (certificateRes && !certificateRes.ok) ||
                    !resourcesRes.ok ||
                    !quizzesRes.ok
                ) {
                    throw new Error(
                        courseRes.status === 404
                            ? "This course is unavailable."
                            : "Unable to load course content."
                    );
                }
                const courseData: Course = await courseRes.json();
                const lessonsData: Lesson[] = await lessonsRes.json();
                const progressData: LessonProgress | null = progressRes
                    ? await progressRes.json()
                    : null;
                const completionData: CourseCompletionStatus | null = completionRes
                    ? await completionRes.json()
                    : null;
                const certificateData = certificateRes
                    ? await parseJsonOrNull<CourseCertificate>(certificateRes)
                    : null;
                const resourcesData: CourseResource[] = await resourcesRes.json();
                const quizzesData: QuizSummary[] = await quizzesRes.json();
                const sortedLessons = [...lessonsData].sort(
                    (a, b) => a.order - b.order
                );
                setCourse({ ...courseData, lessons: sortedLessons });
                setCompletedLessonIds(new Set(progressData?.completedLessonIds ?? []));
                setProgress(progressData);
                setCourseCompletion(completionData);
                setCertificate(certificateData);
                setResources(resourcesData);
                setQuizzes(quizzesData);
                setActiveIndex(0);
                setAuthorized(true);
            } catch (err) {
                if (!controller.signal.aborted) {
                    setError(err instanceof Error ? err.message : "Failed to load course.");
                }
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            }
        }

        loadCourseAndAccess();

        return () => controller.abort();
    }, [authLoading, token, courseId, user?.role, logout, router]);

    if (authLoading || loading) {
        return (
            <section style={{ padding: "3rem 5%", textAlign: "center", color: "#0D1C42" }}>
                <p>Loading course player...</p>
            </section>
        );
    }

    if (authorized === false) {
        return (
            <section style={{ padding: "3rem 5%", maxWidth: "600px", margin: "0 auto", textAlign: "center" }}>
                <h1 style={{ color: "#0D1C42" }}>Access Restricted</h1>
                <p style={{ color: "#475569", marginBottom: "1.5rem" }}>
                    You must be enrolled in this course to access the lessons.
                </p>
                <Link
                    href={`/courses/${courseId}`}
                    style={{
                        display: "inline-block",
                        padding: "0.75rem 1.5rem",
                        backgroundColor: "#22396F",
                        color: "#FCF1D0",
                        borderRadius: "8px",
                        fontWeight: 600,
                    }}
                >
                    View Course Details →
                </Link>
            </section>
        );
    }

    if (error || !course) {
        return (
            <section style={{ padding: "3rem 5%", textAlign: "center", color: "#991b1b" }}>
                <p>{error || "Course not found."}</p>
            </section>
        );
    }

    const lessons = course.lessons;
    const currentLesson = lessons[activeIndex];

    async function updateLessonCompletion(completed: boolean) {
        if (!currentLesson || !token) return;

        setCompletionSaving(true);
        setError("");
        try {
            const response = await fetch(
                `${API_URL}/lessons/${currentLesson.id}/completion`,
                {
                    method: "PATCH",
                    headers: {
                        Authorization: `Bearer ${token}`,
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({ completed }),
                }
            );

            if (!response.ok) {
                throw new Error("Unable to update lesson completion.");
            }

            const progressData: LessonProgress = await response.json();
            setCompletedLessonIds(new Set(progressData.completedLessonIds));
            setProgress(progressData);

            const completionResponse = await fetch(
                `${API_URL}/course-completions/course/${courseId}/sync`,
                {
                    method: "POST",
                    headers: { Authorization: `Bearer ${token}` },
                }
            );
            if (!completionResponse.ok) {
                throw new Error("Unable to update course completion.");
            }
            const completionData: CourseCompletionStatus = await completionResponse.json();
            setCourseCompletion(completionData);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Unable to update lesson completion.");
        } finally {
            setCompletionSaving(false);
        }
    }

    async function issueCertificate() {
        if (!token || !courseId) return;

        setCertificateSaving(true);
        setError("");
        try {
            const response = await fetch(
                `${API_URL}/course-certificates/course/${courseId}/issue`,
                {
                    method: "POST",
                    headers: { Authorization: `Bearer ${token}` },
                }
            );
            if (!response.ok) {
                throw new Error("Unable to issue certificate.");
            }
            const certificateData: CourseCertificate = await response.json();
            setCertificate(certificateData);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Unable to issue certificate.");
        } finally {
            setCertificateSaving(false);
        }
    }

    async function downloadCertificate() {
        if (!token || !courseId) return;

        setError("");
        try {
            const response = await fetch(
                `${API_URL}/course-certificates/course/${courseId}/download`,
                {
                    headers: { Authorization: `Bearer ${token}` },
                }
            );
            if (!response.ok) {
                throw new Error("Unable to download certificate.");
            }
            const blob = await response.blob();
            const url = URL.createObjectURL(blob);
            const link = document.createElement("a");
            link.href = url;
            link.download = "course-certificate.html";
            link.click();
            URL.revokeObjectURL(url);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Unable to download certificate.");
        }
    }

    async function loadQuiz(quizId: string) {
        if (!token) return;

        setQuizLoading(true);
        setError("");
        setQuizResult(null);
        setQuizAnswers({});
        try {
            const detailRes = await fetch(
                `${API_URL}/quizzes/${quizId}`,
                {
                    headers: { Authorization: `Bearer ${token}` },
                }
            );
            if (!detailRes.ok) {
                throw new Error("Unable to load quiz.");
            }
            const detail: QuizDetail = await detailRes.json();
            setQuizDetail(detail);

            if (user?.role === "STUDENT") {
                const attemptsRes = await fetch(
                    `${API_URL}/quizzes/${quizId}/attempts`,
                    {
                        headers: { Authorization: `Bearer ${token}` },
                    }
                );
                if (!attemptsRes.ok) {
                    throw new Error("Unable to load quiz attempts.");
                }
                setQuizAttempts(await attemptsRes.json());
            } else {
                setQuizAttempts([]);
            }
        } catch (err) {
            setError(err instanceof Error ? err.message : "Unable to load quiz.");
        } finally {
            setQuizLoading(false);
        }
    }

    async function submitQuiz() {
        if (!token || !quizDetail || user?.role !== "STUDENT") return;

        const answers = quizDetail.questions.map((question) => ({
            questionId: question.id,
            optionId: quizAnswers[question.id],
        }));
        if (answers.some((answer) => !answer.optionId)) {
            setError("Select an answer for every quiz question.");
            return;
        }

        setQuizSubmitting(true);
        setError("");
        try {
            const response = await fetch(
                `${API_URL}/quizzes/${quizDetail.id}/attempts`,
                {
                    method: "POST",
                    headers: {
                        Authorization: `Bearer ${token}`,
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({ answers }),
                }
            );
            if (!response.ok) {
                throw new Error("Unable to submit quiz.");
            }
            const result: QuizAttempt = await response.json();
            setQuizResult(result);

            const attemptsRes = await fetch(
                `${API_URL}/quizzes/${quizDetail.id}/attempts`,
                {
                    headers: { Authorization: `Bearer ${token}` },
                }
            );
            if (attemptsRes.ok) {
                setQuizAttempts(await attemptsRes.json());
            }
        } catch (err) {
            setError(err instanceof Error ? err.message : "Unable to submit quiz.");
        } finally {
            setQuizSubmitting(false);
        }
    }

    return (
        <section style={{ padding: "2rem 5%", maxWidth: "1300px", margin: "0 auto" }}>
            <div style={{ marginBottom: "1.25rem", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.75rem" }}>
                <h1 style={{ color: "#0D1C42", margin: 0, fontSize: "1.6rem" }}>{course.title}</h1>
                <Link href="/dashboard" style={{ color: "#22396F", fontWeight: 600, textDecoration: "underline" }}>
                    ← Back to Dashboard
                </Link>
            </div>

            {progress && (
                <div style={{ marginBottom: "1.25rem", padding: "1rem", backgroundColor: "#ffffff", borderRadius: "10px", border: "1px solid rgba(34, 57, 111, 0.15)" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.5rem", color: "#0D1C42", fontWeight: 600 }}>
                        <span>Course progress</span>
                        <span>{progress.completedCount} / {progress.totalCount} lessons ({progress.percentage}%)</span>
                    </div>
                    <div style={{ height: "10px", backgroundColor: "#e2e8f0", borderRadius: "999px", overflow: "hidden" }}>
                        <div style={{ height: "100%", width: `${progress.percentage}%`, backgroundColor: "#22396F", transition: "width 0.2s ease" }} />
                    </div>
                </div>
            )}

            {courseCompletion?.isCompleted && (
                <div style={{ marginBottom: "1.25rem", padding: "1rem", backgroundColor: "#dcfce7", color: "#166534", borderRadius: "10px" }}>
                    <div style={{ fontWeight: 700, marginBottom: certificate ? "0.75rem" : 0 }}>
                        Course completed — all published lessons have been finished.
                    </div>
                    {user?.role === "STUDENT" && (
                        certificate ? (
                            <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", flexWrap: "wrap" }}>
                                <span>Certificate code: {certificate.certificateCode}</span>
                                <button type="button" onClick={downloadCertificate} style={{ padding: "0.55rem 1rem", borderRadius: "8px", border: "none", backgroundColor: "#166534", color: "#ffffff", fontWeight: 700, cursor: "pointer" }}>
                                    Download Certificate
                                </button>
                            </div>
                        ) : (
                            <button type="button" disabled={certificateSaving} onClick={issueCertificate} style={{ padding: "0.55rem 1rem", borderRadius: "8px", border: "none", backgroundColor: "#166534", color: "#ffffff", fontWeight: 700, cursor: certificateSaving ? "wait" : "pointer" }}>
                                {certificateSaving ? "Issuing..." : "Issue Certificate"}
                            </button>
                        )
                    )}
                </div>
            )}

            {resources.length > 0 && (
                <div style={{ marginBottom: "1.25rem", padding: "1.25rem", backgroundColor: "#ffffff", borderRadius: "10px", border: "1px solid rgba(34, 57, 111, 0.15)" }}>
                    <h2 style={{ color: "#0D1C42", marginTop: 0 }}>Course Resources</h2>
                    <div style={{ display: "grid", gap: "0.75rem" }}>
                        {resources.map((resource) => (
                            <div key={resource.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "1rem", padding: "0.75rem", backgroundColor: "#f8fafc", borderRadius: "8px", flexWrap: "wrap" }}>
                                <div>
                                    <div style={{ color: "#0D1C42", fontWeight: 700 }}>{resource.title}</div>
                                    <div style={{ color: "#475569", fontSize: "0.875rem" }}>{resource.description || resource.fileName}</div>
                                </div>
                                <a href={resource.fileUrl} target="_blank" rel="noreferrer" download={resource.fileName} style={{ padding: "0.55rem 1rem", backgroundColor: "#22396F", color: "#FCF1D0", borderRadius: "8px", fontWeight: 700, textDecoration: "none" }}>
                                    Download
                                </a>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {quizzes.length > 0 && (
                <div style={{ marginBottom: "1.25rem", padding: "1.25rem", backgroundColor: "#ffffff", borderRadius: "10px", border: "1px solid rgba(34, 57, 111, 0.15)" }}>
                    <h2 style={{ color: "#0D1C42", marginTop: 0 }}>Course Quizzes</h2>
                    <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap", marginBottom: quizDetail ? "1.25rem" : 0 }}>
                        {quizzes.map((quiz) => (
                            <button
                                key={quiz.id}
                                type="button"
                                onClick={() => loadQuiz(quiz.id)}
                                style={{ padding: "0.65rem 1rem", borderRadius: "8px", border: "1px solid #22396F", backgroundColor: quizDetail?.id === quiz.id ? "#22396F" : "#ffffff", color: quizDetail?.id === quiz.id ? "#FCF1D0" : "#22396F", fontWeight: 700, cursor: "pointer" }}
                            >
                                {quiz.title} ({quiz._count.questions} questions)
                            </button>
                        ))}
                    </div>

                    {quizLoading && <p style={{ color: "#475569" }}>Loading quiz...</p>}

                    {quizDetail && !quizLoading && (
                        <div>
                            <h3 style={{ color: "#0D1C42", marginBottom: "0.25rem" }}>{quizDetail.title}</h3>
                            {quizDetail.description && <p style={{ color: "#475569" }}>{quizDetail.description}</p>}
                            <p style={{ color: "#475569", fontSize: "0.875rem" }}>Passing score: {quizDetail.passingScore}%</p>

                            {quizDetail.questions.map((question, index) => (
                                <fieldset key={question.id} style={{ marginBottom: "1rem", padding: "1rem", border: "1px solid #e2e8f0", borderRadius: "8px" }}>
                                    <legend style={{ color: "#0D1C42", fontWeight: 700 }}>{index + 1}. {question.text} ({question.points} point{question.points === 1 ? "" : "s"})</legend>
                                    {question.options.map((option) => (
                                        <label key={option.id} style={{ display: "block", padding: "0.35rem 0", color: "#475569", cursor: "pointer" }}>
                                            <input
                                                type="radio"
                                                name={question.id}
                                                value={option.id}
                                                checked={quizAnswers[question.id] === option.id}
                                                disabled={user?.role !== "STUDENT"}
                                                onChange={() => setQuizAnswers((current) => ({ ...current, [question.id]: option.id }))}
                                                style={{ marginRight: "0.5rem" }}
                                            />
                                            {option.text}
                                        </label>
                                    ))}
                                </fieldset>
                            ))}

                            {user?.role === "STUDENT" && (
                                <button type="button" disabled={quizSubmitting} onClick={submitQuiz} style={{ padding: "0.65rem 1.25rem", backgroundColor: "#22396F", color: "#FCF1D0", border: "none", borderRadius: "8px", fontWeight: 700, cursor: quizSubmitting ? "wait" : "pointer" }}>
                                    {quizSubmitting ? "Submitting..." : "Submit Quiz"}
                                </button>
                            )}

                            {quizResult && (
                                <div style={{ marginTop: "1rem", padding: "1rem", backgroundColor: quizResult.passed ? "#dcfce7" : "#fee2e2", color: quizResult.passed ? "#166534" : "#991b1b", borderRadius: "8px", fontWeight: 700 }}>
                                    Score: {quizResult.score}/{quizResult.maxScore} — {quizResult.passed ? "Passed" : "Not passed"}
                                </div>
                            )}

                            {quizAttempts.length > 0 && (
                                <div style={{ marginTop: "1rem", color: "#475569", fontSize: "0.875rem" }}>
                                    Latest attempt: {quizAttempts[0].score}/{quizAttempts[0].maxScore} — {quizAttempts[0].passed ? "Passed" : "Not passed"}
                                </div>
                            )}
                        </div>
                    )}
                </div>
            )}

            {lessons.length === 0 ? (
                <div style={{ padding: "2.5rem", backgroundColor: "#FCF1D0", borderRadius: "10px", textAlign: "center", color: "#0D1C42" }}>
                    <p style={{ margin: 0, fontWeight: 600 }}>No lessons published in this course yet.</p>
                </div>
            ) : (
                <div
                    style={{
                        display: "grid",
                        gridTemplateColumns: "minmax(0, 2fr) minmax(260px, 1fr)",
                        gap: "1.5rem",
                        alignItems: "start",
                    }}
                >
                    {/* Main Video & Lesson Area */}
                    <div
                        style={{
                            backgroundColor: "#ffffff",
                            borderRadius: "12px",
                            padding: "1.25rem",
                            boxShadow: "0 4px 16px rgba(1, 7, 54, 0.08)",
                            border: "1px solid rgba(34, 57, 111, 0.15)",
                        }}
                    >
                        {currentLesson?.videoUrl ? (
                            <video
                                key={currentLesson.id}
                                controls
                                style={{
                                    width: "100%",
                                    borderRadius: "8px",
                                    backgroundColor: "#010736",
                                    maxHeight: "460px",
                                }}
                                src={currentLesson.videoUrl}
                            />
                        ) : (
                            <div
                                style={{
                                    width: "100%",
                                    height: "320px",
                                    backgroundColor: "#0D1C42",
                                    color: "#FCF1D0",
                                    borderRadius: "8px",
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    fontWeight: 600,
                                    padding: "1rem",
                                    textAlign: "center",
                                }}
                            >
                                Video for &ldquo;{currentLesson?.title}&rdquo; will appear here.
                            </div>
                        )}

                        <h2 style={{ color: "#0D1C42", marginTop: "1.25rem", marginBottom: "0.5rem" }}>
                            {activeIndex + 1}. {currentLesson?.title}
                        </h2>
                        <p style={{ color: "#475569", lineHeight: 1.6 }}>
                            {currentLesson?.description || "No description provided for this lesson."}
                        </p>

                        {user?.role === "STUDENT" && (
                            <button
                                type="button"
                                disabled={completionSaving}
                                onClick={() => updateLessonCompletion(!completedLessonIds.has(currentLesson.id))}
                                style={{
                                    padding: "0.65rem 1.25rem",
                                    backgroundColor: completedLessonIds.has(currentLesson.id) ? "#e2e8f0" : "#22396F",
                                    color: completedLessonIds.has(currentLesson.id) ? "#0D1C42" : "#FCF1D0",
                                    border: "none",
                                    borderRadius: "8px",
                                    fontWeight: 600,
                                    cursor: completionSaving ? "wait" : "pointer",
                                }}
                            >
                                {completionSaving
                                    ? "Saving..."
                                    : completedLessonIds.has(currentLesson.id)
                                        ? "Mark Lesson Incomplete"
                                        : "Mark Lesson Complete"}
                            </button>
                        )}

                        <div style={{ display: "flex", justifyContent: "space-between", marginTop: "1.5rem", gap: "1rem" }}>
                            <button
                                type="button"
                                disabled={activeIndex === 0}
                                onClick={() => setActiveIndex((prev) => Math.max(0, prev - 1))}
                                style={{
                                    padding: "0.65rem 1.25rem",
                                    backgroundColor: activeIndex === 0 ? "#e2e8f0" : "#22396F",
                                    color: activeIndex === 0 ? "#64748b" : "#FCF1D0",
                                    border: "none",
                                    borderRadius: "8px",
                                    fontWeight: 600,
                                    cursor: activeIndex === 0 ? "not-allowed" : "pointer",
                                }}
                            >
                                ← Previous Lesson
                            </button>

                            <button
                                type="button"
                                disabled={activeIndex === lessons.length - 1}
                                onClick={() => setActiveIndex((prev) => Math.min(lessons.length - 1, prev + 1))}
                                style={{
                                    padding: "0.65rem 1.25rem",
                                    backgroundColor: activeIndex === lessons.length - 1 ? "#e2e8f0" : "#22396F",
                                    color: activeIndex === lessons.length - 1 ? "#64748b" : "#FCF1D0",
                                    border: "none",
                                    borderRadius: "8px",
                                    fontWeight: 600,
                                    cursor: activeIndex === lessons.length - 1 ? "not-allowed" : "pointer",
                                }}
                            >
                                Next Lesson →
                            </button>
                        </div>
                    </div>

                    {/* Lesson Sidebar */}
                    <aside
                        style={{
                            backgroundColor: "#ffffff",
                            borderRadius: "12px",
                            padding: "1.25rem",
                            boxShadow: "0 4px 16px rgba(1, 7, 54, 0.08)",
                            border: "1px solid rgba(34, 57, 111, 0.15)",
                        }}
                    >
                        <h3 style={{ color: "#0D1C42", marginTop: 0, marginBottom: "1rem" }}>
                            Course Lessons ({lessons.length})
                        </h3>
                        <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                            {lessons.map((lesson, idx) => {
                                const isActive = idx === activeIndex;
                                return (
                                    <button
                                        key={lesson.id}
                                        type="button"
                                        onClick={() => setActiveIndex(idx)}
                                        style={{
                                            textAlign: "left",
                                            padding: "0.75rem 1rem",
                                            borderRadius: "8px",
                                            border: "1px solid",
                                            borderColor: isActive ? "#22396F" : "#e2e8f0",
                                            backgroundColor: isActive ? "#22396F" : "#f8fafc",
                                            color: isActive ? "#FCF1D0" : "#0D1C42",
                                            fontWeight: isActive ? 700 : 500,
                                            cursor: "pointer",
                                        }}
                                    >
                                        {idx + 1}. {lesson.title}
                                        {completedLessonIds.has(lesson.id) ? " ✓" : ""}
                                    </button>
                                );
                            })}
                        </div>
                    </aside>
                </div>
            )}
        </section>
    );
}

export default function CourseLearnPage() {
    return (
        <Suspense fallback={<section style={{ padding: "3rem 5%", textAlign: "center", color: "#0D1C42" }}><p>Loading course player...</p></section>}>
            <CourseLearnContent />
        </Suspense>
    );
}
