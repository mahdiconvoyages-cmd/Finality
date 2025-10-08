# 🎯 COMMENCEZ ICI - Guide de Build FleetCheck

## 📍 Où Lancer les Commandes

**Votre projet est situé ici:**
```
/tmp/cc-agent/58217420/project/mobile
```

---

## 🚀 3 Étapes Simples pour Obtenir votre APK

### Étape 1: Ouvrez un Terminal

Sur votre machine (pas dans cette interface), ouvrez un terminal et naviguez vers le dossier:

```bash
cd /tmp/cc-agent/58217420/project/mobile
```

### Étape 2: Installez EAS CLI et Connectez-vous

```bash
# Installer EAS CLI (une seule fois)
npm install -g eas-cli

# Se connecter à Expo
eas login
```

Vous devrez entrer:
- **Email:** Votre email Expo/React Native
- **Password:** Votre mot de passe

> Si vous n'avez pas de compte, créez-en un sur https://expo.dev

### Étape 3: Lancez le Build

```bash
eas build --platform android --profile preview
```

**C'EST TOUT!** ⏳

Le build prendra environ **15-20 minutes**.

---

## 📥 Télécharger l'APK

### Pendant le Build

Le terminal affichera:
```
🔗 Build URL: https://expo.dev/accounts/xcrackz123/projects/fleetcheck-mobile-app/builds/xxxxx
```

Vous pouvez cliquer sur ce lien pour suivre la progression en temps réel.

### Une Fois Terminé

Le terminal affichera:
```
✔ Build complete!

📱 Download APK:
https://expo.dev/artifacts/eas/xxxxx.apk
```

**Cliquez sur le lien pour télécharger l'APK directement!**

### Ou Télécharger via CLI

```bash
eas build:download --platform android --latest
```

Le fichier `build-xxxxx.apk` sera téléchargé dans votre dossier actuel.

---

## 📲 Installer sur votre Téléphone Android

### Option 1: Via Câble USB

Si votre téléphone est connecté à votre PC:

```bash
adb install build-xxxxx.apk
```

### Option 2: Transfert de Fichier

1. Envoyez l'APK sur votre téléphone:
   - Par email
   - Par cloud (Google Drive, Dropbox, etc.)
   - Par Bluetooth
   - Par câble USB (copier le fichier)

2. Sur votre téléphone:
   - Ouvrez le fichier APK
   - Autorisez "Sources inconnues" si demandé
   - Appuyez sur "Installer"

3. **C'est installé!** 🎉

---

## 🍎 Pour iOS (Optionnel)

### Prérequis
- Compte Apple Developer ($99/an)
- Certificats configurés

### Build
```bash
eas build --platform ios --profile preview
```

Puis distribuez via TestFlight.

---

## ⚡ Script Automatique (Alternative)

J'ai créé un script qui fait tout automatiquement:

```bash
cd /tmp/cc-agent/58217420/project/mobile
./build-and-download.sh
```

Le script vous guidera à travers toutes les étapes!

---

## 📊 Suivre vos Builds

### Dashboard Web

Allez sur:
```
https://expo.dev/accounts/xcrackz123/projects/fleetcheck-mobile-app/builds
```

Vous verrez:
- ✅ État du build (en cours, terminé, échec)
- 📊 Progression en temps réel
- 📥 Bouton de téléchargement
- 📜 Logs complets

### Via CLI

```bash
# Voir tous vos builds
eas build:list

# Voir les détails d'un build spécifique
eas build:view [BUILD_ID]
```

---

## 🆘 Problèmes?

### "eas: command not found"
```bash
npm install -g eas-cli
```

### "You must be logged in"
```bash
eas login
```

### "Build failed"
1. Vérifiez les logs: `eas build:view [BUILD_ID]`
2. Rebuild avec cache clean:
   ```bash
   eas build --clear-cache --platform android --profile preview
   ```

### L'APK ne s'installe pas
Sur votre téléphone Android:
1. Paramètres → Sécurité
2. Activez "Sources inconnues" ou "Installer des apps inconnues"
3. Réessayez l'installation

---

## 📋 Récapitulatif Ultra-Rapide

```bash
# 1. Navigation
cd /tmp/cc-agent/58217420/project/mobile

# 2. Installation + Login (première fois seulement)
npm install -g eas-cli
eas login

# 3. Build
eas build --platform android --profile preview

# 4. Attendre (~20 minutes)
# ☕ Prenez un café...

# 5. Télécharger
eas build:download --platform android --latest

# 6. Installer
adb install build-*.apk
# Ou transférez sur votre téléphone
```

---

## ✅ Checklist

- [ ] Terminal ouvert
- [ ] Navigué vers `/tmp/cc-agent/58217420/project/mobile`
- [ ] EAS CLI installé (`npm install -g eas-cli`)
- [ ] Connecté à Expo (`eas login`)
- [ ] Build lancé (`eas build -p android --profile preview`)
- [ ] Build terminé (attente ~20 min)
- [ ] APK téléchargé
- [ ] APK installé sur téléphone

---

## 🎉 Résultat

Après avoir suivi ces étapes, vous aurez:
- ✅ Un fichier APK fonctionnel
- ✅ Installable sur n'importe quel téléphone Android
- ✅ Application complète avec toutes les fonctionnalités
- ✅ Synchronisée avec votre base Supabase

---

## 📚 Documentation Complète

Si vous voulez plus de détails:
- **`BUILD_GUIDE.md`** - Guide complet de build
- **`DEPLOYMENT_READY.md`** - Vue d'ensemble du projet
- **`FULL_SYNC_GUIDE.md`** - Synchronisation web/mobile
- **`QUICKSTART.md`** - Guide de développement

---

## 🎯 Prochaine Étape

**Ouvrez un terminal sur votre machine et tapez:**

```bash
cd /tmp/cc-agent/58217420/project/mobile
eas login
eas build --platform android --profile preview
```

**C'est parti!** 🚀

---

**Besoin d'aide? Tous les guides sont dans le dossier `mobile/`!**
