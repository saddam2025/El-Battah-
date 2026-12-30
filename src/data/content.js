/** Edit these fields and add the matching files under public/. */
export const content = {
  title:'رحلة في ليلة رأس السنة',
  trees:[
    {id:'birch',label:'',title:'',text:'كل سنة وانتي طيبة ي بطبوطتي ودايما سوا ومع بعض ي محلية حياتي انتي ♥️🫶🏻',button:'يلا نكمل 🫶🏻'},
    {id:'pine',label:'',title:'',caption:'بيقولك مرة واحدة كانت كتومة قررت انها هتغير من نفسها بقت كبصلة 👀',button:'كملي كملي😂'},
    {id:'willow',label:'',title:'',caption:'كلام بجد\nانتي اجمل واحلى واشطر بنوتة فالدنيا ي قلبي وعمري ♥️♥️ ويااارب تعدي السنين واحنا دايما سوا لاخر العمر وداعمين بعض لاخر العمر ي اجمل بطبوطة♥️♥️🫶🏻\nوحاجة تاني انتي دمك خفيف يعم والله😂♥️',button:'يلا نكمل 🫶🏻'},
    {id:'ancient',label:'',title:'',text:'كل سنة وانتي معايا ي بطبط♥️🫶🏻',button:'خلصنا الرحلة 🫶🏻'}
  ],
  finalHeading:null,
  paths:{
    characterManifest:'/character/manifest.json',
    characterVideo:'/character/video-v1/cat.mp4',
    characterVideoMobile:'/character/video-v1/cat-mobile.mp4',
    characterStill:'/character/video-v1/idle.webp',
    scooter:'/assets/environment/scooter.webp',
    ambient:'/audio/Battah-audible.mp3',
    stopBench:'/assets/environment/bench.webp',
    voice:'/audio/my_voice-35.mp3',
    letterPhoto:'/assets/photos/letter-flowers.jpg',
    memoryPhoto:'/assets/photos/memory-dog.jpg',
    wishPhoto:'/assets/photos/wish-hearts.jpg',
    finalPhoto:'/assets/photos/final-couple.jpg',
    forest:[1,2,3].map(n=>'/assets/trees/muted-grove-'+n+'.webp'),
    blossoms:[1,2,3,4].map(n=>'/assets/trees/round-blossom-'+n+'/'),
  },
  ui:{
    welcomeTitle:'',
    welcomeText:'بصي ي بطبط انتي راكبة الاسكوتر بتاعك وهتعدي ع اربع شجرات كل شجرة هتقابلك هتدوسي عليها و هتظهرلك منها رسالة تقريها وتكملي 🫶🏻',
    start:'تمام',
    countdownText:'امسكي كويس ي بت',
    invite:'',touchHint:'',mute:'اكتمي صوت الخلفية',unmute:'شغّلي صوت الخلفية',
    travel:'',next:'',at:'',
    cardClose:'يلا نكمل 🫶🏻',cardCloseFinal:'خلصنا الرحلة 🫶🏻',
    replay:'ابدئي من الأول',endingTitle:'',endingText:'',
    letterTitle:'جواب ليكي',memoryTitle:'ذكرى بينا',wishTitle:'كلام بجد',finalTitle:'',
    letterPlaceholder:'',captionPlaceholder:'',wishPlaceholder:'',finalPlaceholder:'',headingPlaceholder:'',
    photoPlaceholder:'',memoryAlt:'صورة الذكرى',finalAlt:'صورتنا',loading:'بنحمّل التسجيل…',
    voiceTitle:'اسمعي رسالتي',voicePlaceholder:'التسجيل الصوتي هيتضاف هنا.',
    play:'شغّلي الرسالة',pause:'وقّفي الرسالة مؤقتًا',seek:'تقديم أو تأخير الرسالة الصوتية',
    waveform:'الموجة الصوتية للرسالة',catAlt:'القطة اللي بتقود الرحلة',
    unavailable:'مش قادرين نحمّل صورة السكوتر دلوقتي. جرّبي تاني.',loadingWorld:'بنجهّز الرحلة',retry:'حاولي تاني',
    treeVisit:'افتحي الرسالة',treeDone:'اتفتحت',progress:''
  }
};
export const arabicNumber=n=>new Intl.NumberFormat('ar-EG').format(n);
