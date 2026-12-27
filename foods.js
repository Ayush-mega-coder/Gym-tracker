// Food list, exercise list and the suggested training split.
// Food values are per serving: [name, serving, kcal, protein g, carbs g, fat g]
const FOODS=[
['Roti / chapati','1 medium',110,3,18,3],['Phulka (no ghee)','1 piece',80,2.5,16,0.5],['Plain paratha','1 piece',260,5,36,10],['Aloo paratha','1 piece',300,6,42,12],
['Rice, cooked','1 cup',195,4,43,0.4],['Brown rice, cooked','1 cup',215,5,45,1.8],['Dal (toor / moong)','1 katori',150,9,20,4],['Dal makhani','1 katori',280,10,26,15],
['Rajma','1 katori',210,10,30,5],['Chole','1 katori',240,10,32,8],['Kadhi','1 katori',160,5,12,10],['Sambar','1 katori',130,6,18,4],
['Paneer','100 g',265,18,3.5,20],['Paneer bhurji','1 katori',300,17,7,22],['Palak paneer','1 katori',270,12,10,20],['Paneer tikka','6 pieces',300,20,8,21],
['Tofu','100 g',145,16,3,8],['Soya chunks (dry weight)','50 g',173,26,16,0.3],['Mixed veg sabzi','1 katori',120,3,12,7],['Aloo sabzi','1 katori',180,3,24,8],
['Bhindi sabzi','1 katori',130,3,10,9],['Salad (cucumber, tomato, onion)','1 plate',40,2,8,0.3],['Sprouts salad','1 bowl',110,8,18,1],['Khichdi','1 bowl',220,8,36,5],
['Curd rice','1 bowl',250,6,40,7],['Veg biryani','1 plate',380,8,55,13],['Chicken biryani','1 plate',480,25,55,17],['Chicken breast, cooked','100 g',165,31,0,3.6],
['Chicken curry','1 katori',250,22,6,15],['Fish curry','1 katori',220,20,5,13],['Egg, boiled','1 egg',78,6.3,0.6,5.3],['Egg white','1 white',17,3.6,0.2,0],
['Omelette (2 eggs)','1 omelette',190,13,1,15],['Whey protein','1 scoop',120,24,3,1.5],['Curd / dahi','1 cup (200 g)',120,7,9,6],['Greek yogurt','100 g',100,10,5,4],
['Toned milk','1 glass (250 ml)',145,8,12,7.5],['Buttermilk / chaas','1 glass',40,2,5,1],['Sweet lassi','1 glass',220,7,32,7],['Poha','1 plate',270,6,46,7],
['Upma','1 plate',250,6,38,8],['Idli','1 piece',58,2,12,0.4],['Plain dosa','1 dosa',150,3.5,24,4.5],['Masala dosa','1 dosa',360,7,50,15],
['Coconut chutney','2 tbsp',70,1,3,6],['Besan chilla','1 chilla',150,8,18,5],['Moong dal chilla','1 chilla',130,8,17,3],['Oats (dry)','40 g',150,5,27,2.5],
['Oats with milk','1 bowl',300,13,40,9],['Dalia','1 bowl',180,6,33,2],['White bread','1 slice',70,2.5,13,1],['Brown bread','1 slice',65,3,12,1],
['Peanut butter','1 tbsp',95,4,3,8],['Peanuts, roasted','30 g',170,7.5,5,14],['Almonds','10 pieces',70,2.5,2.5,6],['Roasted chana','30 g',110,6,17,1.8],
['Makhana, roasted','30 g',110,3,20,1],['Banana','1 medium',105,1.3,27,0.4],['Apple','1 medium',95,0.5,25,0.3],['Papaya','1 bowl',60,0.7,15,0.2],
['Orange','1 medium',60,1.2,15,0.2],['Guava','1 medium',68,2.6,14,1],['Chai (milk + sugar)','1 cup',90,2.5,13,3],['Black coffee','1 cup',5,0.3,0,0],
['Green tea','1 cup',2,0,0,0],['Coffee (milk + sugar)','1 cup',80,2.5,11,3],['Sugar','1 tsp',16,0,4,0],['Ghee','1 tsp',45,0,0,5],
['Cooking oil','1 tsp',40,0,0,4.5],['Coconut water','1 glass',45,0.5,9,0.5],['Samosa','1 piece',260,4,28,15],['Pakora','4 pieces',220,5,18,14],
['Maggi noodles','1 pack',310,7,44,12],['Pizza','1 slice',285,12,36,10],['Veg burger','1 burger',350,9,45,14],['Gulab jamun','1 piece',150,2,22,6],
['Jalebi','2 pieces',150,1,22,7],['Cold drink','300 ml',130,0,33,0],['Beer','330 ml',150,1.5,13,0]
].map(([n,u,kc,p,c,f])=>({n,u,kc,p,c,f}));

