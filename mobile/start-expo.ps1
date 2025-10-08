# Script de démarrage Expo - Mobile App New
# Ce script garantit que l'app se lance TOUJOURS depuis mobile-app-new

Write-Host "==============================================" -ForegroundColor Cyan
Write-Host " FleetCheck Mobile App - Démarrage Expo" -ForegroundColor Cyan
Write-Host "==============================================" -ForegroundColor Cyan
Write-Host ""

# Chemin absolu vers mobile-app-new
$mobileAppPath = "C:\Users\mahdi\Documents\Fleetcheeckss-remove-marketplace-feature-sync\mobile-app-new"

# Forcer le changement de répertoire
if (Test-Path $mobileAppPath) {
    Set-Location $mobileAppPath
    Write-Host "Repertoire force: $mobileAppPath" -ForegroundColor Green
} else {
    Write-Host "ERREUR: Repertoire mobile-app-new introuvable!" -ForegroundColor Red
    exit 1
}

Write-Host "Repertoire actuel: $PWD" -ForegroundColor Green
Write-Host ""

# Vérifier que nous sommes bien dans mobile-app-new
$currentPath = Get-Location
if ($currentPath.Path -notlike "*mobile-app-new") {
    Write-Host "ERREUR: Pas dans le bon repertoire!" -ForegroundColor Red
    Write-Host "Attendu: mobile-app-new" -ForegroundColor Red
    Write-Host "Actuel: $currentPath" -ForegroundColor Red
    exit 1
}

Write-Host "Repertoire valide: mobile-app-new" -ForegroundColor Green
Write-Host ""
Write-Host "==============================================" -ForegroundColor Cyan
Write-Host ""

# Demander le mode de lancement
Write-Host "Choisissez le mode de lancement:" -ForegroundColor Yellow
Write-Host "  1. LAN (reseau local - recommande)" -ForegroundColor White
Write-Host "  2. Tunnel (acces internet)" -ForegroundColor White
Write-Host "  3. Local (localhost uniquement)" -ForegroundColor White
Write-Host ""

$choice = Read-Host "Votre choix (1/2/3)"

Write-Host ""
Write-Host "==============================================" -ForegroundColor Cyan

switch ($choice) {
    "1" {
        Write-Host "Demarrage en mode LAN..." -ForegroundColor Cyan
        Write-Host "==============================================" -ForegroundColor Cyan
        Write-Host ""
        npx expo start --clear --lan
    }
    "2" {
        Write-Host "Demarrage en mode Tunnel..." -ForegroundColor Cyan
        Write-Host "==============================================" -ForegroundColor Cyan
        Write-Host ""
        npx expo start --clear --tunnel
    }
    "3" {
        Write-Host "Demarrage en mode Local..." -ForegroundColor Cyan
        Write-Host "==============================================" -ForegroundColor Cyan
        Write-Host ""
        npx expo start --clear
    }
    default {
        Write-Host "Choix invalide. Demarrage en mode LAN par defaut..." -ForegroundColor Yellow
        Write-Host "==============================================" -ForegroundColor Cyan
        Write-Host ""
        npx expo start --clear --lan
    }
}

