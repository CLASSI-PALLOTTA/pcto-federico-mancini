/* =========================================================
   subnet.js – i calcoli del "Calcolatore di subnet".

   Idea di base: un indirizzo IPv4 è formato da 4 numeri da 0 a 255
   (gli ottetti), cioè 4 x 8 = 32 bit. Il computer lo può vedere
   come UN SOLO numero da 32 bit. La subnet mask è anche lei un
   numero da 32 bit: tanti 1 all'inizio (la parte di RETE) e poi
   tutti 0 (la parte degli HOST). Esempio /24:
     11111111.11111111.11111111.00000000 = 255.255.255.0

   Con le operazioni sui bit si ottiene tutto il resto:
   - indirizzo di rete  = IP AND mask   (tengo solo la parte di rete)
   - broadcast          = rete OR (NOT mask)  (metto a 1 tutti i bit degli host)
   - primo host         = rete + 1
   - ultimo host        = broadcast - 1
   - numero di host     = 2^(bit degli host) - 2
     (tolgo 2 perché l'indirizzo di rete e il broadcast non si
     possono assegnare a un dispositivo)

   Il file è diviso in parti:
   1. conversioni tra testo e numeri
   2. i calcoli (analisi, subnetting, VLSM, supernetting)
   3. funzioni per creare gli elementi della pagina
   4. collegamento con la pagina: schede, moduli, esempi
   ========================================================= */


/* ---------------------------------------------------------
   1. CONVERSIONI tra testo e numero a 32 bit
   --------------------------------------------------------- */

// Trasforma un testo come "192.168.1.10" in un numero a 32 bit.
// Se il testo non è un indirizzo valido, restituisce null.
function ipDaTesto(testo) {
  // split(".") divide il testo nei punti: ["192", "168", "1", "10"]
  const parti = testo.trim().split(".");
  if (parti.length !== 4) {
    return null;
  }

  let numero = 0;
  for (const parte of parti) {
    // Ogni parte deve essere fatta solo di cifre (da 1 a 3)
    // /^\d{1,3}$/ è una "espressione regolare": un modello che controlla il testo
    if (!/^\d{1,3}$/.test(parte)) {
      return null;
    }
    const ottetto = Number(parte);
    if (ottetto > 255) {
      return null;
    }
    // Sposto a sinistra di 8 bit quello che ho già (moltiplico per 256)
    // e aggiungo il nuovo ottetto. Uso la moltiplicazione e non "<<"
    // perché in JavaScript "<<" lavora con numeri con segno e darebbe
    // risultati negativi per indirizzi grandi.
    numero = numero * 256 + ottetto;
  }
  return numero;
}

// Fa il contrario: da numero a 32 bit a testo "a.b.c.d".
// ">>>" sposta i bit verso destra; "& 255" tiene solo gli ultimi 8 bit.
function ipInTesto(numero) {
  return [
    (numero >>> 24) & 255,
    (numero >>> 16) & 255,
    (numero >>> 8) & 255,
    numero & 255
  ].join(".");
}

// Mostra un indirizzo in binario, con i punti tra gli ottetti:
// toString(2) scrive il numero in base 2, padStart aggiunge gli zeri davanti.
function ipInBinario(numero) {
  return ipInTesto(numero)
    .split(".")
    .map(function (ottetto) {
      return Number(ottetto).toString(2).padStart(8, "0");
    })
    .join(".");
}

// Crea la mask a partire dal prefisso (da 0 a 32).
// Esempio: prefisso 24 → 24 bit a 1 seguiti da 8 bit a 0.
function maskDaPrefisso(prefisso) {
  if (prefisso === 0) {
    return 0;
  }
  // 0xFFFFFFFF sono 32 bit a 1. Spostandoli a sinistra di (32 - prefisso)
  // entrano degli 0 da destra. ">>> 0" lo rende un numero senza segno.
  return (0xFFFFFFFF << (32 - prefisso)) >>> 0;
}

