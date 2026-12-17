// 場面 Scènes de keigo : de vrais dialogues (hôtel, bureau, téléphone, entretien…), lus à deux voix,
// avec des notes sur chaque forme, puis un jeu de rôle où l'on choisit soi-même la bonne réplique.
import { h, ruby, jr, shuffle, toast } from './util.js?v=20261217131558';
import * as S from './srs.js?v=20261217131558';
import { speak, speakLines, stop as stopVoice, supported as voiceOK } from './voice.js?v=20261217131558';
import { play as sfx } from './sfx.js?v=20261217131558';
import { burst, celebrate } from './celebrate.js?v=20261217131558';

// Chaque scène : contexte, rôles (A = l'autre, B = toi), répliques [qui, japonais, français, note],
// et questions de jeu de rôle : à la réplique `at`, trouver la bonne parmi des pièges expliqués.
export const SCENES = [
  {
    ja: '夜（よる）のホテルに到着（とうちゃく）', fr: 'Une arrivée à l’hôtel en soirée', k: '宿',
    ctx: 'Il est 22 h. Tu travailles à la réception d’un hôtel et un client arrive. C’est le keigo du service client : on s’abaisse (謙譲語) et on élève le client (尊敬語).',
    roles: ['Le client', 'Toi, réceptionniste'],
    lines: [
      ['B', 'いらっしゃいませ。こんばんは。', 'Bienvenue, bonsoir.'],
      ['A', 'こんばんは。予約（よやく）している田中（たなか）です。', 'Bonsoir, j’ai une réservation au nom de Tanaka.'],
      ['B', '田中（たなか）様（さま）でございますね。お待（ま）ちしておりました。', 'Monsieur Tanaka, nous vous attendions.', 'お待ちしておりました : お〜する (humble, j’attends pour vous) + おる (humble Ⅱ). La formule d’accueil par excellence.'],
      ['B', '恐（おそ）れ入（い）りますが、こちらにお名前（なまえ）とご住所（じゅうしょ）をご記入（きにゅう）いただけますか。', 'Excusez-moi, pourriez-vous inscrire ici votre nom et votre adresse ?', 'ご記入いただけますか : « pourriez-vous me faire la faveur de remplir ». 恐れ入りますが adoucit la demande.'],
      ['A', 'はい。……これでいいですか。', 'Oui… comme ça, c’est bon ?'],
      ['B', 'ありがとうございます。お部屋（へや）は８階（かい）の８０５号室（ごうしつ）でございます。', 'Merci. Votre chambre est la 805, au 8e étage.', 'でございます : version très polie de です pour une chose.'],
      ['A', '朝（あさ）ごはんは何時（なんじ）からですか。', 'Le petit-déjeuner, c’est à partir de quelle heure ?'],
      ['B', '朝食（ちょうしょく）は７時（じ）から、１階（かい）のレストランでご用意（ようい）しております。', 'Le petit-déjeuner est servi dès 7 h au restaurant du rez-de-chaussée.', 'ご用意しております : ご〜する (humble) + おる : c’est nous qui préparons, pour le client.'],
      ['B', 'どうぞごゆっくりお休（やす）みくださいませ。', 'Reposez-vous bien.', 'お休みください : demande très polie (お〜ください) ; ませ la rend encore plus douce.'],
    ],
    quiz: [
      { at: 2, wrong: [['田中（たなか）様（さま）ですね。お待（ま）ちになりました。', 'お待ちになる est du respect : il élève la personne qui attend. Ici c’est TOI qui attendais : il faut l’humble お待ちする.'],
        ['田中（たなか）さんだね。待（ま）ってたよ。', 'Familier : impossible avec un client.']] },
      { at: 3, wrong: [['こちらにお名前（なまえ）とご住所（じゅうしょ）をご記入（きにゅう）してください。', 'Faute très courante : ご記入する est humble (pour soi). Pour demander, on dit ご記入ください ou ご記入いただけますか.'],
        ['ここに名前（なまえ）と住所（じゅうしょ）を書（か）いて。', 'Un ordre familier : jamais envers un client.']] },
    ],
  },
  {
    ja: '新（あたら）しい職場（しょくば）での自己紹介（じこしょうかい）', fr: 'Se présenter dans un nouveau travail', k: '紹',
    ctx: 'Premier jour dans une entreprise japonaise. Ton chef te présente à l’équipe, puis c’est à toi de te présenter. On parle de soi avec l’humble (謙譲語).',
    roles: ['Ton chef (課長)', 'Toi'],
    lines: [
      ['A', 'みなさん、今日（きょう）から一緒（いっしょ）に働（はたら）くマルタンさんです。', 'Tout le monde, voici Martin, qui travaille avec nous à partir d’aujourd’hui.'],
      ['B', 'はじめまして。本日（ほんじつ）からお世話（せわ）になります、マルタンと申（もう）します。', 'Enchanté. Je compte sur vous à partir d’aujourd’hui ; je m’appelle Martin.', '申します : humble de 言う. 本日 = aujourd’hui, en plus soutenu. お世話になります : « je vais être à votre charge », formule d’arrivée.'],
      ['B', 'フランスから参（まい）りました。', 'Je viens de France.', '参りました : humble Ⅱ de 来る, pour parler poliment de ses propres déplacements.'],
      ['B', '至（いた）らない点（てん）も多（おお）いかと存（ぞん）じますが、どうぞよろしくお願（ねが）いいたします。', 'J’aurai sûrement encore des lacunes, mais je compte sur vous.', '存じます : humble de 思う. お願いいたします : la version la plus polie de お願いします.'],
      ['A', 'マルタンさんは日本語（にほんご）がとても上手（じょうず）なんですよ。', 'Martin parle très bien japonais, vous savez.'],
      ['B', 'いえいえ、まだまだ勉強中（べんきょうちゅう）です。いろいろ教（おし）えていただければ幸（さいわ）いです。', 'Mais non, j’apprends encore. Je serais heureux que vous m’appreniez plein de choses.', 'On ne prend jamais un compliment tel quel : on le renvoie modestement. 〜ていただければ幸いです = « je vous serais reconnaissant de… ».'],
    ],
    quiz: [
      { at: 1, wrong: [['はじめまして。マルタンとおっしゃいます。', 'おっしゃる est du respect : on ne l’utilise JAMAIS pour soi. Pour se présenter : 申します.'],
        ['はじめまして。マルタンでございます、よろしくね。', 'よろしくね est familier : il casse tout le reste. Et on ajoute お世話になります le premier jour.']] },
      { at: 2, wrong: [['フランスからいらっしゃいました。', 'いらっしゃる élève celui qui vient : impossible pour toi-même. On dit 参りました.'],
        ['フランスから来（き）たっす。', '〜っす : jargon familier (entre jeunes, en club de sport). À éviter au travail.']] },
    ],
  },
  {
    ja: '注文（ちゅうもん）と違（ちが）う飲（の）み物（もの）', fr: 'Une boisson servie par erreur', k: '珈',
    ctx: 'Tu es serveur dans un café. Une cliente a reçu un café chaud alors qu’elle avait commandé un café glacé. Il faut s’excuser et corriger, sans tomber dans le « keigo de petit boulot ».',
    roles: ['La cliente', 'Toi, serveur'],
    lines: [
      ['A', 'すみません、アイスコーヒーを頼（たの）んだんですが……。', 'Excusez-moi, j’avais commandé un café glacé…'],
      ['B', '大変（たいへん）申（もう）し訳（わけ）ございません。すぐにお取（と）り替（か）えいたします。', 'Je suis vraiment désolé. Je vous le change tout de suite.', 'お取り替えいたします : お〜いたす, l’humble le plus poli. 申し訳ございません : excuse formelle.'],
      ['B', '少々（しょうしょう）お待（ま）ちいただけますでしょうか。', 'Pourriez-vous patienter un instant ?', 'お待ちいただく + ますでしょうか : demande très délicate.'],
      ['A', 'はい、大丈夫（だいじょうぶ）です。', 'Oui, pas de problème.'],
      ['B', 'お待（ま）たせいたしました。アイスコーヒーでございます。', 'Désolé de l’attente. Voici votre café glacé.', 'お待たせいたしました : « je vous ai fait attendre », formule obligée quand on revient.'],
      ['B', 'こちらのホットコーヒーは、お下（さ）げしてもよろしいでしょうか。', 'Puis-je débarrasser ce café chaud ?', 'お下げする : humble (je débarrasse pour vous). よろしいでしょうか : très poli.'],
      ['A', 'はい、お願（ねが）いします。', 'Oui, s’il vous plaît.'],
    ],
    quiz: [
      { at: 1, wrong: [['すみません。すぐにお取（と）り替（か）えになります。', 'お〜になる est du respect : il élèverait TON propre geste. Pour toi : お取り替えいたします.'],
        ['あ、ごめん。すぐ替（か）えるね。', 'Familier : un client ne se tutoie pas.']] },
      { at: 4, wrong: [['お待（ま）たせしました。アイスコーヒーになります。', '« 〜になります » est critiqué : rien ne « devient » un café glacé. C’est du keigo de manuel (バイト敬語). On dit でございます.'],
        ['お待（ま）たせいたしました。アイスコーヒーでいらっしゃいます。', 'でいらっしゃる élève une PERSONNE. Pour une chose : でございます.']] },
    ],
  },
  {
    ja: '電話（でんわ）の伝言（でんごん）', fr: 'Prendre un message au téléphone', k: '電',
    ctx: 'Tu travailles chez Sakura Shōji. Un client appelle et demande ton chef, M. Yamada, qui est en réunion. Piège : face à l’extérieur (ソト), ton chef fait partie de ton camp (ウチ) : on ne l’élève pas.',
    roles: ['Le client (M. Kimura)', 'Toi'],
    lines: [
      ['B', 'お電話（でんわ）ありがとうございます。さくら商事（しょうじ）でございます。', 'Merci de votre appel, Sakura Shōji, j’écoute.'],
      ['A', 'みなと貿易（ぼうえき）の木村（きむら）と申（もう）します。山田（やまだ）課長（かちょう）はいらっしゃいますか。', 'Ici Kimura, de Minato Trading. Le chef de service Yamada est-il là ?'],
      ['B', '申（もう）し訳（わけ）ございません。山田（やまだ）はただいま会議中（かいぎちゅう）でございます。', 'Je suis désolé, Yamada est en réunion en ce moment.', 'Ni 課長 ni さん : devant un client, on parle de son chef comme de soi-même (ウチ・ソト). Le client, lui, dit 山田課長.'],
      ['B', '会議（かいぎ）が終（お）わり次第（しだい）、こちらからお電話（でんわ）いたしましょうか。', 'Voulez-vous que nous vous rappelions dès la fin de la réunion ?', 'お電話いたしましょうか : offre humble. 〜次第 = dès que.'],
      ['A', 'では、お願（ねが）いします。明日（あした）の打（う）ち合（あ）わせの件（けん）だとお伝（つた）えください。', 'Alors oui. Dites-lui que c’est au sujet de la réunion de demain.'],
      ['B', 'かしこまりました。明日（あした）の打（う）ち合（あ）わせの件（けん）でございますね。山田（やまだ）に申（もう）し伝（つた）えます。', 'Bien. Au sujet de la réunion de demain. Je transmettrai à Yamada.', 'かしこまりました : « bien compris », très poli. 申し伝える : humble de 伝える, quand on transmet à quelqu’un de son camp.'],
      ['B', '私（わたくし）、鈴木（すずき）が承（うけたまわ）りました。', 'C’est moi, Suzuki, qui ai pris le message.', '承る : humble de 受ける・聞く. On donne son nom pour que le client sache qui a pris le message.'],
    ],
    quiz: [
      { at: 2, wrong: [['申（もう）し訳（わけ）ございません。山田（やまだ）課長（かちょう）はただいま会議中（かいぎちゅう）でいらっしゃいます。', 'Erreur classique : tu élèves ton propre chef devant un client. Face à l’extérieur : 山田は…でございます.'],
        ['山田（やまだ）さんは今（いま）、会議（かいぎ）です。', 'さん sur ton chef face à un client est une faute, et le ton est trop simple.']] },
      { at: 5, wrong: [['了解（りょうかい）です。山田（やまだ）にお伝（つた）えになります。', '了解です est trop familier avec un client, et お伝えになる (respect) élève ton propre geste.'],
        ['かしこまりました。山田（やまだ）様（さま）に申（もう）し上（あ）げます。', '様 sur ton chef, et 申し上げる (humble Ⅰ) élève Yamada, qui est de ton camp : à éviter devant un client.']] },
    ],
  },
  {
    ja: '来客（らいきゃく）の応対（おうたい）', fr: 'Recevoir une visiteuse', k: '客',
    ctx: 'Tu es à l’accueil de ton entreprise. Une visiteuse d’une autre société arrive pour un rendez-vous avec ton directeur, M. Satō.',
    roles: ['La visiteuse (Mme Ito)', 'Toi, à l’accueil'],
    lines: [
      ['A', '失礼（しつれい）いたします。ＡＢＣ社（しゃ）の伊藤（いとう）と申（もう）します。', 'Bonjour, je suis Ito, de la société ABC.'],
      ['A', '２時（じ）に佐藤（さとう）部長（ぶちょう）とお約束（やくそく）をいただいております。', 'J’ai rendez-vous à 14 h avec le directeur Satō.'],
      ['B', '伊藤（いとう）様（さま）でいらっしゃいますね。お待（ま）ちしておりました。', 'Madame Ito, nous vous attendions.', 'でいらっしゃる : respect, pour une personne (≠ でございます pour une chose).'],
      ['B', 'ただいま佐藤（さとう）を呼（よ）んでまいりますので、こちらにおかけになってお待（ま）ちください。', 'Je vais chercher Satō ; asseyez-vous ici, je vous prie.', '呼んでまいります : humble (je vais chercher). おかけになる : respect de « s’asseoir ».'],
      ['A', 'ありがとうございます。', 'Merci.'],
      ['B', 'お飲（の）み物（もの）は、コーヒーと日本茶（にほんちゃ）、どちらになさいますか。', 'Pour la boisson, que prendrez-vous : café ou thé japonais ?', 'なさる : respect de する, pour le choix de la visiteuse.'],
      ['A', 'では、日本茶（にほんちゃ）をお願（ねが）いします。', 'Un thé japonais, s’il vous plaît.'],
    ],
    quiz: [
      { at: 3, wrong: [['ただいま佐藤（さとう）部長（ぶちょう）がいらっしゃいますので、こちらでお待（ま）ちしてください。', 'Deux fautes : tu élèves ton propre directeur devant une visiteuse, et お待ちしてください mélange humble et demande (correct : お待ちください).'],
        ['佐藤（さとう）さん呼（よ）んでくるんで、座（すわ）って待（ま）っててください。', 'Beaucoup trop familier pour accueillir un client.']] },
      { at: 5, wrong: [['お飲（の）み物（もの）は、どちらにいたしますか。', 'いたす est humble : tu abaisserais l’action de ta visiteuse. Pour elle : なさいますか.'],
        ['飲（の）み物（もの）、どっちにする？', 'Familier : on tutoie un ami, pas une visiteuse.']] },
    ],
  },
  {
    ja: '上司（じょうし）への謝罪（しゃざい）', fr: 'S’excuser auprès de son responsable', k: '詫',
    ctx: 'Tu as envoyé à un client un devis avec une erreur de prix. Tu vas voir ton directeur pour t’excuser et expliquer ce que tu as déjà fait.',
    roles: ['Ton directeur (部長)', 'Toi'],
    lines: [
      ['B', '部長（ぶちょう）、今（いま）よろしいでしょうか。', 'Monsieur le directeur, avez-vous un moment ?', 'よろしいでしょうか : la façon polie de demander « c’est possible ? ».'],
      ['A', 'うん、どうしたの？', 'Oui, qu’est-ce qu’il y a ?'],
      ['B', '先（さき）ほど取引先（とりひきさき）にお送（おく）りした見積書（みつもりしょ）に、誤（あやま）りがございました。', 'Le devis que j’ai envoyé tout à l’heure au client contenait une erreur.', 'お送りした : humble, car l’envoi va vers le client. ございました : poli de あった.'],
      ['B', '確認（かくにん）が不十分（ふじゅうぶん）で、大変（たいへん）申（もう）し訳（わけ）ございませんでした。', 'Ma vérification était insuffisante : je suis vraiment désolé.'],
      ['A', 'そうか。先方（せんぽう）には連絡（れんらく）したの？', 'Je vois. Tu as prévenu le client ?'],
      ['B', 'はい、すでにお詫（わ）びのご連絡（れんらく）を差（さ）し上（あ）げ、正（ただ）しいものをお送（おく）りいたしました。', 'Oui, je leur ai déjà présenté mes excuses et envoyé la bonne version.', '差し上げる : humble de あげる. On montre qu’on a déjà réparé : c’est ce qu’un chef veut entendre.'],
      ['B', '今後（こんご）はこのようなことがないよう、十分（じゅうぶん）注意（ちゅうい）いたします。', 'À l’avenir, je ferai très attention pour que cela ne se reproduise pas.'],
    ],
    quiz: [
      { at: 0, wrong: [['部長（ぶちょう）、今（いま）ひま？', 'Familier, et demander si un supérieur « n’a rien à faire » est vexant.'],
        ['部長（ぶちょう）、今（いま）お暇（ひま）でございますか。', 'でございます ne sert pas à élever quelqu’un, et sous-entendre que ton chef s’ennuie reste maladroit. On dit 今よろしいでしょうか.']] },
      { at: 3, wrong: [['確認（かくにん）が不十分（ふじゅうぶん）で、ごめんなさい。', 'ごめんなさい est trop enfantin au travail : 申し訳ございません.'],
        ['確認（かくにん）が不十分（ふじゅうぶん）でいらっしゃいました。', 'でいらっしゃる est du respect : impossible pour sa propre faute.']] },
    ],
  },
  {
    ja: '面接（めんせつ）', fr: 'Un entretien d’embauche', k: '面',
    ctx: 'Entretien dans une entreprise de jeux vidéo. Tu es la candidate. Le vocabulaire clé : 御社 (« votre entreprise », à l’oral) et 弊社 (« notre entreprise », humble).',
    roles: ['Le recruteur', 'Toi, candidate'],
    lines: [
      ['A', 'どうぞ、おかけください。', 'Je vous en prie, asseyez-vous.'],
      ['B', '失礼（しつれい）いたします。', 'Merci (litt. « je me permets »).', 'Dit en s’asseyant : on « dérange » poliment.'],
      ['A', 'では、自己紹介（じこしょうかい）をお願（ねが）いします。', 'Alors, présentez-vous.'],
      ['B', 'マルタン・レアと申（もう）します。本日（ほんじつ）はお時間（じかん）をいただき、ありがとうございます。', 'Je m’appelle Léa Martin. Merci de m’accorder votre temps aujourd’hui.', 'お時間をいただき : humble, on remercie pour le temps reçu.'],
      ['A', '当社（とうしゃ）を志望（しぼう）した理由（りゆう）を教（おし）えてください。', 'Pourquoi avez-vous choisi notre entreprise ?'],
      ['B', '御社（おんしゃ）のゲームで日本語（にほんご）を学（まな）び始（はじ）めたからです。海外向（かいがいむ）けの仕事（しごと）に携（たずさ）わりたいと存（ぞん）じます。', 'Parce que j’ai commencé le japonais avec vos jeux. Je souhaite travailler sur les projets pour l’étranger.', '御社 : « votre entreprise » à l’oral (貴社 à l’écrit). 存じます : humble de 思う.'],
      ['A', 'ありがとうございます。何（なに）か質問（しつもん）はありますか。', 'Merci. Avez-vous des questions ?'],
      ['B', 'はい、一点（いってん）お伺（うかが）いしてもよろしいでしょうか。', 'Oui, puis-je vous poser une question ?', 'お伺いする : 伺う + お〜する. C’est un double humble, mais il est admis par l’usage (慣用).'],
    ],
    quiz: [
      { at: 5, wrong: [['おたくの会社（かいしゃ）のゲームが好（す）きだからです。', 'おたく est familier, presque impoli : en entretien, on dit 御社.'],
        ['弊社（へいしゃ）のゲームで日本語（にほんご）を学（まな）び始（はじ）めたからです。', '弊社 veut dire « NOTRE entreprise » (humble) : c’est l’entreprise de celui qui parle, pas celle du recruteur.']] },
      { at: 7, wrong: [['はい、一（ひと）つお聞（き）きになってもいいですか。', 'お聞きになる est du respect : tu élèverais ta propre question. Humble : お伺いする, お聞きする.'],
        ['はい、ちょっと聞（き）きたいんだけど。', 'Familier : en entretien, ça ne passe pas.']] },
    ],
  },
  {
    ja: 'デパートで', fr: 'Vendeur dans un grand magasin', k: '店',
    ctx: 'Tu es vendeur au rayon accessoires d’un grand magasin. Un client cherche un cadeau. Le japonais des grands magasins est le plus soigné qui soit.',
    roles: ['Le client', 'Toi, vendeur'],
    lines: [
      ['B', 'いらっしゃいませ。何（なに）かお探（さが）しでしょうか。', 'Bienvenue. Vous cherchez quelque chose ?', 'お探し : お + radical, ici un nom de respect (« votre recherche »).'],
      ['A', '母（はは）へのプレゼントを探（さが）しているんですが。', 'Je cherche un cadeau pour ma mère.'],
      ['B', 'さようでございますか。こちらのスカーフはいかがでしょうか。', 'Je vois. Que pensez-vous de cette écharpe ?', 'さようでございますか : そうですか en version très polie. いかがでしょうか : どうですか, en poli.'],
      ['A', 'きれいですね。ほかの色（いろ）もありますか。', 'Elle est jolie. Il y a d’autres couleurs ?'],
      ['B', 'はい、青（あお）と緑（みどり）もございます。ただいまお持（も）ちいたします。', 'Oui, nous l’avons aussi en bleu et en vert. Je vous les apporte.', 'ございます : poli de ある. お持ちいたします : humble (je porte pour vous).'],
      ['A', 'じゃあ、青（あお）にします。', 'Alors je prends la bleue.'],
      ['B', 'かしこまりました。プレゼント用（よう）にお包（つつ）みいたしましょうか。', 'Très bien. Voulez-vous que je l’emballe pour offrir ?', 'お包みいたしましょうか : on propose un service avec l’humble.'],
    ],
    quiz: [
      { at: 4, wrong: [['はい、青（あお）と緑（みどり）もいらっしゃいます。', 'いらっしゃる s’emploie pour des PERSONNES. Pour des objets : ございます.'],
        ['はい、青（あお）と緑（みどり）もございます。ただいまお持（も）ちになります。', 'お持ちになる est du respect : c’est toi qui apportes, donc l’humble お持ちいたします.']] },
      { at: 6, wrong: [['了解（りょうかい）です。プレゼント用（よう）に包（つつ）んでさしあげましょうか。', '了解です est familier, et 〜てさしあげる sonne condescendant : on met en avant le service qu’on « offre ».'],
        ['わかった。包（つつ）む？', 'Familier : impossible en magasin.']] },
    ],
  },
  {
    ja: 'お誘（さそ）いをお断（ことわ）りする', fr: 'Refuser une invitation de son chef', k: '断',
    ctx: 'Ton chef t’invite à boire un verre ce soir, mais tu as déjà un engagement. En japonais, on refuse sans dire « non » : remerciement, excuse, phrase en suspens, puis une porte ouverte.',
    roles: ['Ton chef (課長)', 'Toi'],
    lines: [
      ['A', '今晩（こんばん）、みんなで飲（の）みに行（い）くんだけど、一緒（いっしょ）にどう？', 'Ce soir on va boire un verre tous ensemble, ça te dit ?'],
      ['B', 'お誘（さそ）いいただき、ありがとうございます。', 'Merci beaucoup pour l’invitation.', 'お誘いいただく : humble, on remercie d’abord.'],
      ['B', 'あいにく今晩（こんばん）は先約（せんやく）がございまして……。', 'Malheureusement, j’ai déjà un engagement ce soir…', 'あいにく = « malheureusement ». La phrase reste en suspens : c’est ce qui rend le refus poli.'],
      ['A', 'そうか、残念（ざんねん）だな。', 'Ah, dommage.'],
      ['B', 'せっかく誘（さそ）っていただいたのに、申（もう）し訳（わけ）ありません。', 'Désolé, alors que vous avez eu la gentillesse de m’inviter.', 'せっかく〜のに : « alors que vous avez pris la peine de… ».'],
      ['B', 'また次（つぎ）の機会（きかい）に、ぜひ誘（さそ）ってください。', 'Invitez-moi sans faute la prochaine fois !', 'On termine en ouvrant la porte : le chef ne se sent pas rejeté.'],
    ],
    quiz: [
      { at: 2, wrong: [['今晩（こんばん）は行（い）きたくないです。', 'Trop direct : on n’oppose pas un « non » franc à son chef.'],
        ['あいにく今晩（こんばん）は先約（せんやく）がいらっしゃいまして……。', 'いらっしゃる s’emploie pour des personnes : un engagement « n’est pas là ». On dit ございまして.']] },
      { at: 5, wrong: [['また次（つぎ）の機会（きかい）に、ぜひお誘（さそ）いしてください。', 'お誘いする est humble : pour demander au chef de t’inviter, お誘いください ou 誘ってください.'],
        ['次（つぎ）は行（い）けたら行（い）くね。', 'Familier, et ça sonne comme un refus déguisé.']] },
    ],
  },
  {
    ja: '予約（よやく）の日（ひ）を変（か）える', fr: 'Déplacer un rendez-vous', k: '約',
    ctx: 'Tu as rendez-vous samedi dans un salon de coiffure, mais tu dois le déplacer. Tu appelles : cette fois, c’est toi le client, et tu restes poli avec l’humble.',
    roles: ['Le salon', 'Toi, client'],
    lines: [
      ['A', 'お電話（でんわ）ありがとうございます。ヘアサロン・ハナでございます。', 'Merci de votre appel, salon Hana, j’écoute.'],
      ['B', 'もしもし、土曜日（どようび）の３時（じ）に予約（よやく）しているルノーと申（もう）します。', 'Allô, je m’appelle Renaud, j’ai rendez-vous samedi à 15 h.', '申します : on se présente avec l’humble, même en tant que client.'],
      ['B', '申（もう）し訳（わけ）ないのですが、予約（よやく）の日（ひ）を変更（へんこう）していただくことはできますか。', 'Désolé, mais serait-il possible de changer la date ?', '〜ていただくことはできますか : une demande polie et souple.'],
      ['A', 'かしこまりました。ご希望（きぼう）の日時（にちじ）はございますか。', 'Bien sûr. Avez-vous une date souhaitée ?'],
      ['B', '来週（らいしゅう）の火曜日（かようび）の午後（ごご）は空（あ）いていますか。', 'Mardi prochain après-midi, c’est possible ?'],
      ['A', '火曜日（かようび）でしたら、４時（じ）からお取（と）りできます。', 'Pour mardi, je peux vous réserver à partir de 16 h.', 'お取りできます : humble au potentiel (お〜できる).'],
      ['B', 'では、それでお願（ねが）いします。ご迷惑（めいわく）をおかけしてすみません。', 'Alors ça me va. Désolé pour le dérangement.', 'ご迷惑をおかけする : humble, « je vous cause du tracas ».'],
    ],
    quiz: [
      { at: 2, wrong: [['予約（よやく）の日（ひ）を変更（へんこう）してくれる？', 'Familier : on ne tutoie pas un commerce.'],
        ['予約（よやく）の日（ひ）をご変更（へんこう）になってもいいですか。', 'ご変更になる est du respect : il élèverait TA propre action.']] },
      { at: 6, wrong: [['では、それでお願（ねが）いします。ご迷惑（めいわく）をおかけになってすみません。', 'おかけになる (respect) élève ton propre geste : c’est l’humble おかけする qui convient.'],
        ['じゃあ、それで。', 'Sec et un peu brusque : un merci ou une excuse rend l’échange agréable.']] },
    ],
  },
];

