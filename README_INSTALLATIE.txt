DE MOL 2027 - GOOGLE SHEETS VERSIE
==================================

Deze versie gebruikt:
- GitHub Pages voor de deelnemerspagina.
- Google Apps Script als backend en codecontrole.
- Google Sheets om alle inzendingen bij te houden.
- Google Drive om ingezonden foto's privé te bewaren.
- Gmail/MailApp om na elke inzending een e-mail met alle antwoorden en de foto als bijlage te versturen.

Er is geen Firebase-account of Firebase-project nodig. De spreadsheet en fotomap worden automatisch in jouw Google Drive aangemaakt door de setup-functie.

TOEGANGSCODE
-------------
5594

De code staat in Code.gs en wordt server-side gecontroleerd. De code staat niet in config.js of in de publieke frontendbestanden.

STAP 1 - GOOGLE APPS SCRIPT AANMAKEN
-----------------------------------
1. Ga naar https://script.google.com/ en meld je aan met het Google-account waarop je de antwoorden en foto's wilt bewaren.
2. Kies 'Nieuw project'.
3. Open het bestand Code.gs en vervang de voorbeeldinhoud door de volledige inhoud van Code.gs uit deze map.
4. Zoek bovenaan deze regel:
     const ADMIN_EMAIL = 'VUL_HIER_JE_EMAILADRES_IN';
   Vervang dit door het e-mailadres waarop je de inzendingen wilt ontvangen. Laat de aanhalingstekens staan.
5. Controleer dat ACCESS_CODE op '5594' staat.
6. Kies bovenaan de functie setup en klik op Uitvoeren.
7. Geef de gevraagde Google-toestemmingen. De functie maakt automatisch een Google Spreadsheet en een Google Drive-map aan.
8. Open het uitvoeringslogboek. Kopieer de URL die achter 'Spreadsheet:' staat en bewaar die voor jezelf. De spreadsheet-URL hoeft NIET op de publieke website te worden gezet.

STAP 2 - WEBAPP PUBLICEREN
-------------------------
1. Klik rechtsboven op 'Deploy' > 'New deployment'.
2. Klik op het tandwiel en kies 'Web app'.
3. Stel 'Execute as' in op 'Me'.
4. Stel 'Who has access' in op 'Anyone' (zodat deelnemers geen Google-account nodig hebben).
5. Klik op 'Deploy' en geef eventuele extra toestemmingen.
6. Kopieer de Web App URL. Deze moet eindigen op /exec.

STAP 3 - CONFIGURATIE INVULLEN
------------------------------
Open config.js en vervang de voorbeeldwaarde:

window.DEMOL_CONFIG = {
  googleScriptUrl: "https://script.google.com/macros/s/JE_DEPLOYMENT_ID/exec"
};

Gebruik je eigen Web App URL. Sla config.js op. Zet de Spreadsheet-URL niet in config.js: de spreadsheet blijft privé in je Google Drive.

STAP 4 - WEBSITE BIJWERKEN OP GITHUB PAGES
------------------------------------------
Upload/commit deze bestanden naar de root van je bestaande GitHub Pages-repository:
- index.html
- app.js

De andere websitebestanden (questions.js, config.js en admin.html) blijven ongewijzigd en mogen blijven staan.
Je hoeft Code.gs NIET opnieuw te publiceren: deze aanpassing verandert alleen de volgorde van de stappen op de website. Dat bestand hoort alleen in Google Apps Script. README_INSTALLATIE.txt mag je lokaal bewaren.

STAP 5 - TESTEN
---------------
1. Open de deelnemerspagina in een privé/incognitovenster.
2. Vul je naam en toegangscode 5594 in. De code wordt gecontroleerd door Google Apps Script.
3. Na een correcte code verschijnt een afzonderlijke stap om een JPG-, PNG-, GIF- of WEBP-foto van maximaal 4 MB te uploaden.
4. Klik op 'Start vraag 1' en vul alle 30 vragen in. Controleer en verstuur de inzending.
5. Controleer of een nieuwe rij verschijnt in het tabblad 'Inzendingen'.
6. Controleer het tabblad 'Vragen' voor alle vraagteksten en antwoordopties.
7. Controleer de Google Drive-map 'De Mol 2027 - Foto uploads' en je mailbox.

WAT WORDT OPGESLAGEN?
---------------------
- Eén rij per deelnemer in het tabblad 'Inzendingen'.
- Een kolom per vraag, met de vraagtekst als kolomkop.
- Foto's in een privémap in jouw Google Drive; de Drive-link staat in de spreadsheet en e-mail.
- Een aparte e-mail met naam, alle 30 antwoorden en de foto als bijlage.
- Het tabblad 'Vragen' bevat de 30 vragen en eventuele antwoordopties A-D.
- De deelnemer ziet pas een bevestiging nadat Google Apps Script de verwerking heeft bevestigd.

BELANGRIJK
----------
- De foto's worden in jouw Google Drive bewaard. Ze worden niet publiek gedeeld; de eigenaar van de Drive-map kan ze openen.
- De spreadsheet wordt niet publiek gedeeld. Geef alleen zelf toegang aan personen die de inzendingen mogen bekijken.
- Het script wordt uitgevoerd onder jouw Google-account. De mail wordt dus via jouw account verstuurd.
- Google Apps Script hanteert dagelijkse quota. Voor een standaard Gmail-account vermeldt Google momenteel maximaal 100 e-mailontvangers per dag via MailApp. Per e-mail geldt maximaal 25 MB aan bijlagen; de vragenlijst begrenst een foto op 4 MB. Google kan quota wijzigen. Zie https://developers.google.com/apps-script/guides/services/quotas
- De deelnemercode is een eenvoudige toegangsdrempel, geen sterke beveiliging voor gevoelige persoonsgegevens. Deel de code alleen met deelnemers.
- De toegangscode is 5594. Wijzig ACCESS_CODE in Code.gs als je later een andere code wilt gebruiken. Voer na een wijziging een nieuwe deploymentversie uit of beheer de deployment via 'Deploy' > 'Manage deployments' > 'Edit'.
- De website is pas volledig operationeel nadat je Code.gs hebt ingevoerd, de setup hebt uitgevoerd, de webapp hebt gepubliceerd en config.js hebt ingevuld.
