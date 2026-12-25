import React, { createContext, useState, useEffect, useContext, useMemo } from 'react';

const ThemeContext = createContext();

export const useTheme = () => useContext(ThemeContext);

export const ThemeProvider = ({ children }) => {
    const [theme, setTheme] = useState(() => {
        const savedTheme = localStorage.getItem('theme');
        const validThemes = ['light', 'dark', 'vintage', 'ocean', 'midnight', 'nord', 'sunset', 'espresso'];
        return (savedTheme && validThemes.includes(savedTheme)) ? savedTheme : 'light';
    });

    useEffect(() => {
        localStorage.setItem('theme', theme);
        document.documentElement.setAttribute('data-theme', theme);

        // Remove all theme classes and apply the current one
        const themeClasses = [
            'dark-mode', 'vintage-mode', 'ocean-mode',
            'midnight-mode', 'nord-mode', 'sunset-mode',
            'espresso-mode'
        ];
        document.body.classList.remove(...themeClasses);
        if (theme !== 'light') {
            document.body.classList.add(`${theme}-mode`);
        }
    }, [theme]);

    const value = useMemo(() => ({ theme, setTheme }), [theme]);

    return (
        <ThemeContext.Provider value={value}>
            {children}
        </ThemeContext.Provider>
    );
};