// Legge la mask scritta dall'utente e restituisce il prefisso (0–32),
// oppure null se non è valida. Accetta "/24", "24" o "255.255.255.0".
function prefissoDaTesto(testo) {
  const pulito = testo.trim().replace("/", "");

  // Caso 1: solo un numero, cioè il prefisso
  if (/^\d{1,2}$/.test(pulito)) {
    const prefisso = Number(pulito);
    return prefisso <= 32 ? prefisso : null;
  }

  // Caso 2: mask in formato puntato. La converto in numero...
  const mask = ipDaTesto(pulito);
  if (mask === null) {
    return null;
  }
  // ...conto quanti bit a 1 ci sono all'inizio, partendo da sinistra.
  // (mask >>> (31 - prefisso)) porta il bit che sto guardando in ultima
  // posizione, e "& 1" lo isola: vale 1 se quel bit è acceso.
  let prefisso = 0;
  while (prefisso < 32 && ((mask >>> (31 - prefisso)) & 1) === 1) {
    prefisso++;
  }
  // ...e controllo che dopo ci siano solo 0. Se rifacendo la mask da quel
  // prefisso non ottengo lo stesso numero, la mask non è valida
  // (per esempio 255.0.255.0, che ha degli 1 "in mezzo").
  return maskDaPrefisso(prefisso) === mask ? prefisso : null;
}

// Legge una rete scritta come "192.168.1.0/24" (o "192.168.1.0/255.255.255.0").
// Restituisce { rete, prefisso, corretta } oppure null se il testo non è valido.
// Se l'utente scrive un indirizzo che non è l'inizio della rete (es. 192.168.1.5/24)
// lo "correggo" all'indirizzo di rete e lo segnalo con corretta = true.
function reteDaTesto(testo) {
  const parti = testo.trim().split("/");
  if (parti.length !== 2) {
    return null;
  }
  const ip = ipDaTesto(parti[0]);
  const prefisso = prefissoDaTesto(parti[1]);
  if (ip === null || prefisso === null) {
    return null;
  }
  const rete = (ip & maskDaPrefisso(prefisso)) >>> 0;
  return { rete: rete, prefisso: prefisso, corretta: rete !== ip };
}

// Quanti indirizzi ci sono in una rete con quel prefisso: 2^(32 - prefisso)
function dimensione(prefisso) {
  return 2 ** (32 - prefisso);
}

// Numero di host utilizzabili con quel prefisso (0 per /31 e /32)
function hostUtilizzabili(prefisso) {
  return prefisso >= 31 ? 0 : dimensione(prefisso) - 2;
}

// Scrive i numeri grandi con il punto delle migliaia: 4094 → "4.094"
function numeroInTesto(numero) {
  return numero.toLocaleString("it-IT");
}


/* ---------------------------------------------------------
   2. I CALCOLI
   --------------------------------------------------------- */

// 2a. ANALISI di un indirizzo: restituisce un oggetto con tutti i risultati.
function calcolaSubnet(ip, prefisso) {
  const mask = maskDaPrefisso(prefisso);
  // AND bit a bit: tengo i bit dell'IP solo dove la mask ha 1
  const rete = (ip & mask) >>> 0;
  // NOT della mask (~) = bit degli host a 1; OR li accende tutti nella rete
  const broadcast = (rete | ~mask) >>> 0;
  const bitHost = 32 - prefisso;

  const risultato = {
    mask: mask,
    rete: rete,
    broadcast: broadcast,
    primoHost: null,
    ultimoHost: null,
    numeroHost: 0
  };

  // Con /31 e /32 non restano indirizzi per gli host "normali":
  // tolti rete e broadcast non rimane niente. Lo segnalo a parte.
  if (bitHost >= 2) {
    risultato.primoHost = rete + 1;
    risultato.ultimoHost = broadcast - 1;
    // 2 ** bitHost = 2 elevato al numero di bit degli host
    risultato.numeroHost = 2 ** bitHost - 2;
  }

  return risultato;
}