// grams (or ml) in one serving, for "100g paneer" style entries
const GR={'Roti / chapati':40,'Phulka (no ghee)':30,'Plain paratha':80,'Aloo paratha':130,'Rice, cooked':150,'Brown rice, cooked':150,'Dal (toor / moong)':150,'Dal makhani':150,'Rajma':150,'Chole':150,'Kadhi':150,'Sambar':150,'Paneer':100,'Paneer bhurji':150,'Palak paneer':150,'Paneer tikka':150,'Tofu':100,'Soya chunks (dry weight)':50,'Mixed veg sabzi':150,'Aloo sabzi':150,'Bhindi sabzi':120,'Salad (cucumber, tomato, onion)':150,'Sprouts salad':100,'Khichdi':250,'Curd rice':250,'Veg biryani':300,'Chicken biryani':350,'Chicken breast, cooked':100,'Chicken curry':150,'Fish curry':150,'Egg, boiled':50,'Egg white':33,'Omelette (2 eggs)':120,'Whey protein':30,'Curd / dahi':200,'Greek yogurt':100,'Toned milk':250,'Buttermilk / chaas':250,'Sweet lassi':250,'Poha':200,'Upma':200,'Idli':40,'Plain dosa':80,'Masala dosa':180,'Coconut chutney':30,'Besan chilla':80,'Moong dal chilla':80,'Oats (dry)':40,'Oats with milk':300,'Dalia':250,'White bread':28,'Brown bread':28,'Peanut butter':16,'Peanuts, roasted':30,'Almonds':12,'Roasted chana':30,'Makhana, roasted':30,'Banana':120,'Apple':180,'Papaya':150,'Orange':130,'Guava':100,'Chai (milk + sugar)':150,'Black coffee':200,'Green tea':200,'Coffee (milk + sugar)':150,'Sugar':4,'Ghee':5,'Cooking oil':5,'Coconut water':250,'Samosa':100,'Pakora':80,'Maggi noodles':70,'Pizza':107,'Veg burger':180,'Gulab jamun':50,'Jalebi':50,'Cold drink':300,'Beer':330};
// everyday words -> food in the list
const ALIAS={};
[['Roti / chapati','roti|chapati|chapatti|chapathi|rotli|fulka'],['Phulka (no ghee)','phulka'],['Plain paratha','paratha|parantha|parotta'],['Aloo paratha','aloo paratha|alu paratha'],
['Rice, cooked','rice|chawal|plain rice|steamed rice'],['Brown rice, cooked','brown rice'],['Dal (toor / moong)','dal|daal|dhal|lentil|toor dal|moong dal|arhar dal|masoor dal|yellow dal'],['Dal makhani','dal makhani'],
['Rajma','rajma|kidney bean'],['Chole','chole|chhole|chana masala|chickpea'],['Kadhi','kadhi'],['Sambar','sambar|sambhar'],['Paneer','paneer|cottage cheese'],['Paneer bhurji','paneer bhurji'],
['Palak paneer','palak paneer'],['Paneer tikka','paneer tikka'],['Tofu','tofu'],['Soya chunks (dry weight)','soya|soy|soya chunk|soy chunk|nutrela'],['Mixed veg sabzi','sabzi|sabji|veg|mixed veg|vegetable|veggie'],
['Aloo sabzi','aloo|alu|potato|aloo sabzi'],['Bhindi sabzi','bhindi|okra'],['Salad (cucumber, tomato, onion)','salad|cucumber'],['Sprouts salad','sprout|sprouts'],['Khichdi','khichdi|khichri'],['Curd rice','curd rice'],
['Veg biryani','biryani|pulao|veg biryani'],['Chicken biryani','chicken biryani'],['Chicken breast, cooked','chicken|chicken breast|grilled chicken|boiled chicken'],['Chicken curry','chicken curry|butter chicken'],['Fish curry','fish|fish curry'],
['Egg, boiled','egg|boiled egg|anda|whole egg'],['Egg white','egg white'],['Omelette (2 eggs)','omelette|omelet'],['Whey protein','whey|protein|protein powder|whey protein|protein scoop'],['Curd / dahi','curd|dahi|yogurt|yoghurt'],
['Greek yogurt','greek yogurt|greek yoghurt|hung curd'],['Toned milk','milk|doodh'],['Buttermilk / chaas','chaas|chhach|buttermilk'],['Sweet lassi','lassi'],['Poha','poha'],['Upma','upma'],['Idli','idli|idly'],
['Plain dosa','dosa'],['Masala dosa','masala dosa'],['Coconut chutney','chutney'],['Besan chilla','chilla|cheela|besan chilla'],['Moong dal chilla','moong chilla|moong dal chilla'],['Oats (dry)','oats'],
['Oats with milk','oats with milk|porridge'],['Dalia','dalia|daliya'],['White bread','bread'],['Brown bread','brown bread'],['Peanut butter','peanut butter'],['Peanuts, roasted','peanut|moongfali'],
['Almonds','almond|badam'],['Roasted chana','chana|roasted chana|bhuna chana'],['Makhana, roasted','makhana|fox nut'],['Banana','banana|kela'],['Apple','apple'],['Papaya','papaya'],['Orange','orange'],['Guava','guava|amrood'],
['Chai (milk + sugar)','chai|tea'],['Black coffee','black coffee'],['Green tea','green tea'],['Coffee (milk + sugar)','coffee'],['Sugar','sugar'],['Ghee','ghee|butter'],['Cooking oil','oil'],['Coconut water','coconut water|nariyal pani'],
['Samosa','samosa'],['Pakora','pakora|pakoda|bhajiya'],['Maggi noodles','maggi|noodle'],['Pizza','pizza'],['Veg burger','burger'],['Gulab jamun','gulab jamun'],['Jalebi','jalebi'],['Cold drink','cold drink|coke|pepsi|soft drink|soda'],['Beer','beer']
].forEach(([n,w])=>{for(const a of w.split('|'))ALIAS[a]=n});

