import { useEffect, useState } from "react";

function useAppTheme() {
    const [theme, setTheme] = useState(() => {
        const savedTheme = localStorage.getItem("moneymate-theme");

        return ["light", "dark", "system"].includes(savedTheme)
            ? savedTheme
            : "system";
    });

    useEffect(() => {
        const root = document.documentElement;
        const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");

        const applyTheme = () => {
            const isDark =
                theme === "dark" ||
                (theme === "system" && mediaQuery.matches);

            root.classList.toggle("dark", isDark);
            root.style.colorScheme = isDark ? "dark" : "light";
        };

        localStorage.setItem("moneymate-theme", theme);
        applyTheme();

        if (theme === "system") {
            mediaQuery.addEventListener("change", applyTheme);

            return () => {
                mediaQuery.removeEventListener("change", applyTheme);
            };
        }
    }, [theme]);

    return { theme, setTheme };
}

export default useAppTheme;