// 2b. SUBNETTING a maschera fissa (FLSM).
// Divide la rete in sottoreti uguali, almeno "numero".
// Restituisce un oggetto con i dati, oppure un testo di errore.
function calcolaSubnetting(rete, prefisso, numero) {
  // Quanti bit devo "prendere in prestito" dalla parte host?
  // Il più piccolo numero di bit tale che 2^bit >= numero di sottoreti.
  let bitPrestito = 0;
  while (2 ** bitPrestito < numero) {
    bitPrestito++;
  }

  const nuovoPrefisso = prefisso + bitPrestito;
  // Ogni sottorete deve avere almeno 2 host utilizzabili, quindi al massimo /30
  if (nuovoPrefisso > 30) {
    return "Non ci sono abbastanza bit: per " + numero + " sottoreti servirebbe un /" +
      nuovoPrefisso + ", ma ogni sottorete deve avere almeno 2 host (al massimo /30).";
  }

  const passo = dimensione(nuovoPrefisso);   // distanza tra una sottorete e la successiva
  const totale = 2 ** bitPrestito;           // sottoreti che si ottengono
  const sottoreti = [];
  // Ne calcolo al massimo 256, per non creare tabelle enormi
  for (let i = 0; i < Math.min(totale, 256); i++) {
    const inizio = rete + i * passo;
    sottoreti.push({
      rete: inizio,
      primoHost: inizio + 1,
      ultimoHost: inizio + passo - 2,
      broadcast: inizio + passo - 1
    });
  }

  return {
    bitPrestito: bitPrestito,
    nuovoPrefisso: nuovoPrefisso,
    totale: totale,
    hostPerSottorete: hostUtilizzabili(nuovoPrefisso),
    sottoreti: sottoreti
  };
}

// 2c. VLSM: a ogni LAN la sottorete più piccola che basta.
// "lan" è un elenco di { nome, host }. Restituisce i dati o un testo di errore.
function calcolaVlsm(rete, prefisso, lan) {
  // Ordino le LAN dalla più grande alla più piccola: assegnando prima
  // i blocchi grandi, ogni blocco inizia sempre a un indirizzo "allineato"
  // (multiplo della sua grandezza), come deve essere per una sottorete.
  // slice() fa una copia, così non cambio l'ordine dell'elenco originale.
  const ordinate = lan.slice().sort(function (a, b) {
    return b.host - a.host;
  });

  const fine = rete + dimensione(prefisso);   // primo indirizzo FUORI dalla rete
  let prossimo = rete;                        // primo indirizzo ancora libero
  const assegnate = [];

  for (const voce of ordinate) {
    // Trovo i bit host necessari: servono host + 2 indirizzi (rete e broadcast)
    let bitHost = 2;
    while (2 ** bitHost - 2 < voce.host) {
      bitHost++;
    }
    const nuovoPrefisso = 32 - bitHost;

    if (nuovoPrefisso < prefisso) {
      return "La LAN \"" + voce.nome + "\" ha bisogno di " + numeroInTesto(voce.host) +
        " host: non entra nemmeno in tutta la rete /" + prefisso + ".";
    }
    if (prossimo + dimensione(nuovoPrefisso) > fine) {
      return "Lo spazio non basta: quando arrivo alla LAN \"" + voce.nome +
        "\" (" + numeroInTesto(voce.host) + " host) la rete di partenza è già piena.";
    }

    assegnate.push({
      nome: voce.nome,
      hostRichiesti: voce.host,
      hostDisponibili: hostUtilizzabili(nuovoPrefisso),
      prefisso: nuovoPrefisso,
      rete: prossimo,
      primoHost: prossimo + 1,
      ultimoHost: prossimo + dimensione(nuovoPrefisso) - 2,
      broadcast: prossimo + dimensione(nuovoPrefisso) - 1
    });
    prossimo += dimensione(nuovoPrefisso);
  }

  return {
    assegnate: assegnate,
    usati: prossimo - rete,
    liberi: fine - prossimo,
    primoLibero: prossimo
  };
}

