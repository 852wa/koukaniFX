# koukaniFX

アニメ作画風の2Dエフェクト(爆発・炎・水・雷・斬撃など)を、ブラウザの計算だけで無限に生成する道具です。動画生成AIや画像素材は使っていません。

**[ブラウザで開く](https://852wa.github.io/koukaniFX/)** ・ **[サンプル動画(70秒)](https://852wa.github.io/koukaniFX/media/demo.mp4)**

![koukaniFXで配色を試している様子](media/preview.gif)

> サンプル動画と一部のFXには、強い光や白黒の点滅が含まれます。

## できること

- **20種・4,480通りの動き**: 爆発、炎、水しぶき、雷、閃光、斬撃、煙、溜め→解放、火柱、ビーム、竜巻、地割れ、花火、氷結、帯電、飛沫、ダッシュ煙、集中線、キラキラ、魔法陣
- **ガチャ**: 8枚の候補から選び、「近い案」で育てる。「種類を混ぜる」で違うFXを並べる
- **配色**: 多色15組と、白黒・反転・グリーンバックなどの2色10組。1色ずつの変更も可能
- **動きの組み立て**: 出方(空から落ちて着弾、跳ねながら進む…)×軌道(渦を巻く、昇って傘に開く…)×結末(吸い込まれる、崩れ落ちる…)を選ぶ。FXごとに出方16×軌道14の224通りがあり、結末7種と定番の型も選べる
- **時間と変形**: コマ打ち(1・2・3コマ、ツメ)、時間の流れ、連発、ねじれ、回転、インパクトフレーム
- **書き出し**: 透過PNG連番(最大1920×1080、24fps)のZIP(After Effectsへの読み込みスクリプト付き)、スプライトシート
- **レシピ**: 設定を文字列でコピーし、同じ絵をいつでも再現

WebGL2が動くブラウザが必要です。処理はすべて手元のブラウザで行い、作った絵や設定をどこかへ送ることはありません(文字表示のためGoogle Fontsを読み込みます)。

## 手元で動かす

ビルドは不要です。フォルダーで `python -m http.server` を実行し、表示されたアドレスを開いてください。

| ファイル | 役割 |
|---|---|
| `fx-core.js` | WebGL2の描画エンジン。塗り分け、輪郭、2色化、発光 |
| `fx-lib.js` | 基本の8種、配色、時間と変形、ガチャ |
| `fx-more.js` | 追加の12種。`FXLib.add()` で新しいFXを足せます |
| `fx-motion.js` | 動きの組み立て。出方16・軌道14・結末7の運動と、FXごとの描き方 |
| `app.js` | 操作画面と書き出し |

## ライセンス

プログラムは [Apache License 2.0](LICENSE) です。

このツールで書き出した画像や動画にはライセンスはかかりません。商用も含めて自由に使えます。クレジットも不要です。

## English

koukaniFX generates cel-style 2D anime effects procedurally in the browser: 20 effects, 4,480 composed motions, two-tone palettes, and transparent PNG sequence export. No generative AI video, no image assets. Code is Apache-2.0; anything you export is yours to use freely.
