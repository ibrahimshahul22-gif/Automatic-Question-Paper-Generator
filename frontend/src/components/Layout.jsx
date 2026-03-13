import { Outlet, Link, useLocation } from 'react-router-dom';
import {
    LayoutDashboard,
    BookOpen,
    UploadCloud,
    Wand2,
    FileText
} from 'lucide-react';

export default function Layout() {
    const location = useLocation();

    const menuItems = [
        { name: 'Dashboard', icon: LayoutDashboard, path: '/dashboard' },
        { name: 'Subjects', icon: BookOpen, path: '/subjects' },
        { name: 'Upload Materials', icon: UploadCloud, path: '/upload' },
        { name: 'Generate Paper', icon: Wand2, path: '/generate' },
    ];

    return (
        <div className="flex h-screen bg-gray-100">
            {/* Sidebar */}
            <div className="w-64 bg-indigo-900 text-white flex flex-col">
                <div className="p-6">
                    <h1 className="text-xl font-bold flex items-center gap-2">
                        <FileText className="h-6 w-6" />
                        AI Paper Gen
                    </h1>
                </div>

                <nav className="flex-1 px-4 space-y-2 mt-4">
                    {menuItems.map((item) => {
                        const Icon = item.icon;
                        const isActive = location.pathname === item.path;

                        return (
                            <Link
                                key={item.path}
                                to={item.path}
                                className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${isActive
                                    ? 'bg-accent-500 text-white font-medium shadow-md'
                                    : 'text-indigo-200 hover:bg-indigo-800/50 hover:text-white'
                                    }`}
                            >
                                <Icon className="h-5 w-5" />
                                {item.name}
                            </Link>
                        )
                    })}
                </nav>
            </div>

            {/* Main Content */}
            <div className="flex-1 overflow-auto">
                <header className="bg-white shadow-sm h-16 flex items-center px-8">
                    <h2 className="text-xl font-semibold text-gray-800">
                        {menuItems.find(m => m.path === location.pathname)?.name || 'Dashboard'}
                    </h2>
                </header>
                <main className="p-8">
                    <Outlet />
                </main>
            </div>
        </div>
    );
}
