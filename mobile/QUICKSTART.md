# ⚡ Guide de Démarrage Rapide - FleetCheck Mobile

## 🎯 Objectif
Avoir l'app qui tourne en **5 minutes**.

## 📝 Étapes

### 1. Cloner & Installer
```bash
cd mobile
npm install
```

### 2. Configurer Supabase

**Créer `.env`:**
```bash
cp .env.example .env
```

**Éditer `.env`:**
```env
EXPO_PUBLIC_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=YOUR-ANON-KEY
EXPO_PUBLIC_BYPASS_AUTH=1
```

> **Tip:** Mettez `BYPASS_AUTH=1` pour tester sans créer de compte

### 3. Lancer l'App

**Option A: Expo Go (Simple)**
```bash
npm start
```
Scannez le QR code avec Expo Go

**Option B: Dev Client (Recommandé)**
```bash
# Build une fois
eas build --profile development --platform android

# Puis
npm start --dev-client
```

## ✅ Test Rapide

1. **Lance l'app** - Tu devrais voir l'écran de login
2. **Skip auth** - Si `BYPASS_AUTH=1`, direct au dashboard
3. **Teste une feature:**
   - 📋 Inspections tab
   - 🚗 Covoiturage tab
   - 📸 Scanner tab

## 🚨 Problèmes Courants

### "Cannot connect to Supabase"
- Vérifie ton `.env`
- Vérifie que Supabase est en ligne
- Essaie `npm start -- --clear`

### "App crashes on launch"
```bash
# Clear tout
npm start -- --clear

# Si toujours pas bon
rm -rf node_modules
npm install
```

### "Maps ne charge pas"
Les maps sont optionnelles. L'app fonctionne sans.

## 🎉 C'est Parti!

Tu es prêt! Explore les différents onglets:

- **Inspections:** Créer des inspections de véhicules
- **Covoiturage:** Publier/chercher des trajets
- **Scanner:** Scanner des documents
- **Facturation:** Gérer devis et factures
- **Boutique:** Acheter des crédits
- **Profil:** Paramètres et déconnexion

## 📚 Prochaines Étapes

- [README complet](README.md) - Docs détaillées
- [EAS Build](eas.json) - Config de build
- [Supabase](https://supabase.com/docs) - Docs Supabase

---

**Besoin d'aide?** Ouvre une issue sur GitHub!
