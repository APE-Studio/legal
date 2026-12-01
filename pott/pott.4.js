// Pott player page (APE-Studio/pott#10).
//
// https://apestudios.app/pott/#<team link token>
// The token is read from the URL fragment, sent only in a POST body to the
// `team-view` / `report-payment` edge functions, and kept on this device
// with the last known view (localStorage). Everything shown comes from
// team-view, which never returns another player's open amount.
//
// A player not on the list writes their name and waits for the treasurer
// (`join-request`, APE-Studio/pott#81); once approved, the page shows them
// as if they had tapped their name.
//
// "Ik heb betaald" only tells the treasurer; Pott never moves money, so
// this page has no payment buttons, IBAN or payment links. The player says
// how much: everything open, half, or another amount up to what is open
// (APE-Studio/pott#54). Half is rounded down to the cent, as in the app.
//
// All text from the server is set with textContent, never as HTML.

(function () {
  "use strict";

  var API = "https://ljjxnjqsggaavlqezobv.supabase.co/functions/v1";
  var STORE = "pott.v1.";

  // ------------------------------------------------------------------ copy
  // nl is the source (canvas). de, da, nb, sv, fi, fr, es, it, pl: need review
  // by a native speaker. Wording follows the app's String Catalog. A value can
  // be an object of plural forms, picked by {n}. how_to_pay_generic, where
  // present, replaces how_to_pay when the team has no treasurer name.
  var COPY = {
    nl: {
      locale: "nl-NL",
      title: "Pott — de teampot",
      kitty: "boetepot",
      hi_owe: "Hoi {name}, jij moet nog",
      hi_credit: "Hoi {name}, je hebt tegoed",
      hi_zero: "Hoi {name}, je staat op",
      all_paid: "Alles betaald. Mooi zo.",
      how_to_pay: "Betaal zoals altijd bij {treasurer}, de penningmeester: contant, Tikkie of bank. Laat het daarna even weten.",
      the_treasurer: "de penningmeester",
      i_paid: "Ik heb betaald",
      how_paid: "Hoe heb je betaald?",
      what_paid: "Wat heb je betaald?",
      amt_all: "Alles {amount}", amt_half: "Helft {amount}", amt_other: "Ander bedrag",
      amount: "Bedrag",
      amt_over: "Je moet nog {amount}. Meld dat of minder.",
      amt_part: "Een deel betaald? Meld wat je betaalde; de rest blijft open.",
      tell_amt: "Laat {treasurer} weten: {amount}",
      tell_amt_generic: "Laat de penningmeester weten: {amount}",
      amt_changed: "Dat lukte niet: je stand is net veranderd. Kijk het bedrag na en probeer het opnieuw.",
      cash: "Contant", tikkie: "Tikkie", bank: "Bank",
      selected: "geselecteerd",
      tell: "Laat het {treasurer} weten",
      tell_generic: "Laat het de penningmeester weten",
      only_note: "Dit is alleen een seintje. Betalen gaat buiten Pott om.",
      sent_title: "{treasurer} krijgt een seintje",
      sent_title_generic: "De penningmeester krijgt een seintje",
      sent_line: "{amount} via {method}. Je stand verandert zodra {treasurer} het heeft afgevinkt.",
      sent_line_generic: "{amount} via {method}. Je stand verandert zodra de penningmeester het heeft afgevinkt.",
      other: "anders",
      sending: "Even versturen…",
      rate_limited: "Je hebt het vandaag al gemeld. {treasurer} ziet het.",
      send_failed: "Versturen lukte niet. Probeer het zo nog eens.",
      more_fines: "Nog {n} boetes", more_items: "Nog {n} posten", more_one: "Nog 1 post",
      fewer: "Minder tonen",
      in_pot: "In de teampot",
      spent: "Uitgegeven",
      where_money: "Waar ging het geld heen?",
      nothing_spent: "Nog niets uitgegeven dit seizoen.",
      today: "vandaag", yesterday: "gisteren",
      fines_season: "{n} boetes dit seizoen",
      who: "Wie ben jij?",
      who_sub: "Tik op je naam, dan zie je wat je nog moet. Dit onthoudt je telefoon.",
      no_players: "De penningmeester heeft nog geen spelers toegevoegd.",
      pot_only: "Alleen de teampot bekijken",
      not_listed: "Sta je er niet bij? Schrijf je naam",
      write_title: "Hoe heet je?",
      write_sub: "{treasurer} ziet het en laat je erin.",
      your_name: "Je naam",
      ask_join: "Vraag om erbij te komen",
      cancel: "Annuleren",
      waiting_title: "Wachten op {treasurer}",
      waiting_sub: "Je vroeg om bij {team} te komen als {name}. Zodra {treasurer} je erin laat, zie je hier je stand.",
      declined_title: "{treasurer} heeft je niet toegelaten",
      declined_sub: "Kies je naam als die nu op de lijst staat, of vraag het {treasurer} in de groepsapp.",
      back_list: "Terug naar de lijst",
      other_name: "Kies een andere naam",
      name_invalid: "Schrijf je naam, maximaal 40 tekens.",
      too_many: "{treasurer} heeft veel aanmeldingen openstaan. Probeer het later nog eens.",
      ask_failed: "Versturen lukte niet. Probeer het zo nog eens.",
      signed_up_as: "Aangemeld als {name}",
      pick_name: "Kies je naam",
      not_you: "Niet {name}? Kies een andere naam",
      dead_title: "Deze link werkt niet meer",
      dead_sub: "De penningmeester heeft een nieuwe link gemaakt. Vraag in de groepsapp om de nieuwe link.",
      offline: "Je bent offline. Dit was je stand om {time}:",
      offline_day: "Je bent offline. Dit was je stand op {time}:",
      no_net_title: "Geen internet",
      no_net_sub: "Probeer het opnieuw zodra je weer verbinding hebt.",
      error_title: "Pott is even niet bereikbaar",
      error_sub: "Probeer het zo nog eens.",
      retry: "Opnieuw proberen",
      no_link_title: "Open de link uit de groepsapp",
      no_link_sub: "Je penningmeester deelt een link naar jullie teampot. Open die, dan zie je hier je stand.",
      made_with: "Pott houdt de teampot bij. Betalen gaat buiten Pott om."
    },
    en: {
      locale: "en-GB",
      title: "Pott — the team kitty",
      kitty: "team kitty",
      hi_owe: "Hi {name}, you still owe",
      hi_credit: "Hi {name}, you have credit",
      hi_zero: "Hi {name}, you're at",
      all_paid: "All paid. Nice one.",
      how_to_pay: "Pay {treasurer}, the treasurer, the usual way: cash, Tikkie or bank. Then let them know.",
      the_treasurer: "the treasurer",
      i_paid: "I've paid",
      how_paid: "How did you pay?",
      what_paid: "What did you pay?",
      amt_all: "Everything {amount}", amt_half: "Half {amount}", amt_other: "Other amount",
      amount: "Amount",
      amt_over: "You owe {amount}. Report that or less.",
      amt_part: "Only paid part? Report what you paid; the rest stays open.",
      tell_amt: "Let {treasurer} know: {amount}",
      tell_amt_generic: "Let the treasurer know: {amount}",
      amt_changed: "That didn't go through: your balance just changed. Check the amount and try again.",
      cash: "Cash", tikkie: "Tikkie", bank: "Bank",
      selected: "selected",
      tell: "Let {treasurer} know",
      tell_generic: "Let the treasurer know",
      only_note: "This is only a heads-up. Paying happens outside Pott.",
      sent_title: "{treasurer} gets a heads-up",
      sent_title_generic: "The treasurer gets a heads-up",
      sent_line: "{amount} by {method}. Your balance changes once {treasurer} ticks it off.",
      sent_line_generic: "{amount} by {method}. Your balance changes once the treasurer ticks it off.",
      other: "other",
      sending: "Sending…",
      rate_limited: "You already sent this today. {treasurer} will see it.",
      send_failed: "Couldn't send that. Try again in a moment.",
      more_fines: "{n} more fines", more_items: "{n} more items", more_one: "1 more item",
      fewer: "Show less",
      in_pot: "In the team kitty",
      spent: "Spent",
      where_money: "Where did the money go?",
      nothing_spent: "Nothing spent this season yet.",
      today: "today", yesterday: "yesterday",
      fines_season: "{n} fines this season",
      who: "Who are you?",
      who_sub: "Tap your name to see what you still owe. Your phone remembers it.",
      no_players: "The treasurer hasn't added any players yet.",
      pot_only: "Just view the team kitty",
      not_listed: "Not on the list? Write your name",
      write_title: "What's your name?",
      write_sub: "{treasurer} sees it and lets you in.",
      your_name: "Your name",
      ask_join: "Ask to join",
      cancel: "Cancel",
      waiting_title: "Waiting for {treasurer}",
      waiting_sub: "You asked to join {team} as {name}. Once {treasurer} lets you in, you see your balance here.",
      declined_title: "{treasurer} didn't let you in",
      declined_sub: "Pick your name if it's on the list now, or ask {treasurer} in the group chat.",
      back_list: "Back to the list",
      other_name: "Pick another name",
      name_invalid: "Write your name, up to 40 letters.",
      too_many: "{treasurer} has a lot of requests to go through. Try again later.",
      ask_failed: "That didn't send. Try again in a moment.",
      signed_up_as: "Signed up as {name}",
      pick_name: "Pick your name",
      not_you: "Not {name}? Pick another name",
      dead_title: "This link no longer works",
      dead_sub: "The treasurer made a new link. Ask for the new one in the group chat.",
      offline: "You're offline. This was your balance at {time}:",
      offline_day: "You're offline. This was your balance on {time}:",
      no_net_title: "No internet",
      no_net_sub: "Try again once you're back online.",
      error_title: "Pott can't be reached right now",
      error_sub: "Try again in a moment.",
      retry: "Try again",
      no_link_title: "Open the link from the group chat",
      no_link_sub: "Your treasurer shares a link to your team kitty. Open it to see your balance here.",
      made_with: "Pott keeps track of the team kitty. Paying happens outside Pott."
    },
    de: {
      locale: "de-DE",
      title: "Pott — die Mannschaftskasse",
      kitty: "Mannschaftskasse",
      hi_owe: "Hallo {name}, du musst noch",
      hi_credit: "Hallo {name}, du hast Guthaben",
      hi_zero: "Hallo {name}, du stehst bei",
      all_paid: "Alles bezahlt. Sehr gut.",
      how_to_pay: "Zahl wie immer bei {treasurer}, der Kasse: bar, per App oder Überweisung. Sag danach kurz Bescheid.",
      the_treasurer: "der Kasse",
      i_paid: "Ich habe bezahlt",
      how_paid: "Wie hast du bezahlt?",
      what_paid: "Was hast du bezahlt?",
      amt_all: "Alles {amount}", amt_half: "Hälfte {amount}", amt_other: "Anderer Betrag",
      amount: "Betrag",
      amt_over: "Du schuldest {amount}. Melde das oder weniger.",
      amt_part: "Nur einen Teil bezahlt? Melde, was du bezahlt hast; der Rest bleibt offen.",
      tell_amt: "{treasurer} Bescheid geben: {amount}",
      tell_amt_generic: "Der Kasse Bescheid geben: {amount}",
      amt_changed: "Das hat nicht geklappt: dein Stand hat sich gerade geändert. Prüf den Betrag und versuch es noch einmal.",
      cash: "Bar", tikkie: "Tikkie", bank: "Überweisung",
      selected: "ausgewählt",
      tell: "{treasurer} Bescheid sagen",
      tell_generic: "Der Kasse Bescheid sagen",
      only_note: "Das ist nur ein Hinweis. Bezahlt wird außerhalb von Pott.",
      sent_title: "{treasurer} bekommt einen Hinweis",
      sent_title_generic: "Die Kasse bekommt einen Hinweis",
      sent_line: "{amount} per {method}. Dein Stand ändert sich, sobald {treasurer} es abgehakt hat.",
      sent_line_generic: "{amount} per {method}. Dein Stand ändert sich, sobald es abgehakt ist.",
      other: "anders",
      sending: "Wird gesendet…",
      rate_limited: "Du hast es heute schon gemeldet. {treasurer} sieht es.",
      send_failed: "Senden hat nicht geklappt. Versuch es gleich noch einmal.",
      more_fines: "Noch {n} Strafen", more_items: "Noch {n} Posten", more_one: "Noch 1 Posten",
      fewer: "Weniger anzeigen",
      in_pot: "In der Kasse",
      spent: "Ausgegeben",
      where_money: "Wofür wurde das Geld ausgegeben?",
      nothing_spent: "Diese Saison noch nichts ausgegeben.",
      today: "heute", yesterday: "gestern",
      fines_season: "{n} Strafen diese Saison",
      who: "Wer bist du?",
      who_sub: "Tipp auf deinen Namen, dann siehst du, was du noch zahlen musst. Dein Handy merkt es sich.",
      no_players: "Die Kasse hat noch keine Spieler hinzugefügt.",
      pot_only: "Nur die Kasse ansehen",
      not_listed: "Nicht auf der Liste? Schreib deinen Namen",
      write_title: "Wie heißt du?",
      write_sub: "{treasurer} sieht es und nimmt dich auf.",
      your_name: "Dein Name",
      ask_join: "Beitritt anfragen",
      cancel: "Abbrechen",
      waiting_title: "Warten auf {treasurer}",
      waiting_sub: "Du hast gefragt, ob du als {name} zu {team} kommen kannst. Sobald {treasurer} dich aufnimmt, siehst du hier deinen Stand.",
      declined_title: "{treasurer} hat dich nicht aufgenommen",
      declined_sub: "Wähl deinen Namen, falls er jetzt auf der Liste steht, oder frag {treasurer} im Gruppenchat.",
      back_list: "Zurück zur Liste",
      other_name: "Anderen Namen wählen",
      name_invalid: "Schreib deinen Namen, höchstens 40 Zeichen.",
      too_many: "{treasurer} hat viele offene Anfragen. Versuch es später noch mal.",
      ask_failed: "Senden hat nicht geklappt. Versuch es gleich noch mal.",
      signed_up_as: "Angemeldet als {name}",
      pick_name: "Namen wählen",
      not_you: "Nicht {name}? Anderen Namen wählen",
      dead_title: "Dieser Link funktioniert nicht mehr",
      dead_sub: "Die Kasse hat einen neuen Link erstellt. Frag in der Gruppe nach dem neuen Link.",
      offline: "Du bist offline. Das war dein Stand um {time}:",
      offline_day: "Du bist offline. Das war dein Stand am {time}:",
      no_net_title: "Kein Internet",
      no_net_sub: "Versuch es noch einmal, sobald du wieder online bist.",
      error_title: "Pott ist gerade nicht erreichbar",
      error_sub: "Versuch es gleich noch einmal.",
      retry: "Erneut versuchen",
      no_link_title: "Öffne den Link aus der Gruppe",
      no_link_sub: "Die Kasse teilt einen Link zu eurer Mannschaftskasse. Öffne ihn, dann siehst du hier deinen Stand.",
      made_with: "Pott führt die Mannschaftskasse. Bezahlt wird außerhalb von Pott."
    },
    da: {
      locale: "da-DK",
      title: "Pott — holdkassen",
      kitty: "holdkasse",
      hi_owe: "Hej {name}, du skylder stadig",
      hi_credit: "Hej {name}, du har penge til gode",
      hi_zero: "Hej {name}, din saldo er",
      all_paid: "Alt er betalt. Flot.",
      how_to_pay: "Betal {treasurer}, kassereren, som I plejer: kontant, MobilePay eller via banken. Giv så lige besked.",
      how_to_pay_generic: "Betal kassereren, som I plejer: kontant, MobilePay eller via banken. Giv så lige besked.",
      the_treasurer: "kassereren",
      i_paid: "Jeg har betalt",
      how_paid: "Hvordan har du betalt?",
      what_paid: "Hvor meget har du betalt?",
      amt_all: "Alt {amount}",
      amt_half: "Halvdelen {amount}",
      amt_other: "Andet beløb",
      amount: "Beløb",
      amt_over: "Du skylder {amount} – meld højst det beløb.",
      amt_part: "Kun betalt en del? Meld det, du har betalt. Resten bliver stående.",
      tell_amt: "Giv {treasurer} besked: {amount}",
      tell_amt_generic: "Giv kassereren besked: {amount}",
      amt_changed: "Det gik ikke igennem: Din saldo har lige ændret sig. Tjek beløbet, og prøv igen.",
      cash: "Kontant",
      tikkie: "MobilePay",
      bank: "Bank",
      selected: "valgt",
      tell: "Giv {treasurer} besked",
      tell_generic: "Giv kassereren besked",
      only_note: "Det er kun en besked. Betalingen sker uden for Pott.",
      sent_title: "{treasurer} får besked",
      sent_title_generic: "Kassereren får besked",
      sent_line: "{amount} ({method}). Din saldo ændres, så snart {treasurer} har sat flueben ved det.",
      sent_line_generic: "{amount} ({method}). Din saldo ændres, så snart kassereren har sat flueben ved det.",
      other: "Andet",
      sending: "Sender…",
      rate_limited: "Du har allerede meldt det i dag. {treasurer} kan se det.",
      send_failed: "Det kunne ikke sendes. Prøv igen om lidt.",
      more_fines: "{n} bøder mere",
      more_items: "{n} poster mere",
      more_one: "1 post mere",
      fewer: "Vis færre",
      in_pot: "I holdkassen",
      spent: "Brugt",
      where_money: "Hvor blev pengene af?",
      nothing_spent: "Intet brugt endnu denne sæson.",
      today: "i dag",
      yesterday: "i går",
      fines_season: { one: "{n} bøde denne sæson", other: "{n} bøder denne sæson" },
      who: "Hvem er du?",
      who_sub: "Tryk på dit navn for at se, hvad du skylder. Din telefon husker det.",
      no_players: "Kassereren har ikke tilføjet nogen spillere endnu.",
      pot_only: "Se kun holdkassen",
      not_listed: "Ikke på listen? Skriv dit navn",
      write_title: "Hvad hedder du?",
      write_sub: "{treasurer} ser det og lukker dig ind.",
      your_name: "Dit navn",
      ask_join: "Bed om at komme med",
      cancel: "Annuller",
      waiting_title: "Venter på {treasurer}",
      waiting_sub: "Du bad om at komme med i {team} som {name}. Når {treasurer} lukker dig ind, ser du din saldo her.",
      declined_title: "{treasurer} lukkede dig ikke ind",
      declined_sub: "Vælg dit navn, hvis det er på listen nu, eller spørg {treasurer} i gruppechatten.",
      back_list: "Tilbage til listen",
      other_name: "Vælg et andet navn",
      name_invalid: "Skriv dit navn, højst 40 tegn.",
      too_many: "{treasurer} har mange anmodninger at se igennem. Prøv igen senere.",
      ask_failed: "Det kunne ikke sendes. Prøv igen om lidt.",
      signed_up_as: "Tilmeldt som {name}",
      pick_name: "Vælg dit navn",
      not_you: "Ikke {name}? Vælg et andet navn",
      dead_title: "Linket virker ikke længere",
      dead_sub: "Kassereren har lavet et nyt link. Spørg efter det i gruppechatten.",
      offline: "Du er offline. Sådan så din saldo ud kl. {time}:",
      offline_day: "Du er offline. Senest kendte saldo ({time}):",
      no_net_title: "Intet internet",
      no_net_sub: "Prøv igen, når du er online.",
      error_title: "Pott kan ikke nås lige nu",
      error_sub: "Prøv igen om lidt.",
      retry: "Prøv igen",
      no_link_title: "Åbn linket fra gruppechatten",
      no_link_sub: "Din kasserer deler et link til jeres holdkasse. Åbn det for at se din saldo her.",
      made_with: "Pott holder styr på holdkassen. Betalingen sker uden for Pott."
    },
    nb: {
      locale: "nb-NO",
      title: "Pott — lagkassa",
      kitty: "lagkasse",
      hi_owe: "Hei {name}, du skylder fortsatt",
      hi_credit: "Hei {name}, du har penger til gode",
      hi_zero: "Hei {name}, saldoen din er",
      all_paid: "Alt er betalt. Bra jobba.",
      how_to_pay: "Betal til {treasurer}, kassereren, som vanlig: kontant, Vipps eller bank. Si fra etterpå.",
      how_to_pay_generic: "Betal til kassereren som vanlig: kontant, Vipps eller bank. Si fra etterpå.",
      the_treasurer: "kassereren",
      i_paid: "Jeg har betalt",
      how_paid: "Hvordan betalte du?",
      what_paid: "Hvor mye har du betalt?",
      amt_all: "Alt {amount}",
      amt_half: "Halvparten {amount}",
      amt_other: "Annet beløp",
      amount: "Beløp",
      amt_over: "Du skylder {amount}. Meld maks det beløpet.",
      amt_part: "Betalt bare en del? Meld det du har betalt; resten står åpen.",
      tell_amt: "Gi {treasurer} beskjed: {amount}",
      tell_amt_generic: "Gi kassereren beskjed: {amount}",
      amt_changed: "Det gikk ikke gjennom: saldoen din har akkurat endret seg. Sjekk beløpet og prøv igjen.",
      cash: "Kontant",
      tikkie: "Vipps",
      bank: "Bank",
      selected: "valgt",
      tell: "Gi {treasurer} beskjed",
      tell_generic: "Gi kassereren beskjed",
      only_note: "Dette er bare en beskjed. Betalingen skjer utenfor Pott.",
      sent_title: "{treasurer} får beskjed",
      sent_title_generic: "Kassereren får beskjed",
      sent_line: "{amount} ({method}). Saldoen din endres så snart {treasurer} krysser det av.",
      sent_line_generic: "{amount} ({method}). Saldoen din endres så snart kassereren krysser det av.",
      other: "Annet",
      sending: "Sender…",
      rate_limited: "Du har allerede meldt fra i dag. {treasurer} får se det.",
      send_failed: "Kunne ikke sende. Prøv igjen om litt.",
      more_fines: "{n} bøter til",
      more_items: "{n} poster til",
      more_one: "1 post til",
      fewer: "Vis færre",
      in_pot: "I lagkassa",
      spent: "Brukt",
      where_money: "Hvor ble pengene av?",
      nothing_spent: "Ingenting brukt ennå denne sesongen.",
      today: "i dag",
      yesterday: "i går",
      fines_season: { one: "{n} bot denne sesongen", other: "{n} bøter denne sesongen" },
      who: "Hvem er du?",
      who_sub: "Trykk på navnet ditt for å se hva du skylder. Telefonen husker det.",
      no_players: "Kassereren har ikke lagt til noen spillere ennå.",
      pot_only: "Bare se lagkassa",
      not_listed: "Ikke på listen? Skriv navnet ditt",
      write_title: "Hva heter du?",
      write_sub: "{treasurer} ser det og slipper deg inn.",
      your_name: "Navnet ditt",
      ask_join: "Be om å bli med",
      cancel: "Avbryt",
      waiting_title: "Venter på {treasurer}",
      waiting_sub: "Du ba om å bli med i {team} som {name}. Så snart {treasurer} slipper deg inn, ser du saldoen din her.",
      declined_title: "{treasurer} slapp deg ikke inn",
      declined_sub: "Velg navnet ditt hvis det står på listen nå, eller spør {treasurer} i gruppechatten.",
      back_list: "Tilbake til listen",
      other_name: "Velg et annet navn",
      name_invalid: "Skriv navnet ditt, maks 40 tegn.",
      too_many: "{treasurer} har mange forespørsler å gå gjennom. Prøv igjen senere.",
      ask_failed: "Det ble ikke sendt. Prøv igjen om litt.",
      signed_up_as: "Meldt på som {name}",
      pick_name: "Velg navnet ditt",
      not_you: "Ikke {name}? Velg et annet navn",
      dead_title: "Denne lenken virker ikke lenger",
      dead_sub: "Kassereren har laget en ny lenke. Spør etter den i gruppechatten.",
      offline: "Du er frakoblet. Dette var saldoen din kl. {time}:",
      offline_day: "Du er frakoblet. Sist kjente saldo ({time}):",
      no_net_title: "Ingen internettforbindelse",
      no_net_sub: "Prøv igjen når du er på nett.",
      error_title: "Får ikke kontakt med Pott akkurat nå",
      error_sub: "Prøv igjen om litt.",
      retry: "Prøv igjen",
      no_link_title: "Åpne lenken fra gruppechatten",
      no_link_sub: "Kassereren deler en lenke til lagkassa. Åpne den for å se saldoen din her.",
      made_with: "Pott holder orden på lagkassa. Betalingen skjer utenfor Pott."
    },
    sv: {
      locale: "sv-SE",
      title: "Pott — lagkassan",
      kitty: "lagkassa",
      hi_owe: "Hej {name}, du är skyldig",
      hi_credit: "Hej {name}, du har pengar tillgodo",
      hi_zero: "Hej {name}, ditt saldo är",
      all_paid: "Allt är betalt. Snyggt.",
      how_to_pay: "Betala till {treasurer}, kassören, som vanligt: kontant, Swish eller bank. Säg sedan till.",
      how_to_pay_generic: "Betala till kassören som vanligt: kontant, Swish eller bank. Säg sedan till.",
      the_treasurer: "kassören",
      i_paid: "Jag har betalat",
      how_paid: "Hur betalade du?",
      what_paid: "Hur mycket har du betalat?",
      amt_all: "Allt {amount}",
      amt_half: "Hälften {amount}",
      amt_other: "Annat belopp",
      amount: "Belopp",
      amt_over: "Du är skyldig {amount}. Ange högst det beloppet.",
      amt_part: "Betalat en del? Ange hur mycket du har betalat, så står resten kvar.",
      tell_amt: "Meddela {treasurer}: {amount}",
      tell_amt_generic: "Meddela kassören: {amount}",
      amt_changed: "Det gick inte igenom: ditt saldo har just ändrats. Kontrollera beloppet och försök igen.",
      cash: "Kontant",
      tikkie: "Swish",
      bank: "Bank",
      selected: "vald",
      tell: "Meddela {treasurer}",
      tell_generic: "Meddela kassören",
      only_note: "Det här är bara en notis. Betalningen sker utanför Pott.",
      sent_title: "{treasurer} får en notis",
      sent_title_generic: "Kassören får en notis",
      sent_line: "{amount} ({method}). Ditt saldo ändras så fort {treasurer} har bockat av det.",
      sent_line_generic: "{amount} ({method}). Ditt saldo ändras så fort kassören har bockat av det.",
      other: "Annat",
      sending: "Skickar…",
      rate_limited: "Du har redan meddelat det i dag. {treasurer} ser det.",
      send_failed: "Det gick inte att skicka. Försök igen om en stund.",
      more_fines: "{n} böter till",
      more_items: "{n} poster till",
      more_one: "1 post till",
      fewer: "Visa färre",
      in_pot: "I lagkassan",
      spent: "Utgifter",
      where_money: "Vart tog pengarna vägen?",
      nothing_spent: "Inga utgifter den här säsongen än.",
      today: "i dag",
      yesterday: "i går",
      fines_season: { one: "{n} bot den här säsongen", other: "{n} böter den här säsongen" },
      who: "Vem är du?",
      who_sub: "Tryck på ditt namn för att se vad du är skyldig. Telefonen kommer ihåg det.",
      no_players: "Kassören har inte lagt till några spelare än.",
      pot_only: "Visa bara lagkassan",
      not_listed: "Inte med på listan? Skriv ditt namn",
      write_title: "Vad heter du?",
      write_sub: "{treasurer} ser det och släpper in dig.",
      your_name: "Ditt namn",
      ask_join: "Be om att gå med",
      cancel: "Avbryt",
      waiting_title: "Väntar på {treasurer}",
      waiting_sub: "Du bad om att gå med i {team} som {name}. När {treasurer} släpper in dig ser du ditt saldo här.",
      declined_title: "{treasurer} släppte inte in dig",
      declined_sub: "Välj ditt namn om det finns på listan nu, eller fråga {treasurer} i gruppchatten.",
      back_list: "Tillbaka till listan",
      other_name: "Välj ett annat namn",
      name_invalid: "Skriv ditt namn, högst 40 tecken.",
      too_many: "{treasurer} har många förfrågningar att gå igenom. Försök igen senare.",
      ask_failed: "Det gick inte att skicka. Försök igen om en stund.",
      signed_up_as: "Anmäld som {name}",
      pick_name: "Välj ditt namn",
      not_you: "Inte {name}? Välj ett annat namn",
      dead_title: "Länken fungerar inte längre",
      dead_sub: "Kassören har skapat en ny länk. Fråga efter den i gruppchatten.",
      offline: "Du är offline. Så här såg ditt saldo ut kl. {time}:",
      offline_day: "Du är offline. Senast hämtade saldo ({time}):",
      no_net_title: "Inget internet",
      no_net_sub: "Försök igen när du är online.",
      error_title: "Pott går inte att nå just nu",
      error_sub: "Försök igen om en stund.",
      retry: "Försök igen",
      no_link_title: "Öppna länken från gruppchatten",
      no_link_sub: "Kassören delar en länk till er lagkassa. Öppna den för att se ditt saldo här.",
      made_with: "Pott håller koll på lagkassan. Betalningen sker utanför Pott."
    },
    fi: {
      locale: "fi-FI",
      title: "Pott — joukkueen kassa",
      kitty: "joukkueen kassa",
      hi_owe: "Moi {name}, sinulla on vielä maksettavaa",
      hi_credit: "Moi {name}, sinulla on hyvitystä",
      hi_zero: "Moi {name}, saldosi on",
      all_paid: "Kaikki maksettu. Hienoa.",
      how_to_pay: "Maksa rahastonhoitajalle ({treasurer}) kuten aina: käteisellä, MobilePaylla tai tilille. Kerro sitten hänelle.",
      how_to_pay_generic: "Maksa rahastonhoitajalle kuten aina: käteisellä, MobilePaylla tai tilille. Kerro sitten hänelle.",
      the_treasurer: "rahastonhoitaja",
      i_paid: "Olen maksanut",
      how_paid: "Miten maksoit?",
      what_paid: "Paljonko maksoit?",
      amt_all: "Kaikki {amount}",
      amt_half: "Puolet {amount}",
      amt_other: "Muu summa",
      amount: "Summa",
      amt_over: "Olet velkaa {amount}. Ilmoita enintään tämä summa.",
      amt_part: "Maksoitko vain osan? Ilmoita maksamasi summa, niin loppuosa jää avoimeksi.",
      tell_amt: "Ilmoita maksu: {amount}",
      tell_amt_generic: "Ilmoita maksu: {amount}",
      amt_changed: "Ilmoitus ei mennyt läpi, koska saldosi muuttui juuri. Tarkista summa ja yritä uudelleen.",
      cash: "Käteinen",
      tikkie: "MobilePay",
      bank: "Pankki",
      selected: "valittu",
      tell: "Ilmoita maksusta",
      tell_generic: "Ilmoita rahastonhoitajalle",
      only_note: "Tämä on vain ilmoitus. Maksaminen tapahtuu Pottin ulkopuolella.",
      sent_title: "{treasurer} saa ilmoituksen",
      sent_title_generic: "Rahastonhoitaja saa ilmoituksen",
      sent_line: "{amount} ({method}). Saldosi päivittyy heti, kun {treasurer} kuittaa sen.",
      sent_line_generic: "{amount} ({method}). Saldosi päivittyy heti, kun rahastonhoitaja kuittaa sen.",
      other: "Muu",
      sending: "Lähetetään…",
      rate_limited: "Ilmoitit tästä jo tänään. {treasurer} näkee sen.",
      send_failed: "Lähetys ei onnistunut. Yritä hetken päästä uudelleen.",
      more_fines: "Vielä {n} sakkoa",
      more_items: "Vielä {n} kirjausta",
      more_one: "Vielä 1 kirjaus",
      fewer: "Näytä vähemmän",
      in_pot: "Joukkueen kassassa",
      spent: "Käytetty",
      where_money: "Mihin rahat menivät?",
      nothing_spent: "Tällä kaudella ei ole vielä käytetty mitään.",
      today: "tänään",
      yesterday: "eilen",
      fines_season: { one: "{n} sakko tällä kaudella", other: "{n} sakkoa tällä kaudella" },
      who: "Kuka sinä olet?",
      who_sub: "Napauta nimeäsi, niin näet, mitä olet vielä velkaa. Puhelimesi muistaa sen.",
      no_players: "Rahastonhoitaja ei ole vielä lisännyt pelaajia.",
      pot_only: "Näytä vain joukkueen kassa",
      not_listed: "Etkö ole listalla? Kirjoita nimesi",
      write_title: "Mikä on nimesi?",
      write_sub: "{treasurer} näkee sen ja päästää sinut mukaan.",
      your_name: "Nimesi",
      ask_join: "Pyydä liittymistä",
      cancel: "Peruuta",
      waiting_title: "Odotetaan hyväksyntää",
      waiting_sub: "Pyysit liittyä joukkueeseen {team} nimellä {name}. Kun {treasurer} päästää sinut mukaan, näet saldosi täällä.",
      declined_title: "{treasurer} ei päästänyt sinua mukaan",
      declined_sub: "Valitse nimesi, jos se on nyt listalla, tai kysy ryhmächatissa, voiko {treasurer} lisätä sinut.",
      back_list: "Takaisin listaan",
      other_name: "Valitse toinen nimi",
      name_invalid: "Kirjoita nimesi, enintään 40 merkkiä.",
      too_many: "{treasurer} on saanut paljon pyyntöjä. Yritä myöhemmin uudelleen.",
      ask_failed: "Lähetys ei onnistunut. Yritä hetken päästä uudelleen.",
      signed_up_as: "Ilmoittauduit nimellä {name}",
      pick_name: "Valitse nimesi",
      not_you: "Etkö ole {name}? Valitse toinen nimi",
      dead_title: "Tämä linkki ei enää toimi",
      dead_sub: "Rahastonhoitaja on tehnyt uuden linkin. Pyydä sitä ryhmächatissa.",
      offline: "Olet offline-tilassa. Saldosi klo {time}:",
      offline_day: "Olet offline-tilassa. Viimeksi haettu saldo ({time}):",
      no_net_title: "Ei internetyhteyttä",
      no_net_sub: "Yritä uudelleen, kun olet taas verkossa.",
      error_title: "Pottiin ei juuri nyt saada yhteyttä",
      error_sub: "Yritä hetken päästä uudelleen.",
      retry: "Yritä uudelleen",
      no_link_title: "Avaa linkki ryhmächatista",
      no_link_sub: "Rahastonhoitaja jakaa linkin joukkueen kassaan. Avaa se, niin näet saldosi täällä.",
      made_with: "Pott pitää kirjaa joukkueen kassasta. Maksaminen tapahtuu Pottin ulkopuolella."
    },
    fr: {
      locale: "fr-FR",
      title: "Pott — la caisse d'équipe",
      kitty: "caisse d'équipe",
      hi_owe: "Salut {name}, il te reste à payer",
      hi_credit: "Salut {name}, tu as un crédit de",
      hi_zero: "Salut {name}, ton solde est de",
      all_paid: "Tout est payé. Bien joué.",
      how_to_pay: "Paie {treasurer}, qui tient la caisse, comme d'habitude\u00a0: en espèces, par paiement mobile ou par la banque. Ensuite, fais-le savoir.",
      how_to_pay_generic: "Paie la personne qui tient la caisse comme d'habitude\u00a0: en espèces, par paiement mobile ou par la banque. Ensuite, fais-le savoir.",
      the_treasurer: "la personne qui tient la caisse",
      i_paid: "J'ai payé",
      how_paid: "Comment as-tu payé\u00a0?",
      what_paid: "Combien as-tu payé\u00a0?",
      amt_all: "Tout {amount}",
      amt_half: "Moitié {amount}",
      amt_other: "Autre montant",
      amount: "Montant",
      amt_over: "Tu dois {amount}. Signale ce montant ou moins.",
      amt_part: "Payé en partie\u00a0? Signale ce que tu as payé\u00a0; le reste sera encore à payer.",
      tell_amt: "Prévenir {treasurer}\u00a0: {amount}",
      tell_amt_generic: "Prévenir la personne qui tient la caisse\u00a0: {amount}",
      amt_changed: "Ça n'est pas passé\u00a0: ton solde vient de changer. Vérifie le montant et réessaie.",
      cash: "Espèces",
      tikkie: "Paiement mobile",
      bank: "Banque",
      selected: "sélectionné",
      tell: "Prévenir {treasurer}",
      tell_generic: "Prévenir la personne qui tient la caisse",
      only_note: "C'est juste pour prévenir. Le paiement se fait en dehors de Pott.",
      sent_title: "{treasurer} reçoit un petit message",
      sent_title_generic: "La personne qui tient la caisse reçoit un petit message",
      sent_line: "{amount} ({method}). Ton solde change une fois le paiement coché par {treasurer}.",
      sent_line_generic: "{amount} ({method}). Ton solde change une fois le paiement coché par la personne qui tient la caisse.",
      other: "Autre",
      sending: "Envoi…",
      rate_limited: "Déjà signalé aujourd'hui\u00a0: {treasurer} le verra.",
      send_failed: "L'envoi a échoué. Réessaie dans un instant.",
      more_fines: "{n} amendes de plus",
      more_items: "{n} lignes de plus",
      more_one: "1 ligne de plus",
      fewer: "Voir moins",
      in_pot: "Dans la caisse",
      spent: "Dépensé",
      where_money: "Où est passé l'argent\u00a0?",
      nothing_spent: "Rien de dépensé cette saison pour l'instant.",
      today: "aujourd'hui",
      yesterday: "hier",
      fines_season: { one: "{n} amende cette saison", other: "{n} amendes cette saison" },
      who: "Qui es-tu\u00a0?",
      who_sub: "Touche ton nom pour voir ce que tu dois encore. Ton téléphone s'en souvient.",
      no_players: "Aucun joueur n'a encore été ajouté.",
      pot_only: "Voir seulement la caisse d'équipe",
      not_listed: "Pas sur la liste\u00a0? Écris ton nom",
      write_title: "Comment tu t'appelles\u00a0?",
      write_sub: "{treasurer} le voit et t'ajoute à l'équipe.",
      your_name: "Ton nom",
      ask_join: "Demander à rejoindre",
      cancel: "Annuler",
      waiting_title: "En attente de {treasurer}",
      waiting_sub: "Tu as demandé à rejoindre {team} sous le nom {name}. Dès que {treasurer} t'ajoutera, tu verras ton solde ici.",
      declined_title: "Demande refusée par {treasurer}",
      declined_sub: "Choisis ton nom s'il est maintenant sur la liste, ou demande à {treasurer} dans le groupe.",
      back_list: "Retour à la liste",
      other_name: "Choisir un autre nom",
      name_invalid: "Écris ton nom, 40 caractères maximum.",
      too_many: "{treasurer} a beaucoup de demandes en attente. Réessaie plus tard.",
      ask_failed: "L'envoi a échoué. Réessaie dans un instant.",
      signed_up_as: "Nom à l'inscription\u00a0: {name}",
      pick_name: "Choisis ton nom",
      not_you: "Tu n'es pas {name}\u00a0? Choisis un autre nom",
      dead_title: "Ce lien ne fonctionne plus",
      dead_sub: "Un nouveau lien a été créé. Demande-le dans le groupe.",
      offline: "Tu es hors ligne. Voici ton solde à {time}\u00a0:",
      offline_day: "Tu es hors ligne. Dernier solde connu ({time})\u00a0:",
      no_net_title: "Pas d'internet",
      no_net_sub: "Réessaie quand tu seras de nouveau en ligne.",
      error_title: "Pott est injoignable pour le moment",
      error_sub: "Réessaie dans un instant.",
      retry: "Réessayer",
      no_link_title: "Ouvre le lien partagé dans le groupe",
      no_link_sub: "La personne qui tient la caisse partage un lien vers la caisse d'équipe. Ouvre-le pour voir ton solde ici.",
      made_with: "Pott tient les comptes de la caisse d'équipe. Le paiement se fait en dehors de Pott."
    },
    es: {
      locale: "es-ES",
      title: "Pott — el bote del equipo",
      kitty: "bote del equipo",
      hi_owe: "Hola, {name}, aún te queda por pagar",
      hi_credit: "Hola, {name}, tienes un saldo a favor de",
      hi_zero: "Hola, {name}, tu saldo es",
      all_paid: "Todo pagado. ¡Bien!",
      how_to_pay: "Paga a {treasurer}, que lleva el bote, como siempre: en efectivo, por Bizum o por el banco. Luego avísale.",
      how_to_pay_generic: "Paga a quien lleva el bote como siempre: en efectivo, por Bizum o por el banco. Luego avísale.",
      the_treasurer: "quien lleva el bote",
      i_paid: "Ya he pagado",
      how_paid: "¿Cómo has pagado?",
      what_paid: "¿Cuánto has pagado?",
      amt_all: "Todo {amount}",
      amt_half: "Mitad {amount}",
      amt_other: "Otro importe",
      amount: "Importe",
      amt_over: "Debes {amount}. Indica esa cantidad o menos.",
      amt_part: "¿Has pagado solo una parte? Avisa de lo que has pagado; el resto queda pendiente.",
      tell_amt: "Avisar a {treasurer}: {amount}",
      tell_amt_generic: "Avisar del pago: {amount}",
      amt_changed: "No se ha podido enviar: tu saldo acaba de cambiar. Revisa el importe e inténtalo de nuevo.",
      cash: "Efectivo",
      tikkie: "Bizum",
      bank: "Banco",
      selected: "seleccionado",
      tell: "Avisar a {treasurer}",
      tell_generic: "Avisar del pago",
      only_note: "Esto es solo un aviso. El pago se hace fuera de Pott.",
      sent_title: "{treasurer} recibirá un aviso",
      sent_title_generic: "Quien lleva el bote recibirá un aviso",
      sent_line: "{amount} ({method}). Tu saldo cambia en cuanto {treasurer} lo marque.",
      sent_line_generic: "{amount} ({method}). Tu saldo cambia en cuanto quien lleva el bote lo marque.",
      other: "Otro",
      sending: "Enviando…",
      rate_limited: "Ya has avisado hoy. {treasurer} lo verá.",
      send_failed: "No se ha podido enviar. Inténtalo de nuevo en un momento.",
      more_fines: "{n} multas más",
      more_items: "{n} conceptos más",
      more_one: "1 concepto más",
      fewer: "Ver menos",
      in_pot: "En el bote del equipo",
      spent: "Gastado",
      where_money: "¿En qué se ha gastado el dinero?",
      nothing_spent: "Esta temporada aún no se ha gastado nada.",
      today: "hoy",
      yesterday: "ayer",
      fines_season: { one: "{n} multa esta temporada", other: "{n} multas esta temporada" },
      who: "¿Quién eres?",
      who_sub: "Toca tu nombre para ver lo que aún debes. Tu móvil lo recordará.",
      no_players: "Todavía no se ha añadido a nadie.",
      pot_only: "Ver solo el bote del equipo",
      not_listed: "¿No estás en la lista? Escribe tu nombre",
      write_title: "¿Cómo te llamas?",
      write_sub: "{treasurer} lo verá y te dejará entrar.",
      your_name: "Tu nombre",
      ask_join: "Pedir unirse",
      cancel: "Cancelar",
      waiting_title: "Esperando a {treasurer}",
      waiting_sub: "Has pedido unirte a {team} como {name}. Cuando {treasurer} te deje entrar, verás tu saldo aquí.",
      declined_title: "{treasurer} no te ha dejado entrar",
      declined_sub: "Elige tu nombre si ya está en la lista, o pregunta a {treasurer} en el grupo.",
      back_list: "Volver a la lista",
      other_name: "Elegir otro nombre",
      name_invalid: "Escribe tu nombre, hasta 40 caracteres.",
      too_many: "{treasurer} tiene muchas solicitudes pendientes. Inténtalo más tarde.",
      ask_failed: "No se ha podido enviar. Inténtalo de nuevo en un momento.",
      signed_up_as: "Te apuntaste como {name}",
      pick_name: "Elige tu nombre",
      not_you: "¿No eres {name}? Elige otro nombre",
      dead_title: "Este enlace ya no funciona",
      dead_sub: "Se ha creado un enlace nuevo. Pídelo en el grupo.",
      offline: "No tienes conexión. Este era tu saldo a las {time}:",
      offline_day: "No tienes conexión. Último saldo conocido ({time}):",
      no_net_title: "Sin conexión a internet",
      no_net_sub: "Inténtalo de nuevo cuando tengas conexión.",
      error_title: "Ahora mismo no se puede conectar con Pott",
      error_sub: "Inténtalo de nuevo en un momento.",
      retry: "Reintentar",
      no_link_title: "Abre el enlace del grupo",
      no_link_sub: "Quien lleva el bote comparte un enlace al bote del equipo. Ábrelo para ver aquí tu saldo.",
      made_with: "Pott lleva las cuentas del bote del equipo. El pago se hace fuera de Pott."
    },
    it: {
      locale: "it-IT",
      title: "Pott — la cassa della squadra",
      kitty: "cassa squadra",
      hi_owe: "Ciao {name}, devi ancora",
      hi_credit: "Ciao {name}, hai un credito di",
      hi_zero: "Ciao {name}, il tuo saldo è",
      all_paid: "Tutto pagato. Ottimo.",
      how_to_pay: "Paga come sempre a {treasurer}, che tiene la cassa: in contanti, con Satispay o con bonifico. Poi fallo sapere.",
      how_to_pay_generic: "Paga come sempre a chi tiene la cassa: in contanti, con Satispay o con bonifico. Poi fallo sapere.",
      the_treasurer: "chi tiene la cassa",
      i_paid: "Ho pagato",
      how_paid: "Come hai pagato?",
      what_paid: "Quanto hai pagato?",
      amt_all: "Tutto {amount}",
      amt_half: "Metà {amount}",
      amt_other: "Altro importo",
      amount: "Importo",
      amt_over: "Devi {amount}: segnala al massimo questo importo.",
      amt_part: "Hai pagato solo una parte? Segnala quanto hai pagato; il resto rimane da pagare.",
      tell_amt: "Avvisa {treasurer}: {amount}",
      tell_amt_generic: "Avvisa chi tiene la cassa: {amount}",
      amt_changed: "Invio non riuscito: il tuo saldo è appena cambiato. Controlla l'importo e riprova.",
      cash: "Contanti",
      tikkie: "Satispay",
      bank: "Bonifico",
      selected: "selezionato",
      tell: "Avvisa {treasurer}",
      tell_generic: "Avvisa chi tiene la cassa",
      only_note: "Questo è solo un avviso. Il pagamento avviene fuori da Pott.",
      sent_title: "{treasurer} riceverà un avviso",
      sent_title_generic: "Chi tiene la cassa riceverà un avviso",
      sent_line: "{amount} ({method}). Il tuo saldo cambia appena {treasurer} lo spunta.",
      sent_line_generic: "{amount} ({method}). Il tuo saldo cambia appena chi tiene la cassa lo spunta.",
      other: "Altro",
      sending: "Invio in corso…",
      rate_limited: "Già segnalato oggi: {treasurer} lo vedrà.",
      send_failed: "Invio non riuscito. Riprova tra poco.",
      more_fines: "Altre {n} multe",
      more_items: "Altre {n} voci",
      more_one: "Ancora 1 voce",
      fewer: "Mostra meno",
      in_pot: "In cassa",
      spent: "Spese",
      where_money: "Dove sono finiti i soldi?",
      nothing_spent: "Ancora nessuna spesa in questa stagione.",
      today: "oggi",
      yesterday: "ieri",
      fines_season: { one: "{n} multa in questa stagione", other: "{n} multe in questa stagione" },
      who: "Chi sei?",
      who_sub: "Tocca il tuo nome per vedere quanto devi ancora. Il telefono se lo ricorda.",
      no_players: "Non è ancora stato aggiunto nessun giocatore.",
      pot_only: "Guarda solo la cassa della squadra",
      not_listed: "Non sei nella lista? Scrivi il tuo nome",
      write_title: "Come ti chiami?",
      write_sub: "{treasurer} lo vede e ti fa entrare.",
      your_name: "Il tuo nome",
      ask_join: "Chiedi di unirti",
      cancel: "Annulla",
      waiting_title: "In attesa di {treasurer}",
      waiting_sub: "Hai chiesto di unirti a {team} come {name}. Quando {treasurer} ti farà entrare, qui vedrai il tuo saldo.",
      declined_title: "{treasurer} non ti ha fatto entrare",
      declined_sub: "Scegli il tuo nome se ora è nella lista, oppure chiedi a {treasurer} nella chat di gruppo.",
      back_list: "Torna alla lista",
      other_name: "Scegli un altro nome",
      name_invalid: "Scrivi il tuo nome, massimo 40 caratteri.",
      too_many: "{treasurer} ha molte richieste da controllare. Riprova più tardi.",
      ask_failed: "Invio non riuscito. Riprova tra poco.",
      signed_up_as: "Nome usato all'iscrizione: {name}",
      pick_name: "Scegli il tuo nome",
      not_you: "Non sei {name}? Scegli un altro nome",
      dead_title: "Questo link non funziona più",
      dead_sub: "È stato creato un nuovo link. Chiedilo nella chat di gruppo.",
      offline: "Sei offline. Questo era il tuo saldo alle {time}:",
      offline_day: "Sei offline. Ultimo saldo noto ({time}):",
      no_net_title: "Nessuna connessione a internet",
      no_net_sub: "Riprova quando torni online.",
      error_title: "Pott non è raggiungibile al momento",
      error_sub: "Riprova tra poco.",
      retry: "Riprova",
      no_link_title: "Apri il link dalla chat di gruppo",
      no_link_sub: "Chi tiene la cassa condivide un link alla cassa della squadra. Aprilo per vedere qui il tuo saldo.",
      made_with: "Pott tiene i conti della cassa della squadra. Il pagamento avviene fuori da Pott."
    },
    pl: {
      locale: "pl-PL",
      title: "Pott — kasa drużyny",
      kitty: "kasa drużyny",
      hi_owe: "Cześć, {name} – zostało do zapłaty",
      hi_credit: "Cześć, {name} – masz nadpłatę",
      hi_zero: "Cześć, {name} – twoje saldo to",
      all_paid: "Wszystko zapłacone. Super.",
      how_to_pay: "Zapłać jak zawsze: gotówką, BLIK-iem albo na konto. Kasę prowadzi: {treasurer}. Potem daj znać.",
      how_to_pay_generic: "Zapłać skarbnikowi jak zawsze: gotówką, BLIK-iem albo na konto. Potem daj znać.",
      the_treasurer: "skarbnik",
      i_paid: "Już zapłacone",
      how_paid: "Jak zapłacono?",
      what_paid: "Ile zapłacono?",
      amt_all: "Całość {amount}",
      amt_half: "Połowa {amount}",
      amt_other: "Inna kwota",
      amount: "Kwota",
      amt_over: "Do zapłaty: {amount}. Zgłoś tyle lub mniej.",
      amt_part: "Zapłacono część? Zgłoś, ile zapłacono; reszta zostaje do zapłaty.",
      tell_amt: "Powiadom: {treasurer} – {amount}",
      tell_amt_generic: "Powiadom skarbnika – {amount}",
      amt_changed: "Nie udało się: saldo właśnie się zmieniło. Sprawdź kwotę i spróbuj ponownie.",
      cash: "Gotówka",
      tikkie: "BLIK",
      bank: "Bank",
      selected: "wybrano",
      tell: "Powiadom: {treasurer}",
      tell_generic: "Powiadom skarbnika",
      only_note: "To tylko powiadomienie. Płatność odbywa się poza Pott.",
      sent_title: "{treasurer} dostanie powiadomienie",
      sent_title_generic: "Skarbnik dostanie powiadomienie",
      sent_line: "{amount} ({method}). Saldo zmieni się, gdy tylko {treasurer} to odhaczy.",
      sent_line_generic: "{amount} ({method}). Saldo zmieni się, gdy tylko skarbnik to odhaczy.",
      other: "Inny sposób",
      sending: "Wysyłanie…",
      rate_limited: "Dziś już to zgłoszono. {treasurer} to zobaczy.",
      send_failed: "Nie udało się wysłać. Spróbuj za chwilę.",
      more_fines: "Więcej kar: {n}",
      more_items: "Więcej pozycji: {n}",
      more_one: "Jeszcze 1 pozycja",
      fewer: "Pokaż mniej",
      in_pot: "W kasie drużyny",
      spent: "Wydano",
      where_money: "Na co poszły pieniądze?",
      nothing_spent: "W tym sezonie nic jeszcze nie wydano.",
      today: "dzisiaj",
      yesterday: "wczoraj",
      fines_season: { one: "{n} kara w tym sezonie", few: "{n} kary w tym sezonie", many: "{n} kar w tym sezonie", other: "{n} kary w tym sezonie" },
      who: "Kim jesteś?",
      who_sub: "Stuknij swoje imię, aby zobaczyć, ile zostało do zapłaty. Telefon je zapamięta.",
      no_players: "Skarbnik nie dodał jeszcze żadnych graczy.",
      pot_only: "Zobacz tylko kasę drużyny",
      not_listed: "Nie ma cię na liście? Wpisz swoje imię",
      write_title: "Jak masz na imię?",
      write_sub: "{treasurer} to zobaczy i cię doda.",
      your_name: "Twoje imię",
      ask_join: "Poproś o dołączenie",
      cancel: "Anuluj",
      waiting_title: "Czekamy, aż {treasurer} cię doda",
      waiting_sub: "Wysłano prośbę o dołączenie do drużyny {team} jako {name}. Gdy {treasurer} cię doda, zobaczysz tu swoje saldo.",
      declined_title: "Prośba o dołączenie odrzucona",
      declined_sub: "Wybierz swoje imię, jeśli jest już na liście, albo zapytaj na czacie grupy, czy {treasurer} może cię dodać.",
      back_list: "Wróć do listy",
      other_name: "Wybierz inne imię",
      name_invalid: "Wpisz swoje imię, maksymalnie 40 znaków.",
      too_many: "{treasurer} ma dużo próśb do przejrzenia. Spróbuj później.",
      ask_failed: "Nie udało się wysłać. Spróbuj za chwilę.",
      signed_up_as: "Imię podane przy zgłoszeniu: {name}",
      pick_name: "Wybierz swoje imię",
      not_you: "Nie jesteś {name}? Wybierz inne imię",
      dead_title: "Ten link już nie działa",
      dead_sub: "Skarbnik utworzył nowy link. Poproś o niego na czacie grupy.",
      offline: "Jesteś offline. Twoje saldo o {time}:",
      offline_day: "Jesteś offline. Ostatnie znane saldo ({time}):",
      no_net_title: "Brak internetu",
      no_net_sub: "Spróbuj ponownie, gdy będziesz online.",
      error_title: "Pott jest chwilowo niedostępny",
      error_sub: "Spróbuj za chwilę.",
      retry: "Spróbuj ponownie",
      no_link_title: "Otwórz link z czatu grupy",
      no_link_sub: "Skarbnik udostępnia link do kasy drużyny. Otwórz go, aby zobaczyć tu swoje saldo.",
      made_with: "Pott pilnuje kasy drużyny. Płatności odbywają się poza Pott."
    }
  };

  function pickLang() {
    var prefs = (navigator.languages && navigator.languages.length) ? navigator.languages : [navigator.language || "en"];
    for (var i = 0; i < prefs.length; i++) {
      var base = String(prefs[i] || "").toLowerCase().split("-")[0];
      if (base === "no" || base === "nn") base = "nb"; // Norwegian phones often say "no"
      if (COPY[base]) return base;
    }
    return "en";
  }

  var lang = pickLang();
  var L = COPY[lang];
  var original = lang === "nl" || lang === "en" || lang === "de";
  document.documentElement.lang = lang;
  document.title = L.title;

  function t(key, vars) {
    var s = L[key] || COPY.en[key] || key;
    if (typeof s === "object") s = s[new Intl.PluralRules(L.locale).select(vars.n)] || s.other;
    // "kassereren", "la personne qui …": capital where it opens a sentence.
    if (!original && vars && vars.treasurer) {
      var opening = vars.treasurer.charAt(0).toUpperCase() + vars.treasurer.slice(1);
      s = s.replace(/(^|[.!?] )\{treasurer\}/g, function (all, before) { return before + opening; });
    }
    if (vars) {
      Object.keys(vars).forEach(function (k) { s = s.split("{" + k + "}").join(vars[k]); });
    }
    return s;
  }

  // --------------------------------------------------------------- helpers
  function el(tag, attrs, children) {
    var n = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        var v = attrs[k];
        if (v === null || v === undefined || v === false) return;
        if (k === "class") n.className = v;
        else if (k === "text") n.textContent = v;
        else if (k.slice(0, 2) === "on") n.addEventListener(k.slice(2), v);
        else n.setAttribute(k, v === true ? "" : v);
      });
    }
    (children || []).forEach(function (c) {
      if (c === null || c === undefined || c === false) return;
      n.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
    });
    return n;
  }

  function money(cents, currency) {
    try {
      return new Intl.NumberFormat(L.locale, { style: "currency", currency: currency || "EUR" })
        .format((cents || 0) / 100);
    } catch (e) {
      return (currency || "EUR") + " " + ((cents || 0) / 100).toFixed(2);
    }
  }

  var TZ = "Europe/Amsterdam";
  function dayKey(d) {
    return new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
  }
  function shortDate(iso) {
    var d = new Date(iso);
    if (isNaN(d)) return "";
    var now = new Date();
    if (dayKey(d) === dayKey(now)) return t("today");
    if (dayKey(d) === dayKey(new Date(now.getTime() - 864e5))) return t("yesterday");
    var opts = { timeZone: TZ, weekday: "short", day: "numeric", month: "short" };
    if (d.getFullYear() !== now.getFullYear()) opts = { timeZone: TZ, day: "numeric", month: "short", year: "numeric" };
    var text = new Intl.DateTimeFormat(L.locale, opts).format(d);
    // Elsewhere the dots carry meaning ("25. nov."), so they stay.
    return original ? text.replace(/\./g, "") : text;
  }
  function clock(iso) {
    var d = new Date(iso);
    var opts = { hour: "2-digit", minute: "2-digit" };
    if (dayKey(d) !== dayKey(new Date())) { opts.weekday = "short"; opts.day = "numeric"; opts.month = "short"; }
    return { sameDay: dayKey(d) === dayKey(new Date()), text: new Intl.DateTimeFormat(L.locale, opts).format(d) };
  }

  function firstName(name) { return String(name || "").trim().split(/\s+/)[0] || ""; }

  function crestText(name) {
    var w = String(name || "").trim().split(/\s+/).filter(Boolean);
    if (!w.length) return "P";
    if (w.length === 1) return w[0].slice(0, 2).toUpperCase();
    return (w[0][0] + w[w.length - 1][0]).toUpperCase();
  }

  function applyTeamColour(hex) {
    if (!/^#[0-9A-Fa-f]{6}$/.test(hex || "")) return;
    var r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16);
    var lum = function (c) { c /= 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
    var L1 = 0.2126 * lum(r) + 0.7152 * lum(g) + 0.0722 * lum(b);
    var root = document.documentElement.style;
    root.setProperty("--team", hex);
    root.setProperty("--team-ink", L1 > 0.36 ? "#000000" : "#FFFFFF");
  }

  function uuid() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    var b = new Uint8Array(16); crypto.getRandomValues(b);
    b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128;
    var h = Array.prototype.map.call(b, function (x) { return (x + 256).toString(16).slice(1); }).join("");
    return h.slice(0, 8) + "-" + h.slice(8, 12) + "-" + h.slice(12, 16) + "-" + h.slice(16, 20) + "-" + h.slice(20);
  }

  // ---------------------------------------------------------------- storage
  // Per token: { member_id, team_only, view, saved_at }. Never required.
  function load(token) {
    try { return JSON.parse(localStorage.getItem(STORE + token) || "null") || {}; } catch (e) { return {}; }
  }
  function save(token, data) {
    try { localStorage.setItem(STORE + token, JSON.stringify(data)); } catch (e) { /* private mode */ }
  }
  function forget(token) {
    try { localStorage.removeItem(STORE + token); } catch (e) { /* ignore */ }
  }

  // -------------------------------------------------------------------- api
  function post(path, body) {
    return fetch(API + "/" + path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
      credentials: "omit",
      referrerPolicy: "no-referrer"
    }).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (data) {
        return { status: res.status, data: data };
      });
    });
  }

  // ------------------------------------------------------------------ state
  var app = document.getElementById("app");
  var glow = document.querySelector(".glow");
  var token = (location.hash || "").replace(/^#/, "").split(/[?&]/)[0];
  var stored = {};
  var view = null;
  var offlineAt = null;
  var ui = { step: 0, method: "tikkie", choice: "all", otherText: "", clientId: null, sending: false, msg: null, showAll: false, sent: null };

  function show(nodes) {
    app.textContent = "";
    nodes.forEach(function (n) { if (n) app.appendChild(n); });
    window.scrollTo(0, 0);
  }

  function stateScreen(icon, title, sub, action) {
    glow.hidden = true;
    show([el("div", { class: "center state" }, [
      icon,
      el("h1", { class: "title2", text: title }),
      el("p", { class: "sub", text: sub }),
      action || null
    ])]);
  }

  var linkIcon = function () {
    var ns = "http://www.w3.org/2000/svg";
    var svg = document.createElementNS(ns, "svg");
    svg.setAttribute("class", "ico"); svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("fill", "none"); svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "1.8"); svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("aria-hidden", "true"); svg.style.width = "32px"; svg.style.height = "32px";
    var p = document.createElementNS(ns, "path");
    p.setAttribute("d", "M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1M3 3l18 18");
    svg.appendChild(p);
    return el("div", { class: "av lg" }, [svg]);
  };

  function retryBtn() { return el("button", { class: "btn sec", type: "button", onclick: start, text: t("retry") }); }

  // ----------------------------------------------------------------- render
  function treasurer() { return view && view.team && view.team.treasurer_name ? firstName(view.team.treasurer_name) : null; }

  function header() {
    var team = view.team;
    var sub = (team.club_name ? team.club_name + " · " : "") + t("kitty");
    return el("div", { class: "head" }, [
      el("span", { class: "crest", "aria-hidden": "true", text: crestText(team.name) }),
      el("div", null, [el("p", { class: "t", text: team.name }), el("p", { class: "s", text: sub })])
    ]);
  }

  function render() {
    if (!view) return;
    applyTeamColour(view.team.color);
    glow.hidden = false;
    var picked = view.me;
    if (!picked && stored.request) return renderWaiting(stored.request);
    if (!picked && ui.writing) return renderWrite();
    if (!picked && !stored.team_only) return renderPicker();
    var nodes = [];
    if (offlineAt) {
      var c = clock(offlineAt);
      nodes.push(el("p", { class: "banner", role: "status", text: t(c.sameDay ? "offline" : "offline_day", { time: c.text }) }));
    }
    nodes.push(header());
    if (picked) nodes = nodes.concat(renderMe(picked));
    else nodes.push(renderPotHero());
    nodes = nodes.concat(renderTeam(!!picked));
    show(nodes);
  }

  function renderPicker() {
    var players = view.players || [];
    var list = players.length
      ? el("ul", { class: "list" }, players.map(function (p) {
          return el("li", null, [el("button", { class: "li", type: "button", onclick: function () { choose(p.id); } }, [
            el("span", { class: "av", "aria-hidden": "true", text: p.initials }),
            el("span", { class: "grow" }, [el("span", { class: "t", text: p.name })]),
            el("span", { class: "chev", "aria-hidden": "true", text: "›" })
          ])]);
        }))
      : el("p", { class: "card sub", text: t("no_players") });
    show([
      el("div", { class: "center pick" }, [
        el("span", { class: "crest lg", "aria-hidden": "true", text: crestText(view.team.name) }),
        el("p", { class: "foot", text: view.team.name }),
        el("h1", { class: "title2", text: t("who") }),
        el("p", { class: "sub", text: t("who_sub") })
      ]),
      list,
      // Not on the list (APE-Studio/pott#81): write it, the treasurer approves.
      el("button", { class: "btn sec", type: "button", onclick: function () { ui.writing = true; ui.msg = null; render(); }, text: t("not_listed") }),
      el("button", { class: "btn ghost", type: "button", onclick: potOnly, text: t("pot_only") })
    ]);
  }

  // ------------------------------------------------- join request (pott#81)
  // The browser keeps a random secret with the request; the server stores
  // only its hash, so only this browser can read the request back.
  function trName() { return treasurer() || t("the_treasurer"); }

  function renderWrite() {
    var input = el("input", { class: "field", id: "jr-name", type: "text", autocomplete: "name", maxlength: "40",
                              placeholder: t("your_name"), "aria-label": t("your_name") });
    input.value = ui.nameText || "";
    input.addEventListener("input", function () { ui.nameText = input.value; });
    input.addEventListener("keydown", function (e) { if (e.key === "Enter") sendRequest(); });
    show([
      el("div", { class: "center pick" }, [
        el("span", { class: "crest lg", "aria-hidden": "true", text: crestText(view.team.name) }),
        el("p", { class: "foot", text: view.team.name }),
        el("h1", { class: "title2", text: t("write_title") }),
        el("p", { class: "sub", text: t("write_sub", { treasurer: trName() }) })
      ]),
      input,
      ui.msg ? el("p", { class: "sub", role: "alert", text: ui.msg }) : null,
      el("button", { class: "btn", type: "button", onclick: sendRequest, disabled: ui.sending ? "" : null,
                     text: ui.sending ? t("sending") : t("ask_join") }),
      el("button", { class: "btn ghost", type: "button", onclick: function () { ui.writing = false; ui.msg = null; render(); }, text: t("cancel") })
    ]);
    if (!ui.sending) input.focus();
  }

  function renderWaiting(req) {
    var declined = req.status === "declined";
    show([
      el("div", { class: "center pick" }, [
        el("span", { class: "crest lg", "aria-hidden": "true", text: crestText(view.team.name) }),
        el("p", { class: "foot", text: view.team.name }),
        el("h1", { class: "title2", text: t(declined ? "declined_title" : "waiting_title", { treasurer: trName() }) }),
        el("p", { class: "sub", text: declined
          ? t("declined_sub", { treasurer: trName() })
          : t("waiting_sub", { treasurer: trName(), team: view.team.name, name: req.name }) })
      ]),
      el("button", { class: declined ? "btn" : "btn ghost", type: "button", onclick: dropRequest,
                     text: t(declined ? "back_list" : "other_name") })
    ]);
  }

  function newSecret() {
    var b = new Uint8Array(32); crypto.getRandomValues(b);
    return btoa(String.fromCharCode.apply(null, b)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }

  function sendRequest() {
    var name = String(ui.nameText || "").trim();
    if (ui.sending || !view) return;
    if (!name || name.length > 40) { ui.msg = t("name_invalid"); return render(); }
    var secret = (stored.request && stored.request.secret) || newSecret();
    ui.sending = true; ui.msg = null; render();
    post("join-request", { action: "request", token: token, name: name, secret: secret })
      .then(function (r) {
        ui.sending = false;
        if (r.status === 200 && r.data && r.data.request) {
          stored.request = { id: r.data.request.id, name: r.data.request.name, status: r.data.request.status, secret: secret };
          stored.view = view; save(token, stored);
          ui.writing = false; ui.nameText = "";
        } else if (r.status === 404) {
          return dead();
        } else if (r.status === 422) {
          ui.msg = t("name_invalid");
        } else if (r.status === 429) {
          ui.msg = t("too_many", { treasurer: trName() });
        } else {
          ui.msg = t("ask_failed");
        }
        render();
      })
      .catch(function () { ui.sending = false; ui.msg = t("ask_failed"); render(); });
  }

  // Approved: this browser is that player from now on, as if the name was tapped.
  function checkRequest() {
    var req = stored.request;
    if (!req || req.status !== "pending") return;
    post("join-request", { action: "status", token: token, request_id: req.id, secret: req.secret })
      .then(function (r) {
        if (stored.request !== req) return;
        if (r.status === 200 && r.data && r.data.request) {
          var got = r.data.request;
          if (got.status === "approved" && got.member_id) {
            choose(got.member_id);
            stored.given_name = req.name;
            save(token, stored);
            return;
          }
          req.status = got.status;
          save(token, stored);
          render();
        } else if (r.status === 404 && r.data && r.data.error === "request_unknown") {
          dropRequest();
        }
      })
      .catch(function () { /* offline: try again on the next visit */ });
  }

  // While waiting and on screen, ask every 10 seconds: the treasurer often
  // says yes right after the scan.
  setInterval(function () {
    if (!document.hidden && stored.request && stored.request.status === "pending") checkRequest();
  }, 10000);

  function dropRequest() {
    delete stored.request;
    save(token, stored);
    render();
  }

  function renderPotHero() {
    return el("h1", { class: "balance" }, [
      el("span", { class: "eyebrow", text: t("in_pot") }),
      el("span", { class: "hero", text: money(view.pot.pot_cents, view.team.currency) })
    ]);
  }

  function renderMe(me) {
    var cur = view.team.currency;
    var name = firstName(me.name);
    var out = [];
    var heading, amount, cls = "";
    if (me.open_cents > 0) { heading = t("hi_owe", { name: name }); amount = money(me.open_cents, cur); }
    else if (me.credit_cents > 0) { heading = t("hi_credit", { name: name }); amount = money(me.credit_cents, cur); cls = " credit"; }
    else { heading = t("hi_zero", { name: name }); amount = money(0, cur); cls = " paid"; }
    out.push(el("h1", { class: "balance" }, [
      el("span", { class: "eyebrow", text: heading }),
      el("span", { class: "hero" + cls, text: amount })
    ]));
    // The name they wrote stays theirs when the treasurer gave a nickname (pott#81).
    if (stored.given_name && stored.given_name !== me.name) {
      out.push(el("p", { class: "foot", text: t("signed_up_as", { name: stored.given_name }) }));
    }

    var tr = treasurer();
    var report = ui.sent || me.report;
    var card;
    if (report) {
      card = el("div", { class: "card", role: "status" }, [
        el("div", { class: "rowx" }, [checkIcon(), el("h2", { class: "h3", text: tr ? t("sent_title", { treasurer: tr }) : t("sent_title_generic") })]),
        el("p", { class: "sub", text: tr
          ? t("sent_line", { amount: money(report.amount_cents, cur), method: methodName(report.method), treasurer: tr })
          : t("sent_line_generic", { amount: money(report.amount_cents, cur), method: methodName(report.method) }) })
      ]);
    } else if (me.open_cents > 0 && !offlineAt) {
      if (ui.step === 0) {
        card = el("div", { class: "card" }, [
          el("p", { class: "sub strong", text: t(!tr && L.how_to_pay_generic ? "how_to_pay_generic" : "how_to_pay",
                                                 { treasurer: tr || t("the_treasurer") }) }),
          el("button", { class: "btn", type: "button", onclick: function () { ui.step = 1; ui.clientId = uuid(); render(); }, text: t("i_paid") })
        ]);
      } else {
        card = reportCard(me, tr);
      }
    } else if (me.open_cents <= 0) {
      card = el("div", { class: "card" }, [el("p", { class: "sub", text: t("all_paid") })]);
    }
    if (card) out.push(card);

    var items = me.items || [];
    if (items.length) {
      var limit = ui.showAll || items.length <= 3 ? items.length : 2;
      var rows = items.slice(0, limit).map(function (it) {
        var amt = it.open_cents < it.amount_cents ? money(it.open_cents, cur) : money(it.amount_cents, cur);
        return el("li", { class: "li" }, [
          el("span", { class: "grow" }, [el("span", { class: "t", text: it.label }), el("span", { class: "s", text: shortDate(it.occurred_at) })]),
          el("span", { class: "amt", text: amt })
        ]);
      });
      if (limit < items.length) {
        var rest = items.slice(limit);
        var n = rest.length;
        var allFines = rest.every(function (i) { return i.kind === "fine"; });
        var label = n === 1 ? t("more_one") : t(allFines ? "more_fines" : "more_items", { n: n });
        rows.push(el("li", null, [el("button", { class: "li", type: "button", "aria-expanded": "false",
          onclick: function () { ui.showAll = true; render(); } }, [
          el("span", { class: "grow" }, [el("span", { class: "t", text: label })]),
          el("span", { class: "amt", text: money(rest.reduce(function (s, i) { return s + i.open_cents; }, 0), cur) }),
          el("span", { class: "chev", "aria-hidden": "true", text: "›" })
        ])]));
      }
      out.push(el("ul", { class: "list" }, rows));
    }
    return out;
  }

  function renderTeam(picked) {
    var cur = view.team.currency;
    var out = [];
    var tiles = [];
    if (picked) tiles.push(el("div", { class: "card" }, [el("p", { class: "foot", text: t("in_pot") }), el("span", { class: "amt big", text: money(view.pot.pot_cents, cur) })]));
    tiles.push(el("div", { class: "card" }, [el("p", { class: "foot", text: t("spent") }), el("span", { class: "amt big", text: money(view.pot.spent_cents, cur) })]));
    if (!picked) tiles.push(el("div", { class: "card" }, [el("p", { class: "foot", text: view.team.season }), el("span", { class: "amt big", text: String(view.pot.fine_count) }), el("p", { class: "foot", text: t("fines_season", { n: view.pot.fine_count }).replace(/^\d+\s*/, "") })]));
    out.push(el("div", { class: "grid2" }, tiles));
    out.push(el("h2", { class: "h3 section", text: t("where_money") }));
    var ex = view.expenses || [];
    out.push(ex.length
      ? el("ul", { class: "list" }, ex.map(function (x) {
          return el("li", { class: "li" }, [
            el("span", { class: "grow" }, [el("span", { class: "t", text: x.label }), el("span", { class: "s", text: shortDate(x.occurred_at) })]),
            el("span", { class: "amt", text: "− " + money(x.amount_cents, cur) })
          ]);
        }))
      : el("p", { class: "card sub", text: t("nothing_spent") }));
    if (picked) {
      out.push(el("button", { class: "btn ghost", type: "button", onclick: changeName, text: t("not_you", { name: firstName(view.me.name) }) }));
    } else {
      out.push(el("button", { class: "btn ghost", type: "button", onclick: changeName, text: t("pick_name") }));
    }
    out.push(el("p", { class: "foot tc", text: t("made_with") }));
    return out;
  }

  // "I've paid", step 2: how much, how, then the heads-up. The amount on
  // the button is the amount sent.
  function reportCard(me, tr) {
    var cur = view.team.currency;
    var open = me.open_cents;
    var half = halfCents(open);
    if (ui.choice === "half" && half <= 0) ui.choice = "all";
    var chip = function (key, label, disabled) {
      return el("button", { class: "chip", type: "button", "aria-pressed": ui.choice === key ? "true" : "false", disabled: disabled,
        onclick: function () { ui.choice = key; ui.msg = null; render(); if (key === "other") focusAmount(); }, text: label });
    };
    var input = null, hint = null;
    if (ui.choice === "other") {
      input = el("input", { class: "field", id: "amount", type: "text", inputmode: "decimal", autocomplete: "off",
        placeholder: money(0, cur), value: ui.otherText, "aria-label": t("amount") });
      hint = el("p", { class: "foot", text: t("amt_part") });
    }
    var button = el("button", { class: "btn", type: "button", onclick: sendReport });
    var paint = function () {
      var cents = chosenCents(open);
      var ok = cents > 0 && cents <= open;
      button.disabled = ui.sending || !ok;
      button.textContent = ui.sending ? t("sending")
        : ok ? (tr ? t("tell_amt", { treasurer: tr, amount: money(cents, cur) }) : t("tell_amt_generic", { amount: money(cents, cur) }))
        : (tr ? t("tell", { treasurer: tr }) : t("tell_generic"));
      if (hint) {
        var over = cents > open;
        hint.textContent = over ? t("amt_over", { amount: money(open, cur) }) : t("amt_part");
        hint.className = over ? "foot err" : "foot";
      }
    };
    // Typing updates the button in place, so the field keeps its focus.
    if (input) input.addEventListener("input", function () { ui.otherText = input.value; paint(); });
    paint();
    return el("div", { class: "card" }, [
      el("h2", { class: "h3", text: t("what_paid") }),
      el("div", { class: "rowx", role: "group", "aria-label": t("what_paid") }, [
        chip("all", t("amt_all", { amount: money(open, cur) })),
        chip("half", t("amt_half", { amount: money(half, cur) }), half <= 0),
        chip("other", t("amt_other"))
      ]),
      input, hint,
      el("h2", { class: "h3", text: t("how_paid") }),
      el("div", { class: "rowx", role: "group", "aria-label": t("how_paid") }, ["cash", "tikkie", "bank"].map(function (m) {
        return el("button", { class: "chip", type: "button", "aria-pressed": ui.method === m ? "true" : "false",
          onclick: function () { ui.method = m; render(); }, text: t(m) });
      })),
      button,
      ui.msg ? el("p", { class: "sub err", role: "alert", text: ui.msg }) : null,
      el("p", { class: "foot", text: t("only_note") })
    ]);
  }

  function focusAmount() {
    var f = document.getElementById("amount");
    if (f) f.focus();
  }

  // Half of what is open, rounded down to the cent: half plus what stays
  // open always equals the open amount (AmountChoice.halfCents in the app).
  function halfCents(open) { return Math.floor(Math.max(open, 0) / 2); }

  function chosenCents(open) {
    if (ui.choice === "half") return halfCents(open);
    if (ui.choice === "other") return parseCents(ui.otherText);
    return open;
  }

  // "9,50", "9.50", "€ 9", "1.234,50" → cents; anything else → 0.
  function parseCents(text) {
    var s = String(text || "").replace(/[^0-9.,]/g, "");
    if (!s) return 0;
    var m = s.match(/^(.*?)[.,](\d{1,2})$/);
    var whole = (m ? m[1] : s).replace(/[.,]/g, "");
    var frac = m ? (m[2] + "0").slice(0, 2) : "00";
    if (!/^\d*$/.test(whole) || whole.length > 7) return 0;
    return parseInt(whole || "0", 10) * 100 + parseInt(frac, 10);
  }

  // Mid-sentence in nl and en: "via contant", "via Tikkie" (a brand). German
  // nouns keep their capital; the other languages show the label in brackets.
  function methodName(m) {
    var name = m === "cash" || m === "tikkie" || m === "bank" ? t(m) : t("other");
    return (lang === "nl" || lang === "en") && m !== "tikkie" ? name.toLowerCase() : name;
  }

  function checkIcon() {
    var ns = "http://www.w3.org/2000/svg";
    var svg = document.createElementNS(ns, "svg");
    svg.setAttribute("class", "ico paid"); svg.setAttribute("viewBox", "0 0 24 24"); svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor"); svg.setAttribute("stroke-width", "2.4"); svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("aria-hidden", "true");
    var p = document.createElementNS(ns, "path"); p.setAttribute("d", "M5 12.5l4.5 4.5L19 7.5"); svg.appendChild(p);
    return svg;
  }

  // ---------------------------------------------------------------- actions
  function choose(memberId) {
    stored = { member_id: memberId, team_only: false };
    save(token, stored);
    resetUi();
    fetchView();
  }
  function potOnly() {
    stored = { team_only: true, view: view, saved_at: view && view.as_of };
    save(token, stored);
    render();
  }
  function changeName() {
    stored = { view: null };
    forget(token);
    resetUi();
    if (view) { view.me = null; renderPicker(); } else start();
  }
  function resetUi() { ui = { step: 0, method: "tikkie", choice: "all", otherText: "", clientId: null, sending: false, msg: null, showAll: false, sent: null, writing: false, nameText: "" }; }

  function sendReport() {
    if (ui.sending || !view || !view.me) return;
    var cents = chosenCents(view.me.open_cents);
    if (!(cents > 0 && cents <= view.me.open_cents)) return;
    ui.sending = true; ui.msg = null; render();
    post("report-payment", { token: token, member_id: view.me.id, method: ui.method, client_id: ui.clientId, amount_cents: cents })
      .then(function (r) {
        ui.sending = false;
        if (r.status === 200 && r.data && r.data.report) {
          ui.sent = r.data.report;
          view.me.report = r.data.report;
          stored.view = view; save(token, stored);
        } else if (r.status === 404) {
          return dead();
        } else if (r.status === 429) {
          ui.msg = t("rate_limited", { treasurer: treasurer() || t("the_treasurer") });
        } else if (r.status === 422 && r.data && r.data.error === "amount_invalid") {
          // What is open changed meanwhile: show the new amount, keep the card open.
          ui.msg = t("amt_changed"); ui.choice = "all"; ui.clientId = uuid();
          return fetchView();
        } else if (r.status === 409 || r.status === 422) {
          return fetchView();
        } else {
          ui.msg = t("send_failed");
        }
        render();
      })
      .catch(function () { ui.sending = false; ui.msg = t("send_failed"); render(); });
  }

  function dead() {
    forget(token);
    stateScreen(linkIcon(), t("dead_title"), t("dead_sub"));
  }

  function fetchView() {
    var body = { token: token };
    if (stored.member_id) body.member_id = stored.member_id;
    return post("team-view", body).then(function (r) {
      if (r.status === 200 && r.data && r.data.team) {
        view = r.data;
        offlineAt = null;
        if (view.member_unknown) { stored.member_id = null; }
        stored.view = view; stored.saved_at = view.as_of;
        if (stored.member_id || stored.team_only || stored.request) save(token, stored);
        render();
        checkRequest();
      } else if (r.status === 404) {
        dead();
      } else if (stored.view) {
        // Server trouble: show what we last knew, marked with its time.
        view = stored.view; offlineAt = stored.saved_at || view.as_of; render();
      } else {
        stateScreen(null, t("error_title"), t("error_sub"), retryBtn());
      }
    }).catch(function () {
      if (stored.view) {
        view = stored.view; offlineAt = stored.saved_at || view.as_of; render();
      } else {
        stateScreen(null, t("no_net_title"), t("no_net_sub"), retryBtn());
      }
    });
  }

  function start() {
    token = (location.hash || "").replace(/^#/, "").split(/[?&]/)[0];
    if (!/^[A-Za-z0-9_-]{32,64}$/.test(token)) {
      return stateScreen(null, t("no_link_title"), t("no_link_sub"));
    }
    stored = load(token);
    view = null;
    resetUi();
    if (stored.view) { view = stored.view; render(); } // paint the last known view while loading
    fetchView();
  }

  window.addEventListener("hashchange", start);
  window.addEventListener("online", function () { if (offlineAt) fetchView(); });
  // Back on the page while waiting for the treasurer: ask again.
  document.addEventListener("visibilitychange", function () { if (!document.hidden) checkRequest(); });
  start();
})();
