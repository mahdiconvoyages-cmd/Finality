import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { View, Text, StyleSheet, StatusBar, Platform, Pressable } from 'react-native';
import { MaterialIcons, Feather } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { AuthProvider, useAuth } from './src/contexts/AuthContext';
import CovoiturageScreenBlaBlaCar from './src/screens/CovoiturageScreenBlaBlaCar';
import InspectionsScreenModern from './src/screens/InspectionsScreenModernV2';
import InspectionWizardScreen from './src/screens/InspectionWizardScreen';
// import CreateMissionWizard from './src/screens/CreateMissionWizard';
import ContactsScreen from './src/screens/ContactsScreen';
import FacturationScreenComplete from './src/screens/FacturationScreenComplete';
import WazeStyleNavigationScreen from './src/screens/WazeNavigationScreen';
import ProfileScreen from './src/screens/ProfileScreen';
import ShopScreenComplete from './src/screens/ShopScreenComplete';
import ScannerProScreen from './src/screens/ScannerProScreen';
import DocumentViewerScreen from './src/screens/DocumentViewerScreen';
import LoginScreen from './src/screens/LoginScreen';
import SignupScreen from './src/screens/SignupScreen';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import CovoiturageMyTrips from './src/screens/CovoiturageMyTrips';
import CovoiturageMessages from './src/screens/CovoiturageMessages';
import CovoiturageTripDetails from './src/screens/CovoiturageTripDetails';
import CovoiturageRateUser from './src/screens/CovoiturageRateUser';
import CovoiturageUserProfile from './src/screens/CovoiturageUserProfile';
import DevisScreen from './src/screens/DevisScreen';
import CovoituragePublish from './src/screens/CovoituragePublish';
import Toast from 'react-native-toast-message';
import { flushInspectionQueue } from './src/services/inspections';
import type {
  RootStackParamList,
  MainTabParamList,
  InspectionsStackParamList,
  CovoiturageStackParamList,
  ScannerStackParamList,
  FacturationStackParamList,
} from './src/types/navigation';

const Tab = createBottomTabNavigator<MainTabParamList>();
const Stack = createNativeStackNavigator<RootStackParamList>();
const CovoiturageStackNav = createNativeStackNavigator<CovoiturageStackParamList>();
const FacturationStackNav = createNativeStackNavigator<FacturationStackParamList>();
const InspectionsStackNav = createNativeStackNavigator<InspectionsStackParamList>();

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 2, staleTime: 1000 * 60 * 5 },
  },
});

function HeaderActions({ onMessages, onList, onBell }: { onMessages?: () => void; onList?: () => void; onBell?: () => void }) {
  return (
    <View style={{ flexDirection: 'row' }}>
      {onMessages && (
        <Pressable onPress={onMessages} style={{ paddingHorizontal: 8 }}>
          <MaterialIcons name="chat-bubble-outline" size={20} color="#38bdf8" />
        </Pressable>
      )}
      {onList && (
        <Pressable onPress={onList} style={{ paddingHorizontal: 8 }}>
          <MaterialIcons name="format-list-bulleted" size={20} color="#a78bfa" />
        </Pressable>
      )}
      {onBell && (
        <Pressable onPress={onBell} style={{ paddingLeft: 8 }}>
          <MaterialIcons name="notifications-none" size={20} color="#f59e0b" />
        </Pressable>
      )}
    </View>
  );
}

function CovoiturageStack() {
  return (
    <CovoiturageStackNav.Navigator 
      screenOptions={{ 
        headerShown: true, 
        headerStyle: { backgroundColor: '#00AFF5' }, 
        headerTintColor: 'white',
        headerTitleStyle: { fontWeight: '700', fontSize: 20 }
      }}
    >
      <CovoiturageStackNav.Screen
        name="CovoiturageHome"
        component={CovoiturageScreenBlaBlaCar}
        options={({ navigation }) => ({
          title: 'Covoiturage',
          headerRight: () => (
            <View style={{ flexDirection: 'row', marginRight: 8 }}>
              <Pressable 
                onPress={() => navigation.navigate('CovoiturageMessages')} 
                style={{ paddingHorizontal: 12, paddingVertical: 6 }}
              >
                <MaterialIcons name="chat-bubble-outline" size={24} color="white" />
              </Pressable>
              <Pressable 
                onPress={() => navigation.navigate('CovoiturageMyTrips')} 
                style={{ paddingHorizontal: 12, paddingVertical: 6 }}
              >
                <MaterialIcons name="list" size={24} color="white" />
              </Pressable>
            </View>
          ),
        })}
      />
      <CovoiturageStackNav.Screen name="CovoiturageMyTrips" component={CovoiturageMyTrips} options={{ title: 'Mes trajets' }} />
      <CovoiturageStackNav.Screen name="CovoiturageMessages" component={CovoiturageMessages} options={{ title: 'Messages' }} />
      <CovoiturageStackNav.Screen name="CovoiturageTripDetails" component={CovoiturageTripDetails} options={{ title: 'D�tails' }} />
      <CovoiturageStackNav.Screen name="CovoituragePublish" component={CovoituragePublish} options={{ title: 'Publier un trajet' }} />
      <CovoiturageStackNav.Screen name="CovoiturageRateUser" component={CovoiturageRateUser} options={{ title: 'Noter un utilisateur' }} />
      <CovoiturageStackNav.Screen name="CovoiturageUserProfile" component={CovoiturageUserProfile} options={{ title: 'Profil utilisateur' }} />
    </CovoiturageStackNav.Navigator>
  );
}

