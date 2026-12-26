# Rigs, and motion from outside

The game reads no `.glb`, `.fbx` or motion file, and has no mixer. A body is one of these two, and everything from outside becomes numbers in one of them:

- **People**: 17 bones, `BONES` and `JOINT` in `src/ui/campaign/town/skeleton.ts`, the same for everybody. `scripts/build-campaign-models.mjs` binds a model to them: each part of the `.rhai` is named `rig|paint`, and the rig says which bones carry it and how it blends at a joint.
- **Nightmares**: bones of their own, `Bone[]` for `Rig` in `scripts/arena/creatures/rig.ts`. A part hangs on one bone, and `bend` lets cloth and cords follow a second one.

Changing `JOINT` or `BONES` changes everybody, and all packed models have to be built again. Ask the user first.

## Bones for a nightmare

- Every joint that bends has a bone whose `at` **is** the joint, in the creature's own metres; a parent stands before its children.
- `Rig` has `turn`, `move` and `size`, all relative to the parent and the modelled pose, `reach` for a limb of two bones that has to get somewhere, and `point` for where a place on a bone is now.
- Overlap the parts at a joint, or give it a ball or a collar, or it gapes when it bends.
- Look at the ends: `node scripts/levels-views.mjs <folder> <who> check` (`arena-views.mjs` for those of the arena), and a `sheet` of the act that bends it most.

## UniRig and HY-Motion

Two programs on the user's machine, in `D:\prog_src\gamedev-tools\`. They run on the graphics card. When the folder is not there, go on without them; installing takes the user's yes.

**UniRig finds bones in a finished mesh.** It is of use for one thing here: a mesh somebody brings from elsewhere, whose joints nobody knows. What we model has its joints from `parts.json` or `JOINT`, and the banisher was not rigged with it. From Git Bash in `UniRig/`:

```
source .venv/Scripts/activate; export PYTHONIOENCODING=utf-8
bash launch/inference/generate_skeleton.sh --input <mesh>.glb --output results/<name>.fbx
```

The bones come out as `bone_0`, `bone_1` and so on. Read their joints in Blender, name them, and write them down as `at`; check the scale and the way it faces before you do. Its skin weights have no use here. It was tried on its own example only, never on a model of this game: say so when you use it.

**HY-Motion makes a movement from a sentence.** It can stand in for the video in [ANIMATION.md](ANIMATION.md).

- **Ask the user before each use, and before any of its numbers go into the code.** Its `License.txt` leaves out the EU, the UK and South Korea, for using it as well as for what it makes (section 5c). Whether that rules it out for this game is theirs to settle, with somebody who knows the law; it was open in December 2026. Until then the way to go is by eye or from a video.
- What came from it stays apart, says so at its top, and is never what the player gets by himself: `gait-hy.ts`, seen only with `?sprint=hy` in the address, is the example.
- From `HY-Motion-1.0/`, one line for each take, `<sentence>#<frames, 30 a second>#<number>`, in a `.txt` in a folder of its own. It needs about 20 GB of graphics memory, 16 with `HY-Motion-1.0-Lite`:

```
.venv/Scripts/python local_infer.py --model_path ckpts/tencent/HY-Motion-1.0 --input_text_dir <folder> --output_dir <folder> --disable_duration_est --disable_rewrite --num_seeds 1
.venv/Scripts/python ../hy_gait.py measure <take>.npz
.venv/Scripts/python ../hy_gait.py tables <take>.npz <length of his leg> <out>.json
```

- `measure` prints speed, stride, ground contact and lean; make several takes and choose by these. `tables` averages the strides into the shape of `gait.ts`, for running only. Anything else is read as key poses, from the joints `load` in `hy_gait.py` answers with.
- A take knows no coat and no gun. The sprint's arms and heels had to be held back (`KEEP` in `gait-hy.ts`): a level shin tears the coat, and an elbow came up to the shoulder.
