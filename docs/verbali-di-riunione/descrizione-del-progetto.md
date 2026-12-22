# Descrizione del progetto

## Obiettivo

Ho realizzato questo sito come portfolio per l'orale dell'Esame di Stato. Racconta chi sono, lo stage che ho svolto, i progetti fatti a scuola e le mie attività personali. Il sito è pubblicato con GitHub Pages.

## Le sezioni

- **Home**: il mio nome, una breve presentazione, il pulsante per scaricare il curriculum e i collegamenti alle altre sezioni.
- **Chi sono**: il mio percorso scolastico, le attività che mi sono piaciute di più e il mio tempo libero, con un riquadro riassuntivo e le mie competenze.
- **Stage in azienda**: la Formazione Scuola Lavoro all'Ufficio Anagrafe del Comune di Montecarotto.
- **Progetti scolastici**: i progetti dell'anno di terza (un Tetris) e di quarta (un'app per dieta e attività sportiva), entrambi in C#, con il codice sorgente da scaricare.
- **Attività personali**: la vendemmia alla Fattoria San Lorenzo e il calcolatore di subnet.

Il sito è una sola pagina, ma mostra una sezione alla volta quando si clicca una voce del menu.

## Come è fatto

Ho usato solo HTML, CSS e JavaScript.

- **HTML** (`index.html`): contiene la struttura della pagina e i testi.
- **CSS** (`css/variables.css` e `css/layout.css`): definisce colori, caratteri e disposizione degli elementi. Il sito si adatta a telefono, tablet e computer.
- **JavaScript** (`src/app.js`): apre il menu sul telefono, mostra la sezione scelta e crea le schede dei progetti e delle attività.
- **JSON** (`data/catalogo.json`): contiene i dati delle schede. Per aggiungere un progetto o un'attività basta scriverla in questo file.

## Foto e file

Nella cartella `src` ci sono le foto, il curriculum in PDF e gli zip con il codice dei progetti scolastici.

## Il calcolatore di subnet

È un progetto separato, con una grafica sua (`calcolatore-subnet.html`). Serve a fare calcoli sulle reti IPv4: analisi di un indirizzo, subnetting, VLSM e supernetting.
