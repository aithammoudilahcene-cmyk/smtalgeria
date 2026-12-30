# Guide de Mise en Ligne — SMT Algérie (www.smtalgeria.com) — Version 2

## Nouveautés intégrées (Catalogue 2026 + Charte SMT + Logo Officiel SISC)
- **Charte 100 % couleurs SMT** (Bleu SMT `#0B4F8A`, Bleu accent `#1D78C1`, Gris métallique `#5B646D`) — sans la palette verte du catalogue turc.
- **Logos officiels intégrés** : `assets/images/brand/logo-smt.jpg` et `assets/images/brand/logo-sisc.jpg` (en-tête, pied de page et les 6 fiches techniques PDF).
- **Données techniques exactes du catalogue 2026** :
  - Série MS (MS-300, MS-350, MS-400)
  - Série MSP Jet-Pulse (MSP-200, MSP-350, MSP-400)
  - Centrales SNF Vibratoires (SNF-30, 60, 90, 120, 150 — jusqu'à 130 000 m³/h)
  - Centrales SWF Jet-Pulse (SWF-30, 60, 90, 120, 150 — jusqu'à 130 000 m³/h)
  - Presses à Briquettes (TH828, TH828D, TH1200) & Broyeur PSR 400
  - Accessoires Galvanisés & Vannes Automatiques
  - Compresseurs à Vis PM VSD (DHF-30PM) & Stations Complètes d'Air Comprimé

## 1. Déploiement sur GitHub Pages
1. Décompressez `smtalgeria-website-v2.zip` et poussez tout son contenu à la racine de votre dépôt GitHub (`index.html`, `CNAME`, `sitemap.xml`, `robots.txt`, `assets/`).
2. Dans **Settings → Pages** : Branch `main` / `/ (root)` → **Save**.

## 2. Configuration DNS sur LWS (smtalgeria.com)
- **4 enregistrements `A`** sur `@` : `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`
- **1 enregistrement `CNAME`** sur `www` → `<votre-identifiant-github>.github.io`
- Conservez les enregistrements `MX`, `SPF`, `DKIM` de LWS pour `contact@smtalgeria.com`.
- Activez **Enforce HTTPS** dans GitHub Pages après propagation.

## 3. Connexion Google Sheets (Leads PDF & PPI 2027)
1. Créez un Google Sheet → **Extensions → Apps Script** → collez `scripts/google-apps-script-leads.gs`.
2. **Déployer → Application Web** (*Exécuter en tant que : Moi* / *Qui a accès : Tout le monde*).
3. Collez l'URL obtenue dans `assets/js/leads.js` (`APPS_SCRIPT_URL`).

## 4. Google Search Console
Soumettez `https://www.smtalgeria.com/sitemap.xml` après validation TXT chez LWS.
  
