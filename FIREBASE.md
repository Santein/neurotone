# Collegare il contatore a Firebase

Guida passo passo. Non serve sapere nulla di Firebase in partenza, e non serve installare niente:
il progetto parla con Firestore via API REST, quindi **nessuna dipendenza viene aggiunta al bundle**.

Tempo richiesto: circa 10 minuti.

> **Il contatore funziona già senza fare nulla di tutto questo.** Se salti questa guida, il numero in
> home conta le dosi assunte su quel dispositivo e l'etichetta lo dice esplicitamente. Firebase serve
> solo a renderlo un totale globale, condiviso fra tutti i visitatori.

---

## Prima: due cose da sapere

**1. La chiave API di Firebase è pubblica, e va bene così.** Finirà nel codice JavaScript scaricato dal
browser di chiunque visiti il sito. Non è una password e non è una fuga di dati: Firebase è progettato
così. Quello che protegge davvero il database sono le **regole di sicurezza** del passo 5 — è l'unico
passo che non puoi saltare.

**2. Questo è un contatore vanità, non un dato contabile.** Con le regole del passo 5 chiunque può, al
massimo, incrementarlo di uno per richiesta. Non può leggere altro, non può cancellarlo, non può
azzerarlo. Se un giorno qualcuno si divertisse a gonfiarlo, il danno sarebbe un numero sbagliato in
home. In fondo alla guida trovi come stringere ulteriormente, se ti interessa.

---

## Passo 1 — Crea il progetto

1. Vai su **https://console.firebase.google.com** e accedi con il tuo account.
2. Clicca **Crea un progetto** (o *Add project*).
3. Nome: `neurotone`. Firebase genererà un ID tipo `neurotone-a1b2c` — **quell'ID ti servirà**, non il
   nome che hai scritto tu.
4. Alla domanda su Google Analytics rispondi **no**: non serve e aggiungerebbe tracciamento a un sito
   che dichiara di non averne.
5. Aspetta la creazione, poi **Continua**.

---

## Passo 2 — Crea il database Firestore

1. Nel menu a sinistra: **Build → Firestore Database**.
2. Clicca **Crea database**.
3. Scegli **Avvia in modalità produzione** (*production mode*). Blocca tutto di default — è quello che
   vogliamo, perché al passo 5 apriremo solo la fessura che ci serve.
4. Località: scegline una vicina ai tuoi utenti, ad esempio `eur3 (europe-west)`.
   **Attenzione: la località non è modificabile in seguito.**
5. **Abilita**.

---

## Passo 3 — Crea il documento del contatore

Il codice incrementa un documento che deve già esistere. Lo crei a mano, una volta sola.

1. In Firestore, clicca **Avvia raccolta** (*Start collection*).
2. **ID raccolta**: `stats` → Avanti.
3. **ID documento**: scrivi esattamente `doses` (non usare "ID automatico").
4. Aggiungi un campo:
   - Campo: `total`
   - Tipo: **number**
   - Valore: `0`
5. **Salva**.

Alla fine devi vedere: `stats` › `doses` › `total: 0`.

> I contatori per singolo composto (`c_claritas`, `c_mnemosyne`, …) si creano da soli alla prima
> assunzione. Non aggiungerli a mano.

---

## Passo 4 — Prendi le due credenziali

1. Icona **ingranaggio** in alto a sinistra → **Impostazioni progetto**.
2. Nella scheda **Generali**, scorri fino a **Le tue app**.
3. Clicca l'icona **web** `</>`.
4. Nickname: `neurotone-web`. **Non** spuntare Firebase Hosting (il sito sta su GitHub Pages).
5. **Registra app**.
6. Compare un blocco di codice. Ti servono **solo due valori**:

```js
const firebaseConfig = {
  apiKey: "AIzaSy........................",   // ← questo
  projectId: "neurotone-a1b2c",               // ← e questo
  // il resto ignoralo
};
```

Copiali da parte.

---

## Passo 5 — Le regole di sicurezza (non saltare)

