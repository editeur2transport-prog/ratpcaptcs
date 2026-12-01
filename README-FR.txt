RATP CAP TCS — Portail d'exploitation (version gratuite de départ)
====================================================================

Ce projet est une base de site prête à configurer. Il n'est PAS encore publié sur Internet.
Il utilise :
- Vercel (hébergement gratuit selon les limites de l'offre)
- Supabase (authentification + base de données, offre gratuite selon les limites)
- Connexion conducteur par matricule + mot de passe
- Pseudo Roblox et nom/prénom
- Espace conducteur et horaires individuels
- Administration privée : création de comptes, suspension, licenciement, réactivation
- Création et publication des services/plannings

IMPORTANT
---------
Le logo affiché dans cette première version est un cartouche texte « CAP » provisoire.
Pour utiliser le logo officiel RATP CAP, ajoute un fichier logo autorisé fourni par toi
dans le projet et remplace le cartouche dans index.html. Ne récupère pas un logo au hasard.

ÉTAPES DE MISE EN LIGNE
-----------------------
1) Crée un compte Supabase sur https://supabase.com et un nouveau projet.
2) Dans Supabase > SQL Editor, exécute le contenu de supabase/schema.sql.
3) Dans Supabase > Project Settings > API, copie :
   - Project URL
   - anon/public key
   Colle-les dans config.js (SUPABASE_URL et SUPABASE_ANON_KEY).
   Ne mets JAMAIS la service_role key dans config.js ou dans le navigateur.
4) Installe l'outil Supabase CLI et lie le dossier au projet :
   supabase login
   supabase link --project-ref TON_PROJECT_REF
5) Déploie les fonctions :
   supabase functions deploy admin-create-user
   supabase functions deploy admin-update-user
6) Dans Supabase > Edge Functions > Secrets, vérifie que les secrets standards
   SUPABASE_URL, SUPABASE_ANON_KEY et SUPABASE_SERVICE_ROLE_KEY sont disponibles.
   La service role key reste uniquement côté serveur.
7) Crée ton premier utilisateur admin :
   - Dans Supabase > Authentication > Users, crée un utilisateur avec l'adresse
     admin@ratpcaptcs.invalid et un mot de passe solide.
   - Copie son UUID.
   - Dans SQL Editor, exécute en remplaçant UUID_ADMIN par cet UUID :

   insert into public.profiles (id, matricule, display_name, roblox_username, role, status)
   values ('UUID_ADMIN', 'ADMIN', 'Administrateur RATP CAP TCS', 'Administrateur', 'admin', 'active');

8) Publie le dossier sur GitHub puis importe le dépôt dans https://vercel.com.
   Choisis le dossier racine du projet. Aucun build command n'est nécessaire pour cette
   version HTML/CSS/JS. Vercel fournira une adresse gratuite en vercel.app.

UTILISATION
-----------
- Les conducteurs se connectent avec leur matricule et mot de passe.
- Tu crées leurs comptes depuis Administration > Personnel.
- Tu ajoutes les services depuis Administration > Plannings.
- Licencier bloque l'accès en conservant le dossier et les archives.
- Suspendre bloque temporairement l'accès. Réactiver rétablit l'accès.

SÉCURITÉ ET LIMITES
-------------------
- Choisis un mot de passe administrateur unique et difficile à deviner.
- Ne partage jamais les clés secrètes Supabase.
- Les mots de passe conducteurs ne sont jamais affichés après création.
- Cette version est un socle initial : sauvegardes, journal d'audit complet,
  modification des profils, suppression définitive et gestion avancée des services
  pourront être ajoutés ensuite.
- RATP CAP TCS ici est un portail communautaire pour un jeu Roblox, non affilié
  officiellement à RATP CAP. Utilise uniquement les logos/images que tu es autorisé
  à employer.