const DONE = 'keigoScenes';
const doneMap = () => S.getExtra(DONE, {}) || {};

/** Liste des scènes (onglet 敬語 des Leçons) */
export function scenesSection() {
  const done = doneMap();
  return h('section.sc-hub',
    h('header.sc-hub-head', h('h2', h('span', { lang: 'ja', html: jr('場面') }), ' Scènes de keigo'),
      h('p.section-note', 'De vraies conversations à écouter à deux voix, avec une note sur chaque forme, puis un jeu de rôle : c’est toi qui choisis la bonne réplique.')),
    h('ol.sc-grid', SCENES.map((sc, i) => h('li', h('a.sc-card', { href: `#/keigo/scene/${i + 1}`, class: `sc-card${done[i + 1] ? ' done' : ''}` },
      h('span.sc-k', { lang: 'ja', 'aria-hidden': 'true' }, sc.k),
      h('span.sc-t', h('small', `場面 ${String(i + 1).padStart(2, '0')}`), h('strong', { lang: 'ja', html: ruby(sc.ja, true) }), h('span', sc.fr)),
      done[i + 1] ? h('span.sc-done', { lang: 'ja' }, '済') : null)))));
}

/** Une scène : écoute guidée, puis jeu de rôle */
export function scenePage(main, n) {
  const sc = SCENES[n - 1];
  if (!sc) { location.hash = '#/lecons/keigo'; return; }
  let showFr = true;
  const chat = h('ol.sc-chat');
  const paintChat = (upto = sc.lines.length, hide = -1) => {
    chat.replaceChildren(...sc.lines.slice(0, upto).map(([who, jp, fr, note], i) => h('li', { class: `sc-line ${who === 'B' ? 'me' : 'them'}${i === hide ? ' hidden' : ''}`, 'data-i': i },
      h('span.sc-who', who === 'B' ? sc.roles[1] : sc.roles[0]),
      h('p.sc-jp', { lang: 'ja', html: ruby(jp, true) }),
      showFr ? h('p.sc-fr', fr) : null,
      note ? h('p.sc-note', '💡 ', h('span', { html: ruby(note, true) })) : null)));
  };
  const lines = () => sc.lines.map(([who, jp]) => ({ text: jp, who: who === 'B' ? 1 : 0 }));
  const listen = h('button.btn.primary', { type: 'button', disabled: !voiceOK || null, onclick: () => {
    speakLines(lines(), { onLine: i => { chat.querySelectorAll('.sc-line').forEach(li => li.classList.toggle('speaking', Number(li.dataset.i) === i)); chat.querySelector(`[data-i="${i}"]`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); },
      onend: () => chat.querySelectorAll('.sc-line').forEach(li => li.classList.remove('speaking')) });
  } }, '▶ Écouter la scène');
  const frBtn = h('button.btn.small', { type: 'button', onclick: () => { showFr = !showFr; frBtn.textContent = showFr ? 'Masquer le français' : 'Afficher le français'; paintChat(); } }, 'Masquer le français');
  const stage = h('div.sc-stage');
  const intro = () => {
    paintChat();
    stage.replaceChildren(
      h('div.sc-tools', listen, frBtn, h('button.btn.small.ghost', { type: 'button', onclick: () => stopVoice() }, '■ Stop')),
      chat,
      h('div.actions', h('button.btn.primary.big', { type: 'button', onclick: roleplay }, 'À toi de jouer ▶')));
  };
  function roleplay() {
    stopVoice();
    const qAt = new Map(sc.quiz.map(q => [q.at, q]));
    let i = 0, ok = 0;
    const box = h('div.sc-rp');
    const step = () => {
      if (i >= sc.lines.length) return finish();
      paintChat(i);
      const q = qAt.get(i);
      if (!q) {
        const [who, jp] = sc.lines[i];
        paintChat(i + 1);
        if (S.getSettings().autoSpeak !== false && voiceOK) speakLines([{ text: jp, who: who === 'B' ? 1 : 0 }]);
        box.replaceChildren(h('div.actions', h('button.btn.primary', { type: 'button', onclick: () => { i++; step(); } }, 'Suivant ▶')));
        box.querySelector('button').focus();
        return;
      }
      const right = sc.lines[i][1];
      const opts = shuffle([[right, null], ...q.wrong]);
      box.replaceChildren(h('p.sc-ask', h('b', 'À toi : '), 'que dis-tu ?'),
        h('div.sc-opts', opts.map(([jp, why], k) => h('button.sc-opt', { type: 'button', lang: 'ja', onclick: e => pickIt(e.currentTarget, jp === right, why) }, h('span.jx-n', String(k + 1)), h('span', { html: ruby(jp, true) })))));
      let first = true;
      function pickIt(btn, good, why) {
        if (good) {
          if (first) ok++;
          sfx('correct', { gap: 0 }); burst(btn, { count: 14 });
          box.querySelectorAll('.sc-opt').forEach(b => { b.disabled = true; });
          btn.classList.add('correct');
          paintChat(i + 1);
          if (voiceOK) speakLines([{ text: right, who: 1 }]);
          box.append(h('p.sc-why.ok', '○ ', h('span', { html: ruby(sc.lines[i][3] || 'Bonne réplique.', true) })),
            h('div.actions', h('button.btn.primary', { type: 'button', onclick: () => { i++; step(); } }, 'Suivant ▶')));
          box.querySelector('.actions button').focus();
        } else {
          first = false;
          sfx('wrong', { gap: 0 });
          btn.disabled = true; btn.classList.add('wrong');
          box.querySelector('.sc-why.ko')?.remove();
          box.querySelector('.sc-opts').after(h('p.sc-why.ko', '× ', h('span', { html: ruby(why, true) }), h('small', ' Essaie encore.')));
        }
      }
    };
    function finish() {
      paintChat();
      const total = sc.quiz.length;
      const map = { ...doneMap(), [n]: Date.now() };
      S.setExtra(DONE, map);
      S.recordLesson();
      window.dispatchEvent(new CustomEvent('sakura:progress', { detail: { kind: 'scene', n } }));
      celebrate({ title: ok === total ? '完璧！' : '修了！', sub: `Scène ${n} terminée`, detail: `${ok} / ${total} répliques trouvées du premier coup` });
      box.replaceChildren(h('div.card.sc-end', h('h3', 'Scène terminée'), h('p', `${ok} / ${total} répliques trouvées du premier coup.`),
        h('div.actions', SCENES[n] ? h('a.btn.primary', { href: `#/keigo/scene/${n + 1}` }, 'Scène suivante') : null,
          h('button.btn', { type: 'button', onclick: () => roleplay() }, 'Rejouer'), h('a.btn.ghost', { href: '#/lecons/keigo' }, 'Toutes les scènes'))));
    }
    stage.replaceChildren(chat, box);
    step();
  }
  main.replaceChildren(h('article.sc-page',
    h('a.back', { href: '#/lecons/keigo' }, 'Leçons de keigo · Scènes'),
    h('header.sc-head', h('span.sc-k.big', { lang: 'ja', 'aria-hidden': 'true' }, sc.k),
      h('div', h('p.kicker', `場面 ${n} / ${SCENES.length}`), h('h1', { lang: 'ja', html: ruby(sc.ja, true) }), h('p.sc-sub', sc.fr))),
    h('div.sc-ctx', h('p', sc.ctx), h('p.small', h('b', 'Rôles : '), `${sc.roles[0]} (à gauche) · ${sc.roles[1]} (à droite)`)),
    stage));
  window.addEventListener('hashchange', () => stopVoice(), { once: true });
  intro();
}
