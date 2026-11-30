import { 
  Wallet, TrendingUp, LayoutDashboard, ArrowLeftRight, CreditCard, Tags, Settings, Bell, Search, Plus, TrendingDown, Menu, X, CircleDollarSign, 
  ShieldCheck, LogOut} from 'lucide-react';
import api from './services/api';
import { useEffect, useState } from 'react';
import { Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Login from './pages/Login';
import Register from './pages/Register';
import Accounts from './pages/Accounts';
import Transactions from './pages/Transactions';
import Categories from './pages/Categories';
import CategoriesAnalytics from './pages/CategoriesAnalytics';
import SettingsPage from './pages/Settings';

const navigation = [
  { name: 'Dashboard', icon: LayoutDashboard },
  { name: 'Transactions', icon: ArrowLeftRight },
  { name: 'Accounts', icon: CreditCard },
  { name: 'Categories', icon: Tags },
  { name: 'Categories Analytics', icon: TrendingUp },
  { name: 'Settings', icon: Settings },
]

// redirect users who are not logged in
function ProtectedRoute({ children }) {
  const { isAuthenticated } = useAuth()

  return isAuthenticated ? children : <Navigate to="/login" replace />
}

// Redirect logged-in users away from login/register
function GuestRoute({ children }) {
  const { isAuthenticated } = useAuth()

  return isAuthenticated ? <Navigate to="/dashboard" replace /> : children
}

function formatCurrency(amount, currency = 'INR') {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency,
    maximumFractionDigits: 2,
  }).format(Number(amount) || 0)
}

function getMonthlyOverview(transactions) {
  const now = new Date();

  const months = Array.from({length:6}, (_, index) => {
    return new Date(
      now.getFullYear(),
      now.getMonth() - (5 - index),
      1
    );
  });

  return months.map((date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");

    const monthKey = `${year}-${month}`;

    let income = 0;
    let expense = 0;

    transactions.forEach((transaction) => {
      const datePart = String(transaction.transactionDate).slice(0, 10);

      if (datePart.slice(0, 7) !== monthKey) {
        return;
      }

      const amount = Number(transaction.amount) || 0;

      if (transaction.type === "INCOME"){
        income += amount;
      } else if (transaction.type === "EXPENSE"){
        expense += amount;
      }
    });

    return {
      month: date.toLocaleDateString("en-IN", {
        month: "short",
      }),
      income,
      expense,
      savings: income - expense,
    };
  });
}

function getSpendingBreakdown(transactions) {
  const categoryTotals = {};

  transactions.forEach((transaction) => {
    if (transaction.type !== 'EXPENSE') {
      return;
    }

    const categoryName = transaction.category?.name || "Uncategorized";
    const amount = Number(transaction.amount) || 0;

    categoryTotals[categoryName] = (categoryTotals[categoryName] || 0) + amount;
  });

  const totalExpense = Object.values(categoryTotals).reduce(
    (total, amount) => total + amount, 0
  );

  return Object.entries(categoryTotals)
    .map(([category, amount]) =>({
      category,
      amount,
      percentage: totalExpense > 0
        ? (amount / totalExpense) * 100
        : 0,
    }))
    .sort((a, b) => b.amount - a.amount);
}

function getDateRangeParams(dateRange) {
  const now = new Date();

  const formatLocalDate = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
  };

  let startDate;
  let endDate;

  switch (dateRange) {
    case "THIS_MONTH":
      startDate = new Date(now.getFullYear(), now.getMonth(), 1);
      endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0);
      break;

    case "LAST_MONTH":
      startDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      endDate = new Date(now.getFullYear(), now.getMonth(), 0);
      break;
    
    case "LAST_3_MONTHS":
      startDate = new Date(now.getFullYear(), now.getMonth() - 2, 1);
      endDate = now;
      break;

    case "THIS_YEAR":
      startDate = new Date(now.getFullYear(), 0, 1);
      endDate = now;
      break;
  
    default:
      return null;
  }

  return {
    startDate: formatLocalDate(startDate),
    endDate: formatLocalDate(endDate),
  };
}

