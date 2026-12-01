# Kotova Työnjohto – Siivousvuorojen toiminnanohjaus (Minidemo)

Selaimessa toimiva työnjohdon kojelauta siivousvuorojen päivittäiseen suunnitteluun, resurssien kuormituksen seurantaan sekä äkillisten poikkeustilanteiden (sairauspoissaolojen) hallintaan.

## Ratkaistava ongelma
Kotisiivouksen arjessa suurin työnjohdollinen pullonkaula syntyy äkillisistä muutoksista, kuten työntekijän aamuisesta sairastumisesta. 
Tällöin vapautuneille kohteille on löydettävä nopeasti sijaiset siten, että:
- Työntekijöille ei synny päällekkäisiä vuoroja.
- Kohteiden välille jää riittävä siirtymäaika (tässä demossa vakioitu 30 minuuttia).
- Työkuorma jakautuu tasaisesti ja samaan kaupunginosaan osuvat keikat priorisoidaan.

## Keskeiset toteutus- ja arkkitehtuurivalinnat
- **Riippuvuudeton arkkitehtuuri (Vanilla JS, HTML5, CSS3):** Valittu, jotta demo on välittömästi testattavissa missä tahansa selaimessa ja GitHub Pagesissa ilman palvelinpuolen tietokantariippuvuuksia.
- **Eriytetty rakenne:** Lähtödata ja tilanhallinta (`data.js`), liiketoimintalogiikka ja algoritmit (`app.js`) sekä esityskerros (`index.html`, `style.css`) on erotettu omiin tiedostoihinsa ylläpidettävyyden varmistamiseksi.
- **Sääntöpohjainen sijaissuositus:** Kun vuoro vapautuu, järjestelmä suodattaa pois sairaat, aikatauluristiriitaiset (ml. 30 min siirtymäpuskuri) ja enimmäistyöajan ylittävät työntekijät. Jäljelle jäävät ehdokkaat pisteytetään aluevastaavuuden (+10 p) ja vapaan kapasiteetin mukaan.
- **Audit Trail & Tilanhallinta:** Kaikki muutokset kirjautuvat aikaleimattuun tapahtumalokiin ja tallentuvat selaimen `localStorage`-muistiin. Yläpalkin **Palauta demotila** -painikkeella arvioija voi nollata testidatan alkutilanteeseen milloin tahansa.

## Paikallinen käynnistys
1. Lataa repositorio ZIP-pakettina tai kloonaa se:
   ```bash
   git clone https://github.com/iidapartanen-dev/Kotova-vuorodemo.git
	```

 2. Avaa index.html suoraan selaimessa (esim. Chrome, Edge tai Firefox). Erillistä asennusta tai palvelinta ei tarvita.

## Suoritetut testit
- Normaali vuoronjako: Avoimen vuoron (Perhe Hämäläinen, klo 14:30–16:30) jakaminen suositellulle tekijälle päivittää tuntikuorman ja muuttaa vuoron tilan vahvistetuksi.
- Poikkeustilanne (sairauspoissaolo): Työntekijän merkitseminen sairaaksi vapauttaa hänen vuoronsa kriittisiksi hälytyksiksi. Järjestelmä ehdottaa sijaista niihin vuoroihin, joihin löytyy kriteerit täyttävä tekijä, ja ilmoittaa selkeästi, jos siirtymäaikaraja estää suoran sijaistuksen (Perhe Lehtonen, klo 11:30–14:00).
- Estävä validointi: Manuaalinen yritys kiinnittää työntekijä päällekkäiselle vuorolle estyy ja näyttää tarkan virheilmoituksen ristiriidan aiheuttavasta keikasta.

## Jatkokehitysideat (rajattu pois demosta)
- Todellisten ajo- ja julkisen liikenteen matka-aikojen laskenta osoitteiden perusteella (esim. Digitransit / Google Maps Distance Matrix API) kiinteän 30 minuutin puskurin sijaan.
- Automaattiset SMS-/push-ilmoitukset sijaisille ja asiakkaalle vuoromuutoksista.
- Monipäiväinen kalenterinäkymä ja vuorojen siirto seuraavalle päivälle tilanteessa, jossa sijaista ei löydy.