const C='c';
const SPLIT=[
 {t:'Rest & recovery',ex:[['Brisk walk','45–60 min',C],['Stretching / mobility','15 min',C]]},
 {t:'Push: chest, shoulders, triceps',ex:[['Barbell bench press','4 × 6–8'],['Incline dumbbell press','3 × 8–10'],['Seated dumbbell shoulder press','3 × 8–10'],['Cable lateral raise','3 × 12–15'],['Cable chest fly','3 × 12'],['Triceps rope pushdown','3 × 10–12'],['Incline treadmill walk','20 min',C]]},
 {t:'Pull: back, biceps',ex:[['Lat pulldown','4 × 8–10'],['Barbell row','3 × 8'],['Seated cable row','3 × 10–12'],['Face pull','3 × 15'],['Dumbbell curl','3 × 10–12'],['Hammer curl','3 × 12'],['Cycling / cross-trainer','20 min',C]]},
 {t:'Legs & core',ex:[['Barbell back squat','4 × 6–8'],['Romanian deadlift','3 × 8–10'],['Leg press','3 × 10–12'],['Walking lunges','3 × 12 each leg'],['Standing calf raise','4 × 15'],['Plank','3 × 45 s',C],['Incline treadmill walk','15 min',C]]},
 {t:'Push: shoulders focus',ex:[['Incline barbell press','4 × 6–8'],['Flat dumbbell press','3 × 8–10'],['Standing overhead press','3 × 6–8'],['Dumbbell lateral raise','4 × 12–15'],['Dips (assisted if needed)','3 × 8–10'],['Overhead triceps extension','3 × 12'],['Incline treadmill walk','20 min',C]]},
 {t:'Pull: back thickness',ex:[['Deadlift','3 × 5'],['Pull-ups (assisted if needed)','3 × max'],['One-arm dumbbell row','3 × 10'],['Rear delt fly','3 × 15'],['EZ-bar curl','3 × 10'],['Incline dumbbell curl','3 × 12'],['Cycling / cross-trainer','20 min',C]]},
 {t:'Legs & core',ex:[['Goblet or front squat','4 × 8'],['Hip thrust','3 × 10'],['Lying leg curl','3 × 12'],['Leg extension','3 × 12–15'],['Seated calf raise','4 × 15'],['Hanging knee raise','3 × 12',C],['Bike intervals (30 s hard / 60 s easy)','10 min',C]]}
];

