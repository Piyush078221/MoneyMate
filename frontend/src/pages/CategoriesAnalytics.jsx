import { useEffect, useState } from "react";
import api from "../services/api";

function formatCurrency(amount, currency = "INR") {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency,
        maximumFractionDigits: 2,
    }).format(Number(amount) || 0);
}

const CATEGORY_COLORS = [
    "#6366F1",
    "#10B981",
    "#F59E0B",
    "#EF4444",
    "#8B5CF6",
    "#06B6D4",
    "#F97316",
    "#EC4899",
];

function getDateRange(range, customStartDate, customEndDate) {
    const today = new Date();

    const formatDate = (date) => {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, "0");
        const day = String(date.getDate()).padStart(2, "0");

        return `${year}-${month}-${day}`;
    };

    switch (range) {
        case "thisMonth":
            return {
                startDate: formatDate(
                    new Date(today.getFullYear(), today.getMonth(), 1)
                ),
                endDate: formatDate(today)
            };
        
        case "lastMonth":
            return {
                startDate: formatDate(
                    new Date(today.getFullYear(), today.getMonth() - 1, 1)
                ),
                endDate: formatDate(
                    new Date(today.getFullYear(), today.getMonth(), 0)
                )
            };

        case "thisYear":
            return {
                startDate: formatDate(
                    new Date(today.getFullYear(), 0, 1)
                ),
                endDate: formatDate(today)
            };
        
            case "custom":
                return {
                startDate: customStartDate,
                endDate: customEndDate
            };
        
        default:
            return {};
    }
}

function getDateRangeLabel(range, customStartDate, customEndDate) {
    switch (range) {
        case "thisMonth":
            return "Showing expenses for this month";

        case "lastMonth":
            return "Showing expenses for last month";

        case "thisYear":
            return "Showing expenses for this year";

        case "custom":
            if (!customStartDate || customEndDate) {
                return "Select both dates to view analytics";
            }

            return `Showing expenses from ${new Date(
                `${customStartDate}T00:00:00`
            ).toLocaleDateString("en-IN")} to ${new Date(
                `${customEndDate}T00:00:00`
            ).toLocaleDateString("en-IN")}`;

        default:
            return "Showing expenses for all time";
    }
}

