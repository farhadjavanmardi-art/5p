# 5 Pollar – Unternehmensanalyse in fünf Säulen

Umgesetzt mit dem KI-Werkzeug Claude Code (No-Code). Anforderungen, Fachinhalte und Prüfung: Farhad Javanmardi.

**Live:** [kolbenarenji.com/5p](https://kolbenarenji.com/5p)

## Was die App macht

Unternehmen füllen ein ausführliches Aufnahmeformular aus. Die KI erkennt daraus selbst, um welche Art von Unternehmen es sich handelt, und analysiert danach die gewählten Säulen, jede mit ihrer eigenen Fachmethodik:

1. **Machbarkeit**: Ist das Vorhaben umsetzbar, und unter welchen Bedingungen?
2. **Businessplan**: Gesamtbild für Inhaber, Partner oder Investoren
3. **Marketing**: Kunden gewinnen, mit tragbaren Kosten
4. **Betriebshandbuch**: Abläufe, Qualitätsstandards, Checklisten
5. **Finanzplan**: 36-Monats-Modell, Break-even, Amortisation, Szenarien

Am Ende stehen ein **Urteil** (umsetzen / mit Auflagen / Hindernis vor dem Start) und ein **Fortschrittsplan** für 30, 60 und 90 Tage sowie 12 Monate, mit Ampel-Kennzahlen.

## So funktioniert es

- **Keine Vorlagen, keine Beispielunternehmen:** Es gibt keine Branchenliste und kein Musterunternehmen. Jedes Unternehmen wird nur aus den eigenen Angaben analysiert.
- **Aufnahmeformular in neun Abschnitten:** Identität und Geschäftsmodell (Angebotsart, Kundentyp, Verkaufsweise), Inhaber und Team, Kunden, Markt und Wettbewerb (Kaufgründe, Kaufhäufigkeit, Preisgestaltung), Vertrieb, Marketing und Marke, Betrieb und Personal (Räume, Werkzeuge, Qualität, Bestand, Abhängigkeit von Einzelpersonen), Kosten, Kapital und Finanzen (letzte 12 Monate, Zahlungsbedingungen), Genehmigungen, Versicherungen und Risiken, Ziele (12 Monate, 3-Jahres-Vision, Erfolgsdefinition, anstehende Entscheidung). Leere Felder erscheinen als „Daten nötig“.
- **Diagnose durch die KI:** Nach dem Formular bestimmt Claude Branche, Teilbranche, Geschäfts- und Erlösmodell, Kundentyp, Wertschöpfungskette, passende Kennzahlen, nötige Genehmigungen, Hauptrisiken, Widersprüche im Formular, fehlende Daten und den Schwerpunkt jeder Säule. Vorgeschlagene Genehmigungen lassen sich mit einem Klick ins Formular übernehmen. Die Diagnose fließt in jede Säule, jede Prüfung und den Fortschrittsplan ein und wird automatisch wiederholt, wenn sich das Formular ändert.
- **Fachmethodik je Säule:** Machbarkeit nach TELOS mit Annahmenregister und Go/No-Go-Kriterien; Businessplan mit Business Model Canvas, Value Proposition Canvas und Meilensteinen; Marketing mit Funnel, STP, 4P/7P, Customer Journey, CAC/LTV und 90-Tage-Kampagnen; Betriebshandbuch mit SOPs, RACI, PDCA und Schlüsselpersonen-Risiko; Finanzen mit Stückdeckungsbeitrag, Liquiditätsreichweite und Sensitivität.
- **Vollständigkeit:** Die Seite zeigt, wie vollständig das Formular ist. Ohne die Pflichtangaben (Beschreibung, Angebot, Zielkunden, Preis, Absatzziel, heutiger Absatz, Kosten) startet keine Analyse.
- **Säulen wählen:** Man analysiert eine, mehrere oder alle fünf Säulen; das Urteil berücksichtigt nur die gewählten.
- **Zahlen rechnet der Code, nicht die KI.** Ein Finanzmodul berechnet alle Kennzahlen Monat für Monat. Bilanz und Monatssummen werden automatisch geprüft.
- **Die KI schreibt nur Texte, unter festen Regeln:** keine erfundenen Zahlen, keine erfundenen Studien, keine Werkzeuge, die im Land des Unternehmens nicht verfügbar sind. Jede Zahl im KI-Text, die nicht aus dem Finanzmodul stammt, wird automatisch markiert.
- **Selbstprüfung:** Nach jeder Säule bewertet die KI ihren eigenen Text (0–100) und listet Schwächen auf.
- **Mindestgrenzen statt Durchschnitt:** Fehlt eine Pflichtgenehmigung oder wird die Liquidität negativ, lautet das Urteil „Hindernis“, egal wie gut der Rest aussieht.

## Sprachen

Die App läuft auf **Persisch, Deutsch und Englisch**. Die Sprache wählt man oben auf der Seite; sie wird im Browser gemerkt.

- **Oberfläche:** Alle Texte laufen über `t()`. Persisch ist die Ausgangssprache im Code; die deutschen und englischen Texte stehen in `i18n/de.json` und `i18n/en.json` (Schlüssel = persischer Text). Nach einer Änderung: `npm run build`.
- **Richtung und Formate:** Persisch von rechts nach links, Deutsch und Englisch von links nach rechts; Zahlen, Prozent und Monate im Format der Sprache (Deutsch und Englisch mit gregorianischen Monaten).
- **Währung:** Toman, Euro oder US-Dollar, wählbar im Profil. Auf Deutsch ist Euro voreingestellt, auf Englisch US-Dollar.
- **KI-Texte:** Claude schreibt alle Säulen, Prüfungen und den Fortschrittsplan in der gewählten Sprache. Die Anweisungen bleiben persisch; Claude bekommt zusätzlich Sprache und Währung vorgegeben.

## Stand

- Prototyp, funktionsfähig.
- Komplett getestet mit einer simulierten KI-Schnittstelle (alle fünf Säulen, Urteil, Fortschrittsplan, Speichern, Smartphone-Ansicht), dazu 29 automatische Tests. Ein Durchlauf mit dem echten Claude-API-Schlüssel steht noch aus.
- **Live:** [kolbenarenji.com/5p](https://kolbenarenji.com/5p). Formular, Finanzmodul und Urteil funktionieren ohne Schlüssel. Für die KI-Texte trägt jeder Besucher seinen eigenen Claude-API-Schlüssel ein; er bleibt in seinem Browser.

## Starten

Voraussetzungen: Node.js ab Version 22.9 und ein API-Schlüssel von [platform.claude.com](https://platform.claude.com).

```bash
npm install
cp .env.example .env      # API-Schlüssel in .env eintragen
npm start
```

Dann im Browser öffnen: http://127.0.0.1:3000

Projekte werden im Browser gespeichert. „Bericht herunterladen“ erzeugt eine HTML-Datei mit allen fünf Säulen.

## Tests

```bash
npm test
```

29 automatische Tests, ohne echten API-Schlüssel und ohne Kosten:

- **Finanzmodul:** Für feste Testunternehmen geht die Bilanz in jedem Monat auf, und die Monate ergeben die Jahressummen. Break-even, Kapazitätsgrenze, Amortisation, Liquiditätswarnung und Pflichtgenehmigungen werden mit festen Zahlen geprüft.
- **Sprachen:** Jeder sichtbare Text hat eine deutsche und englische Fassung mit denselben Platzhaltern; ein Profil in Euro und in Dollar geht auf.
- **Ohne Beispiele:** Keine Branchenliste und kein Beispielunternehmen im Code; jede Säule hat eine Fachmethodik; jedes Formularfeld erreicht die KI; die Diagnose steht in jeder Anweisung und läuft zuerst.
- **Server:** gegen eine simulierte Claude-API. Geprüft werden normale Antworten, unlesbare Antworten, Ablehnungen, ein fehlender Schlüssel und der Schutz vor Pfad-Tricks.

Die Tests laufen bei jeder Änderung automatisch auf GitHub (GitHub Actions).

## Aufbau

| Datei | Aufgabe |
|---|---|
| `app.html` | Die ganze App: Aufnahmeformular, KI-Diagnose, Finanzmodul, Säulen, KI-Anweisungen, Urteil, Fortschrittsplan |
| `server.js` | Liefert die Seite aus und leitet Anfragen an die Claude-API weiter. Der API-Schlüssel bleibt auf dem Server. |
| `public/claude-shim.js` | Verbindet die Seite mit dem eigenen Server und speichert im Browser |
| `build-page.js` | Erzeugt `public/index.html` aus `app.html` (`npm run build:page`) |
| `i18n/` | Deutsche und englische Texte (`de.json`, `en.json`); `npm run build` bettet sie in `app.html` ein |

## Grenzen

- Keine Benutzeranmeldung: nur lokal betreiben (Standard: `127.0.0.1`).
- Eine vollständige Analyse sind etwa 15 Anfragen an die Claude-API; die Kosten laufen über den eigenen API-Schlüssel.
