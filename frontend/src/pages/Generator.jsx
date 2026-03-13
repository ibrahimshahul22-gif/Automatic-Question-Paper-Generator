import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Wand2, Loader2, Sparkles } from 'lucide-react';
import axios from 'axios';

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL;

export default function Generator() {
    const navigate = useNavigate();
    const [subjects, setSubjects] = useState([]);
    const [modulesList, setModulesList] = useState([]);
    const [formData, setFormData] = useState({
        subject: '',
        modules: [],
        five_mark_questions: 8,
        fifteen_mark_questions: 5,
        difficulty: 'L1',
    });
    const [isGenerating, setIsGenerating] = useState(false);

    useEffect(() => {
        axios.get(`${apiBaseUrl}/api/subjects`).then(res => {
            setSubjects(res.data || []);
        }).catch(() => { });
    }, []);

    useEffect(() => {
        if (formData.subject) {
            const sub = subjects.find(s => s.name === formData.subject);
            if (sub) {
                axios.get(`${apiBaseUrl}/api/modules?subject_id=${sub.id}`).then(res => {
                    setModulesList(res.data || []);
                }).catch(() => { });
            }
        } else {
            setModulesList([]);
        }
        setFormData(prev => ({ ...prev, modules: [] }));
    }, [formData.subject, subjects]);


    const handleModuleToggle = (modName) => {
        setFormData(prev => ({
            ...prev,
            modules: prev.modules.includes(modName)
                ? prev.modules.filter(m => m !== modName)
                : [...prev.modules, modName]
        }));
    };

    const handleGenerate = async (e) => {
        e.preventDefault();
        setIsGenerating(true);

        try {
            const response = await axios.post(`${apiBaseUrl}/api/generate`, formData);
            localStorage.setItem('generatedQuestions', JSON.stringify(response.data.questions));
            localStorage.setItem('generatedSubject', formData.subject);
            localStorage.setItem('generatedDifficulty', response.data.difficulty);
            localStorage.setItem('generatedFifteenCount', formData.fifteen_mark_questions);
            navigate('/preview');
        } catch (err) {
            alert("Failed to generate questions. Ensure backend is running and Groq API key is valid.");
        } finally {
            setIsGenerating(false);
        }
    };

    return (
        <div className="max-w-4xl mx-auto">
            <div className="flex items-center gap-3 mb-8">
                <div className="p-3 bg-indigo-100 text-indigo-700 rounded-xl">
                    <Sparkles className="h-6 w-6" />
                </div>
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">AI Question Generator</h1>
                    <p className="text-sm text-gray-500">Configure parameters to generate a unique question paper.</p>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                <div className="md:col-span-2 space-y-6">
                    <form onSubmit={handleGenerate} className="bg-white p-6 sm:p-8 rounded-xl shadow-sm border border-gray-100 space-y-8">

                        {/* Subject Selection */}
                        <div>
                            <label className="block text-sm font-semibold text-gray-800 mb-2">Target Subject</label>
                            <select
                                required
                                value={formData.subject}
                                onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                            >
                                <option value="">Select a subject...</option>
                                {subjects.map(s => (
                                    <option key={s.id} value={s.name}>{s.name}</option>
                                ))}
                            </select>
                        </div>

                        {/* Modules Selection */}
                        <div>
                            <label className="block text-sm font-semibold text-gray-800 mb-3">Include Modules</label>
                            {modulesList.length === 0 && formData.subject && (
                                <p className="text-sm text-gray-400">No modules found for this subject. Add modules in the Subjects page first.</p>
                            )}
                            <div className="grid grid-cols-2 gap-3">
                                {modulesList.map(mod => (
                                    <label key={mod.id} className={`flex items-center p-3 border rounded-lg cursor-pointer transition-colors ${formData.modules.includes(mod.name) ? 'border-indigo-600 bg-indigo-50 text-indigo-800' : 'border-gray-200 hover:bg-gray-50 text-gray-600'}`}>
                                        <input
                                            type="checkbox"
                                            className="hidden"
                                            checked={formData.modules.includes(mod.name)}
                                            onChange={() => handleModuleToggle(mod.name)}
                                        />
                                        <span className="text-sm font-medium">{mod.name}</span>
                                    </label>
                                ))}
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-6">
                            <div>
                                <label className="block text-sm font-semibold text-gray-800 mb-2">5-Mark Questions Count</label>
                                <input
                                    type="number" min="1" max="20" required
                                    value={formData.five_mark_questions}
                                    onChange={(e) => setFormData({ ...formData, five_mark_questions: e.target.value === '' ? '' : parseInt(e.target.value) })}
                                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-semibold text-gray-800 mb-2">15-Mark Questions Count</label>
                                <input
                                    type="number" min="1" max="10" required
                                    value={formData.fifteen_mark_questions}
                                    onChange={(e) => setFormData({ ...formData, fifteen_mark_questions: e.target.value === '' ? '' : parseInt(e.target.value) })}
                                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                                />
                            </div>

                            <div className="p-4 bg-gray-50 rounded-lg border border-gray-200 flex justify-between items-center">
                                <span className="text-gray-700 font-medium">Total Paper Marks:</span>
                                <span className="text-xl font-bold text-indigo-700">
                                    {(formData.five_mark_questions || 0) * 5 + (formData.fifteen_mark_questions || 0) * 15}
                                </span>
                            </div>
                        </div>

                        {/* Difficulty */}
                        <div>
                            <label className="block text-sm font-semibold text-gray-800 mb-3">Difficulty Level</label>
                            <div className="flex flex-wrap gap-4">
                                {['L1', 'L2', 'L3', 'L4', 'L5', 'L6'].map(level => (
                                    <label key={level} className="flex items-center cursor-pointer">
                                        <input
                                            type="radio"
                                            name="difficulty"
                                            value={level}
                                            checked={formData.difficulty === level}
                                            onChange={(e) => setFormData({ ...formData, difficulty: e.target.value })}
                                            className="w-4 h-4 text-indigo-600 border-gray-300 focus:ring-indigo-500"
                                        />
                                        <span className="ml-2 text-sm text-gray-700 uppercase">{level}</span>
                                    </label>
                                ))}
                            </div>
                        </div>

                        <div className="pt-4 border-t border-gray-100 flex justify-end">
                            <button
                                type="submit"
                                disabled={isGenerating || formData.modules.length === 0 || !formData.subject}
                                className="relative group overflow-hidden bg-secondary-500 text-white px-8 py-3 rounded-lg flex items-center gap-2 font-medium hover:bg-secondary-600 focus:ring-4 focus:ring-secondary-50 disabled:opacity-50 transition-all shadow-md"
                            >
                                {isGenerating ? (
                                    <>
                                        <Loader2 size={20} className="animate-spin" />
                                        Synthesizing Paper...
                                    </>
                                ) : (
                                    <>
                                        <Wand2 size={20} className="relative z-10" />
                                        <span className="relative z-10">Generate Paper</span>
                                    </>
                                )}
                            </button>
                        </div>

                    </form>
                </div>

                {/* Info Sidebar */}
                <div className="space-y-6">
                    <div className="bg-indigo-50 rounded-xl p-6 border border-indigo-100">
                        <h4 className="text-indigo-900 font-semibold mb-2 flex items-center gap-2"><Sparkles size={18} /> AI Guidelines</h4>
                        <p className="text-sm text-indigo-800 leading-relaxed mb-4">
                            The AI checks against the Supabase database to avoid duplicate questions from recent exams. It generates questions strictly from the chosen modules.
                        </p>
                        <ul className="text-xs text-indigo-700 space-y-2 list-disc pl-4">
                            <li>Ensure syllabus is thoroughly extracted first.</li>
                            <li>L1-L2 covers basic recall and understanding.</li>
                            <li>L3-L4 covers application and analysis.</li>
                            <li>L5-L6 involves synthesis and evaluation.</li>
                        </ul>
                    </div>
                </div>
            </div>
        </div>
    );
}
