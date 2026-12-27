// Still Rolling · 胶卷馆 — © 2026 Sia-Archer | https://github.com/Sia-Archer | 仅限个人非商业使用，保留署名、来源和 LICENSE。
// Still Rolling · 只改这份文件即可。默认看演示，改成 true 后完全不用示例数据。
const 使用自己的胶卷 = false

const 我的影院 = {
  影院名: '你的电影院',
  第一个名字: '名字一',         // & 自动补在第一行末尾，不用自己打
  第二个名字: '名字二',         // 不需要可填 ''
  背景图: '',                  // 如 'assets/my-wall.jpg'，空白使用中性背板
  收藏抽屉名: '票根收藏',
  胶卷: [
    { // 每多一卷，复制一整个 { ... }，用英文逗号分隔
      卷名: '第一卷',
      这卷记什么: '',          // 如 '第一次一起看海的那天'
      日期: '',                // 如 '2026.06.14'
      时间段: '',              // 如 '16:55 — 19:02'
      卷筒印字: [],            // 如 ['Sea', 'Letter']，空白按卷名自动排版
      票底两栏: [              // 一行一对，先说明、后数值；不需要就留空
        // ['一起看了', '2 小时 07 分'],
        // ['我们聊了', '86 句'],
      ],
      片尾文字: [              // 最多四行，不从聊天或图片推算
        // ['Watched together', '2h 07m'],
        // ['We talked', '86 times'],
        // ['Kept', '4 frames'],
      ],
      收藏画面: [              // 把图片放入 assets，去掉下一行开头的 //，按顺序添加
        // {图片:'assets/sea.jpg', 时间:'04:54', 留言:'那时的风很大。', 署名:'名字一'},
        // {图片:'assets/tower.jpg'},
      ]
    }
  ]
}

// 以下是字段映射，不必改。也可从你自己的后端直接给 cabinet.data 赋值。
function fromCinema(v){
  return {
    cinema:v.影院名, name:[v.第一个名字,v.第二个名字].filter(Boolean).join(' & '),
    background:v.背景图, drawer:v.收藏抽屉名,
    rolls:v.胶卷.map(r=>({
      title:r.卷名,purpose:r.这卷记什么,date:r.日期,range:r.时间段,
      label:r.卷筒印字?.length?r.卷筒印字:undefined,
      fields:r.票底两栏||[],stats:r.片尾文字||[],
      frames:(r.收藏画面||[]).map(f=>({src:f.图片,time:f.时间,caption:f.留言,author:f.署名}))
    }))
  }
}
