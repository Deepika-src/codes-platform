"use client";

import { FormEvent, Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000";

function ResetPasswordForm() {
    const searchParams = useSearchParams();
    const token = searchParams.get("token") || "";
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");

    const handleSubmit = async (event: FormEvent) => {
        event.preventDefault();
        setMessage("");
        setError("");

        if (!token) {
            setError("This password reset link is invalid or has expired.");
            return;
        }
        if (password.length < 8 || password.length > 72) {
            setError("Password must be between 8 and 72 characters.");
            return;
        }
        if (password !== confirmPassword) {
            setError("Passwords do not match.");
            return;
        }

        setSubmitting(true);
        try {
            const response = await fetch(`${API_URL}/auth/reset-password`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ token, password }),
            });
            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || "This password reset link is invalid or has expired."
                );
            }

            setMessage("Password reset successfully. You can now log in.");
            setPassword("");
            setConfirmPassword("");
        } catch (caughtError) {
            setError(
                caughtError instanceof Error
                    ? caughtError.message
                    : "Unable to reset your password."
            );
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <section className="min-h-[calc(100vh-72px)] flex items-center justify-center px-4 py-10 bg-[#38BDF8]/35">
            <div className="w-full max-w-md bg-[#F8FAFC] rounded-2xl p-8 shadow-xl">
                <h1 className="text-2xl font-extrabold text-[#0B1120] text-center mb-1">
                    Reset Password
                </h1>
                <p className="text-sm text-[#2563EB] text-center font-medium mb-6">
                    Choose a new password for your account.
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

                <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                    <div>
                        <label htmlFor="reset-password" className="block text-sm font-semibold text-[#0B1120] mb-1.5">
                            New Password
                        </label>
                        <input
                            id="reset-password"
                            type="password"
                            required
                            minLength={8}
                            maxLength={72}
                            value={password}
                            onChange={(event) => setPassword(event.target.value)}
                            autoComplete="new-password"
                            className="w-full px-3.5 py-2.5 rounded-xl bg-[#38BDF8]/25 text-[#0B1120] text-sm shadow-inner focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                        />
                    </div>
                    <div>
                        <label htmlFor="confirm-reset-password" className="block text-sm font-semibold text-[#0B1120] mb-1.5">
                            Confirm New Password
                        </label>
                        <input
                            id="confirm-reset-password"
                            type="password"
                            required
                            minLength={8}
                            maxLength={72}
                            value={confirmPassword}
                            onChange={(event) => setConfirmPassword(event.target.value)}
                            autoComplete="new-password"
                            className="w-full px-3.5 py-2.5 rounded-xl bg-[#38BDF8]/25 text-[#0B1120] text-sm shadow-inner focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                        />
                    </div>
                    <button
                        type="submit"
                        disabled={submitting || !token}
                        className="mt-2 py-3 rounded-xl bg-[#2563EB] text-[#F8FAFC] font-bold text-base shadow-md hover:shadow-lg hover:bg-[#0B1120] transition disabled:opacity-60 disabled:cursor-not-allowed"
                    >
                        {submitting ? "Resetting..." : "Reset password"}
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

export default function ResetPasswordPage() {
    return (
        <Suspense fallback={<p className="p-10 text-center">Loading reset form...</p>}>
            <ResetPasswordForm />
        </Suspense>
    );
}
