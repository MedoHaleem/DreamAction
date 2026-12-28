/**
 * Who speaks how. `voice` describes the timbre S2 Pro is asked for in the auditions, `pitch` is the range in Hz their median pitch should
 * fall in, `manner` goes before a line that has no tags of its own in tagged.txt, and `audition` is what they say to be chosen by; the chosen take is then the reference for all their lines.
 * `take` is a voice that was approved by ear: take n is the audition with seed 1000 + n. Without one, takes are cast from number `from` on, and must
 * sound like that `sex` to a classifier, since pitch alone once gave Salma, Umm Karim and Kamal the wrong one.
 */
export const CAST = {
  narrator: { take: 2, voice: "warm low storyteller, mature woman, close to the microphone", pitch: [150, 210], manner: "calm, quiet storytelling", audition: "The river is quiet tonight. A lamp burns in one window, and somebody on the far bank is still awake. Nobody asks who it is." },
  banisher: { take: 1, voice: "man in his thirties, low dry voice, slight Egyptian accent", pitch: [85, 125], manner: "calm, low, dry", audition: "I don't need a chair, thank you. I've noticed your hands are shaking. Tell me what you saw, and take your time. I'm not in a hurry." },
  sayed: { take: 2, voice: "man of thirty-five, quick friendly working voice, Egyptian accent", pitch: [115, 165], manner: "fast, friendly, a little out of breath", audition: "Careful, careful, hot bread coming through! Forty loaves on my head and I haven't dropped one yet. Ask me again on the way back, my friend." },
  kamal: { take: 10, sex: "male", voice: "man in his sixties, courteous theatrical teacher, Egyptian accent", pitch: [90, 130], manner: "courteous, theatrical, warm", audition: "Good evening, and welcome. Do sit down. I taught geography for thirty-six years, and I can still tell you the depth of every river in Africa." },
  mariam: { take: 0, voice: "woman of twenty-nine, quick tired clear voice, Egyptian accent", pitch: [180, 235], manner: "quick, tired, dry humour", audition: "We're open all night, so come in. I've checked this label three times already. It's fine. I'm fine. I'll just check it once more." },
  umm_karim: { take: 14, sex: "female", voice: "woman of fifty-six, strong motherly voice, Egyptian accent", pitch: [175, 220], manner: "motherly, firm, bossy", audition: "You're too thin, son. Don't argue with me. I raised four boys and I know that face. Sit, eat something hot, and then we'll talk." },
  salma: { take: 17, sex: "female", voice: "young woman of nineteen, light ironic voice, Egyptian accent", pitch: [195, 260], manner: "ironic, precise, light", audition: "Technically I'm studying. Technically this bridge would stand, too. Don't ask me for how long, that's on the next page and I haven't written it." },
  idris: { take: 0, voice: "old man of sixty-six, slow deep gravelly voice, Egyptian accent", pitch: [75, 115], manner: "slow, deep, unhurried", audition: "The river knows everybody, my friend. She carries you across, and she never asks why. Listen. There is no wind at all tonight." },
  hamada: { take: 0, voice: "young man of twenty, bright cheerful voice, Egyptian accent", pitch: [125, 185], manner: "bright, cheerful, hurried", audition: "Tea, coffee, whatever you like, basha! I'm coming, I'm coming! Six glasses out, five glasses back, and nobody ever tells me why." },
  samira: { take: 0, voice: "woman of forty-seven, soft breathy hushed voice, Egyptian accent", pitch: [150, 220], manner: "hushed, almost a whisper, slow", audition: "I used to sing. People ask me how it stopped. Nobody asks me why. Come a little closer, I won't say it any louder than this." },
  esmat: { take: 10, sex: "female", voice: "old woman of seventy-one, dry thin unhurried voice, Egyptian accent", pitch: [170, 225], manner: "dry, kind, unhurried", audition: "Good evening, son. I have eleven chairs and one lodger, and he has never sat on any of them. I don't complain. I only count." },
};

/** How words are spelled for the voice, where English reading rules would miss them. No Arabic speaker has checked these. */
export const SPELLED = [
  [/\bahwa\b/gi, "ah-wa"], [/\bRayyis\b/g, "Rah-yis"], [/\bUstaz\b/g, "Oos-taz"], [/\bDoctora\b/g, "Dok-tora"],
  [/\bUmm Karim\b/g, "Oomm Kareem"], [/\bkoshary\b/g, "ko-sha-ree"], [/\bqanun\b/g, "ka-noon"],
];
