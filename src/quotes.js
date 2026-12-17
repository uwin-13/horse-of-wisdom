// One line of wisdom after each transformation.
// Q[id] = [text, author, credit, paraphrase, themes]
//   text        the words, typeset (curly quotes, “…”); the page adds the outer quotation marks
//   credit      short work and section, then ", trans. X" for a translation
//   paraphrase  1 = a paraphrase, shown as "after <author>" with no quotation marks; 0 = the source’s words
//   themes      tags from THEMES, used by pickQuote to suit the quote to the film just shown
// Every quote was checked against its source by a separate fact-checker. docs/quote-sources.md lists, per id,
// the work, section, translator, the link where the words were found, and the verification status.
// test/check_quotes.mjs checks this file against that document.
export const THEMES = ['time', 'death', 'self', 'memory', 'sky', 'water', 'animal', 'attention', 'silence', 'wonder', 'solitude', 'change', 'dream', 'love', 'light', 'nature', 'knowledge'];
export const Q = {
  // ---- the first collection
  sisyphus: ['One must imagine Sisyphus happy.', 'Albert Camus', 'The Myth of Sisyphus, trans. O’Brien', 0, ['self', 'change']],
  unexamined: ['The unexamined life is not worth living.', 'Socrates', 'Plato, Apology, 38a, trans. Jowett', 0, ['self', 'knowledge']],
  chaos: ['One must still have chaos in one, to give birth to a dancing star.', 'Friedrich Nietzsche', 'Thus Spake Zarathustra, Prologue 5, trans. Common', 0, ['self', 'sky', 'change']],
  become: ['Become what thou art!', 'Friedrich Nietzsche', 'Thus Spake Zarathustra, IV, trans. Common', 0, ['self', 'change']],
  morningstar: ['There is more day to dawn. The sun is but a morning star.', 'Henry David Thoreau', 'Walden, Conclusion', 0, ['light', 'sky', 'time']],
  stream: ['Time is but the stream I go a-fishing in.', 'Henry David Thoreau', 'Walden', 0, ['time', 'water']],
  drummer: ['If a man does not keep pace with his companions, perhaps it is because he hears a different drummer.', 'Henry David Thoreau', 'Walden, Conclusion', 0, ['self', 'solitude']],
  truth: ['Rather than love, than money, than fame, give me truth.', 'Henry David Thoreau', 'Walden, Conclusion', 0, ['knowledge', 'love']],
  freeman: ['A free man thinks of death least of all things.', 'Baruch Spinoza', 'Ethics, IV, Prop. 67, trans. Elwes', 0, ['death', 'self']],
  rare: ['All things excellent are as difficult as they are rare.', 'Baruch Spinoza', 'Ethics, the last line, trans. Elwes', 0, ['knowledge', 'attention']],
  notevent: ['Death is not an event of life. Death is not lived through.', 'Ludwig Wittgenstein', 'Tractatus, 6.4311, trans. Ogden', 0, ['death', 'time']],
  departure: ['The hour of departure has arrived, and we go our ways.', 'Socrates', 'Plato, Apology, 42a, trans. Jowett', 0, ['death', 'time', 'change']],
  learning: ['Learning without thought is labour lost; thought without learning is perilous.', 'Confucius', 'Analects, II.15, trans. Legge', 0, ['knowledge', 'attention']],
  whattime: ['What then is time? If no one asks me, I know.', 'Augustine of Hippo', 'Confessions, XI.14, trans. Pusey', 0, ['time', 'knowledge']],
  river: ['No one steps into the same river twice.', 'Heraclitus', 'fragment B91', 1, ['water', 'change', 'time']],
  backwards: ['Life can only be understood backwards, but it must be lived forwards.', 'Søren Kierkegaard', 'his journals, 1843', 1, ['time', 'memory', 'knowledge']],
  butterfly: ['I do not know whether I was then a man dreaming I was a butterfly, or whether I am now a butterfly dreaming I am a man.', 'Zhuangzi', 'Chuang Tzu, ch. 2, trans. Giles', 0, ['dream', 'self', 'animal']],
  knowself: ['He who knows other men is discerning; he who knows himself is intelligent.', 'Laozi', 'Tao Te Ching, 33, trans. Legge', 0, ['self', 'knowledge']],
  step: ['The journey of a thousand li commenced with a single step.', 'Laozi', 'Tao Te Ching, 64, trans. Legge', 0, ['change', 'time']],
  softest: ['The softest thing in the world dashes against and overcomes the hardest.', 'Laozi', 'Tao Te Ching, 43, trans. Legge', 0, ['nature', 'water', 'change']],
  water: ['The highest excellence is like that of water.', 'Laozi', 'Tao Te Ching, 8, trans. Legge', 0, ['water', 'nature']],
  muddy: ['Let it be still, and it will gradually become clear.', 'Laozi', 'on muddy water, Tao Te Ching, 15, trans. Legge', 0, ['silence', 'water', 'attention']],
  demandnot: ['Demand not that events should happen as you wish; but wish them to happen as they do happen.', 'Epictetus', 'Enchiridion, 8, trans. Higginson', 0, ['change', 'self']],
  views: ['Men are disturbed not by things, but by the views which they take of things.', 'Epictetus', 'Enchiridion, 5, trans. Higginson', 0, ['self', 'attention']],
  wretched: ['Nothing is wretched, but thinking makes it so.', 'Boethius', 'The Consolation of Philosophy, II, trans. James', 0, ['self', 'knowledge']],
  spaces: ['The eternal silence of these infinite spaces frightens me.', 'Blaise Pascal', 'Pensées, 206, trans. Trotter', 0, ['silence', 'sky', 'wonder']],
  reed: ['Man is but a reed, the most feeble thing in nature; but he is a thinking reed.', 'Blaise Pascal', 'Pensées, 347, trans. Trotter', 0, ['nature', 'self', 'knowledge']],
  heart: ['The heart has its reasons, which reason does not know.', 'Blaise Pascal', 'Pensées, 277, trans. Trotter', 0, ['love', 'knowledge']],
  chamber: ['All the unhappiness of men arises from one single fact, that they cannot stay quietly in their own chamber.', 'Blaise Pascal', 'Pensées, 139, trans. Trotter', 0, ['solitude', 'silence']],
  whole: ['For love is the desire of the whole, and the pursuit of the whole is called love.', 'Aristophanes', 'in Plato, Symposium, trans. Jowett', 0, ['love']],
  attention: ['Attention is the rarest and purest form of generosity.', 'Simone Weil', 'letter to Joë Bousquet, 1942', 0, ['attention', 'love']],
  wonder: ['Wonder is the feeling of a philosopher, and philosophy begins in wonder.', 'Socrates', 'Plato, Theaetetus, 155d, trans. Jowett', 0, ['wonder', 'knowledge']],
  swallow: ['One swallow or one fine day does not make a spring.', 'Aristotle', 'Nicomachean Ethics, I.7, trans. Peters', 0, ['nature', 'animal', 'time']],
  something: ['Why does something exist rather than nothing?', 'Gottfried Wilhelm Leibniz', 'Principles of Nature and Grace, 7, trans. Latta', 0, ['wonder', 'knowledge']],
  fromnothing: ['Nothing from nothing ever yet was born.', 'Lucretius', 'On the Nature of Things, I, trans. Leonard', 0, ['nature', 'change']],
  starry: ['The starry heavens above and the moral law within.', 'Immanuel Kant', 'Critique of Practical Reason, Conclusion, trans. Abbott', 0, ['sky', 'wonder', 'self']],
  trust: ['Trust thyself: every heart vibrates to that iron string.', 'Ralph Waldo Emerson', 'Self-Reliance', 0, ['self']],
  ubuntu: ['I am because we are; and since we are, therefore I am.', 'John Mbiti', 'African Religions and Philosophy, ch. 10', 0, ['self', 'love']],
  whitehorse: ['A white horse is not a horse.', 'Gongsun Long', 'White Horse Dialogue', 0, ['animal', 'knowledge']],
  horsegods: ['If horses had hands, horses would draw their gods in the likeness of horses.', 'Xenophanes', 'fragment B15', 1, ['animal', 'self', 'knowledge']],
  hoofs: ['Horses can with their hoofs tread on the hoarfrost and snow.', 'Zhuangzi', 'Horses’ Hoofs, trans. Legge', 0, ['animal', 'nature']],
  afterrace: ['As a horse after a race, look not for applause and commendation.', 'Marcus Aurelius', 'Meditations, V.6', 1, ['animal', 'self']],
  handsome: ['If a horse should be elated, and say, ‘I am handsome,’ it might be endurable.', 'Epictetus', 'Enchiridion, 6, trans. Higginson', 0, ['animal', 'self']],
  darius: ['Darius, aided by the excellence of his horse, got possession of the kingdom of Persia.', 'Herodotus', 'Histories, III.88', 1, ['animal', 'change']],
  // ---- added in v3
  r1l0_heraclitus_soul: ['You will not find the boundaries of soul by travelling in any direction, so deep is the measure of it.', 'Heraclitus', 'fragment 71, trans. Burnet', 0, ['self', 'knowledge']],
  r1l0_marcus_stars: ['Look round at the courses of the stars, as if thou wert going along with them.', 'Marcus Aurelius', 'Meditations, VII.47, trans. Long', 0, ['sky', 'attention']],
  r1l0_marcus_forget: ['Near is thy forgetfulness of all things; and near the forgetfulness of thee by all.', 'Marcus Aurelius', 'Meditations, VII.21, trans. Long', 0, ['death', 'memory']],
  r1l0_seneca_dieeveryday: ['We do not suddenly fall on death, but advance towards it by slight degrees; we die every day.', 'Seneca', 'Letters to Lucilius, 24, trans. Gummere', 0, ['death', 'time']],
  r1l0_montaigne_cat: ['When I play with my cat who knows whether I do not make her more sport than she makes me?', 'Michel de Montaigne', 'Essays, II.12, trans. Cotton', 0, ['animal', 'self']],
  r1l0_augustine_palaces: ['I come to the fields and spacious palaces of my memory, where are the treasures of innumerable images.', 'Augustine of Hippo', 'Confessions, X.8, trans. Pusey', 0, ['memory']],
  r1l0_augustine_riddle: ['I became a great riddle to myself, and I asked my soul, why she was so sad.', 'Augustine of Hippo', 'Confessions, IV.4, trans. Pusey', 0, ['self']],
  r1l0_hume_catchmyself: ['I never can catch myself at any time without a perception, and never can observe any thing but the perception.', 'David Hume', 'A Treatise of Human Nature, I.4.6', 0, ['self', 'attention']],
  r1l0_zhuangzi_mirror: ['The perfect man employs his mind as a mirror. It grasps nothing: it refuses nothing. It receives, but does not keep.', 'Zhuangzi', 'Chuang Tzu, ch. 7, trans. Giles', 0, ['attention', 'self']],
  r1l0_zhuangzi_delusion: ['How do I know that love of life is not a delusion after all?', 'Zhuangzi', 'Chuang Tzu, ch. 2, trans. Giles', 0, ['death', 'knowledge']],
  r1l0_confucius_stream: ['Hasting away like this, day and night, without stop!', 'Confucius', 'Analects, IX.16, trans. Lyall', 0, ['time', 'water']],
  r1l0_kabir_fish: ['I laugh when I hear that the fish in the water is thirsty.', 'Kabir', 'Songs of Kabir, 43, trans. Tagore', 0, ['water', 'animal', 'self']],
  r1l0_dogen_oneside: ['When one side is illuminated, the other side remains in darkness.', 'Dōgen', 'Shōbōgenzō, Genjōkōan, trans. Tanahashi', 0, ['light', 'knowledge']],
  r1l0_browne_flame: ['Life is a pure flame, and we live by an invisible sun within us.', 'Thomas Browne', 'Urn-Burial, ch. 5', 0, ['light', 'self']],
  r1l1_whitman_silence: ['In the mystical moist night-air, and from time to time, / Look’d up in perfect silence at the stars.', 'Walt Whitman', 'When I Heard the Learn’d Astronomer', 0, ['silence', 'sky']],
  r1l1_dickinson_brain: ['The brain is wider than the sky, / For, put them side by side, / The one the other will include / With ease, and you beside.', 'Emily Dickinson', 'The Brain', 0, ['self', 'sky']],
  r1l1_dickinson_slant: ['There’s a certain slant of light, / On winter afternoons, / That oppresses, like the weight / Of cathedral tunes.', 'Emily Dickinson', 'There’s a certain slant of light', 0, ['light']],
  r1l1_blake_eternity: ['Eternity is in love with the productions of time.', 'William Blake', 'Proverbs of Hell', 0, ['time', 'love']],
  r1l1_keats_sparrow: ['If a Sparrow come before my Window, I take part in its existence and pick about the gravel.', 'John Keats', 'letter to Benjamin Bailey, 1817', 0, ['animal', 'attention']],
  r1l1_hopkins_mountains: ['O the mind, mind has mountains; cliffs of fall / Frightful, sheer, no-man-fathomed.', 'Gerard Manley Hopkins', 'No worst, there is none', 0, ['self']],
  r1l1_tagore_road: ['I am like the road in the night listening to the footfalls of its memories in silence.', 'Rabindranath Tagore', 'Stray Birds, 182', 0, ['memory', 'silence']],
  r1l1_tagore_lamp: ['The night’s silence, like a deep lamp, is burning with the light of its milky way.', 'Rabindranath Tagore', 'Stray Birds, 251', 0, ['silence', 'sky']],
  r1l1_kabir_moon: ['The moon shines in my body, but my blind eyes cannot see it: / The moon is within me, and so is the sun.', 'Kabir', 'Songs of Kabir, 6, trans. Tagore', 0, ['sky', 'self']],
  r1l1_sappho_pleiades: ['The moon has set, and the Pleiades; it is midnight, the time is going by, and I sleep alone.', 'Sappho', 'fragment 52, trans. Wharton', 0, ['solitude', 'time', 'sky']],
  r1l1_dante_love: ['The Love which moves the sun and the other stars.', 'Dante Alighieri', 'Paradiso, XXXIII, trans. Longfellow', 0, ['love', 'sky']],
  r1l1_dante_stars: ['Thence we came forth to rebehold the stars.', 'Dante Alighieri', 'Inferno, XXXIV, trans. Longfellow', 0, ['sky', 'change']],
  r1l1_leopardi_shipwreck: ['Thus wandering my thought in this immensity / Is drowned; and sweet to me is shipwreck on this sea.', 'Giacomo Leopardi', 'The Infinite, trans. Townsend', 0, ['self', 'wonder']],
  r1l1_bai_juyi_moonsteps: ['Alone drinking, alone singing my songs / I do not notice that the moon is level with the steps.', 'Bai Juyi', 'Planting Flowers on the Eastern Embankment, trans. Waley', 0, ['solitude', 'time', 'attention']],
  r1l1_yangdi_wave: ['Suddenly a wave carries the moon away / And the tidal water comes with its freight of stars.', 'Emperor Yang of Sui', 'Flowers and Moonlight on the Spring River, trans. Waley', 0, ['water', 'sky']],
  r1l1_tzuyeh_moonlight: ['All night I could not sleep / Because of the moonlight on my bed. / I kept on hearing a voice calling: / Out of Nowhere, Nothing answered ‘yes.’', 'Lady Midnight (Zi Ye)', 'Tzŭ-yeh Songs, 2, trans. Waley', 0, ['silence', 'sky', 'solitude']],
  r1l1_mandelstam_windowglass: ['My breath, my warmth lay already down / On the window glass of eternity.', 'Osip Mandelstam', 'Stone, 1909, trans. Smirnov', 0, ['time', 'self']],
  r1l1_akhmatova_whitestone: ['Like a white stone deep in a draw-well lying, / As hard and clear, a memory lies in me.', 'Anna Akhmatova', 'Like a White Stone, trans. Deutsch and Yarmolinsky', 0, ['memory', 'water']],
  r1l1_rilke_whoeverdies: ['Whoever dies somewhere in the world / Dies without cause in the world / Looks at me.', 'Rainer Maria Rilke', 'Silent Hour, trans. Lemont', 0, ['death']],
  r1l1_pessoa_stars: ['Shall that of me that now contains the stars / Be by the very contained stars survived?', 'Fernando Pessoa', '35 Sonnets, VII', 0, ['death', 'sky', 'self']],
  r1l1_pessoa_heartasleep: ['As to a child, I talked my heart asleep / With empty promise of the coming day.', 'Fernando Pessoa', '35 Sonnets, X', 0, ['self']],
  r1l1_transtromer_parachute: ['Waking up is a parachute jump from dreams.', 'Tomas Tranströmer', 'Prelude, 1954', 0, ['dream']],
  r1l1_basho_journey: ['On a journey, ill, / and over fields all withered, dreams / go wandering still.', 'Matsuo Bashō', 'death poem, 1694, trans. Henderson', 0, ['death', 'dream']],
  'r1l2_wisdom-woe': ['There is a wisdom that is woe; but there is a woe that is madness.', 'Herman Melville', 'Moby-Dick, ch. 96', 0, ['knowledge']],
  'r1l2_too-conscious': ['I swear, gentlemen, that to be too conscious is an illness—a real thorough-going illness.', 'Fyodor Dostoevsky', 'Notes from Underground, I.2, trans. Garnett', 0, ['self', 'attention']],
  'r1l2_whole-moment': ['My God, a whole moment of happiness! Is that too little for the whole of a man’s life?', 'Fyodor Dostoevsky', 'White Nights, trans. Garnett', 0, ['time', 'love']],
  'r1l2_smell-and-taste': ['The smell and taste of things remain poised a long time, like souls.', 'Marcel Proust', 'Swann’s Way, trans. Scott Moncrieff', 0, ['memory']],
  'r1l2_fugitive-years': ['Remembrance of a particular form is but regret for a particular moment; and houses, roads, avenues are as fugitive, alas, as the years.', 'Marcel Proust', 'Swann’s Way, trans. Scott Moncrieff', 0, ['memory', 'time']],
  'r1l2_other-side-of-silence': ['It would be like hearing the grass grow and the squirrel’s heart beat, and we should die of that roar which lies on the other side of silence.', 'George Eliot', 'Middlemarch, ch. 20', 0, ['silence', 'attention']],
  'r1l2_no-time': ['Did you too learn that secret from the river: that there is no time?', 'Hermann Hesse', 'Siddhartha, The Ferryman', 0, ['time', 'water']],
  'r1l2_cracked-kettle': ['Human speech is like a cracked tin kettle, on which we hammer out tunes to make bears dance when we long to move the stars.', 'Gustave Flaubert', 'Madame Bovary, II.12, trans. Marx-Aveling', 0, ['self', 'sky']],
  'r1l2_live-as-we-dream': ['We live, as we dream—alone.', 'Joseph Conrad', 'Heart of Darkness', 0, ['solitude', 'dream']],
  'r1l2_profound-secret': ['Every human creature is constituted to be that profound secret and mystery to every other.', 'Charles Dickens', 'A Tale of Two Cities, I.3', 0, ['solitude', 'self']],
  'r1l2_thousand-years': ['If the stars should appear one night in a thousand years, how would men believe and adore!', 'Ralph Waldo Emerson', 'Nature, ch. 1', 0, ['sky', 'wonder']],
  'r1l2_monster-miracle': ['I have never seen greater monster or miracle in the world than myself.', 'Michel de Montaigne', 'Essays, III.11, trans. Cotton', 0, ['self', 'wonder']],
  'r1l2_cover-of-night': ['Every man had his real, most interesting life under the cover of secrecy and under the cover of night.', 'Anton Chekhov', 'The Lady with the Dog, trans. Garnett', 0, ['solitude', 'self']],
  'r1l2_far-out-to-sea': ['She had a perpetual sense, as she watched the taxi cabs, of being out, out, far out to sea and alone.', 'Virginia Woolf', 'Mrs Dalloway', 0, ['solitude', 'water']],
  'r1l2_snow-falling-faintly': ['He heard the snow falling faintly through the universe and faintly falling, like the descent of their last end, upon all the living and the dead.', 'James Joyce', 'The Dead', 0, ['death', 'silence']],
  'r1l2_patterns-of-shadows': ['We find beauty not in the thing itself but in the patterns of shadows, the light and the darkness, that one thing against another creates.', 'Jun\'ichirō Tanizaki', 'In Praise of Shadows, trans. Harper and Seidensticker', 0, ['light']],
  r1l3_leonardo_river_time: ['The water you touch in a river is the last of that which has passed, and the first of that which is coming. Thus it is with time present.', 'Leonardo da Vinci', 'Notebooks, §1174, trans. Richter', 0, ['time', 'water']],
  r1l3_leonardo_midnight: ['Every object we see will appear larger at midnight than at midday, and larger in the morning than at midday.', 'Leonardo da Vinci', 'Notebooks, §31, trans. Richter', 0, ['attention', 'light']],
  r1l3_vangogh_corot_dream: ['Shortly before his death good old father Corot said: ‘Last night in my dream I saw landscapes with pink-coloured skies.’', 'Vincent van Gogh', 'letter to Theo, trans. Ludovici', 0, ['dream', 'death', 'sky']],
  r1l3_poincare_gleam: ['Thought is only a gleam in the midst of a long night. But it is this gleam which is everything.', 'Henri Poincaré', 'The Value of Science, trans. Halsted', 0, ['light', 'knowledge']],
  r1l3_poincare_space_word: ['Space is only a word that we have believed a thing.', 'Henri Poincaré', 'Science and Hypothesis, trans. Halsted', 0, ['knowledge']],
  r1l3_darwin_patagonia_memory: ['In calling up images of the past, I find that the plains of Patagonia frequently cross before my eyes; yet these plains are pronounced by all wretched and useless.', 'Charles Darwin', 'The Voyage of the Beagle, ch. 21', 0, ['memory']],
  r1l3_kandinsky_white_nothingness: ['White has the appeal of the nothingness that is before birth, of the world in the ice age.', 'Wassily Kandinsky', 'Concerning the Spiritual in Art, trans. Sadler', 0, ['silence', 'time']],
  r1l3_beethoven_shepherds_pipe: ['How great was the humiliation when one who stood beside me heard the distant sound of a shepherd’s pipe, and I heard nothing.', 'Ludwig van Beethoven', 'Heiligenstadt Testament, trans. Krehbiel', 0, ['silence', 'solitude']],
  r1l3_okakura_moon_frosted_grass: ['It is autumn; in the desert night, sharp like a sword gleams the moon upon the frosted grass.', 'Kakuzo Okakura', 'The Book of Tea', 0, ['sky', 'nature']],
  r1l3_constable_silvery_clouds: ['I can hardly write for looking at the silvery clouds; how I sigh for that peace (to paint them) which this world cannot give.', 'John Constable', 'a letter', 0, ['sky', 'attention']],
  r1l3_klee_dead_and_unborn: ['I cannot be grasped in the here and now, for I live just as well with the dead as with the unborn.', 'Paul Klee', 'his epitaph', 0, ['death', 'self', 'time']],
  r1l3_gauguin_following_moon: ['I should like to write as I paint my pictures—that is to say, following my fancy, following the moon, and finding the title long afterwards.', 'Paul Gauguin', 'Intimate Journals, trans. Brooks', 0, ['sky', 'dream']],
  r2l0_wittgenstein_mystical: ['Not how the world is, is the mystical, but that it is.', 'Ludwig Wittgenstein', 'Tractatus, 6.44, trans. Ogden', 0, ['wonder', 'knowledge']],
  r2l0_seneca_waterclock: ['It is not the last drop that empties the water-clock, but all that which previously has flowed out.', 'Seneca', 'Letters to Lucilius, 24, trans. Gummere', 0, ['time', 'death', 'water']],
  r2l0_heraclitus_sleepers: ['The waking have one common world, but the sleeping turn aside each into a world of his own.', 'Heraclitus', 'fragment 95, trans. Burnet', 0, ['dream', 'solitude']],
  r2l0_ibnarabi_gazelles: ['My heart has become capable of every form: it is a pasture for gazelles and a convent for Christian monks.', 'Ibn Arabi', 'Tarjumān al-Ashwāq, XI, trans. Nicholson', 0, ['love', 'animal', 'self']],
  r2l0_traherne_sea_veins: ['You never enjoy the world aright, till the Sea itself floweth in your veins, till you are clothed with the heavens, and crowned with the stars.', 'Thomas Traherne', 'Centuries of Meditations, I.29', 0, ['sky', 'water', 'wonder']],
  r2l0_bergson_register: ['Wherever anything lives, there is, open somewhere, a register in which time is being inscribed.', 'Henri Bergson', 'Creative Evolution, ch. 1, trans. Mitchell', 0, ['time', 'nature']],
  r2l0_eckhart_same_eye: ['The eye wherein I see God is the same eye wherein God sees me; my eye and God’s eye are one eye.', 'Meister Eckhart', 'Sermon 96, trans. Evans', 0, ['attention', 'self', 'love']],
  r2l0_pascal_hope_to_live: ['So we never live, but we hope to live; and, as we are always preparing to be happy, it is inevitable we should never be so.', 'Blaise Pascal', 'Pensées, 172, trans. Trotter', 0, ['time', 'self']],
  r2l0_plotinus_sunlike: ['Never did eye see the sun unless it had first become sunlike.', 'Plotinus', 'Enneads, I.6.9, trans. MacKenna', 0, ['light', 'sky', 'self']],
  r2l1_keats_posthumous: ['I have an habitual feeling of my real life having passed, and that I am leading a posthumous existence.', 'John Keats', 'letter to Charles Brown, 1820', 0, ['death', 'self', 'time']],
  r2l1_dickinson_thirst: ['Water is taught by thirst; / Land, by the oceans passed.', 'Emily Dickinson', 'Water is taught by thirst', 0, ['water', 'knowledge']],
  r2l1_neruda_train: ['Is there anything in the world sadder / than a train standing in the rain?', 'Pablo Neruda', 'The Book of Questions, III, trans. O’Daly', 0, ['solitude', 'water', 'silence']],
  r2l1_lorca_cordoba: ['Even though I know the pathways / I never shall arrive at Córdoba.', 'Federico García Lorca', 'Canción de jinete', 0, ['death', 'solitude']],
  r2l1_celan_songs: ['There are / still songs to sing beyond / humankind.', 'Paul Celan', 'Threadsuns, trans. Felstiner', 0, ['silence', 'wonder']],
  r2l1_mandelstam_body: ['I’m given a body—what to do with it?', 'Osip Mandelstam', 'Stone, 1909, trans. Smirnov', 0, ['self', 'wonder']],
  r2l1_machado_beehive: ['Last night, as I was sleeping, / I dreamt—marvelous error!— / that I had a beehive / here inside my heart.', 'Antonio Machado', 'Last night as I was sleeping, trans. Bly', 0, ['dream', 'love']],
  r2l1_porchia_given: ['I know what I have given you. I do not know what you have received.', 'Antonio Porchia', 'Voices, trans. Merwin', 0, ['love', 'solitude']],
  r2l1_kafka_cage: ['A cage went in search of a bird.', 'Franz Kafka', 'Zürau Aphorisms, 16, trans. Muir', 0, ['animal', 'self']],
  r2l1_transtromer_comet: ['‘My life.’ Thinking these words, I see before me a streak of light. On closer inspection it has the form of a comet.', 'Tomas Tranströmer', 'Memories Look at Me, trans. Fulton', 0, ['self', 'light', 'time']],
  r2l2_tolstoy_ivan: ['Ivan Ilych’s life had been most simple and most ordinary and therefore most terrible.', 'Leo Tolstoy', 'The Death of Ivan Ilych, ch. 2, trans. Maude', 0, ['death', 'time']],
  r2l2_tolstoy_myhorse: ['To say my horse in reference to me, a live horse, seemed to me as strange as to say, my earth, my atmosphere, my water.', 'Leo Tolstoy', 'Kholstomer, trans. Dole', 0, ['animal', 'nature']],
  r2l2_chekhov_dog: ['The dog walked in the street and was ashamed of its crooked legs.', 'Anton Chekhov', 'Note-Book, trans. Koteliansky and Woolf', 0, ['animal', 'self']],
  r2l2_hawthorne_echo: ['Echo is the voice of a reflection in a mirror.', 'Nathaniel Hawthorne', 'American Note-Books', 0, ['silence', 'wonder']],
  r2l2_hearn_dead: ['The dead die never utterly. They sleep in the darkest cells of tired hearts and busy brains.', 'Lafcadio Hearn', 'Kokoro, A Street Singer', 0, ['death', 'memory']],
  r2l3_leonardo_helen: ['Helen, when she looked in her mirror, seeing the withered wrinkles made in her face by old age, wept and wondered why she had twice been carried away.', 'Leonardo da Vinci', 'Notebooks, §1163, trans. Richter', 0, ['time', 'memory', 'change']],
  r2l3_sarashina_frozen: ['In my dreams the tears of that cold night are still frozen.', 'Lady Sarashina', 'Sarashina Diary, trans. Omori and Doi', 0, ['dream', 'memory', 'time']],
  r2l3_vangogh_train: ['Just as we take the train to go to Tarascon or Rouen, we take death to go to a star.', 'Vincent van Gogh', 'letter 638 to Theo', 0, ['death', 'sky']],
  r3l1_ecclesiastes_rivers: ['All the rivers run into the sea; yet the sea is not full; unto the place from whence the rivers come, thither they return again.', 'Ecclesiastes', 'Ecclesiastes 1:7, King James Version', 0, ['water', 'time', 'change']],
  r3l1_job_pleiades: ['Canst thou bind the sweet influences of Pleiades, or loose the bands of Orion?', 'Book of Job', 'Job 38:31, King James Version', 0, ['sky', 'wonder', 'knowledge']],
  r3l1_job_horse_thunder: ['Hast thou given the horse strength? hast thou clothed his neck with thunder?', 'Book of Job', 'Job 39:19, King James Version', 0, ['animal', 'wonder']],
  r3l1_song_heart_waketh: ['I sleep, but my heart waketh.', 'Song of Songs', 'Song of Solomon 5:2, King James Version', 0, ['dream', 'love', 'self']],
  r3l1_rigveda_perhaps_knows_not: ['Whose eye controls this world in highest heaven, he verily knows it, or perhaps he knows not.', 'Rig Veda', 'X.129, trans. Griffith', 0, ['knowledge', 'sky', 'wonder']],
  r3l1_katha_sun_not_shine: ['The sun does not shine there, nor the moon, nor the stars; nor do these lightnings shine there, much less this fire.', 'Katha Upanishad', 'Katha Upanishad, V.15, trans. Paramananda', 0, ['light', 'sky', 'silence']],
  r3l1_hafez_angels_tavern: ['Last night I dreamed that angels stood without / The tavern door, and knocked in vain, and wept.', 'Hafez', 'Divan, XXXIV, trans. Bell', 0, ['dream', 'wonder']],
  r3l1_maarri_tread_lightly: ['Tread lightly, for the mighty that have been / Might now be breathing in the dust unseen.', 'Abu’l-Ala al-Ma’arri', 'Luzumiyat, XVIII, trans. Rihani', 0, ['death', 'nature']],
  r3l1_bhartrhari_time_did_not_fly: ['Time did not fly, yet we are gone.', 'Bhartrhari', 'Verses on Renunciation, 7, trans. Vivekananda', 0, ['time', 'death', 'self']],
  r3l2_sei_moonlit_river: ['I love to cross a river in very bright moonlight and see the trampled water fly up in chips of crystal under the oxen’s feet.', 'Sei Shōnagon', 'The Pillow-Book, trans. Waley', 0, ['water', 'light', 'animal']],
  r3l2_kenko_full_bloom: ['Are we only to look at flowers in full bloom, at the moon when clear?', 'Yoshida Kenkō', 'Tsuredzure Gusa, 137, trans. Sansom', 0, ['attention', 'nature', 'change']],
  r3l2_wangwei_moonlight_waves: ['When night was far advanced, I mounted Hua-tzü’s Hill and saw the moonlight tossed up and thrown down by the jostling waves of Wang River.', 'Wang Wei', 'letter to P’ei Ti, trans. Waley', 0, ['light', 'water', 'sky']],
  r3l2_wangwei_distant_bell: ['The sound of villagers grinding their corn at night filled the gaps between the slow chiming of a distant bell.', 'Wang Wei', 'letter to P’ei Ti, trans. Waley', 0, ['silence', 'attention']],
  r3l2_komachi_dream: ['Thinking about him / I slept, only to have him / Appear before me— / Had I known it was a dream / I should never have wakened.', 'Ono no Komachi', 'Kokinshū, trans. Keene', 0, ['dream', 'love']],
  r3l0_lispector_hallelujah: ['At the bottom of everything there is the hallelujah.', 'Clarice Lispector', 'Água Viva, trans. Tobler', 0, ['wonder', 'silence']],
  r3l3_szymborska_grain: ['We call it a grain of sand, / but it calls itself neither grain nor sand.', 'Wisława Szymborska', 'View with a Grain of Sand, trans. Barańczak and Cavanagh', 0, ['knowledge', 'nature', 'silence']],
  r3l3_szymborska_lakeview: ['The window has a wonderful view of a lake, / but the view doesn’t view itself.', 'Wisława Szymborska', 'View with a Grain of Sand, trans. Barańczak and Cavanagh', 0, ['attention', 'water', 'self']],
  r3l3_sebald_deadreturning: ['And so they are ever returning to us, the dead.', 'W. G. Sebald', 'The Emigrants, I, trans. Hulse', 0, ['death', 'memory']],
  r3l3_sebald_annihilation: ['On every new thing there lies already the shadow of annihilation.', 'W. G. Sebald', 'The Rings of Saturn, I, trans. Hulse', 0, ['change', 'death', 'time']],
  r3l3_chekhov_eternalsleep: ['The monotonous hollow sound of the sea rising up from below, spoke of the peace, of the eternal sleep awaiting us.', 'Anton Chekhov', 'The Lady with the Dog, II, trans. Garnett', 0, ['water', 'death', 'silence']],
  r3l3_schulz_thinpaper: ['Reality is as thin as paper and betrays with all its cracks its imitative character.', 'Bruno Schulz', 'The Street of Crocodiles, trans. Wieniewska', 0, ['dream', 'knowledge']],
  r3l3_calvino_pastnotknown: ['Arriving at each new city, the traveler finds again a past of his that he did not know he had.', 'Italo Calvino', 'Invisible Cities, II, trans. Weaver', 0, ['memory', 'self']],
  r3l3_carson_yearrepeat: ['Perhaps the hardest thing about losing a lover is / to watch the year repeat its days.', 'Anne Carson', 'The Glass Essay', 0, ['love', 'time', 'memory']],
  r3l3_bishop_fishhouses: ['It is like what we imagine knowledge to be: / dark, salt, clear, moving, utterly free', 'Elizabeth Bishop', 'At the Fishhouses', 0, ['knowledge', 'water']],
};