// 2d. SUPERNETTING: la rete più piccola che contiene tutte le reti date.
// "reti" è un elenco di { rete, prefisso }.
function calcolaSupernetting(reti) {
  // Trovo il primo indirizzo più basso e l'ultimo più alto tra tutte le reti
  let inizio = Infinity;
  let fine = -Infinity;
  reti.forEach(function (r) {
    inizio = Math.min(inizio, r.rete);
    fine = Math.max(fine, r.rete + dimensione(r.prefisso) - 1);
  });

  // Cerco il prefisso più lungo per cui inizio e fine hanno gli stessi bit di rete:
  // quei bit in comune sono la parte di rete del supernet.
  let prefisso = 32;
  while (prefisso > 0 &&
         ((inizio & maskDaPrefisso(prefisso)) >>> 0) !== ((fine & maskDaPrefisso(prefisso)) >>> 0)) {
    prefisso--;
  }
  const supernet = (inizio & maskDaPrefisso(prefisso)) >>> 0;

  // Controllo se le reti date riempiono TUTTO il supernet (aggregazione "perfetta")
  // o se il supernet contiene anche indirizzi che non erano nell'elenco.
  // Ordino le reti e conto gli indirizzi coperti, senza contare due volte le parti sovrapposte.
  const ordinate = reti.slice().sort(function (a, b) {
    return a.rete - b.rete;
  });
  let coperti = 0;
  let finoA = -1;          // ultimo indirizzo già contato
  let sovrapposte = false;
  ordinate.forEach(function (r) {
    const fineRete = r.rete + dimensione(r.prefisso) - 1;
    if (r.rete <= finoA) {
      sovrapposte = true;
    }
    if (fineRete > finoA) {
      coperti += fineRete - Math.max(r.rete, finoA + 1) + 1;
      finoA = fineRete;
    }
  });

  return {
    supernet: supernet,
    prefisso: prefisso,
    indirizzi: dimensione(prefisso),
    coperti: coperti,
    perfetta: coperti === dimensione(prefisso),
    sovrapposte: sovrapposte
  };
}


/* ---------------------------------------------------------
   3. FUNZIONI PER CREARE GLI ELEMENTI DELLA PAGINA
   --------------------------------------------------------- */

// Crea un elemento con una classe e, se serve, un testo.
// La uso tante volte qui sotto, così il codice è più corto.
function crea(tag, classe, testo) {
  const elemento = document.createElement(tag);
  if (classe) {
    elemento.className = classe;
  }
  if (testo !== undefined) {
    elemento.textContent = testo;
  }
  return elemento;
}

// Mostra un messaggio di errore nella zona dei risultati indicata
function mostraErrore(zona, testo) {
  zona.innerHTML = "";
  zona.appendChild(crea("p", "errore", testo));
}

// Crea un riquadro ("tessera") con il nome del dato e il suo valore.
// "tipo" può essere "rete" o "host" e decide il colore.
// "numero" serve a far comparire le tessere una dopo l'altra.
function creaTessera(nome, valore, tipo, numero) {
  const tessera = crea("div", "tessera" + (tipo ? " tessera--" + tipo : ""));
  // Imposto la variabile CSS --ritardo: ogni tessera appare 0,06 secondi dopo la precedente
  tessera.style.setProperty("--ritardo", (numero * 0.06) + "s");
  tessera.appendChild(crea("p", "tessera__nome", nome));
  tessera.appendChild(crea("p", "tessera__valore", valore));
  return tessera;
}

// Crea la griglia di tessere da un elenco di [nome, valore, tipo]
function creaGriglia(dati) {
  const griglia = crea("div", "risultato__griglia");
  dati.forEach(function (dato, indice) {
    griglia.appendChild(creaTessera(dato[0], dato[1], dato[2], indice));
  });
  return griglia;
}