function FacturationStack() {
  return (
    <FacturationStackNav.Navigator screenOptions={{ headerShown: true, headerStyle: { backgroundColor: '#0b1220' }, headerTintColor: 'white' }}>
      <FacturationStackNav.Screen name="FacturationHome" component={FacturationScreenComplete} options={{ title: 'Facturation' }} />
      <FacturationStackNav.Screen name="Devis" component={DevisScreen} options={{ title: 'Devis' }} />
    </FacturationStackNav.Navigator>
  );
}

function InspectionsStack() {
  return (
    <InspectionsStackNav.Navigator screenOptions={{ headerShown: false }}>
      <InspectionsStackNav.Screen name="InspectionsHome" component={InspectionsScreenModern} />
      <InspectionsStackNav.Screen name="InspectionWizard" component={InspectionWizardScreen} />
      <InspectionsStackNav.Screen name="InAppNavigation" component={WazeStyleNavigationScreen} />
      <InspectionsStackNav.Screen name="Contacts" component={ContactsScreen} />
    </InspectionsStackNav.Navigator>
  );
}

function ScannerStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="ScannerHome" component={ScannerProScreen} />
      <Stack.Screen name="DocumentViewer" component={DocumentViewerScreen} />
    </Stack.Navigator>
  );
}

function MainTabs() {
  const insets = useSafeAreaInsets();
  const bottom = Math.max(insets.bottom, Platform.OS === 'android' ? 8 : 16);
  const topPad = Platform.OS === 'android' ? 10 : 12;

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarHideOnKeyboard: true,
        tabBarActiveTintColor: '#06b6d4',
        tabBarInactiveTintColor: '#6b7280',
        tabBarBackground: () => (
          <LinearGradient
            colors={['#0b1220', '#0e1930', '#0b1220']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFillObject}
          />
        ),
        tabBarStyle: {
          backgroundColor: 'transparent',
          borderTopWidth: 0,
          paddingBottom: bottom,
          paddingTop: topPad,
          elevation: 12,
          shadowColor: '#00d9ff',
          shadowOpacity: 0.15,
          shadowRadius: 18,
          shadowOffset: { width: 0, height: -6 },
        },
        tabBarItemStyle: {
          paddingTop: Platform.OS === 'android' ? 2 : 4,
          paddingBottom: 0,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
          marginBottom: Platform.OS === 'android' ? 0 : 2,
        },
      }}
    >
      <Tab.Screen 
        name="Inspections" 
        component={InspectionsStack}
        options={{
          title: 'Inspections',
          tabBarLabel: 'Inspections',
          tabBarIcon: ({ color, size, focused }) => (
            <View style={styles.tabIconContainer}>
              <Feather name="check-square" color={focused ? '#e5e7eb' : '#9ca3af'} size={size} />
              {focused && <View style={styles.activeDot} />}
            </View>
          ),
        }}
      />
      <Tab.Screen 
        name="Covoiturage" 
        component={CovoiturageStack}
        options={{
          title: 'Covoiturage',
          tabBarLabel: 'Covoiturage',
          tabBarIcon: ({ color, size, focused }) => (
            <View style={styles.tabIconContainer}>
              <Feather name="users" color={focused ? '#e5e7eb' : '#9ca3af'} size={size} />
              {focused && <View style={styles.activeDot} />}
            </View>
          ),
        }}
      />
      <Tab.Screen 
        name="Scanner" 
        component={ScannerStack}
        options={{
          title: 'Scanner',
          tabBarLabel: 'Scanner',
          tabBarIcon: ({ color, size, focused }) => (
            <View style={styles.tabIconContainer}>
              <Feather name="camera" color={focused ? '#e5e7eb' : '#9ca3af'} size={size} />
              {focused && <View style={styles.activeDot} />}
            </View>
          ),
        }}
      />
      <Tab.Screen 
        name="Facturation" 
        component={FacturationStack}
        options={{
          title: 'Facturation',
          tabBarLabel: 'Facturation',
          tabBarIcon: ({ color, size, focused }) => (
            <View style={styles.tabIconContainer}>
              <Feather name="file-text" color={focused ? '#e5e7eb' : '#9ca3af'} size={size} />
              {focused && <View style={styles.activeDot} />}
            </View>
          ),
        }}
      />
      <Tab.Screen 
        name="Boutique" 
        component={ShopScreenComplete}
        options={{
          title: 'Boutique',
          tabBarLabel: 'Boutique',
          tabBarIcon: ({ color, size, focused }) => (
            <View style={styles.tabIconContainer}>
              <Feather name="shopping-bag" color={focused ? '#e5e7eb' : '#9ca3af'} size={size} />
              {focused && <View style={styles.activeDot} />}
            </View>
          ),
        }}
      />
      {/** Carte d�sactiv�e temporairement (react-native-maps n�cessite un Dev Client rebuild) **/}
      {false && (
        <Tab.Screen 
          name="Carte" 
          component={() => (
            <View style={{ flex:1, backgroundColor:'#0b1220', alignItems:'center', justifyContent:'center' }}>
              <Text style={{ color:'#e5e7eb', fontSize:16, fontWeight:'700' }}>Carte indisponible</Text>
              <Text style={{ color:'#9ca3af', marginTop:8 }}>Rebuild Dev Client requis</Text>
            </View>
          )}
          options={{
            title: 'Carte GPS',
            tabBarLabel: 'Carte',
            tabBarIcon: ({ color, size, focused }) => (
              <View style={styles.tabIconContainer}>
                <Feather name="map" color={focused ? '#e5e7eb' : '#9ca3af'} size={size} />
                {focused && <View style={styles.activeDot} />}
              </View>
            ),
          }}
        />
      )}
      <Tab.Screen 
        name="Profile" 
        component={ProfileScreen}
        options={{
          title: 'Profil',
          tabBarLabel: 'Profil',
          tabBarIcon: ({ color, size, focused }) => (
            <View style={styles.tabIconContainer}>
              <Feather name="user" color={focused ? '#e5e7eb' : '#9ca3af'} size={size} />
              {focused && <View style={styles.activeDot} />}
            </View>
          ),
        }}
      />
    </Tab.Navigator>
  );
}

