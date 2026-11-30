import { Sun, Moon } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

const ThemeToggle = ({ compact = false, className = '' }) => {
    const { theme, toggleTheme } = useTheme();
    const isDark = theme === 'dark';

    return (
        <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? 'Switch to Soft Daylight mode' : 'Switch to Calm Dark mode'}
            title={isDark ? 'Switch to Soft Daylight mode' : 'Switch to Calm Dark mode'}
            className={`inline-flex items-center justify-center gap-2 rounded-xl border transition-all cursor-pointer ${
                compact ? 'p-2' : 'px-3 py-2 text-xs font-semibold'
            } ${className}`}
            style={{
                backgroundColor: 'var(--el-surface)',
                borderColor: 'var(--el-border)',
                color: 'var(--el-text)',
            }}
        >
            {isDark ? (
                <>
                    <Sun className="w-4 h-4 text-amber-400 shrink-0" />
                    {!compact && <span>Soft Daylight</span>}
                </>
            ) : (
                <>
                    <Moon className="w-4 h-4 text-slate-600 shrink-0" />
                    {!compact && <span>Calm Dark</span>}
                </>
            )}
        </button>
    );
};

export default ThemeToggle;
