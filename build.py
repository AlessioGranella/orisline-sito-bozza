#!/usr/bin/env python3
"""Sito OrisLine — assembla le pagine da src/.

    python3 build.py

- `<!--@include _file.html-->`  inserisce un frammento di src/
- `<!--@nav pagina-->`         segna la voce attiva del menu (home | perchi | soluzioni)
- `<i data-ic="nome"></i>`      diventa l'icona SVG in linea (animabile)
Output: index.html, per-chi.html, orisdent.html nella cartella del sito.
"""
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SRC = ROOT / "src"
PAGINE = {"index.html": "home", "per-chi.html": "perchi", "orisdent.html": "soluzioni", "piccoli-studi.html": "perchi", "dentia.html": "soluzioni", "studi-in-crescita.html": "perchi", "aperture-subentri.html": "perchi", "laboratori.html": "perchi", "orisdent-q.html": "soluzioni", "orisdent-air.html": "soluzioni", "agenda-comunicazione.html": "soluzioni", "cartella-clinica.html": "soluzioni", "fatturazione.html": "soluzioni", "controllo-gestione.html": "soluzioni", "materiali-documenti.html": "soluzioni", "orislab.html": "soluzioni", "servizi-aggiuntivi.html": "soluzioni", "orispaperless.html": "soluzioni", "oriscommunication.html": "soluzioni", "online-booking.html": "soluzioni", "myeduco.html": "soluzioni", "orissafe.html": "soluzioni", "mydoc.html": "soluzioni", "orisceph-q.html": "soluzioni", "mylab.html": "soluzioni", "segni-particolari.html": "segni", "piani.html": "piani", "chi-siamo.html": "chi", "demo.html": "demo", "blog.html": "risorse", "eventi.html": "risorse", "faq.html": "risorse", "supporto.html": "risorse"}

# Icone a tratto, griglia 24. Ogni icona ha la linea gialla a 45° del marchio come accento.
ICONE = {
    "dente": ["M7 3c-2.2 0-4 1.8-4 4.3 0 2.2.8 3.6 1.4 5.4.6 1.9.7 4 1.2 6.3.3 1.3 1 2 1.7 2s1.2-.6 1.5-1.8l.9-3.6c.2-.8.7-1.2 1.3-1.2s1.1.4 1.3 1.2l.9 3.6c.3 1.2.8 1.8 1.5 1.8s1.4-.7 1.7-2c.5-2.3.6-4.4 1.2-6.3.6-1.8 1.4-3.2 1.4-5.4C21 4.8 19.2 3 17 3c-1.9 0-2.9 1-5 1S8.9 3 7 3z"],
    "crescita": ["M3 21h18", "M6 17v-4", "M11 17V10", "M16 17V6", "M13.5 4.5 16 2l2.5 2.5"],
    "porta": ["M6 21V4.5A1.5 1.5 0 0 1 7.5 3h9A1.5 1.5 0 0 1 18 4.5V21", "M3 21h18", "M14 12.5v.5"],
    "laboratorio": ["M9 3h6", "M10 3v6.5L4.8 18.4A1.8 1.8 0 0 0 6.4 21h11.2a1.8 1.8 0 0 0 1.6-2.6L14 9.5V3", "M7.2 15h9.6"],
    "migrazione": ["M4 8h14", "M15 4.5 18.5 8 15 11.5", "M20 16H6", "M9 12.5 5.5 16 9 19.5"],
    "onboarding": ["M5 21V3.5", "M5 4h11.5l-2.5 4 2.5 4H5"],
    "academy": ["M2.5 9 12 4.5 21.5 9 12 13.5z", "M6.5 11v5c3.2 2.4 7.8 2.4 11 0v-5", "M21.5 9v5"],
    "supporto": ["M4 15v-3a8 8 0 0 1 16 0v3", "M4 14h3v6H5.5A1.5 1.5 0 0 1 4 18.5z", "M20 14h-3v6h1.5a1.5 1.5 0 0 0 1.5-1.5z"],
    "persona": ["M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z", "M4 21c0-4.2 3.6-7 8-7s8 2.8 8 7"],
    "telefono": ["M5.5 3.5h3.2l1.8 4.6-2.4 1.5a11 11 0 0 0 5.3 5.3l1.5-2.4 4.6 1.8v3.2a2 2 0 0 1-2 2A16 16 0 0 1 3.5 5.5a2 2 0 0 1 2-2z"],
    "percento": ["M19 5 5 19", "M7 9.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z", "M17 19.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z"],
    "agenda": ["M5.5 5h13A1.5 1.5 0 0 1 20 6.5v13a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19.5v-13A1.5 1.5 0 0 1 5.5 5z", "M4 10h16", "M8.5 3v4", "M15.5 3v4"],
    "cartella": ["M9 3.5h6v3H9z", "M15 5h2.5A1.5 1.5 0 0 1 19 6.5v13a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 19.5v-13A1.5 1.5 0 0 1 6.5 5H9", "M9 12h6", "M9 16h4"],
    "fattura": ["M6 3h12v18l-3-2-3 2-3-2-3 2z", "M9 8h6", "M9 12h6", "M9 16h3"],
    "risultati": ["M3 21h18", "M4 16l5-5 4 3 7-8"],
    "calo": ["M3 21h18", "M4 6l5 5 4-3 7 8", "M20 12.5V16h-3.5"],
    "euro": ["M17.5 6.2A7 7 0 1 0 17.5 17.8", "M4 10h9", "M4 14h9"],
    "materiali": ["M3 7.5 12 3l9 4.5-9 4.5z", "M3 7.5v9L12 21l9-4.5v-9", "M12 12v9"],
    "estendi": ["M4 4h6.5v6.5H4z", "M13.5 4H20v6.5h-6.5z", "M4 13.5h6.5V20H4z", "M16.75 13.5V20", "M13.5 16.75H20"],
    "firma": ["M3 20c3 0 4-3 6-3s2 2 4 2 3-1 4-2", "M14.5 3.5l4 4-8 8h-4v-4z"],
    "ia": ["M11 3l1.8 5.2L18 10l-5.2 1.8L11 17l-1.8-5.2L4 10l5.2-1.8z", "M18 15l.8 2.2L21 18l-2.2.8L18 21l-.8-2.2L15 18l2.2-.8z"],
    "messaggio": ["M5.5 4h13A1.5 1.5 0 0 1 20 5.5v9a1.5 1.5 0 0 1-1.5 1.5H10l-5 4v-4.5A1.5 1.5 0 0 1 4 14.5v-9A1.5 1.5 0 0 1 5.5 4z", "M8.5 9h7", "M8.5 12h4"],
    "prenota": ["M5.5 5h13A1.5 1.5 0 0 1 20 6.5v13a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19.5v-13A1.5 1.5 0 0 1 5.5 5z", "M4 10h16", "M8.5 3v4", "M15.5 3v4", "M9 15.5l2 2 4-4"],
    "video": ["M4.5 4h15A1.5 1.5 0 0 1 21 5.5v10a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 15.5v-10A1.5 1.5 0 0 1 4.5 4z", "M10 8l5 2.5-5 2.5z", "M8 21h8"],
    "scudo": ["M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z", "M9 12l2 2 4-4"],
    "squadra": ["M3 21V3", "M3 21h18", "M3 21 17 7", "M8 21a5 5 0 0 0-1.5-3.5"],
    "lucchetto": ["M6.5 11h11A1.5 1.5 0 0 1 19 12.5v7a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 19.5v-7A1.5 1.5 0 0 1 6.5 11z", "M8 11V8a4 4 0 0 1 8 0v3", "M12 15v2"],
    "nuvola": ["M7 19a4.5 4.5 0 0 1-.6-9A6 6 0 0 1 18 11.2 3.9 3.9 0 0 1 17.5 19z"],
    "schermo": ["M4.5 4h15A1.5 1.5 0 0 1 21 5.5v9a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 14.5v-9A1.5 1.5 0 0 1 4.5 4z", "M8 20.5h8", "M12 16v4.5"],
    "blog": ["M5.5 3h13A1.5 1.5 0 0 1 20 4.5v15a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19.5v-15A1.5 1.5 0 0 1 5.5 3z", "M8 8h8", "M8 12h8", "M8 16h5"],
    "domanda": ["M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z", "M9.5 9.2a2.5 2.5 0 0 1 5 .3c0 1.9-2.5 2.1-2.5 4", "M12 17v.2"],
    "casa": ["M3.5 10.5 12 3.5l8.5 7V20a1 1 0 0 1-1 1h-15a1 1 0 0 1-1-1z", "M9.5 21v-6h5v6"],
    "cerca": ["M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14z", "M20.5 20.5 16 16"],
    "spunta": ["M5 12.5l4.5 4.5L19 7.5"],
    "gruppo": ["M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z", "M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6", "M16 4.3a3.5 3.5 0 0 1 0 6.4", "M18 14.4c2.1.8 3.5 2.8 3.5 5.6"],
    "documenti": ["M8 3h7l4 4v11.5a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 7 18.5v-14A1.5 1.5 0 0 1 8.5 3", "M15 3v4h4", "M4 7v13.5A1.5 1.5 0 0 0 5.5 22H15"],
}
ACCENTO = "M22.6 3.6 24.8 1.4"  # linea gialla a 45° in alto a destra


