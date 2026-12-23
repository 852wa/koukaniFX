// 表示言語。1行 = 日本語|English|简体中文|한국어。レシピの中身(配色名など)は言語によらず日本語のまま保存する
const FXI18N = (() => {
  const DICT = `
FXの種類|Effect types|特效种类|이펙트 종류
撮影台|Stage|预览台|미리보기
生成中のFX|Generated effect|生成中的特效|생성 중인 이펙트
ドラッグで移動|Drag to move|拖动以移动|드래그해서 이동
ドラッグで大きさと角度|Drag to resize and rotate|拖动以调整大小和角度|드래그해서 크기와 각도 조절
背景色|Background|背景色|배경색
候補。押すと採用|Candidates. Click to use|候选。点击采用|후보. 누르면 적용
停止|Pause|暂停|정지
再生|Play|播放|재생
コマ位置|Frame position|帧位置|프레임 위치
重ねたセル。帯を左右に動かすとタイミングが変わります|Stacked cels. Drag a bar sideways to change its timing|叠加的层。左右拖动条带可改变时机|겹친 셀. 막대를 좌우로 움직이면 타이밍이 바뀝니다
設定|Settings|设置|설정
ガチャを回す|Roll|抽一次|뽑기
近い案を出す|Similar ideas|相近方案|비슷한 안
種類を混ぜる|Mix types|混合种类|종류 섞기
演出を組む|Build a sequence|编排演出|연출 짜기
戻す|Undo|撤销|되돌리기
初期値|Reset|恢复默认|초기값
残す|Keep|收藏|보관
ガチャの幅|Roll range|抽取幅度|뽑기 폭
おとなしめ|Subtle|保守|얌전하게
ふつう|Normal|普通|보통
大胆|Wild|大胆|과감하게
「残す」を押すと、ここに並びます。|Effects you keep appear here.|点击“收藏”后会显示在这里。|'보관'을 누르면 여기에 모입니다.
重ね|Stacking|叠加|겹치기
FXを重ねる|Stack effects|叠加特效|이펙트 겹치기
重ねる種類|What to stack|叠加种类|겹칠 종류
同じ種類だけ|Same type only|仅同种|같은 종류만
別の種類も|Other types too|也可不同种|다른 종류도
セルを足す|Add a cel|添加层|셀 추가
複製|Duplicate|复制|복제
手前へ|Forward|上移|앞으로
奥へ|Back|下移|뒤로
消す|Delete|删除|삭제
出し始め(コマ)|Start frame|起始帧|시작 프레임
くり返し|Repeats|重复次数|반복
横の位置|X position|水平位置|가로 위치
縦の位置|Y position|垂直位置|세로 위치
大きさ|Scale|大小|크기
動き|Motion|运动|움직임
動きの型|Motion type|运动类型|움직임 유형
出方|Entrance|出现方式|등장
軌道|Path|轨迹|궤도
結末|Ending|结尾|마무리
入り方|Cover by|进入方式|들어오는 방식
抜け方|Reveal by|退出方式|빠지는 방식
覆う長さ|Hold length|覆盖时长|덮는 길이
仮の場面A→Bを敷いて確認する|Preview over sample scenes A→B|垫上示例场景 A→B 预览|임시 장면 A→B를 깔고 확인
時間の流れ|Time curve|时间曲线|시간 흐름
連発|Burst|连发|연발
1つ|1|1 个|1개
2つ|2|2 个|2개
3つ|3|3 个|3개
4つ|4|4 个|4개
形と勢い|Shape and force|形状与力度|형태와 기세
コマと塗り|Frames and shading|帧与上色|프레임과 채색
コマ打ち|Exposure|拍数|코마 간격
ツメ(1→2→3コマ)|Easing (1s→2s→3s)|渐变（一拍一→二→三）|츠메(1→2→3코마)
1コマ|On 1s|一拍一|1코마
2コマ|On 2s|一拍二|2코마
3コマ|On 3s|一拍三|3코마
尺(24fps)|Length (24fps)|时长(24fps)|길이(24fps)
塗りの段数|Shade steps|色阶数|채색 단계
4段|4 steps|4 阶|4단계
3段|3 steps|3 阶|3단계
2段|2 steps|2 阶|2단계
乱数の種|Seed|随机种子|난수 시드
停止中、前後の絵を透かす(前は赤、次は緑)|Onion skin while paused (previous red, next green)|暂停时显示洋葱皮（前一张红，后一张绿）|정지 중 어니언 스킨(이전은 빨강, 다음은 초록)
インパクトフレームと画ブレを入れる|Add impact frames and shake|加入冲击帧和画面抖动|임팩트 프레임과 화면 흔들림 넣기
配色|Palette|配色|배색
描画色|Ink color|绘制色|그리기 색
入れ替え|Swap|互换|바꾸기
塗る量|Fill amount|填充量|채우는 양
少ない(線画寄り)|Light (line art)|少（偏线稿）|적게(선화 느낌)
多い(べた寄り)|Heavy (solid)|多（偏平涂）|많이(먹칠 느낌)
背景色も塗って書き出す(オフで透過)|Export with background color (off = transparent)|导出时填充背景色（关闭则透明）|배경색도 칠해서 내보내기(끄면 투명)
書き出し|Export|导出|내보내기
画面サイズ|Frame size|画面尺寸|화면 크기
セルごとに分けて書き出す(AEで別レイヤーになる)|Export each cel separately (separate layers in AE)|按层分别导出（在 AE 中成为独立图层）|셀별로 나눠 내보내기(AE에서 별도 레이어가 됨)
透過PNG連番|PNG sequence|透明 PNG 序列|투명 PNG 시퀀스
スプライトシート|Sprite sheet|精灵图表|스프라이트 시트
連番のZIPには、After Effectsに読み込んでコンポを作るスクリプトも入ります。|The sequence ZIP includes a script that imports it into After Effects and builds a comp.|序列 ZIP 中附带脚本，可导入 After Effects 并自动创建合成。|시퀀스 ZIP에는 After Effects로 불러와 컴포지션을 만드는 스크립트도 들어 있습니다.
レシピ|Recipe|配方|레시피
レシピ文字列|Recipe text|配方文本|레시피 문자열
コピー|Copy|复制|복사
コピーしました|Copied|已复制|복사했습니다
選択しました|Selected|已选中|선택했습니다
この文字列を読み込む|Load this text|载入此文本|이 문자열 불러오기
読み込めない文字列です|Can't read this text|无法读取此文本|읽을 수 없는 문자열입니다
書き出した画像は、商用も含めて自由に使えます。クレジットも不要です。|Exported images are free to use, including commercially. No credit needed.|导出的图像可自由使用，包括商用，无需署名。|내보낸 이미지는 상업적 용도를 포함해 자유롭게 쓸 수 있습니다. 출처 표기도 필요 없습니다.
表示言語|Language|显示语言|표시 언어
このブラウザではWebGL2が使えないため、FXを描けません。|This browser doesn't support WebGL2, so effects can't be drawn.|此浏览器不支持 WebGL2，无法绘制特效。|이 브라우저에서는 WebGL2를 쓸 수 없어 이펙트를 그릴 수 없습니다.
全体の大きさ|Overall size|整体大小|전체 크기
粒の大きさ|Grain size|颗粒大小|입자 크기
勢い|Force|力度|기세
密度|Density|密度|밀도
緩急|Snap|缓急|완급
ちぎれ|Break-up|碎裂|찢어짐
形の荒れ|Roughness|粗糙度|거칠기
線の太さ|Line width|线条粗细|선 굵기
発光|Glow|发光|발광
角度|Angle|角度|각도
縦長↔横長|Tall↔wide|纵长↔横长|세로↔가로
ねじれ|Twist|扭曲|비틀림
回転|Spin|旋转|회전
沈む↔昇る|Sink↔rise|下沉↔上升|가라앉음↔떠오름
夜|Night|夜|밤
黒|Black|黑|검정
白|White|白|하양
空|Sky|天空|하늘
グリーンバック|Green screen|绿幕|그린 스크린
芯|Core|芯|심
明|Light|亮|밝음
中|Mid|中|중간
暗|Dark|暗|어둠
線|Line|线|선
煙明|Sm. light|烟亮|연기 밝음
煙中|Sm. mid|烟中|연기 중간
煙暗|Sm. dark|烟暗|연기 어둠
{0}の色|{0} color|{0}的颜色|{0} 색
背景 {0}|Background: {0}|背景：{0}|배경: {0}
候補{0}を採用|Use candidate {0}|采用候选 {0}|후보 {0} 적용
場面転換|Transitions|转场|장면 전환
2色|Two-tone|双色|2색
2色を自分で決める|Custom two-tone|自定义双色|2색 직접 정하기
多色|Multicolor|多色|다색
多色を自分で決める|Custom multicolor|自定义多色|다색 직접 정하기
組み合わせる({0}通り)|Combine ({0} motions)|组合（{0} 种）|조합하기({0}가지)
定番|Classics|经典|기본형
セルを足すと、別の種類のFXを上に重ねます。|Adding a cel stacks a different effect on top.|添加层后，会在上方叠加另一种特效。|셀을 추가하면 다른 종류의 이펙트를 위에 겹칩니다.
場面転換どうしは重ねられません。|Transitions can't be stacked on each other.|转场之间不能相互叠加。|장면 전환끼리는 겹칠 수 없습니다.
セルを足すと、動きの違う「{0}」を上に重ねます。|Adding a cel stacks another {0} with a different motion.|添加层后，会在上方叠加运动不同的“{0}”。|셀을 추가하면 움직임이 다른 '{0}'을(를) 위에 겹칩니다.
いま編集中: {0}セル({1})。種類・ガチャ・設定は、このセルに効きます。|Editing cel {0} ({1}). Type, rolls and settings affect this cel.|正在编辑：{0} 层({1})。种类、抽取和设置只作用于此层。|편집 중: {0}셀({1}). 종류, 뽑기, 설정은 이 셀에 적용됩니다.
いま編集中: {0}セル({1})。ガチャと設定はこのセルに、種類の変更は全部のセルに効きます。|Editing cel {0} ({1}). Rolls and settings affect this cel; changing the type affects all cels.|正在编辑：{0} 层({1})。抽取和设置只作用于此层，更改种类会作用于所有层。|편집 중: {0}셀({1}). 뽑기와 설정은 이 셀에, 종류 변경은 모든 셀에 적용됩니다.
{0}〜{1}コマ目は画面が全部隠れます。{2}コマ目で場面を切り替えてください(コマ番号は1から)。|Frames {0}–{1} cover the whole screen. Cut to the next scene at frame {2} (counting from 1).|第 {0}–{1} 帧会完全遮住画面。请在第 {2} 帧切换场景（帧号从 1 开始）。|{0}~{1}프레임에서 화면이 모두 가려집니다. {2}프레임에서 장면을 바꾸세요(프레임 번호는 1부터).
残した{0}{1}を開く|Open kept {0} {1}|打开收藏的{0} {1}|보관한 {0} {1} 열기
保存できませんでした。もう一度試してください。|Couldn't save. Please try again.|保存失败，请重试。|저장하지 못했습니다. 다시 시도해 주세요.
{0} MB。保存しています…|{0} MB. Saving…|{0} MB。正在保存…|{0} MB. 저장하는 중…
{0} を保存しました。|Saved {0}.|已保存 {0}。|{0}을(를) 저장했습니다.
{0} / {1} コマを書き出し中|Exporting frame {0} / {1}|正在导出第 {0} / {1} 帧|{0} / {1} 프레임 내보내는 중
{0}セル |Cel {0}: |{0} 层：|{0}셀: 
After Effects: ファイル > スクリプト > スクリプトファイルを実行 で開く|After Effects: open with File > Scripts > Run Script File|After Effects：通过 文件 > 脚本 > 运行脚本文件 打开|After Effects: 파일 > 스크립트 > 스크립트 파일 실행으로 열기
下のセルから順に重ねる|stack from the bottom cel up|从最下层开始依次叠加|아래 셀부터 차례로 겹치기
ここで下の場面を切り替える|cut the scene underneath here|在此处切换下方场景|여기서 아래 장면을 전환
標準|Standard|标准|표준
タメて一気に|Wind up, then burst|蓄力后爆发|모았다가 한 번에
一気に出て余韻|Burst, then linger|爆发后留余韵|한 번에 나오고 여운
逆再生(吸い込み)|Reverse (suck in)|倒放（吸入）|역재생(빨려 듦)
行って戻る|There and back|去而复返|갔다가 돌아옴
カクつく|Stutter|卡顿|끊기듯
爆発|Explosion|爆炸|폭발
炎|Fire|火焰|불꽃
水しぶき|Splash|水花|물보라
雷|Lightning|闪电|번개
閃光|Flash|闪光|섬광
斬撃|Slash|斩击|참격
煙|Smoke|烟雾|연기
溜め→解放|Charge→release|蓄力→释放|모으기→방출
火柱|Fire pillar|火柱|불기둥
ビーム|Beam|光束|빔
竜巻|Tornado|龙卷风|회오리
地割れ|Ground crack|地裂|땅 갈라짐
花火|Fireworks|烟花|불꽃놀이
氷結|Ice|冰结|빙결
帯電|Electrify|带电|대전
飛沫|Spatter|飞沫|튀는 액체
ダッシュ煙|Dash dust|冲刺烟尘|대시 연기
集中線|Focus lines|集中线|집중선
キラキラ|Sparkle|闪耀|반짝임
魔法陣|Magic circle|魔法阵|마법진
炎で転換|Fire wipe|火焰转场|불꽃 전환
水で転換|Water wipe|水流转场|물 전환
インクで転換|Ink wipe|墨水转场|잉크 전환
雷で転換|Lightning wipe|闪电转场|번개 전환
斬撃で転換|Slash wipe|斩击转场|참격 전환
煙で転換|Smoke wipe|烟雾转场|연기 전환
ドーム|Dome|圆顶|돔
きのこ雲|Mushroom cloud|蘑菇云|버섯구름
空中で全方位|Midair, all around|空中全方位|공중에서 전방위
一方向に噴射|One-way jet|单向喷射|한 방향 분사
横に走る|Run sideways|横向疾走|옆으로 달리기
たき火|Campfire|篝火|모닥불
強風|Strong wind|强风|강풍
火の玉|Fireball|火球|불덩이
炎の壁|Wall of fire|火墙|불의 벽
渦巻く|Swirl|旋涡|소용돌이
王冠|Crown|皇冠|왕관
水柱|Water column|水柱|물기둥
片側へ波|Wave to one side|单侧波浪|한쪽으로 파도
全方位にはじける|Burst all around|向四周迸溅|사방으로 튀기
落雷|Strike|落雷|낙뢰
放射|Radial|放射|방사
球電|Ball lightning|球状闪电|구상 번개
十字|Cross|十字|십자
扇形|Fan|扇形|부채꼴
輪|Ring|环|고리
交差|Cross cut|交叉|교차
平行三連|Triple parallel|平行三连|평행 3연속
一回転|Full spin|回旋一周|한 바퀴
突き|Thrust|突刺|찌르기
乱舞|Flurry|乱舞|난무
両側へ|To both sides|向两侧|양옆으로
立ち昇る|Rising|升腾|피어오름
はじける|Pop|迸开|터지기
煙の輪|Smoke ring|烟圈|연기 고리
収束|Converge|汇聚|수렴
らせん|Spiral|螺旋|나선
光の柱へ|Into a light pillar|化为光柱|빛기둥으로
直立|Upright|直立|수직
三本続けて|Three in a row|三连发|세 줄기 연속
扇に広がる|Fan out|扇形展开|부채꼴로 퍼짐
直射|Straight|直射|직사
らせん巻き|Spiral wrap|螺旋缠绕|나선 감기
拡散|Scatter|扩散|확산
薙ぎ払い|Sweep|横扫|휩쓸기
平たい渦|Flat vortex|扁平旋涡|납작한 소용돌이
二本|Twin|双柱|두 줄기
球の渦|Sphere vortex|球形旋涡|구형 소용돌이
円に広がる|Spread in a circle|圆形扩散|원형으로 퍼짐
一直線に走る|Run in a line|直线疾走|일직선으로 달림
岩が突き出す|Rocks thrust up|岩石突起|바위 솟음
ドーム波|Dome wave|圆顶波|돔 파동
菊|Chrysanthemum|菊花|국화
柳|Willow|垂柳|버들
二段咲き|Double bloom|二段绽放|2단 개화
ハート|Heart|爱心|하트
地面から|From the ground|从地面|땅에서
放射状|Radiating|放射状|방사형
一列に走る|Run in a row|排成一列疾走|한 줄로 달림
花が咲く|Blossom|绽放成花|꽃 피우기
球|Sphere|球|구
体にまとう|Around a body|缠绕身体|몸에 두르기
左右をつなぐ|Bridge left and right|连接左右|좌우 잇기
一方向へ|One way|朝一个方向|한 방향으로
べちゃっと付く|Splat|啪地粘上|철퍽 붙기
弧を描く|Arc|划弧|호 그리기
噴き出す|Gush|喷涌|뿜어 나옴
走り抜ける|Run through|飞奔而过|달려 지나감
跳び上がる|Jump up|跃起|뛰어오름
急ブレーキ|Hard stop|急刹|급정지
ぐるっと回る|Circle around|绕一圈|빙 돌기
流線|Speed lines|流线|유선
外へ突き抜ける|Burst outward|向外冲出|밖으로 뚫고 나감
まばらな流線|Sparse speed lines|稀疏流线|성긴 유선
ギザギザ枠|Jagged frame|锯齿框|톱니 테두리
またたく|Twinkle|闪烁|깜빡임
舞い上がる|Float up|飞舞上升|날아오름
渦を巻く|Swirl|卷成旋涡|소용돌이치기
降りそそぐ|Shower down|洒落|쏟아져 내림
正面|Front|正面|정면
足元に出る|At the feet|出现在脚下|발밑에 등장
三枚重ね|Three layers|三层叠加|세 장 겹침
立体に回る|Rotate in 3D|立体旋转|입체 회전
一点から全方位へ|One point, all around|从一点向四周|한 점에서 사방으로
空から落ちて着弾|Fall and hit|从天而降着弹|하늘에서 떨어져 착탄
左右からぶつかる|Collide from both sides|左右相撞|좌우에서 충돌
跳ねながら進む|Bounce along|弹跳前进|튀며 나아감
弧を描いて飛び込む|Dive in an arc|划弧冲入|호를 그리며 뛰어듦
三段に積み上がる|Stack in three|三级堆叠|3단으로 쌓임
地面を順に走る|Run along the ground|沿地面依次推进|땅을 차례로 달림
地面から噴き続ける|Keep erupting|从地面持续喷发|땅에서 계속 분출
輪の上を一周する|Lap around a ring|沿圆环一周|고리 위를 한 바퀴
らせんの腕を伸ばす|Spiral arms|伸展螺旋臂|나선 팔을 뻗음
横一面に立ち上がる|Rise all along|整排升起|옆으로 일제히 솟음
周りから中心へ集まる|Gather to the center|从四周向中心聚集|주위에서 중심으로 모임
稲妻形に折れて進む|Zigzag forward|呈闪电形曲折前进|번개 모양으로 꺾여 나아감
二手に回り込んで出会う|Split and meet|分两路绕行会合|둘로 돌아가 만남
蛇行して駆け抜ける|Snake through|蛇行穿过|구불구불 내달림
斜めに裂ける|Tear diagonally|斜向撕裂|비스듬히 찢어짐
飛び散って止まる|Scatter and stop|飞散后停住|흩어졌다 멈춤
昇って傘に開く|Rise and umbrella|升起后伞状展开|솟아올라 우산처럼 펼침
渦を巻いて広がる|Spiral outward|旋转扩散|소용돌이치며 퍼짐
縮んでから弾ける|Shrink, then burst|收缩后迸发|움츠렸다 터짐
叩きつけて地を這う|Slam and crawl|砸地后贴地蔓延|내리꽂혀 땅을 기어감
放物線で落ちる|Fall in a parabola|沿抛物线落下|포물선으로 떨어짐
波打って流れる|Flow in waves|波浪式流动|물결치며 흐름
花びらを描いて一周|Petal loop|画花瓣绕一周|꽃잎을 그리며 한 바퀴
二つの渦に巻き込まれる|Into twin vortices|卷入双旋涡|두 소용돌이에 휘말림
脈を打って段々に進む|Pulse in steps|脉动式逐段推进|맥박치듯 단계적으로 나아감
枝分かれして伸びる|Branch out|分叉延伸|가지 치며 뻗음
二重らせんで昇る|Double helix rise|双螺旋上升|이중 나선으로 상승
ばねのように揺れ戻る|Spring back|如弹簧般回弹|용수철처럼 되돌아옴
楕円の軌道を回る|Elliptical orbit|绕椭圆轨道|타원 궤도를 돎
その場でほどける|Unravel in place|原地消散|그 자리에서 풀림
もう一度弾ける|Burst again|再次迸发|한 번 더 터짐
横風にさらわれる|Swept by wind|被侧风卷走|옆바람에 쓸림
一点に吸い込まれる|Sucked to a point|被吸入一点|한 점으로 빨려 듦
崩れ落ちる|Crumble down|崩落|무너져 내림
細く昇っていく|Thin out and rise|化作细缕上升|가늘게 올라감
左右に割れて去る|Split left and right|左右分开离去|좌우로 갈라져 사라짐
横切る|Across|横穿|가로지르기
下から昇る|Rise from below|从下升起|아래에서 솟음
上から流れ落ちる|Pour from above|从上倾泻|위에서 흘러내림
斜めに走る|Diagonal|斜向掠过|대각선으로 달림
中心から広がる|Open from center|从中心展开|중심에서 퍼짐
周りから閉じる|Close from edges|从四周合拢|주위에서 닫힘
左右から閉じる|Close from sides|从左右合拢|좌우에서 닫힘
まだらに埋まる|Fill in patches|斑驳填满|얼룩덜룩 채워짐
互い違いの帯|Alternating bands|交错条带|엇갈린 띠
短く|Short|短|짧게
長く|Long|长|길게
業火|Hellfire|业火|업화
夕焼け煙|Sunset smoke|晚霞烟|노을 연기
青炎|Blue flame|青焰|푸른 불꽃
水|Water|水|물
毒|Poison|毒|독
桃魔力|Pink magic|粉色魔力|분홍 마력
金雷|Golden bolt|金雷|금빛 번개
土煙|Dust|沙尘|흙먼지
氷|Ice|冰|얼음
血|Blood|血|피
闇|Darkness|暗黑|어둠
若葉|Fresh leaf|嫩叶|새잎
パステル|Pastel|粉彩|파스텔
珊瑚と青緑|Coral and teal|珊瑚与青绿|산호와 청록
墨|Sumi ink|水墨|먹
白黒|White on black|黑底白|검정에 하양
白黒反転|Black on white|白底黑|하양에 검정
GBに白|White on green|绿幕白|그린에 하양
GBに黒|Black on green|绿幕黑|그린에 검정
BBに白|White on blue|蓝幕白|블루에 하양
BBに黒|Black on blue|蓝幕黑|블루에 검정
赤に黒|Black on red|红底黑|빨강에 검정
黒に赤|Red on black|黑底红|검정에 빨강
黄に黒|Black on yellow|黄底黑|노랑에 검정
紺に白|White on navy|藏青底白|남색에 하양`;
  const LANGS = [['ja', '日本語'], ['en', 'English'], ['zh', '简体中文'], ['ko', '한국어']], ids = LANGS.map(l => l[0]), KEY = 'koukanifx.lang';
  const fit = s => { const k = String(s || '').toLowerCase().split('-')[0]; return ids.includes(k) ? k : null; };
  // 優先順: URLの ?lang= → 前に選んだ言語 → ブラウザの言語 → 英語
  let saved = null; try { saved = localStorage.getItem(KEY); } catch { }
  const lang = fit(new URLSearchParams(location.search).get('lang')) || fit(saved) || (navigator.languages || [navigator.language]).map(fit).find(Boolean) || 'en';
  const col = ids.indexOf(lang), map = new Map(DICT.split('\n').filter(Boolean).map(l => { const a = l.split('|'); return [a[0], a[col]]; })), miss = new Set();
  const t = (s, ...v) => { let r = s; if (col) { r = map.get(s); if (r == null) { miss.add(s); r = s; } } return v.length ? r.replace(/\{(\d)\}/g, (_, i) => v[i]) : r; };
  // 作り置きのHTMLにある文字を置き換える
  const apply = root => {
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : lang; if (!col) return; const jp = /[ぁ-んァ-ヶ一-龠]/, w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n;
    while (n = w.nextNode()) { const s = n.data.trim(); if (jp.test(s) && !n.parentElement.closest('script,style,[data-raw]')) n.data = n.data.replace(s, () => t(s)); }
    for (const e of root.querySelectorAll('[aria-label],[title],[data-empty]')) for (const a of ['aria-label', 'title', 'data-empty']) { const s = e.getAttribute(a); if (s && jp.test(s)) e.setAttribute(a, t(s)); }
  };
  const pick = l => { try { localStorage.setItem(KEY, l); } catch { } const u = new URL(location.href); u.searchParams.delete('lang'); if (u.href === location.href) location.reload(); else location.replace(u.href); };
  return { t, lang, LANGS, apply, pick, miss, DICT };
})();
FXI18N.apply(document.body);
