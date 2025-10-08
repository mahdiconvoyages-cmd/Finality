import { useEffect, useState } from 'react';
import { Users, Truck, DollarSign, CreditCard, TrendingUp, Package, ShoppingCart, UserCheck } from 'lucide-react';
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
}

interface Transaction {
  id: string;
  amount: number;
  credits: number;
  payment_status: string;
  created_at: string;
  profiles: {
    email: string;
  };
}

export default function Admin() {
  const [statistics, setStatistics] = useState<Statistics | null>(null);
  const [recentUsers, setRecentUsers] = useState<User[]>([]);
  const [recentTransactions, setRecentTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadAdminData();
  }, []);

  const loadAdminData = async () => {
    try {
      await Promise.all([
        loadStatistics(),
        loadRecentUsers(),
        loadRecentTransactions(),
      ]);
    } catch (error) {
      console.error('Error loading admin data:', error);
    } finally {
      setLoading(false);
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
      supabase.from('user_credits').select('credits_balance'),
      supabase.from('contacts').select('*', { count: 'exact', head: true }),
    ]);

    const totalRevenue = revenueData?.reduce((sum, t) => sum + Number(t.amount), 0) || 0;
    const totalCreditsDistributed = creditsData?.reduce((sum, c) => sum + Number(c.credits_balance), 0) || 0;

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

  const loadRecentUsers = async () => {
    const { data, error } = await supabase
      .from('profiles')
      .select('id, email, full_name, created_at, is_admin')
      .order('created_at', { ascending: false })
      .limit(5);

    if (error) throw error;
    setRecentUsers(data || []);
  };

  const loadRecentTransactions = async () => {
    const { data, error } = await supabase
      .from('transactions')
      .select('id, amount, credits, payment_status, created_at, profiles(email)')
      .order('created_at', { ascending: false })
      .limit(5);

    if (error) throw error;
    setRecentTransactions(data || []);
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
        <h1 className="text-4xl font-bold mb-2 bg-gradient-to-r from-red-600 to-rose-600 bg-clip-text text-transparent">
          Administration
        </h1>
        <p className="text-slate-600 text-lg">Vue d'ensemble et gestion de la plateforme</p>
      </div>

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

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm animate-in slide-in-from-left duration-700">
          <h2 className="text-xl font-bold mb-4 flex items-center gap-3 text-slate-900">
            <Users className="w-6 h-6 text-blue-600" />
            Utilisateurs récents
          </h2>
          <div className="space-y-3">
            {recentUsers.map((user, index) => (
              <div
                key={user.id}
                style={{ animationDelay: `${index * 50}ms` }}
                className="flex items-center justify-between p-3 bg-slate-50 rounded-lg hover:bg-slate-100 transition animate-in slide-in-from-bottom"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-indigo-500 rounded-full flex items-center justify-center text-white font-bold">
                    {user.email?.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <p className="font-semibold text-slate-900">{user.full_name || 'Utilisateur'}</p>
                    <p className="text-sm text-slate-600">{user.email}</p>
                  </div>
                </div>
                <div className="text-right">
                  {user.is_admin && (
                    <span className="inline-flex items-center gap-1 px-2 py-1 bg-red-100 text-red-700 text-xs font-bold rounded-full">
                      ADMIN
                    </span>
                  )}
                  <p className="text-xs text-slate-500 mt-1">
                    {new Date(user.created_at).toLocaleDateString('fr-FR')}
                  </p>
                </div>
              </div>
            ))}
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
                  <p className="font-semibold text-slate-900">{transaction.profiles?.email}</p>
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
      </div>
    </div>
  );
}