def icona(nome: str, extra: str = "") -> str:
    if nome not in ICONE:
        raise SystemExit(f"Icona sconosciuta: {nome}")
    tratti = "".join(f'<path class="ln" pathLength="1" d="{d}"/>' for d in ICONE[nome])
    return (f'<svg class="ic{extra}" viewBox="-1 -1 28 26" aria-hidden="true" focusable="false">'
            f'{tratti}<path class="ac" pathLength="1" d="{ACCENTO}"/></svg>')


def includi(testo: str, profondita: int = 0) -> str:
    if profondita > 5:
        raise SystemExit("Include troppo annidati")
    def sost(m):
        return includi((SRC / m.group(1)).read_text(encoding="utf-8"), profondita + 1)
    return re.sub(r"<!--@include\s+(\S+?)\s*-->", sost, testo)


def versione(rel: str) -> str:
    """Impronta del file: cambia a ogni modifica e obbliga il browser a riscaricarlo."""
    import hashlib
    return hashlib.md5((ROOT / rel).read_bytes()).hexdigest()[:8]


def main():
    for nome, attiva in PAGINE.items():
        html = includi((SRC / nome).read_text(encoding="utf-8"))
        html = html.replace('data-nav="' + attiva + '"', 'data-nav="' + attiva + '" aria-current="page"')
        html = re.sub(r'<i data-ic="([a-z]+)"( data-cls="([^"]*)")?></i>',
                      lambda m: icona(m.group(1), (" " + m.group(3)) if m.group(3) else ""), html)
        for rel in ("assets/css/ds.css", "assets/css/sito.css", "assets/js/sito.js"):
            html = html.replace(f'"{rel}"', f'"{rel}?v={versione(rel)}"')
        (ROOT / nome).write_text(html, encoding="utf-8")
        print("✓", nome, f"{len(html)//1024} KB")


if __name__ == "__main__":
    main()
