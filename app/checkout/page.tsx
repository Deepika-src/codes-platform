"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useAuth } from "../../context/AuthContext";

type Payment = {
  id: string;
  courseId?: string;
  amount: string | number;
  currency: string;
  status: string;
  providerOrderId: string | null;
  course?: {
    id?: string;
    title: string;
  };
  order?: {
    status: string;
  };
};

type RazorpayOptions = {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  order_id: string;
  prefill?: {
    name?: string;
    email?: string;
  };
  theme?: {
    color?: string;
  };
  handler: (response: {
    razorpay_order_id: string;
    razorpay_payment_id: string;
    razorpay_signature: string;
  }) => void;
  modal?: {
    ondismiss?: () => void;
  };
};

declare global {
  interface Window {
    Razorpay: new (
      options: RazorpayOptions,
    ) => {
      open: () => void;
    };
  }
}

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000";

function getStatusBadgeStyle(status: string): React.CSSProperties {
  const normalized = status?.toUpperCase();
  if (normalized === "PAID" || normalized === "COMPLETED" || normalized === "SUCCESS") {
    return {
      backgroundColor: "#DCFCE7",
      color: "#166534",
      border: "1px solid #BBF7D0",
    };
  }
  if (normalized === "PENDING") {
    return {
      backgroundColor: "#FEF3C7",
      color: "#92400E",
      border: "1px solid #FDE68A",
    };
  }
  return {
    backgroundColor: "#FEE2E2",
    color: "#991B1B",
    border: "1px solid #FECACA",
  };
}

