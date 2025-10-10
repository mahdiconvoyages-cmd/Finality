import { useEffect, useState } from 'react';
import { Users, Truck, DollarSign, CreditCard, TrendingUp, Package, ShoppingCart, UserCheck, Search, Plus, Shield, Trash2, CheckCircle, XCircle, Gift, AlertTriangle, MapPin, Navigation, MessageCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { supabase } from '../lib/supabase';

interface Statistics {
  total_users: number;
  total_missions: number;
  missions_in_progress: number;
  missions_completed: number;
  total_transactions: number;
  total_revenue: number;
  total_credits_distributed: number;
  total_contacts: number;
}

interface User {
  id: string;
  email: string;
  full_name: string;
  created_at: string;
  is_admin: boolean;
  is_verified: boolean;
  user_type: string;
  company_name?: string;
  phone?: string;
  banned?: boolean;
  ban_reason?: string;
  banned_at?: string;
}

interface UserWithCredits extends User {
  credits?: {
    balance: number;
  } | null;
  subscription?: {
    status: string;
    plan: string;
    current_period_end: string;
  } | null;
}

interface Transaction {
  id: string;
  amount: number;
  credits: number;
  payment_status: string;
  created_at: string;
  profiles: {
    email: string;
  } | { email: string }[];
}

export default function Admin() {
  const [statistics, setStatistics] = useState<Statistics | null>(null);
  const [allUsers, setAllUsers] = useState<UserWithCredits[]>([]);
  const [filteredUsers, setFilteredUsers] = useState<UserWithCredits[]>([]);
  const [recentTransactions, setRecentTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [subscriptionFilter, setSubscriptionFilter] = useState<'all' | 'free' | 'pro' | 'business' | 'none'>('all');
  const [activeTab, setActiveTab] = useState<'overview' | 'users' | 'tracking' | 'support'>('overview');
  const [trackingMissions, setTrackingMissions] = useState<any[]>([]);
  const [supportCount, setSupportCount] = useState(0);

  const [showGrantModal, setShowGrantModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState<UserWithCredits | null>(null);
  const [grantType, setGrantType] = useState<'credits' | 'subscription'>('credits');
  const [grantAmount, setGrantAmount] = useState('');
  const [grantPlan, setGrantPlan] = useState('pro');
  const [grantDuration, setGrantDuration] = useState('30');
  const [shopPlans, setShopPlans] = useState<Array<{name: string, credits_amount: number, price: number}>>([]);

  useEffect(() => {
    loadAdminData();

    const subscriptionsChannel = supabase
      .channel('admin-subscriptions-realtime')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'subscriptions'
        },
        () => {
          loadAllUsers();
        }
      )
      .subscribe();

    const creditsChannel = supabase
      .channel('admin-credits-realtime')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'user_credits'
        },
        () => {
          loadAllUsers();
        }
      )
      .subscribe();

    const profilesChannel = supabase
      .channel('admin-profiles-realtime')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'profiles'
        },
        () => {
          loadAllUsers();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(subscriptionsChannel);
      supabase.removeChannel(creditsChannel);
      supabase.removeChannel(profilesChannel);
    };
  }, []);

  useEffect(() => {
    let filtered = allUsers.filter(user =>
      user.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      user.full_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      user.company_name?.toLowerCase().includes(searchQuery.toLowerCase())
    );

    // Filtre par abonnement
    if (subscriptionFilter !== 'all') {
      filtered = filtered.filter(user => {
        if (subscriptionFilter === 'none') {
          return !user.subscription || user.subscription.status !== 'active';
        }
        return user.subscription?.plan === subscriptionFilter && user.subscription?.status === 'active';
      });
    }

    setFilteredUsers(filtered);
  }, [searchQuery, subscriptionFilter, allUsers]);

  const loadAdminData = async () => {
    try {
      await Promise.all([
        loadStatistics(),
        loadAllUsers(),
        loadRecentTransactions(),
        loadTrackingMissions(),
        loadSupportCount(),
        loadShopPlans(),
      ]);
    } catch (error) {
      console.error('Error loading admin data:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadSupportCount = async () => {
    try {
      const { count, error } = await supabase
        .from('support_conversations')
        .select('*', { count: 'exact', head: true })
        .in('status', ['open', 'pending']);

      if (error) throw error;
      setSupportCount(count || 0);
    } catch (error) {
      console.error('Error loading support count:', error);
    }
  };

  const loadShopPlans = async () => {
    try {
      const { data, error } = await supabase
        .from('shop_items')
        .select('name, credits_amount, price')
        .eq('item_type', 'subscription')
        .eq('is_active', true)
        .order('display_order');

      if (error) throw error;
      if (data) setShopPlans(data);
    } catch (error) {
      console.error('Error loading shop plans:', error);
    }
  };

  const loadTrackingMissions = async () => {
    try {
      const { data, error } = await supabase
        .from('missions')
        .select(`
          id,
          title,
          status,
          departure_address,
          arrival_address,
          scheduled_date,
          profiles!missions_user_id_fkey(email, full_name),
          contacts!missions_driver_id_fkey(first_name, last_name)
        `)
        .in('status', ['pending', 'in_progress'])
        .order('scheduled_date', { ascending: true });

      if (error) throw error;
      setTrackingMissions(data || []);
    } catch (error) {
      console.error('Error loading tracking missions:', error);
    }
  };

  const loadStatistics = async () => {
    const [
      { count: totalUsers },
      { count: totalMissions },
      { count: missionsInProgress },
      { count: missionsCompleted },
      { count: totalTransactions },
      { data: revenueData },
      { data: creditsData },
      { count: totalContacts },
    ] = await Promise.all([
      supabase.from('profiles').select('*', { count: 'exact', head: true }),
      supabase.from('missions').select('*', { count: 'exact', head: true }),
      supabase.from('missions').select('*', { count: 'exact', head: true }).eq('status', 'in_progress'),
      supabase.from('missions').select('*', { count: 'exact', head: true }).eq('status', 'completed'),
      supabase.from('transactions').select('*', { count: 'exact', head: true }),
      supabase.from('transactions').select('amount').eq('payment_status', 'paid'),
      supabase.from('user_credits').select('balance'),
      supabase.from('contacts').select('*', { count: 'exact', head: true }),
    ]);

    const totalRevenue = revenueData?.reduce((sum, t) => sum + Number(t.amount), 0) || 0;
    const totalCreditsDistributed = creditsData?.reduce((sum, c) => sum + Number(c.balance), 0) || 0;

    setStatistics({
      total_users: totalUsers || 0,
      total_missions: totalMissions || 0,
      missions_in_progress: missionsInProgress || 0,
      missions_completed: missionsCompleted || 0,
      total_transactions: totalTransactions || 0,
      total_revenue: totalRevenue,
      total_credits_distributed: totalCreditsDistributed,
      total_contacts: totalContacts || 0,
    });
  };

  const loadAllUsers = async () => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select(`
          *,
          credits:user_credits(balance),
          subscription:subscriptions(status, plan, current_period_end)
        `)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error loading users:', error);
        // Fallback: charger juste les profils sans relations
        const { data: simpleData } = await supabase
          .from('profiles')
          .select('*')
          .order('created_at', { ascending: false });

        setAllUsers(simpleData || []);
        setFilteredUsers(simpleData || []);
        return;
      }

      const usersWithData = (data || []).map(user => {
        const mappedUser = {
          ...user,
          credits: Array.isArray(user.credits) ? user.credits[0] : user.credits,
          subscription: Array.isArray(user.subscription) ? user.subscription[0] : user.subscription
        };

        // Debug: afficher les données pour le premier utilisateur
        if (data.indexOf(user) === 0) {
          console.log('Premier utilisateur:', {
            email: user.email,
            rawSubscription: user.subscription,
            mappedSubscription: mappedUser.subscription
          });
        }

        return mappedUser;
      });

      console.log('Total utilisateurs chargés:', usersWithData.length);
      console.log('Utilisateurs avec abonnement actif:', usersWithData.filter(u => u.subscription?.status === 'active').length);

      setAllUsers(usersWithData);
      setFilteredUsers(usersWithData);
    } catch (err) {
      console.error('Error in loadAllUsers:', err);
    }
  };

  const loadRecentTransactions = async () => {
    const { data, error } = await supabase
      .from('transactions')
      .select('id, amount, credits, payment_status, created_at, profiles(email)')
      .order('created_at', { ascending: false })
      .limit(5);

    if (error) throw error;
    const formattedData = (data || []).map(t => ({
      ...t,
      profiles: Array.isArray(t.profiles) ? t.profiles[0] : t.profiles
    }));
    setRecentTransactions(formattedData as Transaction[]);
  };

  const handleToggleAdmin = async (userId: string, currentStatus: boolean) => {
    const { error } = await supabase
      .from('profiles')
      .update({ is_admin: !currentStatus })
      .eq('id', userId);

    if (error) {
      console.error('Error updating admin status:', error);
      alert('Erreur lors de la modification du statut admin');
    } else {
      alert(`Statut admin ${!currentStatus ? 'activé' : 'désactivé'} avec succès`);
      loadAllUsers();
    }
  };

  const handleToggleVerification = async (userId: string, currentStatus: boolean) => {
    const { error } = await supabase
      .from('profiles')
      .update({ is_verified: !currentStatus })
      .eq('id', userId);

    if (error) {
      console.error('Error updating verification status:', error);
      alert('Erreur lors de la modification du statut de vérification');
    } else {
      alert(`Utilisateur ${!currentStatus ? 'vérifié' : 'non vérifié'} avec succès`);
      loadAllUsers();
    }
  };

  const handleBanUser = async (userId: string, userEmail: string, currentlyBanned: boolean) => {
    const action = currentlyBanned ? 'débannir' : 'bannir';
    const reason = currentlyBanned ? null : prompt(`Raison du bannissement de ${userEmail}:`);

    if (!currentlyBanned && !reason) return;

    const { error } = await supabase
      .from('profiles')
      .update({
        banned: !currentlyBanned,
        ban_reason: reason,
        banned_at: currentlyBanned ? null : new Date().toISOString()
      })
      .eq('id', userId);

    if (error) {
      console.error('Error banning user:', error);
      alert(`Erreur lors du ${action}issement de l'utilisateur`);
    } else {
      alert(`Utilisateur ${currentlyBanned ? 'débanni' : 'banni'} avec succès`);
      loadAllUsers();
    }
  };

  const handleDeleteUser = async (userId: string, userEmail: string) => {
    if (!confirm(`⚠️ ATTENTION: Êtes-vous ABSOLUMENT sûr de vouloir SUPPRIMER DÉFINITIVEMENT l'utilisateur ${userEmail} ?\n\nCette action est IRRÉVERSIBLE et supprimera:\n- Le profil utilisateur\n- Toutes ses missions\n- Tous ses contacts\n- Son historique de transactions\n- Toutes ses données\n\nTapez "SUPPRIMER" pour confirmer`)) {
      return;
    }

    const confirmation = prompt('Tapez "SUPPRIMER" en majuscules pour confirmer:');
    if (confirmation !== 'SUPPRIMER') {
      alert('Suppression annulée');
      return;
    }

    const { error } = await supabase
      .from('profiles')
      .delete()
      .eq('id', userId);

    if (error) {
      console.error('Error deleting user:', error);
      alert('Erreur lors de la suppression de l\'utilisateur');
    } else {
      alert('Utilisateur supprimé avec succès');
      loadAllUsers();
    }
  };

  const handleGrantCredits = async () => {
    if (!selectedUser || !grantAmount) return;

    const amount = parseInt(grantAmount);
    if (isNaN(amount) || amount <= 0) {
      alert('Montant invalide');
      return;
    }

    const { data: existingCredits } = await supabase
      .from('user_credits')
      .select('balance')
      .eq('user_id', selectedUser.id)
      .single();

    if (existingCredits) {
      const { error } = await supabase
        .from('user_credits')
        .update({
          balance: existingCredits.balance + amount
        })
        .eq('user_id', selectedUser.id);

      if (error) {
        console.error('Error updating credits:', error);
        alert('Erreur lors de l\'ajout des crédits');
        return;
      }
    } else {
      const { error } = await supabase
        .from('user_credits')
        .insert([{
          user_id: selectedUser.id,
          balance: amount
        }]);

      if (error) {
        console.error('Error creating credits:', error);
        alert('Erreur lors de la création des crédits');
        return;
      }
    }

    // Recharger immédiatement
    await loadAllUsers();

    alert(`✅ ${amount} crédits ajoutés avec succès !✅✅ Vérifiez le tableau ci-dessous.✅✅ Balance totale : ${(selectedUser.credits?.balance || 0) + amount} crédits`);

    setShowGrantModal(false);
    setSelectedUser(null);
    setGrantAmount('');
  };

  const handleGrantSubscription = async () => {
    if (!selectedUser || !grantPlan || !grantDuration) {
      alert('Veuillez remplir tous les champs');
      return;
    }

    const days = parseInt(grantDuration);
    if (isNaN(days) || days <= 0) {
      alert('Durée invalide');
      return;
    }

    try {
      const endDate = new Date();
      endDate.setDate(endDate.getDate() + days);

      // Récupérer l'admin actuel pour logged_by
      const { data: { user: currentUser } } = await supabase.auth.getUser();
      if (!currentUser) {
        alert('Session expirée. Veuillez vous reconnecter.');
        return;
      }

      // Vérifier s'il existe déjà un abonnement
      const { data: existingSub, error: fetchError } = await supabase
        .from('subscriptions')
        .select('*')
        .eq('user_id', selectedUser.id)
        .maybeSingle();

      if (fetchError) {
        console.error('Error fetching subscription:', fetchError);
        alert(`Erreur de récupération: ${fetchError.message}`);
        return;
      }

      if (existingSub) {
        // Mise à jour
        const { error } = await supabase
          .from('subscriptions')
          .update({
            plan: grantPlan,
            status: 'active',
            current_period_end: endDate.toISOString(),
            payment_method: 'manual',
            assigned_by: currentUser.id,
            updated_at: new Date().toISOString()
          })
          .eq('user_id', selectedUser.id);

        if (error) {
          console.error('Error updating subscription:', error);
          alert(`Erreur mise à jour: ${error.message}\n\nDétails: ${JSON.stringify(error)}`);
          return;
        }

        // Ajouter à l'historique
        await supabase
          .from('subscription_history')
          .insert({
            user_id: selectedUser.id,
            subscription_id: existingSub.id,
            action: 'upgraded',
            old_plan: existingSub.plan,
            new_plan: grantPlan,
            old_status: existingSub.status,
            new_status: 'active',
            changed_by: currentUser.id,
            reason: `Mise à jour manuelle par admin - Durée: ${days} jours`
          });
      } else {
        // Création
        const { data: newSub, error } = await supabase
          .from('subscriptions')
          .insert({
            user_id: selectedUser.id,
            plan: grantPlan,
            status: 'active',
            current_period_start: new Date().toISOString(),
            current_period_end: endDate.toISOString(),
            payment_method: 'manual',
            assigned_by: currentUser.id
          })
          .select()
          .single();

        if (error) {
          console.error('Error creating subscription:', error);
          alert(`Erreur création: ${error.message}\n\nDétails: ${JSON.stringify(error)}\n\nAssurez-vous que la migration a été appliquée.`);
          return;
        }

        // Ajouter à l'historique
        if (newSub) {
          await supabase
            .from('subscription_history')
            .insert({
              user_id: selectedUser.id,
              subscription_id: newSub.id,
              action: 'created',
              new_plan: grantPlan,
              new_status: 'active',
              changed_by: currentUser.id,
              reason: `Création manuelle par admin - Durée: ${days} jours`
            });
        }
      }

      // Recharger immédiatement
      await loadAllUsers();

      alert(`✅ Abonnement ${grantPlan.toUpperCase()} accordé avec succès !✅✅ Durée : ${days} jours✅✅ Expire le : ${endDate.toLocaleDateString('fr-FR')}✅✅ Vérifiez le tableau ci-dessous.`);

      setShowGrantModal(false);
      setSelectedUser(null);
      setGrantPlan('pro');
      setGrantDuration('30');
    } catch (err) {
      console.error('Unexpected error:', err);
      alert(`Erreur inattendue: ${err instanceof Error ? err.message : 'Erreur inconnue'}`);
    }
  };

  const openGrantModal = (user: UserWithCredits, type: 'credits' | 'subscription') => {
    setSelectedUser(user);
    setGrantType(type);
    setShowGrantModal(true);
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
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="animate-in slide-in-from-left duration-500">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold mb-2 bg-gradient-to-r from-red-600 to-rose-600 bg-clip-text text-transparent">
              Administration
            </h1>
            <p className="text-slate-600 text-lg">Gestion complète de la plateforme</p>
          </div>
          <Link
            to="/admin/security"
            className="flex items-center gap-2 bg-gradient-to-r from-orange-500 to-red-500 text-white px-6 py-3 rounded-lg font-semibold hover:shadow-lg transition"
          >
            <AlertTriangle className="w-5 h-5" />
            Sécurité des comptes
          </Link>
        </div>
      </div>

      <div className="flex gap-4 border-b border-slate-200">
        <button
          onClick={() => setActiveTab('overview')}
          className={`px-6 py-3 font-semibold transition-all ${
            activeTab === 'overview'
              ? 'border-b-2 border-teal-500 text-teal-600'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Vue d'ensemble
        </button>
        <button
          onClick={() => setActiveTab('users')}
          className={`px-6 py-3 font-semibold transition-all ${
            activeTab === 'users'
              ? 'border-b-2 border-teal-500 text-teal-600'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Gestion des utilisateurs ({allUsers.length})
        </button>
        <button
          onClick={() => setActiveTab('tracking')}
          className={`px-6 py-3 font-semibold transition-all flex items-center gap-2 ${
            activeTab === 'tracking'
              ? 'border-b-2 border-teal-500 text-teal-600'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <MapPin className="w-5 h-5" />
          Suivi GPS ({trackingMissions.length})
        </button>
        <Link
          to="/admin/support"
          className={`px-6 py-3 font-semibold transition-all flex items-center gap-2 text-slate-600 hover:text-slate-900`}
        >
          <MessageCircle className="w-5 h-5" />
          Support ({supportCount})
        </Link>
      </div>

      {activeTab === 'overview' ? (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 animate-in slide-in-from-bottom duration-700">
            <div className="bg-white border border-blue-200 rounded-xl p-6 hover:shadow-lg transition-all duration-300 hover:-translate-y-1">
              <div className="flex items-center justify-between mb-3">
                <div className="p-3 bg-blue-100 rounded-lg">
                  <Users className="w-6 h-6 text-blue-600" />
                </div>
                <span className="text-3xl font-bold text-blue-600">{statistics?.total_users || 0}</span>
              </div>
              <p className="text-sm font-semibold text-blue-900">Utilisateurs</p>
            </div>

            <div className="bg-white border border-teal-200 rounded-xl p-6 hover:shadow-lg transition-all duration-300 hover:-translate-y-1">
              <div className="flex items-center justify-between mb-3">
                <div className="p-3 bg-teal-100 rounded-lg">
                  <Truck className="w-6 h-6 text-teal-600" />
                </div>
                <span className="text-3xl font-bold text-teal-600">{statistics?.total_missions || 0}</span>
              </div>
              <p className="text-sm font-semibold text-teal-900">Missions totales</p>
            </div>

            <div className="bg-white border border-green-200 rounded-xl p-6 hover:shadow-lg transition-all duration-300 hover:-translate-y-1">
              <div className="flex items-center justify-between mb-3">
                <div className="p-3 bg-green-100 rounded-lg">
                  <DollarSign className="w-6 h-6 text-green-600" />
                </div>
                <span className="text-3xl font-bold text-green-600">
                  {statistics?.total_revenue.toLocaleString('fr-FR', { maximumFractionDigits: 0 })}€
                </span>
              </div>
              <p className="text-sm font-semibold text-green-900">Revenus totaux</p>
            </div>

            <div className="bg-white border border-amber-200 rounded-xl p-6 hover:shadow-lg transition-all duration-300 hover:-translate-y-1">
              <div className="flex items-center justify-between mb-3">
                <div className="p-3 bg-amber-100 rounded-lg">
                  <CreditCard className="w-6 h-6 text-amber-600" />
                </div>
                <span className="text-3xl font-bold text-amber-600">{statistics?.total_credits_distributed || 0}</span>
              </div>
              <p className="text-sm font-semibold text-amber-900">Crédits distribués</p>
            </div>

            <div className="bg-white border border-purple-200 rounded-xl p-6 hover:shadow-lg transition-all duration-300 hover:-translate-y-1">
              <div className="flex items-center justify-between mb-3">
                <div className="p-3 bg-purple-100 rounded-lg">
                  <TrendingUp className="w-6 h-6 text-purple-600" />
                </div>
                <span className="text-3xl font-bold text-purple-600">{statistics?.missions_in_progress || 0}</span>
              </div>
              <p className="text-sm font-semibold text-purple-900">Missions en cours</p>
            </div>

            <div className="bg-white border border-pink-200 rounded-xl p-6 hover:shadow-lg transition-all duration-300 hover:-translate-y-1">
              <div className="flex items-center justify-between mb-3">
                <div className="p-3 bg-pink-100 rounded-lg">
                  <Package className="w-6 h-6 text-pink-600" />
                </div>
                <span className="text-3xl font-bold text-pink-600">{statistics?.missions_completed || 0}</span>
              </div>
              <p className="text-sm font-semibold text-pink-900">Missions terminées</p>
            </div>

            <div className="bg-white border border-indigo-200 rounded-xl p-6 hover:shadow-lg transition-all duration-300 hover:-translate-y-1">
              <div className="flex items-center justify-between mb-3">
                <div className="p-3 bg-indigo-100 rounded-lg">
                  <ShoppingCart className="w-6 h-6 text-indigo-600" />
                </div>
                <span className="text-3xl font-bold text-indigo-600">{statistics?.total_transactions || 0}</span>
              </div>
              <p className="text-sm font-semibold text-indigo-900">Transactions</p>
            </div>

            <div className="bg-white border border-cyan-200 rounded-xl p-6 hover:shadow-lg transition-all duration-300 hover:-translate-y-1">
              <div className="flex items-center justify-between mb-3">
                <div className="p-3 bg-cyan-100 rounded-lg">
                  <UserCheck className="w-6 h-6 text-cyan-600" />
                </div>
                <span className="text-3xl font-bold text-cyan-600">{statistics?.total_contacts || 0}</span>
              </div>
              <p className="text-sm font-semibold text-cyan-900">Contacts</p>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm animate-in slide-in-from-left duration-700">
            <h2 className="text-xl font-bold mb-4 flex items-center gap-3 text-slate-900">
              <Package className="w-6 h-6 text-purple-600" />
              Répartition des Abonnements
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="text-center p-4 bg-purple-50 rounded-lg border border-purple-200">
                <div className="text-3xl font-bold text-purple-600">
                  {allUsers.filter(u => u.subscription?.plan === 'business' && u.subscription.status === 'active').length}
                </div>
                <div className="text-sm font-semibold text-purple-900 mt-2">BUSINESS</div>
              </div>
              <div className="text-center p-4 bg-blue-50 rounded-lg border border-blue-200">
                <div className="text-3xl font-bold text-blue-600">
                  {allUsers.filter(u => u.subscription?.plan === 'pro' && u.subscription.status === 'active').length}
                </div>
                <div className="text-sm font-semibold text-blue-900 mt-2">PRO</div>
              </div>
              <div className="text-center p-4 bg-gray-50 rounded-lg border border-gray-200">
                <div className="text-3xl font-bold text-gray-600">
                  {allUsers.filter(u => u.subscription?.plan === 'free' && u.subscription.status === 'active').length}
                </div>
                <div className="text-sm font-semibold text-gray-900 mt-2">FREE</div>
              </div>
              <div className="text-center p-4 bg-red-50 rounded-lg border border-red-200">
                <div className="text-3xl font-bold text-red-600">
                  {allUsers.filter(u => !u.subscription || u.subscription.status !== 'active').length}
                </div>
                <div className="text-sm font-semibold text-red-900 mt-2">SANS ABN.</div>
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm animate-in slide-in-from-right duration-700">
            <h2 className="text-xl font-bold mb-4 flex items-center gap-3 text-slate-900">
              <ShoppingCart className="w-6 h-6 text-green-600" />
              Transactions récentes
            </h2>
            <div className="space-y-3">
              {recentTransactions.map((transaction, index) => (
                <div
                  key={transaction.id}
                  style={{ animationDelay: `${index * 50}ms` }}
                  className="flex items-center justify-between p-3 bg-slate-50 rounded-lg hover:bg-slate-100 transition animate-in slide-in-from-bottom"
                >
                  <div>
                    <p className="font-semibold text-slate-900">{Array.isArray(transaction.profiles) ? transaction.profiles[0]?.email : transaction.profiles?.email}</p>
                    <p className="text-sm text-slate-600">{transaction.credits} crédits</p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-green-600">{Number(transaction.amount).toFixed(2)}€</p>
                    <span
                      className={`inline-block px-2 py-1 text-xs font-bold rounded-full ${
                        transaction.payment_status === 'paid'
                          ? 'bg-green-100 text-green-700'
                          : transaction.payment_status === 'pending'
                          ? 'bg-amber-100 text-amber-700'
                          : 'bg-red-100 text-red-700'
                      }`}
                    >
                      {transaction.payment_status.toUpperCase()}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      ) : activeTab === 'users' ? (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <div className="flex items-center gap-4 mb-6">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Rechercher par email, nom ou entreprise..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
                />
              </div>
              <select
                value={subscriptionFilter}
                onChange={(e) => setSubscriptionFilter(e.target.value as any)}
                className="px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500 bg-white"
              >
                <option value="all">Tous les abonnements</option>
                <option value="business">BUSINESS</option>
                <option value="pro">PRO</option>
                <option value="free">FREE</option>
                <option value="none">Sans abonnement</option>
              </select>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-slate-200">
                    <th className="text-left py-3 px-4 font-semibold text-slate-700">Utilisateur</th>
                    <th className="text-left py-3 px-4 font-semibold text-slate-700">Type</th>
                    <th className="text-left py-3 px-4 font-semibold text-slate-700">Crédits</th>
                    <th className="text-left py-3 px-4 font-semibold text-slate-700">Abonnement</th>
                    <th className="text-left py-3 px-4 font-semibold text-slate-700">Statut</th>
                    <th className="text-left py-3 px-4 font-semibold text-slate-700">Date</th>
                    <th className="text-right py-3 px-4 font-semibold text-slate-700">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredUsers.map((user) => (
                    <tr key={user.id} className="border-b border-slate-100 hover:bg-slate-50 transition">
                      <td className="py-4 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-gradient-to-br from-teal-500 to-blue-500 rounded-full flex items-center justify-center text-white font-bold">
                            {user.email?.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <p className="font-semibold text-slate-900">{user.full_name || 'N/A'}</p>
                            <p className="text-sm text-slate-600">{user.email}</p>
                            {user.company_name && (
                              <p className="text-xs text-slate-500">{user.company_name}</p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-4">
                        <span className="inline-block px-2 py-1 text-xs font-semibold rounded-full bg-blue-100 text-blue-700">
                          {user.user_type || 'client'}
                        </span>
                      </td>
                      <td className="py-4 px-4">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-slate-900">
                            {user.credits?.balance || 0}
                          </span>
                          <button
                            onClick={() => openGrantModal(user, 'credits')}
                            className="p-1 hover:bg-amber-100 rounded transition"
                            title="Ajouter des crédits"
                          >
                            <Plus className="w-4 h-4 text-amber-600" />
                          </button>
                        </div>
                      </td>
                      <td className="py-4 px-4">
                        {user.subscription ? (
                          <div className="flex flex-col gap-1">
                            <div className="flex items-center gap-2">
                              <span className={`inline-block px-3 py-1 text-xs font-bold rounded-full ${
                                user.subscription.plan === 'business'
                                  ? 'bg-purple-100 text-purple-700'
                                  : user.subscription.plan === 'pro'
                                  ? 'bg-blue-100 text-blue-700'
                                  : 'bg-gray-100 text-gray-700'
                              }`}>
                                {user.subscription.plan?.toUpperCase() || 'FREE'}
                              </span>
                              <span className={`inline-block px-2 py-1 text-xs font-semibold rounded ${
                                user.subscription.status === 'active'
                                  ? 'bg-green-100 text-green-700'
                                  : 'bg-red-100 text-red-700'
                              }`}>
                                {user.subscription.status === 'active' ? '✓ Actif' : '✗ Inactif'}
                              </span>
                              <button
                                onClick={() => openGrantModal(user, 'subscription')}
                                className="p-1 hover:bg-teal-100 rounded transition"
                                title="Gérer l'abonnement"
                              >
                                <Gift className="w-4 h-4 text-teal-600" />
                              </button>
                            </div>
                            {user.subscription.current_period_end && (
                              <div className="text-xs text-gray-500">
                                Expire: {new Date(user.subscription.current_period_end).toLocaleDateString('fr-FR', {
                                  day: '2-digit',
                                  month: 'short',
                                  year: 'numeric'
                                })}
                                {(() => {
                                  const daysLeft = Math.ceil((new Date(user.subscription.current_period_end).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
                                  return daysLeft > 0
                                    ? ` (${daysLeft}j restants)`
                                    : ' (Expiré)';
                                })()}
                              </div>
                            )}
                          </div>
                        ) : (
                          <button
                            onClick={() => openGrantModal(user, 'subscription')}
                            className="flex items-center gap-1 text-sm text-teal-600 hover:text-teal-700 font-semibold"
                          >
                            <Plus className="w-4 h-4" />
                            Aucun abonnement
                          </button>
                        )}
                      </td>
                      <td className="py-4 px-4">
                        <div className="flex gap-2 flex-wrap">
                          {user.is_admin && (
                            <span className="inline-block px-2 py-1 text-xs font-bold rounded-full bg-red-100 text-red-700">
                              ADMIN
                            </span>
                          )}
                          {user.is_verified && (
                            <span className="inline-block px-2 py-1 text-xs font-bold rounded-full bg-green-100 text-green-700">
                              VÉRIFIÉ
                            </span>
                          )}
                          {user.banned && (
                            <span className="inline-block px-2 py-1 text-xs font-bold rounded-full bg-orange-100 text-orange-700" title={user.ban_reason || 'Banni'}>
                              BANNI
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-4 px-4 text-sm text-slate-600">
                        {new Date(user.created_at).toLocaleDateString('fr-FR')}
                      </td>
                      <td className="py-4 px-4">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => handleToggleAdmin(user.id, user.is_admin)}
                            className={`p-2 rounded-lg transition ${
                              user.is_admin
                                ? 'bg-red-100 text-red-600 hover:bg-red-200'
                                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                            }`}
                            title={user.is_admin ? 'Retirer admin' : 'Promouvoir admin'}
                          >
                            <Shield className="w-4 h-4" />
                          </button>

                          <button
                            onClick={() => handleToggleVerification(user.id, user.is_verified)}
                            className={`p-2 rounded-lg transition ${
                              user.is_verified
                                ? 'bg-green-100 text-green-600 hover:bg-green-200'
                                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                            }`}
                            title={user.is_verified ? 'Retirer vérification' : 'Vérifier'}
                          >
                            {user.is_verified ? <CheckCircle className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
                          </button>

                          <button
                            onClick={() => handleBanUser(user.id, user.email, user.banned || false)}
                            className={`p-2 rounded-lg transition ${
                              user.banned
                                ? 'bg-orange-100 text-orange-600 hover:bg-orange-200'
                                : 'bg-yellow-100 text-yellow-600 hover:bg-yellow-200'
                            }`}
                            title={user.banned ? 'Débannir' : 'Bannir l\'utilisateur'}
                          >
                            <AlertTriangle className="w-4 h-4" />
                          </button>

                          <button
                            onClick={() => handleDeleteUser(user.id, user.email)}
                            className="p-2 bg-red-100 text-red-600 hover:bg-red-200 rounded-lg transition"
                            title="Supprimer définitivement l'utilisateur"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : activeTab === 'tracking' ? (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <h2 className="text-xl font-bold mb-6 flex items-center gap-3 text-slate-900">
              <MapPin className="w-6 h-6 text-teal-600" />
              Missions en cours avec tracking GPS
            </h2>

            {trackingMissions.length === 0 ? (
              <div className="text-center py-12">
                <Navigation className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                <p className="text-slate-500 text-lg font-semibold">Aucune mission active</p>
                <p className="text-slate-400 text-sm">Les missions en cours apparaîtront ici</p>
              </div>
            ) : (
              <div className="space-y-4">
                {trackingMissions.map((mission) => (
                  <div
                    key={mission.id}
                    className="bg-slate-50 border border-slate-200 rounded-xl p-6 hover:shadow-md transition-all"
                  >
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex-1">
                        <h3 className="text-lg font-bold text-slate-900 mb-2">{mission.title}</h3>
                        <div className="space-y-2">
                          <div className="flex items-start gap-2 text-sm">
                            <MapPin className="w-4 h-4 text-green-600 mt-0.5 flex-shrink-0" />
                            <div>
                              <p className="font-semibold text-slate-700">Départ</p>
                              <p className="text-slate-600">{mission.departure_address}</p>
                            </div>
                          </div>
                          <div className="flex items-start gap-2 text-sm">
                            <MapPin className="w-4 h-4 text-red-600 mt-0.5 flex-shrink-0" />
                            <div>
                              <p className="font-semibold text-slate-700">Arrivée</p>
                              <p className="text-slate-600">{mission.arrival_address}</p>
                            </div>
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <span
                          className={`inline-block px-3 py-1 text-xs font-bold rounded-full ${
                            mission.status === 'in_progress'
                              ? 'bg-green-100 text-green-700'
                              : mission.status === 'pending'
                              ? 'bg-amber-100 text-amber-700'
                              : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {mission.status === 'in_progress' ? 'En cours' : mission.status === 'pending' ? 'En attente' : mission.status}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-4 border-t border-slate-200">
                      <div className="flex items-center gap-6 text-sm">
                        <div>
                          <p className="text-slate-500 text-xs">Client</p>
                          <p className="font-semibold text-slate-900">
                            {mission.profiles?.full_name || mission.profiles?.email || 'N/A'}
                          </p>
                        </div>
                        {mission.contacts && (
                          <div>
                            <p className="text-slate-500 text-xs">Chauffeur</p>
                            <p className="font-semibold text-slate-900">
                              {mission.contacts.first_name} {mission.contacts.last_name}
                            </p>
                          </div>
                        )}
                        {mission.scheduled_date && (
                          <div>
                            <p className="text-slate-500 text-xs">Date prévue</p>
                            <p className="font-semibold text-slate-900">
                              {new Date(mission.scheduled_date).toLocaleDateString('fr-FR')}
                            </p>
                          </div>
                        )}
                      </div>

                      <Link
                        to={`/tracking/${mission.id}`}
                        className="flex items-center gap-2 bg-gradient-to-r from-teal-500 to-blue-500 text-white px-6 py-2 rounded-lg font-semibold hover:shadow-lg transition-all hover:-translate-y-0.5"
                      >
                        <Navigation className="w-4 h-4" />
                        Voir tracking
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : null}

      {showGrantModal && selectedUser && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl">
            <h3 className="text-2xl font-bold mb-4 text-slate-900">
              {grantType === 'credits' ? 'Ajouter des crédits' : 'Gérer l\'abonnement'}
            </h3>

            <div className="mb-4 p-4 bg-slate-50 rounded-lg">
              <p className="text-sm text-slate-600">Utilisateur</p>
              <p className="font-semibold text-slate-900">{selectedUser.email}</p>
            </div>

            {grantType === 'credits' ? (
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">
                    Nombre de crédits
                  </label>
                  <input
                    type="number"
                    value={grantAmount}
                    onChange={(e) => setGrantAmount(e.target.value)}
                    min="1"
                    placeholder="100"
                    className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">
                    Plan
                  </label>
                  <select
                    value={grantPlan}
                    onChange={(e) => setGrantPlan(e.target.value)}
                    className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
                  >
                    {shopPlans.map(plan => (
                      <option key={plan.name} value={plan.name}>
                        {plan.name.charAt(0).toUpperCase() + plan.name.slice(1)} - {plan.credits_amount} crédits ({plan.price}€)
                        {plan.name === 'pro' ? ' ⭐' : ''}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">
                    Durée (jours)
                  </label>
                  <input
                    type="number"
                    value={grantDuration}
                    onChange={(e) => setGrantDuration(e.target.value)}
                    min="1"
                    placeholder="30"
                    className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
                  />
                </div>
              </div>
            )}

            <div className="flex gap-3 mt-6">
              <button
                onClick={() => {
                  setShowGrantModal(false);
                  setSelectedUser(null);
                  setGrantAmount('');
                }}
                className="flex-1 px-4 py-3 bg-slate-200 text-slate-700 font-semibold rounded-lg hover:bg-slate-300 transition"
              >
                Annuler
              </button>
              <button
                onClick={grantType === 'credits' ? handleGrantCredits : handleGrantSubscription}
                className="flex-1 px-4 py-3 bg-gradient-to-r from-teal-500 to-blue-500 text-white font-semibold rounded-lg hover:from-teal-600 hover:to-blue-600 transition"
              >
                Confirmer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
