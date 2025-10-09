import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  RefreshControl,
  ActivityIndicator,
  Modal,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect } from '@react-navigation/native';
import {
  getMissions,
  getContacts,
  getMissionAssignments,
  assignMissionToDriver,
  type Mission,
  type Contact,
  type Assignment,
} from '../services/missionService';
import { supabase } from '../config/supabase';

export default function TeamMissionsScreen() {
  const [activeTab, setActiveTab] = useState<'missions' | 'team' | 'assignments'>(
    'missions'
  );
  const [missions, setMissions] = useState<Mission[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterRole, setFilterRole] = useState<string>('all');
  const [userId, setUserId] = useState<string | null>(null);

  const [showAssignModal, setShowAssignModal] = useState(false);
  const [selectedMission, setSelectedMission] = useState<Mission | null>(null);
  const [selectedDriver, setSelectedDriver] = useState<Contact | null>(null);
  const [paymentHT, setPaymentHT] = useState('');
  const [commission, setCommission] = useState('');

  useEffect(() => {
    loadUserId();
  }, []);

  useFocusEffect(
    useCallback(() => {
      if (userId) {
        loadData();
      }
    }, [userId])
  );

  const loadUserId = async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) {
      setUserId(user.id);
    }
  };

  const loadData = async () => {
    if (!userId) return;

    try {
      const [missionsData, contactsData, assignmentsData] = await Promise.all([
        getMissions(userId),
        getContacts(userId),
        getMissionAssignments(userId),
      ]);

      setMissions(missionsData);
      setContacts(contactsData);
      setAssignments(assignmentsData);
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  const handleAssignDriver = (mission: Mission) => {
    setSelectedMission(mission);
    setShowAssignModal(true);
  };

  const handleConfirmAssignment = async () => {
    if (!selectedMission || !selectedDriver || !paymentHT || !commission) {
      Alert.alert('Erreur', 'Veuillez remplir tous les champs');
      return;
    }

    try {
      await assignMissionToDriver(
        selectedMission.id,
        selectedDriver.id,
        parseFloat(paymentHT),
        parseFloat(commission)
      );

      Alert.alert('Succès', 'Mission assignée avec succès');
      setShowAssignModal(false);
      resetAssignmentForm();
      loadData();
    } catch (error) {
      console.error('Error assigning mission:', error);
      Alert.alert('Erreur', 'Impossible d\'assigner la mission');
    }
  };

  const resetAssignmentForm = () => {
    setSelectedMission(null);
    setSelectedDriver(null);
    setPaymentHT('');
    setCommission('');
  };

  const filteredContacts = contacts.filter((contact) => {
    const matchesSearch = contact.name
      .toLowerCase()
      .includes(searchTerm.toLowerCase());
    const matchesRole =
      filterRole === 'all' || contact.type === filterRole;
    return matchesSearch && matchesRole;
  });

  const drivers = contacts.filter((c) => c.type === 'driver');

  const renderMissionCard = ({ item }: { item: Mission }) => (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <Text style={styles.cardTitle}>{item.reference}</Text>
        <View
          style={[
            styles.badge,
            {
              backgroundColor:
                item.status === 'pending' ? '#fef3c7' : '#dbeafe',
            },
          ]}
        >
          <Text
            style={[
              styles.badgeText,
              {
                color: item.status === 'pending' ? '#92400e' : '#1e40af',
              },
            ]}
          >
            {item.status === 'pending' ? 'En attente' : 'Assignée'}
          </Text>
        </View>
      </View>

      <View style={styles.cardBody}>
        <View style={styles.infoRow}>
          <Feather name="truck" size={16} color="#64748b" />
          <Text style={styles.infoText}>
            {item.vehicle_brand} {item.vehicle_model}
          </Text>
        </View>

        <View style={styles.locationContainer}>
          <View style={styles.locationRow}>
            <View style={styles.locationDot} />
            <Text style={styles.locationText} numberOfLines={1}>
              {item.pickup_address}
            </Text>
          </View>
          <View style={styles.locationConnector} />
          <View style={styles.locationRow}>
            <View style={[styles.locationDot, styles.locationDotEnd]} />
            <Text style={styles.locationText} numberOfLines={1}>
              {item.delivery_address}
            </Text>
          </View>
        </View>

        <View style={styles.cardFooter}>
          <Text style={styles.priceText}>{item.price.toFixed(2)} €</Text>
          {item.status === 'pending' && (
            <TouchableOpacity
              style={styles.assignButton}
              onPress={() => handleAssignDriver(item)}
            >
              <LinearGradient
                colors={['#14b8a6', '#0d9488']}
                style={styles.assignButtonGradient}
              >
                <Feather name="user-plus" size={16} color="#fff" />
                <Text style={styles.assignButtonText}>Assigner</Text>
              </LinearGradient>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </View>
  );

  const renderContactCard = ({ item }: { item: Contact }) => (
    <View style={styles.contactCard}>
      <View style={styles.contactAvatar}>
        <Feather name="user" size={24} color="#fff" />
      </View>
      <View style={styles.contactInfo}>
        <Text style={styles.contactName}>{item.name}</Text>
        {item.email && <Text style={styles.contactDetail}>{item.email}</Text>}
        {item.phone && <Text style={styles.contactDetail}>{item.phone}</Text>}
        <View
          style={[
            styles.contactTypeBadge,
            {
              backgroundColor:
                item.type === 'driver' ? '#dbeafe' : '#f3e8ff',
            },
          ]}
        >
          <Text
            style={[
              styles.contactTypeText,
              {
                color: item.type === 'driver' ? '#1e40af' : '#6b21a8',
              },
            ]}
          >
            {item.type === 'driver' ? 'Chauffeur' : 'Client'}
          </Text>
        </View>
      </View>
    </View>
  );

  const renderAssignmentCard = ({ item }: { item: Assignment }) => (
    <View style={styles.assignmentCard}>
      <View style={styles.assignmentHeader}>
        <Text style={styles.assignmentReference}>
          {(item as any).mission?.reference || 'N/A'}
        </Text>
        <View
          style={[
            styles.badge,
            {
              backgroundColor:
                item.status === 'assigned' ? '#dbeafe' : '#d1fae5',
            },
          ]}
        >
          <Text
            style={[
              styles.badgeText,
              {
                color: item.status === 'assigned' ? '#1e40af' : '#065f46',
              },
            ]}
          >
            {item.status === 'assigned' ? 'Assigné' : 'Terminé'}
          </Text>
        </View>
      </View>

      <View style={styles.assignmentBody}>
        <View style={styles.assignmentRow}>
          <Feather name="user" size={16} color="#64748b" />
          <Text style={styles.assignmentText}>
            {(item as any).contact?.name || 'N/A'}
          </Text>
        </View>

        <View style={styles.assignmentFooter}>
          <View style={styles.paymentInfo}>
            <Text style={styles.paymentLabel}>Paiement HT:</Text>
            <Text style={styles.paymentValue}>
              {item.payment_ht.toFixed(2)} €
            </Text>
          </View>
          <View style={styles.paymentInfo}>
            <Text style={styles.paymentLabel}>Commission:</Text>
            <Text style={styles.paymentValue}>
              {item.commission.toFixed(2)} €
            </Text>
          </View>
        </View>
      </View>
    </View>
  );

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#14b8a6" />
          <Text style={styles.loadingText}>Chargement...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Équipe</Text>
      </View>

      <View style={styles.tabContainer}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'missions' && styles.tabActive]}
          onPress={() => setActiveTab('missions')}
        >
          <Text
            style={[
              styles.tabText,
              activeTab === 'missions' && styles.tabTextActive,
            ]}
          >
            Missions ({missions.length})
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'team' && styles.tabActive]}
          onPress={() => setActiveTab('team')}
        >
          <Text
            style={[styles.tabText, activeTab === 'team' && styles.tabTextActive]}
          >
            Équipe ({contacts.length})
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'assignments' && styles.tabActive]}
          onPress={() => setActiveTab('assignments')}
        >
          <Text
            style={[
              styles.tabText,
              activeTab === 'assignments' && styles.tabTextActive,
            ]}
          >
            Assignations ({assignments.length})
          </Text>
        </TouchableOpacity>
      </View>

      {activeTab === 'team' && (
        <View style={styles.searchContainer}>
          <View style={styles.searchInputContainer}>
            <Feather name="search" size={20} color="#64748b" />
            <TextInput
              style={styles.searchInput}
              placeholder="Rechercher..."
              placeholderTextColor="#94a3b8"
              value={searchTerm}
              onChangeText={setSearchTerm}
            />
          </View>
        </View>
      )}

      <FlatList
        data={
          activeTab === 'missions'
            ? missions
            : activeTab === 'team'
            ? filteredContacts
            : assignments
        }
        renderItem={
          activeTab === 'missions'
            ? renderMissionCard
            : activeTab === 'team'
            ? renderContactCard
            : renderAssignmentCard
        }
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContainer}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={['#14b8a6']}
            tintColor="#14b8a6"
          />
        }
      />

      <Modal
        visible={showAssignModal}
        transparent
        animationType="slide"
        onRequestClose={() => {
          setShowAssignModal(false);
          resetAssignmentForm();
        }}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Assigner un chauffeur</Text>
              <TouchableOpacity
                onPress={() => {
                  setShowAssignModal(false);
                  resetAssignmentForm();
                }}
              >
                <Feather name="x" size={24} color="#64748b" />
              </TouchableOpacity>
            </View>

            <View style={styles.modalBody}>
              <Text style={styles.modalLabel}>Sélectionner un chauffeur</Text>
              <FlatList
                data={drivers}
                renderItem={({ item }) => (
                  <TouchableOpacity
                    style={[
                      styles.driverOption,
                      selectedDriver?.id === item.id &&
                        styles.driverOptionSelected,
                    ]}
                    onPress={() => setSelectedDriver(item)}
                  >
                    <Text style={styles.driverOptionText}>{item.name}</Text>
                    {selectedDriver?.id === item.id && (
                      <Feather name="check-circle" size={20} color="#14b8a6" />
                    )}
                  </TouchableOpacity>
                )}
                keyExtractor={(item) => item.id}
                style={styles.driverList}
              />

              <View style={styles.inputGroup}>
                <Text style={styles.modalLabel}>Paiement HT (€)</Text>
                <TextInput
                  style={styles.modalInput}
                  placeholder="0.00"
                  value={paymentHT}
                  onChangeText={setPaymentHT}
                  keyboardType="decimal-pad"
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.modalLabel}>Commission (€)</Text>
                <TextInput
                  style={styles.modalInput}
                  placeholder="0.00"
                  value={commission}
                  onChangeText={setCommission}
                  keyboardType="decimal-pad"
                />
              </View>
            </View>

            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={styles.modalButton}
                onPress={handleConfirmAssignment}
              >
                <LinearGradient
                  colors={['#14b8a6', '#0d9488']}
                  style={styles.modalButtonGradient}
                >
                  <Text style={styles.modalButtonText}>Confirmer</Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#64748b',
  },
  header: {
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#0f172a',
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  tab: {
    flex: 1,
    paddingVertical: 16,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabActive: {
    borderBottomColor: '#14b8a6',
  },
  tabText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#64748b',
  },
  tabTextActive: {
    color: '#14b8a6',
  },
  searchContainer: {
    padding: 20,
    backgroundColor: '#fff',
  },
  searchInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: '#0f172a',
  },
  listContainer: {
    padding: 20,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    marginBottom: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#f8fafc',
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0f172a',
  },
  badge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '600',
  },
  cardBody: {
    padding: 16,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  infoText: {
    fontSize: 14,
    color: '#475569',
    fontWeight: '500',
  },
  locationContainer: {
    marginBottom: 12,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  locationDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#14b8a6',
  },
  locationDotEnd: {
    backgroundColor: '#f59e0b',
  },
  locationConnector: {
    width: 2,
    height: 16,
    backgroundColor: '#cbd5e1',
    marginLeft: 4,
    marginVertical: 4,
  },
  locationText: {
    flex: 1,
    fontSize: 13,
    color: '#64748b',
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  priceText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#14b8a6',
  },
  assignButton: {
    borderRadius: 8,
    overflow: 'hidden',
  },
  assignButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  assignButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#fff',
  },
  contactCard: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    gap: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  contactAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#14b8a6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  contactInfo: {
    flex: 1,
    gap: 4,
  },
  contactName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#0f172a',
  },
  contactDetail: {
    fontSize: 13,
    color: '#64748b',
  },
  contactTypeBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
    marginTop: 4,
  },
  contactTypeText: {
    fontSize: 11,
    fontWeight: '600',
  },
  assignmentCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    marginBottom: 12,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  assignmentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#f8fafc',
  },
  assignmentReference: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0f172a',
  },
  assignmentBody: {
    padding: 16,
  },
  assignmentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  assignmentText: {
    fontSize: 14,
    color: '#475569',
  },
  assignmentFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
  },
  paymentInfo: {
    gap: 4,
  },
  paymentLabel: {
    fontSize: 12,
    color: '#64748b',
  },
  paymentValue: {
    fontSize: 16,
    fontWeight: '700',
    color: '#14b8a6',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#0f172a',
  },
  modalBody: {
    padding: 20,
  },
  modalLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#475569',
    marginBottom: 12,
  },
  driverList: {
    maxHeight: 200,
    marginBottom: 20,
  },
  driverOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    marginBottom: 8,
  },
  driverOptionSelected: {
    backgroundColor: '#f0fdfa',
    borderWidth: 2,
    borderColor: '#14b8a6',
  },
  driverOptionText: {
    fontSize: 16,
    color: '#0f172a',
  },
  inputGroup: {
    marginBottom: 16,
  },
  modalInput: {
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    color: '#0f172a',
  },
  modalFooter: {
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
  },
  modalButton: {
    borderRadius: 12,
    overflow: 'hidden',
  },
  modalButtonGradient: {
    paddingVertical: 16,
    alignItems: 'center',
  },
  modalButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#fff',
  },
});
