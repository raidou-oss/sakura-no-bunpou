// 活用 Moteur de conjugaison : verbes (godan, ichidan, irréguliers), adjectifs (-い, -な) et keigo.
// Les mots portent leurs furigana (食（た）べる) : on ne touche qu'à la fin en kana, sauf pour 来（く）る.
// Chaque forme renvoie la liste des réponses acceptées (la première est la forme de référence).

// --- Données : verbes ---------------------------------------------------------------------------------
// [mot, classe, sens, niveau, drapeaux]   classes : g (godan), i (ichidan), s (する), k (来る), iku (行く), aru (ある)
// drapeaux : a = verbe non volontaire (pas de たい, volitif, impératif…) ; kj = 謙譲語 régulier (お〜する) possible ;
//            ns = pas de 尊敬語 régulier (お〜になる) ; x = piège (godan qui ressemble à un ichidan)
export const VERBS = [
  ['会（あ）う', 'g', 'rencontrer', 'N5', 'ns'], ['開（あ）ける', 'i', 'ouvrir', 'N5'], ['あげる', 'i', 'donner', 'N5', 'ns'],
  ['遊（あそ）ぶ', 'g', 'jouer, s’amuser', 'N5'], ['洗（あら）う', 'g', 'laver', 'N5', 'ns'], ['ある', 'aru', 'y avoir, exister', 'N5', 'a'],
  ['歩（ある）く', 'g', 'marcher', 'N5'], ['言（い）う', 'g', 'dire', 'N5', 'ns'], ['行（い）く', 'iku', 'aller', 'N5', 'ns'],
  ['いる', 'i', 'être là', 'N5', 'ns'], ['入（い）れる', 'i', 'mettre dedans', 'N5'], ['歌（うた）う', 'g', 'chanter', 'N5'],
  ['売（う）る', 'g', 'vendre', 'N5'], ['起（お）きる', 'i', 'se lever', 'N5'], ['置（お）く', 'g', 'poser', 'N5', 'ns'],
  ['教（おし）える', 'i', 'enseigner', 'N5', 'kj'], ['押（お）す', 'g', 'appuyer, pousser', 'N5', 'ns'], ['覚（おぼ）える', 'i', 'retenir, mémoriser', 'N5', 'ns'],
  ['泳（およ）ぐ', 'g', 'nager', 'N5', 'ns'], ['降（お）りる', 'i', 'descendre (d’un véhicule)', 'N5'], ['終（お）わる', 'g', 'finir', 'N5', 'a'],
  ['買（か）う', 'g', 'acheter', 'N5'], ['返（かえ）す', 'g', 'rendre', 'N5', 'kj'], ['帰（かえ）る', 'g', 'rentrer', 'N5', 'x'],
  ['書（か）く', 'g', 'écrire', 'N5', 'kj'], ['貸（か）す', 'g', 'prêter', 'N5', 'kj'], ['借（か）りる', 'i', 'emprunter', 'N5', 'kj'],
  ['消（け）す', 'g', 'éteindre, effacer', 'N5', 'ns'], ['聞（き）く', 'g', 'écouter, demander', 'N5'], ['着（き）る', 'i', 'porter (un vêtement)', 'N5', 'ns'],
  ['切（き）る', 'g', 'couper', 'N5', 'x ns'], ['来（く）る', 'k', 'venir', 'N5', 'ns'], ['困（こま）る', 'g', 'être embêté', 'N5', 'a'],
  ['咲（さ）く', 'g', 'fleurir', 'N5', 'a'], ['死（し）ぬ', 'g', 'mourir', 'N5', 'ns'], ['閉（し）める', 'i', 'fermer', 'N5'],
  ['知（し）る', 'g', 'apprendre, savoir', 'N5', 'x ns'], ['吸（す）う', 'g', 'fumer, aspirer', 'N5'], ['住（す）む', 'g', 'habiter', 'N5', 'ns'],
  ['する', 's', 'faire', 'N5', 'ns'], ['座（すわ）る', 'g', 's’asseoir', 'N5'], ['出（だ）す', 'g', 'sortir (quelque chose), envoyer', 'N5'],
  ['立（た）つ', 'g', 'se lever, se tenir debout', 'N5'], ['頼（たの）む', 'g', 'demander (un service)', 'N5'], ['食（た）べる', 'i', 'manger', 'N5', 'ns'],
  ['違（ちが）う', 'g', 'être différent', 'N5', 'a'], ['使（つか）う', 'g', 'utiliser', 'N5'], ['疲（つか）れる', 'i', 'être fatigué', 'N5', 'a'],
  ['着（つ）く', 'g', 'arriver', 'N5'], ['作（つく）る', 'g', 'fabriquer, cuisiner', 'N5'], ['つける', 'i', 'allumer', 'N5'],
  ['出（で）かける', 'i', 'sortir, partir', 'N5'], ['出（で）る', 'i', 'sortir', 'N5', 'ns'], ['飛（と）ぶ', 'g', 'voler (dans les airs)', 'N5', 'ns'],
  ['止（と）まる', 'g', 's’arrêter', 'N5', 'a'], ['取（と）る', 'g', 'prendre', 'N5'], ['習（なら）う', 'g', 'apprendre (auprès de quelqu’un)', 'N5'],
  ['並（なら）ぶ', 'g', 'faire la queue, s’aligner', 'N5'], ['寝（ね）る', 'i', 'dormir, se coucher', 'N5', 'ns'], ['登（のぼ）る', 'g', 'grimper, monter', 'N5'],
  ['飲（の）む', 'g', 'boire', 'N5', 'ns'], ['乗（の）る', 'g', 'monter (dans un véhicule)', 'N5'], ['入（はい）る', 'g', 'entrer', 'N5', 'x'],
  ['始（はじ）まる', 'g', 'commencer', 'N5', 'a'], ['走（はし）る', 'g', 'courir', 'N5', 'x'], ['働（はたら）く', 'g', 'travailler', 'N5'],
  ['話（はな）す', 'g', 'parler', 'N5', 'kj'], ['晴（は）れる', 'i', 's’éclaircir (temps)', 'N5', 'a'], ['弾（ひ）く', 'g', 'jouer (d’un instrument)', 'N5', 'ns'],
  ['降（ふ）る', 'g', 'tomber (pluie, neige)', 'N5', 'a'], ['待（ま）つ', 'g', 'attendre', 'N5', 'kj'], ['磨（みが）く', 'g', 'brosser, polir', 'N5', 'ns'],
  ['見（み）せる', 'i', 'montrer', 'N5', 'ns'], ['見（み）る', 'i', 'voir, regarder', 'N5', 'ns'], ['持（も）つ', 'g', 'tenir, porter', 'N5', 'kj'],
  ['休（やす）む', 'g', 'se reposer', 'N5'], ['呼（よ）ぶ', 'g', 'appeler', 'N5', 'kj'], ['読（よ）む', 'g', 'lire', 'N5'],
  ['分（わ）かる', 'g', 'comprendre', 'N5', 'a'], ['忘（わす）れる', 'i', 'oublier', 'N5'], ['渡（わた）る', 'g', 'traverser', 'N5'],
  ['勉強（べんきょう）する', 's', 'étudier', 'N5'], ['散歩（さんぽ）する', 's', 'se promener', 'N5'], ['掃除（そうじ）する', 's', 'faire le ménage', 'N5'],
  ['結婚（けっこん）する', 's', 'se marier', 'N5'],
  ['集（あつ）める', 'i', 'rassembler', 'N4'], ['謝（あやま）る', 'g', 's’excuser', 'N4', 'ns'], ['急（いそ）ぐ', 'g', 'se dépêcher', 'N4'],
  ['祈（いの）る', 'g', 'prier, souhaiter', 'N4'], ['動（うご）く', 'g', 'bouger', 'N4', 'ns'], ['写（うつ）す', 'g', 'recopier', 'N4', 'ns'],
  ['選（えら）ぶ', 'g', 'choisir', 'N4'], ['送（おく）る', 'g', 'envoyer', 'N4', 'kj'], ['遅（おく）れる', 'i', 'être en retard', 'N4', 'a'],
  ['怒（おこ）る', 'g', 'se fâcher', 'N4'], ['落（お）ちる', 'i', 'tomber', 'N4', 'a'], ['踊（おど）る', 'g', 'danser', 'N4'],
  ['驚（おどろ）く', 'g', 's’étonner', 'N4', 'a'], ['思（おも）う', 'g', 'penser', 'N4', 'ns'], ['変（か）える', 'i', 'changer (quelque chose)', 'N4'],
  ['考（かんが）える', 'i', 'réfléchir', 'N4'], ['頑張（がんば）る', 'g', 'faire de son mieux', 'N4', 'ns'], ['決（き）める', 'i', 'décider', 'N4'],
  ['比（くら）べる', 'i', 'comparer', 'N4'], ['答（こた）える', 'i', 'répondre', 'N4', 'kj'], ['壊（こわ）れる', 'i', 'se casser', 'N4', 'a'],
  ['探（さが）す', 'g', 'chercher', 'N4'], ['騒（さわ）ぐ', 'g', 'faire du bruit', 'N4', 'ns'], ['触（さわ）る', 'g', 'toucher', 'N4'],
  ['叱（しか）る', 'g', 'gronder', 'N4'], ['調（しら）べる', 'i', 'chercher, vérifier', 'N4', 'kj'], ['捨（す）てる', 'i', 'jeter', 'N4'],
  ['滑（すべ）る', 'g', 'glisser', 'N4', 'x'], ['育（そだ）てる', 'i', 'élever (un enfant)', 'N4'], ['倒（たお）れる', 'i', 's’effondrer', 'N4', 'a'],
  ['足（た）りる', 'i', 'suffire', 'N4', 'a'], ['続（つづ）ける', 'i', 'continuer', 'N4'], ['包（つつ）む', 'g', 'emballer', 'N4', 'kj ns'],
  ['手伝（てつだ）う', 'g', 'aider', 'N4', 'kj'], ['届（とど）ける', 'i', 'livrer, apporter', 'N4', 'kj'], ['直（なお）す', 'g', 'réparer, corriger', 'N4'],
  ['泣（な）く', 'g', 'pleurer', 'N4', 'ns'], ['投（な）げる', 'i', 'lancer', 'N4', 'ns'], ['慣（な）れる', 'i', 's’habituer', 'N4'],
  ['逃（に）げる', 'i', 's’enfuir', 'N4', 'ns'], ['脱（ぬ）ぐ', 'g', 'enlever (un vêtement)', 'N4'], ['盗（ぬす）む', 'g', 'voler, dérober', 'N4', 'ns'],
  ['運（はこ）ぶ', 'g', 'transporter', 'N4'], ['払（はら）う', 'g', 'payer', 'N4'], ['拾（ひろ）う', 'g', 'ramasser', 'N4', 'ns'],
  ['増（ふ）える', 'i', 'augmenter', 'N4', 'a'], ['踏（ふ）む', 'g', 'marcher sur', 'N4', 'ns'], ['褒（ほ）める', 'i', 'féliciter', 'N4'],
  ['守（まも）る', 'g', 'protéger, respecter', 'N4'], ['迷（まよ）う', 'g', 'se perdre, hésiter', 'N4'], ['見（み）つける', 'i', 'trouver', 'N4'],
  ['迎（むか）える', 'i', 'accueillir', 'N4', 'kj'], ['戻（もど）る', 'g', 'revenir', 'N4'], ['焼（や）く', 'g', 'griller, cuire', 'N4', 'ns'],
  ['止（や）める', 'i', 'arrêter (quelque chose)', 'N4'], ['喜（よろこ）ぶ', 'g', 'se réjouir', 'N4'], ['笑（わら）う', 'g', 'rire', 'N4'],
  ['練習（れんしゅう）する', 's', 's’entraîner', 'N4'], ['連絡（れんらく）する', 's', 'contacter', 'N4'], ['説明（せつめい）する', 's', 'expliquer', 'N4'],
  ['心配（しんぱい）する', 's', 's’inquiéter', 'N4'], ['準備（じゅんび）する', 's', 'préparer', 'N4'], ['持（も）って来（く）る', 'k', 'apporter', 'N4', 'ns'],
  ['要（い）る', 'g', 'avoir besoin de', 'N3', 'a x'], ['限（かぎ）る', 'g', 'limiter', 'N3', 'x ns'], ['蹴（け）る', 'g', 'donner un coup de pied', 'N3', 'x ns'],
  ['減（へ）る', 'g', 'diminuer', 'N3', 'a x'], ['握（にぎ）る', 'g', 'serrer (dans la main)', 'N3', 'ns'], ['感（かん）じる', 'i', 'ressentir', 'N3'],
  ['信（しん）じる', 'i', 'croire', 'N3'], ['閉（と）じる', 'i', 'fermer (les yeux, un livre)', 'N3', 'ns'], ['生（い）きる', 'i', 'vivre', 'N3', 'ns'],
  ['過（す）ぎる', 'i', 'passer, dépasser', 'N3', 'a'], ['伸（の）びる', 'i', 's’allonger', 'N3', 'a'], ['任（まか）せる', 'i', 'confier', 'N3'],
  ['預（あず）ける', 'i', 'confier, déposer', 'N3', 'kj'], ['許（ゆる）す', 'g', 'pardonner', 'N3'], ['囲（かこ）む', 'g', 'entourer', 'N3', 'ns'],
  ['暮（く）らす', 'g', 'vivre (au quotidien)', 'N3'], ['支（ささ）える', 'i', 'soutenir', 'N3', 'ns'], ['努力（どりょく）する', 's', 'faire des efforts', 'N3'],
  ['参加（さんか）する', 's', 'participer', 'N3'], ['伝（つた）える', 'i', 'transmettre', 'N3', 'kj'], ['知（し）らせる', 'i', 'informer', 'N3', 'kj'],
].map(([w, c, m, lv, f = '']) => ({ w, c, m, lv, auto: f.includes('a'), kj: f.includes('kj'), ns: f.includes('ns'), trap: f.includes('x') }));

