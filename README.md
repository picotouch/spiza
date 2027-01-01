# U šta si gleda?! (spiza)

Home Assistant integracija i kartica za zajedničke liste za kupnju: prodavaonice,
artikli, lokacije s putanjama te slanje liste kao obavijest i/ili e-pošta.

## Instalacija

1. **Postavke → Marketplace → Dodaj putem poveznice** → URL ovog repozitorija
   (na HA starijem od 2026.11: HACS → Custom repositories → Integration).
2. Instaliraj „U šta si gleda?!“.
3. U `configuration.yaml` dodaj `spiza:`.
4. Ponovno pokreni Home Assistant.
5. Na dashboard dodaj karticu **Manual**:

```yaml
type: custom:spiza-card
```

JS datoteku i Resource ne treba dodavati ručno.

## Značajke

- Prodavaonice s lokacijama (npr. Lidl: Sirobuja) i putanjom kroz trgovinu.
- Liste s količinama, kvačicama i skrivanjem po prodavaonici.
- Uvoz artikala iz `.txt`/`.csv` (jedan artikl po retku).
- Sučelje na hrvatskom i engleskom, uz uvoz drugog jezika (JSON).
  Predložak se preuzima u tabu **Postavke**: prevedi vrijednosti (desno),
  ključeve (lijevo) ne mijenjaj. Naziv datoteke postaje naziv jezika.

## Konfiguracija za slanje e-pošte

Potrebna je samo ako listu želiš slati e-poštom:

```yaml
spiza:
  smtp:
    host: smtp.gmail.com
    port: 587            # 465 = SSL, 587 = STARTTLS
    username: tvoje@gmail.com
    password: !secret spiza_smtp
    sender: tvoje@gmail.com
  emails:                # ime osobe iz People -> e-adresa
    petar: petar@example.com
```

U `secrets.yaml`:

```yaml
spiza_smtp: "aplikacijska-lozinka"
```

**Gmail aplikacijska lozinka:** u Google računu uključi potvrdu u dva koraka,
otvori <https://myaccount.google.com/apppasswords>, upiši naziv (npr.
`Home Assistant`) i kopiraj 16 znakova bez razmaka. Nakon izmjene ponovno
pokreni HA.

Push obavijesti idu na mobitel računa povezanog s osobom. Ako mobitel nije
pronađen, može se zadati ručno unutar `spiza:`:

```yaml
  notify:
    petar:
      - mobile_app_ime_mobitela
```

<!-- ## Izdavanje verzija

<!-- 1. Ručno povećaj `version` u `custom_components/spiza/manifest.json`.
<!-- 2. Na GitHubu objavi Release s istim brojem (npr. `v2.0.0`).

<!-- HA tada nudi ažuriranje; nakon instalacije ponovno ga pokreni.
