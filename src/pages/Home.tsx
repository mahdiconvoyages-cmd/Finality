import { Truck, Camera, FileText, Store, Users, TrendingUp, Star, Check } from 'lucide-react';
import { Link } from 'react-router-dom';
import ImageCarousel from '../components/ImageCarousel';

import blablacarImg from '../assets/blablacar.png';
import gemini1Img from '../assets/Gemini_Generated_Image_1hbhq11hbhq11hbh (1).png';
import chatgptImg from '../assets/ChatGPT Image 10 oct. 2025, 00_07_41.png';
import geminiMImg from '../assets/Gemini_Generated_Image_m3h3srm3h3srm3h3.png';

const carouselImages = [blablacarImg, gemini1Img, chatgptImg, geminiMImg];

export default function Home() {
  return (
    <div className="min-h-screen bg-slate-900 text-white">
      <nav className="fixed top-0 left-0 right-0 z-50 bg-slate-900/20 backdrop-blur-xl border-b border-white/10 shadow-lg">
        <div className="container mx-auto px-6 py-4 flex justify-between items-center">
          <Link to="/" className="flex items-center gap-3 hover:scale-105 transition-transform group">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center shadow-lg group-hover:shadow-blue-500/50 transition-shadow">
              <span className="text-white font-black text-lg">XZ</span>
            </div>
            <h1 className="text-2xl font-bold bg-gradient-to-r from-teal-400 to-cyan-400 bg-clip-text text-transparent">
              xCrackz
            </h1>
          </Link>
          <div className="space-x-4">
            <Link
              to="/login"
              className="text-white hover:text-teal-400 transition"
            >
              Connexion
            </Link>
            <Link
              to="/register"
              className="bg-gradient-to-r from-teal-500 to-cyan-500 px-6 py-2 rounded-lg text-white font-semibold hover:shadow-lg hover:shadow-teal-500/50 transition-all hover:-translate-y-0.5"
            >
              Commencer
            </Link>
          </div>
        </div>
      </nav>

      <section className="relative min-h-screen flex items-center overflow-hidden pt-20">
        <div className="absolute inset-0 z-0">
          <ImageCarousel images={carouselImages} interval={3500} />
          <div className="absolute inset-0 bg-gradient-to-br from-slate-900/50 via-slate-900/40 to-slate-900/50"></div>
        </div>

        <div className="container mx-auto px-6 py-20 relative z-10">
          <div className="max-w-4xl mx-auto text-center">
            <h2 className="text-5xl md:text-7xl font-bold mb-6 leading-tight">
              <span className="text-white drop-shadow-[0_4px_12px_rgba(0,0,0,0.9)]">
                Gérez vos missions de convoyage{' '}
              </span>
              <span className="bg-gradient-to-r from-teal-400 to-cyan-400 bg-clip-text text-transparent drop-shadow-[0_4px_12px_rgba(0,0,0,0.9)]">
                en toute simplicité
              </span>
            </h2>
            <p className="text-xl md:text-2xl text-white mb-10 drop-shadow-[0_4px_12px_rgba(0,0,0,0.9)]">
              xCrackz est la plateforme SaaS complète pour organiser, suivre et facturer vos missions de convoyage automobile.
            </p>
            <div className="flex flex-col sm:flex-row justify-center gap-4">
              <Link
                to="/register"
                className="bg-gradient-to-r from-teal-500 to-cyan-500 px-10 py-5 rounded-lg text-white font-bold text-xl hover:shadow-2xl hover:shadow-teal-500/50 transition-all hover:-translate-y-1 hover:scale-105"
              >
                Commencer gratuitement
              </Link>
              <a
                href="#features"
                className="bg-white/10 backdrop-blur-md border-2 border-white/20 px-10 py-5 rounded-lg text-white font-bold text-xl hover:bg-white/20 transition"
              >
                Voir les fonctionnalités
              </a>
            </div>
          </div>
        </div>
      </section>

      <section id="features" className="container mx-auto px-6 py-20">
        <h3 className="text-3xl md:text-4xl font-bold text-center mb-12">Fonctionnalités principales</h3>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8 max-w-6xl mx-auto">
          <FeatureCard
            icon={<Truck className="w-6 h-6" />}
            title="Gestion des Missions"
            description="Créez, assignez et suivez vos missions de convoyage avec vue Kanban, liste et carte géographique."
          />
          <FeatureCard
            icon={<Camera className="w-6 h-6" />}
            title="Inspection Véhicule"
            description="Documentez l'état des véhicules au départ et à l'arrivée avec photos, kilométrage et signatures."
          />
          <FeatureCard
            icon={<FileText className="w-6 h-6" />}
            title="Facturation Légale"
            description="Générez des factures et devis conformes aux normes françaises avec export PDF automatique."
          />
          <FeatureCard
            icon={<Store className="w-6 h-6" />}
            title="Marketplace"
            description="Publiez et trouvez des missions sur la plateforme communautaire de convoyage."
          />
          <FeatureCard
            icon={<Users className="w-6 h-6" />}
            title="Covoiturage"
            description="Partagez vos trajets de retour avec d'autres convoyeurs pour optimiser vos coûts."
          />
          <FeatureCard
            icon={<TrendingUp className="w-6 h-6" />}
            title="Analytics"
            description="Visualisez vos performances avec des tableaux de bord et statistiques détaillées."
          />
        </div>
      </section>

      <section className="container mx-auto px-6 py-20">
        <h3 className="text-3xl md:text-4xl font-bold text-center mb-12">Ce que disent nos utilisateurs</h3>
        <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
          <TestimonialCard
            text="xCrackz a transformé notre façon de gérer les convoyages. Tout est centralisé et simple à utiliser."
            author="Jean-Pierre D."
            role="Directeur de flotte"
          />
          <TestimonialCard
            text="La fonctionnalité de facturation nous fait gagner un temps précieux. Plus de saisie manuelle !"
            author="Marie L."
            role="Comptable"
          />
        </div>
      </section>

      <section className="container mx-auto px-6 py-20">
        <h3 className="text-3xl md:text-4xl font-bold text-center mb-12">Tarifs simples et transparents</h3>
        <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
          <PricingCard
            title="Gratuit"
            price="0€"
            period="/mois"
            features={[
              '10 missions/mois',
              'Gestion basique',
              '1 utilisateur'
            ]}
          />
          <PricingCard
            title="Pro"
            price="29€"
            period="/mois"
            popular
            features={[
              'Missions illimitées',
              'Toutes les fonctionnalités',
              '5 utilisateurs',
              'Support prioritaire'
            ]}
          />
          <PricingCard
            title="Entreprise"
            price="Sur devis"
            features={[
              'Utilisateurs illimités',
              'API personnalisée',
              'Formation équipe',
              'Support dédié'
            ]}
          />
        </div>
      </section>

      <section className="container mx-auto px-6 py-20 text-center">
        <div className="bg-white/5 backdrop-blur-xl border border-white/20 p-12 rounded-3xl max-w-3xl mx-auto shadow-2xl">
          <h3 className="text-3xl md:text-4xl font-bold mb-4">Prêt à optimiser votre convoyage ?</h3>
          <p className="text-xl text-slate-300 mb-8">
            Rejoignez des centaines de professionnels qui utilisent xCrackz quotidiennement.
          </p>
          <Link
            to="/register"
            className="inline-block bg-gradient-to-r from-teal-500 to-cyan-500 px-12 py-4 rounded-lg text-white font-bold text-lg hover:shadow-xl hover:shadow-teal-500/50 transition-all hover:-translate-y-0.5"
          >
            Créer mon compte gratuit
          </Link>
        </div>
      </section>

      <footer className="bg-slate-900/50 backdrop-blur-xl border-t border-white/10 mt-20">
        <div className="container mx-auto px-6 py-8">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4">
            <div className="text-center md:text-left">
              <h3 className="text-xl font-bold bg-gradient-to-r from-teal-400 to-cyan-400 bg-clip-text text-transparent">
                xCrackz
              </h3>
              <p className="text-slate-400 text-sm mt-1">© 2025 xCrackz. Tous droits réservés.</p>
            </div>
            <div className="flex space-x-6">
              <a href="#" className="text-slate-400 hover:text-teal-400 transition">CGU</a>
              <a href="#" className="text-slate-400 hover:text-teal-400 transition">Confidentialité</a>
              <a href="#" className="text-slate-400 hover:text-teal-400 transition">Contact</a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}

function FeatureCard({ icon, title, description }: { icon: React.ReactNode; title: string; description: string }) {
  return (
    <div className="bg-white/5 backdrop-blur-xl border border-white/20 p-8 rounded-2xl hover:bg-white/10 hover:border-white/30 transition-all shadow-xl hover:shadow-2xl hover:-translate-y-1 group">
      <div className="w-16 h-16 bg-gradient-to-br from-teal-500/20 to-cyan-500/20 border-2 border-teal-500 rounded-2xl flex items-center justify-center mb-4 text-teal-400 group-hover:scale-110 transition">
        {icon}
      </div>
      <h4 className="text-xl font-bold mb-3">{title}</h4>
      <p className="text-slate-300">{description}</p>
    </div>
  );
}

function TestimonialCard({ text, author, role }: { text: string; author: string; role: string }) {
  return (
    <div className="bg-white/5 backdrop-blur-xl border border-white/20 p-8 rounded-2xl shadow-xl hover:shadow-2xl hover:-translate-y-1 transition-all">
      <div className="flex gap-1 mb-4 text-yellow-400">
        {[...Array(5)].map((_, i) => (
          <Star key={i} className="w-5 h-5 fill-current" />
        ))}
      </div>
      <p className="text-slate-300 mb-4">{text}</p>
      <p className="font-bold">{author}</p>
      <p className="text-sm text-slate-400">{role}</p>
    </div>
  );
}

function PricingCard({ title, price, period, features, popular }: {
  title: string;
  price: string;
  period?: string;
  features: string[];
  popular?: boolean;
}) {
  return (
    <div className={`bg-white/5 backdrop-blur-xl border ${popular ? 'border-teal-400 border-2 shadow-teal-500/20' : 'border-white/20'} p-8 rounded-2xl text-center relative shadow-xl hover:shadow-2xl hover:-translate-y-1 transition-all`}>
      {popular && (
        <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-teal-400 text-slate-900 px-4 py-1 rounded-full text-sm font-bold">
          ✨ POPULAIRE
        </div>
      )}
      <h4 className="text-xl font-bold mb-4">{title}</h4>
      <div className="text-4xl font-bold mb-6">
        {price}
        {period && <span className="text-lg text-slate-400">{period}</span>}
      </div>
      <ul className="text-left space-y-3 mb-8">
        {features.map((feature, i) => (
          <li key={i} className="flex items-center gap-2">
            <Check className="w-5 h-5 text-teal-400 flex-shrink-0" />
            <span className="text-slate-300">{feature}</span>
          </li>
        ))}
      </ul>
      <Link
        to="/register"
        className={`block w-full py-3 rounded-lg font-bold transition ${
          popular
            ? 'bg-gradient-to-r from-teal-500 to-cyan-500 hover:shadow-lg hover:shadow-teal-500/50 hover:-translate-y-0.5'
            : 'bg-white/5 border border-white/10 hover:bg-white/10'
        }`}
      >
        {title === 'Entreprise' ? 'Nous contacter' : 'Commencer'}
      </Link>
    </div>
  );
}