// exercises: name, words that point to it, s = sets/reps or c = timed, muscles, MET
const EXDB=[
['Bench press','bench press|bench|barbell bench|flat bench','s','Chest',6],['Incline press','incline press|incline bench|incline dumbbell press|incline barbell press|incline db press','s','Upper chest',6],
['Dumbbell press','dumbbell press|dumbell press|db press|dumbbell bench|dumbell bench|chest press','s','Chest',5.5],['Chest fly','fly|flye|flies|pec deck|chest fly|cable fly|butterfly|crossover','s','Chest',4],
['Push-ups','push up|pushup|push-up','s','Chest',4],['Dips','dip','s','Triceps & chest',5],['Shoulder press','shoulder press|overhead press|ohp|military press|arnold press','s','Shoulders',5.5],
['Lateral raise','lateral|side raise','s','Shoulders',3.5],['Front raise','front raise','s','Shoulders',3.5],['Rear delt','rear delt|reverse fly|face pull','s','Rear shoulders',3.5],['Shrugs','shrug','s','Traps',4],
['Triceps','tricep|pushdown|push down|skull crusher|overhead extension|kickback|close grip','s','Triceps',3.5],['Biceps curl','curl|bicep|hammer|preacher','s','Biceps',3.5],
['Lat pulldown','pulldown|pull down|lat pull|lat','s','Back',5],['Pull-ups','pull up|pullup|chin up|chinup|pull-up','s','Back',6],['Row','row|t bar|tbar','s','Back',5.5],
['Deadlift','deadlift|dead lift|rdl|romanian','s','Back & hamstrings',6.5],['Squat','squat|goblet|hack squat','s','Legs',6.5],['Leg press','leg press','s','Legs',6],
['Lunges','lunge|split squat|bulgarian|step up','s','Legs',6],['Leg extension','leg extension|leg ext','s','Quads',4],['Leg curl','leg curl|hamstring curl','s','Hamstrings',4],
['Calf raise','calf|calves','s','Calves',3.5],['Hip thrust','hip thrust|glute bridge|glute','s','Glutes',5],['Abs','crunch|abs|sit up|situp|leg raise|knee raise|russian twist|core','s','Core',3.8],
['Plank','plank','c','Core',3.8],['Walking','walk|treadmill','c','Cardio',4.3],['Incline walk','incline walk|incline treadmill|incline','c','Cardio',6],['Running','run|jog|sprint','c','Cardio',9],
['Cycling','cycle|cycling|bike|spin','c','Cardio',7],['Cross-trainer','cross trainer|crosstrainer|elliptical','c','Cardio',5],['Rowing machine','rowing machine|rower|rowing|erg','c','Cardio',7],
['Skipping','skip|jump rope','c','Cardio',11],['Stair climber','stair|stairmaster','c','Cardio',9],['Swimming','swim','c','Cardio',7],['HIIT','hiit|burpee|circuit|crossfit','c','Cardio',8],
['Yoga / stretching','yoga|stretch|mobility','c','Flexibility',2.5],['Sports','football|cricket|badminton|basketball|tennis|volleyball','c','Sports',7]
].map(([n,a,t,g,met])=>({n,a:a.split('|'),t,g,met}));