// what each film is about, for choosing a quote to follow it
export const FILM_THEMES = {
  gallop: ['change', 'light', 'animal'],
  constellation: ['sky', 'wonder', 'knowledge'],
  moon: ['light', 'solitude', 'sky'],
  aurora: ['light', 'wonder', 'change'],
  eye: ['self', 'attention', 'animal'],
  mirror: ['self', 'water', 'silence'],
  eclipse: ['death', 'time'],
  giant: ['wonder', 'sky', 'time'],
  year: ['time', 'change', 'nature'],
  bloom: ['light', 'love', 'nature'],
  shower: ['sky', 'change', 'wonder'],
  herd: ['memory', 'animal', 'time'],
  wings: ['dream', 'wonder', 'animal'],
  butterfly: ['dream', 'self'],
};

// tier 2: originals shown only after a quarter of the cycle, and never last (the rest, every added line included, is tier 1)
export const TIER2 = ['sisyphus', 'unexamined', 'become', 'drummer', 'rare', 'learning', 'river', 'backwards', 'step', 'softest', 'demandnot', 'heart', 'wonder', 'trust'];
// clusters: two lines of one cluster are never picked in a row when another choice exists (moon = text contains "moon")
export const CLUSTERS = {
  river: ['river', 'stream', 'r1l0_confucius_stream', 'r1l3_leonardo_river_time', 'r1l2_no-time', 'r3l1_ecclesiastes_rivers'],
  moon: ['r1l1_kabir_moon', 'r1l1_sappho_pleiades', 'r1l1_bai_juyi_moonsteps', 'r1l1_yangdi_wave', 'r1l1_tzuyeh_moonlight', 'r1l3_okakura_moon_frosted_grass', 'r1l3_gauguin_following_moon', 'r3l1_katha_sun_not_shine', 'r3l2_sei_moonlit_river', 'r3l2_kenko_full_bloom', 'r3l2_wangwei_moonlight_waves'],
};

