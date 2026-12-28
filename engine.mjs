// Generated from engine.js by scripts/sync-engine.mjs. Edit engine.js, not this file.
/* Train & Able Short Session Program Builder: the rules engine.
   One file, shared by the web tool on trainandable.net and the MCP server.
   Rules come from Kyle Krancher's own coaching (brand/training-methodology.md, his YouTube channel and his
   Train & Able program emails). Lines marked FILLED are plain progressive-overload or OPEX-style defaults
   added where he has not stated a rule; see spec.md for the source of every rule.
   No dashes in user-facing text. No user data is stored anywhere by this file. */
var SSB = (function () {
  'use strict';

  var VERSION = '1.7.0';
  var NAME = '30-Minute Coach (30MC) by Train & Able'; // Kyle's pick 12/18 ("Trying to attach my name to it"); subtitle and page address carry the search terms
  var SUBTITLE = 'Free short workout plan generator';
  var AUTHOR = 'Kyle Krancher';
  var BYLINE = 'Built by Kyle Krancher, strength coach and founder of Train & Able';
  var SITE = 'https://www.trainandable.net';
  var PAGE = SITE + '/workout-plan-generator';
  var BOOK = 'https://calendar.app.google/2cLFa5raXzEHimEp8';
  /* Plain credit on every result: who wrote the rules and where the free tool lives. A source line, not an ad (directory rules, 12/18). */
  var CREDIT = { tool: NAME, author: AUTHOR, publisher: 'Train & Able', url: PAGE, site: SITE,
    line: 'Source: ' + NAME + '. ' + BYLINE + '. Free web version: ' + PAGE };
  var SAFETY = 'General coaching education, not medical advice. Stop for sharp or shooting pain, chest pain, dizziness or unusual breathlessness, and see a doctor or physical therapist. Dull, nagging discomfort at 5 out of 10 or worse for 2 weeks or more also means see a doctor or physical therapist.';

  /* Equipment. Floor, your bodyweight, a wall and a counter are always assumed. */
  var EQUIPMENT = {
    db: 'Dumbbells or kettlebells (any weight, even one)',
    light: 'Only light dumbbells or kettlebells (about 25 lb or less)',
    bench: 'A bench, step, box or sturdy chair',
    bar: 'A pull-up bar',
    band: 'A resistance band you can anchor in a door',
    barbell: 'A barbell, plates and a squat rack',
    cable: 'A cable machine or gym machines',
    trx: 'A suspension trainer (TRX or rings)',
    rope: 'A jump rope',
    cardio: 'A bike, rower or treadmill'
  };
  var GYM = ['db', 'bench', 'bar', 'band', 'barbell', 'cable', 'trx', 'rope', 'cardio'];

  /* Training styles people can pick. Kyle: pick what the client likes and can do well;
     "If they like doing the exercise, chances are they're going to do it more often." */
  var STYLES = {
    weights: 'Lifting weights',
    bodyweight: 'Bodyweight moves',
    kettlebell: 'Kettlebells',
    circuits: 'Fast circuits, less resting',
    cardio: 'A little cardio at the end',
    mobility: 'Extra stretching and mobility'
  };

  var PATTERNS = {
    squat: 'Squat', hinge: 'Hinge', hpush: 'Push (chest)', vpush: 'Push (overhead)', hpull: 'Pull (row)', vpull: 'Pull (vertical)',
    lunge: 'Lunge or single leg', core_ae: 'Core: resist arching', core_ar: 'Core: resist twisting', core_flex: 'Core: bend',
    core_ext: 'Core: back side', carry: 'Carry', cond: 'Conditioning'
  };

  /* Exercise library: [id, name, pattern, needs (all required), level 1 to 3, cue, source]
     source: K = Kyle's own pick or wording, F = filled (standard coaching choice). */
  var LIB = [
    // squat
    ['box_squat', 'Box squat to a chair', 'squat', ['bench'], 1, 'Sit back until you touch the chair, then stand. Feet stay fully planted.', 'K'],
    ['air_squat', 'Air squat', 'squat', [], 1, 'Feet fully planted, flat back with its natural small arch, ribs over hips.', 'K'],
    ['goblet_squat', 'Goblet squat', 'squat', ['db'], 1, 'Hold the weight at your chest and sit between your heels.', 'F'],
    ['cw_squat', 'Counterweighted squat', 'squat', ['db'], 1, 'Hold a light weight out in front to help you sit deeper with balance.', 'K'],
    ['pause_squat', 'Pause squat (3 seconds at the bottom)', 'squat', [], 2, 'Brace, sit, hold 3 seconds, stand. Lower slowly.', 'K'],
    ['db_front_squat', 'Dumbbell front squat (2 seconds down, 2 seconds up)', 'squat', ['db'], 2, 'Tempo matters more than the load.', 'K'],
    ['leg_press', 'Leg press', 'squat', ['cable'], 1, 'Lower until your low back wants to round, then press.', 'F'],
    ['back_squat', 'Barbell back squat', 'squat', ['barbell'], 3, 'Earn your right to go heavy: smallest jumps you can.', 'K'],
    ['front_squat', 'Barbell front squat', 'squat', ['barbell'], 3, 'Elbows high, brace, stand tall.', 'K'],
    ['goblet_box_squat', 'Goblet squat to a chair', 'squat', ['db'], 1, 'Hold the weight at your chest, sit back until you touch the chair, then stand. Never lower than the chair, and only as low as feels easy.', 'F'],
    ['sit_to_stand', 'Sit to stand from a chair', 'squat', [], 1, 'Sit down slowly, stand up tall. Use your hands on your thighs if you need them, and less help as it gets easier.', 'F'],
    // hinge
    ['glute_bridge', 'Glute bridge', 'hinge', [], 1, 'Drive through your heels, squeeze at the top for a second.', 'K'],
    ['band_gm', 'Banded good morning', 'hinge', ['band'], 1, 'Push your hips back with a flat back, stand by squeezing your glutes.', 'F'],
    ['db_rdl', 'Dumbbell Romanian deadlift', 'hinge', ['db'], 1, 'Soft knees, push hips back, weights slide down your thighs.', 'K'],
    ['back_ext', 'Back extension machine', 'hinge', ['cable'], 1, 'Hinge at the hips, not the low back.', 'F'],
    ['sl_bridge', 'Single-leg glute bridge', 'hinge', [], 2, 'Keep your hips level as you lift.', 'K'],
    ['hip_thrust', 'Hip thrust (shoulders on a bench)', 'hinge', ['bench'], 2, 'Chin tucked, ribs down, finish with your glutes.', 'F'],
    ['sl_rdl', 'Single-leg Romanian deadlift', 'hinge', [], 2, 'Reach the free leg back like a seesaw. Hold a wall if needed.', 'F'],
    ['kb_swing', 'Kettlebell or dumbbell swing', 'hinge', ['db'], 2, 'Snap the hips, the arms just guide the weight.', 'F'],
    ['bb_rdl', 'Barbell Romanian deadlift', 'hinge', ['barbell'], 2, 'Bar close, hips back, flat back.', 'F'],
    ['bb_deadlift', 'Barbell deadlift', 'hinge', ['barbell'], 3, 'Brace before the bar leaves the floor.', 'F'],
    ['wall_hinge', 'Hip hinge to a wall', 'hinge', [], 1, 'Stand a foot in front of a wall, push your hips back until they touch it, then stand tall by squeezing your glutes.', 'F'],
    // horizontal push
    ['incline_pu', 'Incline push-up (hands on a counter or bench)', 'hpush', [], 1, 'Body in one line from head to heels. Lower your hands to make it harder.', 'F'],
    ['fist_incline_pu', 'Incline push-up on fists or dumbbell handles', 'hpush', [], 1, 'Straight wrists, knuckles down. Same body line as a regular push-up.', 'F'],
    ['db_floor_press', 'Dumbbell floor press', 'hpush', ['db'], 1, 'Pause your elbows on the floor each rep.', 'F'],
    ['band_press', 'Band chest press', 'hpush', ['band'], 1, 'Anchor the band behind you, press straight ahead.', 'F'],
    ['machine_press', 'Machine or cable chest press', 'hpush', ['cable'], 1, 'Shoulders down and back.', 'F'],
    ['slow_pu', 'Slow push-up (4 seconds down)', 'hpush', [], 2, 'Four seconds down, push up with control.', 'K'],
    ['pushup', 'Push-up', 'hpush', [], 2, 'Elbows about 45 degrees from your sides.', 'K'],
    ['db_bench', 'Dumbbell bench press', 'hpush', ['db', 'bench'], 2, 'Lower to chest level with control.', 'F'],
    ['feet_up_pu', 'Feet-elevated push-up', 'hpush', ['bench'], 3, 'Feet on the bench, body stays in one line.', 'F'],
    ['bb_bench', 'Barbell bench press', 'hpush', ['barbell', 'bench'], 3, 'Feet planted, bar to mid chest.', 'F'],
    // vertical push
    ['band_ohp', 'Band overhead press', 'vpush', ['band'], 1, 'Stand on the band, press overhead without arching.', 'F'],
    ['hk_db_press', 'Half-kneeling dumbbell press', 'vpush', ['db'], 1, 'Squeeze the glute of the down knee so your low back stays quiet.', 'F'],
    ['pike_pu', 'Pike push-up', 'vpush', [], 2, 'Hips high, head travels toward the floor between your hands.', 'F'],
    ['db_ohp', 'Standing dumbbell overhead press', 'vpush', ['db'], 2, 'Ribs down, press up and slightly back.', 'F'],
    ['wall_walk', 'Wall walk (only as high as you can safely go)', 'vpush', [], 3, 'Walk up as high as you can safely go, then back down.', 'K'],
    ['bb_ohp', 'Barbell overhead press', 'vpush', ['barbell'], 3, 'Squeeze glutes, press the bar past your face.', 'F'],
    // horizontal pull
    ['back_widow', 'Back widow (elbows press into the floor)', 'hpull', [], 1, 'Lie on your back, drive elbows down to lift your upper back.', 'F'],
    ['prone_yt', 'Prone Y and T raise', 'hpull', [], 1, 'Face down, thumbs up, lift with your upper back.', 'F'],
    ['db_row', 'One-arm dumbbell row', 'hpull', ['db'], 1, 'Pull the elbow to your back pocket.', 'F'],
    ['band_row', 'Band row', 'hpull', ['band'], 1, 'Squeeze your shoulder blades together at the end.', 'F'],
    ['cable_row', 'Seated cable row', 'hpull', ['cable'], 1, 'Tall chest, pull to your belly button.', 'F'],
    ['trx_row', 'Suspension trainer row', 'hpull', ['trx'], 1, 'Walk your feet forward to make it harder.', 'F'],
    ['db_bent_row', 'Two-arm dumbbell bent-over row', 'hpull', ['db'], 1, 'Hinge forward with a flat back, row both weights to your ribs, lower slowly.', 'F'],
    ['cs_db_row', 'Chest-supported dumbbell row', 'hpull', ['db', 'bench'], 2, 'Chest on the incline bench, no swinging.', 'F'],
    ['renegade_row', 'Renegade row', 'hpull', ['db'], 2, 'Push-up position on the dumbbells, feet wide. Row one side without letting your hips twist.', 'F'],
    ['inverted_row', 'Inverted row (bar in a rack)', 'hpull', ['barbell'], 2, 'Body straight, pull your chest to the bar.', 'F'],
    ['doorframe_row', 'Doorframe row (hold a sturdy door frame and lean back)', 'hpull', [], 1, 'Feet close to the frame, lean back with straight arms, pull your chest to your hands. Walk your feet closer to make it easier.', 'F'],
    // vertical pull
    ['floor_pulldown', 'Floor pulldown (face down, Y to W)', 'vpull', [], 1, 'Reach long, then pull elbows into your back pockets.', 'F'],
    ['band_pulldown', 'Band lat pulldown', 'vpull', ['band'], 1, 'Anchor the band high, pull elbows to your ribs.', 'F'],
    ['lat_pulldown', 'Lat pulldown', 'vpull', ['cable'], 1, 'Pull to the top of your chest, no leaning back.', 'F'],
    ['dead_hang', 'Dead hang', 'vpull', ['bar'], 1, 'Hang, shoulders active. Builds grip for pull-ups.', 'F'],
    ['neg_pullup', 'Slow negative pull-up', 'vpull', ['bar', 'bench'], 2, 'Jump off a bench, chair or box and lower yourself as slow as possible. The slower the better!', 'K'],
    ['chinup', 'Chin-up or pull-up', 'vpull', ['bar'], 3, 'Make every rep in the last 3 sessions with good form, then move on.', 'K'],
    ['wall_slide', 'Wall slide (back and arms against a wall)', 'vpull', [], 1, 'Back of your arms on the wall, slide them up, then pull your elbows down to your ribs.', 'F'],
    // lunge and single leg
    ['split_squat_bottom', 'Split squat from the bottom', 'lunge', [], 1, 'Start with the back knee down, front heel planted, drive up through back toes and front heel. Pad under the knee if needed.', 'K'],
    ['ip_rev_lunge', 'In-place reverse lunge', 'lunge', [], 1, 'Step back, lower, return. No forward momentum.', 'K'],
    ['step_up', 'Step-up', 'lunge', ['bench'], 1, 'Whole foot on the step, push through that heel.', 'K'],
    ['split_squat', 'Split squat', 'lunge', [], 1, 'Feet hip width apart, not on a tightrope.', 'K'],
    ['db_rev_lunge', 'Dumbbell reverse lunge', 'lunge', ['db'], 2, 'Weights in your hands, never on your back.', 'K'],
    ['lateral_lunge', 'Lateral lunge', 'lunge', [], 2, 'Sit into one hip, other leg straight.', 'F'],
    ['bss', 'Bulgarian split squat', 'lunge', ['bench'], 2, 'Back foot on the bench, most of the weight on the front leg.', 'K'],
    ['carry_lunge', 'Farmer-carry walking lunge', 'lunge', ['db'], 3, 'Weights at your sides, tall chest, soft knee touch.', 'K'],
    ['supported_split_squat', 'Supported split squat (hand on a chair or counter)', 'lunge', [], 1, 'Short stance, one hand on the support, lower only as far as feels steady, then stand tall.', 'F'],
    // core
    ['plank', 'Forearm plank', 'core_ae', [], 1, 'Planks train resisting arching. Squeeze glutes, ribs down.', 'K'],
    ['dead_bug', 'Dead bug', 'core_ae', [], 1, 'Low back stays heavy on the floor.', 'F'],
    ['reach_march', 'Overhead-reach march', 'core_ae', [], 1, 'Inhale knee up, exhale lower, abs braced.', 'K'],
    ['wall_plank', 'Wall plank (hands on a wall or counter)', 'core_ae', [], 1, 'Walk your feet back until your body is on a slant, hold a straight line from head to heels.', 'F'],
    ['side_plank', 'Side plank (on your forearm)', 'core_ar', [], 1, 'Hips stacked and high.', 'K'],
    ['pallof', 'Pallof press', 'core_ar', ['band'], 1, 'Press straight out and do not let the band twist you.', 'K'],
    ['cable_pallof', 'Cable Pallof press', 'core_ar', ['cable'], 1, 'Half kneeling or tall kneeling, resist the pull.', 'K'],
    ['db_twist', 'Standing dumbbell twist', 'core_ar', ['db'], 1, 'Exhale into the twist, inhale back through center.', 'K'],
    ['side_plank_rot', 'Side plank rotation', 'core_ar', [], 2, 'Thread the top arm under, then reach to the ceiling.', 'K'],
    ['wall_side_plank', 'Side lean on a wall (forearm on the wall)', 'core_ar', [], 1, 'Stand side-on with your forearm on the wall, feet out a little, hold a straight line.', 'F'],
    ['crunch', 'Crunch', 'core_flex', [], 1, 'Curl ribs toward hips, exhale on the way up.', 'K'],
    ['knee_tuck', 'Seated knee tuck on a chair edge', 'core_flex', ['bench'], 1, 'Heels up to make it harder.', 'K'],
    ['situp', 'Sit-up', 'core_flex', [], 1, 'Feet anchored, smooth tempo.', 'K'],
    ['v_up', 'V-up', 'core_flex', [], 2, 'Reach hands to feet, lower slowly.', 'K'],
    ['standing_knee_raise', 'Standing knee raise (hand on a counter)', 'core_flex', [], 1, 'Stand tall, bring one knee up, exhale, lower slowly. Switch sides.', 'F'],
    ['reverse_plank', 'Reverse plank', 'core_ext', [], 1, 'Reverse planks train resisting bending forward.', 'K'],
    ['superman', 'Superman hold', 'core_ext', [], 1, 'Lift arms and legs, long neck.', 'F'],
    ['bext_hold', 'Back-extension hold', 'core_ext', ['cable'], 2, 'Hold a straight line from head to heels.', 'K'],
    // carry
    ['backpack_carry', 'Suitcase carry (loaded backpack, jug or bag in one hand)', 'carry', [], 1, 'Shoulders back and down, do not lean.', 'K'],
    ['suitcase_carry', 'Suitcase carry', 'carry', ['db'], 1, 'One weight, walk tall, switch hands halfway.', 'K'],
    ['farmer_carry', 'Farmer carry', 'carry', ['db'], 1, 'Two weights, short quick steps.', 'F'],
    // conditioning
    ['jacks', 'Jumping jacks', 'cond', [], 1, 'Easy rhythm.', 'K'],
    ['march', 'Brisk march or stair climbs', 'cond', [], 1, 'Low and slow: you can still sing along to your music.', 'K'],
    ['climbers', 'Mountain climbers', 'cond', [], 2, 'Hips level, quick feet.', 'K'],
    ['cardio_machine', 'Bike, rower or treadmill', 'cond', ['cardio'], 1, 'Conversational pace unless the plan says otherwise.', 'F'],
    ['jump_rope', 'Jump rope', 'cond', ['rope'], 1, 'Small hops, relaxed shoulders.', 'K'],
    ['burpee', 'Burpee', 'cond', [], 3, 'Step back and up instead of jumping if you need to.', 'K']
  ].map(function (r) { return { id: r[0], name: r[1], pattern: r[2], needs: r[3], level: r[4], cue: r[5], source: r[6] }; });

  var BY_ID = {}; LIB.forEach(function (x) { BY_ID[x.id] = x; });

  /* Difficulty order inside each pattern, easiest first, audited 12/18. Moves in the same inner list are sideways options
     (neither easier nor harder than each other). easier() and harder() use this, not the 1 to 3 level, so two level-2 moves
     are never called easier or harder than each other by accident. */
  var ORDER = {
    squat: [['sit_to_stand'], ['box_squat', 'goblet_box_squat'], ['air_squat'], ['cw_squat'], ['goblet_squat', 'leg_press'], ['pause_squat'], ['db_front_squat'], ['back_squat', 'front_squat']],
    hinge: [['wall_hinge', 'glute_bridge'], ['band_gm', 'back_ext'], ['db_rdl'], ['sl_bridge'], ['hip_thrust'], ['sl_rdl'], ['kb_swing', 'bb_rdl'], ['bb_deadlift']],
    hpush: [['incline_pu', 'fist_incline_pu'], ['band_press', 'machine_press'], ['db_floor_press'], ['pushup'], ['slow_pu', 'db_bench'], ['feet_up_pu', 'bb_bench']],
    vpush: [['band_ohp'], ['hk_db_press'], ['db_ohp'], ['pike_pu'], ['bb_ohp'], ['wall_walk']],
    hpull: [['back_widow', 'prone_yt', 'doorframe_row'], ['band_row'], ['trx_row', 'cable_row', 'db_row', 'db_bent_row'], ['cs_db_row'], ['inverted_row', 'renegade_row']],
    vpull: [['floor_pulldown', 'wall_slide'], ['band_pulldown', 'lat_pulldown'], ['dead_hang'], ['neg_pullup'], ['chinup']],
    lunge: [['supported_split_squat'], ['split_squat_bottom'], ['step_up', 'split_squat'], ['ip_rev_lunge'], ['lateral_lunge', 'db_rev_lunge'], ['bss'], ['carry_lunge']],
    core_ae: [['wall_plank', 'dead_bug', 'reach_march'], ['plank']],
    core_ar: [['wall_side_plank', 'pallof', 'cable_pallof'], ['side_plank', 'db_twist'], ['side_plank_rot']],
    core_flex: [['standing_knee_raise', 'crunch'], ['knee_tuck'], ['situp'], ['v_up']],
    core_ext: [['superman'], ['reverse_plank'], ['bext_hold']],
    carry: [['backpack_carry', 'suitcase_carry', 'farmer_carry']],
    cond: [['march', 'cardio_machine'], ['jacks', 'jump_rope'], ['climbers'], ['burpee']]
  };
  var RANK = {};
  Object.keys(ORDER).forEach(function (p) { ORDER[p].forEach(function (tier, i) { tier.forEach(function (id) { RANK[id] = i; }); }); });

  /* Demo videos, checked 12/18 (each link opened and confirmed public and playable). Kyle's own Shorts first where one teaches the move,
     then the OPEX Fitness exercise library, then NASM. Full table with channels and titles: demo-links.md. No link: band press overhead,
     back widow, standing twist, march (plain enough without one). */
  var DEMOS = {
    // 12/28: a demo for every move, each checked to open.
    goblet_box_squat: 'https://www.youtube.com/watch?v=D1IEI-lfLxU', sit_to_stand: 'https://www.youtube.com/watch?v=0r6w8K6ckQk',
    wall_hinge: 'https://www.youtube.com/watch?v=CXEKOSj7n04', band_ohp: 'https://www.youtube.com/watch?v=xSCCtUsSfHI',
    back_widow: 'https://www.youtube.com/watch?v=ep6MsYPCKuc', db_bent_row: 'https://www.youtube.com/watch?v=6TSP1TRMUzs',
    renegade_row: 'https://www.youtube.com/watch?v=GxABNbLsSCg', doorframe_row: 'https://www.youtube.com/watch?v=KH1qPoZ4Klw',
    wall_slide: 'https://www.youtube.com/watch?v=ab2pQvk8utE', supported_split_squat: 'https://www.youtube.com/watch?v=_JifIrzJIkE',
    wall_plank: 'https://www.youtube.com/watch?v=aqUsJhihsBU', db_twist: 'https://www.youtube.com/watch?v=mbbsYXGynDc',
    wall_side_plank: 'https://www.youtube.com/watch?v=GYrQhzoDAFA', standing_knee_raise: 'https://www.youtube.com/watch?v=E_16XRcyCoc',
    march: 'https://www.youtube.com/watch?v=9wl_AiNhYP0', cardio_machine: 'https://www.youtube.com/watch?v=GBROWhvaYXU',
    box_squat: 'https://www.youtube.com/watch?v=eInxVS3h7fc',
    air_squat: 'https://www.youtube.com/watch?v=iiKn5FiVUjI',
    goblet_squat: 'https://www.youtube.com/watch?v=pEGfGwp6IEA',
    cw_squat: 'https://www.youtube.com/watch?v=_8u1vEVSzQc',
    pause_squat: 'https://www.youtube.com/watch?v=BwgftZE4w0U',
    db_front_squat: 'https://www.youtube.com/watch?v=7CuKlSgu1B0',
    leg_press: 'https://www.youtube.com/watch?v=B8KqmwdomoU',
    back_squat: 'https://www.youtube.com/shorts/yqSvaiTV_JI',
    front_squat: 'https://www.youtube.com/watch?v=ddJklKFk2yg',
    glute_bridge: 'https://www.youtube.com/watch?v=szgXdRA2R6Y',
    band_gm: 'https://www.youtube.com/watch?v=PWuRsRfnaFc',
    db_rdl: 'https://www.youtube.com/watch?v=6USOovx8pYI',
    back_ext: 'https://www.youtube.com/watch?v=ZaLvgeHC_54',
    sl_bridge: 'https://www.youtube.com/watch?v=F0JMcMVxJAU',
    hip_thrust: 'https://www.youtube.com/watch?v=XbIKVSp0Fm0',
    sl_rdl: 'https://www.youtube.com/watch?v=pJewPISyHjw',
    kb_swing: 'https://www.youtube.com/watch?v=8C56NDNZ1i4',
    bb_rdl: 'https://www.youtube.com/watch?v=bT5OOBgY4bc',
    bb_deadlift: 'https://www.youtube.com/watch?v=TN3DHmd1Fe8',
    incline_pu: 'https://www.youtube.com/watch?v=E--Ls5QtFqI',
    fist_incline_pu: 'https://www.youtube.com/watch?v=E--Ls5QtFqI',
    db_floor_press: 'https://www.youtube.com/watch?v=jjlekYs1cfQ',
    band_press: 'https://www.youtube.com/watch?v=CNr1ifvukjk',
    machine_press: 'https://www.youtube.com/watch?v=wvQCsEBkEZ8',
    slow_pu: 'https://www.youtube.com/watch?v=Olkjnp6-2Rs',
    pushup: 'https://www.youtube.com/watch?v=Ql8PKKsDE70',
    db_bench: 'https://www.youtube.com/watch?v=ZaDlbm8E8Tg',
    feet_up_pu: 'https://www.youtube.com/watch?v=aq2xZxfrQlM',
    bb_bench: 'https://www.youtube.com/shorts/nzQ9QI870Fc',
    hk_db_press: 'https://www.youtube.com/watch?v=8xpPfUegY1k',
    pike_pu: 'https://www.youtube.com/watch?v=XckEEwa1BPI',
    db_ohp: 'https://www.youtube.com/watch?v=OM23fjJB3-0',
    wall_walk: 'https://www.youtube.com/watch?v=YfEKoyZ9Ljw',
    bb_ohp: 'https://www.youtube.com/watch?v=I7ND5OficOo',
    prone_yt: 'https://www.youtube.com/watch?v=ax9Gg8djfig',
    db_row: 'https://www.youtube.com/watch?v=_LJQDmOcTbE',
    band_row: 'https://www.youtube.com/watch?v=j7ABJGauUEk',
    cable_row: 'https://www.youtube.com/watch?v=4ZbqM_gcgAI',
    trx_row: 'https://www.youtube.com/watch?v=B90sF7dbP04',
    cs_db_row: 'https://www.youtube.com/watch?v=0-DXJiceG-0',
    inverted_row: 'https://www.youtube.com/watch?v=B90sF7dbP04',
    floor_pulldown: 'https://www.youtube.com/watch?v=keErJXdp2lE',
    band_pulldown: 'https://www.youtube.com/watch?v=MDAk3N1wEfI',
    lat_pulldown: 'https://www.youtube.com/watch?v=ShqtJk37UPM',
    dead_hang: 'https://www.youtube.com/watch?v=0Bx_Ap7-EwU',
    neg_pullup: 'https://www.youtube.com/watch?v=P_BlLZAMjsw',
    chinup: 'https://www.youtube.com/watch?v=jgFel4wZl3I',
    split_squat_bottom: 'https://www.youtube.com/watch?v=Py2Qeg-D5T0',
    ip_rev_lunge: 'https://www.youtube.com/watch?v=riVwQa0N-SU',
    step_up: 'https://www.youtube.com/watch?v=RRuWVDefORg',
    split_squat: 'https://www.youtube.com/watch?v=Py2Qeg-D5T0',
    db_rev_lunge: 'https://www.youtube.com/watch?v=Q2k3kYbtOcI',
    lateral_lunge: 'https://www.youtube.com/watch?v=At9MCuYtvBU',
    bss: 'https://www.youtube.com/watch?v=3fxmRoIE_fk',
    carry_lunge: 'https://www.youtube.com/watch?v=8fZxWTiIJWo',
    plank: 'https://www.youtube.com/watch?v=ao5nY7lb088',
    dead_bug: 'https://www.youtube.com/watch?v=-VykQ1HD0Vw',
    reach_march: 'https://www.youtube.com/watch?v=fzuxbZSW3UA',
    side_plank: 'https://www.youtube.com/watch?v=tbWPBOgju9g',
    pallof: 'https://www.youtube.com/watch?v=suXbr509tFQ',
    cable_pallof: 'https://www.youtube.com/watch?v=syYBcVbEAFk',
    side_plank_rot: 'https://www.youtube.com/watch?v=OMc5f_JUDUU',
    crunch: 'https://www.youtube.com/watch?v=7O-92oLP0w0',
    knee_tuck: 'https://www.youtube.com/shorts/R_K7c9l3Htc',
    situp: 'https://www.youtube.com/watch?v=f9Yi_74xF_c',
    v_up: 'https://www.youtube.com/shorts/51Sxqi5p__Q',
    reverse_plank: 'https://www.youtube.com/watch?v=_oFQ3G5iwtc',
    superman: 'https://www.youtube.com/watch?v=W8vlZfmxOpM',
    bext_hold: 'https://www.youtube.com/watch?v=ZaLvgeHC_54',
    backpack_carry: 'https://www.youtube.com/shorts/eNUr8OWoZ8o',
    suitcase_carry: 'https://www.youtube.com/shorts/eNUr8OWoZ8o',
    farmer_carry: 'https://www.youtube.com/watch?v=vW81EITekU0',
    jacks: 'https://www.youtube.com/watch?v=epb5qMcLoJs',
    climbers: 'https://www.youtube.com/watch?v=0Smb04SpyhU',
    jump_rope: 'https://www.youtube.com/watch?v=FDwiTmxE_Qo',
    burpee: 'https://www.youtube.com/watch?v=Ozqwsv3kggA'
  };
  var KYLE_DEMOS = { back_squat: 1, bb_bench: 1, knee_tuck: 1, v_up: 1, backpack_carry: 1, suitcase_carry: 1 };
  function demo(id) { return DEMOS[id] || null; }

  /* Teach the why in plain words, with Coach Kyle's own Shorts (checked 12/18). */
  var LEARN = [
    { topic: 'Why each rep is slow on the way down', text: 'Lower for about 3 seconds, then stand or press with intent. Control makes light home weights work hard and keeps joints happy.', video: 'https://www.youtube.com/shorts/Mmkkct7T0do' },
    { topic: 'Why you warm up', text: 'Five minutes of easy movement, then the patterns you are about to use, gets you moving better on the first set, not the third.', video: 'https://www.youtube.com/shorts/Ip8YzED1hEs' },
    { topic: 'How hard each set should feel', text: 'Stop with 1 to 3 good reps left. Hard enough to count, not so hard you dread the next workout.', video: 'https://www.youtube.com/shorts/lWUOo9PFKC4' },
    { topic: 'How to keep progressing', text: 'Hit the top of the rep range on every set, then make the smallest weight jump you can. Small jumps add up.', video: 'https://www.youtube.com/shorts/qXsm7mjDlao' },
    { topic: 'Why week 6 is lighter', text: 'A lighter week lets your body catch up on the work you did, so week 7 starts stronger.', video: 'https://www.youtube.com/shorts/jpTx4OmfjZg' },
    { topic: 'Short on time', text: 'A short workout beats no workout. Do the first pair and go.', video: 'https://www.youtube.com/shorts/-Jfm9XBhI1M' },
    { topic: 'Missed a workout', text: 'One missed workout undoes nothing. Pick up with the next one on your list.', video: 'https://www.youtube.com/shorts/IktZtyNsHp8' }
  ];


  var LEVELS = {
    new: { max: 1, label: 'New, or back after 3 or more months off' },
    some: { max: 2, label: 'Training at least 3 months' },
    experienced: { max: 3, label: 'Training a year or more' }
  };
  var GOALS = {
    health: 'Feel better and move well day to day',
    muscle: 'Build muscle',
    strength: 'Get stronger'
  };

  /* Time budgets per session length. Rest from Kyle: 45 seconds to 1:30 between exercises and supersets. */
  var TIME = {
    20: { warm: 4, rounds: 2, rest: 25, restText: '20 to 30 seconds', finisher: 0, cool: 1 },
    30: { warm: 5, rounds: 3, rest: 45, restText: '45 seconds', finisher: 0, cool: 1 },
    45: { warm: 6, rounds: 3, rest: 60, restText: '60 seconds, up to 90 on the first pair', finisher: 5, cool: 2 },
    60: { warm: 7, rounds: 4, rest: 75, restText: '60 to 90 seconds', finisher: 8, cool: 3 }
  };

  /* Day templates. Kyle: one move from each main pattern per workout, supersets of moves that do not compete:
     squat with pull, hinge with push, core with lunge. Three different workouts that follow the same pattern. */
  var FULL = [
    { tag: 'A', pairs: [['squat', 'hpull'], ['hinge', 'hpush'], ['lunge', 'core_ae']] },
    { tag: 'B', pairs: [['squat', 'vpull'], ['hinge', 'vpush'], ['lunge', 'core_ar']] },
    { tag: 'C', pairs: [['squat', 'hpull'], ['hinge', 'hpush'], ['lunge', 'core_flex']] }
  ];
  /* Kyle for 4+ days: "I'd do lower one day, then upper the next, and flip between those." */
  var SPLIT = [
    { tag: 'Lower A', pairs: [['squat', 'core_ae'], ['hinge', 'core_ar'], ['lunge', 'carry']] },
    { tag: 'Upper A', pairs: [['hpush', 'hpull'], ['vpush', 'vpull'], ['core_flex', 'core_ext']] },
    { tag: 'Lower B', pairs: [['squat', 'core_ar'], ['hinge', 'core_ae'], ['lunge', 'carry']] },
    { tag: 'Upper B', pairs: [['hpush', 'vpull'], ['vpush', 'hpull'], ['core_flex', 'core_ext']] }
  ];
  var DAYNAMES = { 2: ['Monday', 'Thursday'], 3: ['Monday', 'Wednesday', 'Friday'], 4: ['Monday', 'Tuesday', 'Thursday', 'Friday'] };
  /* Tester 12/20 trains 60 minutes, 5 to 6 days, not hard every day: 4 strength days plus easy days. */
  var EASY_DAYS = { 5: ['Wednesday'], 6: ['Wednesday', 'Saturday'] };

  var RIR_LINE = 'Reps in reserve (RIR), or reps in the tank: how many more good reps you could still do when you stop a set. RIR 2 means stop with about 2 good reps left.';

  /* Six-week block. Kyle: hold a method at least four weeks, ideally six, before judging it; first month do less than you think;
     smallest possible weight increases; retest a low-skill countable baseline. Reps-in-tank targets and the lighter week 6 are FILLED. */
  var WEEKS = [
    { week: 1, focus: 'Learn the moves', effort: 'Stop each set with 3 to 4 good reps still in the tank. Do less than you think. Once this week, take your last set of push-ups (any version) to the last clean rep, so you learn what "2 left" feels like.', roundsDelta: 0 },
    { week: 2, focus: 'Same moves, smoother', effort: 'Stop with about 3 reps in the tank.', roundsDelta: 0 },
    { week: 3, focus: 'Start adding', effort: 'Stop with about 2 reps in the tank. Add weight or reps where the rule says.', roundsDelta: 0 },
    { week: 4, focus: 'Build', effort: 'Stop with about 2 reps in the tank.', roundsDelta: 0 },
    { week: 5, focus: 'Hardest week', effort: 'Stop with 1 to 2 reps in the tank. Form stays clean on every rep.', roundsDelta: 0 },
    { week: 6, focus: 'Lighter week and retest', effort: 'One less round of each pair, same weights, 3 to 4 reps in the tank. Lighter, not a week off. Retest your baseline on the last day.', roundsDelta: -1 }
  ];

  function has(equipment, needs) { for (var i = 0; i < needs.length; i++) if (equipment.indexOf(needs[i]) < 0) return false; return true; }

  var AGE_LEVEL = { none: 'new', under_3_months: 'new', '3_to_12_months': 'some', '1_to_3_years': 'experienced', '3_plus_years': 'experienced' };
  var PACE = { slower: 'Slower: weeks 1 and 2 are one round lighter, then full rounds from week 3 if it felt fine', standard: 'Standard: the plan as written', faster: 'Faster: more effort from week 1 (for people who have trained before, with nothing sore)' };
  var WEEK_RIR = ['3 to 4', '3', '2', '2', '1 to 2', '3 to 4'];
  /* Round 3 (12/28, a physical therapist's test): every exercise says how many reps to leave in the tank each week
     and how to pick the first weight or version. FILLED: standard reps-in-reserve self-selection (Helms 2016). */
  function rirByWeek(weeks) {
    var groups = [];
    weeks.forEach(function (w) { var g = groups[groups.length - 1]; if (g && g.rir === w.rir) g.weeks.push(w.week); else groups.push({ rir: w.rir, weeks: [w.week] }); });
    return groups.map(function (g) { return g.rir + ' in week' + (g.weeks.length > 1 ? 's ' + g.weeks[0] + (g.weeks.length > 2 ? ' to ' : ' and ') + g.weeks[g.weeks.length - 1] : ' ' + g.weeks[0]); }).join(', ');
  }
  function effortFor(ex, reps, weeks) {
    if (HOLDS[ex.id]) return 'Hold time: stop a few seconds before your form would slip. In weeks 1, 2 and 6 stop well short of that; in weeks 3 to 5 get close.';
    if (CARRY[ex.id] || ex.pattern === 'cond') return 'Effort: steady. You could still talk in short sentences the whole time.';
    return 'Reps in the tank (RIR): ' + rirByWeek(weeks) + '.';
  }
  function startFor(ex, reps, weeks, light, easierMove, harderMove) {
    var r = repRange(reps), lo = r ? r[0] : 8, hi = r ? r[1] : 12, w1 = weeks[0].rir, top = +String(w1).replace(/ to .*/, '') || 3;
    var each = / each side/.test(reps) ? ' a side' : '';
    if (HOLDS[ex.id]) return 'First time: hold for the low end of the time with clean form. Easy? Add 5 seconds next time.';
    if (CARRY[ex.id]) return 'First weight: heavy enough that the last 10 steps take focus, light enough that you stay tall and steady.';
    if (ex.pattern === 'cond') return 'Pace: easy enough to hold a conversation.';
    if (ex.needs.indexOf('band') >= 0 && ex.needs.length === 1) return 'First band: pick the one that lets you do ' + hi + ' reps' + each + ' with about ' + w1 + ' still in the tank. Too easy, step farther from the anchor or use a stronger band; too hard, step closer.';
    var weighted = ex.needs.some(function (n) { return ['db', 'barbell', 'cable'].indexOf(n) >= 0; });
    if (weighted) return 'First weight: guess one you could lift about ' + (hi + top) + ' times' + each + ', then do ' + lo + ' to ' + hi + '. If you could have done more than ' + (top + 1) + ' more, go one step heavier next set; fewer than ' + Math.max(1, top - 1) + ', one step lighter. Write down the weight that worked.' + (ex.needs.indexOf('barbell') >= 0 ? ' New to the barbell? Start with the empty bar.' : '') + (light && ex.needs.indexOf('db') >= 0 ? ' Weights too light even for ' + hi + '? Slow each rep to 3 seconds down and pause at the bottom.' : '');
    if (!easierMove && !harderMove) return 'First time: do ' + lo + ' clean reps' + each + ' and stop with about ' + w1 + ' still in the tank. Too easy? Lower more slowly, about 3 seconds. Too hard? Do fewer reps and build up.';
    return 'First version: use the one where you can do ' + lo + ' clean reps' + each + ' with about ' + w1 + ' still in the tank.' + (harderMove ? ' Easy? Try ' + harderMove.name.toLowerCase() + '.' : '') + (easierMove ? ' Cannot reach ' + lo + '? Use ' + easierMove.name.toLowerCase() + '.' : '');
  }
  var WEEK1_CAREFUL = 'Stop each set with 3 to 4 good reps still in the tank. Do less than you think. On the last set of each move, notice how many more clean reps you could have done: that number is your reps in the tank.';
  function weekPlan(o) {
    return WEEKS.map(function (w) {
      var x = ((o.stress === 'high' || o.gentle) && w.week === 5) ? WEEKS[3] : w;
      var focus = w.week === 5 && x !== w ? (o.gentle ? 'Build (steady, no extra push)' : 'Build (stress is high, so no extra push)') : w.focus;
      var effort = x.effort, delta = w.roundsDelta;
      if (w.week === 1 && (o.careful || o.pace === 'slower')) effort = WEEK1_CAREFUL;
      if (o.pace === 'slower' && w.week <= 2) { delta -= 1; focus += ' (lighter start: one round less)'; }
      if (o.pace === 'slower' && w.week === 3) effort += o.acute ? ' Go back to full rounds this week only if the sore area felt fine during the workouts and the day after. If not, stay at the lighter rounds.' : ' Full rounds start this week if weeks 1 and 2 felt steady.';
      if (o.pace === 'faster' && w.week === 1) effort = 'Stop each set with about 3 good reps in the tank. Once this week, take your last set of push-ups (any version) to the last clean rep, so you learn what "2 left" feels like.';
      if (o.pace === 'faster' && w.week === 2) effort = 'Stop with about 2 reps in the tank. Add weight or reps where the rule says.';
      var rir = WEEK_RIR[w.week - 1];
      if (w.week === 5 && x !== w) rir = '2';
      if (o.pace === 'faster' && w.week <= 2) rir = w.week === 1 ? '3' : '2';
      var out = { week: w.week, focus: focus, effort: effort, rir: rir, rounds: Math.max(o.pace === 'slower' && w.week <= 2 ? Math.min(2, o.rounds) : 1, o.rounds + delta) };
      Object.defineProperty(out, '_delta', { value: out.rounds - o.rounds, enumerable: false });
      return out;
    });
  }
  function normEquip(list, place) {
    var out = [];
    (list || []).forEach(function (e) { e = String(e).toLowerCase(); if (EQUIPMENT[e] && out.indexOf(e) < 0) out.push(e); });
    // 12/28 (a physical therapist's gym has no heavy kettlebells): light weights count as weights; the plan slows the reps.
    if (out.indexOf('light') >= 0 && out.indexOf('db') < 0) out.push('db');
    // Tester 12/20: not every gym has everything. A gym list is used as given; with no list we assume a full gym and say so.
    if (place === 'gym' && !out.length) GYM.forEach(function (e) { out.push(e); });
    return out;
  }

  /* Ranked options for a pattern: highest level the person is ready for first, then easier, then harder. */
  /* Injury scope. Kyle's picks first (knees: box squat, split squat from the bottom; hips: counterweighted squat;
     bad knees: no stepping). Exclusions are conservative FILLED defaults: move the load to the hands, skip jumping,
     skip overhead work for shoulders. */
  var AVOID = {
    knees: ['burpee', 'jacks', 'jump_rope', 'climbers', 'bss', 'carry_lunge', 'lateral_lunge', 'db_rev_lunge', 'ip_rev_lunge', 'split_squat', 'supported_split_squat', 'step_up', 'pause_squat', 'back_squat', 'front_squat', 'kb_swing',
      'air_squat', 'goblet_squat', 'cw_squat', 'db_front_squat', 'leg_press'],
    back: ['back_squat', 'front_squat', 'bb_deadlift', 'bb_rdl', 'db_rdl', 'sl_rdl', 'back_ext', 'kb_swing', 'situp', 'v_up', 'superman', 'band_gm', 'bb_ohp', 'db_ohp', 'db_bent_row', 'renegade_row', 'burpee'],
    shoulders: ['bb_ohp', 'db_ohp', 'hk_db_press', 'band_ohp', 'pike_pu', 'wall_walk', 'bb_bench', 'feet_up_pu', 'chinup', 'neg_pullup', 'dead_hang', 'renegade_row', 'burpee'],
    hips: ['lateral_lunge', 'bss', 'carry_lunge', 'back_squat', 'pause_squat', 'kb_swing'],
    wrists: ['pushup', 'slow_pu', 'feet_up_pu', 'pike_pu', 'wall_walk', 'climbers', 'burpee', 'incline_pu', 'side_plank_rot', 'renegade_row'],
    neck: ['back_squat', 'situp', 'v_up', 'crunch', 'wall_walk', 'pike_pu', 'burpee']
  };
  /* Round 3 (12/28): "hurts now or injured in the last 6 weeks" changes the plan, not only the notes. FILLED,
     conservative: the gentlest version of each move that trains the area, or the move leaves the plan. */
  var ACUTE = {
    knees: ['goblet_box_squat', 'split_squat_bottom', 'sl_rdl', 'sl_bridge'],
    back: ['goblet_squat', 'cw_squat', 'db_front_squat', 'leg_press', 'hip_thrust', 'farmer_carry', 'suitcase_carry', 'backpack_carry', 'db_rev_lunge', 'split_squat', 'ip_rev_lunge', 'step_up', 'lateral_lunge', 'pause_squat', 'air_squat', 'knee_tuck', 'crunch'],
    shoulders: ['pushup', 'slow_pu', 'db_bench', 'machine_press', 'inverted_row', 'trx_row', 'band_pulldown', 'lat_pulldown', 'floor_pulldown', 'wall_slide', 'plank', 'side_plank', 'farmer_carry'],
    hips: ['split_squat_bottom', 'ip_rev_lunge', 'step_up', 'split_squat', 'supported_split_squat', 'db_rev_lunge', 'goblet_squat', 'cw_squat', 'air_squat', 'db_front_squat', 'leg_press', 'sl_rdl', 'sl_bridge', 'hip_thrust', 'standing_knee_raise', 'knee_tuck'],
    wrists: ['db_floor_press', 'db_bench', 'machine_press', 'band_press', 'chinup', 'dead_hang', 'neg_pullup', 'db_twist', 'farmer_carry', 'suitcase_carry', 'wall_plank', 'wall_side_plank', 'fist_incline_pu'],
    neck: ['farmer_carry', 'suitcase_carry', 'backpack_carry', 'db_bent_row', 'inverted_row', 'goblet_squat', 'dead_hang', 'chinup', 'neg_pullup']
  };
  /* Moves that exist for sore knees, hips or a low back; other plans stay as they were. */
  var JOINT_ONLY = ['goblet_box_squat'];
  /* Cues that promise depth are changed for areas whose note says "comfortable depth". */
  var DEPTH_CUE = { goblet_squat: 'Hold the weight at your chest and sit only as deep as feels comfortable on your hips.', cw_squat: 'Hold a light weight out in front for balance and sit only as deep as feels comfortable.',
    air_squat: 'Feet flat, chest tall, sit only as deep as feels comfortable.', db_front_squat: 'Slow down and up, only as deep as feels comfortable.' };
  /* Tester 12/20: low back pain got Romanian deadlifts. Say plainly what each area leaves out. */
  var INJURY_NOTE = {
    knees: 'Knees: no jumping, lunges from standing or step-ups, and every squat goes down to a chair or box. Stop and get it checked soon if a knee locks, gives way, swells or clicks painfully (painless clicking is normal).',
    back: 'Low back: no deadlifts, Romanian deadlifts, swings, good mornings or back extensions. Your hip work comes from glute bridges and hip thrusts instead.',
    shoulders: 'Shoulders: no overhead pressing or hanging; pushing is at a comfortable angle and rows do more of the work.',
    hips: 'Hips: no wide or deep lunges, and squats stay at a comfortable depth.',
    wrists: 'Wrists or elbows: push-ups move to fists, an incline or dumbbells, and no planks on the hands.',
    neck: 'Neck: no sit-ups, crunches or moves that load the neck; core work is done lying flat or standing.'
  };
  /* Tester 12/20: a 60+ beginner got inchworms, split squats and planks. Moves that need getting down to the floor and up
     again are left out for people 60 or older unless they say that is easy; lunges become supported versions for newer trainees. */
  var FLOOR = ['glute_bridge', 'sl_bridge', 'hip_thrust', 'db_floor_press', 'pushup', 'slow_pu', 'feet_up_pu', 'pike_pu', 'wall_walk', 'back_widow', 'prone_yt',
    'floor_pulldown', 'split_squat_bottom', 'hk_db_press', 'plank', 'dead_bug', 'side_plank', 'side_plank_rot', 'crunch', 'situp', 'v_up', 'reverse_plank', 'superman',
    'climbers', 'burpee', 'renegade_row', 'cable_pallof'];
  var OLDER_NEW_AVOID = ['split_squat', 'ip_rev_lunge', 'lateral_lunge', 'bss', 'carry_lunge', 'db_rev_lunge', 'pause_squat', 'jacks', 'jump_rope', 'kb_swing', 'sl_rdl'];
  var OLDER_ONLY = ['sit_to_stand', 'wall_hinge', 'doorframe_row', 'wall_slide', 'supported_split_squat', 'wall_plank', 'wall_side_plank', 'standing_knee_raise'];
  var OLDER_PREFER = ['sit_to_stand', 'box_squat', 'wall_hinge', 'supported_split_squat', 'step_up', 'incline_pu', 'wall_plank', 'wall_side_plank'];
  function olderPath(input, level) {
    var older = input.age_range === '60_plus';
    return { older: older, noFloor: older && input.floor_ok !== true, gentle: older && level !== 'experienced' };
  }
  var PREFER = { knees: ['goblet_box_squat', 'box_squat', 'sit_to_stand', 'split_squat_bottom', 'glute_bridge', 'wall_hinge'], back: ['goblet_squat', 'glute_bridge', 'split_squat_bottom', 'dead_bug'], hips: ['cw_squat', 'step_up', 'glute_bridge'], shoulders: ['db_row', 'band_row', 'incline_pu'], wrists: ['db_floor_press', 'fist_incline_pu', 'dead_bug'], neck: ['dead_bug', 'goblet_squat'] };
  var LOW_IMPACT = ['burpee', 'jacks', 'jump_rope', 'climbers'];
  var FALLBACK = { vpush: 'hpush', vpull: 'hpull', hpush: 'vpush', hpull: 'vpull', lunge: 'hinge', core_ext: 'core_ae', core_flex: 'core_ae', carry: 'core_ar' };
  var CTX = { avoid: {}, prefer: {} }; // set per build

  var KB = { goblet_squat: 1, kb_swing: 1, suitcase_carry: 1, farmer_carry: 1, db_rdl: 1, hk_db_press: 1, db_row: 1 };
  function likeScore(x, styles) {
    var sc = CTX.prefer[x.id] ? 10 : 0;
    if (!styles || !styles.length) return sc;
    if (styles.indexOf('bodyweight') >= 0 && !x.needs.length) sc += 2;
    if (styles.indexOf('weights') >= 0 && x.needs.length && x.needs.indexOf('band') < 0) sc += 2;
    if (styles.indexOf('kettlebell') >= 0 && KB[x.id]) sc += 3;
    return sc;
  }
  function options(pattern, equipment, level, styles) {
    var max = (LEVELS[level] || LEVELS.new).max;
    var ok = LIB.filter(function (x) { return x.pattern === pattern && has(equipment, x.needs) && !CTX.avoid[x.id]; });
    var under = ok.filter(function (x) { return x.level <= max; }).sort(function (a, b) {
      var l = likeScore(b, styles) - likeScore(a, styles);
      if (l) return l;
      if (b.level !== a.level) return b.level - a.level;
      return b.needs.length - a.needs.length; // loaded options first: they progress in smaller steps
    });
    var over = ok.filter(function (x) { return x.level > max; }).sort(function (a, b) { return a.level - b.level; });
    return under.concat(over);
  }

  function easier(ex, equipment, avoid) {
    return LIB.filter(function (x) { return x.pattern === ex.pattern && x.id !== ex.id && RANK[x.id] < RANK[ex.id] && has(equipment, x.needs) && !(avoid && avoid[x.id]); })
      .sort(function (a, b) { return (RANK[b.id] - RANK[a.id]) || (b.needs.length - a.needs.length); });
  }
  function harder(ex, equipment, avoid) {
    return LIB.filter(function (x) { return x.pattern === ex.pattern && x.id !== ex.id && RANK[x.id] > RANK[ex.id] && has(equipment, x.needs) && !(avoid && avoid[x.id]); })
      .sort(function (a, b) { return (RANK[a.id] - RANK[b.id]) || (b.needs.length - a.needs.length); });
  }

  /* Reps. Kyle (beginners): 8 to 12 upper body, 15 to 20 lower body, 3 sets. Every rep range builds muscle and strength;
     pick by goal and enjoyment. Strength goal for trained people: 5 to 8 on the first pair (FILLED). Core 8 to 12 per side (Kyle). */
  var HOLDS = { plank: 1, side_plank: 1, wall_plank: 1, wall_side_plank: 1, reverse_plank: 1, superman: 1, bext_hold: 1, dead_hang: 1 };
  var CARRY = { backpack_carry: 1, suitcase_carry: 1, farmer_carry: 1 };
  var LIGHT = false; // set per build: only light weights
  function reps(ex, goal, level, pairIndex) {
    if (HOLDS[ex.id]) return level === 'new' ? '20 to 30 seconds' : '30 to 45 seconds';
    if (CARRY[ex.id]) return '30 to 40 steps' + (ex.id === 'farmer_carry' ? '' : ' each hand');
    if (ex.id === 'wall_walk') return '2 to 4 walks';
    if (ex.id === 'neg_pullup') return '3 to 5 slow reps';
    if (ex.id === 'chinup') return level === 'experienced' ? '4 to 8 reps' : '3 to 6 reps';
    if (ex.pattern === 'cond') return '40 seconds';
    var core = ex.pattern.indexOf('core') === 0;
    var lower = ex.pattern === 'squat' || ex.pattern === 'hinge' || ex.pattern === 'lunge';
    var side = (ex.pattern === 'lunge' || /single|one-arm|side plank|twist|pallof/i.test(ex.name)) ? ' each side' : '';
    // Single-leg work counts each side, so it uses the upper range (FILLED) to keep sets about the same length.
    if (side && lower) lower = false;
    if (core) return '8 to 12 reps' + (side || (ex.pattern === 'core_ar' ? ' each side' : ''));
    if (goal === 'strength' && level !== 'new' && pairIndex === 0 && ex.needs.length) return '5 to 8 reps' + side;
    // Lower body: 10 to 15 when the move is loaded (Iversen 2021; ACSM 2026), Kyle's 15 to 20 when it is bodyweight only,
    // because light sets only work when the last reps are hard.
    var loaded = ex.needs.some(function (n) { return ['db', 'barbell', 'cable', 'band', 'trx'].indexOf(n) >= 0; });
    if (lower && loaded && LIGHT && ex.needs.indexOf('db') >= 0) loaded = false; // light weights: the higher range
    if (lower) return (loaded ? '10 to 15' : '15 to 20') + ' reps' + side;
    return '8 to 12 reps' + side;
  }
  function repRange(text) { var m = /(\d+) to (\d+)/.exec(text); return m ? [+m[1], +m[2]] : null; }

  /* Seconds of work for one set, used only to check that a session fits its time. */
  function setSeconds(text) {
    var r = repRange(text) || [10, 10];
    var hi = r[1];
    if (/seconds/.test(text)) return hi;
    if (/steps/.test(text)) return 45;
    var each = /each/.test(text) ? 2 : 1;
    return Math.min(90, Math.round(hi * 2.2 * each));
  }

  function warmup(minutes, standing, hurt, lowImpact) {
    // Kyle's standard warm-up, general to specific, low to high intensity. Standing version for the no-floor path.
    // 12/28: the warm-up follows the plan's injury rules too (a sore knee got pausing squats here).
    hurt = hurt || [];
    var h = function (a) { return hurt.indexOf(a) >= 0; };
    var cardio = standing ? '2 minutes of easy marching in place or a slow walk' : (lowImpact ? '2 minutes of easy cardio with no jumping (march, brisk walk or bike)' : '2 minutes of easy cardio of your choice (march, jacks, bike)');
    var arms = h('shoulders') ? 'Small, easy arm circles, only in a range that feels good' : 'Arm circles and arm swings';
    var push = (standing || h('wrists') || h('back') || h('shoulders')) ? (h('wrists') || h('shoulders') ? '10 hip hinges to a wall' : '5 slow wall push-ups, then 10 hip hinges to a wall') : '5 slow push-ups, then 10 inchworms';
    var legs = standing || h('knees') ? 'Knee-to-chest pulls holding a counter' : 'Knee-to-chest and heel-to-butt pulls';
    var squat = (standing || h('knees') || h('hips') || h('back')) ? '5 slow sit to stands from a chair' : '5 pausing squats, then 10 air squats';
    var w = [cardio, arms, push, legs, squat];
    if (minutes >= 45) w.push('Then 1 or 2 light warm-up sets of your first exercise');
    return w;
  }

  /* Pick the move for each slot so the A, B and C days use different moves where the equipment allows. */
  function pick(pattern, equipment, level, used, styles) {
    var opts = options(pattern, equipment, level, styles);
    if (!opts.length && FALLBACK[pattern]) { pattern = FALLBACK[pattern]; opts = options(pattern, equipment, level, styles); }
    if (!opts.length) return null;
    var count = used[pattern] || 0; used[pattern] = count + 1;
    var max = (LEVELS[level] || LEVELS.new).max;
    var ready = opts.filter(function (x) { return x.level <= max; });
    // Nothing at their level in this pattern (a beginner with no equipment and an overhead push slot): use the closest
    // pattern at their level before a harder move (Kyle review 12/18: a beginner got pike push-ups).
    if (!ready.length && FALLBACK[pattern]) {
      var fb = options(FALLBACK[pattern], equipment, level, styles).filter(function (x) { return x.level <= max; });
      if (fb.length) { pattern = FALLBACK[pattern]; count = used[pattern] || 0; used[pattern] = count + 1; opts = fb; ready = fb; }
    }
    // Main lifts: when they have equipment for a loaded version, every day gets a loaded one (Kyle review 12/18: a beginner
    // with dumbbells got goblet, counterweighted, then air squat). Bodyweight versions stay for no-equipment plans and for
    // people who said they enjoy bodyweight training. Pulls: a vertical slot with no loaded option borrows a loaded row.
    var MAIN = { squat: 1, hinge: 1, hpush: 1, vpush: 1, lunge: 1 };
    if (MAIN[pattern] && (!styles || styles.indexOf('bodyweight') < 0)) {
      var loadedMain = ready.filter(function (x) { return x.needs.length && x.needs.some(function (n) { return n !== 'bench'; }); });
      if (loadedMain.length) ready = loadedMain;
    }
    if ((pattern === 'hpull' || pattern === 'vpull') && (!styles || styles.indexOf('bodyweight') < 0)) {
      var loadedReady = ready.filter(function (x) { return x.needs.length; });
      if (!loadedReady.length) {
        var other = pattern === 'vpull' ? 'hpull' : 'vpull';
        var alt = options(other, equipment, level, styles).filter(function (x) { return x.level <= max && x.needs.length; });
        if (alt.length) { pattern = other; count = used[pattern] || 0; used[pattern] = count + 1; ready = alt; loadedReady = alt; }
      }
      if (loadedReady.length) ready = loadedReady;
    }
    var pool = ready.length ? ready.slice(0, 3) : opts.slice(0, 1);
    return pool[count % pool.length];
  }

  function minutesFor(day, t, rounds) {
    var total = t.warm + t.cool + t.finisher;
    day.pairs.forEach(function (p) {
      var work = p.moves.reduce(function (s, m) { return s + setSeconds(m.reps) + 10; }, 0); // 10 s to switch
      total += ((p.rounds || rounds) * (work + 2 * t.rest)) / 60;
    });
    return Math.round(total);
  }

  function build(input) {
    input = input || {};
    var minutes = [20, 30, 45, 60].indexOf(+input.minutes) >= 0 ? +input.minutes : 30;
    var asked = [2, 3, 4, 5, 6].indexOf(+input.days) >= 0 ? +input.days : 3;
    // Training history sets the level when given (interview), otherwise the level answer (older clients).
    var AGE = { none: 'new', under_3_months: 'new', '3_to_12_months': 'some', '1_to_3_years': 'experienced', '3_plus_years': 'experienced' };
    var level = AGE[input.training_age] || (LEVELS[input.level] ? input.level : 'new');
    var goals = (Array.isArray(input.goal) ? input.goal : [input.goal]).concat(input.other_goals || []).map(function (g) { return String(g || '').toLowerCase(); }).filter(function (g, i, a) { return GOALS[g] && a.indexOf(g) === i; });
    var goal = goals[0] || 'health';
    // Missing answers are never filled in silently (Kyle review 12/18): say what was assumed, at the top.
    var assumed = [];
    if (!AGE[input.training_age] && !LEVELS[input.level]) assumed.push('you are new to training or coming back after 3 or more months off');
    if (!GOALS[input.goal]) assumed.push('your goal is to feel better and move well day to day');
    if (input.place === 'gym' && !(input.equipment || []).some(function (e) { return EQUIPMENT[String(e).toLowerCase()]; })) assumed.push('your gym has everything on the equipment list');
    var place = input.place === 'gym' ? 'gym' : 'home';
    var styles = (input.styles || []).map(function (x) { return String(x).toLowerCase(); }).filter(function (x) { return STYLES[x]; });
    var circuit = styles.indexOf('circuits') >= 0;
    var equipment = normEquip(input.equipment, place);
    var lightOnly = equipment.indexOf('light') >= 0 && (input.equipment || []).map(function (e) { return String(e).toLowerCase(); }).indexOf('db') < 0;
    var notes = [];
    LIGHT = lightOnly;
    if (lightOnly) notes.push('Your weights are on the light side, so lower body moves use 15 to 20 reps, 3 seconds down and a pause at the bottom. That makes light weights hard enough to work. Single-leg moves come in as soon as you are ready for them.');
    if (place === 'gym' && (input.equipment || []).length && equipment.indexOf('barbell') < 0) notes.push('Built for the equipment your gym has: no barbell needed.');
    if (goals.length > 1) notes.push('You picked more than one goal, so this plan leads with ' + GOALS[goal].toLowerCase() + '. It is still a full strength plan, so ' + goals.slice(1).map(function (g) { return GOALS[g].toLowerCase(); }).join(' and ') + ' comes along with it. Tell me if you would rather lead with ' + GOALS[goals[1]].toLowerCase() + '.');
    // Injury scope, body size and lifestyle: used here to shape the plan, never stored by any caller.
    var injuries = (input.injuries || []).map(function (x) { return String(x).toLowerCase(); }).filter(function (x) { return AVOID[x]; });
    CTX = { avoid: {}, prefer: {} };
    injuries.forEach(function (a) { AVOID[a].forEach(function (id) { CTX.avoid[id] = 1; }); PREFER[a].forEach(function (id) { CTX.prefer[id] = 1; }); });
    var acute = !!input.injury_acute && injuries.length > 0;
    if (acute) injuries.forEach(function (a) { ACUTE[a].forEach(function (id) { CTX.avoid[id] = 1; delete CTX.prefer[id]; }); });
    var joint = injuries.some(function (a) { return a === 'knees' || a === 'hips' || a === 'back'; });
    if (!joint) JOINT_ONLY.forEach(function (id) { CTX.avoid[id] = 1; });
    var op = olderPath(input, level);
    if (!op.older) OLDER_ONLY.forEach(function (id) { if (!(id === 'sit_to_stand' && joint)) CTX.avoid[id] = 1; }); // the standing path is for 60 and up; other plans stay as they were
    if (op.noFloor) FLOOR.forEach(function (id) { CTX.avoid[id] = 1; });
    if (op.gentle) { OLDER_NEW_AVOID.forEach(function (id) { CTX.avoid[id] = 1; }); OLDER_PREFER.forEach(function (id) { if (!CTX.avoid[id]) CTX.prefer[id] = 1; }); }
    // A listed area always wins over a preference (12/28: a 60+ plan with sore knees got split squats from the older list).
    Object.keys(CTX.avoid).forEach(function (id) { delete CTX.prefer[id]; });
    // No "last clean rep" set when something hurts, at 60 and up, with a health flag, postpartum, or a slower start.
    var careful = op.older || acute || !!input.health_flag || !!input.known_condition || !!input.postpartum || pace === 'slower' || injuries.indexOf('shoulders') >= 0 || injuries.indexOf('wrists') >= 0;
    var bmi = null, h = +input.height_in, w = +input.weight_lb;
    if (h >= 48 && h <= 96 && w >= 70 && w <= 700) bmi = 703 * w / (h * h);
    // Round 3 (12/28): start pace. Slower makes weeks 1 and 2 one round lighter; faster asks for more effort in weeks 1 and 2.
    // Pain now, 60 and up, a health flag, postpartum and new trainees never get the faster start.
    var pace = ['slower', 'standard', 'faster'].indexOf(input.pace) >= 0 ? input.pace : 'standard';
    var fastBlock = injuries.length ? 'you are working around ' + (injuries.length > 1 ? 'some areas' : 'an area') : op.older ? 'you are 60 or older' : (input.health_flag || input.known_condition) ? 'you answered yes to a safety question' : input.postpartum ? 'you had a baby in the last year' : level === 'new' ? 'you are new to training or coming back' : '';
    if (pace === 'faster' && fastBlock) { notes.push('You asked for a faster start. I kept the standard start because ' + fastBlock + ': the first two weeks are where the moves get learned, and the plan still gets harder every week after that.'); pace = 'standard'; }
    if (acute) pace = 'slower';
    var lowImpact = input.low_impact === false ? false : (!!input.low_impact || (bmi !== null && bmi >= 35) || injuries.indexOf('knees') >= 0 || !!input.postpartum);
    if (lowImpact) LOW_IMPACT.forEach(function (id) { CTX.avoid[id] = 1; });
    // Postpartum (ACOG 2020): no jumping, no crunch-style flexion early on, gentle core first. FILLED exclusions.
    if (input.postpartum) ['situp', 'v_up', 'crunch', 'burpee', 'climbers'].forEach(function (id) { CTX.avoid[id] = 1; }), CTX.prefer.dead_bug = 1, CTX.prefer.glute_bridge = 1;
    var screen = !!input.health_flag || !!input.known_condition;
    if (input.postpartum) {
      level = 'new';
      notes.push('You had a baby in the last year. Get the okay from your doctor or midwife first, especially after a C-section or complications. This plan starts at week 1 volume with no jumping. Leaking, heaviness or pain in the pelvis means back off and ask about pelvic floor physical therapy.');
    }
    if (screen) {
      level = 'new';
      notes.push('You said a doctor has told you to limit exercise, you have a heart, lung, kidney or blood sugar condition, or you get chest pain, dizziness or sharp joint pain when active. Check with your doctor or a physical therapist before you start, and bring this plan with you. I set it to the gentlest level.');
    }
    if (acute) notes.push('You said it hurts now or was injured recently, so this plan is the gentlest version: the moves that load that area are out, weeks 1 and 2 are one round lighter, and there is no all-out test. See a doctor or physical therapist before you train it, and bring this plan. Nothing here should hurt: sharp or shooting pain means stop. Go back to full rounds in week 3 only if it felt fine during the workouts and the day after.');
    else if (input.injury_acute) notes.push('You said something hurts now or was injured recently. See a doctor or physical therapist before you train it. Nothing here should hurt: sharp or shooting pain means stop.');
    if (injuries.length) notes.push('Built around your ' + injuries.map(function (a) { return a === 'back' ? 'low back' : a; }).join(', ') + '. ' + injuries.map(function (a) { return INJURY_NOTE[a]; }).join(' ') + ' If a move still bothers you, swap it or skip it that day. This is general coaching, not medical advice: pain that keeps coming back is worth a visit to a doctor or physical therapist.');
    if (op.noFloor) notes.push('Everything here is done standing, seated or with your hands on a wall or counter: no getting down to the floor. If getting down and up is easy for you, say so and I will add floor moves back.');
    if (op.gentle) notes.push('Built for 60 and up: ' + (injuries.indexOf('knees') >= 0 || injuries.indexOf('hips') >= 0 ? 'squats go to a chair' : 'lunges are supported with a hand on a chair or counter') + ', nothing jumps, and the hardest week keeps 2 reps in the tank. This is general coaching, not medical advice: check with your doctor before you start, especially with a heart, joint or balance concern.');
    if (lowImpact && !injuries.length && !input.postpartum) notes.push('No jumping in this plan. Every move keeps a foot on the floor, which is easier on the joints and just as effective for strength.');
    // 60 minutes and 5 to 6 days are for people who have trained consistently for a year or more; the short-session default stays.
    if (minutes === 60 && level !== 'experienced') { minutes = 45; notes.push('60 minute workouts open up after a year of consistent training. Start at 45: it covers the same work with less rest.'); }
    var easyDays = 0;
    if (asked >= 5) {
      if (level === 'experienced') { easyDays = asked - 4; asked = 4; }
      else if (level === 'some') { notes.push('You asked for ' + asked + ' days. Lift 4 days at most until you have trained consistently for a year, and walk on the others.'); asked = 4; }
      else asked = 4;
    }
    var days = asked;
    // Kyle: start at 2 to 3 days and build; 0 to 5 days means the first missed week feels like failure.
    var now = +input.current_sessions;
    if (input.current_sessions != null && now === 0 && asked >= 3 && level !== 'experienced') {
      days = 2;
      notes.push('You are not training right now, so start at 2 days for the first three weeks and add the 3rd day in week 4 if the first two feel steady. Committing to too much too soon is the biggest reason people quit.');
    } else if (asked === 4 && level === 'new') {
      days = 3;
      notes.push('You asked for ' + (+input.days >= 4 ? +input.days : 4) + ' days. Start at 3 and make the 4th day a 20 to 30 minute walk. Committing to too much too soon is the biggest reason people quit. Move to 4 days after six weeks.');
    }
    var life = [];
    if (input.sleep === 'under_6') life.push('You are sleeping under 6 hours. On short-sleep days keep 3 or more reps in the tank and drop a round; recovery comes from sleep, not the workout. Going to bed and waking at the same times helps most.');
    if (input.stress === 'high') life.push('Stress is high right now, so treat week 5 like week 4 and skip the push. Training should take stress off your plate, not add to it.');
    if (input.job === 'desk') life.push('Desk job: every 20 to 30 minutes, get up and move. Coach Kyle\'s minimum is 20 feet for 20 seconds; 2 minutes of easy walking is even better for blood sugar. Aim for 7,000 steps a day.');
    if (input.kids_under_5) life.push('Little kids at home: the 20 minute option fits naptime. If a session gets cut short, do pair A and call it a win. Something beats nothing.');
    // Time can differ by day: minutes_by_day overrides the default for each workout in order.
    function timeFor(m) {
      var x = Object.assign({}, TIME[m]);
      if (styles.indexOf('cardio') >= 0 && !x.finisher) { x.finisher = m === 20 ? 2 : 3; x.warm = Math.max(3, x.warm - 1); }
      if (circuit) { x.rest = { 20: 15, 30: 20, 45: 30, 60: 30 }[m]; x.restText = 'about ' + x.rest + ' seconds between moves'; }
      return x;
    }
    var byDay = (input.minutes_by_day || []).map(Number).map(function (m) { return [20, 30, 45].indexOf(m) >= 0 || (m === 60 && level === 'experienced') ? m : null; });
    var t = timeFor(minutes);
    var wkPlan = weekPlan({ stress: input.stress, gentle: op.gentle, careful: careful, pace: pace, acute: acute, rounds: t.rounds });
    var templates = days === 4 ? SPLIT : FULL.slice(0, days);
    var used = {};
    var sessions = templates.map(function (tpl, i) {
      var sm = byDay[i] || minutes, t = timeFor(sm);
      var pairs = tpl.pairs.map(function (pr, pi) {
        var moves = pr.map(function (pattern) {
          var ex = pick(pattern, equipment, level, used, styles);
          if (!ex) return null;
          var r = reps(ex, goal, level, pi);
          var e = easier(ex, equipment, CTX.avoid)[0], h = harder(ex, equipment, CTX.avoid)[0];
          var cue = ex.cue;
          if (DEPTH_CUE[ex.id] && (injuries.indexOf('hips') >= 0 || injuries.indexOf('back') >= 0 || op.gentle)) cue = DEPTH_CUE[ex.id];
          return { id: ex.id, name: ex.name, pattern: PATTERNS[ex.pattern], reps: r, effort: effortFor(ex, r, wkPlan), start: startFor(ex, r, wkPlan, lightOnly, e, h), cue: cue, demo: demo(ex.id), demo_by_kyle: !!KYLE_DEMOS[ex.id], easier: e ? e.name : null, harder: h ? h.name : null };
        }).filter(Boolean);
        return { label: String.fromCharCode(65 + pi), rounds: t.rounds, moves: moves };
      });
      var finisher = null;
      if (t.finisher) {
        var c = options('cond', equipment, level, styles).filter(function (x) { return x.id !== 'burpee'; })[0];
        // OPEX-style aerobic base work, FILLED: easy, conversational, steady.
        finisher = { minutes: t.finisher, text: t.finisher + ' minutes of ' + c.name.toLowerCase() + ' at a pace where you could still sing along to your music. Skipping it a lot? Do it first, or as a walk later in the day.' };
      }
      // 12/21 (Miles & Maxes idea): workouts go in order; the weekday is only a suggestion.
      var s = { day: DAYNAMES[days][i], order: i + 1, suggested_day: DAYNAMES[days][i], name: 'Workout ' + tpl.tag, minutes: sm, warmup: warmup(sm, op.noFloor, injuries, lowImpact), rounds: t.rounds, rest: t.restText, pairs: pairs, finisher: finisher,
        format: circuit ? 'circuit' : 'supersets',
        cooldown: styles.indexOf('mobility') >= 0 ? 'Mobility: 1 minute each pec stretch, pigeon pose each side, saddle stretch and a slow toe touch (about 5 minutes; do it after the session or that evening)'
          : (sm >= 45 ? '1 minute easy cardio, 30 seconds each pec stretch and pigeon pose, then 1 minute of box breathing lying on your back (in 5 seconds, hold 5, out 5, hold 5)' : '1 minute: walk it off, then 4 slow box breaths (in 5 seconds, hold 5, out 5, hold 5)') };
      s.estimated_minutes = minutesFor(s, t, t.rounds);
      Object.defineProperty(s, '_t', { value: t, enumerable: false });
      return s;
    });
    // Trim to fit: if a session runs long, the last pair drops a round, then the middle pair (never below 2).
    sessions.forEach(function (s) {
      for (var k = s.pairs.length - 1; k >= 1 && s.estimated_minutes > s.minutes + 2; k--) {
        if (s.pairs[k].rounds > 2) { s.pairs[k].rounds--; s.estimated_minutes = minutesFor(s, s._t, s._t.rounds); }
      }
    });
    if (place === 'home' && equipment.indexOf('db') < 0 && equipment.indexOf('barbell') < 0) notes.push('No weights? A backpack with books, a gallon water jug or a full laundry detergent bottle works for squats, rows, carries and swings.');
    var offDays = days === 2 ? 'Walk on 2 or 3 of your off days.' : 'Walk on your off days.';
    var easy = easyDays ? EASY_DAYS[4 + easyDays].map(function (d) { return { day: d, text: 'Easy day: 30 to 40 minutes of easy cardio you could hold a conversation through (bike, row, incline walk or jog), then 10 minutes of mobility. Not a hard day.' }; }) : [];
    if (easyDays) offDays = 'Lift on the 4 strength days and keep ' + EASY_DAYS[4 + easyDays].join(' and ') + ' easy: ' + easy[0].text.replace('Easy day: ', '') + ' Rest on the other day' + (easyDays === 1 ? 's' : '') + '.';
    return {
      tool: NAME, version: VERSION,
      assumed: assumed.length ? 'I assumed ' + assumed.join(' and ') + '. Tell me ' + [(!AGE[input.training_age] && !LEVELS[input.level]) || !GOALS[input.goal] ? 'how long you have trained consistently and what matters most' : null,
        input.place === 'gym' && assumed[assumed.length - 1].indexOf('gym') >= 0 ? 'which equipment your gym has (rack and barbell, dumbbells, cables or machines, bench, pull-up bar)' : null].filter(Boolean).join(', and ') + ', and I will rebuild it to fit.' : null,
      summary: { minutes: minutes, days_per_week: days + easyDays, strength_days: days, level: LEVELS[level].label, goal: GOALS[goal], place: place, styles: styles.map(function (x) { return STYLES[x]; }),
        equipment: equipment.length ? equipment.filter(function (e) { return !(lightOnly && e === 'db'); }).map(function (e) { return EQUIPMENT[e]; }) : ['Just you and the floor'] },
      notes: notes,
      how_to_run_it: [
        circuit ? 'Run the whole workout as a circuit: every move once, back to back with short rests, then repeat for the rounds listed. Same moves, less waiting.'
          : 'Do each pair as a superset: one set of the first move, rest, one set of the second move, rest, then repeat for the rounds listed.',
        (circuit ? 'Rest ' + t.restText + '.' : 'Rest ' + t.restText + ' after each move.') + ' Rest lets the next set look as good as the first.',
        'Lower every rep in about 3 seconds, then lift with intent. Control is what makes light weights and bodyweight work.',
        RIR_LINE,
        'Run the same workouts for all six weeks. Coach Kyle: "the boring stuff works."',
        'Do the workouts in order (' + sessions.map(function (x) { return x.name.replace('Workout ', ''); }).join(', then ') + ', then start over) on the days that work for you. The days listed are only a suggestion: if you miss one, do the next workout in line next time instead of skipping it.',
        offDays + ' Aim for 7,000 steps a day. After 2 or 3 hard days in a row, take an easy day: low and slow, you can still sing along to your music.'
      ],
      baseline_test: baselineTest({ noFloor: op.noFloor, level: level, trainingAge: input.training_age, age: input.age_range, equipment: equipment, injuries: injuries, lowImpact: lowImpact,
        gentle: screen || !!input.postpartum, acute: acute, weight: (w >= 70 && w <= 700) ? w : null, minutes: minutes }),
      sessions: sessions,
      easy_days: easy,
      coach_mode: COACH_OFFER,
      rir: RIR_LINE,
      weeks: wkPlan,
      pace: { chosen: pace, options: PACE },
      lifestyle: life,
      progression: progressionRules(),
      learn: LEARN,
      research: RESEARCH,
      when_life_happens: LIFE_SHORT,
      after_week_6: 'Start the six weeks again with the harder version of each move, or the heavier weights you earned. Coach Kyle: "Be persistent in your goals but flexible with your methods."',
      safety: SAFETY,
      coach: 'Want a coach to check your form by video and adjust this as life changes? Book a free call with Kyle: ' + BOOK,
      more: PAGE,
      credit: CREDIT
    };
  }

  /* Evidence behind the structure. Full citations in spec.md. */
  var RESEARCH = [
    'ACSM 2026 position stand: train all major muscle groups at least twice a week; 2 to 3 sets per exercise builds strength; home and bodyweight training work; going from no training to some training gives the biggest gains.',
    'Time-efficient training (Iversen and colleagues, Sports Medicine 2021): supersets, compound moves and short, specific warm-ups cut session time without cutting results.',
    'Loads from heavy to light build muscle when sets are taken close to failure (Schoenfeld and colleagues, 2017), so home weights work.',
    'Reps in reserve (Helms and colleagues, 2016) lets effort adjust to the day: stop with a set number of good reps left.',
    'Lighter weeks every 4 to 8 weeks are standard practice among strength coaches (Bell and colleagues, Delphi consensus, 2023).'
  ];

  /* The interview: one question at a time, then build. Used by the web tool and returned by the MCP interview tool. */
  var INTERVIEW = [
    { id: 'minutes', q: 'How many minutes can you give each workout, warm-up included?', type: 'one', options: { 20: '20 minutes', 30: '30 minutes', 45: '45 minutes', 60: '60 minutes (a year or more of training)' } },
    { id: 'days', q: 'How many days a week can you reliably train?', type: 'one', options: { 2: '2 days', 3: '3 days', 4: '4 days', 5: '5 days (a year or more of training)', 6: '6 days (a year or more of training)' }, why: 'Pick what you can keep on your worst week, not your best one. 5 or 6 days means 4 strength days plus easy days.' },
    { id: 'minutes_by_day', q: 'Different time on some days? Set each workout, or skip to keep them all the same.', type: 'perday', optional: true, options: { 20: '20 min', 30: '30 min', 45: '45 min', 60: '60 min' } },
    { id: 'place', q: 'Where will you train?', type: 'one', options: { home: 'At home', gym: 'At a gym' } },
    { id: 'equipment', q: 'What do you have at home? Tick everything. Nothing is fine too.', type: 'many', options: EQUIPMENT, when: { place: 'home' } },
    { id: 'equipment', q: 'What does your gym have? Tick only what it really has, light weights and no barbell are fine. Nothing ticked means I plan for a full gym.', type: 'many', options: EQUIPMENT, when: { place: 'gym' } },
    { id: 'history', q: 'Your training so far', type: 'group', fields: [
      { id: 'training_age', q: 'How long have you trained consistently?', type: 'one', options: { none: 'Not yet, or not for a while', under_3_months: 'Under 3 months', '3_to_12_months': '3 to 12 months', '1_to_3_years': '1 to 3 years', '3_plus_years': '3 years or more' } },
      { id: 'current_sessions', q: 'How many workouts a week are you doing right now?', type: 'one', options: { 0: 'None', 1: '1 or 2', 3: '3 or 4', 5: '5 or more' } }] },
    { id: 'age', q: 'Your age range', type: 'group', why: 'Used to pick safer moves, your check-in tests and how often to retest. Never saved.', fields: [
      { id: 'age_range', q: 'Age range', type: 'one', options: { under_45: 'Under 45', '45_to_59': '45 to 59', '60_plus': '60 or older' } }] },
    { id: 'floor_ok', q: 'Can you get down to the floor and back up easily?', type: 'one', options: { true: 'Yes, easily', false: 'Not easily' }, when: { age_range: '60_plus' }, why: 'If not, every move is standing, seated or against a wall.' },
    { id: 'goal', q: 'What matters most right now? Pick one.', type: 'one', options: GOALS, why: 'The plan leads with one goal. It is a full strength plan, so the others come along with it.' },
    { id: 'pace', q: 'How fast do you want to start?', type: 'one', optional: true, options: { slower: 'Slower: easier first two weeks', standard: 'Standard', faster: 'Faster: harder from week 1' }, why: 'Faster is only for people who have trained before with nothing sore and under 60. Pain now always starts slower.' },
    { id: 'styles', q: 'What kind of training do you enjoy? Pick any.', type: 'many', options: STYLES, why: 'You do more of what you like.' },
    { id: 'injury', q: 'Anything that bothers you?', type: 'group', why: 'I swap moves to work around it. None of this is saved.', fields: [
      { id: 'injuries', q: 'Areas that get cranky or that you are working around (pick any)', type: 'many', options: { knees: 'Knees', back: 'Low back', shoulders: 'Shoulders', hips: 'Hips', wrists: 'Wrists or elbows', neck: 'Neck' } },
      { id: 'injury_acute', q: 'Does any of it hurt right now, or was it injured in the last 6 weeks?', type: 'one', options: { false: 'No', true: 'Yes' } }] },
    { id: 'body', q: 'Height and weight (optional)', type: 'numbers', optional: true, why: 'Only used to decide whether to keep the plan low impact. Never saved.', fields: [
      { id: 'height_in', q: 'Height in inches (5 ft 8 in is 68)', min: 48, max: 96 }, { id: 'weight_lb', q: 'Weight in pounds', min: 70, max: 700 }] },
    { id: 'lifestyle', q: 'Your week outside the gym (optional)', type: 'group', optional: true, why: 'The other 163 hours of the week matter more than the workouts. None of this is saved.', fields: [
      { id: 'sleep', q: 'Sleep on most nights', type: 'one', options: { under_6: 'Under 6 hours', '6_to_7': '6 to 7 hours', '7_plus': '7 hours or more' } },
      { id: 'stress', q: 'Stress lately', type: 'one', options: { low: 'Low', medium: 'Medium', high: 'High' } },
      { id: 'job', q: 'Your work day', type: 'one', options: { desk: 'Mostly sitting', on_feet: 'On my feet', physical: 'Physical work' } },
      { id: 'kids_under_5', q: 'Kids under 5 at home?', type: 'one', options: { false: 'No', true: 'Yes' } }] },
    { id: 'health', q: 'Two quick safety questions', type: 'group', why: 'If either is yes, I keep it gentle and you check with your doctor first. These answers are never saved.', fields: [
      { id: 'health_flag', q: 'Has a doctor told you to limit exercise, do you have a heart, lung, kidney or blood sugar condition, or do you get chest pain, dizziness or sharp joint pain when active?', type: 'one', options: { false: 'No', true: 'Yes' } },
      { id: 'postpartum', q: 'Have you had a baby in the last 12 months?', type: 'one', options: { false: 'No', true: 'Yes' } }] }
  ];

  /* Fit one workout to the time someone has today (10 to 60 minutes). Same moves as their plan, so the log still lines up. */
  function fitToday(input) {
    input = input || {};
    var today = Math.max(10, Math.min(60, Math.round(+input.minutes_today || 30)));
    var plan = build(input);
    var want = String(input.workout || '').toLowerCase().replace(/^workout\s+/, '').trim();
    var idx = 0;
    plan.sessions.forEach(function (s, i) { var n = s.name.toLowerCase().replace(/^workout\s+/, ''); if (want && (n === want || s.day.toLowerCase() === want)) idx = i; });
    if (today >= 20) {
      var m = today >= 60 ? 60 : today >= 45 ? 45 : today >= 30 ? 30 : 20;
      var byDay = plan.sessions.map(function (s) { return s.minutes; }); byDay[idx] = m;
      var again = build(Object.assign({}, input, { minutes_by_day: byDay }));
      return { workout: again.sessions[idx], minutes_today: today, note: today === m ? 'Here is ' + again.sessions[idx].name + ' sized for ' + m + ' minutes.' : 'Sized for ' + m + ' minutes so it fits in your ' + today + '. Use any spare minutes for an easy walk.', safety: SAFETY };
    }
    var base = plan.sessions[idx];
    var rounds = today >= 15 ? 3 : 2;
    return {
      workout: { day: base.day, name: base.name + ' (quick version)', minutes: today, warmup: ['2 minutes: ' + base.warmup[0].replace(/^2 minutes of /, '') + ', then ' + base.warmup[4].charAt(0).toLowerCase() + base.warmup[4].slice(1)], rest: '20 to 30 seconds', pairs: [Object.assign({}, base.pairs[0], { rounds: rounds })].concat(today >= 15 ? [Object.assign({}, base.pairs[1], { rounds: 2 })] : []), cooldown: '30 seconds of easy breathing' },
      minutes_today: today,
      note: 'Short on time: warm up 2 minutes, then pair A' + (today >= 15 ? ' and pair B' : '') + '. Something beats nothing, and the habit is the win. Count it as done in your log.',
      safety: SAFETY
    };
  }

  /* Coach mode (Kyle 12/20: offer it after the plan and explain it first; start only on a yes). One step at a time:
     the coach calls the move, the person says done, the coach gives the rest, then calls the next, through the cooldown. */
  var READY_Q = 'Before we start, one quick check: how did you sleep, and how do you feel today: good, okay or rough? Your answer is used only for today\'s workout and is not saved.';
  var READY_RULE = 'Good: the workout as planned, plus one more rep on the last set of each move if form stays clean. Okay: the workout as planned. Rough (short sleep, run down, very sore): one fewer round of each pair and stop every set with 3 to 4 good reps left. Sick below the neck or any pain: skip today and rest.';
  var READY = { good: 'You feel good today, so it is the workout as planned, and on the last set of each move you can chase one more rep if your form stays clean and you keep the reps in the tank the week calls for.', okay: 'Okay is fine: the workout as planned, and listen to your body.', rough: 'Rough day, so today is lighter: one fewer round of each pair. Showing up still counts.' };
  var COACH_OFFER = 'Want me to coach you through a workout live? First I ask how you feel today, then I call each exercise and set, you say "done", I tell you how long to rest, then call the next one, all the way through the cooldown.';
  function coachSteps(input) {
    input = input || {};
    var plan = build(input);
    var want = String(input.workout || '').toLowerCase().replace(/^workout\s+/, '').trim();
    var idx = 0;
    plan.sessions.forEach(function (s, i) { var n = s.name.toLowerCase().replace(/^workout\s+/, ''); if (want && (n === want || s.day.toLowerCase() === want)) idx = i; });
    var s = plan.sessions[idx];
    var wk = Math.max(1, Math.min(6, Math.round(+input.week || 1)));
    var W = plan.weeks[wk - 1], delta = W._delta != null ? W._delta : WEEKS[wk - 1].roundsDelta;
    // 12/21 readiness check (one question, nothing saved): a rough day drops a round from each pair and keeps more reps in the tank.
    var feel = READY[input.feel_today] ? input.feel_today : null, rough = feel === 'rough';
    if (rough) delta -= 1;
    var rest = s._t ? s._t.rest : 60, circuit = s.format === 'circuit';
    var steps = feel ? [] : [{ kind: 'check', say: READY_Q }];
    steps.push({ kind: 'start', say: s.name + ', week ' + wk + ' (' + W.focus.toLowerCase() + '). About ' + (rough ? Math.max(10, s.estimated_minutes - 5) : s.estimated_minutes) + ' minutes. ' + (feel ? READY[feel] + ' ' : '') + 'Effort: ' + (rough ? 'stop every set with 3 to 4 good reps left today.' : W.effort) + ' ' + RIR_LINE + ' Say "ready" to start the warm-up.' });
    steps.push({ kind: 'warmup', say: 'Warm-up: ' + s.warmup.join('; ') + '. Say "done" when you finish.' });
    s.pairs.forEach(function (pr) {
      var rounds = Math.max(!rough && plan.pace && plan.pace.chosen === 'slower' && wk <= 2 ? Math.min(2, pr.rounds) : 1, pr.rounds + delta);
      for (var r = 1; r <= rounds; r++) {
        pr.moves.forEach(function (m, mi) {
          var last = r === rounds && mi === pr.moves.length - 1;
          steps.push({ kind: 'set', pair: pr.label, round: r, rounds: rounds, exercise: m.name, reps: m.reps, demo: m.demo,
            say: 'Pair ' + pr.label + ', round ' + r + ' of ' + rounds + ': ' + m.name + ', ' + m.reps + '. ' + m.cue + (r === 1 && wk <= 2 && m.start ? ' ' + m.start : '') + (r === 1 && W.rir && !/^(Hold|Effort)/.test(m.effort || '') ? ' This week, stop with ' + W.rir + ' reps in the tank.' : '') + ' Say "done" when the set is finished.',
            rest_seconds: last ? 0 : rest,
            after: last ? 'Pair ' + pr.label + ' is done. Take a minute, then say "ready" for the next part.' : 'Rest ' + rest + ' seconds' + (circuit ? '' : ' before the next set') + '. Say "go" when the rest is up.' });
        });
      }
    });
    if (s.finisher) steps.push({ kind: 'finisher', say: 'Finisher: ' + s.finisher.text + ' Say "done" when you finish.' });
    steps.push({ kind: 'cooldown', say: 'Cooldown: ' + s.cooldown + '. Nice work. Want to log how it went?' });
    return { workout: s.name, day: s.day, week: wk, minutes: s.estimated_minutes, feel_today: feel, readiness: { question: READY_Q, rule: READY_RULE }, steps: steps, safety: SAFETY,
      how_to_coach: (feel ? '' : 'Start with the check step: ask how they feel today, then call coach_workout_live again with feel_today (good, okay or rough) and coach from those steps. ') + 'Give one step at a time and wait for their reply before the next. After a set, give the rest from "after". You cannot run a clock, so tell them how long to rest and let them say when the rest is up (or start a timer if your app has one). If something hurts, stop the step and offer a swap. When they finish, offer to log it with next_session_progression.' };
  }

  /* Day one and check-in tests by training age (Kyle 12/18: map approved; 20-rep max goblet squat at 3 years+, a good score
     is half your bodyweight; use an optional age range). Retest timing follows the stage: newer trainees and people 60+
     every 3 weeks, everyone else at the end of the 6 weeks, the loaded test about every 12 weeks (8 from 45 to 59).
     People 60+ get no all-out test. Every test: low skill, countable, done the same way each time. */
  var ABOUT_TESTS = [
    'Maxing out is not the only way to see progress. More work at the same weight, the same workout in less time, cleaner reps, a lower resting heart rate, more energy and how your clothes fit all count.',
    'These are check-in tests, not tryouts. You do the same test the same way every few weeks and only race your last number. They are low risk, they show whether the plan is working, and they tell you when to change it: a number that climbs says keep going, and one that stalls after a full six weeks says change one thing.',
    'Coach Kyle tested his squat max constantly early on, "which didn\'t help me grow." Train with a number to shoot for instead.'
  ];
  function baselineTest(o) {
    var hurt = function (a) { return o.injuries.indexOf(a) >= 0; };
    var hasDb = o.equipment.indexOf('db') >= 0, lowerOk = !hurt('knees') && !hurt('back') && !hurt('hips'), upperOk = !hurt('wrists') && !hurt('shoulders');
    var count = o.lowImpact ? 'As many step-out jacks (step side to side, arms overhead, no jumping) as you can in 3 minutes, or treadmill walking distance in 3 minutes. Write the number down.'
      : 'As many jumping jacks as you can in 3 minutes (or rope skips, or treadmill distance in 3 minutes). Write the number down.';
    if (hurt('shoulders')) count = count.replace('arms overhead', 'arms only as high as feels easy').replace('jumping jacks', 'jumping jacks with your arms low');
    var front = 'Front plank on your forearms: hold with clean form, up to 60 seconds. Write down your time.';
    var side = 'Side plank on your forearm: hold each side with clean form, up to 90 seconds a side.';
    var rev = 'Reverse plank: hold with clean form, up to 60 seconds.';
    var push = 'Push-ups: as many clean reps as you can in one set (use the incline version if you need to). Stop at the first rep that breaks form.';
    var t = { when: 'Week 1, first workout, right after the warm-up.', test: count, score_hint: 'Your 3 minute count', more: [], retest_weeks: [6], retest: '', about: ABOUT_TESTS,
      why: 'An early win keeps you going. Coach Kyle: "You start because you know you need to change, but you stay because you see it happening day in and day out."' };
    if (o.age === '60_plus') {
      t.test = 'Chair stand: sit all the way down and stand all the way up from a sturdy chair, arms crossed, as many times as you can in 30 seconds at a steady pace. Write the number down.';
      t.score_hint = 'Chair stands in 30 seconds';
      t.more = [o.noFloor ? 'Wall plank with your hands on a wall or counter: hold with clean form, up to 60 seconds.' : 'Front plank on your forearms, or with your hands on a counter: hold with clean form, up to 60 seconds.'];
      t.retest_weeks = [3, 6];
      t.retest = 'Retest at the end of week 3 and week 6, same chair, same setup. Steady and controlled beats all-out at this stage.';
    } else if (o.gentle || o.level === 'new') {
      t.more = [front];
      t.retest_weeks = [3, 6];
      t.retest = 'Retest at the end of week 3 and week 6. Early on your numbers move fast, so checking every few weeks keeps the wins coming.';
    } else if (o.level === 'some') {
      t.more = [front, side].concat(upperOk ? [push] : []);
      t.retest = 'Retest everything at the end of week 6.';
    } else {
      var loaded = hasDb && lowerOk;
      if (loaded && o.trainingAge === '3_plus_years') {
        t.test = 'Goblet squat 20-rep max: work up over 2 or 3 sets to the heaviest dumbbell you can goblet squat for 20 clean reps in one set, resting about 3 minutes between tries. Stop a set at the first rep that breaks form. Write down the weight.';
        t.score_hint = 'Heaviest dumbbell for 20 clean reps';
        t.target = 'A good score is a dumbbell about half your bodyweight' + (o.weight ? ': for you, about ' + (Math.round(o.weight / 2 / 5) * 5) + ' lb.' : '.');
      } else if (loaded) {
        t.test = 'Goblet squat: as many clean reps as you can in one set, with one dumbbell you could squat about 20 times fresh. Stop at the first rep that breaks form. Write down the weight and the reps, and retest with the same weight.';
        t.score_hint = 'Reps, and the dumbbell weight';
      } else if (upperOk) {
        t.test = push + ' Write the number down and retest the same way.';
        t.score_hint = 'Clean push-ups in one set';
      }
      t.more = (t.test === count ? [] : [count]).concat([front, rev, side]);
      var gap = o.age === '45_to_59' ? 8 : 12;
      t.retest = t.test === count ? 'Retest everything at the end of week 6.'
        : 'Retest the count and the planks at the end of week 6. Retest the ' + (/push/i.test(t.score_hint) ? 'push-ups' : 'goblet squat') + ' about every ' + gap + ' weeks; strength moves slower once you have trained a while, so a longer gap shows real change.';
      if (o.age === '45_to_59') t.retest += ' From your mid 40s, holding your numbers steady is a win too.';
    }
    // 12/28: with pain now there is no test that loads the sore area, and no all-out set at all.
    if (o.acute) {
      var lowerHurt = hurt('knees') || hurt('hips') || hurt('back'), upperHurt = hurt('wrists') || hurt('shoulders') || hurt('neck');
      var plankOk = !hurt('wrists') && !hurt('shoulders');
      var hold = o.noFloor ? 'Wall plank with your hands on a wall or counter: hold with clean form, up to 60 seconds.' : 'Front plank on your forearms: hold with clean form, up to 60 seconds. Write down your time.';
      var walk = 'Walk for 3 minutes at a steady, comfortable pace, on a treadmill or a route you can measure, and write down the distance. Nothing should hurt.';
      t.test = lowerHurt ? (plankOk ? hold : walk) : (o.age === '60_plus' ? t.test : walk);
      t.score_hint = /plank/i.test(t.test) ? 'Plank time' : /Chair stand/.test(t.test) ? t.score_hint : 'Distance in 3 minutes';
      t.more = upperHurt || lowerHurt ? [] : t.more;
      if (!lowerHurt && plankOk && t.test !== hold) t.more = [hold];
      t.more = t.more.filter(function (x) { return !/push-ups|Push-ups|Goblet|jacks|Side plank|Reverse plank/.test(x) && x !== t.test; });
      t.retest = 'Retest at the end of week 3 and week 6, the same way. The tests that load the sore area wait until it feels fine; a doctor or physical therapist can tell you when.';
      t.retest_weeks = [3, 6];
    }
    if (o.minutes <= 20 && t.more.length) t.more_note = 'On 20 minute days, do the extra tests on an off day so your workout stays on time.';
    return t;
  }

  function progressionRules() {
    return [
      'Hit the top of the rep range on every set with clean form? Next time, make the smallest weight increase you can. Coach Kyle: "This keeps the joints happy and ensures they\'ve earned the right to increase."',
      'No heavier weight at home? Add reps first, up to about 25 if the last few are hard. Then lower in 3 to 4 seconds (no slower) and lift with intent. Then add a 2 second pause. Then move to the harder version. Coach Kyle: "the tempo is more important than the load!"',
      'Holds like planks progress by time: add about 5 seconds a week, and once every set reaches the top of the time range, move to the harder version.',
      'Fell short of the bottom of the range? Keep the same weight next time. Short two sessions in a row on the same move? Drop the weight about 10 percent or use the easier version.',
      'Write down your weights and reps every session so the next session has something to beat.'
    ];
  }

  var LIFE = {
    missed_one_week: { title: 'Missed a week', rule: 'Repeat the last week you finished. No catching up, no doubling up.', source: 'filled' },
    missed_two_to_three_weeks: { title: 'Missed 2 or 3 weeks', rule: 'Go back two weeks in the plan, use about 80 percent of your last weights, and stop with 3 or 4 reps in the tank for the first week back.', source: 'filled' },
    back_after_a_month_or_more: { title: 'Back after a month or more off', rule: 'Do half the sets and half the weight you were at when you stopped, and double your warm-up. Soreness lands a day or two later, so do less than you think you need to.', source: 'Kyle' },
    sore: { title: 'Sore from last time', rule: 'Go anyway and commit to the warm-up only. If you still feel bad after it, go home. Movement helps soreness.', source: 'Kyle' },
    sick_above_neck: { title: 'Sick, symptoms above the neck', rule: 'Stuffy nose or sore throat: train lighter, about half the rounds, easy effort.', source: 'Kyle, matches Mayo Clinic' },
    sick_below_neck: { title: 'Sick, symptoms below the neck', rule: 'Chest congestion, fever, body aches or stomach bug: rest until it passes.', source: 'Kyle, matches Mayo Clinic' },
    only_10_to_15_minutes: { title: 'Only 10 to 15 minutes today', rule: 'Do a 2 minute warm-up and pair A for as many rounds as fit. Something beats nothing, and the habit is the win.', source: 'filled' },
    traveling: { title: 'Traveling or no equipment', rule: 'Use the no-equipment version of each move (swap_exercise with no equipment) and keep the same days. Slow the lowering to 4 seconds to make light work hard.', source: 'Kyle tempo rule, filled travel use' },
    pain: { title: 'Something hurts', rule: 'Sharp or shooting pain: stop now. Dull and nagging: usually fine to continue, but swap the move if it goes above 3 out of 10 or feels worse the next day. If it sits at 5 out of 10 or worse for 2 weeks, see a primary care doctor or physical therapist. First ask what changed: how you slept, a different day of activity, or the new exercise.', source: 'Kyle; swap threshold filled' },
    stalled: { title: 'Progress stalled', rule: 'Look past the scale and the bar: resting heart rate, form, more work at the same weight, the same workout in less time, how clothes fit. Hold a method four to six weeks before you judge it.', source: 'Kyle' }
  };
  var LIFE_SHORT = Object.keys(LIFE).map(function (k) { return LIFE[k].title + ': ' + LIFE[k].rule; });

  function adjust(situation) {
    var key = String(situation || '').toLowerCase().replace(/[^a-z0-9_]/g, '');
    var hit = LIFE[key];
    if (!hit) return { error: 'Unknown situation. Use one of: ' + Object.keys(LIFE).join(', '), situations: Object.keys(LIFE) };
    // Only Kyle's own sources are shown; internal notes about standard defaults stay in this file.
    var src = String(hit.source || '').split(/[;,]/).map(function (x) { return x.trim(); }).filter(function (x) { return x && !/filled/i.test(x); }).join(', ');
    var out = { situation: key, title: hit.title, rule: hit.rule, safety: SAFETY, credit: CREDIT };
    if (src) out.source = /^Kyle tempo rule$/.test(src) ? 'Kyle' : src;
    return out;
  }

  /* Add to calendar. Builds an .ics file in the person's own browser or AI assistant: one weekly event per workout for 6 weeks,
     at the time they pick, with a reminder before it. Nothing is sent to or stored by us. */
  var WEEKDAY = { Monday: 1, Tuesday: 2, Wednesday: 3, Thursday: 4, Friday: 5, Saturday: 6, Sunday: 0 };
  var ICS_DAY = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function icsText(t) { return String(t).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n'); }
  function fold(line) { var out = []; while (line.length > 74) { out.push(line.slice(0, 74)); line = ' ' + line.slice(74); } out.push(line); return out.join('\r\n'); }
  function sessionText(s) {
    var L = ['Warm-up: ' + s.warmup.join('; ') + '.'];
    s.pairs.forEach(function (pr) {
      L.push(pr.label + '. ' + pr.rounds + ' rounds, rest ' + s.rest + ':');
      pr.moves.forEach(function (m) { L.push('- ' + m.name + ': ' + m.reps + (m.demo ? ' (demo: ' + m.demo + ')' : '')); });
    });
    if (s.finisher) L.push('Finisher: ' + s.finisher.text);
    L.push('Cooldown: ' + s.cooldown + '.');
    return L.join('\n');
  }
  /* Major US holidays that commonly move a workout. Fixed dates plus the floating Monday and Thursday ones. */
  function nthWeekday(y, m, wd, n) { var d = new Date(Date.UTC(y, m, 1)); while (d.getUTCDay() !== wd) d.setUTCDate(d.getUTCDate() + 1); d.setUTCDate(d.getUTCDate() + 7 * (n - 1)); return d; }
  function lastWeekday(y, m, wd) { var d = new Date(Date.UTC(y, m + 1, 0)); while (d.getUTCDay() !== wd) d.setUTCDate(d.getUTCDate() - 1); return d; }
  function holidayName(d) {
    var y = d.getUTCFullYear(), m = d.getUTCMonth(), day = d.getUTCDate(), t = d.getTime();
    var fixed = { '0-1': 'New Year\'s Day', '6-4': 'Independence Day', '11-24': 'Christmas Eve', '11-25': 'Christmas Day', '11-31': 'New Year\'s Eve' };
    if (fixed[m + '-' + day]) return fixed[m + '-' + day];
    if (t === lastWeekday(y, 4, 1).getTime()) return 'Memorial Day';
    if (t === nthWeekday(y, 8, 1, 1).getTime()) return 'Labor Day';
    if (t === nthWeekday(y, 10, 4, 4).getTime()) return 'Thanksgiving';
    return null;
  }

  function calendar(plan, opts) {
    opts = opts || {};
    var time = /^([01]?\d|2[0-3]):([0-5]\d)$/.exec(String(opts.time || '06:00')) || [0, '6', '00'];
    var start = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(opts.start_date || ''));
    var base = start ? new Date(Date.UTC(+start[1], +start[2] - 1, +start[3])) : null;
    if (!base) { var n = new Date(); base = new Date(Date.UTC(n.getFullYear(), n.getMonth(), n.getDate() + 1)); }
    var remind = Math.max(0, Math.min(120, parseInt(opts.reminder_minutes == null ? 15 : opts.reminder_minutes, 10) || 0));
    var stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
    var events = plan.sessions.map(function (s, i) {
      var wd = WEEKDAY[s.day], d = new Date(base.getTime());
      while (d.getUTCDay() !== wd) d.setUTCDate(d.getUTCDate() + 1);
      var date = d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate());
      var hh = +time[1], mm = +time[2], endMin = hh * 60 + mm + s.minutes;
      var holidays = [];
      for (var k = 0; k < 6; k++) {
        var x = new Date(d.getTime() + k * 7 * 86400000), hn = holidayName(x);
        if (hn) holidays.push({ date: x.getUTCFullYear() + '-' + pad(x.getUTCMonth() + 1) + '-' + pad(x.getUTCDate()), holiday: hn });
      }
      return { title: s.name + ' (' + s.minutes + ' min)', day: s.day, first_date: date, holidays: holidays, start_time: pad(hh) + ':' + pad(mm),
        end_time: pad(Math.floor(endMin / 60) % 24) + ':' + pad(endMin % 60), minutes: s.minutes, repeat: 'Weekly on ' + s.day + ', 6 times',
        reminder_minutes_before: remind, details: sessionText(s) + '\n\nYour full plan: ' + PAGE + '\n' + SAFETY };
    });
    var L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Train & Able//30-Minute Coach//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'];
    events.forEach(function (e, i) {
      var ds = e.first_date.replace(/-/g, ''), st = e.start_time.replace(':', '') + '00', en = e.end_time.replace(':', '') + '00';
      L.push('BEGIN:VEVENT', 'UID:30mc-' + (plan.plan_id || 'plan') + '-' + i + '@trainandable.net', 'DTSTAMP:' + stamp,
        'DTSTART:' + ds + 'T' + st, 'DURATION:PT' + e.minutes + 'M', 'RRULE:FREQ=WEEKLY;COUNT=6;BYDAY=' + ICS_DAY[WEEKDAY[e.day]],
        fold('SUMMARY:' + icsText(e.title)), fold('DESCRIPTION:' + icsText(e.details)), 'URL:' + PAGE);
      if (remind > 0) L.push('BEGIN:VALARM', 'ACTION:DISPLAY', fold('DESCRIPTION:' + icsText(e.title + ' starts in ' + remind + ' minutes')), 'TRIGGER:-PT' + remind + 'M', 'END:VALARM');
      L.push('END:VEVENT');
    });
    L.push('END:VCALENDAR');
    var g = events.map(function (e) {
      var p = e.first_date.split('-'), hm = e.start_time.split(':');
      var a = new Date(Date.UTC(+p[0], +p[1] - 1, +p[2], +hm[0], +hm[1])), b = new Date(a.getTime() + e.minutes * 60000);
      function g(x) { return x.getUTCFullYear() + pad(x.getUTCMonth() + 1) + pad(x.getUTCDate()) + 'T' + pad(x.getUTCHours()) + pad(x.getUTCMinutes()) + '00'; }
      var ds = g(a).slice(0, 8), st = g(a).slice(9), en = g(b);
      return 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(e.title) + '&dates=' + ds + 'T' + st + '/' + en +
        '&recur=' + encodeURIComponent('RRULE:FREQ=WEEKLY;COUNT=6') + '&details=' + encodeURIComponent(e.details.slice(0, 1500));
    });
    var clash = [];
    events.forEach(function (e) { e.holidays.forEach(function (h) { clash.push(e.title.replace(/ \(.*$/, '') + ' on ' + h.date + ' (' + h.holiday + ')'); }); });
    var out = { events: events, ics: L.join('\r\n') + '\r\n', google_links: g, note: 'Times are your local time. Each workout repeats weekly for 6 weeks.', credit: CREDIT };
    if (clash.length) out.holiday_note = 'Holidays land on these workout days: ' + clash.join('; ') + '. Move each one to the day before or after, or skip it and pick up with the next workout on your list. One missed workout undoes nothing.';
    return out;
  }

  /* Pain-specific squat and lunge picks are Kyle's (training-methodology.md). */
  var DISCOMFORT = {
    knees: { squat: 'box_squat', lunge: 'split_squat_bottom' },
    back: { squat: 'goblet_squat', lunge: 'split_squat_bottom', hinge: 'glute_bridge' },
    hips: { squat: 'cw_squat', lunge: 'step_up' }
  };

  var GENERIC = { squat: 'squat', squats: 'squat', hinge: 'hinge', deadlift: 'hinge', lunge: 'lunge', lunges: 'lunge', push: 'hpush', 'push up': 'hpush', pushup: 'hpush', press: 'vpush', pull: 'hpull', row: 'hpull', rows: 'hpull', 'pull up': 'vpull', pullup: 'vpull', core: 'core_ae', abs: 'core_flex', carry: 'carry', cardio: 'cond' };
  function findExercise(q, equipment) {
    if (!q) return null;
    var s = String(q).toLowerCase().trim();
    if (BY_ID[s]) return BY_ID[s];
    if (GENERIC[s]) return null;
    var exact = LIB.filter(function (x) { return x.name.toLowerCase() === s; })[0];
    if (exact) return exact;
    var words = s.replace(/[^a-z ]/g, ' ').split(/\s+/).filter(function (w) { return w.length > 2; });
    var best = null, score = 0;
    LIB.forEach(function (x) {
      var n = x.name.toLowerCase(), sc = 0;
      words.forEach(function (w) { if (n.indexOf(w) >= 0) sc += w.length; });
      // Same score: prefer the version they have the equipment for (12/18: "overhead press" with dumbbells matched the band press).
      if (sc > score || (sc === score && sc > 0 && equipment && best && !has(equipment, best.needs) && has(equipment, x.needs))) { score = sc; best = x; }
    });
    return score >= 4 ? best : null;
  }

  function swap(input) {
    input = input || {};
    var equipment = normEquip(input.equipment, input.place);
    var reason = input.reason || 'no_equipment';
    var ex = findExercise(input.exercise, normEquip(input.equipment, input.place));
    var gq = String(input.exercise || '').toLowerCase().trim();
    var pattern = ex ? ex.pattern : (PATTERNS[input.pattern] ? input.pattern : (GENERIC[gq] || null));
    if (!pattern) {
      var p = String(input.pattern || input.exercise || '').toLowerCase();
      Object.keys(PATTERNS).forEach(function (k) { if (!pattern && (p.indexOf(k) >= 0 || PATTERNS[k].toLowerCase().indexOf(p) >= 0)) pattern = k; });
    }
    if (!pattern) return { error: 'I could not match that exercise. Name the exercise, or give a pattern: ' + Object.keys(PATTERNS).join(', '), patterns: PATTERNS };
    // A swap never inherits the last plan's injury list; for discomfort it uses the area named here (Kyle review 12/18:
    // a knee-pain swap returned lunges because the area was not applied).
    var area = String(input.area || '').toLowerCase();
    var avoid = {};
    if (reason === 'discomfort' && AVOID[area]) AVOID[area].forEach(function (id) { avoid[id] = 1; });
    // 12/28: the plan's own areas apply to every swap, and a sore area here counts as hurting now.
    var areas = (input.injuries || []).map(function (x) { return String(x).toLowerCase(); }).filter(function (x) { return AVOID[x]; });
    if (reason === 'discomfort' && AVOID[area] && areas.indexOf(area) < 0) areas.push(area);
    areas.forEach(function (a) { AVOID[a].forEach(function (id) { avoid[id] = 1; }); if (input.injury_acute || (reason === 'discomfort' && a === area)) ACUTE[a].forEach(function (id) { avoid[id] = 1; }); });
    if (input.injuries && input.injuries.indexOf('knees') >= 0 || area === 'knees') LOW_IMPACT.forEach(function (id) { avoid[id] = 1; });
    var sjoint = areas.some(function (a) { return a === 'knees' || a === 'hips' || a === 'back'; });
    if (!sjoint) JOINT_ONLY.forEach(function (id) { avoid[id] = 1; });
    var sop = olderPath(input, AGE_LEVEL[input.training_age] || input.level || 'some');
    if (!sop.older) OLDER_ONLY.forEach(function (id) { if (!(id === 'sit_to_stand' && sjoint)) avoid[id] = 1; });
    if (sop.noFloor) FLOOR.forEach(function (id) { avoid[id] = 1; });
    if (sop.gentle) OLDER_NEW_AVOID.forEach(function (id) { avoid[id] = 1; });
    CTX = { avoid: avoid, prefer: {} };
    var list;
    if (reason === 'too_hard' && ex) list = easier(ex, equipment, avoid);
    else if (reason === 'too_easy' && ex) list = harder(ex, equipment, avoid);
    else list = options(pattern, equipment, AGE_LEVEL[input.training_age] || input.level || 'some');
    if (reason === 'discomfort' && ex && AVOID[area]) list = list.filter(function (x) { return RANK[x.id] <= RANK[ex.id]; }); // never a harder version of what hurts
    if (ex) list = list.filter(function (x) { return x.id !== ex.id; });
    function show(x, why) { var o = { name: x.name, cue: x.cue, demo: demo(x.id), needs: x.needs.map(function (n) { return EQUIPMENT[n]; }) }; if (why) o.why = why; return o; }
    var out = { matched: ex ? ex.name : null, pattern: PATTERNS[pattern], reason: reason, options: list.slice(0, 4).map(function (x) { return show(x); }), credit: CREDIT };
    if (reason === 'discomfort') {
      var pick1 = DISCOMFORT[area] && DISCOMFORT[area][pattern];
      if (pick1 && !avoid[pick1] && (!ex || (pick1 !== ex.id && RANK[pick1] <= RANK[ex.id])) && has(equipment, BY_ID[pick1].needs)) out.options = out.options.filter(function (o) { return o.name !== BY_ID[pick1].name; }), out.options.unshift(show(BY_ID[pick1], 'Coach Kyle\'s pick for ' + area));
      // Few joint-friendly options left in this pattern: add Kyle's joint-friendly picks from other patterns that train the same area.
      if (out.options.length < 3 && PREFER[area]) {
        var lowerBody = { squat: 1, hinge: 1, lunge: 1 }, sameHalf = lowerBody[pattern] ? lowerBody : null;
        PREFER[area].forEach(function (id) {
          var x = BY_ID[id];
          if (out.options.length >= 4 || !x || avoid[id] || (ex && id === ex.id) || !has(equipment, x.needs)) return;
          if (out.options.some(function (o) { return o.name === x.name; })) return;
          if (sameHalf ? !sameHalf[x.pattern] : lowerBody[x.pattern]) return;
          if (ex && x.pattern === ex.pattern && RANK[x.id] > RANK[ex.id]) return;
          out.options.push(show(x, 'Different move that trains the same area, usually easier on your ' + area));
        });
      }
      if (!out.options.length) out.drop = 'No version of this move fits a sore ' + (area === 'back' ? 'low back' : area) + ' with what you have, so drop it for now. The other moves in your workout train the same muscles. Bring it back once the area feels fine, starting easy.';
      out.first = 'First ask what changed: how you slept, a different day of activity, or truly the new exercise. If it is the exercise, look at mobility first and build back up in the same pattern.';
      out.safety = SAFETY;
    }
    // Pain flagged after the plan is built (Kyle review 12/18): with the plan answers, list the other moves in their plan
    // that usually bother the same area and the joint-friendly move to use instead, from the same plan rebuilt around it.
    if (reason === 'discomfort' && AVOID[area] && (input.minutes || input.days || input.training_age || input.level || (input.equipment && input.equipment.length))) {
      var planIn = {}; Object.keys(input).forEach(function (k) { if (['exercise', 'reason', 'area', 'pattern'].indexOf(k) < 0) planIn[k] = input[k]; });
      var have = (planIn.injuries || []).slice();
      if (have.indexOf(area) < 0) {
        var before = build(planIn), after = build(Object.assign({}, planIn, { injuries: have.concat([area]) }));
        var also = [];
        before.sessions.forEach(function (sb, si) {
          var sa = after.sessions[si]; if (!sa) return;
          sb.pairs.forEach(function (pb, pi) { pb.moves.forEach(function (mb, mi) {
            var ma = sa.pairs[pi] && sa.pairs[pi].moves[mi];
            if (ma && ma.id !== mb.id && (AVOID[area].indexOf(mb.id) >= 0 || (ex && BY_ID[mb.id].pattern === ex.pattern))) also.push({ day: sb.day, workout: sb.name, move: mb.name, use_instead: ma.name, demo: ma.demo });
          }); });
        });
        if (also.length) {
          out.also_in_your_plan = also;
          out.plan_note = 'Other moves in your plan that often bother your ' + area + ' are listed with the version to use instead. To get the whole plan rebuilt around your ' + area + ', ask for the plan again with ' + area + ' ticked.';
        }
      }
    }
    if (!out.options.length) out.note = 'Nothing in the library fits that equipment for this pattern. Try a different equipment list.';
    return out;
  }

  /* Decide the next session for one exercise from what was done. */
  function next(input) {
    input = input || {};
    var range = Array.isArray(input.rep_range) && input.rep_range.length === 2 ? input.rep_range.map(Number) : (repRange(String(input.rep_range || '')) || [8, 12]);
    var done = (input.reps_done || []).map(Number).filter(function (n) { return n >= 0; });
    var tank = input.reps_left_in_tank == null ? null : +input.reps_left_in_tank;
    var pain = input.pain || 'none';
    var form = input.clean_form !== false;
    var canAdd = input.can_add_weight !== false;
    var ex = findExercise(input.exercise, normEquip(input.equipment, input.place));
    var res = { exercise: ex ? ex.name : (input.exercise || null), rep_range: range[0] + ' to ' + range[1] };
    if (pain === 'sharp') return Object.assign(res, { decision: 'stop', next_time: 'Stop this exercise. Sharp or shooting pain means stop now. Use swap_exercise with reason discomfort and see a doctor or physical therapist if it does not settle.', safety: SAFETY });
    if (!done.length) return Object.assign(res, { error: 'Give reps_done, the reps you got on each set, like [12, 11, 10].' });
    // 12/21 (from Kyle's Miles & Maxes core rule): holds progress by time, then to the harder version. reps_done is seconds here.
    if (ex && HOLDS[ex.id]) {
      var hTop = done.every(function (r) { return r >= range[1]; }), hLow = done.some(function (r) { return r < range[0]; });
      var nextHold = harder(ex, normEquip(input.equipment, input.place))[0];
      var ht = !form ? 'Same time next session until every second looks clean: ribs down, hips level, steady breathing.'
        : hTop ? (nextHold ? 'You held the top of the range. Next time move to ' + nextHold.name + ' and start back at the bottom of the time range.' : 'You held the top of the range. Add 5 to 10 seconds next time, up to 60 seconds. Past 60, make it harder instead of longer, like slow shoulder taps in a plank.')
        : hLow ? 'Keep the same hold and aim for 5 more seconds on each set.' : 'Add about 5 seconds to each hold next time.';
      return Object.assign(res, { rep_range: range[0] + ' to ' + range[1] + ' seconds', credit: CREDIT, decision: !form ? 'hold' : hTop ? 'harder_version' : 'add_time', next_time: ht + (pain === 'dull' ? ' Dull discomfort: usually fine to continue. If it sits at 5 out of 10 or worse for 2 weeks, see a doctor or physical therapist.' : ''),
        rule: 'Holds progress by time: about 5 seconds a week, then the harder version.' });
    }
    var allTop = done.every(function (r) { return r >= range[1]; });
    var anyLow = done.some(function (r) { return r < range[0]; });
    var decision, text;
    if (!form) { decision = 'hold'; text = 'Same weight and reps next time until every rep looks clean. Video your last set and compare.'; }
    else if (allTop && (tank == null || tank >= 1)) {
      decision = canAdd ? 'add_weight' : 'slow_it_down';
      text = canAdd ? 'Make the smallest weight increase you can next time, and start back at the bottom of the rep range.'
        : 'No heavier weight? Add a few reps first (up to about 25 if the last ones are hard), then lower in 3 to 4 seconds and lift with intent. Once that hits the top of the range, add a 2 second pause, then move to: ' + (ex && harder(ex, normEquip(input.equipment, input.place))[0] ? harder(ex, normEquip(input.equipment, input.place))[0].name : 'the harder version of this move') + '.';
    } else if (allTop && tank === 0) { decision = 'hold'; text = 'You hit the top, but with nothing left. Repeat this weight once more and own it before adding.'; }
    else if (anyLow) { decision = input.missed_last_time ? 'drop' : 'hold'; text = input.missed_last_time ? 'Second session short of the range: drop the weight about 10 percent or use the easier version, then build back.' : 'Keep the same weight next time and aim for one more rep on each set.'; }
    else { decision = 'add_reps'; text = 'Same weight, aim for one more rep on each set next time.'; }
    if (pain === 'dull') text += ' Dull discomfort: usually fine to continue. If it sits at 5 out of 10 or worse for 2 weeks, see a doctor or physical therapist.';
    return Object.assign(res, { credit: CREDIT, decision: decision, next_time: text, rule: 'Coach Kyle: "make the smallest weight increase possible. This keeps the joints happy and ensures they\'ve earned the right to increase."' });
  }

  function principles() {
    return {
      tool: NAME, coach: 'Kyle Krancher, Train & Able. USA Weightlifting Sports Performance Coach, OPEX CCP, former national-level Olympic weightlifter, nearly 15 years coaching.',
      quotes: [
        'The boring stuff works.',
        'It used to be lift the most weights and now it\'s keep up with my kids and not die early.',
        'Make the smallest weight increase possible. This keeps the joints happy and ensures they\'ve earned the right to increase.',
        'Be persistent in your goals but flexible with your methods.',
        'You start because you know you need to change, but you stay because you see it happening day in and day out.',
        'It\'s simple, not easy.'
      ],
      rules: ['Full body, one move from each main pattern: squat, push, pull, hinge, lunge, core.', 'Supersets pair moves that do not compete: squat with pull, hinge with push, core with lunge.',
        'Start at 2 to 3 days a week and build.', 'Same workouts for six weeks, then reassess.', 'First month: do less than you think.',
        'Warm up 5 to 15 minutes, general to specific, low to high intensity.', 'The other 163 hours matter more: sleep, food, 7,000 steps, screens off 2 hours before bed.'],
      learn: LEARN, page: PAGE, safety: SAFETY, credit: CREDIT
    };
  }

  return { VERSION: VERSION, NAME: NAME, SUBTITLE: SUBTITLE, AUTHOR: AUTHOR, BYLINE: BYLINE, PAGE: PAGE, BOOK: BOOK, SAFETY: SAFETY, EQUIPMENT: EQUIPMENT, LEVELS: LEVELS, GOALS: GOALS, PATTERNS: PATTERNS, STYLES: STYLES, INTERVIEW: INTERVIEW, RESEARCH: RESEARCH,
    LIFE_KEYS: Object.keys(LIFE), LIB: LIB, _AVOID: AVOID, _RULES: { ACUTE: ACUTE, FLOOR: FLOOR, OLDER_NEW_AVOID: OLDER_NEW_AVOID, LOW_IMPACT: LOW_IMPACT }, _RANK: RANK, DEMOS: DEMOS, LEARN: LEARN, CREDIT: CREDIT, build: build, calendar: calendar, fitToday: fitToday, coachSteps: coachSteps, COACH_OFFER: COACH_OFFER, swap: swap, next: next, adjust: adjust, principles: principles };
})();


export default SSB;
