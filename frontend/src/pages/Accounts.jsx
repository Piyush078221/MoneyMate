import { useEffect, useState } from 'react'
import {
    Plus,
    Wallet,
    CreditCard,
    Pencil,
    Trash2,
    X,
    Banknote,
    RefreshCw,
    Loader2,
} from 'lucide-react'

import api from '../services/api'

const accountTypes = [
    { value: 'CASH', label: 'Cash' },
    { value: 'BANK', label: 'Bank Account' },
    { value: 'WALLET', label: 'Digital Wallet' },
    { value: 'CREDIT_CARD', label: 'Credit Card' },
    { value: 'OTHER', label: 'Other' },
]

function formatCurrency(amount, currency = 'INR') {
    return new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency,
        maximumFractionDigits: 2,
    }).format(Number(amount) || 0)
}

function isValidCurrency(currency) {
    try {
        const supportedCurrencies = Intl.supportedValuesOf('currency');

        return supportedCurrencies.includes(currency);
    } catch {
        return false;
    }
}

function Accounts() {
    const [accounts, setAccounts] = useState([]);
    const [inactiveAccounts, setInactiveAccounts] = useState([]);
    const [inactiveError, setInactiveError] = useState('');
    
    const [accountBalances, setAccountBalances] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [balanceError, setBalanceError] = useState('');

    const [showForm, setShowForm] = useState(false);
    const [editingAccount, setEditingAccount] = useState(null);


    const [deletingId, setDeletingId] = useState(null);
    const [reactivatingId, setReactivatingId] = useState(null);

    const [formData, setFormData] = useState({
        name: '',
        type: 'BANK',
        openingBalance: '',
        currency: 'INR',
    });

    const fetchAccounts = async () => {
        try {
            setLoading(true);
            setError('');
            setBalanceError('');

            const results = await Promise.allSettled([
                api.get('/accounts'),
                api.get('/transactions/summary'),
                api.get('/accounts/inactive'),
            ]);

            const [accountsResult, summaryResult, inactiveAccountsResult] = results;

            // Handle accounts response
            if (accountsResult.status === 'fulfilled') {
                setAccounts(
                    accountsResult.value.data.accounts || []
                );
            } else {
                throw accountsResult.reason;
            }

            // Handle account balances response
            if (summaryResult.status === 'fulfilled') {
                setAccountBalances(
                    summaryResult.value.data.accountBalances || []
                );
            } else {
                console.error(
                    'Failed to fetch account balances:',
                    summaryResult.reason
                )

                setAccountBalances([])
                setBalanceError(
                    'Unable to load current balances. Please refresh the page.'
                )
            }

            // Handle inactive accounts response
            if (inactiveAccountsResult.status === 'fulfilled') {
                setInactiveAccounts(
                    inactiveAccountsResult.value.data.accounts || []
                );
                setInactiveError('');
            } else {
                console.error(
                    'Failed to fetch inactive accounts:',
                    inactiveAccountsResult.reason
                );

                setInactiveAccounts([]);
                setInactiveError(
                    'Unable to load inacative accounts. Please refresh the page.'
                );
            }

        } catch (err) {
            console.error('Failed to fetch accounts:', err)

            setError(
                err.response?.data?.message ||
                'Unable to load accounts. Please try again.'
            )
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        fetchAccounts()
    }, [])

    const resetForm = () => {
        setFormData({
            name: '',
            type: 'BANK',
            openingBalance: '',
            currency: 'INR',
        })

        setEditingAccount(null)
        setShowForm(false)
    }

    const handleChange = (e) => {
        const { name, value } = e.target

        setFormData((previous) => ({
            ...previous,
            [name]: value,
        }))
    }

    const handleSubmit = async (e) => {
        e.preventDefault()
        
        const currency = formData.currency.trim().toUpperCase();

        if (!isValidCurrency(currency)) {
            setError('Please enter a valid 3-letter currency code, such as INR, USD, or EUR.');
            return;
        }

        try {
            setSaving(true)
            setError('')
            setSuccess('')

            const payload = {
                name: formData.name.trim(),
                type: formData.type,
                openingBalance: Number(formData.openingBalance || 0),
                currency,
            }

            if (editingAccount) {
                await api.patch(
                    `/accounts/${editingAccount.id}`,
                    payload
                )

                setSuccess('Account updated successfully.')
            } else {
                await api.post('/accounts', payload)

                setSuccess('Account created successfully.')
            }

            resetForm()
            await fetchAccounts()
        } catch (err) {
            console.error('Account save failed:', err)

            setError(
                err.response?.data?.message ||
                'Unable to save account. Please try again.'
            )
        } finally {
            setSaving(false)
        }
    }

    const handleEdit = (account) => {
        setError('')
        setSuccess('')

        setEditingAccount(account)

        setFormData({
            name: account.name,
            type: account.type,
            openingBalance: String(account.openingBalance),
            currency: account.currency,
        })

        setShowForm(true)
    }

    const handleDelete = async (account) => {
        // Prevent another account delete request while one is in progress
        if (deletingId) return;

        const confirmed = window.confirm(
            `Are you sure you want to delete "${account.name}"?`
        )

        if (!confirmed) return

        try {
            setDeletingId(account.id);
            setError('')
            setSuccess('')

            await api.delete(`/accounts/${account.id}`);

            setSuccess('Account deleted successfully.')

            await fetchAccounts()
        } catch (err) {
            console.error('Account deletion failed:', err)

            setError(
                err.response?.data?.message ||
                'Unable to delete account. Please try again.'
            );
        } finally {
            setDeletingId(null);
        }
    }

    const handleReactivate = async (account) => {
        if (reactivatingId) return;

        setReactivatingId(account.id);
        setError('');
        setSuccess('');

        try {
            await api.patch(`/accounts/${account.id}/reactivate`);

            setSuccess(
                `"${account.name}" has been reactivated successsfully.`
            );
        } catch (err) {
            console.error('Account reactivation failed:', err);

            setError(
                err.response?.data?.message ||
                (err.request
                    ? 'Unable to coonect to the server. Please check your internet connection.'
                    : 'Unable to reactivate account. Please try again.'
                )
            );

            setReactivatingId(null);
            return;
        }

        try {
            await fetchAccounts();
        } catch (err) {
            console.error('Failed to refresh accounts after reactivation:', err);
        } finally {
            setReactivatingId(null);
        }
    };

    const getCurrentBalance = (account) => {
        if (balanceError) {
            return null
        }

        const balance = accountBalances.find(
            (item) => item.accountId === account.id
        )

        return balance?.currentBalance ?? account.openingBalance
    }

    return (
        <div>
            {/* Page heading */}
            <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                    <h2 className="text-2xl font-bold tracking-tight">
                        My Accounts
                    </h2>

                    <p className="mt-1 text-sm text-slate-500">
                        Manage your bank accounts, wallets and cash.
                    </p>
                </div>

                <button
                    onClick={() => {
                        resetForm()
                        setError('')
                        setSuccess('')
                        setShowForm(true)
                    }}
                    className="flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-700"
                >
                    <Plus size={18} />
                    Add Account
                </button>
            </div>

            {/* Messages */}
            {error && (
                <div className="mb-5 rounded-xl border border-red-200 bg-red-200 px-4 py-3 text-sm text-red-600">
                    {error}
                </div>
            )}

            {success && (
                <div className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
                    {success}
                </div>
            )}

            {balanceError && !error && (
                <div className="mb-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-700">
                    {balanceError}
                </div>
            )}

            {/* Account form */}
            {showForm && (
                <div className="mb-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-700 dark:bg-slate-900 dark:shadow-black/20">
                    <div className="mb-6 flex items-center justify-between">
                        <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                            {editingAccount ? 'Edit Account' : 'Create New Account'}
                        </h3>

                        <button
                            onClick={resetForm}
                            className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                        >
                            <X size={20} />
                        </button>
                    </div>

                    <form onSubmit={handleSubmit}>
                        <div className="grid gap-5 sm:grid-cols-2">
                            <div>
                                <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                                    Account Name
                                </label>

                                <input
                                    type="text"
                                    name="name"
                                    value={formData.name}
                                    onChange={handleChange}
                                    placeholder="e.g. SBI Savings"
                                    minLength={2}
                                    maxLength={50}
                                    required
                                    className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-100 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus:border-teal-400 dark:focus:ring-teal-900/40"
                                />
                            </div>

                            <div>
                                <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                                    Account Type
                                </label>

                                <select
                                    name="type"
                                    value={formData.type}
                                    onChange={handleChange}
                                    required
                                    className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-teal-400 dark:focus:ring-teal-900/40"
                                >
                                    {accountTypes.map((type) => (
                                        <option
                                            key={type.value}
                                            value={type.value}
                                        >
                                            {type.label}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                                    Opening Balance
                                </label>

                                <input
                                    type="number"
                                    name="openingBalance"
                                    value={formData.openingBalance}
                                    onChange={handleChange}
                                    placeholder="0.00"
                                    min="0"
                                    step="0.01"
                                    required
                                    className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus:border-teal-400 dark:focus:ring-teal-900/40"
                                />
                            </div>

                            <div>
                                <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                                    Currency
                                </label>

                                <input
                                    type="text"
                                    name="currency"
                                    value={formData.currency}
                                    onChange={handleChange}
                                    placeholder="INR"
                                    minLength={3}
                                    maxLength={3}
                                    pattern="[A-Za-z]{3}"
                                    required
                                    className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 uppercase outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus:border-teal-400 dark:focus:ring-teal-900/40"
                                />
                            </div>
                        </div>

                        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                            <button
                                type="button"
                                onClick={resetForm}
                                className="rounded-xl border border-slate-300 px-5 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
                            >
                                Cancel
                            </button>

                            <button
                                type="submit"
                                disabled={saving}
                                className="rounded-xl bg-teal-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-60"
                            >
                                {saving
                                    ? 'Saving...'
                                    : editingAccount
                                        ? 'Update Account'
                                        : 'Create Account'}
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {/* Account list */}
            <div className="mb-5 flex items-center justify-between">
                <h3 className="font-bold text-slate-800 dark:text-slate-400">
                    All Accounts ({accounts.length})
                </h3>

                <button
                    onClick={fetchAccounts}
                    disabled={loading}
                    title="Refresh accounts"
                    className="rounded-lg p-2 text-slate-500 transition hover:bg-white hover:text-teal-600 disabled:opacity-50"
                >
                    <RefreshCw
                        size={18}
                        className={loading ? 'animate-spin' : ''}
                    />
                </button>
            </div>

            {loading ? (
                <div className="rounded-2xl border border-slate-200 bg-white py-16 text-center text-sm text-slate-400 dark:border-gray-700 dark:bg-gray-800">
                    Loading your accounts...
                </div>
            ) : accounts.length === 0 ? (
                <div className="rounded-2xl border border-slate-200 bg-white px-6 py-16 text-center shadow-sm dark:border-gray-700 dark:bg-gray-800">
                    <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-teal-50 text-teal-600">
                        <Wallet size={30} />
                    </div>

                    <h3 className="mt-5 text-lg font-bold text-slate-400">
                        No accounts yet
                    </h3>

                    <p className="mt-2 text-sm text-slate-500">
                        Create your first account to start managing your finances.
                    </p>

                    <button
                        onClick={() => setShowForm(true)}
                        className="mt-6 inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white hover:bg-slate-700"
                    >
                        <Plus size={18} />
                        Add Your First Account
                    </button>
                </div>
            ) : (
                <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3 ">
                    {accounts.map((account) => (
                        <div
                            key={account.id}
                            className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-md dark:border-gray-700 dark:bg-gray-800"
                        >
                            <div className="flex items-start justify-between">
                                <div className="flex items-center gap-3">
                                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-teal-50 text-teal-600">
                                        {account.type === 'CASH' ? (
                                            <Banknote size={23} />
                                        ) : (
                                            <CreditCard size={23} />
                                        )}
                                    </div>

                                    <div>
                                        <h4 className="font-bold text-slate-400">
                                            {account.name}
                                        </h4>

                                        <p className="mt-1 text-xs text-slate-500">
                                            {accountTypes.find(
                                                (type) => type.value === account.type
                                            )?.label || account.type}
                                        </p>
                                    </div>
                                </div>

                                <div className="flex gap-1">
                                    <button
                                        onClick={() => handleEdit(account)}
                                        title="Edit account"
                                        className="rounded-lg p-2 text-slate-400 transition hover:bg-teal-50 hover:text-teal-600"
                                    >
                                        <Pencil size={17} />
                                    </button>

                                    <button
                                        onClick={() => handleDelete(account)} disabled={deletingId !== null}
                                        title={
                                            deletingId === account.id
                                                ? "Deleting account..."
                                                : "Delete account"
                                        }
                                        className="rounded-lg p-2 text-slate-400 transition hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-50"
                                    >
                                        {deletingId === account.id ? (
                                            <Loader2 size={17} className="animate-spin" />
                                        ) : (
                                            <Trash2 size={17} />
                                        )}
                                    </button>
                                </div>
                            </div>

                            <div className="mt-7 border-t border-slate-100 pt-5">
                                <p className="text-xs font-medium text-slate-400">
                                    Current Balance
                                </p>

                                <h3 className="mt-2 text-2xl font-bold tracking-tight text-slate-500">
                                    {getCurrentBalance(account) === null
                                        ? "Unavailable"
                                        : formatCurrency(
                                            getCurrentBalance(account),
                                            account.currency
                                        )
                                    }
                                </h3>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Inactive Accounts Section */}
            <div className="mt-10">

                <div className="mb-5 flex items-center justify-between">
                    <h3 className="font-bold text-slate-800 dark:text-slate-400">
                        Inactive Accounts ({inactiveAccounts.length})
                    </h3>
                </div>

                {inactiveError && (
                    <div className="mb-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-700">
                        {inactiveError}
                    </div>
                )}

                {inactiveAccounts.length === 0 ? (
                    <div className="rounded-2xl border border-slate-200 bg-white px-6 py-10 text-center shadow-sm dark:border-gray-700 dark:bg-gray-800">
                        <p className="text-sm text-slate-400">
                            No inactive accounts.
                        </p>
                    </div>
                ) : (
                    <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">

                        {inactiveAccounts.map((account) => (
                            <div key={account.id} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-gray-700 dark:bg-gray-800">
                                <div className="flex items-start justify-between">

                                    <div className="flex items-center gap-3">
                                        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
                                            <CreditCard size={23} />
                                        </div>

                                        <div>
                                            <h4 className="font-bold text-slate-400">
                                                {account.name}
                                            </h4>

                                            <p className="mt-1 text-xs text-slate-400">
                                                {accountTypes.find(
                                                    (type) => type.value === account.type
                                                )?.label || account.type}
                                            </p>
                                        </div>
                                    </div>

                                    <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-medium text-slate-500">
                                        Inactive
                                    </span>
                                </div>

                                <div className="mt-6 border-t border-slate-100 pt-5">
                                    
                                    <p className="text-xs font-medium text-slate-400">
                                        Opening Balance
                                    </p>

                                    <h3 className="mt-2 text-xl font-bold text-slate-400">
                                        {formatCurrency(
                                            account.openingBalance, account.currency
                                        )}
                                    </h3>

                                    <button onClick={() => handleReactivate(account)} disabled={reactivatingId !== null} className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-60">
                                        {reactivatingId === account.id ? (
                                            <Loader2 size={16} className="animate-spin" />
                                        ) : (
                                            <RefreshCw size={16} />
                                        )}

                                        {reactivatingId === account.id
                                            ? 'Reactivating...'
                                            : 'Reactivate Account'}
                                    </button>

                                </div>
                            </div>
                        ))}

                    </div>
                )}

            </div>
        </div>
    )
}

export default Accounts