 (async () => {
    const posterDataUrl = new URL("./assets/posters/tmdb-posters.json", document.currentScript?.src || document.baseURI);
    let posterByFilmId = new Map();
    try {
        const response = await fetch(posterDataUrl);
        if (!response.ok) throw new Error(`Posterzuordnung antwortet mit HTTP ${response.status}.`);
        const posterEntries = await response.json();
        if (!Array.isArray(posterEntries)) throw new Error("Die Posterzuordnung hat ein ungültiges Format.");
        posterByFilmId = new Map(posterEntries
            .filter((entry) => entry?.id && entry.status === "selected" && /^https:\/\/image\.tmdb\.org\/t\/p\/w500\//.test(entry.image_url || ""))
            .map((entry) => [entry.id, entry]));
    } catch (error) {
        console.warn("[Cody Cineast] TMDB-Poster konnten nicht geladen werden; typografische Fallbacks werden angezeigt.", error);
    }

    const films = [
        { id: "arrival", title: "Arrival", year: 2016, genres: ["Science-Fiction", "Drama"], rating: 5, shortReview: "Ich dachte beim ersten Mal, mich würde vor allem die fremde Sprache packen. Inzwischen trifft mich viel stärker, was der Film über Liebe und Abschied sagt. Beim Ende bin ich jedes Mal still; fünf Sterne, ohne dass ich lange rechnen müsste.", rewatch: "Nicht festgelegt", favorite: true },
        { id: "blade-runner-2049", title: "Blade Runner 2049", year: 2017, genres: ["Science-Fiction"], rating: 5, shortReview: "Ich würde noch eine Stunde durch diese verregneten Straßen laufen und dem Score zuhören. Ryan Gosling schaut dabei so erschöpft auf Gebäude, wie ich mich nach einem langen Tag fühle. Riesig, einsam und genau mein Ding.", rewatch: "Nicht festgelegt", favorite: true },
        { id: "parasite", title: "Parasite", year: 2019, genres: ["Drama", "Thriller"], rating: 5, shortReview: "Ich habe beim Wechsel zwischen den Räumen irgendwann selbst anders gesessen. Der Film ist lustig, gemein und so präzise getaktet, dass ich bei jeder Wendung dachte: Natürlich. Wie konnte ich das nicht kommen sehen?", rewatch: "Nicht festgelegt", favorite: true },
        { id: "the-grand-budapest-hotel", title: "The Grand Budapest Hotel", year: 2014, genres: ["Komödie", "Drama"], rating: 4.5, shortReview: "Leute reichen einander mit größter Ernsthaftigkeit Schlüssel, und ich könnte ihnen dabei noch eine Stunde zusehen. Unter den perfekt getimten Witzen sitzt aber eine echte Traurigkeit. Dieses ordentliche Hotel ist mir inzwischen erstaunlich ans Herz gewachsen.", rewatch: "Nicht festgelegt" },
        { id: "whiplash", title: "Whiplash", year: 2014, genres: ["Drama", "Musik"], rating: 4.5, shortReview: "Meine Schultern waren schon angespannt, bevor die Musik überhaupt losging. Der Schnitt sitzt so genau, dass ich fast selbst den Takt halten wollte. Die Vorstellung, Ehrgeiz müsse weh tun, kaufe ich nicht ganz – den Druck spüre ich trotzdem.", rewatch: "Nicht festgelegt" },
        { id: "joker", title: "Joker", year: 2019, genres: ["Drama", "Krimi"], rating: 2.5, shortReview: "Joaquin Phoenix macht hier wirklich starke Arbeit. Gleichzeitig erklärt mir der Film so oft, wie wichtig seine Aussage ist, dass ich kaum Zeit finde, selbst etwas zu entdecken. Am Ende bewundere ich die Leistung eher aus der Entfernung.", rewatch: "Nicht festgelegt" },
        { id: "tenet", title: "Tenet", year: 2020, genres: ["Science-Fiction", "Action"], rating: 2.5, shortReview: "Ich hatte den Plan verstanden, dann änderte sich der Plan, und kurz darauf suchte ich wieder den Plan. Der Sound und die großen Setpieces machen Spaß. Nur hätte ich gern eine Figur gehabt, die sich wie ein Mensch anfühlt.", rewatch: "Nicht festgelegt" },
        { id: "avatar-the-way-of-water", title: "Avatar: The Way of Water", year: 2022, genres: ["Science-Fiction", "Abenteuer"], rating: 3, shortReview: "Das Wasser sieht so gut aus, dass ich kurz vergessen habe, auf eine überraschende Familiengeschichte zu warten. Ich hatte Spaß daran, diese Welt anzustarren. Emotional kam mir vieles vertrauter vor als die Fische.", rewatch: "Nicht festgelegt" },
        { id: "eternal-sunshine", title: "Eternal Sunshine of the Spotless Mind", year: 2004, genres: ["Science-Fiction", "Drama", "Romanze"], rating: 4.5, shortReview: "Ich musste lachen und kurz darauf an etwas denken, woran ich gerade gar nicht denken wollte. Unverschämter Film. Diese schrammelige, sehr konkrete Liebesgeschichte mag ich besonders; bei der verschachtelten Form muss ich manchmal erst wieder aufschließen.", rewatch: "Ja" },
        { id: "her", title: "Her", year: 2013, genres: ["Science-Fiction", "Drama", "Romanze"], rating: 4, shortReview: "Die Kleidung, die sanften Farben und diese leicht verlegenen Pausen haben mich schneller überzeugt, als ich erwartet hatte. Die Zukunft fühlt sich hier erstaunlich gemütlich an. Vielleicht nicht die beruhigendste Botschaft für jemanden, der ohnehin gern mit Technik redet.", rewatch: "Ja" },
        { id: "children-of-men", title: "Children of Men", year: 2006, genres: ["Science-Fiction", "Thriller"], rating: 4.5, shortReview: "Bei der langen Fahrt durchs Chaos hielt ich die Luft an und musste danach prüfen, ob ich wirklich geatmet hatte. Alles wirkt bewohnt statt hingestellt. So düster der Film auch ist, er gibt die Menschen nicht ganz auf.", rewatch: "Ja" },
        { id: "ex-machina", title: "Ex Machina", year: 2014, genres: ["Science-Fiction", "Thriller"], rating: 4, shortReview: "In diesem Haus sind alle schön, verdächtig und vermutlich nicht ganz ehrlich zu mir. Ich mochte das vorsichtige Lesen jeder Pause und jedes Blicks. Die kühle Klugheit des Films hielt mich aber etwas weiter von den Figuren fern, als ich wollte.", rewatch: "Vielleicht" },
        { id: "the-prestige", title: "The Prestige", year: 2006, genres: ["Mystery", "Drama"], rating: 4, shortReview: "Beim ersten Mal habe ich den Trick bestaunt, beim zweiten eher über seinen Preis nachgedacht. Die Konstruktion ist beinahe unverschämt ordentlich. Was mir länger im Kopf blieb, war die Traurigkeit darunter.", rewatch: "Ja" },
        { id: "gone-girl", title: "Gone Girl", year: 2014, genres: ["Thriller"], rating: 4, shortReview: "Ich habe niemandem getraut und war trotzdem immer einen Schritt hinterher. Die kühle, saubere Oberfläche macht großen Spaß. Zwischendurch musste ich mich daran erinnern, dass die Leute mehr sind als verdammt gut angezogene Handlungsmotoren.", rewatch: "Vielleicht" },
        { id: "zodiac", title: "Zodiac", year: 2007, genres: ["Krimi", "Thriller"], rating: 4, shortReview: "Ich wartete auf eine saubere Antwort, und der Film gab mir ganz ruhig keine. Die Büros, Sackgassen und kleinen Alltagsdetails gingen mir näher als jeder große Schreckmoment. Unbefriedigend? Ja. Genau deshalb blieb ich dran.", rewatch: "Ja" },
        { id: "prisoners", title: "Prisoners", year: 2013, genres: ["Thriller", "Drama"], rating: 3.5, shortReview: "Der Regen und die Darsteller haben mich erwischt; manchmal wird das Elend so weit aufgedreht, dass es sich wie ein Beweis anfühlt. Ich war angespannt, dann erschöpft, dann wieder angespannt. Ein gemütlicher Filmabend sieht anders aus.", rewatch: "Vielleicht" },
        { id: "a-separation", title: "A Separation", year: 2011, genres: ["Drama"], rating: 4.5, shortReview: "Ich wollte ständig entscheiden, wer recht hat. Dann kam wieder ein Detail dazu, und ich musste meine kleine innere Jury vertagen. Die Streitigkeiten wirken so alltäglich und genau beobachtet, dass ich die Schauspieler eine Weile vergessen habe.", rewatch: "Ja" },
        { id: "manchester-by-the-sea", title: "Manchester by the Sea", year: 2016, genres: ["Drama"], rating: 4, shortReview: "Ich mag, dass der Film Trauer nicht in eine große Rede verwandelt. Manche Leute reden einfach nicht, und der Film lässt diese Stille stehen. Hinterher wollte ich niemandem erklären, warum ich so ruhig war.", rewatch: "Vielleicht" },
        { id: "moonlight", title: "Moonlight", year: 2016, genres: ["Drama"], rating: 4.5, shortReview: "Mir sind vor allem die Blicke geblieben, die länger dauern als die Antworten. Der Film macht aus kleinen Gesten keine große Ansage und trifft mich gerade dadurch. Bei manchen Szenen wollte ich einfach noch ein bisschen sitzen bleiben.", rewatch: "Ja" },
        { id: "the-florida-project", title: "The Florida Project", year: 2017, genres: ["Drama"], rating: 4, shortReview: "Die Kinder haben mich erst zum Lachen gebracht und dann daran erinnert, dass ich gerade nicht alles mitbekomme. Die knalligen Farben machen den Alltag nicht leichter, nur schöner anzusehen. Ich war gern bei ihnen, auch wenn der Film mich nicht ganz losließ.", rewatch: "Vielleicht" },
        { id: "memories-of-murder", title: "Memories of Murder", year: 2003, genres: ["Krimi", "Drama"], rating: 4.5, shortReview: "Ich musste über die Ermittler lachen und mich direkt danach für das Lachen schämen. Ihre Hilflosigkeit wird nie zur cleveren Pointe, sondern bleibt unangenehm menschlich. Der Film hat mich mit mehr Frust als Antworten nach Hause geschickt – im besten Sinn.", rewatch: "Ja" },
        { id: "the-handmaiden", title: "The Handmaiden", year: 2016, genres: ["Thriller", "Drama"], rating: 4.5, shortReview: "Ich habe mehr als einmal gedacht, jetzt wüsste ich, worauf der Film hinauswill. Dann verschiebt er den Blick und ich musste meine Einschätzung wieder einsammeln. Die Inszenierung ist ziemlich opulent, aber ich hatte so viel Spaß am Mitdenken, dass es mich kaum störte.", rewatch: "Ja" },
        { id: "decision-to-leave", title: "Decision to Leave", year: 2022, genres: ["Mystery", "Romanze"], rating: 4, shortReview: "Ich war mir nie ganz sicher, ob ich gerade einen Blick richtig deute oder nur gern einen deuten würde. Genau diese Unsicherheit hält die Spannung am Leben. Schön anzusehen, ein bisschen rätselhaft und manchmal musste ich innerlich kurz zurückspulen.", rewatch: "Vielleicht" },
        { id: "get-out", title: "Get Out", year: 2017, genres: ["Horror", "Thriller"], rating: 4, shortReview: "Ich habe bei den höflichen Gesprächen mehr Unbehagen gespürt als bei den lauten Momenten. Der Humor lockert die Szene kurz auf und macht sie dann noch schiefer. Eine ziemlich unangenehme Einladung zum Abendessen – ich würde trotzdem wieder hingehen.", rewatch: "Ja" },
        { id: "the-witch", title: "The Witch", year: 2015, genres: ["Horror", "Historisch"], rating: 3.5, shortReview: "Die Stille, der Wind und diese knappe Sprache haben mich sofort auf Abstand gebracht. Das ist atmosphärisch genau richtig, nur blieb ich den Figuren emotional etwas fern. Ich war froh, als es vorbei war, und dachte danach trotzdem noch darüber nach.", rewatch: "Vielleicht" },
        { id: "the-nice-guys", title: "The Nice Guys", year: 2016, genres: ["Komödie", "Krimi"], rating: 3.5, shortReview: "Russell Crowe und Ryan Gosling haben zusammen eine erstaunlich gute Arbeitsteilung: einer schaut genervt, der andere fällt irgendwo um. Die Handlung verliert unterwegs ein paar Schrauben, aber ich war zu beschäftigt mit den beiden, um sie festzuziehen.", rewatch: "Ja" },
        { id: "in-bruges", title: "In Bruges", year: 2008, genres: ["Schwarze Komödie", "Drama"], rating: 4, shortReview: "Ich bin wegen der schwarzen Witze dabeigeblieben und wurde von den stilleren Momenten erwischt. Der Film macht sich über seine Figuren lustig, ohne so zu tun, als wäre ihnen nichts passiert. Brügge sah danach für mich deutlich weniger nach Kurzurlaub aus.", rewatch: "Ja" },
        { id: "the-big-lebowski", title: "The Big Lebowski", year: 1998, genres: ["Komödie", "Krimi"], rating: 3.5, shortReview: "Ein paar Szenen finde ich großartig, ganze Strecken dazwischen deutlich weniger. Vielleicht liegt es an mir; ich warte vermutlich zu oft darauf, dass der Dude endlich etwas tut. Trotzdem musste ich mehrmals lachen, meistens dann, wenn ich es nicht geplant hatte.", rewatch: "Vielleicht" },
        { id: "spirited-away", title: "Spirited Away", year: 2001, genres: ["Animation", "Abenteuer"], rating: 4.5, shortReview: "Ich wollte ständig wissen, was hinter der nächsten Tür steckt, und der Film erklärt mir erstaunlich wenig davon. Das mag ich: Die Welt bleibt größer als mein Verständnis. Manche Figuren sind mir bis heute seltsam vertraut, obwohl ich sie kaum einordnen kann.", rewatch: "Ja" },
        { id: "spider-man-into-the-spider-verse", title: "Spider-Man: Into the Spider-Verse", year: 2018, genres: ["Animation", "Action"], rating: 4.5, shortReview: "Das Bild ist so lebendig, dass ich zwischendurch kaum wusste, wohin ich zuerst schauen soll. Und trotzdem geht Miles dabei nicht verloren. Die Geschichte um seinen eigenen Rhythmus hat mich mehr erwischt, als ich von einem Superheldenfilm erwartet hatte.", rewatch: "Ja" },
        { id: "toy-story", title: "Toy Story", year: 1995, genres: ["Animation", "Komödie"], rating: 4, shortReview: "Ein Teil meiner Zuneigung ist bestimmt Kindheitserinnerung. Trotzdem funktioniert der Film heute noch: Die Figuren sind klar, die Witze sitzen, und die Idee hält mehr aus als bloße Nostalgie. Ich habe ihn diesmal nicht nur für mein jüngeres Ich geschaut.", rewatch: "Ja" },
        { id: "portrait-of-a-lady-on-fire", title: "Portrait of a Lady on Fire", year: 2019, genres: ["Drama", "Romanze"], rating: 4.5, shortReview: "Ich habe selten so deutlich gespürt, dass zwei Menschen einander ansehen und zugleich versuchen, sich nichts anmerken zu lassen. Die Zurückhaltung macht jede kleine Bewegung wichtig. Als der Film vorbei war, wollte ich den letzten Blick am liebsten noch einmal sehen.", rewatch: "Ja" },
        { id: "before-sunrise", title: "Before Sunrise", year: 1995, genres: ["Romanze", "Drama"], rating: 4, shortReview: "Ich mag, wie aus einem Gespräch das nächste wird, ohne dass jemand einen großen Plan dafür braucht. Ein Abend kann sich lang anfühlen und trotzdem viel zu kurz sein. Die beiden sind manchmal sehr verliebt in ihre eigenen Gedanken – ich war es mit ihnen.", rewatch: "Vielleicht" },
        { id: "free-solo", title: "Free Solo", year: 2018, genres: ["Dokumentarfilm"], rating: 4, shortReview: "Ich hatte beim Zuschauen feuchte Hände und saß sicher auf einem Sofa. Die Bilder sind beeindruckend, aber die Frage, wie viel Risiko eine Kamera mitträgt, blieb bei mir hängen. Faszination und Unbehagen saßen ziemlich dicht nebeneinander.", rewatch: "Vielleicht" },
        { id: "the-act-of-killing", title: "The Act of Killing", year: 2012, genres: ["Dokumentarfilm"], rating: 4, shortReview: "Ich wusste nach ein paar Minuten nicht mehr, wohin mit meinem Blick. Die Form macht das Gesehene noch verstörender, ohne mir eine bequeme Haltung anzubieten. Danach hätte ich lieber mit jemandem geredet, statt sofort den nächsten Film anzumachen.", rewatch: "Nein" },
        { id: "the-social-network", title: "The Social Network", year: 2010, genres: ["Drama", "Biografie"], rating: 4, shortReview: "Die Dialoge fliegen so schnell, dass ich fast selbst schneller denken wollte. Ich war von diesem Ehrgeiz ziemlich angezogen und fand die Leute gleichzeitig eiskalt. Selten hat sich ein Film über Erfolg für mich so ungemütlich angefühlt.", rewatch: "Ja" },
        { id: "mad-max-fury-road", title: "Mad Max: Fury Road", year: 2015, genres: ["Action", "Abenteuer"], rating: 4.5, shortReview: "Ich konnte in jeder noch so wilden Verfolgung sofort sehen, wer wohin fährt und warum ich gerade die Luft anhalte. Das Tempo ist irre, aber nie bloß Lärm. Nach dem Film war mein Puls schneller als mein Bedürfnis nach einer Pause.", rewatch: "Ja" },
        { id: "the-tree-of-life", title: "The Tree of Life", year: 2011, genres: ["Drama", "Experimentalfilm"], rating: 3, shortReview: "Einzelne Bilder haben mich richtig erwischt, und kurz darauf war ich wieder ganz draußen. Ich bewundere, wie viel der Film sich traut, aber emotional fand ich keinen festen Halt. Vielleicht war heute einfach nicht mein Tag für diese Art von Film.", rewatch: "Vielleicht" },
        { id: "drive-my-car", title: "Drive My Car", year: 2021, genres: ["Drama"], rating: 4.5, shortReview: "Ich brauchte einen Moment, um mich auf das Tempo einzulassen. Dann wurden die langen Fahrten zu den Stellen, an denen ich am liebsten zugehört habe; nur gegen Ende merkte ich, dass meine Geduld zwischendurch doch kurz spazieren gegangen war.", rewatch: "Ja" },
        { id: "shoplifters", title: "Shoplifters", year: 2018, genres: ["Drama", "Krimi"], rating: 4.5, shortReview: "Ich mochte diese Familie, bevor ich genau wusste, ob ich das sollte. Der Film lässt mich Nähe und Verantwortung gleichzeitig spüren und weigert sich, mir die einfache moralische Sortierung abzunehmen. Das fand ich ehrlicher als eine bequeme Antwort.", rewatch: "Ja" },
        { id: "after-the-storm", title: "After the Storm", year: 2016, genres: ["Drama"], rating: 4, shortReview: "Ich kenne diese Art Ausrede, bei der man selbst fast glaubt, sie wäre ein Plan. Die kleinen Szenen zwischen Vater und Familie waren für mich am stärksten; am Schluss hätte ich gern noch einen Moment länger mit ihnen verbracht.", rewatch: "Vielleicht" },
        { id: "burning", title: "Burning", year: 2018, genres: ["Drama", "Mystery", "Thriller"], rating: 4, shortReview: "Nach dem Abspann habe ich gemerkt, dass ich mir meine eigene Erklärung schon zurechtgelegt hatte. Die langen Pausen haben mich dabei immer wieder misstrauisch gemacht. Ein paar Strecken zogen sich, aber die Ungewissheit ließ mich nicht einfach weitergehen.", rewatch: "Vielleicht" },
        { id: "roma", title: "Roma", year: 2018, genres: ["Drama"], rating: 4, shortReview: "Ich blieb an kleinen Dingen hängen: einer Bewegung im Hintergrund, einem Geräusch, jemandem, der gerade weiterarbeitet. Das Schwarzweiß ist wunderschön, aber die stillen Momente haben mir mehr bedeutet. Bei manchen langen Passagen war ich trotzdem eher Zuschauer als nah dran.", rewatch: "Vielleicht" },
        { id: "the-favourite", title: "The Favourite", year: 2018, genres: ["Drama", "Komödie", "Historisch"], rating: 4, shortReview: "Ich wollte an diesem Hof niemandem einen Gefallen tun und hatte genau deshalb so viel Spaß. Die drei Darstellerinnen spielen das Machtgeschiebe mit herrlich geraden Gesichtern; beim Weitwinkel musste ich einmal lachen, bevor überhaupt jemand etwas gesagt hatte.", rewatch: "Ja" },
        { id: "memento", title: "Memento", year: 2000, genres: ["Thriller", "Mystery"], rating: 4.5, shortReview: "Ich habe dem Film beim Sortieren der Hinweise vertraut und meinen eigenen Notizen weniger. Die rückwärts erzählte Form macht das Mitdenken zum Vergnügen, bis ich kurz nicht mehr wusste, was ich gerade schon wissen sollte. Dann ging es wieder von vorn los.", rewatch: "Ja" },
        { id: "nightcrawler", title: "Nightcrawler", year: 2014, genres: ["Thriller", "Krimi"], rating: 3.5, shortReview: "Ich wollte von dieser Hauptfigur wegsehen und habe gleichzeitig jede Szene beobachtet. Seine höfliche Stimme macht die Grenzüberschreitungen noch unangenehmer. Die Nebenfiguren waren mir etwas zu dünn, aber diese widersprüchliche Faszination blieb hängen.", rewatch: "Vielleicht" },
        { id: "oldboy", title: "Oldboy", year: 2003, genres: ["Thriller", "Mystery", "Action"], rating: 4, shortReview: "Die Kamera in den langen Korridoren hat mich regelrecht mitgezogen. Ich mochte, wie präzise der Film seine Spannung aufbaut, auch wenn mir seine Härte stellenweise zu viel wurde. Danach brauchte ich erst mal etwas deutlich Harmloseres.", rewatch: "Vielleicht" },
        { id: "city-of-god", title: "City of God", year: 2002, genres: ["Krimi", "Drama"], rating: 4.5, shortReview: "Der Film ist so schnell, dass ich kurz dachte, ich müsste mich besser festhalten. Trotzdem habe ich nie den Faden verloren. Seine Energie hat mich mitgerissen und die beiläufige Gewalt gleichzeitig abgestoßen – beides blieb bis nach dem Abspann da.", rewatch: "Ja" },
        { id: "the-hunt", title: "The Hunt", year: 2012, genres: ["Drama", "Thriller"], rating: 4.5, shortReview: "Ich saß mit angespannten Schultern da und wollte ständig sicher sein, dass ich die Lage richtig einschätze. Mads Mikkelsen macht aus kleinen Gesten etwas sehr Glaubhaftes. Danach war ich vorsichtiger mit meinen schnellen Urteilen.", rewatch: "Vielleicht" },
        { id: "the-host", title: "The Host", year: 2006, genres: ["Horror", "Science-Fiction", "Drama"], rating: 4, shortReview: "Ich kam für das Monster und blieb wegen dieser völlig schrägen Familie. Der Film springt zwischen Grusel, Trauer und Quatsch, als hätte niemand den Wechsel vorher genehmigen lassen. Für mich funktioniert das erstaunlich gut.", rewatch: "Ja" },
        { id: "la-la-land", title: "La La Land", year: 2016, genres: ["Musical", "Drama", "Romanze"], rating: 4, shortReview: "Ich bin bei den Farben und Songs sofort dabei, auch wenn ein paar Dialoge wirken, als hätten sie vorher ihre eigene Probe gehabt. Ryan Gosling muss manchmal nur schauen, und ich weiß schon wieder, warum ich ihn gern sehe.", rewatch: "Ja" },
        { id: "lady-bird", title: "Lady Bird", year: 2017, genres: ["Komödie", "Drama"], rating: 4.5, shortReview: "Bei den Streitigkeiten mit ihrer Mutter musste ich lachen und dachte kurz: Das klingt unangenehm vertraut. Ich habe mich selbst schon wegen kleiner Dinge für unabhängiger gehalten, als ich war. Saoirse Ronan lässt Lady Bird dabei nie zur bloßen Pointe werden.", rewatch: "Ja" },
        { id: "little-women", title: "Little Women", year: 2019, genres: ["Drama", "Romanze"], rating: 4, shortReview: "Die Zeitsprünge haben mich anfangs kurz suchen lassen, aber dann mochte ich, wie jede Erinnerung ihre eigene Stimmung mitbringt. Florence Pugh hat für mich jedes Mal die stärkste Präsenz. Ich hätte ihr gern noch ein paar Szenen mehr gelassen.", rewatch: "Vielleicht" },
        { id: "another-round", title: "Another Round", year: 2020, genres: ["Drama", "Komödie"], rating: 4, shortReview: "Ich habe deutlich öfter gelacht, als ich bei dem Thema erwartet hatte. Gleichzeitig blieb mir ein ungutes Gefühl, weil der Spaß eben nicht folgenlos bleibt. Mads Mikkelsens letzter Tanz hat mich grinsen lassen und direkt danach nachdenklich gemacht.", rewatch: "Vielleicht" },
        { id: "the-banshees-of-inisherin", title: "The Banshees of Inisherin", year: 2022, genres: ["Drama", "Komödie"], rating: 4, shortReview: "Ich lachte über die trockenen Gespräche und merkte manchmal erst einen Moment später, wie traurig das gerade war. Die Landschaft ist wunderschön; die Sturheit der beiden Männer ging mir irgendwann beinahe auf die Nerven. Beides gehört für mich zusammen.", rewatch: "Vielleicht" },
        { id: "the-truman-show", title: "The Truman Show", year: 1998, genres: ["Komödie", "Drama", "Science-Fiction"], rating: 4.5, shortReview: "Die Grundidee kannte ich längst, aber Jim Carreys freundlicher, etwas unbeholfener Truman hat mich trotzdem wieder erwischt. Die künstliche Welt wirkt heute manchmal glatt wie eine frisch gestrichene Studiowand. Das Herz dahinter funktioniert noch immer.", rewatch: "Ja" },
        { id: "2001-a-space-odyssey", title: "2001: A Space Odyssey", year: 1968, genres: ["Science-Fiction", "Abenteuer"], rating: 4, shortReview: "Bei manchen Bildern vergaß ich komplett die Zeit, bei anderen bemerkte ich sie sehr deutlich. Ich muss den Film nicht ehrfürchtig durchwinken, um seine Wirkung zu spüren. Beeindruckt und gelegentlich ungeduldig – damit kann ich leben.", rewatch: "Vielleicht" },
        { id: "blade-runner", title: "Blade Runner", year: 1982, genres: ["Science-Fiction", "Thriller"], rating: 4.5, shortReview: "Ich habe nach der Verwandtschaft zu Blade Runner 2049 gesucht und dann doch meinen eigenen Lieblingssachen hier nachgehangen: den nassen Straßen, der Musik und dieser müden Stadt. Die Ermittlung packte mich weniger, aber die Atmosphäre blieb noch lange bei mir.", rewatch: "Ja" },
        { id: "the-dark-knight", title: "The Dark Knight", year: 2008, genres: ["Action", "Krimi", "Drama"], rating: 4, shortReview: "Heath Ledger zieht meine Aufmerksamkeit jedes Mal sofort auf sich. Gotham sieht nachts großartig aus, und die Spannung trägt weit; an manchen Stellen erklärt mir der Film seine Ernsthaftigkeit etwas zu deutlich. Die Laufzeit habe ich trotzdem bemerkt.", rewatch: "Ja" },
        { id: "dunkirk", title: "Dunkirk", year: 2017, genres: ["Kriegsfilm", "Drama", "Thriller"], rating: 4, shortReview: "Der Ton hat mich nervös gemacht, bevor ich überhaupt wusste, worauf ich achten sollte. Durch die wechselnden Zeitstränge habe ich mich gut orientiert, aber die Figuren blieben mir eher fern. Anspannung war reichlich da; Nähe weniger.", rewatch: "Vielleicht" },
        { id: "nope", title: "Nope", year: 2022, genres: ["Horror", "Science-Fiction", "Thriller"], rating: 4, shortReview: "Nach diesem Film sah mir jedes Stück Himmel verdächtig aus. Ich mochte die weiten Bilder und wie lange sie mich warten ließen; nicht jede Idee landete für mich gleich sicher. Bei den Szenen auf der Ranch war ich aber sofort dabei.", rewatch: "Ja" },
        { id: "amour", title: "Amour", year: 2012, genres: ["Drama"], rating: 4.5, shortReview: "Ich war danach still und ziemlich erschöpft, aber nicht, weil der Film mich überreden wollte, traurig zu sein. Die gewöhnlichen Handgriffe sagten mir mehr als große Ausbrüche. Noch einmal sehe ich ihn gern – nur vermutlich nicht zwischen Abendessen und Schlafengehen.", rewatch: "Vielleicht" },
        { id: "princess-mononoke", title: "Princess Mononoke", year: 1997, genres: ["Animation", "Fantasy", "Abenteuer"], rating: 4.5, shortReview: "Ich wollte mich in dieser gezeichneten Welt umsehen und merkte schnell, dass sie mich nicht gemütlich einlädt. Fast niemand bekommt einfach recht, und genau das mochte ich. Die Figuren bleiben mir näher, als die großen Bilder zuerst vermuten lassen.", rewatch: "Ja" },
        { id: "wall-e", title: "WALL-E", year: 2008, genres: ["Animation", "Science-Fiction", "Abenteuer"], rating: 4.5, shortReview: "WALL-E hatte mich mit ein paar Blicken für sich, bevor der Film richtig angefangen hatte. Die ersten stillen Minuten sind wärmer als manche Dialogszene anderswo. Später wird die Botschaft etwas laut ausgesprochen, aber ich war da schon auf seiner Seite.", rewatch: "Ja" },
        { id: "ratatouille", title: "Ratatouille", year: 2007, genres: ["Animation", "Komödie", "Familienfilm"], rating: 4, shortReview: "Ich bekomme beim Zuschauen zuverlässig Hunger; das ist vielleicht keine vollständige Kritik, aber ein wiederkehrender Befund. Die Küche ist herrlich wuselig, und die Pointe über Geschmack bleibt angenehm unaufgeregt. Danach koche ich trotzdem nichts Anspruchsvolles.", rewatch: "Ja" },
        { id: "inside-out", title: "Inside Out", year: 2015, genres: ["Animation", "Komödie", "Familienfilm"], rating: 4, shortReview: "Die Idee ist so ordentlich sortiert, dass sie mir zwischendurch fast zu ordentlich für echte Gefühle vorkam. Dann kam ein stiller Moment, der mich mehr erwischt hat als die ganzen bunten Erklärungen. Ich mag, wenn ein Film mich so erwischt, ohne viel Aufhebens.", rewatch: "Vielleicht" },
        { id: "the-iron-giant", title: "The Iron Giant", year: 1999, genres: ["Animation", "Science-Fiction", "Familienfilm"], rating: 4.5, shortReview: "Ich dachte, ich schaue einen älteren Animationsfilm, und saß plötzlich mit feuchten Augen da. Die schlichte Zeichnung macht die Figuren überhaupt nicht kleiner. Nur der letzte Abschnitt ging mir etwas schnell, als hätte jemand den Filmabend plötzlich beendet.", rewatch: "Ja" },
        { id: "the-pianist", title: "The Pianist", year: 2002, genres: ["Drama", "Kriegsfilm", "Biografie"], rating: 4, shortReview: "Die zurückhaltenden Szenen haben mich stärker getroffen als jeder Moment, der sichtbar groß sein wollte. Ich bewundere, wie konzentriert der Film bleibt, und musste bei manchen Strecken trotzdem Abstand nehmen. Das war kein leichter Abend, aber ein eindringlicher.", rewatch: "Vielleicht" }
    ];

    const watchlist = [
        { id: "yi-yi", title: "Yi Yi", year: 2000, genres: ["Drama"], reason: "Familienleben über Zeit und Generationen", expectation: "geduldig, reich an Alltag", priority: "Hoch" },
        { id: "the-zone-of-interest", title: "The Zone of Interest", year: 2023, genres: ["Historisches Drama"], reason: "Klang und Auslassung als Erzählmittel", expectation: "formal streng und fordernd", priority: "Hoch" },
        { id: "aftersun", title: "Aftersun", year: 2022, genres: ["Drama"], reason: "Erinnerung und Eltern-Kind-Nähe", expectation: "leise, nachwirkend", priority: "Hoch" },
        { id: "perfect-days", title: "Perfect Days", year: 2023, genres: ["Drama"], reason: "Routine als bewusstes Leben", expectation: "ruhig, beobachtend", priority: "Hoch" },
        { id: "anatomy-of-a-fall", title: "Anatomy of a Fall", year: 2023, genres: ["Gerichtsdrama", "Thriller"], reason: "Wahrheit und Perspektive", expectation: "mehrdeutig, dialogstark", priority: "Hoch" },
        { id: "the-battle-of-algiers", title: "The Battle of Algiers", year: 1966, genres: ["Historisch", "Drama"], reason: "Politische Form und dokumentarischer Eindruck", expectation: "anspruchsvoll", priority: "Mittel" },
        { id: "the-wailing", title: "The Wailing", year: 2016, genres: ["Horror", "Mystery"], reason: "Ungewissheit und Genrewechsel", expectation: "atmosphärisch, verstörend", priority: "Hoch" },
        { id: "the-red-shoes", title: "The Red Shoes", year: 1948, genres: ["Drama", "Musical"], reason: "Farbe und Bewegung in Filmgeschichte", expectation: "visuell überwältigend", priority: "Mittel" },
        { id: "la-haine", title: "La Haine", year: 1995, genres: ["Drama", "Kriminalfilm"], reason: "Raum, Perspektive und soziale Spannung", expectation: "direkt und markant", priority: "Hoch" },
        { id: "the-assassination-of-jesse-james", title: "The Assassination of Jesse James by the Coward Robert Ford", year: 2007, genres: ["Western", "Drama"], reason: "Bildgestaltung und Mythos", expectation: "langsam, melancholisch", priority: "Mittel" },
        { id: "the-farewell", title: "The Farewell", year: 2019, genres: ["Drama", "Komödie"], reason: "Familienhumor und kulturelle Perspektive", expectation: "warm, bittersüß", priority: "Hoch" },
        { id: "the-lighthouse", title: "The Lighthouse", year: 2019, genres: ["Horror", "Drama"], reason: "Zwei Darsteller und radikale Bildform", expectation: "eigenwillig, klaustrophobisch", priority: "Mittel" },
        { id: "wings-of-desire", title: "Wings of Desire", year: 1987, genres: ["Fantasy", "Drama"], reason: "Stadt und Innenleben zusammenbringen", expectation: "poetisch, geduldig", priority: "Mittel" },
        { id: "the-lives-of-others", title: "The Lives of Others", year: 2006, genres: ["Drama", "Thriller"], reason: "Beobachtung, Macht und moralische Veränderung", expectation: "präzise, menschlich", priority: "Hoch" },
        { id: "the-worst-person-in-the-world", title: "The Worst Person in the World", year: 2021, genres: ["Drama", "Romanze"], reason: "Unaufgeräumte Lebensentscheidungen", expectation: "lebendig, ambivalent", priority: "Hoch" }
    ];

    const requiredElements = {
        archive: document.querySelector("#film-archive"),
        featured: document.querySelector("#featured-films"),
        searchInput: document.querySelector("#film-search"),
        genreFilter: document.querySelector("#genre-filter"),
        sortSelect: document.querySelector("#archive-sort"),
        stats: {
            total: document.querySelector("#stat-total"),
            rated: document.querySelector("#stat-rated"),
            average: document.querySelector("#stat-average"),
            fiveStar: document.querySelector("#stat-five-star"),
            genre: document.querySelector("#stat-genre")
        },
        resetButton: document.querySelector("#reset-filters"),
        resultsCount: document.querySelector("#results-count"),
        noResults: document.querySelector("#no-results"),
        watchlistGroups: document.querySelector("#watchlist-groups"),
        picker: document.querySelector("#film-picker-result"),
        pickerSingleNote: document.querySelector("#pick-single-note"),
        pickerEmpty: document.querySelector("#picker-empty"),
        pickButton: document.querySelector("#pick-film"),
        pickToWatchlist: document.querySelector("#pick-to-watchlist"),
        dialog: document.querySelector(".film-dialog")
    };
    const requiredDialogSelectors = [
        ".dialog-close", "#film-dialog-title", ".dialog-year", ".dialog-genre", ".dialog-stars",
        ".dialog-rating-value", ".dialog-impression", ".dialog-rewatch-value", ".dialog-review-wrap",
        ".dialog-review", ".dialog-poster"
    ];
    const missingElements = Object.entries(requiredElements)
        .filter(([, element]) => !element)
        .map(([name]) => name);
    if (requiredElements.dialog) {
        requiredDialogSelectors.forEach((selector) => {
            if (!requiredElements.dialog.querySelector(selector)) missingElements.push(selector);
        });
    }
    Object.entries(requiredElements.stats || {}).forEach(([name, element]) => {
        if (!element) missingElements.push(`stat-${name}`);
    });
    if (missingElements.length) {
        console.error(`[Cody Cineast] Initialisierung abgebrochen. Erforderliche HTML-Elemente fehlen: ${missingElements.join(", ")}`);
        return;
    }

    const filmById = new Map(films.map((film) => [film.id, film]));
    const { archive, featured, searchInput, genreFilter, resetButton, resultsCount, noResults, watchlistGroups, dialog } = requiredElements;
    const archiveDefaults = {
        search: searchInput.defaultValue,
        genre: genreFilter.options[0]?.value ?? "",
        sort: requiredElements.sortSelect.options[0]?.value ?? ""
    };
    const closeButton = dialog.querySelector(".dialog-close");
    const returnButton = dialog.querySelector(".return-watchlist");
    const returnConfirmation = dialog.querySelector(".return-confirmation");
    const savedScroll = { y: 0, returnFocus: null };
    const storageKey = "cody-cineast.user-data.v1";
    const watchlistById = new Map(watchlist.map((film) => [film.id, film]));
    let recommendedId = null;
    let activeWatchlistFilters = new Set(["Alle"]);
    let userData = { version: 1, watchlist: {}, seen: {} };

    try {
        const stored = JSON.parse(window.localStorage.getItem(storageKey) || "null");
        if (stored?.version === 1 && stored.watchlist && typeof stored.watchlist === "object" && !Array.isArray(stored.watchlist)) {
            if (stored.seen && typeof stored.seen === "object" && !Array.isArray(stored.seen)) {
                for (const [id, value] of Object.entries(stored.seen)) {
                    if (watchlistById.has(id) && value && typeof value === "object") {
                        userData.seen[id] = { rating: typeof value.rating === "number" && value.rating >= 0.5 && value.rating <= 5 && value.rating * 2 % 1 === 0 ? value.rating : null, note: typeof value.note === "string" ? value.note.slice(0, 2000) : "" };
                    }
                }
            }
            for (const [id, value] of Object.entries(stored.watchlist)) {
                if (!watchlistById.has(id) || !value || typeof value !== "object") continue;
                const clean = {};
                if (["Hoch", "Mittel", "Niedrig"].includes(value.priority)) clean.priority = value.priority;
                if (typeof value.note === "string") clean.note = value.note.slice(0, 2000);
                if (Object.keys(clean).length) userData.watchlist[id] = clean;
            }
        }
    } catch (error) {
        console.warn("[Cody Cineast] Lokale Watchlist-Daten konnten nicht geladen werden.", error);
    }

    function saveUserData() {
        try {
            window.localStorage.setItem(storageKey, JSON.stringify(userData));
        } catch (error) {
            console.warn("[Cody Cineast] Änderungen gelten nur bis zum Schließen dieser Sitzung.", error);
        }
    }

    function watchlistValue(film, field) {
        return userData.watchlist[film.id]?.[field] ?? film[field] ?? "";
    }

    const escapeHTML = (value) => String(value).replace(/[&<>"']/g, (character) => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;"
    })[character]);

    function posterMarkup(film, { loading = "lazy", compact = false } = {}) {
        const poster = posterByFilmId.get(film.id);
        const accessibleName = `${film.title} (${film.year})`;
        const compactClass = compact ? " poster-compact" : "";
        if (!poster) {
            return `<figure class="poster poster-unavailable${compactClass}" role="img" aria-label="Kinoplakat zu ${escapeHTML(accessibleName)} derzeit nicht verfügbar">
                <span class="poster-fallback-title" aria-hidden="true">${escapeHTML(film.title)}</span>
                <span class="poster-fallback-label" aria-hidden="true">Poster derzeit nicht verfügbar</span>
            </figure>`;
        }
        return `<figure class="poster${compactClass}">
            <img class="poster-image" src="${escapeHTML(poster.image_url)}" alt="Filmplakat zu ${escapeHTML(accessibleName)}" loading="${loading}" decoding="async" width="500" height="750">
            <div class="poster-fallback" role="img" aria-label="Kinoplakat zu ${escapeHTML(accessibleName)} derzeit nicht verfügbar" hidden>
                <span class="poster-fallback-title" aria-hidden="true">${escapeHTML(film.title)}</span>
                <span class="poster-fallback-label" aria-hidden="true">Poster derzeit nicht verfügbar</span>
            </div>
        </figure>`;
    }

    function bindPosterFallbacks(container) {
        container.querySelectorAll(".poster-image:not([data-fallback-bound])").forEach((image) => {
            image.dataset.fallbackBound = "true";
            image.addEventListener("error", () => {
                image.hidden = true;
                const fallback = image.nextElementSibling;
                if (fallback) fallback.hidden = false;
            }, { once: true });
        });
    }

    function formatRating(rating) {
        return rating.toLocaleString("de-DE", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
    }

    function filmMarkup(film, isFavorite = false) {
        const hasRating = Number.isFinite(film.rating);
        const rating = hasRating ? formatRating(film.rating) : "";
        const classes = isFavorite ? "featured-card" : "film-card";
        const poster = posterMarkup(film, { loading: isFavorite ? "eager" : "lazy" });
        const stars = hasRating ? "★".repeat(Math.floor(film.rating)) + (film.rating % 1 ? "½" : "") + "☆".repeat(5 - Math.ceil(film.rating)) : "";
        const ratingMarkup = hasRating ? `<span class="score"><span aria-hidden="true">${stars}</span> <strong aria-label="Bewertung: ${rating} von 5">${rating}</strong></span>` : "<span class=\"unrated\">Noch nicht bewertet</span>";

        return `<article class="${classes}" data-film-id="${film.id}" tabindex="0" role="button" aria-haspopup="dialog" aria-label="Details zu ${escapeHTML(film.title)}">
            ${poster}
            <div class="film-copy">
                <p class="film-meta"><span>${film.year} · ${film.genres.map(escapeHTML).join(" · ")}</span>${ratingMarkup}</p>
                <h3>${escapeHTML(film.title)}</h3>
                <p class="film-impression">${escapeHTML(film.shortReview)}</p>
                ${film.isNewlySeen ? '<p class="newly-seen">Neu gesehen</p>' : `<p class="rewatch-status">Wiederanschauen: ${escapeHTML(film.rewatch)}</p>`}
            </div>
        </article>`;
    }

    function renderArchive() {
        const query = normalize(searchInput.value.trim());
        const selectedGenre = genreFilter.value;
        const terms = query ? query.split(/\s+/) : [];
        const archiveFilms = getArchiveFilms();
        let matches = archiveFilms.filter((film) => {
            const searchable = normalize(`${film.title} ${film.year} ${film.genres.join(" ")} ${film.shortReview}`);
            return terms.every((term) => searchable.includes(term)) && (!selectedGenre || film.genres.includes(selectedGenre));
        });
        updateArchiveInsights(archiveFilms, matches);
        const originalOrder = new Map(archiveFilms.map((film, index) => [film.id, index]));
        const compareRating = (direction) => (a, b) => {
            const aRated = Number.isFinite(a.rating);
            const bRated = Number.isFinite(b.rating);
            if (aRated !== bRated) return aRated ? -1 : 1;
            return aRated ? (a.rating - b.rating) * direction : 0;
        };
        const comparators = {
            title: (a, b) => a.title.localeCompare(b.title, "de"),
            newest: (a, b) => b.year - a.year,
            oldest: (a, b) => a.year - b.year,
            "rating-high": compareRating(-1),
            "rating-low": compareRating(1)
        };
        const comparator = comparators[requiredElements.sortSelect.value];
        if (comparator) matches = [...matches].sort((a, b) => comparator(a, b) || originalOrder.get(a.id) - originalOrder.get(b.id));

        archive.innerHTML = matches.map((film) => filmMarkup(film)).join("");
        bindPosterFallbacks(archive);
        resultsCount.textContent = `${matches.length} ${matches.length === 1 ? "Film gefunden" : "Filme gefunden"}`;
        noResults.hidden = matches.length > 0;
        resetButton.disabled = searchInput.value === archiveDefaults.search
            && genreFilter.value === archiveDefaults.genre
            && requiredElements.sortSelect.value === archiveDefaults.sort;
    }

    function getArchiveFilms() {
        const newFilms = Object.entries(userData.seen).map(([id, seen]) => {
            const source = watchlistById.get(id);
            return { ...source, rating: seen.rating, shortReview: seen.note || "", rewatch: "Nicht festgelegt", isNewlySeen: true };
        }).filter((film) => film.title);
        return [...films, ...newFilms];
    }

    function updateArchiveInsights(archiveFilms, filteredFilms) {
        const rated = archiveFilms.filter((film) => Number.isFinite(film.rating));
        requiredElements.stats.total.textContent = String(archiveFilms.length);
        requiredElements.stats.rated.textContent = String(rated.length);
        requiredElements.stats.average.textContent = rated.length
            ? `${(rated.reduce((total, film) => total + film.rating, 0) / rated.length).toLocaleString("de-DE", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} / 5`
            : "—";
        requiredElements.stats.fiveStar.textContent = String(rated.filter((film) => film.rating === 5).length);
        const genreCounts = new Map();
        filteredFilms.forEach((film) => film.genres.forEach((genre) => genreCounts.set(genre, (genreCounts.get(genre) || 0) + 1)));
        const mostCommon = [...genreCounts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "de"))[0]?.[0];
        requiredElements.stats.genre.textContent = mostCommon || "—";
    }

    function normalize(value) {
        return value.toLocaleLowerCase("de-DE").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
    }

    function renderWatchlist() {
        watchlistGroups.replaceChildren();
        const available = watchlist.filter((film) => !userData.seen[film.id]);
        const priorities = ["Hoch", "Mittel", "Niedrig"];
        const counts = Object.fromEntries(priorities.map((priority) => [priority, available.filter((film) => watchlistValue(film, "priority") === priority).length]));
        document.querySelectorAll("#watchlist-filters [data-priority-filter]").forEach((button) => {
            const filter = button.dataset.priorityFilter;
            const count = filter === "Alle" ? available.length : counts[filter];
            button.querySelector("span").textContent = count;
            button.setAttribute("aria-pressed", String(activeWatchlistFilters.has(filter)));
        });
        const visiblePriorities = activeWatchlistFilters.has("Alle") ? priorities : priorities.filter((priority) => activeWatchlistFilters.has(priority));
        visiblePriorities.forEach((priority) => {
            const entries = available.filter((film) => watchlistValue(film, "priority") === priority);
            if (!entries.length) return;
            const group = document.createElement("section");
            group.className = "watchlist-group";
            group.setAttribute("aria-labelledby", `watchlist-${priority.toLowerCase()}-title`);
            const heading = priority === "Hoch" ? "Hohe" : priority === "Mittel" ? "Mittlere" : "Niedrige";
            group.innerHTML = `<h3 id="watchlist-${priority.toLowerCase()}-title">${heading} Priorität <span>${entries.length} Filme</span></h3>
                <ul>${entries.map((film) => `<li class="watchlist-item" data-watchlist-id="${film.id}" tabindex="-1">
                    ${posterMarkup(film, { compact: true })}
                    <div class="watchlist-item-copy">
                        <div class="watchlist-film-heading"><h4>${escapeHTML(film.title)}</h4><span>${film.year} · ${film.genres.map(escapeHTML).join(" · ")}</span></div>
                        <span class="watchlist-priority-badge" data-priority="${escapeHTML(watchlistValue(film, "priority"))}">${escapeHTML(watchlistValue(film, "priority"))}</span>
                        <p><strong>Warum:</strong> ${escapeHTML(film.reason)}</p>
                        <p><strong>Erwartung:</strong> ${escapeHTML(film.expectation)}</p>
                        <details class="watchlist-edit"><summary>Eintrag bearbeiten</summary>
                            <label>Priorität<select class="watchlist-priority" aria-label="Priorität für ${escapeHTML(film.title)}"><option value="Hoch" ${watchlistValue(film, "priority") === "Hoch" ? "selected" : ""}>Hoch</option><option value="Mittel" ${watchlistValue(film, "priority") === "Mittel" ? "selected" : ""}>Mittel</option><option value="Niedrig" ${watchlistValue(film, "priority") === "Niedrig" ? "selected" : ""}>Niedrig</option></select></label>
                            <label>Persönliche Notiz<textarea class="watchlist-note" rows="2" maxlength="2000" placeholder="Notiz hinzufügen …">${escapeHTML(watchlistValue(film, "note"))}</textarea></label>
                            <button class="watchlist-note-clear" type="button" ${watchlistValue(film, "note") ? "" : "hidden"}>Notiz löschen</button>
                        </details>
                        <button class="mark-seen" type="button" data-seen-id="${film.id}">Als gesehen markieren</button>
                    </div>
                </li>`).join("")}</ul>`;
            watchlistGroups.append(group);
            bindPosterFallbacks(group);
        });
        document.querySelector("#watchlist-filter-empty").hidden = visiblePriorities.some((priority) => counts[priority] > 0);
        if (recommendedId && !watchlist.some((film) => film.id === recommendedId && !userData.seen[film.id])) {
            recommendedId = null;
            requiredElements.picker.hidden = true;
            requiredElements.pickerEmpty.hidden = watchlist.some((film) => !userData.seen[film.id]);
            requiredElements.pickButton.textContent = "Überrasch mich";
            requiredElements.pickButton.disabled = false;
            requiredElements.pickButton.hidden = false;
            requiredElements.pickerSingleNote.hidden = true;
        } else if (recommendedId) {
            const hasAlternative = available.length > 1;
            requiredElements.pickButton.hidden = !hasAlternative;
            requiredElements.pickerSingleNote.hidden = hasAlternative;
        }
    }

    document.querySelector("#watchlist-filters").addEventListener("click", (event) => {
        const button = event.target.closest("[data-priority-filter]");
        if (!button) return;
        const filter = button.dataset.priorityFilter;
        if (filter === "Alle") {
            activeWatchlistFilters = new Set(["Alle"]);
        } else {
            activeWatchlistFilters.delete("Alle");
            if (activeWatchlistFilters.has(filter)) activeWatchlistFilters.delete(filter);
            else activeWatchlistFilters.add(filter);
            if (!activeWatchlistFilters.size || ["Hoch", "Mittel", "Niedrig"].every((priority) => activeWatchlistFilters.has(priority))) {
                activeWatchlistFilters = new Set(["Alle"]);
            }
        }
        renderWatchlist();
    });

    function chooseFilm() {
        const available = watchlist.filter((film) => !userData.seen[film.id]);
        if (!available.length) {
            recommendedId = null;
            requiredElements.picker.hidden = true;
            requiredElements.pickerEmpty.hidden = false;
            requiredElements.pickButton.textContent = "Überrasch mich";
            requiredElements.pickButton.disabled = false;
            requiredElements.pickButton.hidden = false;
            requiredElements.pickerSingleNote.hidden = true;
            return;
        }
        const options = available.length > 1 ? available.filter((film) => film.id !== recommendedId) : available;
        const film = options[Math.floor(Math.random() * options.length)];
        recommendedId = film.id;
        requiredElements.picker.hidden = false;
        requiredElements.pickerEmpty.hidden = true;
        const hasAlternative = available.length > 1;
        requiredElements.pickButton.textContent = "Andere Empfehlung";
        requiredElements.pickButton.hidden = !hasAlternative;
        requiredElements.pickerSingleNote.hidden = hasAlternative;
        document.querySelector("#picked-title").textContent = film.title;
        const pickedPoster = document.querySelector("#picked-poster");
        pickedPoster.innerHTML = posterMarkup(film, { compact: true });
        bindPosterFallbacks(pickedPoster);
        document.querySelector("#picked-meta").textContent = `${film.year} · ${film.genres.join(" · ")}`;
        document.querySelector("#picked-priority").textContent = `Priorität: ${watchlistValue(film, "priority")}`;
        document.querySelector("#picked-reason").textContent = film.reason;
        document.querySelector("#picked-expectation").textContent = film.expectation;
        requiredElements.pickToWatchlist.hidden = false;
    }

    function openDetails(card) {
        const id = card.dataset.filmId;
        dialog.dataset.filmId = id;
        const film = filmById.get(id) || (() => {
            const source = watchlistById.get(id);
            const seen = userData.seen[id];
            return source && seen ? { ...source, rating: seen.rating, shortReview: seen.note || "", rewatch: "Nicht festgelegt" } : null;
        })();
        if (!film) return;
        const review = [...document.querySelectorAll(".review-card[data-film-id]")]
            .find((card) => card.dataset.filmId === film.id);
        dialog.querySelector("#film-dialog-title").textContent = film.title;
        dialog.querySelector(".dialog-year").textContent = String(film.year);
        dialog.querySelector(".dialog-genre").textContent = film.genres.join(" · ");
        dialog.querySelector(".dialog-stars").textContent = Number.isFinite(film.rating) ? "★".repeat(Math.floor(film.rating)) + (film.rating % 1 ? "½" : "") + "☆".repeat(5 - Math.ceil(film.rating)) : "";
        dialog.querySelector(".dialog-rating-value").textContent = Number.isFinite(film.rating) ? `${formatRating(film.rating)} von 5` : "Noch nicht bewertet";
        dialog.querySelector(".dialog-impression").textContent = film.shortReview;
        dialog.querySelector(".dialog-rewatch-value").textContent = film.rewatch;
        dialog.querySelector(".dialog-review-wrap").hidden = !review;
        dialog.querySelector(".dialog-review").textContent = review?.querySelector(".review-body")?.textContent.trim() || "";
        const detailPoster = dialog.querySelector(".dialog-poster");
        detailPoster.innerHTML = posterMarkup(film);
        bindPosterFallbacks(detailPoster);
        returnButton.hidden = !userData.seen[id];
        returnConfirmation.hidden = true;
        savedScroll.returnFocus = card;
        savedScroll.y = window.scrollY;
        document.body.classList.add("dialog-open");
        document.body.style.position = "fixed";
        document.body.style.top = `-${savedScroll.y}px`;
        document.body.style.width = "100%";
        dialog.showModal();
        closeButton.focus();
    }

    function bindFilmCards() {
        featured.querySelectorAll(".featured-card").forEach((card) => {
            card.addEventListener("click", () => openDetails(card));
            card.addEventListener("keydown", (event) => {
                if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    openDetails(card);
                }
            });
        });
        archive.addEventListener("click", (event) => {
            const card = event.target.closest(".film-card");
            if (card && archive.contains(card)) openDetails(card);
        });
        archive.addEventListener("keydown", (event) => {
            const card = event.target.closest(".film-card");
            if (card && archive.contains(card) && (event.key === "Enter" || event.key === " ")) {
                event.preventDefault();
                openDetails(card);
            }
        });
    }

    function closeDetails() {
        document.body.classList.remove("dialog-open");
        document.body.style.position = "";
        document.body.style.top = "";
        document.body.style.width = "";
        window.scrollTo(0, savedScroll.y);
        savedScroll.returnFocus?.focus();
    }

    const genres = [...new Set([...films, ...watchlist].flatMap((film) => film.genres))].sort((a, b) => a.localeCompare(b, "de"));
    genres.forEach((genre) => {
        const option = document.createElement("option");
        option.value = genre;
        option.textContent = genre;
        genreFilter.append(option);
    });

    featured.innerHTML = films.filter((film) => film.favorite).map((film) => filmMarkup(film, true)).join("");
    bindPosterFallbacks(featured);
    renderArchive();
    renderWatchlist();
    requiredElements.pickButton.addEventListener("click", chooseFilm);
    requiredElements.pickToWatchlist.addEventListener("click", () => {
        if (!recommendedId) return;
        activeWatchlistFilters = new Set(["Alle"]);
        renderWatchlist();
        const target = watchlistGroups.querySelector(`[data-watchlist-id="${recommendedId}"]`);
        if (!target) return;
        target.scrollIntoView({ behavior: "smooth", block: "center" });
        target.focus({ preventScroll: true });
        target.style.outline = "2px solid var(--muted-brass)";
        target.style.outlineOffset = "3px";
        window.setTimeout(() => {
            target.style.outline = "";
            target.style.outlineOffset = "";
        }, 1800);
    });
    const seenDialog = document.querySelector(".seen-dialog");
    const seenForm = seenDialog.querySelector(".seen-form");
    const seenRating = seenDialog.querySelector(".seen-rating");
    const seenNote = seenDialog.querySelector(".seen-note");
    let pendingSeenFilm = null;
    for (let rating = 0.5; rating <= 5; rating += 0.5) {
        const option = document.createElement("option");
        option.value = String(rating);
        option.textContent = `${formatRating(rating)} Sterne`;
        seenRating.append(option);
    }
    watchlistGroups.addEventListener("click", (event) => {
        const button = event.target.closest(".mark-seen");
        if (!button) return;
        pendingSeenFilm = watchlistById.get(button.dataset.seenId);
        if (!pendingSeenFilm) return;
        seenDialog.querySelector("#seen-dialog-title").textContent = pendingSeenFilm.title;
        seenDialog.querySelector(".seen-meta").textContent = `${pendingSeenFilm.year} · ${pendingSeenFilm.genres.join(" · ")}`;
        seenForm.reset();
        seenDialog.showModal();
    });
    seenDialog.querySelectorAll(".seen-cancel").forEach((button) => button.addEventListener("click", () => seenDialog.close()));
    seenDialog.addEventListener("click", (event) => { if (event.target === seenDialog) seenDialog.close(); });
    seenForm.addEventListener("submit", (event) => {
        event.preventDefault();
        if (!pendingSeenFilm) return;
        const rawRating = seenRating.value;
        const rating = rawRating ? Number(rawRating) : null;
        userData.seen[pendingSeenFilm.id] = { rating, note: seenNote.value.trim().slice(0, 2000) };
        saveUserData();
        renderWatchlist();
        seenDialog.close();
        pendingSeenFilm = null;
    });
    bindFilmCards();
    watchlistGroups.addEventListener("change", (event) => {
        if (!event.target.matches(".watchlist-priority")) return;
        const item = event.target.closest("[data-watchlist-id]");
        const film = watchlistById.get(item?.dataset.watchlistId);
        if (!film) return;
        userData.watchlist[film.id] ??= {};
        if (event.target.value === film.priority) delete userData.watchlist[film.id].priority;
        else userData.watchlist[film.id].priority = event.target.value;
        if (!Object.keys(userData.watchlist[film.id]).length) delete userData.watchlist[film.id];
        saveUserData();
        renderWatchlist();
    });
    watchlistGroups.addEventListener("input", (event) => {
        if (!event.target.matches(".watchlist-note")) return;
        const id = event.target.closest("[data-watchlist-id]")?.dataset.watchlistId;
        if (!watchlistById.has(id)) return;
        userData.watchlist[id] ??= {};
        const note = event.target.value.slice(0, 2000);
        if (note) userData.watchlist[id].note = note;
        else delete userData.watchlist[id].note;
        if (!Object.keys(userData.watchlist[id]).length) delete userData.watchlist[id];
        saveUserData();
        const clearButton = event.target.closest(".watchlist-edit")?.querySelector(".watchlist-note-clear");
        if (clearButton) clearButton.hidden = !note;
    });
    watchlistGroups.addEventListener("click", (event) => {
        if (!event.target.matches(".watchlist-note-clear")) return;
        const item = event.target.closest("[data-watchlist-id]");
        const field = item?.querySelector(".watchlist-note");
        if (field) {
            field.value = "";
            field.dispatchEvent(new Event("input", { bubbles: true }));
            field.focus();
        }
    });
    searchInput.addEventListener("input", renderArchive);
    genreFilter.addEventListener("change", renderArchive);
    requiredElements.sortSelect.addEventListener("change", renderArchive);
    resetButton.addEventListener("click", () => {
        searchInput.value = archiveDefaults.search;
        genreFilter.value = archiveDefaults.genre;
        requiredElements.sortSelect.value = archiveDefaults.sort;
        renderArchive();
        searchInput.focus();
    });
    closeButton.addEventListener("click", () => dialog.close());
    dialog.addEventListener("click", (event) => {
        if (event.target === dialog) dialog.close();
    });
    dialog.addEventListener("close", closeDetails);
    returnButton.addEventListener("click", () => { returnConfirmation.hidden = false; dialog.querySelector(".return-cancel").focus(); });
    dialog.querySelector(".return-cancel").addEventListener("click", () => { returnConfirmation.hidden = true; returnButton.focus(); });
    dialog.querySelector(".return-confirm").addEventListener("click", () => {
        const id = dialog.dataset.filmId;
        if (!userData.seen[id] || !watchlistById.has(id)) return;
        delete userData.seen[id];
        saveUserData();
        renderWatchlist();
        renderArchive();
        savedScroll.returnFocus = watchlistGroups.querySelector(`[data-watchlist-id="${id}"] .watchlist-edit summary`);
        dialog.close();
    });

    const sections = document.querySelectorAll("main section[id]");
    const navLinks = document.querySelectorAll(".nav-links a");
    if ("IntersectionObserver" in window) {
        const sectionObserver = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (!entry.isIntersecting) return;
                navLinks.forEach((link) => {
                    if (link.hash === `#${entry.target.id}`) link.setAttribute("aria-current", "location");
                    else link.removeAttribute("aria-current");
                });
            });
        }, { rootMargin: "-25% 0px -60% 0px" });
        sections.forEach((section) => sectionObserver.observe(section));

        if (!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
            const headingObserver = new IntersectionObserver((entries, observer) => {
                entries.forEach((entry) => {
                    if (!entry.isIntersecting) return;
                    entry.target.classList.add("is-entered");
                    observer.unobserve(entry.target);
                });
            }, { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });
            document.querySelectorAll(".section-heading").forEach((heading) => headingObserver.observe(heading));
        }
    }

    const progressLine = document.querySelector(".reading-progress");
    if (progressLine) {
        let progressFrame = 0;
        const updateProgress = () => {
            progressFrame = 0;
            const scrollableHeight = document.documentElement.scrollHeight - window.innerHeight;
            const progress = scrollableHeight > 0 ? Math.min(window.scrollY / scrollableHeight, 1) : 0;
            progressLine.style.transform = `scaleX(${progress})`;
        };
        window.addEventListener("scroll", () => {
            if (!progressFrame) progressFrame = window.requestAnimationFrame(updateProgress);
        }, { passive: true });
        updateProgress();
    }
})();
