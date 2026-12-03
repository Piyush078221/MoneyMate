import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import api from "../services/api";
import { CalendarDays, Loader2, Mail, Save, UserRound, X, Eye, EyeOff, KeyRound, Monitor, Sun, Moon } from "lucide-react";

function Settings({ theme, setTheme }) {
    const {updateUser} = useAuth();

    const [profile, setProfile] = useState(null);
    const [name, setName] = useState("");
    const [loading, setLoading] = useState(true);

    const [preferences, setPreferences] = useState({
        currency: "INR",
        dateFormat: "DD/MM/YYYY",
        locale: "en-IN",
    });

    const [savingPreferences, setSavingPreferences] = useState(false);

    const [saving, setSaving] = useState(false);
    const [editing, setEditing] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    // Password change states
    const [currentPassword, setCurrentPassword] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");

    const [showCurrentPassword, setShowCurrentPassword] = useState(false);
    const [showNewPassword, setShowNewPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);

    const [changingPassword, setChangingPassword] = useState(false);

    // Fetch user profile
    useEffect(() => {
        const fetchProfile = async () => {
            try {
                setLoading(true);
                setError("");

                const response = await api.get("/auth/me");

                setProfile(response.data.user);
                setName(response.data.user.name);
                updateUser(response.data.user);

                setPreferences({
                    currency: response.data.user.currency || "INR",
                    dateFormat: response.data.user.dateFormat || "DD/MM/YYYY",
                    locale: response.data.user.locale || "en-IN",
                });
            } catch (error) {
                setError(error.response?.data?.message ||
                    "Unable to load profile information"
                );
            } finally {
                setLoading(false);
            }
        };

        fetchProfile();
    }, []);

    // Update profile
    const handleProfileUpdate = async (e) => {
        e.preventDefault();

        const trimmedName = name.trim();

        if (trimmedName.length < 2 || trimmedName.length > 50) {
            setError("Name must contain between 2 and 50 characters");
            return;
        }

        try {
            setSaving(true);
            setError("");
            setSuccess("");

            const response = await api.put("/auth/profile", {
                name: trimmedName
            });

            setProfile(response.data.user);
            setName(response.data.user.name);

            updateUser(response.data.user);

            setEditing(false);
            setSuccess("Profile updated successfully");
        } catch (error) {
            setError(
                error.response?.data?.message || "Unable to update profile"
            );
        } finally {
            setSaving(false);
        }
    };

    // Update user preferences
    const handlePreferencesUpdate = async (e) => {
        e.preventDefault();

        setSavingPreferences(true);
        setError("");
        setSuccess("");

        try {
            const response = await api.put("/auth/preferences", preferences);

            const updatedPreferences = response.data.preferences;

            setPreferences({
                currency: updatedPreferences.currency,
                dateFormat: updatedPreferences.dateFormat,
                locale: updatedPreferences.locale,
            });

            setProfile((prev) => ({
                ...prev,
                ...updatedPreferences,
            }));

            updateUser({
                ...profile,
                ...updatedPreferences,
            });

            setSuccess("Preferences updated successfully!");
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Failed to update preferences. Please try again."
            );
        } finally {
            setSavingPreferences(false);
        }
    }

    // Change account password
    // Change account password
    const handlePasswordChange = async (e) => {
      e.preventDefault();

      setError("");
      setSuccess("");

      if (!currentPassword || !newPassword || !confirmPassword) {
        setError("Please fill in all password fields");
        return;
      }

      if (newPassword.length < 8 || newPassword.length > 72) {
        setError("New password must contain between 8 and 72 characters");
        return;
      }

      if (newPassword !== confirmPassword) {
        setError("New password and confirm password do not match");
        return;
      }

      if (currentPassword === newPassword) {
        setError("New password must be different from current password");
        return;
      }

      try {
        setChangingPassword(true);

        await api.put("/auth/change-password", {
          currentPassword,
          newPassword,
        });

        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");

        setShowCurrentPassword(false);
        setShowNewPassword(false);
        setShowConfirmPassword(false);

        setSuccess("Password changed successfully");
      } catch (error) {
        setError(error.response?.data?.message || "Unable to change password");
      } finally {
        setChangingPassword(false);
      }
    };

    // Cancel profile editing
    const handleCancel = () => {
        setName(profile.name);
        setEditing(false);
        setError("");
        setSuccess("");
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center py-20">
                <Loader2 className="animate-spin" size={28} />
                <span className="ml-3 text-gray-500">
                    Loading settings...
                </span>
            </div>
        );
    }

    if (!profile) {
        return (
            <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-center dark:border-red-900 dark:bg-red-950">
                <p className="font-semibold text-red-700 dark:text-red-300">
                    Unable to load your settings
                </p>

                <p className="mt-2 text-sm text-red-600 dark:text-red-400">
                    {error || "Please try again later."}
                </p>
            </div>
        );
    }

    return (
        <div className="space-y-6">

            <div>
                <h1 className="text-2xl font-bold text-gray-500">
                    Settings
                </h1>
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                    Manage your profile and account preferences.
                </p>
            </div>

            {error && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-300">
                    {error}
                </div>
            )}

            {success && (
                <div className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700 dark:border-green-900 dark:bg-green-950 dark:text-green-300">
                    {success}
                </div>
            )}

            {/* Profile Information */}
            <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-700 dark:bg-gray-800">

                <div className="mb-6 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="rounded-lg bg-blue-100 p-2 text-blue-600 dark:bg-blue-950 dark:text-blue-400">
                            <UserRound size={22} />
                        </div>

                        <div>
                            <h2 className="font-semibold text-gray-900 dark:text-white">
                                Profile Information
                            </h2>
                            <p className="text-sm text-gray-500 dark:text-gray-400">
                                Your personal account details
                            </p>
                        </div>
                    </div>

                    {!editing && (
                        <button onClick={() => {
                            setEditing(true);
                            setError("");
                            setSuccess("");
                        }} className="rounded-lg border border-gray-300 px-4    py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50 hover:text-gray-900 dark:border-gray-600 dark:text-gray-200 dark:hover:bg-gray-700 dark:hover:text-white"
                        >
                            Edit Profile
                        </button>
                    )}
                </div>
                <form onSubmit={handleProfileUpdate} className="space-y-5">

                    <div>
                        <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                            Full Name
                        </label>

                        <div className={`flex items-center gap-3 rounded-lg border border-gray-200 px-3 py-3 transition ${
                            editing
                                ? "border-blue-400 bg-white ring-2 ring-blue-500/10 dark:border-blue-500 dark:bg-gray-700"
                                : "border-gray-200 bg-gray-50 dark:border-gray-600 dark:bg-gray-700"
                        }`}>
                            <UserRound size={18} className="text-gray-400" />

                            <input type="text" value={name}
                                onChange={(e) => setName(e.target.value)}
                                disabled={!editing || saving} maxLength={50}
                                className="w-full bg-transparent text-sm text-gray-900 outline-none placeholder:text-gray-400 disabled:cursor-not-allowed disabled:text-gray-600 dark:text-gray-100 dark:disabled:text-gray-300"
                            />
                        </div>

                        {editing && (
                            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                                Your name must contain between 2 and 50 characters.
                            </p>

                        )}
                    </div>

                    <div>
                        <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                            Email Address
                        </label>

                        <div className="flex mb-2 items-center gap-3 rounded-lg border border-gray-200 bg-gray-50 px-3 py-3 dark:border-gray-600 dark:bg-gray-700">
                            <Mail size={18} className="shrink-0 text-gray-400" />

                            <input type="email" value={profile.email}
                                disabled
                                className="w-full cursor-not-allowed bg-transparent text-sm text-gray-600 outline-none dark:text-gray-300"
                            />
                        </div>

                        <span className="shrink-0 mt-5 rounded-full bg-gray-200 px-2.5 py-1 text-xs font-medium text-gray-600 dark:bg-gray-600 dark:text-gray-200">
                            Read-only
                        </span>

                        <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                           Your registered Email address cannot currently be changed.
                        </p>
                    </div>

                    <div>
                        <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                            Account Created
                        </label>

                        <div className="flex items-center gap-3 rounded-lg border border-gray-200 bg-gray-50 px-3 py-3 dark:border-gray-600 dark:bg-gray-700">
                            <CalendarDays size={18} className="shrink-0 text-gray-400" />

                            <span className="text-sm text-gray-700 dark:text-gray-200">
                                {new Date(profile.createdAt).toLocaleDateString(
                                    "en-IN",
                                    {
                                        day: "numeric",
                                        month: "long",
                                        year: "numeric"
                                    }
                                )}
                            </span>

                            <span className="ml-auto rounded-full bg-gray-200 px-2.5 py-1 text-xs font-medium text-gray-600 dark:bg-gray-600 dark:text-gray-200">
                                Account Detail
                            </span>
                        </div>
                    </div>

                    {editing && (
                        <div className="flex flex-col-reverse gap-3 border-t border-gray-200 pt-5 sm:flex-row sm:justify-end dark:border-gray-700">

                            <button type="button" onClick={handleCancel}
                                disabled={saving} className="flex items-center justify-center gap-2 rounded-lg border border-gray-300 px-5 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-gray-600 dark:text-gray-200 dark:hover:bg-gray-700"
                            >
                                <X size={16} />
                                Cancel
                            </button>

                            <button type="submit"
                                disabled={
                                    saving ||
                                    name.trim().length < 2 ||
                                    name.trim().length > 50 ||
                                    name.trim() === profile.name
                                }
                                className="flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                {saving ? (
                                    <>
                                        <Loader2 size={16} className="animate-spin" />
                                        Saving...
                                    </>
                                ) : (
                                    <>
                                        <Save size={16} />
                                        Save Changes
                                    </>
                                )}
                            </button>

                        </div>
                    )}

                </form>

            </div>

            {/* Appearance */}
            <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-700 dark:bg-gray-800">

                <div className="mb-6 flex items-center gap-3">
                    <div className="rounded-lg bg-purple-100 p-2 text-purple-600 dark:bg-purple-950 dark:text-purple-400">
                        <Monitor size={22} />
                    </div>

                    <div>
                        <h2 className="font-semibold text-gray-900 dark:text-white">
                            Appearance
                        </h2>
                        <p className="text-sm text-gray-500 dark:text-gray-400">
                            Customize how MoneyMate looks on your device
                        </p>
                    </div>
                </div>

                <div>
                    <label className="mb-3 block text-sm font-medium text-gray-700 dark:text-gray-300">
                        Theme Preference
                    </label>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">

                        <button type="button"
                            onClick={() => setTheme("light")}
                            className={`flex items-center gap-3 rounded-lg border p-4 text-left transition ${
                            theme === "light"
                            ? "border-blue-500 bg-blue-50 ring-2 ring-blue-500/10 dark:border-blue-400 dark:bg-blue-950"
                            : "border-gray-200 hover:bg-gray-50 dark:border-gray-600 dark:hover:bg-gray-700"
                            }`}
                        >
                            <Sun size={20} className="text-amber-500" />
                            <div>
                                <p className="text-sm font-semibold text-gray-900 dark:text-white">
                                    Light
                                </p>
                                <p className="text-sm text-gray-500 dark:text-gray-400">
                                    Always use light mode
                                </p>
                            </div>
                        </button>

                        <button type="button"
                            onClick={() => setTheme("dark")}
                            className={`flex items-center gap-3 rounded-lg border p-4 text-left transition ${
                            theme === "dark"
                            ? "border-blue-500 bg-blue-50 ring-2 ring-blue-500/10 dark:border-blue-400 dark:bg-blue-950"
                            : "border-gray-200 hover:bg-gray-50 dark:border-gray-600 dark:hover:bg-gray-700"
                            }`}
                        >
                            <Moon size={20} className="text-indigo-500" />
                            <div>
                                <p className="text-sm font-semibold text-gray-900 dark:text-white">
                                    Dark
                                </p>
                                <p className="text-sm text-gray-500 dark:text-gray-400">
                                    Always use dark mode
                                </p>
                            </div>
                        </button>

                        <button type="button"
                            onClick={() => setTheme("system")}
                            className={`flex items-center gap-3 rounded-lg border p-4 text-left transition ${
                            theme === "system"
                            ? "border-blue-500 bg-blue-50 ring-2 ring-blue-500/10 dark:border-blue-400 dark:bg-blue-950"
                            : "border-gray-200 hover:bg-gray-50 dark:border-gray-600 dark:hover:bg-gray-700"
                            }`}
                        >
                            <Monitor size={20} className="text-teal-500" />
                            <div>
                                <p className="text-sm font-semibold text-gray-900 dark:text-white">
                                    System Default
                                </p>
                                <p className="text-sm text-gray-500 dark:text-gray-400">
                                    Follow device settings
                                </p>
                            </div>
                        </button>

                    </div>

                    <p className="mt-3 text-xs text-gray-500 dark:text-gray-400">
                        Your appearance preference is saved automatically.
                    </p>
                </div>

            </div>

            {/* Preferences Settings */}
            <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-700 dark:bg-gray-800">
                <div className="mb-6 flex items-center gap-3">
                    <div className="rounded-lg bg-blue-100 p-3 dark:bg-blue-900/40">
                        <CalendarDays className="text-blue-600 dark:text-blue-400" size={22} />
                    </div>

                    <div>
                        <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                            Preferences
                        </h2>
                        <p className="text-sm text-gray-500 dark:text-gray-400">
                            Customize your currency, date format, and regional settings.
                        </p>
                    </div>
                </div>

                <form onSubmit={handlePreferencesUpdate} className="sapce-y-5">
                    {/* Currency */}
                    <div>
                        <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                            Currency
                        </label>

                        <select value={preferences.currency}
                            onChange={(e) => setPreferences({
                                ...preferences, currency: e.target.value,
                            })} className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                        >
                            <option value="INR">INR - Indian Rupee (₹)</option>
                        </select>

                        <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                            Your account currently supports Indian Rupees.
                        </p>
                    </div>

                    {/* Date Format */}
                    <div>
                        <label className="mb-2 mt-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                            Date Format
                        </label>

                        <select value={preferences.dateFormat}
                            onChange={(e) => setPreferences({
                                ...preferences, dateFormat: e.target.value,
                            })} className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                        >
                            <option value="DD/MM/YYYY">DD/MM/YYYY (01/12/2026)</option>
                            <option value="MM/DD/YYYY">MM/DD/YYYY (12/01/2026)</option>
                            <option value="YYYY-MM-DD">YYYY-MM-DD (2026-12-01)</option>
                        </select>
                    </div>

                    {/* Locale */}
                    <div>
                        <label className="mb-2 mt-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                            Regional Settings
                        </label>

                        <select value={preferences.locale}
                            onChange={(e) => setPreferences({
                                ...preferences, locale: e.target.value,
                            })} className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                        >
                            <option value="en-IN">English (India)</option>
                            <option value="en-US">English (United States)</option>
                        </select>
                    </div>

                    <div className="flex justify-end border-t border-gray-200 pt-5 dark:border-gray-700">
                        <button type="submit" disabled={savingPreferences}
                            className="flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            {savingPreferences ? (
                                <>
                                    <Loader2 size={18} className="animate-spin" />
                                    Saving
                                </>
                            ) : (
                                <>
                                <Save size={18} />
                                Save Preferences
                                </>
                            )}
                        </button>
                    </div>
                </form>
            </div>

            {/* Security Settings */}
            <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-700 dark:bg-gray-800">

                <div className="mb-6 flex items-center gap-3">
                    <div className="rounded-lg bg-purple-100 p-2 text-purple-600 dark:bg-purple-950 dark:text-purple-400">
                        <KeyRound size={22} />
                    </div>

                    <div>
                        <h2 className="font-semibold text-gray-900 dark:text-white">
                            Security Settings
                        </h2>
                        <p className="text-sm text-gray-500 dark:text-gray-400">
                            Update your account password
                        </p>
                    </div>
                </div>

                <form onSubmit={handlePasswordChange} className="space-y-5">

                    {/* Current Password */}
                    <div>
                        <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                            Current Password
                        </label>

                        <div className="flex items-center gap-3 rounded-lg border border-gray-200 bg-white px-3 py-3 transition focus-within:border-purple-400 focus-within:ring-2 focus-within:ring-purple-500/10 dark:border-gray-600 dark:bg-gray-700 dark:focus-within:border-purple-500">
                            <input
                                type={showCurrentPassword ? "text" : "password"}
                                value={currentPassword}
                                onChange={(e) => setCurrentPassword(e.target.value)}
                                disabled={changingPassword}
                                placeholder="Enter current password" autoComplete="current-password"
                                className="w-full bg-transparent text-sm text-gray-900 outline-none placeholder:text-gray-400 disabled:cursor-not-allowed dark:text-gray-100"
                            />

                            <button
                                type="button"
                                onClick={() => setShowCurrentPassword(!showCurrentPassword)} aria-label={showCurrentPassword ? "Hide current password" : "Show current password"}
                                className="shrink-0 text-gray-400 transition hover:text-purple-600 dark:hover:text-purple-400"
                            >
                                {showCurrentPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                            </button>
                        </div>
                    </div>

                    {/* New Password */}
                    <div>
                        <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                            New Password
                        </label>

                        <div className="flex items-center gap-3 rounded-lg border border-gray-200 bg-white px-3 py-3 transition focus-within:border-purple-400 focus-within:ring-2 focus-within:ring-purple-500/10 dark:border-gray-600 dark:bg-gray-700 dark:focus-within:border-purple-500">
                            <input
                                type={showNewPassword ? "text" : "password"}
                                value={newPassword}
                                onChange={(e) => setNewPassword(e.target.value)}
                                disabled={changingPassword}
                                placeholder="Enter new password" autoComplete="new-password"
                                className="w-full bg-transparent text-sm text-gray-900 outline-none placeholder:text-gray-400 disabled:cursor-not-allowed dark:text-gray-100"
                            />

                            <button
                                type="button"
                                onClick={() => setShowNewPassword(!showNewPassword)} aria-label={showNewPassword ? "Hide new password" : "Show new password"}
                                className="shrink-0 text-gray-400 transition hover:text-purple-600 dark:hover:text-purple-400"
                            >
                                {showNewPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                            </button>
                        </div>

                        <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                            Use a password between 8 and 72 characters.
                        </p>
                    </div>

                    {/* Confirm Password */}
                    <div>
                        <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                            Confirm New Password
                        </label>

                        <div className={`flex items-center gap-3 rounded-lg border border-gray-200 px-3 py-3 transition focus-within:ring-2 focus-within:ring-purple-500/10 dark:bg-gray-700 ${
                            confirmPassword && newPassword === confirmPassword
                                ? "border-green-400 dark:border-green-500"
                                : confirmPassword
                                    ? "border-red-400 dark:border-red-500"
                                    : "border-gray-200 focus-within:border-purple-400 dark:border-gray-600 dark:focus-within:border-purple-500"
                        }`}>
                            <input
                                type={showConfirmPassword ? "text" : "password"}
                                value={confirmPassword}
                                onChange={(e) => setConfirmPassword(e.target.value)}
                                disabled={changingPassword}
                                placeholder="Confirm new password" autoComplete="new-password"
                                className="w-full bg-transparent text-sm text-gray-900 outline-none placeholder:text-gray-400 disabled:cursor-not-allowed dark:text-gray-100"
                            />

                            <button
                                type="button"
                                onClick={() => setShowConfirmPassword(!showConfirmPassword)} aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"}
                                className="shrink-0 text-gray-400 transition hover:text-purple-600 dark:hover:text-purple-400"
                            >
                                {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                            </button>
                        </div>

                        {confirmPassword && (
                            <p className={`mt-2 text-xs ${
                                newPassword === confirmPassword
                                    ? "text-green-600 dark:text-green-400"
                                    : "text-red-600 dark:text-red-400"
                            }`}>
                                {newPassword === confirmPassword
                                    ? "Passwords match."
                                    : "Passwords do not match."
                                }
                            </p>
                        )}
                    </div>

                    {/* Submit Button */}
                    <div className="flex justify-end border-t border-gray-500 pt-5 dark:border-gray-700">
                        <button
                            type="submit"
                            disabled={
                                changingPassword ||
                                !currentPassword ||
                                newPassword.length < 8 ||
                                newPassword.length > 72 ||
                                newPassword !== confirmPassword ||
                                currentPassword === newPassword
                            }
                            className="flex w-full items-center gap-2 rounded-lg bg-purple-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-purple-700 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                        >
                            {changingPassword ? (
                                <>
                                    <Loader2 size={16} className="animate-spin" />
                                    Updating Password...
                                </>
                            ) : (
                                <>
                                    <KeyRound size={16} />
                                    Change Password
                                </>
                            )}
                        </button>
                    </div>

                </form>
            </div>

        </div>
    );
}

export default Settings;