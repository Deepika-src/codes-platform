"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "../../context/AuthContext";

interface EnrolledCourse {
    id: string;
    courseId: string;
    enrolledAt: string;
    course: {
        id: string;
        title: string;
        description: string | null;
        thumbnail: string | null;
        price: number;
    };
}

interface PaymentRecord {
    id: string;
    amount: string | number;
    currency: string;
    status: string;
    createdAt?: string;
    course?: {
        title: string;
    };
}

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000";

export default function StudentDashboardPage() {
    const { user, token, loading: authLoading, logout } = useAuth();
    const router = useRouter();

    const [enrollments, setEnrollments] = useState<EnrolledCourse[]>([]);
    const [payments, setPayments] = useState<PaymentRecord[]>([]);
    const [loadingData, setLoadingData] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        if (!authLoading && !user) {
            router.push("/login");
        }
    }, [authLoading, user, router]);

    useEffect(() => {
        if (!token) return;

        async function fetchDashboardData() {
            setLoadingData(true);
            setError("");
            try {
                const [enrollRes, payRes] = await Promise.all([
                    fetch(`${API_URL}/enrollments/my-courses`, {
                        headers: { Authorization: `Bearer ${token}` },
                    }),
                    fetch(`${API_URL}/payments/my-payments`, {
                        headers: { Authorization: `Bearer ${token}` },
                    }),
                ]);

                if (enrollRes.ok) {
                    const enrollData = await enrollRes.json();
                    setEnrollments(Array.isArray(enrollData) ? enrollData : []);
                }

                if (payRes.ok) {
                    const payData = await payRes.json();
                    setPayments(Array.isArray(payData) ? payData : []);
                }
            } catch {
                setError("Failed to load dashboard data.");
            } finally {
                setLoadingData(false);
            }
        }

        fetchDashboardData();
    }, [token]);

    if (authLoading || !user) {
        return (
            <section className="py-12 px-6 text-center text-[#0B1120]">
                <p>Loading your dashboard...</p>
            </section>
        );
    }

    return (
        <section className="max-w-7xl mx-auto px-6 py-10">
            {/* Header */}
            <div className="bg-[#0B1120] text-[#F8FAFC] p-8 rounded-2xl shadow-xl flex flex-wrap justify-between items-center gap-4 mb-8">
                <div>
                    <h1 className="text-2xl md:text-3xl font-extrabold text-[#F8FAFC]">
                        Welcome, {user.name}
                    </h1>
                    <p className="mt-1 text-sm text-[#38BDF8]">
                        {user.email} • {user.role}
                    </p>
                </div>

                <div className="flex flex-wrap gap-3">
                    {user.role === "ADMIN" && (
                        <Link
                            href="/admin"
                            className="px-5 py-2.5 rounded-xl bg-[#38BDF8] text-[#0B1120] font-bold text-sm shadow-md hover:shadow-lg transition"
                        >
                            Admin Panel
                        </Link>
                    )}
                    <button
                        type="button"
                        onClick={() => {
                            logout();
                            router.push("/");
                        }}
                        className="px-5 py-2.5 rounded-xl bg-[#2563EB] text-[#F8FAFC] font-semibold text-sm shadow-md hover:shadow-lg hover:bg-[#38BDF8] hover:text-[#0B1120] transition cursor-pointer"
                    >
                        Logout
                    </button>
                </div>
            </div>

            {error && (
                <div className="bg-[#0B1120] text-[#38BDF8] px-4 py-3 rounded-xl mb-6 text-sm font-medium shadow-sm">
                    {error}
                </div>
            )}

            {/* My Enrolled Courses */}
            <div className="mb-10">
                <h2 className="text-2xl font-extrabold text-[#0B1120] mb-4">
                    My Enrolled Courses ({enrollments.length})
                </h2>

                {loadingData ? (
                    <p className="text-[#0B1120]/70">Loading courses...</p>
                ) : enrollments.length === 0 ? (
                    <div className="p-8 bg-[#38BDF8]/45 rounded-2xl text-center text-[#0B1120] shadow-md">
                        <p className="mb-4 font-medium">You have not enrolled in any courses yet.</p>
                        <Link
                            href="/#courses"
                            className="inline-block px-6 py-3 rounded-xl bg-[#2563EB] text-[#F8FAFC] font-bold text-sm shadow-md hover:shadow-lg hover:bg-[#0B1120] transition"
                        >
                            Explore Courses →
                        </Link>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                        {enrollments.map((item) => (
                            <div
                                key={item.id}
                                className="bg-[#F8FAFC] rounded-2xl overflow-hidden shadow-md hover:shadow-xl transition-shadow flex flex-col"
                            >
                                {item.course.thumbnail ? (
                                    <img
                                        src={item.course.thumbnail}
                                        alt={item.course.title}
                                        className="w-full h-44 object-cover"
                                    />
                                ) : (
                                    <div className="w-full h-44 bg-[#2563EB] text-[#F8FAFC] flex items-center justify-center font-extrabold tracking-wide">
                                        CODES-PLATFORM
                                    </div>
                                )}

                                <div className="p-5 flex-1 flex flex-col">
                                    <h3 className="text-lg font-bold text-[#0B1120] mb-2">
                                        {item.course.title}
                                    </h3>
                                    <p className="text-sm text-[#0B1120]/75 mb-5 flex-1">
                                        {item.course.description || "Start learning this course."}
                                    </p>
                                    <Link
                                        href={`/courses/${item.courseId}/learn`}
                                        className="block text-center py-3 rounded-xl bg-[#2563EB] text-[#F8FAFC] font-bold text-sm shadow-md hover:shadow-lg hover:bg-[#0B1120] transition"
                                    >
                                        Continue Learning →
                                    </Link>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Payment History */}
            <div>
                <h2 className="text-2xl font-extrabold text-[#0B1120] mb-4">
                    Payment History ({payments.length})
                </h2>

                {loadingData ? (
                    <p className="text-[#0B1120]/70">Loading payments...</p>
                ) : payments.length === 0 ? (
                    <p className="text-[#0B1120]/70">No payment records found.</p>
                ) : (
                    <div className="overflow-x-auto rounded-2xl shadow-md">
                        <table className="w-full bg-[#F8FAFC] text-left border-collapse">
                            <thead>
                                <tr className="bg-[#0B1120] text-[#F8FAFC]">
                                    <th className="px-5 py-3.5 text-sm font-bold">Course</th>
                                    <th className="px-5 py-3.5 text-sm font-bold">Amount</th>
                                    <th className="px-5 py-3.5 text-sm font-bold">Status</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[#38BDF8]/60">
                                {payments.map((p) => {
                                    const isPaid = p.status === "SUCCESS" || p.status === "PAID" || p.status === "COMPLETED";
                                    return (
                                        <tr key={p.id} className="hover:bg-[#38BDF8]/20 transition">
                                            <td className="px-5 py-3.5 text-[#0B1120] font-semibold text-sm">
                                                {p.course?.title || "Course"}
                                            </td>
                                            <td className="px-5 py-3.5 text-[#0B1120] text-sm">
                                                ₹{Number(p.amount).toLocaleString("en-IN")} {p.currency}
                                            </td>
                                            <td className="px-5 py-3.5">
                                                <span
                                                    className={`inline-block px-3 py-1 rounded-full text-xs font-bold shadow-sm ${
                                                        isPaid
                                                            ? "bg-[#38BDF8] text-[#0B1120]"
                                                            : "bg-[#0B1120] text-[#F8FAFC]"
                                                    }`}
                                                >
                                                    {p.status}
                                                </span>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </section>
    );
}
