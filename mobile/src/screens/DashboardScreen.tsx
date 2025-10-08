import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  StatusBar,
  Dimensions,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';

const { width } = Dimensions.get('window');

interface StatCard {
  label: string;
  value: number;
  icon: string;
  gradient: readonly [string, string];
  screen?: string;
}

interface FeatureCard {
  id: string;
  title: string;
  icon: string;
  gradient: readonly [string, string];
  screen: string;
}

export default function DashboardScreen({ navigation }: any) {
  const { user } = useAuth();
  const [refreshing, setRefreshing] = useState(false);
  const [stats, setStats] = useState({
    missions: 0,
    inspections: 0,
    credits: 0,
    contacts: 0,
  });

  const features: FeatureCard[] = [
    {
      id: '1',
      title: 'Inspections',
      icon: 'clipboard-check',
      gradient: ['#3b82f6', '#8b5cf6'],
      screen: 'InspectionsScreen',
    },
    {
      id: '2',
      title: 'Covoiturage',
      icon: 'car-multiple',
      gradient: ['#10b981', '#22c55e'],
      screen: 'CovoiturageScreenBlaBlaCar',
    },
    {
      id: '3',
      title: 'Boutique',
      icon: 'shopping',
      gradient: ['#f59e0b', '#fb923c'],
      screen: 'ShopScreenComplete',
    },
    {
      id: '4',
      title: 'Contacts',
      icon: 'account-group',
      gradient: ['#06b6d4', '#14b8a6'],
      screen: 'ContactsScreen',
    },
    {
      id: '5',
      title: 'Navigation',
      icon: 'navigation',
      gradient: ['#8b5cf6', '#a855f7'],
      screen: 'WazeStyleNavigationScreen',
    },
    {
      id: '6',
      title: 'Scanner',
      icon: 'scan-helper',
      gradient: ['#ef4444', '#f87171'],
      screen: 'ScannerProScreen',
    },
  ];

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    if (!user?.id) return;

    try {
      const [missionsRes, inspectionsRes, profileRes, contactsRes] = await Promise.all([
        supabase
          .from('missions')
          .select('id', { count: 'exact', head: true })
          .or(`driver_id.eq.${user.id},created_by.eq.${user.id}`),
        supabase
          .from('inspections')
          .select('id', { count: 'exact', head: true })
          .eq('user_id', user.id),
        supabase
          .from('user_credits')
          .select('credits_balance')
          .eq('user_id', user.id)
          .maybeSingle(),
        supabase
          .from('contacts')
          .select('id', { count: 'exact', head: true })
          .eq('user_id', user.id),
      ]);

      setStats({
        missions: missionsRes.count || 0,
        inspections: inspectionsRes.count || 0,
        credits: profileRes.data?.credits_balance || 0,
        contacts: contactsRes.count || 0,
      });
    } catch (error) {
      console.error('Error loading stats:', error);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadStats();
    setRefreshing(false);
  };

  const statCards: StatCard[] = [
    {
      label: 'Missions',
      value: stats.missions,
      icon: 'clipboard-text',
      gradient: ['#3b82f6', '#8b5cf6'],
      screen: 'InspectionsScreen',
    },
    {
      label: 'Inspections',
      value: stats.inspections,
      icon: 'check-circle',
      gradient: ['#10b981', '#22c55e'],
    },
    {
      label: 'Crédits',
      value: stats.credits,
      icon: 'coin',
      gradient: ['#f59e0b', '#fb923c'],
      screen: 'ShopScreenComplete',
    },
    {
      label: 'Contacts',
      value: stats.contacts,
      icon: 'account-group',
      gradient: ['#06b6d4', '#14b8a6'],
      screen: 'ContactsScreen',
    },
  ];

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar barStyle="light-content" backgroundColor="#0b1220" />

      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#3b82f6" />}
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Text style={styles.greeting}>Bonjour 👋</Text>
            <Text style={styles.userName}>{user?.email?.split('@')[0] || 'Utilisateur'}</Text>
          </View>
          <View style={styles.headerRight}>
            <TouchableOpacity style={styles.iconButton} onPress={() => navigation.navigate('NotificationsScreen')}>
              <Feather name="bell" size={22} color="#94a3b8" />
              <View style={styles.badge}>
                <Text style={styles.badgeText}>3</Text>
              </View>
            </TouchableOpacity>
            <TouchableOpacity style={styles.iconButton} onPress={() => navigation.navigate('ProfileScreen')}>
              <Feather name="user" size={22} color="#94a3b8" />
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
          {statCards.map((stat, index) => (
            <TouchableOpacity
              key={index}
              style={styles.statCard}
              activeOpacity={stat.screen ? 0.7 : 1}
              onPress={() => stat.screen && navigation.navigate(stat.screen)}
            >
              <LinearGradient
                colors={stat.gradient as any}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.statCardGradient}
              >
                <View style={styles.statIcon}>
                  <MaterialCommunityIcons name={stat.icon as any} size={24} color="white" />
                </View>
                <Text style={styles.statValue}>{stat.value}</Text>
                <Text style={styles.statLabel}>{stat.label}</Text>
              </LinearGradient>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Quick Actions */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Actions rapides</Text>
            <TouchableOpacity>
              <Text style={styles.seeAll}>Tout voir</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.quickActions}>
            <TouchableOpacity
              style={styles.quickAction}
              onPress={() => navigation.navigate('InspectionWizard', { type: 'departure' })}
            >
              <LinearGradient colors={['#3b82f6', '#8b5cf6']} style={styles.quickActionGradient}>
                <MaterialCommunityIcons name="play-circle" size={28} color="white" />
                <Text style={styles.quickActionText}>Nouvelle inspection</Text>
              </LinearGradient>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.quickAction}
              onPress={() => navigation.navigate('CovoituragePublish')}
            >
              <LinearGradient colors={['#10b981', '#22c55e']} style={styles.quickActionGradient}>
                <MaterialCommunityIcons name="plus-circle" size={28} color="white" />
                <Text style={styles.quickActionText}>Publier trajet</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </View>

        {/* Features Grid */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Services</Text>
          </View>

          <View style={styles.featuresGrid}>
            {features.map((feature) => (
              <TouchableOpacity
                key={feature.id}
                style={styles.featureCard}
                onPress={() => navigation.navigate(feature.screen)}
                activeOpacity={0.8}
              >
                <LinearGradient
                  colors={feature.gradient as any}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.featureGradient}
                >
                  <MaterialCommunityIcons name={feature.icon as any} size={32} color="white" />
                </LinearGradient>
                <Text style={styles.featureTitle}>{feature.title}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Recent Activity */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Activité récente</Text>
            <TouchableOpacity>
              <Text style={styles.seeAll}>Tout voir</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.activityList}>
            <ActivityItem
              icon="check-circle"
              iconColor="#10b981"
              title="Inspection terminée"
              subtitle="Mission #M123456"
              time="Il y a 2h"
            />
            <ActivityItem
              icon="car-multiple"
              iconColor="#3b82f6"
              title="Trajet publié"
              subtitle="Paris → Lyon"
              time="Il y a 5h"
            />
            <ActivityItem
              icon="shopping"
              iconColor="#f59e0b"
              title="Achat effectué"
              subtitle="Pack Premium"
              time="Hier"
            />
          </View>
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const ActivityItem = ({
  icon,
  iconColor,
  title,
  subtitle,
  time,
}: {
  icon: string;
  iconColor: string;
  title: string;
  subtitle: string;
  time: string;
}) => (
  <View style={styles.activityItem}>
    <View style={[styles.activityIcon, { backgroundColor: `${iconColor}15` }]}>
      <MaterialCommunityIcons name={icon as any} size={20} color={iconColor} />
    </View>
    <View style={styles.activityContent}>
      <Text style={styles.activityTitle}>{title}</Text>
      <Text style={styles.activitySubtitle}>{subtitle}</Text>
    </View>
    <Text style={styles.activityTime}>{time}</Text>
  </View>
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0b1220',
  },
  scrollView: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 20,
  },
  headerLeft: {
    flex: 1,
  },
  greeting: {
    fontSize: 16,
    color: '#94a3b8',
    marginBottom: 4,
  },
  userName: {
    fontSize: 24,
    fontWeight: '800',
    color: 'white',
  },
  headerRight: {
    flexDirection: 'row',
    gap: 12,
  },
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#1e293b',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  badge: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#ef4444',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: 'white',
  },
  statsContainer: {
    maxHeight: 140,
    marginBottom: 24,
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
    alignItems: 'center',
    justifyContent: 'center',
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
  section: {
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: 'white',
  },
  seeAll: {
    fontSize: 14,
    fontWeight: '600',
    color: '#3b82f6',
  },
  quickActions: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    gap: 12,
  },
  quickAction: {
    flex: 1,
    height: 100,
    borderRadius: 16,
    overflow: 'hidden',
  },
  quickActionGradient: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  quickActionText: {
    fontSize: 14,
    fontWeight: '700',
    color: 'white',
    textAlign: 'center',
  },
  featuresGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 20,
    gap: 12,
  },
  featureCard: {
    width: (width - 52) / 3,
    alignItems: 'center',
    gap: 8,
  },
  featureGradient: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  featureTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: 'white',
    textAlign: 'center',
  },
  activityList: {
    paddingHorizontal: 20,
    gap: 12,
  },
  activityItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#1e293b',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#334155',
  },
  activityIcon: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  activityContent: {
    flex: 1,
  },
  activityTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: 'white',
    marginBottom: 4,
  },
  activitySubtitle: {
    fontSize: 12,
    color: '#94a3b8',
  },
  activityTime: {
    fontSize: 12,
    color: '#64748b',
  },
});
