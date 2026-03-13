import { FileText, Users, Activity, ExternalLink, BookOpen, UploadCloud } from "lucide-react";
import { Link } from "react-router-dom";
import { useState, useEffect } from "react";
import axios from "axios";

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL;

export default function Dashboard() {
    const [stats, setStats] = useState({
        totalSubjects: 0,
        generatedPapers: 0,
        studyMaterials: 0,
        activeModules: 0,
    });
    const [recentLogs, setRecentLogs] = useState([]);

    useEffect(() => {
        // Fetch subjects count
        axios.get(`${apiBaseUrl}/api/subjects`).then(res => {
            setStats(prev => ({ ...prev, totalSubjects: res.data?.length || 0 }));
        }).catch(() => { });

        // Fetch analytics
        axios.get(`${apiBaseUrl}/api/analytics`).then(res => {
            const logs = res.data?.logs || [];
            setRecentLogs(logs.slice(0, 5));
            setStats(prev => ({ ...prev, generatedPapers: logs.length }));
        }).catch(() => { });

        // Fetch modules count
        axios.get(`${apiBaseUrl}/api/modules`).then(res => {
            setStats(prev => ({ ...prev, activeModules: res.data?.length || 0 }));
        }).catch(() => { });
    }, []);

    const statCards = [
        { name: "Total Subjects", value: stats.totalSubjects, icon: BookOpen, color: "text-blue-600", bg: "bg-blue-100" },
        { name: "Generated Papers", value: stats.generatedPapers, icon: FileText, color: "text-green-600", bg: "bg-green-100" },
        { name: "Active Modules", value: stats.activeModules, icon: Activity, color: "text-orange-600", bg: "bg-orange-100" },
    ];

    return (
        <div className="space-y-6">
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {statCards.map((stat) => {
                    const Icon = stat.icon;
                    return (
                        <div key={stat.name} className="bg-white overflow-hidden rounded-xl shadow-sm border border-gray-100 p-6 flex flex-col justify-center transition-all hover:shadow-md">
                            <div className="flex items-center gap-4">
                                <div className={`p-3 rounded-lg ${stat.bg} ${stat.color}`}>
                                    <Icon className="h-6 w-6" />
                                </div>
                                <div>
                                    <p className="text-sm font-medium text-gray-500 truncate">{stat.name}</p>
                                    <p className="mt-1 text-3xl font-semibold text-gray-900">{stat.value}</p>
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-8">
                <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="text-lg font-semibold text-gray-900">Recent Generations</h3>
                        <Link to="/generate" className="text-sm text-indigo-600 hover:text-indigo-800 flex items-center gap-1">Generate New <ExternalLink size={14} /></Link>
                    </div>
                    <div className="space-y-4">
                        {recentLogs.length === 0 && (
                            <p className="text-gray-400 text-sm text-center py-8">No papers generated yet.</p>
                        )}
                        {recentLogs.map((log, i) => (
                            <div key={log.id || i} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                                <div className="flex items-center gap-3">
                                    <FileText className="text-gray-400" size={20} />
                                    <div>
                                        <h4 className="text-sm font-medium text-gray-900">Paper #{i + 1}</h4>
                                        <p className="text-xs text-gray-500">{log.five_mark_count + log.ten_mark_count} questions</p>
                                    </div>
                                </div>
                                <span className="text-xs font-medium px-2.5 py-1 bg-green-100 text-green-800 rounded-full">Success</span>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}
