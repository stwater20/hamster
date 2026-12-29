// All in-game text. Each entry is [繁中, English, 日本語].
import { WORDS, EVENTS } from './words.js';
const lang = document.documentElement.lang; export const LI = lang.startsWith('ja') ? 2 : lang.startsWith('en') ? 1 : 0; export const LANG = ['zh', 'en', 'ja'][LI];
const S = {
  careContinue: ['繼續飼養', 'Resume care', '飼育を続ける'],
  openMemo: ['看回憶錄', 'View memoir', '思い出の本'],
  originalSave: ['下載原檔', 'Download original', '元のファイル'],
  saves: ['存檔管理', 'Save data', 'セーブ管理'],
  here: ['目前進度', 'This game', '現在のデータ'],
  incoming: ['備份進度', 'Backup', 'バックアップ'],
  saveHint: ['進度只存在這個瀏覽器。換手機或清除資料前，記得先下載備份。', 'Saves stay in this browser. Download a copy before switching devices or clearing data.', 'このブラウザに保存されます。機種変更やデータ削除の前にバックアップを。'],
  backup: ['下載備份', 'Download backup', '保存する'],
  restoreFile: ['選擇備份檔', 'Choose backup', 'ファイルを選ぶ'],
  overwrite: ['載入後會取代這個瀏覽器的冒險、飼養、相簿與設定。', 'Restoring replaces the story, care progress, album and settings in this browser.', '冒険、飼育、アルバム、設定がバックアップで上書きされます。'],
  confirmRestore: ['取代並載入', 'Replace and load', '上書きして復元'],
  wrongSave: ['這份檔案無法讀取，請選擇遊戲下載的 JSON 備份。目前進度沒有變動。', 'Choose a valid JSON backup downloaded from this game. Your progress has not changed.', 'このゲームで保存した JSON ファイルを選んでください。現在のデータは変更されていません。'],
  backupError: ['下載失敗，請再試一次。', 'Download failed. Try again.', 'ダウンロードできませんでした。もう一度お試しください。'],
  changed: ['其他分頁已變更存檔。這一頁暫停儲存，避免蓋掉新進度。可以先下載這一頁的備份。', 'Another tab changed the save. Saving is paused here to protect it. You can download this tab’s progress first.', '別のタブでデータが変更されたため、保存を停止しました。このタブの進行状況は保存できます。'],
  unavailable: ['瀏覽器無法儲存進度。請確認可用空間和儲存權限，離開前先下載備份。', 'Unable to save. Check free space and storage permissions. Download a backup before leaving.', '保存できません。空き容量と保存の許可を確認し、終了前にバックアップを。'],
  unreadable: ['原存檔無法讀取，已保留原檔。可以載入備份，或暫時遊玩，這一局不會自動儲存。', 'The existing save could not be read and has been preserved. Restore a backup or play without saving.', '元のセーブは読み込めないため保護されています。復元するか、保存せずに遊べます。'],
  reloadSave: ['載入最新進度', 'Load latest save', '最新データを読む'],
  retrySave: ['重試儲存', 'Retry saving', '保存を再試行'],
  unsaved: ['暫停儲存', 'Saving paused', '保存停止中'],
  savedNow: ['進度已儲存', 'Progress saved', '保存しました'],
  saveCount: ['{0} 枚成就・{1} 封信', '{0} badges · {1} letters', '実績 {0} 個・手紙 {1} 通'],
  saveCancel: ['取消', 'Cancel', 'キャンセル'],
  saveKeep: ['先繼續玩', 'Keep playing', 'そのまま遊ぶ'],
  leaveUnsaved: ['放棄未儲存進度，回到首頁', 'Discard unsaved changes and return home', '未保存の変更を破棄してタイトルへ'],
  saveComplete: ['已載入備份', 'Backup restored', '復元しました'],
  lighting: [
    ['掛起月亮', '鋪好紙棉', '布置小窩', '點亮森林', '叫醒碳吉', '調好光影'],
    ['Moonrise', 'Bedding', 'The nest', 'The forest', 'Wake Tanji', 'Last lights'],
    ['月を空へ', '床材を敷く', '巣づくり', '森を照らす', '炭吉を起こす', '光の仕上げ']
  ],
  trail: ['月光郵路', 'Moonlit mail', '月夜の郵便'],
  route1: ['森林來信', 'Forest letters', '森の手紙'], route2: ['月光回信', 'Replies', '月の返事'],
  run1: ['一周目', 'Run 1', '1周目'], run2: ['二周目', 'Run 2', '2周目'],
  nextRun: ['開始二周目', 'Start run 2', '2周目へ'], replay: ['再玩二周目', 'Replay run 2', '2周目をもう一度'],
  freeHint: ['點左上角查看來信與周目。', 'Tap the goal for letters and replays.', '左上から手紙と周回を確認できます。'],
  end2: ['二周目通關，星光皇冠已放進換裝裡。還有沒拆的信嗎？', 'Second run complete. Your star crown is in Dress up. Any mail left to find?', '2周目クリア。着せ替えに星の王冠が届いたよ。手紙は全部見つかった？'],
  roundClear: ['{0}通關', '{0} complete', '{0}クリア'],
  keep: ['七夜主線會從第一夜重新開始。收藏、信件、成就、裝扮、存糧和飼養紀錄都會保留。', 'Only the seven-night story restarts. Keep your collections, letters, badges, outfits, pantry and raising progress.', '物語だけが第1夜に戻ります。宝物、手紙、実績、着せ替え、たくわえ、飼育記録は残ります。'],
  emptyFirst: ['頰囊裡還有東西，先帶回窩存好再出發。', 'Stash what’s in your cheeks before setting off.', '先にほおの中身を巣に置いてこよう。'],
  stay: ['先留在這裡', 'Stay here', 'ここに残る'],
  trailHint: ['走近信封就能收信。想自己找，選「指路」看方向。', 'Walk up to a letter to collect it. Choose Pin for a compass hint.', '封筒に近づくと手紙が届くよ。「目印」で方向を表示。'],
  trailOpen: ['通關一周目後，可開始二周目找三封回信。', 'Finish the first story to start run 2 and find three replies.', '1周目をクリアして2周目に進むと、3通の返事が届くよ。'],
  trailGift: ['收齊可得・{0}', 'Find all three · {0}', '3通そろえると「{0}」'],
  guideMe: ['指路', 'Pin', '目印'], takeMe: ['帶我去', 'Walk there', '連れていって'],
  unpin: ['取消指路', 'Unpin', '目印を消す'], backStory: ['回到主線', 'Back to story', '物語へ'],
  onRoute: ['碳吉帶路中，移動就能接手。', 'Tanji is walking. Move to take over.', '移動すれば自分で歩けるよ。'],
  findLetter: ['跟著藍色指引，走近信封就能收信。', 'Follow the blue marker to the envelope.', '青い目印に向かって封筒に近づこう。'],
  trailLost: ['這邊走不通，換個位置再試試。', 'No path here. Try another spot.', 'ここからは行けないみたい。場所を変えてみよう。'],
  opensOn: ['第 {0} 夜開放', 'Opens on night {0}', '第{0}夜から'],
  skyGift: ['夜空毛色、二周目', 'Night coat & run 2', '夜空の毛色と2周目'],
  feather: ['藍羽髮夾', 'Feather pin', '青羽ピン'], crown: ['星光皇冠', 'Star crown', '星の王冠'],
  moonSpecs: ['月牙眼鏡', 'Moon glasses', '月メガネ'], comet: ['流星棒', 'Star wand', '流れ星'],
  phoneTip: ['拖曳搖桿移動，點任務可自動帶路。', 'Drag to move. Tap the goal for auto play.', 'スティックで移動。目標をタップで自動プレイ。'],
  outfit: ['換裝', 'Dress up', '着せ替え'], gearSlot: [['頭上', '眼睛', '嘴裡'], ['Head', 'Eyes', 'Mouth'], ['あたま', '目元', '口元']],
  gearOff: ['不戴', 'None', 'なし'], emptyMouth: ['不叼', 'None', 'なし'], gearDone: ['換好了', 'Done', '決定'],
  gearGift: ['新裝扮・{0}', 'New accessory · {0}', '新しい装い・{0}'],
  santa: ['聖誕帽', 'Santa hat', 'サンタ帽'], sprout: ['嫩芽', 'Sprout', 'ふたば'],
  shades: ['墨鏡', 'Shades', 'サングラス'], starSpecs: ['星星眼鏡', 'Star glasses', '星メガネ'],
  lantern: ['小提燈', 'Lantern', 'ランタン'], daisy: ['小雛菊', 'Daisy', 'デイジー'],
  posing: ['試動作', 'Try a pose', 'ポーズ'], gearNone: ['全部卸下', 'Take all off', '全部外す'],
  outfitHelp: ['換裝會自動儲存。吃東西或喝水時，嘴裡的小道具會先收起來。', 'Your outfit saves automatically. Mouth accessories tuck away for food and water.', '着せ替えは自動保存。食事や水飲みのときは口元の小物をしまいます。'],
  badges: ['成就手帳', 'Achievements', '実績手帳'], earned: ['成就解鎖', 'Achievement unlocked', '実績を解除'],
  stamps: ['已收集', 'Collected', '集めたバッジ'], secret: ['祕密成就', 'Secret achievement', 'ひみつの実績'],
  gotBadge: ['已解鎖', 'Unlocked', '達成'], allBadges: ['全數集齊！', 'All badges collected!', 'コンプリート！'],
  savedBadges: ['重新開始冒險，已解鎖的徽章也會留在這裡。', 'Earned badges stay here when you restart the story.', '冒険をやり直しても、集めたバッジは残ります。'],
  a_camp: ['烤火', 'Warm up', '火にあたる'], rested: ['火光暖暖的，體力回滿了。', 'All warmed up. Stamina restored.', 'ぽかぽか。体力が戻った。'],
  load: ['正在鋪紙棉…', 'Fluffing the bedding…', '床材をふわふわにしています…'], start: ['開始冒險', 'Start adventure', '冒険を始める'], cont: ['繼續第 {0} 夜', 'Continue night {0}', '第{0}夜のつづき'], free: ['出門逛逛', 'Go for a wander', 'おさんぽに行く'],
  nogl: ['這台裝置的瀏覽器打不開 3D 畫面。可以換一個瀏覽器，或更新顯示卡驅動程式再試。', 'This browser cannot draw 3D. Try another browser, or update your graphics driver.', 'このブラウザでは3Dを表示できません。別のブラウザをお試しください。'],
  night: ['第 {0} 夜', 'Night {0}', '第{0}夜'], freeN: ['自由的夜晚', 'A free night', '自由な夜'], tap: ['點一下繼續', 'Tap to go on', 'タップしてつづける'],
  a_stuff: ['塞進頰囊', 'Stuff cheeks', 'ほおにつめる'], a_eat: ['吃掉', 'Eat', '食べる'], a_drink: ['喝水', 'Drink', '水を飲む'], a_wheel: ['跳上滾輪', 'Hop on the wheel', '回し車に乗る'], a_off: ['下來', 'Hop off', '降りる'], a_run: ['一直跑', 'Keep running', '走りつづける'], a_sand: ['打滾', 'Roll', 'ころがる'], a_dig: ['挖', 'Dig', '掘る'], a_star: ['含起星星', 'Pick up the star', '星をくわえる'], a_take: ['含走', 'Take it', 'くわえる'], a_empty: ['推出來', 'Empty cheeks', 'ほおから出す'], a_sleep: ['睡覺', 'Sleep', '寝る'], a_enter: ['踩 Enter', 'Step on Enter', 'Enterを踏む'], a_robot: ['踩開關', 'Step on the button', 'スイッチを踏む'], a_corn: ['叼走小玉米', 'Carry Corny', 'コーンちゃんをくわえる'], a_all: ['帶上所有星星', 'Take every star', '星をぜんぶ持つ'], a_give: ['把星星放下', 'Leave the stars', '星を置く'], a_jump: ['跳', 'Jump', 'ジャンプ'], a_cute: ['休息', 'Relax', 'くつろぐ'], a_push: ['推', 'Push', '押す'],
  careToggle: ['自動照顧', 'Auto care', '自動お世話'],
  finishFirst: ['先完成眼前的事，再看電影吧。', 'Finish this first, then start the movie.', '今の用事が終わったら映画を観よう。'],
  emptyFirst: ['先在窩裡把頰囊清空，才能含起七顆星星。', 'Empty your cheeks in the nest to carry all seven stars.', '巣でほおを空にしてから、星を七つくわえよう。'],
  full: ['塞不下了。先帶回窩裡推出來。', 'Full. Take it home first.', 'もう入らない。まず巣に戻ろう。'], stashed: ['存糧 {0} 粒', '{0} seeds in the larder', 'たくわえ {0}粒'], half: ['兩邊臉頰都圓了。', 'Both cheeks are round now.', '両ほおがまんまるだ。'],
  stir: ['人翻了個身。小聲一點。', 'Your human stirs. Quieter.', '人が寝返りをうった。静かに。'], woke: ['人醒了！躲到東西底下，或不要動。', 'Awake! Get under something, or freeze.', '起きた！何かの下に隠れるか、じっとして。'], slept: ['燈關了。人又睡著了。', 'Lights off. Asleep again.', '明かりが消えた。また眠った。'], caught: ['被抱回籠子了。那雙手有晚餐的味道。', 'Carried back home. Those hands smell of dinner.', '抱っこでケージに戻された。手から晩ごはんのにおいがした。'], cageAwake: ['「還在跑啊？」人說完又躺下了。', '“Still running?” Then back to sleep.', '「まだ走ってるの？」そう言ってまた寝た。'],
  dawn: ['天亮了，倉鼠該睡了。沒做完的明晚繼續。', 'Dawn. Bedtime for hamsters. The rest can wait for tonight.', '夜が明けた。ハムスターは寝る時間。つづきは今夜。'], newNote: ['野外筆記 +1', 'New field note', 'フィールドノート +1'], newFind: ['寶貝 {0}/{1}', 'Treasure {0}/{1}', 'たからもの {0}/{1}'], starN: ['星星 {0}/7', 'Star {0}/7', '星 {0}/7'],
  journal: ['夜間日誌', 'Night journal', '夜の日誌'], j_tonight: ['今晚', 'Tonight', '今夜'], j_finds: ['寶貝', 'Treasures', 'たからもの'], j_notes: ['野外筆記', 'Field notes', 'フィールドノート'], j_stats: ['紀錄', 'Records', '記録'], locked: ['還沒找到', 'Not found yet', 'まだ見つかっていない'], lockedNote: ['做做看：{0}', 'Try this: {0}', 'やってみよう：{0}'], src: ['資料來源', 'Source', '出典'], careLink: ['讀完整的照護指南', 'Read the full care guide', '飼育ガイドを読む'],
  st_wheel: ['滾輪里程', 'Wheel distance', '回し車の距離'], st_walk: ['走過的路', 'Ground covered', '歩いた距離'], st_seeds: ['存糧', 'Seeds stored', 'たくわえ'], st_eat: ['吃掉', 'Eaten', '食べた数'], st_nights: ['過了幾夜', 'Nights lived', '過ごした夜'], st_woken: ['吵醒人', 'Humans woken', '起こした回数'], times: ['{0} 次', '{0}×', '{0}回'], grains: ['{0} 粒', '{0}', '{0}粒'], nightsN: ['{0} 夜', '{0}', '{0}夜'],
  settings: ['設定', 'Settings', '設定'], s_gfx: ['畫質', 'Graphics', '画質'], s_auto: ['自動', 'Auto', '自動'], s_hi: ['高', 'High', '高'], s_mid: ['中', 'Medium', '中'], s_lo: ['省電', 'Light', '軽量'], s_music: ['音樂', 'Music', '音楽'], s_sfx: ['音效', 'Sounds', '効果音'], s_vol: ['音量', 'Volume', '音量'], s_sens: ['鏡頭靈敏度', 'Camera speed', 'カメラ感度'], s_inv: ['上下反轉', 'Invert vertical', '上下反転'], s_guide: ['顯示方向提示', 'Show the way', '行き先を表示'], s_calm: ['減少晃動', 'Reduce motion', '動きを減らす'], s_calmNoise: ['人不會被吵醒', 'Human never wakes', '人は起きない'], s_name: ['倉鼠的名字', 'Hamster’s name', 'ハムスターの名前'], s_reset: ['從頭開始', 'Start over', '最初から'], s_resetQ: ['會清掉所有星星、寶貝和存糧。確定嗎？', 'This clears every star, treasure and seed. Sure?', '星もたからものもたくわえも消えます。よろしいですか？'], yes: ['清掉重來', 'Clear it', '消してやり直す'], no: ['先不要', 'Keep it', 'やめておく'], reload: ['重新整理後套用', 'Applies after reload', '再読み込み後に反映'], keys: ['操作', 'Controls', '操作'], resume: ['回到夜裡', 'Back to the night', '夜に戻る'], toTitle: ['回到首頁', 'Back to title', 'タイトルへ'],
  k_move: ['走路', 'Walk', '歩く'], k_run: ['快跑（木地板會很吵）', 'Run (loud on wood)', '走る（床では音が響く）'], k_look: ['轉鏡頭', 'Look around', '見まわす'], k_zoom: ['拉近拉遠', 'Zoom', 'ズーム'], k_act: ['做畫面上提示的事', 'Do what the prompt says', '画面の案内どおりにする'], k_spit: ['把頰囊推空', 'Empty cheeks', 'ほおを空にする'], k_dig: ['挖紙棉', 'Dig bedding', '床材を掘る'], k_cute: ['洗臉、站起來、趴平、揮手、飛吻', 'Groom, stand, flop, wave or blow a kiss', '顔を洗う・立つ・のびる・手を振る・投げキッス'], k_photo: ['拍照', 'Photo mode', '写真'], k_journal: ['日誌', 'Journal', '日誌'], stick: ['左邊拖曳', 'Drag left side', '左側をドラッグ'], stickF: ['推到底', 'Push all the way', 'いっぱいまで倒す'], dragR: ['右邊拖曳', 'Drag right side', '右側をドラッグ'], pinch: ['兩指', 'Pinch', '2本指'], drag: ['拖曳', 'Drag', 'ドラッグ'], wheelK: ['滾輪', 'Scroll', 'ホイール'],
  photo: ['拍照', 'Photo', '写真'], p_snap: ['拍下來', 'Take photo', '撮る'], p_save: ['存成圖片', 'Save image', '画像を保存'], p_share: ['分享', 'Share', '共有'], p_again: ['再拍一張', 'Another one', 'もう1枚'], p_look: ['底片', 'Film', 'フィルム'], p_blur: ['景深', 'Blur', 'ぼけ'], p_pose: ['姿勢', 'Pose', 'ポーズ'], p_looks: [['月光', '底片', '黑白', '薄荷'], ['Moon', 'Film', 'Mono', 'Mint'], ['月光', 'フィルム', 'モノクロ', 'ミント']], p_poses: [['看鏡頭', '站起來', '洗臉', '吃東西', '趴平', '睡覺', '開心', '揮手', '飛吻'], ['Look', 'Stand', 'Groom', 'Snack', 'Flop', 'Sleep', 'Happy', 'Wave', 'Blow a kiss'], ['カメラ目線', '立つ', '顔を洗う', 'おやつ', 'のびる', '寝る', 'うれしい', '手を振る', '投げキッス']],
  coat: ['毛色', 'Coat', '毛色'], coats: [{ tanji: '碳吉（布丁）', sable: '三線', golden: '黃金鼠', pudding: '焦糖', pearl: '銀狐', panda: '熊貓', robo: '老公公', night: '夜空' }, { tanji: 'Tanji (pudding)', sable: 'Agouti', golden: 'Golden', pudding: 'Caramel', pearl: 'Pearl', panda: 'Panda', robo: 'Roborovski', night: 'Night sky' }, { tanji: '炭吉（プディング）', sable: 'ノーマル', golden: 'ゴールデン', pudding: 'キャラメル', pearl: 'パール', panda: 'パンダ', robo: 'ロボロフスキー', night: '夜空' }], coatLock: ['把七顆星星還給天花板就會解鎖', 'Unlocks when all seven stars are returned', '七つの星を返すと解放'],
  end_t: ['七個晚上，辛苦了', 'Seven nights, well worked', '七つの夜、おつかれさま'], end_p: ['解鎖新毛色「夜空」。從今天起，籠子的門都不關了。', 'New coat unlocked: Night sky. From tonight, the door stays open.', '新しい毛色「夜空」を解放。今夜から、ケージのドアは開けたまま。'], end_free: ['留下來逛逛', 'Stay and wander', 'もう少しおさんぽ'], share: ['分享給朋友', 'Tell a friend', '友だちに教える'], copied: ['連結複製好了', 'Link copied', 'リンクをコピーしました'], shareText: ['我當了七個晚上的倉鼠，把星星還給天花板了。', 'I spent seven nights as a hamster and gave the ceiling its stars back.', '七つの夜をハムスターとして過ごして、天井に星を返しました。'],
  donate: ['請{n}吃一粒瓜子', 'Buy {n} a sunflower seed', '{n}にひまわりの種をひと粒'], close: ['關閉', 'Close', '閉じる'], saveFail: ['圖片存不起來，請再試一次。', 'Couldn’t save the image. Try again.', '保存できませんでした。もう一度お試しください。'], pad: ['手把', 'Gamepad', 'ゲームパッド'], padInfo: ['左搖桿走路，右搖桿看，RT 跑，A 跳，X 做事，Y 吃，B 推空，LB 挖', 'Left stick walk, right stick look, RT run, A jump, X act, Y eat, B empty, LB dig', '左スティックで移動、右で視点、RT走る、Aジャンプ、X行動、Y食べる、B出す、LB掘る'],
  world: [
    { poster: '倉鼠座', posterSub: '關燈以後才看得見', nestSign: '碳吉的窩', thesis: ['論文_final', '論文_final_v2', '論文_真的final', '論文_不要再改了', '論文_final_\n老師請看這份', '參考文獻', '致謝\n（寫好了）'], author: '研究生 敬上', redo: '重寫', screenDone: '跑完了，去睡吧', screenWait: '按 Enter 繼續…', parcel: ['內有零食', '收件人　碳吉', '寄件人　我的人'], snack: '聽話', snackSub: '放在電腦上，不當機' },
    { poster: 'The Hamster', posterSub: 'only visible with the lights off', nestSign: 'TANJI', thesis: ['thesis_final', 'thesis_final_v2', 'thesis_REAL_final', 'thesis_no_more_edits', 'thesis_final_\nplease_read_this_one', 'References', 'Acknowledgements\n(done)'], author: 'a grad student', redo: 'REDO', screenDone: 'Done. Go to bed.', screenWait: 'Press Enter to continue…', parcel: ['SNACKS INSIDE', 'To: Tanji', 'From: my human'], snack: 'BEHAVE', snackSub: 'keeps computers calm' },
    { poster: 'ハムスター座', posterSub: '明かりを消すと見える', nestSign: '炭吉の巣', thesis: ['論文_final', '論文_final_v2', '論文_本当のfinal', '論文_もう直さない', '論文_final_\nこちらを見てください', '参考文献', '謝辞\n（完成）'], author: '大学院生より', redo: '書き直し', screenDone: '終わった。寝よう', screenWait: 'Enterを押してください…', parcel: ['おやつ在中', 'お届け先　炭吉さま', 'ご依頼主　うちの人'], snack: 'いいこ', snackSub: 'PCの上に置くと止まらない' }],
};
const N = [
  { t: ['醒來', 'Waking up', 'めざめ'], i: ['人關燈了。輪到{n}上班。', 'The human turned off the light. {n}’s shift begins.', '人が明かりを消した。ここからは{n}の時間。'] },
  { t: ['輪子', 'The wheel', '回し車'], i: ['昨晚那顆星星，在窩裡亮了一整天。', 'Last night’s star glowed in the nest all day.', 'ゆうべの星は、一日じゅう巣で光っていた。'] },
  { t: ['門沒關好', 'The door was left ajar', '閉め忘れたドア'], i: ['今天的門只扣了一半。', 'Tonight, the latch only half caught.', '今日のドアは、半分しか閉まっていない。'] },
  { t: ['床底下', 'Under the bed', 'ベッドの下'], i: ['掉到床底下的東西，會慢慢在那裡住下來。', 'Things that fall under the bed slowly settle in.', 'ベッドの下に落ちたものは、そのうちそこに住みつく。'] },
  { t: ['論文山', 'Thesis mountain', '論文の山'], i: ['椅子旁邊那疊，昨天又長高了一點。', 'The pile by the chair grew again yesterday.', '椅子の横の山が、昨日また少し高くなった。'] },
  { t: ['圓圓的怪獸', 'The round monster', 'まるい怪獣'], i: ['牠白天會叫，晚上在牆邊充電。', 'It roars by day and charges by the wall at night.', '昼はうなって、夜は壁ぎわで充電している。'] },
  { t: ['還給天花板', 'Back to the ceiling', '天井に返す'], i: ['天花板上最後一顆，剛剛也掉下來了。', 'The last one on the ceiling has just fallen too.', '天井に残っていた最後のひとつが、いま落ちてきた。'] },
];
const ST = {
  drink: ['去喝口水', 'Have a drink', '水を飲みに行く'], eat: ['吃一粒宵夜', 'Eat one midnight snack', '夜食をひと粒食べる'], stuff: ['把食物塞進頰囊', 'Stuff food into your cheeks', '食べものをほおにつめる'], stash: ['帶回窩裡推出來', 'Bring it home and empty your cheeks', '巣に運んでほおから出す'], star1: ['角落的紙棉底下在發光，挖開看看', 'Something glows under the corner. Dig', '角の床材の下が光っている。掘ってみよう'], home: ['把星星帶回窩裡', 'Carry the star home', '星を巣に持ち帰る'], sleep: ['天快亮了，回窩裡睡覺', 'Go to sleep in the nest', '巣に戻って寝る'],
  wheel: ['跑滾輪', 'Run on the wheel', '回し車で走る'], sand: ['去沙盆打滾', 'Roll in the sand bath', '砂場でころがる'], star2: ['沙子裡露出一個角', 'A point is sticking out of the sand', '砂から何かの角が出ている'], exit: ['從右邊的門溜出去', 'Slip out through the door', '右のドアから抜け出す'], rug: ['走到地毯上，那裡腳步聲比較小', 'Reach the rug. It hushes your steps', 'ラグまで行く。足音が小さくなる'], star3: ['藍白拖裡有東西在亮', 'Something glows by the slippers', 'スリッパのところで何かが光っている'],
  under: ['鑽到床底下', 'Crawl under the bed', 'ベッドの下にもぐる'], corn: ['找到失蹤的小玉米', 'Find Corny, missing for weeks', '行方不明のコーンちゃんを見つける'], star4: ['最裡面還有一點光', 'One more light, all the way in', 'いちばん奥にも光がある'], home4: ['把小玉米和星星帶回窩裡', 'Bring Corny and the star home', 'コーンちゃんと星を巣に運ぶ'], climb: ['從論文堆爬上椅子', 'Climb the thesis pile to the chair', '論文の山から椅子に登る'], desk: ['沿著書跳上書桌', 'Hop up the books to the desk', '本を伝って机に跳び乗る'], enter: ['進度條卡在 99%，幫忙踩一下 Enter', 'Stuck at 99%. Step on Enter', '99%で止まっている。Enterを踏んであげよう'], star5: ['星星掉在筆電後面', 'The star fell behind the laptop', '星はノートPCの後ろ'],
  robot: ['跳上掃地機器人，踩牠的開關', 'Hop on the robot vacuum and press its button', 'ロボット掃除機に乗ってスイッチを踏む'], ride: ['站穩，讓牠載你繞一圈', 'Hold on for a full lap', '落ちないように一周する'], star6: ['牠把星星吐出來了', 'It coughed up a star', '星を吐き出した'], star7: ['去地毯上接住最後一顆', 'Get the last one from the rug', 'ラグの上の最後のひとつを拾う'], home7: ['帶回窩裡，跟其他六顆會合', 'Bring it to the other six', '巣の六つと合流する'], all: ['把七顆星星都塞進頰囊', 'Stuff all seven stars into your cheeks', '七つの星をほおにつめる'], bed: ['從垂下來的棉被爬上床', 'Climb the fallen blanket onto the bed', '垂れた布団からベッドに登る'], give: ['把星星放在枕頭旁邊', 'Leave the stars by the pillow', '枕もとに星を置く'],
  freeRoam: ['沒有非做不可的事', 'Nothing you have to do', 'しなければならないことは何もない'],
};
const STARS = [
  ['一顆會發光的星星。天花板上本來有七顆。', 'A star that glows. The ceiling used to have seven.', '光る星。天井には、もともと七つあった。'], ['人以前睡不著，會躺著數星星。', 'When sleep wouldn’t come, the human used to count them.', '眠れない夜、人は寝ころんで星を数えていた。'], ['掉了第三顆以後，人開始留一盞小夜燈。', 'After the third one fell, the night light stayed on.', '三つめが落ちてから、小さな明かりをつけて寝るようになった。'],
  ['掉了第四顆以後，人常常半夜爬起來改論文。', 'After the fourth, the human began editing at 3 a.m.', '四つめが落ちてから、夜中に起きて論文を直すようになった。'], ['進度條跑完了。床上那團棉被鬆了一口氣。', 'The bar is full. The heap of blanket breathes out.', '進捗バーが終わった。布団のかたまりが、ふうと息をついた。'], ['背面還黏著膠帶，上面寫著：搬來的第一天。', 'There’s tape on the back. It says: first day in the new place.', '裏にテープが残っている。「引っ越した日」と書いてあった。'], ['最後一顆。全部帶去枕頭旁邊吧。', 'The last one. Take them all to the pillow.', '最後のひとつ。ぜんぶ枕もとに持っていこう。'],
];
const END = [
  ['早上，人在枕頭旁邊找到七顆星星。每一顆都有點濕。', 'In the morning there were seven stars by the pillow. All slightly damp.', '朝、枕もとに七つの星があった。どれも少しぬれていた。'], ['那天晚上，人踩上椅子，把它們一顆一顆貼回去。', 'That night the human stood on the chair and stuck them back, one by one.', 'その夜、人は椅子に乗って、星をひとつずつ貼りなおした。'], ['貼成了一隻倉鼠。', 'In the shape of a hamster.', 'ハムスターの形に。'], ['關燈以後，沒有人數到第七顆就睡著了。', 'With the lights out, nobody made it to seven before falling asleep.', '明かりを消すと、七つめを数える前に、みんな眠ってしまった。'],
];
export const FINDS = {
  coin: [['十元硬幣', '人找了它三天，後來改用手機付錢。'], ['A coin', 'The human looked for three days, then switched to paying by phone.'], ['硬貨', '人は三日さがして、そのあとスマホ決済にした。']],
  usb: [['來路不明的隨身碟', '撿到的隨身碟不要插進電腦。{n}用牙齒檢查過了，裡面是塑膠。'], ['Mystery USB stick', 'Never plug in one you found. {n} checked with teeth: it’s plastic inside.'], ['持ち主不明のUSB', '拾ったUSBをPCに挿してはいけない。{n}が歯で調べたところ、中身はプラスチックだった。']],
  cap: [['瓶蓋', '翻過來可以當浴缸，螞蟻專用。'], ['Bottle cap', 'Upside down, it’s a bathtub. For ants.'], ['びんのふた', '裏返すとお風呂になる。アリ用。']],
  button: [['襯衫鈕扣', '口試那天要穿的襯衫，少的就是這一顆。'], ['Shirt button', 'The one missing from the shirt for the thesis defense.'], ['シャツのボタン', '口頭試問の日に着るシャツから取れた、その一個。']],
  band: [['便當橡皮筋', '抽屜裡還有四十條，每一條都說會用到。'], ['Lunchbox rubber band', 'There are forty more in the drawer. All “might be useful”.'], ['弁当の輪ゴム', '引き出しにあと四十本ある。どれも「いつか使う」。']],
  sticky: [['便利貼', '上面寫著「明天一定寫」。日期是上個月。'], ['Sticky note', 'It says “tomorrow, for sure”. Dated last month.'], ['ふせん', '「明日こそ書く」とある。日付は先月。']],
  eraser: [['橡皮擦', '四個角都還在。它的主人只打字。'], ['Eraser', 'All four corners intact. Its owner only types.'], ['消しゴム', '角が四つとも残っている。持ち主はキーボード派。']],
  pearl: [['一顆珍珠', '從吸管逃出來的。外面乾了，裡面還很 Q。'], ['One tapioca pearl', 'It escaped the straw. Dry outside, still bouncy inside.'], ['タピオカひと粒', 'ストローから逃げたやつ。外は乾いて、中はまだもちもち。']],
  clip: [['長尾夾', '夾過第一章，也夾過洋芋片。'], ['Binder clip', 'Has held Chapter One, and a bag of chips.'], ['ダブルクリップ', '第一章も、ポテチの袋もはさんだことがある。']],
  earbud: [['左邊的耳機', '右邊那支在洗衣機裡。'], ['Left earbud', 'The right one is in the washing machine.'], ['左のイヤホン', '右は洗濯機の中。']],
  marble: [['彈珠', '裡面有一片海，搖不起來。'], ['Marble', 'There’s a sea inside, but it won’t make waves.'], ['ビー玉', '中に海がある。ゆらしても波は立たない。']],
  receipt: [['對過的發票', '差一個號碼。人還是留著。'], ['A checked lottery receipt', 'One digit off. The human kept it anyway.'], ['はずれたレシートくじ', '番号ひとつ違い。それでも取ってある。']],
};
const PD = 'https://www.pdsa.org.uk/pet-help-and-advice/looking-after-your-pet/small-pets/the-ideal-home-for-your-hamster', WG = 'https://woodgreen.org.uk/pet-advice/hamster/caring-for-hamsters/', RS = 'https://www.rspca.org.uk/adviceandwelfare/pets/rodents/hamsters/environment', MD = 'https://www.merckvetmanual.com/all-other-pets/hamsters/description-and-physical-characteristics-of-hamsters', HB = 'https://refinementdatabase.org/publications/the-influence-of-bedding-depth-on-behaviour-in-golden-hamsters-mesocricetus-auratus', RW = 'https://refinementdatabase.org/publications/running-wheel-choice-by-syrian-hamsters', WW = 'https://en.wikipedia.org/wiki/Hamster_wheel', WC = 'https://en.wikipedia.org/wiki/Cheek_pouch', WH = 'https://en.wikipedia.org/wiki/Hamster';
export const NOTES = {
  cheek: { u: MD, s: 'Merck Veterinary Manual', how: ['塞滿頰囊', 'fill your cheeks', 'ほおをいっぱいにする'], t: ['臉頰一路通到肩膀', 'Cheeks that reach the shoulders', 'ほお袋は肩まで届く'], d: ['倉鼠的頰囊從嘴邊往後延伸到肩膀，用來把食物搬回窩裡。塞滿時看起來像腫了一塊，獸醫手冊還特別提醒別誤認成腫瘤。', 'Hamster cheek pouches run from the mouth back toward the shoulders and carry food to the nest. A full pouch can look like a swelling, and vet manuals warn against mistaking it for a tumour.', 'ほお袋は口もとから肩のあたりまで伸び、食べものを巣に運ぶのに使う。満杯だと腫れに見えるので、獣医の手引きにも腫瘍と間違えないようにと書かれている。'] },
  hoard: { u: WC, s: 'Wikipedia: Cheek pouch', how: ['在窩裡存糧', 'store food in the nest', '巣に食べものをためる'], t: ['地下糧倉', 'An underground pantry', '地下の食料庫'], d: ['野外的倉鼠會很快把食物裝進頰囊，運到地下的儲藏室。清籠子時如果把存糧全部丟掉，等於把牠的家當清空。', 'Wild hamsters gather food fast, then haul it to an underground chamber. Throwing out the whole stash at cleaning time empties the savings account.', '野生のハムスターは食べものを素早くほおにつめ、地下の部屋へ運ぶ。掃除のときに全部捨てると、全財産をなくすのと同じこと。'] },
  wheel9: { u: WW, s: 'Wikipedia: Hamster wheel (Sherwin 1998)', how: ['在滾輪上跑 60 公尺', 'run 60 m on the wheel', '回し車で60m走る'], t: ['一個晚上，九公里', 'Nine kilometres a night', 'ひと晩に9キロ'], d: ['有紀錄的倉鼠一晚在滾輪上可以跑到九公里。這是「不算少見」的數字，不是每隻每晚都要達標。', 'Hamsters have been recorded running nine kilometres on a wheel in one night. It’s “not uncommon”, not a nightly target.', '回し車でひと晩に9km走った記録がある。「めずらしくない」という話で、毎晩のノルマではない。'] },
  wheelsize: { u: RW, s: 'Reebs & St-Onge 2005', how: ['跑滾輪跑到最快', 'reach top speed on the wheel', '回し車で全速力を出す'], t: ['輪子要夠大', 'Bigger wheels, please', '回し車は大きいほうがいい'], d: ['讓黃金鼠自己選，牠們明顯偏好直徑 35 公分的滾輪，勝過 23 公分。英國 PDSA 建議侏儒倉鼠至少 20 公分、黃金鼠至少 30 公分，而且跑面要是實心的。', 'Given a choice, Syrian hamsters clearly preferred a 35 cm wheel to a 23 cm one. PDSA advises at least 20 cm for dwarfs and 30 cm for Syrians, with a solid running surface.', '選ばせると、ゴールデンハムスターは直径23cmより35cmの回し車をはっきり好んだ。PDSAの推奨はドワーフ20cm以上、ゴールデン30cm以上で、走る面がふさがったもの。'] },
  dig: { u: HB, s: 'Hauzenberger et al. 2006', how: ['挖紙棉', 'dig in the bedding', '床材を掘る'], t: ['挖得夠深，就不咬籠子', 'Deep bedding, no bar-chewing', '深く掘れれば、かじらない'], d: ['研究比較了 10、40、80 公分深的墊材。墊得最淺的那組最常咬籠子，80 公分那組完全沒有出現咬籠行為。', 'A study compared bedding 10, 40 and 80 cm deep. The shallowest group gnawed the wire most; in the 80 cm group it was never seen.', '床材の深さ10・40・80cmを比べた研究では、いちばん浅い組が最も金網をかじり、80cmの組では一度も見られなかった。'] },
  depth: { u: PD, s: 'PDSA', how: ['挖到碰底', 'dig all the way down', '底まで掘る'], t: ['至少鋪 25 公分', 'At least 25 cm deep', '25cm以上しく'], d: ['PDSA 建議墊材至少鋪 25 公分，讓倉鼠能挖地道。遊戲裡的籠子，最深的那一側就是照這個深度鋪的。', 'PDSA recommends at least 25 cm of bedding so hamsters can burrow. The deep side of the enclosure in this game is filled to that depth.', 'PDSAは巣穴を掘れるよう、床材を25cm以上しくことをすすめている。このゲームのケージも、深い側はその深さで作った。'] },
  cage: { u: PD, s: 'PDSA', how: ['第一次走出籠子', 'leave the enclosure', 'はじめてケージの外に出る'], t: ['家要有多大', 'How big is a home?', '家の広さ'], d: ['PDSA 建議的最小底面積是 100 × 50 公分，而且越大越好，單層比多層好。遊戲裡這個是 122 × 66。', 'PDSA’s minimum floor area is 100 × 50 cm. Bigger is better, and one level beats several. The one in this game is 122 × 66.', 'PDSAが示す最低の床面積は100×50cm。広いほどよく、多層より平屋がよい。ゲームのケージは122×66cm。'] },
  sand: { u: WG, s: 'Wood Green', how: ['在沙盆打滾', 'roll in the sand bath', '砂場でころがる'], t: ['用沙子洗澡', 'Bathing in sand', '砂のお風呂'], d: ['給倉鼠一盆專用的沙子，牠會自己打滾清潔。動物福利團體 Wood Green 建議用玻璃烤盤來裝。', 'Offer a dish of hamster-safe sand and they’ll clean themselves. The charity Wood Green suggests a glass oven dish to hold it.', '専用の砂を入れておけば、自分でころがってきれいにする。動物福祉団体Wood Greenは、耐熱ガラスの皿を使う方法をすすめている。'] },
  eyes: { u: WH, s: 'Wikipedia: Hamster', how: ['從高處掉下來', 'fall from somewhere high', '高いところから落ちる'], t: ['牠看不出有多高', 'No head for heights', '高さがわからない'], d: ['倉鼠有近視，也不太會判斷距離，但很會察覺移動的東西。遊戲裡從書桌跳下來沒事，現實中請不要讓牠待在沒有圍邊的高處。', 'Hamsters are nearsighted and poor at judging distance, though good at spotting movement. Jumping off the desk is fine in this game. Please never leave a real one on an open ledge.', 'ハムスターは近視で距離感も弱いが、動くものにはよく気づく。ゲームでは机から飛んでも平気でも、本物を囲いのない高い場所に置かないで。'] },
  sound: { u: RS, s: 'RSPCA', how: ['啟動掃地機器人', 'start the robot vacuum', 'ロボット掃除機を動かす'], t: ['我們聽不到的吵', 'Noise we can’t hear', '人には聞こえない騒音'], d: ['倉鼠對高頻的聲音很敏感。RSPCA 建議籠子不要放在電視、電腦螢幕、吸塵器和流水聲旁邊。', 'Hamsters are sensitive to high-frequency sound. RSPCA advises keeping them away from TVs, computer screens, vacuum cleaners and running water.', 'ハムスターは高い周波数の音に敏感。RSPCAは、テレビ・PC画面・掃除機・流水のそばに置かないようすすめている。'] },
  scent: { u: MD, s: 'Merck Veterinary Manual', how: ['在外面走 100 公尺', 'walk 100 m outside', '外を100m歩く'], t: ['身上自帶路標', 'Built-in signposts', '体に道しるべ'], d: ['倉鼠身體兩側有氣味腺，看起來像深色的小斑點，公鼠比較明顯。牠會用氣味標記自己的地盤。', 'Hamsters have scent glands on their flanks, visible as dark spots and clearer in males. They use them to mark territory.', '体の両わきに臭腺があり、黒っぽい点に見える。オスのほうが目立つ。においで縄張りに印をつける。'] },
  teeth: { u: PD, s: 'PDSA', how: ['吃 5 粒食物', 'eat five snacks', '5粒食べる'], t: ['一輩子都在長的牙', 'Teeth that never stop', '一生のびる歯'], d: ['倉鼠的門牙會一直長，要靠啃東西磨短。如果牠突然不吃、流口水或變瘦，可能是牙齒太長，要帶去看獸醫。', 'A hamster’s incisors grow for life and are worn down by gnawing. Drooling, weight loss or not eating can mean overgrown teeth: see a vet.', '前歯は一生のび続け、かじって短くする。急に食べない、よだれが出る、やせるときは伸びすぎかもしれない。獣医へ。'] },
  alone: { u: PD, s: 'PDSA', how: ['把小玉米帶回家', 'bring Corny home', 'コーンちゃんを連れ帰る'], t: ['一隻住剛剛好', 'One is the right number', 'ひとりがちょうどいい'], d: ['大部分倉鼠習慣獨居，不需要同伴，合籠可能會打架。小玉米是布偶，所以沒關係。', 'Most hamsters are solitary and don’t need company; sharing can end in fights. Corny is a plush, so it’s fine.', 'ほとんどのハムスターは単独で暮らし、仲間はいらない。同居はけんかのもと。コーンちゃんはぬいぐるみなので大丈夫。'] },
  sleep: { u: RS, s: 'RSPCA', how: ['睡一覺', 'go to sleep', 'ひと眠りする'], t: ['白天請勿打擾', 'Do not disturb by day', '昼間はそっとして'], d: ['倉鼠白天大多在睡，中途被吵醒會有壓力。打掃和互動都等牠晚上自己醒來再開始。', 'Hamsters sleep through most of the day, and being disturbed is stressful. Save cleaning and play for when they’re up.', '昼間はほとんど寝ていて、起こされるとストレスになる。掃除も遊ぶのも、夜に自分で起きてきてから。'] },
  groom: { u: PD, s: 'PDSA', how: ['洗把臉', 'wash your face', '顔を洗う'], t: ['屁屁濕濕，馬上就醫', 'Wet tail is an emergency', 'おしりがぬれていたら緊急'], d: ['拉肚子、尾巴周圍濕髒、沒精神、不吃東西，可能是「濕尾症」。它惡化得很快，發現當天就要聯絡獸醫。', 'Diarrhoea, a wet dirty tail, low energy and no appetite can be “wet tail”. It gets worse fast. Contact a vet immediately.', '下痢、尾のまわりのぬれや汚れ、元気や食欲がない。「ウェットテイル」かもしれない。悪化が早いので、すぐ獣医に連絡を。'] },
  nest: { u: PD, s: 'PDSA', how: ['出門後再走回窩裡', 'leave the nest and come back', '巣を出て、また戻る'], t: ['棉花不能當棉被', 'Cotton wool is not a blanket', '綿はふとんにならない'], d: ['市售的蓬鬆棉絮看起來很暖，但可能塞住腸胃，或纏住腳。撕碎的無香面紙或紙棉比較安全。', 'Fluffy cotton-type bedding looks cosy but can block the gut or wrap around a leg. Shredded unscented tissue or paper bedding is safer.', 'ふわふわの綿は暖かそうでも、腸につまったり足にからんだりする。無香料の紙をちぎったものや紙の床材のほうが安全。'] },
  temp: { u: PD, s: 'PDSA', how: ['站在月光裡發呆', 'sit still in the moonlight', '月明かりの中でじっとする'], t: ['18 到 21 度', '18 to 21 °C', '18〜21℃'], d: ['PDSA 建議室溫維持在 18 到 21 度，避開直射陽光和風口。牠變得冰冷、幾乎不動時，可能是進入休眠。先確認室溫沒有低於 20 度，再聯絡獸醫。', 'PDSA suggests a steady 18–21 °C, away from sun and draughts. A cold, very still hamster may be in torpor: check the room isn’t below 20 °C and call a vet.', 'PDSAの推奨は18〜21℃。直射日光とすきま風を避ける。冷たくほとんど動かないときは休眠かもしれない。室温が20℃を下回っていないか確かめ、獣医に連絡を。'] },
  life: { u: MD, s: 'Merck Veterinary Manual', how: ['把七顆星星還給天花板', 'return all seven stars', '七つの星を返す'], t: ['兩三年，很認真的兩三年', 'Two or three years, lived fully', '二、三年を、せいいっぱい'], d: ['倉鼠的壽命大約是一年半到三年，老公公鼠可以活得更久一點。對牠來說，每一個晚上都是很長的一段日子。', 'Hamsters generally live eighteen months to three years; Roborovskis a little longer. For them, one night is a good stretch of life.', '寿命はおよそ1年半から3年。ロボロフスキーはもう少し長い。ハムスターにとって、ひと晩はとても長い時間。'] },
};
const fmt = (s, a) => s.replace(/\{(\w+)\}/g, (m, k) => a[k] ?? m); let NAME = () => '';
Object.assign(S, WORDS);
export const careLabel = ({ name, m, ending }) => ending === 'memo'
  ? fmt(S.memo[LI], { n: name })
  : fmt(S.raiseCont[LI], { n: name, 0: m }).replace(/\b1 months\b/, '1 month');
