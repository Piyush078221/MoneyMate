import {Tags, Plus, Pencil, Trash2, X, TrendingUp, TrendingDown, Loader2, Search, Wallet,} from 'lucide-react';
import api from '../services/api';
import { useEffect, useState } from 'react';

function Categories() {
    const [categories, setCategories] = useState([]);
    const [activeFilter, setActiveFilter] = useState('ALL');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [message, setMessage] = useState('');

    const [showModal, setShowModal] = useState(false);
    const [editingCategory, setEditingCategory] = useState(null);

    const [formData, setFormData] = useState({
        name: '',
        type: 'EXPENSE',
    });

    const [saving, setSaving] = useState(false);

    // Fetch categories
    const fetchCategories = async () => {
        try {
            setLoading(true);
            setError('');

            const response = await api.get('/categories');

            setCategories(response.data.categories || []);
        } catch (err) {
            console.error('Category loading failed:', err);

            setError(err.response?.data?.message || 'Unable to load categories.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchCategories();
    }, []);

    // Filter categories
    const filteredCategories = categories.filter((category) => {
        return (
            activeFilter === 'ALL' ||
            category.type === activeFilter
        );
    });

    const incomeCount = categories.filter(
        (category) => category.type === 'INCOME'
    ).length;

    const expenseCount = categories.filter(
        (category) => category.type === 'EXPENSE'
    ).length;

    // Open add modal
    const handleAdd = () => {
        setEditingCategory(null);

        setFormData({
            name: '',
            type: 'EXPENSE',
        });

        setError('');
        setMessage('');
        setShowModal(true);
    };

    // Open edit modal
    const handleEdit = (category) => {
        setEditingCategory(category);

        setFormData({
            name: category.name,
            type: category.type,
        });

        setError('');
        setMessage('');
        setShowModal(true);
    };

    // Save category
    const handleSubmit = async (e) => {
        e.preventDefault();

        try {
            setSaving(true);
            setError('');
            setMessage('');

            if (editingCategory) {
                await api.patch(
                    `/categories/${editingCategory.id}`,
                    formData
                );
            } else {
                await api.post('/categories', formData);
            }

            setShowModal(false);

            setMessage(
                editingCategory
                    ? 'Category updated successfully.'
                    : 'Category created successfully.'
            );

            await fetchCategories();
        } catch (err) {
            console.error('Category saving failed:', err);

            setError(
                err.response?.data?.message || 'Unable to save category.'
            );
        } finally {
            setSaving(false);
        }
    };

    // Delete category
    const handleDelete = async (category) => {
        const confirmed = window.confirm(
            `Are you sure you want to delete "${category.name}"?`
        );

        if (!confirmed) return;

        try {
            setError('');
            setMessage('');

            await api.delete(`/categories/${category.id}`);

            setMessage('Category deleted successfully.');

            await fetchCategories();
        } catch (err) {
            console.error('Category deletion failed:', err);

            setError(
                err.response?.data?.message || 'Unable to delete category.'
            );
        }
    };

    const filters = [
        {label: 'All', value: 'ALL'},
        {label: 'Income', value: 'INCOME'},
        {label: 'Expense', value: 'EXPENSE'},
    ];

    return (
        <div className="space-y-8">

            {/* Page heading */}
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                    <h2 className="text-2xl font-bold tracking-tight">
                        Manage Categories
                    </h2>

                    <p className="mt-1 text-sm text-slate-500">
                        Organise your income and expenses.
                    </p>
                </div>

                <button onClick={handleAdd} className='flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-700'>
                    Add Category
                </button>
            </div>

            {/* Summary Cards */}
            <div className='grid gap-5 sm:grid-cols-2'>

                <div className='rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-gray-700 dark:bg-gray-800'>
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm font-medium text-slate-500">
                                Income Categories
                            </p>

                            <h3 className="mt-3 text-3xl font-bold text-emerald-600">
                                {incomeCount}
                            </h3>
                        </div>
                        
                        <div className="rounded-xl bg-emerald-50 p-3 text-emerald-600">
                            <TrendingUp size={24} />
                        </div>
                    </div>
                </div>

                <div className='rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-gray-700 dark:bg-gray-800'>
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm font-medium text-slate-500">
                                Expense Categories
                            </p>

                            <h3 className="mt-3 text-3xl font-bold text-emerald-600">
                                {expenseCount}
                            </h3>
                        </div>
                        
                        <div className="rounded-xl bg-emerald-50 p-3 text-emerald-600">
                            <TrendingDown size={24} />
                        </div>
                    </div>
                </div>

            </div>

            {/* Feedback Messages */}
            {message && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
                    {message}
                </div>
            )}

            {error && !showModal && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-600">
                    {error}
                </div>
            )}

            {/* Category list */}
            <section className='rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 dark:border-gray-700 dark:bg-gray-800'>
                
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div>
                        <h3 className="font-bold text-slate-500">Your Categories</h3>

                        <p className='mt-1 text-xs text-slate-400'>
                            {categories.length} categories available
                        </p>
                    </div>

                    {/* Filters */}
                    <div className="flex rounded-xl bg-slate-700 p-1">
                        {filters.map((filter) => (
                            <button key={filter.value}
                                onClick={() => setActiveFilter(filter.value)}
                                className={`rounded-lg px-4 py-2 text-xs font-semibold transition ${
                                    activeFilter === filter.value
                                        ? 'bg-slate-400 text-slate-900 shadow-sm'
                                        : 'text-slate-500 hover:text-slate-900'
                                }`}
                            >
                                {filter.label}
                            </button>
                        ))}
                    </div>
                </div>

                {loading ? (
                    <div className="flex justify-center py-16 text-slate-400">
                        <Loader2 className='animate-spin' size={28} />
                    </div>
                ) : filteredCategories.length === 0 ? (
                    <div className='py-16 text-center'>
                        <Tags className='mx-auto text-slate-300' size={36} />

                        <p className='mt-4 font-semibold text-slate-700'>
                            No categories found
                        </p>

                        <p className='mt-1 text-sm text-slate-400'>
                            Add a category to get started.
                        </p>
                    </div>
                ) : (
                    <div className='mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3'>

                        {filteredCategories.map((category) => {
                            const isIncome = category.type === 'INCOME';

                            return (
                                <div key={category.id} className='flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-4 transition hover:border-slate-300 hover:shadow-sm'
                                >
                                    <div className='flex min-w-0 items-center gap-3'>

                                        <div
                                            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                                                isIncome
                                                    ? 'bg-emerald-50 text-emerald-600'
                                                    : 'bg-rose-50 text-rose-600'
                                            }`}
                                        >
                                            {isIncome ? (
                                                <TrendingUp size={20} />
                                            ) : (
                                                <TrendingDown size={20} />
                                            )}
                                        </div>

                                        <div className='min-w-0'>
                                            <p className="truncate text-sm font-semibold text-slate-400">
                                                {category.name}
                                            </p>

                                            <p className={`mt-1 text-xs font-medium ${
                                                isIncome
                                                    ? 'text-emerald-600'
                                                    : 'text-rose-600'
                                            }`}>
                                                {isIncome ? 'income' : 'Expense'}
                                            </p>

                                            {category.isDefault && (
                                                <span className='text-[10px] text-slate-400'>
                                                    Default Category
                                                </span>
                                            )}
                                        </div>
                                    </div>

                                    {!category.isDefault && (
                                        <div className='flex shrink-0 items-center gap-1'>

                                            <button onClick={() => handleEdit(category)} title="Edit Category"
                                            className='rounded-lg p-2 text-slate-400 transition hover:bg-teal-50 hover:text-teal-600'>
                                                <Pencil size={16} />
                                            </button>

                                            <button onClick={() => handleDelete(category)} title="Delete Category"
                                            className='rounded-lg p-2 text-slate-400 transition hover:bg-red-50 hover:text-red-600'>
                                                <Trash2 size={16} />
                                            </button>

                                        </div>
                                    )}
                                </div>
                            )
                        })}

                    </div>
                )}

            </section>

            {/* Add / Edit Modal */}
            {showModal && (
                <div className='fixed inset-0 z-100 flex items-center justify-center bg-black/40 p-4'>

                    <div className='w-full max-w-md rounded-2xl bg-slate-700 p-6 shadow-xl'>

                        <div className='flex items-center justify-between'>
                            <h3 className='text-lg font-bold text-slate-400'>
                                {editingCategory
                                    ? 'Edit Category' : 'Add New Category'
                                }
                            </h3>

                            <button onClick={() => setShowModal(false)}
                                className='rounded-lg p-2 text-slate-400 hover:bg-slate-100'
                            >
                                <X size={20} />
                            </button>
                        </div>

                        <form onSubmit={handleSubmit} className='mt-6 space-y-5'>

                            <div>
                                <label className='mb-2 block text-sm font-medium text-slate-400'>
                                    Category Name
                                </label>

                                <input type='text' required minLength={2}
                                    maxLength={50} value={formData.name}
                                    onChange={(e) => setFormData({
                                        ...formData,
                                        name: e.target.value,
                                    })}
                                    placeholder='e.g. Rent, Salary, Shopping'
                                    className='w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-100'
                                />
                            </div>

                            <div>
                                <label className='mb-2 block text-sm font-medium text-slate-400'>
                                    Category Type
                                </label>

                                <select value={formData.type}
                                    onChange={(e) => setFormData({
                                        ...formData,
                                        type: e.target.value,
                                    })}
                                    className='w-full rounded-xl border border-slate-200 bg-slate-400 px-4 py-3 text-sm outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100'
                                >
                                    <option value="INCOME">Income</option>
                                    <option value="EXPENSE">Expense</option>
                                </select>
                            </div>

                            {error && (
                                <p className='rounded-lg bg-red-50 p-3 text-sm text-red-600'>
                                    {error}
                                </p>
                            )}

                            <div className='flex gap-3 pt-2'>

                                <button type='button' 
                                    onClick={() => setShowModal(false)}
                                    className='flex-1 rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-400 hover:bg-slate-600'
                                >
                                    Cancel
                                </button>

                                <button type='submit' disabled={saving}
                                    className='flex flex-1 items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white hover:bg-slate-600 disabled:cursor-not-allowed disabled:opacity-60'
                                >
                                    {saving && (
                                        <Loader2 size={16} className='animate-spin' />
                                    )}

                                    {editingCategory ? 'Save Changes' : 'Create Category'}
                                </button>

                            </div>

                        </form>

                    </div>

                </div>
            )}
        </div>
    );
}

export default Categories;