// [mot, classe (i, ii, na), sens, niveau]
export const ADJS = [
  ['高（たか）い', 'i', 'cher, haut', 'N5'], ['安（やす）い', 'i', 'bon marché', 'N5'], ['大（おお）きい', 'i', 'grand', 'N5'], ['小（ちい）さい', 'i', 'petit', 'N5'],
  ['新（あたら）しい', 'i', 'neuf, nouveau', 'N5'], ['古（ふる）い', 'i', 'vieux (objet)', 'N5'], ['暑（あつ）い', 'i', 'chaud (temps)', 'N5'], ['寒（さむ）い', 'i', 'froid (temps)', 'N5'],
  ['冷（つめ）たい', 'i', 'froid (au toucher)', 'N5'], ['おいしい', 'i', 'bon (goût)', 'N5'], ['楽（たの）しい', 'i', 'amusant', 'N5'], ['難（むずか）しい', 'i', 'difficile', 'N5'],
  ['易（やさ）しい', 'i', 'facile', 'N5'], ['忙（いそが）しい', 'i', 'occupé', 'N5'], ['長（なが）い', 'i', 'long', 'N5'], ['短（みじか）い', 'i', 'court', 'N5'],
  ['早（はや）い', 'i', 'tôt', 'N5'], ['遠（とお）い', 'i', 'loin', 'N5'], ['近（ちか）い', 'i', 'proche', 'N5'], ['強（つよ）い', 'i', 'fort', 'N5'],
  ['明（あか）るい', 'i', 'lumineux', 'N5'], ['暗（くら）い', 'i', 'sombre', 'N5'], ['広（ひろ）い', 'i', 'spacieux', 'N5'], ['狭（せま）い', 'i', 'étroit', 'N5'],
  ['痛（いた）い', 'i', 'douloureux', 'N5'], ['白（しろ）い', 'i', 'blanc', 'N5'], ['甘（あま）い', 'i', 'sucré', 'N5'], ['若（わか）い', 'i', 'jeune', 'N5'],
  ['多（おお）い', 'i', 'nombreux', 'N5'], ['重（おも）い', 'i', 'lourd', 'N5'], ['軽（かる）い', 'i', 'léger', 'N5'], ['面白（おもしろ）い', 'i', 'intéressant, drôle', 'N5'],
  ['いい', 'ii', 'bien, bon', 'N5'], ['かっこいい', 'ii', 'stylé, classe', 'N5'],
  ['静（しず）か', 'na', 'calme', 'N5'], ['有名（ゆうめい）', 'na', 'célèbre', 'N5'], ['元気（げんき）', 'na', 'en forme', 'N5'], ['好（す）き', 'na', 'aimé, préféré', 'N5'],
  ['嫌（きら）い', 'na', 'détesté', 'N5'], ['上手（じょうず）', 'na', 'doué', 'N5'], ['下手（へた）', 'na', 'maladroit', 'N5'], ['便利（べんり）', 'na', 'pratique', 'N5'],
  ['大切（たいせつ）', 'na', 'important, précieux', 'N5'], ['簡単（かんたん）', 'na', 'simple', 'N5'], ['暇（ひま）', 'na', 'libre, disponible', 'N5'], ['親切（しんせつ）', 'na', 'gentil, serviable', 'N5'],
  ['きれい', 'na', 'beau, propre', 'N5'], ['大変（たいへん）', 'na', 'dur, pénible', 'N5'],
  ['優（やさ）しい', 'i', 'gentil, doux', 'N4'], ['眠（ねむ）い', 'i', 'qui a sommeil', 'N4'], ['可愛（かわい）い', 'i', 'mignon', 'N4'], ['辛（から）い', 'i', 'épicé', 'N4'],
  ['少（すく）ない', 'i', 'peu nombreux', 'N4'], ['弱（よわ）い', 'i', 'faible', 'N4'], ['恥（は）ずかしい', 'i', 'gênant, honteux', 'N4'], ['寂（さび）しい', 'i', 'qui se sent seul', 'N4'],
  ['安全（あんぜん）', 'na', 'sûr, sans danger', 'N4'], ['危険（きけん）', 'na', 'dangereux', 'N4'], ['丈夫（じょうぶ）', 'na', 'solide', 'N4'], ['特別（とくべつ）', 'na', 'spécial', 'N4'],
  ['残念（ざんねん）', 'na', 'regrettable', 'N4'], ['複雑（ふくざつ）', 'na', 'compliqué', 'N4'], ['自由（じゆう）', 'na', 'libre', 'N4'], ['必要（ひつよう）', 'na', 'nécessaire', 'N4'],
].map(([w, c, m, lv]) => ({ w, c, m, lv, adj: true }));

