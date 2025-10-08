import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  StatusBar,
  ActivityIndicator,
  Alert,
  Linking,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons, Feather } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { supabase } from '../config/supabase';
import AsyncStorage from '@react-native-async-storage/async-storage';

const { width } = Dimensions.get('window');

interface CreditPack {
  id: string;
  name: string;
  price: string;
  priceValue: number;
  credits: number;
  popular: boolean;
  gradient: string[];
}

const ShopScreenComplete = () => {
  const [selectedPack, setSelectedPack] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [userCredits, setUserCredits] = useState(0);
  const [userId, setUserId] = useState<string | null>(null);

  const creditPacks: CreditPack[] = [
    {
      id: 'debutant',
      name: 'Pack Débutant',
      price: '9,99€',
      priceValue: 9.99,
      credits: 10,
      popular: false,
      gradient: ['#0ea5e9', '#06b6d4'],
    },
    {
      id: 'pro',
      name: 'Pack Pro',
      price: '19,99€',
      priceValue: 19.99,
      credits: 25,
      popular: true,
      gradient: ['#8b5cf6', '#6366f1'],
    },
    {
      id: 'expert',
      name: 'Pack Expert',
      price: '39,99€',
      priceValue: 39.99,
      credits: 100,
      popular: false,
      gradient: ['#f97316', '#fb923c'],
    },
    {
      id: 'entreprise',
      name: 'Pack Entreprise',
      price: '79,99€',
      priceValue: 79.99,
      credits: 650,
      popular: false,
      gradient: ['#6366f1', '#8b5cf6'],
    },
  ];

  useEffect(() => {
    loadUserData();
  }, []);

  const loadUserData = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        setUserId(user.id);
        await fetchUserCredits(user.id);
      }
    } catch (error) {
      console.error('Error loading user data:', error);
    }
  };

  const fetchUserCredits = async (uid: string) => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('credits')
        .eq('id', uid)
        .single();

      if (error) throw error;
      setUserCredits(data?.credits || 0);
    } catch (error) {
      console.error('Error fetching credits:', error);
    }
  };

  const handlePurchase = async (pack: CreditPack) => {
    if (!userId) {
      Alert.alert(
        'Connexion requise',
        'Vous devez être connecté pour acheter des crédits.',
        [{ text: 'OK' }]
      );
      return;
    }

    if (isProcessing) return;

    Alert.alert(
      'Confirmer l\'achat',
      `Voulez-vous acheter ${pack.name} pour ${pack.price} ?\n\n${pack.credits} crédits seront ajoutés à votre compte.`,
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Confirmer',
          onPress: () => processPurchase(pack),
        },
      ]
    );
  };

  const processPurchase = async (pack: CreditPack) => {
    setIsProcessing(true);
    setSelectedPack(pack.id);

    try {
      console.log('Creating Mollie payment:', pack.id);

      const { data, error } = await supabase.functions.invoke('create-mollie-payment', {
        body: { planType: pack.id },
      });

      if (error) {
        console.error('Error creating Mollie payment:', error);
        Alert.alert(
          'Erreur',
          'Impossible de créer le paiement Mollie. Veuillez réessayer.'
        );
        return;
      }

      console.log('Mollie payment created:', data);

      if (data.checkoutUrl) {
        // Ouvrir l'URL de paiement Mollie
        const supported = await Linking.canOpenURL(data.checkoutUrl);
        if (supported) {
          await Linking.openURL(data.checkoutUrl);
          Alert.alert(
            'Paiement Mollie',
            'Complétez votre paiement dans le navigateur. Revenez ici une fois terminé.',
            [
              {
                text: 'Vérifier le paiement',
                onPress: () => checkPaymentStatus(data.paymentId, pack.id),
              },
            ]
          );
        } else {
          Alert.alert('Erreur', 'Impossible d\'ouvrir le lien de paiement.');
        }
      }
    } catch (error) {
      console.error('Error in processPurchase:', error);
      Alert.alert(
        'Erreur',
        'Une erreur est survenue lors de la création du paiement.'
      );
    } finally {
      setIsProcessing(false);
      setSelectedPack(null);
    }
  };

  const checkPaymentStatus = async (paymentId: string, planType: string) => {
    setIsProcessing(true);

    try {
      const { data, error } = await supabase.functions.invoke('capture-mollie-payment', {
        body: { paymentId, planType },
      });

      if (error) {
        console.error('Error verifying payment:', error);
        Alert.alert(
          'Paiement en attente',
          'Le paiement n\'a pas encore été confirmé. Veuillez patienter quelques instants.'
        );
        return;
      }

      console.log('Payment verified:', data);
      
      Alert.alert(
        'Paiement réussi ! 🎉',
        `${data.creditsAdded} crédits ont été ajoutés à votre compte.`,
        [{ text: 'OK', onPress: () => userId && fetchUserCredits(userId) }]
      );
    } catch (error) {
      console.error('Error checking payment status:', error);
      Alert.alert('Erreur', 'Impossible de vérifier le statut du paiement.');
    } finally {
      setIsProcessing(false);
    }
  };

  const renderCreditPack = (pack: CreditPack) => (
    <View
      key={pack.id}
      style={[
        styles.packCard,
        pack.popular && styles.packCardPopular,
      ]}
    >
      {pack.popular && (
        <View style={styles.popularBadge}>
          <LinearGradient
            colors={['#8b5cf6', '#6366f1']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.popularBadgeGradient}
          >
            <Feather name="star" size={12} color="white" />
            <Text style={styles.popularBadgeText}>Populaire</Text>
          </LinearGradient>
        </View>
      )}

      <LinearGradient
        colors={pack.gradient as any}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.packIcon}
      >
        <MaterialCommunityIcons name="credit-card" size={32} color="white" />
      </LinearGradient>

      <Text style={styles.packName}>{pack.name}</Text>
      <Text style={styles.packPrice}>{pack.price}</Text>

      <View style={styles.creditsContainer}>
        <Text style={styles.creditsNumber}>{pack.credits}</Text>
        <Text style={styles.creditsLabel}>crédits</Text>
      </View>

      <View style={styles.packFeatures}>
        <View style={styles.featureRow}>
          <Feather name="clock" size={14} color="#94a3b8" />
          <Text style={styles.featureText}>Expiration : 30 jours</Text>
        </View>
        <View style={styles.featureRow}>
          <Feather name="check-circle" size={14} color="#94a3b8" />
          <Text style={styles.featureText}>Utilisation immédiate</Text>
        </View>
      </View>

      <TouchableOpacity
        style={styles.packButton}
        onPress={() => handlePurchase(pack)}
        disabled={isProcessing}
        activeOpacity={0.8}
      >
        <LinearGradient
          colors={pack.gradient as any}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.packButtonGradient}
        >
          {isProcessing && selectedPack === pack.id ? (
            <ActivityIndicator color="white" />
          ) : (
            <Text style={styles.packButtonText}>Acheter avec Mollie</Text>
          )}
        </LinearGradient>
      </TouchableOpacity>
    </View>
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar barStyle="light-content" backgroundColor="#0b1220" />

      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <LinearGradient
            colors={['#8b5cf6', '#6366f1']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.headerIcon}
          >
            <MaterialCommunityIcons name="shopping" size={28} color="white" />
          </LinearGradient>
          <View>
            <Text style={styles.headerTitle}>Boutique</Text>
            <Text style={styles.headerSubtitle}>Crédits & Abonnements</Text>
          </View>
        </View>
        
        {/* Solde de crédits */}
        <View style={styles.creditsBalance}>
          <MaterialCommunityIcons name="wallet" size={20} color="#fbbf24" />
          <Text style={styles.creditsBalanceText}>{userCredits}</Text>
        </View>
      </View>

      <ScrollView
        style={styles.content}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Section Packs de crédits */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Packs de Crédits</Text>
          <Text style={styles.sectionSubtitle}>
            Achat ponctuel avec 30 jours d'expiration
          </Text>

          <View style={styles.packsGrid}>
            {creditPacks.map((pack) => renderCreditPack(pack))}
          </View>
        </View>

        {/* Section Paiement Récurrent */}
        <View style={styles.recurringSection}>
          <LinearGradient
            colors={['#1e293b', '#334155']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.recurringCard}
          >
            <View style={styles.recurringHeader}>
              <LinearGradient
                colors={['#6366f1', '#8b5cf6']}
                style={styles.recurringIcon}
              >
                <MaterialCommunityIcons name="calendar-sync" size={32} color="white" />
              </LinearGradient>
              <Text style={styles.recurringTitle}>Paiement Récurrent</Text>
              <Text style={styles.recurringSubtitle}>
                Enregistrez votre moyen de paiement pour des achats automatiques mensuels
              </Text>
            </View>

            <View style={styles.recurringFeatures}>
              <View style={styles.recurringFeature}>
                <MaterialCommunityIcons name="shield-check" size={24} color="#22c55e" />
                <View style={styles.recurringFeatureText}>
                  <Text style={styles.recurringFeatureTitle}>Sécurisé</Text>
                  <Text style={styles.recurringFeatureDesc}>Cryptage SSL</Text>
                </View>
              </View>

              <View style={styles.recurringFeature}>
                <MaterialCommunityIcons name="calendar-blank" size={24} color="#3b82f6" />
                <View style={styles.recurringFeatureText}>
                  <Text style={styles.recurringFeatureTitle}>Flexible</Text>
                  <Text style={styles.recurringFeatureDesc}>Annulation libre</Text>
                </View>
              </View>

              <View style={styles.recurringFeature}>
                <MaterialCommunityIcons name="check-circle" size={24} color="#8b5cf6" />
                <View style={styles.recurringFeatureText}>
                  <Text style={styles.recurringFeatureTitle}>Automatique</Text>
                  <Text style={styles.recurringFeatureDesc}>Rechargement auto</Text>
                </View>
              </View>
            </View>

            <TouchableOpacity
              style={styles.recurringButton}
              onPress={() => {
                Alert.alert(
                  'Paiement Récurrent',
                  'Cette fonctionnalité sera bientôt disponible sur mobile.',
                  [{ text: 'OK' }]
                );
              }}
            >
              <LinearGradient
                colors={['#6366f1', '#8b5cf6']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.recurringButtonGradient}
              >
                <MaterialCommunityIcons name="credit-card" size={20} color="white" />
                <Text style={styles.recurringButtonText}>
                  Configurer le paiement automatique
                </Text>
              </LinearGradient>
            </TouchableOpacity>
          </LinearGradient>
        </View>

        {/* Info sécurité */}
        <View style={styles.securityInfo}>
          <MaterialCommunityIcons name="shield-lock" size={24} color="#22c55e" />
          <Text style={styles.securityText}>
            Paiements 100% sécurisés par Mollie
          </Text>
        </View>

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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: '#0f172a',
    borderBottomWidth: 1,
    borderBottomColor: '#1e293b',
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
    fontSize: 22,
    fontWeight: '700',
    color: 'white',
  },
  headerSubtitle: {
    fontSize: 13,
    color: '#94a3b8',
    marginTop: 2,
  },
  creditsBalance: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#1e293b',
    borderRadius: 20,
  },
  creditsBalanceText: {
    fontSize: 16,
    fontWeight: '700',
    color: 'white',
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
  },
  section: {
    marginBottom: 32,
  },
  sectionTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: 'white',
    marginBottom: 8,
    textAlign: 'center',
  },
  sectionSubtitle: {
    fontSize: 14,
    color: '#94a3b8',
    textAlign: 'center',
    marginBottom: 24,
  },
  packsGrid: {
    gap: 16,
  },
  packCard: {
    backgroundColor: '#1e293b',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: '#334155',
    position: 'relative',
  },
  packCardPopular: {
    borderColor: '#8b5cf6',
    borderWidth: 2,
  },
  popularBadge: {
    position: 'absolute',
    top: -12,
    alignSelf: 'center',
    zIndex: 10,
  },
  popularBadgeGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  popularBadgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: 'white',
  },
  packIcon: {
    width: 64,
    height: 64,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginBottom: 16,
  },
  packName: {
    fontSize: 18,
    fontWeight: '700',
    color: 'white',
    textAlign: 'center',
    marginBottom: 8,
  },
  packPrice: {
    fontSize: 28,
    fontWeight: '800',
    color: '#22c55e',
    textAlign: 'center',
    marginBottom: 16,
  },
  creditsContainer: {
    alignItems: 'center',
    marginBottom: 16,
  },
  creditsNumber: {
    fontSize: 36,
    fontWeight: '800',
    color: 'white',
  },
  creditsLabel: {
    fontSize: 14,
    color: '#94a3b8',
    marginTop: 4,
  },
  packFeatures: {
    gap: 8,
    marginBottom: 20,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  featureText: {
    fontSize: 13,
    color: '#94a3b8',
  },
  packButton: {
    borderRadius: 12,
    overflow: 'hidden',
  },
  packButtonGradient: {
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  packButtonText: {
    fontSize: 15,
    fontWeight: '700',
    color: 'white',
  },
  recurringSection: {
    marginBottom: 32,
  },
  recurringCard: {
    borderRadius: 20,
    padding: 24,
    overflow: 'hidden',
  },
  recurringHeader: {
    alignItems: 'center',
    marginBottom: 24,
  },
  recurringIcon: {
    width: 64,
    height: 64,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  recurringTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: 'white',
    marginBottom: 8,
    textAlign: 'center',
  },
  recurringSubtitle: {
    fontSize: 14,
    color: '#94a3b8',
    textAlign: 'center',
    lineHeight: 20,
  },
  recurringFeatures: {
    gap: 16,
    marginBottom: 24,
  },
  recurringFeature: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#0f172a',
    padding: 16,
    borderRadius: 12,
  },
  recurringFeatureText: {
    flex: 1,
  },
  recurringFeatureTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: 'white',
    marginBottom: 2,
  },
  recurringFeatureDesc: {
    fontSize: 13,
    color: '#94a3b8',
  },
  recurringButton: {
    borderRadius: 12,
    overflow: 'hidden',
  },
  recurringButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 16,
  },
  recurringButtonText: {
    fontSize: 15,
    fontWeight: '700',
    color: 'white',
  },
  securityInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: 16,
    backgroundColor: '#0f172a',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#22c55e20',
  },
  securityText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#22c55e',
  },
});

export default ShopScreenComplete;