// Crea una tabella. "intestazioni" è l'elenco dei titoli delle colonne,
// "righe" è un elenco di righe, ognuna un elenco di valori.
// "colonnaRete" è il numero della colonna (da 0) con l'indirizzo di rete,
// che il CSS colora di ciano.
// La tabella sta dentro un contenitore che su telefono scorre in orizzontale.
function creaTabella(titolo, intestazioni, righe, colonnaRete) {
  const contenitore = crea("div", "pannello");
  contenitore.appendChild(crea("h2", "pannello__titolo", titolo));

  // tabindex="0" permette di scorrere la tabella anche con la tastiera;
  // role e aria-label la descrivono ai lettori di schermo
  const scorrimento = crea("div", "tabella-scorrimento");
  scorrimento.tabIndex = 0;
  scorrimento.setAttribute("role", "region");
  scorrimento.setAttribute("aria-label", titolo);

  const tabella = crea("table", "tabella");
  const testa = crea("thead");
  const rigaTesta = crea("tr");
  intestazioni.forEach(function (nome) {
    // scope="col" dice che questa cella è il titolo della sua colonna
    const cella = crea("th", null, nome);
    cella.scope = "col";
    rigaTesta.appendChild(cella);
  });
  testa.appendChild(rigaTesta);
  tabella.appendChild(testa);

  const corpo = crea("tbody");
  righe.forEach(function (valori) {
    const riga = crea("tr");
    valori.forEach(function (valore, indice) {
      riga.appendChild(crea("td", indice === colonnaRete ? "tabella__rete" : null, valore));
    });
    corpo.appendChild(riga);
  });
  tabella.appendChild(corpo);

  scorrimento.appendChild(tabella);
  contenitore.appendChild(scorrimento);
  return contenitore;
}

// Crea un indirizzo in binario con i primi "prefisso" bit colorati (parte di rete)
// e gli altri spenti. Serve nel supernetting per vedere i bit in comune.
function creaBinarioEvidenziato(numero, prefisso) {
  const riga = crea("code", "binario");
  const bit = ipInBinario(numero).replaceAll(".", "");
  for (let i = 0; i < 32; i++) {
    if (i > 0 && i % 8 === 0) {
      riga.append(".");   // punto tra un ottetto e l'altro
    }
    riga.appendChild(crea("span", i < prefisso ? "binario__comune" : "binario__resto", bit[i]));
  }
  return riga;
}

// Crea la vista dei 32 bit dell'indirizzo IP: i primi "prefisso" bit sono
// la parte di rete (ciano), gli altri la parte host (rosa).
function creaVistaBit(ip, prefisso) {
  const pannello = crea("div", "pannello");
  pannello.appendChild(crea("h2", "pannello__titolo", "I 32 bit dell'indirizzo IP"));

  // ipInBinario dà "11000000.10101000...": tolgo i punti e ho 32 caratteri
  const bit = ipInBinario(ip).replaceAll(".", "");
  const ottetti = crea("div", "bit__ottetti");

  // 4 ottetti, ognuno con 8 bit
  for (let o = 0; o < 4; o++) {
    const ottetto = crea("div", "bit__ottetto");
    for (let b = 0; b < 8; b++) {
      const posizione = o * 8 + b;              // posizione del bit da 0 a 31
      const diRete = posizione < prefisso;      // è nella parte di rete?
      const quadratino = crea("span", "bit " + (diRete ? "bit--rete" : "bit--host"), bit[posizione]);
      quadratino.style.setProperty("--ritardo", (posizione * 0.015) + "s");
      ottetto.appendChild(quadratino);
    }
    ottetti.appendChild(ottetto);
  }
  pannello.appendChild(ottetti);

  // Legenda: spiega i due colori e quanti bit ci sono per parte
  const legenda = crea("p", "legenda");
  [["Rete: " + prefisso + " bit", "var(--ciano)"],
   ["Host: " + (32 - prefisso) + " bit", "var(--rosa)"]].forEach(function (voce) {
    const elemento = crea("span");
    const colore = crea("span", "legenda__colore");
    colore.style.backgroundColor = voce[1];
    elemento.appendChild(colore);
    elemento.append(voce[0]);
    legenda.appendChild(elemento);
  });
  pannello.appendChild(legenda);

  return pannello;
}

// Rete scritta come "192.168.1.0/24"
function reteInTesto(rete, prefisso) {
  return ipInTesto(rete) + "/" + prefisso;
}


/* ---------------------------------------------------------
   4. COLLEGAMENTO CON LA PAGINA
   --------------------------------------------------------- */

// Scorciatoia per prendere un elemento dal suo id
function el(id) {
  return document.getElementById(id);
}

// --- 4a. Schede (tab): mostrano uno strumento alla volta ---
const pulsantiScheda = document.querySelectorAll(".scheda-btn");