// --- Formes -----------------------------------------------------------------------------------------
export const FORMS = {
  masu: { lv: 'N5', jp: '〜ます', fr: 'Poli, présent ou futur' },
  masen: { lv: 'N5', jp: '〜ません', fr: 'Poli, négatif' },
  mashita: { lv: 'N5', jp: '〜ました', fr: 'Poli, passé' },
  masendeshita: { lv: 'N5', jp: '〜ませんでした', fr: 'Poli, passé négatif' },
  nai: { lv: 'N5', jp: '〜ない', fr: 'Négatif (neutre)' },
  ta: { lv: 'N5', jp: '〜た', fr: 'Passé (neutre)' },
  nakatta: { lv: 'N5', jp: '〜なかった', fr: 'Passé négatif (neutre)' },
  te: { lv: 'N5', jp: '〜て', fr: 'Forme en て (liaison, demande)' },
  tai: { lv: 'N5', jp: '〜たい', fr: 'Envie : « je veux… »', will: true },
  mashou: { lv: 'N5', jp: '〜ましょう', fr: 'Invitation : « faisons… »', will: true },
  naide: { lv: 'N4', jp: '〜ないで', fr: '« Sans… » / « ne… pas, s’il te plaît »' },
  vol: { lv: 'N4', jp: '〜う／〜よう', fr: 'Volitif neutre : « faisons ! »', will: true },
  pot: { lv: 'N4', jp: '〜える／〜られる', fr: 'Potentiel : « pouvoir… »', will: true },
  ba: { lv: 'N4', jp: '〜ば', fr: 'Conditionnel en ば : « si… »' },
  tara: { lv: 'N4', jp: '〜たら', fr: 'Conditionnel en たら : « si, quand… »' },
  imp: { lv: 'N4', jp: '〜え／〜ろ', fr: 'Impératif (très direct)', will: true },
  pass: { lv: 'N4', jp: '〜れる／〜られる', fr: 'Passif : « être …é »', will: true },
  caus: { lv: 'N4', jp: '〜せる／〜させる', fr: 'Causatif : « faire faire »', will: true },
  causpass: { lv: 'N3', jp: '〜される／〜させられる', fr: 'Causatif-passif : « être forcé de »', will: true },
  aneg: { lv: 'N5', adj: true, jp: '〜くない／〜じゃない', fr: 'Négatif' },
  apast: { lv: 'N5', adj: true, jp: '〜かった／〜だった', fr: 'Passé' },
  apastneg: { lv: 'N5', adj: true, jp: '〜くなかった／〜じゃなかった', fr: 'Passé négatif' },
  ate: { lv: 'N5', adj: true, jp: '〜くて／〜で', fr: 'Liaison : « …et… »' },
  aadv: { lv: 'N4', adj: true, jp: '〜く／〜に', fr: 'Adverbe : « …ment »' },
  aba: { lv: 'N4', adj: true, jp: '〜ければ／〜なら', fr: 'Conditionnel : « si… »' },
  asou: { lv: 'N4', adj: true, jp: '〜そう', fr: '« Avoir l’air… »' },
  sonkei: { lv: 'keigo', keigo: true, jp: '尊敬語（そんけいご）', fr: 'Respect : c’est l’autre qui agit' },
  kenjou: { lv: 'keigo', keigo: true, jp: '謙譲語（けんじょうご）', fr: 'Humilité : c’est moi qui agis' },
};
export const LEVEL_FORMS = {
  N5: ['masu', 'masen', 'mashita', 'masendeshita', 'nai', 'ta', 'nakatta', 'te', 'tai', 'aneg', 'apast', 'apastneg', 'ate'],
  N4: ['te', 'ta', 'nai', 'naide', 'vol', 'pot', 'ba', 'tara', 'imp', 'pass', 'caus', 'aadv', 'aba', 'asou', 'mashou'],
  N3: ['pot', 'pass', 'caus', 'causpass', 'ba', 'vol', 'imp', 'tara', 'naide', 'aba', 'asou'],
  keigo: ['sonkei', 'kenjou'],
};

