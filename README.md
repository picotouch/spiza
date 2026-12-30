# U šta si gleda?! (spiza)

Custom integracija + kartica za Home Assistant: zajedničko sastavljanje lista za
kupnju — prodavaonice (neograničen broj), artikli, **lokacije** i **putanje**
(redoslijed kretanja od ulaza do blagajne), liste za kupnju i **slanje liste**
kao obavijest (push + trajna) i/ili e-pošte (HTML s tablicom po bojama
prodavaonica).

## Značajke

- **Prodavaonice** — dodaje ih korisnik; uz svaku **lokacije** (npr. Lidl:
  Širobuja, Omiš, Split3).
- **Putanja** — za svaku lokaciju redoslijed artikala po kretanju kroz
  trgovinu; odabirom lokacije na listi artikli se **sortiraju po putanji**, bez
  nje vrijedi redoslijed dodavanja.
- **Uređivanje** — ✎/🗑 dijalozi za artikle, liste, prodavaonice i lokacije;
  pomicanje ▲▼; kopiranje označenih stavki u drugu prodavaonicu.
- **Slanje** — odabir osoba (entiteti `person`), obavijest (push na Companion
  aplikaciju + trajna obavijest) i/ili e-pošta; poruka poštuje putanju i
  odabranu lokaciju; postavke slanja pamte se, osobe se mogu skrivati.
- **„Dodaj iz“** — novi artikli po redoslijedu upisa, kasnije po učestalosti.
- Izgled prati temu HA: jedine HA komponente su `ha-card` i `ha-icon`; ostalo
  su obični HTML elementi oblikovani HA CSS varijablama.

## Instalacija

### Home Assistant 2026.11+ (ugrađeni Marketplace)

1. **Postavke → Marketplace → Dodaj putem poveznice** (*Add from link*) →
   URL ovog repozitorija na GitHubu.
2. Prijava na GitHub (device sign-in — čita samo javne informacije).
3. Instaliraj „U šta si gleda?!“ → ponovno pokreni Home Assistant.
4. U `configuration.yaml` dodaj:

```yaml
spiza:
```

5. Ponovno pokreni Home Assistant i na dashboard dodaj karticu
   **„U šta si gleda?!“** (`type: custom:spiza-card`).

### Klasični HACS (prije 2026.11)

HACS (☰) → **Custom repositories** → URL repozitorija, kategorija
**Integration** → dodaj → instaliraj → restart HA → `spiza:` u
`configuration.yaml` → restart.

### Ručno

Kopiraj `custom_components/spiza/` u `/config/custom_components/`, dodaj
`spiza:` u `configuration.yaml`, ponovno pokreni HA.

> Kartica se **ne instalira ručno**: JS datoteka je dio integracije i sama se
> registrira kao Lovelace resurs pri pokretanju HA-a.

## Nadogradnja sa starije inačice (domena „kupovina“)

Integracija pri prvom pokretanju **automatski prenosi podatke** iz
`.storage/kupovina` u `.storage/spiza` (liste, artikli, prodavaonice, putanje)
i prebacuje postojeći Lovelace resurs na novi URL. Nakon provjere da sve radi:

1. u `configuration.yaml` zamijeni `kupovina:` (i njegov `smtp:`/`emails:`/
   `notify:` blok) s `spiza:`,
2. obriši staru mapu `/config/custom_components/kupovina/`,
3. obriši `/config/www/kupovina-card.js` (više nije potreban),
4. obriši `/config/.storage/kupovina` (podaci su već preneseni),
5. dashboardi sa starim `type: custom:kupovina-card` nastavljaju raditi
   (ali ga prebaci na `custom:spiza-card`).

## Konfiguracija (neobavezna)

```yaml
spiza:
  smtp:                  # za slanje liste e-poštom
    host: smtp.gmail.com
    port: 587            # 465 = SSL, 587 = STARTTLS
    username: tvoje@gmail.com
    password: aplikacijska-lozinka   # Gmail: App password
    sender: tvoje@gmail.com
  emails:                # ime osobe (person) -> e-adresa
    petar: petar.petric@example.com
  notify:                # ručno preslikavanje imena uređaja (inače automatski
    petar:               # po user_id osobe)
      - "Pixel 8"
```

- Push obavijesti idu automatski na uređaje Companion aplikacije povezane s
  korisnikom osobe (servis `notify.mobile_app_<uređaj>`), uz trajnu obavijest.
- Promjena konfiguracije traži ponovno pokretanje HA-a.

## Zahtjevi

- Minimalna verzija HA: **2024.6** — najnoviji API koji integracija koristi
  (`hass.http.async_register_static_paths`/`StaticPathConfig`) uveden je u
  toj verziji; ostalo korišteno je starije. Gornje granice nema (integracija
  se testira na aktuelnim verzijama).

## Struktura podataka

`.storage/spiza` — sinkronizirano WS naredbama `spiza/subscribe` i
`spiza/save` (rev-brojač za konfliktna spremanja s drugih uređaja):

```jsonc
{
  "rev": 12,
  "hidden": [],
  "stores": [{ "id": "…", "name": "Lidl", "color": "#d9480f",
               "items": ["i1"],
               "locations": [{ "id": "…", "name": "Širobuja",
                               "path": ["i1"] }] }],
  "items":   [{ "id": "i1", "name": "Mlijeko 2,8%", "usage": 14 }],
  "lists":   [{ "id": "…", "name": "Kupi sutra", "loc": { "store": "lokacija" },
               "items": [{ "id": "…", "item": "i1", "store": "…",
                            "qty": 2, "unit": "kom", "done": false }] }]
}
```

## Izdavanje verzija

Verzija se vodi u `custom_components/spiza/manifest.json` (ključ `version`) —
HACS/Marketplace je koristi za prikaz i provjeru kompatibilnosti. Uz svaku
izmjenu:

1. povećaj `version`,
2. objavi GitHub **Release** s tagom (npr. `v1.0.1`) — Marketplace tada nudi
   odabir verzija i ažuriranje jednim klikom.