const T2 = new Set(TIER2), RESERVE = 5;
const clustersOf = id => Object.keys(CLUSTERS).filter(c => CLUSTERS[c].includes(id));

// pickQuote(film, state) -> id. state = { seen: [ids], last: id }, persisted by the caller; mutates state.
// - No id repeats until every quote has been seen, then the cycle starts again.
// - Tier 2 (TIER2) may be picked only once a quarter of the cycle has been shown. Toward the end, once the unseen tier-1
//   quotes would no longer cover the unseen tier-2 ones plus a reserve of RESERVE, only tier 2 may be picked; this
//   interleaves the last tier-2 quotes with tier-1 ones and leaves the final RESERVE picks of every cycle tier 1.
// - Among the allowed quotes: most themes shared with the film first, then tier 1 before tier 2, then at random.
// - A quote sharing a cluster with state.last is skipped for the next best, unless every allowed quote does.
export function pickQuote(film, state, rand = Math.random) {
  const ids = Object.keys(Q), want = FILM_THEMES[film] || [];
  if (!Array.isArray(state.seen)) state.seen = [];
  let seen = new Set(state.seen.filter(i => i in Q));
  if (seen.size >= ids.length) seen = new Set();
  const unseen = ids.filter(i => !seen.has(i));
  const u2 = unseen.filter(i => T2.has(i)).length, u1 = unseen.length - u2;
  const only2 = u2 > 0 && u1 - RESERVE <= u2 - 1;
  const allow2 = only2 || seen.size >= ids.length / 4;
  let cand = unseen.filter(i => T2.has(i) ? allow2 : !only2);
  const lastC = state.last in Q ? clustersOf(state.last) : [];
  const free = cand.filter(i => !clustersOf(i).some(c => lastC.includes(c)));
  if (free.length) cand = free;
  // theme matches, doubled, plus 1 for tier 1: the theme match decides, the tier breaks the tie
  let best = -1, pool = [];
  for (const id of cand) {
    const s = 2 * Q[id][4].reduce((n, t) => n + want.includes(t), 0) + !T2.has(id);
    if (s > best) { best = s; pool = [id] } else if (s === best) pool.push(id);
  }
  const id = pool[Math.floor(rand() * pool.length) % pool.length];
  seen.add(id); state.seen = [...seen]; state.last = id;
  return id;
}
