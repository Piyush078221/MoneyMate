import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import api from "../services/api";
import { CalendarDays, Loader2, Mail, Save, UserRound, X } from "lucide-react";

function Settings() {
    const {updateUser} = useAuth();

    const [profile, setProfile] = useState(null);
    const [name, setName] = useState("");
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [editing, setEditing] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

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

    return (
        <div className="space-y-6">

            <div>
                <h1 className="text-2xl font-bold text-gray-900">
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

                        <div className="flex items-center gap-3 rounded-lg border border-gray-200 px-3 py-3 dark:border-gray-600">
                            <UserRound size={18} className="text-gray-400" />

                            <input type="text" value={name}
                                onChange={(e) => setName(e.target.value)}
                                disabled={!editing || saving} maxLength={50}
                                className="w-full bg-transparent text-sm text-gray-900 outline-none placeholder:text-gray-400 disabled:cursor-not-allowed disabled:text-gray-600 dark:text-gray-100 dark:disabled:text-gray-300"
                            />
                        </div>
                    </div>

                    <div>
                        <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                            Email Address
                        </label>

                        <div className="flex items-center gap-3 rounded-lg border border-gray-200 bg-gray-50 px-3 py-3 dark:border-gray-600 dark:bg-gray-700">
                            <Mail size={18} className="text-gray-400" />

                            <input type="email" value={profile.email}
                                disabled
                                className="w-full cursor-not-allowed bg-transparent text-sm text-gray-700 outline-none disabled:text-gray-700 dark:text-gray-200 dark:disabled:text-gray-200"
                            />
                        </div>

                        <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                            Email address cannot currently be changed.
                        </p>
                    </div>

                    <div>
                        <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                            Account Created
                        </label>

                        <div className="flex items-center gap-3 rounded-lg border border-gray-200 bg-gray-50 px-3 py-3 dark:border-gray-600 dark:bg-gray-700">
                            <CalendarDays size={18} className="text-gray-400" />

                            <span className="text-sm text-gray-600 dark:text-gray-300">
                                {new Date(profile.createdAt).toLocaleDateString(
                                    "en-IN",
                                    {
                                        day: "numeric",
                                        month: "long",
                                        year: "numeric"
                                    }
                                )}
                            </span>
                        </div>
                    </div>

                    {editing && (
                        <div className="flex justify-end gap-3 pt-2">

                            <button type="button" onClick={handleCancel}
                                disabled={saving} className="flex items-center gap-2 rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium hover:bg-gray-50 disabled:opacity-50 dark:border-gray-600 dark:hover:bg-gray-700"
                            >
                                <X size={16} />
                                Cancel
                            </button>

                            <button type="submit" 
                                disabled={saving || !name.trim()}
                                className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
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

        </div>
    );
}

export default Settings;