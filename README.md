# Stenograma

Arhivă de înregistrări și stenograme structurate ale ședințelor, organizate pe date calendaristice.

## Structura repository-ului

```text
Stenograma/
├── index.php                        # Pagină tip wiki pentru citirea tuturor stenogramelor
├── styles.css                       # Stilurile paginii wiki (light/dark, print, responsive)
├── AGENTS.md                        # Reguli rapide pentru agent
├── .agents/
│   └── rules/
│       └── stenograma-rules.md      # Reguli complete de procesare a ședințelor
├── speakers.md                      # Lista participanților cunoscuți
└── meetings/
    └── YYYY-MM-DD/                  # Înregistrarea și fișierul .md generat pentru data respectivă
        ├── inregistrare.m4a
        └── meeting_TAK_YYYY-MM-DD.md
```

## Vizualizare Wiki (`index.php`)

Proiectul include un reader tip wiki în `index.php` care descoperă și randează automat toate fișierele `.md` din `meetings/` (cele mai recente primele), plus pagina `speakers.md`:

- Navigare pe luni/date și căutare instantă în meniul lateral;
- Cuprins automat („Pe această pagină”) și buton de tipărire/PDF;
- Player audio integrat (dacă există înregistrarea în folder) cu marcaje de timp clicabile;
- Filtrare interactivă după persoană în tabelul **Sarcini și Termene Limită**.

Pentru rulare locală (întotdeauna din folderul proiectului `Stenograma`):

```bash
php -S localhost:8080 -t .
```

## Cum se folosește

1. Adaugă înregistrarea ședinței într-un folder cu data ședinței: `meetings/YYYY-MM-DD/` (sau trimite-o direct agentului).
2. Agentul va genera un fișier `.md` în limba română cu:
   - Rezumatul și conținutul clar al ședinței, împărțit pe numele participanților;
   - Întrebări de clarificare dacă există vorbitori neidentificați (`Vorbitor 1`, `Vorbitor 2`, etc.);
   - Un tabel final **Sarcini și Termene Limită** grupat pe persoană, cu ce trebuie finalizat și termenul limită (dacă există).
