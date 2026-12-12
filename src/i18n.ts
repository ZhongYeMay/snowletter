export type Lang='zh'|'ja'|'en'|'ko';
export const locales={zh:'zh-CN',ja:'ja-JP',en:'en-US',ko:'ko-KR'};
export const languageNames={zh:'简体中文',ja:'日本語',en:'English',ko:'한국어'};
const zh={
 season:'2026 年的圣诞雪夜',lead:'把祝福挂上圣诞树，',accent:'在平安夜一起拆开。',intro:'种下一棵属于你的圣诞树，邀请朋友挂上心意。\n所有来信，都在约定的雪夜悄悄开启。',
 create:'创建我的圣诞树',mine:'我的圣诞树',guest:'无需注册，自由分享',countdown:'距离平安夜还有',day:'天',hour:'时',min:'分',sec:'秒',
 sealNote:'祝福将在约定时刻解锁',privacy:'隐私说明',about:'关于',built:'为冬天的暖意而作',music:'背景音乐',motion:'动态效果',
 close:'关闭',nickname:'你的昵称',name:'圣诞树名称',welcome:'欢迎语',settings:'管理圣诞树',advanced:'自定义选项',theme:'主题',village:'日式乡村',starlight:'蓝色星空',rose:'粉色雪夜',
 unlock:'解锁时间',timezone:'时区',showNames:'公开挂饰上的昵称',hiddenNames:'昵称默认隐藏。想提前显示已填写的昵称，请在「管理圣诞树」开启「公开挂饰上的昵称」。',save:'保存',cancel:'取消',share:'分享圣诞树',copy:'复制',copied:'已复制',poster:'下载分享海报',
 recovery:'恢复密钥',keep:'请保存此树的公开链接和恢复密钥，换设备时需要两者。浏览器数据和密钥都丢失后，无法恢复管理权限。',rotate:'更换密钥并撤销其他设备',restore:'恢复管理权限',key:'输入恢复密钥',
 wishes:'份祝福',add:'挂上祝福',message:'写下你的祝福',anonymous:'留空即匿名',ornament:'选择挂饰',position:'选择挂饰位置',auto:'自动分配',send:'挂上圣诞树',sent:'祝福已经挂上树梢',
 sentAt:'留言时间',sealed:'这封来信还在等待解锁。',private:'祝福仅圣诞树主人可拆开。',opened:'来信已解锁',all:'查看所有来信',read:'已读',unread:'未读',export:'导出祝福',empty:'树梢还在等待第一份祝福。',
 remove:'移除这份祝福？',report:'举报挂饰',reported:'举报已记录',deleteTree:'删除圣诞树',confirmDelete:'永久删除这棵树及所有祝福？',retry:'重试',loading:'正在打开雪夜…',
 missing:'找不到这棵圣诞树。',offline:'网络连接中断，请联网后重试。',invalid:'请检查填写内容。',future:'解锁时间需要晚于当前时间。',rate:'操作过于频繁，请过一会再试。',promise:'已有祝福，无法提前解锁或重新封存。',badKey:'恢复密钥无效。',server:'暂时无法完成，请重试。',owner:'需要此树的管理权限。',full:'这棵树的挂饰已满。',
 privacyText:'SnowLetter 使用同站管理 Cookie 识别树主人。祝福正文在解锁后仅向树主人提供。树主人可以删除来信或整棵树。服务会对请求地址生成限流用散列。站内无广告和跨站追踪。',
 aboutText:'聖夜の手紙是一个圣诞树留言箱。朋友留下挂饰和来信，树主人在约定的时间拆开。',invite:'来给我的圣诞树挂个祝福吧！',previous:'上一页',next:'下一页',volume:'音量',downloadKey:'下载密钥',defaultName:'的圣诞树'
};
const en:typeof zh={
 season:'CHRISTMAS EVE 2026',lead:'Hang a wish on the tree,',accent:'open it on Christmas Eve.',intro:'Plant a Christmas tree of your own and invite friends to decorate it.\nTheir letters will open on the snowy night you choose.',
 create:'Create my Christmas tree',mine:'My Christmas trees',guest:'No account needed. Just share.',countdown:'Christmas Eve countdown',day:'days',hour:'hrs',min:'min',sec:'sec',
 sealNote:'Wishes open at the chosen time',privacy:'Privacy',about:'About',built:'Made for winter nights',music:'Music',motion:'Motion',
 close:'Close',nickname:'Your name',name:'Tree name',welcome:'Welcome message',settings:'Manage tree',advanced:'Customize',theme:'Theme',village:'Snowy village',starlight:'Starlight',rose:'Pink snowfall',
 unlock:'Unlock time',timezone:'Time zone',showNames:'Show names on public ornaments',hiddenNames:'Names are hidden by default. To show entered names now, turn on this option in Manage tree.',save:'Save',cancel:'Cancel',share:'Share this tree',copy:'Copy',copied:'Copied',poster:'Download poster',
 recovery:'Recovery key',keep:'Save this tree’s public link and recovery key. You need both on a new device. If you lose your browser data and key, you cannot recover access.',rotate:'Rotate key and revoke other devices',restore:'Recover management access',key:'Enter recovery key',
 wishes:'wishes',add:'Hang a wish',message:'Write your wish',anonymous:'Leave blank to send anonymously',ornament:'Choose an ornament',position:'Choose a position',auto:'Automatic',send:'Hang on the tree',sent:'Your wish is on the tree',
 sentAt:'Sent',sealed:'This letter is still sealed.',private:'Only the tree owner can open wishes.',opened:'Your letters are ready',all:'View all letters',read:'Read',unread:'Unread',export:'Export wishes',empty:'The tree is waiting for its first wish.',
 remove:'Remove this wish?',report:'Report ornament',reported:'Report recorded',deleteTree:'Delete tree',confirmDelete:'Permanently delete this tree and all its wishes?',retry:'Retry',loading:'Opening the snowy night…',
 missing:'This Christmas tree could not be found.',offline:'Connection lost. Reconnect and try again.',invalid:'Check the information you entered.',future:'Choose an unlock time in the future.',rate:'Too many requests. Try again shortly.',promise:'A tree with wishes cannot unlock earlier or be sealed again.',badKey:'Invalid recovery key.',server:'Something went wrong. Try again.',owner:'Tree management access required.',full:'This tree is full.',
 privacyText:'SnowLetter uses a same-site management cookie. Letters are available only to the tree owner after unlock. Owners can delete letters or their tree. Request addresses are hashed for rate limiting. The site has no ads or cross-site trackers.',
 aboutText:'SnowLetter is a Christmas tree letter box. Friends hang ornaments and leave letters that the owner can open at a chosen time.',invite:'Come hang a wish on my Christmas tree!',previous:'Previous',next:'Next',volume:'Volume',downloadKey:'Download key',defaultName:'’s Christmas tree'
};
const ja:typeof zh={
 season:'2026年のクリスマスイブ',lead:'ツリーに想いを飾って、',accent:'聖夜に、一緒に開封。',intro:'自分だけのツリーに、友だちからのメッセージを。\n約束した雪の夜に、そっと手紙が開きます。',
 create:'ツリーを作る',mine:'マイツリー',guest:'登録不要。そのままシェア',countdown:'クリスマスイブまで',day:'日',hour:'時間',min:'分',sec:'秒',sealNote:'約束の時刻に開封',privacy:'プライバシー',about:'このサイトについて',built:'冬の夜に寄り添う',music:'音楽',motion:'アニメーション',
 close:'閉じる',nickname:'ニックネーム',name:'ツリーの名前',welcome:'ウェルカムメッセージ',settings:'ツリーを管理',advanced:'カスタマイズ',theme:'テーマ',village:'雪の村',starlight:'星空',rose:'ピンクの雪',unlock:'開封時刻',timezone:'タイムゾーン',showNames:'飾りに名前を表示',hiddenNames:'名前は初期設定では非公開です。開封前に表示するには、ツリーの管理で名前表示を有効にしてください。',save:'保存',cancel:'キャンセル',share:'ツリーをシェアする',copy:'コピー',copied:'コピーしました',poster:'ポスターを保存',
 recovery:'復旧キー',keep:'公開リンクと復旧キーを保存してください。別の端末では両方が必要です。ブラウザのデータとキーの両方を失うと復旧できません。',rotate:'キーを更新し他の端末を解除',restore:'管理権限を復旧',key:'復旧キーを入力',
 wishes:'件の手紙',add:'メッセージを書く',message:'メッセージを書く',anonymous:'空欄で匿名送信',ornament:'飾りを選ぶ',position:'飾る位置',auto:'自動で選ぶ',send:'ツリーに飾る',sent:'ツリーに飾りました',sentAt:'送信日時',sealed:'この手紙はまだ開封できません。',private:'手紙はツリーの持ち主だけが読めます。',opened:'手紙を開封できます',all:'すべての手紙',read:'既読',unread:'未読',export:'手紙を書き出す',empty:'最初のメッセージを待っています。',
 remove:'この手紙を削除しますか？',report:'飾りを報告',reported:'報告しました',deleteTree:'ツリーを削除',confirmDelete:'ツリーと手紙をすべて削除しますか？',retry:'再試行',loading:'雪の夜を開いています…',missing:'ツリーが見つかりません。',offline:'接続を確認して再試行してください。',invalid:'入力内容を確認してください。',future:'未来の日時を選んでください。',rate:'しばらく待ってから再試行してください。',promise:'手紙があるツリーの開封を早めたり、再封印したりできません。',badKey:'復旧キーが無効です。',server:'もう一度お試しください。',owner:'ツリーの管理権限が必要です。',full:'ツリーの飾りがいっぱいです。',
 privacyText:'管理には同一サイトのCookieを使用します。開封後、持ち主だけが手紙を読めます。持ち主は手紙やツリーを削除できます。アクセス制限にはハッシュ化したアドレスを使います。広告やサイト横断の追跡はありません。',aboutText:'聖夜の手紙はツリーの郵便箱。友だちの手紙は、約束の時刻に持ち主が開封します。',invite:'私のクリスマスツリーにメッセージを飾ってね！',previous:'前へ',next:'次へ',volume:'音量',downloadKey:'キーを保存',defaultName:'のクリスマスツリー'
};
const ko:typeof zh={
 season:'2026년 크리스마스이브',lead:'트리에 소원을 걸고,',accent:'크리스마스이브에 열어요.',intro:'나만의 트리를 만들고 친구들을 초대하세요.\n약속한 눈 내리는 밤에 편지가 열려요.',
 create:'내 크리스마스 트리 만들기',mine:'내 트리',guest:'가입 없이 바로 공유',countdown:'크리스마스이브까지',day:'일',hour:'시간',min:'분',sec:'초',sealNote:'약속한 시간에 열려요',privacy:'개인정보',about:'소개',built:'겨울밤을 위해',music:'배경 음악',motion:'애니메이션',
 close:'닫기',nickname:'닉네임',name:'트리 이름',welcome:'인사말',settings:'트리 관리',advanced:'맞춤 설정',theme:'테마',village:'눈 내리는 마을',starlight:'별빛',rose:'분홍빛 눈',unlock:'공개 시간',timezone:'시간대',showNames:'장식에 닉네임 표시',hiddenNames:'닉네임은 기본적으로 숨겨져 있어요. 미리 표시하려면 트리 관리에서 닉네임 표시를 켜 주세요.',save:'저장',cancel:'취소',share:'트리 공유',copy:'복사',copied:'복사했어요',poster:'포스터 다운로드',
 recovery:'복구 키',keep:'트리의 공개 링크와 복구 키를 저장하세요. 새 기기에는 둘 다 필요합니다. 브라우저 데이터와 키를 모두 잃으면 복구할 수 없습니다.',rotate:'키 교체 및 다른 기기 해제',restore:'관리 권한 복구',key:'복구 키 입력',
 wishes:'개의 편지',add:'소원 달기',message:'편지 쓰기',anonymous:'비워 두면 익명으로 보내요',ornament:'장식 선택',position:'위치 선택',auto:'자동 배치',send:'트리에 걸기',sent:'트리에 소원을 걸었어요',sentAt:'보낸 시간',sealed:'아직 열 수 없는 편지예요.',private:'트리 주인만 편지를 열 수 있어요.',opened:'편지를 열 수 있어요',all:'모든 편지 보기',read:'읽음',unread:'안 읽음',export:'편지 내보내기',empty:'첫 편지를 기다리고 있어요.',
 remove:'이 편지를 지울까요?',report:'장식 신고',reported:'신고가 저장됐어요',deleteTree:'트리 삭제',confirmDelete:'트리와 모든 편지를 영구 삭제할까요?',retry:'다시 시도',loading:'눈 내리는 밤을 여는 중…',missing:'트리를 찾을 수 없어요.',offline:'네트워크에 연결한 후 다시 시도하세요.',invalid:'입력한 정보를 확인하세요.',future:'미래의 시간을 선택하세요.',rate:'요청이 많습니다. 잠시 후 다시 시도하세요.',promise:'편지가 있는 트리는 일찍 열거나 다시 잠글 수 없어요.',badKey:'잘못된 복구 키입니다.',server:'잠시 후 다시 시도하세요.',owner:'트리 관리 권한이 필요합니다.',full:'트리에 장식이 가득 찼어요.',
 privacyText:'관리를 위해 동일 사이트 쿠키를 사용합니다. 공개 시간이 지나면 트리 주인만 편지를 볼 수 있습니다. 주인은 편지와 트리를 삭제할 수 있습니다. 요청 제한에는 해시 처리한 주소를 사용합니다. 광고나 교차 사이트 추적은 없습니다.',aboutText:'친구가 장식과 편지를 남기면 트리 주인이 약속한 시간에 열 수 있어요.',invite:'내 크리스마스 트리에 소원을 걸어 주세요!',previous:'이전',next:'다음',volume:'음량',downloadKey:'키 다운로드',defaultName:'님의 크리스마스 트리'
};
export const messages={zh,ja,en,ko};
export const ornaments={
 zh:'红苹果 金色星星 圣诞铃铛 雪花 蝴蝶结 礼物盒 圣诞袜 小猫 信封 爱心 雪人 圣诞球 月亮 姜饼人 圣诞糖果 小熊',
 en:'Apple|Gold star|Bell|Snowflake|Bow|Gift|Stocking|Cat|Letter|Heart|Snowman|Bauble|Moon|Gingerbread|Candy|Bear',
 ja:'りんご 星 ベル 雪の結晶 リボン プレゼント 靴下 猫 手紙 ハート 雪だるま オーナメント 月 ジンジャーブレッド キャンディ くま',
 ko:'사과 별 종 눈송이 리본 선물 양말 고양이 편지 하트 눈사람 장식공 달 진저브레드 사탕 곰'
};
