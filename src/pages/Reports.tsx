import { BarChart3, TrendingUp, FileText, Download } from 'lucide-react';

export default function Reports() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-4xl font-bold bg-gradient-to-r from-teal-600 to-cyan-600 bg-clip-text text-transparent drop-shadow-sm mb-2">Rapports</h1>
        <p className="text-slate-600 text-lg">Analysez vos performances</p>
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        <div className="backdrop-blur-xl bg-gradient-to-br from-blue-500/10 via-cyan-500/10 to-teal-500/10 border border-blue-400/30 shadow-xl shadow-blue-500/20 shadow-depth-lg rounded-2xl hover:shadow-depth-xl transition-all duration-300 p-6 hover:border-teal-500/50 transition cursor-pointer">
          <div className="w-12 h-12 bg-blue-500/20 rounded-xl flex items-center justify-center mb-4">
            <BarChart3 className="w-6 h-6 text-blue-400" />
          </div>
          <h3 className="text-xl font-bold mb-2">Rapport des missions</h3>
          <p className="text-slate-600 text-sm mb-4">Statistiques détaillées sur vos missions</p>
          <button className="text-teal-600 hover:text-teal-300 font-semibold text-sm flex items-center gap-2">
            <Download className="w-4 h-4" />
            Générer
          </button>
        </div>

        <div className="backdrop-blur-xl bg-gradient-to-br from-blue-500/10 via-cyan-500/10 to-teal-500/10 border border-blue-400/30 shadow-xl shadow-blue-500/20 shadow-depth-lg rounded-2xl hover:shadow-depth-xl transition-all duration-300 p-6 hover:border-teal-500/50 transition cursor-pointer">
          <div className="w-12 h-12 bg-green-500/20 rounded-xl flex items-center justify-center mb-4">
            <TrendingUp className="w-6 h-6 text-green-400" />
          </div>
          <h3 className="text-xl font-bold mb-2">Rapport financier</h3>
          <p className="text-slate-600 text-sm mb-4">Analyse de vos revenus et dépenses</p>
          <button className="text-teal-600 hover:text-teal-300 font-semibold text-sm flex items-center gap-2">
            <Download className="w-4 h-4" />
            Générer
          </button>
        </div>

        <div className="backdrop-blur-xl bg-gradient-to-br from-blue-500/10 via-cyan-500/10 to-teal-500/10 border border-blue-400/30 shadow-xl shadow-blue-500/20 shadow-depth-lg rounded-2xl hover:shadow-depth-xl transition-all duration-300 p-6 hover:border-teal-500/50 transition cursor-pointer">
          <div className="w-12 h-12 bg-violet-500/20 rounded-xl flex items-center justify-center mb-4">
            <FileText className="w-6 h-6 text-violet-400" />
          </div>
          <h3 className="text-xl font-bold mb-2">Rapport personnalisé</h3>
          <p className="text-slate-600 text-sm mb-4">Créez votre propre rapport</p>
          <button className="text-teal-600 hover:text-teal-300 font-semibold text-sm flex items-center gap-2">
            <Download className="w-4 h-4" />
            Générer
          </button>
        </div>
      </div>

      <div className="backdrop-blur-xl bg-gradient-to-br from-blue-500/10 via-cyan-500/10 to-teal-500/10 border border-blue-400/30 shadow-xl shadow-blue-500/20 shadow-depth-lg rounded-2xl hover:shadow-depth-xl transition-all duration-300 p-6">
        <h2 className="text-xl font-bold mb-6">Aperçu des performances</h2>
        <div className="text-center py-12 text-slate-600 text-lg">
          <BarChart3 className="w-16 h-16 text-slate-600 mx-auto mb-4" />
          <p>Les graphiques seront affichés ici</p>
        </div>
      </div>
    </div>
  );
}
