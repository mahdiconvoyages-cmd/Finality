import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Dimensions,
  StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useInspectionMissions } from '../hooks/useInspections';

const { width } = Dimensions.get('window');

interface Mission {
  id: string;
  title: string;
  reference: string;
  status: 'pending' | 'in_progress' | 'completed' | 'cancelled';
  departure?: { city: string };
  arrival?: { city: string };
  vehicle?: { brand: string; model: string };
  created_at: string;
  priority?: 'low' | 'medium' | 'high' | 'urgent';
}

export default function InspectionsScreenModern({ navigation }: any) {
  const { missions, isLoading } = useInspectionMissions();
  const [activeView, setActiveView] = useState<'grid' | 'list'>('list');
  const [filterStatus, setFilterStatus] = useState('all');

  const filteredMissions = (missions || []).filter((mission: any) => {
    if (filterStatus === 'all') return true;
    return mission.status === filterStatus;
  });

  const statusConfig = {
    pending: { color: '#f59e0b', bg: '#fef3c7', icon: 'clock-outline', label: 'En attente' },
    in_progress: { color: '#06b6d4', bg: '#cffafe', icon: 'progress-clock', label: 'En cours' },
    completed: { color: '#10b981', bg: '#d1fae5', icon: 'check-circle', label: 'Terminée' },
    cancelled: { color: '#ef4444', bg: '#fee2e2', icon: 'close-circle', label: 'Annulée' },
  };

  const priorityConfig = {
    low: { color: '#94a3b8', label: 'Basse' },
    medium: { color: '#3b82f6', label: 'Moyenne' },
    high: { color: '#f59e0b', label: 'Haute' },
    urgent: { color: '#ef4444', label: 'Urgente' },
  };

  const stats = {
    total: missions?.length || 0,
    pending: (missions || []).filter((m: any) => m.status === 'pending').length,
    in_progress: (missions || []).filter((m: any) => m.status === 'in_progress').length,
    completed: (missions || []).filter((m: any) => m.status === 'completed').length,
  };

  const getActionButton = (mission: Mission) => {
    if (mission.status === 'pending') {
      return {
        label: 'Démarrer départ',
        icon: 'play-circle',
        color: '#10b981',
        gradient: ['#10b981', '#22c55e'] as const,
        action: () => navigation.navigate('InspectionWizard', {
          missionId: mission.id,
          type: 'departure',
          destinationAddress: mission.arrival?.city || '',
          vehicle: mission.vehicle,
          reference: mission.reference,
          arrivalCity: mission.arrival?.city || '',
        }),
      };
    }
    if (mission.status === 'in_progress') {
      return {
        label: 'Démarrer arrivée',
        icon: 'flag-checkered',
        color: '#3b82f6',
        gradient: ['#3b82f6', '#8b5cf6'] as const,
        action: () => navigation.navigate('InspectionWizard', {
          missionId: mission.id,
          type: 'arrival',
          destinationAddress: mission.arrival?.city || '',
          vehicle: mission.vehicle,
          reference: mission.reference,
          arrivalCity: mission.arrival?.city || '',
        }),
      };
    }
    return null;
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <StatusBar barStyle="light-content" backgroundColor="#0b1220" />
        <View style={styles.loadingContainer}>
          <LinearGradient
            colors={['#3b82f6', '#8b5cf6'] as any}
            style={styles.loadingIcon}
          >
            <ActivityIndicator size="large" color="white" />
          </LinearGradient>
          <Text style={styles.loadingText}>Chargement des missions...</Text>
        </View>
      </SafeAreaView>
    );
  }

  const renderStatCard = (title: string, value: number, icon: string, gradient: readonly [string, string]) => (
    <TouchableOpacity style={styles.statCard} activeOpacity={0.7}>
      <LinearGradient
        colors={gradient as any}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.statCardGradient}
      >
        <View style={styles.statIcon}>
          <MaterialCommunityIcons name={icon as any} size={24} color="white" />
        </View>
        <Text style={styles.statValue}>{value}</Text>
        <Text style={styles.statLabel}>{title}</Text>
      </LinearGradient>
    </TouchableOpacity>
  );

  const renderMissionCard = (mission: Mission) => {
    const actionBtn = getActionButton(mission);
    
    return (
      <View key={mission.id} style={styles.missionCardWrapper}>
        <TouchableOpacity
          style={styles.missionCard}
          onPress={() => navigation.navigate('MissionWizard', { missionId: mission.id })}
          activeOpacity={0.9}
        >
          {/* Priority Stripe */}
          {mission.priority && (
            <View
              style={[
                styles.priorityStripe,
                { backgroundColor: priorityConfig[mission.priority].color },
              ]}
            />
          )}

          {/* Card Header */}
          <View style={styles.cardHeader}>
            <View style={styles.cardHeaderLeft}>
              <Text style={styles.missionTitle} numberOfLines={1}>
                {mission.title}
              </Text>
              <Text style={styles.missionReference}>#{mission.reference}</Text>
            </View>

            <View
              style={[
                styles.statusPill,
                { backgroundColor: `${statusConfig[mission.status].color}15` },
              ]}
            >
              <MaterialCommunityIcons
                name={statusConfig[mission.status].icon as any}
                size={12}
                color={statusConfig[mission.status].color}
              />
              <Text
                style={[styles.statusText, { color: statusConfig[mission.status].color }]}
              >
                {statusConfig[mission.status].label}
              </Text>
            </View>
          </View>

          {/* Route Section */}
          <View style={styles.routeSection}>
            <View style={styles.routeContainer}>
              <View style={styles.routePoint}>
                <View style={[styles.locationDot, { backgroundColor: '#10b981' }]}>
                  <View style={styles.locationDotInner} />
                </View>
                <View style={styles.locationInfo}>
                  <Text style={styles.locationLabel}>Départ</Text>
                  <Text style={styles.locationCity} numberOfLines={1}>
                    {mission.departure?.city || 'Non défini'}
                  </Text>
                </View>
              </View>

              <View style={styles.routeLine}>
                <View style={styles.dottedLine} />
                <Feather name="chevron-right" size={16} color="#64748b" />
              </View>

              <View style={styles.routePoint}>
                <View style={[styles.locationDot, { backgroundColor: '#ef4444' }]}>
                  <MaterialCommunityIcons name="map-marker" size={12} color="white" />
                </View>
                <View style={styles.locationInfo}>
                  <Text style={styles.locationLabel}>Arrivée</Text>
                  <Text style={styles.locationCity} numberOfLines={1}>
                    {mission.arrival?.city || 'Non défini'}
                  </Text>
                </View>
              </View>
            </View>
          </View>

          {/* Details Footer */}
          <View style={styles.cardFooter}>
            <View style={styles.footerItem}>
              <MaterialCommunityIcons name="car-outline" size={16} color="#64748b" />
              <Text style={styles.footerText} numberOfLines={1}>
                {mission.vehicle?.brand || 'N/A'} {mission.vehicle?.model || ''}
              </Text>
            </View>

            <View style={styles.footerDivider} />

            <View style={styles.footerItem}>
              <Feather name="calendar" size={14} color="#64748b" />
              <Text style={styles.footerText}>
                {new Date(mission.created_at).toLocaleDateString('fr-FR', {
                  day: 'numeric',
                  month: 'short',
                })}
              </Text>
            </View>

            <View style={styles.footerArrow}>
              <Feather name="chevron-right" size={18} color="#3b82f6" />
            </View>
          </View>
        </TouchableOpacity>

        {/* Action Button */}
        {actionBtn && (
          <TouchableOpacity
            style={styles.actionButton}
            onPress={actionBtn.action}
            activeOpacity={0.8}
          >
            <LinearGradient
              colors={actionBtn.gradient as any}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.actionButtonGradient}
            >
              <MaterialCommunityIcons name={actionBtn.icon as any} size={20} color="white" />
              <Text style={styles.actionButtonText}>{actionBtn.label}</Text>
              <Feather name="arrow-right" size={18} color="white" />
            </LinearGradient>
          </TouchableOpacity>
        )}
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar barStyle="light-content" backgroundColor="#0b1220" />

      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <LinearGradient
            colors={['#3b82f6', '#8b5cf6'] as any}
            style={styles.headerIcon}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            <MaterialCommunityIcons name="clipboard-text" size={28} color="white" />
          </LinearGradient>
          <View>
            <Text style={styles.headerTitle}>Missions d'inspection</Text>
            <Text style={styles.headerSubtitle}>{stats.total} mission{stats.total > 1 ? 's' : ''}</Text>
          </View>
        </View>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <TouchableOpacity onPress={() => navigation.navigate('Contacts')} style={styles.headerButton}>
            <Feather name="users" size={20} color="#06b6d4" />
          </TouchableOpacity>
          <TouchableOpacity onPress={() => navigation.navigate('InspectionWizard')} style={styles.headerButton}>
            <Feather name="plus" size={20} color="#06b6d4" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Stats Cards */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.statsContainer}
        contentContainerStyle={styles.statsContent}
      >
        {renderStatCard('Total', stats.total, 'clipboard-text', ['#3b82f6', '#8b5cf6'])}
        {renderStatCard('En attente', stats.pending, 'clock-outline', ['#f59e0b', '#fb923c'])}
        {renderStatCard('En cours', stats.in_progress, 'progress-clock', ['#06b6d4', '#14b8a6'])}
        {renderStatCard('Terminées', stats.completed, 'check-circle', ['#10b981', '#22c55e'])}
      </ScrollView>

      {/* Filters */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filtersContainer}
        contentContainerStyle={styles.filtersContent}
      >
        {[
          { key: 'all', label: 'Toutes', count: stats.total },
          { key: 'pending', label: 'En attente', count: stats.pending },
          { key: 'in_progress', label: 'En cours', count: stats.in_progress },
          { key: 'completed', label: 'Terminées', count: stats.completed },
        ].map((filter) => (
          <TouchableOpacity
            key={filter.key}
            style={[
              styles.filterChip,
              filterStatus === filter.key && styles.filterChipActive,
            ]}
            onPress={() => setFilterStatus(filter.key)}
          >
            <Text
              style={[
                styles.filterChipText,
                filterStatus === filter.key && styles.filterChipTextActive,
              ]}
            >
              {filter.label}
            </Text>
            <View
              style={[
                styles.filterBadge,
                filterStatus === filter.key && styles.filterBadgeActive,
              ]}
            >
              <Text
                style={[
                  styles.filterBadgeText,
                  filterStatus === filter.key && styles.filterBadgeTextActive,
                ]}
              >
                {filter.count}
              </Text>
            </View>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Missions List */}
      <ScrollView style={styles.missionsContainer} showsVerticalScrollIndicator={false}>
        {filteredMissions.length > 0 ? (
          <View style={styles.missionsList}>
            {filteredMissions.map((mission: any) => renderMissionCard(mission))}
            <View style={{ height: 20 }} />
          </View>
        ) : (
          <View style={styles.emptyState}>
            <LinearGradient
              colors={['#1e293b', '#334155'] as any}
              style={styles.emptyIcon}
            >
              <Feather name="inbox" size={48} color="#64748b" />
            </LinearGradient>
            <Text style={styles.emptyTitle}>Aucune mission</Text>
            <Text style={styles.emptyText}>
              Aucune mission ne correspond à vos filtres
            </Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0b1220',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  loadingText: {
    color: '#94a3b8',
    fontSize: 16,
    fontWeight: '600',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  headerIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: 'white',
  },
  headerSubtitle: {
    fontSize: 13,
    color: '#64748b',
    marginTop: 2,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  headerButton: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: '#1e293b',
    justifyContent: 'center',
    alignItems: 'center',
  },
  viewToggle: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: '#1e293b',
    justifyContent: 'center',
    alignItems: 'center',
  },
  addButton: {
    borderRadius: 10,
    overflow: 'hidden',
  },
  addButtonGradient: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  statsContainer: {
    maxHeight: 140,
  },
  statsContent: {
    paddingHorizontal: 20,
    gap: 12,
  },
  statCard: {
    width: 140,
    height: 120,
    borderRadius: 16,
    overflow: 'hidden',
  },
  statCardGradient: {
    flex: 1,
    padding: 16,
    justifyContent: 'space-between',
  },
  statIcon: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  statValue: {
    fontSize: 28,
    fontWeight: '800',
    color: 'white',
  },
  statLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: 'rgba(255,255,255,0.9)',
  },
  filtersContainer: {
    maxHeight: 50,
    marginTop: 16,
    marginBottom: 16,
  },
  filtersContent: {
    paddingHorizontal: 20,
    gap: 8,
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: '#1e293b',
    borderWidth: 1,
    borderColor: '#334155',
  },
  filterChipActive: {
    backgroundColor: '#3b82f615',
    borderColor: '#3b82f6',
  },
  filterChipText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#94a3b8',
  },
  filterChipTextActive: {
    color: '#3b82f6',
  },
  filterBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    backgroundColor: '#334155',
  },
  filterBadgeActive: {
    backgroundColor: '#3b82f6',
  },
  filterBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#64748b',
  },
  filterBadgeTextActive: {
    color: 'white',
  },
  missionsContainer: {
    flex: 1,
  },
  missionsList: {
    paddingHorizontal: 20,
  },
  missionCardWrapper: {
    marginBottom: 16,
  },
  missionCard: {
    backgroundColor: '#1e293b',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#334155',
    position: 'relative',
    overflow: 'hidden',
  },
  priorityStripe: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 4,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  cardHeaderLeft: {
    flex: 1,
    marginRight: 12,
  },
  missionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: 'white',
    marginBottom: 4,
  },
  missionReference: {
    fontSize: 13,
    color: '#64748b',
    fontWeight: '500',
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '700',
  },
  routeSection: {
    marginBottom: 16,
  },
  routeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  routePoint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  locationDot: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  locationDotInner: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: 'white',
  },
  locationInfo: {
    flex: 1,
  },
  locationLabel: {
    fontSize: 11,
    color: '#64748b',
    marginBottom: 2,
  },
  locationCity: {
    fontSize: 14,
    fontWeight: '600',
    color: 'white',
  },
  routeLine: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 8,
  },
  dottedLine: {
    width: 20,
    height: 1,
    backgroundColor: '#334155',
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#334155',
  },
  footerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  footerText: {
    fontSize: 13,
    color: '#94a3b8',
    fontWeight: '500',
  },
  footerDivider: {
    width: 1,
    height: 14,
    backgroundColor: '#334155',
    marginHorizontal: 12,
  },
  footerArrow: {
    marginLeft: 'auto',
  },
  actionButton: {
    marginTop: 8,
    borderRadius: 12,
    overflow: 'hidden',
  },
  actionButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
  },
  actionButtonText: {
    fontSize: 15,
    fontWeight: '700',
    color: 'white',
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyIcon: {
    width: 100,
    height: 100,
    borderRadius: 50,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: 'white',
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 14,
    color: '#64748b',
    textAlign: 'center',
  },
});
