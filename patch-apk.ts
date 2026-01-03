import { execSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';

// --- CONFIGURATION ---
const APK_NAME = 'app-debug.apk';
const WORK_DIR = 'mascot-decompiled';
const OUTPUT_APK = 'mascot-final.apk';
const ALIGNED_APK = 'mascot-aligned.apk';

// --- UTILITAIRES ---
const run = (cmd: string) => {
    console.log(`\n> ${cmd}`);
    try {
        execSync(cmd, { stdio: 'inherit' });
    } catch (e) {
        console.error(` Erreur critique sur : ${cmd}`);
        process.exit(1);
    }
};

// Trouve le dossier SDK Android
const getSdkPath = (): string => {
    return path.join(process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local'), 'Android', 'Sdk');
};

// Trouve les outils de build (zipalign, apksigner)
const findBuildTools = (): string => {
    const sdkPath = getSdkPath();
    const buildToolsPath = path.join(sdkPath, 'build-tools');
    
    if (!fs.existsSync(buildToolsPath)) throw new Error("Impossible de trouver le dossier build-tools !");

    // On prend la version la plus récente
    const versions = fs.readdirSync(buildToolsPath).sort().reverse();
    const latest = versions[0];
    console.log(` Outils Build trouvés : ${latest}`);
    return path.join(buildToolsPath, latest);
};

// Trouve ADB (Platform-tools)
const findAdb = (): string => {
    const sdkPath = getSdkPath();
    const adbPath = path.join(sdkPath, 'platform-tools', 'adb.exe');
    if (!fs.existsSync(adbPath)) throw new Error("Impossible de trouver adb.exe !");
    console.log(` ADB trouvé : ${adbPath}`);
    return adbPath;
};

console.log(" === PROTOCOLE AUTO-HACK ACTIVÉ === ");

// 1. NETTOYAGE
if (fs.existsSync(WORK_DIR)) fs.rmSync(WORK_DIR, { recursive: true, force: true });
if (fs.existsSync(OUTPUT_APK)) fs.unlinkSync(OUTPUT_APK);
if (fs.existsSync(ALIGNED_APK)) fs.unlinkSync(ALIGNED_APK);

// 2. DÉCOMPILATION
console.log(" Décompilation...");
run(`apktool d ${APK_NAME} -o ${WORK_DIR}`);

// 3. INJECTION DU FICHIER SMALI (L'ARME)
console.log(" Copie de SecurityCheck.smali...");
const packagePath = path.join('com', 'example', 'mascot');
let smaliDir = path.join(WORK_DIR, 'smali_classes4', packagePath);
if (!fs.existsSync(smaliDir)) smaliDir = path.join(WORK_DIR, 'smali', packagePath);

fs.copyFileSync('SecurityCheck.smali', path.join(smaliDir, 'SecurityCheck.smali'));
console.log(` SecurityCheck injecté dans : ${smaliDir}`);

// 4. MODIFICATION DU MAIN ACTIVITY
console.log(" Modification de MainActivity.smali...");
const mainActivityFile = path.join(smaliDir, 'MainActivity.smali');
let smaliContent = fs.readFileSync(mainActivityFile, 'utf-8');

const hookCode = `
    # --- INJECTION HACK ---
    sget-object v0, Lcom/example/mascot/SecurityCheck;->INSTANCE:Lcom/example/mascot/SecurityCheck;
    move-object v1, p0
    check-cast v1, Landroid/content/Context;
    invoke-virtual {v0, v1}, Lcom/example/mascot/SecurityCheck;->performChecks(Landroid/content/Context;)V
    # --- FIN INJECTION ---
`;

const targetLine = "invoke-super {p0, p1}, Landroidx/activity/ComponentActivity;->onCreate(Landroid/os/Bundle;)V";

if (smaliContent.includes(targetLine)) {
    smaliContent = smaliContent.replace(targetLine, targetLine + "\n" + hookCode);
    fs.writeFileSync(mainActivityFile, smaliContent);
    console.log(" Hook injecté dans onCreate !");
} else {
    console.error(" Impossible de trouver l'endroit où injecter le code !");
    process.exit(1);
}

// 5. CORRECTION MANIFEST
console.log(" Correction du AndroidManifest.xml...");
const manifestPath = path.join(WORK_DIR, 'AndroidManifest.xml');
let manifestContent = fs.readFileSync(manifestPath, 'utf-8');
manifestContent = manifestContent.replace('android:extractNativeLibs="false"', 'android:extractNativeLibs="true"');
fs.writeFileSync(manifestPath, manifestContent);

// 6. RECOMPILATION
console.log(" Recompilation...");
run(`apktool b ${WORK_DIR} -o ${OUTPUT_APK}`);

// 7. ALIGNEMENT & SIGNATURE
const toolsPath = findBuildTools();
const zipalign = path.join(toolsPath, 'zipalign.exe');
const apksigner = path.join(toolsPath, 'apksigner.bat');
const keystore = path.join(os.homedir(), '.android', 'debug.keystore');

console.log("Alignement...");
run(`"${zipalign}" -p -f -v 4 ${OUTPUT_APK} ${ALIGNED_APK}`);

console.log(" Signature...");
run(`"${apksigner}" sign --ks "${keystore}" --ks-pass pass:android --key-pass pass:android ${ALIGNED_APK}`);

// 8. INSTALLATION (Avec détection automatique d'ADB)
console.log(" Installation sur l'émulateur...");
const adb = findAdb();
run(`"${adb}" install -r ${ALIGNED_APK}`);

console.log(" === SUCCÈS : APP PIRATÉE INSTALLÉE === ");