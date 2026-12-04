import { useEffect, useState } from "react";
import api from "../services/api";
import {
  ArrowLeftRight,
  Plus,
  RefreshCw,
  TrendingDown,
  TrendingUp,
  Pencil,
  Trash2,
} from "lucide-react";

function formatCurrency(amount, currency = "INR") {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(Number(amount) || 0);
}

function Transactions({ onTransactionChange }) {
  const [transactions, setTransactions] = useState([]);
  const [filter, setFilter] = useState("ALL");
  const [accounts, setAccounts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedAccount, setSelectedAccount] = useState("ALL");
  const [selectedCategory, setSelectedCategory] = useState("ALL");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [sortBy, setSortBy] = useState("DATE");
  const [sortOrder, setSortOrder] = useState("DESC");

  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState("");
  const [showForm, setShowForm] = useState(false);

  const [editingTransactionId, setEditingTransactionId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const [formData, setFormData] = useState({
    type: "EXPENSE",
    amount: "",
    description: "",
    accountId: "",
    categoryId: "",
    transactionDate: new Date().toLocaleDateString("en-CA"),
  });

  const filteredTransactions = transactions.filter((transaction) => {
    // Filter by transaction type
    const matchesType = filter === "ALL" || transaction.type === filter;

    // Search by description, category or Account
    const search = searchTerm.trim().toLowerCase();

    const matchesSearch = !search ||
      transaction.description?.toLowerCase().includes(search) ||
      transaction.category?.name?.toLowerCase().includes(search) ||
      transaction.account?.name?.toLowerCase().includes(search);

    // Filter by account
    const matchesAccount = selectedAccount === "ALL" ||
      transaction.accountId === selectedAccount;

    // Filter by category
    const matchesCategory = selectedCategory === "ALL" ||
      transaction.categoryId === selectedCategory;

    // Filter by date range
    const transactionDate = String(transaction.transactionDate).slice(0, 10);

    const matchesStartDate = !startDate || transactionDate >= startDate;

    const matchesEndDate = !endDate || transactionDate <= endDate;

    const matchesDateRange = matchesStartDate && matchesEndDate;

    return (matchesType && matchesSearch && matchesAccount && matchesCategory && matchesDateRange);
  });

  const sortedTransactions = [...filteredTransactions].sort(
    (a, b) => {
      let comparison = 0;

      if (sortBy === "AMOUNT") {
        comparison = Number(a.amount) - Number(b.amount);
      } else {
        comparison = 
          new Date(a.transactionDate).getTime() -
          new Date(b.transactionDate).getTime();
      }

      return sortOrder === "ASC" ? comparison : -comparison;
    }
  );

  // Calculate total pages
  const totalPages = Math.max(
    1, Math.ceil(sortedTransactions.length / pageSize)
  );

  // Keep current page within valid range
  const safeCurrentPage = Math.min(currentPage, totalPages);

  // Calculate transaction indexes
  const startIndex = (safeCurrentPage - 1) * pageSize;
  const endIndex = startIndex + pageSize;

  // Get transactions for current page
  const paginatedTransactions = sortedTransactions.slice(startIndex, endIndex);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError("");

      const [transactionResponse, accountResponse, categoryResponse] =
        await Promise.all([
          api.get("/transactions"),
          api.get("/accounts"),
          api.get("/categories"),
        ]);

      setTransactions(transactionResponse.data.transactions || []);
      setAccounts(accountResponse.data.accounts || []);
      setCategories(categoryResponse.data.categories || []);
    } catch (err) {
      console.error("Failed to fetch transaction data:", err);

      setError(
        err.response?.data?.message ||
          "Unable to load transaction data. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  const clearFilters = () => {
    setSearchTerm("");
    setSelectedAccount("ALL");
    setSelectedCategory("ALL");
    setStartDate("");
    setEndDate("");
    setFilter("ALL");
    setSortBy("DATE");
    setSortOrder("DESC");
    setCurrentPage(1);
  }

  const resetForm = () => {
    setFormData({
      type: "EXPENSE",
      amount: "",
      description: "",
      accountId: "",
      categoryId: "",
      transactionDate: new Date().toLocaleDateString("en-CA"),
    });
    
    setEditingTransactionId(null);
    setShowForm(false);
  };

  const startNewTransaction = () => {
    setFormData({
      type: "EXPENSE",
      amount: "",
      description: "",
      accountId: "",
      categoryId: "",
      transactionDate: new Date().toLocaleDateString("en-CA"),
    });

    setEditingTransactionId(null);
    setError("");
    setSuccess("");
    setShowForm(true);
  };

  const handleEdit = (transaction) => {
    setError("");
    setSuccess("");

    setEditingTransactionId(transaction.id);

    setFormData({
      type: transaction.type,
      amount: String(Number(transaction.amount)),
      description: transaction.description || "",
      accountId: transaction.accountId,
      categoryId: transaction.categoryId || "",
      transactionDate: String(transaction.transactionDate).slice(0, 10),
    });

    setShowForm(true);

    window.scrollTo({
      top: 0,
      behavior: "smooth"
    });
  };

  const handleDelete = async (transaction) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete this transaction?\n\n${
        transaction.description || transaction.category?.name || "Transaction"
      } - ${formatCurrency(
        transaction.amount, transaction.account?.currency || "INR"
      )}`
    );

    if (!confirmed) {
      return;
    }

    try {
      setDeletingId(transaction.id);
      setError("");
      setSuccess("");

      await api.delete(`/transactions/${transaction.id}`);

      if (editingTransactionId === transaction.id) {
        resetForm();
      }

      setSuccess("Transaction deleted successfully.");

      await fetchData();
      onTransactionChange?.();
    } catch (err) {
      console.error("Transaction deletion failed:", err);

      setError(
        err.response?.data?.message || "Unable to delete transaction. Please try again."
      );
    } finally {
      setDeletingId(null);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const payload = {
        amount: Number(formData.amount),
        type: formData.type,
        description: formData.description.trim(),
        accountId: formData.accountId,
        categoryId: formData.categoryId || null,
        transactionDate: formData.transactionDate,
      };

      if (editingTransactionId) {
        await api.patch(`/transactions/${editingTransactionId}`, payload);

        setSuccess("Transaction updated successfully.");
      } else {
        await api.post("/transactions", payload);

        setSuccess("Transaction added successfully.");
      }

      resetForm();

      await fetchData();
      onTransactionChange?.();
    } catch (err) {
      console.error("Transaction save failed:", err);

      setError(
        err.response?.data?.message ||
          "Unable to save transaction. Please try again.",
      );
    } finally {
      setSaving(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Reset pagination when filters or sorting change
  useEffect(() => {
    setCurrentPage(1);
  }, [
    filter, searchTerm, selectedAccount, selectedCategory, startDate, endDate,
    sortBy, sortOrder, pageSize
  ]);

  return (
    <div>
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Transactions</h2>

          <p className="mt-1 text-sm text-slate-500">
            Track and manage your income and expenses.
          </p>
        </div>

        <button
          onClick={startNewTransaction}
          className="flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-700"
        >
          <Plus size={18} />
          Add Transaction
        </button>
      </div>

      {error && (
        <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4    py-3 text-sm text-red-600">
          {error}
        </div>
      )}

      {success && (
        <div className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          {success}
        </div>
      )}

      {showForm && (
        <div className="mb-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-gray-700 dark:bg-gray-800">
          <div className="mb-6 flex items-center justify-between">
            <h3 className="text-lg font-bold text-slate-500">
              {editingTransactionId ? "Edit Transaction" : "Add New Transaction"}
            </h3>

            <button
              type="button"
              onClick={resetForm}
              className="text-sm font-medium text-slate-500 transition hover:text-slate-800"
            >
              Cancel
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Transaction Type */}
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-500">
                Transaction Type
              </label>

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() =>
                    setFormData((prev) => ({
                      ...prev,
                      type: "EXPENSE",
                      categoryId: "",
                    }))
                  }
                  className={`rounded-xl border px-4 py-3 text-sm font-semibold transition ${
                    formData.type === "EXPENSE"
                      ? "border-rose-500 bg-rose-100 text-rose-600"
                      : "border-slate-200 text-slate-500 hover:bg-slate-50"
                  }`}
                >
                  Expense
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setFormData((prev) => ({
                      ...prev,
                      type: "INCOME",
                      categoryId: "",
                    }))
                  }
                  className={`rounded-xl border px-4 py-3 text-sm font-semibold transition ${
                    formData.type === "INCOME"
                      ? "border-emerald-500 bg-emerald-100 text-emerald-600"
                      : "border-slate-200 text-slate-500 hover:bg-slate-50"
                  }`}
                >
                  Income
                </button>
              </div>
            </div>

            {/* Amount */}
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-500">
                Amount (₹)
              </label>

              <input
                type="number"
                name="amount"
                value={formData.amount}
                onChange={handleChange}
                placeholder="Enter amount"
                min="0.01"
                step="0.01"
                required
                className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
              />
            </div>

            {/* Description */}
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-500">
                Description
              </label>

              <input
                type="text"
                name="description"
                value={formData.description}
                onChange={handleChange}
                placeholder="e.g. Groceries, Salary, Electricity bill"
                required
                className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
              />
            </div>

            {/* Account */}
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-500">
                Account
              </label>

              <select
                name="accountId"
                value={formData.accountId}
                onChange={handleChange}
                required
                className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
              >
                <option value="">Select Account</option>

                {accounts.map((account) => (
                  <option key={account.id} value={account.id}>
                    {account.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Category */}
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-500">
                Category
              </label>

              <select
                name="categoryId"
                value={formData.categoryId}
                onChange={handleChange}
                required
                className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
              >
                <option value="">Select Category</option>

                {categories.filter((category) => category.type === formData.type).map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Date */}
            <div>
              <label className="mb-2 text-sm font-medium text-slate-500">
                Transaction Date
              </label>

              <input
                type="date"
                name="transactionDate"
                value={formData.transactionDate}
                onChange={handleChange}
                required
                className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
              />
            </div>

            {/* Buttons */}
            <div className="flex flex-col gap-3 pt-2 sm:flex-row">
              <button
                type="submit"
                disabled={saving}
                className="flex flex-1 items-center justify-center rounded-xl bg-slate-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-500 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {saving ? "Saving..." : editingTransactionId ? "Update Transaction" : "Save Transaction"}
              </button>

              <button
                type="button"
                onClick={resetForm}
                disabled={saving}
                className="rounded-xl border border-slate-500 px-5 py-3 text-sm font-semibold text-slate-400 transition hover:bg-slate-500 disabled:opacity-50"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="mb-5 space-y-4 rounded-2xl">

        <div className="mb-5 flex items-center justify-between">

          <h3 className="font-bold text-slate-500">
            All Transactions ({sortedTransactions.length})
          </h3>

          <button
            onClick={fetchData}
            disabled={loading}
            title="Refresh transactions"
            className="rounded-lg p-2 text-slate-500 transition hover:bg-white hover:text-teal-600 disabled:opacity-50"
          >
            <RefreshCw size={18} className={loading ? "animate-spin" : ""} />
          </button>
        </div>

        {/* Transaction Search */}
        <div className="relative">
          <input type="text" value={searchTerm} 
            onChange={(e) => setSearchTerm(e.target.value)} 
            placeholder="Search by description, category or account..."
            className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-500 outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
          />
        </div>

        {/* Account Filter */}
        <div>
          <select value={selectedAccount}
            onChange={(e) => setSelectedAccount(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
          >
            <option value="ALL">All Accounts</option>

            {accounts.map((account) => (
              <option key={account.id} value={account.id}>{account.name}</option>
            ))}
          </select>
        </div>

        {/* Category Filter */}
        <div>
          <select value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
          >
            <option value="ALL">All Categories</option>

            {categories.map((category) => (
              <option key={category.id} value={category.id}>{category.name}</option>
            ))}
          </select>
        </div>

        {/* Date Range Filter */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">

          <div>
            <label className="mb-2 block text-xs font-medium text-slate-500">
              Start Date
            </label>

            <input type="date" value={startDate} 
              onChange={(e) => setStartDate(e.target.value)} 
              max={endDate || undefined} className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-500 outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
            />
          </div>

          <div>
            <label className="mb-2 block text-xs font-medium text-slate-500">
              End Date
            </label>

            <input type="date" value={endDate} 
              onChange={(e) => setEndDate(e.target.value)} 
              min={startDate || undefined} className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-500 outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
            />
          </div>

        </div>

        {/* Sorting Options */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">

          <div>
            <label className="mb-2 block text-xs font-medium text-slate-500">
              Sort By
            </label>

            <select value={sortBy} onChange={(e) => setSortBy(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-500 outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-100">
                <option value="DATE">Date</option>
                <option value="AMOUNT">Amount</option>
              </select>
          </div>

          <div>
            <label className="mb-2 block text-xs font-medium text-slate-500">
              Sort Order
            </label>

            <select value={sortOrder} 
              onChange={(e) => setSortOrder(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-500 outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-100">
                <option value="DESC">
                  {sortBy === "DATE" ? "Newest Date" : "Highest First"}
                </option>

                <option value="ASC">
                  {sortBy === "DATE" ? "Oldest Date" : "Lowest First"}
                </option>
              </select>
          </div>

        </div>

        {/* Clear Filters */}
        <div className="flex justify-end">
          <button type="button" onClick={clearFilters}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
          >
            Clear Filters
          </button>
        </div>
        
        {/* Transactions Per Page */}
        <div className="flex items-center justify-between gap-3">
          <label htmlFor="pageSize" className="text-sm font-medium text-slate-500">
            Rows per page
          </label>

          <select id="pageSize" value={pageSize}
            onChange={(e) => setPageSize(Number(e.target.value))}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-400 outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
          >
            <option value={10}>10</option>
            <option value={20}>20</option>
            <option value={50}>50</option>
          </select>
        </div>

        {/* Transaction Filters */}
        <div className="flex flex-wrap gap-2">

          {[
            {label: "All", value: "ALL"},
            {label: "Income", value: "INCOME"},
            {label: "Expense", value: "EXPENSE"}
          ].map((item) => (
            <button key={item.value} onClick={() => setFilter(item.value)}
              className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
                filter === item.value
                  ? "bg-slate-700 text-white"
                  : "border border-slate-200 bg-slate-200 text-slate-600 hover:bg-slate-100"
              }`}
            >
              {item.label}
            </button>
          ))}

        </div>

      </div>

      {loading ? (
        <div className="rounded-2xl border border-slate-200 bg-white py-16 text-center text-sm text-slate-300 dark:border-gray-700 dark:bg-gray-700">
          Loading transactions...
        </div>
      ) : sortedTransactions.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 px-6 py-16 text-center shadow-sm">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-teal-50 text-teal-600">
            {/* <ArrowLeftRight size={30} /> */}
            <ArrowLeftRight size={30} />
          </div>

          <h3 className="mt-5 text-lg font-bold text-slate-800">
            {filter === "ALL"
              ? "No transactions yet"
              : `No ${filter.toLowerCase()} transaction found`
            }
          </h3>

          <p className="mt-2 text-sm text-slate-500">
            Your income and expenses will appear here.
          </p>
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 shadow-sm dark:border-gray-700 dark:bg-gray-700">
          <div className="divide-y divide-slate-100">
            {paginatedTransactions.map((transaction) => (
              <div
                key={transaction.id}
                className="flex items-center justify-between gap-3 p-5"
              >
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <div
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                      transaction.type === "INCOME"
                        ? "bg-emerald-50 text-emerald-900"
                        : "bg-rose-50 text-rose-600"
                    }`}
                  >
                    {transaction.type === "INCOME" ? (
                      <TrendingUp size={20} />
                    ) : (
                      <TrendingDown size={20} />
                    )}
                  </div>

                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-300">
                      {transaction.description ||
                        transaction.category?.name ||
                        "Transaction"}
                    </p>

                    <p className="mt-1 text-xs text-slate-400">
                      {transaction.account?.name || "Account"}
                      {" . "}
                      {transaction.category?.name || "Category"}
                    </p>

                    <p className="mt-1 text-xs text-slate-400">
                      {new Date(transaction.transactionDate).toLocaleDateString(
                        "en-IN",
                      )}
                    </p>
                  </div>
                </div>

                <div className="flex w-full shrink-0 items-center justify-between gap-3 sm:w-auto sm:justify-end">

                  <p className={`text-sm font-bold ${
                    transaction.type === "INCOME"
                      ? "text-emerald-600" : "text-rose-600"
                  }`}>
                    {transaction.type === "INCOME" ? "+" : "-"}

                    {formatCurrency(
                      transaction.amount, transaction.account?.currency || "INR"
                    )}
                  </p>
                  
                  <div className="flex items-center gap-2">

                    {/* Edit Transaction */}
                    <button type="button" onClick={() => handleEdit(transaction)} title="Edit Transaction" className="rounded-lg border border-slate-200 p-2 text-slate-300 transition hover:bg-teal-50 hover:text-teal-600"
                    >
                      <Pencil size={16} />
                    </button>

                    {/* Delete Transaction */}
                    <button type="button" onClick={() => handleDelete(transaction)} disabled={deletingId === transaction.id} title="Delete Transaction" className="rounded-lg border border-slate-200 p-2 text-slate-300 transition hover:bg-rose-50 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {deletingId === transaction.id ? (
                        <RefreshCw size={16} className="animate-spin" />
                      ) : (
                        <Trash2 size={16} />
                      )}
                    </button>

                  </div>

                </div>
                
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Pagination Controls */}
      {!loading && sortedTransactions.length > 0 && (
        <div className="mt-5 flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between dark:border-gray-700 dark:bg-gray-700">

          {/* Transaction Count */}
          <p className="text-sm text-slate-300">
            Showing{" "}
            <span className="font-semibold text-slate-300">
              {startIndex + 1}
            </span>
            {" - "}
            <span className="font-semibold text-slate-300">
              {Math.min(endIndex, sortedTransactions.length)}
            </span>
            {" of "}
            <span className="font-semibold text-slate-300">
              {sortedTransactions.length}
            </span>
            {" transactions"}
          </p>

          {/* Navigation */}
          <div className="flex items-center justify-between gap-3 sm:justify-end">

            <button type="button" 
              onClick={() =>setCurrentPage((prev) => prev - 1)}
              disabled={safeCurrentPage === 1}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-400 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Previous
            </button>

            <span className="whitespace-nowrap text-sm font-medium text-slate-300">
              Page {safeCurrentPage} of {totalPages}
            </span>

            <button type="button" 
              onClick={() =>setCurrentPage((prev) => prev + 1)}
              disabled={safeCurrentPage === totalPages}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-400 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next
            </button>

          </div>

        </div>
      )}
    </div>
  );
}

export default Transactions;