1. In **Firestore Database**, scheda **Regole** (*Rules*).
2. Cancella tutto e incolla questo:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {

    // L'unico documento raggiungibile dall'esterno.
    match /stats/doses {
      // chiunque può leggere il totale
      allow read: if true;

      // ...e incrementarlo di esattamente uno, toccando al massimo
      // due campi: `total` e il contatore del composto scelto.
      allow update: if request.resource.data.total is int
                    && request.resource.data.total == resource.data.total + 1
                    && request.resource.data.diff(resource.data).affectedKeys().size() <= 2;

      // nessuno può crearlo o cancellarlo da fuori
      allow create, delete: if false;
    }

    // tutto il resto del database è chiuso
    match /{document=**} {
      allow read, write: if false;
    }
  }
}
```

3. **Pubblica**.

Cosa impedisce, in pratica: azzerare il contatore, farlo saltare di mille, scrivere altri campi,
creare altri documenti, leggere qualunque altra cosa. L'unica azione permessa dall'esterno è `+1`.

---

## Passo 6 — Metti le credenziali su GitHub

Dalla cartella del progetto, sostituendo i due valori del passo 4:

```bash
gh secret set VITE_FIREBASE_PROJECT_ID --repo Santein/neurotone --body "neurotone-a1b2c"
```

```bash
gh secret set VITE_FIREBASE_API_KEY --repo Santein/neurotone --body "AIzaSy........................"
```

In alternativa, dall'interfaccia web: **Settings → Secrets and variables → Actions → New repository
secret**, uno per ciascuno, con esattamente quei due nomi.

---

## Passo 7 — Ripubblica

Il workflow legge i secret solo quando gira. Forzalo:

```bash
gh workflow run "Deploy to GitHub Pages" --repo Santein/neurotone
```

Aspetta un minuto e ricarica **https://santein.github.io/neurotone/**.

---

## Verifica

1. Apri il sito e guarda il numero sotto il titolo. L'etichetta dice **"doses taken"** se il collegamento
   funziona, **"doses taken on this device"** se sta ripiegando sul locale.
2. Entra in un composto, premi **Take dose**, torna in home: il numero è salito.
3. Controprova definitiva: apri il sito in **finestra anonima**. Se il numero è ancora quello alto, è
   globale. Se è ripartito da zero, sta usando il conteggio locale — ricontrolla i passi 5 e 6.
4. In Firestore, `stats/doses` deve mostrare `total` che cresce e i campi `c_<composto>`.

---

## Sviluppo in locale

```bash
cp .env.example .env.local
```

Metti i due valori dentro `.env.local` (già ignorato da git) e riavvia `npm run dev`.

---

## Se qualcosa non va

| Sintomo | Causa quasi certa |
|---|---|
| L'etichetta resta "on this device" dopo il deploy | I secret non c'erano al momento della build. Rilancia il passo 7. |
| Il numero non sale ma il sito funziona | Le regole del passo 5 non sono state pubblicate, o il documento `stats/doses` non esiste (passo 3). |
| `403 PERMISSION_DENIED` nella console del browser | Regole non pubblicate, o `total` non è di tipo **number** — se l'hai creato come stringa, la regola `is int` lo rifiuta. |
| `404 NOT_FOUND` | ID progetto sbagliato, oppure il documento si chiama diversamente da `doses`. |
| Numero fermo a 0 con tutto corretto | Stai guardando la cache di GitHub Pages: forza il ricaricamento con ⌘⇧R. |

---

## Volendo stringere ancora

Non serve per partire; è qui se un domani il contatore diventasse un bersaglio.

- **App Check con reCAPTCHA v3** (Firebase console → Build → App Check): rifiuta le richieste che non
  arrivano dal tuo sito. È la difesa vera contro gli script automatici.
- **Quota giornaliera**: il piano gratuito Spark dà 20.000 scritture al giorno. Superata la soglia il
  contatore smette di salire fino al giorno dopo — l'app continua a funzionare, perché ogni errore di
  rete ripiega in silenzio sul conteggio locale.
- **Budget alert** su Google Cloud, se un giorno passassi al piano a consumo.
