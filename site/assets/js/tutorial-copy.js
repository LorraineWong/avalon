// Static tutorial copy. Player-entered text is never translated.
export const keys = [
  'entry', 'pitch', 'title', 'local', 'exit', 'replay', 'next', 'identity',
  'propose', 'vote', 'rejected', 'nextLeader', 'approved', 'quest', 'waiting',
  'reveal', 'result', 'skip', 'skipped', 'assassin', 'hit', 'miss', 'home', 'counts'
];
const rows = {
  en: [
    'New to Avalon? Play a practice game', 'Team up with friends, vote, and uncover the traitors in your team.',
    'Practice round', 'About 2 minutes · Five players · Offline practice', 'Exit practice', 'Play again', 'Continue',
    'Only you can see your role. You are a Loyal Servant of Arthur: help Good complete three Quests, and keep Merlin hidden.',
    'You are the Leader. Select two players at the table, then submit your team. The Leader may join their own team.',
    'All five players vote on this team, including players who are not selected. A majority must approve before the Quest can begin.',
    'The proposal was rejected. No Quest cards were played. Leadership now passes to the next player.',
    'The next Leader proposes a different team. You are not on this team; you still get a vote.',
    'The team is approved. Only the selected team members will secretly play Quest cards.',
    'Play your Quest card secretly. Good must play Success. Evil may play Success or Fail.',
    'You are not on this team. Waiting for {0} to secretly play their Quest cards.',
    'Reveal Quest cards', 'Only the number of Success and Fail cards is revealed. Nobody sees who played which card. One Fail defeats this Quest.',
    'Skip to the finale', 'Time jump: the scripted players have now completed three successful Quests. Good still needs Merlin to survive.',
    'You are now seeing the Assassin’s perspective. Select the player you think is Merlin, then confirm your assassination.',
    'You found Merlin. Evil wins despite three successful Quests. Good must protect Merlin’s identity as well as complete Quests.',
    'Merlin survived. Good wins. Three successful Quests only become a victory after Merlin survives the assassination.',
    'Back to Create room', 'Success: {0} · Fail: {1}'
  ],
  zh: [
    '第一次玩？先来一局练习', '和朋友组队、投票，找出藏在队伍里的叛徒。', '练习一轮', '约两分钟 · 五人 · 离线练习', '退出练习', '再玩一次', '继续',
    '只有你能看到自己的身份。你是忠臣：帮助好人完成三次成功任务，同时保护梅林的身份。',
    '你是队长。在圆桌上选择两名队员，再提交队伍。队长也可以选自己。',
    '五个人都要对这支队伍投票，包括没有入选的人。赞成票过半，任务才会开始。',
    '提案被否决了，还没有人出任务牌。现在由下一位队长重新提议。',
    '下一位队长提出了不同的队伍。你没有入选，但仍然要投票。',
    '队伍通过了。接下来只有入选队员秘密出任务牌。',
    '秘密选择你的任务牌。好人只能出成功，坏人可以出成功或失败。',
    '你没有入选。现在正在等 {0} 秘密出任务牌。',
    '揭晓任务牌', '只公布成功牌与失败牌的数量，不公布是谁出的。这次任务只要有一张失败牌就会失败。',
    '跳到终局', '时间跳转：虚拟玩家现已完成三次成功任务。但好人还需要保护梅林活到最后。',
    '现在你是刺客的视角。选择你认为是梅林的人，再确认刺杀。',
    '你找到了梅林。即使已有三次成功任务，坏人仍然获胜。所以好人除了完成任务，还要隐藏梅林的身份。',
    '梅林躲过了刺杀，好人获胜。三次成功任务之后，还要保护梅林不被刺中。',
    '回到首页建房', '成功：{0} · 失败：{1}'
  ],
  'zh-TW': [
    '第一次玩？先來一局練習', '和朋友組隊、投票，找出藏在隊伍裡的叛徒。', '練習一輪', '約兩分鐘 · 五人 · 離線練習', '退出練習', '再玩一次', '繼續',
    '只有你能看到自己的身分。你是忠臣：幫助好人完成三次成功任務，同時保護梅林的身分。',
    '你是隊長。在圓桌上選擇兩名隊員，再提交隊伍。隊長也可以選自己。',
    '五個人都要對這支隊伍投票，包括沒有入選的人。贊成票過半，任務才會開始。',
    '提案被否決，還沒有人出任務牌。現在由下一位隊長重新提議。',
    '下一位隊長提出不同的隊伍。你沒有入選，但仍然要投票。',
    '隊伍通過了。接下來只有入選隊員秘密出任務牌。',
    '秘密選擇你的任務牌。好人只能出成功，壞人可以出成功或失敗。',
    '你沒有入選。現在正在等 {0} 秘密出任務牌。',
    '揭曉任務牌', '只公布成功牌與失敗牌的數量，不公布是誰出的。這次任務只要有一張失敗牌就會失敗。',
    '跳到終局', '時間跳轉：虛擬玩家現已完成三次成功任務。但好人還需要保護梅林活到最後。',
    '現在你是刺客的視角。選擇你認為是梅林的人，再確認刺殺。',
    '你找到了梅林。即使已有三次成功任務，壞人仍然獲勝。所以好人除了完成任務，還要隱藏梅林的身分。',
    '梅林躲過了刺殺，好人獲勝。三次成功任務之後，還要保護梅林不被刺中。',
    '回到首頁建房', '成功：{0} · 失敗：{1}'
  ],
  ru: [
    'Впервые? Сыграйте пробную партию', 'Собирайте команду, голосуйте и находите предателей среди друзей.', 'Учебный раунд', 'Около 2 минут · Пять игроков · Без сети', 'Выйти из обучения', 'Ещё раз', 'Продолжить',
    'Только вы видите свою роль. Вы — Верный слуга Артура: помогите Добру успешно выполнить три задания и скрывайте Мерлина.',
    'Вы — Лидер. Выберите двух игроков за столом и предложите команду. Можно выбрать себя.',
    'Все пять игроков голосуют за команду, даже если не входят в неё. Задание начнётся только при одобрении большинства.',
    'Предложение отклонено. Карты задания ещё не разыгрывались. Право предложить команду переходит следующему Лидеру.',
    'Следующий Лидер предлагает другую команду. Вас в ней нет, но вы всё равно голосуете.',
    'Команда одобрена. Только её участники тайно разыгрывают карты задания.',
    'Тайно выберите карту задания. Добро обязано выбрать Успех. Зло может выбрать Успех или Провал.',
    'Вас нет в команде. Ожидаем, пока {0} тайно разыграют карты задания.',
    'Раскрыть карты задания', 'Видно только количество карт Успеха и Провала. Кто какую карту сыграл, остаётся тайной. Одна карта Провала срывает это задание.',
    'Перейти к финалу', 'Скачок во времени: виртуальные игроки успешно выполнили три задания. Для победы Добра Мерлин должен выжить.',
    'Теперь вы смотрите глазами Убийцы. Выберите предполагаемого Мерлина и подтвердите убийство.',
    'Вы нашли Мерлина. Зло побеждает даже после трёх успешных заданий. Добру нужно также скрывать личность Мерлина.',
    'Мерлин выжил. Добро побеждает. После трёх успешных заданий нужно ещё пережить покушение.',
    'К созданию комнаты', 'Успех: {0} · Провал: {1}'
  ],
  es: [
    '¿Primera vez? Juega una partida de práctica', 'Forma equipos, vota y descubre a los traidores entre tus amigos.', 'Ronda de práctica', 'Unos 2 minutos · Cinco jugadores · Sin conexión', 'Salir de la práctica', 'Volver a jugar', 'Continuar',
    'Solo tú ves tu rol. Eres un Sirviente leal de Arturo: ayuda al Bien a completar tres misiones y oculta a Merlín.',
    'Eres el Líder. Elige a dos jugadores de la mesa y propón el equipo. Puedes incluirte.',
    'Los cinco votan, incluso quienes no están en el equipo. La mayoría debe aprobarlo antes de comenzar la misión.',
    'Propuesta rechazada. Nadie ha jugado cartas de misión. El siguiente Líder propondrá otro equipo.',
    'El siguiente Líder propone otro equipo. No estás incluido, pero también votas.',
    'Equipo aprobado. Solo sus integrantes juegan cartas de misión en secreto.',
    'Elige tu carta en secreto. El Bien debe jugar Éxito. El Mal puede jugar Éxito o Fracaso.',
    'No estás en el equipo. Esperando a que {0} jueguen sus cartas de misión en secreto.',
    'Revelar cartas de misión', 'Solo se revela cuántas cartas de Éxito y Fracaso hay, nunca quién jugó cada una. Un Fracaso basta para perder esta misión.',
    'Saltar al final', 'Salto temporal: los jugadores virtuales han completado tres misiones con éxito. Merlín aún debe sobrevivir.',
    'Ahora ves la perspectiva del Asesino. Elige a quien creas que es Merlín y confirma el asesinato.',
    'Encontraste a Merlín. El Mal gana pese a las tres misiones exitosas. El Bien también debe ocultar su identidad.',
    'Merlín sobrevivió. El Bien gana. Tras tres misiones exitosas, aún debe sobrevivir al asesinato.',
    'Volver a Crear sala', 'Éxito: {0} · Fracaso: {1}'
  ],
  pt: [
    'Primeira vez? Jogue uma partida de treino', 'Monte equipes, vote e descubra os traidores entre seus amigos.', 'Rodada de prática', 'Cerca de 2 minutos · Cinco jogadores · Sem conexão', 'Sair da prática', 'Jogar de novo', 'Continuar',
    'Só você vê seu papel. Você é um Servo Leal de Arthur: ajude o Bem a concluir três missões e mantenha Merlin em segredo.',
    'Você é o Líder. Escolha dois jogadores na mesa e proponha a equipe. Você pode se escolher.',
    'Os cinco jogadores votam, mesmo quem não está na equipe. A maioria precisa aprovar antes da missão começar.',
    'Proposta rejeitada. Ninguém jogou cartas de missão. O próximo Líder vai propor outra equipe.',
    'O próximo Líder propõe outra equipe. Você ficou de fora, mas também vota.',
    'Equipe aprovada. Só os integrantes jogam cartas de missão em segredo.',
    'Escolha sua carta em segredo. O Bem só pode jogar Sucesso. O Mal pode jogar Sucesso ou Fracasso.',
    'Você não está na equipe. Aguardando {0} jogarem suas cartas de missão em segredo.',
    'Revelar cartas de missão', 'Só aparece a quantidade de cartas de Sucesso e Fracasso, nunca quem jogou cada carta. Um Fracasso basta para perder esta missão.',
    'Pular para o final', 'Salto no tempo: os jogadores virtuais concluíram três missões com sucesso. Merlin ainda precisa sobreviver.',
    'Agora você está na perspectiva do Assassino. Escolha quem você acha que é Merlin e confirme o assassinato.',
    'Você encontrou Merlin. O Mal vence mesmo após três missões bem-sucedidas. O Bem também precisa esconder a identidade de Merlin.',
    'Merlin sobreviveu. O Bem vence. Após três missões bem-sucedidas, ainda é preciso sobreviver ao assassinato.',
    'Voltar para Criar sala', 'Sucesso: {0} · Fracasso: {1}'
  ],
  vi: [
    'Lần đầu chơi? Thử một ván luyện tập', 'Lập đội, bỏ phiếu và tìm kẻ phản bội giữa những người bạn.', 'Vòng luyện tập', 'Khoảng 2 phút · Năm người · Ngoại tuyến', 'Thoát luyện tập', 'Chơi lại', 'Tiếp tục',
    'Chỉ bạn thấy vai trò của mình. Bạn là Trung thần của Arthur: giúp phe Thiện hoàn thành ba nhiệm vụ và giữ kín Merlin.',
    'Bạn là Đội trưởng. Chọn hai người trên bàn rồi đề cử đội. Bạn có thể chọn chính mình.',
    'Cả năm người đều bỏ phiếu, kể cả người không trong đội. Đa số phải đồng ý thì nhiệm vụ mới bắt đầu.',
    'Đề cử bị bác bỏ. Chưa ai ra bài nhiệm vụ. Đội trưởng tiếp theo sẽ đề cử đội khác.',
    'Đội trưởng tiếp theo đề cử đội khác. Bạn không trong đội nhưng vẫn bỏ phiếu.',
    'Đội được thông qua. Chỉ thành viên trong đội bí mật ra bài nhiệm vụ.',
    'Bí mật chọn bài nhiệm vụ. Phe Thiện phải ra Thành công. Phe Ác có thể ra Thành công hoặc Thất bại.',
    'Bạn không trong đội. Đang chờ {0} bí mật ra bài nhiệm vụ.',
    'Lật bài nhiệm vụ', 'Chỉ công bố số bài Thành công và Thất bại, không công bố ai ra bài nào. Một bài Thất bại đủ làm nhiệm vụ này thất bại.',
    'Đến phần kết', 'Tua thời gian: người chơi ảo đã hoàn thành ba nhiệm vụ thành công. Merlin vẫn cần sống sót.',
    'Giờ bạn đang ở góc nhìn của Sát thủ. Chọn người bạn nghĩ là Merlin rồi xác nhận ám sát.',
    'Bạn đã tìm ra Merlin. Phe Ác thắng dù có ba nhiệm vụ thành công. Phe Thiện còn phải giấu danh tính Merlin.',
    'Merlin sống sót. Phe Thiện thắng. Sau ba nhiệm vụ thành công, Merlin còn phải thoát khỏi ám sát.',
    'Về Tạo phòng', 'Thành công: {0} · Thất bại: {1}'
  ],
  ja: [
    'はじめての方へ：練習プレイ', '仲間とチームを組み、投票して、隠れた裏切り者を見つけよう。', '練習ラウンド', '約2分 · 5人 · オフライン練習', '練習を終了', 'もう一度遊ぶ', '続ける',
    '自分の役職は自分だけに見えます。あなたは忠臣です。善の陣営の任務を3回成功させ、マーリンの正体を守りましょう。',
    'あなたはリーダーです。円卓から2人を選び、チームを提案してください。自分も選べます。',
    'チーム外の人も含め、5人全員が投票します。過半数の賛成で任務が始まります。',
    '提案は否決されました。任務カードはまだ出されていません。次のリーダーがチームを提案します。',
    '次のリーダーが別のチームを提案します。あなたは選ばれていませんが、投票には参加します。',
    'チームが承認されました。選ばれたメンバーだけが任務カードを秘密で出します。',
    '任務カードを秘密で選んでください。善は成功のみ、悪は成功か失敗を出せます。',
    'あなたはチーム外です。{0} が秘密で任務カードを出すのを待っています。',
    '任務カードを公開', '成功と失敗の枚数だけが公開され、誰が何を出したかは分かりません。この任務は失敗1枚で失敗します。',
    '最終局面へ', '時間を進めます。仮想プレイヤーが任務を3回成功させました。善が勝つには、まだマーリンを守る必要があります。',
    '今は暗殺者の視点です。マーリンだと思う相手を選び、暗殺を確定してください。',
    'マーリンを見つけました。任務が3回成功していても悪の勝利です。善はマーリンの正体も守らなければなりません。',
    'マーリンは生き延び、善の勝利です。任務3回の成功後も、暗殺をかわす必要があります。',
    'ルーム作成に戻る', '成功：{0} · 失敗：{1}'
  ],
  ko: [
    '처음이신가요? 연습 게임 해보기', '친구와 팀을 꾸리고 투표하며 숨어 있는 배신자를 찾아보세요.', '연습 라운드', '약 2분 · 5명 · 오프라인 연습', '연습 나가기', '다시 하기', '계속',
    '내 역할은 나만 볼 수 있습니다. 당신은 충신입니다. 선의 임무를 세 번 성공시키고 멀린의 정체를 지키세요.',
    '당신은 리더입니다. 원탁에서 두 명을 선택하고 팀을 제안하세요. 자신도 선택할 수 있습니다.',
    '팀에 없는 사람도 포함하여 다섯 명 모두 투표합니다. 과반수가 찬성해야 임무가 시작됩니다.',
    '제안이 거부되었습니다. 아직 임무 카드를 내지 않았습니다. 다음 리더가 새 팀을 제안합니다.',
    '다음 리더가 다른 팀을 제안합니다. 당신은 팀에 없지만 투표에는 참여합니다.',
    '팀이 승인되었습니다. 선택된 팀원만 비밀리에 임무 카드를 냅니다.',
    '임무 카드를 비밀리에 선택하세요. 선은 성공만, 악은 성공이나 실패를 낼 수 있습니다.',
    '당신은 팀에 없습니다. {0} 님이 비밀리에 임무 카드를 내기를 기다리고 있습니다.',
    '임무 카드 공개', '성공과 실패 카드 수만 공개되며 누가 어떤 카드를 냈는지는 알 수 없습니다. 이번 임무는 실패 한 장이면 실패합니다.',
    '최종 단계로 건너뛰기', '시간을 건너뜁니다. 가상 플레이어들이 임무를 세 번 성공시켰습니다. 선이 이기려면 아직 멀린이 살아남아야 합니다.',
    '지금은 암살자의 시점입니다. 멀린이라고 생각하는 사람을 선택하고 암살을 확정하세요.',
    '멀린을 찾았습니다. 임무를 세 번 성공했어도 악이 승리합니다. 선은 멀린의 정체도 지켜야 합니다.',
    '멀린이 살아남아 선이 승리했습니다. 임무를 세 번 성공한 뒤에도 암살을 피해야 합니다.',
    '방 만들기로 돌아가기', '성공: {0} · 실패: {1}'
  ]
};
export const copy = Object.fromEntries(Object.entries(rows).map(([lang, values]) => {
  if(values.length !== keys.length) throw new Error('Incomplete tutorial locale: '+lang);
  return [lang, Object.fromEntries(keys.map((key,i)=>[key,values[i]]))];
}));