// --- Kana ---------------------------------------------------------------------------------------------
const ROW = { う: 'わいうえお', く: 'かきくけこ', ぐ: 'がぎぐげご', す: 'さしすせそ', つ: 'たちつてと', ぬ: 'なにぬねの', ぶ: 'ばびぶべぼ', む: 'まみむめも', る: 'らりるれろ' };
const TE = { う: 'って', つ: 'って', る: 'って', む: 'んで', ぶ: 'んで', ぬ: 'んで', く: 'いて', ぐ: 'いで', す: 'して' };
const toTa = t => t.replace(/て$/, 'た').replace(/で$/, 'だ');
export const plainOf = w => w.replace(/（[^）]*）/g, '');
export const kanaOf = w => w.replace(/([㐀-鿿々]+)（([^）]+)）/g, '$2');

// Formes spéciales de respect : いらっしゃる → いらっしゃいます, くださる → ください…
const HONO = /(?:いらっしゃ|なさ|くださ|下（くだ）さ|おっしゃ|ござ)る$/;

/** Toutes les formes d'un verbe ; renvoie { forme: [réponses] } */
export function verbForms(v) {
  const w = v.w, c = HONO.test(w) ? 'hono' : v.c;
  const out = {};
  const set = (k, ...xs) => { out[k] = xs; };
  let stemI, stemA, stemE, stemO, te, base = w.slice(0, -1);
  if (c === 's') {
    const n = w.slice(0, -2);
    set('masu', n + 'します'); set('nai', n + 'しない'); set('te', n + 'して'); set('vol', n + 'しよう');
    set('pot', n + 'できる'); set('ba', n + 'すれば'); set('imp', n + 'しろ', n + 'せよ'); set('pass', n + 'される');
    set('caus', n + 'させる'); set('causpass', n + 'させられる'); stemI = n + 'し';
  } else if (c === 'k') {
    const n = w.replace(/来（く）る$/, '');
    const K = r => `${n}来（${r}）`;
    set('masu', K('き') + 'ます'); set('nai', K('こ') + 'ない'); set('te', K('き') + 'て'); set('vol', K('こ') + 'よう');
    set('pot', K('こ') + 'られる'); set('ba', K('く') + 'れば'); set('imp', K('こ') + 'い'); set('pass', K('こ') + 'られる');
    set('caus', K('こ') + 'させる'); set('causpass', K('こ') + 'させられる'); stemI = K('き');
  } else if (c === 'i') {
    stemI = base;
    set('masu', base + 'ます'); set('nai', base + 'ない'); set('te', base + 'て'); set('vol', base + 'よう');
    set('pot', base + 'られる'); set('ba', base + 'れば'); set('imp', base + 'ろ'); set('pass', base + 'られる');
    set('caus', base + 'させる'); set('causpass', base + 'させられる');
  } else {
    const e = w.slice(-1), row = ROW[e];
    if (!row) return {};
    stemA = base + row[0]; stemI = base + row[1]; stemE = base + row[3]; stemO = base + row[4];
    te = c === 'iku' ? base + 'って' : base + TE[e];
    set('masu', (c === 'hono' ? base + 'い' : stemI) + 'ます'); set('nai', c === 'aru' ? 'ない' : stemA + 'ない'); set('te', te);
    set('vol', stemO + 'う'); set('pot', stemE + 'る'); set('ba', stemE + 'ば');
    set('imp', c === 'hono' ? base + 'い' : stemE); set('pass', stemA + 'れる'); set('caus', stemA + 'せる');
    set('causpass', ...(e === 'す' ? [stemA + 'せられる'] : [stemA + 'される', stemA + 'せられる']));
    if (c === 'hono') stemI = base + 'り';
  }
  const m = out.masu[0].replace(/ます$/, '');
  set('masen', m + 'ません'); set('mashita', m + 'ました'); set('masendeshita', m + 'ませんでした'); set('mashou', m + 'ましょう');
  set('ta', ...out.te.map(toTa));
  set('tara', ...out.ta.map(x => x + 'ら'));
  const nai = out.nai[0];
  set('nakatta', nai.replace(/い$/, 'かった')); set('naide', nai + 'で');
  set('tai', (stemI || m) + 'たい');
  return out;
}

