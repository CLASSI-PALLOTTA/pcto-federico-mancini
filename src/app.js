/* =========================================================
   app.js – la parte "interattiva" del sito.
   Fa tre cose:
   1. apre e chiude il menu su telefono;
   2. mostra una sezione alla volta, come delle schede;
   3. legge le attività da data/catalogo.json e crea le schede.
   ========================================================= */


/* ---------------------------------------------------------
   1. MENU SU TELEFONO
   --------------------------------------------------------- */

// Cerco nella pagina il pulsante "Menu" e il menu stesso.
// querySelector restituisce il primo elemento che corrisponde al selettore CSS.
const pulsanteMenu = document.querySelector(".menu-pulsante");
const menu = document.querySelector("#menu-principale");

// addEventListener "ascolta" un evento: quando si clicca il pulsante,
// esegue la funzione scritta dentro.
pulsanteMenu.addEventListener("click", function () {
  // classList.toggle aggiunge la classe se manca e la toglie se c'è.
  // Restituisce true se ora la classe c'è (cioè il menu è aperto).
  const aperto = menu.classList.toggle("menu--aperto");

  // Aggiorno aria-expanded per i lettori di schermo (usati da chi non vede).
  pulsanteMenu.setAttribute("aria-expanded", aperto);
});

// Quando clicco una voce del menu, il menu si richiude da solo
// (altrimenti su telefono resterebbe aperto sopra la sezione).
menu.addEventListener("click", function (evento) {
  // evento.target è l'elemento cliccato: controllo che sia un link (<a>)
  if (evento.target.tagName === "A") {
    menu.classList.remove("menu--aperto");
    pulsanteMenu.setAttribute("aria-expanded", "false");
  }
});


/* ---------------------------------------------------------
   2. UNA SEZIONE ALLA VOLTA (navigazione a schede)

   Come funziona:
   - quando clicco una voce del menu, l'indirizzo della pagina
     cambia, per esempio da .../index.html a .../index.html#stage.
     La parte "#stage" si chiama "hash" (o ancora);
   - il browser, quando l'hash cambia, lancia l'evento "hashchange";
   - io ascolto quell'evento, leggo l'hash e mostro solo la
     sezione con quell'id, nascondendo le altre.
   Siccome ogni sezione ha il suo indirizzo, funzionano anche il
   tasto "indietro" del browser e i link diretti (es. chi apre
   .../#stage vede subito lo stage).
   La pagina resta una sola: index.html.
   --------------------------------------------------------- */

// Sezione da mostrare se l'indirizzo non ha un hash (o ne ha uno sbagliato).
const SEZIONE_INIZIALE = "home";

// querySelectorAll restituisce TUTTI gli elementi che corrispondono:
// tutte le sezioni e tutti i link del menu.
const sezioni = document.querySelectorAll(".sezione");
const linkMenu = document.querySelectorAll(".menu__lista a");

// Mostra la sezione con l'id indicato e nasconde le altre.
// "spostaFocus" dice se portare il focus sul titolo (vedi sotto).
function mostraSezione(id, spostaFocus) {
  // Cerco la sezione con quell'id. Se non esiste (es. hash scritto male),
  // uso la sezione iniziale, così la pagina non resta mai vuota.
  let sezioneDaMostrare = document.getElementById(id);
  if (!sezioneDaMostrare || !sezioneDaMostrare.classList.contains("sezione")) {
    sezioneDaMostrare = document.getElementById(SEZIONE_INIZIALE);
  }

  // Per ogni sezione: aggiungo la classe "sezione--attiva" solo a quella
  // da mostrare e la tolgo alle altre. È il CSS che poi le nasconde.
  // Il secondo valore di toggle (true/false) dice se la classe deve esserci o no.
  sezioni.forEach(function (sezione) {
    sezione.classList.toggle("sezione--attiva", sezione === sezioneDaMostrare);
  });

  // Evidenzio la voce del menu giusta: confronto l'href del link
  // (es. "#stage") con l'id della sezione mostrata.
  linkMenu.forEach(function (link) {
    if (link.getAttribute("href") === "#" + sezioneDaMostrare.id) {
      link.setAttribute("aria-current", "page");
    } else {
      link.removeAttribute("aria-current");
    }
  });

  // Riporto la pagina in cima: la sezione nuova deve partire dall'inizio.
  window.scrollTo(0, 0);

  // Quando si cambia sezione sposto il focus sul titolo: così chi usa la
  // tastiera o un lettore di schermo "si ritrova" nella sezione nuova.
  // All'apertura del sito non lo faccio, per non disturbare.
  // Il titolo è il primo h1 o h2 della sezione (nella Home è il mio nome).
  if (spostaFocus) {
    const titolo = sezioneDaMostrare.querySelector("h1, h2");
    titolo.focus({ preventScroll: true });
  }
}

