/**
 * EchoDeck Curated Datasets:
 * - High-frequency conversational & academic decks (with IPA, examples, nuances)
 * - American English IPA articulation guides
 * - Tongue Twisters
 * - ChatGPT prompt templates (from the study workflow)
 */
(function (global) {
  'use strict';

  const DEFAULT_DECKS = [
    {
      id: 'deck-daily',
      name: '미드·일상 핵심 3000',
      description: '빅뱅이론·프렌즈 등 미드와 일상 대화에서 가장 자주 쓰이는 고빈도 필수 어휘',
      color: '#4F46E5'
    },
    {
      id: 'deck-nuance',
      name: '뉘앙스 필수 동사·표현',
      description: '한국어 뜻만 알면 어색해지는 원어민 실전 구동사·뉘앙스 핵심 표현',
      color: '#0EA5E9'
    },
    {
      id: 'deck-career',
      name: '커리어·아카데믹 핵심',
      description: '회의, 인터뷰, 연구·발표에서 자연스럽게 쓰이는 고급 회화 어휘',
      color: '#10B981'
    }
  ];

  const STARTER_CARDS = [
    // === Deck 1: 미드·일상 핵심 3000 (15 cards) ===
    {
      id: 'c-001',
      deckId: 'deck-daily',
      word: 'abort',
      ipa: '/əˈbɔːrt/',
      pos: '동사',
      meaning: '중단하다, 도중에 취소하다',
      exampleEn: 'We had to abort the whole plan when it started pouring.',
      exampleKo: '폭우가 쏟아지기 시작해서 전체 계획을 중단해야 했어.',
      nuance: '단순히 안 하는(cancel) 게 아니라, 이미 진행 중인 작업·계획·이륙 등을 도중에 급히 끊어 버릴 때 쓰는 어감.',
      ipaTags: ['ɔː', 'ɹ']
    },
    {
      id: 'c-002',
      deckId: 'deck-daily',
      word: 'subtle',
      ipa: '/ˈsʌt.əl/',
      pos: '형용사',
      meaning: '미묘한, 은근한, 교묘한',
      exampleEn: 'There was a subtle shift in his tone when I mentioned money.',
      exampleKo: '돈 이야기를 꺼내자 그의 말투에 미묘한 변화가 생겼어.',
      nuance: '철자 b는 묵음! 겉으로 확 티 나지 않고 눈치 빠른 사람만 알아챌 정도의 은근한 차이나 암시에 자주 씀.',
      ipaTags: ['ʌ', 'l']
    },
    {
      id: 'c-003',
      deckId: 'deck-daily',
      word: 'awkward',
      ipa: '/ˈɔːk.wɚd/',
      pos: '형용사',
      meaning: '어색한, 난처한, 민망한',
      exampleEn: 'It got really awkward after nobody laughed at his joke.',
      exampleKo: '아무도 그의 농담에 안 웃어서 분위기가 엄청 어색해졌어.',
      nuance: '미드에서 하루에 몇 번씩 나오는 최빈출 단어. 상황·침묵·동작이 어정쩡하고 불편할 때 두루 사용.',
      ipaTags: ['ɔː', 'ɹ']
    },
    {
      id: 'c-004',
      deckId: 'deck-daily',
      word: 'overwhelmed',
      ipa: '/ˌoʊ.vɚˈwelmd/',
      pos: '형용사',
      meaning: '압도된, 감당이 안 되는, 벅찬',
      exampleEn: "I'm feeling a bit overwhelmed with all these deadlines.",
      exampleKo: '마감이 한꺼번에 몰려서 좀 감당이 안 되는 기분이야.',
      nuance: '일이나 감정이 파도처럼 밀려와 머리가 하얘질 때. "I am busy"보다 훨씬 원어민스러운 감정 표현.',
      ipaTags: ['v', 'ɹ', 'l']
    },
    {
      id: 'c-005',
      deckId: 'deck-daily',
      word: 'reluctant',
      ipa: '/rɪˈlʌk.tənt/',
      pos: '형용사',
      meaning: '꺼리는, 마지못해 하는',
      exampleEn: 'She was reluctant to admit that she had made a mistake.',
      exampleKo: '그녀는 자신이 실수했다는 걸 인정하길 꺼려했어.',
      nuance: '단순히 싫어하는(hate) 게 아니라, 망설이거나 내키지 않아 선뜻 나서지 않는 심리. reluctant to + 동사원형.',
      ipaTags: ['ɹ', 'l', 'ʌ']
    },
    {
      id: 'c-006',
      deckId: 'deck-daily',
      word: 'genuine',
      ipa: '/ˈdʒen.ju.ɪn/',
      pos: '형용사',
      meaning: '진심 어린, 진짜의, 꾸밈없는',
      exampleEn: "He's one of the most genuine people I've ever met.",
      exampleKo: '그는 내가 만나 본 사람 중 가장 진솔한 사람 중 하나야.',
      nuance: '물건이 진품일 때도 쓰지만, 회화에서는 가식 없고 진심이 느껴지는 사람·사과·관심을 칭찬할 때 아주 많이 씀.',
      ipaTags: ['ɛ', 'ɪ']
    },
    {
      id: 'c-007',
      deckId: 'deck-daily',
      word: 'thorough',
      ipa: '/ˈθɜːr.oʊ/',
      pos: '형용사',
      meaning: '철저한, 꼼꼼한, 빈틈없는',
      exampleEn: 'They did a thorough check before signing the lease.',
      exampleKo: '그들은 임대 계약서에 서명하기 전에 꼼꼼하게 확인했어.',
      nuance: 'through(/θruː/)와 철자·발음 혼동 주의! 빠뜨리는 부분 없이 구석구석 챙길 때 사용.',
      ipaTags: ['θ', 'ɹ']
    },
    {
      id: 'c-008',
      deckId: 'deck-daily',
      word: 'vague',
      ipa: '/veɪɡ/',
      pos: '형용사',
      meaning: '모호한, 애매한, 흐릿한',
      exampleEn: 'His answer was pretty vague, so I still have no idea.',
      exampleKo: '그의 대답이 꽤 애매해서 아직도 감이 안 잡혀.',
      nuance: '기억이 가물가물하거나(vague memory), 설명이 구체적이지 않고 두루뭉술할 때 자주 사용.',
      ipaTags: ['v']
    },
    {
      id: 'c-009',
      deckId: 'deck-daily',
      word: 'bother',
      ipa: '/ˈbɑː.ðɚ/',
      pos: '동사',
      meaning: '귀찮게 하다, 신경 쓰이게 하다, 애써 ~하다',
      exampleEn: "Don't bother cooking tonight—let's just order in.",
      exampleKo: '오늘 밤은 애써 요리하지 마, 그냥 배달 시켜 먹자.',
      nuance: '"Sorry to bother you"(방해해서 미안), "Does it bother you?"(신경 쓰여?), "Don\'t bother"(애쓰지 마) 3가지 패턴 필수.',
      ipaTags: ['ɑː', 'ð', 'ɹ']
    },
    {
      id: 'c-010',
      deckId: 'deck-daily',
      word: 'crave',
      ipa: '/kreɪv/',
      pos: '동사',
      meaning: '몹시 먹고 싶다, 강렬히 원하다',
      exampleEn: "I'm seriously craving spicy ramen right now.",
      exampleKo: '지금 매운 라면이 진짜 미치도록 땡겨.',
      nuance: '영상에서 나온 "갈망하다"의 자연스러운 영어 버전! 한국어 "갈망"과 달리 영어 crave는 야식·커피가 땡길 때 일상적으로 엄청 자주 씀.',
      ipaTags: ['ɹ', 'v']
    },
    {
      id: 'c-011',
      deckId: 'deck-daily',
      word: 'decent',
      ipa: '/ˈdiː.sənt/',
      pos: '형용사',
      meaning: '꽤 괜찮은, 수준급의, 예의 바른',
      exampleEn: 'There is a pretty decent coffee shop right around the corner.',
      exampleKo: '모퉁이만 돌면 꽤 괜찮은 카페가 하나 있어.',
      nuance: '최고(amazing)까지는 아니어도 기대 이상으로 만족스러울 때 원어민들이 "good" 대신 가장 즐겨 쓰는 표현.',
      ipaTags: ['iː']
    },
    {
      id: 'c-012',
      deckId: 'deck-daily',
      word: 'hesitate',
      ipa: '/ˈhez.ə.teɪt/',
      pos: '동사',
      meaning: '망설이다, 주저하다',
      exampleEn: "Don't hesitate to reach out if anything comes up.",
      exampleKo: '무슨 일 생기면 주저 말고 연락해.',
      nuance: '행동이나 말하기 직전에 잠깐 멈칫하는 느낌. 이메일·회화 마무리 문구로도 필수.',
      ipaTags: ['ɛ']
    },
    {
      id: 'c-013',
      deckId: 'deck-daily',
      word: 'literally',
      ipa: '/ˈlɪt̬.ɚ.əl.i/',
      pos: '부사',
      meaning: '말 그대로, 진짜로 (강조)',
      exampleEn: 'I literally just walked in the door two seconds ago.',
      exampleKo: '나 진짜 딱 2초 전에 문 열고 들어왔어.',
      nuance: '미국 영어에서 t가 flap t(ㄹ 비슷)로 약해져 "리러럴리"처럼 들림. 구어체에서는 과장·강조용으로 매우 빈번.',
      ipaTags: ['l', 'ɪ', 'ɹ']
    },
    {
      id: 'c-014',
      deckId: 'deck-daily',
      word: 'appreciate',
      ipa: '/əˈpriː.ʃi.eɪt/',
      pos: '동사',
      meaning: '고마워하다, 진가를 알아보다',
      exampleEn: 'I really appreciate you taking the time to explain that.',
      exampleKo: '시간 내서 설명해 줘서 정말 고마워.',
      nuance: '목적어로 사람이 아니라 "상대의 행동/도움"(it, your help, you doing ~)을 쓰는 게 자연스러움.',
      ipaTags: ['ɹ', 'iː', 'ʃ']
    },
    {
      id: 'c-015',
      deckId: 'deck-daily',
      word: 'frustrated',
      ipa: '/ˈfrʌs.treɪ.tɪd/',
      pos: '형용사',
      meaning: '답답한, 좌절감을 느끼는, 짜증 나는',
      exampleEn: 'I get frustrated when my pronunciation does not sound right.',
      exampleKo: '내 발음이 제대로 안 들릴 때 답답해져.',
      nuance: '단순히 화가 난(angry) 것보다 "뜻대로 안 풀려서 속이 터지고 답답한" 감정을 정확히 전달.',
      ipaTags: ['f', 'ɹ', 'ʌ']
    },

    // === Deck 2: 뉘앙스 필수 동사·표현 (15 cards) ===
    {
      id: 'c-016',
      deckId: 'deck-nuance',
      word: 'figure out',
      ipa: '/ˈfɪɡ.jɚ aʊt/',
      pos: '구동사',
      meaning: '알아내다, 해결책을 찾다, 이해하다',
      exampleEn: "Don't worry, we'll figure it out as we go.",
      exampleKo: '걱정 마, 진행하면서 해결 방법을 찾아내면 돼.',
      nuance: '단순히 지식을 아는(know) 게 아니라 고민하고 궁리해서 실마리를 풀어내는 뉘앙스. 대명사는 항상 중간에(figure it out).',
      ipaTags: ['f', 'ɪ', 'ɹ']
    },
    {
      id: 'c-017',
      deckId: 'deck-nuance',
      word: 'pull off',
      ipa: '/pʊl ɔːf/',
      pos: '구동사',
      meaning: '(어려운 일을) 해내다, (옷·스타일을) 소화하다',
      exampleEn: "I can't believe you actually pulled that off in one week.",
      exampleKo: '그걸 진짜 일주일 만에 해냈다니 믿기지가 않아.',
      nuance: '쉬운 일이 아니라 "쉽지 않을 줄 알았는데 멋지게 성공시켰다"는 감탄의 어감. 패션 스타일을 잘 소화할 때도 사용.',
      ipaTags: ['l', 'ɔː', 'f']
    },
    {
      id: 'c-018',
      deckId: 'deck-nuance',
      word: 'take for granted',
      ipa: '/teɪk fɚ ˈɡræn.tɪd/',
      pos: '숙어',
      meaning: '당연하게 여기다, 고마움을 모르다',
      exampleEn: 'We often take our health for granted until we get sick.',
      exampleKo: '우리는 아프기 전까지 건강을 당연하게 여기곤 해.',
      nuance: '소중한 것의 가치를 잊고 당연히 주어지는 줄 알 때. 보통 부정적 반성이나 조언의 맥락에서 씀.',
      ipaTags: ['f', 'ɹ', 'æ']
    },
    {
      id: 'c-019',
      deckId: 'deck-nuance',
      word: 'catch up',
      ipa: '/kætʃ ʌp/',
      pos: '구동사',
      meaning: '밀린 근황을 나누다, 뒤처진 걸 따라잡다',
      exampleEn: "It's been ages! Let's grab coffee and catch up soon.",
      exampleKo: '진짜 오랜만이다! 조만간 커피 마시면서 근황 토크하자.',
      nuance: '오랜만에 만난 친구와 수다 떨 때 "talk"보다 훨씬 자연스러움. 밀린 잠(catch up on sleep)이나 업무에도 사용.',
      ipaTags: ['æ', 'ʌ']
    },
    {
      id: 'c-020',
      deckId: 'deck-nuance',
      word: 'end up',
      ipa: '/end ʌp/',
      pos: '구동사',
      meaning: '결국 ~하게 되다',
      exampleEn: 'We planned to study, but we ended up watching Netflix all night.',
      exampleKo: '공부하려고 했는데 결국 밤새 넷플릭스만 봤어.',
      nuance: '원래 의도나 계획과 다르게 우여곡절 끝에 특정 결과에 도달했을 때. 뒤에 동사 -ing가 자주 옴.',
      ipaTags: ['ɛ', 'ʌ']
    },
    {
      id: 'c-021',
      deckId: 'deck-nuance',
      word: 'bring up',
      ipa: '/brɪŋ ʌp/',
      pos: '구동사',
      meaning: '(화제를) 꺼내다, 언급하다 / 기르다',
      exampleEn: "I'm glad you brought that up during the meeting.",
      exampleKo: '회의 때 네가 그 얘기를 꺼내 줘서 다행이야.',
      nuance: '대화 흐름 속에서 새로운 안건이나 민감한 주제를 수면 위로 올릴 때. mention보다 대화에 던지는 느낌이 강함.',
      ipaTags: ['ɹ', 'ɪ', 'ʌ']
    },
    {
      id: 'c-022',
      deckId: 'deck-nuance',
      word: 'turn out',
      ipa: '/tɜːrn aʊt/',
      pos: '구동사',
      meaning: '(결과가) ~로 밝혀지다, ~하게 되다',
      exampleEn: 'It turned out that we went to the same university.',
      exampleKo: '알고 보니 우리 같은 대학교 나왔더라고.',
      nuance: '예상과 다른 사실이 나중에 드러나거나, 어떤 일이 최종적으로 잘/안 풀렸을 때(Everything will turn out fine).',
      ipaTags: ['ɹ']
    },
    {
      id: 'c-023',
      deckId: 'deck-nuance',
      word: 'put off',
      ipa: '/pʊt ɔːf/',
      pos: '구동사',
      meaning: '미루다, 연기하다 / 정떨어지게 하다',
      exampleEn: 'I keep putting off going to the dentist.',
      exampleKo: '치과 가는 걸 계속 미루고 있어.',
      nuance: 'postpone보다 일상 회화에서 압도적으로 자주 씀. 귀찮거나 싫어서 자꾸 뒤로 미루는 느낌.',
      ipaTags: ['ɔː', 'f']
    },
    {
      id: 'c-024',
      deckId: 'deck-nuance',
      word: 'make sense',
      ipa: '/meɪk sens/',
      pos: '숙어',
      meaning: '말이 되다, 이해가 되다, 타당하다',
      exampleEn: 'That makes total sense now that you explain it like that.',
      exampleKo: '그렇게 설명해 주니까 이제 완전히 이해가 돼.',
      nuance: '상대 말에 동의하거나 납득했을 때 "I understand" 대신 "Makes sense!" 한마디면 원어민 느낌 극대화.',
      ipaTags: ['ɛ']
    },
    {
      id: 'c-025',
      deckId: 'deck-nuance',
      word: 'get rid of',
      ipa: '/ɡet rɪd əv/',
      pos: '숙어',
      meaning: '없애다, 처분하다, 떨쳐내다',
      exampleEn: "I need to get rid of all the old clothes I never wear.",
      exampleKo: '안 입는 헌 옷들 싹 다 처분해야겠어.',
      nuance: '물건 버릴 때뿐 아니라 나쁜 습관, 두통, 어색한 발음 습관 등을 없앨 때도 매우 유용.',
      ipaTags: ['ɛ', 'ɹ', 'ɪ', 'v']
    },
    {
      id: 'c-026',
      deckId: 'deck-nuance',
      word: 'run into',
      ipa: '/rʌn ˈɪn.tuː/',
      pos: '구동사',
      meaning: '우연히 마주치다, (문제에) 부딪히다',
      exampleEn: 'Guess who I ran into at the grocery store today!',
      exampleKo: '오늘 마트에서 누구랑 우연히 마주쳤는지 맞춰 봐!',
      nuance: '사람을 우연히 만날 때도 쓰고, 예상치 못한 버그·문제(run into an issue)를 만났을 때도 자주 사용.',
      ipaTags: ['ɹ', 'ʌ', 'ɪ']
    },
    {
      id: 'c-027',
      deckId: 'deck-nuance',
      word: 'hang in there',
      ipa: '/hæŋ ɪn ðer/',
      pos: '숙어',
      meaning: '조금만 더 버텨, 힘내',
      exampleEn: 'I know this week has been brutal—hang in there!',
      exampleKo: '이번 주 진짜 힘들었던 거 알아, 조금만 더 버텨!',
      nuance: '힘든 시기를 겪는 친구에게 "Cheer up"(기분 풀어)보다 훨씬 공감되고 현실적인 격려 표현.',
      ipaTags: ['æ', 'ɪ', 'ð', 'ɹ']
    },
    {
      id: 'c-028',
      deckId: 'deck-nuance',
      word: 'be supposed to',
      ipa: '/biː səˈpoʊzd tuː/',
      pos: '숙어',
      meaning: '~하기로 되어 있다, ~해야 한다 (그런데 안 그럴 수도)',
      exampleEn: "It was supposed to be sunny today, wasn't it?",
      exampleKo: '오늘 원래 맑기로 되어 있지 않았어?',
      nuance: '기대·규칙·예정과 현실이 어긋날 때 특히 많이 씀. 회화에서는 "s\'posed to(스포스터)"처럼 축약 발음.',
      ipaTags: ['iː']
    },
    {
      id: 'c-029',
      deckId: 'deck-nuance',
      word: 'worthwhile',
      ipa: '/ˌwɜːrθˈwaɪl/',
      pos: '형용사',
      meaning: '시간·노력을 들일 가치가 있는',
      exampleEn: 'Practicing ten minutes a day turned out to be really worthwhile.',
      exampleKo: '하루 10분씩 연습한 게 알고 보니 정말 가치 있는 투자였어.',
      nuance: '단순히 비싸거나 좋은 게 아니라, 내가 쏟은 시간·비용·수고가 아깝지 않을 때 쓰는 표현.',
      ipaTags: ['ɹ', 'θ', 'l']
    },
    {
      id: 'c-030',
      deckId: 'deck-nuance',
      word: 'point out',
      ipa: '/pɔɪnt aʊt/',
      pos: '구동사',
      meaning: '지적하다, 짚어 주다',
      exampleEn: 'Thanks for pointing out that typo before I sent the email.',
      exampleKo: '이메일 보내기 전에 그 오타 짚어 줘서 고마워.',
      nuance: '상대가 미처 못 본 사실이나 오류를 콕 집어서 알려줄 때. 공격적이지 않고 객관적인 어감.',
      ipaTags: ['ɔː']
    },

    // === Deck 3: 커리어·아카데믹 핵심 (15 cards) ===
    {
      id: 'c-031',
      deckId: 'deck-career',
      word: 'feasible',
      ipa: '/ˈfiː.zə.bəl/',
      pos: '형용사',
      meaning: '실현 가능한, 현실적인',
      exampleEn: 'Is it technically feasible to finish the prototype by Friday?',
      exampleKo: '금요일까지 프로토타입을 끝내는 게 기술적으로 현실적인가요?',
      nuance: 'possible보다 훨씬 프로페셔널한 표현. 예산·시간·기술 조건을 따져봤을 때 "실제로 해볼 만한지" 물을 때.',
      ipaTags: ['f', 'iː', 'l']
    },
    {
      id: 'c-032',
      deckId: 'deck-career',
      word: 'tentative',
      ipa: '/ˈten.t̬ə.tɪv/',
      pos: '형용사',
      meaning: '잠정적인, 임시적인, 머뭇거리는',
      exampleEn: "Let's set a tentative meeting for Thursday at 2 PM.",
      exampleKo: '일단 목요일 오후 2시로 잠정 미팅 잡아 두죠.',
      nuance: '확정은 아니지만 일단 가안으로 잡아 둘 때 미국 직장·학계 이메일에서 매우 자주 쓰이는 필수 단어.',
      ipaTags: ['ɛ', 'ɪ', 'v']
    },
    {
      id: 'c-033',
      deckId: 'deck-career',
      word: 'coherent',
      ipa: '/koʊˈhɪr.ənt/',
      pos: '형용사',
      meaning: '일관성 있는, 논리 정연한',
      exampleEn: 'Her presentation was super clear and coherent from start to finish.',
      exampleKo: '그녀의 발표는 처음부터 끝까지 엄청 명확하고 논리 정연했어.',
      nuance: '글·발표·논리가 앞뒤가 딱딱 맞고 흐름이 매끄럽게 이어질 때 최고의 칭찬.',
      ipaTags: ['ɪ', 'ɹ']
    },
    {
      id: 'c-034',
      deckId: 'deck-career',
      word: 'compromise',
      ipa: '/ˈkɑːm.prə.maɪz/',
      pos: '명사/동사',
      meaning: '타협(하다), 절충안 / (품질·안전을) 손상시키다',
      exampleEn: "We shouldn't compromise quality just to save a few days.",
      exampleKo: '며칠 아끼자고 품질을 타협(저하)해서는 안 됩니다.',
      nuance: '서로 양보하는 타협 뜻 외에, 비즈니스에서 "compromise quality/security"(품질·보안을 해치다)로 매우 자주 쓰임.',
      ipaTags: ['ɑː', 'ɹ']
    },
    {
      id: 'c-035',
      deckId: 'deck-career',
      word: 'leverage',
      ipa: '/ˈlev.ɚ.ɪdʒ/',
      pos: '동사/명사',
      meaning: '최대한 활용하다, 지렛대로 삼다 / 영향력',
      exampleEn: 'We can leverage existing datasets instead of collecting from scratch.',
      exampleKo: '처음부터 수집하는 대신 기존 데이터셋을 적극 활용할 수 있습니다.',
      nuance: '단순히 "use"보다 "이미 가진 자원·강점을 전략적으로 잘 써서 더 큰 효과를 낸다"는 세련된 뉘앙스.',
      ipaTags: ['l', 'ɛ', 'v', 'ɹ']
    },
    {
      id: 'c-036',
      deckId: 'deck-career',
      word: 'streamline',
      ipa: '/ˈstriːm.laɪn/',
      pos: '동사',
      meaning: '간소화하다, 효율화하다',
      exampleEn: 'This new tool really helped streamline our review workflow.',
      exampleKo: '이 새 도구가 우리 검토 작업 흐름을 효율화하는 데 큰 도움이 됐어요.',
      nuance: '복잡하고 불필요한 단계를 줄여 물 흐르듯(stream) 매끄럽게 만드는 이미지.',
      ipaTags: ['ɹ', 'iː', 'l']
    },
    {
      id: 'c-037',
      deckId: 'deck-career',
      word: 'resilient',
      ipa: '/rɪˈzɪl.jənt/',
      pos: '형용사',
      meaning: '회복력이 강한, 탄력적인, 쉽게 무너지지 않는',
      exampleEn: 'Building a resilient system takes time, but it pays off.',
      exampleKo: '쉽게 무너지지 않는 시스템을 구축하는 데는 시간이 걸리지만 결국 보답합니다.',
      nuance: '실패·충격을 겪어도 빠르게 복구하는 사람(멘탈)이나 시스템(장애 복구) 모두에 쓰는 고급 형용사.',
      ipaTags: ['ɹ', 'ɪ', 'l']
    },
    {
      id: 'c-038',
      deckId: 'deck-career',
      word: 'crucial',
      ipa: '/ˈkruː.ʃəl/',
      pos: '형용사',
      meaning: '결정적인, 중대한, 필수적인',
      exampleEn: 'Getting early feedback is crucial for the success of the project.',
      exampleKo: '초기 피드백을 받는 것이 프로젝트 성공에 결정적입니다.',
      nuance: 'important보다 강도가 훨씬 높음. 이것이 빠지면 전체 성패가 갈릴 만큼 핵심적인 요소에 사용.',
      ipaTags: ['ɹ', 'ʃ', 'l']
    },
    {
      id: 'c-039',
      deckId: 'deck-career',
      word: 'ambiguous',
      ipa: '/æmˈbɪɡ.ju.əs/',
      pos: '형용사',
      meaning: '애매모호한, 두 가지로 해석될 수 있는',
      exampleEn: 'The instructions were a bit ambiguous, so I asked for clarification.',
      exampleKo: '지시 사항이 좀 모호해서 명확한 설명을 요청했어요.',
      nuance: 'vague가 "구체적이지 않고 흐릿한" 느낌이라면, ambiguous는 "이쪽으로도 저쪽으로도 해석돼 헷갈리는" 어감.',
      ipaTags: ['æ', 'ɪ']
    },
    {
      id: 'c-040',
      deckId: 'deck-career',
      word: 'elaborate',
      ipa: '/ɪˈlæb.ə.reɪt/',
      pos: '동사',
      meaning: '더 자세히 설명하다, 부연하다',
      exampleEn: 'Could you elaborate on how you evaluated the baseline model?',
      exampleKo: '베이스라인 모델을 어떻게 평가하셨는지 좀 더 자세히 설명해 주실 수 있나요?',
      nuance: '발표 Q&A와 면접에서 빠지지 않는 동사! (동사 발음은 /-reɪt/, 형용사 "정교한"일 때는 /-rət/).',
      ipaTags: ['ɪ', 'l', 'æ', 'ɹ']
    },
    {
      id: 'c-041',
      deckId: 'deck-career',
      word: 'robust',
      ipa: '/roʊˈbʌst/',
      pos: '형용사',
      meaning: '견고한, 강건한, 튼튼한',
      exampleEn: 'Our method remains robust even under noisy conditions.',
      exampleKo: '우리 방법론은 노이즈가 많은 환경에서도 여전히 견고하게 작동합니다.',
      nuance: '논문·엔지니어링·비즈니스에서 예외 상황이나 변수가 생겨도 흔들리지 않고 잘 버틴다는 뜻으로 애용됨.',
      ipaTags: ['ɹ', 'ʌ']
    },
    {
      id: 'c-042',
      deckId: 'deck-career',
      word: 'consensus',
      ipa: '/kənˈsen.səs/',
      pos: '명사',
      meaning: '합의, 의견 일치',
      exampleEn: 'After an hour of discussion, the team finally reached a consensus.',
      exampleKo: '한 시간 토론 끝에 팀은 마침내 의견 일치를 이루었습니다.',
      nuance: '단순한 다수결보다 구성원 대부분이 동의하고 수긍하는 합의. reach a consensus 세트로 기억.',
      ipaTags: ['ɛ']
    },
    {
      id: 'c-043',
      deckId: 'deck-career',
      word: 'priority',
      ipa: '/praɪˈɔːr.ə.t̬i/',
      pos: '명사',
      meaning: '우선순위, 최우선 과제',
      exampleEn: 'Fixing the memory leak is our top priority this sprint.',
      exampleKo: '메모리 누수를 고치는 것이 이번 스프린트의 최우선 과제입니다.',
      nuance: 'top priority(최우선), prioritize(우선순위를 정하다)와 함께 업무 대화 필수 어휘.',
      ipaTags: ['ɹ', 'ɔː']
    },
    {
      id: 'c-044',
      deckId: 'deck-career',
      word: 'align',
      ipa: '/əˈlaɪn/',
      pos: '동사',
      meaning: '방향을 맞추다, 의견을 조율하다, 정렬하다',
      exampleEn: 'Let us have a quick sync to make sure everyone is aligned.',
      exampleKo: '모두 방향이 맞는지 확인하려고 짧게 싱크 미팅하죠.',
      nuance: '미국 오피스 영어 최빈출! 팀원들의 목표·일정·이해도가 어긋나지 않게 한 줄로 맞춘다는 느낌.',
      ipaTags: ['l']
    },
    {
      id: 'c-045',
      deckId: 'deck-career',
      word: 'inevitable',
      ipa: '/ɪnˈev.ə.t̬ə.bəl/',
      pos: '형용사',
      meaning: '피할 수 없는, 필연적인',
      exampleEn: 'Making mistakes is an inevitable part of learning a new language.',
      exampleKo: '실수하는 것은 새 언어를 배울 때 피할 수 없는 과정이야.',
      nuance: '아무리 막으려 해도 결국 일어날 수밖에 없는 일. 강세는 두 번째 음절 ev에 있음.',
      ipaTags: ['ɪ', 'ɛ', 'v', 'l']
    }
  ];

  const IPA_GUIDES = [
    {
      symbol: 'θ',
      name: '무성 th (번데기)',
      tip: '혀끝을 윗니와 아랫니 사이에 살짝 내밀고, 성대를 울리지 않은 채 바람만 "쓰—" 하고 내보내세요.',
      contrast: 'think (/θɪŋk/) vs sink (/sɪŋk/)',
      words: ['think', 'thank', 'through', 'thorough', 'worthwhile', 'earth', 'breath', 'mouth', 'both', 'three']
    },
    {
      symbol: 'ð',
      name: '유성 th (돼지꼬리)',
      tip: '/θ/와 똑같이 혀끝을 치아 사이에 살짝 대되, 이번에는 목(성대)을 "으—" 하고 진동시키세요.',
      contrast: 'they (/ðeɪ/) vs day (/deɪ/)',
      words: ['this', 'that', 'they', 'there', 'bother', 'weather', 'breathe', 'smooth', 'rather', 'together']
    },
    {
      symbol: 'ɹ',
      name: '미국식 R',
      tip: '혀끝이 입천장 어디에도 닿지 않게 뒤로 살짝 말아 올리고, 입술을 살짝 둥글게 내미세요.',
      contrast: 'right (/raɪt/) vs light (/laɪt/)',
      words: ['really', 'right', 'red', 'reluctant', 'robust', 'figure', 'priority', 'frustrated', 'crave', 'world']
    },
    {
      symbol: 'l',
      name: 'L (Light L / Dark L)',
      tip: '단어 앞 L은 혀끝을 윗니 뒤 잇몸에 딱 붙이고, 단어 끝 Dark L(feel, pull)은 혀 뒤쪽을 올려 "을~" 느낌으로 울리세요.',
      contrast: 'glass (/ɡlæs/) vs grass (/ɡræs/)',
      words: ['literally', 'leverage', 'pull', 'subtle', 'feasible', 'align', 'feel', 'call', 'people', 'really']
    },
    {
      symbol: 'æ',
      name: '애 (입 크게 벌리기)',
      tip: '턱을 아래로 뚝 떨어뜨리고 입꼬리를 양옆으로 당기며 "에"와 "아" 사이 소리를 길고 시원하게 내세요.',
      contrast: 'bad (/bæd/) vs bed (/bed/)',
      words: ['catch', 'hang', 'granted', 'ambiguous', 'elaborate', 'apple', 'matter', 'happen', 'practice', 'accent']
    },
    {
      symbol: 'ɛ',
      name: '짧은 에',
      tip: '/æ/보다 턱을 덜 내리고 힘을 뺀 상태로 짧고 깔끔하게 "에" 소리를 냅니다.',
      contrast: 'men (/men/) vs man (/mæn/)',
      words: ['genuine', 'hesitate', 'tentative', 'consensus', 'sense', 'end', 'better', 'check', 'effort', 'next']
    },
    {
      symbol: 'ɪ',
      name: '짧고 힘 뺀 이',
      tip: '한국어 "이"보다 입술 긴장을 풀고 "이"와 "에" 중간 느낌으로 짧게 끊어 발음하세요.',
      contrast: 'live (/lɪv/) vs leave (/liːv/)',
      words: ['live', 'sit', 'bit', 'figure', 'literally', 'resilient', 'coherent', 'ambiguous', 'busy', 'minute']
    },
    {
      symbol: 'iː',
      name: '길고 팽팽한 이',
      tip: '입꼬리를 옆으로 쭉 당겨 미소 짓듯 긴장시킨 채 선명하고 길게 "이—" 발음하세요.',
      contrast: 'sheep (/ʃiːp/) vs ship (/ʃɪp/)',
      words: ['leave', 'decent', 'appreciate', 'feasible', 'streamline', 'speak', 'repeat', 'keep', 'meaning', 'easy']
    },
    {
      symbol: 'ʌ',
      name: '힘 뺀 짧은 어',
      tip: '입에 힘을 완전히 빼고 입술을 둥글리지 않은 채 목 안쪽에서 짧게 "어" 하고 툭 내뱉으세요.',
      contrast: 'cup (/kʌp/) vs cop (/kɑːp/)',
      words: ['subtle', 'reluctant', 'frustrated', 'robust', 'catch up', 'but', 'much', 'enough', 'funny', 'study']
    },
    {
      symbol: 'ɑː',
      name: '깊은 아 (미국식 O)',
      tip: '병원에서 "아— 하세요" 할 때처럼 목구멍과 입을 위아래로 크게 열고 깊게 "아" 발음하세요.',
      contrast: 'hot (/hɑːt/) vs hat (/hæt/)',
      words: ['bother', 'compromise', 'hot', 'stop', 'problem', 'honest', 'possible', 'coffee', 'option', 'context']
    },
    {
      symbol: 'ɔː',
      name: '둥근 오/어',
      tip: '입술을 살짝 앞으로 모으면서 턱을 내려 "오"와 "아" 사이의 묵직한 소리를 냅니다.',
      contrast: 'caught (/kɔːt/) vs cut (/kʌt/)',
      words: ['abort', 'awkward', 'priority', 'put off', 'pull off', 'thought', 'bought', 'call', 'always', 'talk']
    },
    {
      symbol: 'f',
      name: '무성 F (윗니+아랫입술)',
      tip: '윗니 끝을 아랫입술 안쪽에 가볍게 대고 성대 진동 없이 바람을 "프/흐" 하고 마찰시키세요. 두 입술이 붙으면 P가 됩니다!',
      contrast: 'fan (/fæn/) vs pan (/pæn/)',
      words: ['figure', 'feasible', 'frustrated', 'coffee', 'effort', 'before', 'different', 'enough', 'laugh', 'life']
    },
    {
      symbol: 'v',
      name: '유성 V (윗니+아랫입술)',
      tip: '/f/와 입 모양은 완전히 같지만 성대를 강하게 울려 아랫입술이 간질거릴 정도로 진동시키세요. 두 입술이 붙으면 B가 됩니다!',
      contrast: 'very (/ˈveri/) vs berry (/ˈberi/)',
      words: ['vague', 'overwhelmed', 'crave', 'leverage', 'tentative', 'inevitable', 'very', 'voice', 'every', 'improve']
    },
    {
      symbol: 'ʃ',
      name: '쉬 (sh)',
      tip: '입술을 동그랗게 앞으로 쭉 내밀고 혀 중간을 들어 올려 조용히 하라고 할 때의 "쉬—" 소리를 냅니다.',
      contrast: 'she (/ʃiː/) vs see (/siː/)',
      words: ['appreciate', 'crucial', 'shadow', 'should', 'finish', 'pronunciation', 'natural', 'sure', 'english', 'shift']
    }
  ];

  const TONGUE_TWISTERS = [
    {
      id: 'tt-01',
      level: '중급',
      focus: '/p/ · /ɪ/ · /ɛ/ (영상 추천!)',
      text: 'Peter Piper picked a peck of pickled peppers. A peck of pickled peppers Peter Piper picked. If Peter Piper picked a peck of pickled peppers, where is the peck of pickled peppers Peter Piper picked?',
      tip: 'P 파열음에 바람을 확실히 싣고, pickled(/ɪ/)와 peppers(/ɛ/)의 모음 높낮이를 구분해 보세요.'
    },
    {
      id: 'tt-02',
      level: '초급',
      focus: '/ʃ/ vs /s/',
      text: 'She sells seashells by the seashore. The shells she sells are surely seashells.',
      tip: '입술을 앞으로 내미는 sh(/ʃ/)와 입술을 옆으로 펴는 s(/s/)를 매 음절 확실히 전환하세요.'
    },
    {
      id: 'tt-03',
      level: '초급',
      focus: '/w/ · /ʊ/',
      text: 'How much wood would a woodchuck chuck if a woodchuck could chuck wood?',
      tip: 'wood/would는 입술을 작게 오므린 /w/로 시작! "우드"가 아니라 입술이 앞으로 나왔다가 풀리며 발음됩니다.'
    },
    {
      id: 'tt-04',
      level: '중급',
      focus: '/θ/ · /ð/ (th 집중)',
      text: 'I thought a thought. But the thought I thought was not the thought I thought I thought.',
      tip: '매 thought마다 혀끝을 치아 사이에 살짝 내밀고, the에서는 성대를 울려 주세요.'
    },
    {
      id: 'tt-05',
      level: '중급',
      focus: '/b/ · /t̬/ (미국식 Flap T)',
      text: 'Betty Botter bought some butter, but she said the butter is bitter. If I put it in my batter, it will make my batter bitter.',
      tip: 'Betty, Botter, butter, bitter, batter의 t를 미국식 탄설음(ㄹ 비슷하게 가볍게 튕김)으로 연결하면 훨씬 자연스럽습니다.'
    },
    {
      id: 'tt-06',
      level: '고급',
      focus: '/ɹ/ vs /l/ (한국인 끝판왕)',
      text: 'Red lorry, yellow lorry. Red lorry, yellow lorry. Really leery, rarely Larry.',
      tip: 'R은 혀끝이 닿지 않게, L은 윗니 뒤에 딱 붙이기! 처음엔 0.7x 속도로 정확히 혀 위치를 잡으세요.'
    },
    {
      id: 'tt-07',
      level: '초급',
      focus: '/f/ · /ɹ/',
      text: 'Fresh French fried fly fritters. Four furious friends fought for the phone.',
      tip: '모든 F에서 윗니가 아랫입술을 가볍게 스치는지 거울로 확인하며 연습하세요.'
    },
    {
      id: 'tt-08',
      level: '중급',
      focus: '/θ/ · /ɹ/ (th+r 연쇄)',
      text: 'Thirty-three thirsty, thundering thoroughbreds thumped Mr. Thurber on Thursday.',
      tip: 'th(/θ/)에서 혀를 내밀었다가 곧바로 r(/ɹ/)로 뒤로 말아 올리는 구강 근육 전환 훈련에 최고입니다.'
    },
    {
      id: 'tt-09',
      level: '초급',
      focus: '/æ/ vs /ɑː/',
      text: 'A big black bug bit a big black bear, and made the big black bear bleed blood.',
      tip: 'black의 /æ/(입 크게), bug/blood의 /ʌ/(힘 빼고 짧게) 모음 차이에 집중하세요.'
    },
    {
      id: 'tt-10',
      level: '중급',
      focus: '/ɪ/ vs /iː/',
      text: 'Six sleek swans swam swiftly southwards.',
      tip: 'six/swiftly의 짧은 /ɪ/와 sleek의 긴 /iː/ 대비 + sw 입술 움직임 연습.'
    },
    {
      id: 'tt-11',
      level: '중급',
      focus: '/v/ · /w/',
      text: 'Very well, Vera visited seven vivid villages in Vienna every winter.',
      tip: 'V는 윗니+아랫입술 진동, W는 입술을 동그랗게! very와 well이 섞이지 않게 구분하세요.'
    },
    {
      id: 'tt-12',
      level: '고급',
      focus: '/s/ · /ʃ/ · /tʃ/',
      text: 'Which wristwatch is a Swiss wristwatch? Which witch wished which wicked wish?',
      tip: 'wrist-watch의 r과 w, Swiss의 s, watch의 ch를 뭉개지 않고 리듬감 있게 끊어 읽으세요.'
    }
  ];

  const CHATGPT_PROMPTS = [
    {
      id: 'prompt-ipa',
      title: '1. 미국식 발음기호(IPA) 확인 (영상 11:01)',
      desc: '섀도잉 중 어색한 단어를 넣으면 미국식 IPA만 깔끔하게 뽑아주는 프롬프트',
      template: `이 영단어의 미국 기준 발음 기호가 뭐야?
발음도 들을 수 있게 해줘.
다른 말은 하지 말고, 그리고 밑에 코드 블락으로 발음 기호를 한번 더 적어줘 쉽게 복붙할 수 있게.

영단어: [궁금한 영단어를 여기다가 적어주세요]`
    },
    {
      id: 'prompt-15words',
      title: '2. 같은 발음기호 연습용 단어 15개 요청 (영상 11:38)',
      desc: '취약한 발음기호가 들어간 단어 15개를 받아 하루 종일 입에 붙이는 용도',
      template: `이 발음 기호가 사용된 영어 단어 15개 추천해 줘.

발음 기호: [연습할 발음기호를 여기다가 적어주세요]`
    },
    {
      id: 'prompt-nuance',
      title: '3. 단어 뉘앙스 & 실전 용법 질문 (영상 04:30)',
      desc: '한국어 뜻만 보고 오용하지 않도록 원어민의 실제 뉘앙스와 예문을 정리',
      template: `아래 영어 단어가 미국 일상 회화에서 실제로 어떤 뉘앙스로 쓰이는지 알려줘.
1) 핵심 뉘앙스 (비슷한 단어와의 차이, 긍정/부정 어감 포함)
2) 미국 드라마에 나올 법한 자연스러운 예문 2개와 한국어 해석
3) 한국인이 자주 틀리는 용법 주의점

영단어: [궁금한 영단어를 여기다가 적어주세요]`
    },
    {
      id: 'prompt-bulk',
      title: '4. EchoDeck 대량 등록용 단어팩 생성',
      desc: '이 프롬프트 결과를 복사해서 [단어장 → 대량 가져오기]에 붙여넣으면 카드로 자동 변환됩니다!',
      template: `미국 일상 회화·미드에서 자주 쓰이는 핵심 영어 단어 20개를 아래 형식 그대로 만들어줘.
다른 설명 없이 헤더 포함 파이프(|) 구분 형식으로만 출력해 줘.

word|ipa|pos|meaning|exampleEn|exampleKo|nuance|ipaTags
예시:
abort|/əˈbɔːrt/|동사|중단하다|We had to abort the plan when it started raining.|비가 오기 시작해서 계획을 중단해야 했어.|이미 시작한 일을 도중에 급히 끊을 때 사용|ɔː,ɹ

주제 또는 단어 목록: [여기에 원하는 주제나 단어 목록을 적어주세요]`
    }
  ];

  global.ECHO_DATA = {
    DEFAULT_DECKS,
    STARTER_CARDS,
    IPA_GUIDES,
    TONGUE_TWISTERS,
    CHATGPT_PROMPTS
  };
})(window);
