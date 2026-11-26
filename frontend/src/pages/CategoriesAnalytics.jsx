import { useEffect, useState } from "react";
import api from "../services/api";

function formatCurrency(amount, currency = "INR") {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency,
        maximumFractionDigits: 2,
    }).format(Number(amount) || 0);
}

function CategoriesAnalytics() {
    const [analytics, setAnalytics] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        const fetchAnalytics = async () => {
            try {
                setLoading(true);
                setError("");

                const response = await api.get("/analytics/categories");

                setAnalytics(response.data);
                console.log("Categories Analytics:", response.data);
            } catch (err) {
                console.error("Error fetching category analytics:", err);

                setError(
                    err.response?.data?.message ||
                    "Failed to load category analytics."
                );
            } finally {
                setLoading(false);
            }
        };

        fetchAnalytics();
    }, []);

    return (
        <div className="space-y-6">
            <div>
                <h2 className="text-2xl font-bold tracking-tight">
                    Categories Analytics
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                    Track where your money is going.
                </p>
            </div>

            {loading && (
                <div className="rounded-2xl border border-slate-200 bg-white p-6">
                    <p className="text-sm text-slate-500">
                        Loading analytics...
                    </p>
                </div>
            )}

            {error && (
                <div className="rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-600">
                    {error}
                </div>
            )}

            {!loading && !error && analytics && (
                <>
                 <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                        <p className="text-sm font-medium text-slate-500">
                            Total Expenses
                        </p>

                        <h3 className="mt-4 text-3xl font-bold tracking-tight text-slate-900">
                            {formatCurrency(analytics.totalExpense)}
                        </h3>

                        <p className="mt-2 text-xs text-slate-400">
                            Total spending across all categories
                        </p>
                    </div>
                 </div>

                 {analytics.categories.length === 0 ? (
                    <div className="rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center shadow-sm">
                        <h3 className="text-lg font-semibold text-slate-800">
                            No expense data yet
                        </h3>

                        <p className="mt-2 text-sm text-slate-500">
                            Add some expense transactions to see your category-wise spending analytics here.
                        </p>
                    </div>
                 ) : (
                    <div>
                        {/* Category breakdown will be added in the next step */}
                    </div>
                 )}
                </>
            )}
        </div>
    );
}

export default CategoriesAnalytics;