function RootNavigator() {
  const { loading, user } = useAuth();
  const bypassAuth = (process.env.EXPO_PUBLIC_BYPASS_AUTH === '1');
  React.useEffect(() => {
    // Flush offline inspections when authenticated or bypassed
    if (!loading && (user || bypassAuth)) {
      flushInspectionQueue().catch(() => {});
    }
  }, [loading, user, bypassAuth]);
  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#0b1220' }}>
        <Text style={{ color: '#fff', fontSize: 18 }}>Chargement...</Text>
      </View>
    );
  }
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      {user || bypassAuth ? (
        <Stack.Screen name="Main" component={MainTabs} />
      ) : (
        <>
          <Stack.Screen name="Login" component={LoginScreen} />
          <Stack.Screen name="Signup" component={SignupScreen} />
        </>
      )}
    </Stack.Navigator>
  );
}

class RootErrorBoundary extends React.Component<{ children: React.ReactNode }, { hasError: boolean }> {
  constructor(props: any) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch(error: any, errorInfo: any) {
    console.error('[ErrorBoundary]', error, errorInfo);
  }
  render() {
    if (this.state.hasError) {
      return (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#0b1220', padding: 16 }}>
          <Text style={{ color: '#f87171', fontWeight: '800', fontSize: 16, marginBottom: 8 }}>Une erreur est survenue</Text>
        </View>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  return (
    <>
      {Platform.OS === 'android' && <StatusBar barStyle="light-content" backgroundColor="#0b1220" translucent={false} />}
      <RootErrorBoundary>
        <SafeAreaProvider>
          <AuthProvider>
            <QueryClientProvider client={queryClient}>
              <NavigationContainer>
                <RootNavigator />
              </NavigationContainer>
            </QueryClientProvider>
          </AuthProvider>
        </SafeAreaProvider>
        <Toast />
      </RootErrorBoundary>
    </>
  );
}

const styles = StyleSheet.create({
  tabIconContainer: { alignItems: 'center', justifyContent: 'center' },
  activeDot: { marginTop: 4, height: 3, width: 16, borderRadius: 2, backgroundColor: '#06b6d4' },
});


