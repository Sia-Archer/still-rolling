// Still Rolling · 胶卷馆 — © 2026 Sia-Archer | https://github.com/Sia-Archer | 仅限个人非商业使用，保留署名、来源和 LICENSE。
// 仅作演示。所有画面、台词、时间、署名均为虚构；没有远程资源或存储。
const cinema = {
  cinema: 'Still Rolling',
  name: 'Arthur & Eve',
  background:'assets/snow.png', backgroundOffset:82,
  rolls: [
    {title:'海边来信', purpose:'留给第一次一起看海的那天。', label:['Sea','Letter'], color:'#b9d0de',
      date:'2026.06.14', range:'16:55  —  19:02', fields:[['共映时长','2 小时 07 分'],['Arthur 41 / Eve 45','86 句']], marks:Array.from({length:86},(_,i)=>[(i*47%89)/89, i%7>2]), stats:[['Watched together','2h 07m'],['We talked','86 times'],['Kept','4 frames']],
      frames:[
        {src:'assets/sea.jpg', time:'16:55', caption:'下车的时候，风比海先到了。', author:'Arthur'},
        {src:'assets/tower.jpg', time:'17:10', caption:'那座小小的灯塔，我拍到了。', author:'Eve'},
        {src:'assets/dusk.jpg', time:'18:47', caption:'再等一会儿，等太阳落进水里。', author:'Arthur'},
        {src:'assets/night.jpg', time:'19:02', caption:'回程的车票，夹在你那本书里了。', author:'Eve'}
      ]},
    {title:'末班电车',purpose:'夜归路上，车窗里的一点光。',label:['Last','Train'],color:'#d45946',date:'2026.08.02',
      frames:[{src:'assets/night.jpg',caption:'今天，坐到了终点。'}]},
    {title:'橘子汽水',purpose:'夏天的颜色练习。',label:['Orange','Soda'],color:'#edbd59',date:'2026.08.18',
      frames:[{src:'assets/dusk.jpg'},{src:'assets/tower.jpg'}]},
    {title:'晴日航线',purpose:'收集蓝色。',label:['After','Rain'],color:'#eee1c6',date:'2026.09.07',
      frames:[{src:'assets/sea.jpg'},{src:'assets/tower.jpg'}]},
    {title:'日落之前',purpose:'那些没来得及寄出的明信片。',label:['Before','Sunset'],color:'#d49e94',date:'2026.10.01',
      frames:[{src:'assets/dusk.jpg'},{src:'assets/night.jpg'}]},
    {title:'潮汐手记',purpose:'去海岬散步的日子。',label:['Low','Tide'],color:'#bac2b6',date:'2026.10.16',
      frames:[{src:'assets/tower.jpg'},{src:'assets/sea.jpg'}]}
  ]
}
const cabinet = document.querySelector('film-cabinet')
cabinet.data = 使用自己的胶卷 ? fromCinema(我的影院) : cinema
// 接入自己的持久化时，可监听 cabinet 的 film-change 事件。