// Legge l'hash dall'indirizzo e toglie il "#" iniziale con slice(1):
// "#stage" diventa "stage".
function sezioneDallIndirizzo() {
  return window.location.hash.slice(1);
}

// Link "Torna su" nel piè di pagina.
// Senza JavaScript il link porta da solo all'intestazione (href="#inizio").
// Con JavaScript, però, cambiare l'hash farebbe cambiare sezione: per questo
// blocco il comportamento normale con preventDefault() e scorro in cima.
// behavior: "smooth" fa scorrere la pagina in modo morbido.
document.querySelector(".torna-su").addEventListener("click", function (evento) {
  evento.preventDefault();
  window.scrollTo({ top: 0, behavior: "smooth" });
});

// Ogni volta che l'hash cambia (clic sul menu, tasto indietro/avanti),
// mostro la sezione corrispondente.
window.addEventListener("hashchange", function () {
  mostraSezione(sezioneDallIndirizzo(), true);
});

// All'apertura del sito: se l'indirizzo ha già un hash (link diretto)
// mostro quella sezione, altrimenti la Home.
mostraSezione(sezioneDallIndirizzo() || SEZIONE_INIZIALE, false);


/* ---------------------------------------------------------
   3. SCHEDE DELLE ATTIVITÀ DA data/catalogo.json

   Il file JSON contiene due elenchi: "progettiScolastici" e
   "attivitaPersonali". Ogni elemento è un oggetto con questi
   campi (tutti facoltativi tranne "titolo"):
     "titolo"          nome dell'attività
     "etichette"       elenco di parole chiave, es. ["HTML", "CSS"]
     "periodo"         quando l'ho fatta
     "stato"           a che punto è un progetto, es. "Non concluso"
     "descrizione"     testo libero
     "funzioni"        elenco delle funzioni principali di un programma
     "dettagliTecnici" come è fatto il programma
     "cosaDovevoFare"  il compito che avevo
     "cosaHoAppreso"   cosa ho imparato
     "impressioni"     cosa ne penso
     "foto"            percorso della foto, es. "src/olimpiadi.jpg"
     "fotoAlt"         descrizione della foto (testo alternativo)
     "link"            indirizzo di una pagina collegata (es. un progetto)
     "linkTesto"       testo del link, es. "Apri il calcolatore"
   Solo per le foto non mie (es. da Wikimedia Commons), che
   per licenza devono avere i crediti:
     "fotoAutore"      chi ha scattato la foto
     "fotoLicenza"     nome della licenza, es. "CC BY-SA 3.0"
     "fotoLicenzaLink" indirizzo del testo della licenza
     "fotoFonteLink"   indirizzo della pagina da cui viene la foto
   --------------------------------------------------------- */

