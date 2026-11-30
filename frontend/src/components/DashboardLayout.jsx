import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { logoutUser, reuploadVerificationDocument } from '../services/api';
import {
    LayoutDashboard,
    LogOut,
    User,
    Bell,
    Settings,
    Menu,
    Briefcase,
    Calendar,
    IndianRupee,
    Search,
    Users,
    Building2,
    UploadCloud,
    AlertTriangle,
    Clock
} from 'lucide-react';
import ThemeToggle from './ThemeToggle';

const DashboardLayout = ({ children, user: userProp, title = "Dashboard" }) => {
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const [reuploading, setReuploading] = useState(false);
    const [reuploadMsg, setReuploadMsg] = useState('');
    const [localStatus, setLocalStatus] = useState(null);
    const navigate = useNavigate();

    // Fallback if user prop is not provided
    const baseUser = userProp || (() => {
        try {
            return JSON.parse(localStorage.getItem('user') || 'null');
        } catch {
            return null;
        }
    })();

    const user = baseUser ? { ...baseUser, ...(localStatus ? { verificationStatus: localStatus } : {}) } : null;

    const handleReupload = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        if (file.type !== 'application/pdf') {
            setReuploadMsg('Please select a PDF file.');
            return;
        }
        try {
            setReuploading(true);
            setReuploadMsg('');
            const fd = new FormData();
            fd.append('verificationDocument', file);
            await reuploadVerificationDocument(fd);
            setLocalStatus('pending');
            try {
                const stored = JSON.parse(localStorage.getItem('user') || 'null');
                if (stored) {
                    stored.verificationStatus = 'pending';
                    stored.rejectionReason = '';
                    localStorage.setItem('user', JSON.stringify(stored));
                }
            } catch {}
            setReuploadMsg('Document uploaded! Your account is back under review.');
        } catch (err) {
            setReuploadMsg(err.message || 'Failed to upload document.');
        } finally {
            setReuploading(false);
        }
    };

    const handleLogout = () => {
        logoutUser();
        navigate('/');
    };

    return (
        <div className="min-h-screen bg-slate-50 font-sans flex">
            {/* Sidebar - Mobile: Overlay, Desktop: Static */}
            <aside className={`
                fixed inset-y-0 left-0 z-50 w-64 bg-slate-900 text-white transform transition-transform duration-300 ease-in-out
                ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
            `}>
                <div className="h-full flex flex-col">
                    {/* Brand */}
                    <div className="h-16 flex items-center px-6 border-b border-slate-800">
                        <span
                            className="text-xl font-bold font-heading tracking-tight cursor-pointer"
                            onClick={() => navigate('/')}
                        >
                            <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-indigo-400">Event</span>
                            <span className="text-white">Lift</span>
                        </span>
                    </div>

                    {/* Navigation */}
                    <div className="flex-1 py-6 px-4 space-y-2">
                        <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-4 px-2">Menu</div>

                        <button onClick={() => navigate(`/${user?.role === 'administrator' ? 'admin' : user?.role === 'club-admin' ? 'club' : user?.role === 'alumni-individual' ? 'alumni' : 'company'}/dashboard`)} className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg font-medium transition-all ${title === 'Dashboard' ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/20' : 'text-slate-400 hover:text-white hover:bg-slate-800'}`}>
                            <LayoutDashboard className="w-5 h-5" /> Dashboard
                        </button>

                        {user?.role === 'administrator' && (
                            <button onClick={() => navigate('/admin/transactions')} className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg font-medium transition-all ${title === 'Transactions' ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/20' : 'text-slate-400 hover:text-white hover:bg-slate-800'}`}>
                                <IndianRupee className="w-5 h-5" /> Platform Transfers
                            </button>
                        )}

                        {user?.role === 'company' && (
                            <button onClick={() => navigate('/company/events')} className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg font-medium transition-all ${title === 'Events' ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/20' : 'text-slate-400 hover:text-white hover:bg-slate-800'}`}>
                                <Calendar className="w-5 h-5" /> Events
                            </button>
                        )}

                        {user?.role === 'club-admin' && (
                            <button onClick={() => navigate('/club/gig-opportunities')} className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg font-medium transition-all ${title === 'Gig Opportunities' ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/20' : 'text-slate-400 hover:text-white hover:bg-slate-800'}`}>
                                <Briefcase className="w-5 h-5" /> Gig Works
                            </button>
                        )}

                        {(user?.role === 'company' || user?.role === 'alumni-individual') && (
                            <button onClick={() => navigate('/transactions')} className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg font-medium transition-all ${title === 'Transaction History' ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/20' : 'text-slate-400 hover:text-white hover:bg-slate-800'}`}>
                                <IndianRupee className="w-5 h-5" /> Transactions
                            </button>
                        )}

                        <button onClick={() => navigate('/search')} className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg font-medium transition-all ${title === 'Search Users' ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/20' : 'text-slate-400 hover:text-white hover:bg-slate-800'}`}>
                            <Search className="w-5 h-5" /> Search Users
                        </button>

                        <button onClick={() => navigate('/profile')} className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg font-medium transition-all ${title === 'Profile' ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/20' : 'text-slate-400 hover:text-white hover:bg-slate-800'}`}>
                            <User className="w-5 h-5" /> Profile
                        </button>

                        {user?.role === 'club-admin' ? (
                            <button onClick={() => navigate('/club/team')} className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg font-medium transition-all ${title === 'Our Team' ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/20' : 'text-slate-400 hover:text-white hover:bg-slate-800'}`}>
                                <Users className="w-5 h-5" /> Our Team
                            </button>
                        ) : (user?.role === 'alumni-individual' || user?.role === 'company') ? (
                            <button onClick={() => navigate('/clubs')} className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg font-medium transition-all ${title === 'Club Directory' || title === 'Club Profile' ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/20' : 'text-slate-400 hover:text-white hover:bg-slate-800'}`}>
                                <Building2 className="w-5 h-5" /> Browse Clubs
                            </button>
                        ) : (
                            <button className="w-full flex items-center gap-3 px-3 py-2.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-all">
                                <Bell className="w-5 h-5" /> Notifications
                            </button>
                        )}

                        <button onClick={() => navigate('/settings')} className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg font-medium transition-all ${title === 'Settings' ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/20' : 'text-slate-400 hover:text-white hover:bg-slate-800'}`}>
                            <Settings className="w-5 h-5" /> Settings
                        </button>
                    </div>

                    {/* User Profile Snippet Bottom */}
                    <div className="p-4 border-t border-slate-800 bg-slate-900/50">
                        {user && (
                            <div className="flex items-center gap-3 mb-4">
                                <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-blue-500 to-indigo-500 flex items-center justify-center text-white font-bold shadow-md">
                                    {user.name.charAt(0)}
                                </div>
                                <div className="overflow-hidden">
                                    <p className="text-sm font-semibold text-white truncate">{user.name}</p>
                                    <p className="text-xs text-slate-400 truncate">{user.email}</p>
                                </div>
                            </div>
                        )}
                        <div className="mb-3">
                            <ThemeToggle className="w-full justify-center" />
                        </div>
                        <button
                            onClick={handleLogout}
                            className="w-full flex items-center justify-center gap-2 px-4 py-2 text-sm text-red-400 hover:text-red-300 hover:bg-red-400/10 rounded-lg transition-all border border-transparent hover:border-red-400/20"
                        >
                            <LogOut className="w-4 h-4" /> Logout
                        </button>
                    </div>
                </div>
            </aside>

            {/* Overlay for mobile sidebar */}
            {isSidebarOpen && (
                <div
                    className="fixed inset-0 bg-black/50 z-40 lg:hidden backdrop-blur-sm"
                    onClick={() => setIsSidebarOpen(false)}
                ></div>
            )}

            {/* Main Content */}
            <main className="flex-1 lg:ml-64 min-h-screen flex flex-col">
                {/* Top Header Mobile */}
                <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-4 lg:hidden sticky top-0 z-30">
                    <button onClick={() => setIsSidebarOpen(true)} className="p-2 text-slate-600" aria-label="Open menu">
                        <Menu className="w-6 h-6" />
                    </button>
                    <span className="font-bold text-slate-900">{title}</span>
                    <ThemeToggle compact />
                </header>

                {/* Desktop Top Bar */}
                <header className="hidden lg:flex h-16 bg-white/80 backdrop-blur-md border-b border-slate-200 items-center justify-between px-10 sticky top-0 z-20">
                    <div className="flex items-center gap-3">
                        <h1 className="text-lg font-bold font-heading text-slate-900">{title}</h1>
                    </div>
                    <div className="flex items-center gap-3">
                        <ThemeToggle />
                    </div>
                </header>

                <div className="flex-1 p-6 lg:p-10 overflow-x-hidden">
                    {/* Visible Non-Blocking Verification Status Banner */}
                    {user && user.role !== 'administrator' && user.verificationStatus !== 'verified' && (
                        <div className={`mb-6 rounded-2xl p-4 border flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                            user.verificationStatus === 'rejected'
                                ? 'bg-red-50 border-red-200 text-red-900'
                                : 'bg-amber-50 border-amber-200 text-amber-900'
                        }`}>
                            <div className="flex items-start gap-3">
                                {user.verificationStatus === 'rejected' ? (
                                    <AlertTriangle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                                ) : (
                                    <Clock className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                                )}
                                <div>
                                    <p className="text-sm font-bold">
                                        {user.verificationStatus === 'rejected'
                                            ? 'Verification Declined'
                                            : 'Verification Pending Admin Review'}
                                    </p>
                                    <p className="text-xs opacity-90 mt-0.5">
                                        {user.verificationStatus === 'rejected'
                                            ? (user.rejectionReason || 'Your document was declined. Please re-upload a valid PDF to re-submit.')
                                            : 'You can browse the platform and prepare drafts now. Publishing events and payments unlock once verified.'}
                                    </p>
                                    {reuploadMsg && (
                                        <p className="text-xs font-bold mt-1">{reuploadMsg}</p>
                                    )}
                                </div>
                            </div>
                            <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-slate-200 text-slate-800 text-xs font-bold cursor-pointer hover:bg-slate-50 shrink-0 shadow-sm">
                                <UploadCloud className="w-4 h-4 text-blue-600" />
                                {reuploading ? 'Uploading...' : 'Re-upload PDF'}
                                <input type="file" accept="application/pdf" className="hidden" onChange={handleReupload} disabled={reuploading} />
                            </label>
                        </div>
                    )}
                    {children}
                </div>
            </main>
        </div>
    );
};

export default DashboardLayout;
