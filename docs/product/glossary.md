# Glossary

The owner talks in Bosnian, and everything official is in English. Use the same English word in code, documents
and the interface. The [package format](import.md#the-file) uses the values in backticks.
[Stored items](../../src/domain/item.ts) also have a status and wardrobe ID.

## Product

| Bosnian                              | English                                                       |
| ------------------------------------ | ------------------------------------------------------------- |
| komad                                | item                                                          |
| ormar                                | wardrobe                                                      |
| otvoreni ormar, premjesti            | open wardrobe, move                                           |
| mjesto ormara, prognoza              | place, forecast                                               |
| sati vani                            | hours outside                                                 |
| outfit, prijedlog                    | outfit, suggestion                                            |
| sloj: osnovni, srednji, vanjski      | layer: base, middle, outer                                    |
| dodatak                              | accessory                                                     |
| prilika: posao, izlazak, svakodnevno | occasion: Work (`work`), Going out (`date`), Casual (`relax`) |
| stanje: čisto, na pranju, spremljeno | status: `clean`, `laundry`, `stored`                          |
| zaključaj, zamijeni, bez ovoga       | lock, replace, leave out                                      |
| automatski, nosim, bez               | automatic, wear, leave out (`without`)                        |
| plan, izbor, zaključano              | plan, choice, locked                                          |
| dan, noć                             | day, night (`part`), together with the date a moment          |
| danas, večeras, sutra, sutra navečer | Today, Tonight, Tomorrow, Tomorrow night                      |
| ponovo                               | Again                                                         |
| nazad, zatvori                       | Back, Close                                                   |
| postavke, filteri, historija         | Settings, Filters, History                                    |
| prilagodi outfit                     | Adjust                                                        |
| prethodni prijedlog                  | previous outfit                                               |
| outfit oko komada                    | suit up with this                                             |
| obukao sam ovo                       | Wore it                                                       |
| paket, uvezi, pregled                | package, import, review                                       |
| uzmi sve iz paketa, zadrži moje      | use all from the package, keep mine                           |
| rezervna kopija, vrati               | backup, restore                                               |
| crtež, fotografija                   | drawing, photo                                                |
| namjesti na avataru                  | [Adjust on the figure](avatar.md#later) (design sketch)       |

## Types

| Bosnian                              | English                               |
| ------------------------------------ | ------------------------------------- |
| majica, majica dugih rukava          | `t-shirt`, `long-sleeve`              |
| polo, košulja, rolka                 | `polo`, `shirt`, `turtleneck`         |
| džemper, polu-zip, sako              | `sweater`, `half-zip`, `blazer`       |
| duks, dukserica na zip               | `sweatshirt`, `zip-sweatshirt`        |
| prsluk, jakna, kaput                 | `vest`, `jacket`, `coat`              |
| hlače, farmerke, šorts               | `trousers`, `jeans`, `shorts`         |
| patike, cipele, čizme                | `sneakers`, `shoes`, `boots`          |
| kapa (i kačket), šal, rukavice, kaiš | `hat`, `scarf`, `gloves`, `belt`      |
| naočale, sat, torba, kišobran        | `glasses`, `watch`, `bag`, `umbrella` |

## Properties

| Bosnian                         | English                        | Values                                                                                                                                               |
| ------------------------------- | ------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| naziv, vrsta                    | name, type                     | `name`, `type` ([allowed types](#types))                                                                                                             |
| glavna boja, druga boja         | primary color, secondary color | `primaryColor`, `secondaryColor` ([colors](#colors))                                                                                                 |
| uzorak                          | pattern                        | jednobojno `solid`, sitni uzorak `fine`, pruge `stripes`, karo `checks`, print `print`                                                               |
| materijal                       | material                       | pamuk `cotton`, lan `linen`, vuna `wool`, koža `leather`, antilop `suede`, teksas `denim`, sintetika `synthetic`, Gore-Tex `gore-tex`, drugo `other` |
| toplina                         | warmth                         | lagano `light`, srednje `medium`, toplo `warm`                                                                                                       |
| formalnost                      | formality                      | 1 to 5                                                                                                                                               |
| nepromočivost                   | waterproofing                  | ne `none`, djelimično `partial`, da `full`                                                                                                           |
| može preko sakoa                | fits over a blazer             | `fitsOverBlazer` (da `true`, ne `false`, izostavi ako nisi siguran)                                                                                  |
| debljina                        | thickness                      | `bulk` (`thin`, `regular`, `bulky`)                                                                                                                  |
| izrez                           | neckline                       | `neckline` (`crew`, `v-neck`, `buttoned`)                                                                                                            |
| kroj dukserice na zip           | zip style                      | `zipStyle` (`plain`, `sport`)                                                                                                                        |
| prostor za slojeve              | room for layers                | `layerRoom` (`slim`, `regular`, `roomy`)                                                                                                             |
| tekst ili slika naprijed        | text or picture on the front   | `hasGraphic` (`true`, `false`)                                                                                                                       |
| brend, datum kupovine, napomena | brand, purchase date, notes    | `brand`, `purchaseDate` (YYYY-MM-DD), `notes`                                                                                                        |
| provjeri                        | needs review                   | `needsReview` (list of property names)                                                                                                               |

## Colors

crna `black`, bijela `white`, siva `gray`, tamnosiva `dark-gray`, teget `navy`, plava `blue`, svijetloplava
`light-blue`, zelena `green`, maslinasta `olive`, smeđa `brown`, bež `beige`, bordo `burgundy`, crvena `red`,
žuta `yellow`, petrol `teal`, svijetlozelena `light-green`, sivosmeđa `taupe`, roza `pink`
