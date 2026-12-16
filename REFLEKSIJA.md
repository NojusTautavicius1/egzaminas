# Refleksija

## Kokias technologijas naudojai ir kodėl?

Naudojau Node.js su Express serverio pusėje, nes tai mokiau kurse ir gerai suprantu kaip veikia. Duomenų bazei – MySQL, nes reikėjo saugoti vartotojus, renginius ir kategorijas su ryšiais. Vartotojo sąsajai – React, nes reikėjo dinamiško puslapio be perkrovimo. Dizainui – Bootstrap, nes greitai gauni tvarkingą išvaizdą.

## Kas tau labiausiai sekėsi?

Labiausiai sekėsi nuosekliai sekti užduotis, testuoti kiekvieną dalį ir projektuoti žingsnis po žingsnio. Nesimečiau prie visko iš karto, o dirbau pagal eilę.

## Kas buvo sunkiausia?

Sunkiausia buvo su filtrais – kad keičiant kategoriją ar datas renginiai atsinaujintų be puslapio perkrovimo ir nebūtų „race condition" problemų, kai greitai keičiami filtrai.

## Ką darytum kitaip?

Įvertinimų sistema silpna – reitingą galima apgauti, nes saugoma tik naršyklės localStorage. Jei vartotojas išvalo naršyklę, gali balsuoti vėl. Kitą kartą reitingus rišiau prie vartotojo paskyros duomenų bazėje.

## Ką išmokai naują?

Visas kursas buvo žinomas, bet šiame projekte geriau supratau kaip sujungti visas dalis į vieną veikiančią programą – serveris, duomenų bazė ir React kartu.

## Kaip apsaugai, kad svetimas vartotojas negali redaguoti kito renginio?

Naudoju autentifikaciją ir autorizaciją. Kai vartotojas prisijungia, sesijoje saugomas jo ID. Prieš redagavimą ar trynimą tikrinu ar renginio `user_id` sutampa su sesijos vartotojo ID. Jei ne – grąžinu 403 klaidą.
