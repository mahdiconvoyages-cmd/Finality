import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  StatusBar,
  ActivityIndicator,
  TextInput,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

const { width } = Dimensions.get('window');

// Types (simplifiés pour le mobile)
interface Invoice {
  id: string;
  invoice_number: string;
  invoice_date: string;
  due_date: string;
  status: 'draft' | 'sent' | 'paid' | 'overdue' | 'cancelled';
  subtotal_ht: number;
  vat_amount: number;
  total_ttc: number;
  client: {
    is_company: boolean;
    company_name?: string;
    first_name?: string;
    last_name?: string;
  };
}

interface Quote {
  id: string;
  quote_number: string;
  quote_date: string;
  validity_date: string;
  status: 'draft' | 'sent' | 'accepted' | 'rejected' | 'expired' | 'cancelled';
  subtotal_ht: number;
  vat_amount: number;
  total_ttc: number;
  client: {
    is_company: boolean;
    company_name?: string;
    first_name?: string;
    last_name?: string;
  };
}

const FacturationScreenComplete = ({ navigation }: any) => {
  const [activeTab, setActiveTab] = useState<'invoices' | 'quotes' | 'stats'>('stats');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [isLoading, setIsLoading] = useState(false);

  // Données de démonstration
  const demoInvoices: Invoice[] = [
    {
      id: '1',
      invoice_number: 'FA2025-001',
      invoice_date: '2025-01-15',
      due_date: '2025-02-15',
      status: 'paid',
      subtotal_ht: 500,
      vat_amount: 100,
      total_ttc: 600,
      client: { is_company: true, company_name: 'AutoPlus SAS' },
    },
    {
      id: '2',
      invoice_number: 'FA2025-002',
      invoice_date: '2025-01-20',
      due_date: '2025-02-20',
      status: 'sent',
      subtotal_ht: 1200,
      vat_amount: 240,
      total_ttc: 1440,
      client: { is_company: false, first_name: 'Jean', last_name: 'Dupont' },
    },
    {
      id: '3',
      invoice_number: 'FA2025-003',
      invoice_date: '2025-01-25',
      due_date: '2025-02-25',
      status: 'overdue',
      subtotal_ht: 800,
      vat_amount: 160,
      total_ttc: 960,
      client: { is_company: true, company_name: 'Transport Express' },
    },
  ];

  const demoQuotes: Quote[] = [
    {
      id: '1',
      quote_number: 'DV2025-001',
      quote_date: '2025-01-10',
      validity_date: '2025-02-10',
      status: 'accepted',
      subtotal_ht: 750,
      vat_amount: 150,
      total_ttc: 900,
      client: { is_company: true, company_name: 'LogiTrans' },
    },
    {
      id: '2',
      quote_number: 'DV2025-002',
      quote_date: '2025-01-18',
      validity_date: '2025-02-18',
      status: 'sent',
      subtotal_ht: 1500,
      vat_amount: 300,
      total_ttc: 1800,
      client: { is_company: false, first_name: 'Marie', last_name: 'Martin' },
    },
  ];

  // Statistiques
  const stats = useMemo(() => {
    const totalRevenue = demoInvoices
      .filter((i) => i.status === 'paid')
      .reduce((sum, i) => sum + i.total_ttc, 0);
    const pendingAmount = demoInvoices
      .filter((i) => i.status === 'sent' || i.status === 'overdue')
      .reduce((sum, i) => sum + i.total_ttc, 0);

    return {
      totalRevenue,
      pendingAmount,
      paidCount: demoInvoices.filter((i) => i.status === 'paid').length,
      pendingCount: demoInvoices.filter((i) => i.status === 'sent' || i.status === 'overdue').length,
      totalInvoices: demoInvoices.length,
      totalQuotes: demoQuotes.length,
      acceptedQuotes: demoQuotes.filter((q) => q.status === 'accepted').length,
    };
  }, []);

  const statusConfig = {
    draft: { label: 'Brouillon', color: '#64748b', bg: '#64748b15' },
    sent: { label: 'Envoyée', color: '#14b8a6', bg: '#14b8a615' },
    paid: { label: 'Payée', color: '#10b981', bg: '#10b98115' },
    overdue: { label: 'En retard', color: '#f59e0b', bg: '#f59e0b15' },
    cancelled: { label: 'Annulée', color: '#ef4444', bg: '#ef444415' },
    accepted: { label: 'Accepté', color: '#10b981', bg: '#10b98115' },
    rejected: { label: 'Refusé', color: '#ef4444', bg: '#ef444415' },
    expired: { label: 'Expiré', color: '#94a3b8', bg: '#94a3b815' },
  };

  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(amount);

  const formatDate = (dateString: string) =>
    new Date(dateString).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });

  const renderStatCard = (title: string, value: string | number, subtitle: string, icon: any, gradient: readonly [string, string]) => (
    <View style={styles.statCard}>
      <LinearGradient colors={gradient as any} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.statCardGradient}>
        <View style={styles.statIcon}>
          <MaterialCommunityIcons name={icon} size={28} color="white" />
        </View>
        <Text style={styles.statValue}>{value}</Text>
        <Text style={styles.statTitle}>{title}</Text>
        <Text style={styles.statSubtitle}>{subtitle}</Text>
      </LinearGradient>
    </View>
  );

  const renderInvoiceCard = (invoice: Invoice) => {
    const statusInfo = statusConfig[invoice.status];
    const clientName = invoice.client.is_company
      ? invoice.client.company_name
      : `${invoice.client.first_name} ${invoice.client.last_name}`;

    return (
      <TouchableOpacity
        key={invoice.id}
        style={styles.documentCard}
        onPress={() => Alert.alert('Facture', `Détails de ${invoice.invoice_number}`)}
        activeOpacity={0.7}
      >
        <View style={styles.cardHeader}>
          <View style={styles.cardHeaderLeft}>
            <LinearGradient colors={['#10b981', '#22c55e']} style={styles.docIcon}>
              <MaterialCommunityIcons name="file-document" size={20} color="white" />
            </LinearGradient>
            <View style={styles.cardHeaderInfo}>
              <Text style={styles.docNumber}>{invoice.invoice_number}</Text>
              <Text style={styles.docClient} numberOfLines={1}>
                {clientName}
              </Text>
            </View>
          </View>
          <View style={[styles.statusBadge, { backgroundColor: statusInfo.bg }]}>
            <Text style={[styles.statusText, { color: statusInfo.color }]}>{statusInfo.label}</Text>
          </View>
        </View>

        <View style={styles.cardBody}>
          <View style={styles.amountSection}>
            <Text style={styles.amountLabel}>Total TTC</Text>
            <Text style={styles.amountValue}>{formatCurrency(invoice.total_ttc)}</Text>
            <Text style={styles.amountDetails}>
              HT: {formatCurrency(invoice.subtotal_ht)} • TVA: {formatCurrency(invoice.vat_amount)}
            </Text>
          </View>

          <View style={styles.dateSection}>
            <View style={styles.dateRow}>
              <Feather name="calendar" size={14} color="#64748b" />
              <Text style={styles.dateText}>Émise le {formatDate(invoice.invoice_date)}</Text>
            </View>
            <View style={styles.dateRow}>
              <Feather name="clock" size={14} color="#64748b" />
              <Text style={styles.dateText}>Échéance {formatDate(invoice.due_date)}</Text>
            </View>
          </View>
        </View>

        <View style={styles.cardFooter}>
          <TouchableOpacity style={styles.actionButton}>
            <Feather name="eye" size={16} color="#3b82f6" />
            <Text style={styles.actionButtonText}>Voir</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionButton}>
            <Feather name="download" size={16} color="#3b82f6" />
            <Text style={styles.actionButtonText}>PDF</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionButton}>
            <Feather name="send" size={16} color="#3b82f6" />
            <Text style={styles.actionButtonText}>Envoyer</Text>
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    );
  };

  const renderQuoteCard = (quote: Quote) => {
    const statusInfo = statusConfig[quote.status];
    const clientName = quote.client.is_company
      ? quote.client.company_name
      : `${quote.client.first_name} ${quote.client.last_name}`;

    return (
      <TouchableOpacity
        key={quote.id}
        style={styles.documentCard}
        onPress={() => Alert.alert('Devis', `Détails de ${quote.quote_number}`)}
        activeOpacity={0.7}
      >
        <View style={styles.cardHeader}>
          <View style={styles.cardHeaderLeft}>
            <LinearGradient colors={['#14b8a6', '#06b6d4']} style={styles.docIcon}>
              <MaterialCommunityIcons name="file-document-outline" size={20} color="white" />
            </LinearGradient>
            <View style={styles.cardHeaderInfo}>
              <Text style={styles.docNumber}>{quote.quote_number}</Text>
              <Text style={styles.docClient} numberOfLines={1}>
                {clientName}
              </Text>
            </View>
          </View>
          <View style={[styles.statusBadge, { backgroundColor: statusInfo.bg }]}>
            <Text style={[styles.statusText, { color: statusInfo.color }]}>{statusInfo.label}</Text>
          </View>
        </View>

        <View style={styles.cardBody}>
          <View style={styles.amountSection}>
            <Text style={styles.amountLabel}>Total TTC</Text>
            <Text style={styles.amountValue}>{formatCurrency(quote.total_ttc)}</Text>
            <Text style={styles.amountDetails}>
              HT: {formatCurrency(quote.subtotal_ht)} • TVA: {formatCurrency(quote.vat_amount)}
            </Text>
          </View>

          <View style={styles.dateSection}>
            <View style={styles.dateRow}>
              <Feather name="calendar" size={14} color="#64748b" />
              <Text style={styles.dateText}>Émis le {formatDate(quote.quote_date)}</Text>
            </View>
            <View style={styles.dateRow}>
              <Feather name="check-circle" size={14} color="#64748b" />
              <Text style={styles.dateText}>Valable jusqu'au {formatDate(quote.validity_date)}</Text>
            </View>
          </View>
        </View>

        <View style={styles.cardFooter}>
          <TouchableOpacity style={styles.actionButton}>
            <Feather name="eye" size={16} color="#14b8a6" />
            <Text style={[styles.actionButtonText, { color: '#14b8a6' }]}>Voir</Text>
          </TouchableOpacity>
          {quote.status === 'accepted' && (
            <TouchableOpacity style={[styles.actionButton, styles.actionButtonPrimary]}>
              <Feather name="file-plus" size={16} color="white" />
              <Text style={[styles.actionButtonText, { color: 'white' }]}>Convertir</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity style={styles.actionButton}>
            <Feather name="download" size={16} color="#14b8a6" />
            <Text style={[styles.actionButtonText, { color: '#14b8a6' }]}>PDF</Text>
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar barStyle="light-content" backgroundColor="#0b1220" />

      {/* Header */}
      <View style={styles.header}>
        <LinearGradient colors={['#0b1220', '#1e293b']} style={styles.headerGradient}>
          <View style={styles.headerTop}>
            <View style={styles.headerLeft}>
              <LinearGradient colors={['#10b981', '#22c55e']} style={styles.headerIcon}>
                <MaterialCommunityIcons name="receipt" size={28} color="white" />
              </LinearGradient>
              <View>
                <Text style={styles.headerTitle}>Facturation</Text>
                <Text style={styles.headerSubtitle}>Gestion complète</Text>
              </View>
            </View>

            <TouchableOpacity style={styles.addButton}>
              <LinearGradient colors={['#3b82f6', '#8b5cf6']} style={styles.addButtonGradient}>
                <Feather name="plus" size={20} color="white" />
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </LinearGradient>
      </View>

      {/* Tabs */}
      <View style={styles.tabsContainer}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'stats' && styles.tabActive]}
          onPress={() => setActiveTab('stats')}
        >
          <MaterialCommunityIcons
            name="chart-box"
            size={18}
            color={activeTab === 'stats' ? '#10b981' : '#64748b'}
          />
          <Text style={[styles.tabText, activeTab === 'stats' && styles.tabTextActive]}>Statistiques</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tab, activeTab === 'invoices' && styles.tabActive]}
          onPress={() => setActiveTab('invoices')}
        >
          <MaterialCommunityIcons
            name="file-document"
            size={18}
            color={activeTab === 'invoices' ? '#10b981' : '#64748b'}
          />
          <Text style={[styles.tabText, activeTab === 'invoices' && styles.tabTextActive]}>
            Factures ({stats.totalInvoices})
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tab, activeTab === 'quotes' && styles.tabActive]}
          onPress={() => setActiveTab('quotes')}
        >
          <MaterialCommunityIcons
            name="file-document-outline"
            size={18}
            color={activeTab === 'quotes' ? '#10b981' : '#64748b'}
          />
          <Text style={[styles.tabText, activeTab === 'quotes' && styles.tabTextActive]}>
            Devis ({stats.totalQuotes})
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Statistiques */}
        {activeTab === 'stats' && (
          <View style={styles.statsContent}>
            <View style={styles.statsGrid}>
              {renderStatCard(
                'Chiffre d\'affaires',
                formatCurrency(stats.totalRevenue),
                'Factures payées',
                'trending-up',
                ['#10b981', '#22c55e']
              )}
              {renderStatCard(
                'En attente',
                formatCurrency(stats.pendingAmount),
                `${stats.pendingCount} facture(s)`,
                'clock-outline',
                ['#f59e0b', '#fb923c']
              )}
            </View>

            <View style={styles.statsGrid}>
              {renderStatCard('Factures payées', stats.paidCount, 'Total payées', 'check-circle', [
                '#3b82f6',
                '#6366f1',
              ])}
              {renderStatCard('Devis acceptés', stats.acceptedQuotes, `/${stats.totalQuotes} devis`, 'file-check', [
                '#14b8a6',
                '#06b6d4',
              ])}
            </View>

            {/* Actions rapides */}
            <View style={styles.quickActions}>
              <Text style={styles.sectionTitle}>Actions rapides</Text>

              <TouchableOpacity style={styles.quickActionCard}>
                <LinearGradient colors={['#10b981', '#22c55e']} style={styles.quickActionGradient}>
                  <MaterialCommunityIcons name="file-document-plus" size={32} color="white" />
                  <Text style={styles.quickActionTitle}>Nouvelle facture</Text>
                  <Text style={styles.quickActionDesc}>Créer une facture légale</Text>
                </LinearGradient>
              </TouchableOpacity>

              <TouchableOpacity style={styles.quickActionCard}>
                <LinearGradient colors={['#14b8a6', '#06b6d4']} style={styles.quickActionGradient}>
                  <MaterialCommunityIcons name="file-document-edit" size={32} color="white" />
                  <Text style={styles.quickActionTitle}>Nouveau devis</Text>
                  <Text style={styles.quickActionDesc}>Créer un devis légal</Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Liste des factures */}
        {activeTab === 'invoices' && (
          <View style={styles.listContent}>
            <View style={styles.searchBar}>
              <Feather name="search" size={18} color="#64748b" style={styles.searchIcon} />
              <TextInput
                style={styles.searchInput}
                placeholder="Rechercher une facture..."
                placeholderTextColor="#64748b"
                value={searchQuery}
                onChangeText={setSearchQuery}
              />
            </View>

            <View style={styles.documentsList}>{demoInvoices.map(renderInvoiceCard)}</View>
          </View>
        )}

        {/* Liste des devis */}
        {activeTab === 'quotes' && (
          <View style={styles.listContent}>
            <View style={styles.searchBar}>
              <Feather name="search" size={18} color="#64748b" style={styles.searchIcon} />
              <TextInput
                style={styles.searchInput}
                placeholder="Rechercher un devis..."
                placeholderTextColor="#64748b"
                value={searchQuery}
                onChangeText={setSearchQuery}
              />
            </View>

            <View style={styles.documentsList}>{demoQuotes.map(renderQuoteCard)}</View>
          </View>
        )}

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0b1220',
  },
  header: {
    backgroundColor: '#0b1220',
  },
  headerGradient: {
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  headerIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: 'white',
  },
  headerSubtitle: {
    fontSize: 13,
    color: '#64748b',
    marginTop: 2,
  },
  addButton: {
    borderRadius: 10,
    overflow: 'hidden',
  },
  addButtonGradient: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabsContainer: {
    flexDirection: 'row',
    backgroundColor: '#0f172a',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#1e293b',
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 8,
    gap: 6,
  },
  tabActive: {
    backgroundColor: '#10b98115',
  },
  tabText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748b',
  },
  tabTextActive: {
    color: '#10b981',
  },
  content: {
    flex: 1,
  },
  statsContent: {
    padding: 20,
  },
  statsGrid: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12,
  },
  statCard: {
    flex: 1,
    borderRadius: 16,
    overflow: 'hidden',
  },
  statCardGradient: {
    padding: 16,
    minHeight: 140,
  },
  statIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  statValue: {
    fontSize: 24,
    fontWeight: '800',
    color: 'white',
    marginBottom: 4,
  },
  statTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: 'rgba(255,255,255,0.9)',
    marginBottom: 2,
  },
  statSubtitle: {
    fontSize: 11,
    color: 'rgba(255,255,255,0.7)',
  },
  quickActions: {
    marginTop: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: 'white',
    marginBottom: 16,
  },
  quickActionCard: {
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 12,
  },
  quickActionGradient: {
    padding: 20,
    alignItems: 'center',
  },
  quickActionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: 'white',
    marginTop: 12,
    marginBottom: 4,
  },
  quickActionDesc: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.8)',
  },
  listContent: {
    padding: 20,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1e293b',
    borderRadius: 12,
    paddingHorizontal: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#334155',
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 12,
    fontSize: 15,
    color: 'white',
  },
  documentsList: {
    gap: 12,
  },
  documentCard: {
    backgroundColor: '#1e293b',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#334155',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  cardHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  docIcon: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardHeaderInfo: {
    flex: 1,
  },
  docNumber: {
    fontSize: 15,
    fontWeight: '700',
    color: 'white',
    marginBottom: 2,
  },
  docClient: {
    fontSize: 13,
    color: '#94a3b8',
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '600',
  },
  cardBody: {
    marginBottom: 16,
  },
  amountSection: {
    marginBottom: 12,
  },
  amountLabel: {
    fontSize: 11,
    color: '#64748b',
    marginBottom: 4,
  },
  amountValue: {
    fontSize: 24,
    fontWeight: '800',
    color: '#10b981',
    marginBottom: 4,
  },
  amountDetails: {
    fontSize: 12,
    color: '#94a3b8',
  },
  dateSection: {
    gap: 6,
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dateText: {
    fontSize: 12,
    color: '#94a3b8',
  },
  cardFooter: {
    flexDirection: 'row',
    gap: 8,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#334155',
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: '#0f172a',
  },
  actionButtonPrimary: {
    backgroundColor: '#10b981',
  },
  actionButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#3b82f6',
  },
});

export default FacturationScreenComplete;