pulsantiScheda.forEach(function (pulsante) {
  pulsante.addEventListener("click", function () {
    pulsantiScheda.forEach(function (altro) {
      const attivo = altro === pulsante;
      altro.setAttribute("aria-pressed", attivo);
      // L'attributo "hidden" nasconde un elemento. aria-controls contiene
      // l'id del pannello collegato al pulsante.
      el(altro.getAttribute("aria-controls")).hidden = !attivo;
    });
  });
});

// --- 4b. ANALISI ---
el("modulo-analisi").addEventListener("submit", function (evento) {
  // preventDefault blocca il comportamento normale del modulo, cioè
  // ricaricare la pagina: così i calcoli li fa JavaScript
  evento.preventDefault();
  const zona = el("risultato-analisi");

  const ip = ipDaTesto(el("analisi-ip").value);
  if (ip === null) {
    mostraErrore(zona, "L'indirizzo IP non è valido. Scrivi 4 numeri da 0 a 255 separati da punti, per esempio 192.168.1.10.");
    return;
  }
  const prefisso = prefissoDaTesto(el("analisi-mask").value);
  if (prefisso === null) {
    mostraErrore(zona, "La subnet mask non è valida. Scrivi un prefisso da 0 a 32 (per esempio /24) oppure una mask come 255.255.255.0.");
    return;
  }

  const r = calcolaSubnet(ip, prefisso);
  zona.innerHTML = "";
  zona.appendChild(creaGriglia([
    ["Indirizzo di rete", ipInTesto(r.rete), "rete"],
    ["Broadcast", ipInTesto(r.broadcast), "host"],
    ["Subnet mask", ipInTesto(r.mask) + " /" + prefisso, null],
    ["Primo host", r.primoHost === null ? "nessuno" : ipInTesto(r.primoHost), null],
    ["Ultimo host", r.ultimoHost === null ? "nessuno" : ipInTesto(r.ultimoHost), null],
    ["Numero di host", numeroInTesto(r.numeroHost), "host"]
  ]));
  zona.appendChild(creaVistaBit(ip, prefisso));

  if (r.primoHost === null) {
    zona.appendChild(crea("p", "nota",
      "Con /31 e /32 non restano indirizzi per gli host, perché tolti l'indirizzo di rete e il broadcast non rimane niente."));
  }
});

// --- 4c. SUBNETTING ---
el("modulo-subnetting").addEventListener("submit", function (evento) {
  evento.preventDefault();
  const zona = el("risultato-subnetting");

  const partenza = reteDaTesto(el("subnetting-rete").value);
  if (partenza === null) {
    mostraErrore(zona, "La rete non è valida. Scrivila con il prefisso, per esempio 192.168.1.0/24.");
    return;
  }
  const testoNumero = el("subnetting-numero").value.trim();
  const numero = Number(testoNumero);
  // Number.isInteger controlla che sia un numero intero
  if (!/^\d+$/.test(testoNumero) || !Number.isInteger(numero) || numero < 1) {
    mostraErrore(zona, "Il numero di sottoreti deve essere un numero intero maggiore di zero.");
    return;
  }

  const r = calcolaSubnetting(partenza.rete, partenza.prefisso, numero);
  // typeof dice di che tipo è un valore: se è un testo, è un messaggio di errore
  if (typeof r === "string") {
    mostraErrore(zona, r);
    return;
  }

  zona.innerHTML = "";
  zona.appendChild(creaGriglia([
    ["Rete di partenza", reteInTesto(partenza.rete, partenza.prefisso), "rete"],
    ["Bit presi in prestito", String(r.bitPrestito), null],
    ["Nuova mask", ipInTesto(maskDaPrefisso(r.nuovoPrefisso)) + " /" + r.nuovoPrefisso, null],
    ["Sottoreti ottenute", numeroInTesto(r.totale), "rete"],
    ["Host per sottorete", numeroInTesto(r.hostPerSottorete), "host"]
  ]));

  if (partenza.corretta) {
    zona.appendChild(crea("p", "nota", "L'indirizzo scritto non era l'inizio della rete: ho usato " +
      reteInTesto(partenza.rete, partenza.prefisso) + "."));
  }
  if (r.totale > numero) {
    zona.appendChild(crea("p", "nota", "Ne servivano " + numero + ", ma con " + r.bitPrestito +
      " bit se ne ottengono " + numeroInTesto(r.totale) + ": quelle in più restano libere per il futuro."));
  }

  const righe = r.sottoreti.map(function (s, i) {
    return [String(i + 1), reteInTesto(s.rete, r.nuovoPrefisso), ipInTesto(s.primoHost),
      ipInTesto(s.ultimoHost), ipInTesto(s.broadcast)];
  });
  zona.appendChild(creaTabella("Sottoreti", ["#", "Rete", "Primo host", "Ultimo host", "Broadcast"], righe, 1));

  if (r.totale > r.sottoreti.length) {
    zona.appendChild(crea("p", "nota", "Mostro solo le prime " + r.sottoreti.length + " sottoreti su " +
      numeroInTesto(r.totale) + "."));
  }
});

