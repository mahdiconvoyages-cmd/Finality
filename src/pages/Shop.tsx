import { useEffect, useState } from 'react';
import { ShoppingCart, Zap, Crown, Star, Check, CreditCard, Coins, Sparkles, Clock } from 'lucide-react';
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
  credits_balance: number;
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
        .select('credits_balance')
        .eq('user_id', user.id)
        .maybeSingle();

      if (error) throw error;

      if (!data) {
        const { data: newCredits, error: insertError } = await supabase
          .from('user_credits')
          .insert([{ user_id: user.id, credits_balance: 0 }])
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
    if (name.includes('Débutant')) return Zap;
    if (name.includes('Pro')) return Star;
    if (name.includes('Expert')) return Crown;
    if (name.includes('Entreprise')) return Crown;
    return Coins;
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
          Boutique de crédits
        </h1>
        <p className="text-slate-600 text-lg">Achetez des crédits pour utiliser nos services</p>
      </div>

      <div className="backdrop-blur-xl bg-gradient-to-br from-teal-500/90 via-cyan-500/90 to-blue-500/90 border border-white/40 rounded-2xl p-8 text-white shadow-2xl shadow-lg shadow-teal-300/50 animate-in slide-in-from-top duration-700">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 bg-white/20 backdrop-blur-sm rounded-xl flex items-center justify-center">
              <Coins className="w-8 h-8" />
            </div>
            <div>
              <p className="text-white/90 text-sm uppercase tracking-wide font-semibold">Votre solde</p>
              <p className="text-4xl font-black">{userCredits?.credits_balance || 0} crédits</p>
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
            <p className="text-white/90 text-sm mb-2">1 crédit = 1 mission créée</p>
            <p className="text-white/80 text-xs">Abonnement valable 30 jours</p>
            <p className="text-white/70 text-xs">Crédits non cumulables</p>
          </div>
        </div>
      </div>

      <div>
        <h2 className="text-2xl font-bold mb-6 text-slate-900">Choisissez votre pack</h2>
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          {packages.map((pkg, index) => {
            const Icon = getPackageIcon(pkg.name);
            const isPopular = pkg.is_popular;
            const isProcessing = processingPackageId === pkg.id;

            return (
              <div
                key={pkg.id}
                style={{ animationDelay: `${index * 100}ms` }}
                className={`relative backdrop-blur-xl bg-white/70 border-2 rounded-2xl p-6 shadow-xl hover:shadow-depth-xl transition-all duration-300 hover:-translate-y-2 animate-in perspective-card slide-in-from-bottom ${
                  isPopular ? 'border-amber-400 ring-4 ring-amber-100 shadow-lg shadow-amber-300/50' : 'border-white/40 shadow-slate-200/50'
                }`}
              >
                {isPopular && (
                  <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-gradient-to-r from-amber-500 to-orange-500 text-white px-4 py-1 rounded-full text-sm font-bold shadow-lg flex items-center gap-1">
                    <Star className="w-4 h-4 fill-current" />
                    ✨ POPULAIRE
                  </div>
                )}

                <div className={`w-14 h-14 rounded-xl flex items-center justify-center mb-4 ${
                  isPopular
                    ? 'bg-gradient-to-br from-amber-500 to-orange-500'
                    : 'bg-gradient-to-br from-teal-500 to-cyan-500'
                }`}>
                  <Icon className="w-7 h-7 text-white" />
                </div>

                <h3 className="text-2xl font-bold text-slate-900 mb-2">{pkg.name}</h3>
                <p className="text-slate-600 text-sm mb-4">{pkg.description}</p>

                <div className="mb-6">
                  <div className="flex items-baseline gap-1 mb-2">
                    <span className="text-4xl font-black bg-gradient-to-r from-slate-900 to-slate-700 bg-clip-text text-transparent">
                      {pkg.price.toFixed(2)}€
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-teal-600 font-semibold">
                    <Coins className="w-5 h-5" />
                    <span className="text-2xl font-bold">{pkg.credits} crédits</span>
                  </div>
                </div>

                <div className="space-y-2 mb-6">
                  <div className="flex items-center gap-2 text-sm text-slate-600">
                    <Check className="w-5 h-5 text-teal-500 flex-shrink-0" />
                    <span>{pkg.credits} missions</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-slate-600">
                    <Check className="w-5 h-5 text-teal-500 flex-shrink-0" />
                    <span>Valable à vie</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-slate-600">
                    <Check className="w-5 h-5 text-teal-500 flex-shrink-0" />
                    <span>Support prioritaire</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-slate-600">
                    <Check className="w-5 h-5 text-teal-500 flex-shrink-0" />
                    <span>Prix: {(pkg.price / pkg.credits).toFixed(2)}€/crédit</span>
                  </div>
                </div>

                <button
                  onClick={() => handlePurchase(pkg)}
                  disabled={isProcessing}
                  className={`w-full py-3 rounded-lg font-bold transition-all duration-300 hover:-translate-y-0.5 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 ${
                    isPopular
                      ? 'bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white shadow-lg hover:shadow-amber-500/50'
                      : 'bg-gradient-to-r from-teal-500 to-cyan-500 hover:from-teal-600 hover:to-cyan-600 text-white shadow-lg hover:shadow-2xl hover:shadow-slate-400/40 shadow-teal-500/50'
                  }`}
                >
                  {isProcessing ? (
                    <>
                      <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent"></div>
                      Chargement...
                    </>
                  ) : (
                    <>
                      <ShoppingCart className="w-5 h-5" />
                      🛒 Acheter maintenant
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      <div className="backdrop-blur-xl bg-blue-500/10 border border-blue-500/30 rounded-2xl p-6 animate-in slide-in-from-bottom duration-700 delay-200">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 bg-blue-500 rounded-lg flex items-center justify-center flex-shrink-0">
            <CreditCard className="w-6 h-6 text-white" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-blue-900 mb-2">Paiement sécurisé avec Mollie</h3>
            <p className="text-blue-700 text-sm">
              Tous les paiements sont sécurisés et traités par Mollie. Nous acceptons les cartes bancaires,
              PayPal, et autres méthodes de paiement. Vos crédits sont ajoutés instantanément après le paiement.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