function CheckoutContent() {
  const { user, token, loading: authLoading } = useAuth();
  const searchParams = useSearchParams();
  const courseId = searchParams.get("courseId");

  const [selectedCourse, setSelectedCourse] = useState<{
    id: string;
    title: string;
    price: number;
    thumbnail: string | null;
  } | null>(null);
  const [availableCourses, setAvailableCourses] = useState<
    {
      id: string;
      title: string;
      price: number;
      thumbnail: string | null;
    }[]
  >([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [message, setMessage] = useState<{
    text: string;
    type: "info" | "success" | "error";
  } | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (courseId) {
      fetch(`${API_URL}/courses/published/${courseId}`)
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (data) setSelectedCourse(data);
        })
        .catch(() => {});
    } else {
      fetch(`${API_URL}/courses/published`)
        .then((res) => (res.ok ? res.json() : []))
        .then((data) => {
          if (Array.isArray(data)) setAvailableCourses(data);
        })
        .catch(() => {});
    }
  }, [courseId]);

  useEffect(() => {
    if (token) {
      loadPayments();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  async function loadPayments() {
    if (!token) {
      setMessage({ text: "Please login to view your payments.", type: "error" });
      return;
    }

    setLoading(true);
    setMessage(null);

    try {
      const response = await fetch(`${API_URL}/payments/my-payments`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to fetch payments");
      }

      setPayments(data);
    } catch (error) {
      setMessage({
        text: error instanceof Error ? error.message : "Something went wrong",
        type: "error",
      });
    } finally {
      setLoading(false);
    }
  }

  async function handleBuySelectedCourse(courseToBuy = selectedCourse) {
    if (!token || !courseToBuy) return;
    setLoading(true);
    setMessage(null);
    try {
      const orderRes = await fetch(`${API_URL}/orders`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ courseId: courseToBuy.id }),
      });
      const orderData = await orderRes.json();
      if (!orderRes.ok) {
        throw new Error(orderData.message || "Unable to create order");
      }

      let payment = orderData.payment;
      if (!payment?.id) {
        const orderId = orderData.id || orderData.order?.id;
        if (!orderId) {
          throw new Error("Order created, but order ID was not returned.");
        }
        const payRes = await fetch(`${API_URL}/payments`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ orderId }),
        });
        const payData = await payRes.json();
        if (!payRes.ok) {
          throw new Error(payData.message || "Unable to initiate payment");
        }
        payment = payData.payment || payData;
      }

      await startCheckout(payment);
    } catch (err) {
      setMessage({
        text: err instanceof Error ? err.message : "Checkout failed",
        type: "error",
      });
    } finally {
      setLoading(false);
    }
  }

  async function startCheckout(payment: Payment) {
    setLoading(true);
    setMessage(null);

    try {
      const response = await fetch(
        `${API_URL}/payments/${payment.id}/razorpay-order`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to get Razorpay order");
      }

      if (!window.Razorpay) {
        await new Promise<void>((resolve, reject) => {
          const script = document.createElement("script");
          script.src = "https://checkout.razorpay.com/v1/checkout.js";

          script.onload = () => resolve();
          script.onerror = () =>
            reject(new Error("Razorpay script failed to load"));

          document.body.appendChild(script);
        });
      }

      const options: RazorpayOptions = {
        key: data.keyId,
        amount: data.amount,
        currency: data.currency,
        name: "CODES-PLATFORM",
        description: payment.course?.title || selectedCourse?.title || "Course Payment",
        order_id: data.razorpayOrderId,
        prefill: {
          name: user?.name || "",
          email: user?.email || "",
        },
        theme: {
          color: "#22396F",
        },
        handler: async (result) => {
          try {
            const verifyResponse = await fetch(`${API_URL}/payments/verify`, {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`,
              },
              body: JSON.stringify(result),
            });

            const verifyData = await verifyResponse.json();

            if (!verifyResponse.ok) {
              throw new Error(
                verifyData.message || "Payment verification failed",
              );
            }

            setMessage({
              text: "Payment verified successfully! Enrollment activated.",
              type: "success",
            });

            await loadPayments();
          } catch (error) {
            setMessage({
              text:
                error instanceof Error ? error.message : "Verification failed",
              type: "error",
            });
          }
        },
        modal: {
          ondismiss: () => {
            setMessage({ text: "Checkout closed.", type: "info" });
          },
        },
      };

      const razorpay = new window.Razorpay(options);
      razorpay.open();
    } catch (error) {
      setMessage({
        text: error instanceof Error ? error.message : "Checkout failed",
        type: "error",
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      style={{
        maxWidth: "820px",
        margin: "40px auto",
        padding: "0 20px 60px",
        fontFamily: "inherit",
      }}
    >
      {/* Header */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: "12px",
          marginBottom: "20px",
        }}
      >
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
            <h1 style={{ margin: 0, fontSize: "1.9rem", color: "#010736" }}>
              Course Checkout
            </h1>
            <span
              style={{
                padding: "4px 10px",
                borderRadius: "999px",
                fontSize: "0.75rem",
                fontWeight: 700,
                backgroundColor: "#FEF3C7",
                color: "#92400E",
                border: "1px solid #FDE68A",
                letterSpacing: "0.04em",
              }}
            >
              RAZORPAY TEST MODE
            </span>
          </div>
          <p style={{ margin: "6px 0 0", color: "#475569", fontSize: "0.95rem" }}>
            Complete your course enrollment securely using Razorpay test checkout.
          </p>
        </div>

        <Link
          href="/#courses"
          style={{
            padding: "9px 16px",
            borderRadius: "8px",
            border: "1px solid rgba(34, 57, 111, 0.25)",
            color: "#22396F",
            fontWeight: 600,
            fontSize: "0.9rem",
            textDecoration: "none",
            backgroundColor: "#ffffff",
          }}
        >
          ← Browse Courses
        </Link>
      </div>

      {/* Auth / User Bar */}
      {!authLoading && !user ? (
        <div
          style={{
            padding: "20px",
            background: "#FCF1D0",
            borderRadius: "12px",
            border: "1px solid #F5DF9D",
            marginBottom: "24px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "12px",
          }}
        >
          <p style={{ margin: 0, color: "#0D1C42", fontWeight: 500 }}>
            Please login to your student account to complete checkout and view payments.
          </p>
          <Link
            href="/login"
            style={{
              padding: "10px 20px",
              backgroundColor: "#22396F",
              color: "#FCF1D0",
              borderRadius: "8px",
              fontWeight: 700,
              textDecoration: "none",
            }}
          >
            Login Now
          </Link>
        </div>
      ) : user ? (
        <div
          style={{
            padding: "14px 18px",
            backgroundColor: "#F8FAFC",
            border: "1px solid #E2E8F0",
            borderRadius: "12px",
            marginBottom: "24px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "12px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <div
              style={{
                width: "38px",
                height: "38px",
                borderRadius: "50%",
                backgroundColor: "#22396F",
                color: "#FCF1D0",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontWeight: 700,
                fontSize: "1rem",
              }}
            >
              {user.name?.charAt(0).toUpperCase() || "U"}
            </div>
            <div>
              <div style={{ fontWeight: 700, color: "#0D1C42", fontSize: "0.95rem" }}>
                {user.name}
              </div>
              <div style={{ color: "#64748B", fontSize: "0.85rem" }}>{user.email}</div>
            </div>
          </div>

          <button
            onClick={loadPayments}
            disabled={loading}
            style={{
              padding: "9px 18px",
              backgroundColor: "#22396F",
              color: "#FCF1D0",
              border: "none",
              borderRadius: "8px",
              fontWeight: 600,
              fontSize: "0.88rem",
              cursor: loading ? "not-allowed" : "pointer",
              opacity: loading ? 0.7 : 1,
            }}
          >
            {loading ? "Loading..." : "Refresh Payments"}
          </button>
        </div>
      ) : null}

      {/* Status Message */}
      {message && (
        <div
          style={{
            padding: "14px 18px",
            borderRadius: "10px",
            marginBottom: "24px",
            fontWeight: 500,
            fontSize: "0.95rem",
            ...(message.type === "success"
              ? {
                  backgroundColor: "#DCFCE7",
                  color: "#166534",
                  border: "1px solid #BBF7D0",
                }
              : message.type === "error"
                ? {
                    backgroundColor: "#FEE2E2",
                    color: "#991B1B",
                    border: "1px solid #FECACA",
                  }
                : {
                    backgroundColor: "#EFF6FF",
                    color: "#1E40AF",
                    border: "1px solid #BFDBFE",
                  }),
          }}
        >
          {message.text}
        </div>
      )}

      {/* Selected Course Checkout Card */}
      {selectedCourse && user && (
        <div
          style={{
            marginBottom: "32px",
            padding: "24px",
            backgroundColor: "#ffffff",
            borderRadius: "14px",
            border: "2px solid #22396F",
            boxShadow: "0 8px 24px rgba(1, 7, 54, 0.08)",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "20px",
          }}
        >
          <div>
            <span
              style={{
                fontSize: "0.78rem",
                color: "#22396F",
                fontWeight: 700,
                letterSpacing: "0.06em",
                textTransform: "uppercase",
              }}
            >
              Ready for Checkout
            </span>
            <h2 style={{ margin: "6px 0 8px", color: "#0D1C42", fontSize: "1.4rem" }}>
              {selectedCourse.title}
            </h2>
            <div style={{ display: "flex", alignItems: "baseline", gap: "8px" }}>
              <strong style={{ fontSize: "1.5rem", color: "#010736" }}>
                ₹{Number(selectedCourse.price).toLocaleString("en-IN")}
              </strong>
              <span style={{ fontSize: "0.85rem", color: "#64748B" }}>
                (Test Mode — No real money charged)
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => handleBuySelectedCourse(selectedCourse)}
            disabled={loading}
            style={{
              padding: "14px 28px",
              backgroundColor: "#22396F",
              color: "#FCF1D0",
              border: "none",
              borderRadius: "10px",
              fontWeight: 700,
              fontSize: "1rem",
              cursor: loading ? "not-allowed" : "pointer",
              boxShadow: "0 4px 12px rgba(34, 57, 111, 0.25)",
              opacity: loading ? 0.7 : 1,
            }}
          >
            {loading ? "Processing..." : "Pay Now (Test Mode) →"}
          </button>
        </div>
      )}

      {/* Course Selection when visiting /checkout directly */}
      {(() => {
        const paidCourseIds = new Set(
          payments
            .filter((p) => {
              const normalized = (p.status || "").toUpperCase();
              return (
                normalized === "PAID" ||
                normalized === "COMPLETED" ||
                normalized === "SUCCESS"
              );
            })
            .map((p) => p.courseId || p.course?.id)
            .filter((id): id is string => Boolean(id))
        );
        const unpaidCourses = availableCourses.filter(
          (course) => !paidCourseIds.has(course.id)
        );

        return (
          !selectedCourse &&
          user &&
          unpaidCourses.length > 0 && (
            <div style={{ marginBottom: "32px" }}>
              <h2 style={{ margin: "0 0 14px", color: "#010736", fontSize: "1.35rem" }}>
                Select a Course to Checkout
              </h2>
              <div style={{ display: "grid", gap: "14px" }}>
                {unpaidCourses.map((course) => (
              <div
                key={course.id}
                style={{
                  backgroundColor: "#ffffff",
                  border: "1px solid #E2E8F0",
                  padding: "18px 20px",
                  borderRadius: "12px",
                  boxShadow: "0 2px 8px rgba(1, 7, 54, 0.05)",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: "14px",
                }}
              >
                <div>
                  <h3 style={{ margin: "0 0 4px", color: "#0D1C42", fontSize: "1.1rem" }}>
                    {course.title}
                  </h3>
                  <strong style={{ color: "#010736", fontSize: "1.15rem" }}>
                    ₹{Number(course.price).toLocaleString("en-IN")}
                  </strong>
                </div>
                <button
                  type="button"
                  onClick={() => handleBuySelectedCourse(course)}
                  disabled={loading}
                  style={{
                    padding: "11px 22px",
                    backgroundColor: "#22396F",
                    color: "#FCF1D0",
                    border: "none",
                    borderRadius: "8px",
                    fontWeight: 700,
                    fontSize: "0.92rem",
                    cursor: loading ? "not-allowed" : "pointer",
                    opacity: loading ? 0.7 : 1,
                  }}
                >
                  {loading ? "Processing..." : "Pay Now (Test Mode) →"}
                </button>
              </div>
            ))}
              </div>
            </div>
          )
        );
      })()}

      {/* My Payments Section */}
      <div>
        <h2 style={{ margin: "0 0 16px", color: "#010736", fontSize: "1.35rem" }}>
          My Payments
        </h2>

        {user && payments.length === 0 && !loading ? (
          <div
            style={{
              padding: "32px 20px",
              textAlign: "center",
              backgroundColor: "#F8FAFC",
              borderRadius: "12px",
              border: "1px dashed #CBD5E1",
              color: "#64748B",
            }}
          >
            <p style={{ margin: "0 0 12px", fontSize: "1rem" }}>
              No payments found yet.
            </p>
            <Link
              href="/#courses"
              style={{
                color: "#22396F",
                fontWeight: 700,
                textDecoration: "underline",
              }}
            >
              Explore courses to enroll
            </Link>
          </div>
        ) : (
          <div style={{ display: "grid", gap: "16px" }}>
            {payments.map((payment) => (
              <div
                key={payment.id}
                style={{
                  backgroundColor: "#ffffff",
                  border: "1px solid #E2E8F0",
                  padding: "20px",
                  borderRadius: "12px",
                  boxShadow: "0 2px 8px rgba(1, 7, 54, 0.04)",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: "16px",
                }}
              >
                <div>
                  <h3 style={{ margin: "0 0 8px", color: "#0D1C42", fontSize: "1.1rem" }}>
                    {payment.course?.title || "Course"}
                  </h3>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      flexWrap: "wrap",
                      gap: "12px",
                      fontSize: "0.9rem",
                      color: "#475569",
                    }}
                  >
                    <span style={{ fontWeight: 700, color: "#010736" }}>
                      {payment.currency} {Number(payment.amount).toLocaleString("en-IN")}
                    </span>
                    <span
                      style={{
                        ...getStatusBadgeStyle(payment.status),
                        padding: "3px 10px",
                        borderRadius: "999px",
                        fontSize: "0.78rem",
                        fontWeight: 700,
                      }}
                    >
                      Payment: {payment.status}
                    </span>
                    <span
                      style={{
                        ...getStatusBadgeStyle(payment.order?.status || "UNKNOWN"),
                        padding: "3px 10px",
                        borderRadius: "999px",
                        fontSize: "0.78rem",
                        fontWeight: 700,
                      }}
                    >
                      Order: {payment.order?.status || "Unavailable"}
                    </span>
                  </div>
                </div>

                {payment.status === "PENDING" &&
                  payment.order?.status === "PENDING" && (
                    <button
                      onClick={() => startCheckout(payment)}
                      disabled={loading}
                      style={{
                        padding: "11px 22px",
                        backgroundColor: "#22396F",
                        color: "#FCF1D0",
                        border: "none",
                        borderRadius: "8px",
                        fontWeight: 700,
                        fontSize: "0.92rem",
                        cursor: loading ? "not-allowed" : "pointer",
                        opacity: loading ? 0.7 : 1,
                      }}
                    >
                      Pay with Razorpay (Test)
                    </button>
                  )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <Suspense
      fallback={
        <div style={{ maxWidth: "820px", margin: "40px auto", padding: "20px" }}>
          <p>Loading checkout...</p>
        </div>
      }
    >
      <CheckoutContent />
    </Suspense>
  );
}
