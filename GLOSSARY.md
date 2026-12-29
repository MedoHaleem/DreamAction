# DreamAction

An action game in nine levels: a banisher goes through a night of his own and fells the nightmares that come up in it. These words name its rules and its picture.

## Language

### Who is there

**Banisher**:
The player's figure, the only one who casts, dives and shoots.
_Avoid_: Player, gunman (only the module that draws him), character

**Perfect dive**:
A dive in the last moment before a blow that would have landed. It spends no bullet time and gives a little light.
_Avoid_: Dodge bonus, parry

**Nightmare**:
Whoever rises against him. In the code of the levels a `Foe`, in the arena's a `Block`.
_Avoid_: Enemy, monster, mob

**Kind**:
What all nightmares of one name have in common: their numbers and how they think.
_Avoid_: Type, class, species

**Boss**:
A nightmare with a name, a bar of its own and a plan.

**Form**:
What a boss is between two of its bars: body, numbers and plan together. A boss has one or two.
_Avoid_: Phase (a mark on one bar), stage

**Plan**:
The attacks of a boss in one form, and when it chooses which.
_Avoid_: Pattern, script

### What happens

**Blow**:
Anything of his or of the level's that hurts a nightmare: a shot, a burst, a card, a trap.
_Avoid_: Hit (what a shot meets), damage event

**Act**:
One movement of a body with a beginning and a length, told by its name and the second it is in.
_Avoid_: Animation, clip, state

**Objective**:
What he has to do now, in one line, and where. The pause screen says it, and Alt shows the way to it (`src/levels/objective.ts`).
_Avoid_: Quest, mission

**Cue**:
A sound that belongs to one second of an act and is heard once each time the act comes there.
_Avoid_: Trigger, keyframe event

**Card**:
One of the six spells he plays with his left hand, paid for with stars. In the levels three cards share each key, and he may choose among them before a night and with every awakening.
_Avoid_: Ability, skill

### What is seen

**Moment**:
All that a body may know when it is posed: its act, its second, and what its own kind tells of it.

**Bearing**:
How the banisher holds himself in one picture, from his feet to the weapon in his hand, before anything is drawn.
_Avoid_: Animation state

**Giant**:
A boss so tall that the camera steps back before it.

**Arena**:
The round floor on which the fight was first tried out. It still has a fight of its own; the levels share only his movement, weapons, cards and numbers with it.