/** Formes d'un adjectif */
export function adjForms(a) {
  const w = a.w, out = {};
  const set = (k, ...xs) => { out[k] = xs; };
  if (a.c === 'na') {
    set('aneg', w + 'じゃない', w + 'ではない'); set('apast', w + 'だった'); set('apastneg', w + 'じゃなかった', w + 'ではなかった');
    set('ate', w + 'で'); set('aadv', w + 'に'); set('aba', w + 'なら', w + 'ならば', w + 'であれば'); set('asou', w + 'そう');
    return out;
  }
  const st = a.c === 'ii' ? w.slice(0, -2) + 'よ' : w.slice(0, -1);
  set('aneg', st + 'くない'); set('apast', st + 'かった'); set('apastneg', st + 'くなかった'); set('ate', st + 'くて');
  set('aadv', st + 'く'); set('aba', st + 'ければ');
  set('asou', a.c === 'ii' ? st + 'さそう' : w === '少（すく）ない' ? '少（すく）なそう' : st + 'そう');
  return out;
}

// --- Keigo --------------------------------------------------------------------------------------------
// [neutre, sens, 尊敬語, 謙譲語 (Ⅰ et Ⅱ)]
export const KEIGO_SPECIAL = [
  ['行（い）く', 'aller', ['いらっしゃる', 'おいでになる', 'お越（こ）しになる'], ['伺（うかが）う', '参（まい）る']],
  ['来（く）る', 'venir', ['いらっしゃる', 'おいでになる', 'お越（こ）しになる', 'お見（み）えになる', '見（み）える'], ['伺（うかが）う', '参（まい）る']],
  ['いる', 'être là', ['いらっしゃる', 'おいでになる'], ['おる']],
  ['言（い）う', 'dire', ['おっしゃる'], ['申（もう）す', '申（もう）し上（あ）げる']],
  ['する', 'faire', ['なさる'], ['いたす', '致（いた）す']],
  ['食（た）べる', 'manger', ['召（め）し上（あ）がる'], ['いただく', '頂（いただ）く']],
  ['飲（の）む', 'boire', ['召（め）し上（あ）がる'], ['いただく', '頂（いただ）く']],
  ['見（み）る', 'voir, regarder', ['ご覧（らん）になる', '御覧（ごらん）になる'], ['拝見（はいけん）する']],
  ['会（あ）う', 'rencontrer', ['お会（あ）いになる'], ['お目（め）にかかる']],
  ['聞（き）く', 'demander, écouter', ['お聞（き）きになる'], ['伺（うかが）う', '拝聴（はいちょう）する', 'お聞（き）きする']],
  ['知（し）っている', 'savoir, connaître', ['ご存（ぞん）じだ', 'ご存（ぞん）じです'], ['存（ぞん）じている', '存（ぞん）じております', '存（ぞん）じ上（あ）げている']],
  ['くれる', 'me donner', ['くださる', '下（くだ）さる'], []],
  ['もらう', 'recevoir', [], ['いただく', '頂（いただ）く']],
  ['あげる', 'donner', [], ['差（さ）し上（あ）げる']],
  ['見（み）せる', 'montrer', ['お見（み）せになる'], ['お目（め）にかける', 'ご覧（らん）に入（い）れる', 'お見（み）せする']],
  ['寝（ね）る', 'dormir', ['お休（やす）みになる'], []],
  ['着（き）る', 'porter (un vêtement)', ['お召（め）しになる'], []],
  ['思（おも）う', 'penser', ['お思（おも）いになる'], ['存（ぞん）じる']],
  ['借（か）りる', 'emprunter', ['お借（か）りになる'], ['拝借（はいしゃく）する', 'お借（か）りする']],
  ['訪（たず）ねる', 'rendre visite', ['お訪（たず）ねになる'], ['伺（うかが）う', 'お邪魔（じゃま）する']],
  ['死（し）ぬ', 'mourir', ['お亡（な）くなりになる', '亡（な）くなる'], []],
  ['住（す）む', 'habiter', ['お住（す）まいになる', '住（す）んでいらっしゃる'], []],
];
// Noms d'action en する qui prennent ご (sinon お)
const SURU_KEIGO = [['利用（りよう）する', 'utiliser (un service)', 'ご'], ['説明（せつめい）する', 'expliquer', 'ご'], ['連絡（れんらく）する', 'contacter', 'ご'],
  ['案内（あんない）する', 'guider', 'ご'], ['相談（そうだん）する', 'consulter', 'ご'], ['紹介（しょうかい）する', 'présenter', 'ご'],
  ['出席（しゅっせき）する', 'assister (à une réunion)', 'ご'], ['確認（かくにん）する', 'vérifier', 'ご'], ['電話（でんわ）する', 'téléphoner', 'お']];
