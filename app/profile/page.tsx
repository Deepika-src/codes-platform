"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "../../context/AuthContext";

interface ProfileUser {
    id: string;
    name: string;
    email: string;
    role: "STUDENT" | "ADMIN";
    createdAt?: string;
    updatedAt?: string;
}

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000";

export default function ProfilePage() {
    const { user, token, loading: authLoading, logout, refreshProfile } = useAuth();
    const router = useRouter();

    const [profile, setProfile] = useState<ProfileUser | null>(null);
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [currentPassword, setCurrentPassword] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [loading, setLoading] = useState(true);
    const [savingProfile, setSavingProfile] = useState(false);
    const [savingPassword, setSavingPassword] = useState(false);
    const [error, setError] = useState("");
    const [profileSuccess, setProfileSuccess] = useState("");
    const [passwordSuccess, setPasswordSuccess] = useState("");

    const handleExpiredSession = () => {
        logout();
        router.replace("/login");
    };

    useEffect(() => {
        if (authLoading) {
            return;
        }

        if (!user || !token) {
            router.replace("/login");
            return;
        }

        loadProfile();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [authLoading, user, token]);

    const loadProfile = async () => {
        if (!token) return;

        setLoading(true);
        setError("");

        try {
            const res = await fetch(`${API_URL}/auth/profile`, {
                headers: { Authorization: `Bearer ${token}` },
            });
            const data = await res.json();

            if (res.status === 401) {
                handleExpiredSession();
                return;
            }
            if (!res.ok) {
                throw new Error(data.message || "Failed to load profile.");
            }

            const profileUser = data.user as ProfileUser;
            setProfile(profileUser);
            setName(profileUser.name);
            setEmail(profileUser.email);
        } catch (caughtError) {
            setError(caughtError instanceof Error ? caughtError.message : "Failed to load profile.");
        } finally {
            setLoading(false);
        }
    };

    const handleProfileSubmit = async (e: FormEvent) => {
        e.preventDefault();
        setProfileSuccess("");
        setError("");

        const trimmedName = name.trim();
        const trimmedEmail = email.trim();

        if (trimmedName.length < 2) {
            setError("Name must be at least 2 characters.");
            return;
        }
        if (trimmedName.length > 100) {
            setError("Name must be 100 characters or fewer.");
            return;
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
            setError("Enter a valid email address.");
            return;
        }

        setSavingProfile(true);

        try {
            const res = await fetch(`${API_URL}/auth/profile`, {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({ name: trimmedName, email: trimmedEmail }),
            });
            const data = await res.json();

            if (res.status === 401) {
                handleExpiredSession();
                return;
            }
            if (!res.ok) {
                throw new Error(data.message || "Failed to update profile.");
            }

            setProfile(data.user as ProfileUser);
            setName(data.user.name);
            setEmail(data.user.email);
            await refreshProfile();
            setProfileSuccess("Profile updated successfully.");
        } catch (caughtError) {
            setError(caughtError instanceof Error ? caughtError.message : "Failed to update profile.");
        } finally {
            setSavingProfile(false);
        }
    };

    const handlePasswordSubmit = async (e: FormEvent) => {
        e.preventDefault();
        setPasswordSuccess("");
        setError("");

        if (!currentPassword) {
            setError("Enter your current password.");
            return;
        }
        if (newPassword.length < 8) {
            setError("New password must be at least 8 characters.");
            return;
        }
        if (newPassword.length > 72) {
            setError("New password must be 72 characters or fewer.");
            return;
        }
        if (newPassword !== confirmPassword) {
            setError("New passwords do not match.");
            return;
        }

        setSavingPassword(true);

        try {
            const res = await fetch(`${API_URL}/auth/profile/password`, {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({ currentPassword, newPassword }),
            });
            const data = await res.json();

            if (res.status === 401) {
                if (data.message === "Current password is incorrect") {
                    setError(data.message);
                    return;
                }
                handleExpiredSession();
                return;
            }
            if (!res.ok) {
                throw new Error(data.message || "Failed to change password.");
            }

            setCurrentPassword("");
            setNewPassword("");
            setConfirmPassword("");
            setPasswordSuccess("Password changed successfully.");
        } catch (caughtError) {
            setError(caughtError instanceof Error ? caughtError.message : "Failed to change password.");
        } finally {
            setSavingPassword(false);
        }
    };

    if (authLoading || loading) {
        return (
            <section className="min-h-[calc(100vh-72px)] flex items-center justify-center px-6">
                <p className="text-[#475569] dark:text-[#F8FAFC]/70">Loading profile...</p>
            </section>
        );
    }

    if (!profile) {
        return (
            <section className="min-h-[calc(100vh-72px)] flex items-center justify-center px-6">
                <div className="w-full max-w-md rounded-2xl bg-[#FEE2E2] p-5 text-center text-[#991B1B]">
                    {error || "Unable to load profile."}
                </div>
            </section>
        );
    }

    return (
        <section className="min-h-[calc(100vh-72px)] px-4 py-10 md:px-6">
            <div className="mx-auto max-w-5xl">
                <div className="mb-8 rounded-2xl bg-[#0B1120] p-6 text-[#F8FAFC] shadow-xl md:p-8">
                    <p className="mb-2 text-xs font-bold uppercase tracking-widest text-[#38BDF8]">Account profile</p>
                    <h1 className="text-2xl font-extrabold md:text-3xl">{profile.name}</h1>
                    <p className="mt-2 text-sm text-[#F8FAFC]/75">{profile.email}</p>
                    <span className="mt-4 inline-block rounded-full bg-[#38BDF8] px-3 py-1 text-xs font-bold text-[#0B1120]">
                        {profile.role}
                    </span>
                    <dl className="mt-6 grid gap-3 border-t border-[#F8FAFC]/15 pt-5 text-sm sm:grid-cols-2">
                        <div>
                            <dt className="text-[#F8FAFC]/60">Account type</dt>
                            <dd className="mt-1 font-semibold">{profile.role === "ADMIN" ? "Administrator" : "Student"}</dd>
                        </div>
                        {profile.createdAt && (
                            <div>
                                <dt className="text-[#F8FAFC]/60">Member since</dt>
                                <dd className="mt-1 font-semibold">
                                    <time dateTime={profile.createdAt}>
                                        {new Date(profile.createdAt).toLocaleDateString()}
                                    </time>
                                </dd>
                            </div>
                        )}
                    </dl>
                </div>

                {error && (
                    <div role="alert" className="mb-6 rounded-xl bg-[#FEE2E2] px-4 py-3 font-semibold text-[#991B1B] dark:bg-[#450A0A] dark:text-[#FECACA]">
                        {error}
                    </div>
                )}

                <div className="grid gap-6 lg:grid-cols-2">
                    <div className="rounded-2xl border border-[#38BDF8]/30 bg-[#F8FAFC] p-6 shadow-lg dark:border-[#38BDF8]/20 dark:bg-[#172554]">
                        <h2 className="mb-5 text-xl font-bold text-[#0B1120] dark:text-[#F8FAFC]">Edit profile</h2>
                        {profileSuccess && (
                            <div role="status" className="mb-4 rounded-xl bg-[#DCFCE7] px-4 py-3 text-sm font-semibold text-[#166534] dark:bg-[#14532D] dark:text-[#DCFCE7]">
                                {profileSuccess}
                            </div>
                        )}
                        <form onSubmit={handleProfileSubmit} className="grid gap-4">
                            <div>
                                <label htmlFor="profile-name" className="mb-1.5 block text-sm font-semibold text-[#0B1120] dark:text-[#F8FAFC]">Full name</label>
                                <input
                                    id="profile-name"
                                    type="text"
                                    minLength={2}
                                    maxLength={100}
                                    required
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    className="w-full rounded-xl border border-[#38BDF8]/40 bg-[#38BDF8]/15 px-3.5 py-2.5 text-sm text-[#0B1120] outline-none focus:ring-2 focus:ring-[#2563EB] dark:border-[#38BDF8]/30 dark:text-[#F8FAFC]"
                                />
                            </div>
                            <div>
                                <label htmlFor="profile-email" className="mb-1.5 block text-sm font-semibold text-[#0B1120] dark:text-[#F8FAFC]">Email address</label>
                                <input
                                    id="profile-email"
                                    type="email"
                                    maxLength={254}
                                    required
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    className="w-full rounded-xl border border-[#38BDF8]/40 bg-[#38BDF8]/15 px-3.5 py-2.5 text-sm text-[#0B1120] outline-none focus:ring-2 focus:ring-[#2563EB] dark:border-[#38BDF8]/30 dark:text-[#F8FAFC]"
                                />
                            </div>
                            <button
                                type="submit"
                                disabled={savingProfile}
                                className="mt-1 rounded-xl bg-[#2563EB] px-5 py-3 font-bold text-[#F8FAFC] shadow-md transition hover:bg-[#0B1120] disabled:cursor-not-allowed disabled:opacity-60"
                            >
                                {savingProfile ? "Saving..." : "Save profile"}
                            </button>
                        </form>
                    </div>

                    <div className="rounded-2xl border border-[#38BDF8]/30 bg-[#F8FAFC] p-6 shadow-lg dark:border-[#38BDF8]/20 dark:bg-[#172554]">
                        <h2 className="mb-5 text-xl font-bold text-[#0B1120] dark:text-[#F8FAFC]">Change password</h2>
                        {passwordSuccess && (
                            <div role="status" className="mb-4 rounded-xl bg-[#DCFCE7] px-4 py-3 text-sm font-semibold text-[#166534] dark:bg-[#14532D] dark:text-[#DCFCE7]">
                                {passwordSuccess}
                            </div>
                        )}
                        <form onSubmit={handlePasswordSubmit} className="grid gap-4">
                            <div>
                                <label htmlFor="current-password" className="mb-1.5 block text-sm font-semibold text-[#0B1120] dark:text-[#F8FAFC]">Current password</label>
                                <input
                                    id="current-password"
                                    type="password"
                                    required
                                    value={currentPassword}
                                    onChange={(e) => setCurrentPassword(e.target.value)}
                                    autoComplete="current-password"
                                    className="w-full rounded-xl border border-[#38BDF8]/40 bg-[#38BDF8]/15 px-3.5 py-2.5 text-sm text-[#0B1120] outline-none focus:ring-2 focus:ring-[#2563EB] dark:border-[#38BDF8]/30 dark:text-[#F8FAFC]"
                                />
                            </div>
                            <div>
                                <label htmlFor="new-password" className="mb-1.5 block text-sm font-semibold text-[#0B1120] dark:text-[#F8FAFC]">New password</label>
                                <input
                                    id="new-password"
                                    type="password"
                                    minLength={8}
                                    maxLength={72}
                                    required
                                    value={newPassword}
                                    onChange={(e) => setNewPassword(e.target.value)}
                                    autoComplete="new-password"
                                    className="w-full rounded-xl border border-[#38BDF8]/40 bg-[#38BDF8]/15 px-3.5 py-2.5 text-sm text-[#0B1120] outline-none focus:ring-2 focus:ring-[#2563EB] dark:border-[#38BDF8]/30 dark:text-[#F8FAFC]"
                                />
                            </div>
                            <div>
                                <label htmlFor="confirm-password" className="mb-1.5 block text-sm font-semibold text-[#0B1120] dark:text-[#F8FAFC]">Confirm new password</label>
                                <input
                                    id="confirm-password"
                                    type="password"
                                    minLength={8}
                                    maxLength={72}
                                    required
                                    value={confirmPassword}
                                    onChange={(e) => setConfirmPassword(e.target.value)}
                                    autoComplete="new-password"
                                    className="w-full rounded-xl border border-[#38BDF8]/40 bg-[#38BDF8]/15 px-3.5 py-2.5 text-sm text-[#0B1120] outline-none focus:ring-2 focus:ring-[#2563EB] dark:border-[#38BDF8]/30 dark:text-[#F8FAFC]"
                                />
                            </div>
                            <button
                                type="submit"
                                disabled={savingPassword}
                                className="mt-1 rounded-xl bg-[#2563EB] px-5 py-3 font-bold text-[#F8FAFC] shadow-md transition hover:bg-[#0B1120] disabled:cursor-not-allowed disabled:opacity-60"
                            >
                                {savingPassword ? "Changing..." : "Change password"}
                            </button>
                        </form>
                    </div>
                </div>
            </div>
        </section>
    );
}