// --- 4d. VLSM ---
el("modulo-vlsm").addEventListener("submit", function (evento) {
  evento.preventDefault();
  const zona = el("risultato-vlsm");

  const partenza = reteDaTesto(el("vlsm-rete").value);
  if (partenza === null) {
    mostraErrore(zona, "La rete non è valida. Scrivila con il prefisso, per esempio 192.168.10.0/24.");
    return;
  }

  // Leggo le LAN, una per riga. Ogni riga può essere "nome: host" oppure solo "host".
  // split("\n") divide il testo in righe; filter toglie le righe vuote.
  const righeTesto = el("vlsm-lan").value.split("\n").map(function (riga) {
    return riga.trim();
  }).filter(function (riga) {
    return riga !== "";
  });

  if (righeTesto.length === 0) {
    mostraErrore(zona, "Scrivi almeno una LAN, per esempio \"Ufficio: 50\".");
    return;
  }

  const lan = [];
  for (let i = 0; i < righeTesto.length; i++) {
    // Espressione regolare: un nome facoltativo seguito da ":" e poi il numero.
    // Le parti tra parentesi ( ) vengono "catturate" in pezzi[1] e pezzi[2].
    const pezzi = righeTesto[i].match(/^(?:(.+?)\s*:\s*)?(\d+)$/);
    if (pezzi === null || Number(pezzi[2]) < 1) {
      mostraErrore(zona, "La riga " + (i + 1) + " (\"" + righeTesto[i] + "\") non è valida. Scrivi \"nome: host\" oppure solo il numero di host.");
      return;
    }
    lan.push({ nome: pezzi[1] || "LAN " + (i + 1), host: Number(pezzi[2]) });
  }

  const r = calcolaVlsm(partenza.rete, partenza.prefisso, lan);
  if (typeof r === "string") {
    mostraErrore(zona, r);
    return;
  }

  zona.innerHTML = "";
  zona.appendChild(creaGriglia([
    ["Rete di partenza", reteInTesto(partenza.rete, partenza.prefisso), "rete"],
    ["Indirizzi totali", numeroInTesto(dimensione(partenza.prefisso)), null],
    ["Indirizzi usati", numeroInTesto(r.usati), "rete"],
    ["Indirizzi liberi", numeroInTesto(r.liberi), "host"]
  ]));

  if (partenza.corretta) {
    zona.appendChild(crea("p", "nota", "L'indirizzo scritto non era l'inizio della rete: ho usato " +
      reteInTesto(partenza.rete, partenza.prefisso) + "."));
  }

  const righe = r.assegnate.map(function (a) {
    // Nella colonna "Host" scrivo insieme richiesti e disponibili, es. "50 / 62",
    // così la tabella è meno larga
    return [a.nome, numeroInTesto(a.hostRichiesti) + " / " + numeroInTesto(a.hostDisponibili),
      reteInTesto(a.rete, a.prefisso), ipInTesto(maskDaPrefisso(a.prefisso)),
      ipInTesto(a.primoHost) + " – " + ipInTesto(a.ultimoHost), ipInTesto(a.broadcast)];
  });
  zona.appendChild(creaTabella("Sottoreti assegnate (dalla più grande)",
    ["LAN", "Host (richiesti / disponibili)", "Rete", "Mask", "Host utilizzabili", "Broadcast"], righe, 2));

  if (r.liberi > 0) {
    zona.appendChild(crea("p", "nota", "Lo spazio libero parte da " + ipInTesto(r.primoLibero) +
      " e può servire per altre LAN in futuro."));
  }
});