const moraCount = s => kanaOf(s).replace(/[ゃゅょぁぃぅぇぉ]/g, '').length;
const stemOf = v => { const f = verbForms(v).masu?.[0]; return f ? f.replace(/ます$/, '') : null; };

/** Questions de keigo : { w, m, form: 'sonkei'|'kenjou', accept, rule } */
export function keigoItems() {
  const out = [];
  KEIGO_SPECIAL.forEach(([w, m, so, ke]) => {
    if (so.length) out.push({ w, m, form: 'sonkei', accept: so, special: true });
    if (ke.length) out.push({ w, m, form: 'kenjou', accept: ke, special: true });
  });
  const special = new Set(KEIGO_SPECIAL.map(x => x[0]));
  VERBS.forEach(v => {
    if (special.has(v.w) || v.auto || v.c === 's' || v.c === 'k') return;
    const st = stemOf(v);
    if (!st || moraCount(st) < 2) return;
    if (!v.ns) out.push({ w: v.w, m: v.m, form: 'sonkei', accept: [`お${st}になる`], rule: `お + radical en -i (${st}) + になる` });
    if (v.kj) out.push({ w: v.w, m: v.m, form: 'kenjou', accept: [`お${st}する`, `お${st}いたす`], rule: `お + radical en -i (${st}) + する (ou いたす)` });
  });
  SURU_KEIGO.forEach(([w, m, p]) => {
    const n = w.replace(/する$/, '');
    out.push({ w, m, form: 'sonkei', accept: [`${p}${n}になる`, `${p}${n}なさる`, `${n}なさる`], rule: `${p} + ${n} + になる (ou なさる)` });
    out.push({ w, m, form: 'kenjou', accept: [`${p}${n}する`, `${p}${n}いたす`], rule: `${p} + ${n} + する (ou いたす)` });
  });
  // Les formes polies (〜ます) des réponses sont acceptées aussi
  out.forEach(it => { it.accept = [...new Set([...it.accept, ...it.accept.flatMap(politeOf)])]; });
  return out;
}
const ICHIDAN_K = /(?:上（あ）げる|存（ぞん）じる|かける|入（い）れる|見（み）える)$/;
function politeOf(a) {
  if (/だ$/.test(a)) return [a.replace(/だ$/, 'です')];
  if (/です$|ます$|おります$/.test(a)) return [];
  if (/ている$/.test(a)) return [a.replace(/いる$/, 'います')];
  if (HONO.test(a)) return [a.replace(/る$/, 'います')];
  if (/する$/.test(a)) return [a.replace(/する$/, 'します')];
  if (ICHIDAN_K.test(a)) return [a.replace(/る$/, 'ます')];
  const f = verbForms({ w: a, c: 'g' }).masu;
  return f || [];
}