function Dashboard() {
  const navigate = useNavigate()
  const { user, logout } = useAuth()

  const [activePage, setActivePage] = useState('Dashboard');
  const [apiStatus, setApiStatus] = useState('checking');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [summary, setSummary] = useState({
    totalOpeningBalance: 0,
    totalIncome: 0,
    totalExpense: 0,
    netBalance: 0,
  });

  const [accounts, setAccounts] = useState([]);
  const [transactions, setTransactions] = useState([]);

  const [allTransactions, setAllTransactions] = useState([]);

  const spendingBreakdown = getSpendingBreakdown(transactions);

  const totalCategoryExpense = spendingBreakdown.reduce(
    (total, item) => total + item.amount, 0
  );

  const monthlyOverview = getMonthlyOverview(allTransactions);

  const maxMonthlyAmount = Math.max(
    1,
    ...monthlyOverview.flatMap((item) => [
      item.income,
      item.expense,
    ])
  );

  const [dashboardLoading, setDashboardLoading] = useState(true);
  const [dashboardError, setDashboardError] = useState('');

  const [dateRange, setDateRange] = useState("THIS_MONTH");
  const [customStartDate, setCustomStartDate] = useState("");
  const [customEndDate, setCustomEndDate] = useState("");

  useEffect(() => {
    const loadDashboardData = async () => {
      try {
        setDashboardLoading(true);
        setDashboardError('');

        const dateParams = dateRange === "CUSTOM"
          ? customStartDate && customEndDate
            ? {
              startDate: customStartDate,
              endDate: customEndDate,
            } : null
          : getDateRangeParams(dateRange);

        if (!dateParams) {
          return;
        }

        if (dateParams.startDate > dateParams.endDate) {
          setDashboardError("Start date cannot be after end date.");
          return;
        }

        const [
          summaryResponse,
          accountResponse,
          transactionResponse,
          allTransactionsResponse,
        ] = await Promise.all([
          api.get("/transactions/summary", {
            params: dateParams,
          }),
          api.get("/accounts"),
          api.get("/transactions", {
            params: dateParams,
          }),
          api.get("/transactions"),
        ]);

        setSummary(summaryResponse.data.summary);

        setAccounts(accountResponse.data.accounts || []);

        setTransactions(transactionResponse.data.transactions || []);

        setAllTransactions(allTransactionsResponse.data.transactions || []);

        setApiStatus('connected');
      } catch (error) {
        console.error('Dashboard data loading failed:', error);

        setApiStatus('error');

        setDashboardError(
          error.response?.data?.message ||
          'Unable to load dashboard data.'
        );
      } finally {
        setDashboardLoading(false);
      }
    };

    loadDashboardData();
  }, [dateRange, customStartDate, customEndDate]);

  const handleLogout = () => {
    logout()
    navigate('/login', { replace: true })
  }

  const summaryCards = [
    {
      title: 'Total Balance',
      amount: formatCurrency(summary.netBalance),
      icon: Wallet,
      description: 'Across all accounts',
      color: 'bg-blue-50 text-blue-600',
    },
    {
      title: 'Total Income',
      amount: formatCurrency(summary.totalIncome),
      icon: TrendingUp,
      description: dateRange === "THIS_MONTH"
        ? "This month"
        : dateRange === "LAST_MONTH"
        ? "Last month"
        : dateRange === "LAST_3_MONTHS"
        ? "Last 3 months"
        : dateRange === "THIS_YEAR"
        ? "This year"
        : "Custom range",
      color: 'bg-emerald-50 text-emerald-600',
    },
    {
      title: 'Total Expenses',
      amount: formatCurrency(summary.totalExpense),
      icon: TrendingDown,
      description: dateRange === "THIS_MONTH"
        ? "This month"
        : dateRange === "LAST_MONTH"
        ? "Last month"
        : dateRange === "LAST_3_MONTHS"
        ? "Last 3 months"
        : dateRange === "THIS_YEAR"
        ? "This year"
        : "Custom range",
      color: 'bg-rose-50 text-rose-600',
    },
  ];

  const initials = user?.name ? user.name.trim().charAt(0).toUpperCase() : 'U'

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-slate-200 bg-white transition-transform duration-300 lg:translate-x-0 
          ${sidebarOpen ? "translate-x-0" : "-translate-x-full"}`}
      >
        <div className="flex h-20 items-center justify-between border-b border-slate-100 px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-teal-400">
              <Wallet size={23} />
            </div>
            <span className="text-xl font-bold tracking-tight">
              Money<span className="text-teal-500">Mate</span>
            </span>
          </div>

          <button
            onClick={() => setSidebarOpen(false)}
            className="rounded-lg p-2 hover:bg-slate-100 lg:hidden"
          >
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 px-4 py-8">

          {/* Sidebar Welcome Message */}
          <div className="mb-8 px-3">
            <h2 className="text-base font-bold text-slate-800">
              Welcome Back, {user?.name?.split(" ")[0] || "User"}!
            </h2>

            <p className="mt-1 text-xs leading-relaxed text-slate-400">
              Good to see you managing your finances.
            </p>
          </div>

          <p className="mb-4 px-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
            Workspace
          </p>

          <nav className="space-y-1">
            {navigation.map((item) => {
              const Icon = item.icon;
              const isActive = activePage === item.name;

              return (
                <button
                  key={item.name}
                  onClick={() => {
                    setActivePage(item.name);
                    setSidebarOpen(false);
                  }}
                  className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition ${
                    isActive
                      ? "bg-teal-50 text-teal-700"
                      : "text-slate-500 hover:bg-slate-50 hover:text-slate-900"
                  }`}
                >
                  <Icon size={19} />
                  {item.name}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="border-t border-slate-100 p-4">
          <div className="rounded-xl bg-slate-50 p-4">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <ShieldCheck size={17} className="text-teal-700" />
              Secure Finance
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-500">
              Your finances, organised in one place.
            </p>
          </div>
          <p className="mt-5 text-center text-xs text-slate-400">
            MoneyMate · Version 1.0
          </p>
        </div>
      </aside>

      {/* Main Content */}
      <div className="min-h-screen lg:ml-64">
        {/* Topbar */}
        <header className="sticky top-0 z-30 flex h-20 items-center justify-between border-b border-slate-200 bg-white/90 px-5 backdrop-blur-md sm:px-8">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg p-2 hover:bg-slate-100 lg:hidden"
            >
              <Menu size={22} />
            </button>

            <div>
              <h1 className="text-lg font-bold sm:text-xl">{activePage}</h1>
              <p className="hidden text-xs text-slate-400 sm:block">
                Manage your personal finances
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 sm:gap-5">
            <div className="hidden items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 sm:flex">
              <Search size={17} className="text-slate-400" />
              <span className="text-sm text-slate-400">Search...</span>
            </div>

            <button className="relative rounded-xl p-2 text-slate-500 hover:bg-slate-100">
              <Bell size={20} />
              <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-teal-500" />
            </button>

            <div
              title={user?.name || "User"}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-teal-100 text-sm font-bold text-teal-700"
            >
              {initials}
            </div>

            <button
              onClick={handleLogout}
              title="Logout"
              className="rounded-xl p-2 text-slate-500 transition hover:bg-red-50 hover:text-red-600"
            >
              <LogOut size={20} />
            </button>
          </div>
        </header>

        {/* Page Content */}
        <main className="mx-auto max-w-7xl p-5 sm:p-8">
          {activePage === "Dashboard" ? (
            <>
              {/* Welcome section */}
              <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <h2 className="text-2xl font-bold tracking-tight">
                    Welcome, {user?.name || "User"}!
                  </h2>

                  <p className="mt-1 text-sm text-slate-500">
                    Here's an overview of your financial activity.
                  </p>
                </div>

                <button
                  onClick={() => setActivePage("Transactions")}
                  className="flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-700"
                >
                  <Plus size={18} />
                  Add Transaction
                </button>
              </div>

              {/* Backend status */}
              <div className="mb-6 flex items-center gap-2 text-xs">
                <span
                  className={`h-2 w-2 rounded-full ${
                    apiStatus === "connected"
                      ? "bg-emerald-500"
                      : apiStatus === "error"
                        ? "bg-red-500"
                        : "animate-pulse bg-amber-500"
                  }`}
                />
                <span className="text-slate-500">
                  Backend:{" "}
                  {apiStatus === "connected"
                    ? "Connected"
                    : apiStatus === "error"
                      ? "Connection failed"
                      : "Checking connection..."}
                </span>
              </div>

              {/* Dashboard Date Range Filter */}
              <div className="flex flex-wrap items-center gap-3 mb-6">
                <label htmlFor="dateRange" className="text-sm font-medium text-gray-700">
                  Filter Period:
                </label>

                <select id="dateRange" value={dateRange}
                  onChange={(e) => setDateRange(e.target.value)}
                  className="border border-gray-300 rounded-lg px-4 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="THIS_MONTH">This Month</option>
                  <option value="LAST_MONTH">Last Month</option>
                  <option value="LAST_3_MONTH">Last 3 Months</option>
                  <option value="THIS_YEAR">This Year</option>
                  <option value="CUSTOM">Custom Range</option>
                </select>

                {dateRange === "CUSTOM" && (
                  <>
                   <input type="date" value={customStartDate}
                    onChange={(e) => setCustomStartDate(e.target.value)}
                    className="border border-gray-300 rounded-lg px-3 py-2 text-sm" aria-label="Start Date"
                   />

                   <span className="text-sm text-gray-500">to</span>

                   <input type="date" value={customEndDate}
                    onChange={(e) => setCustomEndDate(e.target.value)}
                    className="border border-gray-300 rounded-lg px-3 py-2 text-sm" aria-label="End date"
                   />
                  </>
                )}
              </div>

              {dashboardLoading && (
                <div className="mb-6 rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-500">
                  Loading your financial information...
                </div>
              )}

              {dashboardError && (
                <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-600">
                  {dashboardError}
                </div>
              )}

              {/* Summary cards */}
              <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {summaryCards.map((card) => {
                  const Icon = card.icon;

                  return (
                    <div
                      key={card.title}
                      className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
                    >
                      <div className="flex items-center justify-between">
                        <p className="text-sm font-medium text-slate-500">
                          {card.title}
                        </p>
                        <div className={`rounded-xl p-3 ${card.color}`}>
                          <Icon size={21} />
                        </div>
                      </div>

                      <h3 className="mt-5 text-3xl font-bold tracking-tight">
                        {card.amount}
                      </h3>

                      <p className="mt-2 text-xs text-slate-400">
                        {card.description}
                      </p>
                    </div>
                  );
                })}
              </div>

              {/* Monthly Financial Overview */}
              <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                  <div>
                    <h3 className="font-bold text-slate-800">
                      Monthly Financial Overview
                    </h3>

                    <p className="mt-1 text-xs text-slate-400">
                      Income vs expenses over the last six months
                    </p>
                  </div>

                  <div className="flex items-center gap-4 text-xs font-medium">
                    <span className="flex items-center gap-2">
                      <span className="h-3 w-3 rounded-sm bg-emerald-500" />
                      Income
                    </span>

                    <span className="flex items-center gap-2">
                      <span className="h-3 w-3 rounded-sm bg-rose-500" />
                      Expenses
                    </span>
                  </div>
                </div>

                {dashboardLoading ? (
                  <p className="py-16 text-center text-sm text-slate-400">
                    Loading monthly overview...
                  </p>
                ) : (
                  <>
                    <div className="mt-8 flex h-52 items-end gap-3 sm:gap-6">
                      {monthlyOverview.map((item, index) => (
                        <div
                          key={`${item.month}-${index}`}
                          className="flex h-full min-w-0 flex-1 flex-col justify-end"
                        >
                          <div className="flex h-full items-end justify-center gap-1 sm:gap-2">
                            {/* Income bar */}
                            <div
                              title={`Income: ${formatCurrency(item.income)}`}
                              className="w-1/2 max-w-10 rounded-t-md bg-emerald-500 transition-all duration-300"
                              style={{
                                height:
                                  item.income > 0
                                    ? `${(item.income / maxMonthlyAmount) * 100}%`
                                    : "0%",
                              }}
                            />

                            {/* Expense bar */}
                            <div
                              title={`Expenses: ${formatCurrency(item.expense)}`}
                              className="w-1/2 max-w-10 rounded-t-md bg-rose-500 transition-all duration-300"
                              style={{
                                height:
                                  item.expense > 0
                                    ? `${(item.expense / maxMonthlyAmount) * 100}%`
                                    : "0%",
                              }}
                            />
                          </div>

                          <p className="mt-3 text-center text-xs font-medium text-slate-500">
                            {item.month}
                          </p>
                        </div>
                      ))}
                    </div>

                    <div className="mt-6 border-t border-slate-100 pt-5">
                      <h4 className="mb-4 text-sm font-semibold text-slate-700">
                        Monthly Savings
                      </h4>

                      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                        {monthlyOverview.map((item, index) => (
                          <div
                            key={`${item.month}-savings-${index}`}
                            className="rounded-xl bg-slate-50 p-3"
                          >
                            <p className="text-xs text-slate-400">
                              {item.month}
                            </p>

                            <p
                              className={`mt-2 text-sm font-bold ${
                                item.savings >= 0
                                  ? "text-emerald-600"
                                  : "text-rose-600"
                              }`}
                            >
                              {formatCurrency(item.savings)}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </>
                )}
              </section>

              {/* Accounts and transactions */}

              {/* Spending Breakdown by Category */}
              <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">

                <div className='mb-6'>
                  <h3 className="font-bold text-slate-800">
                    Spending Breakdown
                  </h3>

                  <p className="mt-1 text-xs text-slate-400">
                    See where your money is going.
                  </p>
                </div>

                {dashboardLoading ? (
                  <p className="py-8 text-center text-sm text-slate-400">
                    Loading spending breakdown...
                  </p>
                ) : spendingBreakdown.length === 0 ? (
                  <div className="rounded-xl bg-slate-50 px-4 text-center">
                    <p className="text-sm font-medium text-slate-600">
                      No expense recorded yet.
                    </p>

                    <p className="mt-1 text-xs text-slate-400">
                      Add an expense transaction to see your spending breakdown.
                    </p>
                  </div>
                ) : (
                  <>
                   <div className="mb-6 rounded-xl bg-slate-50 p-4">
                    <p className="text-xs text-slate-500">
                      Total Expenses
                    </p>

                    <p className="mt-1 text-2xl font-bold text-slate-800">
                      {formatCurrency(totalCategoryExpense)}
                    </p>
                   </div>

                   <div className="space-y-5">
                    {spendingBreakdown.map((item) => (
                      <div key={item.category}>

                        <div className="mb-2 flex items-center justify-between gap-3">
                          <p className="truncate text-sm font-semibold text-slate-700">
                            {item.category}
                          </p>

                          <div className="shrink-0 text-right">
                            <p className="text-sm font-bold text-slate-800">
                              {formatCurrency(item.amount)}
                            </p>

                            <p className="text-xs text-slate-400">
                              {item.percentage.toFixed(1)}%
                            </p>
                          </div>
                        </div>

                        <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
                          <div className="h-full rounded-full bg-indigo-500 transition-all duration-500" style={{width: `${item.percentage}%,`}} />
                        </div>

                      </div>
                    ))}
                   </div>
                  </>
                )}

              </section>

              <div className="mt-8 grid gap-6 xl:grid-cols-5">
                {/* Accounts */}
                <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm xl:col-span-2">
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold">My Accounts</h3>
                    <button
                      onClick={() => setActivePage("Accounts")}
                      className="text-xs font-semibold text-teal-600 hover:text-teal-700"
                    >
                      View all
                    </button>
                  </div>

                  {dashboardLoading ? (
                    <p className="py-12 text-center text-sm text-slate-400">
                      Loading accounts...
                    </p>
                  ) : accounts.length === 0 ? (
                    <div className="py-12 text-center">
                      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-50 text-slate-400">
                        <CreditCard size={27} />
                      </div>

                      <p className="mt-4 text-sm font-semibold text-slate-700">
                        NO accounts found
                      </p>

                      <p className="mt-1 text-xs text-slate-400">
                        Add an account to start tracking your finances.
                      </p>
                    </div>
                  ) : (
                    <div className="mt5 space-y-4">
                      {accounts.slice(0, 4).map((account) => (
                        <div
                          key={account.id}
                          className="flex items-center justify-between gap-3"
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <div className="lex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-600">
                              <CreditCard size={19} />
                            </div>

                            <div className="min-w-0">
                              <p className="truncate text-sm font-semibold text-slate-800">
                                {account.name}
                              </p>

                              <p className="text-xs text-slate-400">
                                {account.type.replace("_", " ")}
                              </p>
                            </div>
                          </div>

                          <p className="shrink-0 text-sm font-bold text-slate-800">
                            {formatCurrency(
                              account.openingBalanace,
                              account.currency,
                            )}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                {/* Recent transactions */}
                <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm xl:col-span-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold">Recent Transactions</h3>
                    <button
                      onClick={() => setActivePage("Transactions")}
                      className="text-xs font-semibold text-teal-600 hover:text-teal-700"
                    >
                      View all
                    </button>
                  </div>

                  {dashboardLoading ? (
                    <p className="py-12 text-center text-sm text-slate-400">
                      Loading transactions...
                    </p>
                  ) : transactions.length === 0 ? (
                    <div className="py-12 text-center">
                      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-50 text-slate-400">
                        <CircleDollarSign size={27} />
                      </div>

                      <p className="mt-4 text-sm font-semibold text-slate-700">
                        No transactions yet
                      </p>

                      <p className="mt-1 text-xs text-slate-400">
                        You recent income and expenses will appear here.
                      </p>
                    </div>
                  ) : (
                    <div className="mt-5 space-y-4">
                      {transactions.slice(0, 5).map((transaction) => (
                        <div
                          key={transaction.id}
                          className="flex items-center justify-between gap-3"
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <div
                              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                                transaction.type === "INCOME"
                                  ? "bg-emerald-50 text-emerald-600"
                                  : "bg-rose-50 text-rose-600"
                              }`}
                            >
                              {transaction.type === "INCOME" ? (
                                <TrendingUp size={19} />
                              ) : (
                                <TrendingDown size={19} />
                              )}
                            </div>

                            <div className="min-w-0">
                              <p className="truncate text-sm font-semibold text-slate-800">
                                {transaction.description ||
                                  transaction.category?.name ||
                                  "Transaction"}
                              </p>

                              <p className="text-xs text-slate-400">
                                {transaction.account?.name || "Account"} .{" "}
                                {new Date(
                                  transaction.transactionDate,
                                ).toLocaleDateString("en-IN")}
                              </p>
                            </div>
                          </div>

                          <p
                            className={`shrink-0 text-sm font-bold ${
                              transaction.type === "INCOME"
                                ? "text-emerald-600"
                                : "text-rose-600"
                            }`}
                          >
                            {transaction.type === "INCOME" ? "+" : "-"}
                            {formatCurrency(
                              transaction.amount,
                              transaction.account?.currency || "INR",
                            )}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              </div>
            </>
          ) : activePage === "Accounts" ? (
            <Accounts />
          ) : activePage === "Transactions" ? (
            <Transactions />
          ) : activePage === "Categories" ? (
            <Categories />
          ) : activePage === "Categories Analytics" ? (
            <CategoriesAnalytics />
          ) : activePage ===  "Settings" ? (
            <SettingsPage />
          ) : (
            <div className="rounded-2xl border border-slate-200 bg-white px-6 py-16 text-center shadow-sm">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-50 text-teal-600">
                <Wallet size={27} />
              </div>
              <h2 className="mt-5 text-xl font-bold">{activePage}</h2>
              <p className="mx-auto mt-2 max-w-md text-sm text-slate-500">
                This section is part of our upcoming frontend development. We'll
                connect it to your backend APIs shortly.
              </p>
              <button
                onClick={() => setActivePage("Dashboard")}
                className="mt-6 rounded-xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white hover:bg-slate-700"
              >
                Back to Dashboard
              </button>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

function App() {
  const { isAuthenticated } = useAuth()

  return (
    <Routes>
      <Route path="/" 
        element={<Navigate to={isAuthenticated ? '/dashboard' : '/login'} replace />} 
      />

      <Route path="/register"
        element={
          <GuestRoute>
            <Register />
          </GuestRoute>
        }
      />

      <Route path="/login"
        element={<GuestRoute>
          <Login /> 
        </GuestRoute>}
      />

      <Route path="/dashboard" element={<ProtectedRoute>
          <Dashboard />
        </ProtectedRoute>}
      />

      <Route path="*"
        element={<Navigate to={isAuthenticated ? '/dashboard' : '/login'}
        replace />}
      />

    </Routes>

  )
}

export default App;