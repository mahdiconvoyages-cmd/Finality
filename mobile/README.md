# 📱 FleetCheck Mobile

Application mobile professionnelle de gestion de flotte avec React Native, Expo et Supabase.

## 🚀 Démarrage Rapide

```bash
# Installation
npm install

# Lancer en mode développement
npm start

# Lancer sur Android
npm run android

# Lancer sur iOS
npm run ios
```

## 📋 Prérequis

- Node.js 18+
- Expo CLI
- Un compte Supabase configuré
- Android Studio ou Xcode (pour émulateur)

## ⚙️ Configuration

1. **Créer `.env`:**
```bash
cp .env.example .env
```

2. **Variables d'environnement:**
```env
EXPO_PUBLIC_SUPABASE_URL=https://votre-projet.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=votre-cle-anon
EXPO_PUBLIC_BYPASS_AUTH=0
```

3. **Mapbox (optionnel):**
```env
EXPO_PUBLIC_MAPBOX_TOKEN=votre-token-mapbox
```

## 🎯 Fonctionnalités

### 🚗 Inspections
- Wizard d'inspection en 7 étapes
- Photos géolocalisées
- Signature numérique
- Mode hors-ligne avec queue
- Synchronisation auto

### 🚕 Covoiturage
- Interface BlaBlaCar-style
- Publication de trajets
- Recherche et réservation
- Messages intégrés
- Notation utilisateurs

### 📸 Scanner Pro
- Scanner de documents
- OCR intégré
- Export PDF
- Galerie de documents

### 💰 Facturation
- Création de devis
- Gestion des factures
- Suivi des paiements
- Export PDF

### 🛒 Boutique
- Système de crédits
- Achats in-app
- Historique des transactions

### 🗺️ Navigation GPS
- Style Waze
- Guidage vocal FR
- Carte 3D Mapbox
- Fallback Google Maps

## 🏗️ Architecture

```
mobile/
├── src/
│   ├── components/      # Composants réutilisables
│   ├── contexts/        # Auth, Theme...
│   ├── hooks/           # Custom hooks
│   ├── lib/             # Supabase client
│   ├── navigation/      # Background tasks
│   ├── screens/         # Écrans de l'app
│   ├── services/        # API & logique métier
│   ├── theme/           # Couleurs & styles
│   └── types/           # Types TypeScript
├── App.tsx              # Point d'entrée
├── app.json             # Config Expo
└── eas.json             # Config build
```

## 📦 Stack Technique

- **Framework:** React Native 0.81 + Expo 54
- **Navigation:** React Navigation v7
- **State:** TanStack Query v5
- **Database:** Supabase
- **Maps:** React Native Maps
- **UI:** React Native Paper
- **Types:** TypeScript 5+

## 🔐 Authentification

```typescript
import { useAuth } from './src/contexts/AuthContext';

function Screen() {
  const { user, signIn, signOut } = useAuth();

  // Utiliser user, signIn, signOut...
}
```

## 📡 API Supabase

```typescript
import { supabase } from './src/lib/supabase';

// Récupérer des données
const { data, error } = await supabase
  .from('missions')
  .select('*')
  .eq('user_id', user.id);
```

## 🎨 Thème

L'app utilise un thème dark moderne:
- Background: `#0b1220`
- Cards: `#1e293b`
- Accent: `#3b82f6`
- Gradients: Linear avec couleurs dynamiques

## 📱 Build Production

### Dev Client (Recommandé)
```bash
# Build dev client
eas build --profile development --platform android

# Installer sur device
eas build:run -p android

# Lancer l'app
npm start --dev-client
```

### APK de production
```bash
# Build production
eas build --profile production --platform android

# Build preview
eas build --profile preview --platform android
```

## 🧪 Tests

```bash
# Lancer les tests (si configurés)
npm test

# Type checking
npx tsc --noEmit
```

## 🐛 Debug

### Logs
```bash
# Logs Android
npx react-native log-android

# Logs iOS
npx react-native log-ios

# Logs Expo
npm start -- --clear
```

### Common Issues

**Erreur de build:**
```bash
cd android && ./gradlew clean
cd .. && npm start -- --clear
```

**Supabase timeout:**
- Vérifier les variables d'env
- Vérifier la connexion internet
- Vérifier les RLS policies

**Maps ne charge pas:**
- Vérifier le token Mapbox
- Rebuild le dev client

## 📚 Documentation

- [Expo Docs](https://docs.expo.dev/)
- [React Navigation](https://reactnavigation.org/)
- [Supabase Docs](https://supabase.com/docs)
- [TanStack Query](https://tanstack.com/query)

## 🤝 Contribution

1. Fork le projet
2. Créer une branche (`git checkout -b feature/AmazingFeature`)
3. Commit (`git commit -m 'Add AmazingFeature'`)
4. Push (`git push origin feature/AmazingFeature`)
5. Ouvrir une Pull Request

## 📄 Licence

Propriétaire - FleetCheck © 2025

## 👨‍💻 Support

Pour toute question:
- Email: support@fleetcheck.com
- GitHub Issues: [Créer un ticket](https://github.com/xcrackzz/main/issues)

---

**Version:** 1.0.0
**Dernière mise à jour:** Janvier 2025
