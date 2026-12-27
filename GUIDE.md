# 给胶卷馆装上自己的故事

[← 回到胶卷馆](./README.md)　·　[在线体验](https://sia-archer.github.io/still-rolling/)

## 做第一卷，不用写代码

在线体验只展示六卷示例，小铅笔打开的是「编辑预览」。想用自己的照片，请先[下载完整自用版](https://github.com/Sia-Archer/still-rolling/raw/refs/heads/main/Film-Cabinet.html)，用电脑浏览器打开下载好的 **Film-Cabinet.html**。如果下载的是整个仓库的 ZIP，请先解压。这是独立网页，无需安装或启动服务器。先试试抽屉里的六卷，或点右上角的铅笔，选择 **影院 → 另起空柜**，从空白开始。

| 点开 | 可以填什么 |
| --- | --- |
| **影院** | 填票面署名。可以只写一个人，也可以加上另一位，票面会自动排好「&」。影院名可自定。雪花只是默认背景，点 **更换背景** 就能换成自己的照片。 |
| **胶卷** | 写下卷名，比如「海边来信」。还可以说说这一卷想记住什么，填日期、时间段和票底两栏。 |
| **画面** | 点 **添加照片**，按放映顺序加入画面。时间、署名、留言都可留空。 |
| **片尾** | 最多四行，左边写名称，右边填内容。比如「一起看了 / 2 小时 07 分」「留下了 / 4 格」。只放映两边都填好的行。 |

点 **应用** 回到抽屉。想再做一卷，从抽屉首页点铅笔，进 **胶卷 → ＋ 新建一卷**。从已取出的卷筒进入编辑，改的是手里这一卷。

> **别忘了导出。**「应用」只更新当前页面。刷新、关页或另起空柜前，点 **铅笔 → 影院 → 保存与迁移 → 导出收藏**。下次在同一处选 **导入收藏**，即可恢复整柜。导入会替换当前内容，请先备份。

通过编辑页选择的照片和背景在浏览器内处理，生成最长边不超过 1920 像素的 JPEG 副本，不改原图。导出的 JSON 可能包含照片、背景和留言，请妥善保存，别把私人收藏一起提交到公开仓库。

## 从抽屉到片尾

- **取出** · 拖动抽屉上沿调节高度，轻点短线切换高低。每页六卷，左右滑动翻页。点一卷取出，再上推或轻点展开票根。
- **翻看** · 按住票根轻晃，点一下胶片拉直。横滑逐格看，点中央卷回。没有照片的卷会保留票根，暂时没有放映按钮。
- **放映** · 点票底中央的胶片图标。轻点画面暂停或继续，右下角可以跳过。片尾结束，胶片会自动收回抽屉。

## 接入自己的图片和数据

### 改一份中文配置

打开 [在这里填写.js](./在这里填写.js)，把开头的开关改成 `const 使用自己的胶卷 = true`。按注释填写「我的影院」，图片放在 `assets/`，用相对路径引用，例如 `assets/my-wall.jpg`。默认的 `false` 只展示 [sample.js](./sample.js) 中的样例。

在解压目录运行以下命令，再打开 [本地预览](http://127.0.0.1:8000/)：

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

**改了配置要看 `index.html`。** 离线版 `Film-Cabinet.html` 是打包时的快照，不会读取旁边修改过的脚本。使用自定义图片路径时，请连同图片目录一起备份，JSON 里的相对路径不会自动变成图片文件。

### 嵌入个人网页

将 [film-cabinet.js](./film-cabinet.js)、`assets/` 和 [LICENSE](./LICENSE) 一起保留。下面这个例子直接传入一卷数据，不用加载两份配置脚本：

```html
<film-cabinet style="height:100dvh"></film-cabinet>
<script src="./film-cabinet.js"></script>
<script>
  const cabinet = document.querySelector('film-cabinet')
  cabinet.data = {
    cinema: '月台电影院',
    name: 'Arthur & Eve',
    background: 'assets/snow.png',
    drawer: '票根收藏',
    rolls: [{
      title: '海边来信',
      purpose: '第一次一起看海的那天。',
      date: '2026.06.14',
      range: '16:55 — 19:02',
      label: ['Sea', 'Letter'],
      fields: [['共映时长', '2 小时 07 分']],
      stats: [['留下了', '1 格']],
      frames: [{
        src: 'assets/sea.jpg',
        time: '16:55',
        caption: '下车的时候，风比海先到了。',
        author: 'Arthur'
      }]
    }]
  }
  cabinet.addEventListener('film-change', event => {
    // 点击「应用」后，event.detail 是更新后的整柜数据副本。
    // 在这里接入你自己的保存逻辑。
  })
</script>
```

图片优先用同源地址。内置 JSON 导入接受 `assets/` 目录下的 JPG、PNG、WebP 和内嵌图片。立体胶片使用 WebGL 2，无法启用时回退到平面预览。

[Still Rolling · Sia-Archer](https://github.com/Sia-Archer/still-rolling)　·　[使用与分享许可](./LICENSE)