export const setNamer = (f) => { NAME = f; }; const F = (s, a = []) => fmt(s, { ...a, n: NAME() });
export const t = (k, ...a) => { const v = S[k]?.[LI] ?? k; return typeof v !== 'string' ? v : LI === 1 ? F(v, a).replace(/\b1 months\b/, '1 month') : F(v, a); };
export const nightText = (i) => ({ t: F(N[i].t[LI]), i: F(N[i].i[LI]) }), stepText = (k) => F(ST[k][LI]), starText = (i) => F(STARS[i][LI]), endText = () => END.map((e) => F(e[LI]));
export const findText = (k) => FINDS[k][LI].map((s) => F(s)), noteText = (k) => { const n = NOTES[k]; return { t: n.t[LI], d: n.d[LI], how: n.how[LI], u: n.u, s: n.s }; };
/** Deep text lookup for lists and maps, with the name filled in. */
export const tx = (v, ...a) => F(v[LI], a);
export const EVT = EVENTS;
/** Fill {n} and {0} in text that is already in the right language. */
export const fill = (s, ...a) => F(s, a);
export const money = (v) => (v < 0 ? '−' : '') + 'NT$' + Math.abs(Math.round(v)).toLocaleString('en-US');
export const defaultName = ['碳吉', 'Tanji', '炭吉'][LI];