// Crea UNA scheda (un elemento <article>) a partire da un'attività del JSON.
function creaScheda(attivita) {
  // document.createElement crea un nuovo elemento HTML, per ora "in memoria".
  const scheda = document.createElement("article");
  scheda.className = "scheda";

  // Titolo della scheda
  const titolo = document.createElement("h3");
  titolo.className = "scheda__titolo";
  // Uso textContent (e non innerHTML): il testo viene inserito come semplice
  // testo, quindi eventuali simboli come < > non diventano codice HTML.
  titolo.textContent = attivita.titolo;
  scheda.appendChild(titolo); // appendChild mette l'elemento dentro la scheda

  // Il periodo lo aggiungo solo se nel JSON c'è
  if (attivita.periodo) {
    const periodo = document.createElement("p");
    periodo.className = "scheda__periodo";
    periodo.textContent = attivita.periodo;
    scheda.appendChild(periodo);
  }

  // Etichette (es. "JavaScript", "Lavoro stagionale"), solo se nel JSON c'è "etichette".
  // Le metto in un elenco <ul>: ogni etichetta è un <li>
  if (attivita.etichette) {
    const elenco = document.createElement("ul");
    elenco.className = "etichette";
    attivita.etichette.forEach(function (testoEtichetta) {
      const voce = document.createElement("li");
      voce.textContent = testoEtichetta;
      elenco.appendChild(voce);
    });
    scheda.appendChild(elenco);
  }

  // Stato del progetto (es. "Non concluso"), solo se presente:
  // un riquadro evidenziato, così si nota subito
  if (attivita.stato) {
    const stato = document.createElement("p");
    stato.className = "scheda__stato";
    stato.textContent = attivita.stato;
    scheda.appendChild(stato);
  }

  // Elenco delle parti di testo possibili: per ognuna, il nome del campo
  // nel JSON e il titoletto da mostrare (null = nessun titoletto).
  const parti = [
    { campo: "descrizione", etichetta: null },
    { campo: "funzioni", etichetta: "Funzioni principali" },
    { campo: "dettagliTecnici", etichetta: "Dettagli tecnici" },
    { campo: "cosaDovevoFare", etichetta: "Cosa dovevo fare" },
    { campo: "cosaHoAppreso", etichetta: "Cosa ho appreso" },
    { campo: "impressioni", etichetta: "Le mie impressioni" }
  ];

  // forEach ripete le istruzioni per ogni elemento dell'elenco "parti".
  parti.forEach(function (parte) {
    // attivita[parte.campo] legge il campo con quel nome (es. attivita["impressioni"]).
    // Se nel JSON manca, salto questa parte.
    const testo = attivita[parte.campo];
    if (!testo) {
      return;
    }

    // Il contenuto può essere un testo oppure un elenco (array, es. "funzioni").
    // Array.isArray controlla se è un elenco: in quel caso creo un elenco
    // puntato <ul> con un <li> per ogni voce, altrimenti un paragrafo <p>.
    let paragrafo;
    if (Array.isArray(testo)) {
      paragrafo = document.createElement("ul");
      paragrafo.className = "scheda__elenco";
      testo.forEach(function (voce) {
        const riga = document.createElement("li");
        riga.textContent = voce;
        paragrafo.appendChild(riga);
      });
    } else {
      paragrafo = document.createElement("p");
      paragrafo.className = "scheda__testo";
      paragrafo.textContent = testo;
    }

    // La descrizione (senza titoletto) si vede sempre.
    if (!parte.etichetta) {
      scheda.appendChild(paragrafo);
      return;
    }

    // Le parti con un titoletto diventano "richiudibili":
    // <details> è un tag HTML che nasconde il suo contenuto;
    // <summary> è la riga sempre visibile: cliccandola il contenuto si apre
    // o si chiude. Funziona da solo, senza bisogno di altro JavaScript.
    const dettagli = document.createElement("details");
    dettagli.className = "scheda__dettagli";

    const riassunto = document.createElement("summary");
    riassunto.className = "scheda__etichetta";
    riassunto.textContent = parte.etichetta;

    dettagli.appendChild(riassunto);
    dettagli.appendChild(paragrafo);
    scheda.appendChild(dettagli);
  });

  // Foto, solo se presente. "alt" è il testo alternativo: lo leggono i
  // lettori di schermo e compare se l'immagine non si carica.
  if (attivita.foto) {
    // <figure> raggruppa la foto e la sua didascalia (i crediti)
    const figura = document.createElement("figure");
    figura.className = "foto scheda__foto";

    const foto = document.createElement("img");
    foto.src = attivita.foto;
    foto.alt = attivita.fotoAlt || "";
    foto.loading = "lazy"; // la foto si carica solo quando ci si avvicina scorrendo
    figura.appendChild(foto);

    // Se la foto non è mia, aggiungo sotto la riga con autore e licenza
    if (attivita.fotoAutore) {
      figura.appendChild(creaCrediti(attivita));
    }

    // prepend mette la foto all'INIZIO della scheda (prima del titolo),
    // così fa da "copertina"
    scheda.prepend(figura);
  }

  // Link a una pagina collegata (es. il calcolatore di subnet), solo se presente
  if (attivita.link) {
    const link = creaLink(attivita.linkTesto || "Apri", attivita.link);
    link.className = "scheda__link";
    scheda.appendChild(link);
  }

  return scheda;
}

