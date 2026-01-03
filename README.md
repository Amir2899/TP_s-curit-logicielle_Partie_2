# Automatisation d'Injection de Code et Sécurité Android

**TP de Master 2 ICO - Sécurité des Applications Mobiles**

Ce projet présente une solution d'automatisation complète pour l'injection de code (Hooking) dans une application Android existante.

Le script TypeScript développé (`patch-apk.ts`) permet de décompiler un APK, d'y injecter un mécanisme de sécurité externe (détection d'émulateur et de root), de modifier le bytecode Smali pour activer cette sécurité, et de gérer la reconstruction complète de l'application (recompilation, alignement, signature V2, installation).

## Fonctionnalités Principales

* **Détection d'environnement :** Localisation automatique du SDK Android, de adb, zipalign et apksigner sur la machine Windows, sans nécessité de configuration manuelle des variables d'environnement.
* **Injection de Code Smali :** Insertion d'une classe `SecurityCheck` personnalisée dans l'arborescence décompilée.
* **Hooking Dynamique :** Modification programmatique du fichier `MainActivity.smali` pour injecter l'appel à la sécurité au sein de la méthode `onCreate`.
* **Correction Automatique du Manifeste :** Modification de l'attribut `extractNativeLibs` dans le `AndroidManifest.xml` pour résoudre les conflits de compression des bibliothèques natives.
* **Reconstruction et Signature :** Chaîne de build complète incluant l'alignement (Zipalign) et la signature via le schéma V2 (Apksigner) pour assurer la compatibilité avec Android 14+.
* **Déploiement Automatisé :** Installation de l'application modifiée sur l'émulateur connecté via ADB.

## Prérequis

Pour exécuter ce projet, l'environnement suivant est requis :
* **Node.js** (et npm)
* **Android Studio** (avec SDK Platform-Tools et Build-Tools installés)
* **Java JDK** (nécessaire pour le keystore et les outils de signature)
* Un émulateur Android actif ou un appareil physique connecté en USB (mode débogage activé).

## Installation

1. Cloner ce dépôt :
   ```bash
   git clone https://github.com/Amir2899/TP_s-curit-logicielle_Partie_2.git
   cd Hack_Mascot_Automation

2. Utilisation : 
    npx ts-node patch-apk.tss