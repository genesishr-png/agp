import React, { useState, useMemo } from 'react';
import { ArrowLeft, BookOpen, Search, Scale, ShieldAlert, Briefcase, FileText, Landmark, Users } from 'lucide-react';
import { GLOSSARIO_DATA, GlossaryItem } from '../lib/glossary';

interface GlossaryViewProps {
    onBack: () => void;
}

export default function GlossaryView({ onBack }: GlossaryViewProps) {
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedArea, setSelectedArea] = useState('Todos');

    const areas = ['Todos', 'Administrativo', 'Cível', 'Trabalhista', 'Criminal', 'Previdenciário', 'Tributário'];

    // Map area to appropriate icon and color
    const getAreaStyle = (area: string) => {
        switch (area) {
            case 'Administrativo':
                return {
                    icon: <Landmark className="w-4 h-4 text-emerald-400" />,
                    bg: 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
                };
            case 'Cível':
                return {
                    icon: <Scale className="w-4 h-4 text-blue-400" />,
                    bg: 'bg-blue-500/10 border-blue-500/20 text-blue-400'
                };
            case 'Trabalhista':
                return {
                    icon: <Briefcase className="w-4 h-4 text-amber-400" />,
                    bg: 'bg-amber-500/10 border-amber-500/20 text-amber-400'
                };
            case 'Criminal':
                return {
                    icon: <ShieldAlert className="w-4 h-4 text-rose-400" />,
                    bg: 'bg-rose-500/10 border-rose-500/20 text-rose-400'
                };
            case 'Previdenciário':
                return {
                    icon: <Users className="w-4 h-4 text-indigo-400" />,
                    bg: 'bg-indigo-500/10 border-indigo-500/20 text-indigo-400'
                };
            case 'Tributário':
                return {
                    icon: <FileText className="w-4 h-4 text-teal-400" />,
                    bg: 'bg-teal-500/10 border-teal-500/20 text-teal-400'
                };
            default:
                return {
                    icon: <Scale className="w-4 h-4 text-slate-400" />,
                    bg: 'bg-slate-500/10 border-slate-500/20 text-slate-400'
                };
        }
    };

    const filteredGlossary = useMemo(() => {
        return GLOSSARIO_DATA.filter((item) => {
            const matchesSearch =
                item.termo.toLowerCase().includes(searchTerm.toLowerCase()) ||
                item.sigla.toLowerCase().includes(searchTerm.toLowerCase()) ||
                item.desc.toLowerCase().includes(searchTerm.toLowerCase());
            const matchesArea = selectedArea === 'Todos' || item.area === selectedArea;
            return matchesSearch && matchesArea;
        });
    }, [searchTerm, selectedArea]);

    return (
        <div className="min-h-screen bg-[#050511] text-white p-8 relative overflow-hidden font-sans">
            {/* Background effects */}
            <div className="absolute top-0 right-0 w-full h-full overflow-hidden pointer-events-none">
                <div className="absolute top-[-10%] right-[-10%] w-[600px] h-[600px] bg-blue-600/10 rounded-full blur-[120px]"></div>
                <div className="absolute bottom-[-10%] left-[-10%] w-[500px] h-[500px] bg-purple-600/5 rounded-full blur-[150px]"></div>
            </div>

            <div className="max-w-6xl mx-auto relative z-10">
                <button onClick={onBack} className="flex items-center text-slate-400 hover:text-white mb-6 transition-colors">
                    <ArrowLeft className="w-4 h-4 mr-2" /> Voltar ao Início
                </button>

                {/* Header */}
                <header className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-10 pb-6 border-b border-slate-800/60">
                    <div className="flex items-center gap-4">
                        <div className="p-3 bg-blue-500/10 rounded-2xl text-blue-400">
                            <BookOpen className="w-8 h-8" />
                        </div>
                        <div>
                            <h1 className="text-3xl font-extrabold tracking-tight">GLOSSÁRIO UNIFICADO</h1>
                            <p className="text-xs text-slate-400 mt-1 uppercase tracking-wider">Mapeamento de Matérias &amp; Siglas do Escritório</p>
                        </div>
                    </div>
                    
                    {/* Stats Counter */}
                    <div className="bg-slate-900/60 border border-slate-800 rounded-xl px-5 py-3 text-center md:self-stretch flex flex-col justify-center min-w-[150px]">
                        <span className="text-2xl font-extrabold text-blue-500">{GLOSSARIO_DATA.length} Siglas</span>
                        <span className="text-[10px] text-slate-500 uppercase tracking-widest font-semibold mt-1">Homologadas</span>
                    </div>
                </header>

                {/* Filters & Search */}
                <section className="bg-slate-900/40 backdrop-blur-xl border border-slate-800/80 p-6 rounded-2xl mb-8 space-y-6">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                        {/* Filter Tabs */}
                        <div className="flex flex-wrap gap-1.5 bg-slate-950 p-1 rounded-xl border border-slate-800/80">
                            {areas.map((area) => (
                                <button
                                    key={area}
                                    onClick={() => setSelectedArea(area)}
                                    className={`px-4 py-2 rounded-lg text-xs font-semibold tracking-wide transition-all ${
                                        selectedArea === area
                                            ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/15'
                                            : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/40'
                                    }`}
                                >
                                    {area}
                                </button>
                            ))}
                        </div>

                        {/* Search Input */}
                        <div className="relative flex-1 max-w-md">
                            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                            <input
                                type="text"
                                placeholder="Pesquisar por termo, sigla ou descrição..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-11 pr-4 py-2.5 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all"
                            />
                        </div>
                    </div>
                </section>

                {/* Grid */}
                <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredGlossary.length > 0 ? (
                        filteredGlossary.map((item) => {
                            const style = getAreaStyle(item.area);
                            return (
                                <div
                                    key={item.id}
                                    className="bg-slate-900/20 backdrop-blur-md border border-slate-800/80 hover:border-blue-500/40 rounded-2xl p-6 transition-all duration-300 hover:transform hover:-translate-y-1 shadow-[0_4px_20px_rgba(0,0,0,0.2)] flex flex-col justify-between group"
                                >
                                    <div className="space-y-4">
                                        <div className="flex items-center justify-between gap-3 border-b border-slate-800/50 pb-3">
                                            <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[10px] font-bold uppercase tracking-wider ${style.bg}`}>
                                                {style.icon}
                                                {item.area}
                                            </div>
                                            <code className="text-xs font-mono font-bold text-amber-400 bg-slate-950 px-2.5 py-1 rounded-lg border border-slate-800">
                                                {item.sigla}
                                            </code>
                                        </div>
                                        <div>
                                            <h3 className="font-bold text-sm text-white group-hover:text-blue-400 transition-colors">
                                                {item.termo}
                                            </h3>
                                            <p className="text-xs text-slate-400 mt-2 leading-relaxed">
                                                {item.desc}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            );
                        })
                    ) : (
                        <div className="col-span-full py-16 text-center bg-slate-900/20 border border-slate-800/60 rounded-2xl">
                            <span className="text-4xl">🔍</span>
                            <p className="text-slate-400 text-sm mt-3 font-medium">Nenhuma sigla encontrada para os critérios inseridos.</p>
                            <button
                                onClick={() => { setSearchTerm(''); setSelectedArea('Todos'); }}
                                className="mt-4 text-xs font-bold text-blue-500 hover:text-blue-400 hover:underline uppercase tracking-wider"
                            >
                                Limpar Filtros
                            </button>
                        </div>
                    )}
                </section>

                {/* Footer Info */}
                <footer className="mt-16 border-t border-slate-800/60 py-6 text-center text-xs text-slate-600 uppercase tracking-widest">
                    LexArchon Integrated Core &bull; Legal Suite Enterprise
                </footer>
            </div>
        </div>
    );
}
