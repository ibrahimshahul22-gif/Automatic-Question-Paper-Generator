import { useState, useEffect } from 'react';
import { Download, Edit3, Trash2, ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL;

// Format Part B questions: split A) ... OR B) ... into separate lines
const formatQuestionText = (text) => {
    if (!text) return '';
    // First convert any literal \n sequences
    let formatted = text.replace(/\\n/g, '\n');
    // Split "A) ... OR B) ..." pattern into separate lines
    // Match " OR B)" or " OR\nB)" or "\nOR\nB)" patterns
    formatted = formatted.replace(/\s*\bOR\b\s*(B\))/gi, '\n\nOR\n\n$1');
    return formatted;
};

// Remove bloom level tags (L1-L6) and marks indicators from question text
const cleanPartAText = (text) => {
    if (!text) return '';
    let cleaned = text;
    // Remove patterns like "(L2)", "[L3]", "L1 -", "L2:", "(5 marks)", "(5 Marks)", "[5 marks]"
    cleaned = cleaned.replace(/\s*[\(\[]\s*L[1-6]\s*[\)\]]/gi, '');
    cleaned = cleaned.replace(/^\s*L[1-6]\s*[-:.]\s*/i, '');
    cleaned = cleaned.replace(/\s*[\(\[]\s*\d+\s*marks?\s*[\)\]]/gi, '');
    return cleaned.trim();
};

export default function Preview() {
    const navigate = useNavigate();
    const [questions, setQuestions] = useState(null);
    const [subject, setSubject] = useState("Unknown");
    const [difficulty, setDifficulty] = useState("Unknown");
    const [fifteenCount, setFifteenCount] = useState(0);

    useEffect(() => {
        const data = localStorage.getItem('generatedQuestions');
        const sub = localStorage.getItem('generatedSubject');
        const diff = localStorage.getItem('generatedDifficulty');
        if (data) {
            const parsed = JSON.parse(data);
            if (parsed.error) {
                alert("Generation Error: " + parsed.error);
                navigate('/generate');
                return;
            }
            setQuestions(parsed);
        }
        if (sub) {
            setSubject(sub);
        }
        if (diff) {
            setDifficulty(diff);
        }
        const fCount = localStorage.getItem('generatedFifteenCount');
        if (fCount) {
            setFifteenCount(parseInt(fCount));
        }
    }, [navigate]);

    const handleDownload = async () => {
        if (!questions) return;
        try {
            const response = await axios.post(`${apiBaseUrl}/api/export`, {
                subject: subject,
                difficulty: difficulty,
                PART_A: questions.PART_A || [],
                PART_B: questions.PART_B || [],
            }, {
                responseType: 'blob'
            });
            const url = window.URL.createObjectURL(new Blob([response.data], { type: 'application/pdf' }));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', `question_paper_${subject}.pdf`);
            document.body.appendChild(link);
            link.click();
            link.parentNode.removeChild(link);
            window.URL.revokeObjectURL(url);
        } catch (err) {
            alert("Failed to download PDF. Ensure backend is running.");
        }
    };

    const handleDeleteQuestion = (part, index) => {
        setQuestions(prev => {
            const updated = { ...prev };
            updated[part] = [...updated[part]];
            updated[part].splice(index, 1);
            return updated;
        });
    };

    if (!questions) {
        return (
            <div className="flex flex-col items-center justify-center h-96 text-gray-500">
                <p className="mb-4">No paper generated yet.</p>
                <button
                    onClick={() => navigate('/generate')}
                    className="bg-indigo-600 text-white px-6 py-2 rounded-lg hover:bg-indigo-700"
                >
                    Go to Generator
                </button>
            </div>
        );
    }

    return (
        <div className="max-w-5xl mx-auto space-y-6">

            {/* Header Actions */}
            <div className="flex justify-between items-center pb-4 border-b border-gray-200">
                <div className="flex items-center gap-4">
                    <button
                        onClick={() => navigate('/generate')}
                        className="p-2 hover:bg-gray-100 rounded-full transition-colors text-gray-600"
                    >
                        <ArrowLeft size={20} />
                    </button>
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900">Preview Paper</h1>
                        <p className="text-sm text-gray-500">Review and edit questions before finalizing.</p>
                    </div>
                </div>

                <button
                    onClick={handleDownload}
                    className="bg-indigo-600 text-white px-5 py-2.5 rounded-lg flex items-center gap-2 font-medium hover:bg-indigo-700 shadow-sm transition-colors"
                >
                    <Download size={18} /> Download PDF
                </button>
            </div>

            {/* Paper Layout */}
            <div className="bg-white p-12 rounded-xl shadow-lg border border-gray-100 min-h-screen">

                <div className="text-center mb-10 border-b-2 border-gray-800 pb-6">
                    <h2 className="text-2xl font-bold uppercase tracking-wide">University Examination</h2>
                    <div className="flex justify-between mt-6 text-sm font-semibold max-w-3xl mx-auto">
                        <span>Subject: {subject}</span>
                        <span>Difficulty: {difficulty}</span>
                        <span>Time: 3 Hours</span>
                        <span>Max Marks: {25 + (questions.PART_B?.length || 0) * 15}</span>
                    </div>
                </div>

                <div className="space-y-12 pl-4">
                    {/* PART A */}
                    {questions.PART_A && questions.PART_A.length > 0 && (
                        <div className="space-y-6">
                            <h3 className="text-xl font-bold text-center underline underline-offset-4 mb-2">
                                PART A (5 × 5 = 25 Marks)
                            </h3>
                            <p className="text-center text-sm italic text-gray-600 mb-8">Answer any 5 questions</p>
                            {questions.PART_A.map((q, idx) => (
                                <div key={idx} className="flex gap-4 group">
                                    <div className="font-medium min-w-[30px]">{idx + 1}.</div>
                                    <div className="flex-1">
                                        <div className="text-gray-800 break-words leading-relaxed whitespace-pre-wrap">{cleanPartAText(q.text || q)}</div>
                                    </div>
                                    <div className="opacity-0 group-hover:opacity-100 transition-opacity flex gap-2 w-16">
                                        <button onClick={() => handleDeleteQuestion('PART_A', idx)} className="text-gray-400 hover:text-red-500"><Trash2 size={16} /></button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}

                    {/* PART B */}
                    {questions.PART_B && questions.PART_B.length > 0 && (
                        <div className="space-y-6 pt-6">
                            <h3 className="text-xl font-bold text-center underline underline-offset-4 mb-8">
                                PART B ({questions.PART_B.length} × 15 = {questions.PART_B.length * 15} Marks)
                            </h3>
                            {questions.PART_B.map((q, idx) => (
                                <div key={idx} className="flex gap-4 group">
                                    <div className="font-medium min-w-[30px]">{idx + (questions.PART_A?.length || 0) + 1}.</div>
                                    <div className="flex-1">
                                        <div className="text-gray-800 break-words leading-relaxed whitespace-pre-wrap">{formatQuestionText(q.text || q)}</div>
                                    </div>
                                    <div className="opacity-0 group-hover:opacity-100 transition-opacity flex gap-2 w-16 bg-white pl-2">
                                        <button onClick={() => handleDeleteQuestion('PART_B', idx)} className="text-gray-400 hover:text-red-500"><Trash2 size={16} /></button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>


            </div>
        </div>
    );
}