function CategoriesAnalytics() {
    const [analytics, setAnalytics] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [selectedRange, setSelectedRange] = useState("all");
    const [startDate, setStartDate] = useState("");
    const [endDate, setEndDate] = useState("");

    useEffect(() => {
        const fetchAnalytics = async () => {
            // Wait untll both custom dates ar selected
            if (
                selectedRange === "custom" && (!startDate || !endDate)
            ) {
                setLoading(false);
                return;
            }

            try {
                setLoading(true);
                setError("");

                const dateRange = getDateRange(
                    selectedRange, startDate, endDate
                );

                const response = await api.get("/analytics/categories", {
                    params: dateRange
                });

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
    }, [selectedRange, startDate, endDate]);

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

        {/* Date Range Filter */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <label
            htmlFor="dateRange"
            className="text-sm font-medium text-slate-500"
          >
            Filter by:
          </label>

          <select
            id="dateRange"
            value={selectedRange}
            onChange={(e) => setSelectedRange(e.target.value)}
            className="rounded-lg border border-slate-300 bg-slate-600 px-4 py-2 text-sm text-slate-200 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
          >
            <option value="all">All Time</option>
            <option value="thisMonth">This Month</option>
            <option value="lastMonth">Last Month</option>
            <option value="thisYear">This Year</option>
            <option value="custom">Custom Date Range</option>
          </select>
        </div>

        {/* Selected Date Range Label */}
        <p className="text-xs text-slate-500">
          {getDateRangeLabel(selectedRange, startDate, endDate)}
        </p>

        {selectedRange === "custom" && (
          <div className="flex flex-wrap items-center gap-4">
            <div>
              <label
                htmlFor="startDate"
                className="mb-1 block text-sm font-medium text-slate-700"
              >
                Start Date
              </label>

              <input
                type="date"
                id="startDate"
                value={startDate}
                max={endDate || undefined}
                onChange={(e) => setStartDate(e.target.value)}
                className="rounded-lg border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
            </div>

            <div>
              <label
                htmlFor="endDate"
                className="mb-1 block text-sm font-medium text-slate-700"
              >
                End Date
              </label>

              <input
                type="date"
                id="endDate"
                value={endDate}
                min={startDate || undefined}
                max={new Date().toLocaleDateString("en-CA")}
                onChange={(e) => setEndDate(e.target.value)}
                className="rounded-lg border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
            </div>
          </div>
        )}

        {loading && (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-gray-700 dark:bg-gray-800">
            <p className="text-sm text-slate-500">Loading analytics...</p>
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
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-gray-700 dark:bg-gray-800">
                <p className="text-sm font-medium text-slate-500">
                  Total Expenses
                </p>

                <h3 className="mt-4 text-3xl font-bold tracking-tight text-slate-400">
                  {formatCurrency(analytics.totalExpense)}
                </h3>

                <p className="mt-2 text-xs text-slate-400">
                  Total spending across all categories
                </p>
              </div>

              {analytics.categories.length > 0 && (
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-gray-700 dark:bg-gray-800">
                  <p className="text-sm font-medium text-slate-500">
                    Top Spending Category
                  </p>

                  <h3 className="mt-3 text-xl font-bold text-slate-400">
                    {analytics.categories[0].categoryName}
                  </h3>

                  <p className="mt-2 text-2xl font-bold text-indigo-600">
                    {formatCurrency(analytics.categories[0].totalAmount)}
                  </p>

                  <p className="mt-2 text-2xl text-slate-500">
                    {Number(analytics.categories[0].percentage).toFixed(1)}% of
                    total expenses
                  </p>
                </div>
              )}
            </div>

            {analytics.categories.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center shadow-sm">
                <h3 className="text-lg font-semibold text-slate-800">
                  No expense data yet
                </h3>

                <p className="mt-2 text-sm text-slate-500">
                  Add some expense transactions to see your category-wise
                  spending analytics here.
                </p>
              </div>
            ) : (
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-gray-600 dark:bg-gray-800">
                <div>
                  <h3 className="text-lg font-semibold text-slate-300">
                    Spending Breakdown
                  </h3>

                  <p className="mt-1 text-sm text-slate-500">
                    See where your money is going.
                  </p>
                </div>

                {/* Total Expenses */}
                <div className="mt-5 rounded-xl bg-slate-50 p-4 dark:border-gray-500 dark:bg-gray-600">
                  <p className="text-xs font-medium text-slate-300">
                    Total Expenses
                  </p>

                  <h3 className="mt-2 text-2xl font-bold text-slate-800">
                    {formatCurrency(analytics.totalExpense)}
                  </h3>
                </div>

                {/* Category Spending Donut Chart */}
                <div className="relative mt-6 h-80 w-full">
                  <div className="relative mx-auto h-64 w-full max-w-80">
                    <svg
                      viewBox="0 0 240 240"
                      className="h-full w-full"
                      role="img"
                      aria-label="Category-wise expense donut chart"
                    >
                      {(() => {
                        const total = analytics.categories.reduce(
                          (sum, category) =>
                            sum +
                            Math.max(Number(category.totalAmount) || 0, 0),
                          0,
                        );

                        let currentAngle = 0;

                        return analytics.categories.map((category, index) => {
                          const amount = Math.max(
                            Number(category.totalAmount) || 0,
                            0,
                          );

                          if (total <= 0 || amount <= 0) return null;

                          const percentage = (amount / total) * 100;
                          const angle = (amount / total) * 360;
                          const gap = Math.min(2, angle / 4);

                          const startAngle = currentAngle + gap / 2;
                          const endAngle = currentAngle + angle - gap / 2;

                          currentAngle += angle;

                          const toRadians = (degrees) =>
                            ((degrees - 90) * Math.PI) / 180;

                          const radius = 75;
                          const innerRadius = 52;

                          const x1 =
                            120 + radius * Math.cos(toRadians(startAngle));
                          const y1 =
                            120 + radius * Math.sin(toRadians(startAngle));
                          const x2 =
                            120 + radius * Math.cos(toRadians(endAngle));
                          const y2 =
                            120 + radius * Math.sin(toRadians(endAngle));

                          const x3 =
                            120 + innerRadius * Math.cos(toRadians(endAngle));
                          const y3 =
                            120 + innerRadius * Math.sin(toRadians(endAngle));
                          const x4 =
                            120 + innerRadius * Math.cos(toRadians(startAngle));
                          const y4 =
                            120 + innerRadius * Math.sin(toRadians(startAngle));

                          const largeArc = endAngle - startAngle > 180 ? 1 : 0;

                          const path = [
                            `M ${x1} ${y1}`,
                            `A ${radius} ${radius} 0 ${largeArc} 1 ${x2} ${y2}`,
                            `L ${x3} ${y3}`,
                            `A ${innerRadius} ${innerRadius} 0 ${largeArc} 0 ${x4} ${y4}`,
                            "Z",
                          ].join(" ");

                          return (
                            <path
                              key={category.categoryId || category.categoryName}
                              d={path}
                              fill={
                                CATEGORY_COLORS[index % CATEGORY_COLORS.length]
                              }
                              className="cursor-pointer transition-opacity hover:opacity-75 focus:outline-none"
                            >
                              <title>
                                {category.categoryName}:{" "}
                                {formatCurrency(amount)} (
                                {percentage.toFixed(1)}%)
                              </title>
                            </path>
                          );
                        });
                      })()}
                    </svg>

                    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                        <p className="text-xs font-medium text-slate-500">
                            Total Expenses
                        </p>
                        <p className="text-lg font-bold text-slate-300">
                            {formatCurrency(analytics.totalExpense)}
                        </p>
                    </div>
                  </div>

                  {/* Category Legend */}
                  <div className="mt-4 flex flex-wrap justify-center gap-x-6 gap-y-3">
                    {analytics.categories.map((category, index) => (
                        <div
                            key={category.categoryId || category.categoryName}
                            className="flex items-center gap-2"
                        >
                            <div className="h-3 w-3 rounded-full" style={{
                                backgroundColor: CATEGORY_COLORS[index % CATEGORY_COLORS.length]
                                }}
                            />

                            <span className="text-xs font-medium text-slate-200">
                                {category.categoryName}
                            </span>
                        </div>
                    ))}
                  </div>
                </div>

                {/* Category List */}
                <div className="mt-6 space-y-6">
                  {analytics.categories.map((category, index) => (
                    <div key={category.categoryId || category.categoryName}>
                      <div className="flex items-center justify-between gap-4">
                        <p className="text-sm font-medium text-slate-400">
                          {category.categoryName}
                        </p>

                        <div className="text-right">
                          <p className="text-sm font-semibold text-slate-500">
                            {formatCurrency(category.totalAmount)}
                          </p>

                          <p className="text-xs text-slate-300">
                            {Number(category.percentage).toFixed(1)}%
                          </p>
                        </div>
                      </div>

                      {/* Spending Progress Bar */}
                      <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{
                            width: `${Math.min(
                              Math.max(Number(category.percentage) || 0, 0),
                              100,
                            )}%`,
                            backgroundColor:
                              CATEGORY_COLORS[index % CATEGORY_COLORS.length],
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    );
}

export default CategoriesAnalytics;