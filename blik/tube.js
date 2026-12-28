// Paths in a 60 × 100 centreline grid. A glyph is one or more open tube runs.
const abc={
 А:'M0 100 30 0 60 100 M12 63H48',
 Б:'M56 0H0V100H35A25 25 0 0 0 35 50H0',
 В:'M0 100V0H30A25 25 0 0 1 30 50H0 M30 50H35A25 25 0 0 1 35 100H0',
 Г:'M0 100V0H60',
 Д:'M0 110V95H60V110 M5 95Q17 71 17 0H51V95',
 Е:'M60 0H0V100H60 M0 50H47',
 Ж:'M0 0L30 50 60 0 M0 100L30 50 60 100 M30 0V100',
 З:'M2 15C21 -12 55 -2 55 23Q55 47 25 47C78 47 66 121 0 93',
 И:'M0 0V100L60 0V100',
 К:'M0 0V100 M60 0L0 52 60 100',
 Л:'M0 100Q14 95 14 0H60V100',
 М:'M0 100V0L30 58 60 0V100',
 Н:'M0 0V100 M60 0V100 M0 50H60',
 О:'M0 30A30 30 0 0 1 60 30V70A30 30 0 0 1 0 70Z',
 П:'M0 100V0H60V100',
 Р:'M0 100V0H32A28 28 0 0 1 32 56H0',
 С:'M60 25C56 -9 0 -10 0 30V70C0 110 56 109 60 75',
 Т:'M0 0H60 M30 0V100',
 У:'M0 0L30 55 M60 0L10 100',
 Ф:'M30 0V100 M0 49A30 34 0 1 1 60 49A30 34 0 1 1 0 49',
 Х:'M0 0L60 100 M60 0L0 100',
 Ц:'M0 0V96H60V110 M51 0V96',
 Ч:'M0 0V30Q0 55 25 55H60 M60 0V100',
 Ш:'M0 0V100H60V0 M30 0V100',
 Щ:'M0 0V94H60V110 M51 0V94 M26 0V94',
 Ъ:'M0 0H16V100H35A25 25 0 0 0 35 50H16',
 Ы:'M0 0V100H22C50 100 50 50 22 50H0 M60 0V100',
 Ь:'M0 0V100H35A25 25 0 0 0 35 50H0',
 Э:'M0 23C8 -10 60 -6 60 32V68C60 105 8 111 0 78 M60 50H20',
 Ю:'M0 0V100 M0 50H19 M19 25A20 25 0 0 1 60 25V75A20 25 0 0 1 19 75Z',
 Я:'M60 100V0H28A28 28 0 0 0 28 56H60 M32 56L0 100',
 D:'M0 0V100H20Q60 100 60 60V40Q60 0 20 0Z',
 F:'M0 100V0H60 M0 50H46',
 G:'M60 22C53 -10 0 -8 0 30V70C0 109 60 110 60 70V52H35',
 I:'M10 0H50 M30 0V100 M10 100H50',
 J:'M15 0H58V70C58 108 0 110 0 70',
 L:'M0 0V100H60',
 N:'M0 100V0L60 100V0',
 Q:'M39 78L65 105',
 R:'M28 56L60 100',
 S:'M57 15C38 -12 0 0 0 23C0 56 60 42 60 75C60 103 19 108 0 86',
 U:'M0 0V70A30 30 0 0 0 60 70V0',
 V:'M0 0L30 100 60 0',
 W:'M0 0L11 100 30 45 49 100 60 0',
 Y:'M0 0L30 50 60 0 M30 50V100',
 Z:'M0 0H60L0 100H60',
 1:'M9 20L30 0V100 M7 100H53',
 2:'M1 22C6 -14 61 -3 59 25Q59 37 45 51L0 100H60',
 4:'M43 100V0L0 70H60',
 5:'M57 0H6L3 46C72 20 82 118 0 96',
 6:'M53 2C13 0 0 28 0 66A30 32 0 1 0 1 65',
 7:'M0 0H60L16 100',
 8:'M5 23A25 23 0 1 0 55 23A25 23 0 1 0 5 23 M0 74A30 26 0 1 0 60 74A30 26 0 1 0 0 74',
 9:'M6 98Q60 95 60 33A30 33 0 1 0 59 34',
 '-':'M4 50H56',' ':''
}
for(const [i,c] of [...'ABCEHKMOPTX03'].entries())abc[c]=abc['АВСЕНКМОРТХОЗ'[i]]
abc.Q=abc.О+' '+abc.Q;abc.R=abc.Р+' '+abc.R
abc.Й=abc.И+' M14 -20Q30 -3 46 -20';abc.Ё=abc.Е+' M13 -16H14 M45 -16H46'
export const palette=['#ff248e','#ff6533','#ffc065','#62ffb7','#35dfff','#9767ff','#eeeeff']
export const tones=['Фуксия','Коралл','Мёд','Мята','Лёд','Ирис','Белый']
export const presets=[
 {name:'ПОЛНОЧЬ',width:150,color:0,wall:0,x:.5,y:.427,mount:true},
 {name:'PULSE',width:140,color:4,wall:1,x:.5,y:.41,mount:false},
 {name:'УТРО',width:100,color:2,wall:2,x:.5,y:.43,mount:true}
]
export function geometry(raw,width){
 const text=raw.trim().toUpperCase().replace(/ +/g,' ')
 if(!/^[А-ЯЁA-Z0-9 -]+$/.test(text)||text.replace(/[- ]/g,'').length<2||text.length>12)throw Error('Введите 2–12 знаков. Подойдут кириллица, латиница, цифры, пробел и дефис.')
 if(!Number.isInteger(width)||width<60||width>240)throw Error('Ширина от 60 до 240 см.')
 const span=(text.length-1)*85+60,high=/[ЁЙ]/.test(text)?20:0,low=/[ДЦЩ]/.test(text)?10:0
 return {text,paths:[...text].map(c=>abc[c]),span,high,low,height:Math.round(width*(100+high+low)/span)}
}
export function price(config,length){
 const g=geometry(config.name,config.width)
 if(!Number.isFinite(length)||length<=0)throw Error('Не удалось измерить контур.')
 const meters=Math.ceil(length*config.width/g.span/10)/10
 const tube=Math.round(meters*1750),plate=Math.ceil(config.width*g.height/10000*4200),power=2400,mount=config.mount?4800:0
 return {...g,meters,tube,plate,power,mount,total:tube+plate+power+mount}
}
