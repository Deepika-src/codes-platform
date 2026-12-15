"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "../context/AuthContext";
import ThemeToggle from "./ThemeToggle";

export default function Navbar() {
    const { user, loading, logout } = useAuth();
    const router = useRouter();
    const [menuOpen, setMenuOpen] = useState(false);

    const handleLogout = () => {
        setMenuOpen(false);
        logout();
        router.push("/");
    };

    return (
        <header className="sticky top-0 z-50 bg-[#F8FAFC]/95 dark:bg-[#0B1120]/95 backdrop-blur-md shadow-sm transition-colors">
            <div className="max-w-7xl mx-auto px-6 py-3 flex items-center justify-between gap-4">
                <Link href="/" className="flex items-center shrink-0" aria-label="CODES-PLATFORM Home">
                    <img
                        src="/codes-platform-logo.png"
                        alt="CODES-PLATFORM"
                        className="h-16 sm:h-20 w-auto object-contain"
                    />
                </Link>

                <nav className="relative" aria-label="Main navigation">
                    <button
                        type="button"
                        className="md:hidden inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#38BDF8] text-[#0B1120] font-semibold text-sm shadow-sm hover:shadow-md transition"
                        onClick={() => setMenuOpen(!menuOpen)}
                        aria-expanded={menuOpen}
                        aria-label="Toggle navigation menu"
                    >
                        <span>Menu</span>
                        <span>☰</span>
                    </button>

                    <div
                        className={`${
                            menuOpen ? "flex" : "hidden"
                        } md:flex flex-col md:flex-row md:items-center gap-3 md:gap-6 absolute md:static right-0 top-12 bg-[#F8FAFC] dark:bg-[#172554] p-5 md:p-0 rounded-2xl md:rounded-none shadow-2xl md:shadow-none min-w-[220px] md:min-w-0 z-50 whitespace-nowrap`}
                        onClick={() => setMenuOpen(false)}
                    >
                        <Link href="/" className="text-base font-semibold text-[#0B1120] dark:text-[#F8FAFC] hover:text-[#2563EB] dark:hover:text-[#38BDF8] transition py-1.5 md:py-0">
                            Home
                        </Link>
                        <Link href="/#courses" className="text-base font-semibold text-[#0B1120] dark:text-[#F8FAFC] hover:text-[#2563EB] dark:hover:text-[#38BDF8] transition py-1.5 md:py-0">
                            Courses
                        </Link>
                        <Link href="/#about" className="text-base font-semibold text-[#0B1120] dark:text-[#F8FAFC] hover:text-[#2563EB] dark:hover:text-[#38BDF8] transition py-1.5 md:py-0">
                            About Us
                        </Link>
                        <Link href="/checkout" className="text-base font-semibold text-[#0B1120] dark:text-[#F8FAFC] hover:text-[#2563EB] dark:hover:text-[#38BDF8] transition py-1.5 md:py-0">
                            Checkout
                        </Link>
                        <ThemeToggle />

                        {!loading && !user && (
                            <>
                                <Link href="/login" className="text-base font-semibold text-[#0B1120] hover:text-[#2563EB] transition py-1.5 md:py-0">
                                    Login
                                </Link>
                                <Link
                                    href="/register"
                                    className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-[#2563EB] text-[#F8FAFC] text-base font-bold shadow-md hover:shadow-lg hover:bg-[#0B1120] transition"
                                >
                                    Register →
                                </Link>
                            </>
                        )}

                        {!loading && user && (
                            <>
                                <Link
                                    href="/profile"
                                    className="text-base font-semibold text-[#0B1120] dark:text-[#F8FAFC] hover:text-[#2563EB] dark:hover:text-[#38BDF8] transition py-1.5 md:py-0"
                                >
                                    Profile
                                </Link>
                                <Link
                                    href={user.role === "ADMIN" ? "/admin" : "/dashboard"}
                                    className="text-base font-semibold text-[#0B1120] hover:text-[#2563EB] transition py-1.5 md:py-0"
                                >
                                    {user.role === "ADMIN" ? "Admin Panel" : "Dashboard"}
                                </Link>
                                <button
                                    type="button"
                                    onClick={handleLogout}
                                    className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-[#2563EB] text-[#F8FAFC] text-base font-bold shadow-md hover:shadow-lg hover:bg-[#0B1120] transition cursor-pointer"
                                >
                                    Logout
                                </button>
                            </>
                        )}
                    </div>
                </nav>
            </div>
        </header>
    );
}
