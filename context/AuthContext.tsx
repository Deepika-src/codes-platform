"use client";

import React, { createContext, useContext, useEffect, useState } from "react";

export interface User {
    id: string;
    name: string;
    email: string;
    role: "STUDENT" | "ADMIN";
}

interface AuthContextType {
    user: User | null;
    token: string | null;
    loading: boolean;
    login: (email: string, password: string) => Promise<{ success: boolean; message?: string; user?: User }>;
    register: (name: string, email: string, password: string) => Promise<{ success: boolean; message?: string }>;
    logout: () => void;
    refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000";
const TOKEN_KEY = "codes_platform_token";

export function AuthProvider({ children }: { children: React.ReactNode }) {
    const [user, setUser] = useState<User | null>(null);
    const [token, setToken] = useState<string | null>(null);
    const [loading, setLoading] = useState<boolean>(true);

    const fetchProfile = async (jwt: string) => {
        try {
            const res = await fetch(`${API_URL}/auth/profile`, {
                headers: {
                    Authorization: `Bearer ${jwt}`,
                },
            });

            if (!res.ok) {
                localStorage.removeItem(TOKEN_KEY);
                setToken(null);
                setUser(null);
                return;
            }

            const data = await res.json();
            setUser(data.user);
            setToken(jwt);
            return data.user as User;
        } catch {
            localStorage.removeItem(TOKEN_KEY);
            setToken(null);
            setUser(null);
            return undefined;
        }
    };

    useEffect(() => {
        const savedToken = localStorage.getItem(TOKEN_KEY);
        if (savedToken) {
            fetchProfile(savedToken).finally(() => setLoading(false));
        } else {
            setLoading(false);
        }
    }, []);

    const login = async (email: string, password: string) => {
        const controller = new AbortController();
        const timeout = window.setTimeout(() => controller.abort(), 10000);

        try {
            const res = await fetch(`${API_URL}/auth/login`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email, password }),
                signal: controller.signal,
            });

            const data = await res.json();

            if (!res.ok) {
                return { success: false, message: data.message || "Login failed" };
            }

            const jwt = data.access_token || data.token;
            if (!jwt) {
                return { success: false, message: "Token not received from server" };
            }

            localStorage.setItem(TOKEN_KEY, jwt);
            setToken(jwt);
            const profileUser = await fetchProfile(jwt);

            return { success: true, user: profileUser };
        } catch (caughtError) {
            if (caughtError instanceof DOMException && caughtError.name === "AbortError") {
                return { success: false, message: "Login timed out. Please check that the backend is running and try again." };
            }
            return { success: false, message: "Cannot connect to the server. Make sure the backend is running on port 3000." };
        } finally {
            window.clearTimeout(timeout);
        }
    };

    const register = async (name: string, email: string, password: string) => {
        try {
            const res = await fetch(`${API_URL}/auth/register`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ name, email, password }),
            });

            const data = await res.json();

            if (!res.ok) {
                return { success: false, message: data.message || "Registration failed" };
            }

            return { success: true, message: "Registration successful! Please login." };
        } catch {
            return { success: false, message: "Network error. Please try again." };
        }
    };

    const logout = () => {
        localStorage.removeItem(TOKEN_KEY);
        setToken(null);
        setUser(null);
    };

    const refreshProfile = async () => {
        if (token) {
            await fetchProfile(token);
        }
    };

    return (
        <AuthContext.Provider value={{ user, token, loading, login, register, logout, refreshProfile }}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error("useAuth must be used within an AuthProvider");
    }
    return context;
}