// Refinements keep the same locale selection and terminology as the room UI.
const refinementKeys=['entryShort','entryMeta','perspective','timeJump','demoHint','pickTarget','confirmStab'];
const refinements={
  en:['Practice first','Learn in 2 min · Learn team building, voting and Quests on your own.','Assassin view · {0}','Why are we at the finale?','This is an action demo, not a deduction test. The middle rounds were skipped, so there is no evidence to solve. Pick any eligible player to see what the assassination changes.','Select a player at the table','Confirm assassination'],
  zh:['先练一局','2 分钟上手 · 一个人练习组队、投票和出任务牌','刺客视角 · {0}','为什么直接到了终局？','这里是操作体验，不是推理测验。中间几轮已跳过，没有足够线索判断谁是梅林。任选一位可选玩家，看看刺杀如何改变胜负。','先在圆桌上选一位玩家','确认刺杀'],
  'zh-TW':['先練一局','2 分鐘上手 · 一個人練習組隊、投票和出任務牌','刺客視角 · {0}','為什麼直接到了終局？','這裡是操作體驗，不是推理測驗。中間幾輪已跳過，沒有足夠線索判斷誰是梅林。任選一位可選玩家，看看刺殺如何改變勝負。','先在圓桌上選一位玩家','確認刺殺'],
  ru:['Пробная партия','Освоите за 2 минуты · Учитесь собирать команду, голосовать и выполнять задания самостоятельно.','Взгляд Убийцы · {0}','Почему мы уже в финале?','Это знакомство с действием, а не проверка дедукции. Средние раунды пропущены, поэтому улик нет. Выберите любого доступного игрока и посмотрите, как убийство меняет исход.','Выберите игрока за столом','Подтвердить убийство'],
  es:['Partida de práctica','Aprende en 2 min · Aprende a formar equipos, votar y realizar misiones por tu cuenta.','Perspectiva del Asesino · {0}','¿Por qué estamos en el final?','Es una demostración, no una prueba de deducción. Se omitieron las rondas intermedias y no hay pistas suficientes. Elige a cualquier jugador disponible para ver cómo el asesinato cambia el resultado.','Elige a un jugador de la mesa','Confirmar asesinato'],
  pt:['Partida de treino','Aprenda em 2 min · Aprenda a montar equipes, votar e cumprir missões por conta própria.','Perspectiva do Assassino · {0}','Por que já estamos no final?','Esta é uma demonstração, não um teste de dedução. As rodadas intermediárias foram puladas e não há pistas suficientes. Escolha qualquer jogador disponível para ver como o assassinato muda o resultado.','Escolha um jogador na mesa','Confirmar assassinato'],
  vi:['Ván luyện tập','Hiểu luật trong 2 phút · Tự luyện lập đội, bỏ phiếu và ra bài nhiệm vụ.','Góc nhìn Sát thủ · {0}','Sao đã đến phần kết?','Đây là phần thử thao tác, không phải bài kiểm tra suy luận. Các vòng giữa đã được bỏ qua nên chưa có đủ manh mối. Chọn bất kỳ người hợp lệ nào để xem ám sát thay đổi kết quả ra sao.','Chọn một người trên bàn','Xác nhận ám sát'],
  ja:['練習プレイ','2分でわかる · 一人でチーム編成・投票・任務カードを練習できます。','暗殺者の視点 · {0}','なぜ最終局面に進んだの？','これは操作体験で、推理のテストではありません。途中のラウンドを省略したため、判断する手掛かりはありません。選べる相手を選び、暗殺が勝敗をどう変えるか確かめましょう。','円卓から相手を選んでください','暗殺を確定'],
  ko:['연습 게임','2분이면 익혀요 · 혼자서 팀 구성, 투표와 임무 카드 사용을 연습하세요.','암살자의 시점 · {0}','왜 벌써 최종 단계인가요?','조작을 체험하는 단계이며 추리 시험이 아닙니다. 중간 라운드를 건너뛰어 판단할 단서가 없습니다. 선택 가능한 사람을 골라 암살이 승패를 어떻게 바꾸는지 확인하세요.','원탁에서 상대를 선택하세요','암살 확정']
};
keys.push(...refinementKeys);
for(const [lang,values] of Object.entries(refinements)){
  if(values.length!==refinementKeys.length) throw new Error('Incomplete tutorial refinements: '+lang);
  Object.assign(copy[lang],Object.fromEntries(refinementKeys.map((key,i)=>[key,values[i]])));
}
