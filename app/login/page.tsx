"use client";

import { useState, FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "../../context/AuthContext";

export default function LoginPage() {
    const { login, logout } = useAuth();
    const router = useRouter();

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [role, setRole] = useState<"STUDENT" | "ADMIN">("STUDENT");
    const [error, setError] = useState("");
    const [submitting, setSubmitting] = useState(false);

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        setError("");
        setSubmitting(true);

        const normalizedEmail = email.trim().toLowerCase();
        const result = await login(normalizedEmail, password);
        setSubmitting(false);

        if (!result.success) {
            setError(result.message || "Invalid email or password");
            return;
        }

        if (role === "ADMIN" && result.user?.role !== "ADMIN") {
            logout();
            setError("Access Denied: This account does not have Admin privileges.");
            return;
        }

        router.push(role === "ADMIN" ? "/admin" : "/dashboard");
    };

    return (
        <section className="min-h-[calc(100vh-72px)] flex items-center justify-center px-4 py-10 bg-[#38BDF8]/35">
            <div className="w-full max-w-md bg-[#F8FAFC] rounded-2xl p-8 shadow-xl">
                <h1 className="text-2xl font-extrabold text-[#0B1120] text-center mb-1">
                    Welcome Back
                </h1>
                <p className="text-sm text-[#2563EB] text-center font-medium mb-6">
                    Login to continue learning on CODES-PLATFORM
                </p>

                {error && (
                    <div
                        role="alert"
                        aria-live="polite"
                        className="mb-4 rounded-xl border border-[#991B1B]/20 bg-[#FEE2E2] px-4 py-3 text-sm font-medium text-[#991B1B] shadow-sm dark:bg-[#450A0A] dark:text-[#FECACA]"
                    >
                        <span className="mr-2" aria-hidden="true">!</span>
                        {error}
                    </div>
                )}

                <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                    <div className="grid grid-cols-2 gap-2">
                        {(["STUDENT", "ADMIN"] as const).map((r) => (
                            <button
                                key={r}
                                type="button"
                                onClick={() => setRole(r)}
                                className={`py-2.5 rounded-xl font-bold text-sm transition cursor-pointer shadow-sm ${
                                    role === r
                                        ? "bg-[#2563EB] text-[#F8FAFC] shadow-md"
                                        : "bg-[#38BDF8]/60 text-[#0B1120] hover:bg-[#38BDF8]"
                                }`}
                            >
                                {r === "STUDENT" ? "Student" : "Admin"}
                            </button>
                        ))}
                    </div>

                    <div>
                        <label htmlFor="email" className="block text-sm font-semibold text-[#0B1120] mb-1.5">
                            Email Address
                        </label>
                        <input
                            id="email"
                            type="email"
                            required
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="you@example.com"
                            className="w-full px-3.5 py-2.5 rounded-xl bg-[#38BDF8]/25 text-[#0B1120] text-sm shadow-inner focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                        />
                    </div>

                    <div>
                        <label htmlFor="password" className="block text-sm font-semibold text-[#0B1120] mb-1.5">
                            Password
                        </label>
                        <input
                            id="password"
                            type="password"
                            required
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="••••••••"
                            className="w-full px-3.5 py-2.5 rounded-xl bg-[#38BDF8]/25 text-[#0B1120] text-sm shadow-inner focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={submitting}
                        className="mt-2 py-3 rounded-xl bg-[#2563EB] text-[#F8FAFC] font-bold text-base shadow-md hover:shadow-lg hover:bg-[#0B1120] transition cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                    >
                        {submitting ? "Logging in..." : "Login →"}
                    </button>
                </form>

                <p className="text-center text-sm text-[#0B1120]/80 mt-4">
                    <Link href="/forgot-password" className="text-[#2563EB] font-bold hover:underline">
                        Forgot your password?
                    </Link>
                </p>

                <p className="text-center text-sm text-[#0B1120]/80 mt-6">
                    Don&apos;t have an account?{" "}
                    <Link href="/register" className="text-[#2563EB] font-bold hover:underline">
                        Register here
                    </Link>
                </p>
            </div>
        </section>
    );
}
