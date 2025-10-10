import { useEffect, useState } from 'react';
import { ShoppingCart, Zap, Crown, Star, Check, CreditCard, Coins, Sparkles, Clock, Users, Package, TrendingUp, Shield, Headphones, Info } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { useSubscription } from '../hooks/useSubscription';

interface CreditPackage {
  id: string;
  name: string;
  description: string;
  credits: number;
  price: number;
  is_popular: boolean;
  is_active: boolean;
}

interface UserCredits {
  balance: number;
}

export default function Shop() {
  const { user } = useAuth();
  const subscription = useSubscription();
  const [packages, setPackages] = useState<CreditPackage[]>([]);
  const [userCredits, setUserCredits] = useState<UserCredits | null>(null);
  const [loading, setLoading] = useState(true);
  const [processingPackageId, setProcessingPackageId] = useState<string | null>(null);

  useEffect(() => {
    loadPackages();
    loadUserCredits();
  }, [user]);

  const loadPackages = async () => {
    try {
      const { data, error } = await supabase
        .from('credits_packages')
        .select('*')
        .eq('is_active', true)
        .order('price', { ascending: true });

      if (error) throw error;
      setPackages(data || []);
    } catch (error) {
      console.error('Error loading packages:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadUserCredits = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('user_credits')
        .select('balance')
        .eq('user_id', user.id)
        .maybeSingle();

      if (error) throw error;

      if (!data) {
        const { data: newCredits, error: insertError } = await supabase
          .from('user_credits')
          .insert([{ user_id: user.id, balance: 0 }])
          .select()
          .single();

        if (insertError) throw insertError;
        setUserCredits(newCredits);
      } else {
        setUserCredits(data);
      }
    } catch (error) {
      console.error('Error loading user credits:', error);
    }
  };

  const handlePurchase = async (pkg: CreditPackage) => {
    if (!user) return;

    setProcessingPackageId(pkg.id);

    try {
      const response = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/create-payment`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          package_id: pkg.id,
          user_id: user.id,
          amount: pkg.price,
          credits: pkg.credits,
        }),
      });

      const data = await response.json();

      if (data.checkoutUrl) {
        window.location.href = data.checkoutUrl;
      } else {
        throw new Error('Erreur lors de la création du paiement');
      }
    } catch (error) {
      console.error('Error creating payment:', error);
      alert('Une erreur est survenue lors du paiement. Veuillez réessayer.');
    } finally {
      setProcessingPackageId(null);
    }
  };

  const getPackageIcon = (name: string) => {
    if (name.includes('Gratuit')) return Package;
    if (name.includes('Pro')) return Star;
    if (name.includes('Entreprise')) return Crown;
    return Coins;
  };

  const getPackageFeatures = (name: string, credits: number) => {
    if (name.includes('Gratuit')) {
      return [
        { icon: Package, text: `${credits} missions par mois` },
        { icon: Users, text: '1 utilisateur' },
        { icon: TrendingUp, text: 'Gestion basique' },
        { icon: Shield, text: 'Support communautaire' },
      ];
    }
    if (name.includes('Pro')) {
      return [
        { icon: Star, text: 'Missions illimitées' },
        { icon: Users, text: 'Jusqu\'à 5 utilisateurs' },
        { icon: TrendingUp, text: 'Toutes les fonctionnalités' },
        { icon: Shield, text: 'Support prioritaire' },
        { icon: Headphones, text: 'Assistance 24/7' },
      ];
    }
    if (name.includes('Entreprise')) {
      return [
        { icon: Crown, text: 'Utilisateurs illimités' },
        { icon: Star, text: 'API personnalisée' },
        { icon: Users, text: 'Formation équipe' },
        { icon: Shield, text: 'Support dédié' },
        { icon: Headphones, text: 'Account manager' },
      ];
    }
    return [];
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="relative">
          <div className="animate-spin rounded-full h-16 w-16 border-4 border-slate-200"></div>
          <div className="animate-spin rounded-full h-16 w-16 border-4 border-t-teal-500 absolute top-0 left-0"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="animate-in slide-in-from-left duration-500">
        <h1 className="text-4xl font-bold mb-2 bg-gradient-to-r from-teal-600 to-cyan-600 bg-clip-text text-transparent drop-shadow-sm flex items-center gap-3">
          <Sparkles className="w-8 h-8 text-teal-500" />
          Plans & Tarifs
        </h1>
        <p className="text-slate-600 text-lg">Choisissez le plan qui correspond à vos besoins</p>
      </div>

      <div className="backdrop-blur-xl bg-gradient-to-br from-teal-500/90 via-cyan-500/90 to-blue-500/90 border border-white/40 rounded-2xl p-8 text-white shadow-2xl shadow-lg shadow-teal-300/50 animate-in slide-in-from-top duration-700">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 bg-white/20 backdrop-blur-sm rounded-xl flex items-center justify-center">
              <Coins className="w-8 h-8" />
            </div>
            <div>
              <p className="text-white/90 text-sm uppercase tracking-wide font-semibold">Votre solde</p>
              <p className="text-4xl font-black">{userCredits?.balance || 0} crédits</p>
              {subscription.hasActiveSubscription && subscription.daysRemaining !== null && (
                <div className="flex items-center gap-2 mt-2">
                  <Clock className="w-4 h-4" />
                  <p className="text-white/80 text-sm">
                    Expire dans {subscription.daysRemaining} jour{subscription.daysRemaining > 1 ? 's' : ''}
                  </p>
                </div>
              )}
              {subscription.expiresAt && new Date(subscription.expiresAt) < new Date() && (
                <div className="flex items-center gap-2 mt-2 bg-red-500/30 px-3 py-1 rounded-lg">
                  <Clock className="w-4 h-4" />
                  <p className="text-white text-sm font-semibold">Abonnement expiré</p>
                </div>
              )}
            </div>
          </div>
          <div className="text-right">
            <div className="bg-white/20 backdrop-blur-sm rounded-lg p-3">
              <p className="text-white font-semibold text-sm mb-1">Comment ça marche ?</p>
              <p className="text-white/90 text-xs">1 crédit = 1 mission</p>
              <p className="text-white/80 text-xs">Valable 30 jours</p>
              <p className="text-white/80 text-xs">Renouvelable chaque mois</p>
            </div>
          </div>
        </div>
      </div>

      <div>
        <h2 className="text-2xl font-bold mb-6 text-slate-900">Choisissez votre plan</h2>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {packages.map((pkg, index) => {
            const Icon = getPackageIcon(pkg.name);
            const isPopular = pkg.is_popular;
            const isProcessing = processingPackageId === pkg.id;
            const isFree = pkg.price === 0;
            const isEnterprise = pkg.name.includes('Entreprise');
            const features = getPackageFeatures(pkg.name, pkg.credits);

            return (
              <div
                key={pkg.id}
                style={{ animationDelay: `${index * 100}ms` }}
                className={`relative backdrop-blur-xl bg-white border-2 rounded-2xl p-8 shadow-xl hover:shadow-depth-xl transition-all duration-300 hover:-translate-y-2 animate-in perspective-card slide-in-from-bottom ${
                  isPopular ? 'border-teal-400 ring-4 ring-teal-100 shadow-lg shadow-teal-300/50 scale-105' : 'border-slate-200 shadow-slate-200/50'
                }`}
              >
                {isPopular && (
                  <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-gradient-to-r from-teal-500 to-cyan-500 text-white px-4 py-1 rounded-full text-sm font-bold shadow-lg flex items-center gap-1">
                    <Star className="w-4 h-4 fill-current" />
                    POPULAIRE
                  </div>
                )}

                <div className={`w-16 h-16 rounded-2xl flex items-center justify-center mb-4 ${
                  isPopular
                    ? 'bg-gradient-to-br from-teal-500 to-cyan-500'
                    : 'bg-gradient-to-br from-slate-500 to-slate-600'
                }`}>
                  <Icon className="w-8 h-8 text-white" />
                </div>

                <h3 className="text-3xl font-bold text-slate-900 mb-2">{pkg.name}</h3>

                <div className="mb-6">
                  <div className="flex items-baseline gap-1">
                    {isFree || isEnterprise ? (
                      <span className="text-5xl font-black bg-gradient-to-r from-slate-900 to-slate-700 bg-clip-text text-transparent">
                        {isFree ? 'Gratuit' : 'Sur devis'}
                      </span>
                    ) : (
                      <>
                        <span className="text-5xl font-black bg-gradient-to-r from-slate-900 to-slate-700 bg-clip-text text-transparent">
                          {pkg.price.toFixed(0)}€
                        </span>
                        <span className="text-slate-600 text-lg">/mois</span>
                      </>
                    )}
                  </div>
                </div>

                <div className="space-y-3 mb-8 min-h-[180px]">
                  {features.map((feature, idx) => {
                    const FeatureIcon = feature.icon;
                    return (
                      <div key={idx} className="flex items-center gap-3 text-slate-700">
                        <div className={`flex-shrink-0 w-5 h-5 rounded-full flex items-center justify-center ${
                          isPopular ? 'bg-teal-100' : 'bg-slate-100'
                        }`}>
                          <FeatureIcon className={`w-3 h-3 ${isPopular ? 'text-teal-600' : 'text-slate-600'}`} />
                        </div>
                        <span className="text-sm">{feature.text}</span>
                      </div>
                    );
                  })}
                </div>

                <button
                  onClick={() => isEnterprise ? window.location.href = 'mailto:contact@xcrackz.fr?subject=Demande de devis Entreprise' : handlePurchase(pkg)}
                  disabled={isProcessing || isFree}
                  className={`w-full py-4 rounded-lg font-bold transition-all duration-300 hover:-translate-y-0.5 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 ${
                    isFree
                      ? 'bg-slate-200 text-slate-600 cursor-default'
                      : isPopular
                      ? 'bg-gradient-to-r from-teal-500 to-cyan-500 hover:from-teal-600 hover:to-cyan-600 text-white shadow-lg hover:shadow-teal-500/50'
                      : 'bg-gradient-to-r from-slate-700 to-slate-800 hover:from-slate-800 hover:to-slate-900 text-white shadow-lg'
                  }`}
                >
                  {isFree ? (
                    'Plan actuel'
                  ) : isProcessing ? (
                    <>
                      <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent"></div>
                      Chargement...
                    </>
                  ) : isEnterprise ? (
                    'Nous contacter'
                  ) : (
                    <>
                      <ShoppingCart className="w-5 h-5" />
                      Commencer
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-6 animate-in slide-in-from-bottom duration-700 delay-200">
        <div className="backdrop-blur-xl bg-blue-500/10 border border-blue-500/30 rounded-2xl p-6">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 bg-blue-500 rounded-lg flex items-center justify-center flex-shrink-0">
              <Info className="w-6 h-6 text-white" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-blue-900 mb-3">Comment fonctionnent les crédits ?</h3>
              <div className="space-y-2 text-blue-700 text-sm">
                <p><strong>1 crédit = 1 mission</strong></p>
                <p>Chaque fois que vous créez une nouvelle mission de convoyage, 1 crédit est consommé de votre solde.</p>
                <p><strong>Validité :</strong> Les crédits sont valables pendant 30 jours à partir de la date d'achat et se renouvellent automatiquement chaque mois.</p>
                <p><strong>Plan Gratuit :</strong> 10 missions par mois, idéal pour débuter.</p>
                <p><strong>Plan Pro :</strong> Missions illimitées pour 29€/mois, parfait pour les professionnels.</p>
              </div>
            </div>
          </div>
        </div>

        <div className="backdrop-blur-xl bg-teal-500/10 border border-teal-500/30 rounded-2xl p-6">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 bg-teal-500 rounded-lg flex items-center justify-center flex-shrink-0">
              <CreditCard className="w-6 h-6 text-white" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-teal-900 mb-3">Paiement sécurisé avec Mollie</h3>
              <div className="space-y-2 text-teal-700 text-sm">
                <p>Tous les paiements sont sécurisés et traités par Mollie, un processeur de paiement certifié PCI-DSS.</p>
                <p><strong>Méthodes acceptées :</strong></p>
                <ul className="list-disc pl-5 space-y-1">
                  <li>Cartes bancaires (Visa, Mastercard, Amex)</li>
                  <li>PayPal</li>
                  <li>Virement bancaire</li>
                  <li>Autres méthodes locales</li>
                </ul>
                <p className="font-semibold">✓ Activation instantanée après paiement</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="backdrop-blur-xl bg-amber-500/10 border border-amber-500/30 rounded-2xl p-6 animate-in slide-in-from-bottom duration-700 delay-300">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 bg-amber-500 rounded-lg flex items-center justify-center flex-shrink-0">
            <Shield className="w-6 h-6 text-white" />
          </div>
          <div className="flex-1">
            <h3 className="text-lg font-bold text-amber-900 mb-3">Garanties et support</h3>
            <div className="grid md:grid-cols-3 gap-4 text-amber-700 text-sm">
              <div>
                <p className="font-semibold mb-1">✓ Satisfait ou remboursé</p>
                <p>14 jours pour changer d'avis</p>
              </div>
              <div>
                <p className="font-semibold mb-1">✓ Annulation à tout moment</p>
                <p>Sans engagement, sans frais cachés</p>
              </div>
              <div>
                <p className="font-semibold mb-1">✓ Support réactif</p>
                <p>Réponse en moins de 24h</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
