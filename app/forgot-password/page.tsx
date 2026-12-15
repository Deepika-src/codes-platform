"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000";

export default function ForgotPasswordPage() {
    const [email, setEmail] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");

    const handleForgotPassword = async (event: FormEvent) => {
        event.preventDefault();
        setSubmitting(true);
        setMessage("");
        setError("");

        try {
            const response = await fetch(`${API_URL}/auth/forgot-password`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email: email.trim().toLowerCase() }),
            });
            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Unable to process your request.");
            }

            setMessage(
                "If an account exists for that email, a password reset link has been sent."
            );
        } catch (caughtError) {
            setError(
                caughtError instanceof Error
                    ? caughtError.message
                    : "Unable to process your request."
            );
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <section className="min-h-[calc(100vh-72px)] flex items-center justify-center px-4 py-10 bg-[#38BDF8]/35">
            <div className="w-full max-w-md bg-[#F8FAFC] rounded-2xl p-8 shadow-xl">
                <h1 className="text-2xl font-extrabold text-[#0B1120] text-center mb-1">
                    Forgot Password
                </h1>
                <p className="text-sm text-[#2563EB] text-center font-medium mb-6">
                    Enter your email to receive a secure reset link.
                </p>

                {error && (
                    <div role="alert" className="mb-4 rounded-xl bg-[#FEE2E2] px-4 py-3 text-sm font-medium text-[#991B1B]">
                        {error}
                    </div>
                )}
                {message && (
                    <div role="status" className="mb-4 rounded-xl bg-[#DCFCE7] px-4 py-3 text-sm font-medium text-[#166534]">
                        {message}
                    </div>
                )}

                <form onSubmit={handleForgotPassword} className="flex flex-col gap-4">
                    <div>
                        <label htmlFor="forgot-email" className="block text-sm font-semibold text-[#0B1120] mb-1.5">
                            Email Address
                        </label>
                        <input
                            id="forgot-email"
                            type="email"
                            required
                            maxLength={254}
                            value={email}
                            onChange={(event) => setEmail(event.target.value)}
                            placeholder="you@example.com"
                            autoComplete="email"
                            className="w-full px-3.5 py-2.5 rounded-xl bg-[#38BDF8]/25 text-[#0B1120] text-sm shadow-inner focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                        />
                    </div>
                    <button
                        type="submit"
                        disabled={submitting}
                        className="mt-2 py-3 rounded-xl bg-[#2563EB] text-[#F8FAFC] font-bold text-base shadow-md hover:shadow-lg hover:bg-[#0B1120] transition disabled:opacity-60 disabled:cursor-not-allowed"
                    >
                        {submitting ? "Sending..." : "Send reset link"}
                    </button>
                </form>

                <p className="text-center text-sm text-[#0B1120]/80 mt-6">
                    <Link href="/login" className="text-[#2563EB] font-bold hover:underline">
                        Back to login
                    </Link>
                </p>
            </div>
        </section>
    );
}