// --- 4e. SUPERNETTING ---
el("modulo-supernetting").addEventListener("submit", function (evento) {
  evento.preventDefault();
  const zona = el("risultato-supernetting");

  const righeTesto = el("supernetting-reti").value.split("\n").map(function (riga) {
    return riga.trim();
  }).filter(function (riga) {
    return riga !== "";
  });

  if (righeTesto.length < 2) {
    mostraErrore(zona, "Scrivi almeno due reti, una per riga, per esempio 192.168.0.0/24.");
    return;
  }

  const reti = [];
  let corrette = false;
  for (let i = 0; i < righeTesto.length; i++) {
    const r = reteDaTesto(righeTesto[i]);
    if (r === null) {
      mostraErrore(zona, "La riga " + (i + 1) + " (\"" + righeTesto[i] + "\") non è una rete valida. Scrivila come 192.168.0.0/24.");
      return;
    }
    corrette = corrette || r.corretta;
    reti.push(r);
  }

  const s = calcolaSupernetting(reti);

  zona.innerHTML = "";
  zona.appendChild(creaGriglia([
    ["Supernet", reteInTesto(s.supernet, s.prefisso), "rete"],
    ["Mask", ipInTesto(maskDaPrefisso(s.prefisso)), null],
    ["Reti unite", String(reti.length), null],
    ["Indirizzi nel supernet", numeroInTesto(s.indirizzi), "host"],
    ["Aggregazione perfetta", s.perfetta ? "sì" : "no", s.perfetta ? "rete" : "host"]
  ]));

  if (corrette) {
    zona.appendChild(crea("p", "nota", "Alcuni indirizzi non erano l'inizio della loro rete: li ho corretti all'indirizzo di rete."));
  }
  if (s.perfetta) {
    zona.appendChild(crea("p", "nota", "Le reti riempiono esattamente il supernet: una sola rotta può sostituirle tutte senza includere altri indirizzi."));
  } else {
    zona.appendChild(crea("p", "nota", "Il supernet contiene " + numeroInTesto(s.indirizzi - s.coperti) +
      " indirizzi che non fanno parte delle reti scritte: la rotta riassuntiva includerebbe anche quelli."));
  }
  if (s.sovrapposte) {
    zona.appendChild(crea("p", "nota", "Attenzione: alcune delle reti scritte si sovrappongono."));
  }

  // Elenco delle reti in binario, con i bit in comune evidenziati
  const pannello = crea("div", "pannello");
  pannello.appendChild(crea("h2", "pannello__titolo", "Bit in comune (" + s.prefisso + ")"));
  const elenco = crea("ul", "elenco-binario");
  reti.forEach(function (r) {
    const voce = crea("li");
    voce.appendChild(crea("span", "elenco-binario__rete", reteInTesto(r.rete, r.prefisso)));
    voce.appendChild(creaBinarioEvidenziato(r.rete, s.prefisso));
    elenco.appendChild(voce);
  });
  pannello.appendChild(elenco);
  pannello.appendChild(crea("p", "nota", "I bit colorati sono uguali in tutte le reti: sono la parte di rete del supernet."));
  zona.appendChild(pannello);
});

// --- 4f. ESEMPI ---
// Ogni pulsante "esempio" ha degli attributi data-... con lo stesso nome dell'id
// del campo da riempire (es. data-analisi-ip → campo con id "analisi-ip").
// Al clic copio i valori nei campi e "invio" il modulo, così parte il calcolo.
document.querySelectorAll(".esempio").forEach(function (pulsante) {
  pulsante.addEventListener("click", function () {
    for (const attributo of pulsante.attributes) {
      if (attributo.name.startsWith("data-")) {
        // slice(5) toglie "data-" dall'inizio del nome
        el(attributo.name.slice(5)).value = attributo.value;
      }
    }
    // closest trova il <form> che contiene il pulsante; requestSubmit lo invia
    // come se si fosse premuto "Calcola"
    pulsante.closest("form").requestSubmit();
  });
});
