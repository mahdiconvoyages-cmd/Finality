# 🪟 Guide Windows PowerShell - FleetCheck Mobile

## 🚀 Commandes PowerShell pour Tester

### 📦 Étape 1: Installation

```powershell
# Naviguer vers le dossier mobile
cd mobile

# Installer les dépendances
npm install

# Si erreur, essayer:
npm install --legacy-peer-deps
```

### ⚙️ Étape 2: Configuration

```powershell
# Créer le fichier .env (copier manuellement ou:)
Copy-Item .env.example .env

# Ouvrir .env pour éditer
notepad .env
```

**Dans `.env`, mets:**
```env
EXPO_PUBLIC_SUPABASE_URL=https://ton-projet.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=ta-cle-anon
EXPO_PUBLIC_BYPASS_AUTH=1
```

### 🎯 Étape 3: Lancer l'App

```powershell
# Option 1: Expo Go (Recommandé pour débuter)
npm start

# Option 2: Avec cache clear si problème
npm start -- --clear

# Option 3: Mode tunnel (si réseau bloque)
npm start -- --tunnel
```

### 📱 Étape 4: Sur ton Téléphone

1. **Installe Expo Go:**
   - [Android Play Store](https://play.google.com/store/apps/details?id=host.exp.exponent)
   - [iOS App Store](https://apps.apple.com/app/expo-go/id982107779)

2. **Scanne le QR code** affiché dans PowerShell

3. **Teste l'app!**

## 🔧 Commandes Utiles

### Tests & Vérifications

```powershell
# Vérifier TypeScript (optionnel)
npx tsc --noEmit

# Lister les fichiers
Get-ChildItem -Recurse -File | Select-Object Name

# Vérifier la version Node
node --version
# Doit être >= 18

# Vérifier npm
npm --version
```

### Nettoyage

```powershell
# Clear cache Expo
npm start -- --clear

# Clear cache Metro
npx expo start -c

# Supprimer node_modules et réinstaller
Remove-Item -Recurse -Force node_modules
npm install
```

### Build APK (Avancé)

```powershell
# Installer EAS CLI globalement
npm install -g eas-cli

# Login Expo
eas login

# Build APK de développement
eas build --profile development --platform android

# Build APK de production
eas build --profile production --platform android
```

## 🐛 Résolution de Problèmes

### Erreur: "Cannot find module"
```powershell
# Supprimer node_modules et package-lock
Remove-Item -Recurse -Force node_modules
Remove-Item package-lock.json

# Réinstaller
npm install
```

### Erreur: "Port already in use"
```powershell
# Trouver le processus sur port 8081
netstat -ano | findstr :8081

# Tuer le processus (remplace PID par le numéro)
taskkill /PID <PID> /F

# Ou lancer sur un autre port
npm start -- --port 8082
```

### Erreur: "Network response timed out"
```powershell
# Essayer le mode tunnel
npm start -- --tunnel

# Ou vérifier ton pare-feu Windows
# Autoriser Node.js dans le pare-feu
```

### QR Code ne s'affiche pas
```powershell
# Relancer avec reset cache
npm start -- --reset-cache

# Ou ouvrir manuellement dans le navigateur
# URL affiché dans le terminal
```

## 📊 Vérifier que tout Fonctionne

```powershell
# Test 1: Node version
node --version
# ✅ Doit afficher v18.x ou plus

# Test 2: npm fonctionne
npm --version
# ✅ Doit afficher 9.x ou plus

# Test 3: Fichiers présents
Test-Path .env
# ✅ Doit afficher True

# Test 4: Dépendances installées
Test-Path node_modules
# ✅ Doit afficher True

# Test 5: Expo fonctionne
npx expo --version
# ✅ Doit afficher ~54.0
```

## 🎮 Workflow Complet

```powershell
# 1. Aller dans le dossier
cd C:\ton\chemin\project\mobile

# 2. Installer
npm install

# 3. Configurer .env
Copy-Item .env.example .env
notepad .env
# Remplir les valeurs Supabase

# 4. Lancer
npm start

# 5. Scanner le QR code avec Expo Go

# 6. Profiter! 🎉
```

## 🔥 Script PowerShell Complet

Créer un fichier `start.ps1`:

```powershell
# start.ps1
Write-Host "🚀 Démarrage FleetCheck Mobile..." -ForegroundColor Green

# Vérifier Node
$nodeVersion = node --version
Write-Host "Node version: $nodeVersion" -ForegroundColor Cyan

# Vérifier .env
if (-not (Test-Path .env)) {
    Write-Host "⚠️  Fichier .env manquant!" -ForegroundColor Yellow
    Write-Host "Création depuis .env.example..." -ForegroundColor Yellow
    Copy-Item .env.example .env
    Write-Host "✅ .env créé! Édite-le avec tes valeurs Supabase" -ForegroundColor Green
    notepad .env
    Read-Host "Appuie sur Entrée quand c'est fait"
}

# Vérifier node_modules
if (-not (Test-Path node_modules)) {
    Write-Host "📦 Installation des dépendances..." -ForegroundColor Cyan
    npm install
}

# Lancer Expo
Write-Host "🎬 Lancement de l'app..." -ForegroundColor Green
npm start
```

**Utiliser:**
```powershell
# Rendre le script exécutable (première fois)
Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned

# Lancer le script
.\start.ps1
```

## 📱 Alternatives de Test

### Option 1: Expo Go (Simple)
- Installe Expo Go
- Scanne QR code
- ✅ Rapide pour tester

### Option 2: Émulateur Android
```powershell
# Installer Android Studio
# Créer un émulateur dans AVD Manager
# Puis:
npm run android
```

### Option 3: Dev Client (Pro)
```powershell
# Build une fois
eas build --profile development --platform android

# Installer l'APK sur ton device
# Puis lancer:
npm start --dev-client
```

## ✅ Checklist Finale

Avant de tester:
- [ ] Node.js 18+ installé
- [ ] npm fonctionne
- [ ] Dossier `mobile` ouvert dans PowerShell
- [ ] `npm install` terminé
- [ ] `.env` créé et rempli
- [ ] Expo Go installé sur le téléphone
- [ ] Téléphone et PC sur le même WiFi
- [ ] Pare-feu n'est pas bloquant

## 🎉 C'est Parti!

```powershell
cd mobile
npm install
npm start
# Scanne le QR code et GO! 🚀
```

---

**Besoin d'aide?** Check [QUICKSTART.md](QUICKSTART.md) ou ouvre une issue!
