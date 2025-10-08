# ✅ Checklist Production - FleetCheck Mobile

## 📋 Avant le Build

### Configuration
- [ ] `.env` configuré avec les vraies valeurs prod
- [ ] `BYPASS_AUTH=0` en production
- [ ] Supabase URL et keys valides
- [ ] EAS projectId configuré dans `expo.config.js`
- [ ] Bundle identifier unique (iOS & Android)
- [ ] Version bump dans `app.json` et `package.json`

### Sécurité
- [ ] Pas de secrets hardcodés dans le code
- [ ] RLS policies testées sur Supabase
- [ ] API keys protégées via env variables
- [ ] HTTPS uniquement pour toutes les requêtes

### Performance
- [ ] Images optimisées (splash, icon, adaptive-icon)
- [ ] TanStack Query cache configuré
- [ ] Offline queue fonctionnelle
- [ ] Pas de console.log en prod (utiliser __DEV__)

### UI/UX
- [ ] Tous les écrans testés sur device réel
- [ ] Loading states partout
- [ ] Error handling gracieux
- [ ] Toast messages informatifs
- [ ] Navigation fluide entre écrans

## 🏗️ Build

### Dev Client
```bash
# Android
eas build --profile development --platform android

# iOS
eas build --profile development --platform ios
```

### Production
```bash
# Android APK
eas build --profile production --platform android

# iOS IPA
eas build --profile production --platform ios
```

### Vérifications Post-Build
- [ ] APK/IPA téléchargé et installé
- [ ] Teste sur plusieurs devices (si possible)
- [ ] Teste toutes les features principales
- [ ] Teste en mode avion (offline)
- [ ] Vérifie les permissions (camera, location, storage)

## 🧪 Tests Critiques

### Authentification
- [ ] Login fonctionne
- [ ] Signup fonctionne
- [ ] Logout fonctionne
- [ ] Session persiste après redémarrage

### Features Principales
- [ ] Création d'inspection complète
- [ ] Upload de photos
- [ ] Signature numérique
- [ ] Publication de trajet covoiturage
- [ ] Scanner de documents
- [ ] Achat de crédits (si activé)

### Synchronisation
- [ ] Données se synchronisent avec Supabase
- [ ] Offline queue fonctionne
- [ ] Pas de data loss

## 📱 Store Submission

### Android (Google Play)
- [ ] App bundle ou APK prêt
- [ ] Screenshots (min 2, recommandé 8)
- [ ] Description courte (80 chars max)
- [ ] Description longue (4000 chars max)
- [ ] Politique de confidentialité URL
- [ ] Catégorie sélectionnée
- [ ] Rating content (PEGI/ESRB)

### iOS (App Store)
- [ ] IPA buildé avec certificat de distribution
- [ ] Screenshots pour toutes les tailles
- [ ] App Store description
- [ ] Keywords (100 chars max)
- [ ] Support URL
- [ ] Privacy policy URL
- [ ] App Store Connect configuré

## 🔍 Monitoring

### Post-Launch
- [ ] Sentry/Crashlytics configuré
- [ ] Analytics setup (si besoin)
- [ ] Error logging actif
- [ ] Performance monitoring

### Supabase
- [ ] Quotas vérifiés
- [ ] Backups configurés
- [ ] Logs activés
- [ ] Alertes configurées

## 📈 Metrics

### À Suivre
- Crash rate
- User retention
- API response times
- Offline queue size
- User feedback/ratings

## 🚀 Go Live

### Jour J
- [ ] Build final uploadé sur stores
- [ ] Version prod testée sur device réel
- [ ] Équipe prête pour support
- [ ] Documentation à jour
- [ ] Changelog publié

### Post-Launch
- [ ] Monitor les premiers retours
- [ ] Corriger les bugs critiques rapidement
- [ ] Préparer les updates futures
- [ ] Collecter les feedbacks utilisateurs

---

**🎉 Prêt pour la production quand toutes les cases sont cochées!**
