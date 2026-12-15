"use client";

import { useState, FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "../../context/AuthContext";

export default function RegisterPage() {
    const { register } = useAuth();
    const router = useRouter();

    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [submitting, setSubmitting] = useState(false);

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        setError("");
        setSuccess("");
        setSubmitting(true);

        const result = await register(name, email, password);
        setSubmitting(false);

        if (!result.success) {
            setError(result.message || "Registration failed");
            return;
        }

        setSuccess("Account created! Redirecting to login...");
        setTimeout(() => {
            router.push("/login");
        }, 1200);
    };

    return (
        <section className="min-h-[calc(100vh-72px)] flex items-center justify-center px-4 py-10 bg-[#38BDF8]/35">
            <div className="w-full max-w-md bg-[#F8FAFC] rounded-2xl p-8 shadow-xl">
                <h1 className="text-2xl font-extrabold text-[#0B1120] text-center mb-1">
                    Create Account
                </h1>
                <p className="text-sm text-[#2563EB] text-center font-medium mb-6">
                    Join CODES-PLATFORM as a student
                </p>

                {error && (
                    <div className="bg-[#0B1120] text-[#38BDF8] px-4 py-3 rounded-xl mb-4 text-sm font-medium shadow-sm">
                        {error}
                    </div>
                )}

                {success && (
                    <div className="bg-[#38BDF8] text-[#0B1120] px-4 py-3 rounded-xl mb-4 text-sm font-semibold shadow-sm">
                        {success}
                    </div>
                )}

                <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                    <div>
                        <label htmlFor="name" className="block text-sm font-semibold text-[#0B1120] mb-1.5">
                            Full Name
                        </label>
                        <input
                            id="name"
                            type="text"
                            required
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="Rahul Sharma"
                            className="w-full px-3.5 py-2.5 rounded-xl bg-[#38BDF8]/25 text-[#0B1120] text-sm shadow-inner focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                        />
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
                            minLength={6}
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="Minimum 6 characters"
                            className="w-full px-3.5 py-2.5 rounded-xl bg-[#38BDF8]/25 text-[#0B1120] text-sm shadow-inner focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={submitting}
                        className="mt-2 py-3 rounded-xl bg-[#2563EB] text-[#F8FAFC] font-bold text-base shadow-md hover:shadow-lg hover:bg-[#0B1120] transition cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                    >
                        {submitting ? "Creating Account..." : "Register →"}
                    </button>
                </form>

                <p className="text-center text-sm text-[#0B1120]/80 mt-6">
                    Already have an account?{" "}
                    <Link href="/login" className="text-[#2563EB] font-bold hover:underline">
                        Login here
                    </Link>
                </p>
            </div>
        </section>
    );
}