// Crea la didascalia con i crediti, per esempio:
// "Foto: Elio Sebastianelli, CC BY-SA 3.0, da Wikimedia Commons (ridimensionata)"
// dove "CC BY-SA 3.0" e "Wikimedia Commons" sono link.
function creaCrediti(attivita) {
  const crediti = document.createElement("figcaption");
  crediti.className = "foto__crediti";

  // append aggiunge testo o elementi uno dopo l'altro, nell'ordine scritto
  crediti.append("Foto: " + attivita.fotoAutore + ", ");
  crediti.append(creaLink(attivita.fotoLicenza, attivita.fotoLicenzaLink));
  crediti.append(", da ");
  crediti.append(creaLink("Wikimedia Commons", attivita.fotoFonteLink));
  crediti.append(" (ridimensionata)");

  return crediti;
}

// Crea un link <a> con il testo e l'indirizzo indicati
function creaLink(testo, indirizzo) {
  const link = document.createElement("a");
  link.textContent = testo;
  link.href = indirizzo;
  return link;
}

// Mette nella pagina tutte le schede di un elenco, dentro il contenitore indicato.
function mostraSchede(elenco, contenitore) {
  // Svuoto il contenitore: tolgo il messaggio scritto nell'HTML,
  // che serve solo quando JavaScript non funziona...
  contenitore.innerHTML = "";

  // Se l'elenco è vuoto (o manca), non c'è altro da fare.
  if (!elenco || elenco.length === 0) {
    return;
  }

  // ...e aggiungo una scheda per ogni attività.
  elenco.forEach(function (attivita) {
    contenitore.appendChild(creaScheda(attivita));
  });
}

// Mostra un messaggio di errore al posto delle schede, così la sezione
// non resta vuota e chi visita il sito capisce cosa è successo.
function mostraErrore(contenitore) {
  contenitore.innerHTML = "";
  const messaggio = document.createElement("p");
  messaggio.className = "messaggio-errore";
  // role="alert" fa leggere subito il messaggio ai lettori di schermo
  messaggio.setAttribute("role", "alert");
  messaggio.textContent = "Non è stato possibile caricare le attività. Prova a ricaricare la pagina.";
  contenitore.appendChild(messaggio);
}

// Funzione principale: scarica il file JSON e crea le schede.
// "async" vuol dire che dentro posso usare "await", cioè aspettare
// che un'operazione lenta (come scaricare un file) finisca, senza bloccare la pagina.
async function caricaCatalogo() {
  const contenitoreScolastici = document.querySelector("#lista-progetti-scolastici");
  const contenitorePersonali = document.querySelector("#lista-attivita-personali");

  // try/catch: provo a eseguire il codice dentro "try"; se qualcosa va storto
  // in qualunque punto, il programma salta subito al blocco "catch"
  // invece di fermarsi lasciando la pagina vuota.
  try {
    // 1) fetch chiede al server il file. Il percorso è RELATIVO (senza "/" iniziale)
    //    così funziona anche su GitHub Pages.
    //    { cache: "no-cache" } dice al browser di chiedere ogni volta al server se il
    //    file è cambiato, invece di usare la copia vecchia che ha in memoria (cache).
    //    Senza questa opzione, dopo aver modificato il JSON si poteva vedere ancora
    //    la versione precedente.
    const risposta = await fetch("data/catalogo.json", { cache: "no-cache" });

    // 2) fetch NON dà errore se il file non esiste (errore 404): risponde lo stesso.
    //    Per questo controllo "ok", che è true solo se la risposta è andata bene.
    //    Se non è ok, con "throw" creo io un errore e salto al catch.
    if (!risposta.ok) {
      throw new Error("Risposta del server non valida: " + risposta.status);
    }

    // 3) Trasformo il testo del file in un oggetto JavaScript.
    //    Se il JSON è scritto male (es. manca una virgola), qui nasce un errore
    //    e si salta al catch.
    const catalogo = await risposta.json();

    // 4) Creo le schede: prima i progetti scolastici, poi le attività personali.
    mostraSchede(catalogo.progettiScolastici, contenitoreScolastici);
    mostraSchede(catalogo.attivitaPersonali, contenitorePersonali);
  } catch (errore) {
    // 5) Qualcosa è andato storto: scrivo l'errore nella console del browser
    //    (utile a me per capire il problema, si apre con F12)...
    console.error("Errore nel caricamento di data/catalogo.json:", errore);

    // ...e mostro un messaggio in tutte e due le sezioni.
    mostraErrore(contenitoreScolastici);
    mostraErrore(contenitorePersonali);
  }
}

// Avvio il caricamento delle schede.
caricaCatalogo();
