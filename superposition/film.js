const $ = id => document.getElementById(id)
const scenes = [
 {name:'Рождественский парадокс', title:$('title').innerHTML, text:$('answer').innerHTML, duration:0},
 {name:'Один момент', title:'Сколько сейчас <em>Стасов?</em>', duration:14,
  text:'Когда ты записал первый кружок, в Коломбо было 25 декабря, 00:18. В Москве ещё 24 декабря, 21:48.',
  end:'У одного мгновения две даты. Ты же от этого не раздвоился? Хотя, погоди. Стасов и правда двое.'},
 {name:'Два календаря', title:'Христос родился <em>дважды?</em>', duration:18,
  text:'С Рождеством дело в календарях. Одни церкви отмечают его 25 декабря по новому стилю. Другие — 25 декабря по старому. Сейчас это 7 января по новому.',
  end:'Христос один и тот же. Сколько богов существует, по календарю не узнаешь.',
  link:['Сверить даты','https://www.calendar.rop.ru/?bui=7']},
 {name:'Чужой суд', title:'А если у них <em>я в аду?</em>',duration:15,
  text:'Один человек уверен, что ты попадёшь в рай. Другой — что в ад. Теперь ты знаешь, во что верят эти двое. Что будет с тобой, по их словам не определишь.',
  end:'Я бы никому из нас не доверил ключи от ада.'},
 {name:'Опыт с двумя щелями',title:'Так кто в <em>суперпозиции?</em>',duration:20,
  text:'У тебя пока две догадки. Квантовая суперпозиция оставляет след. Пусти фотоны по одному через две щели. На экране проступят полосы.',
  end:'Если прибор отмечает, через какую щель прошёл каждый фотон, полосы исчезнут. Даже если никто не смотрит.',
  action:'Отметить пути',link:['Опыт Гарварда','https://sciencedemonstrations.fas.harvard.edu/presentations/single-photon-interference']},
 {name:'Бесплатный урок Стаса',title:'А суперпозиция <em>суперпозиции?</em>',duration:20,
  text:'Даже для двух исходов суперпозиций бесконечно много. Волны можно складывать, а потом складывать их суммы.',
  end:'Сдвинь одну волну на полпериода. Гребень попадёт во впадину, и сумма станет нулём. Так гаснут волны. Со Стасами этот фокус не пройдёт.',
  action:'Сдвинуть волну',link:['Как это работает','https://quantumatlas.umd.edu/entry/superposition/']},
 {name:'Небесная иерархия',title:'Кто у богов <em>за Бога?</em>', duration:17,
  text:'Если Бог — источник всего, то и других богов тоже, если они есть. А если миры совсем не связаны, как из одного проверить, кто главный в другом?',
  end:'Это вопрос веры. Из нашего спора не следует, что ты или Бог в квантовой суперпозиции.'},
 {name:'Сантехническая экспертиза',title:'Унитаз <em>Шрёдингера</em>',duration:11,
  text:'Стас, если ты не посмотрел, куда упало, в неведении пока только ты.',
  end:'Вода уже в курсе.',
  action:'Смыть сомнения'},
 {name:'Божественный котёл',title:'А если я и промпт <em>погасим друг друга?</em>',duration:20,
  text:'Одного промпта хватит, чтобы разобрать спор. Слова не отправят в суперпозицию ни тебя, ни сам промпт.',
  end:'Даже 250 тысяч архивов и хор нейросетей не решат за тебя, во что верить. Но допустим, что Стас прав…',
  action:'Столкнуть меня с промптом'},
 {name:'Во Вселенной остался только',title:'<em>Бронислав</em>',duration:15,
  text:'«Мужики, если остался только я, кто сейчас это читает?»'},
 {name:'После большого взрыва',title:'Ты всё ещё <em>здесь.</em>',duration:0,
  text:'Не знаю, есть ли у Бога собеседник. У тебя есть. Через 18 минут после твоего вопроса второй Стас уже продавал тебе курс по суперпозиции.',
  end:'В 00:18 у тебя был вопрос. В 00:40 у вас был целый мир, в котором живёт Бронислав. Вот это сотворение мира я могу подтвердить.',
  action:'Забрать промпт'}
]
let scene=0, elapsed=0, running=false, changed=false, tried=false, dialogWasPlaying=false
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const last=scenes.length-1
const pad=n=>String(n).padStart(2,'0')
const segments=scenes.map(({name},i)=>{
 const b=document.createElement('button')
 b.title=pad(i+1)+' · '+name
 b.setAttribute('aria-label',b.title)
 b.onclick=()=>show(i)
 $('timeline').append(b)
 return b
})
$('count').textContent=pad(scenes.length)
const cover=$('actions').innerHTML
function paintProgress(){
 const fraction=elapsed/scenes[scene].duration
 segments[scene].style.setProperty('--progress',scene===0||scene===last?1:Math.max(.08,fraction))
}
function play(on){
 sky.pause(!on)
 running=on
 $('auto').querySelector('use').setAttribute('href',on?'#pause':'#play')
 $('auto').setAttribute('aria-label',on?'Пауза':'Запустить показ')
}
function show(index,auto=running){
 scene=index;elapsed=0;changed=tried=false
 const s=scenes[index]
 document.body.dataset.scene=index
 $('chapter').textContent=s.name
 $('title').innerHTML=s.title
 $('answer').innerHTML=index===0?s.text:'<p>'+s.text+'</p>'+(s.end?'<p>'+s.end+'</p>':'')
 const actions=$('actions')
 actions.innerHTML=index===0?cover:''
 if(s.action){
  const button=document.createElement('button')
  button.id='act'
  button.textContent=s.action
  button.className=index>=8?'primary':'secondary'
  if(index<8)button.setAttribute('aria-pressed','false')
  actions.append(button)
 }
 if(s.link){
  const a=document.createElement('a')
  a.textContent=s.link[0];a.href=s.link[1]
  a.target='_blank';a.rel='noopener noreferrer'
  a.onclick=()=>play(false)
  actions.append(a)
 }
 $('story').className=''
 void $('story').offsetWidth
 $('story').className=index===9?(reduced.matches?'reveal':''):'enter'
 $('counter').textContent=pad(index+1)
 $('prev').disabled=index===0
 $('next').setAttribute('aria-label',index===last?'Сначала':'Дальше')
 segments.forEach((segment,n)=>{
  segment.setAttribute('aria-current',n===index)
  segment.classList.toggle('visited',n<index)
  segment.style.removeProperty('--progress')
 })
 play(auto&&index!==last&&index!==0)
 paintProgress()
 window.scrollTo(0,0)
 sky.start(scene, reduced.matches)
}
function toggle(){
 if(scene===0||scene===last)show(1,true)
 else play(!running)
}
function promptOpen(){
 dialogWasPlaying=running
 play(false)
 if(location.hash!=='#prompt')history.replaceState(null,'','#prompt')
 $('copy').querySelector('span').textContent='Скопировать промпт'
 dialog.showModal()
 $('prompt').scrollTop=0
 $('close').focus()
}
const dialog=document.querySelector('dialog')
$('promptLink').onclick=promptOpen
$('close').onclick=()=>dialog.close()
dialog.onclick=e=>{if(e.target===dialog)dialog.close()}
dialog.onclose=()=>{
 history.replaceState(null,'',location.pathname+location.search)
 play(dialogWasPlaying)
}
$('copy').onclick=async()=>{
 const label=$('copy').querySelector('span')
 try{
  await navigator.clipboard.writeText($('prompt').textContent)
  label.textContent='Промпт скопирован'
 }catch{
  const range=document.createRange()
  range.selectNodeContents($('prompt'))
  const selection=window.getSelection()
  selection.removeAllRanges();selection.addRange(range)
  label.textContent='Текст выделен. Скопируй его'
 }
}
function experiment(button){
 changed=!changed
 if(scene===7)$('answer').lastElementChild.textContent=changed?'А кто тут лох? Тот, кто за курс заплатил дважды. По старому и по новому стилю.':scenes[7].end
 sky.switch(changed)
 button.setAttribute('aria-pressed',changed)
 button.textContent=changed?({4:'Убрать метки',5:'Совместить волны',7:'Ещё сомневаюсь'})[scene]:scenes[scene].action
}
$('actions').onclick=e=>{
 const button=e.target.closest('button')
 if(!button)return
 if(scene===0)return show(1,true)
 if(scene===last)return promptOpen()
 if(scene===8)return show(9,true)
 tried=true
 experiment(button)
 elapsed=0
 paintProgress()
}
$('home').onclick=()=>show(0)
$('auto').onclick=toggle
$('prev').onclick=()=>show(Math.max(0,scene-1))
$('next').onclick=()=>show((scene+1)%scenes.length)
if(!document.fullscreenEnabled)$('full').hidden=true
$('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
document.onfullscreenchange=()=>$('full').setAttribute('aria-label',document.fullscreenElement?'Выйти из полноэкранного режима':'На весь экран')
document.addEventListener('keydown',e=>{
 if(dialog.open||e.altKey||e.ctrlKey||e.metaKey)return
 if(e.key==='ArrowRight')$('next').click()
 if(e.key==='ArrowLeft')$('prev').click()
 if(e.key==='Home')show(0)
 if(e.key==='End')show(last)
 if(e.code==='Space'&&!e.target.closest('button,a')){e.preventDefault();toggle()}
})
let touch
document.addEventListener('touchstart',e=>{touch=e.touches.length===1?e.touches[0]:null},{passive:true})
document.addEventListener('touchend',e=>{
 if(!touch||dialog.open)return
 const end=e.changedTouches[0], dx=end.clientX-touch.clientX
 if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(end.clientY-touch.clientY)*1.7)$(dx>0?'prev':'next').click()
 touch=null
})
let previous=0
function update(now){
 const dt=Math.min(.12,(now-previous)/1000)
 if(dt<.016){requestAnimationFrame(update);return}
 previous=now
 if(!dialog.open&&!document.hidden){
  if(running){
   elapsed+=dt
   if(!tried&&[4,5,7].includes(scene)&&elapsed>scenes[scene].duration*.57){tried=true;experiment($('act'))}
   if(elapsed>=scenes[scene].duration)show(scene+1,true)
   else paintProgress()
  }
  sky.draw()
  if(scene===9&&sky.revealed)$('story').classList.add('reveal')
 }
 requestAnimationFrame(update)
}
show(0)
if(location.hash==='#prompt')promptOpen()
window.onhashchange=()=>{if(location.hash==='#prompt'&&!dialog.open)promptOpen()}
requestAnimationFrame(update)