// --- Explications -------------------------------------------------------------------------------------
const GROUP = { g: 'godan (groupe 1)', i: 'ichidan (groupe 2)', s: 'irrégulier (する)', k: 'irrégulier (来る)', iku: 'godan, avec une exception en て (行く)', aru: 'godan, négatif irrégulier (ある)' };
export const groupLabel = v => v.adj ? (v.c === 'na' ? 'adjectif en -な' : v.c === 'ii' ? 'adjectif en -い irrégulier (いい → よ…)' : 'adjectif en -い') : GROUP[v.c] || '';

/** Règle courte expliquant comment on obtient la forme */
export function ruleFor(v, form) {
  if (v.adj) {
    if (v.c === 'na') return { aneg: 'Adjectif en -な : + じゃない (écrit : ではない)', apast: 'Adjectif en -な : + だった', apastneg: 'Adjectif en -な : + じゃなかった', ate: 'Adjectif en -な : + で', aadv: 'Adjectif en -な : + に', aba: 'Adjectif en -な : + なら', asou: 'Adjectif en -な : + そう' }[form];
    const ii = v.c === 'ii' ? ' (いい se conjugue à partir de よい)' : '';
    return { aneg: `い → くない${ii}`, apast: `い → かった${ii}`, apastneg: `い → くなかった${ii}`, ate: `い → くて${ii}`, aadv: `い → く${ii}`, aba: `い → ければ${ii}`, asou: v.c === 'ii' ? 'いい → よさそう (exception)' : 'on enlève い + そう' }[form];
  }
  const e = v.w.slice(-1), row = ROW[e] || '';
  if (v.c === 's') return { masu: 'する → します', nai: 'する → しない', te: 'する → して', ta: 'する → した', vol: 'する → しよう', pot: 'する → できる', ba: 'する → すれば', imp: 'する → しろ', pass: 'する → される', caus: 'する → させる', causpass: 'する → させられる', tai: 'する → したい', naide: 'する → しないで', tara: 'する → したら' }[form] || 'する est irrégulier : forme à connaître par cœur';
  if (v.c === 'k') return { masu: '来（く）る → 来（き）ます', nai: '来（く）る → 来（こ）ない', te: '来（く）る → 来（き）て', ta: '来（く）る → 来（き）た', vol: '来（く）る → 来（こ）よう', pot: '来（く）る → 来（こ）られる', ba: '来（く）る → 来（く）れば', imp: '来（く）る → 来（こ）い', pass: '来（く）る → 来（こ）られる', caus: '来（く）る → 来（こ）させる', causpass: '来（く）る → 来（こ）させられる' }[form] || '来（く）る est irrégulier : le kanji change de lecture (く・き・こ)';
  if (v.c === 'i') {
    const suf = { masu: 'ます', masen: 'ません', mashita: 'ました', masendeshita: 'ませんでした', nai: 'ない', ta: 'た', nakatta: 'なかった', te: 'て', tai: 'たい', mashou: 'ましょう', naide: 'ないで', vol: 'よう', pot: 'られる', ba: 'れば', tara: 'たら', imp: 'ろ', pass: 'られる', caus: 'させる', causpass: 'させられる' }[form];
    return `Ichidan : on enlève る et on ajoute ${suf}`;
  }
  const special = c => c === 'aru' && /nai|nakatta|naide/.test(form) ? 'ある → ない (exception : pas de ✘あらない)' : null;
  if (special(v.c)) return special(v.c);
  const trap = v.trap ? ' — piège : il finit en -iる/-eる mais c\'est un godan' : '';
  const r = (from, to) => `Godan en ${e} : ${from} → ${to}${trap}`;
  switch (form) {
    case 'masu': case 'masen': case 'mashita': case 'masendeshita': case 'tai': case 'mashou':
      return r(e, row[1] + ' + ' + FORMS[form].jp.replace('〜', ''));
    case 'nai': case 'nakatta': case 'naide': return r(e, row[0] + ' + ' + FORMS[form].jp.replace('〜', '')) + (e === 'う' ? ' (う devient わ, pas あ)' : '');
    case 'te': case 'ta': case 'tara':
      if (v.c === 'iku') return '行（い）く : exception, 行（い）って／行（い）った (pas ✘行いて)';
      return r(e, form === 'te' ? TE[e] : toTa(TE[e]) + (form === 'tara' ? 'ら' : ''));
    case 'vol': return r(e, row[4] + 'う');
    case 'pot': return r(e, row[3] + 'る');
    case 'ba': return r(e, row[3] + 'ば');
    case 'imp': return r(e, row[3]);
    case 'pass': return r(e, row[0] + 'れる');
    case 'caus': return r(e, row[0] + 'せる');
    case 'causpass': return r(e, row[0] + (e === 'す' ? 'せられる' : 'される (ou せられる)'));
  }
  return '';
}

/** Une question : { v, form, accept[], rule } (verbe ou adjectif) */
export function makeItem(v, form) {
  const forms = v.adj ? adjForms(v) : verbForms(v);
  const accept = forms[form];
  if (!accept) return null;
  return { v, form, accept, rule: ruleFor(v, form) };
}
/** Formes qu'on peut demander pour un mot */
export function formsFor(v, allowed) {
  return allowed.filter(f => {
    const F = FORMS[f];
    if (!F || F.keigo) return false;
    if (!!F.adj !== !!v.adj) return false;
    if (v.auto && F.will) return false;
    if (v.c === 'aru' && !['masu', 'masen', 'mashita', 'masendeshita', 'nai', 'ta', 'nakatta', 'te', 'ba', 'tara'].includes(f)) return false;
    if (v.adj && f === 'asou' && /^(?:好|嫌|有名|大切|必要)/.test(plainOf(v.w))) return false;
    return true;
  });
}
